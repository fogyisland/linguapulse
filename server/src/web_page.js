import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

/**
 * Renders the full-featured LinguaPulse English Learning Web Portal
 * served on one independent URL per workspace:
 *   / (overview)  /daily  /curriculum  /vocabulary  /wordlists  /stories
 *   /scenes /dictation /speaking /profile  /account  /download  /donate  /admin
 *   /about  /login (standalone sign-in / registration page)
 *
 * The overview is the default home page served at `/`; the legacy `/overview`
 * path, `/index.html` and trailing slashes redirect to the canonical route
 * (`/overview` → `/`, `/daily/` → `/daily`, `/login/` → `/login`). Every route returns the same
 * single-page application shell with the requested workspace pre-rendered
 * (`<html data-route="…">` / `<body data-tab="…">`), so direct visits and
 * refreshes never flash the wrong workspace before the client boots.
 *
 * Static assets live as plain files under `web_ui/` so they stay free of
 * template-literal escaping and can be edited like regular CSS / JS / HTML.
 * They are read once per process, assembled, and pre-compressed (br + gzip)
 * in memory for fast, low-bandwidth delivery.
 */
const PORTAL_TABS = [
  'overview',
  'daily',
  'curriculum',
  'vocabulary',
  'wordlists',
  'wordsprint',
  'wordbook',
  'stories',
  'scenes',
  'dictation',
  'speaking',
  'profile',
  'account',
  'download',
  'donate',
  'admin',
  'help',
  'about',
];

// Routes that are served by the portal shell but are not workspace tabs
// (no nav entry, no account-menu entry). `/login` is the standalone
// sign-in / registration page.
const AUTH_ROUTES = ['login'];
const PORTAL_ROUTES = [...PORTAL_TABS, ...AUTH_ROUTES];

const PORTAL_TITLES = {
  overview: 'LinguaPulse · 端云英语精听与口音评估平台',
  daily: '每日一练 · LinguaPulse',
  curriculum: '课程路径 · LinguaPulse',
  vocabulary: '分级词汇 · LinguaPulse',
  wordlists: '考纲与考试词表 · LinguaPulse',
  wordsprint: '单词快速记忆 · LinguaPulse',
  wordbook: '生词本 · LinguaPulse',
  stories: '分级绘本 · LinguaPulse',
  scenes: '场景式英语对话 · LinguaPulse',
  dictation: '精听听写 · LinguaPulse',
  speaking: '口音评测 · LinguaPulse',
  profile: '学习档案 · LinguaPulse',
  account: '个人中心 · LinguaPulse',
  download: '客户端下载 · LinguaPulse',
  donate: '捐赠支持 · LinguaPulse',
  help: '帮助导航 · LinguaPulse',
  about: '关于项目 · LinguaPulse',
  admin: '管理后台 · LinguaPulse',
  login: '登录 · LinguaPulse',
};

let cachedAssets = null;
const cachedBundles = new Map();
let cachedPortalAssets = null;

function normalizePortalRoute(route) {
  return PORTAL_ROUTES.includes(route) ? route : 'overview';
}

/** Builds the transfer encodings (Brotli + Gzip) and strong ETag for a buffer. */
function encodeStaticBundle(raw, etag) {
  return {
    raw,
    gzip: zlib.gzipSync(raw, { level: 6 }),
    br: zlib.brotliCompressSync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
    }),
    etag,
  };
}

/**
 * Maps a request path to a portal workspace route.
 *
 * Returns the tab name for `/overview`, `/daily`, … (with or without a
 * trailing slash), `'overview'` for `/` and `/index.html`, `'login'` for the
 * standalone sign-in page, and `null` for anything that is not a portal page
 * route. Callers canonicalize `overview` to `/`.
 *
 * @param {string} pathname
 * @returns {string | null}
 */
export function matchPortalRoute(pathname) {
  if (typeof pathname !== 'string') return null;
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return 'overview';
  const match = /^\/([a-z]+)$/.exec(clean);
  if (!match) return null;
  return PORTAL_ROUTES.includes(match[1]) ? match[1] : null;
}

function loadAssets() {
  if (cachedAssets) return cachedAssets;
  const read = (file) => readFileSync(new URL(`./web_ui/${file}`, import.meta.url), 'utf8');
  cachedAssets = {
    styles: read('styles.css'),
    body: read('body.html'),
    themeBootScript: read('theme_boot.js'),
    coreScript: read('client_core.js'),
    studioScript: read('client_studio.js'),
    resourceScript: read('client_resources.js'),
    accountScript: read('client_account.js'),
    downloadScript: read('client_download.js'),
    donateScript: read('client_donate.js'),
    wordListScript: read('client_word_lists.js'),
    wordSprintScript: read('client_word_sprint.js'),
    wordbookScript: read('client_wordbook.js'),
    planScript: read('client_plan.js'),
    searchScript: read('client_search.js'),
    sceneScript: read('client_scenes.js'),
    helpScript: read('client_help.js'),
    aboutScript: read('client_about.js'),
    adminCoreScript: read('client_admin_core.js'),
    adminOverviewScript: read('client_admin_overview.js'),
    adminUsersScript: read('client_admin_users.js'),
    adminTrackingScript: read('client_admin_tracking.js'),
    adminOpsScript: read('client_admin_ops.js'),
    adminContentScript: read('client_admin_content.js'),
    adminWordlistsScript: read('client_admin_wordlists.js'),
    adminSystemScript: read('client_admin_system.js'),
    adminReleasesScript: read('client_admin_releases.js'),
    adminSpeechScript: read('client_admin_speech.js'),
    adminLinksScript: read('client_admin_links.js'),
    bootScript: read('client_boot.js'),
  };
  return cachedAssets;
}

/**
 * Assembles the hashed, immutable portal stylesheet and script bundle.
 *
 * CSS and the JS modules (which share top-level `const`/`let` bindings, so
 * they stay concatenated in one file) are emitted once under
 * `/portal-assets/app-<content-hash>.*`. The download catalogue lives in
 * `client_download.js`, the 初高中词表 workspace in `client_word_lists.js` and
 * the about/donation page in `client_about.js`; the admin console is split
 * across `client_admin_*.js` modules (shell/helpers, overview, users,
 * tracking, ops, content/site, releases, speech, system) that are
 * concatenated after `client_account.js`.
 * The hash changes whenever any source file changes, which lets browsers
 * cache the assets for a year while every workspace page (HTML) stays
 * `no-cache` with an ETag.
 */
export function getPortalAssets() {
  if (cachedPortalAssets) return cachedPortalAssets;
  const assets = loadAssets();
  const styles = assets.styles;
  const script = [
    assets.coreScript,
    assets.studioScript,
    assets.resourceScript,
    assets.accountScript,
    assets.downloadScript,
    assets.donateScript,
    assets.wordListScript,
    assets.wordSprintScript,
    assets.wordbookScript,
    assets.planScript,
    assets.searchScript,
    assets.sceneScript,
    assets.helpScript,
    assets.aboutScript,
    assets.adminCoreScript,
    assets.adminOverviewScript,
    assets.adminUsersScript,
    assets.adminTrackingScript,
    assets.adminOpsScript,
    assets.adminContentScript,
    assets.adminWordlistsScript,
    assets.adminReleasesScript,
    assets.adminSpeechScript,
    assets.adminLinksScript,
    assets.adminSystemScript,
    assets.bootScript,
  ].join('\n');
  const hash = crypto
    .createHash('sha256')
    .update(styles, 'utf8')
    .update('\n/* lp-portal-split */\n', 'utf8')
    .update(script, 'utf8')
    .update('\n/* lp-theme-boot */\n', 'utf8')
    .update(assets.themeBootScript, 'utf8')
    .digest('hex')
    .slice(0, 12);
  const cssRaw = Buffer.from(styles, 'utf8');
  const jsRaw = Buffer.from(script, 'utf8');
  const themeRaw = Buffer.from(assets.themeBootScript, 'utf8');
  cachedPortalAssets = {
    hash,
    cssPath: `/portal-assets/app-${hash}.css`,
    jsPath: `/portal-assets/app-${hash}.js`,
    themePath: `/portal-assets/theme-${hash}.js`,
    css: encodeStaticBundle(cssRaw, `"css-${hash}"`),
    js: encodeStaticBundle(jsRaw, `"js-${hash}"`),
    themeBoot: encodeStaticBundle(themeRaw, `"theme-${hash}"`),
  };
  return cachedPortalAssets;
}

/**
 * Resolves a `/portal-assets/...` request against the current content hash.
 * Unknown or stale hashed filenames return `null` so the caller responds 404.
 *
 * @param {string} pathname
 * @returns {{ kind: 'css' | 'js', contentType: string, bundle: { raw: Buffer, gzip: Buffer, br: Buffer, etag: string } } | null}
 */
export function getPortalAsset(pathname) {
  if (typeof pathname !== 'string') return null;
  const assets = getPortalAssets();
  if (pathname === assets.cssPath) {
    return { kind: 'css', contentType: 'text/css; charset=utf-8', bundle: assets.css };
  }
  if (pathname === assets.jsPath) {
    return { kind: 'js', contentType: 'text/javascript; charset=utf-8', bundle: assets.js };
  }
  if (pathname === assets.themePath) {
    return { kind: 'js', contentType: 'text/javascript; charset=utf-8', bundle: assets.themeBoot };
  }
  return null;
}

/** Full client script bundle source (used by tests and static analysis). */
export function getPortalScript() {
  return getPortalAssets().js.raw.toString('utf8');
}

/** Full client stylesheet source (used by tests and static analysis). */
export function getPortalStyles() {
  return getPortalAssets().css.raw.toString('utf8');
}

export function renderLandingHtml(route = 'overview') {
  const tab = normalizePortalRoute(route);
  const { body } = loadAssets();
  const portalAssets = getPortalAssets();
  const title = PORTAL_TITLES[tab] || PORTAL_TITLES.overview;
  // Mark the requested workspace so it is visible on the very first paint
  // (before the client bootstrap takes over). `applyTabView()` keeps the
  // marker in sync, so no route list has to be maintained in the stylesheet.
  const markedBody = body.replace(
    `<section id="tab-${tab}" class="tab-panel"`,
    `<section id="tab-${tab}" class="tab-panel is-route"`,
  );
  return `<!DOCTYPE html>
<html lang="zh-CN" data-route="${tab}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#0f172a" />
  <meta name="description" content="LinguaPulse 端云英语精听与口音评估平台：分级精听听写、音素级发音评测与严谨 CEFR 能力档案。" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%232563eb'/%3E%3Cpath d='M20 40V24h6a5 5 0 0 1 0 10h-6m6 0l7 6' stroke='%23fff' stroke-width='4' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" />
  <title>${title}</title>
  <script src="${portalAssets.themePath}"></script>
  <link rel="stylesheet" href="${portalAssets.cssPath}" />
</head>
<body data-tab="${tab}">
${markedBody}
<script src="${portalAssets.jsPath}" defer></script>
</body>
</html>`;
}

/**
 * Returns pre-compressed (Brotli + Gzip) buffers and a strong ETag for a
 * portal workspace route. Bundles are cached once per route per process.
 */
export function getLandingBundle(route = 'overview') {
  const tab = normalizePortalRoute(route);
  if (cachedBundles.has(tab)) return cachedBundles.get(tab);
  const html = renderLandingHtml(tab);
  const raw = Buffer.from(html, 'utf8');
  const etag = `"${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16)}"`;
  const bundle = encodeStaticBundle(raw, etag);
  cachedBundles.set(tab, bundle);
  return bundle;
}