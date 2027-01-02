/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: content proofing & site settings
   Picture-book list with reader shortcut, site identity/voice settings and
   registration/maintenance runtime policy forms.
   ========================================================================== */

/* ---------- Admin: picture-book content ---------- */
async function loadAdminContentSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.content;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  const signal = controller ? controller.signal : undefined;
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载内容库…');
  try {
    const params = new URLSearchParams({
      q: st.q,
      level: st.level,
      limit: String(st.limit),
      offset: String(st.offset),
    });
    const result = await Promise.all([
      api('/api/admin/content/status', { signal }),
      api('/api/admin/content/stories?' + params.toString(), { signal }),
    ]);
    if (requestId !== st.requestId) return;
    st.status = result[0];
    const data = result[1];
    st.total = Number(data.total) || 0;
    st.items = Array.isArray(data.items) ? data.items : [];
    if (st.offset > 0 && st.items.length === 0 && st.total > 0) {
      st.offset = Math.max(0, Math.floor((st.total - 1) / st.limit) * st.limit);
      st.loading = false;
      return loadAdminContentSection();
    }
    renderAdminContentSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载内容库失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminContentCalloutHtml(status, editable) {
  return editable
    ? '<div class="callout tip"><strong>内容校对可用：</strong>点击下方任意绘本的「前往校对」在阅读器中打开，再点工具栏「校对」即可修改当前页句子或绘本信息；保存后立即写入 MySQL 并记录审计日志。</div>'
    : '<div class="callout warn"><strong>当前内容库为只读种子：</strong>' +
      esc(status.reason || 'JSON 存储模式下无法在线修改绘本，请切换到 MySQL 存储。') + '</div>';
}

function adminContentStatsHtml(status, summary, byLevel, editable) {
  const storageLabel = status.storageType === 'mysql' ? 'MySQL' : 'JSON';
  const seedText = status.seedInfo && status.seedInfo.contentVersion
    ? ('种子 v' + status.seedInfo.contentVersion + (status.seedInfo.importedAt ? ' · 导入于 ' + adminFormatDateTime(status.seedInfo.importedAt) : ''))
    : '未记录种子信息';
  return '<div class="admin-stat-grid">' +
    adminStatCard('绘本总数', summary.total ?? 0, 'A2 ' + (byLevel.A2 || 0) + ' · B1 ' + (byLevel.B1 || 0) +
      ' · B2 ' + (byLevel.B2 || 0) + ' · C1 ' + (byLevel.C1 || 0)) +
    adminStatCard('绘本句子总数', summary.sentences ?? 0) +
    adminStatCard('内容库版本', 'v' + (status.contentVersion || '—'), seedText) +
    adminStatCard('存储引擎', storageLabel, editable ? '可在线校对' : '只读模式') +
  '</div>';
}

function adminContentToolbarHtml(st) {
  return '<div class="admin-toolbar">' +
    '<div class="search-box admin-search">' + ADMIN_SEARCH_ICON +
      '<input id="adminContentSearch" type="search" placeholder="搜索绘本标题、中文名或摘要…" value="' + esc(st.q) + '" ' +
      'data-admin-input="applyAdminContentFilters" data-admin-enter="applyAdminContentFilters" aria-label="搜索绘本" />' +
    '</div>' +
    '<select id="adminContentLevel" data-admin-change="applyAdminContentFilters" aria-label="按等级筛选">' +
      adminOptions([['', '全部等级'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1']], st.level) +
    '</select>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminContentFilters">筛选</button>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminContentFilters">重置</button>' +
  '</div>';
}

function adminContentStoryCoverHtml(story) {
  if (story.coverImage) {
    return '<img class="admin-thumb" src="' + esc(story.coverImage) + '" loading="lazy" alt="" />';
  }
  return '<span class="admin-thumb admin-thumb-emoji">' + esc(story.coverEmoji || '📖') + '</span>';
}

function adminContentRowHtml(story, editable) {
  return '<tr>' +
    '<td><div class="admin-story-cell">' + adminContentStoryCoverHtml(story) +
      '<div class="au-min0"><div class="admin-story-title">' + esc(story.title || '') + '</div>' +
      '<div class="small muted">' + esc(story.titleZh || '') + '</div></div></div></td>' +
    '<td><span class="badge diff-' + esc(story.level || 'A2') + '">' + esc(story.level || '') + '</span></td>' +
    '<td><span class="tag">' + esc(story.topic || '') + '</span></td>' +
    '<td class="small muted">' + (Number(story.sentenceCount) || 0) + ' 页 · ' + (Number(story.wordCount) || 0) + ' 词</td>' +
    '<td class="small muted">' + esc(story.source || '') + '</td>' +
    '<td><button type="button" class="btn-primary btn-sm" data-admin-action="openAdminStory" data-admin-arg="' + esc(story.id) + '">' +
      (editable ? '前往校对' : '查看绘本') + '</button></td>' +
  '</tr>';
}

function adminContentBodyHtml(st, editable) {
  if (!st.items.length) return '<div class="empty-state">没有匹配的绘本。</div>';
  const rows = st.items.map(function (story) {
    return adminContentRowHtml(story, editable);
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table">' +
    '<thead><tr><th>绘本</th><th>等级</th><th>主题</th><th>篇幅</th><th>来源</th><th>操作</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>' + adminPagerHtml(st, 'adminContentPage');
}

function renderAdminContentSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.content;
  const status = st.status || {};
  const summary = status.summary || {};
  const byLevel = summary.byLevel || {};
  const editable = Boolean(status.editable);
  box.innerHTML = '<div class="card admin-panel">' +
    '<div id="adminStoryPackPanel"></div>' +
    adminContentStatsHtml(status, summary, byLevel, editable) +
    adminContentCalloutHtml(status, editable) +
    adminContentToolbarHtml(st) +
    '<div class="small muted au-count">共 ' + st.total + ' 篇匹配绘本' +
      (st.q || st.level ? ' · 已应用筛选条件' : '') + '</div>' +
    adminContentBodyHtml(st, editable) + '</div>';
  if (typeof renderAdminStoryPackPanel === 'function') renderAdminStoryPackPanel();
}

function applyAdminContentFilters() {
  const st = adminState.content;
  const search = $id('adminContentSearch');
  const level = $id('adminContentLevel');
  st.q = search ? search.value.trim() : '';
  st.level = level ? level.value : '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminContentSection();
}

function resetAdminContentFilters() {
  const st = adminState.content;
  st.q = '';
  st.level = '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminContentSection();
}

function adminContentPage(dir) {
  const st = adminState.content;
  const next = st.offset + dir * st.limit;
  if (next < 0) return;
  if (dir > 0 && next >= st.total) return;
  st.offset = next;
  syncAdminUrl();
  loadAdminContentSection();
}

function openAdminStory(storyId) {
  const editable = Boolean(adminState.content.status && adminState.content.status.editable);
  switchTab('stories');
  openStory(storyId);
  if (editable) {
    toast('已打开绘本，点击阅读工具栏「校对」开始修改', 'info');
  }
}

/* ---------- Admin: site configuration ---------- */
async function loadAdminSiteSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.site;
  if (st.loading) return;
  st.loading = true;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载站点配置…');
  try {
    // The voice catalogue loads alongside the site document; if it fails the
    // form still renders with the curated fallback list. AI settings load in
    // the same breath — on failure the card degrades to a reload hint.
    const [data, catalogResult, aiResult, emailResult] = await Promise.allSettled([
      api('/api/admin/site', { signal: controller ? controller.signal : undefined }),
      loadAdminVoiceCatalog(controller),
      api('/api/admin/ai-settings', { signal: controller ? controller.signal : undefined }),
      api('/api/admin/email-settings', { signal: controller ? controller.signal : undefined }),
    ]);
    if (data.status === 'rejected') throw data.reason;
    const payload = data.value;
    st.info = payload.site || {};
    st.policy = payload.policy || {};
    st.donation = payload.donation || st.donation || {};
    st.donationQr = payload.donationQr || st.donationQr || { available: false, url: '', bytes: 0 };
    st.donationLimits = payload.donationLimits || st.donationLimits || { maxQrBytes: 10485760, targetQrBytes: 1048576 };
    st.about = payload.about || st.about || { projects: [], projectsText: '' };
    st.storageType = payload.storageType || 'json';
    st.updatedAt = payload.updatedAt || null;
    st.ai = aiResult.status === 'fulfilled' ? (aiResult.value.ai || null) : null;
    st.email = emailResult.status === 'fulfilled' ? (emailResult.value.email || null) : null;
    renderAdminSiteSection();
    if (catalogResult.status === 'rejected') {
      console.warn('[admin] voice catalog unavailable, using fallback list', catalogResult.reason);
    }
    if (aiResult.status === 'rejected') {
      console.warn('[admin] ai settings unavailable', aiResult.reason);
    }
    if (emailResult.status === 'rejected') {
      console.warn('[admin] email settings unavailable', emailResult.reason);
    }
  } catch (err) {
    if (err && err.isAborted) return;
    box.innerHTML = adminErrorHtml('加载站点配置失败', err);
  } finally {
    st.loading = false;
    adminEndRequest(controller);
  }
}

/* ---------- Admin: site voice catalogue ---------- */

/**
 * Edge TTS neural voices available for the site-wide reading voices, grouped
 * by voice source (language/accent) so the admin console renders optgroups.
 * Every entry is a real Edge TTS short name accepted by the server-side TTS
 * proxy and matched by browser Web Speech voices. English voices serve the
 * learning content; CJK/European groups let admins narrate site copy or
 * localized prompts in the matching accent.
 */
const ADMIN_EDGE_VOICE_GROUPS = [
  {
    label: 'Edge TTS · 中文普通话',
    voices: [
      { name: 'zh-CN-XiaoxiaoNeural', note: '女声 · 新闻/小说 · 温暖' },
      { name: 'zh-CN-XiaoxiaoMultilingualNeural', note: '女声 · 晓晓 · 多语言' },
      { name: 'zh-CN-XiaohanNeural', note: '女声 · 对话 · 亲和' },
      { name: 'zh-CN-XiaomoNeural', note: '女声 · 晓墨 · 百变' },
      { name: 'zh-CN-XiaomoMultilingualNeural', note: '女声 · 晓墨 · 多语言' },
      { name: 'zh-CN-XiaorouNeural', note: '女声 · 有声书 · 沉稳' },
      { name: 'zh-CN-XiaoruiNeural', note: '女声 · 老年 · 沉着' },
      { name: 'zh-CN-XiaoshuangNeural', note: '童声 · 儿童 · 活泼' },
      { name: 'zh-CN-XiaoyiNeural', note: '女声 · 动画/小说 · 活泼' },
      { name: 'zh-CN-XiaoyouNeural', note: '童声 · 儿童 · 清脆' },
      { name: 'zh-CN-XiaozhenNeural', note: '女声 · 新闻 · 干练' },
      { name: 'zh-CN-YunjianNeural', note: '男声 · 体育/小说 · 激情' },
      { name: 'zh-CN-YunxiNeural', note: '男声 · 小说 · 阳光' },
      { name: 'zh-CN-YunxiaNeural', note: '男声 · 动画 · 萌系' },
      { name: 'zh-CN-YunyangNeural', note: '男声 · 新闻 · 专业沉稳' },
      { name: 'zh-CN-YunyeNeural', note: '男声 · 有声书 · 浑厚' },
      { name: 'zh-CN-YunzheNeural', note: '男声 · 有声书 · 沉稳' },
    ],
  },
  {
    label: 'Edge TTS · 中文方言',
    voices: [
      { name: 'zh-CN-liaoning-XiaobeiNeural', note: '东北话 · 女声 · 幽默' },
      { name: 'zh-CN-shaanxi-XiaoniNeural', note: '陕西话 · 女声 · 明亮' },
    ],
  },
  {
    label: 'Edge TTS · 粤语与台湾',
    voices: [
      { name: 'zh-HK-HiuGaaiNeural', note: '粤语 · 女声' },
      { name: 'zh-HK-HiuMaanNeural', note: '粤语 · 女声' },
      { name: 'zh-HK-WanLungNeural', note: '粤语 · 男声' },
      { name: 'zh-TW-HsiaoChenNeural', note: '台湾普通话 · 女声' },
      { name: 'zh-TW-HsiaoYuNeural', note: '台湾普通话 · 女声' },
      { name: 'zh-TW-YunJheNeural', note: '台湾普通话 · 男声' },
    ],
  },
  {
    label: 'Edge TTS · 美式英语',
    voices: [
      { name: 'en-US-AvaMultilingualNeural', note: '女声 · 多语种' },
      { name: 'en-US-AndrewMultilingualNeural', note: '男声 · 多语种' },
      { name: 'en-US-EmmaMultilingualNeural', note: '女声 · 多语种' },
      { name: 'en-US-BrianMultilingualNeural', note: '男声 · 多语种' },
      { name: 'en-US-AriaNeural', note: '女声（系统默认）' },
      { name: 'en-US-JennyNeural', note: '女声 · 友好' },
      { name: 'en-US-MichelleNeural', note: '女声 · 友好' },
      { name: 'en-US-AnaNeural', note: '女童声' },
      { name: 'en-US-GuyNeural', note: '男声 · 新闻' },
      { name: 'en-US-ChristopherNeural', note: '男声 · 权威' },
      { name: 'en-US-EricNeural', note: '男声 · 理性' },
      { name: 'en-US-SteffanNeural', note: '男声 · 理性' },
      { name: 'en-US-RogerNeural', note: '男声 · 活泼' },
    ],
  },
  {
    label: 'Edge TTS · 英式英语',
    voices: [
      { name: 'en-GB-SoniaNeural', note: '女声' },
      { name: 'en-GB-LibbyNeural', note: '女声' },
      { name: 'en-GB-MaisieNeural', note: '女童声' },
      { name: 'en-GB-RyanNeural', note: '男声' },
      { name: 'en-GB-ThomasNeural', note: '男声' },
      { name: 'en-GB-OliviaNeural', note: '女声' },
    ],
  },
  {
    label: 'Edge TTS · 澳式英语',
    voices: [
      { name: 'en-AU-NatashaNeural', note: '女声' },
      { name: 'en-AU-WilliamNeural', note: '男声' },
      { name: 'en-AU-WilliamMultilingualNeural', note: '男声 · 多语种' },
    ],
  },
  {
    label: 'Edge TTS · 其他英语区',
    voices: [
      { name: 'en-CA-ClaraNeural', note: '加拿大 · 女声' },
      { name: 'en-CA-LiamNeural', note: '加拿大 · 男声' },
      { name: 'en-IE-EmilyNeural', note: '爱尔兰 · 女声' },
      { name: 'en-IE-ConnorNeural', note: '爱尔兰 · 男声' },
      { name: 'en-IN-NeerjaNeural', note: '印度 · 女声' },
      { name: 'en-IN-PrabhatNeural', note: '印度 · 男声' },
      { name: 'en-NZ-MollyNeural', note: '新西兰 · 女声' },
      { name: 'en-NZ-MitchellNeural', note: '新西兰 · 男声' },
      { name: 'en-ZA-LeahNeural', note: '南非 · 女声' },
      { name: 'en-ZA-LukeNeural', note: '南非 · 男声' },
      { name: 'en-SG-LunaNeural', note: '新加坡 · 女声' },
      { name: 'en-SG-WayneNeural', note: '新加坡 · 男声' },
      { name: 'en-HK-YanNeural', note: '香港 · 女声' },
      { name: 'en-HK-AdamNeural', note: '香港 · 男声' },
    ],
  },
  {
    label: 'Edge TTS · 日语',
    voices: [
      { name: 'ja-JP-NanamiNeural', note: '女声' },
      { name: 'ja-JP-KeitaNeural', note: '男声' },
    ],
  },
  {
    label: 'Edge TTS · 韩语',
    voices: [
      { name: 'ko-KR-SunHiNeural', note: '女声' },
      { name: 'ko-KR-InJoonNeural', note: '男声' },
    ],
  },
  {
    label: 'Edge TTS · 法语',
    voices: [
      { name: 'fr-FR-DeniseNeural', note: '女声' },
      { name: 'fr-FR-VivienneMultilingualNeural', note: '女声 · 多语种' },
      { name: 'fr-FR-HenriNeural', note: '男声' },
      { name: 'fr-FR-RemyMultilingualNeural', note: '男声 · 多语种' },
    ],
  },
  {
    label: 'Edge TTS · 德语',
    voices: [
      { name: 'de-DE-KatjaNeural', note: '女声' },
      { name: 'de-DE-AmalaNeural', note: '女声' },
      { name: 'de-DE-SeraphinaMultilingualNeural', note: '女声 · 多语种' },
      { name: 'de-DE-ConradNeural', note: '男声' },
      { name: 'de-DE-KillianNeural', note: '男声' },
      { name: 'de-DE-FlorianMultilingualNeural', note: '男声 · 多语种' },
    ],
  },
  {
    label: 'Edge TTS · 西班牙语',
    voices: [
      { name: 'es-ES-ElviraNeural', note: '女声' },
      { name: 'es-ES-XimenaNeural', note: '女声' },
    ],
  },
  {
    label: 'Edge TTS · 意大利语',
    voices: [
      { name: 'it-IT-ElsaNeural', note: '女声' },
      { name: 'it-IT-IsabellaNeural', note: '女声' },
    ],
  },
  {
    label: 'Edge TTS · 葡萄牙语（巴西）',
    voices: [
      { name: 'pt-BR-FranciscaNeural', note: '女声' },
      { name: 'pt-BR-AntonioNeural', note: '男声' },
    ],
  },
  {
    label: 'Edge TTS · 越南语',
    voices: [
      { name: 'vi-VN-HoaiMyNeural', note: '女声' },
      { name: 'vi-VN-NamMinhNeural', note: '男声' },
    ],
  },
  {
    label: 'Edge TTS · 俄语',
    voices: [
      { name: 'ru-RU-SvetlanaNeural', note: '女声' },
      { name: 'ru-RU-DmitryNeural', note: '男声' },
    ],
  },
];

/** Sentinel option value that switches a voice field into free-text mode. */
const ADMIN_VOICE_CUSTOM_VALUE = '__custom__';

const ADMIN_VOICE_KNOWN_NAMES = ADMIN_EDGE_VOICE_GROUPS.flatMap(
  (group) => group.voices.map((voice) => voice.name),
);

/* ---------- Admin: voice catalog sync (daily upstream audit) ---------- */

const ADMIN_VOICE_CATALOG_STATE = {
  loading: false,
  catalog: null,
  error: '',
};

/** Chinese labels for the locales the catalogue most commonly contains. */
const ADMIN_VOICE_LOCALE_LABELS = {
  'zh-CN': '中文（普通话）',
  'zh-HK': '粤语（香港）',
  'zh-TW': '台湾普通话',
  'en-US': '英语（美式）',
  'en-GB': '英语（英式）',
  'en-AU': '英语（澳式）',
  'en-CA': '英语（加拿大）',
  'en-IE': '英语（爱尔兰）',
  'en-IN': '英语（印度）',
  'en-NZ': '英语（新西兰）',
  'en-ZA': '英语（南非）',
  'en-SG': '英语（新加坡）',
  'en-HK': '英语（香港）',
  'en-NG': '英语（尼日利亚）',
  'en-PH': '英语（菲律宾）',
  'ja-JP': '日语',
  'ko-KR': '韩语',
  'fr-FR': '法语（法国）',
  'fr-CA': '法语（加拿大）',
  'de-DE': '德语',
  'de-AT': '德语（奥地利）',
  'de-CH': '德语（瑞士）',
  'es-ES': '西班牙语（西班牙）',
  'es-MX': '西班牙语（墨西哥）',
  'es-AR': '西班牙语（阿根廷）',
  'es-US': '西班牙语（美国）',
  'it-IT': '意大利语',
  'pt-BR': '葡萄牙语（巴西）',
  'pt-PT': '葡萄牙语（葡萄牙）',
  'vi-VN': '越南语',
  'ru-RU': '俄语',
  'nl-NL': '荷兰语',
  'pl-PL': '波兰语',
  'tr-TR': '土耳其语',
  'ar-EG': '阿拉伯语（埃及）',
  'ar-SA': '阿拉伯语（沙特）',
  'id-ID': '印尼语',
  'ms-MY': '马来语',
  'th-TH': '泰语',
  'el-GR': '希腊语',
  'sv-SE': '瑞典语',
  'da-DK': '丹麦语',
  'nb-NO': '挪威语',
  'fi-FI': '芬兰语',
  'cs-CZ': '捷克语',
  'hu-HU': '匈牙利语',
  'ro-RO': '罗马尼亚语',
  'uk-UA': '乌克兰语',
  'he-IL': '希伯来语',
  'fa-IR': '波斯语',
  'hi-IN': '印地语',
  'bn-IN': '孟加拉语',
  'ta-IN': '泰米尔语',
  'te-IN': '泰卢固语',
  'ml-IN': '马拉雅拉姆语',
};

/** Loads the synced catalogue; failures degrade to the curated fallback list. */
async function loadAdminVoiceCatalog(controller) {
  ADMIN_VOICE_CATALOG_STATE.loading = true;
  ADMIN_VOICE_CATALOG_STATE.error = '';
  try {
    const data = await api('/api/admin/voice-catalog', {
      signal: controller ? controller.signal : undefined,
    });
    ADMIN_VOICE_CATALOG_STATE.catalog = data.catalog || null;
  } catch (err) {
    if (err && err.isAborted) throw err;
    ADMIN_VOICE_CATALOG_STATE.error = err?.message || String(err);
  } finally {
    ADMIN_VOICE_CATALOG_STATE.loading = false;
  }
}

/** Manual audit trigger wired to the admin refresh button. */
async function refreshAdminVoiceCatalogAction() {
  const btn = $id('adminVoiceRefreshBtn');
  if (btn) setLoading(btn, true);
  try {
    const data = await api('/api/admin/voice-catalog/refresh', { method: 'POST' });
    ADMIN_VOICE_CATALOG_STATE.catalog = data.catalog || null;
    ADMIN_VOICE_CATALOG_STATE.error = '';
    toast('音色目录已核对：' + (data.count || 0) + ' 个音色', 'ok');
  } catch (err) {
    ADMIN_VOICE_CATALOG_STATE.error = err?.message || String(err);
    toast('音色目录核对失败：' + ADMIN_VOICE_CATALOG_STATE.error, 'err');
  } finally {
    if (btn) setLoading(btn, false);
    renderAdminSiteSection();
  }
}

/**
 * Builds the grouped option data for the voice selects: the synced upstream
 * catalogue when available (grouped by locale), otherwise the curated
 * fallback groups. Group labels carry a Chinese language name plus locale.
 */
function buildAdminVoiceGroups() {
  const catalog = ADMIN_VOICE_CATALOG_STATE.catalog;
  if (catalog && Array.isArray(catalog.voices) && catalog.voices.length) {
    const byLocale = new Map();
    catalog.voices.forEach((voice) => {
      const locale = voice.locale || 'unknown';
      if (!byLocale.has(locale)) byLocale.set(locale, []);
      const genderNote =
        voice.gender === 'Female' ? '女声' : voice.gender === 'Male' ? '男声' : '';
      const tags = [
        genderNote,
        voice.categories && voice.categories[0],
        voice.personalities && voice.personalities[0],
      ].filter(Boolean);
      byLocale.get(locale).push({ name: voice.shortName, note: tags.join(' · ') });
    });
    return Array.from(byLocale.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([locale, voices]) => ({
        label: (ADMIN_VOICE_LOCALE_LABELS[locale] || locale) + ' (' + locale + ')',
        voices,
      }));
  }
  return ADMIN_EDGE_VOICE_GROUPS;
}

/** Renders the sync status line + manual audit button above the voice fields. */
function adminVoiceCatalogStatusHtml() {
  const catalog = ADMIN_VOICE_CATALOG_STATE.catalog;
  const groups = buildAdminVoiceGroups();
  const total = groups.reduce((sum, group) => sum + group.voices.length, 0);
  const fetched = catalog && catalog.fetchedAt ? adminFormatDateTime(catalog.fetchedAt) : null;
  const detail = fetched
    ? '音色目录上次核对：' + esc(fetched) +
      '（' + (catalog.source === 'manual' ? '手动' : '每日自动') + '，' +
      esc(String(catalog.count || total)) + ' 个音色 / ' + groups.length + ' 组）'
    : '音色目录尚未核对，当前使用内置精选清单（' + total + ' 个 / ' + groups.length + ' 组）；服务端每日 03:17 自动核对上游。';
  return '<div class="small muted" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
    '<span>' + detail + '</span>' +
    '<button type="button" class="btn-outline btn-sm" id="adminVoiceRefreshBtn" data-admin-action="refreshAdminVoiceCatalog">立即核对</button>' +
  '</div>';
}

/**
 * Renders one site voice field as a grouped <select> ("voice source" groups)
 * plus a hidden free-text input for names outside the catalogue. The original
 * input keeps its id so saveAdminSite continues to read the resolved value
 * from it; the select change handler keeps the two in sync.
 */
function adminVoiceFieldHtml(fieldId, label, value, options) {
  const allowEmpty = Boolean(options && options.allowEmpty);
  const required = Boolean(options && options.required);
  const hint = (options && options.hint) || '';
  const normalized = String(value || '').trim();
  const groups = buildAdminVoiceGroups();
  const knownNames = new Set(groups.flatMap((group) => group.voices.map((voice) => voice.name)));
  const isKnown = knownNames.has(normalized);
  // A required field with an empty stored value must surface the custom input
  // so the mismatch between the select preview and the saved value is visible.
  const isCustom = !isKnown && (!allowEmpty || normalized !== '');
  const parts = [
    '<label class="form-row" for="' + fieldId + 'Select"><span>' + esc(label) + '</span>',
    '<select id="' + fieldId + 'Select" data-admin-change="adminVoiceSelectChanged" data-voice-target="' + fieldId + '"' + (required ? ' required' : '') + '>',
  ];
  if (allowEmpty) {
    parts.push('<option value=""' + (normalized === '' ? ' selected' : '') + '>（留空 = 使用默认朗读音色）</option>');
  }
  groups.forEach((group) => {
    parts.push('<optgroup label="' + esc(group.label) + '">');
    group.voices.forEach((voice) => {
      const optionLabel = voice.note ? voice.name + '（' + voice.note + '）' : voice.name;
      parts.push(
        '<option value="' + esc(voice.name) + '"' + (normalized === voice.name ? ' selected' : '') + '>' +
        esc(optionLabel) + '</option>',
      );
    });
    parts.push('</optgroup>');
  });
  parts.push(
    '<option value="' + ADMIN_VOICE_CUSTOM_VALUE + '"' + (isCustom ? ' selected' : '') + '>' +
    '自定义音色（手动输入名称）</option>',
  );
  parts.push('</select>');
  parts.push(
    '<input id="' + fieldId + '" type="text" maxlength="80" placeholder="例如 en-US-AriaNeural" ' +
    'aria-label="' + esc(label) + '（自定义音色名）" value="' + esc(normalized) + '"' +
    (isCustom ? '' : ' hidden') + ' />',
  );
  parts.push('<span class="voice-demo-row">' + voiceDemoButtonHtml('speakAdminVoiceDemo', [fieldId]) +
    (hint ? '<span class="small muted">' + esc(hint) + '</span>' : '') + '</span>');
  parts.push('</label>');
  return parts.join('');
}

/**
 * Keeps a voice field's select and hidden text input in sync: picking a
 * catalogue entry hides and fills the input, picking the custom sentinel
 * reveals it for free-text entry.
 */
function handleAdminVoiceSelectChanged(select) {
  if (!select) return;
  const fieldId = select.getAttribute('data-voice-target') || '';
  const input = fieldId ? $id(fieldId) : null;
  if (!input) return;
  if (select.value === ADMIN_VOICE_CUSTOM_VALUE) {
    input.hidden = false;
    if (!input.value) input.focus();
    return;
  }
  input.hidden = true;
  input.value = select.value;
}

function adminSiteIdentityPanelHtml(st, site) {
  return '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">站点身份与音色设置</h3>' +
    '<p class="small muted au-note">这里的名称、描述与音色配置会同步到门户页眉/标题、公开站点信息接口以及初始化状态文件。音色从下拉列表按来源分组选择；清单外的音色选「自定义音色」手动输入名称。学习内容请优先选择英语音色——中文音色朗读英文会带明显口音。单句朗读用于词汇、绘本与听写跟读，对话英语用于日常口语与商务对话课程。浏览器会按说话人名称匹配本机音色，匹配不到时使用系统英文音色。</p>' +
    '<form class="admin-form" data-admin-submit="saveAdminSite">' +
      adminVoiceCatalogStatusHtml() +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminSiteName"><span>站点名称</span>' +
          '<input id="adminSiteName" type="text" maxlength="80" value="' + esc(site.name || '') + '" required /></label>' +
        '<label class="form-row" for="adminSiteUrl"><span>站点公开地址（http/https，可留空）</span>' +
          '<input id="adminSiteUrl" type="url" maxlength="200" placeholder="https://example.com" value="' + esc(site.publicUrl || '') + '" /></label>' +
        adminVoiceFieldHtml('adminSiteVoice', '默认朗读音色（兜底）', site.defaultVoice || '', {
          required: true,
          hint: '所有未单独指定音色的朗读场景均使用它。',
        }) +
        adminVoiceFieldHtml('adminSiteReadingVoice', '单句朗读音色（可留空）', site.readingVoice || '', {
          allowEmpty: true,
          hint: '词汇、绘本与听写跟读场景；留空则使用默认朗读音色。',
        }) +
        adminVoiceFieldHtml('adminSiteDialogueVoice', '对话英语音色（可留空）', site.dialogueVoice || '', {
          allowEmpty: true,
          hint: '日常口语与商务对话课程；留空则使用默认朗读音色。',
        }) +
        adminVoiceFieldHtml('adminSiteChineseVoice', '中文播音音色（可留空）', site.chineseVoice || '', {
          allowEmpty: true,
          hint: '中文释义朗读与单词冲刺中文播报；留空则由浏览器自动挑选中文语音。',
        }) +
      '</div>' +
      '<label class="form-row" for="adminSiteDesc"><span>站点描述（最多 300 字）</span>' +
        '<textarea id="adminSiteDesc" rows="3" maxlength="300">' + esc(site.description || '') + '</textarea></label>' +
      '<div class="admin-kv-grid">' +
        '<div class="admin-kv"><div class="k">存储引擎</div><div class="v">' + esc(st.storageType === 'mysql' ? 'MySQL' : 'JSON') + '</div></div>' +
        '<div class="admin-kv"><div class="k">最近更新</div><div class="v">' + esc(adminFormatDateTime(st.updatedAt)) + '</div></div>' +
        '<div class="admin-kv"><div class="k">初始化状态</div><div class="v">' + (site.initialized ? '已完成' : '未完成') + '</div></div>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="submit" class="btn-primary btn-sm" id="adminSiteSaveBtn">保存站点配置</button>' +
      '</div>' +
    '</form>' +
  '</div>';
}

function adminSitePolicyPanelHtml(st, policy, allowRegistration, maintenanceMode, rules) {
  const reg = rules || {};
  return '<div class="card admin-panel" id="adminPolicyPanel">' +
    '<h3 class="admin-panel-title">站点运行策略</h3>' +
    '<p class="small muted au-note">关闭注册后新用户无法通过注册接口创建账号（返回 403），已有账号登录不受影响；开启维护模式后所有门户页面顶部会展示维护公告横幅，已登录用户仍可正常使用。注册规则决定门户与客户端注册表单的必填项和校验，保存后立即同步到公开站点信息接口。</p>' +
    '<form class="admin-form" data-admin-submit="saveAdminPolicy">' +
      '<div class="admin-form-grid">' +
        '<label class="row admin-policy-toggle" for="adminPolicyAllowRegistration">' +
          '<input id="adminPolicyAllowRegistration" type="checkbox"' + (allowRegistration ? ' checked' : '') + ' />' +
          '<span>开放新用户注册</span></label>' +
        '<label class="row admin-policy-toggle" for="adminPolicyMaintenanceMode">' +
          '<input id="adminPolicyMaintenanceMode" type="checkbox"' + (maintenanceMode ? ' checked' : '') + ' />' +
          '<span>开启维护模式（门户显示维护横幅）</span></label>' +
      '</div>' +
      '<label class="form-row" for="adminPolicyMaintenanceMessage"><span>维护公告内容（最多 200 字，留空则使用默认维护文案）</span>' +
        '<input id="adminPolicyMaintenanceMessage" type="text" maxlength="200" placeholder="例如：系统将于今晚 23:00 进行升级维护，预计 30 分钟。" value="' + esc(policy.maintenanceMessage || '') + '" /></label>' +
      '<h4 class="admin-sub-title">注册规则</h4>' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminPolicyMinUsername"><span>用户名最小长度（2–32 位）</span>' +
          '<input id="adminPolicyMinUsername" type="number" min="2" max="32" step="1" value="' + esc(String(reg.minUsernameLength ?? 2)) + '" /></label>' +
        '<label class="form-row" for="adminPolicyMinPassword"><span>密码最小长度（8–64 位）</span>' +
          '<input id="adminPolicyMinPassword" type="number" min="8" max="64" step="1" value="' + esc(String(reg.minPasswordLength ?? 8)) + '" /></label>' +
        '<label class="row admin-policy-toggle" for="adminPolicyRequireEmail">' +
          '<input id="adminPolicyRequireEmail" type="checkbox"' + (reg.requireEmail ? ' checked' : '') + ' />' +
          '<span>注册必须填写邮箱</span></label>' +
        '<label class="row admin-policy-toggle" for="adminPolicyStrongPassword">' +
          '<input id="adminPolicyStrongPassword" type="checkbox"' + (reg.requireStrongPassword ? ' checked' : '') + ' />' +
          '<span>密码必须同时包含字母和数字</span></label>' +
      '</div>' +
      '<div class="admin-kv-grid">' +
        '<div class="admin-kv"><div class="k">注册状态</div><div class="v">' + (allowRegistration ? '开放注册' : '已关闭注册') + '</div></div>' +
        '<div class="admin-kv"><div class="k">邮箱要求</div><div class="v">' + (reg.requireEmail ? '注册必填' : '选填') + '</div></div>' +
        '<div class="admin-kv"><div class="k">服务状态</div><div class="v">' + (maintenanceMode ? '维护模式' : '正常服务') + '</div></div>' +
        '<div class="admin-kv"><div class="k">最近更新</div><div class="v">' + esc(adminFormatDateTime(st.updatedAt)) + '</div></div>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="submit" class="btn-primary btn-sm" id="adminPolicySaveBtn">保存运行策略</button>' +
      '</div>' +
    '</form>' +
  '</div>';
}

function adminDonationPanelHtml(st, donation, donationQr, about) {
  const info = donation || {};
  const qr = donationQr || {};
  const projectsText = (about && about.projectsText) || '';
  const limits = st.donationLimits || {};
  const limitMb = Math.max(1, Math.round((Number(limits.maxQrBytes) || 10485760) / (1024 * 1024)));
  const targetKb = Math.max(1, Math.round((Number(limits.targetQrBytes) || 1048576) / 1024));
  const preview = qr.available && qr.url
    ? '<img class="admin-donation-preview" src="' + esc(qr.url) + '" alt="当前收款码" />'
    : '<div class="admin-donation-preview is-empty">未配置收款码</div>';
  return '<p class="small muted au-note">门户「关于项目」页面展示项目构造方式、作者与联系方式；这里的开关与文案决定是否向访客展示微信收款码。收款码图片保存在服务端 assets/donation 目录（单张不超过 ' + limitMb + ' MB，仅支持 PNG / JPEG / WebP）；上传前浏览器会自动压缩到约 ' + targetKb + ' KB 以内，避免占用带宽，上传后立即生效。</p>' +
    '<form class="admin-form" data-admin-submit="saveAdminDonation">' +
      '<div class="admin-form-grid">' +
        '<label class="row admin-policy-toggle" for="adminDonationEnabled">' +
          '<input id="adminDonationEnabled" type="checkbox"' + (info.enabled ? ' checked' : '') + ' />' +
          '<span>在关于页展示捐助入口</span></label>' +
        '<label class="form-row" for="adminDonationWechatId"><span>微信号（可留空）</span>' +
          '<input id="adminDonationWechatId" type="text" maxlength="60" placeholder="用于不便扫码时联系" value="' + esc(info.wechatId || '') + '" /></label>' +
      '</div>' +
      '<label class="form-row" for="adminDonationNote"><span>捐助说明（最多 300 字）</span>' +
        '<textarea id="adminDonationNote" rows="3" maxlength="300">' + esc(info.note || '') + '</textarea></label>' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminDonationGoal"><span>捐赠目标金额（元，0 = 不设目标，驱动门户进度条）</span>' +
          '<input id="adminDonationGoal" type="number" min="0" max="1000000" step="1" inputmode="numeric" value="' + (Number(info.goalCents) > 0 ? Number(info.goalCents) / 100 : 0) + '" /></label>' +
        '<label class="form-row" for="adminDonationGoalNote"><span>目标用途说明（最多 60 字）</span>' +
          '<input id="adminDonationGoalNote" type="text" maxlength="60" placeholder="例如：服务器与维护费用" value="' + esc(info.goalNote || '') + '" /></label>' +
      '</div>' +
      '<div class="admin-donation-row">' +
        '<div class="admin-donation-qr">' + preview +
          '<span class="small muted">' + (qr.available ? '当前收款码（' + Math.max(1, Math.round((Number(qr.bytes) || 0) / 1024)) + ' KB）' : '尚未上传收款码') + '</span>' +
        '</div>' +
        '<div class="admin-donation-controls">' +
          '<input id="adminDonationQrFile" type="file" accept="image/png,image/jpeg,image/webp" class="admin-file-input" aria-label="选择微信收款码图片" />' +
          '<div class="row au-gap-8">' +
            '<button type="button" class="btn-outline btn-sm" id="adminDonationQrUploadBtn" data-admin-action="uploadAdminDonationQr">上传收款码</button>' +
            '<button type="button" class="btn-ghost btn-sm" id="adminDonationQrRemoveBtn" data-admin-action="removeAdminDonationQr"' + (qr.available ? '' : ' disabled') + '>移除收款码</button>' +
          '</div>' +
          '<div class="admin-progress" id="adminDonationProgress" hidden><div class="admin-progress-bar" id="adminDonationBar"></div></div>' +
          '<span class="small muted" id="adminDonationUploadStatus"></span>' +
        '</div>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="submit" class="btn-primary btn-sm" id="adminDonationSaveBtn">保存关于页配置</button>' +
      '</div>' +
    '</form>' +
    '<form class="admin-form au-mt-10" data-admin-submit="saveAdminAbout">' +
      '<label class="form-row" for="adminAboutProjects"><span>作者其他作品（每行一条：名称 | https://链接 | 一句话说明，最多 8 条）</span>' +
        '<textarea id="adminAboutProjects" rows="4" placeholder="如果你觉得这个很好，帮助我们 Star 下 | https://github.com/fogyisland/linguapulse | 欢迎点亮 Star 支持项目">' +
          esc(projectsText) + '</textarea></label>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="submit" class="btn-primary btn-sm" id="adminAboutSaveBtn">保存其他作品</button>' +
      '</div>' +
    '</form>';
}

function renderAdminSiteSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.site;
  const site = st.info || {};
  const policy = st.policy || {};
  const allowRegistration = policy.allowRegistration !== false;
  const maintenanceMode = Boolean(policy.maintenanceMode);
  const registrationRules =
    policy.registration && typeof policy.registration === 'object'
      ? policy.registration
      : {};
  const ai = st.ai;
  const email = st.email;
  const donation = st.donation || {};
  box.innerHTML = adminSiteOverviewHtml(st, site, policy, ai, email, donation) +
    adminSiteIdentityPanelHtml(st, site) +
    adminSitePolicyPanelHtml(st, policy, allowRegistration, maintenanceMode, registrationRules) +
    adminCollapsibleCardHtml(
      'adminAiPanel',
      'AI 服务设置',
      adminAiSummary(ai),
      adminAiSettingsPanelHtml(ai),
    ) +
    adminCollapsibleCardHtml(
      'adminEmailPanel',
      '邮件发送设置（SMTP）',
      adminEmailSummary(email),
      adminEmailSettingsPanelHtml(email),
    ) +
    adminCollapsibleCardHtml(
      'adminDonationPanel',
      '关于页与捐赠设置',
      adminDonationSummary(donation),
      adminDonationPanelHtml(st, donation, st.donationQr || {}, st.about || {}),
    );
}

/**
 * Collapsible module card: the collapsed header carries a one-line status
 * summary so the page stays scannable.
 */
function adminCollapsibleCardHtml(id, title, summary, bodyHtml) {
  return '<details class="card admin-panel admin-collapsible"' + (id ? ' id="' + esc(id) + '"' : '') + '>' +
    '<summary class="admin-collapsible-head">' +
      '<span class="admin-collapsible-title">' + esc(title) + '</span>' +
      '<span class="admin-collapsible-summary">' + esc(summary || '') + '</span>' +
    '</summary>' +
    '<div class="admin-collapsible-body">' + bodyHtml + '</div>' +
  '</details>';
}

/** Status overview shown on top of the 站点配置 section. */
function adminSiteOverviewHtml(st, site, policy, ai, email, donation) {
  const rules = (policy && policy.registration) || {};
  const cell = (label, value, tone) =>
    '<div class="admin-kv"><div class="k">' + esc(label) + '</div><div class="v' +
    (tone ? ' tone-' + tone : '') + '">' + esc(value) + '</div></div>';
  return '<div class="card admin-panel admin-site-overview">' +
    '<div class="section-head">' +
      '<div>' +
        '<h3 class="admin-panel-title">站点设置总览</h3>' +
        '<p class="sub au-mb-0">各模块独立保存：站点身份与运行策略常驻，AI / 邮件 / 捐赠按需展开，折叠时标题会显示当前状态。</p>' +
      '</div>' +
      '<span class="small muted">最近更新：' + esc(adminFormatDateTime(st.updatedAt)) + '</span>' +
    '</div>' +
    '<div class="admin-kv-grid">' +
      cell('站点名称', site.name || '未设置', site.name ? '' : 'warn') +
      cell('公开地址', site.publicUrl || '未设置', site.publicUrl ? '' : 'warn') +
      cell('存储引擎', st.storageType === 'mysql' ? 'MySQL' : 'JSON') +
      cell('注册状态', policy.allowRegistration === false ? '已关闭注册' : '开放注册') +
      cell('维护模式', policy.maintenanceMode ? '维护中' : '正常服务', policy.maintenanceMode ? 'warn' : '') +
      cell('邮件要求', rules.requireEmail ? '注册必填邮箱' : '邮箱选填') +
      cell('AI 服务', adminAiSummary(ai), ai && ai.enabled ? '' : 'warn') +
      cell('邮件发送', adminEmailSummary(email), email && email.enabled ? '' : 'warn') +
      cell('捐赠入口', donation && donation.enabled ? '已开启' : '未开启') +
    '</div>' +
  '</div>';
}

/** One-line status summary for the collapsed SMTP card. */
function adminEmailSummary(email) {
  if (!email) return '加载失败';
  if (!email.enabled) return '未启用';
  return '已启用 · ' + (email.host || '未配置主机');
}

/** One-line status summary for the collapsed donation card. */
function adminDonationSummary(donation) {
  if (!donation) return '加载失败';
  if (!donation.enabled) return '未开启';
  return '已开启' + (donation.goalCents > 0 ? ' · 目标 ' + Math.round(Number(donation.goalCents) / 100) + ' 元' : '');
}

/**
 * AI service card: one OpenAI-compatible endpoint (DeepSeek / Qwen / Moonshot
 * / Gemini-compat / self-hosted gateways). The stored API key is only shown
 * masked; an empty key field keeps the current secret on save.
 */
function adminAiSettingsPanelHtml(ai) {
  if (!ai) {
    return '<div class="status-msg warn">AI 设置加载失败，请刷新重试。</div>';
  }
  const keyPlaceholder = ai.hasApiKey
    ? '已保存（尾号 ' + ai.apiKeyLast4 + '），留空保持不变'
    : '尚未配置 API Key';
  return '<p class="sub">配置 OpenAI 兼容接口（DeepSeek / 通义千问 / Kimi / Gemini 兼容层 / 本地 Ollama 网关均可）。密钥只保存在服务器端，永不明文回传浏览器；保存与测试都会写入审计日志。</p>' +
    '<div class="form-row">' +
      '<label style="display:flex; align-items:center; gap:8px;">' +
        '<input type="checkbox" id="adminAiEnabled"' + (ai.enabled ? ' checked' : '') + ' /> 启用 AI 服务' +
      '</label>' +
    '</div>' +
    '<label class="form-row" for="adminAiBaseUrl"><span>接口 Base URL（OpenAI 兼容，不含 /chat/completions）</span>' +
      '<input id="adminAiBaseUrl" type="url" placeholder="https://api.deepseek.com/v1" value="' + esc(ai.baseUrl || '') + '" /></label>' +
    '<label class="form-row" for="adminAiApiKey"><span>API Key（只保存在服务端，不回传明文）</span>' +
      '<input id="adminAiApiKey" type="password" autocomplete="new-password" placeholder="' + esc(keyPlaceholder) + '" /></label>' +
    '<div class="form-row">' +
      '<span>模型名称（由服务端从端点提取，可手动改写）</span>' +
      '<div class="row au-gap-8">' +
        '<input id="adminAiModel" type="text" maxlength="120" placeholder="保存时自动从端点提取，如 deepseek-chat" value="' + esc(ai.model || '') + '" style="flex:1;min-width:200px;" />' +
        '<button type="button" class="btn-outline btn-sm" id="adminAiModelsBtn" data-admin-action="loadAdminAiModels">获取模型列表</button>' +
      '</div>' +
      '<select id="adminAiModelSelect" hidden aria-label="端点可用模型"></select>' +
      '<span class="small muted" id="adminAiModelHint">填写 Base URL 与 API Key 后点「获取模型列表」，模型会从端点自动提取；若端点不支持列出模型，可直接手动填写。</span>' +
    '</div>' +
    '<div class="row" style="align-items:center;">' +
      '<button type="button" class="btn-primary btn-sm" data-admin-action="saveAdminAiSettings">保存 AI 设置</button>' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="testAdminAiConnection">测试连接</button>' +
      '<span class="small muted" id="adminAiTestResult">' +
        (ai.updatedAt ? '最近保存：' + esc(adminFormatDateTime(ai.updatedAt)) : '尚未配置') +
      '</span>' +
    '</div>';
}

/** One-line status summary shown on the collapsed AI card. */
function adminAiSummary(ai) {
  if (!ai) return '加载失败';
  if (!ai.enabled) return '未启用';
  const model = ai.model ? ' · ' + ai.model : '';
  return '已启用' + model + (ai.hasApiKey ? '' : ' · 未配置 API Key');
}

/** Fills the model dropdown with the ids the endpoint reports. */
function adminAiFillModelSelect(models, current) {
  const select = $id('adminAiModelSelect');
  const input = $id('adminAiModel');
  const hint = $id('adminAiModelHint');
  const list = [];
  const push = (value) => {
    const id = String(value || '').trim();
    if (id && !list.includes(id)) list.push(id);
  };
  push(current);
  for (const model of Array.isArray(models) ? models : []) push(model);
  if (!select) return list;
  select.innerHTML = list.length
    ? list
        .map((model) => '<option value="' + esc(model) + '">' + esc(model) + '</option>')
        .join('')
    : '<option value="">（未获取到模型）</option>';
  select.hidden = !list.length;
  const chosen = current || list[0] || '';
  select.value = chosen;
  if (input && chosen) input.value = chosen;
  if (hint && list.length) {
    hint.textContent = '已从端点提取 ' + list.length + ' 个模型，当前使用：' + chosen;
  }
  return list;
}

/**
 * Asks the server for the endpoint's model list (the endpoint + token are all
 * the administrator has to provide; the model name comes from the API).
 */
async function loadAdminAiModels() {
  const st = adminState.site;
  const hint = $id('adminAiModelHint');
  const button = $id('adminAiModelsBtn');
  const baseUrl = ($id('adminAiBaseUrl') ? $id('adminAiBaseUrl').value : '').trim();
  const apiKey = ($id('adminAiApiKey') ? $id('adminAiApiKey').value : '').trim();
  const model = ($id('adminAiModel') ? $id('adminAiModel').value : '').trim();
  if (button) setLoading(button, true);
  if (hint) hint.textContent = '正在从端点提取模型列表…';
  try {
    const data = await api('/api/admin/ai-settings/models', {
      method: 'POST',
      body: { baseUrl, apiKey },
      timeoutMs: 30000,
    });
    const models = Array.isArray(data.models) ? data.models : [];
    const list = adminAiFillModelSelect(models, model);
    if (st) st.aiModels = list;
    toast('已提取 ' + models.length + ' 个模型', 'ok');
  } catch (err) {
    if (hint) {
      hint.textContent =
        '提取失败：' + (err && err.message ? err.message : '请稍后重试') +
        '（可手动填写模型名称）';
    }
    toast('提取模型列表失败：' + (err && err.message ? err.message : '请稍后重试'), 'err');
  } finally {
    if (button) setLoading(button, false);
  }
}

/** Saves the AI service settings (empty key field keeps the stored secret). */
async function saveAdminAiSettings() {
  const body = {
    enabled: $id('adminAiEnabled') ? $id('adminAiEnabled').checked : false,
    baseUrl: ($id('adminAiBaseUrl') ? $id('adminAiBaseUrl').value : '').trim(),
    model: ($id('adminAiModel') ? $id('adminAiModel').value : '').trim(),
    apiKey: ($id('adminAiApiKey') ? $id('adminAiApiKey').value : '').trim(),
  };
  try {
    const data = await api('/api/admin/ai-settings', { method: 'PUT', body });
    adminState.site.ai = data.ai || adminState.site.ai;
    const keyInput = $id('adminAiApiKey');
    if (keyInput) keyInput.value = '';
    toast(
      data.autoModel ? 'AI 设置已保存（自动识别模型：' + data.autoModel + '）' : 'AI 设置已保存',
      'ok',
    );
    renderAdminSiteSection();
  } catch (err) {
    toast('保存失败：' + err.message, 'err');
  }
}

/** Probes the configured AI endpoint with a one-token echo request. */
async function testAdminAiConnection() {
  const resultBox = $id('adminAiTestResult');
  if (resultBox) resultBox.textContent = '正在测试连接…';
  try {
    const baseUrl = ($id('adminAiBaseUrl') ? $id('adminAiBaseUrl').value : '').trim();
    const apiKey = ($id('adminAiApiKey') ? $id('adminAiApiKey').value : '').trim();
    const model = ($id('adminAiModel') ? $id('adminAiModel').value : '').trim();
    const data = await api('/api/admin/ai-settings/test', {
      method: 'POST',
      body: { baseUrl, apiKey, model },
      timeoutMs: 30000,
    });
    if (Array.isArray(data.models) && data.models.length) {
      adminAiFillModelSelect(data.models, data.model || model);
    } else if (!model && data.model) {
      const input = $id('adminAiModel');
      if (input) input.value = data.model;
    }
    if (resultBox) {
      resultBox.textContent =
        '✅ 连接成功 · ' + data.model + ' · ' + data.latencyMs + 'ms · 回声: ' + (data.sample || '-') +
        (data.autoModel ? ' · 模型已自动识别' : '');
    }
    toast('AI 连接正常', 'ok');
  } catch (err) {
    if (resultBox) resultBox.textContent = '❌ 连接失败：' + err.message;
    toast('AI 连接测试失败：' + err.message, 'err');
  }
}

function adminEmailSettingsPanelHtml(email) {
  if (!email) {
    return '<div class="status-msg warn">邮件设置加载失败，请刷新重试。</div>';
  }
  const passPlaceholder = email.hasPassword
    ? '已保存（尾号 ' + email.passwordLast4 + '），留空保持不变'
    : 'SMTP 密码或授权码';
  const secure = email.secure || 'tls';
  return '<p class="sub">配置系统通知与验证邮件的 SMTP 服务器（支持 SSL/TLS 465、STARTTLS 587 及内网明文端口）。密码仅保存在服务端，永不明文回传。</p>' +
    '<div class="form-row">' +
      '<label style="display:flex; align-items:center; gap:8px;">' +
        '<input type="checkbox" id="adminEmailEnabled"' + (email.enabled ? ' checked' : '') + ' /> 启用邮件发送' +
      '</label>' +
    '</div>' +
    '<div class="row">' +
      '<div class="form-row" style="flex:2;">' +
        '<label for="adminEmailHost">SMTP 主机</label>' +
        '<input  id="adminEmailHost" type="text" maxlength="255" placeholder="smtp.qq.com" value="' + esc(email.host || '') + '" />' +
      '</div>' +
      '<div class="form-row" style="flex:1;">' +
        '<label for="adminEmailPort">端口</label>' +
        '<input  id="adminEmailPort" type="number" min="1" max="65535" value="' + esc(String(email.port || 465)) + '" />' +
      '</div>' +
      '<div class="form-row" style="flex:1;">' +
        '<label for="adminEmailSecure">加密方式</label>' +
        '<select  id="adminEmailSecure">' +
          '<option value="tls"' + (secure === 'tls' ? ' selected' : '') + '>SSL/TLS (465)</option>' +
          '<option value="starttls"' + (secure === 'starttls' ? ' selected' : '') + '>STARTTLS (587)</option>' +
          '<option value="none"' + (secure === 'none' ? ' selected' : '') + '>无加密 (25)</option>' +
        '</select>' +
      '</div>' +
    '</div>' +
    '<div class="row">' +
      '<div class="form-row" style="flex:1;">' +
        '<label for="adminEmailFromName">发件人名称</label>' +
        '<input  id="adminEmailFromName" type="text" maxlength="80" placeholder="灵光英语" value="' + esc(email.fromName || '灵光英语') + '" />' +
      '</div>' +
      '<div class="form-row" style="flex:1;">' +
        '<label for="adminEmailFromAddress">发件人邮箱</label>' +
        '<input  id="adminEmailFromAddress" type="email" maxlength="160" placeholder="noreply@example.com" value="' + esc(email.fromAddress || '') + '" />' +
      '</div>' +
    '</div>' +
    '<div class="row">' +
      '<div class="form-row" style="flex:1;">' +
        '<label for="adminEmailUsername">SMTP 用户名</label>' +
        '<input  id="adminEmailUsername" type="text" maxlength="160" placeholder="noreply@example.com" value="' + esc(email.username || '') + '" />' +
      '</div>' +
      '<div class="form-row" style="flex:1;">' +
        '<label for="adminEmailPassword">SMTP 密码 / 授权码</label>' +
        '<input  id="adminEmailPassword" type="password" autocomplete="new-password" placeholder="' + esc(passPlaceholder) + '" />' +
      '</div>' +
    '</div>' +
    '<div class="row" style="align-items:flex-end;">' +
      '<div class="form-row" style="flex:1; margin-bottom:0;">' +
        '<label for="adminEmailTestTo">测试收件邮箱（留空则发往发件人邮箱）</label>' +
        '<input  id="adminEmailTestTo" type="email" maxlength="160" placeholder="test@example.com" />' +
      '</div>' +
      '<button type="button" class="btn-primary btn-sm" data-admin-action="saveAdminEmailSettings">保存邮件设置</button>' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="testAdminEmailConnection">发送测试邮件</button>' +
    '</div>' +
    '<div class="small muted au-mt-6" id="adminEmailTestResult">' +
      (email.updatedAt ? '最近保存：' + esc(adminFormatDateTime(email.updatedAt)) : '尚未配置') +
    '</div>';
}

async function saveAdminEmailSettings() {
  const body = {
    enabled: $id('adminEmailEnabled') ? $id('adminEmailEnabled').checked : false,
    host: ($id('adminEmailHost') ? $id('adminEmailHost').value : '').trim(),
    port: Number($id('adminEmailPort') ? $id('adminEmailPort').value : 465) || 465,
    secure: ($id('adminEmailSecure') ? $id('adminEmailSecure').value : 'tls').trim(),
    fromName: ($id('adminEmailFromName') ? $id('adminEmailFromName').value : '').trim(),
    fromAddress: ($id('adminEmailFromAddress') ? $id('adminEmailFromAddress').value : '').trim(),
    username: ($id('adminEmailUsername') ? $id('adminEmailUsername').value : '').trim(),
    password: ($id('adminEmailPassword') ? $id('adminEmailPassword').value : ''),
  };
  try {
    const data = await api('/api/admin/email-settings', { method: 'PUT', body });
    adminState.site.email = data.email || adminState.site.email;
    const passInput = $id('adminEmailPassword');
    if (passInput) passInput.value = '';
    toast('邮件发送设置已保存', 'ok');
    renderAdminSiteSection();
  } catch (err) {
    toast('保存失败：' + err.message, 'err');
  }
}

async function testAdminEmailConnection() {
  const resultBox = $id('adminEmailTestResult');
  const to = ($id('adminEmailTestTo') ? $id('adminEmailTestTo').value : '').trim();
  if (resultBox) resultBox.textContent = '正在发送测试邮件…';
  try {
    const data = await api('/api/admin/email-settings/test', {
      method: 'POST',
      body: to ? { to } : {},
      timeoutMs: 30000,
    });
    if (resultBox) {
      resultBox.textContent = '✅ 发送成功 · 已投递至 ' + data.to + ' · ' + data.latencyMs + 'ms';
    }
    toast('测试邮件发送成功', 'ok');
  } catch (err) {
    if (resultBox) resultBox.textContent = '❌ 发送失败：' + err.message;
    toast('测试邮件发送失败：' + err.message, 'err');
  }
}

/** Saves the "author other projects" list shown on the about page. */
async function saveAdminAbout() {
  const projects = $id('adminAboutProjects') ? $id('adminAboutProjects').value : '';
  const btn = $id('adminAboutSaveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/about', {
      method: 'PUT',
      body: { about: { projects } },
    });
    adminState.site.about = data.about || adminState.site.about;
    toast('其他作品已保存', 'ok');
    renderAdminSiteSection();
  } catch (err) {
    toast('保存失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

/** Saves the about-page donation settings. */
async function saveAdminDonation() {
  const enabled = $id('adminDonationEnabled') ? $id('adminDonationEnabled').checked : false;
  const wechatId = ($id('adminDonationWechatId') ? $id('adminDonationWechatId').value : '').trim();
  const note = ($id('adminDonationNote') ? $id('adminDonationNote').value : '').trim();
  const goalInput = $id('adminDonationGoal');
  const goalNote = ($id('adminDonationGoalNote') ? $id('adminDonationGoalNote').value : '').trim();
  const goalYuan = goalInput ? Number(goalInput.value) : 0;
  if (!Number.isFinite(goalYuan) || goalYuan < 0 || goalYuan > 1000000) {
    toast('捐赠目标金额必须在 0 ~ 1000000 元之间', 'warn');
    return;
  }
  const goalCents = Math.round(goalYuan * 100);
  if (wechatId.length > 60) { toast('微信号最多 60 个字符', 'warn'); return; }
  if (note.length > 300) { toast('捐助说明最多 300 个字符', 'warn'); return; }
  if (goalNote.length > 60) { toast('目标用途说明最多 60 个字符', 'warn'); return; }
  const btn = $id('adminDonationSaveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/donation', {
      method: 'PUT',
      body: { donation: { enabled, wechatId, note, goalCents, goalNote } },
    });
    adminState.site.donation = data.donation || adminState.site.donation;
    toast('关于页配置已保存', 'ok');
    await loadPublicSiteInfo();
    renderAdminSiteSection();
  } catch (err) {
    toast('保存失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

/** Decodes a picked image file into a drawable source. */
function adminLoadImageSource(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = function () {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error('图片解码失败，请换一张图片'));
    };
    image.src = url;
  });
}

/** Renders the source into a canvas and exports it as a blob. */
function adminRenderCanvas(source, width, height, type, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return new Promise(function (resolve) {
    canvas.toBlob(function (blob) {
      resolve(blob);
    }, type, quality);
  });
}

/**
 * Downscales the picked donation image to roughly [targetBytes].
 *
 * Large phone photos are several megabytes; the QR code is displayed at
 * 168 px, so the original pixels are wasted bandwidth. PNG is preferred
 * (lossless, best for QR codes); when it stays too large the image falls back
 * to JPEG and keeps shrinking until it fits.
 */
async function adminCompressDonationImage(file, targetBytes) {
  const source = await adminLoadImageSource(file);
  const originalWidth = source.width || source.naturalWidth || 1;
  const originalHeight = source.height || source.naturalHeight || 1;
  const maxSide = 1400;
  let width = originalWidth;
  let height = originalHeight;
  if (Math.max(width, height) > maxSide) {
    const ratio = maxSide / Math.max(width, height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }
  let type = 'image/png';
  let blob = await adminRenderCanvas(source, width, height, type);
  if (!blob || blob.size > targetBytes) {
    type = 'image/jpeg';
    blob = await adminRenderCanvas(source, width, height, type, 0.9);
  }
  while (blob && blob.size > targetBytes && Math.max(width, height) > 320) {
    width = Math.max(1, Math.round(width * 0.8));
    height = Math.max(1, Math.round(height * 0.8));
    blob = await adminRenderCanvas(source, width, height, type, 0.9);
  }
  if (source.close) source.close();
  if (!blob) throw new Error('图片压缩失败，请换一张图片');
  return { blob: blob, width: width, height: height, type: type };
}

/** Uploads the WeChat donation QR code with progress feedback. */
async function uploadAdminDonationQr() {
  const fileEl = $id('adminDonationQrFile');
  const file = fileEl && fileEl.files && fileEl.files[0] ? fileEl.files[0] : null;
  if (!file) { toast('请先选择收款码图片', 'warn'); return; }
  const limit = Number(adminState.site.donationLimits && adminState.site.donationLimits.maxQrBytes) || 10485760;
  const target = Number(adminState.site.donationLimits && adminState.site.donationLimits.targetQrBytes) || 1048576;
  if (file.size <= 0) { toast('收款码文件不能为空', 'warn'); return; }
  if (file.size > limit) {
    toast('收款码不能超过 ' + Math.floor(limit / (1024 * 1024)) + ' MB', 'warn');
    return;
  }
  const btn = $id('adminDonationQrUploadBtn');
  const progress = $id('adminDonationProgress');
  const bar = $id('adminDonationBar');
  const status = $id('adminDonationUploadStatus');
  setLoading(btn, true);
  if (progress) progress.hidden = false;
  if (bar) bar.style.width = '0%';
  if (status) status.textContent = '正在压缩图片…';
  try {
    const compressed = await adminCompressDonationImage(file, target);
    if (status) {
      status.textContent = '已压缩至 ' + Math.max(1, Math.round(compressed.blob.size / 1024)) +
        ' KB（' + compressed.width + '×' + compressed.height + '），正在上传…';
    }
    if (bar) bar.style.width = '5%';
    const data = await adminUploadDonationQrFile(compressed.blob, function (percent) {
      if (bar) bar.style.width = percent + '%';
      if (status) status.textContent = '正在上传… ' + percent + '%';
    });
    adminState.site.donation = data.donation || adminState.site.donation;
    adminState.site.donationQr = data.qr || adminState.site.donationQr;
    if (bar) bar.style.width = '100%';
    if (status) status.textContent = '上传完成';
    toast('收款码已更新', 'ok');
    renderAdminSiteSection();
  } catch (err) {
    toast('上传失败：' + (err && err.message ? err.message : '未知错误'), 'err');
  } finally {
    setLoading(btn, false);
    if (progress && document.body.contains(progress)) progress.hidden = true;
  }
}

/** Removes the stored donation QR code. */
async function removeAdminDonationQr() {
  const confirmed = await lpConfirm('确定要移除当前收款码吗？移除后关于页将不再展示捐助二维码。', { okText: '移除' });
  if (!confirmed) return;
  const btn = $id('adminDonationQrRemoveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/donation/qr', { method: 'DELETE' });
    adminState.site.donation = data.donation || adminState.site.donation;
    adminState.site.donationQr = { available: false, url: '', bytes: 0 };
    toast('收款码已移除', 'ok');
    renderAdminSiteSection();
  } catch (err) {
    toast('移除失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

/** Wraps the QR upload in XHR with progress, bearer auth and error parsing. */
function adminUploadDonationQrFile(file, onProgress) {
  return new Promise(function (resolve, reject) {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/donation/qr', true);
    xhr.setRequestHeader('Authorization', 'Bearer ' + state.token);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.upload.onprogress = function (event) {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = function () { reject(new Error('网络错误或上传被中断')); };
    xhr.onabort = function () { reject(new Error('上传已取消')); };
    xhr.onload = function () {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch (err) {
        console.warn('Failed to parse donation QR response:', err);
      }
      if (xhr.status === 401) {
        handleInvalidToken();
        reject(new Error('登录令牌已失效，请重新登录'));
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(data && data.error ? data.error : '上传失败 (HTTP ' + xhr.status + ')'));
        return;
      }
      resolve(data);
    };
    xhr.send(file);
  });
}

/* ---------- Admin: donation records ---------- */

/** Formats cents as a yuan string for admin tables. */
function adminDonationYuan(cents) {
  const yuan = Math.round(Number(cents) || 0) / 100;
  return '¥' + yuan.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

function adminDonationStatusBadge(status) {
  const label = ADMIN_DONATION_STATUS_LABELS[status] || status;
  const css = { pending: 'donate-tag-pending', confirmed: 'donate-tag-confirmed', rejected: 'donate-tag-rejected' }[status] || '';
  return '<span class="tag ' + css + '">' + esc(label) + '</span>';
}

async function loadAdminDonationsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.donations;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载捐赠记录…');
  try {
    const params = new URLSearchParams({
      q: st.q,
      status: st.status,
      limit: String(st.limit),
      offset: String(st.offset),
    });
    const data = await api('/api/admin/donations?' + params.toString(), { signal: controller ? controller.signal : undefined });
    if (requestId !== st.requestId) return;
    st.total = Number(data.total) || 0;
    st.items = Array.isArray(data.items) ? data.items : [];
    st.stats = data.stats || st.stats;
    if (st.offset > 0 && st.items.length === 0 && st.total > 0) {
      st.offset = Math.max(0, Math.floor((st.total - 1) / st.limit) * st.limit);
      st.loading = false;
      return loadAdminDonationsSection();
    }
    renderAdminDonationsSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载捐赠记录失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminDonationsToolbarHtml(st) {
  return '<div class="admin-toolbar">' +
    '<div class="search-box admin-search">' + ADMIN_SEARCH_ICON +
      '<input id="adminDonationSearch" type="search" placeholder="搜索昵称、留言或记录编号…" value="' + esc(st.q) + '" ' +
      'data-admin-input="applyAdminDonationFilters" data-admin-enter="applyAdminDonationFilters" aria-label="搜索捐赠记录" />' +
    '</div>' +
    '<select id="adminDonationStatus" data-admin-change="applyAdminDonationFilters" aria-label="按状态筛选">' +
      adminOptions([['', '全部状态'], ['pending', '待确认'], ['confirmed', '已确认'], ['rejected', '已谢绝']], st.status) +
    '</select>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminDonationFilters">筛选</button>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminDonationFilters">重置</button>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="openAdminDonationCreator">＋ 登记线下捐赠</button>' +
  '</div>';
}

function adminDonationRowHtml(item) {
  const id = esc(item.id);
  const message = String(item.message || '').trim();
  const note = String(item.note || '').trim();
  const meta = [];
  if (message) meta.push('留言：' + message);
  if (note) meta.push('备注：' + note);
  return '<tr>' +
    '<td><div class="admin-story-title">' + adminDonationYuan(item.amountCents) + '</div>' +
      '<div class="small muted">' + (meta.length ? esc(meta.join(' · ')) : '无留言') + '</div></td>' +
    '<td>' + esc(String(item.nickname || '').trim() || '爱心人士') + '</td>' +
    '<td>' + adminDonationStatusBadge(item.status) + '</td>' +
    '<td><span class="tag">' + esc(ADMIN_DONATION_SOURCE_LABELS[item.source] || item.source) + '</span></td>' +
    '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.confirmedAt || item.createdAt)) + '</td>' +
    '<td><div class="admin-actions">' +
      (item.status !== 'confirmed'
        ? '<button type="button" class="btn-primary btn-sm" data-admin-action="setAdminDonationStatus" data-admin-arg="' + id + '" data-admin-arg2="confirmed">确认</button>' : '') +
      (item.status !== 'rejected'
        ? '<button type="button" class="btn-outline btn-sm" data-admin-action="setAdminDonationStatus" data-admin-arg="' + id + '" data-admin-arg2="rejected">谢绝</button>' : '') +
      (item.status === 'confirmed'
        ? '<button type="button" class="btn-ghost btn-sm" data-admin-action="setAdminDonationStatus" data-admin-arg="' + id + '" data-admin-arg2="pending">撤销确认</button>' : '') +
      '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteAdminDonation" data-admin-arg="' + id + '">删除</button>' +
    '</div></td>' +
  '</tr>';
}

function adminDonationsBodyHtml(st) {
  if (!st.items.length) {
    return '<div class="empty-state">' + (st.q || st.status
      ? '没有符合条件的捐赠记录。'
      : '还没有捐赠记录。门户访客提交的捐赠意向会出现在这里等待确认。') + '</div>';
  }
  const rows = st.items.map(adminDonationRowHtml).join('');
  return '<div class="admin-table-wrap"><table class="admin-table">' +
    '<thead><tr><th>金额与留言</th><th>署名</th><th>状态</th><th>来源</th><th>时间</th><th>操作</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>' +
  adminPagerHtml(st, 'adminDonationPage');
}

function renderAdminDonationsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.donations;
  const stats = st.stats || { confirmedCents: 0, supporters: 0, pending: 0, total: 0 };
  const goal = adminState.site.donation || {};
  const goalCents = Number(goal.goalCents) || 0;
  const percent = goalCents > 0 ? Math.min(100, Math.round((stats.confirmedCents / goalCents) * 100)) : 0;
  box.innerHTML = '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">捐赠管理</h3>' +
    '<p class="small muted au-note-sm">访客在门户「捐赠支持」页提交的捐赠意向显示为「待确认」；核对微信到账后点「确认」即计入捐赠进度并上榜。确认后金额将计入目标进度（当前目标：' +
      (goalCents > 0 ? adminDonationYuan(goalCents) + '，已完成 ' + percent + '%' : '未设置，可在「站点配置」中配置') + '）。</p>' +
    '<div class="admin-stat-grid">' +
      adminStatCard('已确认总额', adminDonationYuan(stats.confirmedCents), goalCents > 0 ? '目标 ' + adminDonationYuan(goalCents) : '未设目标') +
      adminStatCard('支持者', stats.supporters, '位') +
      adminStatCard('待确认', stats.pending, '笔意向等待核对') +
      adminStatCard('记录总数', stats.total, '含已谢绝') +
    '</div>' +
    adminDonationsToolbarHtml(st) +
    '<div class="small muted au-count">共 ' + st.total + ' 条记录' +
      (st.q || st.status ? ' · 已应用筛选条件' : '') + '</div>' +
    adminDonationsBodyHtml(st) +
  '</div>';
}

function findAdminDonation(id) {
  return adminState.donations.items.find(function (item) { return item.id === id; }) || null;
}

function applyAdminDonationFilters() {
  const st = adminState.donations;
  const search = $id('adminDonationSearch');
  const status = $id('adminDonationStatus');
  st.q = search ? search.value.trim() : '';
  st.status = status ? status.value : '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminDonationsSection();
}

function resetAdminDonationFilters() {
  const st = adminState.donations;
  st.q = '';
  st.status = '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminDonationsSection();
}

function adminDonationPage(dir) {
  const st = adminState.donations;
  const next = st.offset + dir * st.limit;
  if (next < 0) return;
  if (dir > 0 && next >= st.total) return;
  st.offset = next;
  syncAdminUrl();
  loadAdminDonationsSection();
}

/** Confirms / rejects / re-opens a donation record. */
async function setAdminDonationStatus(id, status) {
  const item = findAdminDonation(id);
  const summary = item ? adminDonationYuan(item.amountCents) + '（' + (String(item.nickname || '').trim() || '爱心人士') + '）' : id;
  const prompts = {
    confirmed: { text: '确定确认捐赠 ' + summary + ' 吗？确认后将计入捐赠目标进度并展示在门户爱心榜单。', ok: '确认捐赠', tone: 'ok' },
    rejected: { text: '确定谢绝捐赠 ' + summary + ' 吗？谢绝的记录不会展示在门户。', ok: '谢绝', tone: 'warn' },
    pending: { text: '确定将 ' + summary + ' 撤回为待确认吗？撤回后将从捐赠进度与榜单中移除。', ok: '撤回', tone: 'warn' },
  };
  const prompt = prompts[status] || prompts.confirmed;
  if (!(await lpConfirm(prompt.text, { okText: prompt.ok }))) return;
  try {
    await api('/api/admin/donations/' + encodeURIComponent(id), {
      method: 'PATCH',
      body: { status: status },
    });
    toast(prompt.ok + '成功', 'ok');
    await loadAdminDonationsSection();
  } catch (err) {
    toast('操作失败：' + err.message, 'err');
  }
}

async function deleteAdminDonation(id) {
  const item = findAdminDonation(id);
  const summary = item ? adminDonationYuan(item.amountCents) + '（' + (String(item.nickname || '').trim() || '爱心人士') + '）' : id;
  if (!(await lpConfirm('确定要删除捐赠记录 ' + summary + ' 吗？删除后无法恢复。', { okText: '删除记录' }))) return;
  try {
    await api('/api/admin/donations/' + encodeURIComponent(id), { method: 'DELETE' });
    toast('捐赠记录已删除', 'ok');
    await loadAdminDonationsSection();
  } catch (err) {
    toast('删除失败：' + err.message, 'err');
  }
}

/** Opens the manual registration modal for offline (already received) donations. */
function openAdminDonationCreator() {
  openAdminModal(
    adminModalHeader('登记线下捐赠') +
    '<form class="admin-form" data-admin-submit="saveAdminDonationCreate">' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminDonationCreateAmount"><span>金额（元，1 ~ 100000）</span>' +
          '<input id="adminDonationCreateAmount" type="number" min="1" max="100000" step="0.01" required inputmode="decimal" /></label>' +
        '<label class="form-row" for="adminDonationCreateNickname"><span>署名（选填，最长 24 字）</span>' +
          '<input id="adminDonationCreateNickname" type="text" maxlength="24" placeholder="未填显示「爱心人士」" /></label>' +
      '</div>' +
      '<label class="form-row" for="adminDonationCreateMessage"><span>留言（选填，最长 60 字）</span>' +
        '<input id="adminDonationCreateMessage" type="text" maxlength="60" /></label>' +
      '<label class="form-row" for="adminDonationCreateNote"><span>管理员备注（选填，最长 200 字，仅后台可见）</span>' +
        '<input id="adminDonationCreateNote" type="text" maxlength="200" placeholder="例如：微信转账单号" /></label>' +
      '<label class="row admin-policy-toggle" for="adminDonationCreateConfirmed">' +
        '<input id="adminDonationCreateConfirmed" type="checkbox" checked />' +
        '<span>登记为已确认（计入目标进度并上榜；取消勾选则保存为待确认）</span></label>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminDonationCreateSaveBtn">保存记录</button>' +
      '</div>' +
    '</form>'
  );
}

async function saveAdminDonationCreate() {
  const amountInput = $id('adminDonationCreateAmount');
  const yuan = amountInput ? Number(amountInput.value) : 0;
  if (!Number.isFinite(yuan) || yuan < 1 || yuan > 100000) {
    toast('金额必须在 1 ~ 100000 元之间', 'warn');
    return;
  }
  const nickname = ($id('adminDonationCreateNickname') ? $id('adminDonationCreateNickname').value : '').trim();
  const message = ($id('adminDonationCreateMessage') ? $id('adminDonationCreateMessage').value : '').trim();
  const note = ($id('adminDonationCreateNote') ? $id('adminDonationCreateNote').value : '').trim();
  const confirmed = $id('adminDonationCreateConfirmed') ? $id('adminDonationCreateConfirmed').checked : true;
  const btn = $id('adminDonationCreateSaveBtn');
  setLoading(btn, true);
  try {
    await api('/api/admin/donations', {
      method: 'POST',
      body: {
        amount: yuan,
        nickname: nickname,
        message: message,
        note: note,
        confirmed: confirmed,
      },
    });
    toast(confirmed ? '捐赠已登记并确认' : '捐赠已登记为待确认', 'ok');
    closeAdminModal();
    await loadAdminDonationsSection();
  } catch (err) {
    toast('登记失败：' + err.message, 'err');
    setLoading(btn, false);
  }
}

async function saveAdminSite() {
  const name = ($id('adminSiteName').value || '').trim();
  const publicUrl = ($id('adminSiteUrl').value || '').trim();
  const description = ($id('adminSiteDesc').value || '').trim();
  const defaultVoice = ($id('adminSiteVoice').value || '').trim();
  const readingVoice = ($id('adminSiteReadingVoice').value || '').trim();
  const dialogueVoice = ($id('adminSiteDialogueVoice').value || '').trim();
  const chineseVoice = ($id('adminSiteChineseVoice').value || '').trim();
  if (!name) { toast('站点名称不能为空', 'warn'); return; }
  if (publicUrl && !/^https?:\/\//i.test(publicUrl)) {
    toast('站点地址必须以 http:// 或 https:// 开头', 'warn');
    return;
  }
  if (!defaultVoice) { toast('默认朗读音色不能为空', 'warn'); return; }
  if (!/^[A-Za-z0-9._-]+$/.test(defaultVoice)) {
    toast('默认朗读音色仅允许字母、数字、点、下划线与连字符', 'warn');
    return;
  }
  if (readingVoice && !/^[A-Za-z0-9._-]+$/.test(readingVoice)) {
    toast('单句朗读音色仅允许字母、数字、点、下划线与连字符', 'warn');
    return;
  }
  if (dialogueVoice && !/^[A-Za-z0-9._-]+$/.test(dialogueVoice)) {
    toast('对话英语音色仅允许字母、数字、点、下划线与连字符', 'warn');
    return;
  }
  if (chineseVoice && !/^[A-Za-z0-9._-]+$/.test(chineseVoice)) {
    toast('中文播音音色仅允许字母、数字、点、下划线与连字符', 'warn');
    return;
  }
  const btn = $id('adminSiteSaveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/site', {
      method: 'PUT',
      body: {
        site: { name, publicUrl, description, defaultVoice, readingVoice, dialogueVoice, chineseVoice },
      },
    });
    adminState.site.info = data.site || adminState.site.info;
    adminState.site.policy = data.policy || adminState.site.policy;
    adminState.site.updatedAt = new Date().toISOString();
    toast('站点配置已保存', 'ok');
    await loadPublicSiteInfo();
    renderAdminSiteSection();
  } catch (err) {
    toast('保存失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

async function saveAdminPolicy() {
  const allowRegistration = Boolean($id('adminPolicyAllowRegistration').checked);
  const maintenanceMode = Boolean($id('adminPolicyMaintenanceMode').checked);
  const maintenanceMessage = ($id('adminPolicyMaintenanceMessage').value || '').trim();
  if (maintenanceMessage.length > 200) {
    toast('维护公告最多 200 个字符', 'warn');
    return;
  }
  const minUsername = Math.trunc(Number($id('adminPolicyMinUsername').value));
  const minPassword = Math.trunc(Number($id('adminPolicyMinPassword').value));
  if (!Number.isFinite(minUsername) || minUsername < 2 || minUsername > 32) {
    toast('用户名最小长度必须是 2–32 的整数', 'warn');
    return;
  }
  if (!Number.isFinite(minPassword) || minPassword < 8 || minPassword > 64) {
    toast('密码最小长度必须是 8–64 的整数', 'warn');
    return;
  }
  const registration = {
    requireEmail: Boolean($id('adminPolicyRequireEmail').checked),
    requireStrongPassword: Boolean($id('adminPolicyStrongPassword').checked),
    minUsernameLength: minUsername,
    minPasswordLength: minPassword,
  };
  const btn = $id('adminPolicySaveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/site', {
      method: 'PUT',
      body: { policy: { allowRegistration, maintenanceMode, maintenanceMessage, registration } },
    });
    adminState.site.policy = data.policy || adminState.site.policy;
    if (data.site) adminState.site.info = data.site;
    adminState.site.updatedAt = new Date().toISOString();
    toast('站点运行策略已保存', 'ok');
    await loadPublicSiteInfo();
    renderAdminSiteSection();
  } catch (err) {
    toast('保存运行策略失败：' + err.message, 'err');
    setLoading(btn, false);
  }
}
