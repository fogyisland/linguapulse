/* ==========================================================================
   LinguaPulse Cloud Portal — personal account centre
   Profile, usage stats, detailed learning archive, preferences and password
   change. The administrator console lives in the concatenated client_admin_*.js
   modules. Requires client_core.js.
   ========================================================================== */

const AVATAR_COLORS = ['#2563eb', '#4f46e5', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#16a34a'];
const ACCOUNT_URL_DAYS = [7, 30, 90];
const ACCOUNT_URL_MODES = ['dictation', 'pronunciation'];
const ACCOUNT_URL_STATUSES = ['mastered', 'review', 'learning'];
const ACCOUNT_SECTION_IDS = [
  'accountSecOverview', 'accountSecAnalysis', 'accountSecContent',
  'accountSecTimeline', 'accountSecMcp', 'accountSecSettings',
];
let accountSectionRaf = 0;
let accountSectionLockUntil = 0;
let accountScrollAnimation = 0;
let accountProfile = null;
const accountRecordsState = {
  data: null,
  days: 30,
  mode: '',
  status: '',
  q: '',
  page: 1,
  pageSize: 8,
  timelinePage: 1,
  timelinePageSize: 10,
  loading: false,
  requestId: 0,
  searchTimer: 0,
};

function initials(name) {
  const clean = String(name || 'U').trim();
  return clean.slice(0, 1).toUpperCase();
}

/* ---------- Account: URL-synced archive filters ---------- */

/** Pushes the committed filter state back into the visible controls. */
function syncAccountFilterControls() {
  const st = accountRecordsState;
  const search = $id('accountContentSearch');
  if (search) search.value = st.q || '';
  const mode = $id('accountContentMode');
  if (mode) mode.value = st.mode || '';
  const status = $id('accountContentStatus');
  if (status) status.value = st.status || '';
  document.querySelectorAll('#accountDaysSeg button').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.days) === Number(st.days));
  });
}

/** Reads whitelisted filter params from the current URL into the archive state. */
function applyAccountUrlToState() {
  const st = accountRecordsState;
  let params;
  try {
    params = new URLSearchParams(window.location.search || '');
  } catch (err) {
    console.warn('解析个人中心查询参数失败', err);
    params = new URLSearchParams();
  }
  const days = Number(params.get('days'));
  st.days = ACCOUNT_URL_DAYS.includes(days) ? days : 30;
  const mode = params.get('mode') || '';
  st.mode = ACCOUNT_URL_MODES.includes(mode) ? mode : '';
  const status = params.get('status') || '';
  st.status = ACCOUNT_URL_STATUSES.includes(status) ? status : '';
  st.q = String(params.get('q') || '').trim().slice(0, 80);
  const page = Number(params.get('page'));
  st.page = Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1;
  const timelinePage = Number(params.get('timelinePage'));
  st.timelinePage = Number.isInteger(timelinePage) && timelinePage >= 1 && timelinePage <= 1000 ? timelinePage : 1;
  syncAccountFilterControls();
}

/** Compact URL query for the archive filters (defaults are omitted). */
function accountRecordUrlParams() {
  const st = accountRecordsState;
  const params = new URLSearchParams();
  if (Number(st.days) !== 30) params.set('days', String(st.days));
  if (st.mode) params.set('mode', st.mode);
  if (st.status) params.set('status', st.status);
  if (st.q) params.set('q', st.q);
  if (Number(st.page) > 1) params.set('page', String(st.page));
  if (Number(st.timelinePage) > 1) params.set('timelinePage', String(st.timelinePage));
  return params;
}

/** Keeps `/account?...` shareable/refresh-safe without adding history entries. */
function syncAccountRecordUrl() {
  if (!state.token || typeof history === 'undefined' || typeof history.replaceState !== 'function') return;
  if ((window.location.pathname.replace(/\/+$/, '') || '/') !== '/account') return;
  const qs = accountRecordUrlParams().toString();
  const next = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
  const current = window.location.pathname + window.location.search + window.location.hash;
  if (next === current) return;
  try {
    history.replaceState(history.state, '', next);
  } catch (err) {
    console.warn('同步个人中心筛选到 URL 失败', err);
  }
}

/** Clears archive filters when the visitor is signed out. */
function resetAccountRecordState() {
  const st = accountRecordsState;
  clearTimeout(st.searchTimer);
  st.data = null;
  st.days = 30;
  st.mode = '';
  st.status = '';
  st.q = '';
  st.page = 1;
  st.timelinePage = 1;
  st.loading = false;
  syncAccountFilterControls();
}

/* ---------- Account: in-page section navigation ---------- */

function setActiveAccountSection(id) {
  document.querySelectorAll('#accountSectionNav .account-section-chip').forEach((chip) => {
    const on = chip.dataset.accountSection === id;
    chip.classList.toggle('active', on);
    if (on) chip.setAttribute('aria-current', 'true'); else chip.removeAttribute('aria-current');
  });
}

/** Highlights the section currently under the sticky rail while scrolling. */
function updateAccountSectionActive() {
  if (document.body.dataset.tab !== 'account') return;
  if (Date.now() < accountSectionLockUntil) return;
  const content = $id('accountContent');
  if (!content || content.style.display === 'none') return;
  const anchorY = 140;
  let active = ACCOUNT_SECTION_IDS[0];
  ACCOUNT_SECTION_IDS.forEach((id) => {
    const el = $id(id);
    if (el && el.getBoundingClientRect().top <= anchorY) active = id;
  });
  const doc = document.documentElement;
  if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) {
    active = ACCOUNT_SECTION_IDS[ACCOUNT_SECTION_IDS.length - 1];
  }
  setActiveAccountSection(active);
}

/** Scrolls the window instantly, bypassing the global `scroll-behavior: smooth`. */
function accountScrollTo(y) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, y);
  root.style.scrollBehavior = previous;
}

/** Cancels an in-flight chip-triggered scroll animation. */
function cancelAccountScrollAnimation() {
  if (!accountScrollAnimation) return;
  cancelAnimationFrame(accountScrollAnimation);
  accountScrollAnimation = 0;
}

/**
 * Animates the window to a target offset with a short ease-out curve. Native
 * smooth scrolling scales its duration with distance, which makes long jumps
 * to lower account sections feel sluggish; a fixed budget keeps them snappy.
 */
function animateAccountScroll(targetY, duration) {
  cancelAccountScrollAnimation();
  const startY = window.scrollY;
  const delta = targetY - startY;
  if (Math.abs(delta) < 2 || typeof window.requestAnimationFrame !== 'function') {
    accountScrollTo(targetY);
    return;
  }
  const startAt = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    accountScrollTo(startY + delta * eased);
    if (progress < 1) {
      accountScrollAnimation = window.requestAnimationFrame(step);
    } else {
      accountScrollAnimation = 0;
    }
  };
  accountScrollAnimation = window.requestAnimationFrame(step);
}

/** Chip handler: scrolls the target section under the sticky rail. */
function scrollToAccountSection(event, id) {
  if (event && typeof event.preventDefault === 'function') event.preventDefault();
  const target = $id(id);
  if (!target) return;
  const reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const padTop = parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const marginTop = parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const targetY = Math.min(maxY, Math.max(0, window.scrollY + target.getBoundingClientRect().top - padTop - marginTop));
  const distance = Math.abs(targetY - window.scrollY);
  const duration = Math.min(640, Math.max(360, 300 + distance * 0.09));
  accountSectionLockUntil = Date.now() + Math.max(800, duration + 120);
  setActiveAccountSection(id);
  if (reduceMotion) {
    cancelAccountScrollAnimation();
    accountScrollTo(targetY);
    return;
  }
  animateAccountScroll(targetY, duration);
}

/** Wires the throttled scroll spy once for the account centre. */
function initAccountSectionNav() {
  if (initAccountSectionNav.bound) return;
  initAccountSectionNav.bound = true;
  window.addEventListener('scroll', () => {
    if (accountSectionRaf) return;
    accountSectionRaf = window.requestAnimationFrame(() => {
      accountSectionRaf = 0;
      updateAccountSectionActive();
    });
  }, { passive: true });
  ['wheel', 'touchstart'].forEach((type) => {
    window.addEventListener(type, cancelAccountScrollAnimation, { passive: true });
  });
}

/* ---------- Account centre ---------- */
async function loadAccount() {
  if (!state.token) {
    accountRecordsState.requestId += 1;
    resetAccountRecordState();
    $id('accountGuest').style.display = 'block';
    $id('accountContent').style.display = 'none';
    accountProfile = null;
    // Filter params are meaningless once signed out; drop them from the URL.
    if ((window.location.pathname.replace(/\/+$/, '') || '/') === '/account' && window.location.search) {
      try {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.hash);
      } catch (err) {
        console.warn('清除个人中心查询参数失败', err);
      }
    }
    return;
  }
  $id('accountGuest').style.display = 'none';
  $id('accountContent').style.display = 'block';
  const st = accountRecordsState;
  applyAccountUrlToState();
  initAccountSectionNav();
  const requestId = ++st.requestId;
  st.loading = true;
  try {
    const [data, records] = await Promise.all([
      api('/api/users/me/profile'),
      api('/api/users/me/records?' + accountRecordQueryParams().toString()),
    ]);
    if (requestId !== st.requestId) return;
    accountProfile = data;
    st.data = records;
    if (records.contents) st.page = records.contents.page;
    if (records.timeline) st.timelinePage = records.timeline.page;
    renderAccount(data);
    renderAccountRecords(records);
    syncAccountRecordUrl();
    window.requestAnimationFrame(updateAccountSectionActive);
    // Refresh the voice catalogue in the background so the profile select
    // shows the synced upstream groups (falls back to bundled groups on
    // failure); re-render keeps whatever value the user has picked.
    loadAdminVoiceCatalog()
      .catch(() => {})
      .finally(() => {
        if (accountProfile) renderProfileVoiceFields(accountProfile.user);
      });
  } catch (err) {
    if (requestId !== st.requestId) return;
    toast('加载个人中心失败：' + err.message, 'err');
  } finally {
    if (requestId === st.requestId) st.loading = false;
  }
}

/* ---------- Profile page (我的): config centre + login security ---------- */

let profilePageRequestId = 0;

const AUTH_EVENT_LABELS = { login: '登录', register: '注册', logout: '登出' };

/**
 * Loads everything the standalone profile page needs: the user record for the
 * config forms plus the personal login-security feed (failed attempts, source
 * IPs and a 24h brute-force signal). Both requests run in parallel; a stale
 * response after rapid tab switches is dropped via the request id.
 */
async function loadProfilePage() {
  if (!state.token) return;
  const requestId = ++profilePageRequestId;
  try {
    const [data, security] = await Promise.all([
      api('/api/users/me/profile'),
      api('/api/users/me/auth-logs'),
    ]);
    if (requestId !== profilePageRequestId) return;
    accountProfile = data;
    renderProfilePage(data, security);
  } catch (err) {
    if (requestId !== profilePageRequestId) return;
    const box = $id('profileSecurityBox');
    if (box) {
      box.innerHTML = '<div class="empty-state">登录安全信息加载失败：' +
        esc(err.message || '未知错误') + '</div>';
    }
    toast('加载我的页面失败：' + err.message, 'err');
  }
}

/** Renders the profile page: user card, config forms and the security feed. */
function renderProfilePage(data, securityData) {
  const user = data && data.user ? data.user : null;
  if (!user) return;
  renderProfileUserCard(user);
  // The config fields live on this page; keep them in sync with the cloud.
  $id('profileDisplayName').value = user.displayName || '';
  $id('profileEmail').value = user.email || '';
  $id('profileTargetLevel').value = user.targetLevel || 'B1';
  $id('profileDailyGoal').value = user.dailyGoalXp ?? 50;
  renderProfileVoiceFields(user);
  renderAvatarPicker(user.avatarColor || '#2563eb');
  renderProfileSecurity(securityData && securityData.security, securityData && securityData.items);
}

function renderProfileUserCard(user) {
  const avatar = $id('profileSelfAvatar');
  if (avatar) {
    avatar.style.background = user.avatarColor || '#2563eb';
    avatar.textContent =
      String(user.displayName || user.username || 'U').trim().charAt(0).toUpperCase() || 'U';
  }
  const name = $id('profileSelfName');
  if (name) name.textContent = user.displayName || user.username || '我的账号';
  const role = $id('profileSelfRole');
  if (role) {
    const isAdminUser = user.role === 'admin';
    role.textContent = isAdminUser ? '管理员' : '普通用户';
    role.className = 'role-badge ' + (isAdminUser ? 'role-admin' : 'role-user');
  }
  const meta = $id('profileSelfMeta');
  if (meta) {
    meta.textContent = '@' + user.username +
      (user.email ? ' · ' + user.email : '') +
      (user.createdAt ? ' · 注册于 ' + formatDate(user.createdAt) : '');
  }
}

/**
 * Login-security feed for the profile page. A burst of failures inside the
 * last 24h is surfaced as an explicit brute-force warning, followed by the
 * distinct source IPs of failed attempts and the recent event list.
 */
function renderProfileSecurity(security, items) {
  const box = $id('profileSecurityBox');
  if (!box) return;
  if (!security) {
    box.innerHTML = '<div class="empty-state">暂无登录安全记录。</div>';
    return;
  }
  const failedTotal = (security.loginFailed || 0) + (security.registerFailed || 0);
  const last24h = security.last24hFailed || 0;
  let banner;
  if (last24h >= 5) {
    banner = '<div class="callout warn" style="margin-bottom:10px;">⚠️ 过去 24 小时出现 <strong>' + last24h +
      '</strong> 次登录/注册失败，可能有人正在尝试破解您的密码，建议立即修改密码。</div>';
  } else if (failedTotal > 0) {
    banner = '<div class="callout tip" style="margin-bottom:10px;">历史上共 <strong>' + failedTotal +
      '</strong> 次失败尝试（24 小时内 ' + last24h + ' 次），均已被拒绝。如非本人操作，请修改密码。</div>';
  } else {
    banner = '<div class="callout tip" style="margin-bottom:10px;">✅ 未发现异常登录，所有记录均为成功操作。</div>';
  }
  const failedIps = Array.isArray(security.failedIps) ? security.failedIps : [];
  const ipsHtml = failedIps.length
    ? '<div class="form-row"><label>失败尝试来源 IP</label><div class="auth-log-ips">' +
      failedIps.map((entry) =>
        '<span class="auth-log-ip" title="最近 ' + esc(formatDateTime(entry.lastAt)) +
        '，共 ' + entry.count + ' 次">' + esc(entry.ip) + ' × ' + entry.count + '</span>').join('') +
      '</div></div>'
    : '';
  const list = Array.isArray(items) ? items : [];
  const rows = list.map((log) => {
    const isOk = log.status === 'success';
    const eventLabel = AUTH_EVENT_LABELS[log.event] || log.event;
    return '<div class="auth-log-row">' +
      '<div class="auth-log-main">' +
        '<span class="auth-log-event">' + esc(eventLabel) + '</span>' +
        '<span class="auth-log-badge ' + (isOk ? 'is-ok' : 'is-fail') + '">' + (isOk ? '成功' : '失败') + '</span>' +
        '<span class="small muted">' + esc(formatDateTime(log.createdAt)) + '</span>' +
      '</div>' +
      '<div class="small muted auth-log-meta">' +
        (log.ip ? 'IP ' + esc(log.ip) : 'IP 未知') +
        (log.userAgent ? ' · ' + esc(shortenUserAgent(log.userAgent)) : '') +
      '</div>' +
    '</div>';
  }).join('');
  box.innerHTML =
    banner +
    '<div class="metrics-grid" style="margin-bottom:12px;">' +
      '<div class="metric-box"><div class="m-val">' + (security.total || 0) + '</div><div class="m-lbl">安全事件</div></div>' +
      '<div class="metric-box"><div class="m-val">' + (security.loginSuccess || 0) + '</div><div class="m-lbl">成功登录</div></div>' +
      '<div class="metric-box"><div class="m-val">' + (security.loginFailed || 0) + '</div><div class="m-lbl">登录失败</div></div>' +
      '<div class="metric-box"><div class="m-val">' + last24h + '</div><div class="m-lbl">24h 内失败</div></div>' +
    '</div>' +
    ipsHtml +
    (rows ? '<div class="auth-log-list">' + rows + '</div>' : '<div class="empty-state">暂无登录记录。</div>') +
    (security.lastSuccessAt
      ? '<div class="small muted" style="margin-top:8px;">最近成功登录：' +
        esc(formatDateTime(security.lastSuccessAt)) + '</div>'
      : '');
}

/** Collapses a long User-Agent string for the compact security list. */
function shortenUserAgent(userAgent) {
  const text = String(userAgent || '').replace(/\s+/g, ' ').trim();
  return text.length > 60 ? text.slice(0, 59) + '…' : text;
}

/** Local-time formatter for the security feed (date + hour:minute). */
function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '未知';
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function accountRecordQueryParams() {
  const st = accountRecordsState;
  const params = new URLSearchParams({
    days: String(st.days),
    page: String(st.page),
    pageSize: String(st.pageSize),
    timelinePage: String(st.timelinePage),
    timelinePageSize: String(st.timelinePageSize),
  });
  if (st.mode) params.set('mode', st.mode);
  if (st.status) params.set('status', st.status);
  if (st.q) params.set('q', st.q);
  return params;
}

function buildAccountMcpConfig(token) {
  return {
    mcpServers: {
      linguapulse: {
        type: 'http',
        url: window.location.origin + '/mcp',
        headers: { Authorization: 'Bearer ' + (token || '<YOUR_TOKEN>') },
      },
    },
  };
}

function renderAccountMcpSnippet() {
  const endpoint = $id('accountMcpEndpoint');
  if (endpoint) endpoint.textContent = window.location.origin + '/mcp';
  const snippet = $id('accountMcpSnippet');
  if (!snippet) return;
  const token = state.token || '';
  const masked = token
    ? token.slice(0, 8) + '…' + token.slice(-4)
    : '<YOUR_TOKEN>';
  snippet.textContent = JSON.stringify(buildAccountMcpConfig(masked), null, 2);
}

async function copyAccountMcpConfig() {
  const config = buildAccountMcpConfig(state.token || '');
  const text = JSON.stringify(config, null, 2);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setStatus('已复制含当前登录令牌的 MCP 配置，请妥善保管。', false, 'accountMcpStatus');
    toast('MCP 配置已复制', 'ok');
  } catch (err) {
    setStatus('复制失败，请手动复制：' + err.message, true, 'accountMcpStatus');
  }
}

function accountStatsHtml(stats, progress, level) {
  const cells = [
    { v: stats.totalAttempts ?? 0, k: '累计训练次数' },
    { v: progress.totalXp ?? 0, k: '累计 XP' },
    { v: (progress.streakDays ?? 0) + ' 天', k: '连续打卡' },
    { v: stats.activeDays ?? 0, k: '活跃天数' },
    { v: (progress.completedSentenceIds || []).length, k: '已掌握句子' },
    { v: stats.customLessons ?? 0, k: '自建句库' },
    { v: level.cefrLevel || 'A2', k: '当前 CEFR' },
    { v: Math.round((level.confidence || 0) * 100) + '%', k: '评估置信度' },
  ];
  return cells.map((c) =>
    '<div class="stat-cell"><div class="v">' + c.v + '</div><div class="k">' + c.k + '</div></div>').join('');
}

function accountSettingsHtml(settings) {
  if (!settings) {
    return '<div class="empty-state">手机端尚未同步接口配置。在 App 的「我的」中登录并保存后会显示在这里。</div>';
  }
  return '<div class="callout">' +
    '<div class="small"><strong>路由模式：</strong>' + esc(settings.routingMode || '未设置') + '</div>' +
    '<div class="small"><strong>主用平台：</strong>' + esc(settings.activeProvider || '未设置') + '</div>' +
    '<div class="small muted">最近同步：' + esc(settings.updatedAt ? formatDate(settings.updatedAt) : '未知') + '</div>' +
    '</div>';
}

function renderAccount(data) {
  const user = data.user;
  const stats = data.stats || {};
  const level = data.level || {};
  const progress = data.progress || {};

  const avatar = $id('accountAvatar');
  avatar.textContent = initials(user.displayName || user.username);
  avatar.style.background = user.avatarColor || '#2563eb';
  $id('accountDisplayName').textContent = user.displayName || user.username;
  $id('accountUsernameLine').textContent = '@' + user.username + (user.email ? ' · ' + user.email : '');
  $id('accountCreatedLine').textContent =
    '注册于 ' + formatDate(user.createdAt) +
    (user.lastLoginAt ? ' · 最近登录 ' + formatDate(user.lastLoginAt) : '');

  const roleBadge = $id('accountRole');
  roleBadge.textContent = user.role || 'user';
  roleBadge.className = 'role-badge ' + (user.role === 'admin' ? 'role-admin' : 'role-user');

  // Admin nav only shows for administrators; keep role persisted for reloads.
  setRole(user.role || 'user');

  $id('accountStats').innerHTML = accountStatsHtml(stats, progress, level);

  $id('accountLevelLine').textContent =
    '综合校准分 ' + (level.calibratedScore ?? 0).toFixed(1) +
    ' · 听力 ' + (level.listeningScore ?? 0).toFixed(1) +
    ' · 口语 ' + (level.speakingScore ?? 0).toFixed(1) +
    (level.recommendation ? ' · ' + level.recommendation : '');

  // Editable form values.
  $id('profileDisplayName').value = user.displayName || '';
  $id('profileEmail').value = user.email || '';
  $id('profileTargetLevel').value = user.targetLevel || 'B1';
  $id('profileDailyGoal').value = user.dailyGoalXp ?? 50;
  renderProfileVoiceFields(user);
  renderAvatarPicker(user.avatarColor || '#2563eb');

  // Cloud settings (device/sync config stored by the app).
  $id('accountSettings').innerHTML = accountSettingsHtml(data.settings);

  renderAccountMcpSnippet();
}

/* ---------- Account: detailed learning archive ---------- */
async function refreshAccountRecords({ focus = true } = {}) {
  if (!state.token) return;
  const st = accountRecordsState;
  const requestId = ++st.requestId;
  st.loading = true;
  if (focus) {
    const list = $id('accountContentList');
    if (list) list.innerHTML = '<div class="empty-state">加载内容档案…</div>';
  }
  try {
    const data = await api('/api/users/me/records?' + accountRecordQueryParams().toString());
    if (requestId !== st.requestId) return;
    st.data = data;
    if (data.contents) st.page = data.contents.page;
    if (data.timeline) st.timelinePage = data.timeline.page;
    renderAccountRecords(data);
    syncAccountRecordUrl();
  } catch (err) {
    if (requestId !== st.requestId) return;
    toast('加载学习档案失败：' + err.message, 'err');
  } finally {
    if (requestId === st.requestId) st.loading = false;
  }
}

function setAccountRecordDays(days) {
  const value = ACCOUNT_URL_DAYS.includes(Number(days)) ? Number(days) : 30;
  accountRecordsState.days = value;
  accountRecordsState.page = 1;
  accountRecordsState.timelinePage = 1;
  syncAccountRecordUrl();
  refreshAccountRecords({ focus: false });
}

function debounceAccountContentSearch() {
  clearTimeout(accountRecordsState.searchTimer);
  accountRecordsState.searchTimer = setTimeout(() => {
    const input = $id('accountContentSearch');
    accountRecordsState.q = input ? input.value.trim().slice(0, 80) : '';
    accountRecordsState.page = 1;
    syncAccountRecordUrl();
    refreshAccountRecords();
  }, 280);
}

function applyAccountContentFilters() {
  const st = accountRecordsState;
  st.q = ($id('accountContentSearch')?.value || '').trim().slice(0, 80);
  const mode = $id('accountContentMode')?.value || '';
  st.mode = ACCOUNT_URL_MODES.includes(mode) ? mode : '';
  const status = $id('accountContentStatus')?.value || '';
  st.status = ACCOUNT_URL_STATUSES.includes(status) ? status : '';
  st.page = 1;
  syncAccountRecordUrl();
  refreshAccountRecords();
}

function resetAccountContentFilters() {
  const st = accountRecordsState;
  st.q = '';
  st.mode = '';
  st.status = '';
  st.page = 1;
  syncAccountFilterControls();
  syncAccountRecordUrl();
  refreshAccountRecords();
}

function accountContentPage(dir) {
  const page = accountRecordsState.data?.contents;
  if (!page) return;
  const next = page.page + dir;
  if (next < 1 || next > page.totalPages) return;
  accountRecordsState.page = next;
  syncAccountRecordUrl();
  refreshAccountRecords();
}

function accountTimelinePage(dir) {
  const timeline = accountRecordsState.data?.timeline;
  if (!timeline) return;
  const next = timeline.page + dir;
  if (next < 1 || next > timeline.totalPages) return;
  accountRecordsState.timelinePage = next;
  syncAccountRecordUrl();
  refreshAccountRecords({ focus: false });
}

function accountPagerHtml(pager, handlerName) {
  if (!pager || !pager.total) return '';
  const from = (pager.page - 1) * pager.pageSize + 1;
  const to = Math.min(pager.total, pager.page * pager.pageSize);
  const prevDisabled = pager.page <= 1;
  const nextDisabled = pager.page >= pager.totalPages;
  return '<div class="account-pager-inner">' +
    '<span class="small muted">第 ' + from + '–' + to + ' 条，共 ' + pager.total + ' 条 · 第 ' +
    pager.page + ' / ' + pager.totalPages + ' 页</span>' +
    '<div class="row" style="gap:6px;">' +
      '<button type="button" class="btn-outline btn-sm" ' + (prevDisabled ? 'disabled ' : '') +
        'data-lp-click="' + handlerName + '" data-lp-args="[-1]">← 上一页</button>' +
      '<button type="button" class="btn-outline btn-sm" ' + (nextDisabled ? 'disabled ' : '') +
        'data-lp-click="' + handlerName + '" data-lp-args="[1]">下一页 →</button>' +
    '</div>' +
  '</div>';
}

function accountScoreColor(score) {
  const value = Number(score) || 0;
  return value >= 85 ? 'var(--emerald)' : value >= 70 ? 'var(--amber)' : 'var(--coral)';
}

function accountTrendColumnHtml(day, total, maxValue, showLabel) {
  const height = total > 0 ? Math.max(5, Math.round((total / maxValue) * 100)) : 0;
  const attemptPct = total > 0 ? Math.round((day.attempts / total) * 100) : 0;
  const eventPct = 100 - attemptPct;
  const tip = day.date + ' · 训练 ' + day.attempts + ' 次（平均 ' + day.avgScore +
    ' 分）· 绘本 ' + day.storyReads + ' 阅读 / ' + day.storyFinishes + ' 读完 · 词汇 ' + day.vocabPractices;
  return '<div class="acct-trend-col" title="' + esc(tip) + '">' +
    '<div class="acct-trend-bar">' +
      (total > 0
        ? '<span class="acct-trend-fill" style="height:' + height + '%">' +
            '<span class="acct-trend-seg is-attempt" style="height:' + attemptPct + '%"></span>' +
            '<span class="acct-trend-seg is-event" style="height:' + eventPct + '%"></span>' +
          '</span>'
        : '') +
    '</div>' +
    '<span class="acct-trend-label">' + esc(showLabel ? day.date.slice(5) : '') + '</span>' +
  '</div>';
}

function accountTrendTotals(rows) {
  return rows.reduce((acc, day) => {
    acc.attempts += day.attempts;
    acc.avgWeighted += day.avgScore * day.attempts;
    acc.storyReads += day.storyReads;
    acc.storyFinishes += day.storyFinishes;
    acc.vocabPractices += day.vocabPractices;
    if (day.attempts > 0 || day.storyReads > 0 || day.storyFinishes > 0 || day.vocabPractices > 0) acc.activeDays += 1;
    return acc;
  }, { attempts: 0, avgWeighted: 0, storyReads: 0, storyFinishes: 0, vocabPractices: 0, activeDays: 0 });
}

function renderAccountTrend(daily, days) {
  const rows = Array.isArray(daily) ? daily : [];
  const range = $id('accountTrendRange');
  if (range) {
    range.textContent = rows.length
      ? '（' + rows[0].date.slice(5) + ' ~ ' + rows[rows.length - 1].date.slice(5) + '）'
      : '';
  }
  if (!rows.length) return '<div class="empty-state">暂无趋势数据。</div>';
  const totalEvents = rows.map((day) =>
    day.attempts + day.storyReads + day.storyFinishes + day.vocabPractices);
  const maxValue = Math.max(1, ...totalEvents);
  const labelEvery = Math.max(1, Math.ceil(rows.length / 7));
  const columns = rows.map(function (day, index) {
    const showLabel = index === 0 || index === rows.length - 1 || index % labelEvery === 0;
    return accountTrendColumnHtml(day, totalEvents[index], maxValue, showLabel);
  }).join('');
  const totals = accountTrendTotals(rows);
  const avg = totals.attempts ? (totals.avgWeighted / totals.attempts).toFixed(1) : '0.0';
  const ariaLabel = '近 ' + days + ' 天学习趋势（' + rows[0].date.slice(5) + ' ~ ' + rows[rows.length - 1].date.slice(5) +
    '）：活跃 ' + totals.activeDays + ' 天，训练 ' + totals.attempts + ' 次，区间平均分 ' + avg +
    '，绘本阅读 ' + totals.storyReads + ' 次，读完 ' + totals.storyFinishes + ' 次，词汇练习 ' + totals.vocabPractices + ' 次';
  return '<div class="acct-trend" role="img" aria-label="' + esc(ariaLabel) + '">' +
    '<div class="acct-trend-legend">' +
      '<span><i class="acct-trend-dot is-attempt"></i>训练（听写/口语）</span>' +
      '<span><i class="acct-trend-dot is-event"></i>绘本与词汇练习</span>' +
    '</div>' +
    '<div class="acct-trend-chart">' + columns + '</div>' +
    '<div class="small muted" style="margin-top:8px;">近 ' + days + ' 天：活跃 ' + totals.activeDays +
      ' 天 · 训练 ' + totals.attempts + ' 次 · 区间平均分 ' + avg + ' · 绘本阅读 ' + totals.storyReads +
      ' 次 · 读完 ' + totals.storyFinishes + ' 次 · 词汇练习 ' + totals.vocabPractices + ' 次</div>' +
  '</div>';
}

function renderAccountModesDistribution(data) {
  const modes = Array.isArray(data.modes) ? data.modes : [];
  const difficulties = Array.isArray(data.difficulties) ? data.difficulties : [];
  const bars = (items, labelKey, subBuilder) => {
    if (!items.length) return '<div class="empty-state" style="padding:14px;">暂无数据。</div>';
    return items.map((item) => {
      const pct = Math.max(0, Math.min(100, Number(item.percent) || 0));
      return '<div class="acct-dist-row">' +
        '<div class="row between"><span class="acct-dist-label">' +
          esc(labelKey === 'difficulty' ? item.difficulty : item.label) + '</span>' +
          '<span class="small muted">' + esc(subBuilder(item)) + '</span></div>' +
        '<div class="acct-dist-track"><span style="width:' + pct + '%"></span></div>' +
      '</div>';
    }).join('');
  };
  return '<div class="acct-dist-block"><div class="acct-dist-title">训练模式</div>' +
    bars(modes, 'mode', (item) => item.count + ' 次 · ' + item.percent + '% · 均分 ' + item.avgScore) +
    '</div><div class="acct-dist-block"><div class="acct-dist-title">难度分布</div>' +
    bars(difficulties, 'difficulty', (item) => item.count + ' 次 · 均分 ' + item.avgScore + ' · 达标 ' + item.mastered) +
    '</div>';
}

function renderAccountSuggestions(data) {
  const box = $id('accountRecordSuggestions');
  if (!box) return;
  const list = Array.isArray(data.suggestions) ? data.suggestions : [];
  if (!list.length) {
    box.innerHTML = '<div class="empty-state">完成几次听写或口语训练后，这里会根据薄弱内容生成个性化建议。</div>';
    return;
  }
  const priorityLabel = { high: '优先', medium: '建议', low: '拓展' };
  box.innerHTML = list.map((item, index) =>
    '<div class="acct-suggestion is-' + esc(item.priority || 'low') + '">' +
      '<div class="row between" style="gap:6px;">' +
        '<span class="acct-sug-priority">' + esc(priorityLabel[item.priority] || '建议') + '</span>' +
        (item.category ? '<span class="tag">' + esc(item.category) + '</span>' : '') +
      '</div>' +
      '<div class="acct-sug-title">' + esc(item.title || '') + '</div>' +
      '<div class="small muted acct-sug-reason">' + esc(item.reason || '') + '</div>' +
      '<div><button type="button" class="btn-primary btn-sm" data-lp-click="runAccountSuggestion" data-lp-args="' + lpJsonArgs([index]) + '">' +
        esc(item.actionLabel || '去练习') + '</button></div>' +
    '</div>').join('');
}

function accountSourceLabel(source) {
  if (source === 'story') return '绘本';
  if (source === 'custom') return '自建句';
  return '课程';
}

function renderAccountContents(data) {
  const box = $id('accountContentList');
  const pagerBox = $id('accountContentPager');
  const countEl = $id('accountContentCount');
  if (!box) return;
  const contents = data.contents || {};
  const items = Array.isArray(contents.items) ? contents.items : [];
  if (countEl) countEl.textContent = '（' + (contents.total ?? 0) + ' 条）';
  if (pagerBox) pagerBox.innerHTML = accountPagerHtml(contents, 'accountContentPage');
  if (!items.length) {
    const hasFilters = contents.filters && (contents.filters.mode || contents.filters.status || contents.filters.q);
    box.innerHTML = '<div class="empty-state">' +
      (hasFilters ? '当前筛选条件下没有内容记录，试试重置筛选。' : '尚无听写或口语记录。完成一次训练后会自动归档到这里。') +
      '</div>';
    return;
  }
  const statusClass = (status) => status === 'mastered'
    ? 'is-mastered' : status === 'review' ? 'is-review' : 'is-learning';
  box.innerHTML = '<div class="admin-table-wrap"><table class="admin-table acct-content-table">' +
    '<thead><tr><th>学习内容</th><th>来源 / 难度</th><th>状态</th><th>训练次数</th><th>最佳 / 最近</th><th>最近练习</th><th>操作</th></tr></thead>' +
    '<tbody>' + items.map((item, index) => {
      const modes = item.modes || {};
      const dict = modes.dictation || {};
      const pron = modes.pronunciation || {};
      return '<tr>' +
        '<td><div class="acct-content-text" title="' + esc(item.text || '') + '">' + esc(item.text || item.sentenceId) + '</div>' +
          '<div class="small muted">' + esc(item.sentenceId || '') + '</div></td>' +
        '<td><span class="tag">' + esc(accountSourceLabel(item.source)) + '</span> ' +
          '<span class="badge diff-' + esc(item.difficulty) + '">' + esc(item.difficulty || '—') + '</span></td>' +
        '<td><span class="acct-status ' + statusClass(item.status) + '">' +
          esc(item.statusLabel || item.status || '') + '</span></td>' +
        '<td class="small">共 <b>' + (item.attemptCount || 0) + '</b> 次<br>' +
          '<span class="muted">听写 ' + (dict.count || 0) + ' · 口语 ' + (pron.count || 0) + '</span></td>' +
        '<td><span class="score-pill" style="background:color-mix(in srgb, ' + accountScoreColor(item.bestScore) +
          ' 14%, transparent); color:' + accountScoreColor(item.bestScore) + '">最佳 ' + esc(item.bestScore ?? 0) + '</span>' +
          '<div class="small muted" style="margin-top:4px;">最近 ' + esc(item.latestScore ?? 0) + ' · 均分 ' + esc(item.averageScore ?? 0) + '</div></td>' +
        '<td class="small muted">' + esc(item.lastAt ? adminFormatDateTime(item.lastAt) : '—') + '</td>' +
        '<td><div class="row" style="gap:6px; flex-wrap:wrap;">' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="practiceAccountContent" data-lp-args="' + lpJsonArgs([index, 'dictation']) + '">听写</button>' +
          '<button type="button" class="btn-ghost btn-sm" data-lp-click="practiceAccountContent" data-lp-args="' + lpJsonArgs([index, 'speaking']) + '">跟读</button>' +
        '</div></td>' +
      '</tr>';
    }).join('') + '</tbody></table></div>';
}

function renderAccountStories(data) {
  const box = $id('accountStoriesList');
  if (!box) return;
  const items = Array.isArray(data.stories) ? data.stories : [];
  if (!items.length) {
    box.innerHTML = '<div class="empty-state">还没有绘本阅读记录，去绘本馆打开一本分级绘本吧。</div>';
    return;
  }
  box.innerHTML = '<div class="acct-record-list">' + items.map((item) =>
    '<div class="acct-record-row">' +
      '<div style="min-width:0;">' +
        '<div class="acct-record-title">' + esc(item.title || item.storyId) + '</div>' +
        '<div class="small muted">阅读 ' + (item.reads || 0) + ' 次 · 读完 ' + (item.finishes || 0) +
          ' 次 · ' + (item.lastAt ? esc(adminFormatDateTime(item.lastAt)) : '—') + '</div>' +
      '</div>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="openAccountStory" data-lp-args="' + lpJsonArgs([item.storyId]) + '">去阅读</button>' +
    '</div>').join('') + '</div>';
}

function renderAccountVocabulary(data) {
  const box = $id('accountVocabList');
  if (!box) return;
  const items = Array.isArray(data.vocabulary) ? data.vocabulary : [];
  if (!items.length) {
    box.innerHTML = '<div class="empty-state">还没有词汇练习记录，去词汇馆试试拼写模式吧。</div>';
    return;
  }
  box.innerHTML = '<div class="acct-record-list">' + items.map((item) =>
    '<div class="acct-record-row">' +
      '<div style="min-width:0;">' +
        '<div class="acct-record-title">' + esc(item.word || item.contentId || '词汇') + '</div>' +
        '<div class="small muted">练习 ' + (item.practices || 0) + ' 次 · 正确 ' + (item.correct || 0) +
          ' · 正确率 ' + esc(item.accuracy ?? 0) + '% · ' +
          (item.lastAt ? esc(adminFormatDateTime(item.lastAt)) : '—') + '</div>' +
      '</div>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="goAccountVocabulary">去练习</button>' +
    '</div>').join('') + '</div>';
}

function renderAccountTimeline(data) {
  const box = $id('accountTimelineList');
  const pagerBox = $id('accountTimelinePager');
  const countEl = $id('accountTimelineCount');
  if (!box) return;
  const timeline = data.timeline || {};
  const items = Array.isArray(timeline.items) ? timeline.items : [];
  if (countEl) countEl.textContent = '（' + (timeline.total ?? 0) + ' 条）';
  if (pagerBox) pagerBox.innerHTML = accountPagerHtml(timeline, 'accountTimelinePage');
  if (!items.length) {
    box.innerHTML = '<div class="empty-state">暂无学习时间线记录。</div>';
    return;
  }
  const kindMeta = {
    dictation: { icon: lpIcon('edit', 14), label: '精听听写', cls: 'is-dictation' },
    pronunciation: { icon: lpIcon('mic', 14), label: '口音评测', cls: 'is-speaking' },
    story_read: { icon: lpIcon('book', 14), label: '绘本阅读', cls: 'is-story' },
    story_finish: { icon: lpIcon('check', 14), label: '读完绘本', cls: 'is-story' },
    vocab_practice: { icon: lpIcon('layers', 14), label: '词汇拼写', cls: 'is-vocab' },
  };
  box.innerHTML = '<div class="acct-timeline">' + items.map((item) => {
    const meta = kindMeta[item.kind] || { icon: lpIcon('dot', 12), label: item.kind || '记录', cls: 'is-other' };
    const hasScore = item.score !== null && item.score !== undefined;
    return '<div class="acct-timeline-item">' +
      '<span class="acct-timeline-ico ' + meta.cls + '">' + meta.icon + '</span>' +
      '<div class="acct-timeline-body">' +
        '<div class="row between" style="gap:8px; align-items:flex-start;">' +
          '<div style="min-width:0;">' +
            '<div class="acct-timeline-title">' + esc(meta.label) + ' · ' + esc(item.title || item.sentenceId || '') + '</div>' +
            '<div class="small muted">' + esc(item.detail || '') +
              (item.subtitle && item.subtitle !== item.detail ? ' · ' + esc(item.subtitle) : '') + '</div>' +
          '</div>' +
          '<div class="row" style="gap:6px; flex-shrink:0; align-items:center;">' +
            (hasScore
              ? '<span class="score-pill" style="background:color-mix(in srgb, ' + accountScoreColor(item.score) +
                ' 14%, transparent); color:' + accountScoreColor(item.score) + '">' + esc(item.score) + '</span>'
              : '') +
            '<span class="small muted" style="white-space:nowrap;">' + esc(adminFormatDateTime(item.createdAt)) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('') + '</div>';
}

function renderAccountWeek(week) {
  const box = $id('accountRecordWeek');
  if (!box) return;
  if (!week || !week.current) {
    box.innerHTML = '';
    return;
  }
  const current = week.current;
  const previous = week.previous || {};
  const delta = week.delta || {};
  const sign = (value) => (Number(value) > 0 ? '+' + value : String(value ?? 0));
  const deltaClass = (value) => (Number(value) > 0 ? 'is-up' : Number(value) < 0 ? 'is-down' : 'is-flat');
  const cells = [
    { label: '近 7 天训练', value: current.attempts + ' 次', delta: sign(delta.attempts) + ' 次', cls: deltaClass(delta.attempts), hint: '前 7 天 ' + (previous.attempts ?? 0) + ' 次' },
    { label: '近 7 天均分', value: Number(current.avgScore || 0).toFixed(1), delta: sign(delta.avgScore) + ' 分', cls: deltaClass(delta.avgScore), hint: '前 7 天 ' + Number(previous.avgScore || 0).toFixed(1) },
    { label: '近 7 天活跃', value: current.activeDays + ' 天', delta: sign(delta.activeDays) + ' 天', cls: deltaClass(delta.activeDays), hint: '前 7 天 ' + (previous.activeDays ?? 0) + ' 天' },
    { label: '近 7 天拓展', value: (current.storyReads + current.vocabPractices) + ' 次', delta: sign(delta.eventCount) + ' 条事件', cls: deltaClass(delta.eventCount), hint: '绘本 ' + current.storyReads + ' · 词汇 ' + current.vocabPractices },
  ];
  box.innerHTML = cells.map((cell) =>
    '<div class="acct-week-cell">' +
      '<div class="k">' + esc(cell.label) + '</div>' +
      '<div class="row between" style="gap:6px; align-items:baseline;">' +
        '<span class="v">' + esc(cell.value) + '</span>' +
        '<span class="acct-week-delta ' + cell.cls + '">' + esc(cell.delta) + '</span>' +
      '</div>' +
      '<div class="h">' + esc(cell.hint) + '</div>' +
    '</div>').join('');
}

function renderAccountSkills(data) {
  const box = $id('accountRecordSkills');
  if (!box) return;
  const skills = Array.isArray(data.skills) ? data.skills : [];
  const dims = skills.length
    ? skills.map((skill) => {
        const avg = Number(skill.avg) || 0;
        const recent = Number(skill.recentAvg) || 0;
        const delta = Number(skill.delta) || 0;
        const displayValue = skill.count > 0 ? avg.toFixed(1) : '—';
        const recentText = skill.count > 0
          ? '近 7 天 ' + recent.toFixed(1) + '（' + (delta > 0 ? '+' : '') + delta.toFixed(1) + '）'
          : '暂无样本';
        return '<div class="acct-skill-row">' +
          '<div class="row between"><span class="acct-dist-label">' + esc(skill.label) + '</span>' +
            '<span class="small muted">' + esc(displayValue) + ' · ' + esc(recentText) + '</span></div>' +
          '<div class="acct-dist-track"><span style="width:' + Math.max(0, Math.min(100, avg)) + '%"></span></div>' +
        '</div>';
      }).join('')
    : '<div class="empty-state" style="padding:14px;">完成口语评测后展示各维度得分。</div>';
  const weak = Array.isArray(data.weakPhonemes) ? data.weakPhonemes : [];
  const weakHtml = weak.length
    ? '<div class="acct-weak-block"><div class="acct-dist-title">薄弱音素（按出现次数）</div>' +
      '<div class="row" style="gap:6px; flex-wrap:wrap;">' + weak.map((item) =>
        '<span class="tag">' + esc(item.phoneme) + ' ×' + esc(item.count) + '</span>').join('') +
      '</div></div>'
    : '';
  box.innerHTML = dims + weakHtml;
}

const ACCOUNT_ACHV_ICONS = {
  first_step: 'compass', streak_3: 'flame', streak_7: 'flame', streak_30: 'award',
  attempts_50: 'target', attempts_100: 'bolt', mastered_10: 'book', mastered_50: 'cap',
  story_first: 'book', story_10: 'compass', vocab_10: 'layers', high_score: 'award',
};
function accountAchievementIcon(item) {
  const name = ACCOUNT_ACHV_ICONS[item && item.id] || 'award';
  return lpIcon(name, 18);
}

function renderAccountAchievements(data) {
  const box = $id('accountRecordAchievements');
  if (!box) return;
  const list = Array.isArray(data.achievements) ? data.achievements : [];
  const countEl = $id('accountAchievementCount');
  const unlocked = list.filter((item) => item.unlocked).length;
  if (countEl) countEl.textContent = '（已解锁 ' + unlocked + ' / ' + list.length + '）';
  if (!list.length) {
    box.innerHTML = '<div class="empty-state" style="padding:14px;">暂无成就。</div>';
    return;
  }
  const sorted = list.slice().sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  box.innerHTML = '<div class="acct-achv-grid">' + sorted.map((item) =>
    '<div class="acct-achv' + (item.unlocked ? ' is-unlocked' : '') + '" title="' + esc(item.description || '') + '">' +
      '<span class="acct-achv-ico" aria-hidden="true">' + accountAchievementIcon(item) + '</span>' +
      '<div style="min-width:0;">' +
        '<div class="acct-achv-title">' + esc(item.title || '') + '</div>' +
        '<div class="small muted">' + esc(item.unlocked ? '已解锁' : (item.value + ' / ' + item.target)) + '</div>' +
        '<div class="acct-dist-track acct-achv-track"><span style="width:' + Math.max(0, Math.min(100, Number(item.progress) || 0)) + '%"></span></div>' +
      '</div>' +
    '</div>').join('') + '</div>';
}

function renderAccountRecords(data) {
  const st = accountRecordsState;
  document.querySelectorAll('#accountDaysSeg button').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.days) === Number(st.days));
  });
  const updated = $id('accountRecordUpdated');
  if (updated) updated.textContent = data.generatedAt ? '更新于 ' + adminFormatDateTime(data.generatedAt) : '';

  const summary = data.summary || {};
  const summaryBox = $id('accountRecordSummary');
  if (summaryBox) {
    const cells = [
      { v: summary.totalAttempts ?? 0, k: '训练总次数', h: '听写 ' + (summary.dictationCount ?? 0) + ' · 口语 ' + (summary.pronunciationCount ?? 0) },
      { v: Number(summary.avgScore ?? 0).toFixed(1), k: '平均分', h: '最高分 ' + (summary.bestScore ?? 0) },
      { v: (summary.currentStreak ?? 0) + ' 天', k: '当前连续', h: '最长 ' + (summary.longestStreak ?? 0) + ' 天' },
      { v: summary.activeDays ?? 0, k: '活跃天数', h: summary.firstStudyAt ? '首次 ' + formatDate(summary.firstStudyAt) : '暂无学习记录' },
      { v: summary.contentCount ?? 0, k: '学习内容', h: '已掌握 ' + (summary.masteredCount ?? 0) + ' · 待复习 ' + (summary.reviewCount ?? 0) + ' · 学习中 ' + (summary.learningCount ?? 0) },
      { v: summary.storyReads ?? 0, k: '绘本阅读', h: '读完 ' + (summary.storyFinishes ?? 0) + ' 次' },
      { v: summary.vocabPractices ?? 0, k: '词汇练习', h: '行为事件共 ' + (summary.eventCount ?? 0) + ' 条' },
    ];
    summaryBox.innerHTML = cells.map((cell) =>
      '<div class="account-metric"><div class="v">' + esc(cell.v) + '</div>' +
      '<div class="k">' + esc(cell.k) + '</div>' +
      '<div class="h">' + esc(cell.h) + '</div></div>').join('');
  }

  renderAccountWeek(data.week);
  const trendBox = $id('accountRecordTrend');
  if (trendBox) trendBox.innerHTML = renderAccountTrend(data.daily, st.days);
  const modesBox = $id('accountRecordModes');
  if (modesBox) modesBox.innerHTML = renderAccountModesDistribution(data);
  renderAccountSkills(data);
  renderAccountAchievements(data);
  renderAccountSuggestions(data);
  renderAccountContents(data);
  renderAccountStories(data);
  renderAccountVocabulary(data);
  renderAccountTimeline(data);
}

function practiceAccountContent(index, tab) {
  const item = accountRecordsState.data?.contents?.items?.[index];
  if (item) openAccountPractice(item, tab);
}

function openAccountPractice(item, tab) {
  if (!item || !item.sentenceId) return;
  const targetTab = tab === 'speaking' ? 'speaking' : 'dictation';
  let index = state.lessons.findIndex((lesson) => lesson.id === item.sentenceId);
  if (index < 0) {
    state.lessons.push({
      id: item.sentenceId,
      text: item.text || item.sentenceId,
      translation: item.translation || '学习档案复习句',
      ipa: item.ipa || '',
      difficulty: item.difficulty || 'B1',
      category: '学习档案复习',
      cues: Array.isArray(item.cues) ? item.cues : [],
    });
    index = state.lessons.length - 1;
  }
  openLesson(index, targetTab);
}

function runAccountSuggestion(index) {
  const suggestion = accountRecordsState.data?.suggestions?.[index];
  if (!suggestion) return;
  const action = suggestion.action || {};
  if (action.type === 'practice') {
    openAccountPractice({
      sentenceId: action.sentenceId,
      text: action.text,
      difficulty: action.difficulty,
    }, action.tab);
    return;
  }
  if (action.type === 'curriculum') {
    if (action.level) state.filter.diff = action.level;
    switchTabByName('curriculum');
    if (typeof renderLessonList === 'function') renderLessonList();
    return;
  }
  if (action.type === 'stories') {
    switchTabByName('stories');
    return;
  }
  if (action.type === 'vocabulary') {
    switchTabByName('vocabulary');
    if (typeof setVocabMode === 'function') setVocabMode('drill');
    return;
  }
  switchTabByName('daily');
}

function openAccountStory(storyId) {
  const id = String(storyId || '').trim();
  if (!id) return;
  switchTabByName('stories');
  if (typeof openStory === 'function') openStory(id);
}

function goAccountVocabulary() {
  switchTabByName('vocabulary');
  if (typeof setVocabMode === 'function') setVocabMode('drill');
}

function renderAvatarPicker(selected) {
  $id('avatarPicker').innerHTML = AVATAR_COLORS.map((c) =>
    '<button type="button" style="background:' + c + '" class="' + (c === selected ? 'selected' : '') + '" ' +
    'data-lp-click="selectAvatarColor" data-lp-args="' + lpJsonArgs([c]) + '" aria-label="选择头像颜色 ' + c + '"></button>').join('');
}

/** Profile voice slots: id, label for the "empty" option note and storage field. */
const PROFILE_VOICE_FIELDS = [
  { id: 'profilePreferredVoice', emptyLabel: '跟随站点默认' },
  { id: 'profilePreferredReadingVoice', emptyLabel: '（留空 = 跟随默认朗读音色）' },
  { id: 'profilePreferredDialogueVoice', emptyLabel: '（留空 = 跟随默认朗读音色）' },
  { id: 'profilePreferredChineseVoice', emptyLabel: '（留空 = 跟随站点中文播音）' },
];

/**
 * Renders the four personal TTS voice selects: "follow site default" plus the
 * grouped Edge TTS catalogue (synced upstream list when available, bundled
 * curated groups otherwise) plus a custom sentinel for catalogue-external
 * names. Shared helpers come from the admin bundle section.
 */
function renderProfileVoiceFields(user) {
  const values = {
    profilePreferredVoice: user && user.preferredVoice,
    profilePreferredReadingVoice: user && user.preferredReadingVoice,
    profilePreferredDialogueVoice: user && user.preferredDialogueVoice,
    profilePreferredChineseVoice: user && user.preferredChineseVoice,
  };
  const groups = typeof buildAdminVoiceGroups === 'function' ? buildAdminVoiceGroups() : [];
  const known = new Set(groups.flatMap((group) => group.voices.map((voice) => voice.name)));
  for (const field of PROFILE_VOICE_FIELDS) {
    const select = $id(field.id);
    const custom = $id(field.id + 'Custom');
    if (!select || !custom) continue;
    const value = String(values[field.id] || '').trim();
    const isCustom = value !== '' && !known.has(value);
    const parts = ['<option value=""' + (value === '' ? ' selected' : '') + '>' + esc(field.emptyLabel) + '</option>'];
    groups.forEach((group) => {
      parts.push('<optgroup label="' + esc(group.label) + '">');
      group.voices.forEach((voice) => {
        const label = voice.note ? voice.name + '（' + voice.note + '）' : voice.name;
        parts.push(
          '<option value="' + esc(voice.name) + '"' + (value === voice.name ? ' selected' : '') + '>' +
          esc(label) + '</option>',
        );
      });
      parts.push('</optgroup>');
    });
    parts.push('<option value="__custom__"' + (isCustom ? ' selected' : '') + '>自定义音色（手动输入名称）</option>');
    select.innerHTML = parts.join('');
    custom.hidden = !isCustom;
    if (isCustom) custom.value = value;
  }
}

// One-time wiring: the sentinel option swaps in the free-text input.
(function initProfileVoiceFields() {
  for (const field of PROFILE_VOICE_FIELDS) {
    const select = $id(field.id);
    const custom = $id(field.id + 'Custom');
    if (!select || !custom) return;
    select.addEventListener('change', () => {
      custom.hidden = select.value !== '__custom__';
      if (!custom.hidden && !custom.value) custom.focus();
    });
  }
})();

function selectAvatarColor(color) {
  const avatar = $id('accountAvatar');
  avatar.style.background = color;
  avatar.dataset.color = color;
  renderAvatarPicker(color);
}

/** Reads one profile voice slot (select + hidden custom input) into a body field. */
function readProfileVoiceField(fieldId, body) {
  const select = $id(fieldId);
  let voice = select ? String(select.value || '').trim() : '';
  if (voice === '__custom__') {
    const custom = $id(fieldId + 'Custom');
    voice = custom ? String(custom.value || '').trim() : '';
  }
  const bodyField = fieldId === 'profilePreferredVoice' ? 'preferredVoice' : fieldId.replace('profilePreferred', 'preferred');
  body[bodyField] = voice;
}

async function saveProfile() {
  const btn = $id('saveProfileBtn');
  setLoading(btn, true);
  try {
    const body = {
      displayName: $id('profileDisplayName').value,
      email: $id('profileEmail').value,
      targetLevel: $id('profileTargetLevel').value,
      dailyGoalXp: Number($id('profileDailyGoal').value),
      avatarColor: $id('accountAvatar').dataset.color || accountProfile?.user?.avatarColor,
    };
    for (const field of PROFILE_VOICE_FIELDS) readProfileVoiceField(field.id, body);
    const data = await api('/api/users/me/profile', { method: 'PUT', body });
    accountProfile.user = data.user;
    state.username = data.user.username;
    // Make the personal voices effective for playback in this session right
    // away, without waiting for the next reload.
    applyUserVoicePayload(data.user);
    setStatus('资料已保存到云端', false, 'profileSaveStatus');
    toast('个人资料已更新', 'ok');
    renderAccount(accountProfile);
    renderProfileUserCard(data.user);
  } catch (err) {
    setStatus(err.message, true, 'profileSaveStatus');
  } finally {
    setLoading(btn, false);
  }
}

async function changePassword() {
  const current = $id('pwdCurrent').value;
  const next = $id('pwdNew').value;
  const confirm = $id('pwdConfirm').value;
  if (!current) { setStatus('请输入当前密码', true, 'pwdStatus'); return; }
  if (next.length < 8) { setStatus('新密码至少 8 位', true, 'pwdStatus'); return; }
  if (next !== confirm) { setStatus('两次输入的新密码不一致', true, 'pwdStatus'); return; }

  const btn = $id('changePwdBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/users/me/password', {
      method: 'POST',
      body: { currentPassword: current, newPassword: next },
    });
    if (data.token) {
      state.token = data.token;
      localStorage.setItem('lp_token', data.token);
    }
    ['pwdCurrent', 'pwdNew', 'pwdConfirm'].forEach((id) => { $id(id).value = ''; });
    setStatus('密码已更新，其它设备的登录状态已失效。', false, 'pwdStatus');
    toast('密码修改成功', 'ok');
  } catch (err) {
    setStatus(err.message, true, 'pwdStatus');
  } finally {
    setLoading(btn, false);
  }
}

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '未知';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}
