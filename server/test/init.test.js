import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CloudStore } from '../src/store.js';
import { InitManager, InitValidationError } from '../src/init_manager.js';
import { startServer } from '../src/app.js';

function createTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'lp-init-'));
}

function createManager(root, processEnv = {}, overrides = {}) {
  return new InitManager({
    serverRoot: root,
    envFilePath: path.join(root, '.env'),
    dataDir: path.join(root, 'data'),
    stateFilePath: path.join(root, 'data', 'init-state.json'),
    processEnv,
    verifyEdgeTts: async () => ({
      ok: true,
      voice: 'en-US-AriaNeural',
      latencyMs: 15,
      bytes: 2048,
      message: 'Edge TTS 验证成功（en-US-AriaNeural，2048 字节，15 ms）',
    }),
    ...overrides,
  });
}

async function waitForJob(baseUrl, { expectLocked = false } = {}) {
  const deadline = Date.now() + 15000;
  let lastJob = null;
  while (Date.now() < deadline) {
    const response = await fetch(`${baseUrl}/api/init/job`);
    const data = await response.json().catch(() => null);
    if (response.status === 403 && data && data.completed) {
      if (expectLocked) return { locked: true, job: lastJob };
      return { locked: true, job: lastJob };
    }
    assert.equal(response.status, 200, `unexpected job status ${response.status}`);
    lastJob = data;
    if (lastJob && lastJob.status !== 'running') {
      return { locked: false, job: lastJob };
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  throw new Error('Timed out waiting for init job');
}

function validInitPayload(root, overrides = {}) {
  return {
    storage: { type: 'json', dbPath: path.join(root, 'data', 'db.json') },
    environment: { installPiper: false },
    admin: {
      username: 'rootadmin',
      displayName: 'Root Admin',
      email: 'root@example.com',
      password: 'S3cretPass!',
      confirmPassword: 'S3cretPass!',
    },
    site: {
      name: 'TestSite',
      publicUrl: 'https://english.docsop.com',
      description: '测试站点',
      defaultVoice: 'en-US-AriaNeural',
      readingVoice: 'en-US-GuyNeural',
      dialogueVoice: 'en-GB-RyanNeural',
      proxyApiKey: 'lp_test_key_123',
    },
    ...overrides,
  };
}

test('init manager validates inputs and detects legacy installations', async () => {
  const root = createTempRoot();
  try {
    const manager = createManager(root, {});
    assert.equal(manager.isCompleted(), false);

    const defaults = manager.getDefaults();
    assert.equal(defaults.site.publicUrl, 'https://english.docsop.com');
    assert.equal(defaults.storage.type, 'mysql');
    assert.equal(defaults.environment.venvDir, 'data/piper/venv');
    assert.equal(defaults.environment.voicesDir, 'data/piper/voices');

    // Linux deployments also default to writable application data paths
    // instead of root-owned /opt/piper.
    const linuxManager = createManager(root, {}, { platform: 'linux' });
    const linuxDefaults = linuxManager.getDefaults().environment;
    assert.equal(linuxDefaults.pythonBin, 'python3');
    assert.equal(linuxDefaults.venvDir, 'data/piper/venv');
    assert.equal(linuxDefaults.voicesDir, 'data/piper/voices');
    const linuxEnv = linuxManager.normalizeEnvironment({});
    assert.equal(linuxEnv.venvDir, path.join(root, 'data', 'piper', 'venv'));
    assert.equal(linuxEnv.voicesDir, path.join(root, 'data', 'piper', 'voices'));

    assert.throws(
      () => manager.normalizeStorage({ type: 'mysql', port: 70000 }),
      InitValidationError,
    );
    assert.throws(
      () => manager.normalizeStorage({ type: 'mysql', database: 'bad name; drop' }),
      InitValidationError,
    );
    assert.throws(
      () => manager.normalizeEnvironment({ pythonBin: 'python\nrm -rf /' }),
      InitValidationError,
    );
    assert.throws(
      () => manager.normalizeAdmin({ username: 'a', password: 'short' }),
      InitValidationError,
    );
    assert.throws(
      () =>
        manager.normalizeAdmin({
          username: 'admin',
          password: 'longenough1',
          confirmPassword: 'different1',
        }),
      InitValidationError,
    );
    assert.throws(
      () => manager.normalizeSite({ publicUrl: 'ftp://example.com' }),
      InitValidationError,
    );

    // Relative paths resolve against the server root and stay normalized.
    const env = manager.normalizeEnvironment({
      installPiper: true,
      pythonBin: 'python3',
      venvDir: 'data/piper/venv',
      voicesDir: 'data/piper/voices',
      voiceModel: 'en_US-lessac-medium',
      voiceMap: 'en-US-AriaNeural=en_US-lessac-medium',
    });
    assert.equal(env.venvDir, path.join(root, 'data', 'piper', 'venv'));
    assert.equal(env.voicesDir, path.join(root, 'data', 'piper', 'voices'));

    // A legacy store (users exist, no init state file) is auto-locked.
    const store = new CloudStore(path.join(root, 'data', 'legacy.json'));
    await store.createUser({
      username: 'admin',
      password: 'admin1234',
      displayName: '管理员',
      role: 'admin',
    });
    assert.equal(await manager.isLegacyInitialized(store), true);
    manager.markLegacyCompleted();
    assert.equal(manager.isCompleted(), true);
    assert.equal(manager.readState().mode, 'legacy');
    assert.equal(manager.startInitialize({}).statusCode, 403);
    assert.equal(manager.startPrepareEnvironment({}).statusCode, 403);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('database test reports JSON store readiness and unreachable MySQL', async () => {
  const root = createTempRoot();
  try {
    const manager = createManager(root, {});
    const jsonResult = await manager.testDatabase({
      type: 'json',
      dbPath: path.join(root, 'data', 'db.json'),
    });
    assert.equal(jsonResult.ok, true);
    assert.equal(jsonResult.type, 'json');

    const mysqlResult = await manager.testDatabase({
      type: 'mysql',
      host: '127.0.0.1',
      port: 1,
      user: 'root',
      password: '',
      database: 'linguapulse',
      createDatabase: true,
    });
    assert.equal(mysqlResult.ok, false);
    assert.ok(mysqlResult.error && mysqlResult.error.length > 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('five-step init wizard serves /init, runs initialize job, writes .env and locks', async () => {
  const root = createTempRoot();
  const stateProcessEnv = {};
  const manager = createManager(root, stateProcessEnv);
  fs.writeFileSync(
    path.join(root, '.env'),
    '# existing comment\nPORT=9999\nSITE_NAME=OldSite\n',
    'utf8',
  );
  const sessionStore = new CloudStore(path.join(root, 'session.json'));
  const server = await startServer({
    store: sessionStore,
    init: manager,
    port: 0,
    host: '127.0.0.1',
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    // First run redirects the portal to the wizard and blocks normal APIs.
    const rootResponse = await fetch(`${baseUrl}/`, { redirect: 'manual' });
    assert.equal(rootResponse.status, 302);
    assert.equal(rootResponse.headers.get('location'), '/init');

    const routeResponse = await fetch(`${baseUrl}/daily`, { redirect: 'manual' });
    assert.equal(routeResponse.status, 302);
    assert.equal(routeResponse.headers.get('location'), '/init');

    const blockedApi = await fetch(`${baseUrl}/api/lessons`);
    assert.equal(blockedApi.status, 503);
    const blockedBody = await blockedApi.json();
    assert.equal(blockedBody.redirect, '/init');

    // The wizard page contains all five steps.
    const pageResponse = await fetch(`${baseUrl}/init`);
    assert.equal(pageResponse.status, 200);
    const html = await pageResponse.text();
    for (const step of [1, 2, 3, 4, 5]) {
      assert.ok(html.includes(`data-panel="${step}"`), `missing panel ${step}`);
    }
    assert.ok(html.includes('数据库'));
    assert.ok(html.includes('环境准备'));
    assert.ok(html.includes('管理员创建'));
    assert.ok(html.includes('站点设置'));
    assert.ok(html.includes('初始化环境'));

    const statusResponse = await fetch(`${baseUrl}/api/init/status`);
    assert.equal(statusResponse.status, 200);
    const status = await statusResponse.json();
    assert.equal(status.completed, false);
    assert.equal(status.defaults.site.publicUrl, 'https://english.docsop.com');
    assert.equal(status.defaults.site.defaultVoice, 'en-US-AriaNeural');

    // Cross-origin writes to the installer are rejected.
    const crossOrigin = await fetch(`${baseUrl}/api/init/test-database`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ storage: { type: 'json', dbPath: path.join(root, 'data', 'db.json') } }),
    });
    assert.equal(crossOrigin.status, 403);

    // Header-less requests arriving through a proxy are rejected as well.
    const proxiedNoOrigin = await fetch(`${baseUrl}/api/init/test-database`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '203.0.113.9',
      },
      body: JSON.stringify({ storage: { type: 'json', dbPath: path.join(root, 'data', 'db.json') } }),
    });
    assert.equal(proxiedNoOrigin.status, 403);

    // Same-origin browser GETs behind a reverse proxy (no Origin, but
    // Sec-Fetch-Site: same-origin) are accepted.
    const proxiedBrowserGet = await fetch(`${baseUrl}/api/init/status`, {
      headers: {
        'X-Forwarded-For': '203.0.113.9',
        'Sec-Fetch-Site': 'same-origin',
      },
    });
    assert.equal(proxiedBrowserGet.status, 200);

    // Cross-site and same-site browser requests are rejected.
    for (const site of ['cross-site', 'same-site']) {
      const rejected = await fetch(`${baseUrl}/api/init/status`, {
        headers: { 'Sec-Fetch-Site': site },
      });
      assert.equal(rejected.status, 403);
    }

    // Same-origin browser requests (Origin host === Host) are accepted.
    const sameOrigin = await fetch(`${baseUrl}/api/init/test-database`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ storage: { type: 'json', dbPath: path.join(root, 'data', 'db.json') } }),
    });
    assert.equal(sameOrigin.status, 200);

    const testDb = await fetch(`${baseUrl}/api/init/test-database`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storage: { type: 'json', dbPath: path.join(root, 'data', 'db.json') } }),
    });
    assert.equal(testDb.status, 200);
    assert.equal((await testDb.json()).ok, true);

    // Invalid admin payload is rejected with 400 before any job starts.
    const invalid = await fetch(`${baseUrl}/api/init/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        validInitPayload(root, {
          admin: { username: 'rootadmin', password: 'short' },
        }),
      ),
    });
    assert.equal(invalid.status, 400);
    assert.ok((await invalid.json()).error.includes('密码'));

    // Real initialization job.
    const startResponse = await fetch(`${baseUrl}/api/init/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validInitPayload(root)),
    });
    assert.equal(startResponse.status, 200);
    const started = await startResponse.json();
    assert.ok(started.jobId);

    const { locked, job } = await waitForJob(baseUrl, { expectLocked: true });
    if (!locked) {
      assert.equal(job.status, 'succeeded', `job failed: ${job.error}`);
      assert.ok(job.steps.some((step) => step.id === 'write-env' && step.status === 'done'));
      assert.ok(job.steps.some((step) => step.id === 'create-admin' && step.status === 'done'));
      assert.ok(job.steps.some((step) => step.id === 'prepare-piper' && step.status === 'skipped'));
    }
    assert.equal(manager.isCompleted(), true);

    // Wait briefly for the activate step to finish writing files.
    const envPath = path.join(root, '.env');
    for (let i = 0; i < 40; i += 1) {
      if (fs.existsSync(envPath) && fs.readFileSync(envPath, 'utf8').includes('INIT_COMPLETED=1')) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const envText = fs.readFileSync(envPath, 'utf8');
    assert.ok(envText.includes('# existing comment'));
    assert.ok(envText.includes('PORT=9999'));
    assert.ok(envText.includes('DB_TYPE=json'));
    assert.ok(envText.includes('SITE_NAME=TestSite'));
    assert.ok(envText.includes('SITE_READING_VOICE=en-US-GuyNeural'));
    assert.ok(envText.includes('SITE_DIALOGUE_VOICE=en-GB-RyanNeural'));
    assert.ok(envText.includes('EDGE_TTS_MODE=builtin'));
    assert.ok(envText.includes('EDGE_TTS_PROXY_API_KEY=lp_test_key_123'));
    assert.ok(envText.includes('INIT_COMPLETED=1'));
    assert.ok(/PIPER_MODEL=\r?\n/.test(`${envText}\n`));
    assert.equal(stateProcessEnv.INIT_COMPLETED, '1');

    const state = JSON.parse(fs.readFileSync(path.join(root, 'data', 'init-state.json'), 'utf8'));
    assert.equal(state.completed, true);
    assert.equal(state.site.name, 'TestSite');
    assert.equal(state.site.readingVoice, 'en-US-GuyNeural');
    assert.equal(state.site.dialogueVoice, 'en-GB-RyanNeural');
    assert.equal(state.admin.username, 'rootadmin');
    assert.equal(JSON.stringify(state).includes('S3cretPass!'), false);

    // Wizard and init APIs are locked after completion.
    const lockedPage = await fetch(`${baseUrl}/init`, { redirect: 'manual' });
    assert.equal(lockedPage.status, 302);
    assert.equal(lockedPage.headers.get('location'), '/');

    const lockedStatus = await fetch(`${baseUrl}/api/init/status`);
    assert.equal(lockedStatus.status, 403);
    const lockedBody = await lockedStatus.json();
    assert.equal(lockedBody.completed, true);
    assert.equal(lockedBody.redirect, '/');

    const lockedInit = await fetch(`${baseUrl}/api/init/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validInitPayload(root)),
    });
    assert.equal(lockedInit.status, 403);
    assert.equal((await lockedInit.json()).completed, true);

    const lockedJob = await fetch(`${baseUrl}/api/init/job`);
    assert.equal(lockedJob.status, 403);

    // Portal is available again and the app store was swapped to the new DB.
    const portal = await fetch(`${baseUrl}/`);
    assert.equal(portal.status, 200);
    const portalHtml = await portal.text();
    assert.ok(portalHtml.includes('灵光英语'));

    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rootadmin', password: 'S3cretPass!' }),
    });
    assert.equal(login.status, 200);
    const loginBody = await login.json();
    assert.equal(loginBody.user.role, 'admin');

    const usersResponse = await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(usersResponse.status, 200);
    const users = (await usersResponse.json()).users;
    assert.equal(users.length, 1);
    assert.equal(users[0].username, 'rootadmin');

    // A fresh manager reading the same directory also sees the lock.
    const reloaded = createManager(root, {});
    assert.equal(reloaded.isCompleted(), true);
    assert.equal(reloaded.getPublicSiteInfo().name, 'TestSite');
  } finally {
    server.close();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('environment preparation job reports failure logs for missing Python', async () => {
  const root = createTempRoot();
  const manager = createManager(root, {});
  const sessionStore = new CloudStore(path.join(root, 'session.json'));
  const server = await startServer({
    store: sessionStore,
    init: manager,
    port: 0,
    host: '127.0.0.1',
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const detect = await fetch(`${baseUrl}/api/init/detect-environment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        environment: {
          installPiper: true,
          pythonBin: 'lp-missing-python-binary',
          venvDir: path.join(root, 'venv'),
          voicesDir: path.join(root, 'voices'),
          voiceModel: 'en_US-lessac-medium',
        },
      }),
    });
    assert.equal(detect.status, 200);
    const detectBody = await detect.json();
    assert.equal(detectBody.python.ok, false);
    assert.equal(detectBody.venv.ok, false);
    assert.equal(detectBody.edgeTts.ok, true);

    const start = await fetch(`${baseUrl}/api/init/prepare-environment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        environment: {
          installPiper: true,
          pythonBin: 'lp-missing-python-binary',
          venvDir: path.join(root, 'venv'),
          voicesDir: path.join(root, 'voices'),
          voiceModel: 'en_US-lessac-medium',
        },
      }),
    });
    assert.equal(start.status, 200);
    const { job } = await waitForJob(baseUrl, { expectLocked: true });
    assert.equal(job.status, 'failed');
    assert.ok(job.error && job.error.includes('Python'));
    assert.equal(job.steps[0].id, 'check-python');
    assert.equal(job.steps[0].status, 'failed');
    assert.ok(job.steps[0].logs.length > 0);
    assert.equal(
      job.steps.some((step) => step.id === 'persist-config'),
      false,
    );
    // A failed prepare job does not lock the wizard.
    assert.equal(manager.isCompleted(), false);
  } finally {
    server.close();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('environment preparation verifies Edge TTS and persists env + database config', async () => {
  const root = createTempRoot();
  const stateProcessEnv = {};
  const manager = createManager(root, stateProcessEnv);
  const dbPath = path.join(root, 'data', 'db.json');
  const sessionStore = new CloudStore(path.join(root, 'session.json'));
  const server = await startServer({
    store: sessionStore,
    init: manager,
    port: 0,
    host: '127.0.0.1',
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const start = await fetch(`${baseUrl}/api/init/prepare-environment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storage: { type: 'json', dbPath },
        environment: { installPiper: false },
      }),
    });
    assert.equal(start.status, 200);
    const { job } = await waitForJob(baseUrl);
    assert.equal(job.status, 'succeeded', `job failed: ${job.error}`);
    assert.ok(job.steps.some((step) => step.id === 'verify-edge-tts' && step.status === 'done'));
    assert.ok(job.steps.some((step) => step.id === 'persist-config' && step.status === 'done'));
    assert.ok(
      job.steps.some((step) => step.id === 'prepare-piper' && step.status === 'skipped'),
    );

    // .env receives Edge TTS + storage settings (but stays unlocked).
    const envText = fs.readFileSync(path.join(root, '.env'), 'utf8');
    assert.ok(envText.includes('EDGE_TTS_MODE=builtin'));
    assert.ok(envText.includes('DB_TYPE=json'));
    assert.ok(/^DB_PATH=.+db\.json"?$/m.test(envText));
    assert.ok(/PIPER_MODEL=\r?\n/.test(`${envText}\n`));
    assert.equal(envText.includes('INIT_COMPLETED=1'), false);
    assert.equal(stateProcessEnv.EDGE_TTS_MODE, 'builtin');
    assert.equal(stateProcessEnv.DB_TYPE, 'json');

    // State file records verification results.
    const state = JSON.parse(
      fs.readFileSync(path.join(root, 'data', 'init-state.json'), 'utf8'),
    );
    assert.equal(state.completed, false);
    assert.equal(state.mode, 'wizard');
    assert.equal(state.tts.edgeTts.verified, true);
    assert.equal(state.tts.piper.enabled, false);
    assert.equal(state.storage.type, 'json');
    assert.ok(state.verifiedAt);

    // Database config row is written into the selected JSON store.
    const persisted = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    assert.equal(persisted.siteSettings.tts.edgeTts.verified, true);
    assert.equal(persisted.siteSettings.tts.edgeTts.mode, 'builtin');
    assert.equal(persisted.siteSettings.environment.piper.enabled, false);
    assert.equal(persisted.siteSettings.storage.type, 'json');
    assert.equal(persisted.siteSettings.verifiedAt, state.verifiedAt);

    // Preparation does not lock the wizard yet.
    assert.equal(manager.isCompleted(), false);
    const statusResponse = await fetch(`${baseUrl}/api/init/status`);
    assert.equal(statusResponse.status, 200);
  } finally {
    server.close();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('environment preparation fails without persisting when Edge TTS verification fails', async () => {
  const root = createTempRoot();
  const manager = createManager(root, {}, {
    verifyEdgeTts: async () => ({
      ok: false,
      voice: 'en-US-AriaNeural',
      latencyMs: 30,
      bytes: 0,
      message: 'Edge TTS 验证失败：connect ECONNREFUSED',
    }),
  });
  const dbPath = path.join(root, 'data', 'db.json');
  const sessionStore = new CloudStore(path.join(root, 'session.json'));
  const server = await startServer({
    store: sessionStore,
    init: manager,
    port: 0,
    host: '127.0.0.1',
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const start = await fetch(`${baseUrl}/api/init/prepare-environment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storage: { type: 'json', dbPath },
        environment: { installPiper: false },
      }),
    });
    assert.equal(start.status, 200);
    const { job } = await waitForJob(baseUrl);
    assert.equal(job.status, 'failed');
    assert.ok(job.error && job.error.includes('Edge TTS 验证失败'));
    const edgeStep = job.steps.find((step) => step.id === 'verify-edge-tts');
    assert.equal(edgeStep.status, 'failed');
    assert.ok(edgeStep.logs.length > 0);
    assert.equal(
      job.steps.some((step) => step.id === 'persist-config'),
      false,
    );
    assert.equal(fs.existsSync(path.join(root, '.env')), false);
    assert.equal(fs.existsSync(path.join(root, 'data', 'init-state.json')), false);
    assert.equal(fs.existsSync(dbPath), false);
    assert.equal(manager.isCompleted(), false);
  } finally {
    server.close();
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('CloudStore merges and persists installed site settings across reloads', () => {
  const root = createTempRoot();
  try {
    const dbPath = path.join(root, 'data', 'db.json');
    const store = new CloudStore(dbPath);
    assert.equal(store.getSiteSettings(), null);

    const first = store.saveSiteSettings({
      storage: { type: 'json', dbPath },
      tts: {
        edgeTts: { mode: 'builtin', verified: true, bytes: 1024 },
        piper: { enabled: false, verified: false },
      },
    });
    assert.equal(first.tts.edgeTts.verified, true);
    assert.ok(first.updatedAt);

    const second = store.saveSiteSettings({
      tts: {
        edgeTts: { mode: 'builtin', verified: true, bytes: 1024 },
        piper: { enabled: true, verified: true, module: 'piper_tts' },
      },
      site: { name: 'MergedSite' },
    });
    assert.equal(second.storage.type, 'json');
    assert.equal(second.site.name, 'MergedSite');
    assert.equal(second.tts.piper.verified, true);
    assert.equal(second.tts.edgeTts.mode, 'builtin');

    const reloaded = new CloudStore(dbPath);
    const persisted = reloaded.getSiteSettings();
    assert.equal(persisted.site.name, 'MergedSite');
    assert.equal(persisted.tts.piper.module, 'piper_tts');
    assert.equal(persisted.tts.edgeTts.bytes, 1024);

    // Stores written before siteSettings existed stay readable and backfill it.
    const legacyPath = path.join(root, 'legacy.json');
    fs.writeFileSync(legacyPath, JSON.stringify({ users: [], attempts: [] }));
    const legacy = new CloudStore(legacyPath);
    assert.equal(legacy.getSiteSettings(), null);
    legacy.saveSiteSettings({ site: { name: 'LegacySite' } });
    const legacyReloaded = new CloudStore(legacyPath);
    assert.equal(legacyReloaded.getSiteSettings().site.name, 'LegacySite');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('init wizard ships an external script (CSP forbids inline scripts)', async () => {
  const { renderInitHtml, getInitAsset } = await import('../src/init_page.js');
  const html = renderInitHtml();

  // No inline <script> … </script> block may survive: the portal CSP is
  // "script-src 'self'", so an inlined script is blocked and the installer
  // never runs.
  const inlineScripts = html.match(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi);
  assert.equal(
    (inlineScripts || []).length,
    0,
    'the installer page must not inline scripts',
  );

  const external = html.match(/<script src="([^"]+)" defer><\/script>/);
  assert.ok(external, 'the installer page must reference an external script');
  const assetPath = external[1];
  assert.match(assetPath, /^\/portal-assets\/init-[a-f0-9]{12}\.js$/);

  const asset = getInitAsset(assetPath);
  assert.ok(asset, 'the referenced init asset must be served');
  assert.equal(asset.kind, 'js');
  assert.ok(asset.bundle.raw.length > 0);
  assert.ok(asset.bundle.gzip.length > 0);
  assert.ok(asset.bundle.br.length > 0);

  // Any other path must not resolve.
  assert.equal(getInitAsset('/portal-assets/init-deadbeef0000.js'), null);
});
