/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: overview dashboard
   7-day trend chart plus aggregate stats, recent users/auth/audit/announcement
   tables and quick links to the other admin sections.
   ========================================================================== */

/* ---------- Admin: overview dashboard ---------- */
function adminTrendSeries() {
  return [
    { key: 'registrations', label: '注册', cls: 'is-reg' },
    { key: 'logins', label: '登录成功', cls: 'is-login' },
    { key: 'loginFailures', label: '登录失败/拦截', cls: 'is-fail' },
    { key: 'attempts', label: '训练', cls: 'is-attempt' },
  ];
}

function adminTrendChartHtml(trends) {
  const days = Array.isArray(trends.days) ? trends.days : [];
  const series = adminTrendSeries();
  if (!days.length) return '<div class="empty-state">暂无趋势数据。</div>';
  let maxValue = 1;
  series.forEach(function (item) {
    const values = Array.isArray(trends[item.key]) ? trends[item.key] : [];
    values.forEach(function (value) {
      const n = Number(value) || 0;
      if (n > maxValue) maxValue = n;
    });
  });
  const columns = days.map(function (day, index) {
    const bars = series.map(function (item) {
      const values = Array.isArray(trends[item.key]) ? trends[item.key] : [];
      const value = Number(values[index]) || 0;
      const height = value > 0 ? Math.max(6, Math.round((value / maxValue) * 100)) : 0;
      return '<span class="admin-trend-bar ' + item.cls + '" title="' +
        esc(day + ' ' + item.label + '：' + value) + '">' +
        '<span class="admin-trend-fill au-bar" style="--h:' + height + '%"></span></span>';
    }).join('');
    return '<div class="admin-trend-day-col">' +
      '<div class="admin-trend-bars">' + bars + '</div>' +
      '<div class="admin-trend-day-label">' + esc(String(day).slice(5)) + '</div>' +
    '</div>';
  }).join('');
  const legend = series.map(function (item) {
    return '<span class="admin-trend-legend"><span class="admin-trend-dot ' + item.cls + '"></span>' +
      esc(item.label) + '</span>';
  }).join('');
  const totals = series.map(function (item) {
    const values = Array.isArray(trends[item.key]) ? trends[item.key] : [];
    const total = values.reduce(function (sum, value) { return sum + (Number(value) || 0); }, 0);
    return esc(item.label) + ' ' + total;
  }).join(' · ');
  return '<div class="admin-trend">' +
    '<div class="admin-trend-legend-row">' + legend + '</div>' +
    '<div class="admin-trend-chart">' + columns + '</div>' +
    '<div class="small muted au-mt-8">近 ' + days.length + ' 日合计：' + totals + '</div>' +
  '</div>';
}

function adminOverviewStatsHtml(stats, authStats, announcements, schema) {
  const users = stats.users || {};
  const stories = stats.stories || {};
  return '<div class="admin-stat-grid">' +
    adminStatCard('用户总数', users.total ?? 0, '正常 ' + (users.active ?? 0) + ' · 禁用 ' + (users.disabled ?? 0)) +
    adminStatCard('管理员', users.admins ?? 0) +
    adminStatCard('训练记录', stats.attempts ?? 0, '自建句库 ' + (stats.customLessons ?? 0)) +
    adminStatCard('绘本资源', stories.total ?? 0, '句子 ' + (stories.sentences ?? 0)) +
    adminStatCard('登录日志', stats.authLogs ?? 0, '登录成功 ' + (authStats.loginSuccess ?? 0) + ' · 失败/拦截 ' + (authStats.loginFailed ?? 0)) +
    adminStatCard('站点公告', stats.announcements ?? 0, '已发布 ' + (announcements.published ?? 0) + ' · 草稿 ' + Math.max(0, (announcements.total ?? 0) - (announcements.published ?? 0))) +
    adminStatCard('审计日志', stats.auditLogs ?? 0) +
    adminStatCard('架构版本', 'v' + (schema.currentVersion ?? '—'), '最新 v' + (schema.latestVersion ?? '—')) +
  '</div>';
}

function adminOverviewRecentUsersHtml(recentUsers) {
  if (!recentUsers.length) return '<div class="empty-state">暂无注册用户。</div>';
  const rows = recentUsers.map(function (u) {
    return '<tr>' +
      '<td><div class="au-bold">' + esc(u.displayName || u.username) + '</div>' +
        '<div class="small muted">@' + esc(u.username) + '</div></td>' +
      '<td>' + adminRoleBadge(u.role) + '</td>' +
      '<td>' + adminStatusBadge(u.status) + '</td>' +
      '<td class="small muted">' + esc(formatDate(u.createdAt)) + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>用户</th><th>角色</th><th>状态</th><th>注册</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminOverviewRecentAuditHtml(recentAudit) {
  if (!recentAudit.length) return '<div class="empty-state">暂无审计记录。</div>';
  const rows = recentAudit.map(function (log) {
    return '<tr>' +
      '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(log.createdAt)) + '</td>' +
      '<td class="au-nowrap">' + esc(log.actorName || log.actorUsername || '系统') + '</td>' +
      '<td><span class="admin-action-badge">' + esc(ADMIN_AUDIT_LABELS[log.action] || log.action) + '</span></td>' +
      '<td class="small admin-audit-detail">' + esc(log.detail || '') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>时间</th><th>操作者</th><th>操作</th><th>详情</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminOverviewRecentAuthHtml(recentAuth) {
  if (!recentAuth.length) return '<div class="empty-state">暂无登录或注册日志。</div>';
  const rows = recentAuth.map(function (log) {
    return '<tr>' +
      '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(log.createdAt)) + '</td>' +
      '<td>' + esc(ADMIN_AUTH_EVENT_LABELS[log.event] || log.event) + '</td>' +
      '<td>' + adminAuthStatusBadge(log.status) + '</td>' +
      '<td>' + esc(log.username ? '@' + log.username : '—') + '</td>' +
      '<td class="small muted">' + esc(log.detail || '') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>时间</th><th>事件</th><th>状态</th><th>用户</th><th>详情</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminOverviewRecentAnnouncementsHtml(recentAnnouncements) {
  if (!recentAnnouncements.length) return '<div class="empty-state">还没有站点公告。</div>';
  const rows = recentAnnouncements.map(function (item) {
    return '<tr>' +
      '<td><div class="au-bold">' + (item.pinned ? lpIcon('pin', 13) + ' ' : '') + esc(item.title || '') + '</div></td>' +
      '<td><span class="tag">' + esc(ADMIN_ANNOUNCEMENT_TYPE_LABELS[item.type] || item.type) + '</span></td>' +
      '<td>' + adminAnnouncementStatusBadge(item.published) + '</td>' +
      '<td class="small muted">' + esc(adminFormatDateTime(item.updatedAt)) + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>标题</th><th>类型</th><th>状态</th><th>更新时间</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminOverviewQuickActionsHtml() {
  const entries = [
    ['tracking', '数据追踪', '跨用户训练、绘本与词汇追踪分析'],
    ['users', '用户管理', '筛选、编辑、批量启禁用与导出'],
    ['announcements', '站点公告', '发布门户总览展示的公告'],
    ['logs', '登录与注册日志', '排查登录失败、禁用拦截与注册'],
    ['content', '内容校对', '在线校对绘本句子与信息'],
    ['site', '站点配置', '站点身份、音色与运行策略'],
    ['system', '系统与审计', '运行状态、架构升级与审计日志'],
  ];
  const buttons = entries.map(function (entry) {
    return '<button type="button" class="quick-entry" data-admin-action="setAdminSection" data-admin-arg="' + esc(entry[0]) + '">' +
      '<span class="qi-text"><span class="qi-title">' + entry[1] + '</span><span class="qi-sub">' + entry[2] + '</span></span>' +
      '<span class="qi-arrow" aria-hidden="true">→</span></button>';
  }).join('');
  return '<div class="admin-quick-grid">' + buttons + '</div>';
}

async function loadAdminOverviewSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.overview;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载系统概览…');
  try {
    const data = await api('/api/admin/overview', { signal: controller ? controller.signal : undefined });
    if (requestId !== st.requestId) return;
    st.data = data;
    renderAdminOverviewSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载系统概览失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function renderAdminOverviewSection() {
  const box = $id('adminContent');
  if (!box) return;
  const data = adminState.overview.data || {};
  const stats = data.stats || {};
  const authStats = data.authStats || {};
  const announcements = data.announcements || {};
  const schema = data.schema || {};
  const policy = data.policy || {};
  const trends = data.trends || {};
  const recentUsers = Array.isArray(data.recentUsers) ? data.recentUsers : [];
  const recentAudit = Array.isArray(data.recentAudit) ? data.recentAudit : [];
  const recentAuth = Array.isArray(data.recentAuth) ? data.recentAuth : [];
  const recentAnnouncements = Array.isArray(data.recentAnnouncements) ? data.recentAnnouncements : [];
  const policyText = (policy.maintenanceMode ? '维护模式开启' : '正常服务') +
    ' · ' + (policy.allowRegistration === false ? '注册已关闭' : '开放注册');
  const footerLink = function (section, label) {
    return '<div class="row au-end au-mt-8">' +
      '<button type="button" class="btn-ghost btn-sm" data-admin-action="setAdminSection" data-admin-arg="' + esc(section) + '">' + label + '</button></div>';
  };

  box.innerHTML =
    '<div class="card admin-panel">' +
      '<div class="row between au-align-start">' +
        '<div><h3 class="admin-panel-title au-mb-4">系统概览</h3>' +
          '<div class="small muted">当前站点策略：' + esc(policyText) + ' · 生成于 ' +
          esc(adminFormatDateTime(data.generatedAt)) + '</div></div>' +
        '<button type="button" class="btn-outline btn-sm" data-admin-action="loadAdminOverviewSection">' + lpIcon('refresh', 13) + ' 刷新概览</button>' +
      '</div>' +
      adminOverviewStatsHtml(stats, authStats, announcements, schema) +
      '<h4 class="admin-sub-title au-mt-4">近 7 日趋势</h4>' +
      adminTrendChartHtml(trends) +
    '</div>' +
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">快捷操作</h3>' + adminOverviewQuickActionsHtml() +
    '</div>' +
    '<div class="admin-overview-grid">' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">近期注册用户</h3>' + adminOverviewRecentUsersHtml(recentUsers) +
        footerLink('users', '查看全部用户 →') + '</div>' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">近期登录与注册日志</h3>' + adminOverviewRecentAuthHtml(recentAuth) +
        footerLink('logs', '查看全部日志 →') + '</div>' +
    '</div>' +
    '<div class="admin-overview-grid">' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">近期审计动态</h3>' + adminOverviewRecentAuditHtml(recentAudit) +
        footerLink('system', '查看全部审计 →') + '</div>' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">近期公告</h3>' + adminOverviewRecentAnnouncementsHtml(recentAnnouncements) +
        footerLink('announcements', '管理公告 →') + '</div>' +
    '</div>';
}