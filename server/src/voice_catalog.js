/* ==========================================================================
   LinguaPulse — Edge TTS voice catalog synchronisation.

   Microsoft adjusts the Edge read-aloud voice fleet over time (315 voices in
   Dec 2026, ~322 in Sep 2026), so the admin console must not rely on a
   hand-written list. This module pulls the full catalogue from the Edge TTS
   voices endpoint once a day (plus a catch-up check on boot), stores it in
   siteSettings.voiceCatalog, and exposes it to the admin console which
   renders grouped selects with a hand-curated fallback list.
   ========================================================================== */

import { TRUSTED_CLIENT_TOKEN, SEC_MS_GEC_VERSION, generateSecMsGec } from './edge_tts_drm.js';

/**
 * Candidate endpoints, tried in order. Microsoft moved the voices endpoint
 * from speech.platform.bing.com to api.msedgeservices.com in late 2026;
 * keeping both makes the catalog resilient to one host failing.
 */
const VOICES_LIST_URLS = [
  'https://api.msedgeservices.com/tts/cognitiveservices/voices/list',
  'https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/voices/list',
];

const CATALOG_TIMEOUT_MS = 20000;
const MAX_CATALOG_ITEMS = 800;
/** Daily cadence with slack so clock drift never starves a refresh. */
const CATALOG_MAX_AGE_MS = 26 * 60 * 60 * 1000;
/** Fixed daily audit time (server local timezone). */
const CATALOG_RUN_HOUR = 3;
const CATALOG_RUN_MINUTE = 17;

function buildVoicesListUrl(baseUrl, nowMs) {
  const url = new URL(baseUrl);
  url.searchParams.set('TrustedClientToken', TRUSTED_CLIENT_TOKEN);
  url.searchParams.set('Sec-MS-GEC', generateSecMsGec(nowMs / 1000));
  url.searchParams.set('Sec-MS-GEC-Version', SEC_MS_GEC_VERSION);
  return url;
}

function fetchJsonWithTimeout(url, timeoutMs, fetchImpl) {
  const doFetch = fetchImpl || fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return doFetch(url, {
    signal: controller.signal,
    headers: {
      Accept: 'application/json',
      'Sec-MS-GEC-Version': SEC_MS_GEC_VERSION,
    },
  }).finally(() => clearTimeout(timer));
}

/**
 * Normalises the raw upstream entries into a compact, stable shape. Unknown
 * or malformed entries are dropped so a partial upstream change can never
 * poison the stored document.
 */
export function normalizeVoiceEntries(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const voices = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const shortName = String(item.ShortName || '').trim();
    const locale = String(item.Locale || '').trim();
    if (!shortName || !locale) continue;
    if (seen.has(shortName)) continue;
    seen.add(shortName);
    const tag = item.VoiceTag && typeof item.VoiceTag === 'object' ? item.VoiceTag : {};
    voices.push({
      shortName,
      gender: String(item.Gender || '').trim(),
      locale,
      friendlyName: String(item.FriendlyName || '').trim(),
      categories: Array.isArray(tag.ContentCategories)
        ? tag.ContentCategories.map((entry) => String(entry).trim()).filter(Boolean)
        : [],
      personalities: Array.isArray(tag.VoicePersonalities)
        ? tag.VoicePersonalities.map((entry) => String(entry).trim()).filter(Boolean)
        : [],
    });
    if (voices.length >= MAX_CATALOG_ITEMS) break;
  }
  voices.sort((a, b) =>
    a.locale === b.locale
      ? a.shortName.localeCompare(b.shortName)
      : a.locale.localeCompare(b.locale),
  );
  return voices;
}

/**
 * Pulls the full voice catalogue from the Edge TTS endpoint. Throws a
 * structured Error when every candidate endpoint fails so callers can keep
 * serving the previous cached catalogue.
 */
export async function fetchEdgeVoiceCatalog({ timeoutMs = CATALOG_TIMEOUT_MS, nowMs = Date.now(), fetchImpl } = {}) {
  const failures = [];
  for (const baseUrl of VOICES_LIST_URLS) {
    try {
      const response = await fetchJsonWithTimeout(
        buildVoicesListUrl(baseUrl, nowMs),
        timeoutMs,
        fetchImpl,
      );
      if (!response.ok) {
        failures.push(`${baseUrl} -> HTTP ${response.status}`);
        continue;
      }
      const raw = await response.json();
      const voices = normalizeVoiceEntries(raw);
      if (voices.length === 0) {
        failures.push(`${baseUrl} -> empty catalogue`);
        continue;
      }
      return voices;
    } catch (error) {
      failures.push(`${baseUrl} -> ${error?.name === 'AbortError' ? 'timeout' : error?.message || error}`);
    }
  }
  throw new Error(`Edge TTS 音色接口不可用（${failures.join('; ')}）`);
}

/** Reads the stored catalogue; corrupt shapes degrade to null. */
export async function readVoiceCatalog(store) {
  let raw = null;
  try {
    // getSiteSettings is synchronous in the JSON store and async in the MySQL
    // store; awaiting normalises both shapes.
    const settings = await store.getSiteSettings();
    raw = settings && typeof settings === 'object' ? settings.voiceCatalog : null;
  } catch (error) {
    console.warn('读取音色目录失败:', error?.message || error);
    raw = null;
  }
  if (!raw || typeof raw !== 'object') return null;
  if (!Array.isArray(raw.voices) || raw.voices.length === 0) return null;
  const voices = raw.voices.filter(
    (voice) =>
      voice &&
      typeof voice === 'object' &&
      typeof voice.shortName === 'string' &&
      typeof voice.locale === 'string',
  );
  if (voices.length === 0) return null;
  return {
    fetchedAt: typeof raw.fetchedAt === 'string' ? raw.fetchedAt : null,
    source: raw.source === 'manual' ? 'manual' : 'auto',
    count: typeof raw.count === 'number' ? raw.count : voices.length,
    voices,
  };
}

/**
 * Fetches upstream and persists the catalogue. On failure it throws so the
 * previous cached document stays untouched (never blank out a working list
 * because one nightly request failed).
 */
export async function refreshVoiceCatalog(store, { fetchImpl, timeoutMs, source = 'auto' } = {}) {
  const voices = await fetchEdgeVoiceCatalog({ timeoutMs, fetchImpl });
  const doc = {
    fetchedAt: new Date().toISOString(),
    source: source === 'manual' ? 'manual' : 'auto',
    count: voices.length,
    voices,
  };
  await store.saveSiteSettings({ voiceCatalog: doc });
  return doc;
}

/**
 * Milliseconds until the next scheduled audit run (03:17 server-local time).
 * Pure helper so tests can pin `Date.now()`.
 */
export function computeNextRunMs(nowMs, { hour = CATALOG_RUN_HOUR, minute = CATALOG_RUN_MINUTE } = {}) {
  const now = new Date(nowMs);
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= nowMs) {
    next.setDate(next.getDate() + 1);
  }
  return next.getTime() - nowMs;
}

/**
 * Daily scheduler: catch-up refresh on boot when the cache is stale, then a
 * fixed-time audit every day. Opt-out via VOICE_CATALOG_SCHEDULER=off (used
 * by isolated test servers); returns a stop() handle for tests.
 */
export function startVoiceCatalogScheduler(store, { logger = console, fetchImpl } = {}) {
  if (String(process.env.VOICE_CATALOG_SCHEDULER || '').toLowerCase() === 'off') {
    return { stop() {}, disabled: true };
  }
  let stopped = false;
  let timer = null;

  const runAudit = async (trigger) => {
    try {
      const doc = await refreshVoiceCatalog(store, { fetchImpl });
      logger.log(`[voice-catalog] ${trigger} 核对完成：${doc.count} 个音色`);
    } catch (error) {
      logger.warn(`[voice-catalog] ${trigger} 核对失败（保留上次缓存）: ${error?.message || error}`);
    }
  };

  const scheduleNext = () => {
    if (stopped) return;
    const delayMs = computeNextRunMs(Date.now());
    timer = setTimeout(async () => {
      await runAudit('每日定时');
      scheduleNext();
    }, delayMs);
    if (typeof timer.unref === 'function') timer.unref();
  };

  (async () => {
    const cached = await readVoiceCatalog(store);
    const age = cached?.fetchedAt ? Date.now() - Date.parse(cached.fetchedAt) : Infinity;
    if (!Number.isFinite(age) || age > CATALOG_MAX_AGE_MS) {
      await runAudit('启动核对');
    }
    scheduleNext();
  })();

  return {
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
