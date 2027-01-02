import zlib from 'node:zlib';

/**
 * Strips the IPv4-mapped IPv6 prefix (::ffff:127.0.0.1 -> 127.0.0.1) and trims.
 */
function normalizeIpAddress(value) {
  const raw = String(value === undefined || value === null ? '' : value).trim();
  if (!raw) return '';
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(raw);
  if (mapped) return mapped[1];
  if (raw.startsWith('[') && raw.includes(']')) {
    const inner = raw.slice(1, raw.indexOf(']'));
    return inner || raw;
  }
  return raw;
}

/**
 * True for loopback addresses (127.0.0.0/8, ::1).
 *
 * A loopback TCP peer can only be produced by a process on this very host,
 * so forwarded headers arriving from it are trustworthy by construction.
 */
function isLoopbackAddress(ip) {
  const address = normalizeIpAddress(ip);
  if (!address) return false;
  if (address === '::1' || address === '0:0:0:0:0:0:0:1') return true;
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(address);
}

/**
 * True for loopback / private-network addresses - the only peers whose
 * forwarded headers we may believe.
 */
function isPrivateAddress(ip) {
  const address = normalizeIpAddress(ip);
  if (!address) return false;
  if (isLoopbackAddress(address)) return true;
  if (address.startsWith('10.')) return true;
  if (address.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) return true;
  if (address.startsWith('169.254.')) return true;
  if (address.startsWith('::ffff:')) return isPrivateAddress(address.slice(7));
  // Unique local (fc00::/7) and link local (fe80::/10).
  if (/^f[cd][0-9a-f]{2}:/i.test(address)) return true;
  if (/^fe[89ab][0-9a-f]:/i.test(address)) return true;
  return false;
}

/** Header lookup that tolerates array values. */
function readHeader(req, name) {
  const value = req && req.headers ? req.headers[name] : '';
  if (Array.isArray(value)) return value.join(',');
  return String(value || '');
}

/**
 * Resolves the visitor's real IP address.
 *
 * Behind a reverse proxy the TCP peer is the proxy itself (127.0.0.1 on the
 * same host), so the real address only exists in the forwarded headers - but
 * those headers are supplied by the client unless the proxy overwrites them.
 *
 * Trust rules:
 *
 *   - A **loopback** peer (127.0.0.0/8 / ::1) can only be a process on this
 *     host, so its forwarded headers are believed - this covers the standard
 *     "nginx on the same machine" deployment with no configuration at all.
 *   - A **private-network** peer (another host inside the same VPC) is only
 *     believed when TRUST_PROXY=1 is set explicitly.
 *   - A **public** peer is never believed: a directly exposed server must not
 *     let a client dictate the address used for rate limiting and audit logs.
 *
 * The RIGHT-MOST X-Forwarded-For entry is used: nginx appends the address it
 * saw (proxy_add_x_forwarded_for), so the last entry is the one our own proxy
 * added while the left-most ones can be faked by the client. X-Real-IP is the
 * fallback.
 */
export function getClientIp(req) {
  const peer = normalizeIpAddress(req && req.socket ? req.socket.remoteAddress : '');
  const trustPrivatePeers = String(process.env.TRUST_PROXY || '') === '1';
  const trustedPeer = isLoopbackAddress(peer)
    || (trustPrivatePeers && isPrivateAddress(peer));
  if (trustedPeer) {
    const forwarded = readHeader(req, 'x-forwarded-for')
      .split(',')
      .map(normalizeIpAddress)
      .filter(Boolean);
    for (let index = forwarded.length - 1; index >= 0; index -= 1) {
      if (!isPrivateAddress(forwarded[index])) return forwarded[index];
    }
    const realIp = normalizeIpAddress(readHeader(req, 'x-real-ip'));
    if (realIp && !isPrivateAddress(realIp)) return realIp;
    if (forwarded.length) return forwarded[forwarded.length - 1];
    if (realIp) return realIp;
  }
  return peer || 'unknown';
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
