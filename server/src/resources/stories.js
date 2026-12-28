/**
 * Graded reading library for the cloud portal.
 *
 * Every story is an ORIGINAL graded rewrite of a public-domain folk tale
 * (Aesop, Grimm, traditional tales). No copyrighted text is reproduced: the
 * wording here is written for this project, levelled for language learners
 * and split into sentences for listening / shadowing practice.
 *
 * Each story exposes:
 *   id, title, level (CEFR), topic, coverEmoji, summary,
 *   sentences: [{ text, translation }]   // used by the reader + dictation
 *
 * In JSON storage mode the library is read directly from the active seed
 * pack (`seeds/<version>/stories.json`, read-only). In MySQL mode the same
 * file is imported once into the `stories` / `story_sentences` tables and all
 * reads and administrator corrections go through the database.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import { seedFilePath } from './content_seed.js';
import { STORY_LEVELS, validateStorySeed } from './story_seed.js';
import { queryVocabulary } from './vocabulary.js';

const IMPORTED_PATH = seedFilePath('stories.json');

export { STORY_LEVELS, validateStorySeed };

/** Keys stored in dedicated MySQL columns or derived from sentence rows. */
const RESERVED_STORY_FIELDS = new Set([
  'id', 'title', 'titleZh', 'level', 'topic', 'coverEmoji', 'coverImage',
  'summary', 'source', 'attribution', 'license', 'sentences',
  'pageCount', 'hasImages',
]);

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'always', 'around', 'because', 'before', 'being',
  'below', 'between', 'could', 'every', 'first', 'found', 'going', 'great',
  'house', 'little', 'might', 'never', 'other', 'place', 'right', 'shall',
  'should', 'since', 'small', 'sound', 'still', 'their', 'there', 'these',
  'thing', 'think', 'those', 'three', 'through', 'under', 'until', 'water',
  'where', 'which', 'while', 'would', 'years', 'young',
]);

const VOCAB_INDEX = new Map(
  (queryVocabulary({ limit: 500 }).items || []).map((v) => [v.word.toLowerCase(), v]),
);

export function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function extractPageKeyWords(text) {
  const words = String(text || '').match(/[A-Za-z]+/g) || [];
  const seen = new Set();
  const scored = [];
  for (const raw of words) {
    const lower = raw.toLowerCase();
    if (lower.length < 4 || seen.has(lower) || STOP_WORDS.has(lower)) continue;
    seen.add(lower);
    const vocab = VOCAB_INDEX.get(lower);
    scored.push({
      word: raw,
      ipa: vocab?.ipa || '',
      meaning: vocab?.meaning || '',
      level: vocab?.level || '',
      rank: (vocab ? 100 : 0) + Math.min(15, lower.length),
    });
  }
  return scored.sort((a, b) => b.rank - a.rank).slice(0, 4).map(({ rank, ...rest }) => rest);
}

function inferPageTip(text) {
  const s = String(text || '');
  if (/\b\w+'(?:t|s|re|ve|ll|d|m)\b/i.test(s)) {
    return '注意句中的缩读（Contraction），朗读时需自然连贯，不要拆开重读。';
  }
  if (/\b\w+(?:th|sh|ch)\w*\b/i.test(s)) {
    return '留意 th / sh / ch 辅音组合的咬舌与送气口型，点击单词可单独跟听。';
  }
  if (/\b\w+ed\b/i.test(s)) {
    return '注意动词过去式 -ed 词尾（/t/、/d/ 或 /ɪd/）的轻重音区分。';
  }
  return '';
}

/* ---------- Seed loading & validation ---------- */

function readSeedFile() {
  return fs.readFileSync(IMPORTED_PATH, 'utf8');
}

/** Reads, parses and validates the active content seed; throws on any problem. */
export function loadStorySeed() {
  let parsed;
  try {
    parsed = JSON.parse(readSeedFile());
  } catch (error) {
    throw new Error(`Failed to parse stories.json: ${error?.message || error}`);
  }
  return validateStorySeed(parsed);
}

/** SHA-256 of the raw bundled `stories.json` bytes. */
export function storySeedDigest() {
  return crypto.createHash('sha256').update(fs.readFileSync(IMPORTED_PATH)).digest('hex');
}

/** Splits a seed story into explicit column values plus residual JSON fields. */
export function splitStoryFields(story) {
  const extra = {};
  for (const [key, value] of Object.entries(story)) {
    if (RESERVED_STORY_FIELDS.has(key)) continue;
    if (value !== undefined) extra[key] = value;
  }
  return {
    id: String(story.id),
    title: String(story.title),
    titleZh: typeof story.titleZh === 'string' ? story.titleZh : '',
    level: String(story.level).toUpperCase(),
    topic: typeof story.topic === 'string' ? story.topic : '',
    coverEmoji: typeof story.coverEmoji === 'string' ? story.coverEmoji : '',
    coverImage: typeof story.coverImage === 'string' ? story.coverImage : '',
    summary: typeof story.summary === 'string' ? story.summary : '',
    source: typeof story.source === 'string' ? story.source : '',
    attribution:
      story.attribution && typeof story.attribution === 'object'
        ? story.attribution
        : null,
    license: typeof story.license === 'string' ? story.license : '',
    extra: Object.keys(extra).length > 0 ? extra : null,
  };
}

/* ---------- Read-only JSON (CloudStore) library ---------- */

let imported = [];
try {
  imported = loadStorySeed();
} catch (error) {
  console.error('[stories] Failed to load story seed:', error?.message || error);
  imported = [];
}

export const STORIES = imported;

/**
 * Builds a list card payload from a story object plus precomputed sentence
 * statistics. MySQL mode passes stored aggregates so listing never has to load
 * thousands of sentence rows; JSON mode computes them from `story.sentences`.
 */
export function buildStoryListItemFields(story, stats = {}) {
  const sentenceCount = Number(stats.sentenceCount ?? 0);
  const wordCount = Number(stats.wordCount ?? 0);
  return {
    ...story,
    // Keep the list payload small; the reader fetches the full story.
    sentences: undefined,
    sentenceCount,
    pageCount: sentenceCount,
    wordCount,
    readingMinutes: Math.max(1, Math.ceil(wordCount / 90)),
    hasImages: Boolean(stats.hasImages),
    coverImage: story.coverImage || story.cover || stats.firstImage || null,
  };
}

export function buildStoryListItem(story) {
  const sentences = Array.isArray(story.sentences) ? story.sentences : [];
  return buildStoryListItemFields(story, {
    sentenceCount: sentences.length,
    wordCount: sentences.reduce((sum, p) => sum + countWords(p.text), 0),
    hasImages: sentences.some((p) => p.image),
    firstImage: sentences[0]?.image || null,
  });
}

export function buildStoryDetail(story) {
  const wordCount = story.sentences.reduce((sum, p) => sum + countWords(p.text), 0);
  return {
    ...story,
    wordCount,
    readingMinutes: Math.max(1, Math.ceil(wordCount / 90)),
    sentences: story.sentences.map((p) => ({
      ...p,
      wordCount: countWords(p.text),
      keyWords: extractPageKeyWords(p.text),
      phonicsTip: inferPageTip(p.text),
    })),
  };
}

export function storySummaryFromStories(stories) {
  const byLevel = { A2: 0, B1: 0, B2: 0, C1: 0 };
  for (const story of stories) {
    const level = String(story.level || '').toUpperCase();
    if (byLevel[level] === undefined) byLevel[level] = 0;
    byLevel[level] += 1;
  }
  return { total: stories.length, byLevel };
}

export function queryStories({ level, topic, q, limit = 20, offset = 0 }) {
  const needle = String(q || '').trim().toLowerCase();
  let items = STORIES;
  if (level) {
    const upper = String(level).toUpperCase();
    items = items.filter((s) => s.level === upper);
  }
  if (topic) {
    items = items.filter((s) => s.topic.toLowerCase() === String(topic).toLowerCase());
  }
  if (needle) {
    items = items.filter(
      (s) =>
        s.title.toLowerCase().includes(needle) ||
        (s.titleZh || '').includes(needle) ||
        (s.summary || '').toLowerCase().includes(needle),
    );
  }
  const safeLimit = Math.max(1, Number(limit) || 20);
  const safeOffset = Math.max(0, Number(offset) || 0);
  const total = items.length;
  const topics = [...new Set(STORIES.map((s) => s.topic).filter(Boolean))].sort();
  return {
    total,
    offset: safeOffset,
    limit: safeLimit,
    topics,
    items: items
      .slice(safeOffset, safeOffset + safeLimit)
      .map((story) => buildStoryListItem(story)),
  };
}

export function getStory(id) {
  const story = STORIES.find((s) => s.id === id);
  if (!story) return null;
  return buildStoryDetail(story);
}

export function storySummary() {
  return storySummaryFromStories(STORIES);
}

/** Total number of sentences across the bundled picture-book library. */
export function storySentenceCount() {
  return STORIES.reduce(
    (sum, story) => sum + (Array.isArray(story.sentences) ? story.sentences.length : 0),
    0,
  );
}
