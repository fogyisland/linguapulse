/**
 * Imports the LinguaPulse word-list catalogue.
 *
 * The portal ships six curated word lists (junior high school ≈ 3000 words,
 * senior high school ≈ 5000 words, CET-4, CET-6, GRE and TOEFL). They are built
 * from the open-source dataset `KyleBing/english-vocabulary` (BSD-3-Clause),
 * whose per-stage sentence files carry word, UK/US phonetics, part-of-speech
 * translations, collocations and example sentences.
 *
 * The script normalises that data into the compact schema consumed by
 * `src/word_lists.js` and writes it to `server/data/wordlists/`:
 *
 *   index.json   catalogue metadata (ids, titles, counts, letters, provenance)
 *   junior.json  normalised entries of the junior high school list
 *   senior.json  normalised entries of the senior high school list
 *   cet4.json    normalised entries of the CET-4 list
 *   cet6.json    normalised entries of the CET-6 list
 *   gre.json     normalised entries of the GRE list
 *   toefl.json   normalised entries of the TOEFL list
 *   LICENSE-*.txt  upstream licence copy (BSD-3-Clause requires attribution)
 *
 * Usage:
 *   node scripts/import_word_lists.mjs                     # download upstream
 *   node scripts/import_word_lists.mjs --source-dir <dir>  # reuse local copies
 *   node scripts/import_word_lists.mjs --out-dir <dir>     # custom output
 *
 * With `--source-dir`, a list whose local source file is missing but whose
 * output file already exists is kept as-is (only re-hashed into the index), so
 * new lists can be added without re-downloading the existing ones.
 *
 * The upstream commit is pinned so repeated imports stay reproducible.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SERVER_ROOT = path.resolve(__dirname, '..');
const DEFAULT_OUT_DIR = path.join(SERVER_ROOT, 'data', 'wordlists');

const UPSTREAM_COMMIT = '731240a848dca14e2cf17510f384312b788863c1';
const UPSTREAM_REPO = 'KyleBing/english-vocabulary';
const UPSTREAM_LICENSE = 'BSD-3-Clause';

const MAX_PHRASES = 6;
const MAX_EXAMPLES = 2;

/** Catalogue definition: one entry per shipped word list. */
const LISTS = Object.freeze([
  {
    id: 'junior-3000',
    title: '初中英语 3000 词',
    subtitle: '初中阶段核心词汇，按字母顺序浏览，可直接检索单词与中文释义',
    stage: 'junior',
    stageLabel: '初中',
    targetWords: 3000,
    file: 'junior.json',
    sourceFile: 'junior.jsonl',
    upstreamPath: 'full_line_jsonl/sentence/正序/初中.jsonl',
  },
  {
    id: 'senior-5000',
    title: '高中英语 5000 词',
    subtitle: '高中阶段核心词汇，覆盖必修与选修阶段高频考纲词',
    stage: 'senior',
    stageLabel: '高中',
    targetWords: 5000,
    file: 'senior.json',
    sourceFile: 'senior.jsonl',
    upstreamPath: 'full_line_jsonl/sentence/正序/高中.jsonl',
  },
  {
    id: 'cet4-4500',
    title: '大学英语四级 4500 词',
    subtitle: '大学英语四级（CET-4）核心词汇，含音标、释义、搭配与例句',
    stage: 'cet4',
    stageLabel: '四级',
    targetWords: 4500,
    file: 'cet4.json',
    sourceFile: 'cet4.jsonl',
    upstreamPath: 'full_line_jsonl/sentence/正序/四级.jsonl',
  },
  {
    id: 'cet6-6000',
    title: '大学英语六级 6000 词',
    subtitle: '大学英语六级（CET-6）核心词汇，覆盖高频学术与阅读词汇',
    stage: 'cet6',
    stageLabel: '六级',
    targetWords: 6000,
    file: 'cet6.json',
    sourceFile: 'cet6.jsonl',
    upstreamPath: 'full_line_jsonl/sentence/正序/六级.jsonl',
  },
  {
    id: 'gre-core',
    title: 'GRE 核心词汇',
    subtitle: 'GRE 考试高频核心词汇，含音标、释义、搭配与例句',
    stage: 'gre',
    stageLabel: 'GRE',
    // GRE 没有官方课标词数口径，词表卡片不展示「课标口径」。
    targetWords: 0,
    file: 'gre.json',
    sourceFile: 'gre.jsonl',
    upstreamPath: 'full_line_jsonl/sentence/正序/GRE.jsonl',
  },
  {
    id: 'toefl-core',
    title: '托福 TOEFL 核心词汇',
    subtitle: 'TOEFL 考试高频核心词汇，覆盖学术阅读与听力场景',
    stage: 'toefl',
    stageLabel: '托福',
    // TOEFL 没有官方课标词数口径，词表卡片不展示「课标口径」。
    targetWords: 0,
    file: 'toefl.json',
    sourceFile: 'toefl.jsonl',
    upstreamPath: 'full_line_jsonl/sentence/正序/托福.jsonl',
  },
]);

/** Parses `--flag value` / `--flag=value` style arguments. */
function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const eq = token.indexOf('=');
    if (eq > 0) {
      args[token.slice(2, eq)] = token.slice(eq + 1);
      continue;
    }
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      args[token.slice(2)] = next;
      i += 1;
    } else {
      args[token.slice(2)] = 'true';
    }
  }
  return args;
}

/** Builds the pinned raw download URL for one upstream file. */
function upstreamUrl(upstreamPath) {
  const encoded = upstreamPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `https://raw.githubusercontent.com/${UPSTREAM_REPO}/${UPSTREAM_COMMIT}/${encoded}`;
}

/** Downloads a text file; network failures abort the import with context. */
async function downloadText(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'lingua-pulse-word-list-importer' },
  });
  if (!response.ok) {
    throw new Error(`下载失败 ${response.status} ${response.statusText}: ${url}`);
  }
  return await response.text();
}

/** Normalises a part-of-speech label into a compact display form. */
function normalizePos(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  const parts = text
    .split('&')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      if (lower === 'modal verb') return 'modal v.';
      if (lower === 'indefinite article') return 'art.';
      if (lower === 'interjection') return 'int.';
      if (lower === 'conjunction') return 'conj.';
      if (lower === 'determiner') return 'det.';
      if (lower === 'numeral') return 'num.';
      if (lower === 'pronoun') return 'pron.';
      if (lower === 'preposition') return 'prep.';
      if (lower === 'conjunction') return 'conj.';
      return part.endsWith('.') ? part : part + '.';
    });
  return [...new Set(parts)].join('/');
}

/** Converts one upstream record into the portal word-list entry schema. */
function normalizeEntry(raw, index) {
  const word = String(raw && raw.word ? raw.word : '').trim();
  if (!word) {
    throw new Error(`第 ${index + 1} 条记录缺少单词字段`);
  }
  const translations = [];
  for (const item of Array.isArray(raw.translations) ? raw.translations : []) {
    const mean = String(item && item.translation ? item.translation : '').trim();
    if (!mean) continue;
    const pos = normalizePos(item.type);
    if (translations.some((entry) => entry.pos === pos && entry.mean === mean)) continue;
    translations.push({ pos, mean });
  }
  if (translations.length === 0) {
    throw new Error(`单词 ${word} 缺少中文释义`);
  }
  const phrases = [];
  for (const item of Array.isArray(raw.phrases) ? raw.phrases : []) {
    const phrase = String(item && item.phrase ? item.phrase : '').trim();
    const mean = String(item && item.translation ? item.translation : '').trim();
    if (!phrase || !mean) continue;
    if (phrases.some((entry) => entry.phrase === phrase)) continue;
    phrases.push({ phrase, mean });
    if (phrases.length >= MAX_PHRASES) break;
  }
  const examples = [];
  for (const item of Array.isArray(raw.sentences) ? raw.sentences : []) {
    const en = String(item && item.sentence ? item.sentence : '').trim();
    const zh = String(item && item.translation ? item.translation : '').trim();
    if (!en) continue;
    examples.push({ en, zh });
    if (examples.length >= MAX_EXAMPLES) break;
  }
  return {
    word,
    phonetic: String(raw.us || raw.uk || '').trim(),
    phoneticUk: String(raw.uk || '').trim(),
    phoneticUs: String(raw.us || '').trim(),
    translations,
    phrases,
    examples,
  };
}

/** Builds the A-Z letter index used by the portal letter chips. */
function buildLetters(entries) {
  const counts = new Map();
  for (const entry of entries) {
    const letter = entry.word.charAt(0).toLowerCase();
    if (!/^[a-z]$/.test(letter)) continue;
    counts.set(letter, (counts.get(letter) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([letter, count]) => ({ letter, count }));
}

/** Computes the SHA-256 of a buffer for catalogue integrity checks. */
function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/** Merges a duplicate record into the already collected entry. */
function mergeEntry(target, extra) {
  for (const translation of extra.translations) {
    const duplicated = target.translations.some(
      (entry) => entry.pos === translation.pos && entry.mean === translation.mean,
    );
    if (!duplicated) target.translations.push(translation);
  }
  for (const phrase of extra.phrases) {
    const duplicated = target.phrases.some((entry) => entry.phrase === phrase.phrase);
    if (!duplicated && target.phrases.length < MAX_PHRASES) target.phrases.push(phrase);
  }
  for (const example of extra.examples) {
    const duplicated = target.examples.some((entry) => entry.en === example.en);
    if (!duplicated && target.examples.length < MAX_EXAMPLES) target.examples.push(example);
  }
  if (!target.phonetic && extra.phonetic) target.phonetic = extra.phonetic;
  if (!target.phoneticUk && extra.phoneticUk) target.phoneticUk = extra.phoneticUk;
  if (!target.phoneticUs && extra.phoneticUs) target.phoneticUs = extra.phoneticUs;
}

/**
 * Loads and normalises one upstream list.
 *
 * Words are deduplicated case-sensitively: `May` (the month) and `may`
 * (the modal verb) are different entries, while records that repeat the very
 * same word are merged so their translations are not lost.
 *
 * @param {object} definition Catalogue definition.
 * @param {string} sourceDir Optional directory holding pre-downloaded files.
 */
async function buildList(definition, sourceDir) {
  let rawText = '';
  let origin = '';
  if (sourceDir) {
    const localPath = path.join(sourceDir, definition.sourceFile);
    if (!fs.existsSync(localPath)) {
      throw new Error(`本地源文件缺失: ${localPath}`);
    }
    rawText = fs.readFileSync(localPath, 'utf8');
    origin = `local:${localPath}`;
  } else {
    const url = upstreamUrl(definition.upstreamPath);
    rawText = await downloadText(url);
    origin = url;
  }
  const lines = rawText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    throw new Error(`${definition.id} 上游数据为空: ${origin}`);
  }
  const byWord = new Map();
  let merged = 0;
  for (let i = 0; i < lines.length; i += 1) {
    let parsed;
    try {
      parsed = JSON.parse(lines[i]);
    } catch (err) {
      throw new Error(`${definition.id} 第 ${i + 1} 行不是合法 JSON: ${err.message}`);
    }
    const entry = normalizeEntry(parsed, i);
    const existing = byWord.get(entry.word);
    if (existing) {
      mergeEntry(existing, entry);
      merged += 1;
      continue;
    }
    byWord.set(entry.word, entry);
  }
  const entries = [...byWord.values()];
  entries.sort((a, b) => {
    const lower = a.word.toLowerCase().localeCompare(b.word.toLowerCase(), 'en');
    if (lower !== 0) return lower;
    return a.word.localeCompare(b.word, 'en');
  });
  return { entries, origin, rawLines: lines.length, merged };
}

/**
 * Writes the upstream licence next to the generated data.
 *
 * BSD-3-Clause requires redistributed datasets to keep the copyright notice
 * and licence text, so the upstream file is stored verbatim below an
 * attribution header.
 *
 * @param {string} outDir
 * @param {string} licenseBody Upstream licence text.
 */
function writeLicenseFile(outDir, licenseBody) {
  const target = path.join(outDir, 'LICENSE-KyleBing-English-Vocabulary.txt');
  const header = [
    `Upstream: ${UPSTREAM_REPO}`,
    `Commit: ${UPSTREAM_COMMIT}`,
    `License: ${UPSTREAM_LICENSE}`,
    '',
    'The word lists in this directory are derived from the upstream project',
    '"KyleBing/english-vocabulary" (BSD 3-Clause License).',
    'The full upstream licence text is reproduced below.',
    '',
    '--------------------------------------------------------------------',
    '',
  ].join('\n');
  fs.writeFileSync(target, header + String(licenseBody || '').trim() + '\n', 'utf8');
  return target;
}

/** Resolves the upstream licence text (local copy first, then existing, then network). */
async function resolveLicenseText(sourceDir, outDir) {
  if (sourceDir) {
    const localPath = path.join(sourceDir, 'LICENSE');
    if (fs.existsSync(localPath)) {
      return fs.readFileSync(localPath, 'utf8');
    }
  }
  const existingLicense = outDir ? path.join(outDir, 'LICENSE-KyleBing-English-Vocabulary.txt') : '';
  if (existingLicense && fs.existsSync(existingLicense)) {
    return null;
  }
  return await downloadText(upstreamUrl('LICENSE'));
}

/** Entry point: imports every configured list and writes the catalogue. */
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(args['out-dir'] || DEFAULT_OUT_DIR);
  const sourceDir = args['source-dir'] ? path.resolve(args['source-dir']) : '';
  fs.mkdirSync(outDir, { recursive: true });

  const catalogue = [];
  for (const definition of LISTS) {
    const target = path.join(outDir, definition.file);
    const localSource = sourceDir ? path.join(sourceDir, definition.sourceFile) : '';
    if (sourceDir && !fs.existsSync(localSource) && fs.existsSync(target)) {
      const existingRaw = fs.readFileSync(target, 'utf8');
      const existingPayload = JSON.parse(existingRaw);
      catalogue.push({
        id: definition.id,
        title: definition.title,
        subtitle: definition.subtitle,
        stage: definition.stage,
        stageLabel: definition.stageLabel,
        targetWords: definition.targetWords,
        total: existingPayload.total || (existingPayload.entries ? existingPayload.entries.length : 0),
        letters: existingPayload.letters || buildLetters(existingPayload.entries || []),
        file: definition.file,
        sha256: sha256(Buffer.from(existingRaw, 'utf8')),
        source: existingPayload.source || {},
      });
      console.log(`[import] ${definition.id}: 复用已有词表 -> ${target}`);
      continue;
    }
    const { entries, origin, rawLines, merged } = await buildList(definition, sourceDir);
    const payload = {
      id: definition.id,
      title: definition.title,
      subtitle: definition.subtitle,
      stage: definition.stage,
      stageLabel: definition.stageLabel,
      targetWords: definition.targetWords,
      total: entries.length,
      letters: buildLetters(entries),
      source: {
        repo: UPSTREAM_REPO,
        commit: UPSTREAM_COMMIT,
        path: definition.upstreamPath,
        url: upstreamUrl(definition.upstreamPath),
        license: UPSTREAM_LICENSE,
        importedAt: new Date().toISOString(),
        origin,
        upstreamLines: rawLines,
        mergedRecords: merged,
      },
      entries,
    };
    const json = JSON.stringify(payload, null, 1);
    fs.writeFileSync(target, json + '\n', 'utf8');
    catalogue.push({
      id: definition.id,
      title: definition.title,
      subtitle: definition.subtitle,
      stage: definition.stage,
      stageLabel: definition.stageLabel,
      targetWords: definition.targetWords,
      total: entries.length,
      letters: payload.letters,
      file: definition.file,
      sha256: sha256(Buffer.from(json + '\n', 'utf8')),
      source: payload.source,
    });
    console.log(
      `[import] ${definition.id}: ${entries.length} 词条 -> ${target} ` +
        `(${(Buffer.byteLength(json) / 1024 / 1024).toFixed(2)} MB)`,
    );
  }

  const index = {
    version: 1,
    generatedAt: new Date().toISOString(),
    lists: catalogue,
  };
  fs.writeFileSync(
    path.join(outDir, 'index.json'),
    JSON.stringify(index, null, 1) + '\n',
    'utf8',
  );
  const licenseText = await resolveLicenseText(sourceDir, outDir);
  if (licenseText) {
    const licensePath = writeLicenseFile(outDir, licenseText);
    console.log(`[import] 许可副本: ${licensePath}`);
  }
  console.log(`[import] 目录索引: ${path.join(outDir, 'index.json')}`);
}

main().catch((err) => {
  console.error('[import] 词表导入失败:', err && err.message ? err.message : err);
  process.exitCode = 1;
});
