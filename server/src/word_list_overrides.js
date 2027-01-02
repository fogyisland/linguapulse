/**
 * Pure helpers for the admin "词组 / 词表扩展" feature.
 *
 * Administrators extend the shipped word lists without redeploying: every
 * change is stored as an *override* (a patch on one entry of one list) or as a
 * brand-new admin-owned list. This module owns the normalisation, the
 * de-duplicating merge and the paste-import parser; storage lives in
 * `store.js` / `mysql_store.js` and the catalogue merge in `word_lists.js`.
 *
 * De-duplication rules ("针对已有的单词去重"):
 *   - a word that already exists in the target list is **merged**, never
 *     duplicated: translations / phrases / examples are unioned by content and
 *     phonetics only fill empty fields;
 *   - a phrase that already exists on that word is skipped (case-insensitive);
 *   - words that already exist in *other* lists are reported so the admin can
 *     see them, and can be skipped with `skipExistingWords`.
 */

export const OVERRIDE_LIMITS = Object.freeze({
  maxWordLength: 64,
  maxTextLength: 600,
  maxTranslations: 16,
  maxPhrases: 24,
  maxExamples: 10,
  maxBulkEntries: 2000,
  maxListIdLength: 64,
  maxTitleLength: 120,
});

/** Error carrying the HTTP status the API should answer with. */
export class WordListOverrideError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'WordListOverrideError';
    this.status = status;
  }
}

/** Case-insensitive key used to match a word across lists. */
export function wordKey(word) {
  return String(word || '').trim().toLowerCase();
}

function cleanText(value, field, max = OVERRIDE_LIMITS.maxTextLength) {
  const text = String(value === undefined || value === null ? '' : value).trim();
  if (text.length > max) {
    throw new WordListOverrideError(`${field} 超过 ${max} 字符`);
  }
  return text;
}

/**
 * Validates one incoming entry payload.
 *
 * A payload may carry only phrases (extending an existing word), only
 * translations (adding a new word) or any mix of the three.
 *
 * @param {object} raw
 * @returns {{ phonetic: string, phoneticUk: string, phoneticUs: string,
 *   translations: {pos: string, mean: string}[], phrases: {phrase: string, mean: string}[],
 *   examples: {en: string, zh: string}[] }}
 */
export function normalizeEntryPayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new WordListOverrideError('词条必须是对象');
  }
  const translations = [];
  for (const item of Array.isArray(raw.translations) ? raw.translations : []) {
    const mean = cleanText(item && item.mean, '释义');
    if (!mean) continue;
    const pos = cleanText(item && item.pos, '词性', 24);
    const key = `${pos}|${mean.toLowerCase()}`;
    if (translations.some((entry) => entry.key === key)) continue;
    translations.push({ pos, mean, key });
    if (translations.length >= OVERRIDE_LIMITS.maxTranslations) break;
  }

  const phrases = [];
  for (const item of Array.isArray(raw.phrases) ? raw.phrases : []) {
    const phrase = cleanText(item && item.phrase, '词组', 160);
    const mean = cleanText(item && item.mean, '词组释义', 240);
    if (!phrase || !mean) {
      if (phrase && !mean) {
        throw new WordListOverrideError(`词组「${phrase}」缺少释义（用 词组=释义 书写）`);
      }
      continue;
    }
    const key = phrase.toLowerCase();
    if (phrases.some((entry) => entry.key === key)) continue;
    phrases.push({ phrase, mean, key });
    if (phrases.length >= OVERRIDE_LIMITS.maxPhrases) break;
  }

  const examples = [];
  for (const item of Array.isArray(raw.examples) ? raw.examples : []) {
    const en = cleanText(item && item.en, '例句');
    if (!en) continue;
    const zh = cleanText(item && item.zh, '例句翻译');
    const key = en.toLowerCase();
    if (examples.some((entry) => entry.key === key)) continue;
    examples.push({ en, zh, key });
    if (examples.length >= OVERRIDE_LIMITS.maxExamples) break;
  }

  const payload = {
    phonetic: cleanText(raw.phonetic, '音标', 80),
    phoneticUk: cleanText(raw.phoneticUk, '英音音标', 80),
    phoneticUs: cleanText(raw.phoneticUs, '美音音标', 80),
    translations: translations.map(({ pos, mean }) => ({ pos, mean })),
    phrases: phrases.map(({ phrase, mean }) => ({ phrase, mean })),
    examples: examples.map(({ en, zh }) => ({ en, zh })),
  };

  if (
    !payload.translations.length &&
    !payload.phrases.length &&
    !payload.examples.length &&
    !payload.phonetic &&
    !payload.phoneticUk &&
    !payload.phoneticUs
  ) {
    throw new WordListOverrideError('词条至少需要释义、词组、例句或音标之一');
  }
  return payload;
}

/** Normalises the word itself (used for both overrides and new entries). */
export function normalizeWord(raw) {
  const word = cleanText(raw, '单词', OVERRIDE_LIMITS.maxWordLength);
  if (!word) throw new WordListOverrideError('缺少单词');
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,'’'\-]*$/u.test(word)) {
    throw new WordListOverrideError(`单词包含非法字符：${word}`);
  }
  return word;
}

function unionByKey(base, patch, limit) {
  const out = [];
  const seen = new Set();
  for (const item of [...base, ...patch]) {
    const key = item.key !== undefined ? item.key : String(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

const translationKey = (item) => `${item.pos}|${String(item.mean).toLowerCase()}`;
const phraseKey = (item) => String(item.phrase).toLowerCase();
const exampleKey = (item) => String(item.en).toLowerCase();

/**
 * Merges a patch into an existing entry payload without ever duplicating
 * content. Phonetics only fill fields the base entry left empty, so shipped
 * data is never silently overwritten.
 */
export function mergeEntryPayload(base, patch) {
  const basePayload = base || {};
  return {
    phonetic: basePayload.phonetic || patch.phonetic || '',
    phoneticUk: basePayload.phoneticUk || patch.phoneticUk || '',
    phoneticUs: basePayload.phoneticUs || patch.phoneticUs || '',
    translations: unionByKey(
      (basePayload.translations || []).map((item) => ({ ...item, key: translationKey(item) })),
      (patch.translations || []).map((item) => ({ ...item, key: translationKey(item) })),
      OVERRIDE_LIMITS.maxTranslations,
    ).map(({ pos, mean }) => ({ pos, mean })),
    phrases: unionByKey(
      (basePayload.phrases || []).map((item) => ({ ...item, key: phraseKey(item) })),
      (patch.phrases || []).map((item) => ({ ...item, key: phraseKey(item) })),
      OVERRIDE_LIMITS.maxPhrases,
    ).map(({ phrase, mean }) => ({ phrase, mean })),
    examples: unionByKey(
      (basePayload.examples || []).map((item) => ({ ...item, key: exampleKey(item) })),
      (patch.examples || []).map((item) => ({ ...item, key: exampleKey(item) })),
      OVERRIDE_LIMITS.maxExamples,
    ).map(({ en, zh }) => ({ en, zh })),
  };
}

/** Counts what a merge actually added, for the import report. */
export function diffPayload(before, after) {
  const count = (list) => (Array.isArray(list) ? list.length : 0);
  return {
    translations: Math.max(0, count(after.translations) - count(before.translations)),
    phrases: Math.max(0, count(after.phrases) - count(before.phrases)),
    examples: Math.max(0, count(after.examples) - count(before.examples)),
  };
}

function splitList(value) {
  return String(value || '')
    .split(/[;；]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Parses one pasted import line:
 *
 *   单词 | 词性. 释义；词性. 释义 | 词组=释义；词组=释义 | 英文例句=中文
 *
 * Fields after the word are optional, `|` and tab both work, and a line
 * starting with `#` is a comment.
 */
function parseBulkLine(line) {
  const fields = line.split(/\||\t/).map((item) => item.trim());
  const word = normalizeWord(fields[0]);

  const translations = [];
  for (const chunk of splitList(fields[1])) {
    const match = /^([a-z]{1,12}\.)\s*(.+)$/i.exec(chunk);
    translations.push(
      match
        ? { pos: match[1], mean: match[2].trim() }
        : { pos: '', mean: chunk },
    );
  }

  const phrases = [];
  for (const chunk of splitList(fields[2])) {
    const match = /^(.+?)\s*[=:：]\s*(.+)$/.exec(chunk);
    if (!match) {
      throw new WordListOverrideError(`词组「${chunk}」缺少释义（用 词组=释义 书写）`);
    }
    phrases.push({ phrase: match[1].trim(), mean: match[2].trim() });
  }

  const examples = [];
  for (const chunk of splitList(fields[3])) {
    const match = /^(.+?)\s*[=：]\s*(.*)$/.exec(chunk);
    if (match) examples.push({ en: match[1].trim(), zh: match[2].trim() });
    else examples.push({ en: chunk, zh: '' });
  }

  return {
    word,
    payload: normalizeEntryPayload({
      translations,
      phrases,
      examples,
      phonetic: fields[4] || '',
    }),
  };
}

/**
 * Parses pasted import content: either a JSON array of entries or the
 * pipe-separated line format. Invalid lines are reported, never thrown.
 *
 * @param {string} text
 * @returns {{ entries: {word: string, payload: object, line: number}[], errors: {line: number, message: string}[] }}
 */
export function parseBulkText(text) {
  const raw = String(text || '').trim();
  if (!raw) throw new WordListOverrideError('导入内容为空');
  const entries = [];
  const errors = [];

  if (raw.startsWith('[')) {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      throw new WordListOverrideError(`JSON 解析失败：${err.message}`);
    }
    if (!Array.isArray(parsed)) throw new WordListOverrideError('JSON 导入需要数组');
    parsed.forEach((item, index) => {
      try {
        entries.push({
          word: normalizeWord(item && item.word),
          payload: normalizeEntryPayload(item),
          line: index + 1,
        });
      } catch (err) {
        errors.push({ line: index + 1, message: err.message });
      }
    });
  } else {
    const lines = raw.split(/\r?\n/);
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      try {
        const parsed = parseBulkLine(trimmed);
        entries.push({ ...parsed, line: index + 1 });
      } catch (err) {
        errors.push({ line: index + 1, message: err.message });
      }
    });
  }

  if (entries.length > OVERRIDE_LIMITS.maxBulkEntries) {
    throw new WordListOverrideError(
      `单次最多导入 ${OVERRIDE_LIMITS.maxBulkEntries} 条，当前 ${entries.length} 条`,
    );
  }
  return { entries, errors };
}

/** Validates the metadata of an admin-created word list. */
export function normalizeCustomList(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new WordListOverrideError('词表必须是对象');
  }
  const id = String(raw.id || '').trim();
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(id)) {
    throw new WordListOverrideError('词表 id 只能包含小写字母、数字与连字符（2-64 位）');
  }
  const stage = String(raw.stage || id).trim();
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(stage)) {
    throw new WordListOverrideError('学段标识只能包含小写字母、数字与连字符');
  }
  const title = cleanText(raw.title, '词表标题', OVERRIDE_LIMITS.maxTitleLength);
  if (!title) throw new WordListOverrideError('词表标题不能为空');
  return {
    id,
    title,
    subtitle: cleanText(raw.subtitle, '词表简介', 400),
    stage,
    stageLabel: cleanText(raw.stageLabel, '学段名称', 40) || title,
    targetWords: Math.max(0, Math.min(200000, Number(raw.targetWords) || 0)),
    sortOrder: Math.max(0, Math.min(9999, Number(raw.sortOrder) || 100)),
  };
}
