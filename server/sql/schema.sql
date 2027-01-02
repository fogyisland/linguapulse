-- LinguaPulse Cloud Platform — MySQL Schema
-- Verified on MySQL 5.7.44 and MySQL 8.0+.
-- Character set utf8mb4 for full Unicode / IPA / emoji support.
-- The database itself must be created before startup, e.g.
--   CREATE DATABASE linguapulse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--
-- Schema changes are versioned in `src/schema_migrations.js`; applied
-- versions are tracked in the `schema_migrations` ledger below.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version       INT          NOT NULL PRIMARY KEY,
  id            VARCHAR(64)  NOT NULL,
  title         VARCHAR(128) NOT NULL DEFAULT '',
  applied_at    VARCHAR(32)  NOT NULL,
  duration_ms   INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id              VARCHAR(64)  PRIMARY KEY,
  username        VARCHAR(64)  NOT NULL,
  username_lower  VARCHAR(64)  NOT NULL UNIQUE,
  password_salt   VARCHAR(64)  NOT NULL,
  password_hash   VARCHAR(256) NOT NULL,
  token           VARCHAR(128) NULL,
  tokens          JSON         NOT NULL,
  token_expires_at VARCHAR(32) NULL,
  role            VARCHAR(16)  NOT NULL DEFAULT 'user',
  status          VARCHAR(16)  NOT NULL DEFAULT 'active',
  plan            VARCHAR(16)  NOT NULL DEFAULT 'free',
  display_name    VARCHAR(64)  NOT NULL,
  email           VARCHAR(128) NOT NULL DEFAULT '',
  avatar_color    VARCHAR(16)  NOT NULL DEFAULT '#2563eb',
  target_level    VARCHAR(8)   NOT NULL DEFAULT 'B1',
  daily_goal_xp   INT          NOT NULL DEFAULT 50,
  preferred_voice          VARCHAR(64) NOT NULL DEFAULT '',
  preferred_reading_voice  VARCHAR(64) NOT NULL DEFAULT '',
  preferred_dialogue_voice VARCHAR(64) NOT NULL DEFAULT '',
  preferred_chinese_voice  VARCHAR(64) NOT NULL DEFAULT '',
  created_at      VARCHAR(32)  NOT NULL,
  updated_at      VARCHAR(32)  NULL,
  last_login_at   VARCHAR(32)  NULL,
  INDEX idx_users_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attempts (
  id                  VARCHAR(64)  PRIMARY KEY,
  user_id             VARCHAR(64)  NOT NULL,
  client_attempt_id   VARCHAR(128) NULL,
  sentence_id         VARCHAR(128) NOT NULL,
  mode                VARCHAR(24)  NOT NULL,
  difficulty          VARCHAR(8)   NOT NULL DEFAULT 'B1',
  overall_score       DOUBLE       NOT NULL DEFAULT 0,
  accuracy_score      DOUBLE       NOT NULL DEFAULT 0,
  fluency_score       DOUBLE       NOT NULL DEFAULT 0,
  completeness_score  DOUBLE       NOT NULL DEFAULT 0,
  prosody_score       DOUBLE       NOT NULL DEFAULT 0,
  weak_phonemes       JSON         NOT NULL,
  local_date          VARCHAR(16)  NULL,
  recognized_text     TEXT         NOT NULL,
  reference_text      TEXT         NOT NULL,
  latency_ms          INT          NOT NULL DEFAULT 0,
  created_at          VARCHAR(32)  NOT NULL,
  INDEX idx_attempts_user (user_id),
  UNIQUE KEY uq_user_client_attempt (user_id, client_attempt_id),
  CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_progress (
  user_id     VARCHAR(64) PRIMARY KEY,
  payload     JSON        NOT NULL,
  updated_at  VARCHAR(32) NOT NULL,
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_settings (
  user_id     VARCHAR(64) PRIMARY KEY,
  payload     JSON        NOT NULL,
  updated_at  VARCHAR(32) NOT NULL,
  CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mistake wordbook cloud copy (portal dictation). One row per user; the
-- payload holds the merged word list maintained by `src/wordbook.js`.
CREATE TABLE IF NOT EXISTS user_wordbooks (
  user_id     VARCHAR(64) PRIMARY KEY,
  payload     JSON        NOT NULL,
  updated_at  VARCHAR(32) NOT NULL,
  CONSTRAINT fk_wordbooks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_lessons (
  id          VARCHAR(64)  NOT NULL,
  user_id     VARCHAR(64)  NOT NULL,
  text        TEXT         NOT NULL,
  translation TEXT         NOT NULL,
  ipa         TEXT         NOT NULL,
  difficulty  VARCHAR(8)   NOT NULL DEFAULT 'B1',
  category    VARCHAR(64)  NOT NULL DEFAULT '自定义练习',
  cues        JSON         NOT NULL,
  created_at  VARCHAR(32)  NOT NULL,
  updated_at  VARCHAR(32)  NOT NULL,
  PRIMARY KEY (user_id, id),
  CONSTRAINT fk_lessons_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id          VARCHAR(32)  PRIMARY KEY,
  payload     JSON         NOT NULL,
  updated_at  VARCHAR(32)  NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Picture-book library (graded stories + sentences). Imported once from the
-- active content seed pack (`seeds/<version>/stories.json`) and then editable
-- by administrators online.
CREATE TABLE IF NOT EXISTS stories (
  id             VARCHAR(96)  NOT NULL,
  title          VARCHAR(255) NOT NULL,
  title_zh       VARCHAR(255) NOT NULL DEFAULT '',
  level          VARCHAR(8)   NOT NULL DEFAULT 'A2',
  topic          VARCHAR(64)  NOT NULL DEFAULT '',
  cover_emoji    VARCHAR(16)  NOT NULL DEFAULT '',
  cover_image    VARCHAR(255) NOT NULL DEFAULT '',
  summary        TEXT         NOT NULL,
  source         VARCHAR(255) NOT NULL DEFAULT '',
  attribution    JSON         NULL,
  license        VARCHAR(64)  NOT NULL DEFAULT '',
  extra          JSON         NULL,
  sort_order     INT          NOT NULL DEFAULT 0,
  sentence_count INT          NOT NULL DEFAULT 0,
  word_count     INT          NOT NULL DEFAULT 0,
  has_images     TINYINT(1)   NOT NULL DEFAULT 0,
  first_image    VARCHAR(255) NULL,
  created_at     VARCHAR(32)  NOT NULL,
  updated_at     VARCHAR(32)  NOT NULL,
  updated_by     VARCHAR(64)  NULL,
  PRIMARY KEY (id),
  INDEX idx_stories_level (level),
  INDEX idx_stories_topic (topic),
  INDEX idx_stories_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS story_sentences (
  story_id       VARCHAR(96)  NOT NULL,
  sentence_index INT          NOT NULL,
  text           TEXT         NOT NULL,
  translation    TEXT         NOT NULL,
  image          VARCHAR(255) NULL,
  updated_at     VARCHAR(32)  NOT NULL,
  PRIMARY KEY (story_id, sentence_index),
  CONSTRAINT fk_story_sentences_story FOREIGN KEY (story_id)
    REFERENCES stories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_seed_state (
  id                  VARCHAR(64) PRIMARY KEY,
  seed_hash           CHAR(64)    NOT NULL,
  content_version     VARCHAR(32) NOT NULL DEFAULT '',
  content_fingerprint CHAR(64)    NULL,
  item_count          INT         NOT NULL DEFAULT 0,
  sentence_count      INT         NOT NULL DEFAULT 0,
  imported_at         VARCHAR(32) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Administrator action audit trail (user / content / site management).
CREATE TABLE IF NOT EXISTS admin_audit_logs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Authentication event log (login success / failure / registration).
CREATE TABLE IF NOT EXISTS auth_logs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Public announcements managed from the administrator console.
CREATE TABLE IF NOT EXISTS announcements (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Non-assessment learning behaviour events (story reading, vocabulary drill).
CREATE TABLE IF NOT EXISTS learning_events (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admin-managed word-list extensions: lists created in the console plus
-- per-entry overrides (extra phrases / examples / missing phonetics) that are
-- merged into the shipped lists at read time.
CREATE TABLE IF NOT EXISTS custom_word_lists (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS word_list_overrides (
  list_id     VARCHAR(64)  NOT NULL,
  word_key    VARCHAR(120) NOT NULL,
  word        VARCHAR(120) NOT NULL,
  payload     JSON         NOT NULL,
  created_at  VARCHAR(32)  NOT NULL,
  updated_at  VARCHAR(32)  NOT NULL,
  updated_by  VARCHAR(64)  NOT NULL DEFAULT '',
  PRIMARY KEY (list_id, word_key),
  INDEX idx_wlo_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
