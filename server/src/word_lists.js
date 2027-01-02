/**
 * Word-list catalogue for the LinguaPulse portal "词表" workspace.
 *
 * Six curated lists are shipped with the server (初中英语 3000 词 /
 * 高中英语 5000 词 / 大学英语四级 4500 词 / 大学英语六级 6000 词 /
 * GRE 核心词汇 / 托福 TOEFL 核心词汇). They are produced by
 * `scripts/import_word_lists.mjs` from the open-source dataset
 * `KyleBing/english-vocabulary` (BSD-3-Clause) and stored as plain JSON so the
 * deployment package stays self-contained and works without any network
 * access:
 *
 *   data/wordlists/index.json   catalogue metadata (ids, counts, letters)
 *   data/wordlists/junior.json  normalised entries of the junior list
 *   data/wordlists/senior.json  normalised entries of the senior list
 *   data/wordlists/cet4.json    normalised entries of the CET-4 list
 *   data/wordlists/cet6.json    normalised entries of the CET-6 list
 *   data/wordlists/gre.json     normalised entries of the GRE list
 *   data/wordlists/toefl.json   normalised entries of the TOEFL list
 *
 * The data directory can be overridden with `WORD_LISTS_DIR`. Files are read
 * lazily and cached per directory; a broken or missing file is reported
 * through the catalogue response (`available` / `warnings`) instead of being
 * swallowed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { mergeEntryPayload, wordKey } from './word_list_overrides.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const INDEX_FILE = 'index.json';
const DEFAULT_PAGE_SIZE = 40;
const MAX_PAGE_SIZE = 100;

/** Cached catalogue per resolved data directory. */
const catalogueCache = new Map();

/**
 * Source of the admin-managed extensions (custom lists + entry overrides).
 * Registered by the server so the catalogue can merge them without making
 * this module depend on the storage layer.
 *
 * @type {null | (() => { customLists?: object[], overrides?: object[] })}
 */
let extensionProvider = null;

/**
 * Registers (or clears) the admin extension source and drops the cache so the
 * next read reflects the change. Call it after every admin write.
 */
export function setWordListExtensionProvider(provider) {
  extensionProvider = typeof provider === 'function' ? provider : null;
  clearWordListCache();
}

function readExtensions() {
  if (!extensionProvider) return null;
  try {
    const value = extensionProvider();
    if (!value || typeof value !== 'object') return null;
    return {
      customLists: Array.isArray(value.customLists) ? value.customLists : [],
      overrides: Array.isArray(value.overrides) ? value.overrides : [],
    };
  } catch (err) {
    console.error('[wordlists] 读取后台扩展失败:', err && err.message ? err.message : err);
    return null;
  }
}

/** Alphabetical order used by the importer (case-insensitive, then exact). */
function compareWords(a, b) {
  const lower = a.word.toLowerCase().localeCompare(b.word.toLowerCase(), 'en');
  return lower !== 0 ? lower : a.word.localeCompare(b.word, 'en');
}

/** Rebuilds the A–Z counters of a list from its entries. */
function buildLetters(entries) {
  const counts = new Map();
  for (const entry of entries) {
    const letter = entry.search.charAt(0);
    if (!/^[a-z]$/.test(letter)) continue;
    counts.set(letter, (counts.get(letter) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([letter, count]) => ({ letter, count }));
}

/**
 * Merges the admin extensions into a freshly loaded catalogue:
 *   1. admin-created lists join the catalogue (initially empty);
 *   2. every override patches one entry — an unknown word becomes a new entry,
 *      a known word is merged without duplicating translations / phrases /
 *      examples.
 */
function applyExtensions(state) {
  const extension = readExtensions();
  if (!extension) return;

  for (const meta of extension.customLists) {
    const id = String(meta && meta.id ? meta.id : '').trim();
    if (!id) continue;
    if (state.lists.has(id)) {
      state.warnings.push(`后台词表 id 与内置词表冲突，已跳过: ${id}`);
      continue;
    }
    const catalogueEntry = {
      id,
      title: String(meta.title || id),
      subtitle: String(meta.subtitle || ''),
      stage: String(meta.stage || id),
      stageLabel: String(meta.stageLabel || meta.title || id),
      targetWords: Number(meta.targetWords) || 0,
      total: 0,
      letters: [],
      file: '',
      sha256: '',
      source: { repo: '后台扩展', license: '', importedAt: '', commit: '' },
    };
    state.lists.set(id, { ...catalogueEntry, entries: [] });
    state.catalogue.push(catalogueEntry);
  }

  const byList = new Map();
  for (const item of extension.overrides) {
    const listId = String(item && item.listId ? item.listId : '').trim();
    const word = String(item && item.word ? item.word : '').trim();
    if (!listId || !word || !item.payload) continue;
    if (!byList.has(listId)) byList.set(listId, []);
    byList.get(listId).push(item);
  }

  for (const [listId, items] of byList) {
    const list = state.lists.get(listId);
    if (!list) {
      state.warnings.push(`词条扩展引用了不存在的词表: ${listId}`);
      continue;
    }
    const indexByKey = new Map(list.entries.map((entry, index) => [entry.search, index]));
    for (const item of items) {
      const key = wordKey(item.word);
      const index = indexByKey.get(key);
      if (index === undefined) {
        list.entries.push(prepareEntry({ word: item.word, ...item.payload }));
        indexByKey.set(key, list.entries.length - 1);
        continue;
      }
      const current = list.entries[index];
      const merged = mergeEntryPayload(current, item.payload);
      list.entries[index] = prepareEntry({ word: current.word, ...merged });
    }
    list.entries.sort(compareWords);
  }

  // Totals and letter counters always describe the merged entries.
  for (const catalogueEntry of state.catalogue) {
    const list = state.lists.get(catalogueEntry.id);
    if (!list) continue;
    const letters = buildLetters(list.entries);
    catalogueEntry.total = list.entries.length;
    catalogueEntry.letters = letters;
    list.total = catalogueEntry.total;
    list.letters = letters;
  }
}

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
 * Applies the admin extensions, flips `available` and caches the state.
 * Every exit of `loadWordLists` goes through here so an admin-created list
 * still works when the bundled index is missing or broken.
 */
function finalizeState(state) {
  applyExtensions(state);
  state.available = state.catalogue.length > 0;
  catalogueCache.set(state.dir, state);
  return state;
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
    return finalizeState(state);
  }
  let index;
  try {
    index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  } catch (err) {
    state.warnings.push(`词表目录索引无法解析: ${err.message}`);
    return finalizeState(state);
  }
  const rawLists = Array.isArray(index && index.lists) ? index.lists : [];
  if (rawLists.length === 0) {
    state.warnings.push('词表目录索引为空');
    return finalizeState(state);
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
  return finalizeState(state);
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
/**
 * Applies the letter + keyword filters of one list and returns the matching
 * entries in display order (prefix hits first, then substring, then Chinese).
 */
function matchListEntries(list, query, letter) {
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
  return matched;
}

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

  const matched = matchListEntries(list, query, letter);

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
 * Returns every entry of one list that matches the filters, without paging —
 * used by the CSV / Anki export. Capped so a huge list cannot stream forever.
 *
 * @param {string} id
 * @param {{ q?: string, letter?: string, limit?: number }} [options]
 * @param {object} [env]
 */
export function collectWordListEntries(id, options = {}, env = process.env) {
  const list = getWordList(id, env);
  if (!list) return null;
  const query = String(options.q || '').trim().toLowerCase();
  const letter = String(options.letter || '').trim().toLowerCase();
  const limit = Math.min(50000, Math.max(1, Number(options.limit) || 20000));
  const matched = matchListEntries(list, query, letter);
  return {
    list: publicCatalogueEntry(list),
    total: matched.length,
    truncated: matched.length > limit,
    items: matched.slice(0, limit).map(publicEntry),
  };
}

/**
 * Batch entry lookup for the wordbook workspace and the global search: one
 * entry per word, taken from the first list that contains it.
 *
 * @param {string[]} words
 * @param {object} [env]
 * @returns {object[]} entries in request order (`found: false` when unknown)
 */
export function lookupWords(words, env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  const result = [];
  if (!state.available || !Array.isArray(words)) return result;
  if (!state.entryIndex) {
    const index = new Map();
    for (const list of state.lists.values()) {
      for (const entry of list.entries) {
        if (!index.has(entry.search)) index.set(entry.search, entry);
      }
    }
    state.entryIndex = index;
  }
  const seen = new Set();
  for (const raw of words) {
    const key = wordKey(raw);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const entry = state.entryIndex.get(key);
    result.push(
      entry
        ? { ...publicEntry(entry), found: true }
        : {
            word: String(raw).trim(),
            found: false,
            phonetic: '',
            phoneticUk: '',
            phoneticUs: '',
            translations: [],
            phrases: [],
            examples: [],
          },
    );
  }
  return result;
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
 * Stage groups accepted by `queryAllWordLists`. A group maps to the stages of
 * the lists it merges; any other stage value is treated as a single list stage
 * (`stage=gre` → only the GRE list).
 */
const STAGE_GROUPS = new Map([
  ['all', ['junior', 'senior']],
  ['school', ['junior', 'senior']],
  ['cet46', ['cet4', 'cet6']],
]);

/**
 * Queries the combined word-list pool as a single deduplicated list,
 * supporting stage, letter, and keyword filters.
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

  // The merged pool of a stage never changes between requests (admin writes
  // drop the whole cache), so it is built once per catalogue state.
  if (!state.pools) state.pools = new Map();
  let matched = state.pools.get(stage);
  if (!matched) {
    const byWord = new Map();
    const allowedStages =
      stage === 'every'
        ? null
        : new Set(STAGE_GROUPS.get(stage) || [stage]);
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
    matched = Array.from(byWord.values()).sort((a, b) =>
      a.word.localeCompare(b.word, 'en'),
    );
    state.pools.set(stage, matched);
  }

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

  let filtered = matched;
  if (/^[a-z]$/.test(letter)) {
    filtered = filtered.filter((entry) => entry.search.charAt(0) === letter);
  }
  if (query) {
    const scored = [];
    for (const entry of filtered) {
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
    filtered = scored.map((item) => item.entry);
  }

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize).map(({ search: _s, ...rest }) => rest);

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
 * Returns the ids of every list that already contains a word, so admin
 * imports can report (or skip) words that exist elsewhere.
 *
 * @param {string} word
 * @param {object} [env]
 * @returns {string[]}
 */
export function findWordListIds(word, env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  const needle = wordKey(word);
  if (!state.available || !needle) return [];
  if (!state.wordIndex) {
    const index = new Map();
    for (const [id, list] of state.lists) {
      for (const entry of list.entries) {
        let bucket = index.get(entry.search);
        if (!bucket) {
          bucket = [];
          index.set(entry.search, bucket);
        }
        bucket.push(id);
      }
    }
    state.wordIndex = index;
  }
  return (state.wordIndex.get(needle) || []).slice();
}

/**
 * Looks up a word across all word lists and returns related words from the
 * same prefix/letter group for associative memory.
 *
 * `options.stage` scopes the *related* words to the pool the learner is
 * studying (`all` / `cet46` / `gre` / …), so a chip never points at a word the
 * current stage filter cannot find. The entry itself is always looked up
 * across every list. Omitting `stage` keeps the legacy all-lists behaviour.
 */
export function findWordWithRelated(word, options = {}, env = process.env) {
  const state = loadWordLists(wordListsDir(env));
  const needle = String(word || '').trim().toLowerCase();
  if (!state.available || !needle) return { entry: null, stages: [], relatedWords: [] };

  const stage = String((options && options.stage) || '').trim().toLowerCase();
  const relatedStages =
    stage && stage !== 'every' ? new Set(STAGE_GROUPS.get(stage) || [stage]) : null;

  let found = null;
  let foundInScope = false;
  const stages = [];
  const pool = [];
  for (const list of state.lists.values()) {
    const listStage = String(list.stage || (list.id.includes('junior') ? 'junior' : 'senior'));
    const inRelatedScope = !relatedStages || relatedStages.has(listStage);
    for (const item of list.entries) {
      if (item.search === needle) {
        // Prefer the entry of the list the learner is studying so the context
        // panel shows that list's phonetics, collocations and examples.
        if (!found || (inRelatedScope && !foundInScope)) {
          found = item;
          foundInScope = inRelatedScope;
        }
        if (!stages.includes(listStage)) stages.push(listStage);
      } else if (
        inRelatedScope &&
        needle.length >= 2 &&
        item.search.startsWith(needle.slice(0, Math.min(3, needle.length)))
      ) {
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
