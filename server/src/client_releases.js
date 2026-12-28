/**
 * Client release management for the LinguaPulse download page.
 *
 * Metadata (platform, version, filename, size, SHA-256, notes, publish state)
 * lives in `siteSettings.releases` (JSON file and MySQL share the same
 * `saveSiteSettings` / `getSiteSettings` contract). Binary installers are
 * streamed into `server/releases/` (override with CLIENT_RELEASES_DIR), hashed
 * while writing to a unique temp file and atomically renamed after the stream
 * completes. Uploads are capped at MAX_RELEASE_BYTES and never pass through
 * the 2 MB JSON body reader or the public `/assets/` whitelist.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const RELEASE_PLATFORMS = Object.freeze([
  'android-phone',
  'android-pad',
  'windows',
]);

export const RELEASE_PLATFORM_LABELS = Object.freeze({
  'android-phone': 'Android 手机',
  'android-pad': 'Android 平板',
  windows: 'Windows 客户端',
});

export const RELEASE_PLATFORM_HINTS = Object.freeze({
  'android-phone': 'Android 手机端 APK（arm64-v8a）',
  'android-pad': 'Android 平板端 APK（横屏/大屏布局）',
  windows: 'Windows 桌面端程序或压缩包',
});

export const MAX_RELEASE_BYTES = 200 * 1024 * 1024;

const PLATFORM_EXTENSIONS = Object.freeze({
  'android-phone': Object.freeze(['.apk']),
  'android-pad': Object.freeze(['.apk']),
  windows: Object.freeze(['.exe', '.msi', '.zip']),
});

export const RELEASE_EXTENSIONS = Object.freeze([
  '.apk',
  '.exe',
  '.msi',
  '.zip',
]);

const SAFE_FILENAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const SAFE_ID_RE = /^rel_[A-Za-z0-9-]{8,64}$/;
const SAFE_STORED_RE = /^rel_[A-Za-z0-9-]{8,64}\.(?:apk|exe|msi|zip)$/;

/** Resolves the binary storage directory (CLIENT_RELEASES_DIR or server/releases). */
export function releaseStorageDir(env = process.env) {
  const override = String(env?.CLIENT_RELEASES_DIR || '').trim();
  if (override) return path.resolve(override);
  return path.resolve(__dirname, '../releases');
}

/** Returns the download content type for a release file. */
export function releaseContentType(filename) {
  const ext = path.extname(String(filename || '')).toLowerCase();
  if (ext === '.apk') return 'application/vnd.android.package-archive';
  if (ext === '.exe' || ext === '.msi') {
    return 'application/vnd.microsoft.portable-executable';
  }
  if (ext === '.zip') return 'application/zip';
  return 'application/octet-stream';
}

/** Creates a collision-free, URL-safe release identifier. */
export function createReleaseId() {
  return 'rel_' + crypto.randomUUID();
}

/** Returns true when `value` is a plain object (not null, array or primitive). */
function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Parses boolean flags coming from query strings or JSON payloads. */
function parseBooleanFlag(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const text = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(text)) return true;
  if (['0', 'false', 'no', 'off'].includes(text)) return false;
  return null;
}

/** Validates a client-facing filename (no path separators, no `..`, whitelisted ext). */
function validateFilename(filename, platform) {
  if (!filename) return { ok: false, error: '请填写安装包文件名' };
  if (!SAFE_FILENAME_RE.test(filename) || filename.includes('..')) {
    return {
      ok: false,
      error: '文件名仅允许字母、数字、点、下划线和连字符，且不能包含路径',
    };
  }
  const ext = path.extname(filename).toLowerCase();
  if (!RELEASE_EXTENSIONS.includes(ext)) {
    return { ok: false, error: '仅支持 .apk、.exe、.msi 或 .zip 安装包' };
  }
  const allowed = PLATFORM_EXTENSIONS[platform];
  if (allowed && !allowed.includes(ext)) {
    return {
      ok: false,
      error: `${RELEASE_PLATFORM_LABELS[platform]} 仅支持 ${allowed.join(' / ')} 文件`,
    };
  }
  return { ok: true, ext };
}

/**
 * Normalizes release metadata from query parameters or a JSON patch.
 *
 * With `partial: true` only fields present on the input are validated and
 * returned; otherwise a complete upload record (platform, version, filename)
 * is required and optional fields receive defaults.
 */
export function normalizeReleaseMeta(input, { partial = false } = {}) {
  const source = isPlainObject(input) ? input : {};
  const has = (key) => Object.prototype.hasOwnProperty.call(source, key);
  const out = {};
  const missing = [];
  const readText = (key, maxLen) => {
    const raw = source[key];
    if (raw === undefined || raw === null) return '';
    const value = String(raw).trim();
    if (value.length > maxLen) return null;
    return value;
  };

  let platform = '';
  if (has('platform') || !partial) {
    platform = String(source.platform ?? '').trim().toLowerCase();
    if (!RELEASE_PLATFORMS.includes(platform)) {
      return {
        ok: false,
        error: '平台必须是 android-phone、android-pad 或 windows 之一',
      };
    }
    out.platform = platform;
  } else if (typeof source.platform === 'string') {
    platform = source.platform.trim().toLowerCase();
  }

  if (has('version') || !partial) {
    const version = readText('version', 40);
    if (version === null) return { ok: false, error: '版本号最多 40 个字符' };
    if (!version) {
      if (!partial) missing.push('版本号');
    } else if (/[\u0000-\u001f\u007f\s]/.test(version)) {
      return { ok: false, error: '版本号不能包含空白或控制字符' };
    } else {
      out.version = version;
    }
  }

  if (has('filename') || !partial) {
    const filename = readText('filename', 120);
    if (filename === null) return { ok: false, error: '文件名最多 120 个字符' };
    if (!filename) {
      if (!partial) missing.push('文件名');
    } else {
      const checked = validateFilename(filename, platform);
      if (!checked.ok) return { ok: false, error: checked.error };
      out.filename = filename;
    }
  }

  if (has('title') || !partial) {
    const title = readText('title', 80);
    if (title === null) return { ok: false, error: '标题最多 80 个字符' };
    out.title = title;
  }

  if (has('notes') || !partial) {
    const notes = readText('notes', 2000);
    if (notes === null) return { ok: false, error: '更新说明最多 2000 个字符' };
    out.notes = notes;
  }

  if (has('published') || !partial) {
    const published = parseBooleanFlag(source.published, true);
    if (published === null) {
      return { ok: false, error: 'published 必须是布尔值' };
    }
    out.published = published;
  }

  if (has('sortOrder') || !partial) {
    const rawSort = source.sortOrder;
    if (rawSort === undefined || rawSort === null || rawSort === '') {
      out.sortOrder = 0;
    } else {
      const numeric = Number(rawSort);
      if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
        return { ok: false, error: '排序值必须是整数' };
      }
      if (numeric < 0 || numeric > 9999) {
        return { ok: false, error: '排序值必须在 0–9999 之间' };
      }
      out.sortOrder = numeric;
    }
  }

  if (!partial && missing.length) {
    return { ok: false, error: `请填写${missing.join('、')}` };
  }
  if (partial && Object.keys(out).length === 0) {
    return { ok: false, error: '没有可更新的发布信息' };
  }
  return { ok: true, value: out };
}

/** Reads the raw array from site settings without trusting its shape. */
function storedReleasesFromSettings(settings) {
  const raw = settings && isPlainObject(settings) ? settings.releases : null;
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => isPlainObject(item) && SAFE_ID_RE.test(String(item.id || '')));
}

/** Returns every stored release record (including unpublished drafts). */
export async function listStoredReleases(store) {
  const settings = await store.getSiteSettings();
  return storedReleasesFromSettings(settings).map(normalizeStoredRecord);
}

/** Normalizes a stored record so corrupt fields cannot leak into responses. */
function normalizeStoredRecord(item) {
  const platform = RELEASE_PLATFORMS.includes(item.platform) ? item.platform : 'windows';
  const size = Number(item.size);
  return {
    id: String(item.id),
    platform,
    version: String(item.version || ''),
    title: String(item.title || ''),
    filename: String(item.filename || ''),
    storedName: SAFE_STORED_RE.test(String(item.storedName || ''))
      ? String(item.storedName)
      : '',
    size: Number.isFinite(size) && size >= 0 ? Math.trunc(size) : 0,
    sha256: /^[0-9a-f]{64}$/i.test(String(item.sha256 || ''))
      ? String(item.sha256).toLowerCase()
      : '',
    notes: String(item.notes || ''),
    published: item.published === true,
    sortOrder: Number.isInteger(Number(item.sortOrder)) ? Number(item.sortOrder) : 0,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : null,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null,
    publishedAt: typeof item.publishedAt === 'string' ? item.publishedAt : null,
  };
}

/** Persists the complete release metadata array through the store contract. */
export async function saveStoredReleases(store, items) {
  await store.saveSiteSettings({ releases: items });
  return items;
}

/** Finds one stored release record by id. */
export async function findStoredRelease(store, id) {
  const target = String(id || '');
  if (!SAFE_ID_RE.test(target)) return null;
  const items = await listStoredReleases(store);
  return items.find((item) => item.id === target) || null;
}

/** Sorts releases for display: pinned sortOrder first, then newest. */
export function sortReleases(items) {
  return [...items].sort((left, right) => {
    const orderDiff = (right.sortOrder || 0) - (left.sortOrder || 0);
    if (orderDiff !== 0) return orderDiff;
    const rightTime = Date.parse(right.createdAt || '') || 0;
    const leftTime = Date.parse(left.createdAt || '') || 0;
    return rightTime - leftTime;
  });
}

/** Admin-facing release view (includes draft state, never the disk path). */
export function adminReleaseView(item) {
  return {
    id: item.id,
    platform: item.platform,
    platformLabel: RELEASE_PLATFORM_LABELS[item.platform] || item.platform,
    version: item.version,
    title: item.title || `${RELEASE_PLATFORM_LABELS[item.platform] || item.platform} ${item.version}`,
    filename: item.filename,
    size: item.size,
    sha256: item.sha256,
    notes: item.notes,
    published: item.published,
    sortOrder: item.sortOrder,
    downloadUrl: item.published
      ? `/api/releases/${encodeURIComponent(item.id)}/download`
      : '',
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    publishedAt: item.publishedAt,
  };
}

/** Public release view used by `/api/releases` (published entries only). */
export function publicReleaseView(item) {
  return {
    id: item.id,
    platform: item.platform,
    platformLabel: RELEASE_PLATFORM_LABELS[item.platform] || item.platform,
    version: item.version,
    title: item.title || `${RELEASE_PLATFORM_LABELS[item.platform] || item.platform} ${item.version}`,
    filename: item.filename,
    size: item.size,
    sha256: item.sha256,
    notes: item.notes,
    publishedAt: item.publishedAt || item.createdAt || null,
    downloadUrl: `/api/releases/${encodeURIComponent(item.id)}/download`,
  };
}

/**
 * Resolves the on-disk path for a stored release, rejecting any stored name
 * that could escape the releases directory (defense in depth even though
 * stored names are generated server-side).
 */
export function resolveStoredReleasePath(item, env = process.env) {
  const dir = releaseStorageDir(env);
  const storedName = String(item?.storedName || '');
  if (!SAFE_STORED_RE.test(storedName)) return null;
  const resolved = path.resolve(dir, storedName);
  if (!resolved.startsWith(dir + path.sep)) return null;
  return { dir, resolved };
}

/**
 * Streams the request body to a temp file while computing SHA-256.
 * Enforces Content-Length (when supplied), the hard byte limit and a non-empty
 * payload. Resolves `{ ok: true, size, sha256 }` or rejects with a structured
 * error carrying `statusCode`.
 */
export function receiveReleaseUpload(req, tempPath, { maxBytes = MAX_RELEASE_BYTES } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let size = 0;
    let declared = null;
    const fail = (statusCode, message) => {
      if (settled) return;
      settled = true;
      const error = Object.assign(new Error(message), { statusCode });
      reject(error);
    };

    const rawLength = req.headers['content-length'];
    if (rawLength !== undefined) {
      const lengthText = String(rawLength).trim();
      if (!/^\d+$/.test(lengthText)) {
        fail(400, 'Content-Length 无效');
        return;
      }
      declared = Number(lengthText);
      if (!Number.isSafeInteger(declared) || declared <= 0) {
        fail(400, '安装包文件不能为空');
        return;
      }
      if (declared > maxBytes) {
        fail(413, `安装包不能超过 ${Math.floor(maxBytes / (1024 * 1024))} MB`);
        return;
      }
    }

    try {
      fs.mkdirSync(path.dirname(tempPath), { recursive: true });
    } catch (error) {
      console.error('[releases] Failed to create storage directory:', error?.message || error);
      fail(500, '无法创建安装包存储目录');
      return;
    }

    let out;
    try {
      out = fs.createWriteStream(tempPath, { flags: 'wx' });
    } catch (error) {
      console.error('[releases] Failed to open temp file:', error?.message || error);
      fail(500, '无法写入安装包临时文件');
      return;
    }
    const hash = crypto.createHash('sha256');

    const cleanupTemp = () => {
      try {
        fs.rmSync(tempPath, { force: true });
      } catch (error) {
        console.error('[releases] Failed to remove temp file:', error?.message || error);
      }
    };
    const cleanupAfterClose = () => {
      if (out.closed) cleanupTemp();
      else out.once('close', cleanupTemp);
    };
    const abortWrite = () => {
      if (out.closed || out.destroyed) {
        cleanupAfterClose();
        return;
      }
      out.once('close', cleanupTemp);
      out.destroy();
    };

    out.on('error', (error) => {
      console.error('[releases] Temp file write failed:', error?.message || error);
      abortWrite();
      fail(500, '写入安装包文件失败');
    });

    req.on('error', (error) => {
      console.error('[releases] Upload request stream failed:', error?.message || error);
      abortWrite();
      fail(400, '安装包上传中断');
    });

    req.on('aborted', () => {
      abortWrite();
      fail(400, '安装包上传中断');
    });

    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > maxBytes) {
        req.removeAllListeners('data');
        req.resume();
        abortWrite();
        fail(413, `安装包不能超过 ${Math.floor(maxBytes / (1024 * 1024))} MB`);
        return;
      }
      hash.update(chunk);
      if (!out.write(chunk)) {
        req.pause();
        out.once('drain', () => {
          if (!settled) req.resume();
        });
      }
    });

    req.on('end', () => {
      if (settled) return;
      out.end(() => {
        if (settled) return;
        if (size <= 0) {
          cleanupAfterClose();
          fail(400, '安装包文件不能为空');
          return;
        }
        if (declared !== null && size !== declared) {
          cleanupAfterClose();
          fail(400, '上传内容长度与 Content-Length 不一致');
          return;
        }
        settled = true;
        resolve({ ok: true, size, sha256: hash.digest('hex') });
      });
    });
  });
}

/**
 * Atomically moves a fully written temp file into its final release slot.
 * Returns `{ storedName, resolvedPath }`; the extension comes from the
 * validated display filename.
 */
export function commitReleaseFile(tempPath, id, filename, env = process.env) {
  const dir = releaseStorageDir(env);
  const ext = path.extname(String(filename || '')).toLowerCase();
  if (!RELEASE_EXTENSIONS.includes(ext)) {
    throw Object.assign(new Error('安装包文件类型无效'), { statusCode: 400 });
  }
  const storedName = `${id}${ext}`;
  if (!SAFE_STORED_RE.test(storedName)) {
    throw Object.assign(new Error('安装包存储名称无效'), { statusCode: 400 });
  }
  const resolvedPath = path.resolve(dir, storedName);
  if (!resolvedPath.startsWith(dir + path.sep)) {
    throw Object.assign(new Error('安装包存储路径无效'), { statusCode: 400 });
  }
  fs.renameSync(tempPath, resolvedPath);
  return { storedName, resolvedPath };
}

/** Removes the binary for a release record; missing files are tolerated. */
export function removeStoredReleaseFile(item, env = process.env) {
  const target = resolveStoredReleasePath(item, env);
  if (!target) return false;
  try {
    fs.rmSync(target.resolved, { force: true });
    return true;
  } catch (error) {
    console.error('[releases] Failed to remove release file:', error?.message || error);
    return false;
  }
}