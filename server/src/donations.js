/**
 * Donation records: portal pledges confirmed by the administrator.
 *
 * A visitor submits a pledge (amount + optional nickname + message) after
 * transferring money via the WeChat QR code; the record stays `pending`
 * until an administrator confirms it, which publishes it on the leaderboard
 * and adds it to the goal progress. Administrators can also register
 * offline donations directly (`source: 'admin'`, confirmed immediately).
 *
 * Amounts are stored as integer cents (人民币分) everywhere to avoid float
 * drift; the web layers convert to yuan only for display.
 */

export const DONATION_STATUSES = Object.freeze(['pending', 'confirmed', 'rejected']);

export const DONATION_SOURCES = Object.freeze(['portal', 'admin']);

/** Minimum pledge: ¥1 (100 cents). */
export const MIN_DONATION_CENTS = 100;

/** Maximum single record: ¥100,000 (10,000,000 cents). */
export const MAX_DONATION_CENTS = 10_000_000;

/** Maximum goal amount: ¥1,000,000 (100,000,000 cents). */
export const MAX_DONATION_GOAL_CENTS = 100_000_000;

export const MAX_DONATION_NICKNAME = 24;
export const MAX_DONATION_MESSAGE = 60;
export const MAX_DONATION_NOTE = 200;
export const MAX_DONATION_GOAL_NOTE = 60;

/** Default display name for anonymous supporters (applied at render time). */
export const DONATION_ANONYMOUS_LABEL = '爱心人士';

const PUBLIC_FIELDS = Object.freeze([
  'id',
  'amountCents',
  'nickname',
  'message',
  'status',
  'confirmedAt',
  'createdAt',
]);

/** Converts integer cents to a yuan number for display. */
export function centsToYuan(cents) {
  const safe = Math.max(0, Math.trunc(Number(cents) || 0));
  return Math.round(safe) / 100;
}

/**
 * Validates and normalizes a portal donation submission.
 *
 * @param {unknown} body Raw JSON body.
 * @returns {{ ok: boolean, error?: string, donation?: object }}
 */
export function normalizeDonationSubmit(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const amountResult = normalizeAmountCents(body.amountCents, body.amount);
  if (!amountResult.ok) return amountResult;
  const nicknameResult = normalizeNickname(body.nickname);
  if (!nicknameResult.ok) return nicknameResult;
  const messageResult = normalizeMessage(body.message);
  if (!messageResult.ok) return messageResult;
  return {
    ok: true,
    donation: {
      amountCents: amountResult.amountCents,
      nickname: nicknameResult.nickname,
      message: messageResult.message,
    },
  };
}

/**
 * Validates an administrator-side create payload (manual / offline entry).
 *
 * Administrators record donations that already happened, so records are
 * created in the `confirmed` state unless `confirmed: false` is passed.
 *
 * @param {unknown} body Raw JSON body.
 * @returns {{ ok: boolean, error?: string, donation?: object }}
 */
export function normalizeDonationAdminCreate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const amountResult = normalizeAmountCents(body.amountCents, body.amount);
  if (!amountResult.ok) return amountResult;
  const nicknameResult = normalizeNickname(body.nickname);
  if (!nicknameResult.ok) return nicknameResult;
  const messageResult = normalizeMessage(body.message);
  if (!messageResult.ok) return messageResult;
  const noteResult = normalizeNote(body.note);
  if (!noteResult.ok) return noteResult;
  return {
    ok: true,
    donation: {
      amountCents: amountResult.amountCents,
      nickname: nicknameResult.nickname,
      message: messageResult.message,
      note: noteResult.note,
      confirmed: body.confirmed === undefined ? true : Boolean(body.confirmed),
    },
  };
}

/**
 * Validates an administrator patch (status transitions, note and content
 * corrections) before it reaches the store.
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, patch?: object }}
 */
export function normalizeDonationAdminPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  if (patch.status !== undefined) {
    const status = String(patch.status || '').trim().toLowerCase();
    if (!DONATION_STATUSES.includes(status)) {
      return { ok: false, error: '捐赠状态无效' };
    }
    out.status = status;
  }
  if (patch.nickname !== undefined) {
    const nicknameResult = normalizeNickname(patch.nickname);
    if (!nicknameResult.ok) return nicknameResult;
    out.nickname = nicknameResult.nickname;
  }
  if (patch.message !== undefined) {
    const messageResult = normalizeMessage(patch.message);
    if (!messageResult.ok) return messageResult;
    out.message = messageResult.message;
  }
  if (patch.note !== undefined) {
    const noteResult = normalizeNote(patch.note);
    if (!noteResult.ok) return noteResult;
    out.note = noteResult.note;
  }
  if (patch.amountCents !== undefined || patch.amount !== undefined) {
    const amountResult = normalizeAmountCents(patch.amountCents, patch.amount);
    if (!amountResult.ok) return amountResult;
    out.amountCents = amountResult.amountCents;
  }
  return { ok: true, patch: out };
}

/**
 * Validates the donation goal settings (server cost target).
 *
 * @param {unknown} value Goal amount in cents.
 * @returns {{ ok: boolean, error?: string, goalCents?: number }}
 */
export function normalizeDonationGoalCents(value) {
  const cents = Math.trunc(Number(value));
  if (!Number.isFinite(cents)) return { ok: false, error: '目标金额必须是数字' };
  if (cents < 0 || cents > MAX_DONATION_GOAL_CENTS) {
    return { ok: false, error: `目标金额必须在 0 ~ ${MAX_DONATION_GOAL_CENTS / 100} 元之间` };
  }
  return { ok: true, goalCents: cents };
}

/** Validates the optional goal label shown next to the progress bar. */
export function normalizeDonationGoalNote(value) {
  const note = String(value ?? '').trim();
  if (note.length > MAX_DONATION_GOAL_NOTE) {
    return { ok: false, error: `目标说明最多 ${MAX_DONATION_GOAL_NOTE} 个字符` };
  }
  return { ok: true, goalNote: note };
}

/**
 * Simple per-IP rate limiter for the public pledge endpoint.
 *
 * Keeps a fixed-size sliding window in memory; entries are pruned lazily on
 * each check so no timers are required.
 */
export class DonationRateLimiter {
  /**
   * @param {number} maxHits Maximum submissions per window per IP.
   * @param {number} windowMs Window length in milliseconds.
   * @param {number} maxIps Maximum tracked IPs before the oldest are evicted.
   */
  constructor(maxHits = 5, windowMs = 60 * 60 * 1000, maxIps = 2000) {
    this.maxHits = Math.max(1, Math.trunc(maxHits));
    this.windowMs = Math.max(1000, Math.trunc(windowMs));
    this.maxIps = Math.max(10, Math.trunc(maxIps));
    /** @type {Map<string, number[]>} */
    this.hits = new Map();
  }

  /**
   * Records one hit and reports whether it is allowed.
   *
   * @param {string} ip Client IP (already normalized by the caller).
   * @returns {boolean} true when the submission may proceed.
   */
  allow(ip) {
    const key = String(ip || 'unknown').slice(0, 64);
    const now = Date.now();
    if (this.hits.size > this.maxIps) {
      for (const [existingKey, stamps] of this.hits) {
        if (!stamps.some((stamp) => now - stamp < this.windowMs)) {
          this.hits.delete(existingKey);
        }
        if (this.hits.size <= this.maxIps / 2) break;
      }
    }
    const stamps = (this.hits.get(key) || []).filter(
      (stamp) => now - stamp < this.windowMs,
    );
    if (stamps.length >= this.maxHits) {
      this.hits.set(key, stamps);
      return false;
    }
    stamps.push(now);
    this.hits.set(key, stamps);
    return true;
  }
}

/** Public view of a donation record (leaderboard / status tracker). */
export function donationPublicView(record) {
  if (!record || typeof record !== 'object') return null;
  const view = {};
  for (const key of PUBLIC_FIELDS) {
    view[key] = record[key] ?? (key === 'status' ? 'pending' : null);
  }
  view.amount = centsToYuan(view.amountCents);
  return view;
}

/** Administrator view: everything, including internal notes. */
export function donationAdminView(record) {
  if (!record || typeof record !== 'object') return null;
  return {
    ...donationPublicView(record),
    note: String(record.note || ''),
    source: DONATION_SOURCES.includes(record.source) ? record.source : 'portal',
    createdBy: record.createdBy || null,
    updatedAt: record.updatedAt || record.createdAt || '',
  };
}

/* ---------- internal normalization helpers ---------- */

function normalizeAmountCents(amountCents, amountYuan) {
  let cents;
  if (amountCents !== undefined && amountCents !== null && amountCents !== '') {
    cents = Math.trunc(Number(amountCents));
  } else if (amountYuan !== undefined && amountYuan !== null && amountYuan !== '') {
    const yuan = Number(amountYuan);
    if (!Number.isFinite(yuan)) return { ok: false, error: '捐赠金额必须是数字' };
    cents = Math.round(yuan * 100);
  } else {
    return { ok: false, error: '请填写捐赠金额' };
  }
  if (!Number.isFinite(cents)) return { ok: false, error: '捐赠金额必须是数字' };
  if (cents < MIN_DONATION_CENTS) {
    return { ok: false, error: `单笔捐赠不能低于 ${MIN_DONATION_CENTS / 100} 元` };
  }
  if (cents > MAX_DONATION_CENTS) {
    return { ok: false, error: `单笔捐赠不能超过 ${MAX_DONATION_CENTS / 100} 元` };
  }
  return { ok: true, amountCents: cents };
}

function normalizeNickname(value) {
  const nickname = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (nickname.length > MAX_DONATION_NICKNAME) {
    return { ok: false, error: `昵称最多 ${MAX_DONATION_NICKNAME} 个字符` };
  }
  return { ok: true, nickname };
}

function normalizeMessage(value) {
  const message = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (message.length > MAX_DONATION_MESSAGE) {
    return { ok: false, error: `留言最多 ${MAX_DONATION_MESSAGE} 个字符` };
  }
  return { ok: true, message };
}

function normalizeNote(value) {
  const note = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (note.length > MAX_DONATION_NOTE) {
    return { ok: false, error: `管理员备注最多 ${MAX_DONATION_NOTE} 个字符` };
  }
  return { ok: true, note: note };
}
