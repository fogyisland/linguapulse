import crypto from 'node:crypto';

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const LOGIN_MAX_FAILURES = 8;
export const LOGIN_IP_MAX_FAILURES = 100;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** Prefix that distinguishes hashed session tokens from legacy plaintext ones. */
export const SESSION_TOKEN_PREFIX = 'sha256:';

/** Placeholder salt used to equalise login timing for unknown usernames. */
const DUMMY_PASSWORD_SALT = '00000000000000000000000000000000';
const DUMMY_PASSWORD_HASH = crypto
  .scryptSync('timing-equaliser', DUMMY_PASSWORD_SALT, 64)
  .toString('hex');

/**
 * Checks the password policy shared by registration, password changes and
 * the installer admin step. The upper bound rejects multi-megabyte inputs
 * before they reach scrypt (CPU/RAM exhaustion) and keeps scrypt's input
 * handling predictable across platforms.
 *
 * @param {unknown} password
 * @returns {{ ok: boolean, error: string }}
 */
export function validatePassword(password) {
  const value = String(password ?? '');
  if (value.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `密码至少 ${MIN_PASSWORD_LENGTH} 位` };
  }
  if (value.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: `密码不能超过 ${MAX_PASSWORD_LENGTH} 位` };
  }
  return { ok: true, error: '' };
}

/** Creates a cryptographically strong bearer token. */
export function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Returns the value persisted for a session token. Only this digest is
 * stored in JSON/MySQL; the raw token exists solely in the client response,
 * so a database dump cannot be replayed as a live Bearer credential.
 *
 * @param {unknown} token
 * @returns {string}
 */
export function hashSessionToken(token) {
  const raw = String(token ?? '');
  if (!raw) return '';
  return (
    SESSION_TOKEN_PREFIX +
    crypto.createHash('sha256').update(raw, 'utf8').digest('hex')
  );
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export function isHashedSessionToken(value) {
  return typeof value === 'string' && value.startsWith(SESSION_TOKEN_PREFIX);
}

/**
 * Compares a stored session entry with a presented raw token. Hashed entries
 * are compared by digest; unprefixed entries are legacy plaintext sessions
 * that are upgraded on their next successful authentication.
 *
 * @param {unknown} storedValue
 * @param {unknown} presentedToken
 * @returns {boolean}
 */
export function sessionTokenMatches(storedValue, presentedToken) {
  if (typeof storedValue !== 'string' || !storedValue) return false;
  if (!presentedToken) return false;
  if (isHashedSessionToken(storedValue)) {
    return storedValue === hashSessionToken(presentedToken);
  }
  return storedValue === presentedToken;
}

/**
 * Runs the same scrypt work as a real password verification so a login for
 * an unknown username is not measurably faster than one for a known user.
 *
 * @param {unknown} password
 * @returns {false}
 */
export function dummyPasswordCheck(password) {
  const derived = crypto.scryptSync(String(password ?? ''), DUMMY_PASSWORD_SALT, 64);
  const stored = Buffer.from(DUMMY_PASSWORD_HASH, 'hex');
  if (derived.length === stored.length) {
    crypto.timingSafeEqual(derived, stored);
  }
  return false;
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
