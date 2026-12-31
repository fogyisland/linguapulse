/**
 * Shared validation helpers for the administrator console.
 *
 * Both the JSON store (`CloudStore`) and the MySQL store (`MysqlStore`) must
 * accept the exact same admin payloads, so the rules live in one place.
 */

export const ADMIN_ROLES = ['user', 'admin'];
export const ADMIN_USER_STATUSES = ['active', 'disabled'];
export const ADMIN_USER_PLANS = ['free', 'pro'];
export const ADMIN_TARGET_LEVELS = ['A2', 'B1', 'B2', 'C1'];
export const ANNOUNCEMENT_TYPES = ['info', 'tip', 'warn'];
export const AUTH_LOG_EVENTS = ['login', 'register'];
export const AUTH_LOG_STATUSES = ['success', 'failed', 'blocked'];
export const DEFAULT_SITE_POLICY = Object.freeze({
  allowRegistration: true,
  maintenanceMode: false,
  maintenanceMessage: '',
  registration: Object.freeze({
    requireEmail: false,
    minUsernameLength: 2,
    minPasswordLength: 8,
    requireStrongPassword: false,
  }),
});

/** Field bounds for the admin-configurable registration rules. */
export const REGISTRATION_RULE_BOUNDS = Object.freeze({
  minUsernameLength: Object.freeze({ min: 2, max: 32 }),
  minPasswordLength: Object.freeze({ min: 8, max: 64 }),
});

/**
 * Coerces a stored registration-rules object into the canonical shape with
 * safe defaults. Out-of-range numbers are clamped instead of rejected so a
 * corrupted settings document can never break registrations.
 *
 * @param {unknown} raw
 * @returns {{ requireEmail: boolean, minUsernameLength: number, minPasswordLength: number, requireStrongPassword: boolean }}
 */
export function registrationRulesFromStored(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const clampInt = (value, bounds, fallback) => {
    const num = Math.trunc(Number(value));
    if (!Number.isFinite(num)) return fallback;
    return Math.min(bounds.max, Math.max(bounds.min, num));
  };
  const fallback = DEFAULT_SITE_POLICY.registration;
  return {
    requireEmail:
      typeof source.requireEmail === 'boolean'
        ? source.requireEmail
        : fallback.requireEmail,
    minUsernameLength: clampInt(
      source.minUsernameLength,
      REGISTRATION_RULE_BOUNDS.minUsernameLength,
      fallback.minUsernameLength,
    ),
    minPasswordLength: clampInt(
      source.minPasswordLength,
      REGISTRATION_RULE_BOUNDS.minPasswordLength,
      fallback.minPasswordLength,
    ),
    requireStrongPassword:
      typeof source.requireStrongPassword === 'boolean'
        ? source.requireStrongPassword
        : fallback.requireStrongPassword,
  };
}

/**
 * Validates a partial registration-rules patch sent from the admin console.
 * Provided fields are type- and range-checked strictly; unknown fields are
 * ignored so the web form may send extras.
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, rules?: Record<string, unknown> }}
 */
export function normalizeRegistrationRulesPatch(patch) {
  if (patch === undefined) return { ok: true, rules: {} };
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '注册规则必须是对象' };
  }
  const out = {};
  if (patch.requireEmail !== undefined) {
    if (typeof patch.requireEmail !== 'boolean') {
      return { ok: false, error: '「邮箱必填」必须是布尔值' };
    }
    out.requireEmail = patch.requireEmail;
  }
  if (patch.requireStrongPassword !== undefined) {
    if (typeof patch.requireStrongPassword !== 'boolean') {
      return { ok: false, error: '「强密码」必须是布尔值' };
    }
    out.requireStrongPassword = patch.requireStrongPassword;
  }
  for (const [key, label] of [
    ['minUsernameLength', '用户名最小长度'],
    ['minPasswordLength', '密码最小长度'],
  ]) {
    if (patch[key] === undefined) continue;
    const num = Math.trunc(Number(patch[key]));
    const bounds = REGISTRATION_RULE_BOUNDS[key];
    if (!Number.isFinite(num) || String(patch[key]).trim() === '') {
      return { ok: false, error: `${label}必须是整数` };
    }
    if (num < bounds.min || num > bounds.max) {
      return { ok: false, error: `${label}必须在 ${bounds.min}–${bounds.max} 之间` };
    }
    out[key] = num;
  }
  return { ok: true, rules: out };
}

/**
 * Validates and normalizes a partial user update sent from the admin console.
 * Unknown keys are ignored on purpose (the web form may send extras such as
 * `stats`), but at least one supported field must be present.
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, patch?: Record<string, unknown> }}
 */
export function normalizeAdminUserPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  if (patch.displayName !== undefined) {
    if (typeof patch.displayName !== 'string') {
      return { ok: false, error: '昵称必须是字符串' };
    }
    const name = patch.displayName.trim();
    if (!name) return { ok: false, error: '昵称不能为空' };
    out.displayName = name.slice(0, 40);
  }
  if (patch.email !== undefined) {
    if (typeof patch.email !== 'string') {
      return { ok: false, error: '邮箱必须是字符串' };
    }
    const email = patch.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: '邮箱格式不正确' };
    }
    out.email = email.slice(0, 120);
  }
  if (patch.avatarColor !== undefined) {
    if (typeof patch.avatarColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(patch.avatarColor)) {
      return { ok: false, error: '头像颜色必须是 #RRGGBB 格式' };
    }
    out.avatarColor = patch.avatarColor.toLowerCase();
  }
  if (patch.targetLevel !== undefined) {
    const level = String(patch.targetLevel || '').trim().toUpperCase();
    if (!ADMIN_TARGET_LEVELS.includes(level)) {
      return { ok: false, error: `目标等级必须是 ${ADMIN_TARGET_LEVELS.join('/')} 之一` };
    }
    out.targetLevel = level;
  }
  if (patch.dailyGoalXp !== undefined) {
    const goal = Number(patch.dailyGoalXp);
    if (!Number.isFinite(goal)) return { ok: false, error: '每日 XP 目标必须是数字' };
    out.dailyGoalXp = Math.min(500, Math.max(10, Math.round(goal)));
  }
  if (patch.role !== undefined) {
    const role = String(patch.role || '').trim().toLowerCase();
    if (!ADMIN_ROLES.includes(role)) {
      return { ok: false, error: '角色只能是 user 或 admin' };
    }
    out.role = role;
  }
  if (patch.status !== undefined) {
    const status = String(patch.status || '').trim().toLowerCase();
    if (!ADMIN_USER_STATUSES.includes(status)) {
      return { ok: false, error: '账号状态只能是 active 或 disabled' };
    }
    out.status = status;
  }
  if (patch.plan !== undefined) {
    const plan = String(patch.plan || '').trim().toLowerCase();
    if (!ADMIN_USER_PLANS.includes(plan)) {
      return { ok: false, error: '套餐只能是 free 或 pro' };
    }
    out.plan = plan;
  }
  if (Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的用户字段' };
  }
  return { ok: true, patch: out };
}

/**
 * Validates the editable site identity fields shown in the admin console.
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, site?: { name?: string, publicUrl?: string, description?: string, defaultVoice?: string, readingVoice?: string, dialogueVoice?: string } }}
 */
export function normalizeSiteInfoPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  if (patch.name !== undefined) {
    const name = String(patch.name ?? '').trim();
    if (!name) return { ok: false, error: '站点名称不能为空' };
    if (name.length > 80) return { ok: false, error: '站点名称最多 80 个字符' };
    out.name = name;
  }
  if (patch.publicUrl !== undefined) {
    const value = String(patch.publicUrl ?? '').trim();
    if (value) {
      let parsed;
      try {
        parsed = new URL(value);
      } catch {
        return { ok: false, error: '站点地址必须是有效的 http(s) URL' };
      }
      if (!/^https?:$/.test(parsed.protocol)) {
        return { ok: false, error: '站点地址必须以 http:// 或 https:// 开头' };
      }
      if (value.length > 200) return { ok: false, error: '站点地址最多 200 个字符' };
    }
    out.publicUrl = value;
  }
  if (patch.description !== undefined) {
    const description = String(patch.description ?? '').trim();
    if (description.length > 300) return { ok: false, error: '站点描述最多 300 个字符' };
    out.description = description;
  }
  // defaultVoice is the fallback used by every playback scene. The scene
  // voices are optional: an empty string explicitly falls back to defaultVoice.
  const voiceFields = [
    ['defaultVoice', '默认语音', true],
    ['readingVoice', '单句朗读音色', false],
    ['dialogueVoice', '对话英语音色', false],
    ['chineseVoice', '中文播音音色', false],
  ];
  for (const [key, label, isRequired] of voiceFields) {
    if (patch[key] === undefined) continue;
    const voice = String(patch[key] ?? '').trim();
    if (!voice) {
      if (isRequired) return { ok: false, error: `${label}不能为空` };
      out[key] = '';
      continue;
    }
    if (voice.length > 80) return { ok: false, error: `${label}名称最多 80 个字符` };
    if (!/^[A-Za-z0-9._-]+$/.test(voice)) {
      return { ok: false, error: `${label}仅允许字母、数字、点、下划线与连字符` };
    }
    out[key] = voice;
  }
  if (Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的站点设置' };
  }
  return { ok: true, site: out };
}

/**
 * Validates the operational site policy switches stored alongside the site
 * identity (registration availability and maintenance notice).
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, policy?: { allowRegistration?: boolean, maintenanceMode?: boolean, maintenanceMessage?: string } }}
 */
export function normalizeSitePolicyPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  for (const [key, label] of [
    ['allowRegistration', '开放注册'],
    ['maintenanceMode', '维护模式'],
  ]) {
    if (patch[key] === undefined) continue;
    if (typeof patch[key] !== 'boolean') {
      return { ok: false, error: `${label}必须是布尔值` };
    }
    out[key] = patch[key];
  }
  if (patch.maintenanceMessage !== undefined) {
    if (typeof patch.maintenanceMessage !== 'string') {
      return { ok: false, error: '维护公告必须是字符串' };
    }
    const message = patch.maintenanceMessage.trim();
    if (message.length > 200) {
      return { ok: false, error: '维护公告最多 200 个字符' };
    }
    out.maintenanceMessage = message;
  }
  if (patch.registration !== undefined) {
    const rules = normalizeRegistrationRulesPatch(patch.registration);
    if (!rules.ok) return { ok: false, error: rules.error };
    if (Object.keys(rules.rules).length > 0) out.registration = rules.rules;
  }
  if (Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的站点策略' };
  }
  return { ok: true, policy: out };
}

/**
 * Validates the fields of an announcement. POST requests require title and
 * content; PUT requests may send a partial patch.
 *
 * @param {unknown} patch
 * @param {{ partial?: boolean }} [options]
 * @returns {{ ok: boolean, error?: string, announcement?: Record<string, unknown> }}
 */
export function normalizeAnnouncementPatch(patch, { partial = false } = {}) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  if (patch.title !== undefined || !partial) {
    const title = String(patch.title ?? '').trim();
    if (!title) return { ok: false, error: '公告标题不能为空' };
    if (title.length > 80) return { ok: false, error: '公告标题最多 80 个字符' };
    out.title = title;
  }
  if (patch.content !== undefined || !partial) {
    const content = String(patch.content ?? '').trim();
    if (!content) return { ok: false, error: '公告内容不能为空' };
    if (content.length > 1000) return { ok: false, error: '公告内容最多 1000 个字符' };
    out.content = content;
  }
  if (patch.type !== undefined) {
    const type = String(patch.type ?? '').trim().toLowerCase();
    if (!ANNOUNCEMENT_TYPES.includes(type)) {
      return { ok: false, error: `公告类型必须是 ${ANNOUNCEMENT_TYPES.join('/')} 之一` };
    }
    out.type = type;
  }
  if (patch.pinned !== undefined) out.pinned = Boolean(patch.pinned);
  if (patch.published !== undefined) out.published = Boolean(patch.published);
  if (Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的公告字段' };
  }
  return { ok: true, announcement: out };
}

/**
 * Validates the fields of a friend link. POST requests require name and url;
 * PUT requests may send a partial patch. URLs must parse and use http/https
 * so a stored link can never become a `javascript:` injection vector.
 *
 * @param {unknown} patch
 * @param {{ partial?: boolean }} [options]
 * @returns {{ ok: boolean, error?: string, link?: Record<string, unknown> }}
 */
export function normalizeFriendLinkPatch(patch, { partial = false } = {}) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  if (patch.name !== undefined || !partial) {
    const name = String(patch.name ?? '').trim();
    if (!name) return { ok: false, error: '链接名称不能为空' };
    if (name.length > 40) return { ok: false, error: '链接名称最多 40 个字符' };
    out.name = name;
  }
  if (patch.url !== undefined || !partial) {
    const url = String(patch.url ?? '').trim();
    if (!url) return { ok: false, error: '链接地址不能为空' };
    if (url.length > 500) return { ok: false, error: '链接地址最多 500 个字符' };
    let parsed;
    try {
      parsed = new URL(url);
    } catch (err) {
      return { ok: false, error: '链接地址必须是合法的 URL' };
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: '链接地址必须以 http:// 或 https:// 开头' };
    }
    out.url = parsed.toString();
  }
  if (patch.description !== undefined) {
    const description = String(patch.description ?? '').trim();
    if (description.length > 120) {
      return { ok: false, error: '链接描述最多 120 个字符' };
    }
    out.description = description;
  }
  if (patch.sortOrder !== undefined) {
    const sortOrder = Math.trunc(Number(patch.sortOrder));
    if (!Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
      return { ok: false, error: '排序值必须是 0–9999 的整数' };
    }
    out.sortOrder = sortOrder;
  }
  if (patch.enabled !== undefined) out.enabled = Boolean(patch.enabled);
  if (Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的友情链接字段' };
  }
  return { ok: true, link: out };
}

/** Public projection of a stored friend link (internal fields stay private). */
export function friendLinkPublicView(link) {
  if (!link || typeof link !== 'object') return null;
  return {
    id: String(link.id || ''),
    name: String(link.name || ''),
    url: String(link.url || ''),
    description: String(link.description || ''),
  };
}

/**
 * Coerces a stored site policy object into the canonical shape with safe
 * defaults, used by both storage engines and the public site resolver.
 */
export function sitePolicyFromStored(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    allowRegistration:
      typeof source.allowRegistration === 'boolean'
        ? source.allowRegistration
        : DEFAULT_SITE_POLICY.allowRegistration,
    maintenanceMode:
      typeof source.maintenanceMode === 'boolean'
        ? source.maintenanceMode
        : DEFAULT_SITE_POLICY.maintenanceMode,
    maintenanceMessage:
      typeof source.maintenanceMessage === 'string'
        ? source.maintenanceMessage.trim().slice(0, 200)
        : DEFAULT_SITE_POLICY.maintenanceMessage,
    registration: registrationRulesFromStored(source.registration),
  };
}

/** Returns UTC `yyyy-MM-dd` keys for the last `days` days, oldest first. */
export function recentDayKeys(days = 7, now = new Date()) {
  const count = Math.min(30, Math.max(1, Math.trunc(Number(days)) || 7));
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const keys = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(new Date(base - offset * 86400000).toISOString().slice(0, 10));
  }
  return keys;
}

/** Truncates a free-form audit log detail to a storage-safe length. */
export function normalizeAuditDetail(detail) {
  if (detail === null || detail === undefined) return '';
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
  return String(text).slice(0, 500);
}

/** Returns a numeric query parameter clamped to a safe page size. */
export function parseAdminPageParams(url, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const readNumber = (value) => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };
  const limitRaw = readNumber(url.searchParams.get('limit'));
  const offsetRaw = readNumber(url.searchParams.get('offset'));
  const limit =
    limitRaw !== null
      ? Math.min(maxLimit, Math.max(1, Math.trunc(limitRaw)))
      : defaultLimit;
  const offset = offsetRaw !== null ? Math.max(0, Math.trunc(offsetRaw)) : 0;
  return { limit, offset };
}