/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: user management
   Filterable/paginated user table, selection & bulk actions, user detail/edit
   modal, password reset and CSV export.
   ========================================================================== */

/* ---------- Admin: users ---------- */
function findAdminUser(userId) {
  return adminState.users.items.find(function (item) { return item.id === userId; }) || null;
}

async function loadAdminUsersSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.users;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载用户列表…');
  try {
    const params = new URLSearchParams({
      q: st.q,
      role: st.role,
      status: st.status,
      plan: st.plan,
      sort: st.sort,
      limit: String(st.limit),
      offset: String(st.offset),
    });
    const data = await api('/api/admin/users?' + params.toString(), { signal: controller ? controller.signal : undefined });
    if (requestId !== st.requestId) return;
    st.total = Number(data.total) || 0;
    st.items = Array.isArray(data.items) ? data.items : (Array.isArray(data.users) ? data.users : []);
    if (st.offset > 0 && st.items.length === 0 && st.total > 0) {
      st.offset = Math.max(0, Math.floor((st.total - 1) / st.limit) * st.limit);
      st.loading = false;
      return loadAdminUsersSection();
    }
    renderAdminUsersSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载用户列表失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function syncAdminUserSelectionUi() {
  const st = adminState.users;
  const selected = st.selected;
  const countEl = $id('adminBulkCount');
  if (countEl) countEl.textContent = '已选 ' + selected.size + ' 个用户';
  ['enable', 'disable', 'delete'].forEach(function (action) {
    const btn = $id('adminBulk_' + action);
    if (btn) btn.disabled = selected.size === 0;
  });
  const pageIds = st.items.map(function (u) { return u.id; });
  const checkedOnPage = pageIds.filter(function (id) { return selected.has(id); }).length;
  const all = $id('adminUserSelectAll');
  if (all) {
    all.checked = pageIds.length > 0 && checkedOnPage === pageIds.length;
    all.indeterminate = checkedOnPage > 0 && checkedOnPage < pageIds.length;
  }
  document.querySelectorAll('.admin-user-check').forEach(function (box) {
    const id = box.getAttribute('data-user-id') || '';
    const isOn = selected.has(id);
    box.checked = isOn;
    const row = box.closest('tr');
    if (row) row.classList.toggle('is-selected', isOn);
  });
}

function toggleAdminUserSelection(box) {
  const st = adminState.users;
  const id = box.getAttribute('data-user-id') || '';
  if (!id) return;
  if (box.checked) st.selected.add(id); else st.selected.delete(id);
  syncAdminUserSelectionUi();
}

function toggleAdminSelectAll(box) {
  const st = adminState.users;
  st.items.forEach(function (u) {
    if (box.checked) st.selected.add(u.id); else st.selected.delete(u.id);
  });
  syncAdminUserSelectionUi();
}

function clearAdminUserSelection() {
  const st = adminState.users;
  st.selected.clear();
  syncAdminUserSelectionUi();
}

function adminUsersToolbarHtml(st) {
  return '<div class="admin-toolbar">' +
    '<div class="search-box admin-search">' + ADMIN_SEARCH_ICON +
      '<input id="adminUserSearch" type="search" placeholder="搜索用户名、昵称或邮箱…" value="' + esc(st.q) + '" ' +
      'data-admin-input="applyAdminUserFilters" data-admin-enter="applyAdminUserFilters" aria-label="搜索用户" />' +
    '</div>' +
    '<select id="adminUserRole" data-admin-change="applyAdminUserFilters" aria-label="按角色筛选">' +
      adminOptions([['', '全部角色'], ['user', '普通用户'], ['admin', '管理员']], st.role) +
    '</select>' +
    '<select id="adminUserStatus" data-admin-change="applyAdminUserFilters" aria-label="按账号状态筛选">' +
      adminOptions([['', '全部状态'], ['active', '正常'], ['disabled', '已禁用']], st.status) +
    '</select>' +
    '<select id="adminUserPlan" data-admin-change="applyAdminUserFilters" aria-label="按套餐筛选">' +
      adminOptions([['', '全部套餐'], ['free', '免费版'], ['pro', 'Pro 付费版']], st.plan) +
    '</select>' +
    '<select id="adminUserSort" data-admin-change="applyAdminUserFilters" aria-label="排序方式">' +
      adminOptions([['createdAt', '最新注册'], ['lastLoginAt', '最近登录'], ['attempts', '训练次数'], ['username', '用户名 A-Z']], st.sort) +
    '</select>' +
    '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminUserFilters">筛选</button>' +
    '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminUserFilters">重置</button>' +
    '<button type="button" class="btn-outline btn-sm" id="adminUserExportBtn" data-admin-action="exportAdminUsersCsv">导出 CSV</button>' +
  '</div>';
}

function adminUsersBulkBarHtml() {
  return '<div class="admin-bulk-bar" id="adminBulkBar">' +
    '<span class="small muted" id="adminBulkCount">已选 0 个用户</span>' +
    '<div class="row au-gap-6">' +
      '<button type="button" class="btn-ghost btn-sm" id="adminBulk_clear" data-admin-action="clearAdminUserSelection">清空选择</button>' +
      '<button type="button" class="btn-outline btn-sm" id="adminBulk_enable" data-admin-action="bulkAdminUserAction" data-admin-arg="enable" disabled>批量启用</button>' +
      '<button type="button" class="btn-outline btn-sm" id="adminBulk_disable" data-admin-action="bulkAdminUserAction" data-admin-arg="disable" disabled>批量禁用</button>' +
      '<button type="button" class="danger-btn btn-sm" id="adminBulk_delete" data-admin-action="bulkAdminUserAction" data-admin-arg="delete" disabled>批量删除</button>' +
    '</div>' +
  '</div>';
}

function adminUserRowHtml(u) {
  const id = esc(u.id);
  const status = u.status === 'disabled' ? 'disabled' : 'active';
  return '<tr>' +
    '<td class="admin-check-cell"><input type="checkbox" class="admin-user-check" data-user-id="' + id + '" ' +
      'data-admin-change="toggleAdminUserSelection" aria-label="选择用户 ' + esc(u.username) + '" /></td>' +
    '<td><div class="row au-gap-8 au-nowrap-row">' +
      '<div class="avatar sm au-avatar" style="--avatar:' + esc(u.avatarColor || '#2563eb') + '">' +
        esc(initials(u.displayName || u.username)) + '</div>' +
      '<div class="au-min0">' +
        '<div class="au-bold">' + esc(u.displayName || u.username) + '</div>' +
        '<div class="small muted">@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</div>' +
      '</div>' +
    '</div></td>' +
    '<td>' + adminRoleBadge(u.role) + '</td>' +
    '<td>' + adminStatusBadge(status) + '</td>' +
    '<td>' + adminPlanBadge(u.plan) + '</td>' +
    '<td>' + esc(u.targetLevel || 'B1') + '</td>' +
    '<td>' + (Number(u.attempts) || 0) + '</td>' +
    '<td>' + (Number(u.customLessons) || 0) + '</td>' +
    '<td class="small muted">' + esc(formatDate(u.createdAt)) + '</td>' +
    '<td class="small muted au-nowrap">' + esc(u.lastLoginAt ? formatDate(u.lastLoginAt) : '从未') + '</td>' +
    '<td><div class="admin-actions">' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminUserDetail" data-admin-arg="' + id + '">详情</button>' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminUserEdit" data-admin-arg="' + id + '">编辑</button>' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminResetPassword" data-admin-arg="' + id + '">重置密码</button>' +
      (status === 'disabled'
        ? '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminUserStatus" data-admin-arg="' + id + '" data-admin-arg2="active">启用</button>'
        : '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminUserStatus" data-admin-arg="' + id + '" data-admin-arg2="disabled">禁用</button>') +
      '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteUser" data-admin-arg="' + id + '">删除</button>' +
    '</div></td>' +
  '</tr>';
}

function adminUsersBodyHtml(st) {
  if (!st.items.length) return '<div class="empty-state">没有匹配的用户。</div>';
  const rows = st.items.map(adminUserRowHtml).join('');
  return '<div class="admin-table-wrap"><table class="admin-table">' +
    '<thead><tr>' +
      '<th class="admin-check-cell"><input type="checkbox" id="adminUserSelectAll" data-admin-change="toggleAdminSelectAll" aria-label="选择当前页用户" /></th>' +
      '<th>用户</th><th>角色</th><th>状态</th><th>套餐</th><th>目标</th><th>训练</th><th>自建句</th><th>注册</th><th>最近登录</th><th>操作</th>' +
    '</tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>' +
  adminPagerHtml(st, 'adminUserPage');
}

function renderAdminUsersSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.users;
  box.innerHTML = '<div class="card admin-panel">' +
    adminUsersToolbarHtml(st) +
    adminUsersBulkBarHtml() +
    '<div class="small muted au-count">共 ' + st.total + ' 个匹配用户' +
      (st.q || st.role || st.status ? ' · 已应用筛选条件' : '') + '</div>' +
    adminUsersBodyHtml(st) + '</div>';
  syncAdminUserSelectionUi();
}

function applyAdminUserFilters() {
  const st = adminState.users;
  const search = $id('adminUserSearch');
  const role = $id('adminUserRole');
  const status = $id('adminUserStatus');
  const plan = $id('adminUserPlan');
  st.q = search ? search.value.trim() : '';
  st.role = role ? role.value : '';
  st.status = status ? status.value : '';
  st.plan = plan ? plan.value : '';
  const sort = $id('adminUserSort');
  st.sort = sort && sort.value ? sort.value : 'createdAt';
  st.offset = 0;
  st.selected.clear();
  syncAdminUrl();
  loadAdminUsersSection();
}

function resetAdminUserFilters() {
  const st = adminState.users;
  st.q = '';
  st.role = '';
  st.status = '';
  st.plan = '';
  st.sort = 'createdAt';
  st.offset = 0;
  st.selected.clear();
  syncAdminUrl();
  loadAdminUsersSection();
}

function adminUserPage(dir) {
  const st = adminState.users;
  const next = st.offset + dir * st.limit;
  if (next < 0) return;
  if (dir > 0 && next >= st.total) return;
  st.offset = next;
  syncAdminUrl();
  loadAdminUsersSection();
}

async function openAdminUserDetail(userId) {
  openAdminModal(adminModalHeader('用户详情') + '<div class="empty-state">加载中…</div>');
  try {
    const data = await api('/api/admin/users/' + encodeURIComponent(userId));
    renderAdminUserDetail(data);
  } catch (err) {
    $id('adminModalBody').innerHTML = adminModalHeader('用户详情') +
      '<div class="empty-state">加载失败：' + esc(err.message) + '</div>';
    refreshAdminModalFocus();
  }
}

function adminUserDetailKvHtml(u, stats, level, progress, status) {
  const kv = [
    ['用户名', '@' + (u.username || '')],
    ['昵称', u.displayName || '（未设置）'],
    ['邮箱', u.email || '（未填写）'],
    ['角色', ADMIN_ROLE_LABELS[u.role || 'user'] || (u.role || 'user')],
    ['账号状态', ADMIN_STATUS_LABELS[status] || status],
    ['套餐', ADMIN_PLAN_LABELS[u.plan || 'free'] || (u.plan || 'free')],
    ['目标等级', u.targetLevel || 'B1'],
    ['每日 XP 目标', String(u.dailyGoalXp ?? 50)],
    ['注册时间', adminFormatDateTime(u.createdAt)],
    ['最近登录', u.lastLoginAt ? adminFormatDateTime(u.lastLoginAt) : '从未登录'],
    ['训练次数', String(stats.totalAttempts ?? 0)],
    ['活跃天数', String(stats.activeDays ?? 0)],
    ['自建句库', String(stats.customLessons ?? 0)],
    ['累计 XP', String(progress.totalXp ?? 0)],
    ['连续打卡', String(progress.streakDays ?? 0) + ' 天'],
    ['当前 CEFR', String(level.cefrLevel || u.targetLevel || 'A2')],
    ['评估置信度', Math.round((Number(level.confidence) || 0) * 100) + '%'],
    ['综合校准分', (Number(level.calibratedScore) || 0).toFixed(1)],
    ['云端设置', stats.hasSettings
      ? ('已同步 · ' + (stats.routingMode || '未设置路由') + (stats.settingsUpdatedAt ? ' · ' + adminFormatDateTime(stats.settingsUpdatedAt) : ''))
      : '尚未同步'],
  ];
  return '<div class="admin-kv-grid">' + kv.map(function (item) {
    return '<div class="admin-kv"><div class="k">' + esc(item[0]) + '</div><div class="v">' + esc(item[1]) + '</div></div>';
  }).join('') + '</div>';
}

function adminUserDetailAttemptsHtml(attempts) {
  if (!attempts.length) {
    return '<h4 class="admin-sub-title">最近训练记录</h4><div class="empty-state">该用户还没有训练记录。</div>';
  }
  const rows = attempts.map(function (a) {
    return '<tr>' +
      '<td class="small muted">' + esc(adminFormatDateTime(a.createdAt)) + '</td>' +
      '<td>' + esc(a.mode || '') + '</td>' +
      '<td class="small">' + esc(a.sentenceId || '') + '</td>' +
      '<td>' + esc(a.difficulty || '') + '</td>' +
      '<td>' + (Number(a.overallScore) || 0) + '</td>' +
    '</tr>';
  }).join('');
  return '<h4 class="admin-sub-title">最近训练记录（' + attempts.length + ' 条）</h4>' +
    '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
      '<thead><tr><th>时间</th><th>模式</th><th>句子</th><th>等级</th><th>得分</th></tr></thead><tbody>' +
      rows +
    '</tbody></table></div>';
}

function renderAdminUserDetail(data) {
  const body = $id('adminModalBody');
  if (!body) return;
  const u = data.user || {};
  const stats = data.stats || {};
  const level = data.level || {};
  const progress = data.progress || {};
  const status = u.status === 'disabled' ? 'disabled' : 'active';
  const attempts = Array.isArray(data.attempts) ? data.attempts : [];
  body.innerHTML = adminModalHeader('用户详情 · ' + (u.displayName || u.username || '')) +
    '<div class="admin-detail-head">' +
      '<div class="avatar au-avatar" style="--avatar:' + esc(u.avatarColor || '#2563eb') + '">' +
        esc(initials(u.displayName || u.username)) + '</div>' +
      '<div><div class="admin-detail-name">' + esc(u.displayName || u.username || '') + '</div>' +
        '<div class="row au-gap-6 au-mt-4">' + adminRoleBadge(u.role) + adminStatusBadge(status) +
        '<span class="small muted">@' + esc(u.username || '') + '</span></div></div>' +
    '</div>' +
    adminUserDetailKvHtml(u, stats, level, progress, status) +
    adminUserDetailAttemptsHtml(attempts);
  refreshAdminModalFocus();
}

async function openAdminUserEdit(userId) {
  let user = findAdminUser(userId);
  if (!user) {
    try {
      const data = await api('/api/admin/users/' + encodeURIComponent(userId));
      user = data.user;
    } catch (err) {
      toast('加载用户信息失败：' + err.message, 'err');
      return;
    }
  }
  if (!user) return;
  const levelOptions = adminOptions(
    [['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1']],
    user.targetLevel || 'B1',
  );
  const roleOptions = adminOptions([['user', '普通用户'], ['admin', '管理员']], user.role || 'user');
  const statusOptions = adminOptions([['active', '正常'], ['disabled', '已禁用']], user.status || 'active');
  const planOptions = adminOptions([['free', '免费版（本地评测）'], ['pro', 'Pro 付费版（云端评测）']], user.plan || 'free');
  openAdminModal(
    adminModalHeader('编辑用户 · @' + user.username) +
    '<form class="admin-form" data-admin-submit="saveAdminUserEdit" data-admin-arg="' + esc(user.id) + '">' +
      '<div class="admin-form-grid">' +
        '<label class="form-row"><span>昵称</span>' +
          '<input id="adminEditDisplayName" type="text" maxlength="40" value="' + esc(user.displayName || '') + '" required /></label>' +
        '<label class="form-row"><span>邮箱</span>' +
          '<input id="adminEditEmail" type="email" maxlength="120" value="' + esc(user.email || '') + '" /></label>' +
        '<label class="form-row"><span>头像颜色（#RRGGBB）</span>' +
          '<input id="adminEditAvatar" type="text" maxlength="7" value="' + esc(user.avatarColor || '#2563eb') + '" pattern="#[0-9a-fA-F]{6}" /></label>' +
        '<label class="form-row"><span>目标等级</span>' +
          '<select id="adminEditLevel">' + levelOptions + '</select></label>' +
        '<label class="form-row"><span>每日 XP 目标（10–500）</span>' +
          '<input id="adminEditGoal" type="number" min="10" max="500" step="10" value="' + esc(user.dailyGoalXp ?? 50) + '" /></label>' +
        '<label class="form-row"><span>角色</span>' +
          '<select id="adminEditRole">' + roleOptions + '</select></label>' +
        '<label class="form-row"><span>账号状态</span>' +
          '<select id="adminEditStatus">' + statusOptions + '</select></label>' +
        '<label class="form-row"><span>套餐等级</span>' +
          '<select id="adminEditPlan">' + planOptions + '</select></label>' +
      '</div>' +
      '<p class="small muted">禁用账号会立即清除该用户的登录令牌；最后一个启用的管理员无法被降级或禁用。</p>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminUserEditSaveBtn">保存修改</button>' +
      '</div>' +
    '</form>'
  );
}

async function saveAdminUserEdit(userId) {
  const displayName = ($id('adminEditDisplayName').value || '').trim();
  const email = ($id('adminEditEmail').value || '').trim();
  const avatarColor = ($id('adminEditAvatar').value || '').trim();
  const targetLevel = $id('adminEditLevel').value;
  const dailyGoalXp = Number($id('adminEditGoal').value);
  const role = $id('adminEditRole').value;
  const status = $id('adminEditStatus').value;
  const plan = $id('adminEditPlan').value;
  if (!displayName) { toast('昵称不能为空', 'warn'); return; }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('邮箱格式不正确', 'warn'); return; }
  if (!/^#[0-9a-fA-F]{6}$/.test(avatarColor)) { toast('头像颜色必须是 #RRGGBB 格式', 'warn'); return; }
  if (!Number.isFinite(dailyGoalXp) || dailyGoalXp < 10 || dailyGoalXp > 500) {
    toast('每日 XP 目标需在 10–500 之间', 'warn');
    return;
  }
  const btn = $id('adminUserEditSaveBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/admin/users/' + encodeURIComponent(userId), {
      method: 'PUT',
      body: { displayName, email, avatarColor: avatarColor.toLowerCase(), targetLevel, dailyGoalXp, role, status, plan },
    });
    toast('已更新用户 @' + ((data.user && data.user.username) || ''), 'ok');
    closeAdminModal();
    await loadAdminUsersSection();
  } catch (err) {
    toast('保存失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

function openAdminResetPassword(userId) {
  const user = findAdminUser(userId);
  const label = user
    ? '@' + user.username + (user.displayName ? '（' + user.displayName + '）' : '')
    : userId;
  openAdminModal(
    adminModalHeader('重置用户密码') +
    '<form data-admin-submit="submitAdminResetPassword" data-admin-arg="' + esc(userId) + '">' +
      '<p class="small muted">为 <strong>' + esc(label) + '</strong> 设置新的临时密码。密码至少 8 位，重置后该用户所有设备会立即退出登录。</p>' +
      '<label class="form-row" for="adminResetNewPassword"><span>新密码</span>' +
        '<input id="adminResetNewPassword" type="password" autocomplete="new-password" minlength="8" required /></label>' +
      '<label class="form-row" for="adminResetConfirmPassword"><span>确认新密码</span>' +
        '<input id="adminResetConfirmPassword" type="password" autocomplete="new-password" minlength="8" required /></label>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminResetSubmitBtn">确认重置</button>' +
      '</div>' +
    '</form>'
  );
}

async function submitAdminResetPassword(userId) {
  const password = $id('adminResetNewPassword').value || '';
  const confirm = $id('adminResetConfirmPassword').value || '';
  if (password.length < 8) { toast('新密码至少 8 位', 'warn'); return; }
  if (password !== confirm) { toast('两次输入的新密码不一致', 'warn'); return; }
  const btn = $id('adminResetSubmitBtn');
  setLoading(btn, true);
  try {
    await api('/api/admin/users/' + encodeURIComponent(userId) + '/reset-password', {
      method: 'POST',
      body: { newPassword: password },
    });
    toast('密码已重置，该用户的旧登录状态已失效', 'ok');
    closeAdminModal();
  } catch (err) {
    toast('重置失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

async function toggleAdminUserStatus(userId, nextStatus) {
  const user = findAdminUser(userId);
  const name = user ? user.username : userId;
  if (nextStatus === 'disabled' && !(await lpConfirm(
    '确定要禁用用户「' + name + '」吗？禁用后该用户将无法登录，现有登录状态会立即失效。',
    { okText: '禁用用户' },
  ))) return;
  try {
    await api('/api/admin/users/' + encodeURIComponent(userId), {
      method: 'PUT',
      body: { status: nextStatus },
    });
    toast((nextStatus === 'disabled' ? '已禁用用户 ' : '已启用用户 ') + name, 'ok');
    await loadAdminUsersSection();
  } catch (err) {
    toast('操作失败：' + err.message, 'err');
  }
}

async function deleteUser(userId) {
  const user = findAdminUser(userId);
  const name = user ? user.username : userId;
  if (!(await lpConfirm('确定要删除用户「' + name + '」吗？该用户的训练记录与句库都会被清除，且无法恢复。', { okText: '删除用户' }))) return;
  try {
    await api('/api/admin/users/' + encodeURIComponent(userId), { method: 'DELETE' });
    toast('已删除用户 ' + name, 'ok');
    adminState.users.selected.delete(userId);
    await loadAdminUsersSection();
  } catch (err) {
    toast('删除失败：' + err.message, 'err');
  }
}

async function bulkAdminUserAction(action) {
  const st = adminState.users;
  const ids = Array.from(st.selected);
  if (!ids.length) { toast('请先选择用户', 'warn'); return; }
  const labels = { enable: '启用', disable: '禁用', delete: '删除' };
  const label = labels[action] || action;
  const confirmText = action === 'delete'
    ? '确定要删除选中的 ' + ids.length + ' 个用户吗？该操作不可恢复；当前登录账号与最后一个启用的管理员会被自动跳过。'
    : '确定要' + label + '选中的 ' + ids.length + ' 个用户吗？' +
      (action === 'disable' ? '禁用后这些用户将立即退出登录。' : '');
  if (!(await lpConfirm(confirmText, { okText: '批量' + label }))) return;
  try {
    const data = await api('/api/admin/users/bulk', {
      method: 'POST',
      body: { action, ids },
    });
    const skipped = Array.isArray(data.skipped) ? data.skipped : [];
    toast(
      data.message || ('已' + label + ' ' + (Number(data.changed) || 0) + ' 个用户'),
      skipped.length ? 'info' : 'ok',
    );
    st.selected.clear();
    await loadAdminUsersSection();
    if (data.changed === 0 && skipped.length) {
      console.warn('[admin] Bulk action skipped users:', skipped);
    }
  } catch (err) {
    toast('批量操作失败：' + err.message, 'err');
  }
}

function exportAdminUsersCsv(button) {
  const st = adminState.users;
  const params = new URLSearchParams({ q: st.q, role: st.role, status: st.status, plan: st.plan });
  downloadAdminFile('/api/admin/users/export?' + params.toString(), 'linguapulse-users.csv', button);
}
