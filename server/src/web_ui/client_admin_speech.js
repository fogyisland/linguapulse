/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: speech assessment runtime settings
   Provider choice (auto / local / azure), Azure region & endpoint, prosody
   switch and upload limits are stored in `siteSettings.speech` and override
   `.env` on the next request. The subscription key is write-only: the API
   returns only `hasKey` + masked suffix, and the form never prefills it.
   ========================================================================== */

const ADMIN_SPEECH_PROVIDER_LABELS = {
  auto: '自动（检测到 Azure 配置时优先云端，失败回退本地）',
  local: '仅本地评分（禁用云端，零云端费用）',
  azure: 'Azure 语音评测（失败仍回退本地）',
};
const ADMIN_SPEECH_SOURCE_LABELS = {
  db: '数据库',
  env: '.env',
  default: '默认值',
  none: '未配置',
};
const ADMIN_SPEECH_LIMIT_DEFAULTS = {
  timeoutMs: { min: 1000, max: 60000, fallback: 20000, label: '评测超时（毫秒）' },
  maxAudioBytes: { min: 1024, max: 1450000, fallback: 1400000, label: '音频上限（字节）' },
  maxDurationMs: { min: 1000, max: 30000, fallback: 30000, label: '时长上限（毫秒）' },
};

/** Formats a source tag such as “数据库 / .env / 默认值”. */
function adminSpeechSourceTag(source) {
  return '<span class="tag admin-speech-source">' + esc(ADMIN_SPEECH_SOURCE_LABELS[source] || source || '默认值') + '</span>';
}

/** Loads the admin-safe speech settings view (never includes the raw key). */
async function loadAdminSpeechSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.speech;
  if (st.loading) return;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载语音评测配置…');
  try {
    const data = await api('/api/admin/speech', {
      signal: controller ? controller.signal : undefined,
    });
    if (requestId !== st.requestId) return;
    st.data = data && data.speech ? data.speech : {};
    st.storageType = data && data.storageType ? data.storageType : 'json';
    renderAdminSpeechSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载语音评测配置失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

/** Builds the runtime settings form from the masked server view. */
function adminSpeechFormHtml(view) {
  const key = view.key && typeof view.key === 'object' ? view.key : {};
  const limits = view.limits && typeof view.limits === 'object' ? view.limits : {};
  const limitMeta = function (name) {
    return limits[name] && typeof limits[name] === 'object'
      ? limits[name]
      : ADMIN_SPEECH_LIMIT_DEFAULTS[name];
  };
  const timeout = limitMeta('timeoutMs');
  const audio = limitMeta('maxAudioBytes');
  const duration = limitMeta('maxDurationMs');
  const keyPlaceholder = key.hasKey
    ? '留空表示不修改当前 Key（当前：' + (key.masked || '已保存') + '，来源：' +
      (ADMIN_SPEECH_SOURCE_LABELS[key.source] || key.source || '未配置') + '）'
    : '尚未配置 Azure 订阅 Key，填写后保存即可启用（不会回显）';
  const providerPairs = ['auto', 'local', 'azure'].map(function (value) {
    return [value, ADMIN_SPEECH_PROVIDER_LABELS[value]];
  });
  return '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">口语评测运行时配置</h3>' +
    '<p class="small muted au-note">保存后立即作用于「能力查询」与「口语评测」接口，无需重启服务。默认策略是零云端费用：Provider 为自动时，仅当 Azure Key 与区域/终结点可用且调用者使用 Pro 套餐才尝试云端，云端不可用或失败时自动回退本地评分；押韵/韵律评分（Prosody）默认关闭。数据库显式保存的值覆盖 .env；数据库未配置 Key 时会继续回退到 .env 中的 Key。</p>' +
    '<div class="callout">' +
      '<strong>Key 安全说明：</strong>Azure 订阅 Key 只写不回显，接口仅返回是否已配置与末尾 4 位掩码；Key 不会写入审计日志、响应或页面源码。服务器日志与文档中也不应记录 Key 明文。' +
    '</div>' +
    '<form class="admin-form" id="adminSpeechForm" data-admin-submit="saveAdminSpeech">' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminSpeechProvider"><span>评测提供商 ' + adminSpeechSourceTag(view.providerSource) + '</span>' +
          '<select id="adminSpeechProvider">' + adminOptions(providerPairs, view.provider || 'auto') + '</select></label>' +
        '<label class="form-row" for="adminSpeechRegion"><span>Azure 区域（如 eastasia，可留空） ' + adminSpeechSourceTag(view.regionSource) + '</span>' +
          '<input id="adminSpeechRegion" type="text" maxlength="64" placeholder="eastasia" value="' + esc(view.region || '') + '" /></label>' +
        '<label class="form-row" for="adminSpeechEndpoint"><span>Azure 终结点（http/https，可留空） ' + adminSpeechSourceTag(view.endpointSource) + '</span>' +
          '<input id="adminSpeechEndpoint" type="url" maxlength="300" placeholder="https://eastasia.stt.speech.microsoft.com/" value="' + esc(view.endpoint || '') + '" /></label>' +
        '<label class="row admin-policy-toggle" for="adminSpeechProsody">' +
          '<input id="adminSpeechProsody" type="checkbox"' + (view.prosody ? ' checked' : '') + ' />' +
          '<span>启用 Prosody 韵律评分（默认关闭，会产生额外云端费用） ' + adminSpeechSourceTag(view.prosodySource) + '</span></label>' +
        '<label class="form-row" for="adminSpeechTimeoutMs"><span>' + esc(timeout.label || '评测超时（毫秒）') + '（' + esc(String(timeout.min)) + '–' + esc(String(timeout.max)) + '） ' + adminSpeechSourceTag(view.limitSources && view.limitSources.timeoutMs) + '</span>' +
          '<input id="adminSpeechTimeoutMs" type="number" min="' + esc(String(timeout.min)) + '" max="' + esc(String(timeout.max)) + '" step="1" value="' + esc(String(view.timeoutMs || timeout.fallback)) + '" required /></label>' +
        '<label class="form-row" for="adminSpeechMaxAudioBytes"><span>' + esc(audio.label || '音频上限（字节）') + '（' + esc(String(audio.min)) + '–' + esc(String(audio.max)) + '） ' + adminSpeechSourceTag(view.limitSources && view.limitSources.maxAudioBytes) + '</span>' +
          '<input id="adminSpeechMaxAudioBytes" type="number" min="' + esc(String(audio.min)) + '" max="' + esc(String(audio.max)) + '" step="1" value="' + esc(String(view.maxAudioBytes || audio.fallback)) + '" required /></label>' +
        '<label class="form-row" for="adminSpeechMaxDurationMs"><span>' + esc(duration.label || '时长上限（毫秒）') + '（' + esc(String(duration.min)) + '–' + esc(String(duration.max)) + '） ' + adminSpeechSourceTag(view.limitSources && view.limitSources.maxDurationMs) + '</span>' +
          '<input id="adminSpeechMaxDurationMs" type="number" min="' + esc(String(duration.min)) + '" max="' + esc(String(duration.max)) + '" step="1" value="' + esc(String(view.maxDurationMs || duration.fallback)) + '" required /></label>' +
      '</div>' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminSpeechKey"><span>Azure 订阅 Key（只写不回显） ' + adminSpeechSourceTag(key.source) + '</span>' +
          '<input id="adminSpeechKey" type="password" maxlength="512" autocomplete="new-password" placeholder="' + esc(keyPlaceholder) + '" /></label>' +
        '<label class="row admin-policy-toggle" for="adminSpeechClearKey">' +
          '<input id="adminSpeechClearKey" type="checkbox" />' +
          '<span>清除数据库中已保存的 Key（清除后回退 .env；若 .env 有 Key 仍会使用）</span></label>' +
      '</div>' +
      '<div class="admin-kv-grid">' +
        '<div class="admin-kv"><div class="k">Azure 云端状态</div><div class="v">' + (view.cloudConfigured ? '已配置，可用于 Pro 云端评测' : '未配置（仅本地评分）') + '</div></div>' +
        '<div class="admin-kv"><div class="k">当前 Key</div><div class="v">' + (key.hasKey ? '已配置 ' + esc(key.masked || '') + '（' + esc(ADMIN_SPEECH_SOURCE_LABELS[key.source] || key.source || '') + '）' : '未配置') + '</div></div>' +
        '<div class="admin-kv"><div class="k">最近更新</div><div class="v">' + esc(adminFormatDateTime(view.updatedAt)) + '</div></div>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="submit" class="btn-primary btn-sm" id="adminSpeechSaveBtn">保存语音评测配置</button>' +
      '</div>' +
    '</form>' +
  '</div>';
}

/** Paints the speech configuration panel. */
function renderAdminSpeechSection() {
  const box = $id('adminContent');
  if (!box) return;
  const view = adminState.speech.data || {};
  box.innerHTML = adminSpeechFormHtml(view) +
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">配置优先级与回退</h3>' +
      '<p class="small muted au-note-sm">存储引擎：' + esc(adminState.speech.storageType === 'mysql' ? 'MySQL' : 'JSON') +
        '。以下顺序决定最终生效值：</p>' +
      '<div class="cue-item"><strong>1. 数据库配置</strong>：本页保存的 Provider、区域、终结点、Key、Prosody 与上传限制。</div>' +
      '<div class="cue-item"><strong>2. 环境变量</strong>：SPEECH_PROVIDER、AZURE_SPEECH_KEY、AZURE_SPEECH_REGION、AZURE_SPEECH_ENDPOINT、AZURE_SPEECH_PROSODY 及 SPEECH_TIMEOUT_MS / SPEECH_MAX_AUDIO_BYTES / SPEECH_MAX_DURATION_MS。</div>' +
      '<div class="cue-item"><strong>3. 安全回退</strong>：云端未配置、超时、返回错误或响应异常时，Pro 用户会回退到本地评分并在响应中标记 fallback；免费用户始终使用本地评分。</div>' +
    '</div>';
}

/** Reads an integer input field and reports it as NaN when invalid. */
function adminSpeechReadInt(id) {
  const el = $id(id);
  if (!el || String(el.value).trim() === '') return NaN;
  return Number(el.value);
}

/** Saves speech settings; blank key preserves the existing secret. */
async function saveAdminSpeech() {
  const providerEl = $id('adminSpeechProvider');
  const regionEl = $id('adminSpeechRegion');
  const endpointEl = $id('adminSpeechEndpoint');
  const prosodyEl = $id('adminSpeechProsody');
  const keyEl = $id('adminSpeechKey');
  const clearEl = $id('adminSpeechClearKey');
  if (!providerEl) return;
  const timeoutMs = adminSpeechReadInt('adminSpeechTimeoutMs');
  const maxAudioBytes = adminSpeechReadInt('adminSpeechMaxAudioBytes');
  const maxDurationMs = adminSpeechReadInt('adminSpeechMaxDurationMs');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 60000) {
    toast('评测超时必须是 1000–60000 之间的整数', 'warn');
    return;
  }
  if (!Number.isInteger(maxAudioBytes) || maxAudioBytes < 1024 || maxAudioBytes > 1450000) {
    toast('音频上限必须是 1024–1450000 之间的整数', 'warn');
    return;
  }
  if (!Number.isInteger(maxDurationMs) || maxDurationMs < 1000 || maxDurationMs > 30000) {
    toast('时长上限必须是 1000–30000 之间的整数', 'warn');
    return;
  }
  const newKey = keyEl ? String(keyEl.value || '').trim() : '';
  const clearKey = Boolean(clearEl && clearEl.checked);
  if (clearKey && newKey) {
    toast('不能同时填写新 Key 并勾选清除已保存 Key', 'warn');
    return;
  }
  if (newKey && (newKey.length > 512 || /\s/.test(newKey))) {
    toast('Azure Key 最多 512 个字符且不能包含空白字符', 'warn');
    return;
  }
  const endpoint = endpointEl ? String(endpointEl.value || '').trim() : '';
  if (endpoint && !/^https?:\/\//i.test(endpoint)) {
    toast('Azure 终结点必须以 http:// 或 https:// 开头', 'warn');
    return;
  }
  const payload = {
    provider: providerEl.value,
    region: regionEl ? String(regionEl.value || '').trim().toLowerCase() : '',
    endpoint: endpoint,
    prosody: Boolean(prosodyEl && prosodyEl.checked),
    timeoutMs: timeoutMs,
    maxAudioBytes: maxAudioBytes,
    maxDurationMs: maxDurationMs,
  };
  if (clearKey) payload.clearKey = true;
  else if (newKey) payload.key = newKey;
  const btn = $id('adminSpeechSaveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/speech', { method: 'PUT', body: payload });
    adminState.speech.data = data && data.speech ? data.speech : adminState.speech.data;
    toast('语音评测配置已保存，立即生效', 'ok');
    renderAdminSpeechSection();
  } catch (err) {
    toast('保存语音评测配置失败：' + (err && err.message ? err.message : '未知错误'), 'err');
    setLoading(btn, false);
  }
}