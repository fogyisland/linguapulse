/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: word-list extensions
   Extend the shipped word lists without redeploying: bulk-import phrases /
   translations / examples into an existing list, edit one entry, or create an
   admin-owned list. Every write is de-duplicated against the word that already
   exists in the target list, so nothing is ever duplicated.
   Endpoints: /api/admin/wordlists[/:id[/entries[/:word]][/lookup]].
   Requires client_admin_core.js; concatenated into the portal bundle.
   ========================================================================== */

/* ---------- Admin: word-list extensions ---------- */

const ADMIN_WORDLIST_IMPORT_HINT =
  '每行一条，用 | 分隔字段：单词 | 词性. 释义；词性. 释义 | 词组=释义；词组=释义 | 英文例句=中文<br />' +
  '例：<code>abacus | n. 算盘 | abacus beads=算盘珠 | He used an abacus to count.</code><br />' +
  '已存在的单词会与原词条合并（释义 / 词组 / 例句按内容去重），不会产生重复词条；也可以直接粘贴 JSON 数组。';

function adminWordlistStatusBadge(status) {
  const map = {
    created: ['is-active', '新增'],
    merged: ['is-info', '合并'],
    skipped: ['is-warn', '跳过'],
  };
  const [cls, label] = map[status] || ['', status];
  return '<span class="admin-status ' + cls + '">' + esc(label) + '</span>';
}

async function loadAdminWordlistsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.wordlists;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载词表扩展…');
  try {
    const [overview, entries] = await Promise.all([
      api('/api/admin/wordlists', { signal: controller ? controller.signal : undefined }),
      api(
        '/api/admin/wordlists/' +
          encodeURIComponent(st.listId) +
          '/entries?q=' +
          encodeURIComponent(st.q) +
          '&page=' +
          st.page +
          '&pageSize=' +
          st.pageSize,
        { signal: controller ? controller.signal : undefined },
      ),
    ]);
    if (requestId !== st.requestId) return;
    st.lists = Array.isArray(overview.lists) ? overview.lists : [];
    st.items = Array.isArray(entries.items) ? entries.items : [];
    st.total = Number(entries.total) || 0;
    renderAdminWordlistsSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载词表扩展失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function adminWordlistOptionsHtml(selected) {
  return adminState.wordlists.lists
    .map(function (item) {
      return (
        '<option value="' + esc(item.id) + '"' + (item.id === selected ? ' selected' : '') + '>' +
        esc(item.title) + (item.bundled ? '' : '（自建）') + ' · ' + esc(String(item.total)) + ' 词' +
        '</option>'
      );
    })
    .join('');
}

function adminWordlistReportHtml(report) {
  if (!report) return '';
  const rows = (report.items || [])
    .map(function (item) {
      const added = item.added
        ? '释义 +' + item.added.translations + ' · 词组 +' + item.added.phrases + ' · 例句 +' + item.added.examples
        : esc(item.reason || '');
      return (
        '<tr>' +
        '<td class="au-nowrap small muted">第 ' + esc(String(item.line || '—')) + ' 行</td>' +
        '<td><strong>' + esc(item.word) + '</strong></td>' +
        '<td>' + adminWordlistStatusBadge(item.status) + '</td>' +
        '<td class="small">' + esc(added) + '</td>' +
        '<td class="small muted">' +
          esc((item.existingIn || []).join('、') || '—') +
        '</td>' +
        '</tr>'
      );
    })
    .join('');
  const errors = (report.errors || [])
    .map(function (item) {
      return '<li>第 ' + esc(String(item.line)) + ' 行：' + esc(item.message) + '</li>';
    })
    .join('');
  return (
    '<div class="admin-callout">' +
      '<strong>导入结果：</strong>共 ' + esc(String(report.received)) + ' 条 → ' +
      '新增 ' + esc(String(report.created)) + ' 词 · 合并 ' + esc(String(report.merged)) + ' 词 · ' +
      '跳过 ' + esc(String(report.skipped)) + ' 条' +
      (errors ? '<ul class="small">' + errors + '</ul>' : '') +
      (rows
        ? '<div class="admin-table-wrap au-mt-8"><table class="admin-table">' +
          '<thead><tr><th>行</th><th>单词</th><th>结果</th><th>变化</th><th>其他词表已收录</th></tr></thead>' +
          '<tbody>' + rows + '</tbody></table></div>'
        : '') +
    '</div>'
  );
}

function adminWordlistEntryRowHtml(item) {
  const payload = item.payload || {};
  const translations = Array.isArray(payload.translations) ? payload.translations : [];
  const phrases = Array.isArray(payload.phrases) ? payload.phrases : [];
  const examples = Array.isArray(payload.examples) ? payload.examples : [];
  return (
    '<tr>' +
    '<td><strong>' + esc(item.word) + '</strong></td>' +
    '<td class="small">' + esc(String(translations.length)) + '</td>' +
    '<td class="small">' + esc(String(phrases.length)) + '</td>' +
    '<td class="small">' + esc(String(examples.length)) + '</td>' +
    '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.updatedAt)) + '</td>' +
    '<td class="small muted au-nowrap">' + esc(item.updatedBy || '—') + '</td>' +
    '<td><div class="admin-actions">' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminWordlistEntry" data-admin-arg="' + esc(item.word) + '">查看 / 编辑</button>' +
      '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteAdminWordlistEntry" data-admin-arg="' + esc(item.word) + '">移除扩展</button>' +
    '</div></td>' +
    '</tr>'
  );
}

function renderAdminWordlistsSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.wordlists;
  const current = st.lists.find(function (item) { return item.id === st.listId; }) || null;
  const totalPages = Math.max(1, Math.ceil(st.total / st.pageSize));

  const entriesHtml = st.items.length
    ? '<div class="admin-table-wrap"><table class="admin-table">' +
      '<thead><tr><th>单词</th><th>释义</th><th>词组</th><th>例句</th><th>更新时间</th><th>操作人</th><th>操作</th></tr></thead>' +
      '<tbody>' + st.items.map(adminWordlistEntryRowHtml).join('') + '</tbody>' +
      '</table></div>' +
      (totalPages > 1
        ? adminPagerHtml(
            {
              total: st.total,
              items: st.items,
              offset: (st.page - 1) * st.pageSize,
              limit: st.pageSize,
            },
            'adminWordlistsPage',
          )
        : '')
    : '<div class="empty-state">该词表还没有后台扩展。可以在上方粘贴内容导入，或在「查看 / 编辑」里给已有单词补词组。</div>';

  const customLists = st.lists.filter(function (item) { return !item.bundled; });
  const customHtml = customLists.length
    ? '<div class="admin-table-wrap"><table class="admin-table">' +
      '<thead><tr><th>词表</th><th>学段标识</th><th>词条数</th><th>更新时间</th><th>操作</th></tr></thead>' +
      '<tbody>' +
      customLists
        .map(function (item) {
          return (
            '<tr>' +
            '<td><strong>' + esc(item.title) + '</strong><div class="small muted">' + esc(item.id) + '</div></td>' +
            '<td class="small">' + esc(item.stage) + '</td>' +
            '<td class="small">' + esc(String(item.total)) + '</td>' +
            '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.updatedAt)) + '</td>' +
            '<td><div class="admin-actions">' +
              '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminCustomListEditor" data-admin-arg="' + esc(item.id) + '">编辑</button>' +
              '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteAdminCustomList" data-admin-arg="' + esc(item.id) + '">删除</button>' +
            '</div></td>' +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div>'
    : '<div class="empty-state">还没有自建词表。点击「＋ 新建词表」可以创建一册完全由后台维护的词表（会出现在词表页与速记筛选里）。</div>';

  box.innerHTML =
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">词表与词组扩展</h3>' +
      '<p class="small muted au-note-sm">扩展保存在数据库，读取时与内置词表合并去重，<strong>无需重新部署</strong>。对已存在的单词只会合并补充（释义 / 词组 / 例句按内容去重，音标只补空），不会产生重复词条。</p>' +
      '<div class="admin-toolbar">' +
        '<label class="row au-gap-6"><span class="small">目标词表</span>' +
          '<select id="adminWordlistSelect" data-admin-change="changeAdminWordlist">' +
            adminWordlistOptionsHtml(st.listId) +
          '</select>' +
        '</label>' +
        '<span class="small muted au-count">' +
          (current
            ? '当前「' + esc(current.title) + '」共 ' + esc(String(current.total)) + ' 词 · 已有 ' + esc(String(current.overrides || 0)) + ' 条扩展'
            : '') +
        '</span>' +
        '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminCustomListEditor">＋ 新建词表</button>' +
      '</div>' +
      '<label class="form-row" for="adminWordlistImport"><span>批量导入（粘贴内容）</span>' +
        '<textarea id="adminWordlistImport" rows="6" placeholder="单词 | 词性. 释义 | 词组=释义 | 英文例句=中文"></textarea></label>' +
      '<p class="small muted">' + ADMIN_WORDLIST_IMPORT_HINT + '</p>' +
      '<div class="row au-gap-8">' +
        '<label class="row au-gap-6"><input id="adminWordlistDedupeAcross" type="checkbox" /> ' +
          '<span class="small">其他词表已收录的单词直接跳过（默认仍然导入并提示）</span></label>' +
        '<button type="button" class="btn-primary btn-sm" id="adminWordlistImportBtn" data-admin-action="applyAdminWordlistImport">导入并去重</button>' +
      '</div>' +
      adminWordlistReportHtml(st.report) +
    '</div>' +
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">已扩展的词条</h3>' +
      '<div class="admin-toolbar">' +
        '<div class="search-box">' + ADMIN_SEARCH_ICON +
          '<input id="adminWordlistSearch" type="search" placeholder="搜索单词…" value="' + esc(st.q) + '" data-admin-enter="searchAdminWordlistEntries" />' +
        '</div>' +
        '<button type="button" class="btn-outline btn-sm" data-admin-action="searchAdminWordlistEntries">搜索</button>' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminWordlistSearch">重置</button>' +
        '<span class="small muted au-count">共 ' + esc(String(st.total)) + ' 条扩展</span>' +
      '</div>' +
      entriesHtml +
    '</div>' +
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">自建词表</h3>' +
      customHtml +
    '</div>';
}

function changeAdminWordlist() {
  const select = $id('adminWordlistSelect');
  const st = adminState.wordlists;
  st.listId = select ? String(select.value || '') : st.listId;
  st.page = 1;
  st.q = '';
  st.report = null;
  loadAdminWordlistsSection();
}

function searchAdminWordlistEntries() {
  const input = $id('adminWordlistSearch');
  const st = adminState.wordlists;
  st.q = input ? String(input.value || '').trim() : '';
  st.page = 1;
  loadAdminWordlistsSection();
}

function resetAdminWordlistSearch() {
  adminState.wordlists.q = '';
  adminState.wordlists.page = 1;
  loadAdminWordlistsSection();
}

function adminWordlistsPage(delta) {
  const st = adminState.wordlists;
  const totalPages = Math.max(1, Math.ceil(st.total / st.pageSize));
  const next = Math.min(totalPages, Math.max(1, st.page + (Number(delta) || 0)));
  if (next === st.page) return;
  st.page = next;
  loadAdminWordlistsSection();
}

async function applyAdminWordlistImport() {
  const st = adminState.wordlists;
  const textarea = $id('adminWordlistImport');
  const text = textarea ? String(textarea.value || '').trim() : '';
  if (!text) {
    toast('请先粘贴要导入的内容', 'warn');
    return;
  }
  const dedupe = $id('adminWordlistDedupeAcross');
  const button = $id('adminWordlistImportBtn');
  if (button) setLoading(button, true);
  try {
    const data = await api('/api/admin/wordlists/' + encodeURIComponent(st.listId) + '/entries', {
      method: 'POST',
      body: { text, dedupeAcrossLists: Boolean(dedupe && dedupe.checked) },
    });
    st.report = data;
    if (textarea) textarea.value = '';
    toast(
      '导入完成：新增 ' + data.created + ' 词、合并 ' + data.merged + ' 词、跳过 ' + data.skipped + ' 条',
      data.created || data.merged ? 'ok' : 'warn',
    );
    st.page = 1;
    loadAdminWordlistsSection();
  } catch (err) {
    toast('导入失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  } finally {
    if (button) setLoading(button, false);
  }
}

async function openAdminWordlistEntry(word) {
  const st = adminState.wordlists;
  const target = String(word || '').trim();
  if (!target) return;
  try {
    const data = await api(
      '/api/admin/wordlists/' + encodeURIComponent(st.listId) + '/lookup?word=' + encodeURIComponent(target),
    );
    const entry = data.entry;
    const phrases = entry && Array.isArray(entry.phrases) ? entry.phrases : [];
    const existing = phrases
      .map(function (item) { return '<li><strong>' + esc(item.phrase) + '</strong> — ' + esc(item.mean) + '</li>'; })
      .join('');
    const others = (data.existingIn || []).filter(function (id) { return id !== st.listId; });
    openAdminModal(
      adminModalHeader('扩展词条：' + target) +
      '<div class="small muted au-mb-8">目标词表：' + esc(st.listId) +
        (others.length ? ' · 其他词表已收录：' + esc(others.join('、')) : '') + '</div>' +
      (entry
        ? '<div class="admin-callout"><strong>当前词条</strong>' +
          '<div class="small">' + esc((entry.translations || []).map(function (t) { return (t.pos ? t.pos + ' ' : '') + t.mean; }).join('；') || '暂无释义') + '</div>' +
          (existing ? '<ul class="small au-mt-6">' + existing + '</ul>' : '<div class="small muted au-mt-6">暂无词组</div>') +
          '</div>'
        : '<div class="admin-callout">该词表里还没有这个单词，保存后会作为新词条加入。</div>') +
      '<form class="admin-form" data-admin-submit="saveAdminWordlistEntry" data-admin-arg="' + esc(target) + '">' +
        '<label class="form-row" for="adminWordlistPhrases"><span>补充词组（每行一条：词组=释义）</span>' +
          '<textarea id="adminWordlistPhrases" rows="4" placeholder="abacus beads=算盘珠"></textarea></label>' +
        '<label class="form-row" for="adminWordlistTranslations"><span>补充释义（每行一条：词性. 释义）</span>' +
          '<textarea id="adminWordlistTranslations" rows="3" placeholder="n. 算盘"></textarea></label>' +
        '<label class="form-row" for="adminWordlistExamples"><span>补充例句（每行一条：英文=中文）</span>' +
          '<textarea id="adminWordlistExamples" rows="3" placeholder="He used an abacus to count.=他用算盘计数。"></textarea></label>' +
        '<div class="row au-end au-mt-10">' +
          '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
          '<button type="submit" class="btn-primary btn-sm" id="adminWordlistEntrySaveBtn">保存并去重合并</button>' +
        '</div>' +
      '</form>',
    );
  } catch (err) {
    toast('读取词条失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  }
}

function adminWordlistLines(id) {
  const el = $id(id);
  if (!el) return [];
  return String(el.value || '')
    .split(/\r?\n/)
    .map(function (line) { return line.trim(); })
    .filter(Boolean);
}

async function saveAdminWordlistEntry(word) {
  const st = adminState.wordlists;
  const phrases = adminWordlistLines('adminWordlistPhrases').map(function (line) {
    const match = /^(.+?)\s*[=:：]\s*(.+)$/.exec(line);
    return match ? { phrase: match[1].trim(), mean: match[2].trim() } : { phrase: line, mean: '' };
  });
  const translations = adminWordlistLines('adminWordlistTranslations').map(function (line) {
    const match = /^([a-z]{1,12}\.)\s*(.+)$/i.exec(line);
    return match ? { pos: match[1], mean: match[2].trim() } : { pos: '', mean: line };
  });
  const examples = adminWordlistLines('adminWordlistExamples').map(function (line) {
    const match = /^(.+?)\s*[=：]\s*(.*)$/.exec(line);
    return match ? { en: match[1].trim(), zh: match[2].trim() } : { en: line, zh: '' };
  });

  if (!phrases.length && !translations.length && !examples.length) {
    toast('请至少填写词组、释义或例句中的一项', 'warn');
    return;
  }

  const button = $id('adminWordlistEntrySaveBtn');
  if (button) setLoading(button, true);
  try {
    const data = await api(
      '/api/admin/wordlists/' + encodeURIComponent(st.listId) + '/entries/' + encodeURIComponent(word),
      { method: 'PUT', body: { entry: { phrases, translations, examples } } },
    );
    closeAdminModal();
    toast(
      '已保存：释义 +' + data.added.translations + ' · 词组 +' + data.added.phrases + ' · 例句 +' + data.added.examples,
      'ok',
    );
    loadAdminWordlistsSection();
  } catch (err) {
    toast('保存失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  } finally {
    if (button) setLoading(button, false);
  }
}

async function deleteAdminWordlistEntry(word) {
  const st = adminState.wordlists;
  const target = String(word || '').trim();
  if (!target) return;
  const ok = await lpConfirm('移除「' + target + '」的后台扩展？该词条会恢复为内置内容。');
  if (!ok) return;
  try {
    await api(
      '/api/admin/wordlists/' + encodeURIComponent(st.listId) + '/entries/' + encodeURIComponent(target),
      { method: 'DELETE' },
    );
    toast('已移除扩展', 'ok');
    loadAdminWordlistsSection();
  } catch (err) {
    toast('移除失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  }
}

function openAdminCustomListEditor(id) {
  const st = adminState.wordlists;
  const item = id ? st.lists.find(function (entry) { return entry.id === id; }) : null;
  if (id && !item) {
    toast('未找到该词表，请刷新后重试', 'warn');
    return;
  }
  const editing = Boolean(item);
  const value = item || { id: '', title: '', subtitle: '', stage: '', stageLabel: '', targetWords: 0 };
  openAdminModal(
    adminModalHeader(editing ? '编辑自建词表' : '新建自建词表') +
    '<form class="admin-form" data-admin-submit="saveAdminCustomList" data-admin-arg="' + esc(editing ? value.id : '') + '">' +
      '<label class="form-row" for="adminCustomListId"><span>词表 id（小写字母 / 数字 / 连字符）</span>' +
        '<input id="adminCustomListId" type="text" maxlength="64" required value="' + esc(value.id) + '"' +
          (editing ? ' readonly' : '') + ' placeholder="my-phrases" /></label>' +
      '<label class="form-row" for="adminCustomListTitle"><span>词表名称</span>' +
        '<input id="adminCustomListTitle" type="text" maxlength="120" required value="' + esc(value.title) + '" placeholder="我的词组" /></label>' +
      '<label class="form-row" for="adminCustomListSubtitle"><span>简介（可选）</span>' +
        '<input id="adminCustomListSubtitle" type="text" maxlength="400" value="' + esc(value.subtitle || '') + '" /></label>' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminCustomListStage"><span>学段标识（速记筛选用）</span>' +
          '<input id="adminCustomListStage" type="text" maxlength="64" value="' + esc(value.stage || '') + '" placeholder="myphrases" /></label>' +
        '<label class="form-row" for="adminCustomListStageLabel"><span>学段名称</span>' +
          '<input id="adminCustomListStageLabel" type="text" maxlength="40" value="' + esc(value.stageLabel || '') + '" placeholder="我的词组" /></label>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminCustomListSaveBtn">' + (editing ? '保存修改' : '创建词表') + '</button>' +
      '</div>' +
    '</form>',
  );
}

async function saveAdminCustomList(id) {
  const editing = Boolean(id);
  const body = {
    id: editing ? id : String(($id('adminCustomListId') || {}).value || '').trim(),
    title: String(($id('adminCustomListTitle') || {}).value || '').trim(),
    subtitle: String(($id('adminCustomListSubtitle') || {}).value || '').trim(),
    stage: String(($id('adminCustomListStage') || {}).value || '').trim(),
    stageLabel: String(($id('adminCustomListStageLabel') || {}).value || '').trim(),
  };
  if (!body.stage) body.stage = body.id;
  const button = $id('adminCustomListSaveBtn');
  if (button) setLoading(button, true);
  try {
    await api('/api/admin/wordlists' + (editing ? '/' + encodeURIComponent(id) : ''), {
      method: editing ? 'PUT' : 'POST',
      body,
    });
    closeAdminModal();
    toast(editing ? '词表已更新' : '词表已创建', 'ok');
    adminState.wordlists.listId = body.id;
    loadAdminWordlistsSection();
  } catch (err) {
    toast('保存失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  } finally {
    if (button) setLoading(button, false);
  }
}

async function deleteAdminCustomList(id) {
  const target = String(id || '').trim();
  if (!target) return;
  const ok = await lpConfirm('删除自建词表「' + target + '」及其全部词条？该操作不可撤销。');
  if (!ok) return;
  try {
    await api('/api/admin/wordlists/' + encodeURIComponent(target), { method: 'DELETE' });
    toast('词表已删除', 'ok');
    const st = adminState.wordlists;
    if (st.listId === target) st.listId = 'gre-core';
    st.page = 1;
    loadAdminWordlistsSection();
  } catch (err) {
    toast('删除失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  }
}

function adminDispatchWordlistsAction(action, arg) {
  if (action === 'applyAdminWordlistImport') { applyAdminWordlistImport(); return true; }
  if (action === 'searchAdminWordlistEntries') { searchAdminWordlistEntries(); return true; }
  if (action === 'resetAdminWordlistSearch') { resetAdminWordlistSearch(); return true; }
  if (action === 'adminWordlistsPage') { adminWordlistsPage(Number(arg) || 0); return true; }
  if (action === 'openAdminWordlistEntry') { openAdminWordlistEntry(arg); return true; }
  if (action === 'saveAdminWordlistEntry') { saveAdminWordlistEntry(arg); return true; }
  if (action === 'deleteAdminWordlistEntry') { deleteAdminWordlistEntry(arg); return true; }
  if (action === 'openAdminCustomListEditor') { openAdminCustomListEditor(arg || ''); return true; }
  if (action === 'saveAdminCustomList') { saveAdminCustomList(arg || ''); return true; }
  if (action === 'deleteAdminCustomList') { deleteAdminCustomList(arg); return true; }
  if (action === 'changeAdminWordlist') { changeAdminWordlist(); return true; }
  return false;
}
