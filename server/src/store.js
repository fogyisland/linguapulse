import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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
  queryStories as queryStaticStories,
  getStory as getStaticStory,
  storySummary as staticStorySummary,
  storySentenceCount as staticStorySentenceCount,
} from './resources/stories.js';
import {
  normalizeAdminUserPatch,
  normalizeAuditDetail,
  sitePolicyFromStored,
  recentDayKeys,
} from './admin_helpers.js';
import { SCHEMA_VERSION } from './schema_migrations.js';
import { normalizeLearningEventBatch } from './tracking_helpers.js';
import { mergeWordbookEntries } from './wordbook.js';

/** Returned when admins try to edit story content while using JSON storage. */
const JSON_CONTENT_READONLY_ERROR =
  '当前使用 JSON 存储，绘本内容为只读种子；如需在线纠错请切换到 MySQL 存储。';

/** Profile fields holding personal TTS voice overrides; all optional. */
export const USER_VOICE_PATCH_FIELDS = [
  'preferredVoice',
  'preferredReadingVoice',
  'preferredDialogueVoice',
  'preferredChineseVoice',
];

/**
 * Lightweight JSON-backed persistence store for users, tracked learning
 * attempts, progress snapshots, synced device settings and custom lessons.
 *
 * Progress and settings use client-timestamped last-write-wins merging so
 * several devices (phone / desktop / web) can push concurrently without
 * silently overwriting each other's newer state.
 */
export class CloudStore {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.storageType = 'json';
    this.data = {
      users: [],
      attempts: [],
      progressByUser: {},
      customLessonsByUser: {},
      settingsByUser: {},
      wordbooksByUser: {},
      siteSettings: {},
      auditLogs: [],
      authLogs: [],
      announcements: [],
      donations: [],
      learningEvents: [],
      customWordLists: [],
      wordListOverrides: [],
    };
    this._load();
  }

  _load() {
    if (!fs.existsSync(this.dbPath)) {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
      this._save();
      return;
    }
    try {
      const raw = fs.readFileSync(this.dbPath, 'utf8');
      const parsed = JSON.parse(raw);
      this.data = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        progressByUser:
          parsed.progressByUser && typeof parsed.progressByUser === 'object'
            ? parsed.progressByUser
            : {},
        customLessonsByUser:
          parsed.customLessonsByUser &&
          typeof parsed.customLessonsByUser === 'object'
            ? parsed.customLessonsByUser
            : {},
        settingsByUser:
          parsed.settingsByUser && typeof parsed.settingsByUser === 'object'
            ? parsed.settingsByUser
            : {},
        wordbooksByUser:
          parsed.wordbooksByUser && typeof parsed.wordbooksByUser === 'object'
            ? parsed.wordbooksByUser
            : {},
        siteSettings:
          parsed.siteSettings && typeof parsed.siteSettings === 'object'
            ? parsed.siteSettings
            : {},
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        authLogs: Array.isArray(parsed.authLogs) ? parsed.authLogs : [],
        announcements: Array.isArray(parsed.announcements)
          ? parsed.announcements
          : [],
        donations: Array.isArray(parsed.donations) ? parsed.donations : [],
        learningEvents: Array.isArray(parsed.learningEvents)
          ? parsed.learningEvents
          : [],
        customWordLists: Array.isArray(parsed.customWordLists)
          ? parsed.customWordLists
          : [],
        wordListOverrides: Array.isArray(parsed.wordListOverrides)
          ? parsed.wordListOverrides
          : [],
      };
    } catch (error) {
      const backupPath = `${this.dbPath}.corrupt-${Date.now()}`;
      try {
        if (fs.existsSync(this.dbPath)) {
          fs.copyFileSync(this.dbPath, backupPath);
          console.error(
            `[store] Failed to parse ${this.dbPath}; backed up corrupt file to ${backupPath}:`,
            error?.message || error,
          );
        }
      } catch (backupErr) {
        console.error(
          `[store] Failed to back up corrupt ${this.dbPath}:`,
          backupErr?.message || backupErr,
        );
      }
      this._save();
    }
  }

  _save() {
    this._mutationSeq = (this._mutationSeq || 0) + 1;
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const tmpPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.dbPath);
  }

  findUserByUsername(username) {
    const normalized = String(username || '').trim().toLowerCase();
    return this.data.users.find((u) => u.usernameLower === normalized) || null;
  }

  findUserByToken(token) {
    if (!token) return null;
    const user =
      this.data.users.find(
        (u) =>
          sessionTokenMatches(u.token, token) ||
          (Array.isArray(u.tokens) &&
            u.tokens.some((entry) => sessionTokenMatches(entry, token))),
      ) || null;
    if (!user) return null;
    // Legacy plaintext sessions are replaced by their digest on first use.
    if (this._upgradeLegacyToken(user, token)) this._save();
    if (isTokenExpired(user.tokenExpiresAt)) return null;
    if ((user.status || 'active') === 'disabled') return null;
    return user;
  }

  /**
   * Rewrites any legacy plaintext session matching [token] to its digest.
   * Only the presented token is upgraded; other legacy sessions keep working
   * until they authenticate again.
   */
  _upgradeLegacyToken(user, token) {
    const hashed = hashSessionToken(token);
    let changed = false;
    if (user.token && !isHashedSessionToken(user.token) && user.token === token) {
      user.token = hashed;
      changed = true;
    }
    if (Array.isArray(user.tokens)) {
      const next = [];
      for (const entry of user.tokens) {
        const replacement = sessionTokenMatches(entry, token) ? hashed : entry;
        if (replacement !== entry) changed = true;
        if (!next.includes(replacement)) next.push(replacement);
      }
      user.tokens = next;
    }
    return changed;
  }

  createUser({ username, password, displayName = '', email = '', role = 'user' }) {
    const cleanName = String(username || '').trim();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const rawToken = newSessionToken();
    const storedToken = hashSessionToken(rawToken);
    const user = {
      id: `usr_${crypto.randomUUID()}`,
      username: cleanName,
      usernameLower: cleanName.toLowerCase(),
      passwordSalt: salt,
      passwordHash: hash,
      token: storedToken,
      tokens: [storedToken],
      tokenExpiresAt: tokenExpiryFromNow(),
      role,
      status: 'active',
      plan: 'free',
      displayName: String(displayName || '').trim() || cleanName,
      email: String(email || '').trim(),
      avatarColor: pickAvatarColor(cleanName),
      targetLevel: 'B1',
      dailyGoalXp: 50,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    this.data.users.push(user);
    this._save();
    // The caller needs the raw token once (to hand it to the client); only
    // its digest is persisted in this.data.
    return { ...user, token: rawToken };
  }

  /** Public-facing user shape: never expose password hashes or tokens. */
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

  updateProfile(userId, patch = {}) {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return null;
    if (typeof patch.displayName === 'string') {
      const name = patch.displayName.trim();
      if (name) user.displayName = name.slice(0, 40);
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
    // Personal TTS voices: empty string clears an override so the site-wide
    // voice chain applies again; a value must already be a validated Edge TTS
    // short name (the API layer enforces the same charset the TTS proxy does).
    // `preferredVoice` is the personal default; the scene fields take
    // precedence over it for their specific playback scene.
    for (const field of USER_VOICE_PATCH_FIELDS) {
      if (typeof patch[field] === 'string') {
        const voice = patch[field].trim();
        if (voice === '' || /^[A-Za-z0-9-]{1,64}$/.test(voice)) {
          user[field] = voice;
        }
      }
    }
    user.updatedAt = new Date().toISOString();
    this._save();
    return this.publicUser(user);
  }

  /** Verifies the current password before setting a new one. */
  changePassword(userId, currentPassword, newPassword) {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return { ok: false, error: '用户不存在' };
    if (!this.verifyPassword(user, currentPassword)) {
      return { ok: false, error: '当前密码不正确' };
    }
    const policy = validatePassword(newPassword);
    if (!policy.ok) {
      return { ok: false, error: `新${policy.error}` };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    user.passwordSalt = salt;
    user.passwordHash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
    // Invalidate all existing sessions so a stolen token cannot survive a
    // password change.
    const rawToken = newSessionToken();
    const storedToken = hashSessionToken(rawToken);
    user.token = storedToken;
    user.tokens = [storedToken];
    user.tokenExpiresAt = tokenExpiryFromNow();
    this._save();
    return { ok: true, token: rawToken, expiresAt: user.tokenExpiresAt };
  }

  listUsers() {
    return this.data.users.map((u) => {
      const attempts = this.getUserAttempts(u.id);
      return {
        ...this.publicUser(u),
        attempts: attempts.length,
        customLessons: this.getCustomLessons(u.id).length,
        lastActiveAt: lastAttemptAt(attempts),
      };
    });
  }

  /** Applies the search/role/status/plan filters shared by list and export views. */
  _filterAdminUsers({ q = '', role = '', status = '', plan = '' } = {}) {
    const needle = String(q || '').trim().toLowerCase();
    const roleFilter = String(role || '').trim().toLowerCase();
    const statusFilter = String(status || '').trim().toLowerCase();
    const planFilter = String(plan || '').trim().toLowerCase();
    return this.listUsers()
      .filter((u) => {
        if (roleFilter && String(u.role || 'user') !== roleFilter) return false;
        if (statusFilter && String(u.status || 'active') !== statusFilter) return false;
        if (planFilter && String(u.plan || 'free') !== planFilter) return false;
        if (!needle) return true;
        return (
          String(u.username || '').toLowerCase().includes(needle) ||
          String(u.displayName || '').toLowerCase().includes(needle) ||
          String(u.email || '').toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  /** Filtered, paginated, sorted user list for the administrator console. */
  queryAdminUsers({ q = '', role = '', status = '', plan = '', sort = 'createdAt', limit = 20, offset = 0 } = {}) {
    const items = this._sortAdminUsers(this._filterAdminUsers({ q, role, status, plan }), sort);
    const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    return {
      total: items.length,
      limit: safeLimit,
      offset: safeOffset,
      items: items.slice(safeOffset, safeOffset + safeLimit),
    };
  }

  /** Returns a sorted copy of admin user rows using a whitelisted sort key. */
  _sortAdminUsers(items, sort) {
    const list = [...items];
    if (sort === 'username') {
      return list.sort((a, b) => String(a.username || '').localeCompare(String(b.username || '')));
    }
    if (sort === 'attempts') {
      return list.sort((a, b) => (Number(b.attempts) || 0) - (Number(a.attempts) || 0) ||
        String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    }
    if (sort === 'lastLoginAt') {
      return list.sort((a, b) => String(b.lastLoginAt || '').localeCompare(String(a.lastLoginAt || '')) ||
        String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    }
    return list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  /** Returns every user matching the filters (used for CSV exports). */
  listAdminUsers(filters = {}) {
    return this._filterAdminUsers(filters);
  }

  /** Counts users matching the admin filters (export truncation hint). */
  countAdminUsers(filters = {}) {
    return this._filterAdminUsers(filters).length;
  }

  /**
   * Applies an administrator update (profile fields, role, account status).
   * Disabling an account revokes every active session immediately.
   */
  adminUpdateUser(userId, patch = {}) {
    const user = this.findUserById(userId);
    if (!user) return null;
    const normalized = normalizeAdminUserPatch(patch);
    const next = normalized.ok ? normalized.patch : {};
    const fields = ['displayName', 'email', 'avatarColor', 'targetLevel', 'dailyGoalXp', 'role', 'status', 'plan'];
    for (const key of fields) {
      if (next[key] !== undefined) user[key] = next[key];
    }
    if (next.status === 'disabled') {
      user.token = null;
      user.tokens = [];
      user.tokenExpiresAt = null;
    }
    user.updatedAt = new Date().toISOString();
    this._save();
    return this.publicUser(user);
  }

  /** Sets a temporary password chosen by an administrator and revokes sessions. */
  resetUserPasswordByAdmin(userId, newPassword) {
    const user = this.findUserById(userId);
    if (!user) return { ok: false, error: '用户不存在' };
    const policy = validatePassword(newPassword);
    if (!policy.ok) return { ok: false, error: policy.error };
    const salt = crypto.randomBytes(16).toString('hex');
    user.passwordSalt = salt;
    user.passwordHash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
    user.token = null;
    user.tokens = [];
    user.tokenExpiresAt = null;
    user.updatedAt = new Date().toISOString();
    this._save();
    return { ok: true };
  }

  /** Appends an administrator action to the audit log (newest last). */
  addAuditLog({ actorId = null, actorUsername = '', actorName = '', action = 'unknown', targetType = '', targetId = '', detail = '' } = {}) {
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
    this.data.auditLogs.push(log);
    if (this.data.auditLogs.length > 2000) {
      this.data.auditLogs.splice(0, this.data.auditLogs.length - 2000);
    }
    this._save();
    return log;
  }

  listAuditLogs({ limit = 20, offset = 0, action = '', q = '', maxLimit = 100 } = {}) {
    const actionFilter = String(action || '').trim();
    const needle = String(q || '').trim().toLowerCase();
    const all = [...this.data.auditLogs]
      .filter((log) => !actionFilter || log.action === actionFilter)
      .filter((log) => {
        if (!needle) return true;
        return [
          log.actorUsername,
          log.actorName,
          log.action,
          log.targetType,
          log.targetId,
          log.detail,
        ].some((value) => String(value || '').toLowerCase().includes(needle));
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const cap = Math.min(5000, Math.max(1, Math.trunc(Number(maxLimit)) || 100));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    return {
      total: all.length,
      limit: safeLimit,
      offset: safeOffset,
      items: all.slice(safeOffset, safeOffset + safeLimit),
    };
  }

  /* ---------- Authentication event logs (login / registration) ---------- */

  addAuthLog({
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
      event: String(event || 'login'),
      status: String(status || 'success'),
      ip: String(ip || '').slice(0, 64),
      userAgent: String(userAgent || '').slice(0, 256),
      detail: String(detail || '').slice(0, 256),
      createdAt: new Date().toISOString(),
    };
    this.data.authLogs.push(log);
    if (this.data.authLogs.length > 3000) {
      this.data.authLogs.splice(0, this.data.authLogs.length - 3000);
    }
    this._save();
    return log;
  }

  listAuthLogs({ q = '', event = '', status = '', userId = null, limit = 20, offset = 0, maxLimit = 100 } = {}) {
    const needle = String(q || '').trim().toLowerCase();
    const eventFilter = String(event || '').trim();
    const statusFilter = String(status || '').trim();
    const all = [...this.data.authLogs]
      .filter((log) => {
        if (userId && log.userId !== userId) return false;
        if (eventFilter && log.event !== eventFilter) return false;
        if (statusFilter && log.status !== statusFilter) return false;
        if (!needle) return true;
        return [log.username, log.ip, log.detail, log.userAgent].some((value) =>
          String(value || '').toLowerCase().includes(needle),
        );
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const cap = Math.min(5000, Math.max(1, Math.trunc(Number(maxLimit)) || 100));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    return {
      total: all.length,
      limit: safeLimit,
      offset: safeOffset,
      items: all.slice(safeOffset, safeOffset + safeLimit),
    };
  }

  /**
   * Per-user security overview for the profile page: success/failure counts,
   * failed attempts within the last 24h (brute-force signal) and the distinct
   * IPs that produced failed attempts (most recent first).
   */
  getUserSecurityStats(userId, { windowHours = 24, maxIps = 8 } = {}) {
    const logs = this.data.authLogs
      .filter((log) => log.userId === userId)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const isFailure = (log) =>
      (log.event === 'login' || log.event === 'register') && log.status !== 'success';
    const failures = logs.filter(isFailure);
    const windowCutoff = Date.now() - windowHours * 60 * 60 * 1000;
    const last24hFailed = failures.filter(
      (log) => Date.parse(log.createdAt || '') >= windowCutoff,
    ).length;
    const ipMap = new Map();
    for (const log of failures) {
      const ip = String(log.ip || '').trim();
      if (!ip) continue;
      const existing = ipMap.get(ip);
      if (existing) {
        existing.count += 1;
      } else {
        ipMap.set(ip, { ip, lastAt: log.createdAt, count: 1 });
      }
    }
    const ips = [...ipMap.values()];
    return {
      total: logs.length,
      loginSuccess: logs.filter((log) => log.event === 'login' && log.status === 'success').length,
      loginFailed: failures.filter((log) => log.event === 'login').length,
      registerFailed: failures.filter((log) => log.event === 'register').length,
      last24hFailed,
      lastSuccessAt:
        (logs.find((log) => log.event === 'login' && log.status === 'success') || {}).createdAt || null,
      lastFailedAt: failures.length ? failures[0].createdAt : null,
      failedIps: ips.slice(0, maxIps),
    };
  }

  getAuthLogStats() {
    const logs = this.data.authLogs;
    const count = (event, status) =>
      logs.filter((log) => log.event === event && log.status === status).length;
    return {
      total: logs.length,
      loginSuccess: count('login', 'success'),
      loginFailed: logs.filter((log) => log.event === 'login' && log.status !== 'success').length,
      registerSuccess: count('register', 'success'),
      registerFailed: logs.filter((log) => log.event === 'register' && log.status !== 'success').length,
    };
  }

  /* ---------- Site announcements ---------- */

  listAnnouncements({
    q = '',
    status = '',
    publishedOnly = false,
    limit = 20,
    offset = 0,
    maxLimit = 100,
  } = {}) {
    const needle = String(q || '').trim().toLowerCase();
    const statusFilter = String(status || '').trim().toLowerCase();
    const items = [...this.data.announcements]
      .filter((item) => {
        if (publishedOnly && !item.published) return false;
        if (statusFilter === 'published' && !item.published) return false;
        if (statusFilter === 'draft' && item.published) return false;
        if (!needle) return true;
        return (
          String(item.title || '').toLowerCase().includes(needle) ||
          String(item.content || '').toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        const aAt = a.publishedAt || a.createdAt || '';
        const bAt = b.publishedAt || b.createdAt || '';
        return String(bAt).localeCompare(String(aAt));
      });
    const cap = Math.min(5000, Math.max(1, Math.trunc(Number(maxLimit)) || 100));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    return {
      total: items.length,
      limit: safeLimit,
      offset: safeOffset,
      items: items.slice(safeOffset, safeOffset + safeLimit),
    };
  }

  /** Counts all and published announcements for dashboard badges. */
  getAnnouncementCounts() {
    const list = Array.isArray(this.data.announcements) ? this.data.announcements : [];
    let published = 0;
    for (const item of list) if (item.published) published += 1;
    return { total: list.length, published };
  }

  getAnnouncement(id) {
    return this.data.announcements.find((item) => item.id === id) || null;
  }

  createAnnouncement(data = {}, actorId = null) {
    const now = new Date().toISOString();
    const published = Boolean(data.published);
    const announcement = {
      id: `ann_${crypto.randomUUID()}`,
      title: String(data.title || '').trim(),
      content: String(data.content || '').trim(),
      type: ['info', 'tip', 'warn'].includes(data.type) ? data.type : 'info',
      pinned: Boolean(data.pinned),
      published,
      createdBy: actorId || null,
      updatedBy: actorId || null,
      createdAt: now,
      updatedAt: now,
      publishedAt: published ? now : null,
    };
    this.data.announcements.push(announcement);
    this._save();
    return announcement;
  }

  updateAnnouncement(id, patch = {}, actorId = null) {
    const item = this.getAnnouncement(id);
    if (!item) return null;
    const now = new Date().toISOString();
    for (const key of ['title', 'content', 'type']) {
      if (patch[key] !== undefined) item[key] = String(patch[key]);
    }
    if (patch.pinned !== undefined) item.pinned = Boolean(patch.pinned);
    if (patch.published !== undefined) {
      const next = Boolean(patch.published);
      if (next && !item.published) item.publishedAt = now;
      if (!next) item.publishedAt = null;
      item.published = next;
    }
    item.updatedBy = actorId || item.updatedBy || null;
    item.updatedAt = now;
    this._save();
    return item;
  }

  deleteAnnouncement(id) {
    const before = this.data.announcements.length;
    this.data.announcements = this.data.announcements.filter((item) => item.id !== id);
    if (this.data.announcements.length === before) return false;
    this._save();
    return true;
  }

  /* ---------- Donation records ---------- */

  listDonations({
    q = '',
    status = '',
    confirmedOnly = false,
    limit = 20,
    offset = 0,
    maxLimit = 200,
  } = {}) {
    const needle = String(q || '').trim().toLowerCase();
    const statusFilter = String(status || '').trim().toLowerCase();
    const items = [...this.data.donations]
      .filter((item) => {
        if (confirmedOnly && item.status !== 'confirmed') return false;
        if (statusFilter && item.status !== statusFilter) return false;
        if (!needle) return true;
        return (
          String(item.nickname || '').toLowerCase().includes(needle) ||
          String(item.message || '').toLowerCase().includes(needle) ||
          String(item.id || '').toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => {
        const aAt = a.confirmedAt || a.createdAt || '';
        const bAt = b.confirmedAt || b.createdAt || '';
        return String(bAt).localeCompare(String(aAt));
      });
    const cap = Math.min(2000, Math.max(1, Math.trunc(Number(maxLimit)) || 200));
    const safeLimit = Math.min(cap, Math.max(1, Math.trunc(Number(limit)) || 20));
    const safeOffset = Math.max(0, Math.trunc(Number(offset)) || 0);
    return {
      total: items.length,
      limit: safeLimit,
      offset: safeOffset,
      items: items.slice(safeOffset, safeOffset + safeLimit),
    };
  }

  /** Aggregates confirmed totals and pending queue size in one pass. */
  getDonationStats() {
    const list = Array.isArray(this.data.donations) ? this.data.donations : [];
    let confirmedCents = 0;
    let supporters = 0;
    let pending = 0;
    for (const item of list) {
      if (item.status === 'confirmed') {
        confirmedCents += Math.max(0, Math.trunc(Number(item.amountCents) || 0));
        supporters += 1;
      } else if (item.status === 'pending') {
        pending += 1;
      }
    }
    return { total: list.length, confirmedCents, supporters, pending };
  }

  getDonation(id) {
    return this.data.donations.find((item) => item.id === id) || null;
  }

  createDonation(data = {}, actorId = null) {
    const now = new Date().toISOString();
    const status = ['pending', 'confirmed', 'rejected'].includes(data.status)
      ? data.status
      : 'pending';
    const donation = {
      id: `don_${crypto.randomUUID()}`,
      amountCents: Math.max(1, Math.trunc(Number(data.amountCents) || 0)) || 1,
      nickname: String(data.nickname || '').trim(),
      message: String(data.message || '').trim(),
      status,
      source: data.source === 'admin' ? 'admin' : 'portal',
      note: String(data.note || '').trim(),
      createdBy: actorId || null,
      confirmedAt: status === 'confirmed' ? now : null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.donations.push(donation);
    this._save();
    return donation;
  }

  updateDonation(id, patch = {}, actorId = null) {
    const item = this.getDonation(id);
    if (!item) return null;
    const now = new Date().toISOString();
    if (patch.status !== undefined && ['pending', 'confirmed', 'rejected'].includes(patch.status)) {
      if (patch.status === 'confirmed' && item.status !== 'confirmed') {
        item.confirmedAt = now;
      }
      if (patch.status !== 'confirmed') item.confirmedAt = null;
      item.status = patch.status;
    }
    if (patch.amountCents !== undefined) {
      item.amountCents = Math.max(1, Math.trunc(Number(patch.amountCents) || item.amountCents));
    }
    for (const key of ['nickname', 'message', 'note']) {
      if (patch[key] !== undefined) item[key] = String(patch[key]).trim();
    }
    if (actorId) item.createdBy = actorId;
    item.updatedAt = now;
    this._save();
    return item;
  }

  deleteDonation(id) {
    const before = this.data.donations.length;
    this.data.donations = this.data.donations.filter((item) => item.id !== id);
    if (this.data.donations.length === before) return false;
    this._save();
    return true;
  }

  /* ---------- Site policy & dashboard trends ---------- */

  getSitePolicy() {
    const settings = this.getSiteSettings() || {};
    return sitePolicyFromStored(settings.policy);
  }

  saveSitePolicy(patch = {}) {
    const settings = this.getSiteSettings() || {};
    const next = { ...sitePolicyFromStored(settings.policy), ...patch };
    this.saveSiteSettings({ policy: next });
    return sitePolicyFromStored(next);
  }

  getAdminTrends({ days = 7, now = new Date() } = {}) {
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
    const dayOf = (iso) => {
      const parsed = Date.parse(iso || '');
      return Number.isFinite(parsed)
        ? new Date(parsed).toISOString().slice(0, 10)
        : String(iso || '').slice(0, 10);
    };
    const bump = (bucket, iso) => {
      const index = indexes.get(dayOf(iso));
      if (index !== undefined) bucket[index] += 1;
    };
    for (const user of this.data.users) bump(trends.registrations, user.createdAt);
    for (const attempt of this.data.attempts) bump(trends.attempts, attempt.createdAt);
    for (const log of this.data.authLogs) {
      if (log.event === 'login') {
        bump(log.status === 'success' ? trends.logins : trends.loginFailures, log.createdAt);
      }
    }
    return trends;
  }

  getAdminSystemStats() {
    const users = this.data.users;
    let customLessons = 0;
    for (const list of Object.values(this.data.customLessonsByUser)) {
      if (Array.isArray(list)) customLessons += list.length;
    }
    const summary = staticStorySummary();
    return {
      users: {
        total: users.length,
        admins: users.filter((u) => (u.role || 'user') === 'admin').length,
        disabled: users.filter((u) => (u.status || 'active') === 'disabled').length,
        active: users.filter((u) => (u.status || 'active') !== 'disabled').length,
      },
      attempts: this.data.attempts.length,
      customLessons,
      stories: { ...summary, sentences: staticStorySentenceCount() },
      auditLogs: this.data.auditLogs.length,
      authLogs: this.data.authLogs.length,
      announcements: this.data.announcements.length,
    };
  }

  getContentStatus() {
    const summary = staticStorySummary();
    return {
      storageType: 'json',
      editable: false,
      reason: JSON_CONTENT_READONLY_ERROR,
      summary: { ...summary, sentences: staticStorySentenceCount() },
      seedInfo: null,
    };
  }

  /**
   * JSON storage is normalized while loading, so its data structure always
   * matches the bundled architecture version. The migration ledger is only
   * used by the MySQL store; the admin console still receives a uniform shape.
   */
  getSchemaStatus() {
    return {
      storageType: 'json',
      currentVersion: SCHEMA_VERSION,
      latestVersion: SCHEMA_VERSION,
      upToDate: true,
      aheadOfApp: false,
      pending: [],
      applied: [],
    };
  }

  async upgradeSchema() {
    const status = this.getSchemaStatus();
    return {
      fromVersion: status.currentVersion,
      toVersion: status.currentVersion,
      latestVersion: SCHEMA_VERSION,
      applied: [],
      upToDate: true,
      schema: status,
    };
  }

  deleteUser(userId) {
    return this.bulkDeleteUsers([userId]) > 0;
  }

  /** Returns lightweight user records for the given ids (bulk operations). */
  getUsersByIds(ids = []) {
    const wanted = new Set(
      (Array.isArray(ids) ? ids : [])
        .map((id) => String(id || '').trim())
        .filter(Boolean),
    );
    if (wanted.size === 0) return [];
    return this.data.users
      .filter((user) => wanted.has(user.id))
      .map((user) => ({
        id: user.id,
        username: user.username,
        role: user.role || 'user',
        status: user.status || 'active',
        plan: user.plan || 'free',
      }));
  }

  /**
   * Applies an account status change to many users in one persisted write.
   * Disabled accounts lose every active session, matching adminUpdateUser().
   */
  bulkUpdateUserStatus(ids = [], status = 'active') {
    const nextStatus = status === 'disabled' ? 'disabled' : 'active';
    const wanted = new Set(
      (Array.isArray(ids) ? ids : [])
        .map((id) => String(id || '').trim())
        .filter(Boolean),
    );
    if (wanted.size === 0) return 0;
    const updatedAt = new Date().toISOString();
    let changed = 0;
    for (const user of this.data.users) {
      if (!wanted.has(user.id)) continue;
      if ((user.status || 'active') === nextStatus) continue;
      user.status = nextStatus;
      if (nextStatus === 'disabled') {
        user.token = null;
        user.tokens = [];
        user.tokenExpiresAt = null;
      }
      user.updatedAt = updatedAt;
      changed += 1;
    }
    if (changed > 0) this._save();
    return changed;
  }

  /** Deletes many users and their learning data in one persisted write. */
  bulkDeleteUsers(ids = []) {
    const wanted = new Set(
      (Array.isArray(ids) ? ids : [])
        .map((id) => String(id || '').trim())
        .filter(Boolean),
    );
    if (wanted.size === 0) return 0;
    const before = this.data.users.length;
    this.data.users = this.data.users.filter((user) => !wanted.has(user.id));
    for (const id of wanted) {
      delete this.data.progressByUser[id];
      delete this.data.settingsByUser[id];
      delete this.data.wordbooksByUser[id];
      delete this.data.customLessonsByUser[id];
    }
    this.data.attempts = this.data.attempts.filter((attempt) => !wanted.has(attempt.userId));
    this.data.learningEvents = this.data.learningEvents.filter(
      (event) => !wanted.has(event.userId),
    );
    const removed = before - this.data.users.length;
    if (removed > 0) this._save();
    return removed;
  }

  findUserById(userId) {
    return this.data.users.find((u) => u.id === userId) || null;
  }

  updateLastLogin(userId) {
    const user = this.findUserById(userId);
    if (!user) return;
    user.lastLoginAt = new Date().toISOString();
    this._save();
  }

  verifyPassword(user, password) {
    const derived = crypto.scryptSync(password, user.passwordSalt, 64);
    const stored = Buffer.from(user.passwordHash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  rotateToken(userId) {
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return null;
    const rawToken = newSessionToken();
    const storedToken = hashSessionToken(rawToken);
    // Expired sessions are dropped instead of being revived by a new login.
    const list = !isTokenExpired(user.tokenExpiresAt) && Array.isArray(user.tokens)
      ? [...user.tokens]
      : [];
    list.push(storedToken);
    // Keep up to 5 concurrent sessions (desktop + web + mobile)
    user.tokens = list.slice(-5);
    user.token = storedToken;
    user.tokenExpiresAt = tokenExpiryFromNow();
    this._save();
    return rawToken;
  }

  /**
   * Revokes one session token (sign-out). The token is removed from every
   * session slot so a copied token cannot be replayed after logout.
   *
   * @param {string} userId
   * @param {string} token
   * @returns {boolean} true when the token was present and removed
   */
  revokeToken(userId, token) {
    if (!userId || !token) return false;
    const user = this.data.users.find((u) => u.id === userId);
    if (!user) return false;
    let changed = false;
    if (Array.isArray(user.tokens)) {
      const next = user.tokens.filter((entry) => !sessionTokenMatches(entry, token));
      if (next.length !== user.tokens.length) {
        user.tokens = next;
        changed = true;
      }
    }
    if (sessionTokenMatches(user.token, token)) {
      user.token = Array.isArray(user.tokens) && user.tokens.length
        ? user.tokens[user.tokens.length - 1]
        : null;
      changed = true;
    }
    if (changed) this._save();
    return changed;
  }

  addAttempts(userId, incomingAttempts) {
    const existingIds = new Set(
      this.data.attempts
        .filter((a) => a.userId === userId && a.clientAttemptId)
        .map((a) => a.clientAttemptId),
    );

    let accepted = 0;
    for (const item of incomingAttempts) {
      if (item.clientAttemptId && existingIds.has(item.clientAttemptId)) {
        continue;
      }
      this.data.attempts.push({
        id: `att_${crypto.randomUUID()}`,
        userId,
        clientAttemptId: item.clientAttemptId || null,
        sentenceId: String(item.sentenceId || 'unknown'),
        mode: item.mode === 'dictation' ? 'dictation' : 'pronunciation',
        difficulty: String(item.difficulty || 'B1').toUpperCase(),
        overallScore: Number(item.overallScore ?? 0),
        accuracyScore: Number(item.accuracyScore ?? item.overallScore ?? 0),
        fluencyScore: Number(item.fluencyScore ?? item.overallScore ?? 0),
        completenessScore: Number(
          item.completenessScore ?? item.overallScore ?? 0,
        ),
        prosodyScore: Number(item.prosodyScore ?? item.overallScore ?? 0),
        weakPhonemes: Array.isArray(item.weakPhonemes)
          ? item.weakPhonemes.map(String)
          : [],
        localDate: /^\d{4}-\d{2}-\d{2}$/.test(String(item.localDate || ''))
          ? String(item.localDate)
          : null,
        recognizedText: String(item.recognizedText || ''),
        referenceText: String(item.referenceText || ''),
        latencyMs: Number(item.latencyMs ?? 0),
        createdAt: item.createdAt || new Date().toISOString(),
      });
      accepted += 1;
    }

    if (accepted > 0) {
      this._save();
    }
    return accepted;
  }

  getUserAttempts(userId) {
    return this.data.attempts.filter((a) => a.userId === userId);
  }

  /**
   * Records non-assessment learning behaviour events (story reading,
   * vocabulary drills). Duplicate `clientEventId` values for the same user
   * are ignored so offline retries stay idempotent.
   */
  addLearningEvents(userId, incomingEvents) {
    const normalized = normalizeLearningEventBatch(incomingEvents);
    if (!normalized.ok) return 0;
    const seen = new Set(
      this.data.learningEvents
        .filter((event) => event.userId === userId && event.clientEventId)
        .map((event) => event.clientEventId),
    );
    const createdAt = new Date().toISOString();
    let accepted = 0;
    for (const item of normalized.events) {
      if (seen.has(item.clientEventId)) continue;
      this.data.learningEvents.push({
        id: `lrn_${crypto.randomUUID()}`,
        userId,
        clientEventId: item.clientEventId,
        kind: item.kind,
        contentId: item.contentId,
        title: item.title,
        detail: item.detail,
        score: item.score,
        localDate: item.localDate,
        createdAt,
      });
      seen.add(item.clientEventId);
      accepted += 1;
    }
    if (accepted > 0) this._save();
    return accepted;
  }

  getLearningEvents(userId, { since = null } = {}) {
    return this.data.learningEvents.filter(
      (event) =>
        event.userId === userId &&
        (!since || String(event.createdAt || '') >= String(since)),
    );
  }

  getTrackingData({ userId = null, since = null } = {}) {
    return {
      attempts: this.data.attempts.filter(
        (attempt) =>
          (!userId || attempt.userId === userId) &&
          (!since || String(attempt.createdAt || '') >= String(since)),
      ),
      events: this.data.learningEvents.filter(
        (event) =>
          (!userId || event.userId === userId) &&
          (!since || String(event.createdAt || '') >= String(since)),
      ),
    };
  }

  /**
   * Stores the authoritative progress snapshot produced by the server-side
   * progress engine. The cloud owns training state, so this is a plain
   * overwrite (the engine already merged every attempt).
   */
  saveProgress(userId, progress) {
    if (!progress || typeof progress !== 'object') {
      return this.data.progressByUser[userId] || null;
    }
    const doc = {
      ...progress,
      updatedAt: new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    };
    this.data.progressByUser[userId] = doc;
    this._save();
    return doc;
  }

  getProgress(userId) {
    return this.data.progressByUser[userId] || null;
  }

  /**
   * Stores the device settings bundle (routing mode, provider configs,
   * Edge-TTS config) with the same last-write-wins rule as progress.
   */
  upsertSettings(userId, settings, clientUpdatedAt) {
    if (!settings || typeof settings !== 'object') {
      return this.data.settingsByUser[userId] || null;
    }
    const incomingAt = normalizeTimestamp(clientUpdatedAt);
    const existing = this.data.settingsByUser[userId];
    const existingAt = existing ? normalizeTimestamp(existing.updatedAt) : 0;
    if (existing && existingAt > incomingAt) {
      return existing;
    }
    // Per-top-level-key merge: sections present in the incoming document
    // replace their stored counterpart; absent sections are preserved. The
    // Flutter client omits `reviewState` from routine configuration pushes
    // (it only re-uploads the card map when it actually changed), so a
    // whole-document replace would silently drop the cloud copy of every
    // card on such pushes.
    const doc = {
      ...existing,
      ...settings,
      updatedAt: new Date(incomingAt || Date.now()).toISOString(),
      syncedAt: new Date().toISOString(),
    };
    this.data.settingsByUser[userId] = doc;
    this._save();
    return doc;
  }

  getSettings(userId) {
    return this.data.settingsByUser[userId] || null;
  }

  /* ---------- Mistake wordbook (per-user merged cloud copy) ---------- */

  getWordbook(userId) {
    return this.data.wordbooksByUser[userId] || null;
  }

  /**
   * Merges the incoming portal wordbook into the stored copy and returns the
   * merged document. Merging happens on the server (see wordbook.js) so the
   * same PUT can be replayed from several devices without losing words.
   */
  saveWordbook(userId, incomingWords) {
    const existing = this.data.wordbooksByUser[userId] || null;
    const words = mergeWordbookEntries(existing ? existing.words : [], incomingWords);
    const doc = { words, updatedAt: new Date().toISOString() };
    this.data.wordbooksByUser[userId] = doc;
    this._save();
    return doc;
  }

  /**
   * Saves site-wide configuration written by the installer (TTS / Piper
   * verification results and site metadata). Values are merged so callers can
   * patch individual sections without clobbering the rest.
   */
  saveSiteSettings(patch) {
    const incoming = patch && typeof patch === 'object' ? patch : {};
    const existing =
      this.data.siteSettings && typeof this.data.siteSettings === 'object'
        ? this.data.siteSettings
        : {};
    const doc = {
      ...existing,
      ...incoming,
      updatedAt: new Date().toISOString(),
    };
    this.data.siteSettings = doc;
    this._save();
    return doc;
  }

  getSiteSettings() {
    const doc = this.data.siteSettings;
    return doc && typeof doc === 'object' && Object.keys(doc).length > 0
      ? doc
      : null;
  }

  getCustomLessons(userId) {
    const list = this.data.customLessonsByUser[userId];
    return Array.isArray(list) ? list : [];
  }

  /**
   * Adds a custom lesson. `clientId` makes the operation idempotent so the
   * same lesson pushed from two devices is stored only once.
   */
  addCustomLesson(userId, lesson) {
    const list = this.getCustomLessons(userId);
    const clientId = String(lesson.clientId || '').trim();
    if (clientId) {
      const existing = list.find((l) => l.id === clientId);
      if (existing) return existing;
    }
    const created = {
      id: clientId || `custom_${crypto.randomUUID().slice(0, 8)}`,
      text: String(lesson.text || '').trim(),
      translation: String(lesson.translation || '').trim() || '自定义练习句',
      ipa: String(lesson.ipa || '').trim(),
      difficulty: String(lesson.difficulty || 'B1').toUpperCase(),
      category: String(lesson.category || '自定义练习').trim(),
      cues: Array.isArray(lesson.cues) ? lesson.cues : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.customLessonsByUser[userId] = [...list, created];
    this._save();
    return created;
  }

  /* ---------- Graded picture-book library (read-only in JSON mode) ---------- */

  queryStories(params = {}) {
    return queryStaticStories(params);
  }

  getStory(id) {
    return getStaticStory(id);
  }

  getStorySummary() {
    return staticStorySummary();
  }

  updateStory() {
    return { ok: false, status: 409, error: JSON_CONTENT_READONLY_ERROR };
  }

  updateStorySentence() {
    return { ok: false, status: 409, error: JSON_CONTENT_READONLY_ERROR };
  }

  /**
   * Picture-book import needs a writable database: the JSON deployment reads a
   * bundled read-only seed, so the admin is told to switch to MySQL.
   */
  importStoryPack() {
    return {
      ok: false,
      status: 409,
      error: '当前为 JSON 存储（内置词库只读），导入绘本请切换到 MySQL 存储。',
    };
  }

  /** Returns the subset of `ids` that already exist in the bundled seed. */
  async findExistingStoryIds(ids) {
    const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
    const found = new Set();
    if (!list.length) return found;
    const existing = new Set(
      staticStorySummary().map((item) => String(item.id)),
    );
    for (const id of list) {
      if (existing.has(id)) found.add(id);
    }
    return found;
  }

  /* ---------- Admin word-list extensions (custom lists + entry overrides) ---------- */

  listCustomWordLists() {
    return this.data.customWordLists
      .slice()
      .sort(
        (a, b) =>
          (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) ||
          String(a.id).localeCompare(String(b.id)),
      );
  }

  getCustomWordList(id) {
    const key = String(id || '').trim();
    return this.data.customWordLists.find((item) => item.id === key) || null;
  }

  saveCustomWordList(meta, actor = '') {
    const now = new Date().toISOString();
    const existing = this.getCustomWordList(meta.id);
    const doc = {
      id: meta.id,
      title: meta.title,
      subtitle: meta.subtitle || '',
      stage: meta.stage,
      stageLabel: meta.stageLabel || meta.title,
      targetWords: Number(meta.targetWords) || 0,
      sortOrder: Number(meta.sortOrder) || 0,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      updatedBy: String(actor || ''),
    };
    if (existing) Object.assign(existing, doc);
    else this.data.customWordLists.push(doc);
    this._save();
    return { ...doc };
  }

  deleteCustomWordList(id) {
    const key = String(id || '').trim();
    const index = this.data.customWordLists.findIndex((item) => item.id === key);
    if (index < 0) return { removed: false, removedOverrides: 0 };
    this.data.customWordLists.splice(index, 1);
    const before = this.data.wordListOverrides.length;
    this.data.wordListOverrides = this.data.wordListOverrides.filter(
      (item) => item.listId !== key,
    );
    this._save();
    return { removed: true, removedOverrides: before - this.data.wordListOverrides.length };
  }

  listWordListOverrides({ listId = '', q = '', limit = 50, offset = 0 } = {}) {
    const needle = String(q || '').trim().toLowerCase();
    const filtered = this.data.wordListOverrides.filter((item) => {
      if (listId && item.listId !== listId) return false;
      if (needle && !String(item.word).toLowerCase().includes(needle)) return false;
      return true;
    });
    filtered.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return {
      total: filtered.length,
      items: filtered.slice(offset, offset + limit).map((item) => ({ ...item })),
    };
  }

  getWordListOverride(listId, key) {
    const list = String(listId || '').trim();
    const word = String(key || '').trim().toLowerCase();
    return (
      this.data.wordListOverrides.find(
        (item) => item.listId === list && item.wordKey === word,
      ) || null
    );
  }

  saveWordListOverride(listId, word, payload, actor = '') {
    const now = new Date().toISOString();
    const key = String(word || '').trim().toLowerCase();
    const existing = this.getWordListOverride(listId, key);
    const doc = {
      listId: String(listId || '').trim(),
      word: String(word || '').trim(),
      wordKey: key,
      payload,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      updatedBy: String(actor || ''),
    };
    if (existing) Object.assign(existing, doc);
    else this.data.wordListOverrides.push(doc);
    this._save();
    return { entry: { ...doc }, created: !existing };
  }

  deleteWordListOverride(listId, key) {
    const list = String(listId || '').trim();
    const word = String(key || '').trim().toLowerCase();
    const index = this.data.wordListOverrides.findIndex(
      (item) => item.listId === list && item.wordKey === word,
    );
    if (index < 0) return false;
    this.data.wordListOverrides.splice(index, 1);
    this._save();
    return true;
  }

  countWordListOverrides() {
    return this.data.wordListOverrides.length;
  }

  /**
   * Synchronous snapshot consumed by `word_lists.js` while building the
   * catalogue (the merge itself stays in the pure module).
   */
  getCachedWordListExtensions() {
    return {
      customLists: this.listCustomWordLists(),
      overrides: this.data.wordListOverrides.map((item) => ({
        listId: item.listId,
        word: item.word,
        payload: item.payload,
      })),
    };
  }
}

/** Returns the most recent attempt timestamp for a user, or null. */
function lastAttemptAt(attempts) {
  let latest = null;
  for (const attempt of attempts) {
    const at = attempt && attempt.createdAt ? String(attempt.createdAt) : '';
    if (at && (!latest || at > latest)) latest = at;
  }
  return latest;
}

/**
 * Normalizes an ISO timestamp to epoch milliseconds; invalid or missing
 * values fall back to 0 so they never win over a valid timestamp.
 */
function normalizeTimestamp(value) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Deterministic, pleasant avatar colour derived from the username. */
function pickAvatarColor(seed) {
  const palette = ['#2563eb', '#4f46e5', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#16a34a'];
  let hash = 0;
  for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}
