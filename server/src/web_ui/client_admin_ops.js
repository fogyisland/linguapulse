/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: authentication logs & announcements
   Login/registration log with stats and CSV export, plus site announcement
   CRUD, publish toggles and pin ordering.
   ========================================================================== */

/* ---------- Admin: authentication logs ---------- */
function adminAuthStatusBadge(status) {
  const value = ['success', 'failed', 'blocked'].includes(status) ? status : 'failed';
  const cls = value === 'success' ? 'is-active' : (value === 'blocked' ? 'is-warn' : 'is-disabled');
  return '<span class="admin-status ' + cls + '">' + esc(ADMIN_AUTH_STATUS_LABELS[value] || value) + '</span>';
}

async function loadAdminLogsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.logs;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载登录与注册日志…');
  try {
    const params = new URLSearchParams({
      q: st.q,
      event: st.event,
      status: st.status,
      limit: String(st.limit),
      offset: String(st.offset),
    });
    const data = await api('/api/admin/auth-logs?' + params.toString(), { signal: controller ? controller.signal : undefined });
    if (requestId !== st.requestId) return;
    st.total = Number(data.total) || 0;
    st.items = Array.isArray(data.items) ? data.items : [];
    st.stats = data.stats || null;
    if (st.offset > 0 && st.items.length === 0 && st.total > 0) {
      st.offset = Math.max(0, Math.floor((st.total - 1) / st.limit) * st.limit);
      st.loading = false;
      return loadAdminLogsSection();
    }
    renderAdminLogsSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载登录日志失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminLogsStatsHtml(stats) {
  return '<div class="admin-stat-grid">' +
    adminStatCard('日志总数', stats.total ?? 0) +
    adminStatCard('登录成功', stats.loginSuccess ?? 0) +
    adminStatCard('登录失败/拦截', stats.loginFailed ?? 0) +
    adminStatCard('注册成功', stats.registerSuccess ?? 0, '注册失败 ' + (stats.registerFailed ?? 0)) +
  '</div>';
}

function adminLogsToolbarHtml(st) {
  return '<div class="admin-toolbar">' +
    '<div class="search-box admin-search">' + ADMIN_SEARCH_ICON +
      '<input id="adminLogSearch" type="search" placeholder="搜索用户名、IP、详情或 User-Agent…" value="' + esc(st.q) + '" ' +
      'data-admin-input="applyAdminLogFilters" data-admin-enter="applyAdminLogFilters" aria-label="搜索登录日志" />' +
    '</div>' +
    '<select id="adminLogEvent" data-admin-change="applyAdminLogFilters" aria-label="按事件类型筛选">' +
      adminOptions([['', '全部事件'], ['login', '登录'], ['register', '注册']], st.event) +
    '</select>' +
    '<select id="adminLogStatus" data-admin-change="applyAdminLogFilters" aria-label="按事件状态筛选">' +
      adminOptions([['', '全部状态'], ['success', '成功'], ['failed', '失败'], ['blocked', '已拦截']], st.status) +
    '</select>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminLogFilters">筛选</button>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminLogFilters">重置</button>' +
    '<button type="button" class="btn-outline btn-sm" data-admin-action="exportAdminLogsCsv">导出 CSV</button>' +
  '</div>';
}

function adminLogsRowsHtml(st) {
  if (!st.items.length) return '<div class="empty-state">暂无匹配的登录或注册日志。</div>';
  const rows = st.items.map(function (log) {
    return '<tr>' +
      '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(log.createdAt)) + '</td>' +
      '<td>' + esc(ADMIN_AUTH_EVENT_LABELS[log.event] || log.event) + '</td>' +
      '<td>' + adminAuthStatusBadge(log.status) + '</td>' +
      '<td>' + esc(log.username ? '@' + log.username : '—') + '</td>' +
      '<td class="small muted">' + esc(log.ip || '—') + '</td>' +
      '<td class="small admin-audit-detail">' + esc(log.detail || '') + '</td>' +
      '<td class="small muted admin-audit-detail">' + esc(String(log.userAgent || '').slice(0, 60) || '—') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>时间</th><th>事件</th><th>状态</th><th>用户名</th><th>IP</th><th>详情</th><th>User-Agent</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>' +
  adminPagerHtml(st, 'adminLogPage');
}

function renderAdminLogsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.logs;
  const stats = st.stats || {};
  box.innerHTML = '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">登录与注册日志</h3>' +
    adminLogsStatsHtml(stats) +
    adminLogsToolbarHtml(st) +
    '<div class="small muted au-count">共 ' + st.total + ' 条登录与注册日志' +
      (st.q || st.event || st.status ? ' · 已应用筛选条件' : '') + '</div>' +
    adminLogsRowsHtml(st) + '</div>';
}

function applyAdminLogFilters() {
  const st = adminState.logs;
  const search = $id('adminLogSearch');
  const event = $id('adminLogEvent');
  const status = $id('adminLogStatus');
  st.q = search ? search.value.trim() : '';
  st.event = event ? event.value : '';
  st.status = status ? status.value : '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminLogsSection();
}

function resetAdminLogFilters() {
  const st = adminState.logs;
  st.q = '';
  st.event = '';
  st.status = '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminLogsSection();
}

function adminLogPage(dir) {
  const st = adminState.logs;
  const next = st.offset + dir * st.limit;
  if (next < 0) return;
  if (dir > 0 && next >= st.total) return;
  st.offset = next;
  syncAdminUrl();
  loadAdminLogsSection();
}

function exportAdminLogsCsv(button) {
  const st = adminState.logs;
  const params = new URLSearchParams({ q: st.q, event: st.event, status: st.status });
  downloadAdminFile('/api/admin/auth-logs/export?' + params.toString(), 'linguapulse-auth-logs.csv', button);
}

/* ---------- Admin: site announcements ---------- */
function adminAnnouncementStatusBadge(published) {
  return '<span class="admin-status ' + (published ? 'is-active' : 'is-warn') + '">' +
    esc(published ? ADMIN_ANNOUNCEMENT_STATUS_LABELS.published : ADMIN_ANNOUNCEMENT_STATUS_LABELS.draft) + '</span>';
}

async function loadAdminAnnouncementsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.announcements;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载站点公告…');
  try {
    const params = new URLSearchParams({
      q: st.q,
      status: st.status,
      limit: String(st.limit),
      offset: String(st.offset),
    });
    const data = await api('/api/admin/announcements?' + params.toString(), { signal: controller ? controller.signal : undefined });
    if (requestId !== st.requestId) return;
    st.total = Number(data.total) || 0;
    st.items = Array.isArray(data.items) ? data.items : [];
    if (st.offset > 0 && st.items.length === 0 && st.total > 0) {
      st.offset = Math.max(0, Math.floor((st.total - 1) / st.limit) * st.limit);
      st.loading = false;
      return loadAdminAnnouncementsSection();
    }
    renderAdminAnnouncementsSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载站点公告失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminAnnouncementsToolbarHtml(st) {
  return '<div class="admin-toolbar">' +
    '<div class="search-box admin-search">' + ADMIN_SEARCH_ICON +
      '<input id="adminAnnouncementSearch" type="search" placeholder="搜索公告标题或内容…" value="' + esc(st.q) + '" ' +
      'data-admin-input="applyAdminAnnouncementFilters" data-admin-enter="applyAdminAnnouncementFilters" aria-label="搜索公告" />' +
    '</div>' +
    '<select id="adminAnnouncementStatus" data-admin-change="applyAdminAnnouncementFilters" aria-label="按发布状态筛选">' +
      adminOptions([['', '全部状态'], ['published', '已发布'], ['draft', '草稿']], st.status) +
    '</select>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminAnnouncementFilters">筛选</button>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminAnnouncementFilters">重置</button>' +
    '<button type="button" class="btn-primary btn-sm" id="adminAnnouncementNewBtn" data-admin-action="openAdminAnnouncementEditor">＋ 新建公告</button>' +
  '</div>';
}

function adminAnnouncementRowHtml(item) {
  const id = esc(item.id);
  const preview = String(item.content || '').replace(/\s+/g, ' ').slice(0, 80);
  return '<tr>' +
    '<td><div class="admin-story-title">' + (item.pinned ? lpIcon('pin', 13) + ' ' : '') + esc(item.title || '') + '</div>' +
      '<div class="small muted">' + esc(preview) + (String(item.content || '').length > 80 ? '…' : '') + '</div></td>' +
    '<td><span class="tag">' + esc(ADMIN_ANNOUNCEMENT_TYPE_LABELS[item.type] || item.type) + '</span></td>' +
    '<td>' + adminAnnouncementStatusBadge(item.published) + (item.pinned ? ' <span class="tag">置顶</span>' : '') + '</td>' +
    '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.updatedAt)) + '</td>' +
    '<td><div class="admin-actions">' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminAnnouncementEditor" data-admin-arg="' + id + '">编辑</button>' +
      (item.published
        ? '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminAnnouncementPublish" data-admin-arg="' + id + '" data-admin-arg2="false">转为草稿</button>'
        : '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminAnnouncementPublish" data-admin-arg="' + id + '" data-admin-arg2="true">发布</button>') +
      '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteAdminAnnouncement" data-admin-arg="' + id + '">删除</button>' +
    '</div></td>' +
  '</tr>';
}

function adminAnnouncementsBodyHtml(st) {
  if (!st.items.length) {
    return '<div class="empty-state">还没有站点公告，点击「新建公告」发布第一条通知。</div>';
  }
  const rows = st.items.map(adminAnnouncementRowHtml).join('');
  return '<div class="admin-table-wrap"><table class="admin-table">' +
    '<thead><tr><th>公告</th><th>类型</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>' +
  adminPagerHtml(st, 'adminAnnouncementPage');
}

function renderAdminAnnouncementsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.announcements;
  box.innerHTML = '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">站点公告</h3>' +
    '<p class="small muted au-note-sm">已发布的公告会展示在门户「总览」页，置顶公告优先显示。</p>' +
    adminAnnouncementsToolbarHtml(st) +
    '<div class="small muted au-count">共 ' + st.total + ' 条公告' +
      (st.q || st.status ? ' · 已应用筛选条件' : '') + '</div>' +
    adminAnnouncementsBodyHtml(st) + '</div>';
}

function findAdminAnnouncement(id) {
  return adminState.announcements.items.find(function (item) { return item.id === id; }) || null;
}

function openAdminAnnouncementEditor(id) {
  let item = id ? findAdminAnnouncement(id) : null;
  if (id && !item) {
    toast('未找到该公告，请刷新后重试', 'warn');
    return;
  }
  const editing = Boolean(item);
  const value = item || { title: '', content: '', type: 'info', pinned: false, published: true };
  const idArg = editing ? esc(item.id) : '';
  openAdminModal(
    adminModalHeader(editing ? '编辑公告' : '新建公告') +
    '<form class="admin-form" data-admin-submit="saveAdminAnnouncement" data-admin-arg="' + idArg + '">' +
      '<label class="form-row" for="adminAnnouncementTitle"><span>公告标题（1–80 字）</span>' +
        '<input id="adminAnnouncementTitle" type="text" maxlength="80" required value="' + esc(value.title || '') + '" /></label>' +
      '<label class="form-row" for="adminAnnouncementContent"><span>公告内容（1–1000 字）</span>' +
        '<textarea id="adminAnnouncementContent" rows="6" maxlength="1000" required>' + esc(value.content || '') + '</textarea></label>' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminAnnouncementType"><span>公告类型</span>' +
          '<select id="adminAnnouncementType">' +
            adminOptions([['info', '通知'], ['tip', '提示'], ['warn', '重要提醒']], value.type || 'info') +
          '</select></label>' +
        '<div class="form-row au-actions-lg">' +
          '<label class="row au-gap-6"><input id="adminAnnouncementPinned" type="checkbox"' + (value.pinned ? ' checked' : '') + ' /> <span>置顶</span></label>' +
          '<label class="row au-gap-6"><input id="adminAnnouncementPublished" type="checkbox"' + (value.published ? ' checked' : '') + ' /> <span>立即发布</span></label>' +
        '</div>' +
      '</div>' +
      '<p class="small muted">取消「立即发布」会保存为草稿，草稿不会出现在门户总览。</p>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminAnnouncementSaveBtn">' + (editing ? '保存修改' : '发布公告') + '</button>' +
      '</div>' +
    '</form>'
  );
}

async function saveAdminAnnouncement(id) {
  const title = ($id('adminAnnouncementTitle').value || '').trim();
  const content = ($id('adminAnnouncementContent').value || '').trim();
  const type = $id('adminAnnouncementType').value;
  const pinned = Boolean($id('adminAnnouncementPinned').checked);
  const published = Boolean($id('adminAnnouncementPublished').checked);
  if (!title) { toast('公告标题不能为空', 'warn'); return; }
  if (!content) { toast('公告内容不能为空', 'warn'); return; }
  const btn = $id('adminAnnouncementSaveBtn');
  setLoading(btn, true);
  try {
    const payload = { title, content, type, pinned, published };
    if (id) {
      await api('/api/admin/announcements/' + encodeURIComponent(id), { method: 'PUT', body: payload });
      toast('公告已更新', 'ok');
    } else {
      await api('/api/admin/announcements', { method: 'POST', body: payload });
      toast(published ? '公告已发布' : '公告草稿已保存', 'ok');
    }
    closeAdminModal();
    await loadAdminAnnouncementsSection();
    if (typeof loadPublicAnnouncements === 'function') loadPublicAnnouncements();
  } catch (err) {
    toast('保存公告失败：' + err.message, 'err');
    setLoading(btn, false);
  }
}

async function toggleAdminAnnouncementPublish(id, nextPublished) {
  const item = findAdminAnnouncement(id);
  const title = item ? item.title : id;
  if (!nextPublished && !(await lpConfirm('确定要将公告「' + title + '」转为草稿吗？转为草稿后门户总览将不再展示。', { okText: '转为草稿' }))) {
    return;
  }
  try {
    await api('/api/admin/announcements/' + encodeURIComponent(id), {
      method: 'PUT',
      body: { published: Boolean(nextPublished) },
    });
    toast(nextPublished ? '公告已发布' : '公告已转为草稿', 'ok');
    await loadAdminAnnouncementsSection();
    if (typeof loadPublicAnnouncements === 'function') loadPublicAnnouncements();
  } catch (err) {
    toast('操作失败：' + err.message, 'err');
  }
}

async function deleteAdminAnnouncement(id) {
  const item = findAdminAnnouncement(id);
  const title = item ? item.title : id;
  if (!(await lpConfirm('确定要删除公告「' + title + '」吗？删除后无法恢复。', { okText: '删除公告' }))) return;
  try {
    await api('/api/admin/announcements/' + encodeURIComponent(id), { method: 'DELETE' });
    toast('公告已删除', 'ok');
    await loadAdminAnnouncementsSection();
    if (typeof loadPublicAnnouncements === 'function') loadPublicAnnouncements();
  } catch (err) {
    toast('删除失败：' + err.message, 'err');
  }
}

function applyAdminAnnouncementFilters() {
  const st = adminState.announcements;
  const search = $id('adminAnnouncementSearch');
  const status = $id('adminAnnouncementStatus');
  st.q = search ? search.value.trim() : '';
  st.status = status ? status.value : '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminAnnouncementsSection();
}

function resetAdminAnnouncementFilters() {
  const st = adminState.announcements;
  st.q = '';
  st.status = '';
  st.offset = 0;
  syncAdminUrl();
  loadAdminAnnouncementsSection();
}

function adminAnnouncementPage(dir) {
  const st = adminState.announcements;
  const next = st.offset + dir * st.limit;
  if (next < 0) return;
  if (dir > 0 && next >= st.total) return;
  st.offset = next;
  syncAdminUrl();
  loadAdminAnnouncementsSection();
}
