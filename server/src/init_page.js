import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

/**
 * Renders the first-run installer wizard served at `GET /init`.
 *
 * Assets live as plain files under `web_ui/init_*` and are cached and
 * pre-compressed in memory the same way as the main portal bundle.
 */
let cachedAssets = null;
let cachedBundle = null;

function loadAssets() {
  if (cachedAssets) return cachedAssets;
  const read = (file) => readFileSync(new URL(`./web_ui/${file}`, import.meta.url), 'utf8');
  cachedAssets = {
    styles: read('init_styles.css'),
    body: read('init_body.html'),
    script: read('init_client.js'),
  };
  return cachedAssets;
}

export function renderInitHtml() {
  const { styles, body, script } = loadAssets();
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#0f172a" />
  <meta name="robots" content="noindex,nofollow" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%232563eb'/%3E%3Cpath d='M20 40V24h6a5 5 0 0 1 0 10h-6m6 0l7 6' stroke='%23fff' stroke-width='4' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" />
  <title>LinguaPulse · 安装初始化向导</title>
  <style>${styles}</style>
</head>
<body>
${body}
<script>${script}</script>
</body>
</html>`;
}

/**
 * Returns pre-compressed (Brotli + Gzip) buffers and a strong ETag for `GET /init`.
 */
export function getInitBundle() {
  if (cachedBundle) return cachedBundle;
  const html = renderInitHtml();
  const raw = Buffer.from(html, 'utf8');
  const etag = `"${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16)}"`;
  cachedBundle = {
    raw,
    gzip: zlib.gzipSync(raw, { level: 6 }),
    br: zlib.brotliCompressSync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
    }),
    etag,
  };
  return cachedBundle;
}
