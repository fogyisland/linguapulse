/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: system status & audit log
   Runtime/storage/schema overview, schema upgrade action and the searchable
   administrator audit trail with CSV export.
   ========================================================================== */

/* ---------- Admin: system status & audit log ---------- */
async function loadAdminSystemSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.system;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  const signal = controller ? controller.signal : undefined;
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载系统状态…');
  try {
    const audit = adminState.audit;
    const auditParams = new URLSearchParams({
      limit: String(audit.limit),
      offset: String(audit.offset),
      action: audit.action,
      q: audit.q,
    });
    const result = await Promise.all([
      api('/api/admin/system', { signal }),
      api('/api/admin/audit?' + auditParams.toString(), { signal }),
    ]);
    if (requestId !== st.requestId) return;
    st.data = result[0];
    const auditData = result[1];
    audit.total = Number(auditData.total) || 0;
    audit.items = Array.isArray(auditData.items) ? auditData.items : [];
    if (audit.offset > 0 && audit.items.length === 0 && audit.total > 0) {
      audit.offset = Math.max(0, Math.floor((audit.total - 1) / audit.limit) * audit.limit);
      st.loading = false;
      return loadAdminSystemSection();
    }
    renderAdminSystemSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载系统状态失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminSystemStatsHtml(data, stats, users, stories, authStats) {
  return '<div class="admin-stat-grid">' +
    adminStatCard('用户总数', users.total ?? 0, '正常 ' + (users.active ?? 0) + ' · 禁用 ' + (users.disabled ?? 0)) +
    adminStatCard('管理员', users.admins ?? 0) +
    adminStatCard('训练记录', stats.attempts ?? 0) +
    adminStatCard('自建句库', stats.customLessons ?? 0) +
    adminStatCard('绘本总数', stories.total ?? 0) +
    adminStatCard('绘本句子', stories.sentences ?? 0) +
    adminStatCard('审计日志', stats.auditLogs ?? 0) +
    adminStatCard('登录日志', stats.authLogs ?? 0, '登录成功 ' + (authStats.loginSuccess ?? 0) + ' · 失败/拦截 ' + (authStats.loginFailed ?? 0)) +
    adminStatCard('站点公告', stats.announcements ?? 0) +
    adminStatCard('存储引擎', data.storage && data.storage.type === 'mysql' ? 'MySQL' : 'JSON') +
  '</div>';
}

function adminSystemInfoHtml(entries) {
  const items = [
    ['架构版本', 'v' + entries.schemaCurrent + ' / 最新 v' + entries.schemaLatest],
    ['内容库版本', 'v' + (entries.content.contentVersion || '—')],
    ['内容校对', entries.content.editable ? '可在线校对（MySQL）' : '只读种子（JSON）'],
    ['种子版本', entries.content.seedInfo && entries.content.seedInfo.contentVersion ? 'v' + entries.content.seedInfo.contentVersion : '—'],
    ['站点名称', entries.site.name || '—'],
    ['站点地址', entries.site.publicUrl || '（未设置）'],
    ['运行策略', entries.policyText],
    ['Node 版本', entries.runtime.node || '—'],
    ['运行平台', entries.runtime.platform || '—'],
    ['运行时长', adminFormatUptime(entries.runtime.uptimeSeconds)],
    ['服务器时间', adminFormatDateTime(entries.runtime.now)],
  ];
  return '<div class="admin-kv-grid">' + items.map(function (item) {
    return '<div class="admin-kv"><div class="k">' + esc(item[0]) + '</div><div class="v">' + esc(item[1]) + '</div></div>';
  }).join('') + '</div>';
}

function adminSystemSchemaTableHtml(schemaItems, pendingVersionSet, isJsonStorage) {
  if (!schemaItems.length) {
    return '<div class="empty-state">' +
      (isJsonStorage ? 'JSON 存储无需执行数据库结构迁移。' : '暂无架构迁移记录。') + '</div>';
  }
  const schemaRows = schemaItems.map(function (item) {
    const version = Number(item.version) || 0;
    const isPending = pendingVersionSet.has(version);
    const appliedWhen = isPending
      ? '—'
      : adminFormatDateTime(item.appliedAt) +
        (item.durationMs ? ' · ' + item.durationMs + ' ms' : '');
    return '<tr>' +
      '<td><span class="admin-schema-version-tag">v' + version + '</span></td>' +
      '<td><div class="admin-schema-migration-title">' +
        esc(item.title || item.id || ('迁移 v' + version)) + '</div>' +
        (item.description ? '<div class="small muted">' + esc(item.description) + '</div>' : '') +
      '</td>' +
      '<td><span class="admin-schema-status ' + (isPending ? 'is-pending' : 'is-ok') + '">' +
        (isPending ? '待升级' : '已应用') + '</span></td>' +
      '<td class="small muted au-nowrap">' + esc(appliedWhen) + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap admin-schema-table-wrap">' +
    '<table class="admin-table admin-table-compact">' +
      '<thead><tr><th>版本</th><th>迁移项</th><th>状态</th><th>应用时间</th></tr></thead>' +
      '<tbody>' + schemaRows + '</tbody>' +
    '</table>' +
  '</div>';
}

function adminSystemSchemaPanelHtml(schema, isJsonStorage) {
  const schemaCurrent = Number(schema.currentVersion) || 0;
  const schemaLatest = Number(schema.latestVersion) || schemaCurrent;
  const schemaPending = Array.isArray(schema.pending) ? schema.pending : [];
  const schemaApplied = Array.isArray(schema.applied) ? schema.applied : [];
  const schemaAhead = Boolean(schema.aheadOfApp);
  const schemaBadge = schemaAhead
    ? '<span class="admin-schema-status is-warn">高于程序支持版本</span>'
    : schemaPending.length
      ? '<span class="admin-schema-status is-pending">待升级 ' + schemaPending.length + ' 项</span>'
      : '<span class="admin-schema-status is-ok">已是最新架构</span>';
  const pendingVersionSet = new Set(schemaPending.map(function (item) {
    return Number(item.version);
  }));
  const schemaItems = schemaApplied.concat(schemaPending).sort(function (left, right) {
    return (Number(left.version) || 0) - (Number(right.version) || 0);
  });
  const schemaHint = isJsonStorage
    ? 'JSON 存储的数据结构在加载时自动规范化，无需手动迁移；升级操作仅做一致性检查。'
    : '用于管理 MySQL 表结构与迁移记录（schema_migrations）；升级操作幂等，可安全重复执行。';
  const schemaWarn = schemaAhead
    ? '<div class="callout warn au-mt-10">数据库架构 v' + schemaCurrent +
      ' 高于当前程序内置的最新版本 v' + schemaLatest + '，请升级程序后再执行写操作。</div>'
    : schemaPending.length
      ? '<div class="callout warn au-mt-10">检测到 ' + schemaPending.length +
        ' 项待升级迁移，点击「升级架构」后将依次执行并写入迁移记录。</div>'
      : '';
  return '<div class="card admin-panel">' +
    '<div class="admin-schema-head">' +
      '<div class="admin-schema-summary">' +
        '<h3 class="admin-panel-title">架构版本</h3>' +
        '<div class="admin-schema-version">当前 v' + schemaCurrent +
          ' <span class="muted">/ 最新 v' + schemaLatest + '</span></div>' +
        '<div class="small muted au-mt-4">' + esc(schemaHint) + '</div>' +
      '</div>' +
      '<div class="row admin-schema-actions">' + schemaBadge +
        '<button type="button" class="btn-primary btn-sm" id="adminSchemaUpgradeBtn" data-admin-action="upgradeAdminSchema">' +
          (schemaPending.length ? '升级架构（' + schemaPending.length + ' 项）' : '升级架构') +
        '</button>' +
      '</div>' +
    '</div>' + schemaWarn +
    '<div class="au-mt-10">' +
      adminSystemSchemaTableHtml(schemaItems, pendingVersionSet, isJsonStorage) +
    '</div>' +
  '</div>';
}

function adminSystemAuditToolbarHtml(audit) {
  const actionPairs = [['', '全部操作']].concat(
    Object.keys(ADMIN_AUDIT_LABELS).map(function (key) { return [key, ADMIN_AUDIT_LABELS[key]]; })
  );
  return '<div class="admin-toolbar">' +
    '<div class="search-box admin-search">' + ADMIN_SEARCH_ICON +
      '<input id="adminAuditSearch" type="search" placeholder="搜索操作者、对象或详情…" value="' + esc(audit.q) + '" ' +
      'data-admin-input="applyAdminAuditFilter" data-admin-enter="applyAdminAuditFilter" aria-label="搜索审计日志" />' +
    '</div>' +
    '<select id="adminAuditAction" data-admin-change="applyAdminAuditFilter" aria-label="按操作类型筛选">' +
      adminOptions(actionPairs, audit.action) +
    '</select>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminAuditFilter">筛选</button>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminAuditFilters">重置</button>' +
    '<button type="button" class="btn-outline btn-sm" data-admin-action="exportAdminAuditCsv">导出 CSV</button>' +
    '<button type="button" class="btn-outline btn-sm" data-admin-action="loadAdminSystemSection">' + lpIcon('refresh', 13) + ' 刷新审计日志</button>' +
  '</div>';
}

function adminSystemAuditRowsHtml(items) {
  if (!items.length) {
    return '<div class="empty-state">暂无匹配的审计记录。管理员的用户管理、内容校对和站点配置操作会记录在这里。</div>';
  }
  const rows = items.map(function (log) {
    const actor = (log.actorName || log.actorUsername || '系统') +
      (log.actorUsername && log.actorName && log.actorName !== log.actorUsername ? ' @' + log.actorUsername : '');
    const target = [log.targetType, log.targetId].filter(Boolean).join(' ');
    return '<tr>' +
      '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(log.createdAt)) + '</td>' +
      '<td>' + esc(actor) + '</td>' +
      '<td><span class="admin-action-badge">' + esc(ADMIN_AUDIT_LABELS[log.action] || log.action) + '</span></td>' +
      '<td class="small muted">' + esc(target || '—') + '</td>' +
      '<td class="small admin-audit-detail">' + esc(log.detail || '') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>时间</th><th>操作者</th><th>操作</th><th>对象</th><th>详情</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>' +
  adminPagerHtml(adminState.audit, 'adminAuditPage');
}

function renderAdminSystemSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.system;
  const data = st.data || {};
  const stats = data.stats || {};
  const users = stats.users || {};
  const stories = stats.stories || {};
  const content = data.content || {};
  const runtime = data.runtime || {};
  const site = data.site || {};
  const schema = data.schema || {};
  const audit = adminState.audit;
  const isJsonStorage = !data.storage || data.storage.type !== 'mysql';
  const policy = data.policy || {};
  const authStats = data.authStats || {};
  const schemaCurrent = Number(schema.currentVersion) || 0;
  const schemaLatest = Number(schema.latestVersion) || schemaCurrent;
  const policyText = (policy.maintenanceMode ? '维护模式开启' : '正常服务') +
    ' · ' + (policy.allowRegistration === false ? '注册已关闭' : '开放注册');
  box.innerHTML =
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">系统状态</h3>' +
      adminSystemStatsHtml(data, stats, users, stories, authStats) +
      adminSystemInfoHtml({ schemaCurrent, schemaLatest, content, site, policyText, runtime }) +
    '</div>' +
    adminSystemSchemaPanelHtml(schema, isJsonStorage) +
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">审计日志</h3>' + adminSystemAuditToolbarHtml(audit) +
      '<div class="small muted au-count">共 ' + audit.total + ' 条审计记录' +
        (audit.action ? ' · 已按操作筛选' : '') +
        (audit.q ? ' · 已按关键词筛选' : '') + '</div>' +
      adminSystemAuditRowsHtml(audit.items) +
    '</div>';
}

async function upgradeAdminSchema() {
  const st = adminState.system;
  const schema = (st && st.data && st.data.schema) || {};
  const pending = Array.isArray(schema.pending) ? schema.pending : [];
  const current = schema.currentVersion ?? '—';
  const latest = schema.latestVersion ?? '—';
  const confirmText = pending.length
    ? '确认将架构从 v' + current + ' 升级到 v' + latest + '？将依次执行 ' +
      pending.length + ' 项迁移：' +
      pending.map(function (item) {
        return 'v' + item.version + ' ' + (item.title || item.id || '');
      }).join('、') + '。'
    : '当前架构已是最新版本（v' + current + '）。仍要重新检查并幂等执行升级操作吗？';
  if (!(await lpConfirm(confirmText, { okText: '执行升级' }))) return;
  const btn = $id('adminSchemaUpgradeBtn');
  setLoading(btn, true);
  try {
    const result = await api('/api/admin/schema/upgrade', {
      method: 'POST',
      body: {},
      timeoutMs: 30000,
    });
    toast(result.message || '架构检查完成', 'ok');
    await loadAdminSystemSection();
  } catch (err) {
    toast('架构升级失败：' + err.message, 'err');
    setLoading(btn, false);
  }
}

function applyAdminAuditFilter() {
  const select = $id('adminAuditAction');
  const search = $id('adminAuditSearch');
  const audit = adminState.audit;
  audit.action = select ? select.value : '';
  audit.q = search ? search.value.trim() : '';
  audit.offset = 0;
  syncAdminUrl();
  loadAdminSystemSection();
}

function resetAdminAuditFilters() {
  const audit = adminState.audit;
  audit.action = '';
  audit.q = '';
  audit.offset = 0;
  syncAdminUrl();
  loadAdminSystemSection();
}

function adminAuditPage(dir) {
  const audit = adminState.audit;
  const next = audit.offset + dir * audit.limit;
  if (next < 0) return;
  if (dir > 0 && next >= audit.total) return;
  audit.offset = next;
  syncAdminUrl();
  loadAdminSystemSection();
}

function exportAdminAuditCsv(button) {
  const audit = adminState.audit;
  const params = new URLSearchParams({ action: audit.action, q: audit.q });
  downloadAdminFile('/api/admin/audit/export?' + params.toString(), 'linguapulse-audit.csv', button);
}
