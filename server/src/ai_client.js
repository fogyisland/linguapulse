/**
 * AI service settings + OpenAI-compatible chat client.
 *
 * The administrator configures a single "OpenAI-compatible" endpoint in the
 * web console (works with DeepSeek, Qwen, Moonshot, Gemini's compatibility
 * layer, self-hosted Ollama/vLLM gateways, etc.). Credentials live in
 * `siteSettings.ai` and the plaintext API key NEVER leaves the server:
 * admin reads get a masked view, writes may keep or clear the stored key,
 * and every mutation is recorded in the administrator audit trail.
 */

const ALLOWED_PROVIDERS = new Set(['openai-compatible']);

const DEFAULT_TIMEOUT_MS = 20000;
const MAX_CHAT_TOKENS = 4096;

/**
 * Reads and normalises the stored AI settings. Missing fields fall back to
 * sensible defaults; an invalid shape yields a disabled runtime instead of
 * throwing so callers never crash because of a bad console edit.
 */
export async function readAiSettings(store) {
  let raw = null;
  try {
    const settings = await store.getSiteSettings();
    raw = settings && typeof settings.ai === 'object' ? settings.ai : null;
  } catch (error) {
    console.error('[ai] Failed to read AI settings:', error?.message || error);
    raw = null;
  }
  const apiKey = typeof raw?.apiKey === 'string' ? raw.apiKey.trim() : '';
  const baseUrl = typeof raw?.baseUrl === 'string' ? raw.baseUrl.trim().replace(/\/+$/, '') : '';
  const provider = ALLOWED_PROVIDERS.has(raw?.provider) ? raw.provider : 'openai-compatible';
  const model = typeof raw?.model === 'string' ? raw.model.trim().slice(0, 120) : '';
  return {
    enabled: raw?.enabled === true,
    provider,
    baseUrl,
    model,
    apiKey,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

/** Masked view for admin GET responses — the plaintext key never round-trips. */
export function maskAiSettings(ai) {
  const last4 = ai.apiKey ? ai.apiKey.slice(-4) : '';
  return {
    enabled: ai.enabled,
    provider: ai.provider,
    baseUrl: ai.baseUrl,
    model: ai.model,
    hasApiKey: Boolean(ai.apiKey),
    apiKeyLast4: last4,
    updatedAt: ai.updatedAt,
  };
}

/**
 * Validates an admin settings patch. Returns { ok, ai } on success (with
 * `apiKey` resolved: '' means "keep the stored key") or { ok: false, error }.
 */
export function normalizeAiSettingsPatch(patch, current) {
  if (!patch || typeof patch !== 'object') return { ok: false, error: '缺少 AI 设置内容' };
  const provider = ALLOWED_PROVIDERS.has(patch.provider) ? patch.provider : 'openai-compatible';
  const baseUrl = String(patch.baseUrl ?? current?.baseUrl ?? '')
    .trim()
    .replace(/\/+$/, '');
  if (baseUrl && !/^https?:\/\/.+/i.test(baseUrl)) {
    return { ok: false, error: 'Base URL 必须以 http(s):// 开头' };
  }
  const model = String(patch.model ?? current?.model ?? '').trim().slice(0, 120);
  if (model && !/^[A-Za-z0-9._:/-]{1,120}$/.test(model)) {
    return { ok: false, error: '模型名称包含非法字符' };
  }
  let apiKey;
  if (patch.apiKey === '__clear__') {
    apiKey = '';
  } else if (typeof patch.apiKey === 'string' && patch.apiKey.trim() !== '') {
    apiKey = patch.apiKey.trim();
  } else {
    apiKey = current?.apiKey || '';
  }
  return {
    ok: true,
    ai: {
      enabled: patch.enabled === true,
      provider,
      baseUrl,
      model,
      apiKey,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Single chat completion against the configured OpenAI-compatible endpoint.
 * Throws an Error with a short, user-facing message on any failure (network,
 * non-200, malformed payload) — callers surface it to the admin console.
 */
export async function chatCompletion(ai, messages, { maxTokens = 512, temperature = 0.7, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (!ai || !ai.enabled) throw new Error('AI 服务未启用');
  if (!ai.baseUrl || !ai.model) throw new Error('AI 服务配置不完整（需要 Base URL 与模型名）');
  if (!Array.isArray(messages) || messages.length === 0) throw new Error('消息列表为空');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1000, timeoutMs));
  let payload;
  try {
    const response = await fetch(`${ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey}`,
      },
      body: JSON.stringify({
        model: ai.model,
        messages,
        max_tokens: Math.min(MAX_CHAT_TOKENS, Math.max(1, Math.trunc(maxTokens))),
        temperature,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`上游返回 ${response.status}${text ? '：' + text.slice(0, 180) : ''}`);
    }
    payload = await response.json();
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('AI 上游响应超时');
    throw new Error(error?.message || 'AI 请求失败');
  } finally {
    clearTimeout(timer);
  }
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('AI 上游返回格式异常（缺少 choices[0].message.content）');
  return {
    content,
    model: payload?.model || ai.model,
    usage: payload?.usage || null,
  };
}

/** Connectivity test used by the console "测试连接" button. */
export async function testAiConnection(ai) {
  const startedAt = Date.now();
  const result = await chatCompletion(
    ai,
    [
      { role: 'system', content: 'You are a connectivity probe. Reply with exactly: pong' },
      { role: 'user', content: 'ping' },
    ],
    { maxTokens: 8, temperature: 0, timeoutMs: DEFAULT_TIMEOUT_MS },
  );
  return {
    latencyMs: Date.now() - startedAt,
    model: result.model,
    sample: String(result.content || '').trim().slice(0, 40),
  };
}
