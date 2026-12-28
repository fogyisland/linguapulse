/**
 * Server-side speech assessment providers for LinguaPulse.
 *
 * Free accounts are assessed locally from the recognized transcript with zero
 * marginal cost, while paid (`pro`) accounts are routed to a configured cloud
 * provider (Microsoft Azure AI Speech Pronunciation Assessment) so third-party
 * API keys never leave the server. When the cloud provider is unavailable,
 * misconfigured or fails, paid requests fall back to local scoring whenever a
 * transcript is available.
 */
import { assessSpeakingTranscript } from './speaking_scorer.js';

export const SPEECH_PROVIDERS = Object.freeze(['local', 'azure']);
export const SPEECH_PLANS = Object.freeze(['free', 'pro']);
export const PAID_PLANS = Object.freeze(['pro']);

const DEFAULT_MAX_AUDIO_BYTES = 1_400_000;
// Azure's short-audio REST API rejects pronunciation-assessment audio longer
// than 30 seconds ("For pronunciation assessment, the audio duration should be
// no more than 30 seconds"). Longer audio needs the Speech SDK continuous mode.
const AZURE_REST_MAX_DURATION_MS = 30_000;
const DEFAULT_MAX_DURATION_MS = AZURE_REST_MAX_DURATION_MS;
const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_RATE_LIMIT_PER_MINUTE = 30;
const RATE_WINDOW_MS = 60_000;
const DEFAULT_ACCENT_TARGET = 'en-US';
const MAX_REFERENCE_CHARS = 2000;
const MAX_SPOKEN_CHARS = 4000;
const MAX_CLIENT_ATTEMPT_ID_CHARS = 128;
const MAX_ERROR_BODY_CHARS = 300;
const SUPPORTED_CLOUD_PROVIDERS = new Set(['azure']);
const warnedUnknownProviders = new Set();
const rateBuckets = new Map();
let lastRatePruneAt = 0;

/** Structured speech assessment failure with an HTTP status and stable code. */
export class SpeechAssessmentError extends Error {
  constructor(message, { statusCode = 500, code = 'speech_error', provider = '' } = {}) {
    super(message);
    this.name = 'SpeechAssessmentError';
    this.statusCode = statusCode;
    this.code = code;
    this.provider = provider;
  }
}

/** Normalizes an arbitrary plan value to `free` or `pro`. */
export function normalizePlan(plan) {
  return String(plan || 'free').trim().toLowerCase() === 'pro' ? 'pro' : 'free';
}

/** Maps a user plan to the billing tier used for provider routing. */
export function resolveSpeechTier(plan) {
  return PAID_PLANS.includes(normalizePlan(plan)) ? 'paid' : 'free';
}

/** Reads speech assessment configuration from environment-like objects. */
export function getSpeechConfig(env = process.env) {
  const providerRaw = readEnv(env, 'SPEECH_PROVIDER').toLowerCase();
  const key = readEnv(env, 'AZURE_SPEECH_KEY');
  const region = readEnv(env, 'AZURE_SPEECH_REGION');
  const endpoint = readEnv(env, 'AZURE_SPEECH_ENDPOINT');
  return {
    providerRaw: providerRaw === 'auto' ? '' : providerRaw,
    azure: {
      key,
      region,
      endpoint,
      configured: Boolean(key && (region || endpoint)),
      enableProsody: isTruthyFlag(
        readEnv(env, 'AZURE_SPEECH_PROSODY', ''),
      ),
    },
    timeoutMs: positiveNumber(env, 'SPEECH_TIMEOUT_MS', DEFAULT_TIMEOUT_MS, 1000, 60_000),
    maxAudioBytes: positiveNumber(
      env,
      'SPEECH_MAX_AUDIO_BYTES',
      DEFAULT_MAX_AUDIO_BYTES,
      1024,
      1_450_000,
    ),
    maxDurationMs: positiveNumber(
      env,
      'SPEECH_MAX_DURATION_MS',
      DEFAULT_MAX_DURATION_MS,
      1000,
      AZURE_REST_MAX_DURATION_MS,
    ),
  };
}

/** Reports which providers and limits are available for a caller's plan. */
export function getSpeechCapabilities({ plan = 'free', env = process.env } = {}) {
  const config = getSpeechConfig(env);
  const normalizedPlan = normalizePlan(plan);
  const tier = resolveSpeechTier(normalizedPlan);
  const cloudProvider = resolveCloudProvider(config);
  return {
    plan: normalizedPlan,
    tier,
    localAvailable: true,
    cloudAvailable: Boolean(cloudProvider),
    cloudProvider: cloudProvider || '',
    providers: cloudProvider ? ['local', cloudProvider] : ['local'],
    defaultProvider: tier === 'paid' && cloudProvider ? cloudProvider : 'local',
    uploadedAudioSupported: Boolean(cloudProvider),
    limits: {
      maxAudioBytes: config.maxAudioBytes,
      maxDurationMs: config.maxDurationMs,
      maxReferenceChars: MAX_REFERENCE_CHARS,
      maxSpokenChars: MAX_SPOKEN_CHARS,
    },
  };
}

/** Normalizes an Azure-style English locale, falling back to en-US. */
export function normalizeAccentTarget(raw) {
  const value = String(raw || '').trim();
  return /^en-[A-Z]{2}$/.test(value) ? value : DEFAULT_ACCENT_TARGET;
}

/** Validates a raw request body into the normalized assessment payload. */
export function parseSpeechRequest(body, config = getSpeechConfig()) {
  try {
    return { ok: true, value: buildSpeechPayload(body, config) };
  } catch (error) {
    if (error instanceof SpeechAssessmentError) {
      return { ok: false, error: error.message, code: error.code };
    }
    throw error;
  }
}

/** Decodes a Base64 (optionally data-URI) audio payload with a byte cap. */
export function decodeAudioBase64(raw, maxBytes = DEFAULT_MAX_AUDIO_BYTES) {
  const text = String(raw || '')
    .trim()
    .replace(/^data:[^,]*;base64,/i, '')
    .replace(/\s+/g, '');
  if (!text) {
    throw new SpeechAssessmentError('audioBase64 不能为空', {
      statusCode: 400,
      code: 'invalid_audio',
    });
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(text) || text.length % 4 !== 0) {
    throw new SpeechAssessmentError('audioBase64 不是有效的 Base64 音频', {
      statusCode: 400,
      code: 'invalid_audio',
    });
  }
  const estimatedBytes = Math.floor((text.length * 3) / 4);
  if (estimatedBytes > maxBytes) {
    throw new SpeechAssessmentError(`音频体积超过上限（${maxBytes} 字节）`, {
      statusCode: 413,
      code: 'audio_too_large',
    });
  }
  const buffer = Buffer.from(text, 'base64');
  if (buffer.length === 0) {
    throw new SpeechAssessmentError('audioBase64 解码后为空', {
      statusCode: 400,
      code: 'invalid_audio',
    });
  }
  return buffer;
}

/** Deterministic local transcript alignment scorer (zero marginal cost). */
export function assessLocally({ referenceText, spokenText, durationMs = 2400 }) {
  const startedAt = Date.now();
  const result = assessSpeakingTranscript({ referenceText, spokenText, durationMs });
  return {
    ...result,
    provider: 'local',
    isCloudResult: false,
    sourceLabel: 'LinguaPulse 本地文本评分',
    latencyMs: Math.max(0, Date.now() - startedAt),
  };
}

/**
 * Runs the full routing pipeline for one speaking assessment request.
 * Free plans always stay local; paid plans prefer the cloud provider and
 * fall back to local scoring (with metadata) when cloud is unavailable or fails.
 */
export async function assessSpeech(input = {}) {
  const config = getSpeechConfig(input.env || process.env);
  const payload = buildSpeechPayload(input, config);
  const tier = resolveSpeechTier(input.plan);
  const cloudProvider = tier === 'paid' ? resolveCloudProvider(config) : '';
  if (!cloudProvider) return assessLocallyOrThrow(payload, { tier, config });
  if (!payload.audioBase64) {
    return cloudFallback(payload, {
      provider: cloudProvider,
      reason: 'audio_missing',
    });
  }
  const audioBuffer = decodeAudioBase64(payload.audioBase64, config.maxAudioBytes);
  try {
    const assessment = await assessWithAzure({
      audioBuffer,
      referenceText: payload.referenceText,
      accentTarget: payload.accentTarget,
      config,
      fetchImpl: input.fetchImpl || fetch,
    });
    return {
      assessment,
      provider: cloudProvider,
      requestedProvider: cloudProvider,
      tier,
      fallback: false,
      fallbackReason: '',
    };
  } catch (error) {
    console.error('[speech] Cloud assessment failed:', error?.message || error);
    return cloudFallback(payload, {
      provider: cloudProvider,
      reason: `cloud_failed:${error?.code || 'request_failed'}`,
      cause: error,
    });
  }
}

/** Calls Azure Pronunciation Assessment and normalizes the response. */
export async function assessWithAzure({
  audioBuffer,
  referenceText,
  accentTarget = DEFAULT_ACCENT_TARGET,
  config,
  fetchImpl = fetch,
}) {
  const azure = config.azure;
  if (!azure || !azure.configured) {
    throw new SpeechAssessmentError('Azure Speech 未配置 API Key 或区域', {
      statusCode: 503,
      code: 'provider_not_configured',
      provider: 'azure',
    });
  }
  const startedAt = Date.now();
  const endpoint = buildAzureEndpoint(azure, normalizeAccentTarget(accentTarget));
  const assessmentHeader = buildAzureAssessmentHeader(
    referenceText,
    azure.enableProsody,
  );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': azure.key,
        'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        Accept: 'application/json',
        'Pronunciation-Assessment': assessmentHeader,
      },
      body: audioBuffer,
      signal: controller.signal,
    });
    if (!response || !response.ok) {
      const detail = await readErrorBody(response);
      throw new SpeechAssessmentError(
        `Azure 评测请求失败（HTTP ${response?.status ?? 'unknown'}）${detail ? ': ' + detail : ''}`,
        {
          statusCode: 502,
          code: `azure_http_${response?.status || 0}`,
          provider: 'azure',
        },
      );
    }
    const payload = await response.json();
    return parseAzureAssessment(payload, Math.max(0, Date.now() - startedAt));
  } catch (error) {
    throw mapAzureError(error);
  } finally {
    clearTimeout(timer);
  }
}

/** Parses Azure's detailed pronunciation JSON into the portal assessment shape. */
export function parseAzureAssessment(payload, latencyMs = 0) {
  const bestList = Array.isArray(payload?.NBest) ? payload.NBest : [];
  if (bestList.length === 0) {
    throw new SpeechAssessmentError('Azure 未返回有效的语音识别结果', {
      statusCode: 502,
      code: 'empty_result',
      provider: 'azure',
    });
  }
  const best = isPlainObject(bestList[0]) ? bestList[0] : {};
  const pa = extractAzureAssessment(best);
  const words = (Array.isArray(best.Words) ? best.Words : []).map(mapAzureWord);
  const weakPhonemes = collectWeakPhonemes(words);
  const completenessScore = toScore(pa.CompletenessScore);
  return {
    overallScore: toScore(pa.PronScore),
    accuracyScore: toScore(pa.AccuracyScore),
    fluencyScore: toScore(pa.FluencyScore),
    completenessScore,
    prosodyScore: toScore(pa.ProsodyScore),
    recognizedText: String(best.Display || payload?.DisplayText || '').trim(),
    matchedWords: words.filter(isMatchedWord).length,
    totalWords: words.length,
    words,
    weakPhonemes,
    coachingTip: buildCoachingTip(completenessScore, weakPhonemes),
    provider: 'azure',
    isCloudResult: true,
    sourceLabel: 'Azure AI Speech',
    latencyMs,
  };
}

/** Reports the current fixed-window assessment rate limit per caller. */
export function getSpeechRateLimit(env = process.env) {
  const configured = Number(
    readEnv(env, 'SPEECH_RATE_LIMIT_PER_MIN', String(DEFAULT_RATE_LIMIT_PER_MINUTE)),
  );
  if (Number.isFinite(configured) && configured > 0) {
    return Math.floor(configured);
  }
  return DEFAULT_RATE_LIMIT_PER_MINUTE;
}

/** Fixed-window per-caller rate limiter for speech assessment requests. */
export function checkSpeechRateLimit(bucketKey, env = process.env) {
  const limit = getSpeechRateLimit(env);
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
      if (now - value.windowStart >= RATE_WINDOW_MS) rateBuckets.delete(key);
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

/** Clears rate limit buckets (used by tests). */
export function resetSpeechRateLimit() {
  rateBuckets.clear();
  lastRatePruneAt = 0;
}

/** Validates and normalizes the fields shared by preview and assessment calls. */
function buildSpeechPayload(body, config) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw invalidRequest('请求内容格式无效');
  }
  const referenceText = String(body.referenceText || '').trim();
  if (!referenceText) throw invalidRequest('referenceText 不能为空');
  if (referenceText.length > MAX_REFERENCE_CHARS) {
    throw invalidRequest(`referenceText 不能超过 ${MAX_REFERENCE_CHARS} 个字符`);
  }
  const spokenText = String(body.spokenText || '').trim().slice(0, MAX_SPOKEN_CHARS);
  const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  if (!spokenText && !audioBase64) {
    throw invalidRequest('请提供 spokenText 或 audioBase64');
  }
  const durationMs = normalizeDurationMs(body.durationMs, config.maxDurationMs);
  return {
    referenceText,
    spokenText,
    audioBase64,
    durationMs,
    accentTarget: normalizeAccentTarget(body.accentTarget),
    ...buildAttemptMeta(body),
  };
}

/** Validates the speaking duration used by local fluency estimation. */
function normalizeDurationMs(rawValue, maxDurationMs) {
  const rawDuration = Number(rawValue);
  const durationMs =
    Number.isFinite(rawDuration) && rawDuration > 0 ? Math.round(rawDuration) : 2400;
  if (durationMs > maxDurationMs) {
    throw invalidRequest(`durationMs 不能超过 ${maxDurationMs}`);
  }
  return durationMs;
}

/** Collects the attempt metadata recorded alongside an assessment. */
function buildAttemptMeta(body) {
  return {
    clientAttemptId: String(body.clientAttemptId || '')
      .trim()
      .slice(0, MAX_CLIENT_ATTEMPT_ID_CHARS),
    sentenceId: String(body.sentenceId || 'custom').trim().slice(0, 128) || 'custom',
    difficulty: String(body.difficulty || 'B1').trim().toUpperCase().slice(0, 8) || 'B1',
    localDate:
      typeof body.localDate === 'string' ? body.localDate.trim().slice(0, 16) : '',
  };
}

function invalidRequest(message) {
  return new SpeechAssessmentError(message, { statusCode: 400, code: 'invalid_request' });
}

/** Local-only outcome for free plans or unconfigured paid plans. */
function assessLocallyOrThrow(payload, { tier, config }) {
  if (!payload.spokenText) {
    throw new SpeechAssessmentError(
      '本地评测需要提供 spokenText（端侧语音识别文本）',
      { statusCode: 400, code: 'spoken_text_required' },
    );
  }
  const intent = tier === 'paid' ? describeCloudIntent(config) : null;
  return {
    assessment: assessLocally(payload),
    provider: 'local',
    requestedProvider: intent ? intent.requestedProvider : '',
    tier,
    fallback: Boolean(intent),
    fallbackReason: intent ? intent.fallbackReason : '',
  };
}

/** Falls back to local scoring when cloud is skipped or fails. */
function cloudFallback(payload, { provider, reason, cause = null }) {
  if (!payload.spokenText) {
    if (cause instanceof SpeechAssessmentError) throw cause;
    throw new SpeechAssessmentError('云端评测失败，且未提供 spokenText 可回退本地评分', {
      statusCode: 502,
      code: 'cloud_failed',
      provider,
    });
  }
  console.warn(`[speech] Falling back to local scoring (${provider}: ${reason})`);
  return {
    assessment: assessLocally(payload),
    provider: 'local',
    requestedProvider: provider,
    tier: 'paid',
    fallback: true,
    fallbackReason: reason,
  };
}

/** Resolves the configured cloud provider name, or '' when unavailable. */
function resolveCloudProvider(config) {
  if (config.providerRaw === 'local') return '';
  if (config.providerRaw && !SUPPORTED_CLOUD_PROVIDERS.has(config.providerRaw)) {
    if (!warnedUnknownProviders.has(config.providerRaw)) {
      warnedUnknownProviders.add(config.providerRaw);
      console.warn(
        `[speech] Unsupported SPEECH_PROVIDER "${config.providerRaw}"; cloud assessment disabled`,
      );
    }
    return '';
  }
  return config.azure.configured ? 'azure' : '';
}

/** Describes which paid cloud provider was requested and why it was skipped. */
function describeCloudIntent(config) {
  if (config.providerRaw === 'local') {
    return { requestedProvider: '', fallbackReason: 'cloud_disabled' };
  }
  if (config.providerRaw && !SUPPORTED_CLOUD_PROVIDERS.has(config.providerRaw)) {
    return { requestedProvider: config.providerRaw, fallbackReason: 'unsupported_provider' };
  }
  return { requestedProvider: 'azure', fallbackReason: 'cloud_not_configured' };
}

/** Builds the Azure pronunciation assessment endpoint URL. */
function buildAzureEndpoint(azure, locale) {
  const base =
    azure.endpoint ||
    `https://${azure.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1`;
  let parsed;
  try {
    parsed = new URL(base);
  } catch (error) {
    throw new SpeechAssessmentError(
      `AZURE_SPEECH_ENDPOINT 无效：${error?.message || error}`,
      { statusCode: 503, code: 'provider_config_invalid', provider: 'azure' },
    );
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new SpeechAssessmentError(
      `AZURE_SPEECH_ENDPOINT 仅支持 http(s)：${parsed.protocol}`,
      { statusCode: 503, code: 'provider_config_invalid', provider: 'azure' },
    );
  }
  if (parsed.pathname === '/' || parsed.pathname === '') {
    parsed.pathname = '/speech/recognition/conversation/cognitiveservices/v1';
  }
  parsed.searchParams.set('language', locale);
  parsed.searchParams.set('format', 'detailed');
  return parsed.toString();
}

/** Builds the Base64-encoded Pronunciation-Assessment header payload. */
function buildAzureAssessmentHeader(referenceText, enableProsody = false) {
  const payload = {
    ReferenceText: referenceText,
    GradingSystem: 'HundredMark',
    Granularity: 'Phoneme',
    Dimension: 'Comprehensive',
    EnableMiscue: true,
    EnableProsodyAssessment: Boolean(enableProsody),
  };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
}

/**
 * Reads pronunciation scores from either response shape Azure uses: the
 * short-audio REST API flattens them onto the NBest/word/phoneme object,
 * while SDK-style payloads nest them under `PronunciationAssessment`.
 */
function extractAzureAssessment(raw) {
  const map = isPlainObject(raw) ? raw : {};
  const nested = isPlainObject(map.PronunciationAssessment)
    ? map.PronunciationAssessment
    : {};
  return {
    AccuracyScore: nested.AccuracyScore ?? map.AccuracyScore,
    FluencyScore: nested.FluencyScore ?? map.FluencyScore,
    CompletenessScore: nested.CompletenessScore ?? map.CompletenessScore,
    ProsodyScore: nested.ProsodyScore ?? map.ProsodyScore,
    PronScore: nested.PronScore ?? map.PronScore,
    ErrorType: nested.ErrorType ?? map.ErrorType,
  };
}

/** Maps one Azure word entry into the portal word evaluation shape. */
function mapAzureWord(raw) {
  const wordMap = isPlainObject(raw) ? raw : {};
  const wordPa = extractAzureAssessment(wordMap);
  const phonemes = (Array.isArray(wordMap.Phonemes) ? wordMap.Phonemes : []).map(
    mapAzurePhoneme,
  );
  return {
    word: String(wordMap.Word || ''),
    accuracyScore: toScore(wordPa.AccuracyScore),
    errorType: String(wordPa.ErrorType || 'None'),
    phonemes,
  };
}

/** Maps one Azure phoneme entry into a `/symbol/` evaluation. */
function mapAzurePhoneme(raw) {
  const phonemeMap = isPlainObject(raw) ? raw : {};
  const phonemePa = extractAzureAssessment(phonemeMap);
  const rawSymbol = String(phonemeMap.Phoneme || '');
  return {
    symbol: rawSymbol ? `/${rawSymbol.replace(/^\/|\/$/g, '')}/` : '//',
    accuracyScore: toScore(phonemePa.AccuracyScore),
    errorType: phonemePa.ErrorType ? String(phonemePa.ErrorType) : 'None',
  };
}

/** Collects unique phoneme symbols scoring below 70. */
function collectWeakPhonemes(words) {
  const weak = [];
  for (const word of words) {
    for (const phoneme of word.phonemes) {
      if (phoneme.accuracyScore < 70 && !weak.includes(phoneme.symbol)) {
        weak.push(phoneme.symbol);
      }
    }
  }
  return weak;
}

/** Counts well-pronounced words (`None` error and >= 75 accuracy). */
function isMatchedWord(word) {
  return word.errorType === 'None' && word.accuracyScore >= 75;
}

/** Builds a concise coaching tip shared by cloud assessments. */
function buildCoachingTip(completenessScore, weakPhonemes) {
  let tip = '发音清晰自然，可以尝试加速至母语者连读节奏！';
  if (completenessScore < 80) {
    tip = '检测到部分漏词，建议先放慢语速完整跟读每个实词。';
  } else if (weakPhonemes.length > 0) {
    tip = `重点关注低分音素 ${weakPhonemes.slice(0, 3).join(' ')}，点击下方标红单词可查看拆解。`;
  }
  return tip;
}

/** Maps unexpected Azure transport errors to structured speech errors. */
function mapAzureError(error) {
  if (error instanceof SpeechAssessmentError) return error;
  if (error?.name === 'AbortError') {
    return new SpeechAssessmentError('Azure 评测请求超时', {
      statusCode: 504,
      code: 'timeout',
      provider: 'azure',
    });
  }
  return new SpeechAssessmentError(`Azure 评测请求异常：${error?.message || error}`, {
    statusCode: 502,
    code: 'network_error',
    provider: 'azure',
  });
}

/** Reads a truncated error body without ever throwing. */
async function readErrorBody(response) {
  if (!response || typeof response.text !== 'function') return '';
  try {
    const text = String(await response.text() || '').trim();
    return text.slice(0, MAX_ERROR_BODY_CHARS);
  } catch (error) {
    console.warn('[speech] Failed to read Azure error body:', error?.message || error);
    return '';
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(Math.min(100, Math.max(0, numeric)) * 10) / 10;
}

function readEnv(env, name, fallback = '') {
  const raw = env ? env[name] : undefined;
  return raw === undefined || raw === null ? fallback : String(raw).trim();
}

function positiveNumber(env, name, fallback, min, max) {
  const configured = Number(readEnv(env, name, ''));
  if (!Number.isFinite(configured) || configured <= 0) return fallback;
  return Math.min(max, Math.max(min, Math.floor(configured)));
}

function isTruthyFlag(raw) {
  return ['1', 'true', 'yes', 'on'].includes(String(raw || '').trim().toLowerCase());
}