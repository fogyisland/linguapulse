/* ==========================================================================
   LinguaPulse Cloud Portal — admin console shell, state & shared helpers
   Constants, persisted section/nav-group state, section switching, the admin
   modal focus manager, badges, pager/stat-card factories and CSV downloads.
   Requires client_core.js; admin sections live in the other client_admin_*.js
   modules (all concatenated into one portal bundle, sharing one scope).
   ========================================================================== */

/* ---------- Admin console ---------- */
const ADMIN_SECTIONS = ['overview', 'tracking', 'users', 'logs', 'announcements', 'content', 'wordlists', 'site', 'donations', 'links', 'releases', 'speech', 'system'];
const ADMIN_SECTION_META = {
  overview: { title: '系统概览', subtitle: '站点关键指标、近 7 日趋势、近期注册/登录/审计动态与快捷入口。' },
  tracking: { title: '数据追踪', subtitle: '跨用户追踪训练量、平均分、达标率、绘本阅读与词汇练习，含分布分析、待关注用户与 CSV 导出。' },
  users: { title: '用户管理', subtitle: '筛选、编辑、套餐分级、禁用、重置密码、批量操作与 CSV 导出。' },
  logs: { title: '登录与注册日志', subtitle: '记录登录成功/失败、账号禁用拦截与注册事件，便于安全排查。' },
  announcements: { title: '站点公告', subtitle: '发布门户总览展示的公告，支持置顶、草稿与发布状态管理。' },
  content: { title: '内容校对', subtitle: '检索绘本并在阅读器中校对句子与绘本信息。' },
  wordlists: { title: '词表与词组扩展', subtitle: '给已有单词补充词组 / 释义 / 例句，或新建后台词表；写入时按内容去重，无需重新部署。' },
  site: { title: '站点配置', subtitle: '站点身份、场景音色、开放注册/维护模式等运行策略，以及关于页与微信收款码设置。' },
  donations: { title: '捐赠管理', subtitle: '确认或谢绝门户提交的捐赠意向、登记线下捐赠，并维护捐赠目标与进度。' },
  links: { title: '友情链接', subtitle: '维护门户首页右侧与课程库页边栏展示的友情链接，支持启用/停用、排序与描述。' },
  releases: { title: '客户端发布', subtitle: '上传、编辑、发布或下架 Android 手机、Android 平板与 Windows 客户端安装包。' },
  speech: { title: 'Azure 语音评测', subtitle: '配置口语评测提供商、Azure 区域/终结点与上传限制；订阅 Key 只写不回显。' },
  system: { title: '系统与审计', subtitle: '运行状态、架构版本升级与管理员操作审计日志。' },
};
const ADMIN_ROLE_LABELS = { user: '普通用户', admin: '管理员' };
const ADMIN_STATUS_LABELS = { active: '正常', disabled: '已禁用' };
const ADMIN_PLAN_LABELS = { free: '免费版', pro: 'Pro 付费版' };
const ADMIN_AUTH_EVENT_LABELS = { login: '登录', register: '注册' };
const ADMIN_AUTH_STATUS_LABELS = { success: '成功', failed: '失败', blocked: '已拦截' };
const ADMIN_ANNOUNCEMENT_TYPE_LABELS = { info: '通知', tip: '提示', warn: '重要提醒' };
const ADMIN_ANNOUNCEMENT_STATUS_LABELS = { published: '已发布', draft: '草稿' };
const ADMIN_DONATION_STATUS_LABELS = { pending: '待确认', confirmed: '已确认', rejected: '已谢绝' };
const ADMIN_DONATION_SOURCE_LABELS = { portal: '门户提交', admin: '后台登记' };
const ADMIN_TRACKING_KIND_LABELS = {
  dictation: '精听听写',
  pronunciation: '口音评测',
  story_read: '绘本阅读',
  story_finish: '读完绘本',
  vocab_practice: '词汇拼写',
};
const ADMIN_AUDIT_LABELS = {
  'user.update': '更新用户',
  'user.delete': '删除用户',
  'user.reset_password': '重置密码',
  'user.bulk_update': '批量更新用户',
  'user.bulk_delete': '批量删除用户',
  'site.update': '更新站点配置',
  'site.policy_update': '更新站点策略',
  'ai.settings_update': '更新 AI 服务设置',
  'ai.settings_test': '测试 AI 连接',
  'announcement.create': '新建公告',
  'announcement.update': '更新公告',
  'announcement.delete': '删除公告',
  'donation.create': '登记捐赠',
  'donation.update': '更新捐赠记录',
  'donation.delete': '删除捐赠记录',
  'donation.qr_upload': '上传收款码',
  'donation.qr_remove': '移除收款码',
  'friend-link.create': '新建友情链接',
  'friend-link.update': '更新友情链接',
  'friend-link.delete': '删除友情链接',
  'content.story.update': '更新绘本信息',
  'content.sentence.update': '校对绘本句子',
  'wordlist.create': '新建后台词表',
  'wordlist.update': '更新后台词表',
  'wordlist.delete': '删除后台词表',
  'wordlist.extend': '扩展词表词条',
  'wordlist.entry_update': '更新词条扩展',
  'wordlist.entry_delete': '移除词条扩展',
  'schema.upgrade': '升级架构',
  'release.upload': '上传客户端安装包',
  'release.update': '更新客户端发布',
  'release.delete': '删除客户端安装包',
  'speech.update': '更新语音评测配置',
};
const ADMIN_SEARCH_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
  '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
const ADMIN_SECTION_STORAGE_KEY = 'lp_admin_section';
const ADMIN_NAV_GROUPS_KEY = 'lp_admin_nav_groups';

function adminStoredSection() {
  try {
    const saved = localStorage.getItem(ADMIN_SECTION_STORAGE_KEY) || '';
    if (ADMIN_SECTIONS.includes(saved)) return saved;
  } catch (err) {
    console.warn('Failed to read saved admin section:', err);
  }
  return 'users';
}

function adminPersistSection(section) {
  try {
    localStorage.setItem(ADMIN_SECTION_STORAGE_KEY, section);
  } catch (err) {
    console.warn('Failed to persist admin section:', err);
  }
}

/** Reads a bounded integer query parameter for admin deep links. */
function adminUrlInt(params, key, fallback, min, max) {
  const raw = params.get(key);
  if (raw === null || String(raw).trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

/** Reads a query parameter constrained to a whitelist, else returns ''. */
function adminUrlEnum(params, key, allowed) {
  const raw = String(params.get(key) || '').trim().toLowerCase();
  return allowed.includes(raw) ? raw : '';
}

const adminState = {
  section: adminStoredSection(),
  loaded: false,
  inflightController: null,
  overview: { data: null, loading: false, requestId: 0 },
  tracking: { days: 30, q: '', userPage: 1, pageSize: 10, data: null, loading: false, requestId: 0 },
  users: { q: '', role: '', status: '', plan: '', sort: 'createdAt', limit: 10, offset: 0, total: 0, items: [], selected: new Set(), loading: false, requestId: 0 },
  logs: { q: '', event: '', status: '', limit: 15, offset: 0, total: 0, items: [], stats: null, loading: false, requestId: 0 },
  announcements: { q: '', status: '', limit: 10, offset: 0, total: 0, items: [], loading: false, requestId: 0 },
  donations: { q: '', status: '', limit: 10, offset: 0, total: 0, items: [], stats: null, loading: false, requestId: 0 },
  links: { items: [], loading: false, requestId: 0 },
  content: { q: '', level: '', limit: 10, offset: 0, total: 0, items: [], status: null, loading: false, requestId: 0 },
  wordlists: { listId: 'gre-core', q: '', page: 1, pageSize: 20, total: 0, items: [], lists: [], report: null, loading: false, requestId: 0 },
  site: { info: null, policy: null, donation: null, donationQr: null, donationLimits: null, about: null, storageType: '', updatedAt: null, loading: false },
  releases: { items: [], platforms: [], limits: { maxBytes: 200 * 1024 * 1024 }, storageType: '', loading: false, requestId: 0 },
  speech: { data: null, storageType: '', loading: false, requestId: 0 },
  system: { data: null, loading: false, requestId: 0 },
  audit: { action: '', q: '', limit: 15, offset: 0, total: 0, items: [], requestId: 0 },
};

/** Escapes a value for safe interpolation inside an inline JS string in HTML. */
function adminJsArg(value) {
  return String(value ?? '').replace(/[^a-zA-Z0-9_.:-]/g, function (ch) {
    return '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
  });
}

function adminFormatDateTime(iso) {
  const d = new Date(iso);
  // Timestamps before 1990 are unset values persisted as the Unix epoch
  // (e.g. a config never edited since creation); showing "1970-01-01" is
  // noise, so render a plain dash instead.
  if (Number.isNaN(d.getTime()) || d.getTime() < 631152000000) return '—';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0') + ' ' +
    String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function adminFormatUptime(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days > 0) return days + ' 天 ' + hours + ' 小时';
  if (hours > 0) return hours + ' 小时 ' + minutes + ' 分钟';
  return minutes + ' 分钟';
}

function adminOptions(pairs, selected) {
  return pairs.map(function (pair) {
    return '<option value="' + esc(pair[0]) + '"' + (pair[0] === selected ? ' selected' : '') + '>' +
      esc(pair[1]) + '</option>';
  }).join('');
}

function adminRoleBadge(role) {
  const value = role === 'admin' ? 'admin' : 'user';
  return '<span class="role-badge ' + (value === 'admin' ? 'role-admin' : 'role-user') + '">' +
    esc(ADMIN_ROLE_LABELS[value] || value) + '</span>';
}

function adminStatusBadge(status) {
  const value = status === 'disabled' ? 'disabled' : 'active';
  return '<span class="admin-status ' + (value === 'disabled' ? 'is-disabled' : 'is-active') + '">' +
    esc(ADMIN_STATUS_LABELS[value] || value) + '</span>';
}

function adminPlanBadge(plan) {
  const value = plan === 'pro' ? 'pro' : 'free';
  return '<span class="admin-plan ' + (value === 'pro' ? 'is-pro' : 'is-free') + '">' +
    esc(ADMIN_PLAN_LABELS[value] || value) + '</span>';
}

function adminPagerHtml(pagerState, handlerName) {
  const total = Number(pagerState.total) || 0;
  const count = Array.isArray(pagerState.items) ? pagerState.items.length : 0;
  const from = total > 0 && count > 0 ? pagerState.offset + 1 : 0;
  const to = Math.min(total, pagerState.offset + count);
  const prevDisabled = pagerState.offset <= 0;
  const nextDisabled = pagerState.offset + pagerState.limit >= total;
  return '<div class="admin-pager">' +
    '<span class="small muted">第 ' + from + '–' + to + ' 条，共 ' + total + ' 条</span>' +
    '<div class="row au-gap-6">' +
      '<button type="button" class="btn-outline btn-sm" ' + (prevDisabled ? 'disabled ' : '') +
        'data-admin-action="' + esc(handlerName) + '" data-admin-arg="-1">← 上一页</button>' +
      '<button type="button" class="btn-outline btn-sm" ' + (nextDisabled ? 'disabled ' : '') +
        'data-admin-action="' + esc(handlerName) + '" data-admin-arg="1">下一页 →</button>' +
    '</div>' +
  '</div>';
}

function adminStatCard(label, value, hint) {
  return '<div class="admin-stat">' +
    '<div class="v">' + esc(value) + '</div>' +
    '<div class="k">' + esc(label) + '</div>' +
    (hint ? '<div class="h">' + esc(hint) + '</div>' : '') +
  '</div>';
}

function openAdminModal(html) {
  const overlay = $id('adminModal');
  const body = $id('adminModalBody');
  if (!overlay || !body) return;
  lpRememberDialogFocus(overlay);
  body.innerHTML = html;
  overlay.hidden = false;
  lpDialogFocusFirst(overlay, 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
}

function closeAdminModal() {
  const overlay = $id('adminModal');
  const body = $id('adminModalBody');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  if (body) body.innerHTML = '';
  lpRestoreDialogFocus(overlay);
}

/** Re-anchors keyboard focus inside the admin modal after its body was replaced. */
function refreshAdminModalFocus() {
  const overlay = $id('adminModal');
  if (!overlay || overlay.hidden) return;
  if (!overlay.contains(document.activeElement)) {
    lpDialogFocusFirst(overlay, 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
  }
}

function adminModalHeader(title) {
  return '<div class="onboard-top"><strong>' + esc(title) + '</strong>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">关闭</button></div>';
}

function syncAdminSectionTabs() {
  document.querySelectorAll('#adminSectionTabs [data-admin-section]').forEach(function (btn) {
    const on = btn.dataset.adminSection === adminState.section;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    btn.setAttribute('tabindex', on ? '0' : '-1');
  });
  const content = $id('adminContent');
  if (content) content.setAttribute('aria-labelledby', 'adminTab-' + adminState.section);
  const subtitle = $id('adminSubtitle');
  const meta = ADMIN_SECTION_META[adminState.section];
  if (subtitle && meta) subtitle.textContent = meta.subtitle;
}

function adminReadNavGroupState() {
  try {
    const raw = JSON.parse(localStorage.getItem(ADMIN_NAV_GROUPS_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch (err) {
    console.warn('Failed to read admin nav group state:', err);
    return {};
  }
}

function applyAdminNavGroupState() {
  const collapsed = adminReadNavGroupState();
  document.querySelectorAll('#adminSectionTabs [data-admin-group]').forEach(function (group) {
    const isCollapsed = Boolean(collapsed[group.dataset.adminGroup]);
    group.classList.toggle('is-collapsed', isCollapsed);
    const titleBtn = group.querySelector('.admin-nav-group-title');
    if (titleBtn) titleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
  });
}

function toggleAdminNavGroup(groupName) {
  const group = document.querySelector('#adminSectionTabs [data-admin-group="' + groupName + '"]');
  if (!group) return;
  const collapsed = adminReadNavGroupState();
  collapsed[groupName] = !group.classList.contains('is-collapsed');
  try {
    localStorage.setItem(ADMIN_NAV_GROUPS_KEY, JSON.stringify(collapsed));
  } catch (err) {
    console.warn('Failed to persist admin nav group state:', err);
  }
  applyAdminNavGroupState();
}

/** Applies `/admin?section=…&q=…&page=…` filters onto the matching state slice. */
function applyAdminUrlFilters(section, params) {
  const q = String(params.get('q') || '').trim().slice(0, 80);
  if (section === 'tracking') {
    const st = adminState.tracking;
    const days = Number(params.get('days'));
    st.days = [7, 30, 90].includes(days) ? days : 30;
    st.q = q;
    st.userPage = adminUrlInt(params, 'userPage', 1, 1, 10000);
    return;
  }
  const page = adminUrlInt(params, 'page', 1, 1, 1000);
  if (section === 'users') {
    const st = adminState.users;
    st.q = q;
    st.role = adminUrlEnum(params, 'role', ['user', 'admin']);
    st.status = adminUrlEnum(params, 'status', ['active', 'disabled']);
    st.plan = adminUrlEnum(params, 'plan', ['free', 'pro']);
    st.sort = adminUrlEnum(params, 'sort', ['createdAt', 'lastLoginAt', 'attempts', 'username']) || 'createdAt';
    st.offset = (page - 1) * st.limit;
    st.selected.clear();
  } else if (section === 'logs') {
    const st = adminState.logs;
    st.q = q;
    st.event = adminUrlEnum(params, 'event', ['login', 'register']);
    st.status = adminUrlEnum(params, 'status', ['success', 'failed', 'blocked']);
    st.offset = (page - 1) * st.limit;
  } else if (section === 'announcements') {
    const st = adminState.announcements;
    st.q = q;
    st.status = adminUrlEnum(params, 'status', ['published', 'draft']);
    st.offset = (page - 1) * st.limit;
  } else if (section === 'donations') {
    const st = adminState.donations;
    st.q = q;
    st.status = adminUrlEnum(params, 'status', ['pending', 'confirmed', 'rejected']);
    st.offset = (page - 1) * st.limit;
  } else if (section === 'content') {
    const st = adminState.content;
    st.q = q;
    st.level = adminUrlEnum(params, 'level', ['A1', 'A2', 'B1', 'B2', 'C1']);
    st.offset = (page - 1) * st.limit;
  } else if (section === 'system') {
    const st = adminState.audit;
    st.q = q;
    st.action = String(params.get('action') || '').trim().slice(0, 60);
    st.offset = (page - 1) * st.limit;
  }
}

/** Reads the admin section and filters from the current URL when present. */
function readAdminUrlIntoState() {
  if (tabFromPathname(window.location.pathname) !== 'admin') return '';
  let params;
  try {
    params = new URLSearchParams(window.location.search || '');
  } catch (err) {
    console.warn('解析管理后台查询参数失败', err);
    return '';
  }
  const section = String(params.get('section') || '').trim().toLowerCase();
  if (!ADMIN_SECTIONS.includes(section)) return '';
  adminState.section = section;
  adminPersistSection(section);
  applyAdminUrlFilters(section, params);
  return section;
}

/** Builds the compact shareable query string for the active admin section. */
function adminStateUrlQuery() {
  const params = new URLSearchParams();
  const section = adminState.section;
  params.set('section', section);
  const setIf = function (key, value) {
    if (value !== '' && value !== null && value !== undefined) params.set(key, String(value));
  };
  const setPage = function (st) {
    const page = Math.floor(Number(st.offset || 0) / Math.max(1, Number(st.limit || 1))) + 1;
    if (page > 1) setIf('page', page);
  };
  if (section === 'tracking') {
    const st = adminState.tracking;
    if (Number(st.days) !== 30) setIf('days', st.days);
    setIf('q', st.q);
    if (Number(st.userPage) > 1) setIf('userPage', st.userPage);
  } else if (section === 'users') {
    const st = adminState.users;
    setIf('q', st.q);
    setIf('role', st.role);
    setIf('status', st.status);
    setIf('plan', st.plan);
    if (st.sort && st.sort !== 'createdAt') setIf('sort', st.sort);
    setPage(st);
  } else if (section === 'logs') {
    const st = adminState.logs;
    setIf('q', st.q); setIf('event', st.event); setIf('status', st.status); setPage(st);
  } else if (section === 'announcements') {
    const st = adminState.announcements;
    setIf('q', st.q); setIf('status', st.status); setPage(st);
  } else if (section === 'donations') {
    const st = adminState.donations;
    setIf('q', st.q); setIf('status', st.status); setPage(st);
  } else if (section === 'content') {
    const st = adminState.content;
    setIf('q', st.q); setIf('level', st.level); setPage(st);
  } else if (section === 'system') {
    const st = adminState.audit;
    setIf('q', st.q); setIf('action', st.action); setPage(st);
  }
  return params.toString();
}

/** Keeps `/admin?section=…` refresh-safe and shareable without new history entries. */
function syncAdminUrl() {
  if (typeof history === 'undefined' || typeof history.replaceState !== 'function') return;
  if (tabFromPathname(window.location.pathname) !== 'admin') return;
  const qs = adminStateUrlQuery();
  const next = '/admin' + (qs ? '?' + qs : '') + (window.location.hash || '');
  const current = window.location.pathname + window.location.search + (window.location.hash || '');
  if (next === current) return;
  try {
    history.replaceState(history.state || { tab: 'admin' }, '', next);
  } catch (err) {
    console.warn('同步管理后台 URL 失败', err);
  }
}

function setAdminSection(section) {
  if (!ADMIN_SECTIONS.includes(section)) return;
  adminState.section = section;
  adminPersistSection(section);
  syncAdminUrl();
  syncAdminSectionTabs();
  refreshAdminSection();
}

function refreshAdminSection() {
  if (!isAdmin()) return loadAdminConsole();
  if (adminState.section === 'overview') return loadAdminOverviewSection();
  if (adminState.section === 'tracking') return loadAdminTrackingSection();
  if (adminState.section === 'users') return loadAdminUsersSection();
  if (adminState.section === 'logs') return loadAdminLogsSection();
  if (adminState.section === 'announcements') return loadAdminAnnouncementsSection();
  if (adminState.section === 'content') return loadAdminContentSection();
  if (adminState.section === 'wordlists') return loadAdminWordlistsSection();
  if (adminState.section === 'site') return loadAdminSiteSection();
  if (adminState.section === 'donations') return loadAdminDonationsSection();
  if (adminState.section === 'links') return loadAdminLinksSection();
  if (adminState.section === 'releases') return loadAdminReleasesSection();
  if (adminState.section === 'speech') return loadAdminSpeechSection();
  return loadAdminSystemSection();
}

/** Builds a full-card loading placeholder announced to screen readers. */
function adminStatusHtml(message) {
  return '<div class="card admin-panel"><div class="empty-state" role="status">' + esc(message) + '</div></div>';
}

/** Builds a full-card error placeholder announced to screen readers. */
function adminErrorHtml(prefix, err) {
  const reason = err && err.message ? err.message : String(err || '未知错误');
  return '<div class="card admin-panel"><div class="empty-state" role="alert">' + esc(prefix + '：' + reason) + '</div></div>';
}

/** Marks the admin content pane busy while a section request is in flight. */
function adminSetContentBusy(isBusy) {
  const box = $id('adminContent');
  if (box) box.setAttribute('aria-busy', isBusy ? 'true' : 'false');
}

/** Starts a new admin section request, aborting any previous in-flight one. */
function adminBeginRequest() {
  const previous = adminState.inflightController;
  if (previous) {
    try { previous.abort(); } catch (err) { console.warn('取消旧的后台请求失败', err); }
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  adminState.inflightController = controller;
  return controller;
}

/** Resolves busy state once the still-current admin request finishes. */
function adminEndRequest(controller) {
  if (adminState.inflightController !== controller) return;
  adminState.inflightController = null;
  adminSetContentBusy(false);
}

function loadAdminConsole() {
  const box = $id('adminContent');
  if (!box) return;
  if (!isAdmin()) {
    box.setAttribute('aria-busy', 'false');
    box.innerHTML = '<div class="card admin-panel"><div class="empty-state" role="alert">需要管理员权限才能访问管理后台。</div></div>';
    return;
  }
  readAdminUrlIntoState();
  applyAdminNavGroupState();
  syncAdminSectionTabs();
  syncAdminUrl();
  adminState.loaded = true;
  refreshAdminSection();
}

/**
 * Central action dispatcher for the admin console. All dynamic admin markup
 * carries `data-admin-action` / `data-admin-change` / `data-admin-submit` /
 * `data-admin-enter` attributes instead of inline JS handlers; argument values
 * travel in `data-admin-arg` / `data-admin-arg2` and are never evaluated.
 */
function adminDispatchCoreAction(action, arg) {
  if (action === 'close-modal') { closeAdminModal(); return true; }
  if (action === 'setAdminSection') { setAdminSection(arg); return true; }
  if (action === 'refreshAdminSection') { refreshAdminSection(); return true; }
  if (action === 'loadAdminOverviewSection') { loadAdminOverviewSection(); return true; }
  if (action === 'loadAdminSystemSection') { loadAdminSystemSection(); return true; }
  if (action === 'upgradeAdminSchema') { upgradeAdminSchema(); return true; }
  return false;
}

function adminDispatchUsersAction(action, arg, arg2, element) {
  if (action === 'applyAdminUserFilters') { applyAdminUserFilters(); return true; }
  if (action === 'resetAdminUserFilters') { resetAdminUserFilters(); return true; }
  if (action === 'exportAdminUsersCsv') { exportAdminUsersCsv(element); return true; }
  if (action === 'bulkAdminUserAction') { bulkAdminUserAction(arg); return true; }
  if (action === 'toggleAdminUserSelection') { toggleAdminUserSelection(element); return true; }
  if (action === 'toggleAdminSelectAll') { toggleAdminSelectAll(element); return true; }
  if (action === 'clearAdminUserSelection') { clearAdminUserSelection(); return true; }
  if (action === 'openAdminUserDetail') { openAdminUserDetail(arg); return true; }
  if (action === 'openAdminUserEdit') { openAdminUserEdit(arg); return true; }
  if (action === 'openAdminResetPassword') { openAdminResetPassword(arg); return true; }
  if (action === 'toggleAdminUserStatus') { toggleAdminUserStatus(arg, arg2); return true; }
  if (action === 'deleteUser') { deleteUser(arg); return true; }
  if (action === 'saveAdminUserEdit') { saveAdminUserEdit(arg); return true; }
  if (action === 'submitAdminResetPassword') { submitAdminResetPassword(arg); return true; }
  if (action === 'adminUserPage') { adminUserPage(Number(arg) || 0); return true; }
  return false;
}

function adminDispatchTrackingAction(action, arg, arg2, element) {
  if (action === 'setAdminTrackingDays') { setAdminTrackingDays(arg); return true; }
  if (action === 'applyAdminTrackingFilters') { applyAdminTrackingFilters(); return true; }
  if (action === 'resetAdminTrackingFilters') { resetAdminTrackingFilters(); return true; }
  if (action === 'exportAdminTrackingCsv') { exportAdminTrackingCsv(element); return true; }
  if (action === 'adminTrackingUserPage') { adminTrackingUserPage(Number(arg) || 0); return true; }
  return false;
}

function adminDispatchLogsAction(action, arg, arg2, element) {
  if (action === 'applyAdminLogFilters') { applyAdminLogFilters(); return true; }
  if (action === 'resetAdminLogFilters') { resetAdminLogFilters(); return true; }
  if (action === 'exportAdminLogsCsv') { exportAdminLogsCsv(element); return true; }
  if (action === 'adminLogPage') { adminLogPage(Number(arg) || 0); return true; }
  return false;
}

function adminDispatchAnnouncementsAction(action, arg, arg2) {
  if (action === 'applyAdminAnnouncementFilters') { applyAdminAnnouncementFilters(); return true; }
  if (action === 'resetAdminAnnouncementFilters') { resetAdminAnnouncementFilters(); return true; }
  if (action === 'openAdminAnnouncementEditor') { openAdminAnnouncementEditor(arg || undefined); return true; }
  if (action === 'toggleAdminAnnouncementPublish') { toggleAdminAnnouncementPublish(arg, arg2 === 'true'); return true; }
  if (action === 'deleteAdminAnnouncement') { deleteAdminAnnouncement(arg); return true; }
  if (action === 'saveAdminAnnouncement') { saveAdminAnnouncement(arg); return true; }
  if (action === 'adminAnnouncementPage') { adminAnnouncementPage(Number(arg) || 0); return true; }
  return false;
}

function adminDispatchStoryPackAction(action, arg, arg2, element) {
  if (action === 'previewAdminStoryPackImport') { previewAdminStoryPackImport(); return true; }
  if (action === 'applyAdminStoryPackImport') { applyAdminStoryPackImport(); return true; }
  if (action === 'downloadAdminStoryPackSpec') { downloadAdminStoryPackSpec(); return true; }
  if (action === 'adminStoryPackSelected') { adminStoryPackSelected(element); return true; }
  if (action === 'adminStoryPackOverwriteChanged') { adminStoryPackOverwriteChanged(element); return true; }
  return false;
}

function adminDispatchContentAction(action, arg, arg2, element) {
  if (action === 'applyAdminContentFilters') { applyAdminContentFilters(); return true; }
  if (action === 'resetAdminContentFilters') { resetAdminContentFilters(); return true; }
  if (action === 'openAdminStory') { openAdminStory(arg); return true; }
  if (action === 'adminContentPage') { adminContentPage(Number(arg) || 0); return true; }
  if (action === 'adminVoiceSelectChanged') { handleAdminVoiceSelectChanged(element); return true; }
  if (action === 'refreshAdminVoiceCatalog') { refreshAdminVoiceCatalogAction(); return true; }
  if (action === 'saveAdminAiSettings') { saveAdminAiSettings(); return true; }
  if (action === 'loadAdminAiModels') { loadAdminAiModels(); return true; }
  if (action === 'testAdminAiConnection') { testAdminAiConnection(); return true; }
  if (action === 'saveAdminEmailSettings') { saveAdminEmailSettings(); return true; }
  if (action === 'testAdminEmailConnection') { testAdminEmailConnection(); return true; }
  if (action === 'saveAdminSite') { saveAdminSite(); return true; }
  if (action === 'saveAdminPolicy') { saveAdminPolicy(); return true; }
  if (action === 'saveAdminDonation') { saveAdminDonation(); return true; }
  if (action === 'saveAdminAbout') { saveAdminAbout(); return true; }
  if (action === 'uploadAdminDonationQr') { uploadAdminDonationQr(); return true; }
  if (action === 'removeAdminDonationQr') { removeAdminDonationQr(); return true; }
  if (action === 'openAdminDonationCreator') { openAdminDonationCreator(); return true; }
  if (action === 'saveAdminDonationCreate') { saveAdminDonationCreate(); return true; }
  if (action === 'applyAdminDonationFilters') { applyAdminDonationFilters(); return true; }
  if (action === 'resetAdminDonationFilters') { resetAdminDonationFilters(); return true; }
  if (action === 'adminDonationPage') { adminDonationPage(Number(arg) || 0); return true; }
  if (action === 'setAdminDonationStatus') { setAdminDonationStatus(arg, arg2); return true; }
  if (action === 'deleteAdminDonation') { deleteAdminDonation(arg); return true; }
  return false;
}

function adminDispatchReleasesAction(action, arg, arg2) {
  if (action === 'uploadAdminRelease') { uploadAdminRelease(); return true; }
  if (action === 'fillAdminReleaseFilename') { fillAdminReleaseFilename(); return true; }
  if (action === 'openAdminReleaseEditor') { openAdminReleaseEditor(arg); return true; }
  if (action === 'saveAdminRelease') { saveAdminRelease(arg); return true; }
  if (action === 'toggleAdminReleasePublish') { toggleAdminReleasePublish(arg, arg2 === 'true'); return true; }
  if (action === 'deleteAdminRelease') { deleteAdminRelease(arg); return true; }
  return false;
}

function adminDispatchSpeechAction(action) {
  if (action === 'saveAdminSpeech') { saveAdminSpeech(); return true; }
  return false;
}

function adminDispatchLinksAction(action, arg, arg2) {
  if (action === 'openAdminFriendLinkEditor') { openAdminFriendLinkEditor(arg || ''); return true; }
  if (action === 'saveAdminFriendLink') { saveAdminFriendLink(arg || ''); return true; }
  if (action === 'toggleAdminFriendLinkEnabled') { toggleAdminFriendLinkEnabled(arg || '', arg2 === 'true'); return true; }
  if (action === 'deleteAdminFriendLink') { deleteAdminFriendLink(arg || ''); return true; }
  return false;
}

function adminDispatchAuditAction(action, arg, arg2, element) {
  if (action === 'applyAdminAuditFilter') { applyAdminAuditFilter(); return true; }
  if (action === 'resetAdminAuditFilters') { resetAdminAuditFilters(); return true; }
  if (action === 'exportAdminAuditCsv') { exportAdminAuditCsv(element); return true; }
  if (action === 'adminAuditPage') { adminAuditPage(Number(arg) || 0); return true; }
  return false;
}

function adminDispatchAction(action, arg, arg2, element) {
  if (adminDispatchCoreAction(action, arg)) return;
  if (adminDispatchUsersAction(action, arg, arg2, element)) return;
  if (adminDispatchTrackingAction(action, arg, arg2, element)) return;
  if (adminDispatchLogsAction(action, arg, arg2, element)) return;
  if (adminDispatchAnnouncementsAction(action, arg, arg2)) return;
  if (adminDispatchContentAction(action, arg, arg2, element)) return;
  if (adminDispatchStoryPackAction(action, arg, arg2, element)) return;
  if (adminDispatchReleasesAction(action, arg, arg2)) return;
  if (adminDispatchSpeechAction(action)) return;
  if (adminDispatchLinksAction(action, arg, arg2)) return;
  if (adminDispatchWordlistsAction(action, arg, arg2)) return;
  if (adminDispatchAuditAction(action, arg, arg2, element)) return;
  console.warn('[admin] Unknown delegated action:', action);
}
function adminDelegatedClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const backdrop = target.closest('[data-admin-backdrop]');
  if (backdrop && target === backdrop) {
    closeAdminModal();
    return;
  }
  const groupToggle = target.closest('#adminSectionTabs [data-admin-nav-group]');
  if (groupToggle) {
    toggleAdminNavGroup(groupToggle.getAttribute('data-admin-nav-group') || '');
    return;
  }
  const sectionTab = target.closest('#adminSectionTabs [data-admin-section]');
  if (sectionTab) {
    setAdminSection(sectionTab.getAttribute('data-admin-section') || '');
    return;
  }
  const trigger = target.closest('[data-admin-action]');
  if (!trigger || trigger.disabled) return;
  if (trigger.matches('input, select, textarea')) return;
  adminDispatchAction(
    trigger.getAttribute('data-admin-action') || '',
    trigger.getAttribute('data-admin-arg') || '',
    trigger.getAttribute('data-admin-arg2') || '',
    trigger,
    event,
  );
}

function adminDelegatedChange(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const control = target.closest('[data-admin-change]');
  if (!control || control.disabled) return;
  adminDispatchAction(
    control.getAttribute('data-admin-change') || '',
    control.getAttribute('data-admin-arg') || '',
    control.getAttribute('data-admin-arg2') || '',
    control,
    event,
  );
}

const ADMIN_TAB_NAV_KEYS = ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'];

/** Moves section-tab focus with arrow/Home/End keys and activates the target. */
function adminHandleTabKeyNav(tab, key) {
  const tabs = Array.from(document.querySelectorAll('#adminSectionTabs [data-admin-section]'));
  if (tabs.length === 0) return;
  let idx = tabs.indexOf(tab);
  if (key === 'Home') idx = 0;
  else if (key === 'End') idx = tabs.length - 1;
  else if (key === 'ArrowDown' || key === 'ArrowRight') idx = (idx + 1) % tabs.length;
  else idx = (idx - 1 + tabs.length) % tabs.length;
  const nextTab = tabs[idx];
  if (!nextTab) return;
  nextTab.focus();
  setAdminSection(nextTab.getAttribute('data-admin-section') || '');
}

function adminDelegatedKeydown(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const tab = target.closest('#adminSectionTabs [data-admin-section]');
  if (tab && ADMIN_TAB_NAV_KEYS.includes(event.key)) {
    event.preventDefault();
    adminHandleTabKeyNav(tab, event.key);
    return;
  }
  if (event.key !== 'Enter') return;
  const input = target.closest('[data-admin-enter]');
  if (!input || input.disabled) return;
  event.preventDefault();
  clearTimeout(input._lpAdminInputTimer);
  input._lpAdminInputTimer = 0;
  adminDispatchAction(input.getAttribute('data-admin-enter') || '', '', '', input, event);
}

const ADMIN_INPUT_DEBOUNCE_MS = 260;

/** Debounces auto-applied admin filter inputs marked with `data-admin-input`. */
function adminDelegatedInput(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const input = target.closest('input[data-admin-input]');
  if (!input || input.disabled) return;
  const action = input.getAttribute('data-admin-input') || '';
  if (!action) return;
  clearTimeout(input._lpAdminInputTimer);
  input._lpAdminInputTimer = setTimeout(function () {
    input._lpAdminInputTimer = 0;
    if (!input.isConnected || input.disabled) return;
    adminDispatchAction(action, '', '', input);
  }, ADMIN_INPUT_DEBOUNCE_MS);
}

function adminDelegatedSubmit(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const form = target.closest('form[data-admin-submit]');
  if (!form) return;
  event.preventDefault();
  adminDispatchAction(
    form.getAttribute('data-admin-submit') || '',
    form.getAttribute('data-admin-arg') || '',
    form.getAttribute('data-admin-arg2') || '',
    form,
    event,
  );
}

/** Binds the single delegated event set for the whole admin console. */
function initAdminEvents() {
  if (document.documentElement.dataset.adminEventsBound === '1') return;
  document.documentElement.dataset.adminEventsBound = '1';
  document.addEventListener('click', adminDelegatedClick);
  document.addEventListener('change', adminDelegatedChange);
  document.addEventListener('keydown', adminDelegatedKeydown);
  document.addEventListener('input', adminDelegatedInput);
  document.addEventListener('submit', adminDelegatedSubmit, true);
}

/** Toggles an in-flight marker on an export trigger so double clicks are ignored. */
function setAdminExportBusy(button, busy) {
  if (!button || !button.dataset) return;
  if (busy) button.dataset.exportBusy = '1';
  else delete button.dataset.exportBusy;
  button.classList.toggle('loading', Boolean(busy));
  button.disabled = Boolean(busy);
}

/** Shows a warning when the server truncated a CSV export at its row cap. */
function announceAdminExportMeta(res, fallbackName) {
  const rows = Number(res.headers.get('X-Export-Rows') || '');
  const total = Number(res.headers.get('X-Export-Total') || '');
  if (res.headers.get('X-Export-Truncated') !== '1') {
    toast('已导出 ' + fallbackName, 'ok');
    return;
  }
  const detail = Number.isFinite(rows) && Number.isFinite(total)
    ? '（已导出 ' + rows + ' 行，共 ' + total + ' 行，请缩小筛选范围后分批导出）'
    : '（超出导出上限，已截断，请缩小筛选范围）';
  toast('导出已截断' + detail, 'warn', 5200);
}

/** Downloads an authenticated CSV endpoint as a browser file. */
async function downloadAdminFile(path, fallbackName, button) {
  if (button && button.dataset && button.dataset.exportBusy === '1') return;
  setAdminExportBusy(button, true);
  try {
    const headers = {};
    if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
    const res = await fetch(path, { headers });
    if (res.status === 401) {
      handleInvalidToken();
      throw new Error('登录令牌已失效，请重新登录');
    }
    if (!res.ok) {
      const data = await res.json().catch(function () { return {}; });
      throw new Error(data.error || ('导出失败 (HTTP ' + res.status + ')'));
    }
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match && match[1] ? match[1] : fallbackName;
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 1500);
    announceAdminExportMeta(res, filename);
  } catch (err) {
    toast('导出失败：' + err.message, 'err');
  } finally {
    setAdminExportBusy(button, false);
  }
}
