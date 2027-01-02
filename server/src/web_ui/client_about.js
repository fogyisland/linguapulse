/* ==========================================================================
   LinguaPulse Cloud Portal — 关于项目 (about / donation)

   The project description (architecture, module map, quality gates, author
   contact) is served by `GET /api/about`; the donation block carries the
   administrator-configured WeChat QR code and note. The page renders the
   server payload verbatim so the documentation never drifts from the running
   system.
   ========================================================================== */

const aboutState = {
  loading: false,
  loaded: false,
  requestId: 0,
  data: null,
};

/** Escapes a value for safe HTML output. */
function aboutEsc(value) {
  return esc(String(value === undefined || value === null ? '' : value));
}

/** Rejects javascript: / data: schemes on external links. */
function aboutSafeHref(url) {
  const s = String(url === undefined || url === null ? '' : url).trim();
  if (/^(https?:\/\/|mailto:|\/)/i.test(s)) return s;
  return '#';
}

/** Renders one titled card list (principles / architecture / data flow …). */
function aboutCardListHtml(items, className) {
  const rows = (Array.isArray(items) ? items : []).map(function (item) {
    return '<article class="about-item">' +
      '<h4>' + aboutEsc(item.title) + '</h4>' +
      '<p>' + aboutEsc(item.detail) + '</p>' +
    '</article>';
  });
  if (rows.length === 0) return '';
  return '<div class="about-grid ' + aboutEsc(className) + '">' + rows.join('') + '</div>';
}

/** Renders the module map as a two-column path / detail table. */
function aboutModuleTableHtml(items) {
  const rows = (Array.isArray(items) ? items : []).map(function (item) {
    return '<tr><th scope="row"><code>' + aboutEsc(item.path) + '</code></th>' +
      '<td>' + aboutEsc(item.detail) + '</td></tr>';
  });
  if (rows.length === 0) return '';
  return '<div class="about-table-wrap"><table class="about-table"><tbody>' + rows.join('') +
    '</tbody></table></div>';
}

/** Renders the quality gate list. */
function aboutGateListHtml(items) {
  const rows = (Array.isArray(items) ? items : []).map(function (item) {
    return '<li><code>' + aboutEsc(item.gate) + '</code><span>' + aboutEsc(item.detail) + '</span></li>';
  });
  if (rows.length === 0) return '';
  return '<ul class="about-gates">' + rows.join('') + '</ul>';
}

/** Renders the third-party attribution list. */
function aboutThirdPartyHtml(items) {
  const rows = (Array.isArray(items) ? items : []).map(function (item) {
    return '<li><strong>' + aboutEsc(item.name) + '</strong><span>' + aboutEsc(item.detail) + '</span></li>';
  });
  if (rows.length === 0) return '';
  return '<ul class="about-third">' + rows.join('') + '</ul>';
}

/** Renders the author's other software (editable in the admin console). */
function aboutProjectsHtml(projects) {
  const items = Array.isArray(projects) ? projects : [];
  if (items.length === 0) return '';
  const rows = items.map(function (item) {
    return '<article class="about-item">' +
      '<h4>' + aboutEsc(item.title) + '</h4>' +
      '<p>' + aboutEsc(item.summary || '') + '</p>' +
      '<a class="about-link" href="' + aboutEsc(aboutSafeHref(item.url)) + '" target="_blank" rel="noopener noreferrer">' +
        aboutEsc(item.url) + '<span aria-hidden="true"> ↗</span></a>' +
    '</article>';
  });
  return '<div class="about-grid about-grid-2">' + rows.join('') + '</div>';
}

/** Renders the donation card (QR code, note and contact hint). */
function aboutDonationHtml(donation) {
  const info = donation || {};
  if (!info.enabled) {
    return '<div class="about-donate about-donate-off">' +
      '<div class="about-donate-copy">' +
        '<h3>支持项目</h3>' +
        '<p class="small muted">当前未开放捐助通道，感谢关注与反馈。</p>' +
      '</div>' +
    '</div>';
  }
  const qr = info.qrUrl
    ? '<img class="about-donate-qr" src="' + aboutEsc(info.qrUrl) + '" alt="微信收款二维码" loading="lazy" />'
    : '<div class="about-donate-qr is-empty" aria-hidden="true"><span>收款码未配置</span></div>';
  const wechat = info.wechatId
    ? '<p class="small muted">微信号：<code>' + aboutEsc(info.wechatId) + '</code></p>'
    : '';
  return '<div class="about-donate">' +
    '<div class="about-donate-copy">' +
      '<h3>支持项目 · 小额捐助</h3>' +
      '<p class="small muted">' + aboutEsc(info.note || '扫码支持小额捐助，用于服务器、离线语音模型与带宽成本；金额随意。') + '</p>' +
      wechat +
      '<p class="small muted">捐助完全自愿，不影响任何学习功能；如需发票或合作，请邮件联系作者。</p>' +
    '</div>' +
    '<div class="about-donate-side">' + qr +
      '<span class="small muted">微信扫码</span>' +
    '</div>' +
  '</div>';
}

/** Paints the whole about page from the server payload. */
function renderAboutPage(data) {
  const project = (data && data.project) || {};
  const author = (data && data.author) || {};
  const donation = (data && data.donation) || {};
  const root = $id('aboutBody');
  if (!root) return;
  const principles = aboutCardListHtml(project.principles, 'about-grid-3');
  const architecture = aboutCardListHtml(project.architecture, 'about-grid-2');
  const dataFlow = aboutCardListHtml(project.dataFlow, 'about-grid-3');
  const stack = (Array.isArray(project.stack) ? project.stack : [])
    .map(function (item) { return '<li>' + aboutEsc(item) + '</li>'; })
    .join('');
  const links = (Array.isArray(author.links) ? author.links : []).map(function (link) {
    return '<a class="about-link" href="' + aboutEsc(aboutSafeHref(link.url)) + '" target="_blank" rel="noopener noreferrer">' +
      aboutEsc(link.label) + '<span aria-hidden="true"> ↗</span></a>';
  }).join('');
  root.innerHTML =
    '<div class="card about-hero">' +
      '<span class="about-eyebrow">ABOUT · 关于项目</span>' +
      '<h2>' + aboutEsc(project.name || 'LinguaPulse') + '</h2>' +
      '<p class="about-tagline">' + aboutEsc(project.tagline || '') + '</p>' +
      '<p class="sub">' + aboutEsc(project.summary || '') + '</p>' +
      '<div class="about-hero-meta">' +
        '<span>版本 v' + aboutEsc(project.version || '1.0.0') + '</span>' +
        '<span>·</span>' +
        '<span>源码 ' + (project.repository
          ? '<a href="' + aboutEsc(aboutSafeHref(project.repository)) + '" target="_blank" rel="noopener noreferrer">GitHub</a>'
          : '未公开') + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="card about-card">' +
      '<h3 class="about-card-title">设计原则</h3>' + principles +
    '</div>' +
    '<div class="card about-card">' +
      '<h3 class="about-card-title">项目构造方式</h3>' +
      '<p class="small muted">整体由三层组成：Flutter 多端客户端负责交互与离线能力，Node 云端服务负责权威数据与评测，Web 门户提供同一套能力的管理与浏览界面；它们共享同一份云端契约与质量门禁。</p>' +
      architecture +
      '<div class="about-flow">' +
        '<h4>数据流</h4>' + dataFlow +
      '</div>' +
      '<div class="about-flow">' +
        '<h4>目录与关键模块</h4>' + aboutModuleTableHtml(project.modules) +
      '</div>' +
      '<div class="about-flow">' +
        '<h4>技术栈</h4>' +
        (stack ? '<ul class="about-stack">' + stack + '</ul>' : '') +
      '</div>' +
    '</div>' +
    '<div class="card about-card">' +
      '<h3 class="about-card-title">质量门禁</h3>' +
      '<p class="small muted">每次代码或配置改动都必须先在本地通过以下检查，门禁通过后才会生成部署包（<code>scripts/copy-to-up.py</code>）。</p>' +
      aboutGateListHtml(project.quality) +
    '</div>' +
    '<div class="card about-card">' +
      '<h3 class="about-card-title">作者与联系</h3>' +
      '<div class="about-author">' +
        '<div class="about-author-avatar" aria-hidden="true">LP</div>' +
        '<div class="about-author-body">' +
          '<p class="about-author-name">' + aboutEsc(author.displayName || '项目作者') + '</p>' +
          '<p class="small muted">作者：<code>' + aboutEsc(author.name || '') + '</code>' +
            (author.organization ? ' · ' + aboutEsc(author.organization) : '') + '</p>' +
          '<p class="small muted">邮箱：<a href="mailto:' + aboutEsc(author.email || '') + '">' +
            aboutEsc(author.email || '') + '</a></p>' +
          '<div class="about-links">' + links + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="card about-card">' +
      '<h3 class="about-card-title">作者其他作品</h3>' +
      (aboutProjectsHtml(author.projects) ||
        '<p class="small muted">暂未登记其他作品。</p>') +
    '</div>' +
    '<div class="card about-card">' +
      '<h3 class="about-card-title">第三方与许可</h3>' +
      aboutThirdPartyHtml(project.thirdParty) +
    '</div>' +
    aboutDonationHtml(donation);
}

/** Loads `/api/about` and paints the about page. */
async function loadAboutPage(force) {
  const root = $id('aboutBody');
  if (!root) return;
  if (aboutState.loading && !force) return;
  if (aboutState.loaded && !force) {
    renderAboutPage(aboutState.data);
    return;
  }
  const requestId = ++aboutState.requestId;
  aboutState.loading = true;
  root.innerHTML = '<div class="skeleton about-skeleton"></div><div class="skeleton about-skeleton"></div>';
  try {
    const data = await api('/api/about');
    if (requestId !== aboutState.requestId) return;
    aboutState.data = data;
    aboutState.loaded = true;
    renderAboutPage(data);
  } catch (err) {
    if (requestId !== aboutState.requestId) return;
    console.error('Failed to load about page:', err);
    aboutState.loaded = false;
    root.innerHTML = '<div class="card about-empty"><div class="empty-state" role="alert">' +
      '<div class="about-empty-title">项目信息加载失败</div>' +
      '<div class="small muted">' + aboutEsc(err && err.message ? err.message : '请稍后重试') + '</div>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="loadAboutPage" data-lp-args="[true]">重试</button>' +
    '</div></div>';
  } finally {
    if (requestId === aboutState.requestId) aboutState.loading = false;
  }
}
