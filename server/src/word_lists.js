/**
 * Word-list catalogue for the LinguaPulse portal "词表" workspace.
 *
 * Two curated lists are shipped with the server (初中英语 3000 词 /
 * 高中英语 5000 词). They are produced by `scripts/import_word_lists.mjs`
 * from the open-source dataset `KyleBing/english-vocabulary`
 * (BSD-3-Clause) and stored as plain JSON so the deployment package stays
 * self-contained and works without any network access:
 *
 *   data/wordlists/index.json   catalogue metadata (ids, counts, letters)
 *   data/wordlists/junior.json  normalised entries of the junior list
 *   data/wordlists/senior.json  normalised entries of the senior list
 *
 * The data directory can be overridden with `WORD_LISTS_DIR`. Files are read
 * lazily and cached per directory; a broken or missing file is reported
 * through the catalogue response (`available` / `warnings`) instead of being
 * swallowed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const INDEX_FILE = 'index.json';
const DEFAULT_PAGE_SIZE = 40;
const MAX_PAGE_SIZE = 100;

/** Cached catalogue per resolved data directory. */
const catalogueCache = new Map();

/** Resolves the word-list data directory (WORD_LISTS_DIR or server/data/wordlists). */
export function wordListsDir(env = process.env) {
  const override = String(env?.WORD_LISTS_DIR || '').trim();
  if (override) return path.resolve(override);
  return path.resolve(__dirname, '../data/wordlists');
}

/** Validates one catalogue record coming from `index.json`. */
function normalizeCatalogueEntry(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('目录条目必须是对象');
  }
  const id = String(raw.id || '').trim();
  const file = String(raw.file || '').trim();
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(id)) {
    throw new Error(`目录条目 id 非法: ${id || '(空)'}`);
  }
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(file) || file.includes('..')) {
    throw new Error(`目录条目 file 非法: ${file || '(空)'}`);
  }
  const letters = Array.isArray(raw.letters)
    ? raw.letters
      .map((item) => ({
        letter: String(item && item.letter ? item.letter : '').toLowerCase(),
        count: Number(item && item.count) || 0,
      }))
      .filter((item) => /^[a-z]$/.test(item.letter))
    : [];
  return {
    id,
    title: String(raw.title || id),
    subtitle: String(raw.subtitle || ''),
    stage: String(raw.stage || ''),
    stageLabel: String(raw.stageLabel || ''),
    targetWords: Number(raw.targetWords) || 0,
    total: Number(raw.total) || 0,
    letters,
    file,
    sha256: String(raw.sha256 || ''),
    source: raw.source && typeof raw.source === 'object' ? raw.source : {},
  };
}

/**
 * Loads (and caches) the catalogue plus every word list.
 *
 * @param {string} [dir] Data directory; defaults to `wordListsDir()`.
 */
export function loadWordLists(dir = wordListsDir()) {
  const cached = catalogueCache.get(dir);
  if (cached) return cached;
  const state = { dir, available: false, warnings: [], lists: new Map(), catalogue: [] };
  const indexPath = path.join(dir, INDEX_FILE);
  if (!fs.existsSync(indexPath)) {
    state.warnings.push(`词表目录索引缺失: ${indexPath}`);
    catalogueCache.set(dir, state);
    return state;
  }
  let index;
  try {
    index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  } catch (err) {
    state.warnings.push(`词表目录索引无法解析: ${err.message}`);
    catalogueCache.set(dir, state);
    return state;
  }
  const rawLists = Array.isArray(index && index.lists) ? index.lists : [];
  if (rawLists.length === 0) {
    state.warnings.push('词表目录索引为空');
    catalogueCache.set(dir, state);
    return state;
  }
  for (const rawEntry of rawLists) {
    let entry;
    try {
      entry = normalizeCatalogueEntry(rawEntry);
    } catch (err) {
      state.warnings.push(`跳过非法目录条目: ${err.message}`);
      continue;
    }
    const filePath = path.join(dir, entry.file);
    if (!fs.existsSync(filePath)) {
      state.warnings.push(`词表文件缺失: ${entry.file}`);
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      state.warnings.push(`词表文件无法解析: ${entry.file} (${err.message})`);
      continue;
    }
    const entries = Array.isArray(payload && payload.entries) ? payload.entries : [];
    if (entries.length === 0) {
      state.warnings.push(`词表文件没有词条: ${entry.file}`);
      continue;
    }
    const prepared = entries.map((item) => prepareEntry(item));
    state.lists.set(entry.id, {
      ...entry,
      total: entry.total || prepared.length,
      entries: prepared,
    });
    state.catalogue.push(entry);
  }
  state.available = state.catalogue.length > 0;
  catalogueCache.set(dir, state);
  return state;
}

/** Normalises one stored entry into the shape the portal consumes. */
function prepareEntry(raw) {
  const word = String(raw && raw.word ? raw.word : '');
  const translations = Array.isArray(raw && raw.translations)
    ? raw.translations
      .map((item) => ({
        pos: String(item && item.pos ? item.pos : ''),
        mean: String(item && item.mean ? item.mean : ''),
      }))
      .filter((item) => item.mean)
    : [];
  const phrases = Array.isArray(raw && raw.phrases)
    ? raw.phrases
      .map((item) => ({
        phrase: String(item && item.phrase ? item.phrase : ''),
        mean: String(item && item.mean ? item.mean : ''),
      }))
      .filter((item) => item.phrase && item.mean)
    : [];
  const examples = Array.isArray(raw && raw.examples)
    ? raw.examples
      .map((item) => ({
        en: String(item && item.en ? item.en : ''),
        zh: String(item && item.zh ? item.zh : ''),
      }))
      .filter((item) => item.en)
    : [];
  return {
    word,
    search: word.toLowerCase(),
    phonetic: String(raw && raw.phonetic ? raw.phonetic : ''),
    phoneticUk: String(raw && raw.phoneticUk ? raw.phoneticUk : ''),
    phoneticUs: String(raw && raw.phoneticUs ? raw.phoneticUs : ''),
    translations,
    phrases,
    examples,
  };
}

/** Public (JSON-safe) view of one entry. */
function publicEntry(entry) {
  return {
    word: entry.word,
    phonetic: entry.phonetic,
    phoneticUk: entry.phoneticUk,
    phoneticUs: entry.phoneticUs,
    translations: entry.translations,
    phrases: entry.phrases,
    examples: entry.examples,
  };
}

/** Public (JSON-safe) view of one catalogue entry. */
function publicCatalogueEntry(entry) {
  return {
    id: entry.id,
    title: entry.title,
    subtitle: entry.subtitle,
    stage: entry.stage,
    stageLabel: entry.stageLabel,
    targetWords: entry.targetWords,
    total: entry.total,
    letters: entry.letters,
    source: {
      repo: String(entry.source.repo || ''),
      license: String(entry.source.license || ''),
      importedAt: String(entry.source.importedAt || ''),
      commit: String(entry.source.commit || ''),
    },
  };
}

/**
 * Returns the public catalogue of available word lists.
 *
 * @returns {{ available: boolean, warnings: string[], lists: object[] }}
 */
export function wordListCatalog(env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  return {
    available: state.available,
    warnings: state.warnings.slice(),
    lists: state.catalogue.map(publicCatalogueEntry),
  };
}

/**
 * Returns one word list with its entries (internal shape).
 *
 * @param {string} id
 * @param {object} [env]
 * @returns {object | null}
 */
export function getWordList(id, env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  return state.lists.get(String(id || '').trim()) || null;
}

/**
 * Searches one word list.
 *
 * Matching order: words starting with the query, then words containing it,
 * then Chinese translations containing it. Results are alphabetically sorted
 * inside each rank.
 *
 * @param {string} id
 * @param {{ q?: string, letter?: string, page?: number, pageSize?: number }} [options]
 * @param {object} [env]
 */
export function queryWordList(id, options = {}, env = process.env) {
  const list = getWordList(id, env);
  if (!list) return null;
  const query = String(options.q || '').trim().toLowerCase();
  const letter = String(options.letter || '').trim().toLowerCase();
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number(options.pageSize) || DEFAULT_PAGE_SIZE),
  );
  const page = Math.max(1, Number(options.page) || 1);

  let matched = list.entries;
  if (/^[a-z]$/.test(letter)) {
    matched = matched.filter((entry) => entry.search.charAt(0) === letter);
  }
  if (query) {
    const scored = [];
    for (const entry of matched) {
      let rank = -1;
      if (entry.search.startsWith(query)) rank = 0;
      else if (entry.search.includes(query)) rank = 1;
      else if (entry.translations.some((item) => item.mean.toLowerCase().includes(query))) rank = 2;
      if (rank >= 0) scored.push({ entry, rank });
    }
    scored.sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.entry.word.localeCompare(b.entry.word, 'en');
    });
    matched = scored.map((item) => item.entry);
  }

  const total = matched.length;
  const start = (page - 1) * pageSize;
  const items = matched.slice(start, start + pageSize).map(publicEntry);
  return {
    list: publicCatalogueEntry(list),
    items,
    total,
    page,
    pageSize,
    hasMore: start + items.length < total,
    query: String(options.q || '').trim(),
    letter: /^[a-z]$/.test(letter) ? letter : '',
  };
}

/**
 * Returns one entry of a word list.
 *
 * @param {string} id
 * @param {string} word
 * @param {object} [env]
 */
export function getWordListEntry(id, word, env = process.env) {
  const list = getWordList(id, env);
  if (!list) return null;
  const needle = String(word || '').trim().toLowerCase();
  if (!needle) return null;
  const entry = list.entries.find((item) => item.search === needle);
  return entry ? publicEntry(entry) : null;
}

/**
 * Queries the combined Junior (3000) + Senior (5000) vocabulary pool as a
 * single deduplicated list of 5,000+ words, supporting stage, letter, and
 * keyword filters.
 */
export function queryAllWordLists(options = {}, env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  if (!state.available) return null;

  const stage = String(options.stage || 'all').trim().toLowerCase();
  const query = String(options.q || '').trim().toLowerCase();
  const letter = String(options.letter || '').trim().toLowerCase();
  const pageSize = Math.min(
    200,
    Math.max(1, Number(options.pageSize) || DEFAULT_PAGE_SIZE),
  );
  const page = Math.max(1, Number(options.page) || 1);

  const byWord = new Map();
  const allowedStages =
    stage === 'all' || stage === 'school'
      ? new Set(['junior', 'senior'])
      : stage === 'cet46'
        ? new Set(['cet4', 'cet6'])
        : stage === 'every'
          ? null
          : new Set([stage]);
  for (const list of state.lists.values()) {
    const listStage = String(list.stage || (list.id.includes('junior') ? 'junior' : 'senior'));
    if (allowedStages && !allowedStages.has(listStage)) continue;
    for (const entry of list.entries) {
      const existing = byWord.get(entry.search);
      if (!existing) {
        byWord.set(entry.search, {
          ...publicEntry(entry),
          search: entry.search,
          stages: [listStage],
        });
      } else if (!existing.stages.includes(listStage)) {
        existing.stages.push(listStage);
      }
    }
  }

  let matched = Array.from(byWord.values()).sort((a, b) =>
    a.word.localeCompare(b.word, 'en'),
  );

  // Compute letter counts across the selected stage pool before letter/query filter.
  const letterCounts = new Map();
  for (const item of matched) {
    const ch = item.search.charAt(0);
    if (/^[a-z]$/.test(ch)) {
      letterCounts.set(ch, (letterCounts.get(ch) || 0) + 1);
    }
  }
  const letters = Array.from(letterCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([l, count]) => ({ letter: l, count }));

  if (/^[a-z]$/.test(letter)) {
    matched = matched.filter((entry) => entry.search.charAt(0) === letter);
  }
  if (query) {
    const scored = [];
    for (const entry of matched) {
      let rank = -1;
      if (entry.search.startsWith(query)) rank = 0;
      else if (entry.search.includes(query)) rank = 1;
      else if (entry.translations.some((item) => item.mean.toLowerCase().includes(query))) rank = 2;
      if (rank >= 0) scored.push({ entry, rank });
    }
    scored.sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.entry.word.localeCompare(b.entry.word, 'en');
    });
    matched = scored.map((item) => item.entry);
  }

  const total = matched.length;
  const start = (page - 1) * pageSize;
  const items = matched.slice(start, start + pageSize).map(({ search: _s, ...rest }) => rest);

  return {
    stage,
    total,
    page,
    pageSize,
    hasMore: start + items.length < total,
    query: String(options.q || '').trim(),
    letter: /^[a-z]$/.test(letter) ? letter : '',
    letters,
    items,
  };
}

/**
 * Looks up a word across all word lists and returns related words from the
 * same prefix/letter group for associative memory.
 */
export function findWordWithRelated(word, env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  const needle = String(word || '').trim().toLowerCase();
  if (!state.available || !needle) return { entry: null, stages: [], relatedWords: [] };

  let found = null;
  const stages = [];
  const pool = [];
  for (const list of state.lists.values()) {
    const listStage = String(list.stage || (list.id.includes('junior') ? 'junior' : 'senior'));
    for (const item of list.entries) {
      if (item.search === needle) {
        if (!found) found = item;
        if (!stages.includes(listStage)) stages.push(listStage);
      } else if (needle.length >= 2 && item.search.startsWith(needle.slice(0, Math.min(3, needle.length)))) {
        pool.push(item);
      }
    }
  }
  const seen = new Set([needle]);
  const relatedWords = [];
  for (const item of pool) {
    if (seen.has(item.search)) continue;
    seen.add(item.search);
    relatedWords.push({
      word: item.word,
      phonetic: item.phonetic,
      mean: item.translations[0] ? item.translations[0].mean : '',
    });
    if (relatedWords.length >= 8) break;
  }
  return {
    entry: found ? { ...publicEntry(found), stages } : null,
    stages,
    relatedWords,
  };
}

/** Clears the in-process catalogue cache (used by tests and importers). */
export function clearWordListCache() {
  catalogueCache.clear();
}
