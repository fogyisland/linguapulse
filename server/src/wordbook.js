/* ==========================================================================
   LinguaPulse Cloud — mistake wordbook sync model
   Shared by the JSON store and the MySQL store so both backends normalize
   and merge identically. The cloud keeps one row per user holding the full
   word list; clients PUT their local list and the server merges per word:

     - mistakes  → max(local, remote)
     - lastAt    → the newer ISO timestamp wins
     - mastered  → true when either side has marked it (never reverted by
                   a sync; mastery is an absorbing state)
     - dueDate   → the incoming (locally scheduled FSRS) value when present

   Merging on the server makes repeated PUTs idempotent and lets two
   devices converge without a clientId dance.
   ========================================================================== */
'use strict';

/** Hard ceiling for one user's wordbook — far above the portal's local 80. */
export const WORDBOOK_MAX = 500;

const WORD_PATTERN = /^[a-z0-9][a-z0-9'\- ]{0,38}[a-z0-9]$/;
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function normalizeIso(value, fallback) {
  const raw = String(value || '').trim();
  if (!ISO_PATTERN.test(raw)) return fallback;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : fallback;
}

function clampMistakes(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(99999, Math.round(n));
}

function normalizeWord(value) {
  const word = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return WORD_PATTERN.test(word) ? word : '';
}

/**
 * Normalizes one entry; returns null when the entry is unusable so callers
 * can simply drop malformed items instead of failing the whole request.
 */
export function normalizeWordbookEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const word = normalizeWord(entry.word);
  if (!word) return null;
  const mastered = entry.mastered === true;
  const masteredAt = mastered
    ? normalizeIso(entry.masteredAt, new Date().toISOString())
    : '';
  return {
    word,
    mistakes: clampMistakes(entry.mistakes),
    lastAt: normalizeIso(entry.lastAt, new Date().toISOString()),
    mastered,
    masteredAt,
    dueDate: normalizeIso(entry.dueDate, ''),
  };
}

/** Normalizes an arbitrary payload into a deduped, capped entry list. */
export function normalizeWordbookList(value) {
  const list = Array.isArray(value) ? value : [];
  const byWord = new Map();
  for (const raw of list) {
    const entry = normalizeWordbookEntry(raw);
    if (!entry) continue;
    const existing = byWord.get(entry.word);
    if (!existing) {
      byWord.set(entry.word, entry);
      continue;
    }
    // Same word twice inside one payload: fold them before the cloud merge.
    byWord.set(entry.word, mergeWordPair(existing, entry));
  }
  const merged = [...byWord.values()];
  // Newest activity first, then cap so a hostile payload cannot bloat the row.
  merged.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  return merged.slice(0, WORDBOOK_MAX);
}

/** Merges two normalized entries for the same word (see module header). */
function mergeWordPair(a, b) {
  const lastAt = a.lastAt >= b.lastAt ? a : b;
  const other = lastAt === a ? b : a;
  const mastered = a.mastered || b.mastered;
  const masteredDates = [a.masteredAt, b.masteredAt].filter(Boolean).sort();
  return {
    word: a.word,
    mistakes: Math.max(a.mistakes, b.mistakes),
    lastAt: lastAt.lastAt,
    mastered,
    masteredAt: mastered ? masteredDates[0] || lastAt.masteredAt : '',
    dueDate: lastAt.dueDate || other.dueDate || '',
  };
}

/**
 * Cloud-side merge: stored entries survive fields the client does not know
 * about, incoming entries refresh/extend them, and unknown words are added.
 */
export function mergeWordbookEntries(storedList, incomingList) {
  const stored = normalizeWordbookList(storedList);
  const incoming = normalizeWordbookList(incomingList);
  const byWord = new Map(stored.map((entry) => [entry.word, entry]));
  for (const entry of incoming) {
    const existing = byWord.get(entry.word);
    byWord.set(entry.word, existing ? mergeWordPair(existing, entry) : entry);
  }
  const merged = [...byWord.values()];
  merged.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  return merged.slice(0, WORDBOOK_MAX);
}

/** Stable view shape returned by GET and PUT for the portal client. */
export function wordbookView(doc) {
  if (!doc || typeof doc !== 'object') {
    return { words: [], updatedAt: null };
  }
  const words = Array.isArray(doc.words) ? doc.words : [];
  return {
    words: words.map((entry) => ({
      word: entry.word,
      mistakes: entry.mistakes,
      lastAt: entry.lastAt,
      mastered: entry.mastered === true,
      masteredAt: entry.masteredAt || '',
      dueDate: entry.dueDate || '',
    })),
    updatedAt: doc.updatedAt || null,
  };
}
