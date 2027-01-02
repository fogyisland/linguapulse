import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { CloudStore } from '../src/store.js';
import { clearWordListCache } from '../src/word_lists.js';
import { evaluateUserProficiency } from '../src/evaluator.js';
import { deriveProgress } from '../src/progress_engine.js';
import { startServer } from '../src/app.js';
import {
  computeNextRunMs,
  fetchEdgeVoiceCatalog,
  normalizeVoiceEntries,
  readVoiceCatalog,
  refreshVoiceCatalog,
} from '../src/voice_catalog.js';
import {
  MAX_RELEASE_BYTES,
  receiveReleaseUpload,
} from '../src/client_releases.js';
import { LoginRateLimiter } from '../src/auth_guard.js';
import {
  buildAiReplyMessages,
  extractAiReplyJson,
  generateSceneAiReply,
  isSceneAiEligible,
  validateAiReplyRequest,
} from '../src/scene_ai.js';
import { generateSecMsGec } from '../src/edge_tts_drm.js';
import { buildSsml, formatVoiceName } from '../src/edge_tts.js';
import { SCHEMA_VERSION } from '../src/schema_migrations.js';
import {
  assessSpeech,
  getSpeechCapabilities,
  getSpeechConfig,
  parseAzureAssessment,
  resetSpeechRateLimit,
  SpeechAssessmentError,
} from '../src/speech_assessment.js';

function createTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-cloud-'));
  return {
    dir,
    store: new CloudStore(path.join(dir, 'db.json')),
  };
}

test('rigorous evaluator gates CEFR levels by sample breadth & difficulty', () => {
  const now = new Date('2026-12-23T04:00:00Z');
  // Single high-score A2 attempt cannot jump to B2/C1
  const single = evaluateUserProficiency(
    [
      {
        sentenceId: 'lesson_06',
        mode: 'pronunciation',
        difficulty: 'A2',
        accuracyScore: 95,
        fluencyScore: 95,
        completenessScore: 100,
        prosodyScore: 92,
        weakPhonemes: [],
        createdAt: now.toISOString(),
      },
    ],
    now,
  );
  assert.equal(single.cefrLevel, 'A2');
  assert.equal(single.confidence, 0.13);

  // 5 attempts including B2 >= 75 unlocks B2
  const b2Attempts = [
    {
      sentenceId: 'l1',
      mode: 'dictation',
      difficulty: 'B1',
      accuracyScore: 86,
      createdAt: now.toISOString(),
    },
    {
      sentenceId: 'l2',
      mode: 'pronunciation',
      difficulty: 'B2',
      accuracyScore: 88,
      fluencyScore: 84,
      completenessScore: 95,
      prosodyScore: 82,
      weakPhonemes: ['/θ/', '/ð/'],
      createdAt: now.toISOString(),
    },
    {
      sentenceId: 'l3',
      mode: 'pronunciation',
      difficulty: 'B2',
      accuracyScore: 90,
      fluencyScore: 88,
      completenessScore: 100,
      prosodyScore: 86,
      weakPhonemes: ['/θ/'],
      createdAt: now.toISOString(),
    },
    {
      sentenceId: 'l4',
      mode: 'dictation',
      difficulty: 'B2',
      accuracyScore: 92,
      createdAt: now.toISOString(),
    },
  ];
  const b2Eval = evaluateUserProficiency(b2Attempts, now);
  assert.equal(b2Eval.cefrLevel, 'B2');
  assert.equal(b2Eval.weakPhonemes[0], '/θ/');
  assert.ok(b2Eval.listeningScore > 85);
  assert.ok(b2Eval.speakingScore > 84);
});

test('progress engine derives XP, combo, quests and streak from attempts', () => {
  const today = '2026-12-23';
  const yesterday = '2026-12-22';
  const attempts = [
    {
      sentenceId: 'l1',
      mode: 'dictation',
      difficulty: 'B1',
      accuracyScore: 90,
      localDate: yesterday,
      createdAt: `${yesterday}T10:00:00Z`,
    },
    {
      sentenceId: 'l2',
      mode: 'pronunciation',
      difficulty: 'B2',
      overallScore: 88,
      localDate: today,
      createdAt: `${today}T10:00:00Z`,
    },
    {
      sentenceId: 'l3',
      mode: 'pronunciation',
      difficulty: 'B2',
      overallScore: 91,
      localDate: today,
      createdAt: `${today}T10:05:00Z`,
    },
    {
      sentenceId: 'l4',
      mode: 'dictation',
      difficulty: 'B1',
      accuracyScore: 40,
      localDate: today,
      createdAt: `${today}T10:10:00Z`,
    },
  ];

  const progress = deriveProgress(attempts, {
    now: new Date(`${today}T12:00:00Z`),
    economic: { hintTokens: 3, freezeCards: 1, dailyGoalXp: 50 },
  });

  // dictation pass (15) + speaking pass with new best (30) + speaking new
  // best at x1.5 combo (45) + dictation fail at x1.5 combo (8)
  assert.equal(progress.totalXp, 98);
  assert.equal(progress.streakDays, 2);
  assert.equal(progress.comboCount, 0);
  assert.equal(progress.hintTokens, 3);
  assert.equal(progress.freezeCards, 1);
  assert.equal(progress.bestScoresBySentence.l3, 91);
  assert.ok(progress.completedSentenceIds.includes('l2'));
  assert.ok(progress.completedSentenceIds.includes('l3'));
  assert.ok(progress.reviewSentenceIds.includes('l4'));
  assert.equal(progress.activityByDate[yesterday], 15);
  assert.equal(progress.activityByDate[today], 83);

  const quest = (id) => progress.dailyQuests.find((q) => q.id === id);
  assert.equal(quest('quest_dictation').currentCount, 1);
  assert.equal(quest('quest_speaking').currentCount, 1);
  assert.equal(quest('quest_combo').currentCount, 2);
});

test('progress engine keeps the cloud authoritative over client counters', () => {
  const today = '2026-12-23';
  const progress = deriveProgress(
    [
      {
        sentenceId: 'l1',
        mode: 'dictation',
        accuracyScore: 95,
        localDate: today,
        createdAt: `${today}T09:00:00Z`,
      },
    ],
    {
      now: new Date(`${today}T10:00:00Z`),
      economic: { totalXp: 99999, streakDays: 999, hintTokens: 7 },
    },
  );

  // Client-reported totals/streak are ignored; only spendable counters are
  // taken from the client.
  assert.equal(progress.totalXp, 15);
  assert.equal(progress.streakDays, 1);
  assert.equal(progress.hintTokens, 7);
});

test('graded resources and user profile endpoints', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // Vocabulary is graded and filterable.
    const vocab = await (await fetch(`${baseUrl}/api/resources/vocabulary?level=B2&limit=5`)).json();
    assert.equal(vocab.items.length, 5);
    assert.ok(vocab.items.every((v) => v.level === 'B2'));
    assert.ok(vocab.total >= 20);
    assert.ok(vocab.items[0].example && vocab.items[0].ipa);

    const search = await (await fetch(`${baseUrl}/api/resources/vocabulary?q=articulate`)).json();
    assert.equal(search.total, 1);
    assert.equal(search.items[0].word, 'articulate');

    // Stories are graded and readable sentence by sentence.
    const stories = await (await fetch(`${baseUrl}/api/resources/stories?level=A2`)).json();
    assert.ok(stories.total >= 2);
    const storyId = stories.items[0].id;
    const story = await (await fetch(`${baseUrl}/api/resources/stories/${storyId}`)).json();
    assert.ok(story.story.sentences.length >= 6);
    assert.ok(story.story.sentences[0].translation);
    assert.ok(story.story.attribution.license.startsWith('CC-'));
    assert.ok(story.story.attribution.illustrator);
    // Real picture books ship per-page illustrations.
    assert.ok(story.story.sentences.some((s) => s.image));

    const overview = await (await fetch(`${baseUrl}/api/resources/overview`)).json();
    assert.ok(overview.curriculum >= 42);
    assert.equal(overview.vocabulary.A2 + overview.vocabulary.B1 + overview.vocabulary.B2 + overview.vocabulary.C1, 128);
    // Content seeds (picture books / stories) ship as static resources and
    // must never be dropped by account/seed hardening.
    assert.ok(overview.stories.total >= 600);
    // Bundled seeds are released as content pack v1.0.
    assert.equal(overview.contentVersion, '1.0');
    assert.equal(overview.content.version, '1.0');
    assert.equal(overview.content.releaseDate, '2026-12-25');
    assert.equal(overview.content.counts.curriculumLessons, 42);
    assert.equal(overview.content.counts.vocabulary, 128);
    assert.equal(overview.content.counts.stories, overview.stories.total);
    assert.equal(overview.content.counts.storySentences, 7282);
    assert.equal(overview.content.counts.storyTopics, 16);
    assert.deepEqual(overview.content.storiesByLevel, overview.stories.byLevel);
    assert.equal(
      overview.content.hashes.stories,
      '18f428803d345d2661ed1ae0ecaa990a22adc4d756bcb9235e10ccdf993f55d3',
    );
    assert.match(overview.content.hashes.content, /^[0-9a-f]{64}$/);

    const greVocab = await (await fetch(`${baseUrl}/api/resources/vocabulary?track=gre`)).json();
    assert.ok(greVocab.total >= 12);

    // Profile endpoint returns per-user info, level and stats.
    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'profileuser', password: 'pass1234' }),
      })
    ).json();
    await fetch(`${baseUrl}/api/sync/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${reg.token}`,
      },
      body: JSON.stringify({
        attempts: [
          {
            clientAttemptId: 'p1',
            sentenceId: 'lesson_01',
            mode: 'dictation',
            difficulty: 'B1',
            overallScore: 90,
            accuracyScore: 90,
            localDate: '2026-12-23',
          },
        ],
        progress: {},
      }),
    });
    const profile = await (
      await fetch(`${baseUrl}/api/users/me/profile`, {
        headers: { Authorization: `Bearer ${reg.token}` },
      })
    ).json();
    assert.equal(profile.user.username, 'profileuser');
    assert.equal(profile.stats.totalAttempts, 1);
    assert.ok(profile.level.cefrLevel);
    assert.ok(profile.progress.totalXp > 0);
    assert.ok(profile.user.createdAt);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('account centre: profile, password change, admin user management', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'profileuser',
          password: 'pass1234',
          displayName: '小美',
          email: 'me@example.com',
        }),
      })
    ).json();
    assert.equal(reg.user.displayName, '小美');
    assert.equal(reg.user.role, 'user');
    assert.equal(reg.user.email, 'me@example.com');
    assert.ok(!reg.user.passwordHash, 'public user must never expose the hash');

    const headers = { Authorization: `Bearer ${reg.token}` };

    // Profile update persists.
    const updated = await (
      await fetch(`${baseUrl}/api/users/me/profile`, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: '明明', targetLevel: 'C1', dailyGoalXp: 80, avatarColor: '#0d9488' }),
      })
    ).json();
    assert.equal(updated.user.displayName, '明明');
    assert.equal(updated.user.targetLevel, 'C1');
    assert.equal(updated.user.dailyGoalXp, 80);
    assert.equal(updated.user.avatarColor, '#0d9488');

    // Wrong current password is rejected.
    const badPwd = await (
      await fetch(`${baseUrl}/api/users/me/password`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: 'wrong', newPassword: 'newpass123' }),
      })
    ).json();
    assert.ok(badPwd.error);

    // Correct password change invalidates old sessions.
    const pwdRes = await fetch(`${baseUrl}/api/users/me/password`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: 'pass1234', newPassword: 'newpass123' }),
    });
    const pwd = await pwdRes.json();
    assert.equal(pwd.ok, true);
    assert.ok(pwd.token);

    const oldTokenRes = await fetch(`${baseUrl}/api/users/me/profile`, { headers });
    assert.equal(oldTokenRes.status, 401, 'old token must be revoked after a password change');

    const newHeaders = { Authorization: `Bearer ${pwd.token}` };
    const profile = await (await fetch(`${baseUrl}/api/users/me/profile`, { headers: newHeaders })).json();
    assert.equal(profile.user.displayName, '明明');

    // Non-admin cannot access the admin console.
    const forbidden = await fetch(`${baseUrl}/api/admin/users`, { headers: newHeaders });
    assert.equal(forbidden.status, 403);

    // Admin manages users.
    const admin = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'adminuser', password: 'admin1234' }),
      })
    ).json();
    store.findUserByUsername('adminuser').role = 'admin';
    store._save();

    const list = await (
      await fetch(`${baseUrl}/api/admin/users`, {
        headers: { Authorization: `Bearer ${admin.token}` },
      })
    ).json();
    assert.ok(list.users.length >= 2);
    assert.ok(list.users.every((u) => !u.passwordHash));

    const victim = list.users.find((u) => u.username === 'profileuser');
    const del = await fetch(`${baseUrl}/api/admin/users/${victim.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${admin.token}` },
    });
    assert.equal(del.status, 200);

    const after = await (await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Authorization: `Bearer ${admin.token}` },
    })).json();
    assert.ok(!after.users.some((u) => u.username === 'profileuser'));
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('picture-book content edits are admin-only and read-only in JSON storage mode', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const list = await (await fetch(`${baseUrl}/api/resources/stories?limit=1`)).json();
    assert.ok(list.total >= 600);
    const storyId = list.items[0].id;
    const editUrl = `${baseUrl}/api/admin/content/stories/${encodeURIComponent(storyId)}`;
    const sentenceUrl = `${editUrl}/sentences/0`;

    const reader = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'reader01', password: 'pass1234' }),
      })
    ).json();
    const admin = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'contentadmin', password: 'pass1234' }),
      })
    ).json();
    store.findUserByUsername('contentadmin').role = 'admin';
    store._save();
    const readerHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${reader.token}` };
    const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` };

    // Anonymous and non-admin callers are rejected before touching content.
    const anon = await fetch(editUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: 'tampered' }),
    });
    assert.equal(anon.status, 401);
    const forbiddenStory = await fetch(editUrl, {
      method: 'PUT',
      headers: readerHeaders,
      body: JSON.stringify({ summary: 'tampered' }),
    });
    assert.equal(forbiddenStory.status, 403);
    const forbiddenSentence = await fetch(sentenceUrl, {
      method: 'PUT',
      headers: readerHeaders,
      body: JSON.stringify({ text: 'tampered' }),
    });
    assert.equal(forbiddenSentence.status, 403);

    // JSON mode keeps the bundled seed read-only: valid admin edits fail loudly.
    const editStory = await fetch(editUrl, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ summary: 'tampered' }),
    });
    assert.equal(editStory.status, 409);
    const editStoryBody = await editStory.json();
    assert.match(editStoryBody.error, /MySQL/);
    const editSentence = await fetch(sentenceUrl, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ text: 'tampered' }),
    });
    assert.equal(editSentence.status, 409);
    assert.match((await editSentence.json()).error, /只读/);

    // Content served afterwards is unchanged.
    const detail = await (await fetch(`${baseUrl}/api/resources/stories/${encodeURIComponent(storyId)}`)).json();
    assert.notEqual(detail.story.summary, 'tampered');
    assert.notEqual(detail.story.sentences[0].text, 'tampered');
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('password policy, login throttling and token expiry are enforced', async () => {
  const { dir, store } = createTempStore();
  const limiter = new LoginRateLimiter({
    maxFailures: 2,
    ipMaxFailures: 5,
    windowMs: 60000,
  });
  const server = await startServer({
    store,
    port: 0,
    host: '127.0.0.1',
    loginLimiter: limiter,
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const login = (username, password) =>
    fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

  try {
    // Weak passwords (< 8 chars) are rejected at registration.
    const weak = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'short12' }),
    });
    assert.equal(weak.status, 400);
    assert.ok((await weak.json()).error.includes('8'));

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'pass1234' }),
    });
    assert.equal(regRes.status, 201);
    const reg = await regRes.json();
    assert.ok(reg.token);
    assert.ok(Date.parse(reg.expiresAt) > Date.now());

    // The issued token works until its expiry passes.
    const headers = { Authorization: `Bearer ${reg.token}` };
    const active = await fetch(`${baseUrl}/api/users/me/profile`, { headers });
    assert.equal(active.status, 200);

    const user = store.findUserByUsername('alice');
    user.tokenExpiresAt = new Date(Date.now() - 1000).toISOString();
    store._save();
    assert.equal(store.findUserByToken(reg.token), null);
    const expired = await fetch(`${baseUrl}/api/users/me/profile`, { headers });
    assert.equal(expired.status, 401);

    // A new login issues a fresh token without reviving the expired one.
    const relogin = await login('alice', 'pass1234');
    assert.equal(relogin.status, 200);
    const reloginBody = await relogin.json();
    assert.notEqual(reloginBody.token, reg.token);
    assert.equal(store.findUserByToken(reg.token), null);
    const freshHeaders = { Authorization: `Bearer ${reloginBody.token}` };
    assert.equal(
      (await fetch(`${baseUrl}/api/users/me/profile`, { headers: freshHeaders })).status,
      200,
    );

    // Password changes also require 8+ characters.
    const weakChange = await fetch(`${baseUrl}/api/users/me/password`, {
      method: 'POST',
      headers: { ...freshHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: 'pass1234', newPassword: 'short12' }),
    });
    assert.equal(weakChange.status, 400);
    assert.ok((await weakChange.json()).error.includes('8'));

    // Repeated failures are throttled with 429 + Retry-After.
    assert.equal((await login('alice', 'wrongpass1')).status, 401);
    assert.equal((await login('alice', 'wrongpass1')).status, 401);
    const blocked = await login('alice', 'pass1234');
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);
    assert.ok((await blocked.json()).retryAfterSeconds > 0);

    // Other usernames are unaffected by alice's throttle.
    assert.equal((await login('nobody', 'wrongpass1')).status, 401);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CORS only echoes explicitly allow-listed origins', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const previous = process.env.ALLOWED_ORIGINS;
  try {
    delete process.env.ALLOWED_ORIGINS;
    const defaultRes = await fetch(`${baseUrl}/api/resources/overview`, {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(defaultRes.headers.get('access-control-allow-origin'), null);

    process.env.ALLOWED_ORIGINS = 'https://app.example, https://admin.example/';
    const allowed = await fetch(`${baseUrl}/api/resources/overview`, {
      headers: { Origin: 'https://app.example' },
    });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://app.example');
    assert.equal(allowed.headers.get('vary'), 'Origin');

    const denied = await fetch(`${baseUrl}/api/resources/overview`, {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(denied.headers.get('access-control-allow-origin'), null);

    // A wildcard configuration is ignored rather than reflected.
    process.env.ALLOWED_ORIGINS = '*';
    const wildcard = await fetch(`${baseUrl}/api/resources/overview`, {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(wildcard.headers.get('access-control-allow-origin'), null);

    // Static assets never advertise wildcard CORS.
    const asset = await fetch(`${baseUrl}/assets/missing.png`);
    assert.equal(asset.headers.get('access-control-allow-origin'), null);
  } finally {
    if (previous === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = previous;
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('daily practice is deterministic per day and marks completion', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'daily', password: 'pass1234' }),
    });
    const { token } = await regRes.json();

    const day1 = await (
      await fetch(`${baseUrl}/api/daily-practice?date=2026-12-23&count=3`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json();
    assert.equal(day1.items.length, 3);
    assert.equal(day1.date, '2026-12-23');
    assert.equal(day1.completedCount, 0);

    // Same day -> same selection (deterministic across devices).
    const day1Again = await (
      await fetch(`${baseUrl}/api/daily-practice?date=2026-12-23&count=3`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json();
    assert.deepEqual(
      day1.items.map((i) => i.sentenceId),
      day1Again.items.map((i) => i.sentenceId),
    );

    // Different day -> different selection.
    const day2 = await (
      await fetch(`${baseUrl}/api/daily-practice?date=2026-12-24&count=3`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json();
    assert.notDeepEqual(
      day1.items.map((i) => i.sentenceId),
      day2.items.map((i) => i.sentenceId),
    );

    // Completing a sentence marks it as done for that day.
    const target = day1.items[0];
    await fetch(`${baseUrl}/api/sync/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        attempts: [
          {
            clientAttemptId: 'daily-1',
            sentenceId: target.sentenceId,
            mode: 'dictation',
            difficulty: target.difficulty,
            overallScore: 92,
            accuracyScore: 92,
            localDate: '2026-12-23',
          },
        ],
        progress: {},
      }),
    });
    const after = await (
      await fetch(`${baseUrl}/api/daily-practice?date=2026-12-23&count=3`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json();
    assert.equal(after.completedCount, 1);
    const updated = after.items.find((i) => i.sentenceId === target.sentenceId);
    assert.equal(updated.completed, true);
    assert.equal(updated.dictationScore, 92);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('custom lesson clientId idempotency and per-key settings merge', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const register = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'idemmerge',
        password: 'pass1234',
      }),
    });
    assert.equal(register.status, 201);
    const { token } = await register.json();
    const jsonAuth = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

    // Deterministic clientId: re-posting the same sentence stores one row.
    const clientId = 'custom_9f86d081884c7d65';
    for (let round = 0; round < 2; round += 1) {
      const res = await fetch(`${baseUrl}/api/lessons`, {
        method: 'POST',
        headers: jsonAuth,
        body: JSON.stringify({
          text: 'Consistency beats intensity in the long run.',
          translation: '坚持胜过冲刺。',
          difficulty: 'B2',
          category: '短文切分',
          clientId,
        }),
      });
      assert.equal(res.status, 201);
    }
    const list = await (await fetch(`${baseUrl}/api/lessons`, { headers: { Authorization: `Bearer ${token}` } })).json();
    const custom = list.lessons.filter((lesson) => lesson.id === clientId);
    assert.equal(custom.length, 1, 'same clientId must dedupe to one custom lesson');

    // Settings: first push carries the full review-state section...
    const firstSettings = await fetch(`${baseUrl}/api/users/me/settings`, {
      method: 'PUT',
      headers: jsonAuth,
      body: JSON.stringify({
        routingMode: 'hybrid',
        reviewState: {
          cards: {
            s1: { sentenceId: 's1', repetitions: 2, dueDate: '2026-12-30', lastReviewedAt: '2026-12-28', lastReviewedAtMs: 1700000001000 },
          },
          totalReviews: 5,
        },
        updatedAt: '2026-12-28T10:00:00.000Z',
      }),
    });
    assert.equal(firstSettings.status, 200);

    // ...the newer configuration-only push must NOT wipe the cloud copy of
    // the review cards (the client omits unchanged sections on purpose).
    const secondSettings = await fetch(`${baseUrl}/api/users/me/settings`, {
      method: 'PUT',
      headers: jsonAuth,
      body: JSON.stringify({
        routingMode: 'local',
        updatedAt: '2026-12-28T11:00:00.000Z',
      }),
    });
    assert.equal(secondSettings.status, 200);
    const saved = (await secondSettings.json()).settings;
    assert.equal(saved.routingMode, 'local');
    assert.ok(saved.reviewState, 'absent reviewState section must be preserved');
    assert.equal(saved.reviewState.cards.s1.repetitions, 2);
    assert.equal(saved.reviewState.totalReviews, 5);
    assert.equal(saved.updatedAt, '2026-12-28T11:00:00.000Z');

    // Older documents are still rejected by the timestamp gate.
    const stale = await fetch(`${baseUrl}/api/users/me/settings`, {
      method: 'PUT',
      headers: jsonAuth,
      body: JSON.stringify({
        routingMode: 'hybrid',
        updatedAt: '2026-12-28T09:00:00.000Z',
      }),
    });
    assert.equal(stale.status, 200);
    const staleDoc = (await stale.json()).settings;
    assert.equal(staleDoc.routingMode, 'local', 'stale push must not replace the newer doc');
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('leaderboard ranks public learning data, supports metrics, me and excludes disabled users', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const register = async (username) => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'pass1234', email: `${username}@example.com` }),
    });
    assert.equal(res.status, 201);
    return res.json();
  };
  const uploadAttempts = async (token, attempts) => {
    const res = await fetch(`${baseUrl}/api/sync/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ attempts, progress: {} }),
    });
    assert.equal(res.status, 200);
    return res.json();
  };
  try {
    const alice = await register('alice');
    const bob = await register('bob');
    const carol = await register('carol');
    const today = new Date().toISOString().slice(0, 10);
    const oldDay = '2024-01-05';

    // Alice: three passed dictation attempts on an old date -> highest XP, no current streak.
    await uploadAttempts(alice.token, [1, 2, 3].map((n) => ({
      clientAttemptId: `alice-${n}`,
      sentenceId: `lesson_0${n}`,
      mode: 'dictation',
      difficulty: n === 3 ? 'B2' : 'B1',
      overallScore: 94,
      accuracyScore: 94,
      localDate: oldDay,
      createdAt: new Date('2024-01-05T10:00:00Z').toISOString(),
    })));
    // Bob: one passed pronunciation attempt today -> lower XP, active streak of 1 day.
    await uploadAttempts(bob.token, [{
      clientAttemptId: 'bob-1',
      sentenceId: 'lesson_02',
      mode: 'pronunciation',
      difficulty: 'B1',
      overallScore: 90,
      accuracyScore: 90,
      localDate: today,
    }]);

    // Guest view: ranked by XP, no private fields, no personal `me` entry.
    const xpRes = await fetch(`${baseUrl}/api/leaderboard?limit=10`);
    assert.equal(xpRes.status, 200);
    const xpBoard = await xpRes.json();
    assert.equal(xpBoard.metric, 'xp');
    assert.equal(xpBoard.total, 3);
    assert.equal(xpBoard.me, null);
    assert.deepEqual(xpBoard.items.map((item) => item.username), ['alice', 'bob', 'carol']);
    assert.deepEqual(xpBoard.items.map((item) => item.rank), [1, 2, 3]);
    assert.ok(xpBoard.items[0].totalXp > xpBoard.items[1].totalXp);
    assert.equal(xpBoard.items[0].masteredCount, 3);
    assert.equal(xpBoard.items[0].averageScore, 94);
    assert.equal(xpBoard.items[0].isMe, false);
    const publicItem = xpBoard.items[0];
    for (const forbidden of ['email', 'token', 'tokens', 'passwordHash', 'passwordSalt']) {
      assert.equal(forbidden in publicItem, false, `leaderboard must not expose ${forbidden}`);
    }
    assert.equal(JSON.stringify(xpBoard).includes('@example.com'), false);

    // Signed-in caller receives own entry even when outside the requested limit.
    const meRes = await fetch(`${baseUrl}/api/leaderboard?limit=1`, {
      headers: { Authorization: `Bearer ${bob.token}` },
    });
    const meBoard = await meRes.json();
    assert.equal(meBoard.items.length, 1);
    assert.equal(meBoard.items[0].username, 'alice');
    assert.equal(meBoard.me.username, 'bob');
    assert.equal(meBoard.me.rank, 2);
    assert.equal(meBoard.me.isMe, true);
    assert.equal(meBoard.total, 3);

    // Streak metric ranks by consecutive active days first.
    const streakBoard = await (
      await fetch(`${baseUrl}/api/leaderboard?limit=10&metric=streak`, {
        headers: { Authorization: `Bearer ${bob.token}` },
      })
    ).json();
    assert.equal(streakBoard.metric, 'streak');
    assert.equal(streakBoard.items[0].username, 'bob');
    assert.equal(streakBoard.items[0].streakDays, 1);
    assert.equal(streakBoard.items[0].isMe, true);
    assert.equal(streakBoard.me.rank, 1);

    // Invalid limit values fall back to the safe default range.
    const fallbackRes = await fetch(`${baseUrl}/api/leaderboard?limit=abc`);
    const fallbackBoard = await fallbackRes.json();
    assert.equal(fallbackBoard.limit, 10);

    // Disabled accounts disappear from the board immediately.
    store.adminUpdateUser(carol.user.id, { status: 'disabled' });
    const afterDisable = await (await fetch(`${baseUrl}/api/leaderboard`)).json();
    assert.equal(afterDisable.total, 2);
    assert.equal(afterDisable.items.some((item) => item.username === 'carol'), false);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Cloud API register -> upload -> fetch level end-to-end', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 0. Landing page renders English learning web portal
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.ok(homeRes.headers.get('content-type')?.includes('text/html'));
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('LinguaPulse'));

    // 1. Register
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password123' }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.ok(regData.token);
    assert.equal(regData.user.username, 'alice');

    // 2. Upload attempts (with duplicate idempotency check)
    const uploadPayload = {
      attempts: [
        {
          clientAttemptId: 'att-1',
          sentenceId: 'lesson_01',
          mode: 'dictation',
          difficulty: 'B1',
          overallScore: 88,
          accuracyScore: 88,
        },
        {
          clientAttemptId: 'att-2',
          sentenceId: 'lesson_02',
          mode: 'pronunciation',
          difficulty: 'B2',
          overallScore: 85,
          accuracyScore: 86,
          fluencyScore: 84,
          completenessScore: 95,
          prosodyScore: 82,
          weakPhonemes: ['/θ/'],
        },
      ],
      progress: { streakDays: 8, totalXp: 1300 },
    };

    const upRes = await fetch(`${baseUrl}/api/sync/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify(uploadPayload),
    });
    assert.equal(upRes.status, 200);
    const upData = await upRes.json();
    assert.equal(upData.accepted, 2);
    assert.equal(upData.level.cefrLevel, 'B1');

    // 3. Fetch registered user's level
    const lvlRes = await fetch(`${baseUrl}/api/users/me/level`, {
      headers: { Authorization: `Bearer ${regData.token}` },
    });
    assert.equal(lvlRes.status, 200);
    const lvlData = await lvlRes.json();
    assert.equal(lvlData.user.username, 'alice');
    assert.equal(lvlData.level.totalAttempts, 2);
    assert.deepEqual(lvlData.level.weakPhonemes, ['/θ/']);
    // The cloud derives progress from the attempt log: the client-reported
    // streak is no longer authoritative.
    assert.equal(lvlData.progress.streakDays, 1);
    assert.ok(lvlData.progress.totalXp >= 45);
    assert.deepEqual(
      [...lvlData.progress.completedSentenceIds].sort(),
      ['lesson_01', 'lesson_02'],
    );

    // 3b. Full state snapshot: level + authoritative progress + history
    const stateRes = await fetch(`${baseUrl}/api/users/me/state`, {
      headers: { Authorization: `Bearer ${regData.token}` },
    });
    assert.equal(stateRes.status, 200);
    const stateData = await stateRes.json();
    assert.equal(stateData.attempts.length, 2);
    assert.equal(stateData.progress.totalXp, lvlData.progress.totalXp);
    assert.ok(stateData.level.cefrLevel);
    assert.ok(stateData.syncedAt);

    // 4. Curriculum API & custom sentence creation
    const lessonsRes = await fetch(`${baseUrl}/api/lessons?difficulty=B2`);
    assert.equal(lessonsRes.status, 200);
    const lessonsData = await lessonsRes.json();
    assert.ok(lessonsData.total >= 4);
    assert.ok(lessonsData.lessons.every((l) => l.difficulty === 'B2'));

    const addLessonRes = await fetch(`${baseUrl}/api/lessons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({
        text: 'Consistency beats intensity in the long run.',
        translation: '长期来看，坚持胜过一时冲刺。',
        difficulty: 'B2',
      }),
    });
    assert.equal(addLessonRes.status, 201);

    // 5. Speaking assessment API updates user level
    const spkRes = await fetch(`${baseUrl}/api/assess/speaking`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({
        sentenceId: 'lesson_02',
        referenceText: 'Could you walk me through the quarterly report by Friday?',
        spokenText: 'Could you walk me sru the quarterly report by Friday',
        difficulty: 'B2',
        durationMs: 2600,
      }),
    });
    assert.equal(spkRes.status, 200);
    const spkData = await spkRes.json();
    assert.ok(spkData.assessment.overallScore > 75);
    assert.ok(spkData.assessment.weakPhonemes.includes('/θ/'));
    assert.equal(spkData.level.totalAttempts, 3);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Edge-TTS proxy forwards speech requests, enforces auth and caches audio', async () => {
  const { dir, store } = createTempStore();
  const cacheDir = path.join(dir, 'tts-cache');
  const upstreamRequests = [];
  const upstream = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      let body = {};
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'bad json' }));
        return;
      }
      upstreamRequests.push({
        url: req.url,
        headers: req.headers,
        body,
      });
      if (body.input === 'trigger upstream failure') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'synthesis failed' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
      res.end(Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00]));
    });
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const upstreamUrl = `http://127.0.0.1:${upstream.address().port}/v1/audio/speech`;

  const envKeys = [
    'EDGE_TTS_MODE',
    'EDGE_TTS_UPSTREAM_URL',
    'EDGE_TTS_UPSTREAM_API_KEY',
    'EDGE_TTS_PROXY_API_KEY',
    'EDGE_TTS_CACHE_DIR',
    'EDGE_TTS_CACHE_MAX_MB',
    'EDGE_TTS_RATE_LIMIT_PER_MIN',
    'EDGE_TTS_TIMEOUT_MS',
    'EDGE_TTS_WS_URL',
  ];
  const previousEnv = {};
  for (const key of envKeys) previousEnv[key] = process.env[key];
  process.env.EDGE_TTS_MODE = 'upstream';
  process.env.EDGE_TTS_UPSTREAM_URL = upstreamUrl;
  process.env.EDGE_TTS_UPSTREAM_API_KEY = 'upstream-secret';
  process.env.EDGE_TTS_PROXY_API_KEY = 'proxy-secret';
  process.env.EDGE_TTS_CACHE_DIR = cacheDir;
  process.env.EDGE_TTS_CACHE_MAX_MB = '10';
  process.env.EDGE_TTS_RATE_LIMIT_PER_MIN = '1000';
  process.env.EDGE_TTS_TIMEOUT_MS = '10000';

  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const speak = (body, headers = {}) =>
    fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });

  try {
    // 1. Missing / wrong credentials are rejected.
    const unauth = await speak({ input: 'Hello' });
    assert.equal(unauth.status, 401);
    const wrongKey = await speak(
      { input: 'Hello' },
      { Authorization: 'Bearer wrong-key' },
    );
    assert.equal(wrongKey.status, 401);

    // 2. Valid proxy key is forwarded to the upstream with the server-side key.
    const first = await speak(
      {
        model: 'tts-1',
        input: 'Hello learner',
        voice: 'en-GB-SoniaNeural',
        response_format: 'mp3',
        speed: 1.1,
      },
      { Authorization: 'Bearer proxy-secret' },
    );
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('content-type'), 'audio/mpeg');
    assert.equal(first.headers.get('x-edge-tts-cache'), 'miss');
    const firstBytes = Buffer.from(await first.arrayBuffer());
    assert.deepEqual([...firstBytes], [0x49, 0x44, 0x33, 0x03, 0x00]);
    assert.equal(upstreamRequests.length, 1);
    assert.equal(upstreamRequests[0].url, '/v1/audio/speech');
    assert.equal(
      upstreamRequests[0].headers.authorization,
      'Bearer upstream-secret',
    );
    assert.deepEqual(upstreamRequests[0].body, {
      model: 'tts-1',
      input: 'Hello learner',
      voice: 'en-GB-SoniaNeural',
      response_format: 'mp3',
      speed: 1.1,
    });

    // 3. Identical request is served from the disk cache.
    const second = await speak(
      {
        model: 'tts-1',
        input: 'Hello learner',
        voice: 'en-GB-SoniaNeural',
        response_format: 'mp3',
        speed: 1.1,
      },
      { Authorization: 'Bearer proxy-secret' },
    );
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-edge-tts-cache'), 'hit');
    assert.deepEqual(
      [...Buffer.from(await second.arrayBuffer())],
      [0x49, 0x44, 0x33, 0x03, 0x00],
    );
    assert.equal(upstreamRequests.length, 1);

    // 4. A valid cloud account token is accepted without a proxy key and
    //    non-OpenAI body fields (`text`) are normalised.
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'ttsuser', password: 'password123' }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    const viaCloudToken = await speak(
      { text: 'Hello cloud token' },
      { Authorization: `Bearer ${regData.token}` },
    );
    assert.equal(viaCloudToken.status, 200);
    assert.equal(upstreamRequests.length, 2);
    assert.deepEqual(upstreamRequests[1].body, {
      model: 'tts-1',
      input: 'Hello cloud token',
      voice: 'en-US-AriaNeural',
      response_format: 'mp3',
      speed: 1,
    });

    // 5. GET fallback with query parameters is supported.
    const viaGet = await fetch(
      `${baseUrl}/v1/audio/speech?text=${encodeURIComponent('Hello GET')}&voice=en-US-GuyNeural&speed=0.9`,
      { headers: { Authorization: 'Bearer proxy-secret' } },
    );
    assert.equal(viaGet.status, 200);
    assert.equal(upstreamRequests.length, 3);
    assert.equal(upstreamRequests[2].body.input, 'Hello GET');
    assert.equal(upstreamRequests[2].body.voice, 'en-US-GuyNeural');
    assert.equal(upstreamRequests[2].body.speed, 0.9);

    // 6. Input validation.
    const emptyInput = await speak(
      { input: '   ' },
      { Authorization: 'Bearer proxy-secret' },
    );
    assert.equal(emptyInput.status, 400);
    const badVoice = await speak(
      { input: 'Hello', voice: 'not a voice!' },
      { Authorization: 'Bearer proxy-secret' },
    );
    assert.equal(badVoice.status, 400);
    const badSpeed = await speak(
      { input: 'Hello', speed: 9 },
      { Authorization: 'Bearer proxy-secret' },
    );
    assert.equal(badSpeed.status, 400);
    const invalidJson = await fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer proxy-secret',
      },
      body: '{broken',
    });
    assert.equal(invalidJson.status, 400);

    // 7. Upstream failures are mapped to 502 with a JSON error.
    const failed = await speak(
      { input: 'trigger upstream failure' },
      { Authorization: 'Bearer proxy-secret' },
    );
    assert.equal(failed.status, 502);
    const failedBody = await failed.json();
    assert.equal(failedBody.error, 'Edge TTS upstream unavailable');
    assert.equal(failedBody.upstreamStatus, 500);

    // 8. Model listing stays compatible with OpenAI health checks.
    const models = await fetch(`${baseUrl}/v1/models`);
    assert.equal(models.status, 200);
    const modelsData = await models.json();
    assert.ok(modelsData.data.some((item) => item.id === 'tts-1'));
  } finally {
    server.close();
    upstream.close();
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previousEnv[key];
      }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Edge-TTS built-in DRM token and SSML helpers', () => {
  assert.equal(
    generateSecMsGec(1766574000),
    '5FBB4AD889333D5E-15E38AF7FC6DD97AD05C0A621DFE34B989D2F0E7B52301B64226ABF025C67385',
  );
  assert.equal(
    formatVoiceName('en-US-AriaNeural'),
    'Microsoft Server Speech Text to Speech Voice (en-US, AriaNeural)',
  );
  assert.equal(
    formatVoiceName('en-GB-SoniaNeural'),
    'Microsoft Server Speech Text to Speech Voice (en-GB, SoniaNeural)',
  );

  const ssml = buildSsml("Tom & Jerry's <tag>", 'en-GB-SoniaNeural', 1.25);
  assert.ok(ssml.includes("xml:lang='en-GB'"));
  assert.ok(
    ssml.includes(
      "name='Microsoft Server Speech Text to Speech Voice (en-GB, SoniaNeural)'",
    ),
  );
  assert.ok(ssml.includes("rate='+25%'"));
  assert.ok(ssml.includes('Tom &amp; Jerry&apos;s &lt;tag&gt;'));
});

function sendServerFrame(socket, opcode, payload) {
  let header;
  if (payload.length < 126) {
    header = Buffer.from([0x80 | opcode, payload.length]);
  } else {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(payload.length, 2);
  }
  socket.write(Buffer.concat([header, payload]));
}

function createFakeEdgeTtsServer() {
  const requests = [];
  const frames = [];
  const server = http.createServer((req, res) => {
    res.writeHead(426, { 'Content-Type': 'text/plain' });
    res.end('Upgrade Required');
  });

  server.on('upgrade', (req, socket) => {
    requests.push({ url: req.url, headers: req.headers });
    const key = req.headers['sec-websocket-key'];
    const accept = crypto
      .createHash('sha1')
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );

    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 2) {
        const first = buffer[0];
        const second = buffer[1];
        const opcode = first & 0x0f;
        const isMasked = (second & 0x80) !== 0;
        let length = second & 0x7f;
        let offset = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          length = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        let maskKey = null;
        if (isMasked) {
          if (buffer.length < offset + 4) return;
          maskKey = buffer.subarray(offset, offset + 4);
          offset += 4;
        }
        if (buffer.length < offset + length) return;
        let payload = Buffer.from(buffer.subarray(offset, offset + length));
        if (isMasked && maskKey) {
          for (let index = 0; index < payload.length; index += 1) {
            payload[index] ^= maskKey[index & 3];
          }
        }
        buffer = buffer.subarray(offset + length);

        if (opcode === 0x8) {
          socket.end();
          return;
        }
        if (opcode !== 0x1) continue;

        const text = payload.toString('utf8');
        frames.push(text);
        if (!text.includes('Path:ssml')) continue;

        const metadata = Buffer.from(
          'X-RequestId:test\r\nContent-Type:application/json; charset=utf-8\r\n' +
            'Path:audio.metadata\r\n\r\n{"Metadata":[]}',
          'utf8',
        );
        sendServerFrame(socket, 0x1, metadata);

        const audio = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x01]);
        const header = Buffer.from(
          'Path:audio\r\nContent-Type:audio/mpeg\r\n',
          'utf8',
        );
        const binary = Buffer.alloc(2 + header.length + audio.length);
        binary.writeUInt16BE(header.length, 0);
        header.copy(binary, 2);
        audio.copy(binary, 2 + header.length);
        sendServerFrame(socket, 0x2, binary);

        const turnEnd = Buffer.from(
          'X-RequestId:test\r\nPath:turn.end\r\n\r\n',
          'utf8',
        );
        sendServerFrame(socket, 0x1, turnEnd);
      }
    });
  });

  return { server, requests, frames };
}

test('Edge-TTS built-in synthesizer works without a separate TTS service', async () => {
  const { dir, store } = createTempStore();
  const fake = createFakeEdgeTtsServer();
  await new Promise((resolve) => fake.server.listen(0, '127.0.0.1', resolve));
  const port = fake.server.address().port;

  const envKeys = [
    'EDGE_TTS_MODE',
    'EDGE_TTS_WS_URL',
    'EDGE_TTS_UPSTREAM_URL',
    'EDGE_TTS_PROXY_API_KEY',
    'EDGE_TTS_CACHE_DIR',
    'EDGE_TTS_CACHE_MAX_MB',
    'EDGE_TTS_RATE_LIMIT_PER_MIN',
    'EDGE_TTS_TIMEOUT_MS',
    'PIPER_MODEL',
  ];
  const previousEnv = {};
  for (const key of envKeys) previousEnv[key] = process.env[key];
  process.env.EDGE_TTS_MODE = 'builtin';
  process.env.EDGE_TTS_WS_URL = `ws://127.0.0.1:${port}/consumer/speech/synthesize/readaloud/edge/v1`;
  process.env.EDGE_TTS_UPSTREAM_URL = '';
  process.env.EDGE_TTS_PROXY_API_KEY = 'proxy-secret';
  process.env.EDGE_TTS_CACHE_DIR = path.join(dir, 'tts-cache');
  process.env.EDGE_TTS_CACHE_MAX_MB = '10';
  process.env.EDGE_TTS_RATE_LIMIT_PER_MIN = '1000';
  process.env.EDGE_TTS_TIMEOUT_MS = '10000';
  process.env.PIPER_MODEL = '';

  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const speak = (body, headers = {}) =>
    fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  const auth = { Authorization: 'Bearer proxy-secret' };

  try {
    // 1. Built-in client performs the Edge WebSocket protocol and returns audio.
    const res = await speak(
      {
        model: 'tts-1',
        input: 'Hello built-in Edge TTS',
        voice: 'en-US-AriaNeural',
        response_format: 'mp3',
        speed: 1.0,
      },
      auth,
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'audio/mpeg');
    assert.equal(res.headers.get('x-edge-tts-cache'), 'miss');
    assert.deepEqual(
      [...Buffer.from(await res.arrayBuffer())],
      [0x49, 0x44, 0x33, 0x03, 0x00, 0x01],
    );

    assert.equal(fake.requests.length, 1);
    const upgradeUrl = new URL(fake.requests[0].url, 'http://localhost');
    assert.equal(
      upgradeUrl.searchParams.get('TrustedClientToken'),
      '6A5AA1D4EAFF4E9FB37E23D68491D6F4',
    );
    assert.match(
      upgradeUrl.searchParams.get('Sec-MS-GEC') || '',
      /^[0-9A-F]{16}-[0-9A-F]{64}$/,
    );
    assert.equal(
      upgradeUrl.searchParams.get('Sec-MS-GEC-Version'),
      '2-143.0.3650.75',
    );
    assert.match(
      upgradeUrl.searchParams.get('ConnectionId') || '',
      /^[0-9a-f]{32}$/,
    );
    assert.match(fake.requests[0].headers.cookie || '', /^muid=[0-9A-F]{32};$/);
    assert.equal(
      fake.requests[0].headers.origin,
      'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
    );
    assert.equal(
      fake.requests[0].headers['accept-encoding'],
      'gzip, deflate, br, zstd',
    );

    assert.equal(fake.frames.length, 2);
    assert.ok(fake.frames[0].includes('Path:speech.config'));
    assert.ok(
      fake.frames[0].includes('"outputFormat":"audio-24khz-48kbitrate-mono-mp3"'),
    );
    assert.ok(fake.frames[1].includes('Path:ssml'));
    assert.ok(fake.frames[1].includes('Hello built-in Edge TTS'));
    assert.ok(
      fake.frames[1].includes(
        "name='Microsoft Server Speech Text to Speech Voice (en-US, AriaNeural)'",
      ),
    );

    // 2. The same request is served from the disk cache without a new socket.
    const cached = await speak(
      {
        model: 'tts-1',
        input: 'Hello built-in Edge TTS',
        voice: 'en-US-AriaNeural',
        response_format: 'mp3',
        speed: 1.0,
      },
      auth,
    );
    assert.equal(cached.status, 200);
    assert.equal(cached.headers.get('x-edge-tts-cache'), 'hit');
    assert.equal(fake.requests.length, 1);

    // 3. Formats unsupported by the built-in client return a clear 400.
    const unsupported = await speak(
      { input: 'Hello opus', response_format: 'opus' },
      auth,
    );
    assert.equal(unsupported.status, 400);
    const unsupportedBody = await unsupported.json();
    assert.equal(unsupportedBody.error, 'Edge TTS upstream rejected the request');
    assert.match(unsupportedBody.detail || '', /only supports response_format: mp3, webm/);

    // 3b. Microsoft Edge read-aloud rejects WAV/PCM, so the built-in engine
    // refuses it before opening a WebSocket instead of failing mid-connect.
    const unsupportedWav = await speak(
      { input: 'Hello wav', response_format: 'wav' },
      auth,
    );
    assert.equal(unsupportedWav.status, 400);
    const unsupportedWavBody = await unsupportedWav.json();
    assert.equal(unsupportedWavBody.error, 'Edge TTS upstream rejected the request');
    assert.match(unsupportedWavBody.detail || '', /mp3, webm/);
    assert.equal(fake.requests.length, 1);

    // 3c. Multi-byte text under the 4096-character cap but above Edge's
    //     4096-byte escaped SSML limit is rejected before any socket opens.
    const tooLongBytes = await speak(
      { input: '你'.repeat(1400) },
      auth,
    );
    assert.equal(tooLongBytes.status, 400);
    const tooLongBytesBody = await tooLongBytes.json();
    assert.match(tooLongBytesBody.error || '', /4096 UTF-8 bytes/);
    assert.equal(fake.requests.length, 1);

    // 3d. Text emptied by sanitisation (control characters only) is a 400,
    //     not a 502 upstream outage.
    const sanitizedEmpty = await speak(
      { input: '\u0007\u0001' },
      auth,
    );
    assert.equal(sanitizedEmpty.status, 400);
    const sanitizedEmptyBody = await sanitizedEmpty.json();
    assert.equal(
      sanitizedEmptyBody.error,
      'Edge TTS upstream rejected the request',
    );
    assert.equal(fake.requests.length, 1);

    // 3e. WebM/Opus is accepted by the built-in client and passed through.
    const webm = await speak(
      { input: 'Hello webm', response_format: 'webm' },
      auth,
    );
    assert.equal(webm.status, 200);
    assert.equal(webm.headers.get('content-type'), 'audio/webm');
    assert.equal(fake.requests.length, 2);
    const webmConfig = fake.frames.find((frame) =>
      frame.includes('"outputFormat":"webm-24khz-16bit-mono-opus"'),
    );
    assert.ok(webmConfig);
  } finally {
    server.close();
    fake.server.close();
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previousEnv[key];
      }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Edge-TTS falls back to a local Piper process when Edge fails', async () => {
  const { dir, store } = createTempStore();
  const fakePiperScript = fileURLToPath(
    new URL('./fixtures/fake_piper.mjs', import.meta.url),
  );
  const piperLogPath = path.join(dir, 'piper.log');

  const envKeys = [
    'EDGE_TTS_MODE',
    'EDGE_TTS_WS_URL',
    'EDGE_TTS_UPSTREAM_URL',
    'EDGE_TTS_PROXY_API_KEY',
    'EDGE_TTS_CACHE_DIR',
    'EDGE_TTS_CACHE_MAX_MB',
    'EDGE_TTS_RATE_LIMIT_PER_MIN',
    'EDGE_TTS_TIMEOUT_MS',
    'EDGE_TTS_EDGE_ATTEMPT_MS',
    'PIPER_MODEL',
    'PIPER_VOICE_MAP',
    'PIPER_SCRIPT',
    'PIPER_BIN',
    'PIPER_PYTHON_MODULE',
    'PIPER_DATA_DIR',
    'PIPER_LENGTH_SCALE',
    'PIPER_SPEAKER_ID',
    'PIPER_SENTENCE_SILENCE',
    'PIPER_MAX_CONCURRENCY',
    'PIPER_TIMEOUT_MS',
    'FAKE_PIPER_LOG',
    'FAKE_PIPER_FAIL',
  ];
  const previousEnv = {};
  for (const key of envKeys) previousEnv[key] = process.env[key];

  process.env.EDGE_TTS_MODE = 'builtin';
  process.env.EDGE_TTS_WS_URL = 'ws://127.0.0.1:1/edge/v1';
  process.env.EDGE_TTS_UPSTREAM_URL = '';
  process.env.EDGE_TTS_PROXY_API_KEY = 'proxy-secret';
  process.env.EDGE_TTS_CACHE_DIR = path.join(dir, 'tts-cache');
  process.env.EDGE_TTS_CACHE_MAX_MB = '10';
  process.env.EDGE_TTS_RATE_LIMIT_PER_MIN = '1000';
  process.env.EDGE_TTS_TIMEOUT_MS = '10000';
  process.env.EDGE_TTS_EDGE_ATTEMPT_MS = '2000';
  process.env.PIPER_MODEL = '';
  process.env.PIPER_VOICE_MAP = '';
  process.env.PIPER_SCRIPT = fakePiperScript;
  process.env.PIPER_TIMEOUT_MS = '10000';
  process.env.PIPER_MAX_CONCURRENCY = '1';
  process.env.FAKE_PIPER_LOG = piperLogPath;
  delete process.env.FAKE_PIPER_FAIL;

  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const speak = () =>
    fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer proxy-secret',
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: 'Fallback to Piper when Edge is unreachable',
        voice: 'en-US-AriaNeural',
        response_format: 'mp3',
        speed: 1.25,
      }),
    });

  try {
    // 1. Without PIPER_MODEL the failed Edge request still returns 502.
    const notConfigured = await speak();
    assert.equal(notConfigured.status, 502);
    assert.equal((await notConfigured.json()).error, 'Edge TTS upstream unavailable');
    assert.equal(fs.existsSync(piperLogPath), false);

    // 2. Once Piper is configured the same request falls back to Piper WAV.
    process.env.PIPER_MODEL = 'en_US-lessac-medium';
    process.env.PIPER_VOICE_MAP = 'en-US-AriaNeural=en_US-lessac-medium';
    const fallback = await speak();
    assert.equal(fallback.status, 200);
    assert.equal(fallback.headers.get('content-type'), 'audio/wav');
    assert.equal(fallback.headers.get('x-edge-tts-engine'), 'piper');
    assert.equal(fallback.headers.get('x-edge-tts-cache'), 'miss');
    const wav = Buffer.from(await fallback.arrayBuffer());
    assert.equal(wav.length, 60);
    assert.equal(wav.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(wav.subarray(8, 12).toString('ascii'), 'WAVE');

    const logEntries = fs
      .readFileSync(piperLogPath, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    assert.equal(logEntries.length, 1);
    assert.equal(
      logEntries[0].text.trim(),
      'Fallback to Piper when Edge is unreachable',
    );
    const modelIndex = logEntries[0].args.indexOf('-m');
    assert.ok(modelIndex >= 0);
    assert.equal(logEntries[0].args[modelIndex + 1], 'en_US-lessac-medium');
    const lengthIndex = logEntries[0].args.indexOf('--length_scale');
    assert.ok(lengthIndex >= 0);
    assert.equal(logEntries[0].args[lengthIndex + 1], '0.800');

    // 3. The WAV payload is cached under the request key and stays audio/wav.
    const cached = await speak();
    assert.equal(cached.status, 200);
    assert.equal(cached.headers.get('content-type'), 'audio/wav');
    assert.equal(cached.headers.get('x-edge-tts-cache'), 'hit');
    assert.equal(cached.headers.get('x-edge-tts-engine'), null);
    assert.equal(
      fs.readFileSync(piperLogPath, 'utf8').trim().split('\n').length,
      1,
    );

    // 4. A Piper failure is reported as a clear 502 with the Piper detail.
    process.env.FAKE_PIPER_FAIL = '1';
    const failed = await fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer proxy-secret',
      },
      body: JSON.stringify({
        input: 'Force Piper failure path',
        response_format: 'wav',
      }),
    });
    assert.equal(failed.status, 502);
    const failedBody = await failed.json();
    assert.equal(failedBody.error, 'Edge TTS upstream unavailable');
    assert.match(failedBody.detail || '', /Piper exited with code 1/);
  } finally {
    server.close();
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previousEnv[key];
      }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('portal workspaces are served on independent URL routes with refresh-safe markup', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    // Overview is the default page served at `/`; it has no desktop nav tab.
    const homeRes = await fetch(`${baseUrl}/`, { redirect: 'manual' });
    assert.equal(homeRes.status, 200, 'root must render the default overview page');
    assert.ok(homeRes.headers.get('content-type')?.includes('text/html'));
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('<html lang="zh-CN" data-route="overview">'));
    assert.ok(homeHtml.includes('<body data-tab="overview">'));
    assert.ok(homeHtml.includes('class="brand" href="/"'));

    const tabs = [
      'daily', 'curriculum', 'vocabulary', 'stories',
      'dictation', 'speaking', 'profile', 'account', 'download', 'admin',
    ];
    for (const tab of tabs) {
      const res = await fetch(`${baseUrl}/${tab}`);
      assert.equal(res.status, 200, `route /${tab} must be reachable`);
      assert.ok(res.headers.get('content-type')?.includes('text/html'));
      const html = await res.text();
      assert.ok(
        html.includes(`<html lang="zh-CN" data-route="${tab}">`),
        `route attribute for /${tab}`,
      );
      assert.ok(html.includes(`<body data-tab="${tab}">`), `body tab for /${tab}`);
      assert.ok(html.includes(`href="/${tab}"`), `navigation link for /${tab}`);
    }

    // `/login` is a standalone page route (not a workspace tab) with its own title.
    const loginRes = await fetch(`${baseUrl}/login`);
    assert.equal(loginRes.status, 200, 'standalone /login page must be reachable');
    const loginHtml = await loginRes.text();
    assert.ok(loginHtml.includes('<html lang="zh-CN" data-route="login">'));
    assert.ok(loginHtml.includes('<body data-tab="login">'));
    assert.ok(loginHtml.includes('<title>登录 · LinguaPulse</title>'), 'login document title');
    assert.ok(loginHtml.includes('id="tab-login"'), 'login page panel present');
    assert.ok(loginHtml.includes('id="authForm"'), 'login form present');
    assert.ok(!loginHtml.includes('id="authModal"'), 'legacy sign-in modal removed');
    assert.ok(!/class="(?:nav-tab|bottom-tab|user-menu-item)"[^>]*data-tab="login"/.test(loginHtml), 'login is not a workspace nav entry');

    // Non-canonical paths redirect to the canonical workspace URL.
    const loginSlash = await fetch(`${baseUrl}/login/`, { redirect: 'manual' });
    assert.equal(loginSlash.status, 302);
    assert.equal(loginSlash.headers.get('location'), '/login');
    const loginQuery = await fetch(`${baseUrl}/login/?next=%2Fprofile`, { redirect: 'manual' });
    assert.equal(loginQuery.status, 302);
    assert.equal(loginQuery.headers.get('location'), '/login?next=%2Fprofile');
    const legacyOverview = await fetch(`${baseUrl}/overview`, { redirect: 'manual' });
    assert.equal(legacyOverview.status, 302);
    assert.equal(legacyOverview.headers.get('location'), '/');
    const index = await fetch(`${baseUrl}/index.html`, { redirect: 'manual' });
    assert.equal(index.status, 302);
    assert.equal(index.headers.get('location'), '/');
    const overviewSlash = await fetch(`${baseUrl}/overview/`, { redirect: 'manual' });
    assert.equal(overviewSlash.status, 302);
    assert.equal(overviewSlash.headers.get('location'), '/');
    const slash = await fetch(`${baseUrl}/daily/`, { redirect: 'manual' });
    assert.equal(slash.status, 302);
    assert.equal(slash.headers.get('location'), '/daily');
    const query = await fetch(`${baseUrl}/daily/?date=2026-12-26`, { redirect: 'manual' });
    assert.equal(query.status, 302);
    assert.equal(query.headers.get('location'), '/daily?date=2026-12-26');
    const unknown = await fetch(`${baseUrl}/not-a-page`);
    assert.equal(unknown.status, 404);

    // The hosted client bundle parses and wires History API navigation.
    const dailyHtml = await (await fetch(`${baseUrl}/daily`)).text();
    const scriptPath = dailyHtml.match(/<script src="(\/portal-assets\/app-[a-f0-9]+\.js)" defer><\/script>/)?.[1] || '';
    assert.ok(scriptPath, 'daily page references the hashed client script');
    const scriptRes = await fetch(`${baseUrl}${scriptPath}`);
    assert.equal(scriptRes.status, 200);
    const script = await scriptRes.text();
    new Function(script);
    assert.ok(script.includes('function handleRoutePopState'));
    assert.ok(script.includes('function handleTabLink'));
    assert.ok(script.includes('function goToAuthPage'));
    assert.ok(!script.includes('openAuthModal'));
    assert.ok(script.includes("window.addEventListener('popstate', handleRoutePopState)"));
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('admin console: user filters/detail/disable/reset, site info, read-only content status, audit & system', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const authHeaders = (token) => ({ Authorization: `Bearer ${token}` });
  const jsonAuthHeaders = (token) => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  });
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  try {
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'consoleadmin',
      password: 'AdminPass123',
      displayName: '控制台管理员',
    });
    assert.equal(adminReg.status, 201);
    const adminRecord = store.findUserByUsername('consoleadmin');
    adminRecord.role = 'admin';
    store._save();
    const adminHeaders = jsonAuthHeaders(adminReg.body.token);
    const adminId = adminReg.body.user.id;
    const alice = await reqJson('POST', '/api/auth/register', {
      username: 'alice01',
      password: 'AlicePass123',
      displayName: 'Alice',
      email: 'alice@example.com',
    });
    const bob = await reqJson('POST', '/api/auth/register', {
      username: 'bob01',
      password: 'BobPass123',
    });
    assert.equal(alice.status, 201);
    assert.equal(bob.status, 201);

    // Legacy unfiltered list keeps the `users` array shape.
    const legacy = await reqJson('GET', '/api/admin/users', undefined, adminHeaders);
    assert.equal(legacy.status, 200);
    assert.ok(Array.isArray(legacy.body.users));
    assert.ok(legacy.body.users.length >= 3);
    assert.ok(legacy.body.users.every((u) => !u.passwordHash));

    // Filtered + paginated list.
    const filtered = await reqJson('GET', '/api/admin/users?q=alice&limit=1&offset=0', undefined, adminHeaders);
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.total, 1);
    assert.equal(filtered.body.limit, 1);
    assert.equal(filtered.body.items.length, 1);
    assert.equal(filtered.body.users[0].username, 'alice01');
    assert.ok(!filtered.body.users[0].passwordHash);
    const aliceId = filtered.body.items[0].id;
    const admins = await reqJson('GET', '/api/admin/users?role=admin', undefined, adminHeaders);
    assert.equal(admins.body.total, 1);
    assert.ok(admins.body.items.every((u) => u.role === 'admin'));
    const noMatch = await reqJson('GET', '/api/admin/users?q=nobody-here', undefined, adminHeaders);
    assert.equal(noMatch.body.total, 0);
    const clamped = await reqJson('GET', '/api/admin/users?limit=1000&offset=0', undefined, adminHeaders);
    assert.equal(clamped.body.limit, 100);
    const badPage = await reqJson('GET', '/api/admin/users?limit=1&offset=999', undefined, adminHeaders);
    assert.equal(badPage.body.items.length, 0);

    // Detail includes profile, level, progress and stats without secrets.
    const detail = await reqJson('GET', `/api/admin/users/${aliceId}`, undefined, adminHeaders);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.user.username, 'alice01');
    assert.equal(detail.body.user.status, 'active');
    assert.ok(!detail.body.user.passwordHash);
    assert.equal(detail.body.stats.totalAttempts, 0);
    assert.ok(detail.body.level && detail.body.level.cefrLevel);
    assert.ok(detail.body.progress === null || typeof detail.body.progress === 'object');
    assert.ok(Array.isArray(detail.body.attempts));
    const missingUser = await reqJson('GET', '/api/admin/users/usr_missing', undefined, adminHeaders);
    assert.equal(missingUser.status, 404);

    // Update validation and whitelist.
    const badRole = await reqJson('PUT', `/api/admin/users/${aliceId}`, { role: 'superuser' }, adminHeaders);
    assert.equal(badRole.status, 400);
    const badEmail = await reqJson('PUT', `/api/admin/users/${aliceId}`, { email: 'not-an-email' }, adminHeaders);
    assert.equal(badEmail.status, 400);
    const badAvatar = await reqJson('PUT', `/api/admin/users/${aliceId}`, { avatarColor: 'red' }, adminHeaders);
    assert.equal(badAvatar.status, 400);
    const badPlan = await reqJson('PUT', `/api/admin/users/${aliceId}`, { plan: 'vip' }, adminHeaders);
    assert.equal(badPlan.status, 400);
    const emptyPatch = await reqJson('PUT', `/api/admin/users/${aliceId}`, {}, adminHeaders);
    assert.equal(emptyPatch.status, 400);
    const updated = await reqJson('PUT', `/api/admin/users/${aliceId}`, {
      displayName: 'Alice Updated',
      email: 'alice2@example.com',
      avatarColor: '#0D9488',
      targetLevel: 'C1',
      dailyGoalXp: 80,
      role: 'user',
      status: 'active',
      plan: 'pro',
    }, adminHeaders);
    assert.equal(updated.status, 200);
    assert.equal(updated.body.user.displayName, 'Alice Updated');
    assert.equal(updated.body.user.avatarColor, '#0d9488');
    assert.equal(updated.body.user.targetLevel, 'C1');
    assert.equal(updated.body.user.dailyGoalXp, 80);
    assert.equal(updated.body.user.plan, 'pro');
    const proUsers = await reqJson('GET', '/api/admin/users?plan=pro', undefined, adminHeaders);
    assert.equal(proUsers.status, 200);
    assert.ok(proUsers.body.items.every((u) => u.plan === 'pro'));
    assert.ok(proUsers.body.items.some((u) => u.id === aliceId));

    // Self-protection and last-admin guards.
    const selfDemote = await reqJson('PUT', `/api/admin/users/${adminId}`, { role: 'user' }, adminHeaders);
    assert.equal(selfDemote.status, 400);
    const selfDisable = await reqJson('PUT', `/api/admin/users/${adminId}`, { status: 'disabled' }, adminHeaders);
    assert.equal(selfDisable.status, 400);
    const selfDelete = await reqJson('DELETE', `/api/admin/users/${adminId}`, undefined, adminHeaders);
    assert.equal(selfDelete.status, 400);
    assert.match(selfDelete.body.error, /当前登录的管理员/);

    // Disabling revokes the existing session and blocks new logins.
    const disabled = await reqJson('PUT', `/api/admin/users/${aliceId}`, { status: 'disabled' }, adminHeaders);
    assert.equal(disabled.status, 200);
    assert.equal(disabled.body.user.status, 'disabled');
    const oldSession = await reqJson('GET', '/api/users/me/profile', undefined, authHeaders(alice.body.token));
    assert.equal(oldSession.status, 401);
    const disabledLogin = await reqJson('POST', '/api/auth/login', {
      username: 'alice01',
      password: 'AlicePass123',
    });
    assert.equal(disabledLogin.status, 403);
    const disabledList = await reqJson('GET', '/api/admin/users?status=disabled', undefined, adminHeaders);
    assert.equal(disabledList.body.total, 1);
    assert.equal(disabledList.body.items[0].username, 'alice01');
    const reenabled = await reqJson('PUT', `/api/admin/users/${aliceId}`, { status: 'active' }, adminHeaders);
    assert.equal(reenabled.status, 200);
    const relogin = await reqJson('POST', '/api/auth/login', {
      username: 'alice01',
      password: 'AlicePass123',
    });
    assert.equal(relogin.status, 200);
    assert.ok(relogin.body.token);

    // Admin password reset validates policy and revokes all sessions.
    const weakReset = await reqJson('POST', `/api/admin/users/${aliceId}/reset-password`, { newPassword: 'short' }, adminHeaders);
    assert.equal(weakReset.status, 400);
    const reset = await reqJson('POST', `/api/admin/users/${aliceId}/reset-password`, { newPassword: 'ResetPass456' }, adminHeaders);
    assert.equal(reset.status, 200);
    assert.equal(reset.body.ok, true);
    const resetOldSession = await reqJson('GET', '/api/users/me/profile', undefined, authHeaders(relogin.body.token));
    assert.equal(resetOldSession.status, 401);
    const oldPasswordLogin = await reqJson('POST', '/api/auth/login', {
      username: 'alice01',
      password: 'AlicePass123',
    });
    assert.equal(oldPasswordLogin.status, 401);
    const newPasswordLogin = await reqJson('POST', '/api/auth/login', {
      username: 'alice01',
      password: 'ResetPass456',
    });
    assert.equal(newPasswordLogin.status, 200);
    const aliceUserHeaders = jsonAuthHeaders(newPasswordLogin.body.token);

    // Personal profile update cannot escalate role.
    const escalation = await reqJson('PUT', '/api/users/me/profile', { role: 'admin' }, aliceUserHeaders);
    assert.equal(escalation.body.user.role, 'user');

    // Content status/list is read-only in JSON storage mode.
    const contentStatus = await reqJson('GET', '/api/admin/content/status', undefined, adminHeaders);
    assert.equal(contentStatus.status, 200);
    assert.equal(contentStatus.body.storageType, 'json');
    assert.equal(contentStatus.body.editable, false);
    assert.ok(contentStatus.body.reason);
    assert.ok(contentStatus.body.summary.total >= 600);
    assert.ok(contentStatus.body.summary.sentences > 0);
    const contentList = await reqJson('GET', '/api/admin/content/stories?limit=5&offset=0', undefined, adminHeaders);
    assert.equal(contentList.status, 200);
    assert.equal(contentList.body.items.length, 5);
    assert.equal(contentList.body.editable, false);
    assert.ok(contentList.body.total >= 600);
    const contentA2 = await reqJson('GET', '/api/admin/content/stories?level=A2&limit=3', undefined, adminHeaders);
    assert.equal(contentA2.status, 200);
    assert.ok(contentA2.body.items.every((s) => s.level === 'A2'));

    // Public site identity defaults then reflects admin updates.
    const publicBefore = await reqJson('GET', '/api/site-info');
    assert.equal(publicBefore.status, 200);
    assert.equal(publicBefore.body.site.name, 'LinguaPulse');
    const badSiteUrl = await reqJson('PUT', '/api/admin/site', { site: { publicUrl: 'ftp://example.com' } }, adminHeaders);
    assert.equal(badSiteUrl.status, 400);
    const emptySiteName = await reqJson('PUT', '/api/admin/site', { site: { name: '   ' } }, adminHeaders);
    assert.equal(emptySiteName.status, 400);
    const badVoice = await reqJson('PUT', '/api/admin/site', { site: { defaultVoice: 'en US; rm' } }, adminHeaders);
    assert.equal(badVoice.status, 400);
    const badReadingVoice = await reqJson('PUT', '/api/admin/site', { site: { readingVoice: 'en-US; rm' } }, adminHeaders);
    assert.equal(badReadingVoice.status, 400);
    const badDialogueVoice = await reqJson('PUT', '/api/admin/site', { site: { dialogueVoice: 'en US Guy' } }, adminHeaders);
    assert.equal(badDialogueVoice.status, 400);
    const siteUpdate = await reqJson('PUT', '/api/admin/site', {
      site: {
        name: 'DocsOp English',
        publicUrl: 'https://english.docsop.com',
        description: 'DocsOp 英语学习门户',
        defaultVoice: 'en-US-JennyNeural',
        readingVoice: 'en-US-GuyNeural',
        dialogueVoice: 'en-GB-RyanNeural',
      },
    }, adminHeaders);
    assert.equal(siteUpdate.status, 200);
    assert.equal(siteUpdate.body.site.name, 'DocsOp English');
    assert.equal(siteUpdate.body.site.readingVoice, 'en-US-GuyNeural');
    assert.equal(siteUpdate.body.site.dialogueVoice, 'en-GB-RyanNeural');
    const publicAfter = await reqJson('GET', '/api/site-info');
    assert.equal(publicAfter.body.site.name, 'DocsOp English');
    assert.equal(publicAfter.body.site.publicUrl, 'https://english.docsop.com');
    assert.equal(publicAfter.body.site.description, 'DocsOp 英语学习门户');
    assert.equal(publicAfter.body.site.defaultVoice, 'en-US-JennyNeural');
    assert.equal(publicAfter.body.site.readingVoice, 'en-US-GuyNeural');
    assert.equal(publicAfter.body.site.dialogueVoice, 'en-GB-RyanNeural');
    const siteGet = await reqJson('GET', '/api/admin/site', undefined, adminHeaders);
    assert.equal(siteGet.body.site.name, 'DocsOp English');
    assert.equal(siteGet.body.site.readingVoice, 'en-US-GuyNeural');
    assert.equal(siteGet.body.site.dialogueVoice, 'en-GB-RyanNeural');
    assert.equal(siteGet.body.storageType, 'json');

    // Delete another user and verify audit trail + system overview.
    const deletedBob = await reqJson('DELETE', `/api/admin/users/${bob.body.user.id}`, undefined, adminHeaders);
    assert.equal(deletedBob.status, 200);
    const audit = await reqJson('GET', '/api/admin/audit?limit=50&offset=0', undefined, adminHeaders);
    assert.equal(audit.status, 200);
    assert.ok(audit.body.total >= 5);
    const actions = new Set(audit.body.items.map((log) => log.action));
    for (const expected of ['user.update', 'user.reset_password', 'site.update', 'user.delete']) {
      assert.ok(actions.has(expected), `audit contains ${expected}`);
    }
    assert.ok(audit.body.items.every((log) => log.actorUsername === 'consoleadmin'));
    assert.ok(!JSON.stringify(audit.body).includes('ResetPass456'));
    const siteAudit = await reqJson('GET', '/api/admin/audit?action=site.update', undefined, adminHeaders);
    assert.equal(siteAudit.body.total, 1);
    assert.equal(siteAudit.body.items[0].targetType, 'site');

    // Clearing the scene voices keeps the default fallback intact.
    const clearedSceneVoices = await reqJson('PUT', '/api/admin/site', {
      site: { readingVoice: '', dialogueVoice: '' },
    }, adminHeaders);
    assert.equal(clearedSceneVoices.status, 200);
    assert.equal(clearedSceneVoices.body.site.readingVoice, '');
    assert.equal(clearedSceneVoices.body.site.dialogueVoice, '');
    assert.equal(clearedSceneVoices.body.site.defaultVoice, 'en-US-JennyNeural');
    const publicCleared = await reqJson('GET', '/api/site-info');
    assert.equal(publicCleared.body.site.readingVoice, '');
    assert.equal(publicCleared.body.site.dialogueVoice, '');
    assert.equal(publicCleared.body.site.defaultVoice, 'en-US-JennyNeural');

    const system = await reqJson('GET', '/api/admin/system', undefined, adminHeaders);
    assert.equal(system.status, 200);
    assert.equal(system.body.storage.type, 'json');
    assert.equal(system.body.stats.users.total, 2);
    assert.equal(system.body.stats.users.admins, 1);
    assert.equal(system.body.stats.users.disabled, 0);
    assert.equal(system.body.content.editable, false);
    assert.ok(system.body.stats.stories.total >= 600);
    assert.ok(system.body.runtime.node);
    assert.ok(system.body.runtime.uptimeSeconds >= 0);
    assert.equal(system.body.site.name, 'DocsOp English');
    assert.equal(system.body.schema.storageType, 'json');
    assert.equal(system.body.schema.currentVersion, SCHEMA_VERSION);
    assert.equal(system.body.schema.latestVersion, SCHEMA_VERSION);
    assert.equal(system.body.schema.upToDate, true);
    assert.equal(system.body.schema.pending.length, 0);
    assert.equal(system.body.schema.applied.length, 0);

    // Architecture status & upgrade endpoints in JSON mode (idempotent no-op).
    const schemaGet = await reqJson('GET', '/api/admin/schema', undefined, adminHeaders);
    assert.equal(schemaGet.status, 200);
    assert.equal(schemaGet.body.schema.currentVersion, SCHEMA_VERSION);
    assert.equal(schemaGet.body.schema.upToDate, true);
    const schemaUpgrade = await reqJson('POST', '/api/admin/schema/upgrade', {}, adminHeaders);
    assert.equal(schemaUpgrade.status, 200);
    assert.equal(schemaUpgrade.body.ok, true);
    assert.equal(schemaUpgrade.body.fromVersion, SCHEMA_VERSION);
    assert.equal(schemaUpgrade.body.toVersion, SCHEMA_VERSION);
    assert.equal(schemaUpgrade.body.applied.length, 0);
    assert.equal(schemaUpgrade.body.upToDate, true);
    assert.equal(schemaUpgrade.body.schema.currentVersion, SCHEMA_VERSION);
    const schemaAudit = await reqJson('GET', '/api/admin/audit?action=schema.upgrade', undefined, adminHeaders);
    assert.equal(schemaAudit.status, 200);
    assert.equal(schemaAudit.body.total, 1);
    assert.equal(schemaAudit.body.items[0].targetType, 'schema');
    assert.equal(schemaAudit.body.items[0].actorUsername, 'consoleadmin');

    const unknownAdmin = await reqJson('GET', '/api/admin/not-a-route', undefined, adminHeaders);
    assert.equal(unknownAdmin.status, 404);

    // Non-admin callers remain locked out of every new admin endpoint.
    for (const pathName of ['/api/admin/site', '/api/admin/audit', '/api/admin/system', '/api/admin/schema', '/api/admin/content/status', '/api/admin/content/stories']) {
      const forbidden = await reqJson('GET', pathName, undefined, aliceUserHeaders);
      assert.equal(forbidden.status, 403, `${pathName} must require admin`);
    }
    const forbiddenUpgrade = await reqJson('POST', '/api/admin/schema/upgrade', {}, aliceUserHeaders);
    assert.equal(forbiddenUpgrade.status, 403, '/api/admin/schema/upgrade must require admin');

    // Persistence across reloads.
    const reloaded = new CloudStore(path.join(dir, 'db.json'));
    assert.equal(reloaded.getSiteSettings().site.name, 'DocsOp English');
    assert.ok(reloaded.data.auditLogs.length >= 5);
    assert.equal(reloaded.findUserByUsername('alice01').status, 'active');
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('admin enhancements: auth logs, announcements, bulk users, CSV export, site policy & overview', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  const fetchCsv = async (pathName, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, { headers });
    const buffer = Buffer.from(await res.arrayBuffer());
    return {
      status: res.status,
      contentType: res.headers.get('content-type') || '',
      disposition: res.headers.get('content-disposition') || '',
      hasBom: buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf,
      text: buffer.toString('utf8').replace(/^\uFEFF/, ''),
    };
  };
  try {
    // Registration + login events are written to auth_logs.
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'opsadmin',
      password: 'AdminPass123',
      displayName: '运维管理员',
    });
    assert.equal(adminReg.status, 201);
    const adminRecord = store.findUserByUsername('opsadmin');
    adminRecord.role = 'admin';
    store._save();
    const carol = await reqJson('POST', '/api/auth/register', {
      username: 'carol01',
      password: 'CarolPass123',
      displayName: 'Carol',
      email: 'carol@example.com',
    });
    const dave = await reqJson('POST', '/api/auth/register', {
      username: 'dave01',
      password: 'DavePass123',
      displayName: 'Dave',
    });
    assert.equal(carol.status, 201);
    assert.equal(dave.status, 201);
    const adminLogin = await reqJson('POST', '/api/auth/login', {
      username: 'opsadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };
    const adminGetHeaders = { Authorization: `Bearer ${adminToken}` };
    const adminId = adminReg.body.user.id;
    const carolId = carol.body.user.id;
    const daveId = dave.body.user.id;

    // Wrong password + duplicate registration produce failed auth logs.
    const wrongLogin = await reqJson('POST', '/api/auth/login', {
      username: 'carol01',
      password: 'WrongPass999',
    });
    assert.equal(wrongLogin.status, 401);
    const dupRegister = await reqJson('POST', '/api/auth/register', {
      username: 'carol01',
      password: 'CarolPass123',
    });
    assert.equal(dupRegister.status, 409);

    const authLogs = await reqJson('GET', '/api/admin/auth-logs?limit=50&offset=0', undefined, adminGetHeaders);
    assert.equal(authLogs.status, 200);
    assert.ok(authLogs.body.total >= 6);
    assert.ok(authLogs.body.stats.total >= 6);
    assert.ok(authLogs.body.stats.loginSuccess >= 1);
    assert.ok(authLogs.body.stats.loginFailed >= 1);
    assert.ok(authLogs.body.stats.registerSuccess >= 3);
    assert.ok(authLogs.body.stats.registerFailed >= 1);
    assert.ok(authLogs.body.items.every((log) => log.ip !== undefined && log.userAgent !== undefined));
    const failedLogs = await reqJson('GET', '/api/admin/auth-logs?event=login&status=failed', undefined, adminGetHeaders);
    assert.equal(failedLogs.status, 200);
    assert.ok(failedLogs.body.items.length >= 1);
    assert.ok(failedLogs.body.items.every((log) => log.event === 'login' && log.status === 'failed'));
    const searchedLogs = await reqJson('GET', '/api/admin/auth-logs?q=carol01', undefined, adminGetHeaders);
    assert.ok(searchedLogs.body.items.length >= 2);
    const authCsv = await fetchCsv('/api/admin/auth-logs/export?event=login', adminGetHeaders);
    assert.equal(authCsv.status, 200);
    assert.match(authCsv.contentType, /text\/csv/);
    assert.match(authCsv.disposition, /attachment/);
    assert.ok(authCsv.hasBom);
    assert.ok(authCsv.text.includes('事件') && authCsv.text.includes('opsadmin'));

    // Announcements: draft vs published, public visibility, pin order, edit and delete.
    const badAnnouncement = await reqJson('POST', '/api/admin/announcements', { title: ' ', content: '' }, adminHeaders);
    assert.equal(badAnnouncement.status, 400);
    const badType = await reqJson('POST', '/api/admin/announcements', {
      title: '标题',
      content: '内容',
      type: 'urgent',
    }, adminHeaders);
    assert.equal(badType.status, 400);
    const publishedAnnouncement = await reqJson('POST', '/api/admin/announcements', {
      title: '维护通知',
      content: '今晚 23:00 升级维护',
      type: 'warn',
      pinned: true,
      published: true,
    }, adminHeaders);
    assert.equal(publishedAnnouncement.status, 201);
    const announcementId = publishedAnnouncement.body.announcement.id;
    assert.equal(publishedAnnouncement.body.announcement.published, true);
    assert.ok(publishedAnnouncement.body.announcement.publishedAt);
    const draftAnnouncement = await reqJson('POST', '/api/admin/announcements', {
      title: '草稿公告',
      content: '尚未发布的内容',
      type: 'tip',
    }, adminHeaders);
    assert.equal(draftAnnouncement.status, 201);
    assert.equal(draftAnnouncement.body.announcement.published, false);
    const draftId = draftAnnouncement.body.announcement.id;

    const publicList = await reqJson('GET', '/api/announcements');
    assert.equal(publicList.status, 200);
    assert.equal(publicList.body.total, 1);
    assert.equal(publicList.body.items[0].title, '维护通知');
    assert.equal(publicList.body.items[0].pinned, true);

    const adminAnnouncements = await reqJson('GET', '/api/admin/announcements?status=draft', undefined, adminGetHeaders);
    assert.equal(adminAnnouncements.body.total, 1);
    assert.equal(adminAnnouncements.body.items[0].id, draftId);
    const unpublish = await reqJson('PUT', `/api/admin/announcements/${announcementId}`, { published: false }, adminHeaders);
    assert.equal(unpublish.status, 200);
    assert.equal(unpublish.body.announcement.published, false);
    assert.equal(unpublish.body.announcement.publishedAt, null);
    const publicAfterUnpublish = await reqJson('GET', '/api/announcements');
    assert.equal(publicAfterUnpublish.body.total, 0);
    const republish = await reqJson('PUT', `/api/admin/announcements/${announcementId}`, {
      published: true,
      title: '升级通知',
      content: '维护窗口已调整到 23:30',
    }, adminHeaders);
    assert.equal(republish.status, 200);
    assert.equal(republish.body.announcement.title, '升级通知');
    assert.ok(republish.body.announcement.publishedAt);
    const missingAnnouncement = await reqJson('PUT', '/api/admin/announcements/ann_missing', { title: 'x' }, adminHeaders);
    assert.equal(missingAnnouncement.status, 404);
    const deleteDraft = await reqJson('DELETE', `/api/admin/announcements/${draftId}`, undefined, adminHeaders);
    assert.equal(deleteDraft.status, 200);
    const deleteAgain = await reqJson('DELETE', `/api/admin/announcements/${draftId}`, undefined, adminHeaders);
    assert.equal(deleteAgain.status, 404);

    // Friend links: validation, CRUD, public visibility of enabled entries
    // only, and the http/https URL whitelist.
    const emptyPublicLinks = await reqJson('GET', '/api/friend-links');
    assert.equal(emptyPublicLinks.status, 200);
    assert.equal(emptyPublicLinks.body.total, 0);

    const badLinkUrl = await reqJson('POST', '/api/admin/friend-links', {
      name: '坏链接',
      url: 'javascript:alert(1)',
    }, adminHeaders);
    assert.equal(badLinkUrl.status, 400);
    const badLinkName = await reqJson('POST', '/api/admin/friend-links', {
      name: '',
      url: 'https://example.com',
    }, adminHeaders);
    assert.equal(badLinkName.status, 400);
    const noAuthLinks = await reqJson('POST', '/api/admin/friend-links', {
      name: 'x',
      url: 'https://example.com',
    });
    assert.ok([401, 403].includes(noAuthLinks.status));

    const createdLink = await reqJson('POST', '/api/admin/friend-links', {
      name: 'Flutter 中文社区',
      url: 'https://flutter.cn',
      description: 'Flutter 官方中文文档与社区',
      sortOrder: 10,
    }, adminHeaders);
    assert.equal(createdLink.status, 201);
    assert.ok(createdLink.body.link.id);
    assert.equal(createdLink.body.link.enabled, true);
    const linkId = createdLink.body.link.id;

    const disabledLink = await reqJson('POST', '/api/admin/friend-links', {
      name: '暂时下架的站点',
      url: 'https://offline.example.com',
      enabled: false,
    }, adminHeaders);
    assert.equal(disabledLink.status, 201);
    assert.equal(disabledLink.body.link.enabled, false);
    const disabledLinkId = disabledLink.body.link.id;

    const publicLinks = await reqJson('GET', '/api/friend-links');
    assert.equal(publicLinks.status, 200);
    assert.equal(publicLinks.body.total, 1, 'disabled links stay out of the public list');
    assert.equal(publicLinks.body.items[0].name, 'Flutter 中文社区');
    assert.equal(publicLinks.body.items[0].url, 'https://flutter.cn/');
    assert.ok(!('enabled' in publicLinks.body.items[0]), 'internal flags stay private');

    const updatedLink = await reqJson('PUT', `/api/admin/friend-links/${linkId}`, {
      name: 'Flutter 社区',
      sortOrder: 5,
    }, adminHeaders);
    assert.equal(updatedLink.status, 200);
    assert.equal(updatedLink.body.link.name, 'Flutter 社区');
    assert.equal(updatedLink.body.link.sortOrder, 5);
    assert.equal(updatedLink.body.link.url, 'https://flutter.cn/', 'partial patch keeps untouched fields');

    const missingLink = await reqJson('PUT', '/api/admin/friend-links/friend_missing', { name: 'x' }, adminHeaders);
    assert.equal(missingLink.status, 404);
    const deleteDisabledLink = await reqJson('DELETE', `/api/admin/friend-links/${disabledLinkId}`, undefined, adminHeaders);
    assert.equal(deleteDisabledLink.status, 200);
    const adminLinksList = await reqJson('GET', '/api/admin/friend-links', undefined, adminGetHeaders);
    assert.equal(adminLinksList.status, 200);
    assert.equal(adminLinksList.body.total, 1);
    assert.equal(adminLinksList.body.items[0].name, 'Flutter 社区');

    // Bulk user actions: skip self / missing / last admin, revoke sessions on disable.
    const bulkDisable = await reqJson('POST', '/api/admin/users/bulk', {
      action: 'disable',
      ids: [carolId, daveId, adminId, 'usr_missing'],
    }, adminHeaders);
    assert.equal(bulkDisable.status, 200);
    assert.equal(bulkDisable.body.changed, 2);
    assert.equal(bulkDisable.body.skipped.length, 2);
    assert.ok(bulkDisable.body.skipped.some((item) => item.id === adminId));
    assert.ok(bulkDisable.body.skipped.some((item) => item.id === 'usr_missing'));
    const disabledCarolLogin = await reqJson('POST', '/api/auth/login', {
      username: 'carol01',
      password: 'CarolPass123',
    });
    assert.equal(disabledCarolLogin.status, 403);
    const blockedLogs = await reqJson('GET', '/api/admin/auth-logs?event=login&status=blocked', undefined, adminGetHeaders);
    assert.ok(blockedLogs.body.items.some((log) => log.username === 'carol01'));
    const bulkEnable = await reqJson('POST', '/api/admin/users/bulk', {
      action: 'enable',
      ids: [carolId, daveId],
    }, adminHeaders);
    assert.equal(bulkEnable.body.changed, 2);
    const carolLogin = await reqJson('POST', '/api/auth/login', {
      username: 'carol01',
      password: 'CarolPass123',
    });
    assert.equal(carolLogin.status, 200);
    const bulkBad = await reqJson('POST', '/api/admin/users/bulk', { action: 'promote', ids: [carolId] }, adminHeaders);
    assert.equal(bulkBad.status, 400);
    const bulkEmpty = await reqJson('POST', '/api/admin/users/bulk', { action: 'enable', ids: [] }, adminHeaders);
    assert.equal(bulkEmpty.status, 400);
    const bulkDelete = await reqJson('POST', '/api/admin/users/bulk', {
      action: 'delete',
      ids: [adminId, daveId],
    }, adminHeaders);
    assert.equal(bulkDelete.status, 200);
    assert.equal(bulkDelete.body.changed, 1);
    assert.ok(bulkDelete.body.skipped.some((item) => item.id === adminId));
    assert.equal(store.findUserById(daveId), null);

    // CSV exports (users + audit).
    const usersCsv = await fetchCsv('/api/admin/users/export?q=carol', adminGetHeaders);
    assert.equal(usersCsv.status, 200);
    assert.match(usersCsv.contentType, /text\/csv/);
    assert.match(usersCsv.disposition, /linguapulse-users-\d{8}\.csv/);
    assert.ok(usersCsv.hasBom);
    assert.ok(usersCsv.text.includes('用户名') && usersCsv.text.includes('carol01'));
    assert.ok(usersCsv.text.includes('套餐'));
    assert.ok(!usersCsv.text.includes('opsadmin'));
    assert.ok(!usersCsv.text.includes('passwordHash'));

    // Site policy: registration switch + maintenance notice + registration rules.
    const policyBefore = await reqJson('GET', '/api/site-info');
    assert.deepEqual(policyBefore.body.policy, {
      allowRegistration: true,
      maintenanceMode: false,
      maintenanceMessage: '',
      registration: {
        requireEmail: false,
        minUsernameLength: 2,
        minPasswordLength: 8,
        requireStrongPassword: false,
      },
    });
    const badPolicy = await reqJson('PUT', '/api/admin/site', { policy: { allowRegistration: 'yes' } }, adminHeaders);
    assert.equal(badPolicy.status, 400);
    const emptyPolicy = await reqJson('PUT', '/api/admin/site', { policy: {} }, adminHeaders);
    assert.equal(emptyPolicy.status, 400);
    const longPolicy = await reqJson('PUT', '/api/admin/site', {
      policy: { maintenanceMessage: 'x'.repeat(201) },
    }, adminHeaders);
    assert.equal(longPolicy.status, 400);
    const policyUpdate = await reqJson('PUT', '/api/admin/site', {
      policy: { allowRegistration: false, maintenanceMode: true, maintenanceMessage: '今晚 23:00 维护' },
    }, adminHeaders);
    assert.equal(policyUpdate.status, 200);
    assert.deepEqual(policyUpdate.body.policy, {
      allowRegistration: false,
      maintenanceMode: true,
      maintenanceMessage: '今晚 23:00 维护',
      registration: {
        requireEmail: false,
        minUsernameLength: 2,
        minPasswordLength: 8,
        requireStrongPassword: false,
      },
    });
    const publicPolicy = await reqJson('GET', '/api/site-info');
    assert.equal(publicPolicy.body.policy.allowRegistration, false);
    assert.equal(publicPolicy.body.policy.maintenanceMode, true);
    assert.equal(publicPolicy.body.policy.maintenanceMessage, '今晚 23:00 维护');
    assert.equal(publicPolicy.body.site.name, 'LinguaPulse');
    const blockedRegister = await reqJson('POST', '/api/auth/register', {
      username: 'frank01',
      password: 'FrankPass123',
    });
    assert.equal(blockedRegister.status, 403);
    const blockedRegisterLogs = await reqJson('GET', '/api/admin/auth-logs?event=register&status=blocked', undefined, adminGetHeaders);
    assert.ok(blockedRegisterLogs.body.items.some((log) => log.username === 'frank01'));
    const reopen = await reqJson('PUT', '/api/admin/site', {
      policy: { allowRegistration: true, maintenanceMode: false, maintenanceMessage: '' },
    }, adminHeaders);
    assert.equal(reopen.status, 200);
    assert.equal(reopen.body.policy.allowRegistration, true);
    const reopenedRegister = await reqJson('POST', '/api/auth/register', {
      username: 'frank01',
      password: 'FrankPass123',
    });
    assert.equal(reopenedRegister.status, 201);

    // Registration rules: admin-configurable, partial updates fold into the
    // stored rules, and /api/auth/register enforces them.
    const badRuleType = await reqJson('PUT', '/api/admin/site', {
      policy: { registration: { requireEmail: 'yes' } },
    }, adminHeaders);
    assert.equal(badRuleType.status, 400);
    const badRuleRange = await reqJson('PUT', '/api/admin/site', {
      policy: { registration: { minPasswordLength: 4 } },
    }, adminHeaders);
    assert.equal(badRuleRange.status, 400);
    const partialRules = await reqJson('PUT', '/api/admin/site', {
      policy: { registration: { minPasswordLength: 12 } },
    }, adminHeaders);
    assert.equal(partialRules.status, 200);
    assert.deepEqual(partialRules.body.policy.registration, {
      requireEmail: false,
      minUsernameLength: 2,
      minPasswordLength: 12,
      requireStrongPassword: false,
    }, 'a partial rules update keeps the untouched defaults');
    const strictRules = await reqJson('PUT', '/api/admin/site', {
      policy: {
        registration: {
          requireEmail: true,
          requireStrongPassword: true,
          minUsernameLength: 5,
          minPasswordLength: 12,
        },
      },
    }, adminHeaders);
    assert.equal(strictRules.status, 200);
    const strictPublic = await reqJson('GET', '/api/site-info');
    assert.equal(strictPublic.body.policy.registration.requireEmail, true);

    const shortUser = await reqJson('POST', '/api/auth/register', {
      username: 'bob',
      password: 'Str0ngPass12',
      email: 'bob@example.com',
    });
    assert.equal(shortUser.status, 400);
    const shortPass = await reqJson('POST', '/api/auth/register', {
      username: 'ruler01',
      password: 'Pass1234',
      email: 'ruler@example.com',
    });
    assert.equal(shortPass.status, 400);
    const weakPass = await reqJson('POST', '/api/auth/register', {
      username: 'ruler01',
      password: 'onlylettersx',
      email: 'ruler@example.com',
    });
    assert.equal(weakPass.status, 400);
    const missingEmail = await reqJson('POST', '/api/auth/register', {
      username: 'ruler01',
      password: 'Str0ngPass12',
    });
    assert.equal(missingEmail.status, 400);
    const badEmail = await reqJson('POST', '/api/auth/register', {
      username: 'ruler01',
      password: 'Str0ngPass12',
      email: 'not-an-email',
    });
    assert.equal(badEmail.status, 400);
    const rulesRegister = await reqJson('POST', '/api/auth/register', {
      username: 'ruler01',
      password: 'Str0ngPass12',
      email: 'ruler@example.com',
      displayName: '规则测试员',
    });
    assert.equal(rulesRegister.status, 201);
    assert.equal(rulesRegister.body.user.email, 'ruler@example.com');
    const restoreRules = await reqJson('PUT', '/api/admin/site', {
      policy: { registration: { requireEmail: false, requireStrongPassword: false, minUsernameLength: 2, minPasswordLength: 8 } },
    }, adminHeaders);
    assert.equal(restoreRules.status, 200);
    assert.deepEqual(restoreRules.body.policy.registration, {
      requireEmail: false,
      minUsernameLength: 2,
      minPasswordLength: 8,
      requireStrongPassword: false,
    });

    // Audit keyword search + audit CSV export.
    const auditPolicy = await reqJson('GET', '/api/admin/audit?action=site.policy_update', undefined, adminGetHeaders);
    assert.equal(auditPolicy.body.total, 5, 'policyUpdate + reopen + 3 registration-rule updates');
    const auditKeyword = await reqJson('GET', '/api/admin/audit?q=' + encodeURIComponent('批量'), undefined, adminGetHeaders);
    assert.ok(auditKeyword.body.total >= 2);
    assert.ok(auditKeyword.body.items.every((log) => /批量/.test(log.detail)));
    const auditCsv = await fetchCsv('/api/admin/audit/export?action=announcement.create', adminGetHeaders);
    assert.equal(auditCsv.status, 200);
    assert.match(auditCsv.contentType, /text\/csv/);
    assert.ok(auditCsv.hasBom);
    assert.ok(auditCsv.text.includes('announcement.create') && auditCsv.text.includes('维护通知'));

    // Dashboard overview aggregates stats, 7-day trends and recent lists.
    const overview = await reqJson('GET', '/api/admin/overview', undefined, adminGetHeaders);
    assert.equal(overview.status, 200);
    assert.equal(overview.body.trends.days.length, 7);
    for (const key of ['registrations', 'logins', 'loginFailures', 'attempts']) {
      assert.ok(Array.isArray(overview.body.trends[key]) && overview.body.trends[key].length === 7);
    }
    assert.ok(overview.body.trends.registrations.reduce((a, b) => a + b, 0) >= 3);
    assert.ok(overview.body.trends.logins.reduce((a, b) => a + b, 0) >= 2);
    assert.ok(overview.body.trends.loginFailures.reduce((a, b) => a + b, 0) >= 2);
    assert.ok(overview.body.stats.users.total >= 3);
    assert.equal(overview.body.stats.announcements, 1);
    assert.equal(overview.body.announcements.published, 1);
    assert.ok(Array.isArray(overview.body.recentUsers) && overview.body.recentUsers.length >= 1);
    assert.ok(Array.isArray(overview.body.recentAudit) && overview.body.recentAudit.length >= 1);
    assert.ok(Array.isArray(overview.body.recentAuth) && overview.body.recentAuth.length >= 1);
    assert.ok(Array.isArray(overview.body.recentAnnouncements) && overview.body.recentAnnouncements.length >= 1);
    assert.equal(overview.body.schema.currentVersion, SCHEMA_VERSION);
    assert.equal(overview.body.policy.allowRegistration, true);
    const systemAfter = await reqJson('GET', '/api/admin/system', undefined, adminGetHeaders);
    assert.ok(systemAfter.body.stats.authLogs >= 8);
    assert.equal(systemAfter.body.stats.announcements, 1);
    assert.ok(systemAfter.body.authStats.total >= 8);
    assert.equal(systemAfter.body.policy.maintenanceMode, false);

    // Non-admin callers are locked out of every new endpoint.
    const userHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${carolLogin.body.token}`,
    };
    for (const pathName of [
      '/api/admin/auth-logs',
      '/api/admin/auth-logs/export',
      '/api/admin/overview',
      '/api/admin/announcements',
      '/api/admin/users/export',
      '/api/admin/audit/export',
    ]) {
      const forbidden = await reqJson('GET', pathName, undefined, userHeaders);
      assert.equal(forbidden.status, 403, `${pathName} must require admin`);
    }
    const forbiddenBulk = await reqJson('POST', '/api/admin/users/bulk', { action: 'enable', ids: [carolId] }, userHeaders);
    assert.equal(forbiddenBulk.status, 403);
    const forbiddenAnnouncement = await reqJson('POST', '/api/admin/announcements', {
      title: 'x',
      content: 'y',
    }, userHeaders);
    assert.equal(forbiddenAnnouncement.status, 403);

    // Persistence across reloads.
    const reloaded = new CloudStore(path.join(dir, 'db.json'));
    assert.ok(reloaded.data.authLogs.length >= 8);
    assert.equal(reloaded.data.announcements.length, 1);
    assert.equal(reloaded.data.announcements[0].title, '升级通知');
    assert.equal(reloaded.getSitePolicy().allowRegistration, true);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('learning records, event tracking, admin analytics & MCP endpoint', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  const mcp = async (payload, token) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers,
      body: typeof payload === 'string' ? payload : JSON.stringify(payload),
    });
    const text = await res.text();
    let body = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    return { status: res.status, body, headers: res.headers };
  };
  try {
    assert.equal(SCHEMA_VERSION, 12);
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'trackadmin',
      password: 'AdminPass123',
      displayName: '追踪管理员',
    });
    assert.equal(adminReg.status, 201);
    const adminRecord = store.findUserByUsername('trackadmin');
    adminRecord.role = 'admin';
    store._save();
    const adminLogin = await reqJson('POST', '/api/auth/login', {
      username: 'trackadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminHeaders = { Authorization: `Bearer ${adminLogin.body.token}` };

    const learnerReg = await reqJson('POST', '/api/auth/register', {
      username: 'learner01',
      password: 'LearnerPass123',
      displayName: '学习者一号',
    });
    assert.equal(learnerReg.status, 201);
    const learnerToken = learnerReg.body.token;
    const learnerId = learnerReg.body.user.id;
    const learnerHeaders = { Authorization: `Bearer ${learnerToken}` };
    assert.equal(store.data.learningEvents.length, 0, 'new JSON stores include learningEvents');

    // Two attempts on the same story sentence: dictation 65 + pronunciation 88.
    const todayKey = new Date().toISOString().slice(0, 10);
    const upload = await reqJson('POST', '/api/sync/upload', {
      attempts: [
        {
          clientAttemptId: 'web_dic_1',
          sentenceId: 'story_story_1_0',
          mode: 'dictation',
          difficulty: 'B1',
          overallScore: 65,
          accuracyScore: 65,
          weakPhonemes: ['/θ/'],
          referenceText: 'Hello there, traveler.',
          recognizedText: 'Hello there traveler',
          localDate: todayKey,
        },
        {
          clientAttemptId: 'web_spk_1',
          sentenceId: 'story_story_1_0',
          mode: 'pronunciation',
          difficulty: 'B1',
          overallScore: 88,
          accuracyScore: 90,
          fluencyScore: 84,
          completenessScore: 95,
          prosodyScore: 80,
          weakPhonemes: ['/θ/'],
          referenceText: 'Hello there, traveler.',
          recognizedText: 'Hello there traveler',
          localDate: todayKey,
        },
      ],
    }, learnerHeaders);
    assert.equal(upload.status, 200);
    assert.equal(upload.body.accepted, 2);

    // Learning behaviour events: batch with one invalid item, idempotent retries.
    const unauthEvent = await reqJson('POST', '/api/learning/events', {
      events: [{ kind: 'story_read', contentId: 'story_1' }],
    });
    assert.equal(unauthEvent.status, 401);
    const emptyEvent = await reqJson('POST', '/api/learning/events', { events: [] }, learnerHeaders);
    assert.equal(emptyEvent.status, 400);
    const badKind = await reqJson('POST', '/api/learning/events', {
      events: [{ clientEventId: 'bad-1', kind: 'hack_attempt' }],
    }, learnerHeaders);
    assert.equal(badKind.status, 400);
    const tooMany = await reqJson('POST', '/api/learning/events', {
      events: Array.from({ length: 201 }, (_, index) => ({ clientEventId: 'x' + index, kind: 'story_read' })),
    }, learnerHeaders);
    assert.equal(tooMany.status, 400);
    const eventBatch = await reqJson('POST', '/api/learning/events', {
      events: [
        { clientEventId: 'evt-read-1', kind: 'story_read', contentId: 'story_1', title: 'A Story', detail: '打开绘本', localDate: todayKey },
        { clientEventId: 'evt-vocab-1', kind: 'vocab_practice', contentId: 'abandon', title: 'abandon', detail: '拼写正确', score: 120, localDate: todayKey },
        { clientEventId: 'evt-bad-1', kind: 'not-real' },
      ],
    }, learnerHeaders);
    assert.equal(eventBatch.status, 200);
    assert.equal(eventBatch.body.accepted, 2);
    assert.equal(eventBatch.body.received, 2);
    assert.equal(eventBatch.body.skipped.length, 1);
    const storedEvent = store.data.learningEvents.find((event) => event.clientEventId === 'evt-vocab-1');
    assert.equal(storedEvent.score, 100, 'scores are clamped to 0..100');
    const dupBatch = await reqJson('POST', '/api/learning/events', {
      events: [
        { clientEventId: 'evt-read-1', kind: 'story_read', contentId: 'story_1', title: 'A Story' },
        { clientEventId: 'evt-vocab-1', kind: 'vocab_practice', contentId: 'abandon', title: 'abandon', score: 100 },
      ],
    }, learnerHeaders);
    assert.equal(dupBatch.status, 200);
    assert.equal(dupBatch.body.accepted, 0, 'duplicate clientEventId is idempotent');
    assert.equal(store.data.learningEvents.length, 2);
    const singleEvent = await reqJson('POST', '/api/learning/events', {
      clientEventId: 'evt-finish-1',
      kind: 'story_finish',
      contentId: 'story_1',
      title: 'A Story',
      detail: '读完全部 3 页',
    }, learnerHeaders);
    assert.equal(singleEvent.status, 200);
    assert.equal(singleEvent.body.accepted, 1);

    // Personal archive: aggregation, analysis, filtering, pagination.
    const unauthRecords = await reqJson('GET', '/api/users/me/records');
    assert.equal(unauthRecords.status, 401);
    const records = await reqJson('GET', '/api/users/me/records?days=7', undefined, learnerHeaders);
    assert.equal(records.status, 200);
    const snapshot = records.body;
    assert.equal(snapshot.summary.totalAttempts, 2);
    assert.equal(snapshot.summary.dictationCount, 1);
    assert.equal(snapshot.summary.pronunciationCount, 1);
    assert.equal(snapshot.summary.avgScore, 76.5);
    assert.equal(snapshot.summary.masteredCount, 1);
    assert.equal(snapshot.summary.contentCount, 1);
    assert.equal(snapshot.summary.storyReads, 1);
    assert.equal(snapshot.summary.storyFinishes, 1);
    assert.equal(snapshot.summary.vocabPractices, 1);
    assert.equal(snapshot.summary.eventCount, 3);
    assert.equal(snapshot.daily.length, 7);
    assert.equal(snapshot.daily[snapshot.daily.length - 1].attempts, 2);
    assert.equal(snapshot.week.current.attempts, 2);
    assert.equal(snapshot.week.previous.attempts, 0);
    assert.equal(snapshot.skills.length, 4);
    const fluency = snapshot.skills.find((item) => item.key === 'fluency');
    assert.equal(fluency.avg, 84);
    assert.equal(fluency.count, 1);
    assert.deepEqual(snapshot.weakPhonemes[0], { phoneme: '/θ/', count: 2 });
    assert.ok(snapshot.achievements.some((item) => item.id === 'first_step' && item.unlocked));
    assert.ok(snapshot.achievements.some((item) => item.id === 'story_first' && item.unlocked));
    assert.ok(!snapshot.achievements.some((item) => item.id === 'mastered_10' && item.unlocked));
    assert.equal(snapshot.contents.total, 1);
    assert.equal(snapshot.contents.items[0].sentenceId, 'story_story_1_0');
    assert.equal(snapshot.contents.items[0].status, 'mastered');
    assert.equal(snapshot.contents.items[0].source, 'story');
    assert.equal(snapshot.contents.items[0].source !== 'story' || snapshot.contents.items[0].storyId, 'story_1');
    assert.equal(snapshot.contents.items[0].bestScore, 88);
    assert.equal(snapshot.contents.items[0].dictationCount, 1);
    assert.equal(snapshot.contents.items[0].pronunciationCount, 1);
    assert.equal(snapshot.stories[0].storyId, 'story_1');
    assert.equal(snapshot.stories[0].reads, 1);
    assert.equal(snapshot.stories[0].finishes, 1);
    assert.equal(snapshot.stories[0].title, 'A Story');
    assert.equal(snapshot.vocabulary[0].word, 'abandon');
    assert.equal(snapshot.vocabulary[0].accuracy, 100);
    assert.equal(snapshot.timeline.total, 5);
    assert.equal(snapshot.timeline.totalAttempts, 2);
    assert.equal(snapshot.timeline.totalEvents, 3);
    assert.ok(snapshot.timeline.items.length <= 10);
    assert.ok(snapshot.suggestions.some((item) => item.id === 'phoneme:/θ/'));
    const suggestion = snapshot.suggestions.find((item) => item.id === 'phoneme:/θ/');
    assert.equal(suggestion.action.tab, 'speaking');
    assert.equal(suggestion.action.type, 'practice');

    const filteredMode = await reqJson('GET', '/api/users/me/records?mode=pronunciation', undefined, learnerHeaders);
    assert.equal(filteredMode.body.contents.total, 1);
    const filteredNone = await reqJson('GET', '/api/users/me/records?status=learning', undefined, learnerHeaders);
    assert.equal(filteredNone.body.contents.total, 0);
    const filteredQuery = await reqJson('GET', '/api/users/me/records?q=traveler', undefined, learnerHeaders);
    assert.equal(filteredQuery.body.contents.total, 1);
    const filteredMiss = await reqJson('GET', '/api/users/me/records?q=zzz-nothing', undefined, learnerHeaders);
    assert.equal(filteredMiss.body.contents.total, 0);
    const timelinePage2 = await reqJson('GET', '/api/users/me/records?timelinePage=2&timelinePageSize=2', undefined, learnerHeaders);
    assert.equal(timelinePage2.body.timeline.items.length, 2);
    assert.equal(timelinePage2.body.timeline.page, 2);

    // Admin tracking analytics.
    const forbiddenTracking = await reqJson('GET', '/api/admin/tracking', undefined, learnerHeaders);
    assert.equal(forbiddenTracking.status, 403);
    const forbiddenExport = await reqJson('GET', '/api/admin/tracking/export', undefined, learnerHeaders);
    assert.equal(forbiddenExport.status, 403);
    const unauthTracking = await reqJson('GET', '/api/admin/tracking');
    assert.equal(unauthTracking.status, 401);
    const tracking = await reqJson('GET', '/api/admin/tracking?days=7', undefined, adminHeaders);
    assert.equal(tracking.status, 200);
    const dashboard = tracking.body;
    assert.equal(dashboard.range.days, 7);
    assert.equal(dashboard.summary.totalUsers, 2);
    assert.equal(dashboard.summary.activeUsers, 1);
    assert.equal(dashboard.summary.activeRate, 50);
    assert.equal(dashboard.summary.trainedUsers, 1);
    assert.equal(dashboard.summary.storyLearners, 1);
    assert.equal(dashboard.summary.vocabLearners, 1);
    assert.equal(dashboard.summary.trainingTotal, 2);
    assert.equal(dashboard.summary.avgScore, 76.5);
    assert.equal(dashboard.summary.passRate, 50);
    assert.equal(dashboard.summary.storyReads, 1);
    assert.equal(dashboard.summary.vocabPractices, 1);
    assert.equal(dashboard.summary.eventCount, 3);
    assert.equal(dashboard.daily.length, 7);
    assert.equal(dashboard.modes.length, 2);
    assert.equal(dashboard.scoreBuckets.length, 4);
    assert.equal(dashboard.topContent[0].sentenceId, 'story_story_1_0');
    assert.equal(dashboard.topContent[0].attempts, 2);
    assert.equal(dashboard.topContent[0].learners, 1);
    assert.equal(dashboard.insights.hardestContent.length, 1);
    assert.equal(dashboard.insights.hardestContent[0].avgScore, 76.5);
    assert.equal(dashboard.insights.hardestContent[0].failRate, 50);
    assert.equal(dashboard.insights.inactiveCount, 0);
    assert.equal(dashboard.stories.length, 1);
    assert.equal(dashboard.vocabulary.length, 1);
    assert.equal(dashboard.userTable.total, 2);
    assert.equal(dashboard.recent.length, 5);
    assert.ok(dashboard.recent.some((item) => item.kind === 'story_finish' && item.username === 'learner01'));
    const topRow = dashboard.userTable.items.find((row) => row.username === 'learner01');
    assert.equal(topRow.attempts, 2);
    assert.equal(topRow.storyReads, 1);
    assert.equal(topRow.vocabPractices, 1);
    assert.equal(topRow.avgScore, 76.5);
    const searchedTracking = await reqJson('GET', '/api/admin/tracking?days=7&q=learner01', undefined, adminHeaders);
    assert.equal(searchedTracking.body.summary.totalUsers, 1);
    assert.equal(searchedTracking.body.summary.trainingTotal, 2);
    assert.equal(searchedTracking.body.userTable.total, 1);
    const pagedTracking = await reqJson('GET', '/api/admin/tracking?days=7&userPage=2&userPageSize=1', undefined, adminHeaders);
    assert.equal(pagedTracking.body.userTable.items.length, 1);
    assert.equal(pagedTracking.body.userTable.page, 2);
    assert.equal(pagedTracking.body.userTable.totalPages, 2);

    const exportRes = await fetch(`${baseUrl}/api/admin/tracking/export?days=7`, { headers: adminHeaders });
    assert.equal(exportRes.status, 200);
    assert.match(exportRes.headers.get('content-type') || '', /text\/csv/);
    assert.match(exportRes.headers.get('content-disposition') || '', /linguapulse-tracking-\d{8}\.csv/);
    const exportBuffer = Buffer.from(await exportRes.arrayBuffer());
    assert.ok(exportBuffer[0] === 0xef && exportBuffer[1] === 0xbb && exportBuffer[2] === 0xbf, 'CSV has UTF-8 BOM');
    const exportText = exportBuffer.toString('utf8').replace(/^\uFEFF/, '');
    assert.ok(exportText.includes('用户名') && exportText.includes('learner01'));
    assert.ok(exportText.includes('绘本阅读') && exportText.includes('词汇练习'));
    assert.ok(!exportText.includes('passwordHash'));
    assert.ok(!exportText.includes('passwordSalt'));
    const filteredExport = await fetch(`${baseUrl}/api/admin/tracking/export?days=7&q=trackadmin`, { headers: adminHeaders });
    const filteredExportText = Buffer.from(await filteredExport.arrayBuffer()).toString('utf8');
    assert.ok(filteredExportText.includes('trackadmin'));
    assert.ok(!filteredExportText.includes('learner01'));

    // MCP endpoint: initialize, tools, auth failures, tool calls & batch.
    const mcpGet = await fetch(`${baseUrl}/mcp`);
    assert.equal(mcpGet.status, 405);
    const descriptor = await mcpGet.json();
    assert.equal(descriptor.endpoint, '/mcp');
    assert.ok(descriptor.tools.includes('get_learning_overview'));
    assert.ok(descriptor.tools.includes('get_skill_analysis'));
    const badJson = await mcp('{not json');
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.error.code, -32700);
    const initRes = await mcp({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
    });
    assert.equal(initRes.status, 200);
    assert.equal(initRes.body.result.protocolVersion, '2025-03-26');
    assert.equal(initRes.body.result.serverInfo.name, 'linguapulse-mcp');
    assert.equal(initRes.body.result.capabilities.tools.listChanged, false);
    const notified = await mcp({ jsonrpc: '2.0', method: 'notifications/initialized' });
    assert.equal(notified.status, 202);
    assert.equal(notified.body, null);
    const listRes = await mcp({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    assert.equal(listRes.status, 200);
    const toolNames = listRes.body.result.tools.map((tool) => tool.name);
    assert.deepEqual(toolNames, [
      'get_learning_overview',
      'get_learning_records',
      'get_daily_trend',
      'get_review_plan',
      'get_skill_analysis',
      'search_stories',
      'get_story_detail',
      'search_vocabulary',
    ]);
    const noAuthCall = await mcp({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'get_learning_overview', arguments: {} },
    });
    assert.equal(noAuthCall.status, 401);
    assert.equal(noAuthCall.body.error.code, -32001);
    assert.match(noAuthCall.headers.get('www-authenticate') || '', /Bearer/);
    const overviewCall = await mcp({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'get_learning_overview', arguments: {} },
    }, learnerToken);
    assert.equal(overviewCall.status, 200);
    const overview = overviewCall.body.result.structuredContent;
    assert.equal(overview.summary.totalAttempts, 2);
    assert.equal(overview.summary.masteredCount, 1);
    assert.equal(overview.skills.length, 4);
    assert.equal(overview.week.current.attempts, 2);
    assert.ok(overview.achievements.some((item) => item.id === 'first_step'));
    assert.ok(overview.suggestions.length >= 1);
    const recordsCall = await mcp({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'get_learning_records', arguments: { mode: 'pronunciation', pageSize: 5 } },
    }, learnerToken);
    assert.equal(recordsCall.body.result.structuredContent.contents.total, 1);
    assert.equal(recordsCall.body.result.structuredContent.contents.pageSize, 5);
    const trendCall = await mcp({
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: { name: 'get_daily_trend', arguments: { days: 14 } },
    }, learnerToken);
    assert.equal(trendCall.body.result.structuredContent.days, 14);
    assert.equal(trendCall.body.result.structuredContent.daily.length, 14);
    const planCall = await mcp({
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: { name: 'get_review_plan', arguments: {} },
    }, learnerToken);
    assert.ok(planCall.body.result.structuredContent.suggestions.some((item) => item.id === 'phoneme:/θ/'));
    const skillCall = await mcp({
      jsonrpc: '2.0',
      id: 8,
      method: 'tools/call',
      params: { name: 'get_skill_analysis', arguments: {} },
    }, learnerToken);
    assert.equal(skillCall.body.result.structuredContent.skills.length, 4);
    assert.equal(skillCall.body.result.structuredContent.week.current.attempts, 2);
    assert.equal(skillCall.body.result.structuredContent.weakPhonemes[0].phoneme, '/θ/');
    const storiesCall = await mcp({
      jsonrpc: '2.0',
      id: 9,
      method: 'tools/call',
      params: { name: 'search_stories', arguments: { limit: 2 } },
    }, learnerToken);
    assert.equal(storiesCall.status, 200);
    const storySearch = storiesCall.body.result.structuredContent;
    assert.equal(storySearch.items.length, 2);
    assert.ok(storySearch.total >= 2);
    const storyDetailCall = await mcp({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: { name: 'get_story_detail', arguments: { storyId: storySearch.items[0].id } },
    }, learnerToken);
    assert.equal(storyDetailCall.body.result.structuredContent.story.id, storySearch.items[0].id);
    const missingStory = await mcp({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: { name: 'get_story_detail', arguments: { storyId: 'no-such-story' } },
    }, learnerToken);
    assert.equal(missingStory.body.result.isError, true);
    const vocabCall = await mcp({
      jsonrpc: '2.0',
      id: 12,
      method: 'tools/call',
      params: { name: 'search_vocabulary', arguments: { q: 'breakfast', limit: 5 } },
    }, learnerToken);
    assert.ok(vocabCall.body.result.structuredContent.items.length >= 1);
    assert.ok(vocabCall.body.result.structuredContent.items.every((item) => item.word.includes('breakfast')));
    const unknownTool = await mcp({
      jsonrpc: '2.0',
      id: 13,
      method: 'tools/call',
      params: { name: 'delete_everything', arguments: {} },
    }, learnerToken);
    assert.equal(unknownTool.body.error.code, -32602);
    const unknownMethod = await mcp({ jsonrpc: '2.0', id: 14, method: 'resources/read', params: {} }, learnerToken);
    assert.equal(unknownMethod.body.error.code, -32601);
    const batchRes = await mcp([
      { jsonrpc: '2.0', id: 20, method: 'ping' },
      { jsonrpc: '2.0', id: 21, method: 'resources/list' },
    ]);
    assert.equal(batchRes.status, 200);
    assert.equal(Array.isArray(batchRes.body), true);
    assert.equal(batchRes.body.length, 2);
    assert.equal(batchRes.body[1].result.resources.length, 0);
    const batchOnlyNotification = await mcp([
      { jsonrpc: '2.0', method: 'notifications/initialized' },
    ]);
    assert.equal(batchOnlyNotification.status, 202);

    // Deleting the learner removes the tracked behaviour events too.
    const removed = await reqJson('DELETE', `/api/admin/users/${learnerId}`, undefined, adminHeaders);
    assert.equal(removed.status, 200);
    assert.equal(store.data.learningEvents.filter((event) => event.userId === learnerId).length, 0);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('speech assessment: free users stay local, pro users route to Azure with local fallback', async () => {
  resetSpeechRateLimit();
  const { dir, store } = createTempStore();
  const azureCalls = [];
  let azureShouldFail = false;
  const speechFetch = async (url, init) => {
    azureCalls.push({ url: String(url), init });
    if (azureShouldFail) {
      return { ok: false, status: 500, text: async () => 'upstream error' };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        DisplayText: 'Hello there traveler',
        NBest: [
          {
            Display: 'Hello there traveler',
            PronunciationAssessment: {
              AccuracyScore: 88,
              FluencyScore: 84,
              CompletenessScore: 100,
              ProsodyScore: 79,
              PronScore: 85.5,
            },
            Words: [
              {
                Word: 'Hello',
                PronunciationAssessment: { AccuracyScore: 92.4, ErrorType: 'None' },
                Phonemes: [
                  { Phoneme: 'HH', PronunciationAssessment: { AccuracyScore: 95 } },
                  { Phoneme: 'AH', PronunciationAssessment: { AccuracyScore: 60 } },
                ],
              },
              {
                Word: 'there',
                PronunciationAssessment: { AccuracyScore: 80, ErrorType: 'None' },
                Phonemes: [],
              },
            ],
          },
        ],
      }),
    };
  };
  const server = await startServer({ store, port: 0, host: '127.0.0.1', speechFetch });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const savedEnv = {
    SPEECH_PROVIDER: process.env.SPEECH_PROVIDER,
    AZURE_SPEECH_KEY: process.env.AZURE_SPEECH_KEY,
    AZURE_SPEECH_REGION: process.env.AZURE_SPEECH_REGION,
    AZURE_SPEECH_ENDPOINT: process.env.AZURE_SPEECH_ENDPOINT,
    SPEECH_MAX_AUDIO_BYTES: process.env.SPEECH_MAX_AUDIO_BYTES,
  };
  const restoreEnv = () => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  const postJson = async (pathName, body, token) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  const getJson = async (pathName, token) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  try {
    for (const key of Object.keys(savedEnv)) delete process.env[key];
    const learnerReg = await postJson('/api/auth/register', {
      username: 'speaker01',
      password: 'SpeakerPass123',
      displayName: '口语学习者',
    });
    assert.equal(learnerReg.status, 201);
    assert.equal(learnerReg.body.user.plan, 'free');
    const learnerToken = learnerReg.body.token;
    const learnerId = learnerReg.body.user.id;

    const adminReg = await postJson('/api/auth/register', {
      username: 'speechadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminReg.status, 201);
    store.findUserByUsername('speechadmin').role = 'admin';
    store._save();
    const adminLogin = await postJson('/api/auth/login', {
      username: 'speechadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;

    // Capabilities: guest and free accounts default to local scoring.
    const guestCaps = await getJson('/api/assess/speech/capabilities');
    assert.equal(guestCaps.status, 200);
    assert.equal(guestCaps.body.tier, 'free');
    assert.deepEqual(guestCaps.body.providers, ['local']);
    assert.equal(guestCaps.body.defaultProvider, 'local');
    assert.equal(guestCaps.body.cloudAvailable, false);

    // Free plan scores locally from spokenText and records an attempt.
    const localRes = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveler',
      sentenceId: 'sp_free_1',
      difficulty: 'B1',
      durationMs: 2000,
      clientAttemptId: 'spk_free_1',
    }, learnerToken);
    assert.equal(localRes.status, 200);
    assert.equal(localRes.body.provider, 'local');
    assert.equal(localRes.body.fallback, false);
    assert.equal(localRes.body.assessment.provider, 'local');
    assert.equal(localRes.body.assessment.isCloudResult, false);
    assert.ok(localRes.body.assessment.overallScore > 80);
    assert.equal(localRes.body.level.totalAttempts, 1);
    assert.equal(
      store.getUserAttempts(learnerId).some((a) => a.clientAttemptId === 'spk_free_1'),
      true,
    );

    // Audio-only requests are rejected for free users (no server-side ASR).
    const audioOnly = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: Buffer.from('fake-wav-bytes').toString('base64'),
    }, learnerToken);
    assert.equal(audioOnly.status, 400);
    assert.equal(audioOnly.body.code, 'spoken_text_required');
    assert.equal(azureCalls.length, 0);

    // Configure Azure: free users still never touch the paid provider.
    process.env.SPEECH_PROVIDER = 'azure';
    process.env.AZURE_SPEECH_KEY = 'test-azure-key';
    process.env.AZURE_SPEECH_REGION = 'eastasia';
    const freeCaps = await getJson('/api/assess/speech/capabilities', learnerToken);
    assert.equal(freeCaps.body.tier, 'free');
    assert.equal(freeCaps.body.defaultProvider, 'local');
    assert.equal(freeCaps.body.cloudAvailable, true);
    const freeWithAudio = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveler',
      audioBase64: Buffer.alloc(320, 1).toString('base64'),
    }, learnerToken);
    assert.equal(freeWithAudio.status, 200);
    assert.equal(freeWithAudio.body.provider, 'local');
    assert.equal(freeWithAudio.body.fallback, false);
    assert.equal(azureCalls.length, 0);

    // Promote to pro through the admin console.
    const planUpdate = await fetch(`${baseUrl}/api/admin/users/${learnerId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ plan: 'pro' }),
    });
    assert.equal(planUpdate.status, 200);
    assert.equal((await planUpdate.json()).user.plan, 'pro');

    const proCaps = await getJson('/api/assess/speech/capabilities', learnerToken);
    assert.equal(proCaps.body.tier, 'paid');
    assert.equal(proCaps.body.defaultProvider, 'azure');
    assert.equal(proCaps.body.cloudAvailable, true);

    // Pro user with audio reaches Azure; the result is parsed and stored.
    const audio64 = Buffer.alloc(3200, 1).toString('base64');
    const cloudRes = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: audio64,
      accentTarget: 'en-GB',
      sentenceId: 'sp_pro_1',
      difficulty: 'B2',
      durationMs: 1800,
      clientAttemptId: 'spk_pro_1',
    }, learnerToken);
    assert.equal(cloudRes.status, 200);
    assert.equal(cloudRes.body.provider, 'azure');
    assert.equal(cloudRes.body.tier, 'paid');
    assert.equal(cloudRes.body.fallback, false);
    assert.equal(cloudRes.body.assessment.provider, 'azure');
    assert.equal(cloudRes.body.assessment.isCloudResult, true);
    assert.equal(cloudRes.body.assessment.recognizedText, 'Hello there traveler');
    assert.equal(cloudRes.body.assessment.overallScore, 85.5);
    assert.equal(cloudRes.body.assessment.accuracyScore, 88);
    assert.deepEqual(cloudRes.body.assessment.weakPhonemes, ['/AH/']);
    assert.equal(
      cloudRes.body.assessment.words.some((w) => w.word === 'Hello' && w.phonemes.length === 2),
      true,
    );
    assert.equal(cloudRes.body.level.totalAttempts, 3);
    assert.equal(azureCalls.length, 1);
    const azureCall = azureCalls[0];
    const azureUrl = new URL(azureCall.url);
    assert.equal(azureUrl.hostname, 'eastasia.stt.speech.microsoft.com');
    assert.equal(azureUrl.searchParams.get('language'), 'en-GB');
    assert.equal(azureUrl.searchParams.get('format'), 'detailed');
    assert.equal(azureCall.init.headers['Ocp-Apim-Subscription-Key'], 'test-azure-key');
    const paHeader = JSON.parse(
      Buffer.from(azureCall.init.headers['Pronunciation-Assessment'], 'base64').toString('utf8'),
    );
    assert.equal(paHeader.ReferenceText, 'Hello there traveler');
    assert.equal(paHeader.Granularity, 'Phoneme');
    assert.equal(paHeader.EnableProsodyAssessment, false);
    const storedCloud = store
      .getUserAttempts(learnerId)
      .find((a) => a.clientAttemptId === 'spk_pro_1');
    assert.equal(storedCloud.recognizedText, 'Hello there traveler');
    assert.equal(storedCloud.referenceText, 'Hello there traveler');

    // Missing audio for a pro user falls back to local transcript scoring.
    const noAudio = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveler',
    }, learnerToken);
    assert.equal(noAudio.status, 200);
    assert.equal(noAudio.body.provider, 'local');
    assert.equal(noAudio.body.requestedProvider, 'azure');
    assert.equal(noAudio.body.fallback, true);
    assert.equal(noAudio.body.fallbackReason, 'audio_missing');

    // Azure failure falls back to local when a transcript exists...
    azureShouldFail = true;
    const failedFallback = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveller',
      audioBase64: audio64,
      clientAttemptId: 'spk_pro_fallback',
    }, learnerToken);
    assert.equal(failedFallback.status, 200);
    assert.equal(failedFallback.body.provider, 'local');
    assert.equal(failedFallback.body.fallback, true);
    assert.match(failedFallback.body.fallbackReason, /^cloud_failed:/);
    assert.ok(failedFallback.body.assessment.overallScore > 0);

    // ...and surfaces a 502 when there is no transcript to fall back to.
    const failedNoTranscript = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: audio64,
    }, learnerToken);
    assert.equal(failedNoTranscript.status, 502);
    assert.equal(failedNoTranscript.body.provider, 'azure');
    assert.match(failedNoTranscript.body.code, /^azure_http_500/);
    azureShouldFail = false;

    // Invalid Base64 and oversized audio are rejected as client errors.
    const badAudio = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: '***not-base64***',
    }, learnerToken);
    assert.equal(badAudio.status, 400);
    assert.equal(badAudio.body.code, 'invalid_audio');
    process.env.SPEECH_MAX_AUDIO_BYTES = '1024';
    const tooLarge = await postJson('/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: Buffer.alloc(2048, 1).toString('base64'),
    }, learnerToken);
    assert.equal(tooLarge.status, 413);
    assert.equal(tooLarge.body.code, 'audio_too_large');
    delete process.env.SPEECH_MAX_AUDIO_BYTES;

    // Module-level routing: explicit local disables cloud for paid users,
    // unsupported providers degrade safely, and the parser rejects empty NBest.
    const localPaid = await assessSpeech({
      referenceText: 'Read this sentence',
      spokenText: 'Read this sentence',
      plan: 'pro',
      env: {
        SPEECH_PROVIDER: 'local',
        AZURE_SPEECH_KEY: 'k',
        AZURE_SPEECH_REGION: 'eastasia',
      },
      fetchImpl: async () => {
        throw new Error('should not be called');
      },
    });
    assert.equal(localPaid.provider, 'local');
    assert.equal(localPaid.fallback, true);
    assert.equal(localPaid.fallbackReason, 'cloud_disabled');
    const unsupported = await assessSpeech({
      referenceText: 'Read this sentence',
      spokenText: 'Read this sentence',
      plan: 'pro',
      env: { SPEECH_PROVIDER: 'speechsuper' },
      fetchImpl: async () => {
        throw new Error('should not be called');
      },
    });
    assert.equal(unsupported.fallbackReason, 'unsupported_provider');
    assert.equal(unsupported.requestedProvider, 'speechsuper');
    const freeCapsModule = getSpeechCapabilities({
      plan: 'free',
      env: { AZURE_SPEECH_KEY: 'k', AZURE_SPEECH_REGION: 'eastasia' },
    });
    assert.equal(freeCapsModule.defaultProvider, 'local');

    // Prosody is an Azure add-on and stays disabled unless explicitly enabled.
    const autoUnconfigured = await assessSpeech({
      referenceText: 'Read this sentence',
      spokenText: 'Read this sentence',
      plan: 'pro',
      env: {},
      fetchImpl: async () => {
        throw new Error('should not be called');
      },
    });
    assert.equal(autoUnconfigured.provider, 'local');
    assert.equal(autoUnconfigured.tier, 'paid');
    assert.equal(autoUnconfigured.fallback, true);
    assert.equal(autoUnconfigured.fallbackReason, 'cloud_not_configured');
    let prosodyHeader = null;
    const prosodyEnabled = await assessSpeech({
      referenceText: 'Read this sentence',
      plan: 'pro',
      env: {
        SPEECH_PROVIDER: 'azure',
        AZURE_SPEECH_KEY: 'k',
        AZURE_SPEECH_REGION: 'eastasia',
        AZURE_SPEECH_PROSODY: '1',
      },
      audioBase64: Buffer.alloc(320, 2).toString('base64'),
      fetchImpl: async (_url, init) => {
        prosodyHeader = JSON.parse(
          Buffer.from(init.headers['Pronunciation-Assessment'], 'base64').toString('utf8'),
        );
        return {
          ok: true,
          status: 200,
          json: async () => ({
            DisplayText: 'Read this sentence',
            NBest: [{ Display: 'Read this sentence', Words: [] }],
          }),
        };
      },
    });
    assert.equal(prosodyEnabled.provider, 'azure');
    assert.equal(prosodyHeader.EnableProsodyAssessment, true);
    assert.throws(() => parseAzureAssessment({ NBest: [] }), SpeechAssessmentError);
    assert.throws(() => parseAzureAssessment({}), /未返回有效/);
  } finally {
    restoreEnv();
    resetSpeechRateLimit();
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('speech assessment: parses Azure short-audio flattened pronunciation response', () => {
  const parsed = parseAzureAssessment({
    DisplayText: 'I want coffee',
    NBest: [
      {
        Display: 'I want coffee',
        AccuracyScore: 91.2,
        FluencyScore: 84.5,
        CompletenessScore: 100,
        ProsodyScore: 78,
        PronScore: 88.1,
        Words: [
          {
            Word: 'I',
            AccuracyScore: 96,
            ErrorType: 'None',
            Phonemes: [{ Phoneme: 'ay', AccuracyScore: 95 }],
          },
          {
            Word: 'coffee',
            AccuracyScore: 64.5,
            ErrorType: 'Mispronunciation',
            Phonemes: [
              { Phoneme: 'k', AccuracyScore: 55, ErrorType: 'Mispronunciation' },
            ],
          },
        ],
      },
    ],
  }, 120);
  assert.equal(parsed.overallScore, 88.1);
  assert.equal(parsed.accuracyScore, 91.2);
  assert.equal(parsed.fluencyScore, 84.5);
  assert.equal(parsed.completenessScore, 100);
  assert.equal(parsed.prosodyScore, 78);
  assert.equal(parsed.matchedWords, 1);
  assert.equal(parsed.totalWords, 2);
  assert.deepEqual(parsed.weakPhonemes, ['/k/']);
  assert.equal(parsed.words[1].accuracyScore, 64.5);
  assert.equal(parsed.words[1].errorType, 'Mispronunciation');
  assert.equal(parsed.words[1].phonemes[0].symbol, '/k/');
  assert.equal(parsed.words[1].phonemes[0].accuracyScore, 55);
  assert.match(parsed.coachingTip, /\/k\//);
});

test('speech assessment: clamps max duration to Azure short-audio 30s limit', async () => {
  assert.equal(getSpeechConfig({}).maxDurationMs, 30000);
  assert.equal(
    getSpeechConfig({ SPEECH_MAX_DURATION_MS: '40000' }).maxDurationMs,
    30000,
  );
  assert.equal(
    getSpeechConfig({ SPEECH_MAX_DURATION_MS: '20000' }).maxDurationMs,
    20000,
  );
  await assert.rejects(
    () =>
      assessSpeech({
        referenceText: 'Hello',
        spokenText: 'Hello',
        durationMs: 30001,
        env: {},
      }),
    /durationMs 不能超过 30000/,
  );
});

test('speech assessment: accepts Azure Speech base endpoint override', async () => {
  let requestedUrl = '';
  const result = await assessSpeech({
    referenceText: 'I want coffee',
    plan: 'pro',
    audioBase64: Buffer.alloc(320, 1).toString('base64'),
    env: {
      SPEECH_PROVIDER: 'azure',
      AZURE_SPEECH_KEY: 'k',
      AZURE_SPEECH_REGION: 'eastasia',
      AZURE_SPEECH_ENDPOINT: 'https://eastasia.stt.speech.microsoft.com/',
    },
    fetchImpl: async (url) => {
      requestedUrl = String(url);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          DisplayText: 'I want coffee',
          NBest: [{ Display: 'I want coffee', PronScore: 90, Words: [] }],
        }),
      };
    },
  });
  const parsedUrl = new URL(requestedUrl);
  assert.equal(parsedUrl.hostname, 'eastasia.stt.speech.microsoft.com');
  assert.equal(
    parsedUrl.pathname,
    '/speech/recognition/conversation/cognitiveservices/v1',
  );
  assert.equal(parsedUrl.searchParams.get('language'), 'en-US');
  assert.equal(parsedUrl.searchParams.get('format'), 'detailed');
  assert.equal(result.provider, 'azure');
  assert.equal(result.assessment.overallScore, 90);
});

test('offline ASR models are listed publicly and served with range support', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const catalogRes = await fetch(`${baseUrl}/api/speech/models`);
    assert.equal(catalogRes.status, 200);
    const catalog = await catalogRes.json();
    const model = catalog.models.find((m) => m.id === 'moonshine-tiny-en-int8');
    assert.ok(model, 'moonshine model should be listed');
    assert.equal(model.files.length, 5);
    assert.equal(model.totalBytes, 123967539);
    assert.equal(model.license, 'MIT');

    const tokens = model.files.find((f) => f.name === 'tokens.txt');
    const tokensRes = await fetch(`${baseUrl}${tokens.url}`);
    assert.equal(tokensRes.status, 200);
    assert.equal(tokensRes.headers.get('content-type'), 'text/plain; charset=utf-8');
    const tokensBytes = Buffer.from(await tokensRes.arrayBuffer());
    assert.equal(tokensBytes.length, tokens.size);
    assert.equal(
      crypto.createHash('sha256').update(tokensBytes).digest('hex'),
      tokens.sha256,
    );

    const preprocess = model.files.find((f) => f.name === 'preprocess.onnx');
    const ranged = await fetch(`${baseUrl}${preprocess.url}`, {
      headers: { Range: 'bytes=0-99' },
    });
    assert.equal(ranged.status, 206);
    assert.equal(
      ranged.headers.get('content-range'),
      `bytes 0-99/${preprocess.size}`,
    );
    assert.equal(ranged.headers.get('content-length'), '100');
    assert.equal((await ranged.arrayBuffer()).byteLength, 100);

    const invalid = await fetch(`${baseUrl}${preprocess.url}`, {
      headers: { Range: 'bytes=999999999-' },
    });
    assert.equal(invalid.status, 416);
    assert.equal(invalid.headers.get('content-range'), `bytes */${preprocess.size}`);

    // Path traversal outside assets/ is still rejected.
    const traversal = await fetch(`${baseUrl}/assets/..%2F..%2Fpackage.json`);
    assert.equal(traversal.status, 403);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('offline TTS (Kokoro) models are listed publicly and downloadable', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const catalogRes = await fetch(`${baseUrl}/api/speech/tts-models`);
    assert.equal(catalogRes.status, 200);
    const catalog = await catalogRes.json();
    const model = catalog.models.find(
      (m) => m.id === 'kokoro-int8-multi-lang-v1_1',
    );
    assert.ok(model, 'kokoro model should be listed');
    assert.equal(model.engine, 'kokoro');
    assert.equal(model.files.length, 4);
    const expectedNames = new Set([
      'model.int8.onnx',
      'voices.bin',
      'tokens.txt',
      'lexicon-us-en.txt',
    ]);
    for (const file of model.files) {
      assert.ok(expectedNames.has(file.name), `unexpected file ${file.name}`);
      assert.ok(file.size > 0, `${file.name} size must be positive`);
      assert.match(file.sha256, /^[0-9a-f]{64}$/);

      const fileRes = await fetch(`${baseUrl}${file.url}`);
      assert.equal(fileRes.status, 200);
      const bytes = Buffer.from(await fileRes.arrayBuffer());
      assert.equal(bytes.length, file.size);
      assert.equal(
        crypto.createHash('sha256').update(bytes).digest('hex'),
        file.sha256,
      );
    }
    assert.equal(model.totalBytes, model.files.reduce((s, f) => s + f.size, 0));
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('friend links survive an async-settings store (MySQL regression)', async () => {
  // The MySQL store implements getSiteSettings/saveSiteSettings as async
  // methods; app.js once read them synchronously inside listFriendLinks,
  // which turned every list into an empty array and made each POST overwrite
  // the stored list with just the newest entry. This test simulates the
  // MySQL store shape on top of the JSON store to pin the regression.
  const { dir, store } = createTempStore();
  const boundGet = store.getSiteSettings.bind(store);
  const boundSave = store.saveSiteSettings.bind(store);
  store.getSiteSettings = async () => boundGet();
  store.saveSiteSettings = async (patch) => boundSave(patch);
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  try {
    const reg = await reqJson('POST', '/api/auth/register', {
      username: 'linkadmin',
      password: 'LinkAdmin123',
      displayName: '链接管理员',
    });
    assert.equal(reg.status, 201);
    store.findUserByUsername('linkadmin').role = 'admin';
    store._save();
    const login = await reqJson('POST', '/api/auth/login', {
      username: 'linkadmin',
      password: 'LinkAdmin123',
    });
    const adminHeaders = { Authorization: `Bearer ${login.body.token}` };

    // Create two links; both must still be listed afterwards.
    const first = await reqJson(
      'POST',
      '/api/admin/friend-links',
      { name: 'Flutter 中文社区', url: 'https://flutter.cn', sortOrder: 10, enabled: true },
      adminHeaders,
    );
    assert.equal(first.status, 201);
    const second = await reqJson(
      'POST',
      '/api/admin/friend-links',
      { name: 'Dart 官网', url: 'https://dart.dev', sortOrder: 20, enabled: false },
      adminHeaders,
    );
    assert.equal(second.status, 201);

    const adminList = await reqJson('GET', '/api/admin/friend-links', undefined, adminHeaders);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.total, 2, 'both created links must be listed');
    assert.equal(adminList.body.items[0].name, 'Flutter 中文社区');
    assert.equal(adminList.body.items[1].enabled, false);

    // Public endpoint exposes enabled links only.
    const publicList = await fetch(`${baseUrl}/api/friend-links`);
    const publicBody = await publicList.json();
    assert.equal(publicBody.total, 1);
    assert.equal(publicBody.items[0].name, 'Flutter 中文社区');

    // Toggle + delete keep the full list intact.
    const secondId = adminList.body.items[1].id;
    const toggle = await reqJson(
      'PUT',
      `/api/admin/friend-links/${secondId}`,
      { enabled: true },
      adminHeaders,
    );
    assert.equal(toggle.status, 200);
    const afterToggle = await fetch(`${baseUrl}/api/friend-links`);
    assert.equal((await afterToggle.json()).total, 2);
    const removed = await reqJson(
      'DELETE',
      `/api/admin/friend-links/${secondId}`,
      undefined,
      adminHeaders,
    );
    assert.equal(removed.status, 200);
    const afterDelete = await reqJson('GET', '/api/admin/friend-links', undefined, adminHeaders);
    assert.equal(afterDelete.body.total, 1);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('portal client TAB_ORDER covers every server route (donate regression)', () => {
  // The client resolves unknown tabs to the overview (home) workspace in
  // resolveTabAccess/tabFromPathname. When the donate route was added to the
  // server-side PORTAL_TABS but not to the client TAB_ORDER, every visit to
  // /donate silently landed on the home page. This test keeps both route
  // tables in lockstep by extracting them from the real sources.
  const core = fs.readFileSync(
    new URL('../src/web_ui/client_core.js', import.meta.url),
    'utf8',
  );
  const clientMatch = /const TAB_ORDER = \[([^\]]+)\]/.exec(core);
  assert.ok(clientMatch, 'client_core.js must declare a TAB_ORDER array');
  const clientTabs = clientMatch[1]
    .split(',')
    .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);

  const page = fs.readFileSync(
    new URL('../src/web_page.js', import.meta.url),
    'utf8',
  );
  const serverMatch = /const PORTAL_TABS = \[([^\]]+)\]/.exec(page);
  assert.ok(serverMatch, 'web_page.js must declare a PORTAL_TABS array');
  const serverTabs = serverMatch[1]
    .split(',')
    .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);

  for (const route of serverTabs) {
    assert.ok(
      clientTabs.includes(route),
      `client TAB_ORDER is missing server route "${route}" — visiting /${route} would fall back to the home page`,
    );
  }
  // The donate workspace also needs its panel, title and loader wired up.
  const body = fs.readFileSync(
    new URL('../src/web_ui/body.html', import.meta.url),
    'utf8',
  );
  assert.ok(body.includes('id="tab-donate"'), 'portal body must contain the donate panel');
  assert.ok(core.includes("donate: '捐赠支持'"), 'TAB_TITLES must label the donate workspace');
  const donate = fs.readFileSync(
    new URL('../src/web_ui/client_donate.js', import.meta.url),
    'utf8',
  );
  assert.ok(donate.includes('function loadDonatePage'), 'client_donate.js must define loadDonatePage');
});

test('admin site voices render as a grouped select with a custom fallback', () => {
  // The admin console renders the three site voice fields as selects grouped
  // by voice source (accent) with a hidden text input for custom names. The
  // change dispatcher must know the adminVoiceSelectChanged action.
  const content = fs.readFileSync(
    new URL('../src/web_ui/client_admin_content.js', import.meta.url),
    'utf8',
  );
  const core = fs.readFileSync(
    new URL('../src/web_ui/client_admin_core.js', import.meta.url),
    'utf8',
  );
  assert.ok(
    content.includes('const ADMIN_EDGE_VOICE_GROUPS = ['),
    'client_admin_content.js must declare the Edge voice catalogue',
  );
  assert.ok(
    content.includes("data-admin-change=\"adminVoiceSelectChanged\""),
    'voice selects must be wired to the delegated change dispatcher',
  );
  assert.ok(
    core.includes("if (action === 'adminVoiceSelectChanged')"),
    'adminDispatchContentAction must handle adminVoiceSelectChanged',
  );
  const groupMatches = [...content.matchAll(/\{ name: '([A-Za-z0-9-]+)'/g)];
  assert.ok(groupMatches.length >= 70, 'voice catalogue should list a useful set of voices');
  const groupCount = [...content.matchAll(/label: 'Edge TTS · [^']+'/g)].length;
  assert.ok(groupCount >= 15, 'voice catalogue should group voices by source', `got ${groupCount} groups`);
  // Short names may span language/dialect segments (zh-CN-liaoning-XiaobeiNeural)
  // but must stay within the same charset the save handler enforces.
  const voicePattern = /^[A-Za-z0-9-]+Neural$/;
  for (const match of groupMatches) {
    assert.match(
      match[1],
      voicePattern,
      `voice "${match[1]}" is not a valid Edge TTS short name`,
    );
  }
  // The three site fields must render through the grouped select helper.
  for (const fieldId of ['adminSiteVoice', 'adminSiteReadingVoice', 'adminSiteDialogueVoice']) {
    assert.ok(
      content.includes("adminVoiceFieldHtml('" + fieldId + "'"),
      `field ${fieldId} must render via adminVoiceFieldHtml`,
    );
  }
  // The catalogue sync UI must be present: status line, manual audit button
  // and the dispatcher wiring for the refresh action.
  assert.ok(
    content.includes('adminVoiceCatalogStatusHtml()'),
    'site identity panel must embed the voice catalog status line',
  );
  assert.ok(
    content.includes('buildAdminVoiceGroups()'),
    'voice selects must build groups from the synced catalog with curated fallback',
  );
  assert.ok(
    core.includes("if (action === 'refreshAdminVoiceCatalog')"),
    'adminDispatchContentAction must handle refreshAdminVoiceCatalog',
  );
});

test('voice catalog: upstream sync, persistence, failure retention and scheduling', async () => {
  const rawUpstream = [
    {
      ShortName: 'zh-CN-XiaoxiaoNeural',
      Gender: 'Female',
      Locale: 'zh-CN',
      FriendlyName: 'Microsoft Xiaoxiao Online (Natural) - Chinese (Mandarin)',
      VoiceTag: { ContentCategories: ['News'], VoicePersonalities: ['Warm'] },
    },
    {
      ShortName: 'en-US-AriaNeural',
      Gender: 'Female',
      Locale: 'en-US',
      FriendlyName: 'Microsoft Aria Online (Natural) - English (United States)',
      VoiceTag: { ContentCategories: ['News'], VoicePersonalities: ['Positive'] },
    },
    // Duplicates, malformed and non-object entries are dropped.
    { ShortName: 'en-US-AriaNeural', Gender: 'Female', Locale: 'en-US' },
    { ShortName: '', Locale: 'en-US' },
    null,
    'garbage',
  ];
  const normalized = normalizeVoiceEntries(rawUpstream);
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].shortName, 'en-US-AriaNeural');
  assert.deepEqual(normalized[0].categories, ['News']);
  assert.deepEqual(normalized[0].personalities, ['Positive']);
  assert.equal(normalized[1].locale, 'zh-CN');
  assert.deepEqual(normalizeVoiceEntries(null), []);
  assert.deepEqual(normalizeVoiceEntries('nope'), []);

  // Endpoint fallback: the first host fails, the second serves the list, and
  // both requests carry the Edge TTS DRM query parameters.
  const calls = [];
  const okBody = async () => rawUpstream;
  const fallbackFetch = (url) => {
    calls.push(String(url));
    if (calls.length === 1) {
      return Promise.resolve({ ok: false, status: 503, json: okBody });
    }
    return Promise.resolve({ ok: true, status: 200, json: okBody });
  };
  const voices = await fetchEdgeVoiceCatalog({ fetchImpl: fallbackFetch });
  assert.equal(voices.length, 2);
  assert.equal(calls.length, 2);
  assert.match(calls[0], /api\.msedgeservices\.com/);
  assert.match(calls[1], /speech\.platform\.bing\.com/);
  assert.match(calls[0], /TrustedClientToken=/);
  assert.match(calls[0], /Sec-MS-GEC=/);

  // Every endpoint failing must throw with a structured message so callers
  // keep serving the previous cached catalogue.
  const deadFetch = async () => ({ ok: false, status: 500, json: okBody });
  await assert.rejects(
    () => fetchEdgeVoiceCatalog({ fetchImpl: deadFetch }),
    /音色接口不可用/,
  );

  // Persist + read round-trip (source flag preserved); a failed refresh must
  // keep the previous document untouched.
  const { dir, store } = createTempStore();
  const goodFetch = async () => ({ ok: true, status: 200, json: okBody });
  const doc = await refreshVoiceCatalog(store, { fetchImpl: goodFetch, source: 'manual' });
  assert.equal(doc.count, 2);
  assert.equal(doc.source, 'manual');
  const saved = await readVoiceCatalog(store);
  assert.ok(saved);
  assert.equal(saved.count, 2);
  assert.equal(saved.source, 'manual');
  assert.equal(saved.voices[0].shortName, 'en-US-AriaNeural');
  await assert.rejects(() => refreshVoiceCatalog(store, { fetchImpl: deadFetch }));
  const afterFailure = await readVoiceCatalog(store);
  assert.ok(afterFailure, 'failed refresh must not clear the cached catalogue');
  assert.equal(afterFailure.count, 2);

  // Corrupt stored documents degrade to null instead of poisoning renders.
  await store.saveSiteSettings({ voiceCatalog: 'corrupt' });
  assert.equal(await readVoiceCatalog(store), null);
  await store.saveSiteSettings({ voiceCatalog: { voices: [] } });
  assert.equal(await readVoiceCatalog(store), null);

  // Daily audit at 03:17 local time, rolling to tomorrow when already past.
  const beforeRun = new Date(2026, 11, 29, 1, 0, 0).getTime();
  assert.equal(
    computeNextRunMs(beforeRun),
    new Date(2026, 11, 29, 3, 17, 0).getTime() - beforeRun,
  );
  const afterRun = new Date(2026, 11, 29, 10, 0, 0).getTime();
  assert.equal(
    computeNextRunMs(afterRun),
    new Date(2026, 11, 30, 3, 17, 0).getTime() - afterRun,
  );
});

test('voice catalog admin endpoints: GET returns the synced catalogue', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const admin = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'voiceadmin', password: 'pass1234' }),
      })
    ).json();
    store.findUserByUsername('voiceadmin').role = 'admin';
    store._save();
    const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` };

    // Before any sync the catalogue is absent and the console falls back to
    // the curated list.
    const empty = await (await fetch(`${baseUrl}/api/admin/voice-catalog`, { headers: adminHeaders })).json();
    assert.equal(empty.status === undefined ? 200 : empty.status, 200);
    assert.equal(empty.catalog, null);

    // Seed a catalogue the way the scheduler would, then read it back.
    const okBody = async () => [
      { ShortName: 'en-US-AriaNeural', Gender: 'Female', Locale: 'en-US', FriendlyName: 'Aria', VoiceTag: {} },
      { ShortName: 'zh-CN-XiaoxiaoNeural', Gender: 'Female', Locale: 'zh-CN', FriendlyName: 'Xiaoxiao', VoiceTag: {} },
    ];
    const savedDoc = await refreshVoiceCatalog(store, {
      fetchImpl: async () => ({ ok: true, status: 200, json: okBody }),
    });
    assert.equal(savedDoc.count, 2);
    const seeded = await (await fetch(`${baseUrl}/api/admin/voice-catalog`, { headers: adminHeaders })).json();
    assert.ok(seeded.catalog);
    assert.equal(seeded.catalog.count, 2);
    assert.equal(seeded.catalog.voices[0].shortName, 'en-US-AriaNeural');

    // Anonymous and non-admin callers are rejected.
    const anon = await fetch(`${baseUrl}/api/admin/voice-catalog`);
    assert.equal(anon.status, 401);
    const refresh = await fetch(`${baseUrl}/api/admin/voice-catalog/refresh`, { method: 'POST' });
    assert.equal(refresh.status, 401);
  } finally {
    server.close();
  }
});

test('personal login security: per-user auth stats, IP list and scoped endpoint', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const user = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'secuser', password: 'pass1234' }),
      })
    ).json();
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` };

    // One wrong-password attempt: recorded as a failed login tied to the user.
    const failed = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'secuser', password: 'wrong-pass' }),
    });
    assert.equal(failed.status, 401);

    // The JSON store scopes both the log list and the security stats to the
    // user: failures feed the brute-force signal with the distinct source IP.
    const stats = store.getUserSecurityStats(user.user.id);
    assert.equal(stats.total, 2);
    assert.equal(stats.loginSuccess, 0);
    assert.equal(stats.loginFailed, 1);
    assert.equal(stats.last24hFailed, 1);
    assert.equal(stats.failedIps.length, 1);
    assert.ok(stats.failedIps[0].ip, 'the failed attempt must carry a source IP');
    assert.ok(stats.lastFailedAt, 'lastFailedAt must be set after a failure');
    const scoped = store.listAuthLogs({ userId: user.user.id, limit: 50 });
    assert.equal(scoped.total, 2);
    assert.ok(scoped.items.every((log) => log.userId === user.user.id));
    const other = store.listAuthLogs({ userId: 'no-such-user', limit: 50 });
    assert.equal(other.total, 0);

    // The endpoint returns the same overview for the signed-in user only.
    const response = await (
      await fetch(`${baseUrl}/api/users/me/auth-logs`, { headers })
    ).json();
    assert.equal(response.total, 2);
    assert.equal(response.items.length, 2);
    assert.equal(response.security.loginFailed, 1);
    assert.equal(response.security.last24hFailed, 1);
    const anon = await fetch(`${baseUrl}/api/users/me/auth-logs`);
    assert.equal(anon.status, 401);
  } finally {
    server.close();
  }
});

test('personal voice: profile storage, validation and catalogue endpoint for users', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const user = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'voiceuser', password: 'pass1234' }),
      })
    ).json();
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` };

    // A catalogue-external custom name is accepted for the user profile.
    const saved = await (
      await fetch(`${baseUrl}/api/users/me/profile`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ preferredVoice: 'en-US-GuyNeural' }),
      })
    ).json();
    assert.equal(saved.user.preferredVoice, 'en-US-GuyNeural');
    // Invalid charset is rejected before it can poison synthesis or cache keys.
    const bad = await fetch(`${baseUrl}/api/users/me/profile`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ preferredVoice: 'en US; rm' }),
    });
    assert.equal(bad.status, 400);
    // Dialect multi-segment names (catalogue entries) pass the charset check.
    const dialect = await (
      await fetch(`${baseUrl}/api/users/me/profile`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ preferredVoice: 'zh-CN-liaoning-XiaobeiNeural' }),
      })
    ).json();
    assert.equal(dialect.user.preferredVoice, 'zh-CN-liaoning-XiaobeiNeural');
    // Empty string clears the override: the site chain applies again.
    const cleared = await (
      await fetch(`${baseUrl}/api/users/me/profile`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ preferredVoice: '' }),
      })
    ).json();
    assert.equal(cleared.user.preferredVoice, '');
    // GET settings carries the cheap add-on for the boot-time loader.
    store.updateProfile(user.user.id, { preferredVoice: 'en-GB-RyanNeural' });
    const settings = await (await fetch(`${baseUrl}/api/users/me/settings`, { headers })).json();
    assert.equal(settings.preferredVoice, 'en-GB-RyanNeural');

    // The catalogue endpoint is readable by every signed-in user.
    const catalog = await (await fetch(`${baseUrl}/api/voice-catalog`, { headers })).json();
    assert.equal(catalog.status === undefined ? 200 : catalog.status, 200);
    assert.equal(catalog.catalog, null);
    const anonCatalog = await fetch(`${baseUrl}/api/voice-catalog`);
    assert.equal(anonCatalog.status, 401);
  } finally {
    server.close();
  }
});

test('personal voice: TTS proxy overrides the requested voice for the signed-in user', async () => {
  const { dir, store } = createTempStore();
  const upstreamRequests = [];
  const upstream = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      let body = {};
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'bad json' }));
        return;
      }
      upstreamRequests.push({ body });
      res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
      res.end(Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00]));
    });
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const upstreamUrl = `http://127.0.0.1:${upstream.address().port}/v1/audio/speech`;

  const envKeys = ['EDGE_TTS_MODE', 'EDGE_TTS_UPSTREAM_URL', 'EDGE_TTS_UPSTREAM_API_KEY', 'EDGE_TTS_PROXY_API_KEY', 'EDGE_TTS_CACHE_DIR', 'EDGE_TTS_CACHE_MAX_MB', 'EDGE_TTS_RATE_LIMIT_PER_MIN', 'EDGE_TTS_TIMEOUT_MS'];
  const previousEnv = {};
  for (const key of envKeys) previousEnv[key] = process.env[key];
  process.env.EDGE_TTS_MODE = 'upstream';
  process.env.EDGE_TTS_UPSTREAM_URL = upstreamUrl;
  process.env.EDGE_TTS_UPSTREAM_API_KEY = 'upstream-secret';
  process.env.EDGE_TTS_PROXY_API_KEY = '';
  process.env.EDGE_TTS_CACHE_DIR = path.join(dir, 'tts-cache');
  process.env.EDGE_TTS_CACHE_MAX_MB = '10';
  process.env.EDGE_TTS_RATE_LIMIT_PER_MIN = '1000';
  process.env.EDGE_TTS_TIMEOUT_MS = '10000';

  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const user = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ttsuser', password: 'pass1234' }),
      })
    ).json();
    // The client derived the site voice; the user prefers a male voice.
    store.updateProfile(user.user.id, { preferredVoice: 'en-US-GuyNeural' });

    const response = await fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: 'Hello learner',
        voice: 'en-GB-SoniaNeural',
        response_format: 'mp3',
        speed: 1.0,
      }),
    });
    assert.equal(response.status, 200);
    assert.equal(upstreamRequests.length, 1);
    assert.equal(
      upstreamRequests[0].body.voice,
      'en-US-GuyNeural',
      'the personal voice must replace the site voice for this user',
    );

    // A second identical request hits the per-voice cache without upstream.
    const second = await fetch(`${baseUrl}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: 'Hello learner',
        voice: 'en-GB-SoniaNeural',
        response_format: 'mp3',
        speed: 1.0,
      }),
    });
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-edge-tts-cache'), 'hit');
    assert.equal(upstreamRequests.length, 1, 'cached audio must not call upstream again');
  } finally {
    server.close();
    await new Promise((resolve) => upstream.close(resolve));
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
  }
});

test('client releases: admins upload, edit, publish/delete installers and public downloads support ranges', async () => {
  const { dir, store } = createTempStore();
  const releasesDir = path.join(dir, 'releases');
  const previousReleasesDir = process.env.CLIENT_RELEASES_DIR;
  process.env.CLIENT_RELEASES_DIR = releasesDir;
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  const uploadRelease = async (params, bytes, token) => {
    const query = new URLSearchParams(params);
    const res = await fetch(`${baseUrl}/api/admin/releases/upload?${query.toString()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: bytes,
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  try {
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'releaseadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminReg.status, 201);
    store.findUserByUsername('releaseadmin').role = 'admin';
    store._save();
    const adminLogin = await reqJson('POST', '/api/auth/login', {
      username: 'releaseadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };
    const adminJsonHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` };
    const learnerReg = await reqJson('POST', '/api/auth/register', {
      username: 'releaselearner',
      password: 'LearnerPass123',
    });
    assert.equal(learnerReg.status, 201);
    const learnerToken = learnerReg.body.token;
    const learnerHeaders = { Authorization: `Bearer ${learnerToken}` };

    // Empty public catalogue still advertises the three platform targets.
    const emptyPublic = await reqJson('GET', '/api/releases');
    assert.equal(emptyPublic.status, 200);
    assert.equal(emptyPublic.body.total, 0);
    assert.deepEqual(emptyPublic.body.items, []);
    assert.deepEqual(
      emptyPublic.body.platforms.map((entry) => entry.id),
      ['android-phone', 'android-pad', 'windows'],
    );
    assert.equal(emptyPublic.body.platforms[0].label, 'Android 手机');
    assert.ok(
      emptyPublic.body.platforms.every((entry) => typeof entry.hint === 'string' && entry.hint.length > 0),
    );

    // Admin endpoints require an administrator and expose the upload limits.
    assert.equal((await reqJson('GET', '/api/admin/releases')).status, 401);
    assert.equal((await reqJson('GET', '/api/admin/releases', undefined, learnerHeaders)).status, 403);
    const adminEmpty = await reqJson('GET', '/api/admin/releases', undefined, adminHeaders);
    assert.equal(adminEmpty.status, 200);
    assert.equal(adminEmpty.body.total, 0);
    assert.deepEqual(adminEmpty.body.limits, { maxBytes: MAX_RELEASE_BYTES });
    assert.equal(adminEmpty.body.storageType, 'json');

    const phoneBytesA = crypto.randomBytes(1536);
    const winBytes = crypto.randomBytes(4096);
    const padBytes = crypto.randomBytes(1024);
    const shaA = crypto.createHash('sha256').update(phoneBytesA).digest('hex');
    const shaWin = crypto.createHash('sha256').update(winBytes).digest('hex');
    const baseParams = { platform: 'windows', version: '9.9.9', filename: 'setup-9.9.9.exe' };

    assert.equal((await uploadRelease(baseParams, phoneBytesA, '')).status, 401);
    assert.equal((await uploadRelease(baseParams, phoneBytesA, learnerToken)).status, 403);

    const invalidUploads = [
      [{ ...baseParams, platform: 'ios' }, /平台必须是/],
      [{ ...baseParams, version: '' }, /版本号/],
      [{ ...baseParams, version: 'has space' }, /版本号/],
      [{ ...baseParams, filename: '' }, /文件名/],
      [{ ...baseParams, filename: '../evil.exe' }, /文件名/],
      [{ ...baseParams, filename: 'folder/setup.exe' }, /文件名/],
      [{ ...baseParams, filename: 'notes.txt' }, /仅支持/],
      [{ ...baseParams, platform: 'android-phone', filename: 'setup.exe' }, /Android 手机 仅支持/],
      [{ ...baseParams, platform: 'android-pad', filename: 'setup.exe' }, /Android 平板 仅支持/],
      [{ ...baseParams, platform: 'windows', filename: 'app.apk' }, /Windows 客户端 仅支持/],
      [{ ...baseParams, published: 'maybe' }, /published/],
      [{ ...baseParams, sortOrder: '10000' }, /排序值/],
      [{ ...baseParams, sortOrder: '1.5' }, /整数/],
      [{ ...baseParams, title: 'x'.repeat(81) }, /标题最多/],
      [{ ...baseParams, notes: 'n'.repeat(2001) }, /更新说明最多/],
    ];
    for (const [params, pattern] of invalidUploads) {
      const res = await uploadRelease(params, phoneBytesA, adminToken);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(params).slice(0, 140)}`);
      assert.match(String(res.body.error || ''), pattern);
    }
    assert.equal(fs.existsSync(releasesDir), false, 'validation failures never touch disk');

    // Draft upload (published=0): persisted, hashed and hidden from the public list.
    const draftUpload = await uploadRelease({
      platform: 'android-phone',
      version: '0.2.0',
      filename: 'lingua_pulse-phone-0.2.0.apk',
      title: 'Android 手机版 0.2.0',
      notes: '修复录音与播放',
      published: '0',
      sortOrder: '1',
    }, phoneBytesA, adminToken);
    assert.equal(draftUpload.status, 201);
    const draft = draftUpload.body.release;
    assert.match(draft.id, /^rel_[0-9a-f-]{36}$/);
    assert.equal(draft.platform, 'android-phone');
    assert.equal(draft.platformLabel, 'Android 手机');
    assert.equal(draft.filename, 'lingua_pulse-phone-0.2.0.apk');
    assert.equal(draft.published, false);
    assert.equal(draft.publishedAt, null);
    assert.equal(draft.downloadUrl, '');
    assert.equal(draft.size, phoneBytesA.length);
    assert.equal(draft.sha256, shaA);
    assert.equal(draft.sortOrder, 1);
    assert.equal(Object.hasOwn(draft, 'storedName'), false);
    const draftFile = path.join(releasesDir, draft.id + '.apk');
    assert.equal(fs.existsSync(draftFile), true);
    assert.equal(fs.readFileSync(draftFile).equals(phoneBytesA), true);

    // Published Windows upload (sortOrder 5) and a pad upload with defaults.
    const winUpload = await uploadRelease({
      platform: 'windows',
      version: '0.3.0',
      filename: 'lingua_pulse-windows-0.3.0.zip',
      title: 'Windows 客户端 0.3.0',
      notes: '支持离线 ASR 模型',
      published: 'true',
      sortOrder: '5',
    }, winBytes, adminToken);
    assert.equal(winUpload.status, 201);
    const winRel = winUpload.body.release;
    assert.equal(winRel.published, true);
    assert.ok(winRel.publishedAt);
    assert.equal(winRel.sha256, shaWin);
    assert.equal(winRel.downloadUrl, `/api/releases/${winRel.id}/download`);

    const padUpload = await uploadRelease({
      platform: 'android-pad',
      version: '0.2.2',
      filename: 'lingua_pulse-pad-0.2.2.apk',
      notes: '平板横屏布局优化',
      sortOrder: '3',
    }, padBytes, adminToken);
    assert.equal(padUpload.status, 201, 'published defaults to true when omitted');
    const padRel = padUpload.body.release;
    assert.equal(padRel.published, true);
    assert.equal(padRel.title, 'Android 平板 0.2.2');

    // Public catalogue: only published entries, sorted by sortOrder, no disk paths.
    const publicList = await reqJson('GET', '/api/releases');
    assert.equal(publicList.status, 200);
    assert.equal(publicList.body.total, 2);
    assert.deepEqual(publicList.body.items.map((item) => item.id), [winRel.id, padRel.id]);
    const publicJson = JSON.stringify(publicList.body);
    assert.ok(!publicJson.includes('storedName'));
    assert.ok(!publicJson.includes(releasesDir));
    assert.ok(!publicJson.includes(draft.id));

    // Full download, ETag/304 and single byte ranges.
    const downloadRes = await fetch(`${baseUrl}${winRel.downloadUrl}`);
    assert.equal(downloadRes.status, 200);
    assert.equal(downloadRes.headers.get('content-type'), 'application/zip');
    assert.equal(
      downloadRes.headers.get('content-disposition'),
      'attachment; filename="lingua_pulse-windows-0.3.0.zip"',
    );
    assert.equal(downloadRes.headers.get('cache-control'), 'no-cache');
    assert.equal(downloadRes.headers.get('accept-ranges'), 'bytes');
    assert.equal(downloadRes.headers.get('x-content-type-options'), 'nosniff');
    const etag = downloadRes.headers.get('etag');
    assert.ok(etag && etag.startsWith('"rel-'));
    const downloaded = Buffer.from(await downloadRes.arrayBuffer());
    assert.equal(downloaded.equals(winBytes), true);

    const notModified = await fetch(`${baseUrl}${winRel.downloadUrl}`, {
      headers: { 'If-None-Match': etag },
    });
    assert.equal(notModified.status, 304);
    assert.equal((await notModified.arrayBuffer()).byteLength, 0);

    const ranged = await fetch(`${baseUrl}${winRel.downloadUrl}`, {
      headers: { Range: 'bytes=10-109' },
    });
    assert.equal(ranged.status, 206);
    assert.equal(ranged.headers.get('content-range'), `bytes 10-109/${winBytes.length}`);
    assert.equal(ranged.headers.get('content-length'), '100');
    assert.equal(
      Buffer.from(await ranged.arrayBuffer()).equals(winBytes.subarray(10, 110)),
      true,
    );

    const badRange = await fetch(`${baseUrl}${winRel.downloadUrl}`, {
      headers: { Range: `bytes=${winBytes.length + 10}-` },
    });
    assert.equal(badRange.status, 416);
    assert.equal(badRange.headers.get('content-range'), `bytes */${winBytes.length}`);

    const apkRange = await fetch(`${baseUrl}/api/releases/${padRel.id}/download`, {
      headers: { Range: 'bytes=0-15' },
    });
    assert.equal(apkRange.status, 206);
    assert.equal(apkRange.headers.get('content-type'), 'application/vnd.android.package-archive');
    assert.equal((await apkRange.arrayBuffer()).byteLength, 16);

    // Drafts and unknown ids are not downloadable publicly.
    assert.equal((await reqJson('GET', `/api/releases/${draft.id}/download`)).status, 404);
    assert.equal(
      (await reqJson('GET', '/api/releases/rel_00000000-0000-0000-0000-000000000000/download')).status,
      404,
    );

    // Metadata edits require an admin and are re-validated after merging.
    assert.equal((await reqJson('PUT', `/api/admin/releases/${draft.id}`, { title: 'x' })).status, 401);
    assert.equal(
      (await reqJson('PUT', `/api/admin/releases/${draft.id}`, { title: 'x' }, learnerHeaders)).status,
      403,
    );
    assert.equal(
      (await reqJson('PUT', '/api/admin/releases/rel_missing', { title: 'x' }, adminJsonHeaders)).status,
      404,
    );
    const invalidEdits = [
      [{}, /没有可更新的发布信息/],
      [{ filename: 'bad name.apk' }, /文件名/],
      [{ filename: '../evil.apk' }, /文件名/],
      [{ filename: 'lingua_pulse-phone.exe' }, /Android 手机 仅支持 \.apk/],
      [{ platform: 'ios' }, /平台必须是/],
      [{ platform: 'windows' }, /Windows 客户端 仅支持/],
      [{ sortOrder: 10000 }, /排序值/],
      [{ published: 'maybe' }, /published/],
      [{ version: 'has space' }, /版本号/],
    ];
    for (const [patch, pattern] of invalidEdits) {
      const res = await reqJson('PUT', `/api/admin/releases/${draft.id}`, patch, adminJsonHeaders);
      assert.equal(res.status, 400, `expected 400 for PUT ${JSON.stringify(patch)}`);
      assert.match(String(res.body.error || ''), pattern);
    }
    const draftBeforeEdit = await reqJson('GET', '/api/admin/releases', undefined, adminHeaders);
    assert.equal(draftBeforeEdit.body.items.find((item) => item.id === draft.id).published, false);

    const edited = await reqJson('PUT', `/api/admin/releases/${draft.id}`, {
      title: 'Android 手机版 0.2.1',
      version: '0.2.1',
      notes: '修复录音、回放与安装问题',
      published: true,
      sortOrder: 10,
    }, adminJsonHeaders);
    assert.equal(edited.status, 200);
    assert.equal(edited.body.release.published, true);
    assert.ok(edited.body.release.publishedAt);
    assert.equal(edited.body.release.version, '0.2.1');
    assert.equal(edited.body.release.title, 'Android 手机版 0.2.1');
    assert.equal(edited.body.release.notes, '修复录音、回放与安装问题');
    assert.equal(edited.body.release.filename, 'lingua_pulse-phone-0.2.0.apk');
    assert.equal(edited.body.release.sortOrder, 10);
    assert.equal(edited.body.release.downloadUrl, `/api/releases/${draft.id}/download`);
    assert.equal(fs.existsSync(draftFile), true);

    const publicAfterPublish = await reqJson('GET', '/api/releases');
    assert.deepEqual(
      publicAfterPublish.body.items.map((item) => item.id),
      [draft.id, winRel.id, padRel.id],
    );
    assert.equal(publicAfterPublish.body.items[0].version, '0.2.1');
    const draftRange = await fetch(`${baseUrl}/api/releases/${draft.id}/download`, {
      headers: { Range: 'bytes=0-3' },
    });
    assert.equal(draftRange.status, 206);
    assert.equal((await draftRange.arrayBuffer()).byteLength, 4);

    // Unpublishing hides the release and clears publishedAt.
    const unpublish = await reqJson('PUT', `/api/admin/releases/${padRel.id}`, {
      published: false,
    }, adminJsonHeaders);
    assert.equal(unpublish.status, 200);
    assert.equal(unpublish.body.release.published, false);
    assert.equal(unpublish.body.release.publishedAt, null);
    assert.equal(unpublish.body.release.downloadUrl, '');
    assert.equal((await reqJson('GET', `/api/releases/${padRel.id}/download`)).status, 404);
    const publicAfterUnpublish = await reqJson('GET', '/api/releases');
    assert.deepEqual(
      publicAfterUnpublish.body.items.map((item) => item.id),
      [draft.id, winRel.id],
    );

    const adminList = await reqJson('GET', '/api/admin/releases', undefined, adminHeaders);
    assert.equal(adminList.body.total, 3);
    assert.deepEqual(
      adminList.body.items.map((item) => item.id),
      [draft.id, winRel.id, padRel.id],
    );
    assert.ok(
      adminList.body.items.every(
        (item) => !Object.hasOwn(item, 'storedName') && !JSON.stringify(item).includes(releasesDir),
      ),
    );
    assert.equal(adminList.body.items.find((item) => item.id === padRel.id).published, false);

    // Deletes remove both metadata and the binary; guards are enforced.
    assert.equal((await reqJson('DELETE', `/api/admin/releases/${padRel.id}`)).status, 401);
    assert.equal(
      (await reqJson('DELETE', `/api/admin/releases/${padRel.id}`, undefined, learnerHeaders)).status,
      403,
    );
    assert.equal(
      (await reqJson('DELETE', '/api/admin/releases/rel_missing', undefined, adminHeaders)).status,
      404,
    );
    const deleted = await reqJson('DELETE', `/api/admin/releases/${padRel.id}`, undefined, adminHeaders);
    assert.equal(deleted.status, 200);
    assert.deepEqual(deleted.body, { ok: true, id: padRel.id });
    assert.equal(fs.existsSync(path.join(releasesDir, padRel.id + '.apk')), false);
    assert.equal((await reqJson('GET', '/api/admin/releases', undefined, adminHeaders)).body.total, 2);

    // Empty payloads are rejected; oversized Content-Length is refused before reading.
    const emptyUpload = await uploadRelease({
      ...baseParams,
      filename: 'empty-setup.exe',
    }, Buffer.alloc(0), adminToken);
    assert.equal(emptyUpload.status, 400);
    assert.match(String(emptyUpload.body.error || ''), /不能为空/);

    const oversize = await new Promise((resolve, reject) => {
      let timer = null;
      let settled = false;
      const req = http.request(`${baseUrl}/api/admin/releases/upload?platform=windows&version=9.9.9&filename=big-setup.zip`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(MAX_RELEASE_BYTES + 1),
          Connection: 'close',
        },
      }, (res) => {
        if (timer) clearTimeout(timer);
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          settled = true;
          resolve({
            status: res.statusCode,
            body: JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'),
          });
        });
      });
      timer = setTimeout(() => {
        if (settled) return;
        req.destroy();
        reject(new Error('oversize upload probe timed out'));
      }, 5000);
      timer.unref?.();
      req.on('error', (error) => {
        if (!settled) reject(error);
      });
      req.end();
    });
    assert.equal(oversize.status, 413);
    assert.match(String(oversize.body.error || ''), /不能超过/);

    const leftovers = fs.existsSync(releasesDir)
      ? fs.readdirSync(releasesDir).filter((name) => name.startsWith('.upload-'))
      : [];
    assert.deepEqual(leftovers, [], 'no temporary upload files remain');
    assert.equal((await reqJson('GET', '/api/admin/releases', undefined, adminHeaders)).body.total, 2);

    // Audit trail records upload / update / delete actions.
    const uploadAudits = await reqJson('GET', '/api/admin/audit?action=release.upload', undefined, adminHeaders);
    assert.equal(uploadAudits.status, 200);
    assert.equal(uploadAudits.body.total, 3);
    assert.ok(
      uploadAudits.body.items.every(
        (log) => log.targetType === 'release' && log.actorUsername === 'releaseadmin',
      ),
    );
    assert.ok(uploadAudits.body.items.some((log) => String(log.detail || '').includes(shaA)));
    const updateAudits = await reqJson('GET', '/api/admin/audit?action=release.update', undefined, adminHeaders);
    assert.equal(updateAudits.body.total, 2);
    const deleteAudits = await reqJson('GET', '/api/admin/audit?action=release.delete', undefined, adminHeaders);
    assert.equal(deleteAudits.body.total, 1);
    assert.equal(deleteAudits.body.items[0].targetId, padRel.id);
  } finally {
    if (previousReleasesDir === undefined) delete process.env.CLIENT_RELEASES_DIR;
    else process.env.CLIENT_RELEASES_DIR = previousReleasesDir;
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('client release upload guard rejects oversized/empty streams and hashes accepted payloads', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-upload-'));
  const waitForMissing = async (file) => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (!fs.existsSync(file)) return true;
      await new Promise((resolveWait) => setTimeout(resolveWait, 10));
    }
    return !fs.existsSync(file);
  };
  try {
    const declaredPath = path.join(dir, 'declared.tmp');
    const declaredStream = Readable.from([Buffer.alloc(16, 1)]);
    declaredStream.headers = { 'content-length': '101' };
    await assert.rejects(
      () => receiveReleaseUpload(declaredStream, declaredPath, { maxBytes: 100 }),
      (error) => error.statusCode === 413 && /不能超过/.test(error.message),
    );
    assert.equal(fs.existsSync(declaredPath), false);

    const badLengthPath = path.join(dir, 'bad-length.tmp');
    const badLengthStream = Readable.from([Buffer.alloc(16, 1)]);
    badLengthStream.headers = { 'content-length': '12abc' };
    await assert.rejects(
      () => receiveReleaseUpload(badLengthStream, badLengthPath, { maxBytes: 100 }),
      (error) => error.statusCode === 400 && /Content-Length/.test(error.message),
    );
    assert.equal(fs.existsSync(badLengthPath), false);

    const emptyPath = path.join(dir, 'empty.tmp');
    const emptyStream = Readable.from([Buffer.alloc(0)]);
    emptyStream.headers = { 'content-length': '0' };
    await assert.rejects(
      () => receiveReleaseUpload(emptyStream, emptyPath, { maxBytes: 100 }),
      (error) => error.statusCode === 400 && /不能为空/.test(error.message),
    );
    assert.equal(fs.existsSync(emptyPath), false);

    const overflowPath = path.join(dir, 'overflow.tmp');
    const overflowStream = Readable.from([Buffer.alloc(60, 1), Buffer.alloc(60, 2)]);
    overflowStream.headers = {};
    await assert.rejects(
      () => receiveReleaseUpload(overflowStream, overflowPath, { maxBytes: 100 }),
      (error) => error.statusCode === 413,
    );
    assert.equal(await waitForMissing(overflowPath), true, 'overflow upload cleans its temp file');

    const noLengthEmptyPath = path.join(dir, 'no-length-empty.tmp');
    const noLengthEmptyStream = Readable.from([]);
    noLengthEmptyStream.headers = {};
    await assert.rejects(
      () => receiveReleaseUpload(noLengthEmptyStream, noLengthEmptyPath, { maxBytes: 100 }),
      (error) => error.statusCode === 400 && /不能为空/.test(error.message),
    );
    assert.equal(await waitForMissing(noLengthEmptyPath), true, 'empty stream cleans its temp file');

    const mismatchPath = path.join(dir, 'mismatch.tmp');
    const mismatchStream = Readable.from([Buffer.alloc(10, 3)]);
    mismatchStream.headers = { 'content-length': '9' };
    await assert.rejects(
      () => receiveReleaseUpload(mismatchStream, mismatchPath, { maxBytes: 100 }),
      (error) => error.statusCode === 400 && /不一致/.test(error.message),
    );
    assert.equal(await waitForMissing(mismatchPath), true, 'mismatched upload cleans its temp file');

    const okPath = path.join(dir, 'ok.tmp');
    const first = Buffer.from('lingua-pulse-');
    const second = Buffer.from('installer-bytes');
    const okStream = Readable.from([first, second]);
    okStream.headers = { 'content-length': String(first.length + second.length) };
    const accepted = await receiveReleaseUpload(okStream, okPath, { maxBytes: 100 });
    assert.equal(accepted.ok, true);
    assert.equal(accepted.size, first.length + second.length);
    assert.equal(
      accepted.sha256,
      crypto.createHash('sha256').update(Buffer.concat([first, second])).digest('hex'),
    );
    assert.equal(fs.readFileSync(okPath).equals(Buffer.concat([first, second])), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('speech settings: admin configures Azure safely, keys stay masked and DB overrides .env with local fallback', async () => {
  resetSpeechRateLimit();
  const { dir, store } = createTempStore();
  const azureCalls = [];
  let azureShouldFail = false;
  const speechFetch = async (url, init) => {
    azureCalls.push({ url: String(url), init });
    if (azureShouldFail) {
      return { ok: false, status: 500, text: async () => 'upstream error' };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        DisplayText: 'Hello there traveler',
        NBest: [{
          Display: 'Hello there traveler',
          PronScore: 86,
          AccuracyScore: 88,
          FluencyScore: 84,
          CompletenessScore: 100,
          ProsodyScore: 80,
          Words: [],
        }],
      }),
    };
  };
  const server = await startServer({ store, port: 0, host: '127.0.0.1', speechFetch });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const envKeys = [
    'SPEECH_PROVIDER',
    'AZURE_SPEECH_KEY',
    'AZURE_SPEECH_REGION',
    'AZURE_SPEECH_ENDPOINT',
    'AZURE_SPEECH_PROSODY',
    'SPEECH_TIMEOUT_MS',
    'SPEECH_MAX_AUDIO_BYTES',
    'SPEECH_MAX_DURATION_MS',
  ];
  const savedEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const restoreEnv = () => {
    for (const key of envKeys) {
      if (savedEnv[key] === undefined) delete process.env[key];
      else process.env[key] = savedEnv[key];
    }
  };
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  try {
    for (const key of envKeys) delete process.env[key];

    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'configadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminReg.status, 201);
    store.findUserByUsername('configadmin').role = 'admin';
    store._save();
    const adminLogin = await reqJson('POST', '/api/auth/login', {
      username: 'configadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };
    const adminJsonHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` };

    const learnerReg = await reqJson('POST', '/api/auth/register', {
      username: 'configlearner',
      password: 'LearnerPass123',
    });
    assert.equal(learnerReg.status, 201);
    const learnerId = learnerReg.body.user.id;
    const learnerToken = learnerReg.body.token;
    const learnerHeaders = { Authorization: `Bearer ${learnerToken}` };
    const planUpdate = await reqJson('PUT', `/api/admin/users/${learnerId}`, { plan: 'pro' }, adminJsonHeaders);
    assert.equal(planUpdate.status, 200);
    assert.equal(planUpdate.body.user.plan, 'pro');

    // Auth guards for the speech settings endpoints.
    assert.equal((await reqJson('GET', '/api/admin/speech')).status, 401);
    assert.equal((await reqJson('PUT', '/api/admin/speech', { provider: 'local' })).status, 401);
    assert.equal((await reqJson('GET', '/api/admin/speech', undefined, learnerHeaders)).status, 403);
    assert.equal(
      (await reqJson('PUT', '/api/admin/speech', { provider: 'local' }, learnerHeaders)).status,
      403,
    );

    // Default view: zero-cost auto/local posture, no key configured.
    const initial = await reqJson('GET', '/api/admin/speech', undefined, adminHeaders);
    assert.equal(initial.status, 200);
    assert.equal(initial.body.storageType, 'json');
    const v0 = initial.body.speech;
    assert.equal(v0.provider, 'auto');
    assert.equal(v0.providerSource, 'default');
    assert.deepEqual(v0.key, { hasKey: false, masked: '', source: 'none' });
    assert.equal(v0.region, '');
    assert.equal(v0.regionSource, 'default');
    assert.equal(v0.endpoint, '');
    assert.equal(v0.endpointSource, 'default');
    assert.equal(v0.prosody, false);
    assert.equal(v0.prosodySource, 'default');
    assert.equal(v0.timeoutMs, 20000);
    assert.equal(v0.maxAudioBytes, 1400000);
    assert.equal(v0.maxDurationMs, 30000);
    assert.deepEqual(v0.limitSources, {
      timeoutMs: 'default',
      maxAudioBytes: 'default',
      maxDurationMs: 'default',
    });
    assert.equal(v0.cloudConfigured, false);
    assert.equal(v0.updatedAt, null);
    assert.deepEqual(v0.limits.timeoutMs, { min: 1000, max: 60000, fallback: 20000 });
    assert.deepEqual(v0.limits.maxAudioBytes, { min: 1024, max: 1450000, fallback: 1400000 });
    assert.deepEqual(v0.limits.maxDurationMs, { min: 1000, max: 30000, fallback: 30000 });

    const guestCaps0 = await reqJson('GET', '/api/assess/speech/capabilities');
    assert.equal(guestCaps0.status, 200);
    assert.equal(guestCaps0.body.localAvailable, true);
    assert.equal(guestCaps0.body.cloudAvailable, false);
    assert.deepEqual(guestCaps0.body.providers, ['local']);
    assert.equal(guestCaps0.body.defaultProvider, 'local');
    assert.equal(guestCaps0.body.uploadedAudioSupported, false);

    // Invalid patches are rejected without touching the stored settings.
    const invalidSpeech = [
      [{}, /没有可更新/],
      [{ provider: 'speechsuper' }, /评测提供商/],
      [{ timeoutMs: 500 }, /评测超时/],
      [{ timeoutMs: 60001 }, /评测超时/],
      [{ timeoutMs: 1500.5 }, /整数/],
      [{ maxAudioBytes: 1000 }, /音频上限/],
      [{ maxAudioBytes: 1450001 }, /音频上限/],
      [{ maxDurationMs: 999 }, /时长上限/],
      [{ maxDurationMs: 30001 }, /时长上限/],
      [{ region: 'bad region' }, /Azure 区域/],
      [{ endpoint: 'ftp://eastasia.example.com/' }, /http:\/\/ 或 https:\/\//],
      [{ endpoint: 'not a url' }, /有效的 http\(s\) URL/],
      [{ key: 123 }, /必须是字符串/],
      [{ key: 'has space' }, /空白/],
      [{ key: 'k'.repeat(513) }, /最多 512/],
      [{ prosody: 'yes' }, /prosody 必须是布尔值/],
      [{ clearKey: 'yes' }, /clearKey 必须是布尔值/],
      [{ key: 'new-key-value', clearKey: true }, /不能同时/],
    ];
    for (const [payload, pattern] of invalidSpeech) {
      const res = await reqJson('PUT', '/api/admin/speech', payload, adminJsonHeaders);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(payload).slice(0, 90)}`);
      assert.match(String(res.body.error || ''), pattern);
    }
    assert.equal(((await store.getSiteSettings()) || {}).speech, undefined);

    // .env-only configuration: view reports env values and masks the env key.
    const envKeySecret = 'env-secret-key-WXYZ';
    const dbKeySecret = 'db-secret-key-ABCD1234';
    const finalKeySecret = 'final-db-key-9999ZZZZ';
    process.env.SPEECH_PROVIDER = 'local';
    process.env.AZURE_SPEECH_KEY = envKeySecret;
    process.env.AZURE_SPEECH_REGION = 'westus';
    process.env.AZURE_SPEECH_ENDPOINT = 'https://westus.stt.speech.microsoft.com/';
    process.env.AZURE_SPEECH_PROSODY = '1';
    process.env.SPEECH_TIMEOUT_MS = '12000';
    process.env.SPEECH_MAX_AUDIO_BYTES = '1300000';
    process.env.SPEECH_MAX_DURATION_MS = '28000';
    const envView = await reqJson('GET', '/api/admin/speech', undefined, adminHeaders);
    assert.equal(envView.status, 200);
    const vEnv = envView.body.speech;
    assert.equal(vEnv.provider, 'local');
    assert.equal(vEnv.providerSource, 'env');
    assert.deepEqual(vEnv.key, { hasKey: true, masked: '••••WXYZ', source: 'env' });
    assert.ok(!JSON.stringify(envView.body).includes(envKeySecret));
    assert.equal(vEnv.region, 'westus');
    assert.equal(vEnv.regionSource, 'env');
    assert.equal(vEnv.endpoint, 'https://westus.stt.speech.microsoft.com/');
    assert.equal(vEnv.endpointSource, 'env');
    assert.equal(vEnv.prosody, true);
    assert.equal(vEnv.prosodySource, 'env');
    assert.equal(vEnv.timeoutMs, 12000);
    assert.equal(vEnv.maxAudioBytes, 1300000);
    assert.equal(vEnv.maxDurationMs, 28000);
    assert.deepEqual(vEnv.limitSources, {
      timeoutMs: 'env',
      maxAudioBytes: 'env',
      maxDurationMs: 'env',
    });
    assert.equal(vEnv.cloudConfigured, true);
    const proCapsEnvLocal = await reqJson('GET', '/api/assess/speech/capabilities', undefined, learnerHeaders);
    assert.equal(proCapsEnvLocal.body.tier, 'paid');
    assert.equal(proCapsEnvLocal.body.cloudAvailable, false);
    assert.deepEqual(proCapsEnvLocal.body.providers, ['local']);
    assert.equal(proCapsEnvLocal.body.defaultProvider, 'local');

    // Saving database overrides (including a write-only key)
    const saved = await reqJson('PUT', '/api/admin/speech', {
      provider: 'azure',
      region: 'eastasia',
      endpoint: 'https://eastasia.stt.speech.microsoft.com/',
      prosody: true,
      timeoutMs: 15000,
      maxAudioBytes: 1200000,
      maxDurationMs: 25000,
      key: dbKeySecret,
    }, adminJsonHeaders);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.ok, true);
    const vDb = saved.body.speech;
    assert.equal(vDb.provider, 'azure');
    assert.equal(vDb.providerSource, 'db');
    assert.deepEqual(vDb.key, { hasKey: true, masked: '••••1234', source: 'db' });
    assert.equal(vDb.region, 'eastasia');
    assert.equal(vDb.regionSource, 'db');
    assert.equal(vDb.endpoint, 'https://eastasia.stt.speech.microsoft.com/');
    assert.equal(vDb.endpointSource, 'db');
    assert.equal(vDb.prosody, true);
    assert.equal(vDb.prosodySource, 'db');
    assert.equal(vDb.timeoutMs, 15000);
    assert.equal(vDb.maxAudioBytes, 1200000);
    assert.equal(vDb.maxDurationMs, 25000);
    assert.deepEqual(vDb.limitSources, {
      timeoutMs: 'db',
      maxAudioBytes: 'db',
      maxDurationMs: 'db',
    });
    assert.equal(vDb.cloudConfigured, true);
    assert.ok(typeof vDb.updatedAt === 'string' && vDb.updatedAt.length > 0);
    const savedJson = JSON.stringify(saved.body);
    assert.ok(!savedJson.includes(dbKeySecret));
    assert.ok(!savedJson.includes(envKeySecret));
    const storedAfterSave = (await store.getSiteSettings()).speech;
    assert.equal(storedAfterSave.key, dbKeySecret);
    assert.equal(storedAfterSave.provider, 'azure');

    const refetched = await reqJson('GET', '/api/admin/speech', undefined, adminHeaders);
    assert.equal(refetched.status, 200);
    assert.deepEqual(refetched.body.speech.key, { hasKey: true, masked: '••••1234', source: 'db' });
    assert.ok(!JSON.stringify(refetched.body).includes(dbKeySecret));

    const auditSaved = await reqJson('GET', '/api/admin/audit?action=speech.update', undefined, adminHeaders);
    assert.equal(auditSaved.status, 200);
    assert.equal(auditSaved.body.total, 1);
    assert.match(auditSaved.body.items[0].detail, /key=updated/);
    assert.match(auditSaved.body.items[0].detail, /provider/);
    assert.ok(!JSON.stringify(auditSaved.body).includes(dbKeySecret));
    assert.ok(!JSON.stringify(auditSaved.body).includes(envKeySecret));

    // Capabilities now reflect the database provider, key and limits.
    const guestCapsDb = await reqJson('GET', '/api/assess/speech/capabilities');
    assert.equal(guestCapsDb.body.plan, 'free');
    assert.equal(guestCapsDb.body.cloudAvailable, true);
    assert.equal(guestCapsDb.body.cloudProvider, 'azure');
    assert.deepEqual(guestCapsDb.body.providers, ['local', 'azure']);
    assert.equal(guestCapsDb.body.defaultProvider, 'local');
    assert.equal(guestCapsDb.body.limits.maxAudioBytes, 1200000);
    assert.equal(guestCapsDb.body.limits.maxDurationMs, 25000);

    const proCapsDb = await reqJson('GET', '/api/assess/speech/capabilities', undefined, learnerHeaders);
    assert.equal(proCapsDb.body.plan, 'pro');
    assert.equal(proCapsDb.body.tier, 'paid');
    assert.equal(proCapsDb.body.cloudAvailable, true);
    assert.equal(proCapsDb.body.cloudProvider, 'azure');
    assert.deepEqual(proCapsDb.body.providers, ['local', 'azure']);
    assert.equal(proCapsDb.body.defaultProvider, 'azure');
    assert.equal(proCapsDb.body.uploadedAudioSupported, true);
    assert.equal(proCapsDb.body.limits.maxAudioBytes, 1200000);
    assert.equal(proCapsDb.body.limits.maxDurationMs, 25000);

    // Pro assessment uses the database endpoint/key/prosody rather than .env.
    const audio64 = Buffer.alloc(3200, 1).toString('base64');
    const cloudRes = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: audio64,
      sentenceId: 'cfg_pro_1',
      difficulty: 'B2',
      durationMs: 1800,
      clientAttemptId: 'cfg_pro_1',
    }, learnerHeaders);
    assert.equal(cloudRes.status, 200);
    assert.equal(cloudRes.body.provider, 'azure');
    assert.equal(cloudRes.body.fallback, false);
    assert.equal(cloudRes.body.tier, 'paid');
    assert.equal(cloudRes.body.assessment.provider, 'azure');
    assert.equal(cloudRes.body.assessment.isCloudResult, true);
    assert.equal(cloudRes.body.assessment.overallScore, 86);
    assert.equal(azureCalls.length, 1);
    const call = azureCalls[0];
    const callUrl = new URL(call.url);
    assert.equal(callUrl.hostname, 'eastasia.stt.speech.microsoft.com');
    assert.equal(call.init.headers['Ocp-Apim-Subscription-Key'], dbKeySecret);
    const paHeader = JSON.parse(
      Buffer.from(call.init.headers['Pronunciation-Assessment'], 'base64').toString('utf8'),
    );
    assert.equal(paHeader.ReferenceText, 'Hello there traveler');
    assert.equal(paHeader.EnableProsodyAssessment, true);

    // Cloud failure still falls back to local scoring with a transcript.
    azureShouldFail = true;
    const fallbackRes = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveller',
      audioBase64: audio64,
      clientAttemptId: 'cfg_pro_fallback',
    }, learnerHeaders);
    assert.equal(fallbackRes.status, 200);
    assert.equal(fallbackRes.body.provider, 'local');
    assert.equal(fallbackRes.body.fallback, true);
    assert.match(String(fallbackRes.body.fallbackReason || ''), /^cloud_failed:/);
    assert.ok(fallbackRes.body.assessment.overallScore > 0);
    azureShouldFail = false;
    assert.equal(azureCalls.length, 2);

    // Explicit provider=local disables cloud for pro accounts.
    const setLocal = await reqJson('PUT', '/api/admin/speech', { provider: 'local' }, adminJsonHeaders);
    assert.equal(setLocal.status, 200);
    assert.equal(setLocal.body.speech.provider, 'local');
    assert.equal(setLocal.body.speech.providerSource, 'db');
    const proCapsLocal = await reqJson('GET', '/api/assess/speech/capabilities', undefined, learnerHeaders);
    assert.equal(proCapsLocal.body.cloudAvailable, false);
    assert.deepEqual(proCapsLocal.body.providers, ['local']);
    assert.equal(proCapsLocal.body.defaultProvider, 'local');
    const localPaidRes = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveler',
      audioBase64: audio64,
      clientAttemptId: 'cfg_pro_local',
    }, learnerHeaders);
    assert.equal(localPaidRes.status, 200);
    assert.equal(localPaidRes.body.provider, 'local');
    assert.equal(localPaidRes.body.fallback, true);
    assert.equal(localPaidRes.body.fallbackReason, 'cloud_disabled');
    assert.equal(azureCalls.length, 2);

    const setAuto = await reqJson('PUT', '/api/admin/speech', { provider: 'auto' }, adminJsonHeaders);
    assert.equal(setAuto.status, 200);
    assert.equal(setAuto.body.speech.provider, 'auto');
    assert.equal(setAuto.body.speech.providerSource, 'db');
    const proCapsAuto = await reqJson('GET', '/api/assess/speech/capabilities', undefined, learnerHeaders);
    assert.equal(proCapsAuto.body.cloudAvailable, true);
    assert.equal(proCapsAuto.body.defaultProvider, 'azure');

    // Database limits override .env and are enforced by request validation.
    const setLimits = await reqJson('PUT', '/api/admin/speech', {
      timeoutMs: 5000,
      maxAudioBytes: 1024,
      maxDurationMs: 5000,
    }, adminJsonHeaders);
    assert.equal(setLimits.status, 200);
    assert.equal(setLimits.body.speech.timeoutMs, 5000);
    assert.equal(setLimits.body.speech.maxAudioBytes, 1024);
    assert.equal(setLimits.body.speech.maxDurationMs, 5000);
    assert.deepEqual(setLimits.body.speech.limitSources, {
      timeoutMs: 'db',
      maxAudioBytes: 'db',
      maxDurationMs: 'db',
    });
    assert.equal(setLimits.body.speech.prosody, true, 'unrelated settings survive patches');
    assert.equal(setLimits.body.speech.key.masked, '••••1234');
    const capsLimited = await reqJson('GET', '/api/assess/speech/capabilities', undefined, learnerHeaders);
    assert.equal(capsLimited.body.limits.maxAudioBytes, 1024);
    assert.equal(capsLimited.body.limits.maxDurationMs, 5000);
    const tooLargeAudio = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: Buffer.alloc(2048, 1).toString('base64'),
    }, learnerHeaders);
    assert.equal(tooLargeAudio.status, 413);
    assert.equal(tooLargeAudio.body.code, 'audio_too_large');
    const tooLong = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveler',
      durationMs: 6000,
    }, learnerHeaders);
    assert.equal(tooLong.status, 400);
    assert.match(String(tooLong.body.error || ''), /durationMs 不能超过 5000/);
    assert.equal(azureCalls.length, 2, 'rejected requests never reach Azure');

    // Clearing the database key falls back to the .env key and audits key=cleared.
    const cleared = await reqJson('PUT', '/api/admin/speech', { clearKey: true }, adminJsonHeaders);
    assert.equal(cleared.status, 200);
    assert.deepEqual(cleared.body.speech.key, { hasKey: true, masked: '••••WXYZ', source: 'env' });
    assert.ok(!JSON.stringify(cleared.body).includes(envKeySecret));
    const storedAfterClear = (await store.getSiteSettings()).speech;
    assert.equal(Object.hasOwn(storedAfterClear, 'key'), false);
    assert.equal(storedAfterClear.provider, 'auto');
    const auditAfterClear = await reqJson('GET', '/api/admin/audit?action=speech.update', undefined, adminHeaders);
    assert.ok(auditAfterClear.body.items.some((log) => /key=cleared/.test(String(log.detail || ''))));
    assert.ok(!JSON.stringify(auditAfterClear.body).includes(envKeySecret));
    assert.ok(!JSON.stringify(auditAfterClear.body).includes(dbKeySecret));

    // Without any key (database cleared, .env removed) cloud is unavailable and pro stays local.
    delete process.env.AZURE_SPEECH_KEY;
    const noKeyView = await reqJson('GET', '/api/admin/speech', undefined, adminHeaders);
    assert.deepEqual(noKeyView.body.speech.key, { hasKey: false, masked: '', source: 'none' });
    assert.equal(noKeyView.body.speech.cloudConfigured, false);
    const proCapsNoKey = await reqJson('GET', '/api/assess/speech/capabilities', undefined, learnerHeaders);
    assert.equal(proCapsNoKey.body.cloudAvailable, false);
    assert.deepEqual(proCapsNoKey.body.providers, ['local']);
    const noKeyRes = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      spokenText: 'Hello there traveler',
      audioBase64: audio64,
      clientAttemptId: 'cfg_pro_nokey',
    }, learnerHeaders);
    assert.equal(noKeyRes.status, 200);
    assert.equal(noKeyRes.body.provider, 'local');
    assert.equal(noKeyRes.body.fallback, true);
    assert.equal(noKeyRes.body.fallbackReason, 'cloud_not_configured');
    assert.equal(azureCalls.length, 2);

    // Whitespace/blank keys are ignored and never erase an existing stored key.
    const blankKeySave = await reqJson('PUT', '/api/admin/speech', {
      key: '   ',
      timeoutMs: 16000,
    }, adminJsonHeaders);
    assert.equal(blankKeySave.status, 200);
    assert.deepEqual(blankKeySave.body.speech.key, { hasKey: false, masked: '', source: 'none' });
    assert.equal(blankKeySave.body.speech.timeoutMs, 16000);

    process.env.AZURE_SPEECH_KEY = envKeySecret;
    const finalSave = await reqJson('PUT', '/api/admin/speech', { key: finalKeySecret }, adminJsonHeaders);
    assert.equal(finalSave.status, 200);
    assert.deepEqual(finalSave.body.speech.key, { hasKey: true, masked: '••••ZZZZ', source: 'db' });
    assert.ok(!JSON.stringify(finalSave.body).includes(finalKeySecret));
    const blankAfter = await reqJson('PUT', '/api/admin/speech', {
      key: '',
      prosody: false,
    }, adminJsonHeaders);
    assert.equal(blankAfter.status, 200);
    assert.deepEqual(blankAfter.body.speech.key, { hasKey: true, masked: '••••ZZZZ', source: 'db' });
    assert.equal(blankAfter.body.speech.prosody, false);
    assert.equal(blankAfter.body.speech.prosodySource, 'db');
    const storedFinal = (await store.getSiteSettings()).speech;
    assert.equal(storedFinal.key, finalKeySecret);
    assert.equal(storedFinal.prosody, false);

    // DB prosody=false overrides .env AZURE_SPEECH_PROSODY=1 on the wire.
    const smallAudio64 = Buffer.alloc(512, 2).toString('base64');
    const prosodyOffRes = await reqJson('POST', '/api/assess/speech', {
      referenceText: 'Hello there traveler',
      audioBase64: smallAudio64,
      clientAttemptId: 'cfg_pro_prosody_off',
    }, learnerHeaders);
    assert.equal(prosodyOffRes.status, 200);
    assert.equal(prosodyOffRes.body.provider, 'azure');
    assert.equal(prosodyOffRes.body.fallback, false);
    assert.equal(azureCalls.length, 3);
    const offHeader = JSON.parse(
      Buffer.from(azureCalls[2].init.headers['Pronunciation-Assessment'], 'base64').toString('utf8'),
    );
    assert.equal(offHeader.EnableProsodyAssessment, false);
    assert.equal(azureCalls[2].init.headers['Ocp-Apim-Subscription-Key'], finalKeySecret);

    const auditFinal = await reqJson('GET', '/api/admin/audit?action=speech.update', undefined, adminHeaders);
    assert.equal(auditFinal.status, 200);
    assert.equal(auditFinal.body.total, 8);
    for (const secret of [dbKeySecret, finalKeySecret, envKeySecret]) {
      assert.ok(!JSON.stringify(auditFinal.body).includes(secret), 'audit never stores speech keys');
    }
  } finally {
    restoreEnv();
    resetSpeechRateLimit();
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('word lists: the portal serves the junior/senior catalogues with search, letters and detail lookups', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName) => {
    const res = await fetch(`${baseUrl}${pathName}`, { method });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  try {
    // 1. The catalogue lists every curated word list with provenance.
    const catalog = await reqJson('GET', '/api/wordlists');
    assert.equal(catalog.status, 200);
    assert.equal(catalog.body.available, true);
    assert.deepEqual(catalog.body.warnings, []);
    assert.equal(catalog.body.total, 6);
    const ids = catalog.body.items.map((entry) => entry.id);
    assert.deepEqual(ids, [
      'junior-3000',
      'senior-5000',
      'cet4-4500',
      'cet6-6000',
      'gre-core',
      'toefl-core',
    ]);
    const junior = catalog.body.items[0];
    const senior = catalog.body.items[1];
    assert.equal(junior.title, '初中英语 3000 词');
    assert.equal(senior.title, '高中英语 5000 词');
    assert.equal(junior.targetWords, 3000);
    assert.equal(senior.targetWords, 5000);
    assert.ok(junior.total > 1000, 'junior list ships a usable number of entries');
    assert.ok(senior.total > 2000, 'senior list ships a usable number of entries');
    assert.equal(junior.source.license, 'BSD-3-Clause');
    assert.equal(junior.source.repo, 'KyleBing/english-vocabulary');
    assert.ok(junior.letters.length >= 26, 'letter index covers the alphabet');
    const firstLetter = junior.letters[0];
    assert.ok(firstLetter.count > 0, 'letter counters are populated');

    // 2. Entries are paged and never dumped in one response.
    const page1 = await reqJson('GET', '/api/wordlists/junior-3000/entries?pageSize=5');
    assert.equal(page1.status, 200);
    assert.equal(page1.body.total, junior.total);
    assert.equal(page1.body.items.length, 5);
    assert.equal(page1.body.page, 1);
    assert.equal(page1.body.hasMore, true);
    const page2 = await reqJson('GET', '/api/wordlists/junior-3000/entries?pageSize=5&page=2');
    assert.equal(page2.status, 200);
    assert.equal(page2.body.page, 2);
    assert.ok(
      page2.body.items[0].word !== page1.body.items[0].word,
      'the second page continues the first one',
    );
    const entry = page1.body.items[0];
    assert.ok(entry.word.length > 0);
    assert.ok(Array.isArray(entry.translations) && entry.translations.length > 0);
    assert.ok(entry.translations.every((item) => typeof item.mean === 'string' && item.mean.length > 0));

    // 3. Search matches the word itself and the Chinese translation.
    const byWord = await reqJson('GET', '/api/wordlists/junior-3000/entries?q=ability');
    assert.equal(byWord.status, 200);
    assert.ok(byWord.body.total >= 1);
    assert.equal(byWord.body.items[0].word, 'ability');
    const byChinese = await reqJson('GET', `/api/wordlists/senior-5000/entries?q=${encodeURIComponent('放弃')}`);
    assert.equal(byChinese.status, 200);
    assert.ok(byChinese.body.total >= 1);
    assert.ok(
      byChinese.body.items.every((item) =>
        item.translations.some((sense) => sense.mean.includes('放弃'))),
      'Chinese search only returns matching entries',
    );

    // 4. First-letter filtering narrows the list down.
    const letterW = await reqJson('GET', '/api/wordlists/junior-3000/entries?letter=w&pageSize=50');
    assert.equal(letterW.status, 200);
    assert.ok(letterW.body.total > 0);
    assert.ok(
      letterW.body.items.every((item) => item.word.toLowerCase().startsWith('w')),
      'letter filter keeps only matching words',
    );
    const letterCount = junior.letters.find((entry) => entry.letter === 'w');
    assert.equal(letterW.body.total, letterCount.count);

    // 5. Detail lookup and error handling.
    const detail = await reqJson('GET', '/api/wordlists/junior-3000/entries/ability');
    assert.equal(detail.status, 200);
    assert.equal(detail.body.entry.word, 'ability');
    assert.ok(detail.body.entry.translations.length > 0);
    assert.equal((await reqJson('GET', '/api/wordlists/missing-list/entries')).status, 404);
    assert.equal((await reqJson('GET', '/api/wordlists/junior-3000/entries/notaword')).status, 404);

    // 6. The dedicated workspace route renders the word-list panel.
    const page = await fetch(`${baseUrl}/wordlists`);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.ok(html.includes('data-route="wordlists"'), 'word list route attribute');
    assert.ok(html.includes('id="tab-wordlists"'), 'word list workspace panel');
    assert.ok(html.includes('id="wordListCatalog"'), 'word list catalogue container');
    assert.ok(html.includes('id="wordListBrowser"'), 'word list browser container');
    assert.ok(html.includes('初中 · 高中 · 四级 · 六级 · GRE · 托福'), 'word list headline covers every shipped list');
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('about page: public project metadata plus admin donation settings and QR upload', async () => {
  const { dir, store } = createTempStore();
  const donationDir = path.join(dir, 'donation');
  const previousDonationDir = process.env.DONATION_DIR;
  process.env.DONATION_DIR = donationDir;
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  try {
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'aboutadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminReg.status, 201);
    store.findUserByUsername('aboutadmin').role = 'admin';
    store._save();
    const adminLogin = await reqJson('POST', '/api/auth/login', {
      username: 'aboutadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminHeaders = { Authorization: `Bearer ${adminLogin.body.token}` };
    const adminJsonHeaders = { 'Content-Type': 'application/json', Authorization: adminHeaders.Authorization };

    // 1. The public payload documents the project, the author and the donation block.
    const about = await reqJson('GET', '/api/about');
    assert.equal(about.status, 200);
    assert.equal(about.body.project.name, 'LinguaPulse');
    assert.ok(about.body.project.architecture.length > 0, 'architecture is documented');
    assert.ok(about.body.project.modules.length > 0, 'module map is documented');
    assert.ok(about.body.project.quality.length > 0, 'quality gates are documented');
    assert.equal(about.body.author.name, 'fogyisland');
    assert.ok(about.body.author.email.includes('@'), 'author contact is exposed');
    assert.equal(about.body.donation.enabled, false, 'donation stays hidden without a QR code');

    // 2. Donation endpoints require an administrator.
    assert.equal((await reqJson('GET', '/api/admin/donation')).status, 401);
    const emptyDonation = await reqJson('GET', '/api/admin/donation', undefined, adminHeaders);
    assert.equal(emptyDonation.status, 200);
    assert.equal(emptyDonation.body.donation.enabled, true);
    assert.equal(emptyDonation.body.qr.available, false);
    assert.equal(emptyDonation.body.limits.maxQrBytes, 10 * 1024 * 1024);
    assert.equal(emptyDonation.body.limits.targetQrBytes, 1024 * 1024);

    // 3. The administrator can edit the donation copy.
    const saved = await reqJson('PUT', '/api/admin/donation', {
      donation: { enabled: true, wechatId: 'lingua-pulse', note: '感谢支持服务器与离线模型成本' },
    }, adminJsonHeaders);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.donation.wechatId, 'lingua-pulse');
    const stored = (await store.getSiteSettings()).donation;
    assert.equal(stored.wechatId, 'lingua-pulse');
    assert.equal(stored.note, '感谢支持服务器与离线模型成本');

    // 4. Uploading the QR code enables the donation block on the public page.
    const pngBytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(64, 7),
    ]);
    const upload = await fetch(`${baseUrl}/api/admin/donation/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', Authorization: adminHeaders.Authorization },
      body: pngBytes,
    });
    assert.equal(upload.status, 200);
    const uploadJson = await upload.json();
    assert.equal(uploadJson.donation.qrUrl, '/assets/donation/wechat-qr.png');
    assert.equal(uploadJson.qr.available, true);
    assert.ok(fs.existsSync(path.join(donationDir, 'wechat-qr.png')), 'QR image is stored on disk');
    const aboutAfter = await reqJson('GET', '/api/about');
    assert.equal(aboutAfter.body.donation.enabled, true);
    assert.equal(aboutAfter.body.donation.qrUrl, '/assets/donation/wechat-qr.png');
    const asset = await fetch(`${baseUrl}/assets/donation/wechat-qr.png`);
    assert.equal(asset.status, 200);
    assert.equal(asset.headers.get('content-type'), 'image/png');

    // 5. Invalid uploads are rejected and never overwrite the stored image.
    const badUpload = await fetch(`${baseUrl}/api/admin/donation/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', Authorization: adminHeaders.Authorization },
      body: Buffer.from('not-an-image'),
    });
    assert.equal(badUpload.status, 400);
    const afterBad = await reqJson('GET', '/api/admin/donation', undefined, adminHeaders);
    assert.equal(afterBad.body.qr.available, true, 'the previous QR code survives a rejected upload');

    // 5b. A photo-sized payload (2 MB) is accepted; the browser compresses it
    // to ~1 MB before uploading, the endpoint itself allows up to 10 MB.
    const largeBytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(2 * 1024 * 1024, 3),
    ]);
    const largeUpload = await fetch(`${baseUrl}/api/admin/donation/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', Authorization: adminHeaders.Authorization },
      body: largeBytes,
    });
    assert.equal(largeUpload.status, 200);
    const oversized = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(11 * 1024 * 1024, 5),
    ]);
    const tooLarge = await fetch(`${baseUrl}/api/admin/donation/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', Authorization: adminHeaders.Authorization },
      body: oversized,
    });
    assert.equal(tooLarge.status, 413, 'uploads above 10 MB are rejected');

    // 6. Removing the QR code hides the donation block again.
    const removed = await reqJson('DELETE', '/api/admin/donation/qr', undefined, adminHeaders);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.donation.qrUrl, '');
    assert.equal(fs.existsSync(path.join(donationDir, 'wechat-qr.png')), false, 'QR image is removed from disk');
    const aboutFinal = await reqJson('GET', '/api/about');
    assert.equal(aboutFinal.body.donation.enabled, false);

    // 7. The donation changes are recorded in the admin audit log.
    const audit = await reqJson('GET', '/api/admin/audit?action=donation.update', undefined, adminHeaders);
    assert.equal(audit.status, 200);
    assert.ok(audit.body.total >= 1, 'donation updates are audited');

    // 8. The author can publish other projects; the default list ships the Star prompt.
    const defaultAbout = await reqJson('GET', '/api/about');
    assert.equal(defaultAbout.status, 200);
    assert.ok(Array.isArray(defaultAbout.body.author.projects));
    assert.equal(defaultAbout.body.author.projects[0].title, '如果你觉得这个很好，帮助我们 Star 下');
    const adminAbout = await reqJson('GET', '/api/admin/about', undefined, adminHeaders);
    assert.equal(adminAbout.status, 200);
    assert.ok(adminAbout.body.about.projectsText.includes('linguapulse'));
    const savedProjects = await reqJson('PUT', '/api/admin/about', {
      about: {
        projects: [
          '如果你觉得这个很好，帮助我们 Star 下 | https://github.com/fogyisland/linguapulse | 欢迎点亮 Star',
          'Stockbouns | https://github.com/fogyisland/Stockbouns | A 股 / 可转债数据站',
        ].join('\n'),
      },
    }, adminJsonHeaders);
    assert.equal(savedProjects.status, 200);
    assert.equal(savedProjects.body.about.projects.length, 2);
    assert.equal(savedProjects.body.about.projects[1].title, 'Stockbouns');
    const aboutAfterProjects = await reqJson('GET', '/api/about');
    assert.equal(aboutAfterProjects.body.author.projects.length, 2);
    const badProjects = await reqJson('PUT', '/api/admin/about', {
      about: { projects: 'missing-separators' },
    }, adminJsonHeaders);
    assert.equal(badProjects.status, 400);
    const aboutAfterBad = await reqJson('GET', '/api/about');
    assert.equal(aboutAfterBad.body.author.projects.length, 2, 'a rejected edit keeps the previous list');
  } finally {
    if (previousDonationDir === undefined) delete process.env.DONATION_DIR;
    else process.env.DONATION_DIR = previousDonationDir;
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('donations: portal submit, admin confirm, goal progress, leaderboard & rate limit', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: body === undefined ? headers : { ...(headers || {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  const donationDir = path.join(dir, 'donation-assets');
  fs.mkdirSync(donationDir, { recursive: true });
  fs.writeFileSync(path.join(donationDir, 'wechat-qr.png'), Buffer.from([0x89, 0x50]));
  const previousDonationDir = process.env.DONATION_DIR;
  process.env.DONATION_DIR = donationDir;
  try {
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'donationadmin',
      password: 'AdminPass123',
      displayName: '捐赠管理员',
    });
    assert.equal(adminReg.status, 201);
    const adminRecord = store.findUserByUsername('donationadmin');
    adminRecord.role = 'admin';
    store._save();
    const adminLogin = await reqJson('POST', '/api/auth/login', {
      username: 'donationadmin',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminLogin.body.token}`,
    };
    const adminGetHeaders = { Authorization: `Bearer ${adminLogin.body.token}` };

    // Unauthenticated admin access is rejected.
    const unauthorized = await reqJson('GET', '/api/admin/donations');
    assert.equal(unauthorized.status, 401);

    // Defaults: enabled, no goal, nothing raised.
    const emptySummary = await reqJson('GET', '/api/donations/summary');
    assert.equal(emptySummary.status, 200);
    assert.equal(emptySummary.body.enabled, true);
    assert.equal(emptySummary.body.goalCents, 0);
    assert.equal(emptySummary.body.raisedCents, 0);
    assert.equal(emptySummary.body.supporters, 0);
    assert.ok(emptySummary.body.donation.qrUrl.startsWith('/assets/donation/'));

    // Configure the goal (¥10,000) through the admin settings endpoint.
    const badGoal = await reqJson('PUT', '/api/admin/donation', {
      donation: { goalCents: -5 },
    }, adminHeaders);
    assert.equal(badGoal.status, 400);
    const goalSaved = await reqJson('PUT', '/api/admin/donation', {
      donation: { enabled: true, goalCents: 1000000, goalNote: '服务器与维护费用' },
    }, adminHeaders);
    assert.equal(goalSaved.status, 200);
    assert.equal(goalSaved.body.donation.goalCents, 1000000);
    assert.equal(goalSaved.body.donation.goalNote, '服务器与维护费用');

    // Invalid submissions are rejected.
    const tooSmall = await reqJson('POST', '/api/donations', { amount: 0.5, nickname: '小额' });
    assert.equal(tooSmall.status, 400);
    const tooBig = await reqJson('POST', '/api/donations', { amount: 200000 });
    assert.equal(tooBig.status, 400);
    const badNickname = await reqJson('POST', '/api/donations', {
      amount: 20,
      nickname: 'x'.repeat(25),
    });
    assert.equal(badNickname.status, 400);

    // Portal submissions land as pending; confirmed-only lists stay empty.
    const first = await reqJson('POST', '/api/donations', {
      amount: 50,
      nickname: '小明',
      message: '加油，做得很好',
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.donation.status, 'pending');
    assert.equal(first.body.donation.amount, 50);
    const firstId = first.body.donation.id;
    const second = await reqJson('POST', '/api/donations', { amount: 20 });
    assert.equal(second.status, 201);
    assert.equal(second.body.donation.nickname, '');
    const secondId = second.body.donation.id;

    const confirmedOnly = await reqJson('GET', '/api/donations');
    assert.equal(confirmedOnly.status, 200);
    assert.equal(confirmedOnly.body.total, 0);

    // The local tracker resolves pending status without leaking private fields.
    const mine = await reqJson('GET', `/api/donations/mine?ids=${firstId},${secondId},not-an-id`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.items.length, 2);
    assert.equal(mine.body.items[0].status, 'pending');
    assert.ok(mine.body.items[0].note === undefined, 'admin note stays private');

    const adminList = await reqJson('GET', '/api/admin/donations', undefined, adminGetHeaders);
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.total, 2);
    assert.equal(adminList.body.stats.pending, 2);
    assert.ok(adminList.body.items.every((item) => typeof item.note === 'string'));

    // Confirming publishes the record and moves the goal progress.
    const confirm = await reqJson('PATCH', `/api/admin/donations/${firstId}`, { status: 'confirmed' }, adminHeaders);
    assert.equal(confirm.status, 200);
    assert.equal(confirm.body.donation.status, 'confirmed');
    assert.ok(confirm.body.donation.confirmedAt);
    const summaryAfterConfirm = await reqJson('GET', '/api/donations/summary');
    assert.equal(summaryAfterConfirm.body.raisedCents, 5000);
    assert.equal(summaryAfterConfirm.body.supporters, 1);
    assert.equal(summaryAfterConfirm.body.recent.length, 1);
    assert.equal(summaryAfterConfirm.body.recent[0].nickname, '小明');
    const leaderboard = await reqJson('GET', '/api/donations?limit=10');
    assert.equal(leaderboard.body.total, 1);
    assert.equal(leaderboard.body.items[0].amountCents, 5000);

    // Admin manual entry for offline transfers: confirmed immediately.
    const manual = await reqJson('POST', '/api/admin/donations', {
      amount: 120.5,
      nickname: '线下支持者',
      note: '现金',
      confirmed: true,
    }, adminHeaders);
    assert.equal(manual.status, 201);
    assert.equal(manual.body.donation.status, 'confirmed');
    assert.equal(manual.body.donation.source, 'admin');
    const summaryAfterManual = await reqJson('GET', '/api/donations/summary');
    assert.equal(summaryAfterManual.body.raisedCents, 5000 + 12050);

    // Rejecting keeps the record private; deleting removes it entirely.
    const reject = await reqJson('PATCH', `/api/admin/donations/${secondId}`, { status: 'rejected' }, adminHeaders);
    assert.equal(reject.status, 200);
    assert.equal(reject.body.donation.status, 'rejected');
    const badStatus = await reqJson('PATCH', `/api/admin/donations/${secondId}`, { status: 'weird' }, adminHeaders);
    assert.equal(badStatus.status, 400);
    const summaryAfterReject = await reqJson('GET', '/api/donations/summary');
    assert.equal(summaryAfterReject.body.supporters, 2, 'rejected records do not count as supporters');
    const del = await reqJson('DELETE', `/api/admin/donations/${secondId}`, undefined, adminHeaders);
    assert.equal(del.status, 200);
    const delAgain = await reqJson('DELETE', `/api/admin/donations/${secondId}`, undefined, adminHeaders);
    assert.equal(delAgain.status, 404);
    const missingPatch = await reqJson('PATCH', '/api/admin/donations/don_missing', { status: 'confirmed' }, adminHeaders);
    assert.equal(missingPatch.status, 404);

    // Disabling the channel blocks new submissions without consuming quota.
    const disable = await reqJson('PUT', '/api/admin/donation', { donation: { enabled: false } }, adminHeaders);
    assert.equal(disable.status, 200);
    const blocked = await reqJson('POST', '/api/donations', { amount: 10 });
    assert.equal(blocked.status, 403);
    const reEnable = await reqJson('PUT', '/api/admin/donation', { donation: { enabled: true } }, adminHeaders);
    assert.equal(reEnable.status, 200);

    // Rate limit: 5 submissions per hour per IP; the 6th is throttled.
    const third = await reqJson('POST', '/api/donations', { amount: 10 });
    assert.equal(third.status, 201);
    const fourth = await reqJson('POST', '/api/donations', { amount: 10 });
    assert.equal(fourth.status, 201);
    const fifth = await reqJson('POST', '/api/donations', { amount: 10 });
    assert.equal(fifth.status, 201);
    const sixth = await reqJson('POST', '/api/donations', { amount: 10 });
    assert.equal(sixth.status, 429);

    // Audit trail captures the donation actions.
    const audit = await reqJson('GET', '/api/admin/audit?q=donation.&limit=50', undefined, adminGetHeaders);
    assert.equal(audit.status, 200);
    const donationActions = audit.body.items
      .filter((entry) => entry.action && entry.action.startsWith('donation.'))
      .map((entry) => entry.action);
    assert.ok(donationActions.includes('donation.update'), 'confirm/reject writes audit entries');
    assert.ok(donationActions.includes('donation.create'), 'manual registration writes audit entries');
    assert.ok(donationActions.includes('donation.delete'), 'deletion writes audit entries');
  } finally {
    if (previousDonationDir === undefined) delete process.env.DONATION_DIR;
    else process.env.DONATION_DIR = previousDonationDir;
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scene-based dialogue: catalog, detail, speaking-driven progress', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // Catalog serves graded summaries without the heavy turn payloads.
    const catalog = await (await fetch(`${baseUrl}/api/scenes`)).json();
    assert.equal(catalog.total, 100);
    assert.deepEqual(catalog.levels, ['A2', 'B1', 'B2', 'C1']);
    const byLevel = {};
    for (const scene of catalog.scenes) byLevel[scene.level] = (byLevel[scene.level] || 0) + 1;
    assert.deepEqual(byLevel, { A2: 25, B1: 25, B2: 25, C1: 25 });
    assert.ok(catalog.scenes.every((scene) => scene.turnCount >= 3 && scene.turns === undefined));

    // Detail serves the full dialogue script; unknown ids 404.
    const detail = await (await fetch(`${baseUrl}/api/scenes/a2-coffee-shop`)).json();
    assert.equal(detail.scene.id, 'a2-coffee-shop');
    assert.equal(detail.scene.roles.system.name, 'Barista');
    assert.ok(detail.scene.turns.length >= 5);
    assert.equal(detail.scene.turns[0].choices.length, 3);
    assert.equal(detail.scene.turns[0].choices[0].quality, 'best');
    const missing = await fetch(`${baseUrl}/api/scenes/no-such-scene`);
    assert.equal(missing.status, 404);

    // Progress aggregation requires authentication.
    const anonProgress = await fetch(`${baseUrl}/api/scenes/progress`);
    assert.equal(anonProgress.status, 401);

    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'sceneuser', password: 'pass1234' }),
      })
    ).json();
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` };

    // Shadowing the first two turns records attempts that drive progress.
    for (const turnIndex of [0, 1]) {
      const turn = detail.scene.turns[turnIndex];
      const speak = await (
        await fetch(`${baseUrl}/api/assess/speaking`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            sentenceId: `scene:a2-coffee-shop:${turnIndex}`,
            referenceText: turn.choices[0].en,
            spokenText: turn.choices[0].en,
            difficulty: 'A2',
            durationMs: 3200,
            localDate: '2026-12-30',
          }),
        })
      ).json();
      assert.ok(speak.assessment.overallScore >= 0);
    }
    const progress = await (await fetch(`${baseUrl}/api/scenes/progress`, { headers: authHeaders })).json();
    const entry = progress.progress['a2-coffee-shop'];
    assert.ok(entry, 'scene attempt must produce a progress entry');
    assert.equal(entry.turnCount, detail.scene.turns.length);
    assert.equal(entry.turnsDone, 2);
    assert.equal(entry.completed, false);
    assert.ok(entry.avgScore >= 0 && entry.avgScore <= 100);
    assert.ok(entry.lastAt);

    // Completing every turn flips the scene to completed.
    for (let turnIndex = 2; turnIndex < detail.scene.turns.length; turnIndex++) {
      const turn = detail.scene.turns[turnIndex];
      await fetch(`${baseUrl}/api/assess/speaking`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          sentenceId: `scene:a2-coffee-shop:${turnIndex}`,
          referenceText: turn.choices[0].en,
          spokenText: turn.choices[0].en,
          difficulty: 'A2',
          durationMs: 3000,
          localDate: '2026-12-30',
        }),
      });
    }
    const finalProgress = await (await fetch(`${baseUrl}/api/scenes/progress`, { headers: authHeaders })).json();
    assert.equal(finalProgress.progress['a2-coffee-shop'].completed, true);
    // Foreign sentenceIds never leak into scene progress.
    assert.equal(finalProgress.progress['lesson_01'], undefined);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('admin AI service settings: masked read, save, validation and audit', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'aiadmin', password: 'pass1234' }),
      })
    ).json();
    store.findUserByUsername('aiadmin').role = 'admin';
    store._save();
    const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` };
    const userHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` };

    // Non-admins never see the endpoint.
    const anonGet = await fetch(`${baseUrl}/api/admin/ai-settings`);
    assert.ok(anonGet.status === 401 || anonGet.status === 403);

    // Initial state: disabled, no key stored.
    const initial = await (await fetch(`${baseUrl}/api/admin/ai-settings`, { headers: adminHeaders })).json();
    assert.equal(initial.ai.enabled, false);
    assert.equal(initial.ai.hasApiKey, false);
    assert.equal(initial.ai.provider, 'openai-compatible');

    // Invalid base URL is rejected.
    const invalid = await fetch(`${baseUrl}/api/admin/ai-settings`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ enabled: true, baseUrl: 'not-a-url', model: 'deepseek-chat' }),
    });
    assert.equal(invalid.status, 400);

    // Save with a secret: the response is masked and never echoes plaintext.
    const saved = await (await fetch(`${baseUrl}/api/admin/ai-settings`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        enabled: true,
        baseUrl: 'https://api.deepseek.com/v1/',
        model: 'deepseek-chat',
        apiKey: 'sk-test-abcd5678',
      }),
    })).json();
    assert.equal(saved.ok, true);
    assert.equal(saved.ai.enabled, true);
    assert.equal(saved.ai.baseUrl, 'https://api.deepseek.com/v1');
    assert.equal(saved.ai.hasApiKey, true);
    assert.equal(saved.ai.apiKeyLast4, '5678');
    assert.equal(JSON.stringify(saved).includes('sk-test-abcd5678'), false);

    // Re-saving without a key keeps the stored secret; __clear__ removes it.
    const kept = await (await fetch(`${baseUrl}/api/admin/ai-settings`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ enabled: true, baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', apiKey: '' }),
    })).json();
    assert.equal(kept.ai.hasApiKey, true);
    const cleared = await (await fetch(`${baseUrl}/api/admin/ai-settings`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ enabled: false, baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', apiKey: '__clear__' }),
    })).json();
    assert.equal(cleared.ai.hasApiKey, false);
    assert.equal(cleared.ai.enabled, false);

    // Test connection without a stored key fails loudly (no upstream call).
    const probe = await (await fetch(`${baseUrl}/api/admin/ai-settings/test`, { method: 'POST', headers: adminHeaders, body: '{}' })).json();
    assert.equal(probe.ok, false);

    // Both mutations are auditable.
    const stored = store.getSiteSettings();
    assert.equal(stored.ai.apiKey, '');
    const audit = await (await fetch(`${baseUrl}/api/admin/audit?limit=50`, { headers: userHeaders })).json();
    const aiActions = audit.items.filter((entry) => entry.action && entry.action.startsWith('ai.')).map((entry) => entry.action);
    assert.ok(aiActions.includes('ai.settings_update'));
    assert.ok(aiActions.includes('ai.settings_test'));
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scene AI helpers: eligibility, request validation and reply extraction', () => {
  // Eligibility is level-gated: B2/C1 only.
  assert.equal(isSceneAiEligible({ level: 'B2' }), true);
  assert.equal(isSceneAiEligible({ level: 'C1' }), true);
  assert.equal(isSceneAiEligible({ level: 'A2' }), false);
  assert.equal(isSceneAiEligible({ level: 'B1' }), false);
  assert.equal(isSceneAiEligible(null), false);

  // Unknown scenes 404; non-eligible levels and out-of-range indexes 400.
  assert.equal(validateAiReplyRequest({ sceneId: 'no-such-scene', turnIndex: 0, chosenSlot: 0 }).status, 404);
  assert.equal(validateAiReplyRequest({ sceneId: 'a2-coffee-shop', turnIndex: 0, chosenSlot: 0 }).status, 400);
  assert.equal(validateAiReplyRequest({ sceneId: 'b2-hiring-interview', turnIndex: 99, chosenSlot: 0 }).status, 400);
  assert.equal(validateAiReplyRequest({ sceneId: 'b2-hiring-interview', turnIndex: -1, chosenSlot: 0 }).status, 400);
  assert.equal(validateAiReplyRequest({ sceneId: 'b2-hiring-interview', turnIndex: 0, chosenSlot: 3 }).status, 400);
  const okVerdict = validateAiReplyRequest({ sceneId: 'b2-hiring-interview', turnIndex: 0, chosenSlot: 1 });
  assert.equal(okVerdict.ok, true);
  assert.equal(okVerdict.turnIndex, 0);
  assert.equal(okVerdict.choice.quality, 'ok');
  assert.equal(typeof okVerdict.choice.en, 'string');

  // Reply extraction: plain JSON, fenced JSON, missing fields, length caps.
  const plain = extractAiReplyJson('{"replyEn":"Interesting.","replyZh":"有意思。","coaching":"语调自然。"}');
  assert.equal(plain.replyEn, 'Interesting.');
  assert.equal(plain.replyZh, '有意思。');
  assert.equal(plain.coaching, '语调自然。');
  const fenced = extractAiReplyJson('```json\n{"replyEn":"Sure.","replyZh":"好的。"}\n```');
  assert.equal(fenced.replyEn, 'Sure.');
  assert.equal(fenced.coaching, '');
  assert.throws(() => extractAiReplyJson('no json here'), /JSON/);
  assert.throws(() => extractAiReplyJson('{"replyZh":"缺英文"}'), /replyEn/);
  const capped = extractAiReplyJson(JSON.stringify({ replyEn: 'a'.repeat(900), replyZh: 'b'.repeat(900) }));
  assert.equal(capped.replyEn.length, 600);
  assert.equal(capped.replyZh.length, 300);
});

test('scene AI messages replay scripted history and label the chosen line', () => {
  const verdict = validateAiReplyRequest({ sceneId: 'b2-hiring-interview', turnIndex: 2, chosenSlot: 2 });
  assert.equal(verdict.ok, true);
  const messages = buildAiReplyMessages({ scene: verdict.scene, turnIndex: 2, choice: verdict.choice });
  assert.equal(messages[0].role, 'system');
  assert.ok(messages[0].content.includes(verdict.scene.roles.system.name));
  assert.ok(messages[0].content.includes(verdict.scene.intro.en));
  // Two scripted past turns replay as assistant/user pairs.
  assert.equal(messages.length, 1 + 2 * 2 + 1);
  assert.equal(messages[1].role, 'assistant');
  assert.equal(messages[1].content, verdict.scene.turns[0].system.en);
  assert.equal(messages[2].role, 'user');
  assert.equal(messages[2].content, verdict.scene.turns[0].choices[0].en);
  // The current turn carries the learner's actual (weaker) choice, not the best line.
  const last = messages[messages.length - 1];
  assert.equal(last.role, 'user');
  assert.ok(last.content.includes(verdict.choice.en));
  assert.ok(last.content.includes('suboptimal'));
  assert.ok(last.content.includes(verdict.scene.turns[2].choices[0].en));
});

test('scene AI generateSceneAiReply calls the configured endpoint and parses the reply', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  let capturedBody = null;
  globalThis.fetch = async (url, options) => {
    capturedUrl = String(url);
    capturedBody = JSON.parse(options.body);
    return new Response(
      JSON.stringify({
        model: 'mock-model-x',
        choices: [{ message: { content: '{"replyEn":"Fair enough — walk me through it.","replyZh":"好，讲讲看。","coaching":"语气可以更笃定。"}' } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };
  try {
    const verdict = validateAiReplyRequest({ sceneId: 'c1-arbitration-prep', turnIndex: 1, chosenSlot: 1 });
    assert.equal(verdict.ok, true);
    const reply = await generateSceneAiReply({
      ai: { enabled: true, baseUrl: 'https://mock.local/v1', model: 'mock-model', apiKey: 'sk-mock' },
      scene: verdict.scene,
      turnIndex: verdict.turnIndex,
      choice: verdict.choice,
    });
    assert.equal(capturedUrl, 'https://mock.local/v1/chat/completions');
    assert.equal(capturedBody.model, 'mock-model');
    assert.ok(Array.isArray(capturedBody.messages) && capturedBody.messages.length > 1);
    assert.equal(reply.replyEn, 'Fair enough — walk me through it.');
    assert.equal(reply.replyZh, '好，讲讲看。');
    assert.equal(reply.model, 'mock-model-x');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('scene AI deep-response endpoint: auth, gating, upstream call and fallbacks', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const originalFetch = globalThis.fetch;
  try {
    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'sceneaiuser', password: 'pass1234' }),
      })
    ).json();
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` };
    const call = (payload, headers = authHeaders) =>
      fetch(`${baseUrl}/api/scenes/b2-hiring-interview/ai-reply`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

    // Anonymous callers are rejected before anything else.
    const anon = await call({ turnIndex: 0, chosenSlot: 1 }, { 'Content-Type': 'application/json' });
    assert.equal(anon.status, 401);

    // AI disabled -> 503 with the fallback flag so the client keeps the script.
    const disabled = await (await call({ turnIndex: 0, chosenSlot: 1 })).json();
    assert.equal(disabled.fallback, true);

    // Level gate: A2 scenes never reach the AI branch.
    const a2Call = await fetch(`${baseUrl}/api/scenes/a2-coffee-shop/ai-reply`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ turnIndex: 0, chosenSlot: 1 }),
    });
    assert.equal(a2Call.status, 400);

    // Out-of-range indexes are rejected before the upstream call.
    // The mock only intercepts chat/completions calls and forwards everything
    // else (the test's own HTTP requests) to the real fetch.
    let upstreamCalls = 0;
    const upstreamOk = () =>
      new Response(
        JSON.stringify({
          model: 'mock-model-x',
          choices: [{ message: { content: '{"replyEn":"Noted.","replyZh":"记下了。","coaching":"保持简洁。"}' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    globalThis.fetch = async (url, options) => {
      if (String(url).includes('/chat/completions')) {
        upstreamCalls += 1;
        return upstreamOk();
      }
      return originalFetch(url, options);
    };
    const badTurn = await fetch(`${baseUrl}/api/scenes/b2-hiring-interview/ai-reply`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ turnIndex: 99, chosenSlot: 0 }),
    });
    assert.equal(badTurn.status, 400);
    const badSlot = await fetch(`${baseUrl}/api/scenes/b2-hiring-interview/ai-reply`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ turnIndex: 0, chosenSlot: 7 }),
    });
    assert.equal(badSlot.status, 400);
    assert.equal(upstreamCalls, 0);

    // Enable AI via site settings; catalog now advertises aiCoach.
    store.saveSiteSettings({
      ai: {
        enabled: true,
        provider: 'openai-compatible',
        baseUrl: 'https://mock.local/v1',
        model: 'mock-model',
        apiKey: 'sk-mock-key',
        updatedAt: new Date().toISOString(),
      },
    });
    const catalog = await (await fetch(`${baseUrl}/api/scenes`)).json();
    assert.equal(catalog.aiCoach.enabled, true);
    assert.deepEqual(catalog.aiCoach.levels, ['B2', 'C1']);

    // Happy path: a non-best B2 choice yields the improvised reply.
    const good = await (await call({ turnIndex: 0, chosenSlot: 1 })).json();
    assert.equal(good.ok, true);
    assert.equal(good.reply.replyEn, 'Noted.');
    assert.equal(good.reply.replyZh, '记下了。');
    assert.equal(good.reply.coaching, '保持简洁。');
    assert.equal(good.reply.model, 'mock-model-x');
    assert.equal(upstreamCalls, 1);

    // A malformed upstream payload surfaces as 502 + fallback, not a crash.
    globalThis.fetch = async (url, options) => {
      if (String(url).includes('/chat/completions')) {
        upstreamCalls += 1;
        return new Response(
          JSON.stringify({ model: 'mock-model-x', choices: [{ message: { content: 'garbage, no json' } }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return originalFetch(url, options);
    };
    const badUpstream = await (await call({ turnIndex: 0, chosenSlot: 1 })).json();
    assert.equal(badUpstream.fallback, true);
    assert.equal(upstreamCalls, 2);
  } finally {
    globalThis.fetch = originalFetch;
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('user wordbook: auth gate, server-side merge, idempotent PUT and view shape', async () => {
  const { store, dir } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    // Anonymous callers are rejected on both verbs.
    assert.equal((await fetch(`${baseUrl}/api/users/me/wordbook`)).status, 401);
    assert.equal(
      (
        await fetch(`${baseUrl}/api/users/me/wordbook`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ words: [] }),
        })
      ).status,
      401,
    );

    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'wordbooker', password: 'pass1234' }),
      })
    ).json();
    const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` };

    // Empty cloud copy before the first push.
    const empty = await (await fetch(`${baseUrl}/api/users/me/wordbook`, { headers: authHeaders })).json();
    assert.deepEqual(empty.wordbook, { words: [], updatedAt: null });

    // Non-array payloads are rejected with 400.
    const badBody = await fetch(`${baseUrl}/api/users/me/wordbook`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ words: 'nope' }),
    });
    assert.equal(badBody.status, 400);

    // First push: one malformed entry is dropped, the good ones are stored.
    const first = await (
      await fetch(`${baseUrl}/api/users/me/wordbook`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          words: [
            { word: '  Apple  ', mistakes: 2, lastAt: '2026-03-01T00:00:00.000Z' },
            { word: 'pear', mistakes: 1, lastAt: '2026-03-02T00:00:00.000Z' },
            { word: '!!!', mistakes: 1, lastAt: '2026-03-02T00:00:00.000Z' },
          ],
        }),
      })
    ).json();
    assert.equal(first.wordbook.words.length, 2);
    assert.equal(first.wordbook.words[0].word, 'pear');
    assert.equal(first.wordbook.words[1].word, 'apple');
    assert.ok(first.wordbook.updatedAt);

    // Second push from another device: merge semantics per word + mastery.
    const second = await (
      await fetch(`${baseUrl}/api/users/me/wordbook`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          words: [
            { word: 'apple', mistakes: 5, lastAt: '2026-03-05T00:00:00.000Z', mastered: true, masteredAt: '2026-03-05T08:00:00.000Z' },
            { word: 'fig', mistakes: 1, lastAt: '2026-03-06T00:00:00.000Z' },
          ],
        }),
      })
    ).json();
    const byWord = Object.fromEntries(second.wordbook.words.map((entry) => [entry.word, entry]));
    assert.equal(Object.keys(byWord).length, 3, 'stored-only pear survives the merge');
    assert.equal(byWord.apple.mistakes, 5);
    assert.equal(byWord.apple.mastered, true);
    assert.equal(byWord.apple.lastAt, '2026-03-05T00:00:00.000Z');
    assert.equal(byWord.fig.mastered, false);

    // Replaying the identical PUT is idempotent.
    const replay = await (
      await fetch(`${baseUrl}/api/users/me/wordbook`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          words: [
            { word: 'apple', mistakes: 5, lastAt: '2026-03-05T00:00:00.000Z', mastered: true, masteredAt: '2026-03-05T08:00:00.000Z' },
            { word: 'fig', mistakes: 1, lastAt: '2026-03-06T00:00:00.000Z' },
          ],
        }),
      })
    ).json();
    assert.deepEqual(replay.wordbook.words, second.wordbook.words);

    // GET returns the same merged view.
    const readBack = await (await fetch(`${baseUrl}/api/users/me/wordbook`, { headers: authHeaders })).json();
    assert.deepEqual(readBack.wordbook.words, second.wordbook.words);

    // Mastery is absorbing: an older un-mastering push from another device
    // never reverts it.
    const older = await (
      await fetch(`${baseUrl}/api/users/me/wordbook`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          words: [{ word: 'apple', mistakes: 6, lastAt: '2026-03-04T00:00:00.000Z', mastered: false }],
        }),
      })
    ).json();
    const apple = older.wordbook.words.find((entry) => entry.word === 'apple');
    assert.equal(apple.mastered, true);
    assert.equal(apple.mistakes, 6);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


test('Edge-TTS voice preview: preview=true bypasses the personal voice override', async () => {
  const { dir, store } = createTempStore();
  const upstreamRequests = [];
  const upstream = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      let body = {};
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        body = {};
      }
      upstreamRequests.push(body);
      res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
      res.end(Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00]));
    });
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));

  const envKeys = [
    'EDGE_TTS_MODE',
    'EDGE_TTS_UPSTREAM_URL',
    'EDGE_TTS_UPSTREAM_API_KEY',
    'EDGE_TTS_PROXY_API_KEY',
    'EDGE_TTS_CACHE_DIR',
    'EDGE_TTS_CACHE_MAX_MB',
    'EDGE_TTS_RATE_LIMIT_PER_MIN',
    'EDGE_TTS_TIMEOUT_MS',
  ];
  const previousEnv = {};
  for (const key of envKeys) previousEnv[key] = process.env[key];
  process.env.EDGE_TTS_MODE = 'upstream';
  process.env.EDGE_TTS_UPSTREAM_URL = `http://127.0.0.1:${upstream.address().port}/v1/audio/speech`;
  process.env.EDGE_TTS_UPSTREAM_API_KEY = 'upstream-secret';
  process.env.EDGE_TTS_PROXY_API_KEY = '';
  process.env.EDGE_TTS_CACHE_DIR = path.join(dir, 'tts-cache-preview');
  process.env.EDGE_TTS_CACHE_MAX_MB = '10';
  process.env.EDGE_TTS_RATE_LIMIT_PER_MIN = '1000';
  process.env.EDGE_TTS_TIMEOUT_MS = '10000';

  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const reg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'voicepreview', password: 'pass1234' }),
      })
    ).json();
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${reg.token}`,
    };

    // The saved personal preference would hijack every synthesis request.
    const profile = await fetch(`${baseUrl}/api/users/me/profile`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        displayName: 'Voice Preview',
        email: '',
        preferredVoice: 'zh-CN-XiaoxiaoNeural',
      }),
    });
    assert.equal(profile.status, 200);

    const speak = (body) =>
      fetch(`${baseUrl}/v1/audio/speech`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(body),
      });

    // Without preview: the personal preference overrides the requested voice.
    const hijacked = await speak({
      input: 'Hello',
      voice: 'en-US-GuyNeural',
      response_format: 'mp3',
    });
    assert.equal(hijacked.status, 200);
    assert.equal(upstreamRequests.at(-1).voice, 'zh-CN-XiaoxiaoNeural');

    // With preview=true: the auditioned voice reaches upstream untouched.
    const preview = await speak({
      input: 'Hello',
      voice: 'en-US-GuyNeural',
      response_format: 'mp3',
      preview: true,
    });
    assert.equal(preview.status, 200);
    assert.equal(upstreamRequests.at(-1).voice, 'en-US-GuyNeural');

    // The preview flag also works via the query string.
    const qs = await fetch(`${baseUrl}/v1/audio/speech?preview=1`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        input: 'Hello',
        voice: 'en-GB-RyanNeural',
        response_format: 'mp3',
      }),
    });
    assert.equal(qs.status, 200);
    assert.equal(upstreamRequests.at(-1).voice, 'en-GB-RyanNeural');
  } finally {
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    server.close();
    upstream.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('admin word-list extensions: phrase import de-duplicates against existing words', async () => {
  const { dir, store } = createTempStore();
  const server = await startServer({ store, port: 0, host: '127.0.0.1' });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const reqJson = async (method, pathName, body, headers = {}) => {
    const res = await fetch(`${baseUrl}${pathName}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    return { status: res.status, body: parsed };
  };
  try {
    const adminReg = await reqJson('POST', '/api/auth/register', {
      username: 'wordadmin',
      password: 'AdminPass123',
      displayName: 'Word Admin',
      email: 'wordadmin@example.com',
    });
    assert.equal(adminReg.status, 201);
    store.findUserByUsername('wordadmin').role = 'admin';
    store._save();
    const login = await reqJson('POST', '/api/auth/login', {
      username: 'wordadmin',
      password: 'AdminPass123',
    });
    assert.equal(login.status, 200);
    const adminHeaders = { Authorization: `Bearer ${login.body.token}` };
    const userReg = await reqJson('POST', '/api/auth/register', {
      username: 'worduser',
      password: 'UserPass123',
    });
    const userHeaders = { Authorization: `Bearer ${userReg.body.token}` };

    // Guests and normal users cannot reach the console API.
    assert.equal((await reqJson('GET', '/api/admin/wordlists')).status, 401);
    assert.equal(
      (await reqJson('GET', '/api/admin/wordlists', undefined, userHeaders)).status,
      403,
    );

    // 1. The overview lists the six shipped lists.
    const overview = await reqJson('GET', '/api/admin/wordlists', undefined, adminHeaders);
    assert.equal(overview.status, 200);
    assert.equal(overview.body.lists.length, 6);
    assert.ok(overview.body.lists.every((item) => item.bundled === true));

    const before = await reqJson('GET', '/api/wordlists/gre-core/entries/abacus');
    assert.equal(before.status, 200);
    const shippedPhrases = before.body.entry.phrases.length;

    // 2. Extending an existing word merges into it instead of duplicating it.
    const importText = [
      '# 单词 | 释义 | 词组 | 例句',
      'abacus | n. 算盘 | abacus beads=算盘珠 | He used an abacus to count.',
      'zzznewword | n. 新词测试 | zzz phrase=测试词组',
    ].join('\n');
    const first = await reqJson(
      'POST',
      '/api/admin/wordlists/gre-core/entries',
      { text: importText },
      adminHeaders,
    );
    assert.equal(first.status, 200);
    assert.equal(first.body.merged, 1);
    assert.equal(first.body.created, 1);
    assert.equal(first.body.skipped, 0);

    const extended = await reqJson('GET', '/api/wordlists/gre-core/entries/abacus');
    assert.equal(extended.status, 200);
    assert.ok(
      extended.body.entry.phrases.some((item) => item.phrase === 'abacus beads'),
      'the new phrase is merged into the existing entry',
    );
    assert.equal(
      extended.body.entry.phrases.length,
      shippedPhrases + 1,
      'the shipped phrases are preserved and nothing is duplicated',
    );

    // 3. Re-importing the same content changes nothing.
    const second = await reqJson(
      'POST',
      '/api/admin/wordlists/gre-core/entries',
      { text: importText },
      adminHeaders,
    );
    assert.equal(second.status, 200);
    assert.equal(second.body.merged, 0);
    assert.equal(second.body.created, 0);
    assert.equal(second.body.skipped, 2);

    // 4. The new word is visible in the merged sprint pool.
    const pool = await reqJson('GET', '/api/wordlists/all/entries?stage=gre&q=zzznewword');
    assert.equal(pool.body.total, 1);
    assert.equal(pool.body.items[0].word, 'zzznewword');

    // 5. An admin-created list joins the catalogue and the merged pool.
    const created = await reqJson(
      'POST',
      '/api/admin/wordlists',
      { id: 'my-phrases', title: '我的词组', stage: 'myphrases', stageLabel: '我的词组' },
      adminHeaders,
    );
    assert.equal(created.status, 201);
    const seeded = await reqJson(
      'POST',
      '/api/admin/wordlists/my-phrases/entries',
      { text: 'alpha | n. 阿尔法 | alpha test=阿尔法测试' },
      adminHeaders,
    );
    assert.equal(seeded.body.created, 1);
    const catalog = await reqJson('GET', '/api/wordlists');
    assert.equal(catalog.body.total, 7);
    const customPool = await reqJson('GET', '/api/wordlists/all/entries?stage=myphrases');
    assert.equal(customPool.body.total, 1);

    // 6. dedupeAcrossLists skips words that already exist in another list.
    const skipped = await reqJson(
      'POST',
      '/api/admin/wordlists/my-phrases/entries',
      { text: 'abacus | n. 算盘 | dup phrase=重复', dedupeAcrossLists: true },
      adminHeaders,
    );
    assert.equal(skipped.body.skipped, 1);
    assert.equal(skipped.body.items[0].reason, '其他词表已收录该词');
    assert.ok(skipped.body.items[0].existingIn.includes('gre-core'));

    // 7. Dropping an override restores the shipped entry.
    const removed = await reqJson(
      'DELETE',
      '/api/admin/wordlists/gre-core/entries/zzznewword',
      undefined,
      adminHeaders,
    );
    assert.equal(removed.status, 200);
    const afterRemove = await reqJson('GET', '/api/wordlists/all/entries?stage=gre&q=zzznewword');
    assert.equal(afterRemove.body.total, 0);

    // 8. Deleting the admin list removes it together with its entries.
    const deleted = await reqJson('DELETE', '/api/admin/wordlists/my-phrases', undefined, adminHeaders);
    assert.equal(deleted.status, 200);
    assert.equal((await reqJson('GET', '/api/wordlists')).body.total, 6);

    // 9. Every write is audited.
    const audit = await reqJson(
      'GET',
      '/api/admin/audit?action=wordlist.extend&limit=20',
      undefined,
      adminHeaders,
    );
    assert.equal(audit.status, 200);
    assert.ok(audit.body.total >= 2);
  } finally {
    // The catalogue merge reads extensions through a process-wide provider, so
    // the leftovers of this test must not leak into the next one.
    store.data.wordListOverrides = [];
    store.data.customWordLists = [];
    store._save();
    clearWordListCache();
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
