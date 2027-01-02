import zlib from 'node:zlib';

/**
 * Resolves the caller address used for rate limiting. Forwarded headers are
 * only honoured when TRUST_PROXY=1 (i.e. the service sits behind a trusted
 * reverse proxy on the same host), because they are trivially spoofable.
 */
export function getClientIp(req) {
  if (String(process.env.TRUST_PROXY || '') === '1') {
    const forwarded = String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim();
    if (forwarded) return forwarded;
  }
  return req.socket?.remoteAddress || 'unknown';
}

/**
 * Only explicitly allow-listed browser origins (ALLOWED_ORIGINS, comma
 * separated) receive CORS headers. Same-origin requests need no CORS headers,
 * and wildcard `*` is never emitted.
 */
export function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  let normalized;
  try {
    normalized = new URL(origin).origin.toLowerCase();
  } catch {
    return;
  }
  const allowed = new Set();
  for (const entry of String(process.env.ALLOWED_ORIGINS || '').split(',')) {
    const value = entry.trim();
    if (!value || value === '*') continue;
    try {
      allowed.add(new URL(value).origin.toLowerCase());
    } catch {
      console.error('[cors] Ignoring invalid ALLOWED_ORIGINS entry:', value);
    }
  }
  if (!allowed.has(normalized)) return;
  res.setHeader('Access-Control-Allow-Origin', normalized);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
}

export function sendJson(res, status, payload) {
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  const accept = String(res.req?.headers?.['accept-encoding'] || '');
  const baseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=31536000',
  };
  if (raw.length > 1024) {
    if (accept.includes('br')) {
      const compressed = zlib.brotliCompressSync(raw, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      });
      res.writeHead(status, {
        ...baseHeaders,
        'Content-Encoding': 'br',
        'Vary': 'Accept-Encoding',
        'Content-Length': compressed.length,
      });
      res.end(compressed);
      return;
    }
    if (accept.includes('gzip')) {
      const compressed = zlib.gzipSync(raw, { level: 5 });
      res.writeHead(status, {
        ...baseHeaders,
        'Content-Encoding': 'gzip',
        'Vary': 'Accept-Encoding',
        'Content-Length': compressed.length,
      });
      res.end(compressed);
      return;
    }
  }
  res.writeHead(status, {
    ...baseHeaders,
    'Content-Length': raw.length,
  });
  res.end(raw);
}

/** Escapes a single CSV cell (RFC 4180) and protects against formula injection. */
export function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

/** Sends a UTF-8 (BOM-prefixed) CSV attachment download with export metadata headers. */
export function sendCsv(res, filename, header, rows, meta = {}) {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(','));
  const raw = Buffer.from('\uFEFF' + lines.join('\r\n'), 'utf8');
  const headers = {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': raw.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Export-Rows': String(rows.length),
    'X-Export-Truncated': meta.truncated ? '1' : '0',
  };
  if (Number.isFinite(Number(meta.total))) {
    headers['X-Export-Total'] = String(Math.trunc(Number(meta.total)));
  }
  res.writeHead(200, headers);
  res.end(raw);
}

/** Reads an optional positive integer query parameter within [min, max]. */
export function positiveIntParam(url, key, fallback, min, max) {
  const raw = url.searchParams.get(key);
  if (raw === null || String(raw).trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  const limit = Math.max(1024, Number(maxBytes) || 2 * 1024 * 1024);
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        settled = true;
        chunks.length = 0;
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}

/**
 * Reads a raw request body (binary upload) with a hard size cap.
 *
 * When the cap is exceeded the request is *not* destroyed: the remaining
 * bytes are discarded so the client can still finish its upload and read the
 * 413 response instead of seeing a connection reset.
 */
export function readRawBody(req, maxBytes) {
  const limit = Math.max(1, Number(maxBytes) || 1024 * 1024);
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        settled = true;
        chunks.length = 0;
        reject(Object.assign(new Error(`文件超过 ${Math.floor(limit / (1024 * 1024))} MB 上限`), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    });
    req.on('error', (error) => {
      if (settled) return;
      settled = true;
      reject(Object.assign(new Error(error?.message || '读取请求体失败'), { statusCode: 400 }));
    });
  });
}

export function decodePathSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    console.error('[http] Invalid URL segment:', error?.message || error);
    return String(segment || '');
  }
}
