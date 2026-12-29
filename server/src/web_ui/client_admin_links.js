/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: friend links
   CRUD for the site-wide friend links shown on the portal sidebar (hero
   right column and the curriculum page side panel). Data lives in
   siteSettings.friendLinks; endpoints: GET/POST /api/admin/friend-links and
   PUT/DELETE /api/admin/friend-links/:id.
   Requires client_admin_core.js; concatenated into the portal bundle.
   ========================================================================== */

/* ---------- Admin: friend links ---------- */

function adminFriendLinkStatusBadge(enabled) {
  return '<span class="admin-status ' + (enabled ? 'is-active' : 'is-warn') + '">' +
    esc(enabled ? '展示中' : '已停用') + '</span>';
}

async function loadAdminLinksSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.links;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载友情链接…');
  try {
    const data = await api('/api/admin/friend-links', {
      signal: controller ? controller.signal : undefined,
    });
    if (requestId !== st.requestId) return;
    st.items = Array.isArray(data.items) ? data.items : [];
    renderAdminLinksSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载友情链接失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminFriendLinkRowHtml(item) {
  const id = esc(item.id);
  return '<tr>' +
    '<td><div class="admin-story-title">' + esc(item.name || '') + '</div>' +
      '<div class="small muted">' + esc(item.description || '') + '</div></td>' +
    '<td class="au-nowrap"><a href="' + esc(item.url || '') + '" target="_blank" rel="noopener noreferrer" class="small">' + esc(item.url || '') + '</a></td>' +
    '<td class="small muted au-nowrap">' + esc(String(item.sortOrder ?? 100)) + '</td>' +
    '<td>' + adminFriendLinkStatusBadge(item.enabled) + '</td>' +
    '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.updatedAt)) + '</td>' +
    '<td><div class="admin-actions">' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminFriendLinkEditor" data-admin-arg="' + id + '">编辑</button>' +
      (item.enabled
        ? '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminFriendLinkEnabled" data-admin-arg="' + id + '" data-admin-arg2="false">停用</button>'
        : '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminFriendLinkEnabled" data-admin-arg="' + id + '" data-admin-arg2="true">启用</button>') +
      '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteAdminFriendLink" data-admin-arg="' + id + '">删除</button>' +
    '</div></td>' +
  '</tr>';
}

function renderAdminLinksSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.links;
  let bodyHtml;
  if (!st.items.length) {
    bodyHtml = '<div class="empty-state">还没有友情链接，点击「新建友情链接」添加第一条；保存并启用后会展示在门户首页右侧与课程库页边栏。</div>';
  } else {
    bodyHtml = '<div class="admin-table-wrap"><table class="admin-table">' +
      '<thead><tr><th>链接</th><th>地址</th><th>排序</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>' +
      '<tbody>' + st.items.map(adminFriendLinkRowHtml).join('') + '</tbody>' +
    '</table></div>';
  }
  box.innerHTML = '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">友情链接</h3>' +
    '<p class="small muted au-note-sm">友情链接按排序值从小到大展示在门户首页右侧与课程库页边栏；停用的链接不会出现在前台。地址仅支持 http/https。</p>' +
    '<div class="admin-toolbar">' +
      '<span class="small muted au-count">共 ' + st.items.length + ' 条链接（上限 50 条）</span>' +
      '<button type="button" class="btn-primary btn-sm" id="adminFriendLinkNewBtn" data-admin-action="openAdminFriendLinkEditor">＋ 新建友情链接</button>' +
    '</div>' +
    bodyHtml + '</div>';
}

function findAdminFriendLink(id) {
  return adminState.links.items.find(function (item) { return item.id === id; }) || null;
}

function openAdminFriendLinkEditor(id) {
  let item = id ? findAdminFriendLink(id) : null;
  if (id && !item) {
    toast('未找到该友情链接，请刷新后重试', 'warn');
    return;
  }
  const editing = Boolean(item);
  const value = item || { name: '', url: '', description: '', sortOrder: 100, enabled: true };
  const idArg = editing ? esc(item.id) : '';
  openAdminModal(
    adminModalHeader(editing ? '编辑友情链接' : '新建友情链接') +
    '<form class="admin-form" data-admin-submit="saveAdminFriendLink" data-admin-arg="' + idArg + '">' +
      '<label class="form-row" for="adminFriendLinkName"><span>链接名称（1–40 字）</span>' +
        '<input id="adminFriendLinkName" type="text" maxlength="40" required value="' + esc(value.name || '') + '" placeholder="例如：Flutter 中文社区" /></label>' +
      '<label class="form-row" for="adminFriendLinkUrl"><span>链接地址（http/https）</span>' +
        '<input id="adminFriendLinkUrl" type="url" maxlength="500" required value="' + esc(value.url || '') + '" placeholder="https://example.com" /></label>' +
      '<label class="form-row" for="adminFriendLinkDescription"><span>描述（可选，最多 120 字）</span>' +
        '<input id="adminFriendLinkDescription" type="text" maxlength="120" value="' + esc(value.description || '') + '" placeholder="一句话介绍该站点" /></label>' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminFriendLinkSortOrder"><span>排序值（0–9999，越小越靠前）</span>' +
          '<input id="adminFriendLinkSortOrder" type="number" min="0" max="9999" step="1" value="' + esc(String(value.sortOrder ?? 100)) + '" /></label>' +
        '<div class="form-row au-actions-lg">' +
          '<label class="row au-gap-6"><input id="adminFriendLinkEnabled" type="checkbox"' + (value.enabled ? ' checked' : '') + ' /> <span>启用（前台展示）</span></label>' +
        '</div>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminFriendLinkSaveBtn">' + (editing ? '保存修改' : '创建链接') + '</button>' +
      '</div>' +
    '</form>'
  );
}

async function saveAdminFriendLink(id) {
  const name = ($id('adminFriendLinkName').value || '').trim();
  const url = ($id('adminFriendLinkUrl').value || '').trim();
  const description = ($id('adminFriendLinkDescription').value || '').trim();
  const sortOrder = Math.trunc(Number($id('adminFriendLinkSortOrder').value));
  const enabled = Boolean($id('adminFriendLinkEnabled').checked);
  if (!name) { toast('链接名称不能为空', 'warn'); return; }
  if (!url) { toast('链接地址不能为空', 'warn'); return; }
  if (!Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
    toast('排序值必须是 0–9999 的整数', 'warn');
    return;
  }
  const btn = $id('adminFriendLinkSaveBtn');
  setLoading(btn, true);
  try {
    const payload = { name, url, description, sortOrder, enabled };
    if (id) {
      await api('/api/admin/friend-links/' + encodeURIComponent(id), { method: 'PUT', body: payload });
      toast('友情链接已更新', 'ok');
    } else {
      await api('/api/admin/friend-links', { method: 'POST', body: payload });
      toast(enabled ? '友情链接已创建并展示' : '友情链接已创建（停用中）', 'ok');
    }
    closeAdminModal();
    await loadAdminLinksSection();
    loadFriendLinks();
  } catch (err) {
    toast('保存友情链接失败：' + err.message, 'err');
    setLoading(btn, false);
  }
}

async function toggleAdminFriendLinkEnabled(id, nextEnabled) {
  const item = findAdminFriendLink(id);
  const name = item ? item.name : id;
  if (!nextEnabled && !(await lpConfirm('确定要停用友情链接「' + name + '」吗？停用后前台不再展示。', { okText: '停用' }))) {
    return;
  }
  try {
    await api('/api/admin/friend-links/' + encodeURIComponent(id), {
      method: 'PUT',
      body: { enabled: Boolean(nextEnabled) },
    });
    toast(nextEnabled ? '友情链接已启用' : '友情链接已停用', 'ok');
    await loadAdminLinksSection();
    loadFriendLinks();
  } catch (err) {
    toast('操作失败：' + err.message, 'err');
  }
}

async function deleteAdminFriendLink(id) {
  const item = findAdminFriendLink(id);
  const name = item ? item.name : id;
  if (!(await lpConfirm('确定要删除友情链接「' + name + '」吗？删除后无法恢复。', { okText: '删除链接' }))) return;
  try {
    await api('/api/admin/friend-links/' + encodeURIComponent(id), { method: 'DELETE' });
    toast('友情链接已删除', 'ok');
    await loadAdminLinksSection();
    loadFriendLinks();
  } catch (err) {
    toast('删除失败：' + err.message, 'err');
  }
}
