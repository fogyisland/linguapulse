/**
 * MySQL integration tests for the cloud server.
 *
 * These tests run only when `MYSQL_TEST_URL` points at a MySQL server with
 * privileges to create/drop databases, e.g.:
 *
 *   MYSQL_TEST_URL="mysql://root:password@127.0.0.1:3306" npm run test:mysql
 *
 * Each test creates an isolated temporary database and drops it afterwards.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { MysqlStore } from '../src/mysql_store.js';
import { startServer } from '../src/app.js';
import { loadStorySeed } from '../src/resources/stories.js';
import { SCHEMA_VERSION } from '../src/schema_migrations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');
const TEST_URL = String(process.env.MYSQL_TEST_URL || '').trim();
const skipReason = TEST_URL ? false : 'MYSQL_TEST_URL is not set';

function buildDatabaseUrl(baseUrl, database) {
  const parsed = new URL(baseUrl);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

async function createTempDatabase() {
  const admin = await mysql.createConnection(TEST_URL);
  const database = `lp_test_${process.pid}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  await admin.query(
    `CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  const dbUrl = buildDatabaseUrl(TEST_URL, database);
  return {
    admin,
    database,
    dbUrl,
    async drop() {
      await admin.query(`DROP DATABASE IF EXISTS \`${database}\``).catch(() => {});
      await admin.end().catch(() => {});
    },
  };
}

async function jsonFetch(url, options) {
  const res = await fetch(url, options);
  return { status: res.status, body: await res.json() };
}

test('mysql: fresh schema init creates all tables and stays idempotent', { skip: skipReason }, async () => {
  const temp = await createTempDatabase();
  const store = new MysqlStore(temp.dbUrl);
  try {
    await store.init();
    const firstInit = store.contentSeedInfo;
    await store.init();
    const [tables] = await store.pool.query('SHOW TABLES');
    const names = tables.map((row) => Object.values(row)[0]).sort();
    assert.deepEqual(names, [
      'admin_audit_logs',
      'announcements',
      'attempts',
      'auth_logs',
      'content_seed_state',
      'custom_lessons',
      'custom_word_lists',
      'donations',
      'learning_events',
      'schema_migrations',
      'site_settings',
      'stories',
      'story_sentences',
      'user_progress',
      'user_settings',
      'user_wordbooks',
      'users',
      'word_list_overrides',
    ]);
    const [statusColumns] = await store.pool.query("SHOW COLUMNS FROM users LIKE 'status'");
    assert.equal(statusColumns.length, 1, 'users.status column exists');
    assert.equal(statusColumns[0].Default, 'active');
    const [migrationRows] = await store.pool.query(
      'SELECT version, id FROM schema_migrations ORDER BY version ASC',
    );
    assert.deepEqual(
      migrationRows.map((row) => Number(row.version)),
      Array.from({ length: SCHEMA_VERSION }, (_, index) => index + 1),
    );
    const schemaStatus = await store.getSchemaStatus();
    assert.equal(schemaStatus.storageType, 'mysql');
    assert.equal(schemaStatus.currentVersion, SCHEMA_VERSION);
    assert.equal(schemaStatus.latestVersion, SCHEMA_VERSION);
    assert.equal(schemaStatus.upToDate, true);
    assert.equal(schemaStatus.pending.length, 0);
    assert.equal(schemaStatus.applied.length, SCHEMA_VERSION);
    // A fresh MySQL database receives the bundled picture-book library once.
    const seed = loadStorySeed();
    const expectedSentences = seed.reduce((sum, story) => sum + story.sentences.length, 0);
    assert.equal(firstInit.seeded, true);
    assert.equal(firstInit.stories, seed.length);
    assert.equal(firstInit.sentences, expectedSentences);
    assert.equal(firstInit.contentVersion, '1.0');
    assert.equal(firstInit.bundledContentVersion, '1.0');
    assert.match(firstInit.contentFingerprint, /^[0-9a-f]{64}$/);
    assert.equal(store.contentSeedInfo.seeded, false);
    assert.equal(store.contentSeedInfo.stories, seed.length);
    assert.equal(store.contentSeedInfo.sentences, expectedSentences);
    assert.equal(store.contentSeedInfo.contentVersion, '1.0');
    assert.equal(store.contentSeedInfo.contentFingerprint, firstInit.contentFingerprint);
    const [stateRows] = await store.pool.query(
      "SELECT content_version, content_fingerprint, item_count, sentence_count FROM content_seed_state WHERE id = 'stories'",
    );
    assert.equal(stateRows.length, 1);
    assert.equal(stateRows[0].content_version, '1.0');
    assert.equal(stateRows[0].content_fingerprint, firstInit.contentFingerprint);
    assert.equal(Number(stateRows[0].item_count), seed.length);
    assert.equal(Number(stateRows[0].sentence_count), expectedSentences);
  } finally {
    await store.close().catch(() => {});
    await temp.drop();
  }
});

test('mysql: picture-book library seeds once, serves compatible payloads and persists admin corrections', { skip: skipReason }, async () => {
  const temp = await createTempDatabase();
  const store = new MysqlStore(temp.dbUrl);
  let server = null;
  try {
    await store.init();
    const seed = loadStorySeed();
    const expectedSentences = seed.reduce((sum, story) => sum + story.sentences.length, 0);

    // A second init must not duplicate rows or overwrite anything.
    await store.init();
    assert.equal(store.contentSeedInfo.seeded, false);
    assert.equal(store.contentSeedInfo.stories, seed.length);
    assert.equal(store.contentSeedInfo.sentences, expectedSentences);
    assert.match(store.contentSeedInfo.seedHash, /^[0-9a-f]{64}$/);
    assert.equal(store.contentSeedInfo.contentVersion, '1.0');

    await store.createUser({
      username: 'admin',
      password: 'AdminPass123',
      displayName: '管理员',
      role: 'admin',
    });
    await store.createUser({ username: 'reader', password: 'ReaderPass123' });
    server = await startServer({ store, port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${server.address().port}`;

    const adminLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'AdminPass123' }),
    });
    const readerLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'reader', password: 'ReaderPass123' }),
    });
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminLogin.body.token}`,
    };
    const readerHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${readerLogin.body.token}`,
    };

    // Session tokens are persisted only as sha256 digests in MySQL.
    const [[readerRow]] = await store.pool.query(
      "SELECT token, tokens FROM users WHERE username = 'reader'",
    );
    assert.ok(readerRow.token.startsWith('sha256:'));
    assert.ok(!String(readerRow.tokens).includes(readerLogin.body.token));

    // Listing keeps the legacy payload shape.
    const list = await jsonFetch(`${base}/api/resources/stories?level=A2&limit=5&offset=0`);
    assert.equal(list.status, 200);
    assert.ok(list.body.total > 0 && list.body.total < seed.length);
    assert.equal(list.body.items.length, Math.min(5, list.body.total));
    assert.ok(list.body.topics.length >= 10);
    assert.ok(list.body.topics.every((topic) => typeof topic === 'string' && topic));
    const first = list.body.items[0];
    assert.equal(first.level, 'A2');
    assert.ok(first.sentenceCount >= 1);
    assert.equal(first.pageCount, first.sentenceCount);
    assert.ok(first.wordCount > 0);
    assert.equal(first.readingMinutes, Math.max(1, Math.ceil(first.wordCount / 90)));
    assert.equal(typeof first.hasImages, 'boolean');
    assert.ok('coverImage' in first);
    assert.equal(first.sentences, undefined);

    // Topic filtering is case-insensitive and search escapes LIKE wildcards.
    const topic = list.body.topics[0];
    const byTopic = await jsonFetch(
      `${base}/api/resources/stories?topic=${encodeURIComponent(topic.toUpperCase())}&limit=700`,
    );
    assert.ok(byTopic.body.total > 0);
    assert.ok(byTopic.body.items.every((item) => item.topic.toLowerCase() === topic.toLowerCase()));
    const wildcard = await jsonFetch(`${base}/api/resources/stories?q=${encodeURIComponent('%')}&limit=700`);
    assert.equal(wildcard.body.total, 0, 'a literal % must not match every story');
    const titleWord = first.title.split(/\s+/)[0];
    const byTitle = await jsonFetch(
      `${base}/api/resources/stories?q=${encodeURIComponent(titleWord)}&limit=700`,
    );
    assert.ok(byTitle.body.items.some((item) => item.id === first.id));

    // Overview summary and detail payloads match the JSON-mode contract.
    const overview = await jsonFetch(`${base}/api/resources/overview`);
    assert.equal(overview.body.stories.total, seed.length);
    assert.equal(overview.body.contentVersion, '1.0');
    assert.equal(overview.body.content.version, '1.0');
    assert.equal(overview.body.content.counts.stories, seed.length);
    assert.equal(overview.body.content.counts.storySentences, expectedSentences);
    assert.equal(
      overview.body.content.hashes.content,
      store.contentSeedInfo.contentFingerprint,
    );
    assert.equal(
      Object.values(overview.body.stories.byLevel).reduce((sum, count) => sum + count, 0),
      seed.length,
    );
    assert.ok(overview.body.stories.byLevel.A2 > overview.body.stories.byLevel.C1);

    const detail = await jsonFetch(`${base}/api/resources/stories/${encodeURIComponent(first.id)}`);
    assert.equal(detail.status, 200);
    const story = detail.body.story;
    assert.equal(story.id, first.id);
    assert.equal(story.sentences.length, first.sentenceCount);
    assert.equal(story.wordCount, first.wordCount);
    assert.equal(story.readingMinutes, first.readingMinutes);
    for (const sentence of story.sentences) {
      assert.ok(sentence.text);
      assert.equal(typeof sentence.translation, 'string');
      assert.ok(sentence.wordCount > 0);
      assert.ok(Array.isArray(sentence.keyWords));
      assert.equal(typeof sentence.phonicsTip, 'string');
    }
    const missing = await jsonFetch(`${base}/api/resources/stories/does-not-exist`);
    assert.equal(missing.status, 404);
    // Some real picture-book ids contain dots (e.g. `fq-tale-of-mrs.tittlemouse`);
    // the detail route must still resolve them after the MySQL migration.
    const dottedSeed = seed.find((item) => item.id.includes('.'));
    assert.ok(dottedSeed, 'seed must contain at least one dotted story id');
    const dotted = await jsonFetch(
      `${base}/api/resources/stories/${encodeURIComponent(dottedSeed.id)}`,
    );
    assert.equal(dotted.status, 200);
    assert.equal(dotted.body.story.id, dottedSeed.id);
    assert.equal(dotted.body.story.title, dottedSeed.title);

    // Corrections require an administrator.
    const forbidden = await jsonFetch(
      `${base}/api/admin/content/stories/${encodeURIComponent(first.id)}/sentences/0`,
      {
        method: 'PUT',
        headers: readerHeaders,
        body: JSON.stringify({ text: 'Hacked text' }),
      },
    );
    assert.equal(forbidden.status, 403);

    // Admin edits the current sentence; aggregates are recomputed and persisted.
    const originalText = story.sentences[0].text;
    const editedText = `${originalText} (corrected)`;
    const editedTrans = '校对后的译文';
    const sentenceEdit = await jsonFetch(
      `${base}/api/admin/content/stories/${encodeURIComponent(first.id)}/sentences/0`,
      {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({ text: editedText, translation: editedTrans }),
      },
    );
    assert.equal(sentenceEdit.status, 200);
    assert.equal(sentenceEdit.body.sentenceIndex, 0);
    assert.equal(sentenceEdit.body.story.sentences[0].text, editedText);
    assert.equal(sentenceEdit.body.story.sentences[0].translation, editedTrans);
    assert.equal(
      sentenceEdit.body.story.sentences[0].wordCount,
      editedText.trim().split(/\s+/).filter(Boolean).length,
    );
    assert.ok(sentenceEdit.body.story.wordCount > story.wordCount);

    const [[sentenceRow]] = await store.pool.query(
      'SELECT text, translation FROM story_sentences WHERE story_id = ? AND sentence_index = 0',
      [first.id],
    );
    assert.equal(sentenceRow.text, editedText);
    assert.equal(sentenceRow.translation, editedTrans);
    const [[storyRow]] = await store.pool.query(
      'SELECT word_count, updated_by FROM stories WHERE id = ?',
      [first.id],
    );
    assert.equal(Number(storyRow.word_count), sentenceEdit.body.story.wordCount);
    const adminUser = await store.findUserByUsername('admin');
    assert.equal(storyRow.updated_by, adminUser.id);

    // Admin edits story metadata through the whitelist.
    const storyEdit = await jsonFetch(
      `${base}/api/admin/content/stories/${encodeURIComponent(first.id)}`,
      {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          titleZh: '校对后的中文标题',
          summary: '校对后的摘要。',
          level: 'B1',
          coverImage: '/assets/stories/cover/test.png',
        }),
      },
    );
    assert.equal(storyEdit.status, 200);
    assert.equal(storyEdit.body.story.titleZh, '校对后的中文标题');
    assert.equal(storyEdit.body.story.level, 'B1');
    assert.equal(storyEdit.body.story.coverImage, '/assets/stories/cover/test.png');
    const editedDetail = await jsonFetch(
      `${base}/api/resources/stories/${encodeURIComponent(first.id)}`,
    );
    assert.equal(editedDetail.body.story.summary, '校对后的摘要。');
    assert.equal(editedDetail.body.story.sentences[0].text, editedText, 'sentence edit must survive story edit');

    // Validation rejects bad payloads and unknown fields.
    const invalidCases = [
      [`${encodeURIComponent(first.id)}`, { level: 'Z9' }, 400],
      [`${encodeURIComponent(first.id)}`, { unknownField: 'x' }, 400],
      [`${encodeURIComponent(first.id)}`, { title: '   ' }, 400],
      [`${encodeURIComponent(first.id)}/sentences/0`, { image: 'javascript:alert(1)' }, 400],
      [`${encodeURIComponent(first.id)}/sentences/9999`, { text: 'x' }, 404],
      [`${encodeURIComponent(first.id)}/sentences/abc`, { text: 'x' }, 404],
    ];
    for (const [suffix, payload, expected] of invalidCases) {
      const res = await jsonFetch(`${base}/api/admin/content/stories/${suffix}`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, expected, `${JSON.stringify(payload)} -> ${expected}`);
    }

    // `missing` mode adds deleted stories back without touching edits.
    await store.pool.query('DELETE FROM stories WHERE id = ?', [first.id]);
    const restored = await store.importStoriesFromSeed({ mode: 'missing' });
    assert.equal(restored.insertedStories, 1);
    assert.equal(restored.insertedSentences, story.sentences.length);
    assert.equal(restored.totalStories, seed.length);
    assert.equal(restored.totalSentences, expectedSentences);
    const restoredDetail = await jsonFetch(
      `${base}/api/resources/stories/${encodeURIComponent(first.id)}`,
    );
    assert.equal(restoredDetail.status, 200);
    assert.equal(restoredDetail.body.story.sentences[0].text, originalText);
    const noop = await store.importStoriesFromSeed({ mode: 'missing' });
    assert.equal(noop.insertedStories, 0);
    assert.equal(noop.skippedStories, seed.length);

    // `--replace` via the CLI script restores the bundled seed exactly.
    const cli = spawnSync(process.execPath, ['scripts/import_stories_to_mysql.js', '--replace'], {
      cwd: SERVER_ROOT,
      env: { ...process.env, MYSQL_URL: temp.dbUrl },
      encoding: 'utf8',
    });
    assert.equal(cli.status, 0, cli.stderr || cli.stdout);
    assert.match(
      cli.stdout,
      new RegExp(`database now has ${seed.length} stories / ${expectedSentences} sentences`),
    );
    const [[counts]] = await store.pool.query(
      'SELECT (SELECT COUNT(*) FROM stories) AS stories, (SELECT COUNT(*) FROM story_sentences) AS sentences',
    );
    assert.equal(Number(counts.stories), seed.length);
    assert.equal(Number(counts.sentences), expectedSentences);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await store.close().catch(() => {});
    await temp.drop();
  }
});

test('mysql: legacy databases are migrated and recorded in schema_migrations', { skip: skipReason }, async () => {
  const temp = await createTempDatabase();
  const store = new MysqlStore(temp.dbUrl);
  try {
    await store.init();
    const [[beforeBackfill]] = await store.pool.query(
      'SELECT COUNT(*) AS count FROM content_seed_state',
    );

    // Simulate a pre-versioning installation: no ledger table, an older users
    // table (missing token_expires_at/status), no audit table, and a
    // content_seed_state table without content-pack metadata columns.
    await store.pool.query('DROP TABLE schema_migrations');
    await store.pool.query('DROP TABLE admin_audit_logs');
    await store.pool.query('DROP TABLE auth_logs');
    await store.pool.query('DROP TABLE announcements');
    await store.pool.query('DROP TABLE learning_events');
    await store.pool.query('ALTER TABLE users DROP COLUMN token_expires_at');
    await store.pool.query('ALTER TABLE users DROP COLUMN status');
    await store.pool.query('ALTER TABLE users DROP COLUMN plan');
    await store.pool.query('ALTER TABLE content_seed_state DROP COLUMN content_fingerprint');
    await store.pool.query('ALTER TABLE content_seed_state DROP COLUMN content_version');

    await store.init();
    assert.equal(store.schemaUpgradeInfo.fromVersion, 0);
    assert.equal(store.schemaUpgradeInfo.toVersion, SCHEMA_VERSION);
    assert.equal(store.schemaUpgradeInfo.applied.length, SCHEMA_VERSION);

    const [columns] = await store.pool.query(
      "SHOW COLUMNS FROM users LIKE 'token_expires_at'",
    );
    assert.equal(columns.length, 1);
    const [statusColumns] = await store.pool.query(
      "SHOW COLUMNS FROM users LIKE 'status'",
    );
    assert.equal(statusColumns.length, 1);
    assert.equal(statusColumns[0].Default, 'active');
    const [planColumns] = await store.pool.query(
      "SHOW COLUMNS FROM users LIKE 'plan'",
    );
    assert.equal(planColumns.length, 1);
    assert.equal(planColumns[0].Default, 'free');
    const [auditTables] = await store.pool.query(
      "SHOW TABLES LIKE 'admin_audit_logs'",
    );
    assert.equal(auditTables.length, 1);
    const [authLogTables] = await store.pool.query(
      "SHOW TABLES LIKE 'auth_logs'",
    );
    assert.equal(authLogTables.length, 1);
    const [announcementTables] = await store.pool.query(
      "SHOW TABLES LIKE 'announcements'",
    );
    assert.equal(announcementTables.length, 1);
    const [learningEventTables] = await store.pool.query(
      "SHOW TABLES LIKE 'learning_events'",
    );
    assert.equal(learningEventTables.length, 1);
    const [migrationRows] = await store.pool.query(
      'SELECT version FROM schema_migrations ORDER BY version ASC',
    );
    assert.deepEqual(
      migrationRows.map((row) => Number(row.version)),
      Array.from({ length: SCHEMA_VERSION }, (_, index) => index + 1),
    );

    // Pre-v1.0 `content_seed_state` tables get the version columns backfilled
    // on the next init without re-importing the stories.
    const [seedColumns] = await store.pool.query(
      "SHOW COLUMNS FROM content_seed_state WHERE Field IN ('content_version', 'content_fingerprint')",
    );
    assert.equal(seedColumns.length, 2);
    const [[stateRow]] = await store.pool.query(
      "SELECT content_version, content_fingerprint FROM content_seed_state WHERE id = 'stories'",
    );
    assert.equal(stateRow.content_version, '1.0');
    assert.match(stateRow.content_fingerprint, /^[0-9a-f]{64}$/);
    assert.equal(store.contentSeedInfo.seeded, false);
    assert.equal(store.contentSeedInfo.contentVersion, '1.0');
    assert.equal(store.contentSeedInfo.contentFingerprint, stateRow.content_fingerprint);
    const [[afterBackfill]] = await store.pool.query(
      'SELECT COUNT(*) AS count FROM content_seed_state',
    );
    assert.equal(Number(afterBackfill.count), Number(beforeBackfill.count));

    // A second init finds every migration already applied and changes nothing.
    await store.init();
    assert.equal(store.schemaUpgradeInfo.fromVersion, SCHEMA_VERSION);
    assert.equal(store.schemaUpgradeInfo.toVersion, SCHEMA_VERSION);
    assert.equal(store.schemaUpgradeInfo.applied.length, 0);
    assert.equal(store.schemaUpgradeInfo.upToDate, true);
  } finally {
    await store.close().catch(() => {});
    await temp.drop();
  }
});

test('mysql: accounts, auth, sync, settings, progress, lessons, admin cascade', { skip: skipReason }, async () => {
  const temp = await createTempDatabase();
  const store = new MysqlStore(temp.dbUrl);
  let server = null;
  const previousReleasesDir = process.env.CLIENT_RELEASES_DIR;
  const mysqlReleasesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-mysql-releases-'));
  process.env.CLIENT_RELEASES_DIR = mysqlReleasesDir;
  try {
    await store.init();

    // Accounts are created explicitly; no default/seed credentials are written.
    await store.createUser({
      username: 'admin',
      password: 'AdminPass123',
      displayName: '管理员',
      role: 'admin',
    });
    await store.createUser({
      username: 'demo',
      password: 'DemoPass123',
      displayName: 'Demo 学习者',
    });

    server = await startServer({ store, port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${server.address().port}`;

    const health = await jsonFetch(`${base}/health`);
    assert.equal(health.status, 200);
    assert.equal(health.body.ok, true);

    // Explicitly created accounts survive the MySQL round-trip with a token expiry.
    const demoLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'DemoPass123' }),
    });
    assert.equal(demoLogin.status, 200);
    assert.ok(demoLogin.body.token);
    assert.ok(Date.parse(demoLogin.body.expiresAt) > Date.now());
    const demoProfile = await jsonFetch(`${base}/api/users/me/profile`, {
      headers: { Authorization: `Bearer ${demoLogin.body.token}` },
    });
    assert.equal(demoProfile.status, 200);
    assert.equal(demoProfile.body.stats.totalAttempts, 0);

    // Register with Unicode display name.
    const username = `mysql_user_${Date.now()}`;
    const reg = await jsonFetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        password: 'pass1234',
        displayName: '测试用户😀',
        email: 'mysql@example.com',
      }),
    });
    assert.equal(reg.status, 201);
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${reg.body.token}`,
    };

    // Upload attempts; repeating the same payload must be idempotent.
    const uploadPayload = {
      attempts: [
        {
          clientAttemptId: 'mysql-att-1',
          sentenceId: 'lesson_01',
          mode: 'dictation',
          difficulty: 'B1',
          overallScore: 88,
          accuracyScore: 88,
          localDate: '2026-12-24',
        },
        {
          clientAttemptId: 'mysql-att-2',
          sentenceId: 'lesson_02',
          mode: 'pronunciation',
          difficulty: 'B2',
          overallScore: 85,
          accuracyScore: 86,
          fluencyScore: 84,
          completenessScore: 95,
          prosodyScore: 82,
          weakPhonemes: ['/θ/', '/ð/'],
          localDate: '2026-12-24',
          recognizedText: 'Hello 中文 😀',
          referenceText: 'Hello 中文 😀',
        },
      ],
      progress: { hintTokens: 5 },
    };
    const upload1 = await jsonFetch(`${base}/api/sync/upload`, {
      method: 'POST',
      headers,
      body: JSON.stringify(uploadPayload),
    });
    assert.equal(upload1.status, 200);
    assert.equal(upload1.body.accepted, 2);
    assert.ok(upload1.body.progress.totalXp > 0);

    const upload2 = await jsonFetch(`${base}/api/sync/upload`, {
      method: 'POST',
      headers,
      body: JSON.stringify(uploadPayload),
    });
    assert.equal(upload2.body.accepted, 0);
    assert.equal(upload2.body.totalAttempts, 2);

    // Profile + profile update.
    const profile = await jsonFetch(`${base}/api/users/me/profile`, { headers });
    assert.equal(profile.body.user.displayName, '测试用户😀');
    assert.equal(profile.body.stats.totalAttempts, 2);
    assert.equal(profile.body.progress.hintTokens, 5);

    const updated = await jsonFetch(`${base}/api/users/me/profile`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        displayName: '改名',
        targetLevel: 'C1',
        dailyGoalXp: 80,
        avatarColor: '#0d9488',
      }),
    });
    assert.equal(updated.body.user.displayName, '改名');
    assert.equal(updated.body.user.targetLevel, 'C1');

    // Custom lesson idempotency + JSON column round-trip.
    const lessonBody = {
      clientId: 'mysql-custom-1',
      text: 'Consistency beats intensity in the long run.',
      translation: '长期来看，坚持胜过一时冲刺。',
      ipa: '/kənˈsɪstənsi/',
      difficulty: 'B2',
      category: '自定义练习',
      cues: [{ word: 'consistency', hint: '坚持' }],
    };
    const lesson1 = await jsonFetch(`${base}/api/lessons`, {
      method: 'POST',
      headers,
      body: JSON.stringify(lessonBody),
    });
    const lesson2 = await jsonFetch(`${base}/api/lessons`, {
      method: 'POST',
      headers,
      body: JSON.stringify(lessonBody),
    });
    assert.equal(lesson1.status, 201);
    assert.equal(lesson2.body.lesson.id, lesson1.body.lesson.id);

    // Settings: newer timestamp wins, older timestamp is ignored.
    const settingsNew = await jsonFetch(`${base}/api/users/me/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        settings: { routingMode: 'hybrid', updatedAt: '2026-12-24T10:00:00.000Z' },
      }),
    });
    assert.equal(settingsNew.body.settings.routingMode, 'hybrid');
    const settingsOld = await jsonFetch(`${base}/api/users/me/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        settings: { routingMode: 'cloud', updatedAt: '2026-12-24T09:00:00.000Z' },
      }),
    });
    assert.equal(settingsOld.body.settings.routingMode, 'hybrid');

    // Per-key merge: a newer document that omits reviewState (the client's
    // configuration-only push) must preserve the stored review cards.
    const withCards = await jsonFetch(`${base}/api/users/me/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        settings: {
          routingMode: 'hybrid',
          reviewState: {
            cards: { s1: { sentenceId: 's1', repetitions: 2, lastReviewedAtMs: 1700000001000 } },
            totalReviews: 5,
          },
          updatedAt: '2026-12-24T11:00:00.000Z',
        },
      }),
    });
    assert.equal(withCards.body.settings.reviewState.cards.s1.repetitions, 2);
    const configOnly = await jsonFetch(`${base}/api/users/me/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        settings: { edgeTts: { enabled: false }, updatedAt: '2026-12-24T12:00:00.000Z' },
      }),
    });
    assert.equal(configOnly.body.settings.edgeTts.enabled, false);
    assert.ok(configOnly.body.settings.reviewState, 'absent reviewState section must survive');
    assert.equal(configOnly.body.settings.reviewState.totalReviews, 5);

    // Progress counters are persisted while derived XP stays authoritative.
    const progressPut = await jsonFetch(`${base}/api/users/me/progress`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ progress: { hintTokens: 2, freezeCards: 1 } }),
    });
    assert.equal(progressPut.body.progress.hintTokens, 2);
    assert.ok(progressPut.body.progress.totalXp > 0);

    // Leaderboard aggregates MySQL attempt logs and resolves the caller's rank.
    const board = await jsonFetch(`${base}/api/leaderboard?limit=5`, { headers });
    assert.equal(board.status, 200);
    assert.equal(board.body.metric, 'xp');
    assert.ok(board.body.total >= 1);
    assert.equal(board.body.me.username, username);
    assert.equal(board.body.me.isMe, true);
    assert.ok(board.body.me.totalXp > 0);
    assert.equal('email' in board.body.me, false);
    assert.equal('token' in board.body.me, false);

    // Speaking assessment writes an attempt.
    const speaking = await jsonFetch(`${base}/api/assess/speaking`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        sentenceId: 'lesson_02',
        referenceText: 'Could you walk me through the quarterly report by Friday?',
        spokenText: 'Could you walk me sru the quarterly report by Friday',
        difficulty: 'B2',
        durationMs: 2600,
      }),
    });
    assert.equal(speaking.status, 200);
    assert.ok(speaking.body.assessment.overallScore > 0);

    // Password change revokes old tokens.
    const pwd = await jsonFetch(`${base}/api/users/me/password`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ currentPassword: 'pass1234', newPassword: 'newpass123' }),
    });
    assert.equal(pwd.body.ok, true);
    const oldToken = await fetch(`${base}/api/users/me/profile`, { headers });
    assert.equal(oldToken.status, 401);
    const relogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'newpass123' }),
    });
    assert.equal(relogin.status, 200);

    // Admin user list + delete cascade across all child tables.
    const adminLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'AdminPass123' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminHeaders = { Authorization: `Bearer ${adminLogin.body.token}` };
    const users = await jsonFetch(`${base}/api/admin/users`, { headers: adminHeaders });
    assert.ok(users.body.users.length >= 3);
    assert.ok(users.body.users.every((u) => !u.passwordHash));
    const target = users.body.users.find((u) => u.username === username);
    assert.ok(target);
    assert.ok(target.attempts >= 3);
    assert.equal(target.customLessons, 1);
    assert.equal(target.status, 'active');

    // Filtered/paginated list, detail, update, disable, reset and audit in MySQL.
    const filteredUsers = await jsonFetch(
      `${base}/api/admin/users?q=${encodeURIComponent(username)}&limit=5&offset=0`,
      { headers: adminHeaders },
    );
    assert.equal(filteredUsers.status, 200);
    assert.equal(filteredUsers.body.total, 1);
    assert.equal(filteredUsers.body.items[0].id, target.id);
    assert.equal(filteredUsers.body.users[0].id, target.id);

    const adminOnly = await jsonFetch(`${base}/api/admin/users?role=admin`, {
      headers: adminHeaders,
    });
    assert.ok(adminOnly.body.total >= 1);
    assert.ok(adminOnly.body.items.every((u) => u.role === 'admin'));

    const detail = await jsonFetch(`${base}/api/admin/users/${target.id}`, {
      headers: adminHeaders,
    });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.user.username, username);
    assert.ok(!detail.body.user.passwordHash);
    assert.ok(detail.body.stats.totalAttempts >= 3);
    assert.ok(detail.body.level && detail.body.level.cefrLevel);
    assert.ok(detail.body.progress && typeof detail.body.progress.totalXp === 'number');
    assert.ok(Array.isArray(detail.body.attempts) && detail.body.attempts.length >= 1);

    const updatedUser = await jsonFetch(`${base}/api/admin/users/${target.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        displayName: '管理员改名',
        email: 'updated@example.com',
        avatarColor: '#7c3aed',
        targetLevel: 'B2',
        dailyGoalXp: 90,
        role: 'user',
        status: 'active',
        plan: 'pro',
      }),
    });
    assert.equal(updatedUser.status, 200);
    assert.equal(updatedUser.body.user.displayName, '管理员改名');
    assert.equal(updatedUser.body.user.avatarColor, '#7c3aed');
    assert.equal(updatedUser.body.user.targetLevel, 'B2');
    assert.equal(updatedUser.body.user.dailyGoalXp, 90);
    assert.equal(updatedUser.body.user.plan, 'pro');
    const mysqlProFilter = await jsonFetch(`${base}/api/admin/users?plan=pro`, {
      headers: adminHeaders,
    });
    assert.equal(mysqlProFilter.status, 200);
    assert.ok(mysqlProFilter.body.items.every((u) => u.plan === 'pro'));
    assert.ok(mysqlProFilter.body.items.some((u) => u.id === target.id));

    const invalidPatch = await jsonFetch(`${base}/api/admin/users/${target.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ role: 'root' }),
    });
    assert.equal(invalidPatch.status, 400);

    const disabledUser = await jsonFetch(`${base}/api/admin/users/${target.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ status: 'disabled' }),
    });
    assert.equal(disabledUser.status, 200);
    assert.equal(disabledUser.body.user.status, 'disabled');
    const disabledSession = await fetch(`${base}/api/users/me/profile`, {
      headers: { Authorization: `Bearer ${relogin.body.token}` },
    });
    assert.equal(disabledSession.status, 401);
    const disabledLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'newpass123' }),
    });
    assert.equal(disabledLogin.status, 403);

    const enabledUser = await jsonFetch(`${base}/api/admin/users/${target.id}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ status: 'active' }),
    });
    assert.equal(enabledUser.status, 200);
    assert.equal(enabledUser.body.user.status, 'active');

    const weakReset = await jsonFetch(
      `${base}/api/admin/users/${target.id}/reset-password`,
      {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ newPassword: 'short' }),
      },
    );
    assert.equal(weakReset.status, 400);
    const resetPassword = await jsonFetch(
      `${base}/api/admin/users/${target.id}/reset-password`,
      {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ newPassword: 'ResetPass456' }),
      },
    );
    assert.equal(resetPassword.status, 200);
    assert.equal(resetPassword.body.ok, true);
    const oldLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'newpass123' }),
    });
    assert.equal(oldLogin.status, 401);
    const newLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'ResetPass456' }),
    });
    assert.equal(newLogin.status, 200);

    // Site configuration persists in MySQL site_settings and is public.
    const badSite = await jsonFetch(`${base}/api/admin/site`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ site: { publicUrl: 'not-a-url' } }),
    });
    assert.equal(badSite.status, 400);
    const savedSite = await jsonFetch(`${base}/api/admin/site`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        site: {
          name: 'MySQL LinguaPulse',
          publicUrl: 'https://mysql.example.com',
          description: 'MySQL 站点',
          defaultVoice: 'en-US-AriaNeural',
          readingVoice: 'en-US-GuyNeural',
          dialogueVoice: 'en-GB-SoniaNeural',
        },
      }),
    });
    assert.equal(savedSite.status, 200);
    assert.equal(savedSite.body.site.name, 'MySQL LinguaPulse');
    assert.equal(savedSite.body.site.readingVoice, 'en-US-GuyNeural');
    assert.equal(savedSite.body.site.dialogueVoice, 'en-GB-SoniaNeural');
    const publicSite = await jsonFetch(`${base}/api/site-info`);
    assert.equal(publicSite.body.site.name, 'MySQL LinguaPulse');
    assert.equal(publicSite.body.site.publicUrl, 'https://mysql.example.com');
    assert.equal(publicSite.body.site.readingVoice, 'en-US-GuyNeural');
    assert.equal(publicSite.body.site.dialogueVoice, 'en-GB-SoniaNeural');

    // Client release metadata/binaries and speech settings persist in MySQL site_settings.
    const mysqlReleaseBytes = crypto.randomBytes(768);
    const mysqlReleaseRes = await fetch(
      `${base}/api/admin/releases/upload?platform=android-pad&version=0.4.0&filename=lingua_pulse-mysql-pad.apk&published=1&sortOrder=2`,
      {
        method: 'POST',
        headers: { ...adminHeaders, 'Content-Type': 'application/octet-stream' },
        body: mysqlReleaseBytes,
      },
    );
    assert.equal(mysqlReleaseRes.status, 201);
    const mysqlRelease = (await mysqlReleaseRes.json()).release;
    assert.match(mysqlRelease.id, /^rel_[0-9a-f-]{36}$/);
    assert.equal(mysqlRelease.published, true);
    assert.equal(
      mysqlRelease.sha256,
      crypto.createHash('sha256').update(mysqlReleaseBytes).digest('hex'),
    );
    const mysqlStoredReleases = (await store.getSiteSettings()).releases;
    assert.equal(Array.isArray(mysqlStoredReleases), true);
    assert.equal(
      mysqlStoredReleases.find((item) => item.id === mysqlRelease.id).storedName,
      `${mysqlRelease.id}.apk`,
    );
    assert.equal(
      fs.existsSync(path.join(mysqlReleasesDir, `${mysqlRelease.id}.apk`)),
      true,
    );
    const mysqlPublicReleases = await jsonFetch(`${base}/api/releases`);
    assert.equal(mysqlPublicReleases.status, 200);
    assert.equal(mysqlPublicReleases.body.total, 1);
    assert.equal(mysqlPublicReleases.body.items[0].id, mysqlRelease.id);
    const mysqlDownload = await fetch(`${base}${mysqlRelease.downloadUrl}`);
    assert.equal(mysqlDownload.status, 200);
    assert.equal(
      Buffer.from(await mysqlDownload.arrayBuffer()).equals(mysqlReleaseBytes),
      true,
    );

    const mysqlSpeechSave = await jsonFetch(`${base}/api/admin/speech`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({
        provider: 'azure',
        region: 'eastasia',
        prosody: false,
        maxAudioBytes: 1200000,
        maxDurationMs: 25000,
      }),
    });
    assert.equal(mysqlSpeechSave.status, 200);
    assert.equal(mysqlSpeechSave.body.speech.provider, 'azure');
    assert.equal(mysqlSpeechSave.body.speech.providerSource, 'db');
    assert.equal(mysqlSpeechSave.body.speech.region, 'eastasia');
    const mysqlStoredSpeech = (await store.getSiteSettings()).speech;
    assert.equal(mysqlStoredSpeech.provider, 'azure');
    assert.equal(mysqlStoredSpeech.region, 'eastasia');
    assert.equal(typeof mysqlStoredSpeech.updatedAt, 'string');
    const mysqlSpeechView = await jsonFetch(`${base}/api/admin/speech`, {
      headers: adminHeaders,
    });
    assert.equal(mysqlSpeechView.status, 200);
    assert.equal(mysqlSpeechView.body.storageType, 'mysql');
    assert.equal(mysqlSpeechView.body.speech.provider, 'azure');
    assert.equal(mysqlSpeechView.body.speech.regionSource, 'db');
    assert.equal(mysqlSpeechView.body.speech.maxAudioBytes, 1200000);
    assert.equal(mysqlSpeechView.body.speech.maxDurationMs, 25000);
    assert.ok(['none', 'env'].includes(mysqlSpeechView.body.speech.key.source));
    const mysqlReleasesAdmin = await jsonFetch(`${base}/api/admin/releases`, {
      headers: adminHeaders,
    });
    assert.equal(mysqlReleasesAdmin.status, 200);
    assert.equal(mysqlReleasesAdmin.body.storageType, 'mysql');
    assert.equal(mysqlReleasesAdmin.body.total, 1);
    assert.equal(mysqlReleasesAdmin.body.items[0].id, mysqlRelease.id);

    // Content status/list and audit/system endpoints use MySQL.
    const contentStatus = await jsonFetch(`${base}/api/admin/content/status`, {
      headers: adminHeaders,
    });
    assert.equal(contentStatus.status, 200);
    assert.equal(contentStatus.body.storageType, 'mysql');
    assert.equal(contentStatus.body.editable, true);
    assert.ok(contentStatus.body.summary.total >= 1);
    const contentList = await jsonFetch(
      `${base}/api/admin/content/stories?limit=3&offset=0`,
      { headers: adminHeaders },
    );
    assert.equal(contentList.status, 200);
    assert.equal(contentList.body.editable, true);
    assert.ok(contentList.body.items.length <= 3);

    const audit = await jsonFetch(`${base}/api/admin/audit?limit=50&offset=0`, {
      headers: adminHeaders,
    });
    assert.equal(audit.status, 200);
    const actions = new Set(audit.body.items.map((log) => log.action));
    for (const expected of ['user.update', 'user.reset_password', 'site.update']) {
      assert.ok(actions.has(expected), `mysql audit contains ${expected}`);
    }
    assert.ok(audit.body.items.every((log) => log.actorUsername === 'admin'));
    const auditFiltered = await jsonFetch(`${base}/api/admin/audit?action=site.update`, {
      headers: adminHeaders,
    });
    assert.equal(auditFiltered.body.total, 1);

    const system = await jsonFetch(`${base}/api/admin/system`, {
      headers: adminHeaders,
    });
    assert.equal(system.status, 200);
    assert.equal(system.body.storage.type, 'mysql');
    assert.equal(system.body.content.editable, true);
    assert.ok(system.body.stats.users.total >= 3);
    assert.ok(system.body.stats.auditLogs >= 3);
    assert.equal(system.body.schema.storageType, 'mysql');
    assert.equal(system.body.schema.currentVersion, SCHEMA_VERSION);
    assert.equal(system.body.schema.latestVersion, SCHEMA_VERSION);
    assert.equal(system.body.schema.upToDate, true);
    assert.equal(system.body.schema.pending.length, 0);

    // Authentication log capture/search/export in MySQL.
    const mysqlCsv = async (pathName) => {
      const res = await fetch(`${base}${pathName}`, { headers: adminHeaders });
      const buffer = Buffer.from(await res.arrayBuffer());
      return {
        status: res.status,
        contentType: res.headers.get('content-type') || '',
        disposition: res.headers.get('content-disposition') || '',
        hasBom: buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf,
        text: buffer.toString('utf8').replace(/^\uFEFF/, ''),
      };
    };
    const bulkReg = await jsonFetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'bulkuser01',
        password: 'BulkPass123',
        displayName: 'Bulk User',
      }),
    });
    assert.equal(bulkReg.status, 201);
    const bulkUserId = bulkReg.body.user.id;
    const mysqlAuthLogs = await jsonFetch(`${base}/api/admin/auth-logs?limit=50&offset=0`, {
      headers: adminHeaders,
    });
    assert.equal(mysqlAuthLogs.status, 200);
    assert.ok(mysqlAuthLogs.body.total >= 5);
    assert.ok(mysqlAuthLogs.body.stats.loginSuccess >= 2);
    assert.ok(mysqlAuthLogs.body.stats.loginFailed >= 1);
    assert.ok(mysqlAuthLogs.body.stats.registerSuccess >= 2);
    const mysqlFailedLogs = await jsonFetch(
      `${base}/api/admin/auth-logs?event=login&status=failed`,
      { headers: adminHeaders },
    );
    assert.ok(mysqlFailedLogs.body.items.length >= 1);
    assert.ok(mysqlFailedLogs.body.items.every((log) => log.event === 'login' && log.status === 'failed'));
    const mysqlBlockedLogs = await jsonFetch(
      `${base}/api/admin/auth-logs?event=login&status=blocked`,
      { headers: adminHeaders },
    );
    assert.ok(mysqlBlockedLogs.body.items.some((log) => log.username === username));
    const mysqlSearchedLogs = await jsonFetch(
      `${base}/api/admin/auth-logs?q=${encodeURIComponent(username)}`,
      { headers: adminHeaders },
    );
    assert.ok(mysqlSearchedLogs.body.items.some((log) => log.event === 'login' && log.username === username));
    const mysqlAuthCsv = await mysqlCsv('/api/admin/auth-logs/export?event=login');
    assert.equal(mysqlAuthCsv.status, 200);
    assert.match(mysqlAuthCsv.contentType, /text\/csv/);
    assert.ok(mysqlAuthCsv.hasBom);
    assert.ok(mysqlAuthCsv.text.includes('事件') && mysqlAuthCsv.text.includes('登录') && mysqlAuthCsv.text.includes('admin'));

    // Announcements CRUD + public visibility in MySQL.
    const mysqlAnnouncement = await jsonFetch(`${base}/api/admin/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({
        title: 'MySQL 公告',
        content: 'MySQL 站点公告内容',
        type: 'info',
        pinned: true,
        published: true,
      }),
    });
    assert.equal(mysqlAnnouncement.status, 201);
    const mysqlAnnouncementId = mysqlAnnouncement.body.announcement.id;
    const mysqlDraft = await jsonFetch(`${base}/api/admin/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ title: 'MySQL 草稿', content: '草稿内容', type: 'tip' }),
    });
    assert.equal(mysqlDraft.status, 201);
    const mysqlDraftId = mysqlDraft.body.announcement.id;
    const mysqlPublicAnnouncements = await jsonFetch(`${base}/api/announcements`);
    assert.equal(mysqlPublicAnnouncements.body.total, 1);
    assert.equal(mysqlPublicAnnouncements.body.items[0].title, 'MySQL 公告');
    const mysqlDraftList = await jsonFetch(`${base}/api/admin/announcements?status=draft`, {
      headers: adminHeaders,
    });
    assert.equal(mysqlDraftList.body.total, 1);
    assert.equal(mysqlDraftList.body.items[0].id, mysqlDraftId);
    const mysqlUnpublish = await jsonFetch(`${base}/api/admin/announcements/${mysqlAnnouncementId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ published: false }),
    });
    assert.equal(mysqlUnpublish.status, 200);
    assert.equal(mysqlUnpublish.body.announcement.published, false);
    assert.equal(mysqlUnpublish.body.announcement.publishedAt, null);
    const mysqlPublicEmpty = await jsonFetch(`${base}/api/announcements`);
    assert.equal(mysqlPublicEmpty.body.total, 0);
    const mysqlRepublish = await jsonFetch(`${base}/api/admin/announcements/${mysqlAnnouncementId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ published: true, title: 'MySQL 公告更新' }),
    });
    assert.equal(mysqlRepublish.status, 200);
    assert.equal(mysqlRepublish.body.announcement.title, 'MySQL 公告更新');
    assert.ok(mysqlRepublish.body.announcement.publishedAt);
    const mysqlDeleteDraft = await jsonFetch(`${base}/api/admin/announcements/${mysqlDraftId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(mysqlDeleteDraft.status, 200);
    const mysqlDeleteMissing = await jsonFetch(`${base}/api/admin/announcements/ann_missing`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(mysqlDeleteMissing.status, 404);

    // Site policy persistence + registration gate in MySQL.
    const mysqlPolicy = await jsonFetch(`${base}/api/admin/site`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({
        policy: { allowRegistration: false, maintenanceMode: true, maintenanceMessage: 'MySQL 维护公告' },
      }),
    });
    assert.equal(mysqlPolicy.status, 200);
    assert.equal(mysqlPolicy.body.policy.allowRegistration, false);
    assert.equal(mysqlPolicy.body.policy.maintenanceMode, true);
    const mysqlPublicPolicy = await jsonFetch(`${base}/api/site-info`);
    assert.equal(mysqlPublicPolicy.body.policy.allowRegistration, false);
    assert.equal(mysqlPublicPolicy.body.policy.maintenanceMessage, 'MySQL 维护公告');
    const mysqlBlockedRegister = await jsonFetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'blockeduser01', password: 'BlockedPass123' }),
    });
    assert.equal(mysqlBlockedRegister.status, 403);
    const mysqlBlockedRegisterLogs = await jsonFetch(
      `${base}/api/admin/auth-logs?event=register&status=blocked`,
      { headers: adminHeaders },
    );
    assert.ok(mysqlBlockedRegisterLogs.body.items.some((log) => log.username === 'blockeduser01'));
    const mysqlReopen = await jsonFetch(`${base}/api/admin/site`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({
        policy: { allowRegistration: true, maintenanceMode: false, maintenanceMessage: '' },
      }),
    });
    assert.equal(mysqlReopen.status, 200);
    assert.equal(mysqlReopen.body.policy.allowRegistration, true);

    // Bulk enable/disable/delete with self-protection + session revocation.
    const adminId = adminLogin.body.user.id;
    const mysqlBulkDisable = await jsonFetch(`${base}/api/admin/users/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ action: 'disable', ids: [bulkUserId, adminId, 'usr_missing'] }),
    });
    assert.equal(mysqlBulkDisable.status, 200);
    assert.equal(mysqlBulkDisable.body.changed, 1);
    assert.equal(mysqlBulkDisable.body.skipped.length, 2);
    const mysqlDisabledLogin = await jsonFetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bulkuser01', password: 'BulkPass123' }),
    });
    assert.equal(mysqlDisabledLogin.status, 403);
    const mysqlBulkEnable = await jsonFetch(`${base}/api/admin/users/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ action: 'enable', ids: [bulkUserId] }),
    });
    assert.equal(mysqlBulkEnable.status, 200);
    assert.equal(mysqlBulkEnable.body.changed, 1);
    const mysqlBulkDelete = await jsonFetch(`${base}/api/admin/users/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders },
      body: JSON.stringify({ action: 'delete', ids: [adminId, bulkUserId] }),
    });
    assert.equal(mysqlBulkDelete.status, 200);
    assert.equal(mysqlBulkDelete.body.changed, 1);
    assert.ok(mysqlBulkDelete.body.skipped.some((item) => item.id === adminId));

    // CSV exports & audit keyword search in MySQL.
    const mysqlUsersCsv = await mysqlCsv(`/api/admin/users/export?q=${encodeURIComponent(username)}`);
    assert.equal(mysqlUsersCsv.status, 200);
    assert.match(mysqlUsersCsv.disposition, /linguapulse-users-\d{8}\.csv/);
    assert.ok(mysqlUsersCsv.hasBom);
    assert.ok(mysqlUsersCsv.text.includes('用户名') && mysqlUsersCsv.text.includes(username));
    const mysqlAuditKeyword = await jsonFetch(
      `${base}/api/admin/audit?q=${encodeURIComponent('批量')}`,
      { headers: adminHeaders },
    );
    assert.ok(mysqlAuditKeyword.body.total >= 2);
    assert.ok(mysqlAuditKeyword.body.items.every((log) => /批量/.test(log.detail)));
    const mysqlAuditCsv = await mysqlCsv('/api/admin/audit/export?action=announcement.create');
    assert.equal(mysqlAuditCsv.status, 200);
    assert.ok(mysqlAuditCsv.hasBom);
    assert.ok(mysqlAuditCsv.text.includes('announcement.create') && mysqlAuditCsv.text.includes('MySQL 公告'));

    // Dashboard overview aggregates MySQL stats, trends and recent lists.
    const mysqlOverview = await jsonFetch(`${base}/api/admin/overview`, {
      headers: adminHeaders,
    });
    assert.equal(mysqlOverview.status, 200);
    assert.equal(mysqlOverview.body.trends.days.length, 7);
    for (const key of ['registrations', 'logins', 'loginFailures', 'attempts']) {
      assert.equal(mysqlOverview.body.trends[key].length, 7);
    }
    assert.ok(mysqlOverview.body.trends.registrations.reduce((a, b) => a + b, 0) >= 3);
    assert.ok(mysqlOverview.body.trends.logins.reduce((a, b) => a + b, 0) >= 3);
    assert.ok(mysqlOverview.body.trends.loginFailures.reduce((a, b) => a + b, 0) >= 2);
    assert.ok(mysqlOverview.body.trends.attempts.reduce((a, b) => a + b, 0) >= 1);
    assert.equal(mysqlOverview.body.stats.announcements, 1);
    assert.equal(mysqlOverview.body.announcements.published, 1);
    assert.ok(mysqlOverview.body.recentUsers.length >= 1);
    assert.ok(mysqlOverview.body.recentAudit.length >= 1);
    assert.ok(mysqlOverview.body.recentAuth.length >= 1);
    assert.equal(mysqlOverview.body.recentAnnouncements.length, 1);
    assert.equal(mysqlOverview.body.policy.allowRegistration, true);
    assert.equal(mysqlOverview.body.schema.currentVersion, SCHEMA_VERSION);

    // Non-admin callers remain locked out of the new endpoints.
    const mysqlUserHeaders = { Authorization: `Bearer ${newLogin.body.token}` };
    for (const pathName of ['/api/admin/auth-logs', '/api/admin/overview', '/api/admin/announcements', '/api/admin/users/export', '/api/admin/audit/export']) {
      const forbidden = await fetch(`${base}${pathName}`, { headers: mysqlUserHeaders });
      assert.equal(forbidden.status, 403, `mysql ${pathName} must require admin`);
    }
    const mysqlForbiddenBulk = await fetch(`${base}/api/admin/users/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...mysqlUserHeaders },
      body: JSON.stringify({ action: 'enable', ids: [target.id] }),
    });
    assert.equal(mysqlForbiddenBulk.status, 403);

    // Persistence check in MySQL storage.
    const [[mysqlAuthCount]] = await store.pool.query('SELECT COUNT(*) AS c FROM auth_logs');
    assert.ok(Number(mysqlAuthCount.c) >= 10);
    const [[mysqlAnnouncementCount]] = await store.pool.query('SELECT COUNT(*) AS c FROM announcements');
    assert.equal(Number(mysqlAnnouncementCount.c), 1);
    assert.equal((await store.getSitePolicy()).allowRegistration, true);

    // Architecture status endpoint and idempotent no-op upgrade.
    const schemaGet = await jsonFetch(`${base}/api/admin/schema`, {
      headers: adminHeaders,
    });
    assert.equal(schemaGet.status, 200);
    assert.equal(schemaGet.body.schema.currentVersion, SCHEMA_VERSION);
    assert.equal(schemaGet.body.schema.pending.length, 0);
    const noopUpgrade = await jsonFetch(`${base}/api/admin/schema/upgrade`, {
      method: 'POST',
      headers: adminHeaders,
    });
    assert.equal(noopUpgrade.status, 200);
    assert.equal(noopUpgrade.body.ok, true);
    assert.equal(noopUpgrade.body.fromVersion, SCHEMA_VERSION);
    assert.equal(noopUpgrade.body.toVersion, SCHEMA_VERSION);
    assert.equal(noopUpgrade.body.applied.length, 0);
    assert.equal(noopUpgrade.body.upToDate, true);

    // Simulate pending migrations v4..v9 while the server is running.
    await store.pool.query('DELETE FROM schema_migrations WHERE version >= 4');
    await store.pool.query(
      'ALTER TABLE content_seed_state DROP COLUMN content_fingerprint',
    );
    await store.pool.query('DROP TABLE auth_logs');
    await store.pool.query('DROP TABLE announcements');
    await store.pool.query('DROP TABLE learning_events');
    await store.pool.query('ALTER TABLE users DROP COLUMN plan');
    await store.pool.query('ALTER TABLE users DROP COLUMN preferred_voice, DROP COLUMN preferred_reading_voice, DROP COLUMN preferred_dialogue_voice, DROP COLUMN preferred_chinese_voice');
    const pendingSystem = await jsonFetch(`${base}/api/admin/system`, {
      headers: adminHeaders,
    });
    assert.equal(pendingSystem.status, 200);
    assert.equal(pendingSystem.body.schema.currentVersion, 3);
    assert.equal(pendingSystem.body.schema.upToDate, false);
    assert.deepEqual(
      pendingSystem.body.schema.pending.map((migration) => migration.version),
      [4, 5, 6, 7, 8, 9, 10, 11, 12],
    );

    // Non-admin callers cannot trigger an architecture upgrade.
    const forbiddenUpgrade = await jsonFetch(`${base}/api/admin/schema/upgrade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${newLogin.body.token}` },
    });
    assert.equal(forbiddenUpgrade.status, 403);

    const upgrade = await jsonFetch(`${base}/api/admin/schema/upgrade`, {
      method: 'POST',
      headers: adminHeaders,
    });
    assert.equal(upgrade.status, 200);
    assert.equal(upgrade.body.ok, true);
    assert.equal(upgrade.body.fromVersion, 3);
    assert.equal(upgrade.body.toVersion, SCHEMA_VERSION);
    assert.deepEqual(
      upgrade.body.applied.map((migration) => migration.version),
      [4, 5, 6, 7, 8, 9, 10, 11, 12],
    );
    assert.equal(upgrade.body.schema.currentVersion, SCHEMA_VERSION);
    assert.equal(upgrade.body.schema.upToDate, true);
    assert.equal(upgrade.body.schema.pending.length, 0);
    const [restoredColumn] = await store.pool.query(
      "SHOW COLUMNS FROM content_seed_state LIKE 'content_fingerprint'",
    );
    assert.equal(restoredColumn.length, 1);
    const [rebuiltAuthLogs] = await store.pool.query(
      "SHOW TABLES LIKE 'auth_logs'",
    );
    assert.equal(rebuiltAuthLogs.length, 1);
    const [rebuiltAnnouncements] = await store.pool.query(
      "SHOW TABLES LIKE 'announcements'",
    );
    assert.equal(rebuiltAnnouncements.length, 1);
    const [rebuiltLearningEvents] = await store.pool.query(
      "SHOW TABLES LIKE 'learning_events'",
    );
    assert.equal(rebuiltLearningEvents.length, 1);
    const [rebuiltPlanColumn] = await store.pool.query(
      "SHOW COLUMNS FROM users LIKE 'plan'",
    );
    assert.equal(rebuiltPlanColumn.length, 1);
    assert.equal(rebuiltPlanColumn[0].Default, 'free');
    const repeatUpgrade = await jsonFetch(`${base}/api/admin/schema/upgrade`, {
      method: 'POST',
      headers: adminHeaders,
    });
    assert.equal(repeatUpgrade.status, 200);
    assert.equal(repeatUpgrade.body.applied.length, 0);
    assert.equal(repeatUpgrade.body.upToDate, true);
    const schemaAudit = await jsonFetch(
      `${base}/api/admin/audit?action=schema.upgrade`,
      { headers: adminHeaders },
    );
    assert.equal(schemaAudit.status, 200);
    assert.ok(schemaAudit.body.total >= 3);
    assert.ok(schemaAudit.body.items.some((log) => log.detail.includes('v4')));

    // The victim owns a wordbook row so the cascade check below is real.
    // This must happen BEFORE the DELETE — the FK rejects rows for users
    // that no longer exist.
    await store.saveWordbook(target.id, [
      { word: 'cascade-check', mistakes: 1, lastAt: new Date().toISOString() },
    ]);

    const removed = await fetch(`${base}/api/admin/users/${target.id}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(removed.status, 200);

    const auditAfterDelete = await jsonFetch(`${base}/api/admin/audit?action=user.delete`, {
      headers: adminHeaders,
    });
    assert.equal(auditAfterDelete.body.total, 1);
    assert.equal(auditAfterDelete.body.items[0].targetId, target.id);

    for (const table of ['users', 'attempts', 'user_progress', 'user_settings', 'user_wordbooks', 'custom_lessons', 'learning_events']) {
      const column = table === 'users' ? 'id' : 'user_id';
      const [[row]] = await store.pool.query(
        `SELECT COUNT(*) AS c FROM \`${table}\` WHERE \`${column}\` = ?`,
        [target.id],
      );
      assert.equal(Number(row.c), 0, `${table} rows must be cascaded`);
    }
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await store.close().catch(() => {});
    await temp.drop();
    if (previousReleasesDir === undefined) delete process.env.CLIENT_RELEASES_DIR;
    else process.env.CLIENT_RELEASES_DIR = previousReleasesDir;
    fs.rmSync(mysqlReleasesDir, { recursive: true, force: true });
  }
});

test('mysql: JSON -> MySQL migration is complete and idempotent', { skip: skipReason }, async () => {
  const temp = await createTempDatabase();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-migrate-'));
  const fixturePath = path.join(workDir, 'db.json');
  const salt = crypto.randomBytes(16).toString('hex');
  const userId = 'usr_migrate_test';
  const fixture = {
    users: [
      {
        id: userId,
        username: 'migrated',
        usernameLower: 'migrated',
        passwordSalt: salt,
        passwordHash: crypto.scryptSync('pass1234', salt, 64).toString('hex'),
        token: 'tok_migrated',
        tokens: ['tok_migrated'],
        role: 'user',
        displayName: '迁移用户',
        email: 'migrated@example.com',
        avatarColor: '#2563eb',
        targetLevel: 'B1',
        dailyGoalXp: 50,
        createdAt: '2026-12-01T00:00:00.000Z',
        lastLoginAt: null,
      },
    ],
    attempts: [
      {
        id: 'att_migrate_1',
        userId,
        clientAttemptId: 'migrate-1',
        sentenceId: 'lesson_01',
        mode: 'dictation',
        difficulty: 'B1',
        overallScore: 90,
        accuracyScore: 90,
        fluencyScore: 90,
        completenessScore: 100,
        prosodyScore: 85,
        weakPhonemes: [],
        localDate: '2026-12-01',
        recognizedText: 'Test',
        referenceText: 'Test',
        latencyMs: 1200,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ],
    progressByUser: {
      [userId]: { totalXp: 15, hintTokens: 3, activityByDate: { '2026-12-01': 15 } },
    },
    settingsByUser: {
      [userId]: { routingMode: 'hybrid', updatedAt: '2026-12-01T08:00:00.000Z' },
    },
    customLessonsByUser: {
      [userId]: [
        {
          id: 'custom-migrate-1',
          text: 'Practice makes perfect.',
          translation: '熟能生巧。',
          ipa: '/ˈpræktɪs meɪks ˈpɜːrfɪkt/',
          difficulty: 'B1',
          category: '自定义练习',
          cues: [],
          createdAt: '2026-12-01T08:00:00.000Z',
          updatedAt: '2026-12-01T08:00:00.000Z',
        },
      ],
    },
  };
  fs.writeFileSync(fixturePath, JSON.stringify(fixture), 'utf8');

  try {
    for (let run = 1; run <= 2; run++) {
      const result = spawnSync(
        process.execPath,
        ['scripts/migrate_json_to_mysql.js'],
        {
          cwd: SERVER_ROOT,
          env: { ...process.env, MYSQL_URL: temp.dbUrl, DB_PATH: fixturePath },
          encoding: 'utf8',
        },
      );
      assert.equal(
        result.status,
        0,
        `migration run ${run} failed: ${result.stderr || result.stdout}`,
      );
      if (run === 1) {
        assert.match(result.stdout, /users 1\/1/);
        assert.match(result.stdout, /attempts 1\/1/);
      } else {
        assert.match(result.stdout, /users 0\/1/);
        assert.match(result.stdout, /attempts 0\/1/);
      }
    }

    const conn = await mysql.createConnection(temp.dbUrl);
    try {
      const count = async (table) => {
        const [[row]] = await conn.query(`SELECT COUNT(*) AS c FROM \`${table}\``);
        return Number(row.c);
      };
      assert.equal(await count('users'), 1);
      assert.equal(await count('attempts'), 1);
      assert.equal(await count('user_progress'), 1);
      assert.equal(await count('user_settings'), 1);
      assert.equal(await count('custom_lessons'), 1);
    } finally {
      await conn.end();
    }
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
    await temp.drop();
  }
});

test('mysql: wordbook store merges per word, caps payloads and cascades on user delete', { skip: skipReason }, async () => {
  const temp = await createTempDatabase();
  const store = new MysqlStore(temp.dbUrl);
  try {
    await store.init();
    const user = await store.createUser({
      username: 'wordbook-my',
      password: 'pass1234',
      role: 'user',
      email: '',
      displayName: 'Wordbook User',
    });

    // Empty copy before the first save.
    assert.equal(await store.getWordbook(user.id), null);

    // Malformed entries are dropped, good ones are normalized.
    const first = await store.saveWordbook(user.id, [
      { word: '  Apple  ', mistakes: 2, lastAt: '2026-03-01T00:00:00.000Z' },
      { word: '!!!', mistakes: 1, lastAt: '2026-03-01T00:00:00.000Z' },
    ]);
    assert.deepEqual(first.words.map((entry) => entry.word), ['apple']);

    // Second save merges per word instead of replacing.
    const second = await store.saveWordbook(user.id, [
      { word: 'apple', mistakes: 7, lastAt: '2026-03-05T00:00:00.000Z', mastered: true, masteredAt: '2026-03-05T08:00:00.000Z' },
      { word: 'fig', mistakes: 1, lastAt: '2026-03-06T00:00:00.000Z' },
    ]);
    const byWord = Object.fromEntries(second.words.map((entry) => [entry.word, entry]));
    assert.equal(Object.keys(byWord).length, 2);
    assert.equal(byWord.apple.mistakes, 7);
    assert.equal(byWord.apple.mastered, true);
    assert.ok(byWord.fig);

    // Idempotent replay changes nothing.
    const replay = await store.saveWordbook(user.id, [
      { word: 'apple', mistakes: 7, lastAt: '2026-03-05T00:00:00.000Z', mastered: true, masteredAt: '2026-03-05T08:00:00.000Z' },
      { word: 'fig', mistakes: 1, lastAt: '2026-03-06T00:00:00.000Z' },
    ]);
    assert.deepEqual(replay.words, second.words);

    // The row persists across store reloads (same database).
    const reloaded = new MysqlStore(temp.dbUrl);
    try {
      await reloaded.init();
      const doc = await reloaded.getWordbook(user.id);
      assert.deepEqual(doc.words, second.words);
    } finally {
      await reloaded.close().catch(() => {});
    }

    // Deleting the user cascades the wordbook row away.
    await store.deleteUser(user.id);
    const [[remaining]] = await store.pool.query(
      'SELECT COUNT(*) AS c FROM user_wordbooks WHERE user_id = ?',
      [user.id],
    );
    assert.equal(Number(remaining.c), 0);
  } finally {
    await store.close().catch(() => {});
    await temp.drop();
  }
});
