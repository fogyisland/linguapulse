/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: picture-book pack import

   Administrators upload a ZIP pack (pack.json + illustrations) to add whole
   books to the library without redeploying. The console previews what would
   change (dry run) before anything is written to the database or the assets
   directory. The pack specification is downloadable from the same panel.
   Requires client_admin_core.js; concatenated into the portal bundle.
   ========================================================================== */

/* ---------- Admin: picture-book pack import ---------- */

const adminStoryPackState = {
  file: null,
  report: null,
  importing: false,
  overwrite: false,
};

/** Raw fetch with the admin bearer token (binary bodies / responses). */
async function adminStoryPackFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) throw new Error('登录令牌已失效，请重新登录');
  return res;
}

/** Triggers a browser download for a blob. */
function adminStoryPackDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Downloads the picture-book pack specification (markdown). */
async function downloadAdminStoryPackSpec() {
  try {
    const res = await adminStoryPackFetch('/api/admin/stories/pack-spec');
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || '下载失败');
    }
    adminStoryPackDownload(await res.blob(), 'picture-book-pack.md');
    toast('打包规范已下载', 'ok');
  } catch (err) {
    toast('下载失败：' + (err && err.message ? err.message : '请稍后重试'), 'err');
  }
}

/** Remembers the chosen ZIP file (validated by extension + size). */
function adminStoryPackSelected(element) {
  const input = element || $id('adminStoryPackFile');
  const file = input && input.files && input.files[0];
  if (!file) {
    adminStoryPackState.file = null;
    renderAdminStoryPackPanel();
    return;
  }
  if (!/\.zip$/i.test(file.name)) {
    adminStoryPackState.file = null;
    toast('请选择 .zip 压缩包', 'warn');
    return;
  }
  if (file.size > 96 * 1024 * 1024) {
    adminStoryPackState.file = null;
    toast('压缩包不能超过 96 MB', 'warn');
    return;
  }
  adminStoryPackState.file = file;
  adminStoryPackState.report = null;
  renderAdminStoryPackPanel();
}

/** Uploads the pack for a dry run and renders the preview report. */
async function previewAdminStoryPackImport() {
  const file = adminStoryPackState.file;
  if (!file) {
    toast('请先选择要上传的 ZIP 压缩包', 'warn');
    return;
  }
  const button = $id('adminStoryPackPreviewBtn');
  if (button) setLoading(button, true);
  try {
    const res = await adminStoryPackFetch('/api/admin/stories/import?dryRun=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/zip' },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '预检失败');
    adminStoryPackState.report = data;
    renderAdminStoryPackPanel();
    toast(
      '预检完成：' + data.books + ' 本 / ' + data.sentences + ' 句，新增 ' +
        (data.newBooks || []).length + ' 本',
      'ok',
    );
  } catch (err) {
    adminStoryPackState.report = null;
    renderAdminStoryPackPanel();
    toast('预检失败：' + (err && err.message ? err.message : '请稍后重试'), 'err');
  } finally {
    if (button) setLoading(button, false);
  }
}

/** Performs the real import using the pack that was previewed. */
async function applyAdminStoryPackImport() {
  const file = adminStoryPackState.file;
  if (!file) {
    toast('请先选择要上传的 ZIP 压缩包', 'warn');
    return;
  }
  const ok = await lpConfirm(
    '确认导入？将写入插图文件并新增绘本（同名绘本' +
      (adminStoryPackState.overwrite ? '会被覆盖' : '会被跳过') + '）。',
  );
  if (!ok) return;
  adminStoryPackState.importing = true;
  renderAdminStoryPackPanel();
  try {
    const url =
      '/api/admin/stories/import?dryRun=0' +
      (adminStoryPackState.overwrite ? '&overwrite=1' : '');
    const res = await adminStoryPackFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/zip' },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '导入失败');
    adminStoryPackState.report = data;
    adminStoryPackState.importing = false;
    adminStoryPackState.file = null;
    const input = $id('adminStoryPackFile');
    if (input) input.value = '';
    renderAdminStoryPackPanel();
    toast(
      '导入完成：新增 ' + data.imported.created.length + ' 本、覆盖 ' +
        data.imported.overwritten.length + ' 本、跳过 ' + data.imported.skipped.length + ' 本',
      'ok',
    );
  } catch (err) {
    adminStoryPackState.importing = false;
    renderAdminStoryPackPanel();
    toast('导入失败：' + (err && err.message ? err.message : '请稍后重试'), 'err');
  }
}

function adminStoryPackReportHtml(report) {
  if (!report) return '';
  const rows = [];
  for (const id of report.newBooks || []) rows.push({ id, status: '新增', tone: 'is-active' });
  for (const id of report.duplicateBooks || []) rows.push({ id, status: '同名（跳过）', tone: 'is-warn' });
  const warnings = (report.warnings || []).map((item) => '<li>' + esc(item) + '</li>').join('');
  const errors = (report.errors || []).map((item) => '<li>' + esc(item) + '</li>').join('');
  const table = rows.length
    ? '<div class="admin-table-wrap au-mt-8"><table class="admin-table"><thead><tr><th>绘本 ID</th><th>结果</th></tr></thead><tbody>' +
      rows.map((row) =>
        '<tr><td>' + esc(row.id) + '</td><td><span class="admin-status ' + row.tone + '">' +
        esc(row.status) + '</span></td></tr>',
      ).join('') +
      '</tbody></table></div>'
    : '';
  return (
    '<div class="admin-callout au-mt-10">' +
      '<div class="admin-kv-grid">' +
        '<div class="admin-kv"><div class="k">绘本</div><div class="v">' + esc(String(report.books)) + ' 本</div></div>' +
        '<div class="admin-kv"><div class="k">句子</div><div class="v">' + esc(String(report.sentences)) + ' 句</div></div>' +
        '<div class="admin-kv"><div class="k">插图</div><div class="v">' + esc(String(report.images)) + ' 张</div></div>' +
        '<div class="admin-kv"><div class="k">新增</div><div class="v">' + esc(String((report.newBooks || []).length)) + ' 本</div></div>' +
        '<div class="admin-kv"><div class="k">同名跳过</div><div class="v">' + esc(String((report.duplicateBooks || []).length)) + ' 本</div></div>' +
      '</div>' +
      (warnings ? '<h4 class="au-mt-10">警告（' + (report.warnings || []).length + '）</h4><ul class="small">' + warnings + '</ul>' : '') +
      (errors ? '<h4 class="au-mt-10">错误（' + (report.errors || []).length + '）</h4><ul class="small">' + errors + '</ul>' : '') +
      table +
    '</div>'
  );
}

/** Renders the picture-book import panel (content section). */
function renderAdminStoryPackPanel() {
  const box = $id('adminStoryPackPanel');
  if (!box) return;
  const st = adminStoryPackState;
  const fileName = st.file ? st.file.name : '';
  const fileSize = st.file ? Math.round(st.file.size / 1024) + ' KB' : '';
  box.innerHTML =
    '<h4 class="admin-sub-title">绘本导入包（ZIP）</h4>' +
    '<p class="small muted au-note">上传包含 <code>pack.json</code> 与插图的 ZIP 压缩包即可批量新增绘本，无需重新部署。先「预检」查看将要新增 / 跳过的内容，确认后再正式导入；同名绘本默认跳过。</p>' +
    '<div class="row au-gap-8 au-mb-8">' +
      '<input id="adminStoryPackFile" type="file" accept=".zip,application/zip" class="admin-file-input" data-lp-change="adminStoryPackSelected" aria-label="选择绘本导入包" />' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="downloadAdminStoryPackSpec">下载打包规范</button>' +
    '</div>' +
    (fileName
      ? '<div class="small muted">已选择：' + esc(fileName) + '（' + esc(fileSize) + '）</div>'
      : '<div class="small muted">尚未选择压缩包</div>') +
    '<div class="row au-gap-8 au-mt-8">' +
      '<button type="button" class="btn-outline btn-sm" id="adminStoryPackPreviewBtn" data-admin-action="previewAdminStoryPackImport"' +
        (st.file ? '' : ' disabled') + '>预检</button>' +
      '<button type="button" class="btn-primary btn-sm" id="adminStoryPackApplyBtn" data-admin-action="applyAdminStoryPackImport"' +
        (st.file && st.report && !st.importing ? '' : ' disabled') + '>' +
        (st.importing ? '导入中…' : '正式导入') + '</button>' +
      '<label class="row au-gap-6"><input id="adminStoryPackOverwrite" type="checkbox"' +
        (st.overwrite ? ' checked' : '') + ' data-lp-change="adminStoryPackOverwriteChanged" />' +
        '<span class="small">覆盖同名绘本</span></label>' +
    '</div>' +
    adminStoryPackReportHtml(st.report);
}

/** Toggles the "overwrite existing books" option. */
function adminStoryPackOverwriteChanged(element) {
  adminStoryPackState.overwrite = Boolean(element && element.checked);
  renderAdminStoryPackPanel();
}

function adminDispatchStoryPackAction(action) {
  if (action === 'previewAdminStoryPackImport') { previewAdminStoryPackImport(); return true; }
  if (action === 'applyAdminStoryPackImport') { applyAdminStoryPackImport(); return true; }
  if (action === 'downloadAdminStoryPackSpec') { downloadAdminStoryPackSpec(); return true; }
  return false;
}
