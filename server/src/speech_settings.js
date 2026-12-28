/**
 * Speech assessment runtime settings stored under `siteSettings.speech`.
 *
 * The admin console writes provider choice, Azure region/endpoint, the
 * prosody switch and upload/time limits here. The Azure subscription key is
 * write-only: it is stored in the database but never returned by any API
 * response (views only expose `hasKey` and a masked suffix), never written to
 * audit logs and never logged. Values explicitly saved in the database
 * override the corresponding `.env` fallback for every request.
 */
import { getSpeechConfig } from './speech_assessment.js';

export const SPEECH_PROVIDER_OPTIONS = Object.freeze(['auto', 'local', 'azure']);

export const SPEECH_LIMIT_RANGES = Object.freeze({
  timeoutMs: Object.freeze({
    min: 1000,
    max: 60000,
    fallback: 20000,
    envKey: 'SPEECH_TIMEOUT_MS',
    label: '评测超时（毫秒）',
  }),
  maxAudioBytes: Object.freeze({
    min: 1024,
    max: 1450000,
    fallback: 1400000,
    envKey: 'SPEECH_MAX_AUDIO_BYTES',
    label: '音频上限（字节）',
  }),
  maxDurationMs: Object.freeze({
    min: 1000,
    max: 30000,
    fallback: 30000,
    envKey: 'SPEECH_MAX_DURATION_MS',
    label: '时长上限（毫秒）',
  }),
});

const EDITABLE_FIELDS = [
  'provider',
  'region',
  'endpoint',
  'prosody',
  'timeoutMs',
  'maxAudioBytes',
  'maxDurationMs',
];

/**
 * Validates a speech settings patch sent from the admin console. Numeric
 * limits are bounded by the same ranges `getSpeechConfig` enforces; the key is
 * optional and an empty/omitted key keeps the stored secret untouched.
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, patch?: Record<string, unknown> }}
 */
export function normalizeSpeechSettingsPatch(patch) {
  if (!isPlainObject(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const has = (key) => Object.prototype.hasOwnProperty.call(patch, key);
  const out = {};
  if (has('provider')) {
    const provider = String(patch.provider ?? '').trim().toLowerCase();
    if (!SPEECH_PROVIDER_OPTIONS.includes(provider)) {
      return { ok: false, error: '评测提供商必须是 auto、local 或 azure 之一' };
    }
    out.provider = provider;
  }
  if (has('key')) {
    if (typeof patch.key !== 'string') {
      return { ok: false, error: 'Azure Key 必须是字符串' };
    }
    const key = patch.key.trim();
    if (key) {
      if (key.length > 512) return { ok: false, error: 'Azure Key 最多 512 个字符' };
      if (/\s/.test(key)) return { ok: false, error: 'Azure Key 不能包含空白字符' };
      out.key = key;
    }
  }
  if (has('clearKey')) {
    if (typeof patch.clearKey !== 'boolean') {
      return { ok: false, error: 'clearKey 必须是布尔值' };
    }
    if (patch.clearKey) out.clearKey = true;
  }
  if (has('region')) {
    const region = String(patch.region ?? '').trim().toLowerCase();
    if (region && !/^[a-z0-9][a-z0-9-]{1,63}$/.test(region)) {
      return { ok: false, error: 'Azure 区域仅允许字母、数字与连字符（如 eastasia）' };
    }
    out.region = region;
  }
  if (has('endpoint')) {
    const endpoint = String(patch.endpoint ?? '').trim();
    if (endpoint) {
      if (endpoint.length > 300) {
        return { ok: false, error: 'Azure 终结点最多 300 个字符' };
      }
      let parsed;
      try {
        parsed = new URL(endpoint);
      } catch {
        return { ok: false, error: 'Azure 终结点必须是有效的 http(s) URL' };
      }
      if (!/^https?:$/.test(parsed.protocol)) {
        return { ok: false, error: 'Azure 终结点必须以 http:// 或 https:// 开头' };
      }
    }
    out.endpoint = endpoint;
  }
  if (has('prosody')) {
    if (typeof patch.prosody !== 'boolean') {
      return { ok: false, error: 'prosody 必须是布尔值' };
    }
    out.prosody = patch.prosody;
  }
  for (const [key, range] of Object.entries(SPEECH_LIMIT_RANGES)) {
    if (!has(key)) continue;
    const numeric = Number(patch[key]);
    if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
      return { ok: false, error: `${range.label}必须是整数` };
    }
    if (numeric < range.min || numeric > range.max) {
      return {
        ok: false,
        error: `${range.label}必须在 ${range.min}–${range.max} 之间`,
      };
    }
    out[key] = numeric;
  }
  if (out.clearKey && out.key) {
    return { ok: false, error: '不能同时填写新 Key 并清除已保存 Key' };
  }
  if (Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的语音配置字段' };
  }
  return { ok: true, patch: out };
}

/**
 * Coerces the stored `siteSettings.speech` object into canonical, valid
 * values. Missing or corrupt fields resolve to `null`/empty so callers fall
 * back to `.env` defaults instead of inheriting broken configuration.
 */
export function resolveStoredSpeechSettings(stored) {
  const source = isPlainObject(stored) ? stored : {};
  const providerRaw = String(source.provider ?? '').trim().toLowerCase();
  const resolved = {
    provider: SPEECH_PROVIDER_OPTIONS.includes(providerRaw) ? providerRaw : '',
    key: typeof source.key === 'string' ? source.key.trim() : '',
    region: typeof source.region === 'string' ? source.region.trim().toLowerCase() : '',
    endpoint: typeof source.endpoint === 'string' ? source.endpoint.trim() : '',
    hasProsodySetting: typeof source.prosody === 'boolean',
    prosody: source.prosody === true,
    updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : null,
  };
  for (const [key, range] of Object.entries(SPEECH_LIMIT_RANGES)) {
    const numeric = Number(source[key]);
    resolved[key] =
      Number.isInteger(numeric) && numeric >= range.min && numeric <= range.max
        ? numeric
        : null;
  }
  return resolved;
}

/**
 * Builds an env-like object for `getSpeechConfig` / `getSpeechCapabilities` /
 * `assessSpeech` from `.env` plus database overrides. Only explicitly saved
 * database fields override the base environment.
 *
 * @param {unknown} stored
 * @param {Record<string, string | undefined>} [baseEnv]
 * @returns {Record<string, string | undefined>}
 */
export function buildSpeechEnv(stored, baseEnv = process.env) {
  const env = { ...(isPlainObject(baseEnv) ? baseEnv : {}) };
  const resolved = resolveStoredSpeechSettings(stored);
  if (resolved.provider) env.SPEECH_PROVIDER = resolved.provider;
  if (resolved.key) env.AZURE_SPEECH_KEY = resolved.key;
  if (resolved.region) env.AZURE_SPEECH_REGION = resolved.region;
  if (resolved.endpoint) env.AZURE_SPEECH_ENDPOINT = resolved.endpoint;
  if (resolved.hasProsodySetting) {
    env.AZURE_SPEECH_PROSODY = resolved.prosody ? '1' : '0';
  }
  for (const [key, range] of Object.entries(SPEECH_LIMIT_RANGES)) {
    if (resolved[key] !== null) env[range.envKey] = String(resolved[key]);
  }
  return env;
}

/**
 * Builds the admin-safe view of the speech configuration: effective values,
 * whether a key exists, a masked suffix and the source (db/env/default) of
 * each field. The full subscription key is never included.
 */
export function speechSettingsView(stored, baseEnv = process.env) {
  const base = isPlainObject(baseEnv) ? baseEnv : {};
  const resolved = resolveStoredSpeechSettings(stored);
  const config = getSpeechConfig(buildSpeechEnv(stored, base));
  const envProvider = String(base.SPEECH_PROVIDER || '').trim().toLowerCase();
  const envKey = String(base.AZURE_SPEECH_KEY || '').trim();
  const envRegion = String(base.AZURE_SPEECH_REGION || '').trim().toLowerCase();
  const envEndpoint = String(base.AZURE_SPEECH_ENDPOINT || '').trim();
  const envProsody = String(base.AZURE_SPEECH_PROSODY || '').trim();
  const limitSources = {};
  const limits = {};
  for (const [key, range] of Object.entries(SPEECH_LIMIT_RANGES)) {
    limits[key] = { min: range.min, max: range.max, fallback: range.fallback };
    const envValue = String(base[range.envKey] || '').trim();
    limitSources[key] = resolved[key] !== null ? 'db' : envValue ? 'env' : 'default';
  }
  const effectiveKey = config.azure.key;
  const providerSource = resolved.provider
    ? 'db'
    : SPEECH_PROVIDER_OPTIONS.includes(envProvider)
      ? 'env'
      : 'default';
  return {
    provider:
      resolved.provider ||
      (SPEECH_PROVIDER_OPTIONS.includes(envProvider) ? envProvider : 'auto'),
    providerSource,
    key: {
      hasKey: Boolean(effectiveKey),
      masked: maskSecret(effectiveKey),
      source: resolved.key ? 'db' : envKey ? 'env' : 'none',
    },
    region: resolved.region || envRegion,
    regionSource: resolved.region ? 'db' : envRegion ? 'env' : 'default',
    endpoint: resolved.endpoint || envEndpoint,
    endpointSource: resolved.endpoint ? 'db' : envEndpoint ? 'env' : 'default',
    prosody: config.azure.enableProsody,
    prosodySource: resolved.hasProsodySetting ? 'db' : envProsody ? 'env' : 'default',
    timeoutMs: config.timeoutMs,
    maxAudioBytes: config.maxAudioBytes,
    maxDurationMs: config.maxDurationMs,
    limitSources,
    cloudConfigured: config.azure.configured,
    limits,
    updatedAt: resolved.updatedAt,
  };
}

/** Masks a secret so only the last 4 characters survive (long keys only). */
function maskSecret(secret) {
  const value = String(secret || '');
  if (!value) return '';
  if (value.length < 8) return '••••';
  return '••••' + value.slice(-4);
}

/** Returns the editable field names shared by the admin PUT handler. */
export function speechEditableFields() {
  return [...EDITABLE_FIELDS];
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}