import crypto from 'node:crypto';

export const MIN_PASSWORD_LENGTH = 8;
export const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const LOGIN_MAX_FAILURES = 8;
export const LOGIN_IP_MAX_FAILURES = 100;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/**
 * Checks the minimum password policy shared by registration, password changes
 * and the installer admin step.
 *
 * @param {unknown} password
 * @returns {{ ok: boolean, error: string }}
 */
export function validatePassword(password) {
  const value = String(password ?? '');
  if (value.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `密码至少 ${MIN_PASSWORD_LENGTH} 位` };
  }
  return { ok: true, error: '' };
}

/** Creates a cryptographically strong bearer token. */
export function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Returns the ISO timestamp when a newly issued session token expires.
 *
 * @param {number} [now]
 * @returns {string}
 */
export function tokenExpiryFromNow(now = Date.now()) {
  return new Date(now + TOKEN_TTL_MS).toISOString();
}

/**
 * Missing, malformed or past expiries are all treated as expired so legacy
 * tokens without an expiry cannot live forever.
 *
 * @param {string | null | undefined} expiresAt
 * @param {number} [now]
 * @returns {boolean}
 */
export function isTokenExpired(expiresAt, now = Date.now()) {
  if (!expiresAt) return true;
  const parsed = Date.parse(expiresAt);
  if (!Number.isFinite(parsed)) return true;
  return parsed <= now;
}

/**
 * In-memory failed-login throttle. Entries are bounded and pruned by window so
 * a public server cannot be memory-exhausted through random usernames.
 */
export class LoginRateLimiter {
  constructor({
    maxFailures = LOGIN_MAX_FAILURES,
    ipMaxFailures = LOGIN_IP_MAX_FAILURES,
    windowMs = LOGIN_WINDOW_MS,
    maxKeys = 20000,
  } = {}) {
    this.maxFailures = maxFailures;
    this.ipMaxFailures = ipMaxFailures;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
    this.buckets = new Map();
  }

  _isExpired(bucket, now) {
    return now - bucket.firstAt >= this.windowMs;
  }

  _prune(now) {
    for (const [key, bucket] of this.buckets) {
      if (this._isExpired(bucket, now)) this.buckets.delete(key);
    }
    while (this.buckets.size > this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey === undefined) break;
      this.buckets.delete(oldestKey);
    }
  }

  /**
   * @param {{ key: string, max: number }[]} entries
   * @returns {{ allowed: boolean, retryAfterSeconds: number }}
   */
  check(entries) {
    const now = Date.now();
    let retryAfterSeconds = 0;
    for (const { key, max } of entries) {
      const bucket = this.buckets.get(key);
      if (!bucket) continue;
      if (this._isExpired(bucket, now)) {
        this.buckets.delete(key);
        continue;
      }
      if (bucket.failures >= max) {
        const retry = Math.ceil((bucket.firstAt + this.windowMs - now) / 1000);
        if (retry > retryAfterSeconds) retryAfterSeconds = retry;
      }
    }
    return { allowed: retryAfterSeconds === 0, retryAfterSeconds };
  }

  /**
   * @param {{ key: string, max: number }[]} entries
   */
  recordFailure(entries) {
    const now = Date.now();
    for (const { key } of entries) {
      const bucket = this.buckets.get(key);
      if (!bucket || this._isExpired(bucket, now)) {
        this.buckets.set(key, { firstAt: now, failures: 1 });
      } else {
        bucket.failures += 1;
      }
    }
    this._prune(now);
  }

  reset(key) {
    this.buckets.delete(key);
  }
}
