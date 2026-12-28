import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CloudStore } from '../src/store.js';
import { startServer } from '../src/app.js';
import { LoginRateLimiter, validatePassword } from '../src/auth_guard.js';

function tmpDbPath(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  return { dir, file: path.join(dir, 'db.json') };
}

test('CloudStore backs up corrupt db.json instead of silently overwriting it', () => {
  const { dir, file } = tmpDbPath('lp-corrupt-');
  const corruptContent = '{ invalid json :::';
  fs.writeFileSync(file, corruptContent, 'utf8');

  const store = new CloudStore(file);
  assert.deepEqual(store.data.users, []);

  const entries = fs.readdirSync(dir);
  const backups = entries.filter((name) => name.startsWith('db.json.corrupt-'));
  assert.equal(backups.length, 1);
  assert.equal(
    fs.readFileSync(path.join(dir, backups[0]), 'utf8'),
    corruptContent,
  );

  fs.rmSync(dir, { recursive: true, force: true });
});

test('POST /api/auth/register enforces IP rate limit and HTML responses include CSP', async () => {
  const { dir, file } = tmpDbPath('lp-hardening-');
  const store = new CloudStore(file);
  const registerLimiter = new LoginRateLimiter({
    maxFailures: 2,
    ipMaxFailures: 2,
    windowMs: 60_000,
  });
  const server = await startServer({
    store,
    port: 0,
    host: '127.0.0.1',
    registerLimiter,
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const csp = htmlRes.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /frame-ancestors 'self'/);
    // Inline handlers were migrated to data-lp-* delegation, so the script
    // policy no longer needs 'unsafe-inline'.
    assert.match(csp, /script-src 'self'(;|$)/);
    assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
    assert.match(csp, /form-action 'self'/);
    assert.match(
      htmlRes.headers.get('strict-transport-security') || '',
      /max-age=\d+/,
    );

    const helpRes = await fetch(`${baseUrl}/help`);
    assert.equal(helpRes.status, 200);
    const helpHtml = await helpRes.text();
    assert.match(helpHtml, /data-tab="help"/);
    assert.match(helpHtml, /id="tab-help"/);

    for (let i = 1; i <= 2; i++) {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: `user_${i}`,
          password: 'Password123',
        }),
      });
      assert.equal(res.status, 201);
    }

    const blocked = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'user_3',
        password: 'Password123',
      }),
    });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('session tokens are stored only as digests and legacy plaintext tokens upgrade on use', async () => {
  const { dir, file } = tmpDbPath('lp-token-hash-');
  const store = new CloudStore(file);
  const user = await store.createUser({
    username: 'hash_user',
    password: 'Password123',
  });
  const rawToken = user.token;
  assert.match(rawToken, /^[a-f0-9]{64}$/);

  // Only the prefixed digest is persisted, never the bearer token itself.
  const persisted = store.findUserById(user.id);
  assert.ok(persisted.token.startsWith('sha256:'));
  assert.ok(persisted.tokens.every((entry) => entry.startsWith('sha256:')));
  assert.ok(!persisted.tokens.includes(rawToken));
  assert.equal(store.findUserByToken(rawToken).id, user.id);

  // A leaked database digest must not work as a Bearer credential.
  assert.equal(store.findUserByToken(persisted.token), null);

  // Simulate a pre-migration database containing a plaintext token.
  const rawLegacy = 'a'.repeat(64);
  store.data.users.push({
    ...persisted,
    id: 'usr_legacy',
    username: 'legacy_user',
    usernameLower: 'legacy_user',
    token: rawLegacy,
    tokens: [rawLegacy],
    tokenExpiresAt: new Date(Date.now() + 60_000).toISOString(),
    status: 'active',
  });
  store._save();

  const reloaded = new CloudStore(file);
  assert.equal(reloaded.findUserByToken(rawLegacy).id, 'usr_legacy');
  const migrated = reloaded.findUserById('usr_legacy');
  assert.ok(migrated.token.startsWith('sha256:'));
  assert.ok(!migrated.tokens.includes(rawLegacy));
  assert.equal(reloaded.findUserByToken(rawLegacy).id, 'usr_legacy');

  fs.rmSync(dir, { recursive: true, force: true });
});

test('password policy enforces an upper bound to prevent scrypt exhaustion', () => {
  assert.equal(validatePassword('Password123').ok, true);
  assert.equal(validatePassword('a'.repeat(128)).ok, true);
  const tooLong = validatePassword('a'.repeat(129));
  assert.equal(tooLong.ok, false);
  assert.match(tooLong.error, /128/);
});

test('POST /api/assess/speaking is rate limited per caller IP', async () => {
  const { dir, file } = tmpDbPath('lp-speaking-limit-');
  const store = new CloudStore(file);
  const speakingLimiter = new LoginRateLimiter({
    maxFailures: 2,
    ipMaxFailures: 2,
    windowMs: 60_000,
  });
  const server = await startServer({
    store,
    port: 0,
    host: '127.0.0.1',
    speakingLimiter,
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const body = JSON.stringify({
    referenceText: 'Hello world',
    spokenText: 'hello world',
  });

  try {
    for (let i = 0; i < 2; i++) {
      const res = await fetch(`${baseUrl}/api/assess/speaking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      assert.equal(res.status, 200);
    }
    const blocked = await fetch(`${baseUrl}/api/assess/speaking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get('retry-after'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

import { assessSpeakingTranscript } from '../src/speaking_scorer.js';

test('POST /api/auth/logout revokes only the presented session token', async () => {
  const { dir, file } = tmpDbPath('lp-logout-');
  const store = new CloudStore(file);
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const register = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'logout_user', password: 'Password123' }),
  });
  assert.equal(register.status, 201);
  const firstToken = (await register.json()).token;
  assert.ok(firstToken);

  // A second session (another device) must survive the first device's logout.
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'logout_user', password: 'Password123' }),
  });
  assert.equal(login.status, 200);
  const secondToken = (await login.json()).token;
  assert.ok(secondToken);

  const beforeLogout = await fetch(`${baseUrl}/api/users/me/profile`, {
    headers: { Authorization: `Bearer ${firstToken}` },
  });
  assert.equal(beforeLogout.status, 200);

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${firstToken}` },
  });
  assert.equal(logout.status, 200);

  try {
    const afterLogout = await fetch(`${baseUrl}/api/users/me/profile`, {
      headers: { Authorization: `Bearer ${firstToken}` },
    });
    assert.equal(afterLogout.status, 401);

    const otherSession = await fetch(`${baseUrl}/api/users/me/profile`, {
      headers: { Authorization: `Bearer ${secondToken}` },
    });
    assert.equal(otherSession.status, 200);

    const anonymous = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
    });
    assert.equal(anonymous.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('assessSpeakingTranscript uses word-level DP alignment so an omitted word does not shift later words', () => {
  const result = assessSpeakingTranscript({
    referenceText: 'Could you walk me through the quarterly report by Friday?',
    spokenText: 'Could you walk through the quarterly report by Friday',
    durationMs: 2600,
  });

  const byWord = new Map(result.words.map((w) => [w.word, w]));
  assert.equal(byWord.get('me')?.errorType, 'Omission');
  assert.equal(byWord.get('through')?.accuracyScore, 100);
  assert.equal(byWord.get('quarterly')?.accuracyScore, 100);
  assert.equal(byWord.get('friday')?.accuracyScore, 100);
  assert.ok(result.overallScore >= 85);
});
