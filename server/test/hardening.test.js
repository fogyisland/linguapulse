import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CloudStore } from '../src/store.js';
import { startServer } from '../src/app.js';
import { LoginRateLimiter } from '../src/auth_guard.js';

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

import { assessSpeakingTranscript } from '../src/speaking_scorer.js';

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
