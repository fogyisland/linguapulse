import fs from 'node:fs';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import {
  validatePassword,
  tokenExpiryFromNow,
  isTokenExpired,
  newSessionToken,
  hashSessionToken,
  isHashedSessionToken,
  sessionTokenMatches,
} from './auth_guard.js';
import {
  STORY_LEVELS,
  buildStoryDetail,
  buildStoryListItemFields,
  countWords,
  loadStorySeed,
  splitStoryFields,
  storySeedDigest,
} from './resources/stories.js';
import {
  CONTENT_VERSION,
  getContentManifest,
} from './resources/content_manifest.js';
import {
  normalizeAdminUserPatch,
  normalizeAuditDetail,
  sitePolicyFromStored,
  recentDayKeys,
} from './admin_helpers.js';
import {
  SCHEMA_MIGRATIONS,
  SCHEMA_VERSION,
} from './schema_migrations.js';
import { normalizeLearningEventBatch } from './tracking_helpers.js';
import { mergeWordbookEntries } from './wordbook.js';

const STORY_PATCH_COLUMNS = {
  title: 'title',
  titleZh: 'title_zh',
  level: 'level',
  topic: 'topic',
  coverEmoji: 'cover_emoji',
  coverImage: 'cover_image',
  summary: 'summary',
  source: 'source',
  attribution: 'attribution',
  license: 'license',
};

const STORY_TEXT_LIMITS = {
  title: 200,
  titleZh: 200,
  topic: 60,
  coverEmoji: 16,
  coverImage: 240,
  summary: 2000,
  source: 240,
  license: 60,
};

/**
 * MySQL-backed persistence store implementing the exact same interface as
 * `CloudStore` (all DB operations are async and awaited by `app.js`).
 */
export class MysqlStore {
  constructor(config = {}) {
    // Content seed import is on by default for empty databases; operators can
    // disable it with LOAD_CONTENT_SEED=0 or `seedContent: false`.
    const defaultSeedContent = process.env.LOAD_CONTENT_SEED !== '0';
    this.storageType = 'mysql';
    this.contentSeedInfo = null;
    this.schemaUpgradeInfo = null;
    if (typeof config === 'string') {
      const poolConfig = poolConfigFromUri(config);
      this.database = poolConfig.database;
      this.contentSeedEnabled = defaultSeedContent;
      this.pool = mysql.createPool(poolConfig);
    } else if (config.uri) {
      const poolConfig = poolConfigFromUri(config.uri);
      this.database = config.database || poolConfig.database;
      this.contentSeedEnabled =
        config.seedContent !== undefined ? Boolean(config.seedContent) : defaultSeedContent;
      const {
        uri: _ignoredUri,
        seedContent: _ignoredSeedContent,
        ...rest
      } = config;
      this.pool = mysql.createPool({
        ...poolConfig,
        ...rest,
        database: this.database,
        waitForConnections: true,
        connectionLimit: Number(config.connectionLimit || 10),
        charset: config.charset || 'utf8mb4',
      });
    } else {
      this.database = config.database || 'linguapulse';
      this.contentSeedEnabled =
        config.seedContent !== undefined ? Boolean(config.seedContent) : defaultSeedContent;
      this.pool = mysql.createPool({
        host: config.host || '127.0.0.1',
        port: Number(config.port || 3306),
        user: config.user || 'root',
        password: config.password ?? '',
        database: this.database,
        waitForConnections: true,
        connectionLimit: Number(config.connectionLimit || 10),
        charset: 'utf8mb4',
      });
    }
  }

  async init() {
    try {
      this.schemaUpgradeInfo = await this.runSchemaMigrations();
    } catch (err) {
      const dbHint =
        err?.code === 'ER_BAD_DB_ERROR'
          ? ` Database "${this.database}" does not exist; create it first (CREATE DATABASE \`${this.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci).`
          : '';
      const wrapped = new Error(
        `MySQL schema initialization failed: ${err?.message || err}.${dbHint}`,
      );
      wrapped.cause = err;
      throw wrapped;
    }
    if (this.contentSeedEnabled) {
      try {
        this.contentSeedInfo = await this.ensureContentSeeded();
      } catch (err) {
        const wrapped = new Error(
          `MySQL picture-book seed failed: ${err?.message || err}`,
        );
        wrapped.cause = err;
        throw wrapped;
      }
    }
    // Admin word-list extensions are merged synchronously while building the
    // catalogue, so they are loaded into memory once here and kept in sync by
    // every write below.
    await this.loadWordListExtensions();
    return this.contentSeedInfo;
  }

  /**
   * Runs every pending architecture migration while holding a MySQL advisory
   * lock, then returns the version transition and the fresh schema status.
   * All migrations are idempotent so retrying after a failed upgrade is safe.
   */
  async runSchemaMigrations() {
    const lockName = `lp_schema_${this.database}`.slice(0, 64);
    const connection = await this.pool.getConnection();
    let hasLock = false;
    try {
      const [lockRows] = await connection.query(
        'SELECT GET_LOCK(?, ?) AS acquired',
        [lockName, 10],
      );
      hasLock = Number(lockRows?.[0]?.acquired) === 1;
      if (!hasLock) {
        const lockError = new Error(
          '架构升级正在由其他进程执行，请稍后重试',
        );
        lockError.statusCode = 409;
        throw lockError;
      }
      await this.ensureSchemaMigrationsTable(connection);
      const [rows] = await connection.query(
        'SELECT version, id, title, applied_at, duration_ms FROM schema_migrations ORDER BY version ASC',
      );
      const appliedVersions = new Set(
        rows.map((row) => Number(row.version) || 0),
      );
      const fromVersion = rows.reduce(
        (max, row) => Math.max(max, Number(row.version) || 0),
        0,
      );
      const applied = [];
      for (const migration of SCHEMA_MIGRATIONS) {
        if (appliedVersions.has(migration.version)) continue;
        const startedAt = Date.now();
        await this.applySchemaMigration(connection, migration.version);
        const durationMs = Math.max(0, Date.now() - startedAt);
        const appliedAt = new Date().toISOString();
        await connection.query(
          `INSERT INTO schema_migrations (version, id, title, applied_at, duration_ms)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             id = VALUES(id),
             title = VALUES(title),
             applied_at = VALUES(applied_at),
             duration_ms = VALUES(duration_ms)`,
          [
            migration.version,
            migration.id,
            migration.title,
            appliedAt,
            durationMs,
          ],
        );
        applied.push({ ...migration, appliedAt, durationMs });
        appliedVersions.add(migration.version);
      }
      const [statusRows] = await connection.query(
        'SELECT version, id, title, applied_at, duration_ms FROM schema_migrations ORDER BY version ASC',
      );
      const schema = this.buildSchemaStatus(statusRows);
      return {
        fromVersion,
        toVersion: schema.currentVersion,
        latestVersion: SCHEMA_VERSION,
        applied,
        upToDate: schema.upToDate,
        schema,
      };
    } finally {
      if (hasLock) {
        try {
          await connection.query('SELECT RELEASE_LOCK(?)', [lockName]);
        } catch (error) {
          console.error(
            '[mysql] Failed to release schema migration lock:',
            error?.message || error,
          );
        }
      }
      connection.release();
    }
  }

  /**
   * Administrator-triggered schema upgrade. Runs the same idempotent migration
   * pipeline used at startup and returns what was applied during this call.
   */
  async upgradeSchema() {
    const result = await this.runSchemaMigrations();
    this.schemaUpgradeInfo = result;
    return result;
  }

  /**
   * Reports the stored architecture version and any pending migrations. A
   * missing `schema_migrations` table is treated as version 0 so the admin
   * console can still show what an upgrade would do.
   */
  async getSchemaStatus() {
    let rows = [];
    try {
      [rows] = await this.pool.query(
        'SELECT version, id, title, applied_at, duration_ms FROM schema_migrations ORDER BY version ASC',
      );
    } catch (err) {
      if (err?.code !== 'ER_NO_SUCH_TABLE') throw err;
    }
    return this.buildSchemaStatus(rows);
  }

  /** Builds the public schema status payload from `schema_migrations` rows. */
  buildSchemaStatus(rows = []) {
    const normalizedRows = Array.isArray(rows) ? rows : [];
    const byVersion = new Map(
      normalizedRows.map((row) => [Number(row.version) || 0, row]),
    );
    const currentVersion = normalizedRows.reduce(
      (max, row) => Math.max(max, Number(row.version) || 0),
      0,
    );
    const knownVersions = new Set(
      SCHEMA_MIGRATIONS.map((migration) => migration.version),
    );
    const applied = [];
    for (const migration of SCHEMA_MIGRATIONS) {
      const row = byVersion.get(migration.version);
      if (!row) continue;
      applied.push({
        version: migration.version,
        id: migration.id,
        title: migration.title,
        description: migration.description,
        appliedAt: row.applied_at || null,
        durationMs: Number(row.duration_ms) || 0,
      });
    }
    for (const row of normalizedRows) {
      const version = Number(row.version) || 0;
      if (knownVersions.has(version)) continue;
      applied.push({
        version,
        id: row.id || `migration_${version}`,
        title: row.title || `未知迁移 v${version}`,
        description: '该迁移版本高于当前程序内置的迁移清单。',
        appliedAt: row.applied_at || null,
        durationMs: Number(row.duration_ms) || 0,
      });
    }
    applied.sort((left, right) => left.version - right.version);
    const pending = SCHEMA_MIGRATIONS.filter(
      (migration) => !byVersion.has(migration.version),
    ).map((migration) => ({ ...migration }));
    return {
      storageType: 'mysql',
      currentVersion,
      latestVersion: SCHEMA_VERSION,
      upToDate: pending.length === 0 && currentVersion >= SCHEMA_VERSION,
      aheadOfApp: currentVersion > SCHEMA_VERSION,
      pending,
      applied,
    };
  }

  /** Ensures the migration ledger exists before reading or writing versions. */
  async ensureSchemaMigrationsTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        version       INT          NOT NULL PRIMARY KEY,
        id            VARCHAR(64)  NOT NULL,
        title         VARCHAR(128) NOT NULL DEFAULT '',
        applied_at    VARCHAR(32)  NOT NULL,
        duration_ms   INT          NOT NULL DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /** Dispatches a single versioned migration. Must stay idempotent. */
  async applySchemaMigration(executor, version) {
    switch (version) {
      case 1: {
        const schemaSql = fs.readFileSync(
          new URL('../sql/schema.sql', import.meta.url),
          'utf8',
        );
        for (const sql of splitSqlStatements(schemaSql)) {
          await executor.query(sql);
        }
        return;
      }
      case 2:
        await this.ensureTokenExpiryColumn(executor);
        return;
      case 3:
        await this.ensureUserStatusColumn(executor);
        await this.ensureAdminAuditTable(executor);
        return;
      case 4:
        await this.ensureContentSeedColumns(executor);
        return;
      case 5:
        await this.ensureAuthLogsTable(executor);
        return;
      case 6:
        await this.ensureAnnouncementsTable(executor);
        return;
      case 7:
        await this.ensureLearningEventsTable(executor);
        return;
      case 8:
        await this.ensureUserPlanColumn(executor);
        return;
      case 9:
        await this.ensureDonationsTable(executor);
        return;
      case 10:
        await this.ensureUserWordbooksTable(executor);
        return;
      case 11:
        await this.ensureUserVoiceColumns(executor);
        return;
      case 12:
        await this.ensureWordListExtensionTables(executor);
        return;
      default:
        throw new Error(`未知的架构迁移版本：v${version}`);
    }
  }

  /**
   * `CREATE TABLE IF NOT EXISTS` never adds columns to an existing table, so
   * databases created before token expiry support need an in-place migration.
   */
  async ensureTokenExpiryColumn(executor = this.pool) {
    const [columns] = await executor.query(
      "SHOW COLUMNS FROM users LIKE 'token_expires_at'",
    );
    if (columns.length > 0) return;
    await executor.query(
      'ALTER TABLE users ADD COLUMN token_expires_at VARCHAR(32) NULL AFTER tokens',
    );
  }

  async ensureUserVoiceColumns(executor = this.pool) {
    const cols = [
      ['preferred_voice', 'daily_goal_xp'],
      ['preferred_reading_voice', 'preferred_voice'],
      ['preferred_dialogue_voice', 'preferred_reading_voice'],
      ['preferred_chinese_voice', 'preferred_dialogue_voice'],
    ];
    for (const [col, afterCol] of cols) {
      const [existing] = await executor.query(
        'SHOW COLUMNS FROM users LIKE ?',
        [col],
      );
      if (existing.length === 0) {
        await executor.query(
          `ALTER TABLE users ADD COLUMN ${col} VARCHAR(64) NOT NULL DEFAULT '' AFTER ${afterCol}`,
        );
      }
    }
  }

  /**
   * Adds the account status column for databases created before the
   * administrator console could disable accounts.
   */
  async ensureUserStatusColumn(executor = this.pool) {
    const [columns] = await executor.query(
      "SHOW COLUMNS FROM users LIKE 'status'",
    );
    if (columns.length > 0) return;
    await executor.query(
      "ALTER TABLE users ADD COLUMN status VARCHAR(16) NOT NULL DEFAULT 'active' AFTER role",
    );
  }

  /**
   * Adds the subscription plan column for databases created before paid
   * cloud speech assessment routing (free vs pro) existed.
   */
  async ensureUserPlanColumn(executor = this.pool) {
    const [columns] = await executor.query(
      "SHOW COLUMNS FROM users LIKE 'plan'",
    );
    if (columns.length > 0) return;
    await executor.query(
      "ALTER TABLE users ADD COLUMN plan VARCHAR(16) NOT NULL DEFAULT 'free' AFTER status",
    );
  }

  /**
   * Creates the administrator audit table for databases created before the
   * admin console existed. Mirrors the definition in `sql/schema.sql`.
   */
  async ensureAdminAuditTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id              VARCHAR(64)  PRIMARY KEY,
        actor_id        VARCHAR(64)  NULL,
        actor_username  VARCHAR(64)  NOT NULL DEFAULT '',
        actor_name      VARCHAR(128) NOT NULL DEFAULT '',
        action          VARCHAR(64)  NOT NULL,
        target_type     VARCHAR(32)  NOT NULL DEFAULT '',
        target_id       VARCHAR(128) NOT NULL DEFAULT '',
        detail          VARCHAR(512) NOT NULL DEFAULT '',
        created_at      VARCHAR(32)  NOT NULL,
        INDEX idx_audit_created (created_at),
        INDEX idx_audit_action (action)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /**
   * Adds the content-pack version columns to `content_seed_state` for
   * databases created before content pack v1.0 was recorded.
   */
  async ensureContentSeedColumns(executor = this.pool) {
    const [versionColumns] = await executor.query(
      "SHOW COLUMNS FROM content_seed_state LIKE 'content_version'",
    );
    if (versionColumns.length === 0) {
      await executor.query(
        "ALTER TABLE content_seed_state ADD COLUMN content_version VARCHAR(32) NOT NULL DEFAULT '' AFTER seed_hash",
      );
    }
    const [fingerprintColumns] = await executor.query(
      "SHOW COLUMNS FROM content_seed_state LIKE 'content_fingerprint'",
    );
    if (fingerprintColumns.length === 0) {
      await executor.query(
        'ALTER TABLE content_seed_state ADD COLUMN content_fingerprint CHAR(64) NULL AFTER content_version',
      );
    }
  }

  /** Creates the authentication event log table (v5). */
  async ensureAuthLogsTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS auth_logs (
        id          VARCHAR(64)  PRIMARY KEY,
        user_id     VARCHAR(64)  NULL,
        username    VARCHAR(64)  NOT NULL DEFAULT '',
        event       VARCHAR(32)  NOT NULL,
        status      VARCHAR(16)  NOT NULL DEFAULT '',
        ip          VARCHAR(64)  NOT NULL DEFAULT '',
        user_agent  VARCHAR(256) NOT NULL DEFAULT '',
        detail      VARCHAR(256) NOT NULL DEFAULT '',
        created_at  VARCHAR(32)  NOT NULL,
        INDEX idx_auth_logs_created (created_at),
        INDEX idx_auth_logs_event (event),
        INDEX idx_auth_logs_username (username)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /** Creates the site announcements table (v6). */
  async ensureAnnouncementsTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS announcements (
        id            VARCHAR(64)   PRIMARY KEY,
        title         VARCHAR(160)  NOT NULL,
        content       TEXT          NOT NULL,
        type          VARCHAR(16)   NOT NULL DEFAULT 'info',
        pinned        TINYINT(1)    NOT NULL DEFAULT 0,
        published     TINYINT(1)    NOT NULL DEFAULT 0,
        created_by    VARCHAR(64)   NULL,
        updated_by    VARCHAR(64)   NULL,
        created_at    VARCHAR(32)   NOT NULL,
        updated_at    VARCHAR(32)   NOT NULL,
        published_at  VARCHAR(32)   NULL,
        INDEX idx_announcements_pub (published, pinned, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /** Creates the donation records table (v9). */
  async ensureDonationsTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS donations (
        id            VARCHAR(64)   PRIMARY KEY,
        amount_cents  INT           NOT NULL,
        nickname      VARCHAR(64)   NOT NULL DEFAULT '',
        message       VARCHAR(200)  NOT NULL DEFAULT '',
        status        VARCHAR(16)   NOT NULL DEFAULT 'pending',
        source        VARCHAR(16)   NOT NULL DEFAULT 'portal',
        note          VARCHAR(200)  NOT NULL DEFAULT '',
        created_by    VARCHAR(64)   NULL,
        created_at    VARCHAR(32)   NOT NULL,
        updated_at    VARCHAR(32)   NOT NULL,
        confirmed_at  VARCHAR(32)   NULL,
        INDEX idx_donations_status (status, confirmed_at),
        INDEX idx_donations_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /** Creates the per-user mistake wordbook table (v10). */
  async ensureUserWordbooksTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS user_wordbooks (
        user_id     VARCHAR(64) PRIMARY KEY,
        payload     JSON        NOT NULL,
        updated_at  VARCHAR(32) NOT NULL,
        CONSTRAINT fk_wordbooks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /** Creates the admin word-list extension tables (v12). */
  async ensureWordListExtensionTables(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS custom_word_lists (
        id           VARCHAR(64)  PRIMARY KEY,
        title        VARCHAR(120) NOT NULL,
        subtitle     VARCHAR(400) NOT NULL DEFAULT '',
        stage        VARCHAR(64)  NOT NULL,
        stage_label  VARCHAR(40)  NOT NULL DEFAULT '',
        target_words INT          NOT NULL DEFAULT 0,
        sort_order   INT          NOT NULL DEFAULT 100,
        created_at   VARCHAR(32)  NOT NULL,
        updated_at   VARCHAR(32)  NOT NULL,
        updated_by   VARCHAR(64)  NOT NULL DEFAULT ''
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
    await executor.query(
      `CREATE TABLE IF NOT EXISTS word_list_overrides (
        list_id     VARCHAR(64)  NOT NULL,
        word_key    VARCHAR(120) NOT NULL,
        word        VARCHAR(120) NOT NULL,
        payload     JSON         NOT NULL,
        created_at  VARCHAR(32)  NOT NULL,
        updated_at  VARCHAR(32)  NOT NULL,
        updated_by  VARCHAR(64)  NOT NULL DEFAULT '',
        PRIMARY KEY (list_id, word_key),
        INDEX idx_wlo_updated (updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /** Creates the learner behaviour event table (v7). */
  async ensureLearningEventsTable(executor = this.pool) {
    await executor.query(
      `CREATE TABLE IF NOT EXISTS learning_events (
        id              VARCHAR(64)  PRIMARY KEY,
        user_id         VARCHAR(64)  NOT NULL,
        client_event_id VARCHAR(128) NOT NULL,
        kind            VARCHAR(32)  NOT NULL,
        content_id      VARCHAR(160) NOT NULL DEFAULT '',
        title           VARCHAR(255) NOT NULL DEFAULT '',
        detail          VARCHAR(512) NOT NULL DEFAULT '',
        score           DOUBLE       NULL,
        local_date      VARCHAR(16)  NULL,
        created_at      VARCHAR(32)  NOT NULL,
        INDEX idx_learning_events_user (user_id),
        INDEX idx_learning_events_created (created_at),
        INDEX idx_learning_events_kind (kind),
        UNIQUE KEY uq_learning_event_client (user_id, client_event_id),
        CONSTRAINT fk_learning_events_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    );
  }

  /**
   * Imports the active bundled story seed (`seeds/<version>/stories.json`)
   * into MySQL the first time the database is initialized. Existing databases
   * are never overwritten so administrator corrections survive restarts and
   * upgrades.
   */
  async ensureContentSeeded() {
    const manifest = getContentManifest();
    const bundledVersion = CONTENT_VERSION;
    const bundledFingerprint = manifest.hashes.content;
    const [storyCountRows] = await this.pool.query(
      'SELECT COUNT(*) AS count FROM stories',
    );
    const existingStories = Number(storyCountRows[0]?.count || 0);
    const [stateRows] = await this.pool.query(
      "SELECT seed_hash, content_version, content_fingerprint FROM content_seed_state WHERE id = 'stories' LIMIT 1",
    );
    const stateRow = stateRows[0] || null;
    const storedHash = stateRow?.seed_hash || null;
    const storedVersion = stateRow?.content_version || null;
    const storedFingerprint = stateRow?.content_fingerprint || null;

    let bundledHash;
    try {
      bundledHash = storySeedDigest();
    } catch (error) {
      if (existingStories === 0) {
        throw new Error(`无法读取内置绘本种子：${error?.message || error}`);
      }
      return {
        seeded: false,
        stories: existingStories,
        sentences: await this.countStorySentences(),
        seedHash: storedHash,
        bundledHash: null,
        contentVersion: storedVersion,
        bundledContentVersion: bundledVersion,
        contentFingerprint: storedFingerprint,
      };
    }

    if (existingStories > 0) {
      const sentences = await this.countStorySentences();
      const hashMatches = Boolean(storedHash) && storedHash === bundledHash;
      const needsBackfill = hashMatches && (!storedVersion || !storedFingerprint);
      if (needsBackfill) {
        const now = new Date().toISOString();
        await this.pool.query(
          `INSERT INTO content_seed_state
           (id, seed_hash, content_version, content_fingerprint, item_count, sentence_count, imported_at)
           VALUES ('stories', ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             seed_hash = VALUES(seed_hash),
             content_version = VALUES(content_version),
             content_fingerprint = VALUES(content_fingerprint),
             item_count = VALUES(item_count),
             sentence_count = VALUES(sentence_count)`,
          [bundledHash, bundledVersion, bundledFingerprint, existingStories, sentences, now],
        );
      }
      if (storedHash && !hashMatches) {
        console.warn(
          `[mysql] Bundled stories.json (${bundledHash.slice(0, 12)}) differs from the imported seed ` +
          `(${storedHash.slice(0, 12)}); existing database content is preserved. ` +
          `Database content version: ${storedVersion || '未知'}, bundled content version: ${bundledVersion}. ` +
          'Run `npm run import-stories` after reviewing the change.',
        );
      } else if (storedVersion && storedVersion !== bundledVersion) {
        console.warn(
          `[mysql] Database content version (${storedVersion}) differs from the bundled content version ` +
          `(${bundledVersion}); existing database content is preserved. ` +
          'Run `npm run import-stories` after reviewing the change.',
        );
      } else if (!storedHash) {
        console.warn(
          "[mysql] content_seed_state has no 'stories' row for an existing library; " +
          `recording bundled content version ${bundledVersion} is skipped to avoid overwriting metadata. ` +
          'Run `npm run import-stories` to refresh the seed state.',
        );
      }
      return {
        seeded: false,
        stories: existingStories,
        sentences,
        seedHash: storedHash,
        bundledHash,
        contentVersion: needsBackfill ? bundledVersion : storedVersion,
        bundledContentVersion: bundledVersion,
        contentFingerprint: needsBackfill ? bundledFingerprint : storedFingerprint,
      };
    }

    const stories = loadStorySeed();
    const result = await this.writeStoriesToDatabase(stories, {
      mode: 'replace',
      bundledHash,
      contentVersion: bundledVersion,
      contentFingerprint: bundledFingerprint,
    });
    return {
      seeded: true,
      stories: result.totalStories,
      sentences: result.totalSentences,
      seedHash: result.seedHash,
      bundledHash,
      contentVersion: result.contentVersion,
      bundledContentVersion: bundledVersion,
      contentFingerprint: result.contentFingerprint,
    };
  }

  async countStorySentences() {
    const [rows] = await this.pool.query(
      'SELECT COUNT(*) AS count FROM story_sentences',
    );
    return Number(rows[0]?.count || 0);
  }

  /**
   * Imports bundled stories into MySQL.
   * - `missing` (default): inserts stories absent from the database only.
   * - `replace`: deletes all stories/sentences and re-imports the bundled set.
   */
  async importStoriesFromSeed({ mode = 'missing' } = {}) {
    if (mode !== 'missing' && mode !== 'replace') {
      throw new Error(`Unsupported story import mode: ${mode}`);
    }
    const stories = loadStorySeed();
    const manifest = getContentManifest();
    return this.writeStoriesToDatabase(stories, {
      mode,
      bundledHash: storySeedDigest(),
      contentVersion: CONTENT_VERSION,
      contentFingerprint: manifest.hashes.content,
    });
  }

  async writeStoriesToDatabase(
    stories,
    {
      mode = 'missing',
      bundledHash,
      contentVersion = CONTENT_VERSION,
      contentFingerprint = null,
    } = {},
  ) {
    if (!Array.isArray(stories) || stories.length === 0) {
      throw new Error('Cannot import an empty story seed');
    }
    const now = new Date().toISOString();
    const records = stories.map((story, index) => buildStoryDbRecord(story, index, now));
    const connection = await this.pool.getConnection();
    let insertedStories = 0;
    let insertedSentences = 0;
    let skippedStories = 0;
    let totalStories = 0;
    let totalSentences = 0;
    try {
      await connection.beginTransaction();
      let toInsert = records;
      if (mode === 'replace') {
        await connection.query('DELETE FROM stories');
      } else {
        const [existingRows] = await connection.query('SELECT id FROM stories');
        const existingIds = new Set(existingRows.map((row) => row.id));
        toInsert = records.filter((record) => !existingIds.has(record.id));
        skippedStories = records.length - toInsert.length;
      }
      await insertStoryRecords(connection, toInsert);
      insertedStories = toInsert.length;
      insertedSentences = toInsert.reduce((sum, record) => sum + record.sentences.length, 0);

      const [storyCountRows] = await connection.query('SELECT COUNT(*) AS count FROM stories');
      const [sentenceCountRows] = await connection.query('SELECT COUNT(*) AS count FROM story_sentences');
      totalStories = Number(storyCountRows[0]?.count || 0);
      totalSentences = Number(sentenceCountRows[0]?.count || 0);
      await connection.query(
        `INSERT INTO content_seed_state
         (id, seed_hash, content_version, content_fingerprint, item_count, sentence_count, imported_at)
         VALUES ('stories', ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           seed_hash = VALUES(seed_hash),
           content_version = VALUES(content_version),
           content_fingerprint = VALUES(content_fingerprint),
           item_count = VALUES(item_count),
           sentence_count = VALUES(sentence_count),
           imported_at = VALUES(imported_at)`,
        [
          bundledHash,
          contentVersion || '',
          contentFingerprint,
          totalStories,
          totalSentences,
          now,
        ],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback().catch((rollbackError) => {
        console.error('[mysql] Story seed rollback failed:', rollbackError?.message || rollbackError);
      });
      throw error;
    } finally {
      connection.release();
    }
    return {
      mode,
      insertedStories,
      insertedSentences,
      skippedStories,
      totalStories,
      totalSentences,
      seedHash: bundledHash,
      contentVersion: contentVersion || '',
      contentFingerprint,
    };
  }

  async close() {
    await this.pool.end();
  }

  async findUserByUsername(username) {
    const lower = String(username || '').trim().toLowerCase();
    const [rows] = await this.pool.query(
      'SELECT * FROM users WHERE username_lower = ? LIMIT 1',
      [lower],
    );
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async findUserByToken(token) {
    if (!token) return null;
    const hashed = hashSessionToken(token);
    const [rows] = await this.pool.query(
      `SELECT * FROM users
       WHERE token = ? OR token = ?
          OR JSON_CONTAINS(tokens, JSON_QUOTE(?))
          OR JSON_CONTAINS(tokens, JSON_QUOTE(?))
       LIMIT 1`,
      [hashed, token, hashed, token],
    );
    if (!rows[0]) return null;
    const user = mapUserRow(rows[0]);
    // Legacy plaintext sessions are replaced by their digest on first use.
    await this._upgradeLegacyToken(user, token);
    if (isTokenExpired(user.tokenExpiresAt)) return null;
    if ((user.status || 'active') === 'disabled') return null;
    return user;
  }

  /**
   * Rewrites any legacy plaintext session matching [token] to its digest.
   * Only the presented token is upgraded; other legacy sessions keep working
   * until they authenticate again.
   */
  async _upgradeLegacyToken(user, token) {
    const hashed = hashSessionToken(token);
    let changed = false;
    let primary = user.token;
    if (user.token && !isHashedSessionToken(user.token) && user.token === token) {
      primary = hashed;
      changed = true;
    }
    let tokens = Array.isArray(user.tokens) ? user.tokens : [];
    if (tokens.some((entry) => sessionTokenMatches(entry, token) && entry !== hashed)) {
      const next = [];
      for (const entry of tokens) {
        const replacement = sessionTokenMatches(entry, token) ? hashed : entry;
        if (replacement !== entry) changed = true;
        if (!next.includes(replacement)) next.push(replacement);
      }
      tokens = next;
    }
    if (!changed) return false;
    await this.pool.query(
      'UPDATE users SET token = ?, tokens = ? WHERE id = ?',
      [primary, JSON.stringify(tokens), user.id],
    );
    user.token = primary;
    user.tokens = tokens;
    return true;
  }

  async findUserById(userId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [userId],
    );
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async createUser({ username, password, displayName = '', email = '', role = 'user' }) {
    const cleanName = String(username || '').trim();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const rawToken = newSessionToken();
    const token = hashSessionToken(rawToken);
    const now = new Date().toISOString();
    const tokenExpiresAt = tokenExpiryFromNow();
    const user = {
      id: `usr_${crypto.randomUUID()}`,
      username: cleanName,
      usernameLower: cleanName.toLowerCase(),
      passwordSalt: salt,
      passwordHash: hash,
      token,
      tokens: [token],
      tokenExpiresAt,
      role,
      status: 'active',
      plan: 'free',
      displayName: String(displayName || '').trim() || cleanName,
      email: String(email || '').trim(),
      avatarColor: pickAvatarColor(cleanName),
      targetLevel: 'B1',
      dailyGoalXp: 50,
      createdAt: now,
      lastLoginAt: null,
    };
    await this.pool.query(
      `INSERT INTO users
       (id, username, username_lower, password_salt, password_hash, token, tokens, token_expires_at, role, status, plan,
        display_name, email, avatar_color, target_level, daily_goal_xp, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id, user.username, user.usernameLower, user.passwordSalt, user.passwordHash,
        user.token, JSON.stringify(user.tokens), user.tokenExpiresAt, user.role, user.status, user.plan,
        user.displayName, user.email, user.avatarColor, user.targetLevel, user.dailyGoalXp,
        user.createdAt, user.lastLoginAt,
      ],
    );
    // Return the raw token once; the row above stores only its digest.
    return { ...user, token: rawToken };
  }

  publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      email: user.email || '',
      avatarColor: user.avatarColor || '#2563eb',
      role: user.role || 'user',
      status: user.status || 'active',
      plan: user.plan || 'free',
      targetLevel: user.targetLevel || 'B1',
      dailyGoalXp: user.dailyGoalXp ?? 50,
      preferredVoice: user.preferredVoice || '',
      preferredReadingVoice: user.preferredReadingVoice || '',
      preferredDialogueVoice: user.preferredDialogueVoice || '',
      preferredChineseVoice: user.preferredChineseVoice || '',
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt || null,
    };
  }

  async updateProfile(userId, patch = {}) {
    const user = await this.findUserById(userId);
    if (!user) return null;
    if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
      user.displayName = patch.displayName.trim().slice(0, 40);
    }
    if (typeof patch.email === 'string') user.email = patch.email.trim().slice(0, 120);
    if (typeof patch.avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.avatarColor)) {
      user.avatarColor = patch.avatarColor;
    }
    if (typeof patch.targetLevel === 'string' && ['A2', 'B1', 'B2', 'C1'].includes(patch.targetLevel)) {
      user.targetLevel = patch.targetLevel;
    }
    if (patch.dailyGoalXp !== undefined) {
      const goal = Number(patch.dailyGoalXp);
      if (Number.isFinite(goal)) user.dailyGoalXp = Math.min(500, Math.max(10, Math.round(goal)));
    }
    for (const field of [
      'preferredVoice',
      'preferredReadingVoice',
      'preferredDialogueVoice',
      'preferredChineseVoice',
    ]) {
      if (typeof patch[field] === 'string') {
        const voice = patch[field].trim();
        if (voice === '' || /^[A-Za-z0-9-]{1,64}$/.test(voice)) {
          user[field] = voice;
        }
      }
    }
    const updatedAt = new Date().toISOString();
    await this.pool.query(
      `UPDATE users SET display_name = ?, email = ?, avatar_color = ?,
       target_level = ?, daily_goal_xp = ?,
       preferred_voice = ?, preferred_reading_voice = ?,
       preferred_dialogue_voice = ?, preferred_chinese_voice = ?,
       updated_at = ? WHERE id = ?`,
      [
        user.displayName,
        user.email,
        user.avatarColor,
        user.targetLevel,
        user.dailyGoalXp,
        user.preferredVoice || '',
        user.preferredReadingVoice || '',
        user.preferredDialogueVoice || '',
        user.preferredChineseVoice || '',
        updatedAt,
        userId,
      ],
    );
    return this.publicUser(user);
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await this.findUserById(userId);
    if (!user) return { ok: false, error: '用户不存在' };
    if (!this.verifyPassword(user, currentPassword)) {
      return { ok: false, error: '当前密码不正确' };
    }
    const policy = validatePassword(newPassword);
    if (!policy.ok) {
      return { ok: false, error: `新${policy.error}` };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
    const rawToken = newSessionToken();
    const token = hashSessionToken(rawToken);
    const tokenExpiresAt = tokenExpiryFromNow();
    await this.pool.query(
      'UPDATE users SET password_salt = ?, password_hash = ?, token = ?, tokens = ?, token_expires_at = ? WHERE id = ?',
      [salt, hash, token, JSON.stringify([token]), tokenExpiresAt, userId],
    );
    return { ok: true, token: rawToken, expiresAt: tokenExpiresAt };
  }

  async listUsers() {
    const [rows] = await this.pool.query(
      `SELECT u.*,
        (SELECT COUNT(*) FROM attempts a WHERE a.user_id = u.id) AS attempt_count,
        (SELECT COUNT(*) FROM custom_lessons c WHERE c.user_id = u.id) AS lesson_count,
        (SELECT MAX(a.created_at) FROM attempts a WHERE a.user_id = u.id) AS last_active_at
       FROM users u ORDER BY u.created_at DESC`,
    );
    return rows.map((r) => ({
      ...this.publicUser(mapUserRow(r)),
      attempts: Number(r.attempt_count || 0),
      customLessons: Number(r.lesson_count || 0),
      lastActiveAt: r.last_active_at || null,
    }));
  }

  /** Builds the shared WHERE clause for admin user listing and export. */
  _adminUserWhere({ q = '', role = '', status = '', plan = '' } = {}) {
    const clauses = [];
    const params = [];
    const needle = String(q || '').trim().toLowerCase();
    if (needle) {
      const like = `%${escapeLikePattern(needle)}%`;
      clauses.push(
        "(LOWER(u.username) LIKE ? ESCAPE '\\\\' OR LOWER(u.display_name) LIKE ? ESCAPE '\\\\' OR LOWER(u.email) LIKE ? ESCAPE '\\\\')",
      );
      params.push(like, like, like);
    }
    const roleFilter = String(role || '').trim().toLowerCase();
    if (roleFilter) {
      clauses.push('u.role = ?');
      params.push(roleFilter);
    }
    const statusFilter = String(status || '').trim().toLowerCase();
    if (statusFilter) {
      clauses.push("COALESCE(u.status, 'active') = ?");
      params.push(statusFilter);
    }
    const planFilter = String(plan || '').trim().toLowerCase();
    if (planFilter) {
      clauses.push("COALESCE(u.plan, 'free') = ?");
      params.push(planFilter);
    }
    return {
      where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
      params,
    };
  }

  /** Filtered, paginated user list for the administrator console. */
  async queryAdminUsers({ q = '', role = '', status = '', plan = '', sort = 'createdAt', limit = 20, offset = 0 } = {}) {
    const { where, params } = this._adminUserWhere({ q, role, status, plan });
    const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    const orderBy = adminUserOrderBy(sort);
    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM users u ${where}`,
      params,
    );
    const total = Number(countRows[0]?.count || 0);
    const [rows] = await this.pool.query(
      `SELECT u.*,
        (SELECT COUNT(*) FROM attempts a WHERE a.user_id = u.id) AS attempt_count,
        (SELECT COUNT(*) FROM custom_lessons c WHERE c.user_id = u.id) AS lesson_count,
        (SELECT MAX(a.created_at) FROM attempts a WHERE a.user_id = u.id) AS last_active_at
       FROM users u ${where}
       ORDER BY ${orderBy}
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    return {
      total,
      limit: safeLimit,
      offset: safeOffset,
      items: rows.map((r) => ({
        ...this.publicUser(mapUserRow(r)),
        attempts: Number(r.attempt_count || 0),
        customLessons: Number(r.lesson_count || 0),
        lastActiveAt: r.last_active_at || null,
      })),
    };
  }

  /** Returns all users matching the filters in one page for CSV export. */
  async listAdminUsers(filters = {}) {
    const { where, params } = this._adminUserWhere(filters);
    const [rows] = await this.pool.query(
      `SELECT u.*,
        (SELECT COUNT(*) FROM attempts a WHERE a.user_id = u.id) AS attempt_count,
        (SELECT COUNT(*) FROM custom_lessons c WHERE c.user_id = u.id) AS lesson_count,
        (SELECT MAX(a.created_at) FROM attempts a WHERE a.user_id = u.id) AS last_active_at
       FROM users u ${where}
       ORDER BY u.created_at DESC
       LIMIT 5000`,
      params,
    );
    return rows.map((r) => ({
      ...this.publicUser(mapUserRow(r)),
      attempts: Number(r.attempt_count || 0),
      customLessons: Number(r.lesson_count || 0),
      lastActiveAt: r.last_active_at || null,
    }));
  }

  /** Counts users matching the admin filters (export truncation hint). */
  async countAdminUsers(filters = {}) {
    const { where, params } = this._adminUserWhere(filters);
    const [[row]] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM users u ${where}`,
      params,
    );
    return Number(row?.count || 0);
  }

  /**
   * Applies an administrator update (profile fields, role, account status).
   * Disabling an account revokes every active session immediately.
   */
  async adminUpdateUser(userId, patch = {}) {
    const user = await this.findUserById(userId);
    if (!user) return null;
    const normalized = normalizeAdminUserPatch(patch);
    const next = normalized.ok ? normalized.patch : {};
    for (const key of ['displayName', 'email', 'avatarColor', 'targetLevel', 'dailyGoalXp', 'role', 'status', 'plan']) {
      if (next[key] !== undefined) user[key] = next[key];
    }
    if (next.status === 'disabled') {
      user.token = null;
      user.tokens = [];
      user.tokenExpiresAt = null;
    }
    const updatedAt = new Date().toISOString();
    await this.pool.query(
      `UPDATE users SET display_name = ?, email = ?, avatar_color = ?, target_level = ?,
       daily_goal_xp = ?, role = ?, status = ?, plan = ?, token = ?, tokens = ?, token_expires_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        user.displayName, user.email, user.avatarColor, user.targetLevel, user.dailyGoalXp,
        user.role, user.status || 'active', user.plan || 'free', user.token, JSON.stringify(user.tokens || []),
        user.tokenExpiresAt, updatedAt, userId,
      ],
    );
    return this.publicUser(user);
  }

  /** Sets a temporary password chosen by an administrator and revokes sessions. */
  async resetUserPasswordByAdmin(userId, newPassword) {
    const user = await this.findUserById(userId);
    if (!user) return { ok: false, error: '用户不存在' };
    const policy = validatePassword(newPassword);
    if (!policy.ok) return { ok: false, error: policy.error };
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
    const updatedAt = new Date().toISOString();
    await this.pool.query(
      `UPDATE users SET password_salt = ?, password_hash = ?, token = NULL, tokens = ?, token_expires_at = NULL, updated_at = ?
       WHERE id = ?`,
      [salt, hash, JSON.stringify([]), updatedAt, userId],
    );
    return { ok: true };
  }

  async addAuditLog({ actorId = null, actorUsername = '', actorName = '', action = 'unknown', targetType = '', targetId = '', detail = '' } = {}) {
    const log = {
      id: `aud_${crypto.randomUUID()}`,
      actorId,
      actorUsername: String(actorUsername || ''),
      actorName: String(actorName || ''),
      action: String(action || 'unknown'),
      targetType: String(targetType || ''),
      targetId: String(targetId || ''),
      detail: normalizeAuditDetail(detail),
      createdAt: new Date().toISOString(),
    };
    await this.pool.query(
      `INSERT INTO admin_audit_logs
       (id, actor_id, actor_username, actor_name, action, target_type, target_id, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id, log.actorId, log.actorUsername, log.actorName, log.action,
        log.targetType, log.targetId, log.detail, log.createdAt,
      ],
    );
    return log;
  }

  async listAuditLogs({ limit = 20, offset = 0, action = '', q = '', maxLimit = 100 } = {}) {
    const clauses = [];
    const params = [];
    const actionFilter = String(action || '').trim();
    if (actionFilter) {
      clauses.push('action = ?');
      params.push(actionFilter);
    }
    const needle = String(q || '').trim().toLowerCase();
    if (needle) {
      const like = `%${escapeLikePattern(needle)}%`;
      clauses.push(
        `(LOWER(actor_username) LIKE ? ESCAPE '\\\\' OR LOWER(actor_name) LIKE ? ESCAPE '\\\\' OR LOWER(action) LIKE ? ESCAPE '\\\\' OR LOWER(target_type) LIKE ? ESCAPE '\\\\' OR LOWER(target_id) LIKE ? ESCAPE '\\\\' OR LOWER(detail) LIKE ? ESCAPE '\\\\')`,
      );
      params.push(like, like, like, like, like, like);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const cap = Math.min(5000, Math.max(1, Math.trunc(Number(maxLimit)) || 100));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM admin_audit_logs ${where}`,
      params,
    );
    const [rows] = await this.pool.query(
      `SELECT * FROM admin_audit_logs ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    return {
      total: Number(countRows[0]?.count || 0),
      limit: safeLimit,
      offset: safeOffset,
      items: rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id || null,
        actorUsername: r.actor_username || '',
        actorName: r.actor_name || '',
        action: r.action,
        targetType: r.target_type || '',
        targetId: r.target_id || '',
        detail: r.detail || '',
        createdAt: r.created_at,
      })),
    };
  }

  /* ---------- Authentication event logs (login / registration) ---------- */

  async addAuthLog({
    userId = null,
    username = '',
    event = 'login',
    status = 'success',
    ip = '',
    userAgent = '',
    detail = '',
  } = {}) {
    const log = {
      id: `auth_${crypto.randomUUID()}`,
      userId: userId || null,
      username: String(username || '').slice(0, 64),
      event: String(event || 'login').slice(0, 32),
      status: String(status || 'success').slice(0, 16),
      ip: String(ip || '').slice(0, 64),
      userAgent: String(userAgent || '').slice(0, 256),
      detail: String(detail || '').slice(0, 256),
      createdAt: new Date().toISOString(),
    };
    await this.pool.query(
      `INSERT INTO auth_logs
       (id, user_id, username, event, status, ip, user_agent, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id, log.userId, log.username, log.event, log.status,
        log.ip, log.userAgent, log.detail, log.createdAt,
      ],
    );
    return log;
  }

  async listAuthLogs({ q = '', event = '', status = '', userId = null, limit = 20, offset = 0, maxLimit = 100 } = {}) {
    const clauses = [];
    const params = [];
    const needle = String(q || '').trim().toLowerCase();
    if (needle) {
      const like = `%${escapeLikePattern(needle)}%`;
      clauses.push(
        `(LOWER(username) LIKE ? ESCAPE '\\\\' OR LOWER(ip) LIKE ? ESCAPE '\\\\' OR LOWER(detail) LIKE ? ESCAPE '\\\\' OR LOWER(user_agent) LIKE ? ESCAPE '\\\\')`,
      );
      params.push(like, like, like, like);
    }
    const eventFilter = String(event || '').trim();
    if (eventFilter) {
      clauses.push('event = ?');
      params.push(eventFilter);
    }
    const statusFilter = String(status || '').trim();
    if (statusFilter) {
      clauses.push('status = ?');
      params.push(statusFilter);
    }
    if (userId) {
      clauses.push('user_id = ?');
      params.push(userId);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const cap = Math.min(5000, Math.max(1, Math.trunc(Number(maxLimit)) || 100));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM auth_logs ${where}`,
      params,
    );
    const [rows] = await this.pool.query(
      `SELECT * FROM auth_logs ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    return {
      total: Number(countRows[0]?.count || 0),
      limit: safeLimit,
      offset: safeOffset,
      items: rows.map(mapAuthLogRow),
    };
  }

  /**
   * Per-user security overview (profile page): success/failure counts, failed
   * attempts in the last 24h (brute-force signal) and the distinct IPs that
   * produced failed attempts (most recent first). Mirrors the JSON store.
   */
  async getUserSecurityStats(userId, { windowHours = 24, maxIps = 8 } = {}) {
    try {
      const hours = Number.isFinite(Number(windowHours)) && Number(windowHours) > 0 ? Number(windowHours) : 24;
      const cutoffIso = new Date(Date.now() - hours * 3600 * 1000).toISOString();
      const [[stats]] = await this.pool.query(
        `SELECT COUNT(*) AS total,
          SUM(event = 'login' AND status = 'success') AS login_success,
          SUM(event = 'login' AND status <> 'success') AS login_failed,
          SUM(event = 'register' AND status <> 'success') AS register_failed,
          SUM(event IN ('login','register') AND status <> 'success'
              AND created_at >= ?) AS last24_failed
         FROM auth_logs WHERE user_id = ?`,
        [cutoffIso, userId],
      );
      const [ipRows] = await this.pool.query(
        `SELECT ip, MAX(created_at) AS last_at, COUNT(*) AS count
         FROM auth_logs
         WHERE user_id = ? AND event IN ('login','register') AND status <> 'success'
           AND ip IS NOT NULL AND ip <> ''
         GROUP BY ip ORDER BY last_at DESC LIMIT ${Number(maxIps) || 8}`,
        [userId],
      );
      const [[last]] = await this.pool.query(
        `SELECT
          (SELECT created_at FROM auth_logs WHERE user_id = ? AND event = 'login' AND status = 'success' ORDER BY created_at DESC LIMIT 1) AS last_success_at,
          (SELECT created_at FROM auth_logs WHERE user_id = ? AND event IN ('login','register') AND status <> 'success' ORDER BY created_at DESC LIMIT 1) AS last_failed_at`,
        [userId, userId],
      );
      return {
        total: Number(stats?.total || 0),
        loginSuccess: Number(stats?.login_success || 0),
        loginFailed: Number(stats?.login_failed || 0),
        registerFailed: Number(stats?.register_failed || 0),
        last24hFailed: Number(stats?.last24_failed || 0),
        lastSuccessAt: last?.last_success_at || null,
        lastFailedAt: last?.last_failed_at || null,
        failedIps: ipRows.map((row) => ({
          ip: row.ip,
          lastAt: row.last_at,
          count: Number(row.count || 0),
        })),
      };
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') {
        return {
          total: 0,
          loginSuccess: 0,
          loginFailed: 0,
          registerFailed: 0,
          last24hFailed: 0,
          lastSuccessAt: null,
          lastFailedAt: null,
          failedIps: [],
        };
      }
      throw error;
    }
  }

  async getAuthLogStats() {
    try {
      const [[row]] = await this.pool.query(
        `SELECT COUNT(*) AS total,
          SUM(event = 'login' AND status = 'success') AS login_success,
          SUM(event = 'login' AND status <> 'success') AS login_failed,
          SUM(event = 'register' AND status = 'success') AS register_success,
          SUM(event = 'register' AND status <> 'success') AS register_failed
         FROM auth_logs`,
      );
      return {
        total: Number(row?.total || 0),
        loginSuccess: Number(row?.login_success || 0),
        loginFailed: Number(row?.login_failed || 0),
        registerSuccess: Number(row?.register_success || 0),
        registerFailed: Number(row?.register_failed || 0),
      };
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') {
        return {
          total: 0,
          loginSuccess: 0,
          loginFailed: 0,
          registerSuccess: 0,
          registerFailed: 0,
        };
      }
      throw error;
    }
  }

  /* ---------- Site announcements ---------- */

  async listAnnouncements({
    q = '',
    status = '',
    publishedOnly = false,
    limit = 20,
    offset = 0,
    maxLimit = 100,
  } = {}) {
    const clauses = [];
    const params = [];
    if (publishedOnly) clauses.push('published = 1');
    const statusFilter = String(status || '').trim().toLowerCase();
    if (statusFilter === 'published') clauses.push('published = 1');
    if (statusFilter === 'draft') clauses.push('published = 0');
    const needle = String(q || '').trim().toLowerCase();
    if (needle) {
      const like = `%${escapeLikePattern(needle)}%`;
      clauses.push(
        `(LOWER(title) LIKE ? ESCAPE '\\\\' OR LOWER(content) LIKE ? ESCAPE '\\\\')`,
      );
      params.push(like, like);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const cap = Math.min(5000, Math.max(1, Math.trunc(Number(maxLimit)) || 100));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM announcements ${where}`,
      params,
    );
    const [rows] = await this.pool.query(
      `SELECT * FROM announcements ${where}
       ORDER BY pinned DESC, COALESCE(published_at, created_at) DESC, id DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    return {
      total: Number(countRows[0]?.count || 0),
      limit: safeLimit,
      offset: safeOffset,
      items: rows.map(mapAnnouncementRow),
    };
  }

  /** Counts all and published announcements in one query (0 if pending). */
  async getAnnouncementCounts() {
    try {
      const [[row]] = await this.pool.query(
        'SELECT COUNT(*) AS total, COALESCE(SUM(published = 1), 0) AS published FROM announcements',
      );
      return {
        total: Number(row?.total || 0),
        published: Number(row?.published || 0),
      };
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') return { total: 0, published: 0 };
      throw error;
    }
  }

  async getAnnouncement(id) {
    const [rows] = await this.pool.query(
      'SELECT * FROM announcements WHERE id = ? LIMIT 1',
      [id],
    );
    return rows[0] ? mapAnnouncementRow(rows[0]) : null;
  }

  async createAnnouncement(data = {}, actorId = null) {
    const now = new Date().toISOString();
    const published = Boolean(data.published);
    const id = `ann_${crypto.randomUUID()}`;
    const type = ['info', 'tip', 'warn'].includes(data.type) ? data.type : 'info';
    await this.pool.query(
      `INSERT INTO announcements
       (id, title, content, type, pinned, published, created_by, updated_by, created_at, updated_at, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(data.title || '').trim(),
        String(data.content || '').trim(),
        type,
        Boolean(data.pinned) ? 1 : 0,
        published ? 1 : 0,
        actorId || null,
        actorId || null,
        now,
        now,
        published ? now : null,
      ],
    );
    return this.getAnnouncement(id);
  }

  async updateAnnouncement(id, patch = {}, actorId = null) {
    const existing = await this.getAnnouncement(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const next = { ...existing };
    for (const key of ['title', 'content', 'type']) {
      if (patch[key] !== undefined) next[key] = String(patch[key]);
    }
    if (patch.pinned !== undefined) next.pinned = Boolean(patch.pinned);
    if (patch.published !== undefined) {
      const published = Boolean(patch.published);
      if (published && !existing.published) next.publishedAt = now;
      if (!published) next.publishedAt = null;
      next.published = published;
    }
    next.updatedBy = actorId || existing.updatedBy || null;
    await this.pool.query(
      `UPDATE announcements
       SET title = ?, content = ?, type = ?, pinned = ?, published = ?,
           updated_by = ?, updated_at = ?, published_at = ?
       WHERE id = ?`,
      [
        next.title, next.content, next.type, next.pinned ? 1 : 0,
        next.published ? 1 : 0, next.updatedBy, now, next.publishedAt || null, id,
      ],
    );
    return this.getAnnouncement(id);
  }

  async deleteAnnouncement(id) {
    const [res] = await this.pool.query('DELETE FROM announcements WHERE id = ?', [id]);
    return res.affectedRows > 0;
  }

  /* ---------- Donation records ---------- */

  async listDonations({
    q = '',
    status = '',
    confirmedOnly = false,
    limit = 20,
    offset = 0,
    maxLimit = 200,
  } = {}) {
    const clauses = [];
    const params = [];
    if (confirmedOnly) clauses.push("status = 'confirmed'");
    const statusFilter = String(status || '').trim().toLowerCase();
    if (statusFilter) {
      clauses.push('status = ?');
      params.push(statusFilter);
    }
    const needle = String(q || '').trim().toLowerCase();
    if (needle) {
      const like = `%${escapeLikePattern(needle)}%`;
      clauses.push(
        `(LOWER(nickname) LIKE ? ESCAPE '\\\\' OR LOWER(message) LIKE ? ESCAPE '\\\\' OR LOWER(id) LIKE ? ESCAPE '\\\\')`,
      );
      params.push(like, like, like);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const cap = Math.min(2000, Math.max(1, Math.trunc(Number(maxLimit)) || 200));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM donations ${where}`,
      params,
    );
    const [rows] = await this.pool.query(
      `SELECT * FROM donations ${where}
       ORDER BY COALESCE(confirmed_at, created_at) DESC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    return {
      total: Number(countRows[0]?.count || 0),
      limit: safeLimit,
      offset: safeOffset,
      items: rows.map(mapDonationRow),
    };
  }

  /** Aggregates confirmed totals and the pending queue size in one query. */
  async getDonationStats() {
    try {
      const [[row]] = await this.pool.query(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN status = 'confirmed' THEN amount_cents ELSE 0 END), 0) AS confirmed_cents,
                COALESCE(SUM(status = 'confirmed'), 0) AS supporters,
                COALESCE(SUM(status = 'pending'), 0) AS pending
         FROM donations`,
      );
      return {
        total: Number(row?.total || 0),
        confirmedCents: Number(row?.confirmed_cents || 0),
        supporters: Number(row?.supporters || 0),
        pending: Number(row?.pending || 0),
      };
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') {
        return { total: 0, confirmedCents: 0, supporters: 0, pending: 0 };
      }
      throw error;
    }
  }

  async getDonation(id) {
    const [rows] = await this.pool.query(
      'SELECT * FROM donations WHERE id = ? LIMIT 1',
      [id],
    );
    return rows[0] ? mapDonationRow(rows[0]) : null;
  }

  async createDonation(data = {}, actorId = null) {
    const now = new Date().toISOString();
    const status = ['pending', 'confirmed', 'rejected'].includes(data.status)
      ? data.status
      : 'pending';
    const id = `don_${crypto.randomUUID()}`;
    await this.pool.query(
      `INSERT INTO donations
       (id, amount_cents, nickname, message, status, source, note, created_by, created_at, updated_at, confirmed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        Math.max(1, Math.trunc(Number(data.amountCents) || 0)) || 1,
        String(data.nickname || '').trim(),
        String(data.message || '').trim(),
        status,
        data.source === 'admin' ? 'admin' : 'portal',
        String(data.note || '').trim(),
        actorId || null,
        now,
        now,
        status === 'confirmed' ? now : null,
      ],
    );
    return this.getDonation(id);
  }

  async updateDonation(id, patch = {}, actorId = null) {
    const existing = await this.getDonation(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const next = { ...existing };
    if (patch.status !== undefined && ['pending', 'confirmed', 'rejected'].includes(patch.status)) {
      if (patch.status === 'confirmed' && existing.status !== 'confirmed') {
        next.confirmedAt = now;
      }
      if (patch.status !== 'confirmed') next.confirmedAt = null;
      next.status = patch.status;
    }
    if (patch.amountCents !== undefined) {
      next.amountCents = Math.max(1, Math.trunc(Number(patch.amountCents) || existing.amountCents));
    }
    for (const key of ['nickname', 'message', 'note']) {
      if (patch[key] !== undefined) next[key] = String(patch[key]).trim();
    }
    if (actorId) next.createdBy = actorId;
    next.updatedAt = now;
    await this.pool.query(
      `UPDATE donations
       SET amount_cents = ?, nickname = ?, message = ?, status = ?, note = ?,
           created_by = ?, updated_at = ?, confirmed_at = ?
       WHERE id = ?`,
      [
        next.amountCents, next.nickname, next.message, next.status, next.note,
        next.createdBy, next.updatedAt, next.confirmedAt || null, id,
      ],
    );
    return this.getDonation(id);
  }

  async deleteDonation(id) {
    const [res] = await this.pool.query('DELETE FROM donations WHERE id = ?', [id]);
    return res.affectedRows > 0;
  }

  /* ---------- Site policy & dashboard trends ---------- */

  async getSitePolicy() {
    const settings = await this.getSiteSettings();
    return sitePolicyFromStored(settings && settings.policy);
  }

  async saveSitePolicy(patch = {}) {
    const settings = (await this.getSiteSettings()) || {};
    const next = { ...sitePolicyFromStored(settings.policy), ...patch };
    await this.saveSiteSettings({ policy: next });
    return sitePolicyFromStored(next);
  }

  async getAdminTrends({ days = 7, now = new Date() } = {}) {
    const dayKeys = recentDayKeys(days, now);
    const indexes = new Map(dayKeys.map((key, index) => [key, index]));
    const zeros = () => dayKeys.map(() => 0);
    const trends = {
      days: dayKeys,
      registrations: zeros(),
      logins: zeros(),
      loginFailures: zeros(),
      attempts: zeros(),
    };
    const since = `${dayKeys[0]}T00:00:00.000Z`;
    const fill = (rows, bucket, field = 'c') => {
      for (const row of rows) {
        const index = indexes.get(String(row.d || '').slice(0, 10));
        if (index !== undefined) bucket[index] = Number(row[field] || 0);
      }
    };
    const [userRows] = await this.pool.query(
      'SELECT LEFT(created_at, 10) AS d, COUNT(*) AS c FROM users WHERE created_at >= ? GROUP BY d',
      [since],
    );
    const [attemptRows] = await this.pool.query(
      'SELECT LEFT(created_at, 10) AS d, COUNT(*) AS c FROM attempts WHERE created_at >= ? GROUP BY d',
      [since],
    );
    const [authRows] = await this.pool.query(
      `SELECT LEFT(created_at, 10) AS d,
         SUM(event = 'login' AND status = 'success') AS logins,
         SUM(event = 'login' AND status <> 'success') AS login_failures
       FROM auth_logs WHERE created_at >= ? GROUP BY d`,
      [since],
    );
    fill(userRows, trends.registrations);
    fill(attemptRows, trends.attempts);
    fill(authRows, trends.logins, 'logins');
    fill(authRows, trends.loginFailures, 'login_failures');
    return trends;
  }

  async getAdminSystemStats() {
    // All independent counts are issued concurrently to keep the overview
    // latency at one round trip instead of six sequential ones.
    const [
      [userRows],
      [attemptRows],
      [lessonRows],
      [auditRows],
      authLogs,
      announcements,
      storySummary,
      sentenceCount,
    ] = await Promise.all([
      this.pool.query(
        "SELECT COUNT(*) AS total, SUM(role = 'admin') AS admins, SUM(COALESCE(status, 'active') = 'disabled') AS disabled FROM users",
      ),
      this.pool.query('SELECT COUNT(*) AS count FROM attempts'),
      this.pool.query('SELECT COUNT(*) AS count FROM custom_lessons'),
      this.pool.query('SELECT COUNT(*) AS count FROM admin_audit_logs'),
      this.safeCountTable('auth_logs'),
      this.safeCountTable('announcements'),
      this.getStorySummary(),
      this.countStorySentences(),
    ]);
    const userRow = userRows[0];
    const attemptRow = attemptRows[0];
    const lessonRow = lessonRows[0];
    const auditRow = auditRows[0];
    const stories = { ...storySummary, sentences: sentenceCount };
    const total = Number(userRow?.total || 0);
    const disabled = Number(userRow?.disabled || 0);
    return {
      users: {
        total,
        admins: Number(userRow?.admins || 0),
        disabled,
        active: Math.max(0, total - disabled),
      },
      attempts: Number(attemptRow?.count || 0),
      customLessons: Number(lessonRow?.count || 0),
      stories,
      auditLogs: Number(auditRow?.count || 0),
      authLogs,
      announcements,
    };
  }

  /** Counts rows in an optional table, tolerating pending schema migrations. */
  async safeCountTable(tableName) {
    try {
      const [[row]] = await this.pool.query(`SELECT COUNT(*) AS count FROM \`${tableName}\``);
      return Number(row?.count || 0);
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') return 0;
      throw error;
    }
  }

  async getContentStatus() {
    const summary = await this.getStorySummary();
    summary.sentences = await this.countStorySentences();
    return {
      storageType: 'mysql',
      editable: true,
      reason: '',
      summary,
      seedInfo: this.contentSeedInfo || null,
    };
  }

  async deleteUser(userId) {
    const [res] = await this.pool.query('DELETE FROM users WHERE id = ?', [userId]);
    return res.affectedRows > 0;
  }

  /** Returns lightweight user records for the given ids (bulk operations). */
  async getUsersByIds(ids = []) {
    const list = normalizeBulkIdList(ids);
    if (list.length === 0) return [];
    const placeholders = list.map(() => '?').join(', ');
    const [rows] = await this.pool.query(
      `SELECT id, username, role, status, plan FROM users WHERE id IN (${placeholders})`,
      list,
    );
    return rows.map((row) => ({
      id: row.id,
      username: row.username || '',
      role: row.role || 'user',
      status: row.status || 'active',
      plan: row.plan || 'free',
    }));
  }

  /**
   * Applies one account status to many users in a single atomic UPDATE.
   * Disabling revokes every active session, mirroring adminUpdateUser().
   */
  async bulkUpdateUserStatus(ids = [], status = 'active') {
    const list = normalizeBulkIdList(ids);
    if (list.length === 0) return 0;
    const placeholders = list.map(() => '?').join(', ');
    const nextStatus = status === 'disabled' ? 'disabled' : 'active';
    const updatedAt = new Date().toISOString();
    if (nextStatus === 'disabled') {
      const [res] = await this.pool.query(
        `UPDATE users
         SET status = ?, token = NULL, tokens = ?, token_expires_at = NULL, updated_at = ?
         WHERE COALESCE(status, 'active') <> ? AND id IN (${placeholders})`,
        [nextStatus, JSON.stringify([]), updatedAt, nextStatus, ...list],
      );
      return Number(res.affectedRows || 0);
    }
    const [res] = await this.pool.query(
      `UPDATE users
       SET status = ?, updated_at = ?
       WHERE COALESCE(status, 'active') <> ? AND id IN (${placeholders})`,
      [nextStatus, updatedAt, nextStatus, ...list],
    );
    return Number(res.affectedRows || 0);
  }

  /**
   * Deletes many users in one atomic statement; the schema's ON DELETE CASCADE
   * foreign keys remove their attempts, progress, settings and lessons.
   */
  async bulkDeleteUsers(ids = []) {
    const list = normalizeBulkIdList(ids);
    if (list.length === 0) return 0;
    const placeholders = list.map(() => '?').join(', ');
    const [res] = await this.pool.query(
      `DELETE FROM users WHERE id IN (${placeholders})`,
      list,
    );
    return Number(res.affectedRows || 0);
  }

  async updateLastLogin(userId) {
    await this.pool.query('UPDATE users SET last_login_at = ? WHERE id = ?', [
      new Date().toISOString(),
      userId,
    ]);
  }

  verifyPassword(user, password) {
    const derived = crypto.scryptSync(password, user.passwordSalt, 64);
    const stored = Buffer.from(user.passwordHash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  async withTransaction(fn) {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await fn(connection);
      await connection.commit();
      return result;
    } catch (err) {
      await connection.rollback().catch(() => {});
      throw err;
    } finally {
      connection.release();
    }
  }

  async rotateToken(userId) {
    return this.withTransaction(async (conn) => {
      const [rows] = await conn.query(
        'SELECT token, tokens, token_expires_at FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
        [userId],
      );
      if (!rows[0]) return null;
      const row = rows[0];
      const existingTokens = parseJson(row.tokens, []);
      const rawToken = newSessionToken();
      const storedToken = hashSessionToken(rawToken);
      // Expired sessions are dropped instead of being revived by a new login.
      const list =
        !isTokenExpired(row.token_expires_at) && Array.isArray(existingTokens)
          ? [...existingTokens]
          : [];
      list.push(storedToken);
      const nextTokens = list.slice(-5);
      const tokenExpiresAt = tokenExpiryFromNow();
      await conn.query(
        'UPDATE users SET token = ?, tokens = ?, token_expires_at = ? WHERE id = ?',
        [storedToken, JSON.stringify(nextTokens), tokenExpiresAt, userId],
      );
      return rawToken;
    });
  }

  /**
   * Revokes one session token (sign-out). Removes it from the JSON token list
   * and, when it is the primary column value, promotes another live session
   * (or clears the column) so the logged-out token no longer authenticates.
   *
   * @param {string} userId
   * @param {string} token
   * @returns {Promise<boolean>}
   */
  async revokeToken(userId, token) {
    if (!userId || !token) return false;
    return this.withTransaction(async (conn) => {
      const [rows] = await conn.query(
        'SELECT token, tokens FROM users WHERE id = ? LIMIT 1 FOR UPDATE',
        [userId],
      );
      if (!rows[0]) return false;
      const row = rows[0];
      const currentTokens = parseJson(row.tokens, []);
      const list = Array.isArray(currentTokens) ? currentTokens : [];
      const nextTokens = list.filter(
        (entry) => !sessionTokenMatches(entry, token),
      );
      const hadPrimary = sessionTokenMatches(row.token, token);
      if (nextTokens.length === list.length && !hadPrimary) return false;
      const nextPrimary = hadPrimary
        ? (nextTokens.length ? nextTokens[nextTokens.length - 1] : null)
        : row.token;
      await conn.query(
        'UPDATE users SET token = ?, tokens = ? WHERE id = ?',
        [nextPrimary, JSON.stringify(nextTokens), userId],
      );
      return true;
    });
  }

  async addAttempts(userId, incomingAttempts) {
    let accepted = 0;
    for (const item of incomingAttempts) {
      const att = {
        id: `att_${crypto.randomUUID()}`,
        userId,
        clientAttemptId: item.clientAttemptId || null,
        sentenceId: String(item.sentenceId || 'unknown'),
        mode: item.mode === 'dictation' ? 'dictation' : 'pronunciation',
        difficulty: String(item.difficulty || 'B1').toUpperCase(),
        overallScore: Number(item.overallScore ?? 0),
        accuracyScore: Number(item.accuracyScore ?? item.overallScore ?? 0),
        fluencyScore: Number(item.fluencyScore ?? item.overallScore ?? 0),
        completenessScore: Number(item.completenessScore ?? item.overallScore ?? 0),
        prosodyScore: Number(item.prosodyScore ?? item.overallScore ?? 0),
        weakPhonemes: Array.isArray(item.weakPhonemes) ? item.weakPhonemes.map(String) : [],
        localDate: /^\d{4}-\d{2}-\d{2}$/.test(String(item.localDate || '')) ? String(item.localDate) : null,
        recognizedText: String(item.recognizedText || ''),
        referenceText: String(item.referenceText || ''),
        latencyMs: Number(item.latencyMs ?? 0),
        createdAt: item.createdAt || new Date().toISOString(),
      };
      // Plain INSERT + ER_DUP_ENTRY handling keeps idempotency on
      // (id) and (user_id, client_attempt_id) while letting malformed or
      // oversized rows fail loudly (INSERT IGNORE would swallow them).
      try {
        await this.pool.query(
          `INSERT INTO attempts
           (id, user_id, client_attempt_id, sentence_id, mode, difficulty,
            overall_score, accuracy_score, fluency_score, completeness_score, prosody_score,
            weak_phonemes, local_date, recognized_text, reference_text, latency_ms, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            att.id, att.userId, att.clientAttemptId, att.sentenceId, att.mode, att.difficulty,
            att.overallScore, att.accuracyScore, att.fluencyScore, att.completenessScore, att.prosodyScore,
            JSON.stringify(att.weakPhonemes), att.localDate, att.recognizedText, att.referenceText,
            att.latencyMs, att.createdAt,
          ],
        );
        accepted += 1;
      } catch (err) {
        if (err?.code !== 'ER_DUP_ENTRY') throw err;
      }
    }
    return accepted;
  }

  async getUserAttempts(userId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM attempts WHERE user_id = ? ORDER BY created_at ASC',
      [userId],
    );
    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      clientAttemptId: r.client_attempt_id,
      sentenceId: r.sentence_id,
      mode: r.mode,
      difficulty: r.difficulty,
      overallScore: Number(r.overall_score),
      accuracyScore: Number(r.accuracy_score),
      fluencyScore: Number(r.fluency_score),
      completenessScore: Number(r.completeness_score),
      prosodyScore: Number(r.prosody_score),
      weakPhonemes: parseJson(r.weak_phonemes, []),
      localDate: r.local_date,
      recognizedText: r.recognized_text,
      referenceText: r.reference_text,
      latencyMs: Number(r.latency_ms),
      createdAt: r.created_at,
    }));
  }

  /** Persists non-assessment learner events (story reading, vocabulary drills). */
  async addLearningEvents(userId, incomingEvents) {
    const normalized = normalizeLearningEventBatch(incomingEvents);
    if (!normalized.ok) return 0;
    let accepted = 0;
    const createdAt = new Date().toISOString();
    for (const item of normalized.events) {
      const id = `lrn_${crypto.randomUUID()}`;
      try {
        await this.pool.query(
          `INSERT INTO learning_events
           (id, user_id, client_event_id, kind, content_id, title, detail, score, local_date, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            userId,
            item.clientEventId,
            item.kind,
            item.contentId,
            item.title,
            item.detail,
            item.score,
            item.localDate,
            createdAt,
          ],
        );
        accepted += 1;
      } catch (err) {
        if (err?.code !== 'ER_DUP_ENTRY') throw err;
      }
    }
    return accepted;
  }

  async getLearningEvents(userId, { since = null } = {}) {
    const params = [userId];
    let where = 'WHERE user_id = ?';
    if (since) {
      where += ' AND created_at >= ?';
      params.push(String(since));
    }
    try {
      const [rows] = await this.pool.query(
        `SELECT * FROM learning_events ${where} ORDER BY created_at ASC`,
        params,
      );
      return rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        clientEventId: r.client_event_id,
        kind: r.kind,
        contentId: r.content_id,
        title: r.title,
        detail: r.detail,
        score: r.score === null || r.score === undefined ? null : Number(r.score),
        localDate: r.local_date,
        createdAt: r.created_at,
      }));
    } catch (err) {
      if (err?.code === 'ER_NO_SUCH_TABLE') return [];
      throw err;
    }
  }

  /**
   * Returns raw attempts + events for analytics. A null `userId` loads every
   * learner (administrator tracking console); JSON mode mirrors this shape.
   */
  async getTrackingData({ userId = null, since = null } = {}) {
    const clauses = [];
    const params = [];
    if (userId) {
      clauses.push('user_id = ?');
      params.push(userId);
    }
    if (since) {
      clauses.push('created_at >= ?');
      params.push(String(since));
    }
    const where = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';
    const [attemptRows] = await this.pool.query(
      `SELECT * FROM attempts${where} ORDER BY created_at ASC`,
      params,
    );
    const attempts = attemptRows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      clientAttemptId: r.client_attempt_id,
      sentenceId: r.sentence_id,
      mode: r.mode,
      difficulty: r.difficulty,
      overallScore: Number(r.overall_score),
      accuracyScore: Number(r.accuracy_score),
      fluencyScore: Number(r.fluency_score),
      completenessScore: Number(r.completeness_score),
      prosodyScore: Number(r.prosody_score),
      weakPhonemes: parseJson(r.weak_phonemes, []),
      localDate: r.local_date,
      recognizedText: r.recognized_text,
      referenceText: r.reference_text,
      latencyMs: Number(r.latency_ms),
      createdAt: r.created_at,
    }));
    const eventClauses = [];
    const eventParams = [];
    if (userId) {
      eventClauses.push('user_id = ?');
      eventParams.push(userId);
    }
    if (since) {
      eventClauses.push('created_at >= ?');
      eventParams.push(String(since));
    }
    const eventWhere = eventClauses.length ? ` WHERE ${eventClauses.join(' AND ')}` : '';
    let events = [];
    try {
      const [eventRows] = await this.pool.query(
        `SELECT * FROM learning_events${eventWhere} ORDER BY created_at ASC`,
        eventParams,
      );
      events = eventRows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        clientEventId: r.client_event_id,
        kind: r.kind,
        contentId: r.content_id,
        title: r.title,
        detail: r.detail,
        score: r.score === null || r.score === undefined ? null : Number(r.score),
        localDate: r.local_date,
        createdAt: r.created_at,
      }));
    } catch (err) {
      if (err?.code !== 'ER_NO_SUCH_TABLE') throw err;
    }
    return { attempts, events };
  }

  async saveProgress(userId, progress) {
    if (!progress || typeof progress !== 'object') {
      return this.getProgress(userId);
    }
    const now = new Date().toISOString();
    const doc = { ...progress, updatedAt: now, syncedAt: now };
    await this.pool.query(
      `INSERT INTO user_progress (user_id, payload, updated_at) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)`,
      [userId, JSON.stringify(doc), now],
    );
    return doc;
  }

  async getProgress(userId) {
    const [rows] = await this.pool.query(
      'SELECT payload FROM user_progress WHERE user_id = ? LIMIT 1',
      [userId],
    );
    return rows[0] ? parseJson(rows[0].payload, null) : null;
  }

  async upsertSettings(userId, settings, clientUpdatedAt) {
    if (!settings || typeof settings !== 'object') {
      return this.getSettings(userId);
    }
    const incomingAt = normalizeTimestamp(clientUpdatedAt);
    return this.withTransaction(async (conn) => {
      const [rows] = await conn.query(
        'SELECT payload FROM user_settings WHERE user_id = ? LIMIT 1 FOR UPDATE',
        [userId],
      );
      const existing = rows[0] ? parseJson(rows[0].payload, null) : null;
      const existingAt = existing ? normalizeTimestamp(existing.updatedAt) : 0;
      if (existing && existingAt > incomingAt) return existing;
      const updatedAt = new Date(incomingAt || Date.now()).toISOString();
      // Per-top-level-key merge — see store.js upsertSettings: sections absent
      // from the incoming payload (e.g. reviewState on configuration-only
      // pushes) must survive instead of being wiped by the replace.
      const doc = {
        ...existing,
        ...settings,
        updatedAt,
        syncedAt: new Date().toISOString(),
      };
      await conn.query(
        `INSERT INTO user_settings (user_id, payload, updated_at) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)`,
        [userId, JSON.stringify(doc), updatedAt],
      );
      return doc;
    });
  }

  async getSettings(userId) {
    const [rows] = await this.pool.query(
      'SELECT payload FROM user_settings WHERE user_id = ? LIMIT 1',
      [userId],
    );
    return rows[0] ? parseJson(rows[0].payload, null) : null;
  }

  /* ---------- Mistake wordbook (per-user merged cloud copy) ---------- */

  async getWordbook(userId) {
    const [rows] = await this.pool.query(
      'SELECT payload FROM user_wordbooks WHERE user_id = ? LIMIT 1',
      [userId],
    );
    return rows[0] ? parseJson(rows[0].payload, null) : null;
  }

  /**
   * Merges the incoming portal wordbook into the stored copy (see wordbook.js)
   * and persists the merged document. Mirrors store.js saveWordbook.
   */
  async saveWordbook(userId, incomingWords) {
    return this.withTransaction(async (conn) => {
      const [rows] = await conn.query(
        'SELECT payload FROM user_wordbooks WHERE user_id = ? LIMIT 1 FOR UPDATE',
        [userId],
      );
      const existing = rows[0] ? parseJson(rows[0].payload, null) : null;
      const words = mergeWordbookEntries(existing ? existing.words : [], incomingWords);
      const doc = { words, updatedAt: new Date().toISOString() };
      await conn.query(
        `INSERT INTO user_wordbooks (user_id, payload, updated_at) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)`,
        [userId, JSON.stringify(doc), doc.updatedAt],
      );
      return doc;
    });
  }

  /* ---------- Admin word-list extensions (custom lists + entry overrides) ---------- */

  /**
   * Loads every extension into memory. `word_lists.js` merges them while
   * building the catalogue and has no async entry point, so the snapshot is
   * kept here and refreshed by every write below.
   */
  async loadWordListExtensions() {
    const [listRows] = await this.pool.query(
      `SELECT id, title, subtitle, stage, stage_label, target_words, sort_order,
              created_at, updated_at, updated_by
         FROM custom_word_lists
        ORDER BY sort_order ASC, id ASC`,
    );
    const [overrideRows] = await this.pool.query(
      `SELECT list_id, word_key, word, payload, created_at, updated_at, updated_by
         FROM word_list_overrides
        ORDER BY updated_at DESC`,
    );
    this._wordListExtensions = {
      customLists: listRows.map((row) => ({
        id: row.id,
        title: row.title,
        subtitle: row.subtitle || '',
        stage: row.stage,
        stageLabel: row.stage_label || '',
        targetWords: Number(row.target_words) || 0,
        sortOrder: Number(row.sort_order) || 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        updatedBy: row.updated_by || '',
      })),
      overrides: overrideRows.map((row) => ({
        listId: row.list_id,
        wordKey: row.word_key,
        word: row.word,
        payload: parseJson(row.payload, {}) || {},
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        updatedBy: row.updated_by || '',
      })),
    };
    return this._wordListExtensions;
  }

  /** Synchronous snapshot consumed by `word_lists.js`. */
  getCachedWordListExtensions() {
    const cache = this._wordListExtensions;
    if (!cache) return { customLists: [], overrides: [] };
    return {
      customLists: cache.customLists,
      overrides: cache.overrides.map((item) => ({
        listId: item.listId,
        word: item.word,
        payload: item.payload,
      })),
    };
  }

  listCustomWordLists() {
    const cache = this._wordListExtensions;
    return (cache ? cache.customLists : []).map((item) => ({ ...item }));
  }

  getCustomWordList(id) {
    const key = String(id || '').trim();
    const cache = this._wordListExtensions;
    const found = cache ? cache.customLists.find((item) => item.id === key) : null;
    return found ? { ...found } : null;
  }

  async saveCustomWordList(meta, actor = '') {
    const now = new Date().toISOString();
    const existing = this.getCustomWordList(meta.id);
    const createdAt = existing ? existing.createdAt : now;
    await this.pool.query(
      `INSERT INTO custom_word_lists
         (id, title, subtitle, stage, stage_label, target_words, sort_order, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title), subtitle = VALUES(subtitle), stage = VALUES(stage),
         stage_label = VALUES(stage_label), target_words = VALUES(target_words),
         sort_order = VALUES(sort_order), updated_at = VALUES(updated_at),
         updated_by = VALUES(updated_by)`,
      [
        meta.id,
        meta.title,
        meta.subtitle || '',
        meta.stage,
        meta.stageLabel || meta.title,
        Number(meta.targetWords) || 0,
        Number(meta.sortOrder) || 0,
        createdAt,
        now,
        String(actor || ''),
      ],
    );
    await this.loadWordListExtensions();
    return this.getCustomWordList(meta.id);
  }

  async deleteCustomWordList(id) {
    const key = String(id || '').trim();
    const [listResult] = await this.pool.query(
      'DELETE FROM custom_word_lists WHERE id = ?',
      [key],
    );
    const [overrideResult] = await this.pool.query(
      'DELETE FROM word_list_overrides WHERE list_id = ?',
      [key],
    );
    await this.loadWordListExtensions();
    return {
      removed: Number(listResult.affectedRows) > 0,
      removedOverrides: Number(overrideResult.affectedRows) || 0,
    };
  }

  async listWordListOverrides({ listId = '', q = '', limit = 50, offset = 0 } = {}) {
    const where = [];
    const params = [];
    if (listId) {
      where.push('list_id = ?');
      params.push(listId);
    }
    if (q) {
      where.push('LOWER(word) LIKE ?');
      params.push(`%${String(q).trim().toLowerCase()}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS total FROM word_list_overrides ${whereSql}`,
      params,
    );
    const [rows] = await this.pool.query(
      `SELECT list_id, word_key, word, payload, created_at, updated_at, updated_by
         FROM word_list_overrides ${whereSql}
        ORDER BY updated_at DESC
        LIMIT ? OFFSET ?`,
      [...params, Number(limit) || 50, Number(offset) || 0],
    );
    return {
      total: Number(countRows[0]?.total) || 0,
      items: rows.map((row) => ({
        listId: row.list_id,
        wordKey: row.word_key,
        word: row.word,
        payload: parseJson(row.payload, {}) || {},
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        updatedBy: row.updated_by || '',
      })),
    };
  }

  async getWordListOverride(listId, key) {
    const [rows] = await this.pool.query(
      `SELECT list_id, word_key, word, payload, created_at, updated_at, updated_by
         FROM word_list_overrides WHERE list_id = ? AND word_key = ? LIMIT 1`,
      [String(listId || '').trim(), String(key || '').trim().toLowerCase()],
    );
    const row = rows[0];
    if (!row) return null;
    return {
      listId: row.list_id,
      wordKey: row.word_key,
      word: row.word,
      payload: parseJson(row.payload, {}) || {},
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by || '',
    };
  }

  async saveWordListOverride(listId, word, payload, actor = '') {
    const list = String(listId || '').trim();
    const key = String(word || '').trim().toLowerCase();
    const existing = await this.getWordListOverride(list, key);
    const now = new Date().toISOString();
    const createdAt = existing ? existing.createdAt : now;
    await this.pool.query(
      `INSERT INTO word_list_overrides
         (list_id, word_key, word, payload, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         word = VALUES(word), payload = VALUES(payload),
         updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)`,
      [list, key, String(word || '').trim(), JSON.stringify(payload), createdAt, now, String(actor || '')],
    );
    await this.loadWordListExtensions();
    return { entry: await this.getWordListOverride(list, key), created: !existing };
  }

  async deleteWordListOverride(listId, key) {
    const [result] = await this.pool.query(
      'DELETE FROM word_list_overrides WHERE list_id = ? AND word_key = ?',
      [String(listId || '').trim(), String(key || '').trim().toLowerCase()],
    );
    await this.loadWordListExtensions();
    return Number(result.affectedRows) > 0;
  }

  countWordListOverrides() {
    const cache = this._wordListExtensions;
    return cache ? cache.overrides.length : 0;
  }

  async saveSiteSettings(patch) {
    const incoming = patch && typeof patch === 'object' ? patch : {};
    return this.withTransaction(async (conn) => {
      const [rows] = await conn.query(
        "SELECT payload FROM site_settings WHERE id = 'site' LIMIT 1 FOR UPDATE",
      );
      const existing = (rows[0] ? parseJson(rows[0].payload, null) : null) || {};
      const now = new Date().toISOString();
      const doc = { ...existing, ...incoming, updatedAt: now };
      await conn.query(
        `INSERT INTO site_settings (id, payload, updated_at) VALUES ('site', ?, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)`,
        [JSON.stringify(doc), now],
      );
      return doc;
    });
  }

  async getSiteSettings() {
    const [rows] = await this.pool.query(
      "SELECT payload FROM site_settings WHERE id = 'site' LIMIT 1",
    );
    return rows[0] ? parseJson(rows[0].payload, null) : null;
  }

  async getCustomLessons(userId) {
    const [rows] = await this.pool.query(
      'SELECT * FROM custom_lessons WHERE user_id = ? ORDER BY created_at ASC',
      [userId],
    );
    return rows.map((r) => ({
      id: r.id,
      text: r.text,
      translation: r.translation,
      ipa: r.ipa,
      difficulty: r.difficulty,
      category: r.category,
      cues: parseJson(r.cues, []),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  async addCustomLesson(userId, lesson) {
    const clientId = String(lesson.clientId || '').trim();
    if (clientId) {
      const [rows] = await this.pool.query(
        'SELECT * FROM custom_lessons WHERE user_id = ? AND id = ? LIMIT 1',
        [userId, clientId],
      );
      if (rows[0]) {
        const r = rows[0];
        return {
          id: r.id, text: r.text, translation: r.translation, ipa: r.ipa,
          difficulty: r.difficulty, category: r.category, cues: parseJson(r.cues, []),
          createdAt: r.created_at, updatedAt: r.updated_at,
        };
      }
    }
    const now = new Date().toISOString();
    const created = {
      id: clientId || `custom_${crypto.randomUUID().slice(0, 8)}`,
      text: String(lesson.text || '').trim(),
      translation: String(lesson.translation || '').trim() || '自定义练习句',
      ipa: String(lesson.ipa || '').trim(),
      difficulty: String(lesson.difficulty || 'B1').toUpperCase(),
      category: String(lesson.category || '自定义练习').trim(),
      cues: Array.isArray(lesson.cues) ? lesson.cues : [],
      createdAt: now,
      updatedAt: now,
    };
    await this.pool.query(
      `INSERT INTO custom_lessons
       (id, user_id, text, translation, ipa, difficulty, category, cues, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        created.id, userId, created.text, created.translation, created.ipa,
        created.difficulty, created.category, JSON.stringify(created.cues),
        created.createdAt, created.updatedAt,
      ],
    );
    return created;
  }

  /* ---------- Graded picture-book library ---------- */

  async getStorySummary() {
    const [rows] = await this.pool.query(
      'SELECT level, COUNT(*) AS count FROM stories GROUP BY level',
    );
    const byLevel = { A2: 0, B1: 0, B2: 0, C1: 0 };
    let total = 0;
    for (const row of rows) {
      const count = Number(row.count || 0);
      total += count;
      const level = String(row.level || '').toUpperCase();
      byLevel[level] = (byLevel[level] || 0) + count;
    }
    return { total, byLevel };
  }

  async queryStories({ level, topic, q, limit = 20, offset = 0 } = {}) {
    const clauses = [];
    const params = [];
    if (level) {
      clauses.push('level = ?');
      params.push(String(level).toUpperCase());
    }
    if (topic) {
      clauses.push('LOWER(topic) = ?');
      params.push(String(topic).toLowerCase());
    }
    const needle = String(q || '').trim().toLowerCase();
    if (needle) {
      const like = `%${escapeLikePattern(needle)}%`;
      clauses.push(
        "(LOWER(title) LIKE ? ESCAPE '\\\\' OR LOWER(title_zh) LIKE ? ESCAPE '\\\\' OR LOWER(summary) LIKE ? ESCAPE '\\\\')",
      );
      params.push(like, like, like);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const safeLimit = Math.min(1000, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);

    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS count FROM stories ${where}`,
      params,
    );
    const total = Number(countRows[0]?.count || 0);

    const [topicRows] = await this.pool.query(
      "SELECT DISTINCT topic FROM stories WHERE topic <> ''",
    );
    const topics = topicRows
      .map((row) => row.topic)
      .filter(Boolean)
      .sort();

    const [rows] = await this.pool.query(
      `SELECT id, title, title_zh, level, topic, cover_emoji, cover_image,
              summary, source, attribution, license, extra, sort_order,
              sentence_count, word_count, has_images, first_image,
              created_at, updated_at, updated_by
       FROM stories ${where}
       ORDER BY sort_order ASC, id ASC
       LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    const items = rows.map((row) => {
      const story = mapStoryRow(row);
      return buildStoryListItemFields(story, {
        sentenceCount: Number(row.sentence_count || 0),
        wordCount: Number(row.word_count || 0),
        hasImages: Boolean(row.has_images),
        firstImage: row.first_image || null,
      });
    });
    return { total, offset: safeOffset, limit: safeLimit, topics, items };
  }

  async getStory(id) {
    const [rows] = await this.pool.query(
      'SELECT * FROM stories WHERE id = ? LIMIT 1',
      [String(id || '')],
    );
    if (!rows[0]) return null;
    const [sentenceRows] = await this.pool.query(
      `SELECT sentence_index, text, translation, image
       FROM story_sentences WHERE story_id = ?
       ORDER BY sentence_index ASC`,
      [rows[0].id],
    );
    return buildStoryDetail(mapStoryRow(rows[0], sentenceRows));
  }

  async updateStory(id, patch = {}, actorId = null) {
    const storyId = String(id || '').trim();
    if (!storyId) return { ok: false, status: 400, error: '绘本 ID 不能为空' };
    const validation = validateStoryPatch(patch);
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }
    const [existingRows] = await this.pool.query(
      'SELECT id FROM stories WHERE id = ? LIMIT 1',
      [storyId],
    );
    if (!existingRows[0]) {
      return { ok: false, status: 404, error: '绘本不存在' };
    }
    const entries = Object.entries(validation.columns);
    const setSql = entries.map(([column]) => `${column} = ?`).join(', ');
    const now = new Date().toISOString();
    await this.pool.query(
      `UPDATE stories SET ${setSql}, updated_at = ?, updated_by = ? WHERE id = ?`,
      [...entries.map(([, value]) => value), now, actorId || null, storyId],
    );
    return { ok: true, story: await this.getStory(storyId) };
  }

  /**
   * Imports picture books from an admin pack. New books are inserted; ids that
   * already exist are skipped unless `overwrite` is set (then the book and its
   * sentences are replaced). Sentence and phrase content is de-duplicated by the
   * pack parser before it reaches this method.
   */
  async importStoryPack(books, actorId = null, { overwrite = false } = {}) {
    const list = Array.isArray(books) ? books.filter((book) => book && book.id) : [];
    if (!list.length) return { ok: false, status: 400, error: '没有可导入的绘本' };
    const existing = await this.findExistingStoryIds(list.map((book) => book.id));
    const now = new Date().toISOString();
    const created = [];
    const overwritten = [];
    const skipped = [];
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const book of list) {
        if (existing.has(book.id) && !overwrite) {
          skipped.push(book.id);
          continue;
        }
        if (existing.has(book.id)) {
          await connection.query('DELETE FROM story_sentences WHERE story_id = ?', [book.id]);
          await connection.query('DELETE FROM stories WHERE id = ?', [book.id]);
          overwritten.push(book.id);
        } else {
          created.push(book.id);
        }
        const record = buildStoryDbRecord(book, book.sortOrder, now);
        record.row[record.row.length - 1] = actorId || null;
        await insertStoryRecords(connection, [record]);
      }
      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
    return { ok: true, created, overwritten, skipped };
  }

  /** Returns the subset of `ids` that already exist in the library. */
  async findExistingStoryIds(ids) {
    const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
    const found = new Set();
    if (!list.length) return found;
    for (const chunk of chunkArray(list, 200)) {
      const [rows] = await this.pool.query('SELECT id FROM stories WHERE id IN (?)', [chunk]);
      for (const row of rows) found.add(row.id);
    }
    return found;
  }

  async updateStorySentence(storyId, index, patch = {}, actorId = null) {
    const storyKey = String(storyId || '').trim();
    const sentenceIndex = Number(index);
    if (!storyKey) return { ok: false, status: 400, error: '绘本 ID 不能为空' };
    if (!Number.isInteger(sentenceIndex) || sentenceIndex < 0) {
      return { ok: false, status: 400, error: '句子序号无效' };
    }
    const validation = validateSentencePatch(patch);
    if (!validation.ok) {
      return { ok: false, status: 400, error: validation.error };
    }
    const [existingRows] = await this.pool.query(
      'SELECT story_id FROM story_sentences WHERE story_id = ? AND sentence_index = ? LIMIT 1',
      [storyKey, sentenceIndex],
    );
    if (!existingRows[0]) {
      return { ok: false, status: 404, error: '绘本或句子不存在' };
    }
    const entries = Object.entries(validation.columns);
    const setSql = entries.map(([column]) => `${column} = ?`).join(', ');
    const now = new Date().toISOString();
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(
        `UPDATE story_sentences SET ${setSql}, updated_at = ?
         WHERE story_id = ? AND sentence_index = ?`,
        [...entries.map(([, value]) => value), now, storyKey, sentenceIndex],
      );
      const stats = await recomputeStoryStats(connection, storyKey);
      await connection.query(
        `UPDATE stories
         SET sentence_count = ?, word_count = ?, has_images = ?,
             first_image = ?, updated_at = ?, updated_by = ?
         WHERE id = ?`,
        [
          stats.sentenceCount,
          stats.wordCount,
          stats.hasImages,
          stats.firstImage,
          now,
          actorId || null,
          storyKey,
        ],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback().catch((rollbackError) => {
        console.error(
          '[mysql] Story sentence update rollback failed:',
          rollbackError?.message || rollbackError,
        );
      });
      throw error;
    } finally {
      connection.release();
    }
    const story = await this.getStory(storyKey);
    return { ok: true, story, sentenceIndex };
  }
}

/**
 * Splits a SQL script into statements. Comment-only lines are stripped first
 * so leading `-- ...` headers never cause the first CREATE TABLE to be
 * mistaken for a comment.
 */
function splitSqlStatements(sql) {
  const withoutComments = String(sql)
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  return withoutComments
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function poolConfigFromUri(uri) {
  let parsed;
  try {
    parsed = new URL(String(uri));
  } catch (error) {
    throw new Error(`Invalid MySQL URI: ${error?.message || error}`);
  }
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  return {
    host: parsed.hostname || '127.0.0.1',
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username || ''),
    password: decodeURIComponent(parsed.password || ''),
    database,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
  };
}

function escapeLikePattern(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

/** Maps a whitelisted admin user sort key to a safe SQL ORDER BY clause. */
function adminUserOrderBy(sort) {
  if (sort === 'username') return 'u.username ASC';
  if (sort === 'attempts') return 'attempt_count DESC, u.created_at DESC';
  if (sort === 'lastLoginAt') return 'u.last_login_at DESC, u.created_at DESC';
  return 'u.created_at DESC';
}

/**
 * Normalizes a bulk id list: trims, drops empties, dedupes and caps at 200
 * entries so `IN (...)` placeholders stay bounded.
 */
function normalizeBulkIdList(ids) {
  const list = Array.isArray(ids) ? ids : [];
  const unique = [];
  const seen = new Set();
  for (const raw of list) {
    const id = String(raw || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
    if (unique.length >= 200) break;
  }
  return unique;
}

function mapStoryRow(row, sentences = null) {
  const extra = parseJson(row.extra, null);
  const story = {
    ...(extra && typeof extra === 'object' && !Array.isArray(extra) ? extra : {}),
    id: row.id,
    title: row.title,
    titleZh: row.title_zh || '',
    level: row.level,
    topic: row.topic || '',
    coverEmoji: row.cover_emoji || '',
    coverImage: row.cover_image || '',
    summary: row.summary || '',
    source: row.source || '',
  };
  if (row.attribution !== null && row.attribution !== undefined) {
    const attribution = parseJson(row.attribution, null);
    if (attribution) story.attribution = attribution;
  }
  if (row.license) story.license = row.license;
  if (Array.isArray(sentences)) {
    story.sentences = sentences.map((sentence) => ({
      text: sentence.text,
      translation: sentence.translation,
      ...(sentence.image ? { image: sentence.image } : {}),
    }));
    story.pageCount = sentences.length;
    story.hasImages = sentences.some((sentence) => Boolean(sentence.image));
  }
  return story;
}

function isValidAssetRef(value) {
  if (!value) return true;
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  return /^https?:\/\//i.test(value);
}

function validateStoryPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const unknown = Object.keys(patch).filter((key) => !(key in STORY_PATCH_COLUMNS));
  if (unknown.length > 0) {
    return { ok: false, error: `不支持修改字段：${unknown.join(', ')}` };
  }
  const columns = {};
  for (const key of [
    'title', 'titleZh', 'topic', 'coverEmoji', 'coverImage', 'summary', 'source', 'license',
  ]) {
    if (patch[key] === undefined) continue;
    if (typeof patch[key] !== 'string') {
      return { ok: false, error: `${key} 必须是字符串` };
    }
    const value = patch[key].trim();
    const limit = STORY_TEXT_LIMITS[key];
    if (value.length > limit) {
      return { ok: false, error: `${key} 过长（最多 ${limit} 字符）` };
    }
    if ((key === 'title' || key === 'topic') && !value) {
      return { ok: false, error: `${key} 不能为空` };
    }
    if (key === 'coverImage' && !isValidAssetRef(value)) {
      return { ok: false, error: 'coverImage 必须以 / 或 http(s):// 开头' };
    }
    columns[STORY_PATCH_COLUMNS[key]] = value;
  }
  if (patch.level !== undefined) {
    if (typeof patch.level !== 'string') {
      return { ok: false, error: 'level 必须是字符串' };
    }
    const level = patch.level.trim().toUpperCase();
    if (!STORY_LEVELS.includes(level)) {
      return { ok: false, error: `level 必须是 ${STORY_LEVELS.join('/')} 之一` };
    }
    columns.level = level;
  }
  if (patch.attribution !== undefined) {
    const attribution = patch.attribution;
    if (attribution !== null && (typeof attribution !== 'object' || Array.isArray(attribution))) {
      return { ok: false, error: 'attribution 必须是对象或 null' };
    }
    if (attribution !== null) {
      let serialized;
      try {
        serialized = JSON.stringify(attribution);
      } catch (error) {
        return { ok: false, error: `attribution 无法序列化：${error?.message || error}` };
      }
      if (serialized.length > 4000) {
        return { ok: false, error: 'attribution 内容过长（最多 4000 字符）' };
      }
      columns.attribution = serialized;
    } else {
      columns.attribution = null;
    }
  }
  if (Object.keys(columns).length === 0) {
    return { ok: false, error: '没有可更新的内容' };
  }
  return { ok: true, columns };
}

function validateSentencePatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const allowed = new Set(['text', 'translation', 'image']);
  const unknown = Object.keys(patch).filter((key) => !allowed.has(key));
  if (unknown.length > 0) {
    return { ok: false, error: `不支持修改字段：${unknown.join(', ')}` };
  }
  const columns = {};
  if (patch.text !== undefined) {
    if (typeof patch.text !== 'string') {
      return { ok: false, error: 'text 必须是字符串' };
    }
    const text = patch.text.trim();
    if (!text) return { ok: false, error: '英文句子不能为空' };
    if (text.length > 5000 || Buffer.byteLength(text, 'utf8') > 60000) {
      return { ok: false, error: '英文句子过长（最多 5000 字符）' };
    }
    columns.text = text;
  }
  if (patch.translation !== undefined) {
    if (typeof patch.translation !== 'string') {
      return { ok: false, error: 'translation 必须是字符串' };
    }
    const translation = patch.translation.trim();
    if (translation.length > 5000 || Buffer.byteLength(translation, 'utf8') > 60000) {
      return { ok: false, error: '中文翻译过长（最多 5000 字符）' };
    }
    columns.translation = translation;
  }
  if (patch.image !== undefined) {
    if (patch.image !== null && typeof patch.image !== 'string') {
      return { ok: false, error: 'image 必须是字符串或 null' };
    }
    const image = typeof patch.image === 'string' ? patch.image.trim() : '';
    if (image.length > 240) {
      return { ok: false, error: '插图路径过长（最多 240 字符）' };
    }
    if (!isValidAssetRef(image)) {
      return { ok: false, error: '插图路径必须以 / 或 http(s):// 开头' };
    }
    columns.image = image || null;
  }
  if (Object.keys(columns).length === 0) {
    return { ok: false, error: '没有可更新的字段' };
  }
  return { ok: true, columns };
}

function buildStoryDbRecord(story, sortOrder, now) {
  const fields = splitStoryFields(story);
  const sentences = story.sentences.map((sentence, index) => ({
    index,
    text: String(sentence.text),
    translation: String(sentence.translation ?? ''),
    image: typeof sentence.image === 'string' && sentence.image.trim()
      ? sentence.image.trim()
      : null,
  }));
  const wordCount = sentences.reduce((sum, item) => sum + countWords(item.text), 0);
  const hasImages = sentences.some((item) => item.image) ? 1 : 0;
  const firstImage = sentences.length > 0 ? sentences[0].image : null;
  const row = [
    fields.id, fields.title, fields.titleZh, fields.level, fields.topic,
    fields.coverEmoji, fields.coverImage, fields.summary, fields.source,
    fields.attribution ? JSON.stringify(fields.attribution) : null,
    fields.license,
    fields.extra ? JSON.stringify(fields.extra) : null,
    sortOrder, sentences.length, wordCount, hasImages, firstImage,
    now, now, null,
  ];
  return { id: fields.id, updatedAt: now, row, sentences };
}

async function insertStoryRecords(connection, records) {
  if (!Array.isArray(records) || records.length === 0) return;
  const storySql =
    `INSERT INTO stories
     (id, title, title_zh, level, topic, cover_emoji, cover_image, summary, source,
      attribution, license, extra, sort_order, sentence_count, word_count, has_images,
      first_image, created_at, updated_at, updated_by)
     VALUES ?`;
  for (const chunk of chunkArray(records, 50)) {
    await connection.query(storySql, [chunk.map((record) => record.row)]);
  }
  const sentenceRows = [];
  for (const record of records) {
    for (const sentence of record.sentences) {
      sentenceRows.push([
        record.id,
        sentence.index,
        sentence.text,
        sentence.translation,
        sentence.image,
        record.updatedAt,
      ]);
    }
  }
  const sentenceSql =
    `INSERT INTO story_sentences
     (story_id, sentence_index, text, translation, image, updated_at)
     VALUES ?`;
  for (const chunk of chunkArray(sentenceRows, 250)) {
    await connection.query(sentenceSql, [chunk]);
  }
}

async function recomputeStoryStats(connection, storyId) {
  const [rows] = await connection.query(
    `SELECT text, image FROM story_sentences
     WHERE story_id = ? ORDER BY sentence_index ASC`,
    [storyId],
  );
  const wordCount = rows.reduce((sum, row) => sum + countWords(row.text), 0);
  return {
    sentenceCount: rows.length,
    wordCount,
    hasImages: rows.some((row) => Boolean(row.image)) ? 1 : 0,
    firstImage: rows.length > 0 ? (rows[0].image || null) : null,
  };
}

function chunkArray(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function mapUserRow(r) {
  return {
    id: r.id,
    username: r.username,
    usernameLower: r.username_lower,
    passwordSalt: r.password_salt,
    passwordHash: r.password_hash,
    token: r.token,
    tokens: parseJson(r.tokens, r.token ? [r.token] : []),
    tokenExpiresAt: r.token_expires_at || null,
    role: r.role || 'user',
    status: r.status || 'active',
    plan: r.plan || 'free',
    displayName: r.display_name || r.username,
    email: r.email || '',
    avatarColor: r.avatar_color || '#2563eb',
    targetLevel: r.target_level || 'B1',
    dailyGoalXp: Number(r.daily_goal_xp ?? 50),
    preferredVoice: r.preferred_voice || '',
    preferredReadingVoice: r.preferred_reading_voice || '',
    preferredDialogueVoice: r.preferred_dialogue_voice || '',
    preferredChineseVoice: r.preferred_chinese_voice || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    lastLoginAt: r.last_login_at || null,
  };
}

function mapAuthLogRow(r) {
  return {
    id: r.id,
    userId: r.user_id || null,
    username: r.username || '',
    event: r.event || 'login',
    status: r.status || '',
    ip: r.ip || '',
    userAgent: r.user_agent || '',
    detail: r.detail || '',
    createdAt: r.created_at,
  };
}

function mapAnnouncementRow(r) {
  return {
    id: r.id,
    title: r.title || '',
    content: r.content || '',
    type: r.type || 'info',
    pinned: Boolean(r.pinned),
    published: Boolean(r.published),
    createdBy: r.created_by || null,
    updatedBy: r.updated_by || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    publishedAt: r.published_at || null,
  };
}

function mapDonationRow(r) {
  return {
    id: r.id,
    amountCents: Number(r.amount_cents) || 0,
    nickname: r.nickname || '',
    message: r.message || '',
    status: r.status || 'pending',
    source: r.source || 'portal',
    note: r.note || '',
    createdBy: r.created_by || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    confirmedAt: r.confirmed_at || null,
  };
}

function parseJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

function normalizeTimestamp(value) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pickAvatarColor(seed) {
  const palette = ['#2563eb', '#4f46e5', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#16a34a'];
  let hash = 0;
  for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}
