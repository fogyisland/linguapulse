/**
 * Server-side Edge-TTS gateway for LinguaPulse.
 *
 * Exposes an OpenAI-compatible `POST /v1/audio/speech` route. By default the
 * route synthesizes audio directly through the built-in Edge TTS WebSocket
 * client in `edge_tts.js` (no separate TTS container is required). Setting
 * `EDGE_TTS_MODE=upstream` (or providing `EDGE_TTS_UPSTREAM_URL` in auto mode)
 * forwards to an external openai-edge-tts / Piper compatible service instead.
 * When `PIPER_MODEL` is configured, a failed Edge synthesis falls back to a
 * local Piper process (`piper_tts.js`) instead of a separate HTTP wrapper
 * service; the Edge attempt is capped so the App's default 8s timeout still
 * leaves room for the fallback.
 * The App only calls this route when the user enables Edge TTS in the local
 * settings; the server guards it with a proxy key or a valid cloud-account
 * token, rate limits callers and caches synthesized lesson audio on disk.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  synthesizeEdgeSpeech,
  measureEdgeTextBytes,
  MAX_TEXT_BYTES,
} from './edge_tts.js';
import {
  isPiperConfigured,
  synthesizePiperSpeech,
} from './piper_tts.js';
import { getClientIp } from './http_helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');

const DEFAULT_UPSTREAM_URL = 'http://127.0.0.1:5050/v1/audio/speech';
const DEFAULT_CACHE_DIR = 'data/tts-cache';
const DEFAULT_CACHE_MAX_MB = 200;
const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_EDGE_ATTEMPT_MS = 4000;
const DEFAULT_PIPER_TIMEOUT_MS = 15000;
const DEFAULT_RATE_LIMIT_PER_MINUTE = 120;
const PIPER_FALLBACK_FORMATS = new Set(['mp3', 'wav']);
const DEFAULT_VOICE = 'en-US-AriaNeural';
/** Chinese fallback for the public narration endpoint when the site has no
 *  中文播音音色 configured (mirrors the client's last-resort expectation). */
const DEFAULT_CHINESE_VOICE = 'zh-CN-XiaoxiaoNeural';
const MAX_INPUT_CHARACTERS = 4096;
const MAX_REQUEST_BODY_BYTES = 64 * 1024;
const MAX_UPSTREAM_ERROR_CHARS = 300;
const RATE_WINDOW_MS = 60_000;
const CACHE_PRUNE_INTERVAL_MS = 60_000;

const VOICE_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
const ALLOWED_FORMATS = new Map([
  ['mp3', 'audio/mpeg'],
  ['webm', 'audio/webm'],
  ['opus', 'audio/ogg'],
  ['aac', 'audio/aac'],
  ['flac', 'audio/flac'],
  ['wav', 'audio/wav'],
  ['pcm', 'audio/pcm'],
]);

/** Fixed-window rate limiter buckets keyed by verified caller identity. */
const rateBuckets = new Map();
let lastRatePruneAt = 0;
let lastCachePruneAt = 0;

/**
 * Handles `GET|POST /v1/audio/speech` (OpenAI-compatible TTS endpoint).
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ store?: object, url: URL }} context
 */
export async function handleTtsSpeech(req, res, { store, url }) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    sendJsonResponse(
      res,
      405,
      { error: 'Method not allowed' },
      { Allow: 'POST, GET, OPTIONS' },
    );
    return;
  }

  const caller = await resolveCaller(req, store);
  if (!caller) {
    sendJsonResponse(res, 401, {
      error: 'Unauthorized',
      hint: 'Send Authorization: Bearer <Edge-TTS proxy key or cloud account token>.',
    });
    return;
  }

  const rateLimit = checkRateLimit(caller.bucketKey);
  if (!rateLimit.allowed) {
    sendJsonResponse(
      res,
      429,
      { error: 'Too many TTS requests, please retry later' },
      { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    );
    return;
  }

  let rawBody = '';
  if (req.method === 'POST') {
    try {
      rawBody = await readRequestBody(req, MAX_REQUEST_BODY_BYTES);
    } catch (error) {
      if (error?.statusCode === 413) {
        sendJsonResponse(res, 413, { error: 'Request body too large' });
        return;
      }
      console.error(
        '[edge-tts] Failed to read request body:',
        error?.message || error,
      );
      sendJsonResponse(res, 400, { error: 'Failed to read request body' });
      return;
    }
  }

  const parsed = parseSpeechPayload(rawBody, url.searchParams);
  if (parsed.error) {
    sendJsonResponse(res, 400, { error: parsed.error });
    return;
  }
  const payload = parsed.payload;

  // Personal voice override: a signed-in user without scene-specific voice
  // overrides gets their preferred voice applied to every synthesis request,
  // taking precedence over the site-wide voice the client derived. Once any
  // scene override exists the client is expected to resolve the effective
  // voice itself (user scene voice -> user default -> site chain), so the
  // proxy must not stomp the requested voice with the personal default.
  // Must happen before the cache key is built so each user voice caches its
  // own audio files. Voice-picker demo previews (payload.preview) skip the
  // override so the caller hears exactly the voice they are auditioning.
  const userRecord = caller.kind === 'user' ? caller.user || null : null;
  const hasSceneVoiceOverride =
    userRecord &&
    ['preferredReadingVoice', 'preferredDialogueVoice', 'preferredChineseVoice'].some(
      (field) => String(userRecord[field] || '').trim() !== '',
    );
  const preferredVoice =
    userRecord && !hasSceneVoiceOverride
      ? String(userRecord.preferredVoice || '').trim()
      : '';
  if (!payload.preview && preferredVoice && preferredVoice !== payload.voice) {
    payload.voice = preferredVoice;
  }

  const cacheConfig = getCacheConfig();
  const cacheKey = buildCacheKey(payload);

  if (cacheConfig.maxBytes > 0) {
    const cached = readCachedAudio(
      cacheConfig,
      cacheKey,
      payload.response_format,
    );
    if (cached) {
      sendAudioResponse(
        res,
        cached,
        detectAudioContentType(cached, ALLOWED_FORMATS.get(payload.response_format)),
        'hit',
      );
      return;
    }
  }

  try {
    const upstream = await fetchSpeechAudio(payload);
    if (cacheConfig.maxBytes > 0) {
      writeCachedAudio(cacheConfig, cacheKey, payload.response_format, upstream.audio);
    }
    const contentType = upstream.contentType.startsWith('audio/')
      ? upstream.contentType
      : detectAudioContentType(
          upstream.audio,
          ALLOWED_FORMATS.get(payload.response_format),
        );
    sendAudioResponse(
      res,
      upstream.audio,
      contentType,
      'miss',
      upstream.engine ? { 'X-Edge-Tts-Engine': upstream.engine } : {},
    );
  } catch (error) {
    logUpstreamFailure(error);
    if (
      error?.name === 'TimeoutError' ||
      error?.name === 'AbortError' ||
      error?.code === 'EDGE_TTS_TIMEOUT' ||
      error?.code === 'EDGE_PIPER_TIMEOUT'
    ) {
      sendJsonResponse(res, 504, { error: 'Edge TTS upstream timed out' });
      return;
    }
    if (error?.upstreamStatus === 400 || error?.upstreamStatus === 422) {
      sendJsonResponse(res, 400, {
        error: 'Edge TTS upstream rejected the request',
        detail: error.upstreamDetail || '',
      });
      return;
    }
    if (error?.upstreamStatus === 429) {
      sendJsonResponse(res, 503, {
        error: 'Edge TTS upstream is rate limited, please retry later',
      });
      return;
    }
    if (error?.upstreamStatus === 503) {
      sendJsonResponse(res, 503, {
        error: 'TTS service temporarily unavailable',
        ...(error?.upstreamDetail ? { detail: error.upstreamDetail } : {}),
      });
      return;
    }
    sendJsonResponse(res, 502, {
      error: 'Edge TTS upstream unavailable',
      ...(error?.upstreamStatus
        ? { upstreamStatus: error.upstreamStatus }
        : {}),
      ...(error?.upstreamDetail ? { detail: error.upstreamDetail } : {}),
    });
  }
}

/** Fixed Chinese prompt strings the portal itself narrates (word sprint and
 *  future prompts). The public narration endpoint only ever synthesizes
 *  these, so an anonymous caller can never drive arbitrary-text Microsoft
 *  synthesis. Extend this set together with new client narration phrases. */
const CHINESE_NARRATION_PHRASES = new Set([
  '请选择正确的英文单词',
]);
const NARRATION_MAX_TEXT_LENGTH = 200;

/**
 * Same-host guard for the public narration endpoint: the portal's own
 * fetches always carry a Referer (or Origin) matching the serving host,
 * while third-party hotlinking does not. Absent or foreign referers are
 * rejected; the client requests with `referrerPolicy: 'strict-origin'` so
 * the header is present regardless of page-level policy.
 */
function isSameHostReferer(req) {
  const host = String(req.headers.host || '').toLowerCase().trim();
  if (!host) return false;
  const raw = String(req.headers.referer || req.headers.origin || '').trim();
  if (!raw) return false;
  try {
    const refHost = new URL(raw).host.toLowerCase();
    return refHost === host || refHost.split(':')[0] === host.split(':')[0];
  } catch (error) {
    return false;
  }
}

/**
 * Handles `GET /api/narration/zh?text=...` - public narration for signed-out
 * visitors. Unlike `/v1/audio/speech` (arbitrary text, requires a caller
 * identity) it only serves whitelisted portal phrases, with the voice coming
 * from the site configuration - never from the caller. Audio reuses the same
 * disk cache as the main proxy, so each phrase is synthesized once.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ url: URL, resolveNarrationVoice?: () => Promise<string|undefined> }} context
 */
export async function handleNarrationRequest(req, res, { url, resolveNarrationVoice }) {
  if (req.method !== 'GET') {
    sendJsonResponse(res, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
    return;
  }

  // Same-host guard: the portal's own pages always send a Referer/Origin
  // matching the serving host; third-party hotlinking and direct scripts do
  // not. Checked before anything else so foreign callers get no work done.
  if (!isSameHostReferer(req)) {
    sendJsonResponse(res, 403, {
      error: 'public narration is restricted to same-site portal pages',
    });
    return;
  }

  const text = String(url.searchParams.get('text') || '').trim();
  if (!text || text.length > NARRATION_MAX_TEXT_LENGTH) {
    sendJsonResponse(res, 400, { error: 'text is required (max 200 chars)' });
    return;
  }
  if (!CHINESE_NARRATION_PHRASES.has(text)) {
    sendJsonResponse(res, 403, {
      error: 'text is not whitelisted for public narration',
    });
    return;
  }

  // Public endpoint: throttle by client IP as well, so one host cannot
  // hammer the synthesizer (limit same generous per-minute window).
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`narration:${ip}`);
  if (!rateLimit.allowed) {
    sendJsonResponse(
      res,
      429,
      { error: 'Too many TTS requests, please retry later' },
      { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    );
    return;
  }

  let voice = DEFAULT_CHINESE_VOICE;
  if (typeof resolveNarrationVoice === 'function') {
    try {
      const resolved = await resolveNarrationVoice();
      if (typeof resolved === 'string' && VOICE_PATTERN.test(resolved.trim())) {
        voice = resolved.trim();
      }
    } catch (error) {
      console.error(
        '[edge-tts] Narration voice resolution failed:',
        error?.message || error,
      );
    }
  }

  const payload = {
    model: 'tts-1',
    input: text,
    voice,
    response_format: 'mp3',
    speed: 1.05,
  };
  await serveNarrationAudio(res, payload);
}

/** Shared tail of the public narration endpoints: disk-cache lookup, upstream
 *  synthesis, cache write and audio delivery. */
async function serveNarrationAudio(res, payload) {
  const baseCache = getCacheConfig();
  // Isolate public narration cache from authenticated /v1/audio/speech so
  // anonymous narration traffic cannot evict signed-in speech cache entries.
  const cacheConfig = {
    ...baseCache,
    dir: path.join(baseCache.dir, 'public-narration'),
    maxBytes: Math.min(baseCache.maxBytes, 50 * 1024 * 1024),
  };
  const cacheKey = buildCacheKey(payload);

  if (cacheConfig.maxBytes > 0) {
    const cached = readCachedAudio(cacheConfig, cacheKey, payload.response_format);
    if (cached) {
      sendAudioResponse(
        res,
        cached,
        detectAudioContentType(cached, ALLOWED_FORMATS.get(payload.response_format)),
        'hit',
      );
      return;
    }
  }

  try {
    const upstream = await fetchSpeechAudio(payload);
    if (cacheConfig.maxBytes > 0) {
      writeCachedAudio(cacheConfig, cacheKey, payload.response_format, upstream.audio);
    }
    const contentType = upstream.contentType.startsWith('audio/')
      ? upstream.contentType
      : detectAudioContentType(
          upstream.audio,
          ALLOWED_FORMATS.get(payload.response_format),
        );
    sendAudioResponse(
      res,
      upstream.audio,
      contentType,
      'miss',
      upstream.engine ? { 'X-Edge-Tts-Engine': upstream.engine } : {},
    );
  } catch (error) {
    logUpstreamFailure(error);
    sendJsonResponse(res, 502, { error: 'Edge TTS upstream unavailable' });
  }
}

/** The public English endpoint serves arbitrary portal sentences (story
 *  pages), so unlike the zh whitelist the text itself is validated: plain
 *  English with a hard length cap. CJK copy belongs to the zh endpoint. */
const ENGLISH_NARRATION_MAX_TEXT_LENGTH = 240;
const ENGLISH_NARRATION_TEXT_PATTERN =
  /^[\x20-\x7E\u2018\u2019\u201C\u201D\u2013\u2014\u2026]+$/;
const DEFAULT_ENGLISH_VOICE = 'en-US-AriaNeural';

/**
 * Handles `GET /api/narration/en?text=...&speed=...` - public narration of
 * short English sentences (story reading) for signed-out visitors, so every
 * browser hears the same neural voice instead of its own system TTS. The
 * voice always resolves from the site configuration, never from the caller;
 * the endpoint is guarded like the zh one (same-host Referer, per-IP rate
 * limit) and reuses the same disk cache, so repeated pages synthesize once.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ url: URL, resolveNarrationVoice?: () => Promise<string|undefined> }} context
 */
export async function handleEnglishNarrationRequest(req, res, { url, resolveNarrationVoice }) {
  if (req.method !== 'GET') {
    sendJsonResponse(res, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
    return;
  }

  if (!isSameHostReferer(req)) {
    sendJsonResponse(res, 403, {
      error: 'public narration is restricted to same-site portal pages',
    });
    return;
  }

  const text = String(url.searchParams.get('text') || '').trim();
  if (!text || text.length > ENGLISH_NARRATION_MAX_TEXT_LENGTH) {
    sendJsonResponse(res, 400, { error: 'text is required (max 240 chars)' });
    return;
  }
  if (!ENGLISH_NARRATION_TEXT_PATTERN.test(text)) {
    sendJsonResponse(res, 400, { error: 'text must be plain English sentences' });
    return;
  }

  const rawSpeed = Number(url.searchParams.get('speed'));
  const speed = Number.isFinite(rawSpeed) && rawSpeed > 0
    ? Math.min(1.5, Math.max(0.5, Math.round(rawSpeed * 100) / 100))
    : 1;

  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(
    `narration-en:${ip}`,
    Math.min(getRateLimitPerMinute(), 30),
  );
  if (!rateLimit.allowed) {
    sendJsonResponse(
      res,
      429,
      { error: 'Too many TTS requests, please retry later' },
      { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    );
    return;
  }

  let voice = DEFAULT_ENGLISH_VOICE;
  if (typeof resolveNarrationVoice === 'function') {
    try {
      const resolved = await resolveNarrationVoice();
      if (typeof resolved === 'string' && VOICE_PATTERN.test(resolved.trim())) {
        voice = resolved.trim();
      }
    } catch (error) {
      console.error(
        '[edge-tts] English narration voice resolution failed:',
        error?.message || error,
      );
    }
  }

  const payload = {
    model: 'tts-1',
    input: text,
    voice,
    response_format: 'mp3',
    speed,
  };
  await serveNarrationAudio(res, payload);
}

function detectAudioContentType(audio, fallback) {
  if (
    audio.length >= 12 &&
    audio[0] === 0x52 &&
    audio[1] === 0x49 &&
    audio[2] === 0x46 &&
    audio[3] === 0x46 &&
    audio[8] === 0x57 &&
    audio[9] === 0x41 &&
    audio[10] === 0x56 &&
    audio[11] === 0x45
  ) {
    return 'audio/wav';
  }
  if (
    (audio.length >= 3 &&
      audio[0] === 0x49 &&
      audio[1] === 0x44 &&
      audio[2] === 0x33) ||
    (audio.length >= 2 && audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0)
  ) {
    return 'audio/mpeg';
  }
  return fallback || 'audio/mpeg';
}

async function resolveCaller(req, store) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;

  const proxyKey = readEnv('EDGE_TTS_PROXY_API_KEY');
  if (proxyKey && safeCompare(token, proxyKey)) {
    return { kind: 'proxy-key', bucketKey: 'proxy-key' };
  }

  if (store && typeof store.findUserByToken === 'function') {
    try {
      const user = await store.findUserByToken(token);
      if (user) {
        return { kind: 'user', bucketKey: `user:${user.id}`, user };
      }
    } catch (error) {
      console.error(
        '[edge-tts] Cloud token lookup failed:',
        error?.message || error,
      );
    }
  }
  return null;
}

function safeCompare(left, right) {
  const a = Buffer.from(String(left), 'utf8');
  const b = Buffer.from(String(right), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function checkRateLimit(bucketKey, maxPerMinute) {
  const limit = maxPerMinute || getRateLimitPerMinute();
  const now = Date.now();
  let bucket = rateBuckets.get(bucketKey);
  if (!bucket || now - bucket.windowStart >= RATE_WINDOW_MS) {
    bucket = { windowStart: now, count: 0 };
    rateBuckets.set(bucketKey, bucket);
  }
  bucket.count += 1;

  if (now - lastRatePruneAt > RATE_WINDOW_MS) {
    lastRatePruneAt = now;
    for (const [key, value] of rateBuckets) {
      if (now - value.windowStart >= RATE_WINDOW_MS) {
        rateBuckets.delete(key);
      }
    }
  }

  if (bucket.count > limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((bucket.windowStart + RATE_WINDOW_MS - now) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

function readRequestBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let isSettled = false;
    req.on('data', (chunk) => {
      if (isSettled) return;
      size += chunk.length;
      if (size > maxBytes) {
        isSettled = true;
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (isSettled) return;
      isSettled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', (error) => {
      if (isSettled) return;
      isSettled = true;
      reject(error);
    });
  });
}

function parseSpeechPayload(rawBody, searchParams) {
  let body = {};
  if (rawBody) {
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { error: 'Request body must be a JSON object' };
      }
      body = parsed;
    } catch {
      return { error: 'Invalid JSON body' };
    }
  }

  const rawInput =
    body.input ??
    body.text ??
    searchParams.get('input') ??
    searchParams.get('text') ??
    '';
  if (typeof rawInput !== 'string') {
    return { error: 'input must be a string' };
  }
  const input = rawInput.trim();
  if (!input) {
    return { error: 'input (text) is required' };
  }
  if (input.length > MAX_INPUT_CHARACTERS) {
    return {
      error: `input must be at most ${MAX_INPUT_CHARACTERS} characters`,
    };
  }
  // Microsoft Edge read-aloud accepts at most 4096 UTF-8 bytes of escaped
  // text per SSML request (upstream edge-tts splits on that byte boundary),
  // so multi-byte text such as CJK can exceed the limit well below 4096 chars.
  if (measureEdgeTextBytes(input) > MAX_TEXT_BYTES) {
    return {
      error:
        `input must be at most ${MAX_TEXT_BYTES} UTF-8 bytes after XML escaping ` +
        '(Edge TTS single-request limit)',
    };
  }

  const rawVoice = body.voice ?? searchParams.get('voice') ?? DEFAULT_VOICE;
  if (typeof rawVoice !== 'string' || !VOICE_PATTERN.test(rawVoice.trim())) {
    return {
      error: 'voice must be a valid Edge TTS voice name (letters, digits, dashes)',
    };
  }
  const voice = rawVoice.trim();

  const rawFormat = String(
    body.response_format ?? searchParams.get('response_format') ?? 'mp3',
  ).toLowerCase();
  if (!ALLOWED_FORMATS.has(rawFormat)) {
    return {
      error: `response_format must be one of: ${[...ALLOWED_FORMATS.keys()].join(', ')}`,
    };
  }

  const rawSpeed = body.speed ?? searchParams.get('speed') ?? 1.0;
  const speed = typeof rawSpeed === 'number' ? rawSpeed : Number(rawSpeed);
  if (!Number.isFinite(speed) || speed < 0.25 || speed > 4.0) {
    return { error: 'speed must be a number between 0.25 and 4.0' };
  }

  const rawModel = body.model ?? 'tts-1';
  const model =
    typeof rawModel === 'string' && rawModel.trim()
      ? rawModel.trim().slice(0, 64)
      : 'tts-1';

  // Voice demo preview: voice-picker "试听" buttons pass preview=true so a
  // signed-in caller can audition an arbitrary voice even when their saved
  // personal preference would otherwise override it. Never forwarded upstream.
  const preview = body.preview === true || searchParams.get('preview') === '1';

  return {
    payload: {
      model,
      input,
      voice,
      response_format: rawFormat,
      speed,
      preview,
    },
  };
}

function buildCacheKey(payload) {
  return crypto
    .createHash('sha256')
    .update(
      [
        payload.model,
        payload.voice,
        payload.response_format,
        payload.speed.toFixed(2),
        payload.input,
      ].join('\u0000'),
    )
    .digest('hex');
}

async function fetchSpeechAudio(payload) {
  try {
    if (resolveTtsMode() === 'upstream') {
      const upstream = await fetchUpstreamSpeech(payload);
      return { ...upstream, engine: 'upstream' };
    }
    return await fetchBuiltinSpeech(payload);
  } catch (error) {
    if (!shouldFallbackToPiper(payload, error)) throw error;
    console.error(
      '[edge-tts] Edge synthesis failed, falling back to Piper:',
      error?.message || error,
    );
    return fetchPiperSpeech(payload);
  }
}

async function fetchBuiltinSpeech(payload) {
  const timeoutMs = isPiperConfigured()
    ? Math.min(getTimeoutMs(), getEdgeAttemptTimeoutMs())
    : getTimeoutMs();
  try {
    const result = await synthesizeEdgeSpeech({
      text: payload.input,
      voice: payload.voice,
      speed: payload.speed,
      format: payload.response_format,
      timeoutMs,
    });
    return {
      audio: result.audio,
      contentType: result.contentType,
      engine: 'edge',
    };
  } catch (error) {
    if (
      error?.code === 'EDGE_UNSUPPORTED_FORMAT' ||
      error?.code === 'EDGE_EMPTY_TEXT' ||
      error?.code === 'EDGE_TEXT_TOO_LONG'
    ) {
      error.upstreamStatus = 400;
      // Surface the reason (e.g. built-in Edge only serves mp3/webm) to the
      // caller instead of reporting it as a 502 upstream outage.
      error.upstreamDetail = String(error.message || '').slice(
        0,
        MAX_UPSTREAM_ERROR_CHARS,
      );
    } else if (error?.statusCode) {
      error.upstreamStatus = error.statusCode;
    }
    throw error;
  }
}

function shouldFallbackToPiper(payload, error) {
  if (!isPiperConfigured()) return false;
  if (!PIPER_FALLBACK_FORMATS.has(payload.response_format)) return false;
  if (error?.code === 'EDGE_EMPTY_TEXT') return false;
  // Microsoft Edge read-aloud rejects WAV/PCM now, but Piper always produces
  // WAV, so a wav request is served by Piper when it is configured.
  if (error?.code === 'EDGE_UNSUPPORTED_FORMAT') return true;
  if (error?.upstreamStatus === 400 || error?.upstreamStatus === 422) return false;
  return true;
}

async function fetchPiperSpeech(payload) {
  try {
    const result = await synthesizePiperSpeech({
      text: payload.input,
      voice: payload.voice,
      speed: payload.speed,
      timeoutMs: getPiperTimeoutMs(),
    });
    return {
      audio: result.audio,
      contentType: result.contentType,
      engine: 'piper',
    };
  } catch (error) {
    if (error?.statusCode) error.upstreamStatus = error.statusCode;
    if (error?.message) error.upstreamDetail = error.message.slice(0, MAX_UPSTREAM_ERROR_CHARS);
    throw error;
  }
}

function resolveTtsMode() {
  const configured = readEnv('EDGE_TTS_MODE', 'auto').toLowerCase();
  if (configured === 'builtin') return 'builtin';
  if (configured === 'upstream') return 'upstream';
  return readEnv('EDGE_TTS_UPSTREAM_URL', '') ? 'upstream' : 'builtin';
}

async function fetchUpstreamSpeech(payload) {
  const upstreamUrl = getUpstreamUrl();
  const upstreamKey = readEnv('EDGE_TTS_UPSTREAM_API_KEY');
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'audio/*',
  };
  if (upstreamKey) {
    headers.Authorization = `Bearer ${upstreamKey}`;
  }

  const response = await fetch(upstreamUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: payload.model,
      input: payload.input,
      voice: payload.voice,
      response_format: payload.response_format,
      speed: payload.speed,
    }),
    signal: AbortSignal.timeout(getTimeoutMs()),
  });

  if (!response.ok) {
    const detail = await response
      .text()
      .catch((error) => {
        console.error(
          '[edge-tts] Failed to read upstream error body:',
          error?.message || error,
        );
        return '';
      });
    const error = new Error(
      `Edge TTS upstream returned HTTP ${response.status}`,
    );
    error.upstreamStatus = response.status;
    error.upstreamDetail = detail.slice(0, MAX_UPSTREAM_ERROR_CHARS);
    throw error;
  }

  const audio = Buffer.from(await response.arrayBuffer());
  if (audio.length === 0) {
    const error = new Error('Edge TTS upstream returned empty audio');
    error.upstreamStatus = 502;
    throw error;
  }
  return {
    audio,
    contentType: response.headers.get('content-type') || '',
  };
}

function logUpstreamFailure(error) {
  const causeCode =
    typeof error?.cause?.code === 'string' ? ` (${error.cause.code})` : '';
  console.error(
    '[edge-tts] Upstream request failed:',
    `${error?.message || error}${causeCode}`,
  );
}

function sendAudioResponse(
  res,
  audio,
  contentType,
  cacheStatus,
  extraHeaders = {},
) {
  res.writeHead(200, {
    'Content-Type': contentType || 'audio/mpeg',
    'Content-Length': audio.length,
    'Cache-Control': 'private, max-age=86400',
    'X-Edge-Tts-Cache': cacheStatus,
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(audio);
}

function sendJsonResponse(res, status, payload, extraHeaders = {}) {
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': raw.length,
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(raw);
}

function getCacheConfig() {
  const configuredDir = readEnv('EDGE_TTS_CACHE_DIR', DEFAULT_CACHE_DIR);
  const dir = path.isAbsolute(configuredDir)
    ? configuredDir
    : path.resolve(SERVER_ROOT, configuredDir);
  const configuredMaxMb = Number(
    readEnv('EDGE_TTS_CACHE_MAX_MB', String(DEFAULT_CACHE_MAX_MB)),
  );
  const maxBytes =
    Number.isFinite(configuredMaxMb) && configuredMaxMb > 0
      ? Math.floor(configuredMaxMb * 1024 * 1024)
      : 0;
  return { dir, maxBytes };
}

function readCachedAudio(cacheConfig, cacheKey, format) {
  const filePath = path.join(cacheConfig.dir, `${cacheKey}.${format}`);
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0) return null;
    if (stat.size > cacheConfig.maxBytes) return null;
    return fs.readFileSync(filePath);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.error(
        '[edge-tts] Failed to read cache file:',
        error?.message || error,
      );
    }
    return null;
  }
}

function writeCachedAudio(cacheConfig, cacheKey, format, audio) {
  if (cacheConfig.maxBytes <= 0 || audio.length > cacheConfig.maxBytes) return;
  const filePath = path.join(cacheConfig.dir, `${cacheKey}.${format}`);
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.mkdirSync(cacheConfig.dir, { recursive: true });
    fs.writeFileSync(tmpPath, audio);
    fs.renameSync(tmpPath, filePath);
  } catch (error) {
    console.error(
      '[edge-tts] Failed to write cache file:',
      error?.message || error,
    );
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch (cleanupError) {
      console.error(
        '[edge-tts] Failed to remove temp cache file:',
        cleanupError?.message || cleanupError,
      );
    }
    return;
  }
  pruneCache(cacheConfig, filePath);
}

function pruneCache(cacheConfig, keepPath) {
  const now = Date.now();
  if (now - lastCachePruneAt < CACHE_PRUNE_INTERVAL_MS) return;
  lastCachePruneAt = now;
  try {
    const entries = [];
    for (const name of fs.readdirSync(cacheConfig.dir)) {
      const fullPath = path.join(cacheConfig.dir, name);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          entries.push({ fullPath, size: stat.size, mtimeMs: stat.mtimeMs });
        }
      } catch (error) {
        if (error?.code !== 'ENOENT') {
          console.error(
            '[edge-tts] Cache stat failed:',
            error?.message || error,
          );
        }
      }
    }
    let total = entries.reduce((sum, entry) => sum + entry.size, 0);
    if (total <= cacheConfig.maxBytes) return;
    entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
    const target = Math.floor(cacheConfig.maxBytes * 0.9);
    for (const entry of entries) {
      if (total <= target) break;
      if (entry.fullPath === keepPath) continue;
      try {
        fs.unlinkSync(entry.fullPath);
        total -= entry.size;
      } catch (error) {
        console.error(
          '[edge-tts] Failed to prune cache file:',
          error?.message || error,
        );
      }
    }
  } catch (error) {
    console.error('[edge-tts] Cache prune failed:', error?.message || error);
  }
}

function getUpstreamUrl() {
  const configured = readEnv('EDGE_TTS_UPSTREAM_URL', DEFAULT_UPSTREAM_URL);
  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Unsupported protocol ${parsed.protocol}`);
    }
    return parsed.toString();
  } catch (error) {
    console.error(
      `[edge-tts] Invalid EDGE_TTS_UPSTREAM_URL "${configured}" (${error?.message || error}); using ${DEFAULT_UPSTREAM_URL}`,
    );
    return DEFAULT_UPSTREAM_URL;
  }
}

function getTimeoutMs() {
  const configured = Number(
    readEnv('EDGE_TTS_TIMEOUT_MS', String(DEFAULT_TIMEOUT_MS)),
  );
  if (Number.isFinite(configured) && configured >= 1000) {
    return Math.floor(configured);
  }
  return DEFAULT_TIMEOUT_MS;
}

function getEdgeAttemptTimeoutMs() {
  const configured = Number(
    readEnv('EDGE_TTS_EDGE_ATTEMPT_MS', String(DEFAULT_EDGE_ATTEMPT_MS)),
  );
  if (Number.isFinite(configured) && configured >= 500) {
    return Math.floor(configured);
  }
  return DEFAULT_EDGE_ATTEMPT_MS;
}

function getPiperTimeoutMs() {
  const configured = Number(
    readEnv('PIPER_TIMEOUT_MS', String(DEFAULT_PIPER_TIMEOUT_MS)),
  );
  if (Number.isFinite(configured) && configured >= 1000) {
    return Math.floor(configured);
  }
  return DEFAULT_PIPER_TIMEOUT_MS;
}

function getRateLimitPerMinute() {
  const configured = Number(
    readEnv(
      'EDGE_TTS_RATE_LIMIT_PER_MIN',
      String(DEFAULT_RATE_LIMIT_PER_MINUTE),
    ),
  );
  if (Number.isFinite(configured) && configured > 0) {
    return Math.floor(configured);
  }
  return DEFAULT_RATE_LIMIT_PER_MINUTE;
}

function readEnv(name, fallback = '') {
  const raw = process.env[name];
  return raw === undefined ? fallback : String(raw).trim();
}
