/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: client releases
   Upload Android phone / Android tablet / Windows installers as raw streams
   (with progress + SHA-256 computed server-side), edit release metadata,
   publish/unpublish entries and delete stale packages.
   ========================================================================== */

let adminReleaseUploading = false;

const ADMIN_RELEASE_PLATFORM_FALLBACK = [
  { id: 'android-phone', label: 'Android 手机', hint: 'Android 手机端 APK（arm64-v8a）' },
  { id: 'android-pad', label: 'Android 平板', hint: 'Android 平板端 APK（横屏/大屏布局）' },
  { id: 'windows', label: 'Windows 客户端', hint: 'Windows 桌面端程序或压缩包' },
];
const ADMIN_RELEASE_FILENAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const ADMIN_RELEASE_EXTENSIONS = ['.apk', '.exe', '.msi', '.zip'];

/** Returns platform entries for forms, falling back to built-in labels. */
function adminReleasePlatforms() {
  const list = adminState.releases.platforms;
  return Array.isArray(list) && list.length ? list : ADMIN_RELEASE_PLATFORM_FALLBACK;
}

/** Resolves a platform display label for labels/hints. */
function adminReleasePlatformLabel(platformId) {
  const found = adminReleasePlatforms().find(function (entry) { return entry.id === platformId; });
  return found ? found.label : platformId;
}

/** Renders the platform hint text rendered under the upload form select. */
function adminReleasePlatformHintsHtml() {
  const hints = adminReleasePlatforms().map(function (entry) {
    return '<span><strong>' + esc(entry.label) + '</strong>：' + esc(entry.hint || '') + '</span>';
  });
  return '<div class="admin-release-hints small muted">' + hints.join('') + '</div>';
}

/** Renders the upload form with native file picker and progress elements. */
function adminReleaseUploadPanelHtml(st) {
  const platforms = adminReleasePlatforms();
  const maxMb = Math.floor((Number(st.limits && st.limits.maxBytes) || 200 * 1024 * 1024) / (1024 * 1024));
  return '<div class="card admin-panel">' +
    '<h3 class="admin-panel-title">上传客户端安装包</h3>' +
    '<p class="small muted au-note">安装包以流式上传写入服务器，单文件最大 ' + esc(String(maxMb)) + ' MB；上传过程中自动计算 SHA-256 并在完成后原子落盘。上传接口只接受 .apk（手机/平板）以及 .exe / .msi / .zip（Windows）。</p>' +
    '<form class="admin-form" id="adminReleaseUploadForm" data-admin-submit="uploadAdminRelease">' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminReleasePlatform"><span>目标平台</span>' +
          '<select id="adminReleasePlatform">' +
            adminOptions(platforms.map(function (entry) { return [entry.id, entry.label]; }), platforms[0].id) +
          '</select></label>' +
        '<label class="form-row" for="adminReleaseVersion"><span>版本号（如 0.2.0）</span>' +
          '<input id="adminReleaseVersion" type="text" maxlength="40" placeholder="0.2.0" required /></label>' +
        '<label class="form-row" for="adminReleaseFilename"><span>下载文件名（仅字母/数字/._-）</span>' +
          '<input id="adminReleaseFilename" type="text" maxlength="120" placeholder="lingua_pulse-0.2.0.apk" required /></label>' +
        '<label class="form-row" for="adminReleaseTitle"><span>展示标题（可留空，默认“平台 + 版本”）</span>' +
          '<input id="adminReleaseTitle" type="text" maxlength="80" placeholder="Android 手机版 0.2.0" /></label>' +
        '<label class="form-row" for="adminReleaseSortOrder"><span>排序权重（0–9999，越大越靠前）</span>' +
          '<input id="adminReleaseSortOrder" type="number" min="0" max="9999" step="1" value="0" /></label>' +
        '<label class="row admin-policy-toggle" for="adminReleasePublished">' +
          '<input id="adminReleasePublished" type="checkbox" checked />' +
          '<span>上传后立即发布到下载页</span></label>' +
      '</div>' +
      adminReleasePlatformHintsHtml() +
      '<label class="form-row" for="adminReleaseNotes"><span>更新说明（最多 2000 字）</span>' +
        '<textarea id="adminReleaseNotes" rows="3" maxlength="2000" placeholder="本次版本的主要更新内容…"></textarea></label>' +
      '<div class="form-row" for="adminReleaseFile"><span>选择安装包文件</span>' +
        '<input id="adminReleaseFile" class="admin-file-input" type="file" accept=".apk,.exe,.msi,.zip" required data-admin-change="fillAdminReleaseFilename" />' +
        '<span id="adminReleaseFileHint" class="small muted">选择文件后将自动回填文件名，可手动修改为页面展示的下载名。</span>' +
      '</div>' +
      '<div id="adminReleaseUploadProgress" class="admin-progress" hidden>' +
        '<div class="admin-progress-track"><i id="adminReleaseUploadBar"></i></div>' +
        '<span id="adminReleaseUploadStatus" class="small muted">准备上传…</span>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="submit" class="btn-primary btn-sm" id="adminReleaseUploadBtn">上传安装包</button>' +
      '</div>' +
    '</form>' +
  '</div>';
}

/** Renders one release row inside the admin metadata table. */
function adminReleaseRowHtml(item) {
  const published = Boolean(item.published);
  const shortHash = item.sha256 ? item.sha256.slice(0, 12) + '…' : '—';
  const downloadLink = published && /^\/api\/releases\/[A-Za-z0-9_-]+\/download$/.test(item.downloadUrl || '')
    ? '<a class="btn-outline btn-sm" href="' + esc(item.downloadUrl) + '" download>下载</a>'
    : '';
  return '<tr>' +
    '<td><span class="tag">' + esc(item.platformLabel || adminReleasePlatformLabel(item.platform)) + '</span></td>' +
    '<td><strong>v' + esc(item.version || '') + '</strong><div class="small muted">' + esc(item.title || '') + '</div></td>' +
    '<td><div class="au-min0"><div class="admin-release-filename">' + esc(item.filename || '') + '</div>' +
      '<div class="small muted" title="' + esc(item.sha256 || '') + '">SHA-256 ' + esc(shortHash) + '</div></div></td>' +
    '<td class="au-nowrap">' + esc(formatDownloadSize(item.size)) + '</td>' +
    '<td class="au-nowrap"><span class="admin-status ' + (published ? 'is-active' : 'is-draft') + '">' +
      (published ? '已发布' : '草稿') + '</span></td>' +
    '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.publishedAt || item.updatedAt || item.createdAt)) + '</td>' +
    '<td><div class="row au-gap-6 admin-release-actions">' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="openAdminReleaseEditor" data-admin-arg="' + esc(item.id) + '">编辑</button>' +
      '<button type="button" class="btn-outline btn-sm" data-admin-action="toggleAdminReleasePublish" data-admin-arg="' + esc(item.id) + '" data-admin-arg2="' + (published ? 'false' : 'true') + '">' +
        (published ? '下架' : '发布') + '</button>' +
      downloadLink +
      '<button type="button" class="danger-btn btn-sm" data-admin-action="deleteAdminRelease" data-admin-arg="' + esc(item.id) + '">删除</button>' +
    '</div></td>' +
  '</tr>';
}

/** Paints the upload panel and metadata table for the releases section. */
function renderAdminReleasesSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.releases;
  const tableBody = st.items.length
    ? '<div class="admin-table-wrap"><table class="admin-table">' +
        '<thead><tr><th>平台</th><th>版本 / 标题</th><th>文件 / SHA-256</th><th>大小</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>' +
        '<tbody>' + st.items.map(adminReleaseRowHtml).join('') + '</tbody>' +
      '</table></div>'
    : '<div class="empty-state">还没有上传任何客户端安装包。</div>';
  box.innerHTML = adminReleaseUploadPanelHtml(st) +
    '<div class="card admin-panel">' +
      '<h3 class="admin-panel-title">已上传的安装包</h3>' +
      '<p class="small muted au-note-sm">下架或草稿状态的安装包不会出现在门户「客户端下载」页；删除会同时清理服务器上的二进制文件，且不可恢复。存储引擎：' +
        esc(st.storageType === 'mysql' ? 'MySQL' : 'JSON') + '。</p>' +
      '<div class="small muted au-count">共 ' + st.items.length + ' 个安装包</div>' +
      tableBody +
    '</div>';
}

/** Loads admin release metadata + platform definitions. */
async function loadAdminReleasesSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.releases;
  if (st.loading) return;
  st.loading = true;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载客户端发布…');
  try {
    const data = await api('/api/admin/releases', {
      signal: controller ? controller.signal : undefined,
    });
    if (requestId !== st.requestId) return;
    st.items = Array.isArray(data.items) ? data.items : [];
    st.platforms = Array.isArray(data.platforms) && data.platforms.length
      ? data.platforms
      : ADMIN_RELEASE_PLATFORM_FALLBACK;
    st.limits = data.limits && typeof data.limits === 'object'
      ? data.limits
      : { maxBytes: 200 * 1024 * 1024 };
    st.storageType = data.storageType || 'json';
    renderAdminReleasesSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载客户端发布失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

/** Copies the picked file's name into the display filename input. */
function fillAdminReleaseFilename() {
  const input = $id('adminReleaseFile');
  const nameInput = $id('adminReleaseFilename');
  const hint = $id('adminReleaseFileHint');
  const file = input && input.files && input.files[0] ? input.files[0] : null;
  if (!file) {
    if (hint) hint.textContent = '选择文件后将自动回填文件名，可手动修改为页面展示的下载名。';
    return;
  }
  if (nameInput) nameInput.value = file.name || '';
  if (hint) {
    hint.textContent = '已选择 ' + (file.name || '文件') + '（' + formatDownloadSize(file.size) + '）';
  }
}

/** Validates shared release input, returning an error string (or ''). */
function adminValidateReleaseInput(input) {
  if (!ADMIN_RELEASE_PLATFORM_FALLBACK.map(function (entry) { return entry.id; }).includes(input.platform)) {
    return '请选择目标平台';
  }
  if (!input.version) return '请填写版本号';
  if (input.version.length > 40 || /[\u0000-\u001f\u007f\s]/.test(input.version)) {
    return '版本号最多 40 个字符且不能包含空白';
  }
  if (!input.filename) return '请填写下载文件名';
  if (!ADMIN_RELEASE_FILENAME_RE.test(input.filename) || input.filename.includes('..')) {
    return '下载文件名仅允许字母、数字、点、下划线和连字符，且不能包含路径';
  }
  const ext = String(input.filename).slice(String(input.filename).lastIndexOf('.')).toLowerCase();
  if (!ADMIN_RELEASE_EXTENSIONS.includes(ext)) {
    return '文件名仅支持 .apk、.exe、.msi 或 .zip 扩展名';
  }
  if ((input.platform === 'android-phone' || input.platform === 'android-pad') && ext !== '.apk') {
    return 'Android 客户端只能上传 .apk 文件';
  }
  if (input.platform === 'windows' && !['.exe', '.msi', '.zip'].includes(ext)) {
    return 'Windows 客户端仅支持 .exe、.msi 或 .zip 文件';
  }
  if (input.title && input.title.length > 80) return '展示标题最多 80 个字符';
  if (input.notes && input.notes.length > 2000) return '更新说明最多 2000 个字符';
  if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 9999) {
    return '排序权重必须是 0–9999 的整数';
  }
  return '';
}

/** Reads the upload form into a normalized object (or null when invalid). */
function adminReadReleaseUploadForm() {
  const platformEl = $id('adminReleasePlatform');
  const versionEl = $id('adminReleaseVersion');
  const filenameEl = $id('adminReleaseFilename');
  const titleEl = $id('adminReleaseTitle');
  const sortEl = $id('adminReleaseSortOrder');
  const publishedEl = $id('adminReleasePublished');
  const notesEl = $id('adminReleaseNotes');
  const fileEl = $id('adminReleaseFile');
  if (!platformEl || !versionEl || !filenameEl || !fileEl) return null;
  const file = fileEl.files && fileEl.files[0] ? fileEl.files[0] : null;
  if (!file) {
    toast('请先选择要上传的安装包文件', 'warn');
    return null;
  }
  const input = {
    platform: platformEl.value,
    version: (versionEl.value || '').trim(),
    filename: (filenameEl.value || '').trim() || file.name || '',
    title: titleEl ? (titleEl.value || '').trim() : '',
    notes: notesEl ? (notesEl.value || '').trim() : '',
    sortOrder: sortEl && sortEl.value !== '' ? Number(sortEl.value) : 0,
    published: publishedEl ? Boolean(publishedEl.checked) : true,
  };
  const error = adminValidateReleaseInput(input);
  if (error) {
    toast(error, 'warn');
    return null;
  }
  if (!Number.isInteger(input.sortOrder)) {
    toast('排序权重必须是 0–9999 的整数', 'warn');
    return null;
  }
  return { input: input, file: file };
}

/** Wraps XHR upload with progress, bearer auth and structured error parsing. */
function adminUploadReleaseFile(url, file, onProgress) {
  return new Promise(function (resolve, reject) {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Authorization', 'Bearer ' + state.token);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.upload.onprogress = function (event) {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)), event.loaded, event.total);
      }
    };
    xhr.onerror = function () {
      reject(new Error('网络错误或上传被中断'));
    };
    xhr.onabort = function () {
      reject(new Error('上传已取消'));
    };
    xhr.onload = function () {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch (err) {
        console.warn('Failed to parse release upload response:', err);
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

/** Uploads the selected installer with progress feedback, then reloads the list. */
async function uploadAdminRelease() {
  if (adminReleaseUploading) return;
  const picked = adminReadReleaseUploadForm();
  if (!picked) return;
  const limit = Number(adminState.releases.limits && adminState.releases.limits.maxBytes) || 200 * 1024 * 1024;
  if (picked.file.size <= 0) {
    toast('安装包文件不能为空', 'warn');
    return;
  }
  if (picked.file.size > limit) {
    toast('安装包不能超过 ' + Math.floor(limit / (1024 * 1024)) + ' MB', 'warn');
    return;
  }
  const params = new URLSearchParams({
    platform: picked.input.platform,
    version: picked.input.version,
    filename: picked.input.filename,
    title: picked.input.title,
    notes: picked.input.notes,
    sortOrder: String(picked.input.sortOrder),
    published: picked.input.published ? '1' : '0',
  });
  const btn = $id('adminReleaseUploadBtn');
  const progress = $id('adminReleaseUploadProgress');
  const bar = $id('adminReleaseUploadBar');
  const status = $id('adminReleaseUploadStatus');
  adminReleaseUploading = true;
  setLoading(btn, true);
  if (progress) progress.hidden = false;
  if (bar) bar.style.width = '0%';
  if (status) status.textContent = '正在上传 ' + picked.input.filename + '…';
  try {
    const data = await adminUploadReleaseFile(
      '/api/admin/releases/upload?' + params.toString(),
      picked.file,
      function (percent) {
        if (bar) bar.style.width = percent + '%';
        if (status) status.textContent = '正在上传… ' + percent + '%';
      },
    );
    if (bar) bar.style.width = '100%';
    if (status) status.textContent = '上传完成，正在校验与保存…';
    downloadState.loaded = false;
    const release = data && data.release ? data.release : null;
    toast('安装包已上传' + (release ? '：' + release.filename : ''), 'ok');
    await loadAdminReleasesSection();
  } catch (err) {
    toast('上传失败：' + (err && err.message ? err.message : '未知错误'), 'err');
  } finally {
    adminReleaseUploading = false;
    setLoading(btn, false);
    if (progress && document.body.contains(progress)) progress.hidden = true;
  }
}

/** Opens the metadata editor modal for a stored release. */
function openAdminReleaseEditor(id) {
  const item = adminState.releases.items.find(function (entry) { return entry.id === id; });
  if (!item) {
    toast('发布记录不存在，请刷新列表', 'warn');
    return;
  }
  const platforms = adminReleasePlatforms();
  const html = adminModalHeader('编辑客户端发布') +
    '<form class="admin-form" data-admin-submit="saveAdminRelease" data-admin-arg="' + esc(item.id) + '">' +
      '<div class="admin-form-grid">' +
        '<label class="form-row" for="adminReleaseEditPlatform"><span>目标平台</span>' +
          '<select id="adminReleaseEditPlatform">' +
            adminOptions(platforms.map(function (entry) { return [entry.id, entry.label]; }), item.platform) +
          '</select></label>' +
        '<label class="form-row" for="adminReleaseEditVersion"><span>版本号</span>' +
          '<input id="adminReleaseEditVersion" type="text" maxlength="40" value="' + esc(item.version || '') + '" required /></label>' +
        '<label class="form-row" for="adminReleaseEditFilename"><span>下载文件名</span>' +
          '<input id="adminReleaseEditFilename" type="text" maxlength="120" value="' + esc(item.filename || '') + '" required /></label>' +
        '<label class="form-row" for="adminReleaseEditTitle"><span>展示标题（可留空）</span>' +
          '<input id="adminReleaseEditTitle" type="text" maxlength="80" value="' + esc(item.title || '') + '" /></label>' +
        '<label class="form-row" for="adminReleaseEditSortOrder"><span>排序权重（0–9999）</span>' +
          '<input id="adminReleaseEditSortOrder" type="number" min="0" max="9999" step="1" value="' + esc(String(item.sortOrder || 0)) + '" /></label>' +
        '<label class="row admin-policy-toggle" for="adminReleaseEditPublished">' +
          '<input id="adminReleaseEditPublished" type="checkbox"' + (item.published ? ' checked' : '') + ' />' +
          '<span>发布到客户端下载页</span></label>' +
      '</div>' +
      '<label class="form-row" for="adminReleaseEditNotes"><span>更新说明（最多 2000 字）</span>' +
        '<textarea id="adminReleaseEditNotes" rows="4" maxlength="2000">' + esc(item.notes || '') + '</textarea></label>' +
      '<div class="admin-kv-grid">' +
        '<div class="admin-kv"><div class="k">文件大小</div><div class="v">' + esc(formatDownloadSize(item.size)) + '</div></div>' +
        '<div class="admin-kv"><div class="k">上传时间</div><div class="v">' + esc(adminFormatDateTime(item.createdAt)) + '</div></div>' +
        '<div class="admin-kv"><div class="k">SHA-256</div><div class="v admin-release-sha">' + esc(item.sha256 || '—') + '</div></div>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="close-modal">取消</button>' +
        '<button type="submit" class="btn-primary btn-sm" id="adminReleaseEditSaveBtn">保存修改</button>' +
      '</div>' +
    '</form>';
  openAdminModal(html);
}

/** Saves edited release metadata and repaints the list. */
async function saveAdminRelease(id) {
  const platformEl = $id('adminReleaseEditPlatform');
  const versionEl = $id('adminReleaseEditVersion');
  const filenameEl = $id('adminReleaseEditFilename');
  const titleEl = $id('adminReleaseEditTitle');
  const sortEl = $id('adminReleaseEditSortOrder');
  const publishedEl = $id('adminReleaseEditPublished');
  const notesEl = $id('adminReleaseEditNotes');
  const btn = $id('adminReleaseEditSaveBtn');
  if (!id || !platformEl || !versionEl || !filenameEl) return;
  const payload = {
    platform: platformEl.value,
    version: (versionEl.value || '').trim(),
    filename: (filenameEl.value || '').trim(),
    title: titleEl ? (titleEl.value || '').trim() : '',
    notes: notesEl ? (notesEl.value || '').trim() : '',
    sortOrder: sortEl && sortEl.value !== '' ? Number(sortEl.value) : 0,
    published: publishedEl ? Boolean(publishedEl.checked) : false,
  };
  const error = adminValidateReleaseInput(payload);
  if (error) {
    toast(error, 'warn');
    return;
  }
  if (!Number.isInteger(payload.sortOrder)) {
    toast('排序权重必须是 0–9999 的整数', 'warn');
    return;
  }
  setLoading(btn, true);
  try {
    await api('/api/admin/releases/' + encodeURIComponent(id), {
      method: 'PUT',
      body: payload,
    });
    closeAdminModal();
    downloadState.loaded = false;
    toast('发布信息已保存', 'ok');
    await loadAdminReleasesSection();
  } catch (err) {
    toast('保存发布信息失败：' + (err && err.message ? err.message : '未知错误'), 'err');
    setLoading(btn, false);
  }
}

/** Publishes or unpublishes a release (unpublishing asks for confirmation). */
async function toggleAdminReleasePublish(id, nextPublished) {
  const item = adminState.releases.items.find(function (entry) { return entry.id === id; });
  if (!item) return;
  if (!nextPublished) {
    const ok = await lpConfirm(
      '确定要下架「' + (item.title || item.filename) + '」吗？下架后门户下载页将不再展示该版本。',
      { okText: '下架' },
    );
    if (!ok) return;
  }
  try {
    await api('/api/admin/releases/' + encodeURIComponent(id), {
      method: 'PUT',
      body: { published: Boolean(nextPublished) },
    });
    downloadState.loaded = false;
    toast(nextPublished ? '已发布到客户端下载页' : '已下架', 'ok');
    await loadAdminReleasesSection();
  } catch (err) {
    toast('更新发布状态失败：' + (err && err.message ? err.message : '未知错误'), 'err');
  }
}

/** Deletes a release record and its stored binary after confirmation. */
async function deleteAdminRelease(id) {
  const item = adminState.releases.items.find(function (entry) { return entry.id === id; });
  if (!item) return;
  const ok = await lpConfirm(
    '确定要删除「' + (item.title || item.filename) + '」吗？服务器上的安装包文件会一并删除，且无法恢复。',
    { okText: '删除安装包' },
  );
  if (!ok) return;
  try {
    await api('/api/admin/releases/' + encodeURIComponent(id), { method: 'DELETE' });
    downloadState.loaded = false;
    toast('安装包已删除', 'ok');
    await loadAdminReleasesSection();
  } catch (err) {
    toast('删除安装包失败：' + (err && err.message ? err.message : '未知错误'), 'err');
  }
}