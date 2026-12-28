/**
 * Idempotent migration script: imports all users, attempts, progress, settings
 * and custom lessons from `server/data/db.json` into MySQL.
 *
 * Usage:
 *   MYSQL_URL="mysql://root:pass@127.0.0.1:3306/linguapulse" node scripts/migrate_json_to_mysql.js
 */
import '../src/env.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MysqlStore } from '../src/mysql_store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../data/db.json');

if (!fs.existsSync(dbPath)) {
  console.error('JSON database not found at:', dbPath);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const store = new MysqlStore(
  process.env.MYSQL_URL || {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: process.env.MYSQL_PORT || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'linguapulse',
  },
);

try {
  await store.init();
  const users = Array.isArray(raw.users) ? raw.users : [];
  let insertedUsers = 0;
  for (const u of users) {
    try {
      await store.pool.query(
        `INSERT INTO users
         (id, username, username_lower, password_salt, password_hash, token, tokens, token_expires_at, role, status, plan,
          display_name, email, avatar_color, target_level, daily_goal_xp, created_at, updated_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          u.id, u.username, (u.usernameLower || u.username).toLowerCase(),
          u.passwordSalt, u.passwordHash, u.token || null,
          JSON.stringify(Array.isArray(u.tokens) ? u.tokens : (u.token ? [u.token] : [])),
          u.tokenExpiresAt || null,
          u.role || 'user', u.status || 'active', u.plan || 'free', u.displayName || u.username, u.email || '',
          u.avatarColor || '#2563eb', u.targetLevel || 'B1', Number(u.dailyGoalXp ?? 50),
          u.createdAt || new Date().toISOString(), u.updatedAt || null, u.lastLoginAt || null,
        ],
      );
      insertedUsers += 1;
    } catch (err) {
      if (err?.code !== 'ER_DUP_ENTRY') throw err;
    }
  }

  const attempts = Array.isArray(raw.attempts) ? raw.attempts : [];
  let insertedAttempts = 0;
  for (const a of attempts) {
    try {
      await store.pool.query(
        `INSERT INTO attempts
         (id, user_id, client_attempt_id, sentence_id, mode, difficulty,
          overall_score, accuracy_score, fluency_score, completeness_score, prosody_score,
          weak_phonemes, local_date, recognized_text, reference_text, latency_ms, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.id, a.userId, a.clientAttemptId || null, a.sentenceId || 'unknown',
          a.mode || 'pronunciation', a.difficulty || 'B1',
          Number(a.overallScore ?? 0), Number(a.accuracyScore ?? 0),
          Number(a.fluencyScore ?? 0), Number(a.completenessScore ?? 0), Number(a.prosodyScore ?? 0),
          JSON.stringify(Array.isArray(a.weakPhonemes) ? a.weakPhonemes : []),
          a.localDate || null, a.recognizedText || '', a.referenceText || '',
          Number(a.latencyMs ?? 0), a.createdAt || new Date().toISOString(),
        ],
      );
      insertedAttempts += 1;
    } catch (err) {
      if (err?.code !== 'ER_DUP_ENTRY') throw err;
    }
  }

  let migratedProgress = 0;
  for (const [userId, prog] of Object.entries(raw.progressByUser || {})) {
    await store.saveProgress(userId, prog);
    migratedProgress += 1;
  }
  let migratedSettings = 0;
  for (const [userId, settings] of Object.entries(raw.settingsByUser || {})) {
    await store.upsertSettings(userId, settings, settings.updatedAt);
    migratedSettings += 1;
  }
  let migratedLessons = 0;
  for (const [userId, list] of Object.entries(raw.customLessonsByUser || {})) {
    for (const lesson of (list || [])) {
      await store.addCustomLesson(userId, { ...lesson, clientId: lesson.id });
      migratedLessons += 1;
    }
  }

  const seed = store.contentSeedInfo || {};
  const versionNote = `content version v${seed.contentVersion || seed.bundledContentVersion || '未知'}`;
  const storyNote = seed.seeded
    ? `picture books seeded (${seed.stories} stories / ${seed.sentences} sentences, ${versionNote})`
    : `picture books present (${seed.stories ?? 0} stories / ${seed.sentences ?? 0} sentences, ${versionNote})`;
  console.log(
    `Migrated users ${insertedUsers}/${users.length} (existing skipped), ` +
    `attempts ${insertedAttempts}/${attempts.length} (existing skipped), ` +
    `progress ${migratedProgress}, settings ${migratedSettings}, custom lessons ${migratedLessons}; ` +
    `${storyNote}.`,
  );
} finally {
  await store.close();
}
