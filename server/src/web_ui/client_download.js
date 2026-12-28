/* ==========================================================================
   LinguaPulse Cloud Portal — client download catalogue
   Fetches published installers from `/api/releases` and groups them by
   platform (Android phone, Android tablet, Windows). Download links point at
   `/api/releases/<id>/download`; the binary storage path never reaches the
   browser.
   ========================================================================== */

const downloadState = {
  loading: false,
  loaded: false,
  requestId: 0,
  items: [],
  platforms: [],
};

/** Formats a byte count for installer size labels. */
function formatDownloadSize(bytes) {
  const value = Number(bytes) || 0;
  if (value >= 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + ' MB';
  if (value >= 1024) return (value / 1024).toFixed(0) + ' KB';
  return value + ' B';
}

/** Formats an ISO timestamp for release cards (local date, short form). */
function formatDownloadDate(iso) {
  const parsed = Date.parse(iso || '');
  if (!Number.isFinite(parsed)) return '发布时间未知';
  const date = new Date(parsed);
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') +
    '-' + String(date.getDate()).padStart(2, '0');
}

/** Resolves a platform label from the server-provided platform directory. */
function downloadPlatformLabel(id, platforms) {
  const found = (platforms || []).find(function (entry) { return entry && entry.id === id; });
  if (found && found.label) return String(found.label);
  if (id === 'android-phone') return 'Android 手机';
  if (id === 'android-pad') return 'Android 平板';
  if (id === 'windows') return 'Windows 客户端';
  return String(id || '客户端');
}

/** Resolves a safe download URL; malformed/missing URLs yield an empty string. */
function downloadUrlFor(item) {
  const raw = item && typeof item.downloadUrl === 'string' ? item.downloadUrl : '';
  return /^\/api\/releases\/[A-Za-z0-9_-]+\/download$/.test(raw) ? raw : '';
}

/** Builds the inline platform glyph used in download cards. */
function downloadPlatformIcon(id) {
  if (id === 'windows') {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 5.5 10.5 4v7H3V5.5Zm8.5-1.7L21 2v9h-9.5V3.8ZM3 12h7.5v7L3 18.5V12Zm8.5 0H21v9l-9.5-1.8V12Z"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>';
}

/** Renders one release as the primary actionable card element. */
function downloadPrimaryReleaseHtml(item, platforms) {
  const url = downloadUrlFor(item);
  const label = downloadPlatformLabel(item.platform, platforms);
  const notes = String(item.notes || '').trim();
  const sha = String(item.sha256 || '').trim();
  const action = url
    ? '<a class="btn-primary btn-sm download-btn" href="' + esc(url) + '" download>' +
        lpIcon('download', 14) + ' 下载 ' + esc(item.platform === 'windows' ? 'Windows 版' : 'APK') +
      '</a>'
    : '<span class="tag">暂不可下载</span>';
  return '<div class="download-card-main">' +
    '<div class="download-card-title">' +
      '<h3>' + esc(item.title || label + ' ' + item.version) + '</h3>' +
      '<span class="tag">v' + esc(item.version || '—') + '</span>' +
    '</div>' +
    '<div class="download-meta">' +
      '<span>' + esc(item.filename || '') + '</span>' +
      '<span>' + esc(formatDownloadSize(item.size)) + '</span>' +
      '<span>' + esc(formatDownloadDate(item.publishedAt)) + '</span>' +
    '</div>' +
    '<p class="download-notes">' + (notes ? esc(notes) : '暂无更新说明') + '</p>' +
    (sha
      ? '<details class="download-hash"><summary>SHA-256 校验值</summary><code>' + esc(sha) + '</code></details>'
      : '') +
    '<div class="download-card-actions">' + action + '</div>' +
  '</div>';
}

/** Renders older published versions for the same platform. */
function downloadOlderReleasesHtml(items) {
  if (!items || items.length <= 1) return '';
  const rows = items.slice(1).map(function (item) {
    const url = downloadUrlFor(item);
    if (!url) return '';
    return '<li><a href="' + esc(url) + '" download>' +
      esc('v' + item.version) + '<span class="small muted"> · ' +
      esc(formatDownloadSize(item.size)) + ' · ' + esc(formatDownloadDate(item.publishedAt)) + '</span></a></li>';
  }).join('');
  if (!rows) return '';
  return '<div class="download-older"><strong>历史版本</strong><ul>' + rows + '</ul></div>';
}

/** Renders the grouped platform grid (or a helpful empty state). */
function renderDownloadGrid() {
  const grid = $id('downloadGrid');
  if (!grid) return;
  const items = Array.isArray(downloadState.items) ? downloadState.items : [];
  if (items.length === 0) {
    grid.innerHTML = '<div class="card download-empty"><div class="empty-state">' +
      '<div class="download-empty-title">还没有已发布的客户端安装包</div>' +
      '<div class="small muted">管理员上传并发布安装包后会显示在这里，请稍后刷新重试。</div>' +
    '</div></div>';
    return;
  }
  const knownIds = (downloadState.platforms || []).map(function (entry) { return entry.id; });
  const order = [];
  for (const id of knownIds) if (id) order.push(id);
  for (const item of items) {
    if (item && item.platform && !order.includes(item.platform)) order.push(item.platform);
  }
  const cards = [];
  for (const platform of order) {
    const releases = items.filter(function (item) { return item && item.platform === platform; });
    if (releases.length === 0) continue;
    const primary = releases[0];
    const label = downloadPlatformLabel(platform, downloadState.platforms);
    cards.push('<article class="card download-card" data-platform="' + esc(platform) + '">' +
      '<div class="download-card-head">' +
        '<span class="download-card-icon" aria-hidden="true">' + downloadPlatformIcon(platform) + '</span>' +
        '<div>' +
          '<span class="download-platform-label">' + esc(label) + '</span>' +
          '<span class="download-count small muted">' + esc(releases.length > 1 ? releases.length + ' 个版本' : '最新版本') + '</span>' +
        '</div>' +
      '</div>' +
      downloadPrimaryReleaseHtml(primary, downloadState.platforms) +
      downloadOlderReleasesHtml(releases) +
    '</article>');
  }
  grid.innerHTML = cards.join('');
}

/**
 * Loads `/api/releases` and paints the download workspace.
 * Subsequent tab entries reuse the cached list unless `force` is true.
 */
async function loadDownloadPage(force) {
  const grid = $id('downloadGrid');
  if (!grid) return;
  if (downloadState.loading && !force) return;
  if (downloadState.loaded && !force) {
    renderDownloadGrid();
    return;
  }
  const notice = $id('downloadNotice');
  const button = $id('downloadRefreshBtn');
  const requestId = ++downloadState.requestId;
  downloadState.loading = true;
  setLoading(button, true);
  if (notice) {
    notice.hidden = true;
    notice.textContent = '';
  }
  grid.innerHTML = '<div class="skeleton download-skeleton"></div>' +
    '<div class="skeleton download-skeleton"></div>' +
    '<div class="skeleton download-skeleton"></div>';
  try {
    const data = await api('/api/releases');
    if (requestId !== downloadState.requestId) return;
    downloadState.items = Array.isArray(data && data.items) ? data.items : [];
    downloadState.platforms = Array.isArray(data && data.platforms) ? data.platforms : [];
    downloadState.loaded = true;
    renderDownloadGrid();
  } catch (err) {
    if (requestId !== downloadState.requestId) return;
    downloadState.loaded = false;
    console.error('Failed to load client releases:', err);
    grid.innerHTML = '<div class="card download-empty"><div class="empty-state" role="alert">' +
      '<div class="download-empty-title">客户端列表加载失败</div>' +
      '<div class="small muted">' + esc(err && err.message ? err.message : '请检查网络后重试') + '</div>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="loadDownloadPage" data-lp-args="[true]">重试</button>' +
    '</div></div>';
    if (notice) {
      notice.hidden = false;
      notice.textContent = '客户端列表加载失败，请稍后重试。';
    }
  } finally {
    if (requestId === downloadState.requestId) {
      downloadState.loading = false;
      setLoading(button, false);
    }
  }
}