/**
 * Builds an immutable content seed pack from the current source content.
 *
 * Usage:
 *   node scripts/build_content_seed.js --version 1.0 --release-date 2026-12-25 --activate
 *
 * Inputs:
 *   - `src/curriculum.js`      -> BUILTIN_LESSONS
 *   - `src/resources/vocabulary.js` -> VOCABULARY
 *   - `src/resources/levels.js`     -> LEVEL_GUIDE
 *   - `assets/stories/stories.json` -> raw picture-book workspace output
 *
 * Output:
 *   - `seeds/<version>/stories.json`    (byte-for-byte copy of the source)
 *   - `seeds/<version>/curriculum.json`
 *   - `seeds/<version>/vocabulary.json`
 *   - `seeds/<version>/levels.json`
 *   - `seeds/<version>/manifest.json`
 *   - `seeds/index.json` when `--activate` is passed
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_LESSONS } from '../src/curriculum.js';
import { LEVEL_GUIDE } from '../src/resources/levels.js';
import { VOCABULARY, vocabularySummary } from '../src/resources/vocabulary.js';
import { validateStorySeed } from '../src/resources/story_seed.js';
import {
  SEEDS_ROOT,
  SEED_INDEX_PATH,
  seedDirForVersion,
} from '../src/resources/content_seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');
const SOURCE_STORIES = path.join(SERVER_ROOT, 'assets', 'stories', 'stories.json');
const USAGE =
  'Usage: node scripts/build_content_seed.js --version <x.y> [--release-date YYYY-MM-DD] ' +
  '[--activate] [--force]';

function readOption(flag) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? String(process.argv[index + 1] || '') : '';
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function fail(message) {
  console.error(`[content:build] ${message}`);
  process.exit(1);
}

export function buildContentSeedPack({
  version,
  releaseDate,
  activate = false,
  force = false,
}) {
  const cleanVersion = String(version || '').trim();
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(cleanVersion)) {
    throw new Error(`Invalid content version "${version}" (expected e.g. 1.0). ${USAGE}`);
  }
  const cleanDate = String(releaseDate || '').trim() || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    throw new Error(`Invalid release date "${releaseDate}" (expected YYYY-MM-DD). ${USAGE}`);
  }
  if (!fs.existsSync(SOURCE_STORIES)) {
    throw new Error(`Story source not found: ${SOURCE_STORIES}`);
  }

  const targetDir = seedDirForVersion(cleanVersion);
  if (fs.existsSync(targetDir) && !force) {
    throw new Error(
      `Seed pack already exists: ${targetDir}. Pass --force to rebuild it ` +
      '(existing seed packs should normally stay immutable).',
    );
  }

  const storiesBuffer = fs.readFileSync(SOURCE_STORIES);
  let stories;
  try {
    stories = JSON.parse(storiesBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`Failed to parse ${SOURCE_STORIES}: ${error?.message || error}`);
  }
  validateStorySeed(stories);

  const storiesByLevel = { A2: 0, B1: 0, B2: 0, C1: 0 };
  const topics = new Set();
  let storySentences = 0;
  for (const story of stories) {
    const level = String(story.level || '').toUpperCase();
    storiesByLevel[level] = (storiesByLevel[level] || 0) + 1;
    storySentences += Array.isArray(story.sentences) ? story.sentences.length : 0;
    if (story.topic) topics.add(String(story.topic));
  }

  const curriculumDigest = sha256(JSON.stringify(BUILTIN_LESSONS));
  const vocabularyDigest = sha256(JSON.stringify(VOCABULARY));
  const levelsDigest = sha256(JSON.stringify(LEVEL_GUIDE));
  const storiesDigest = sha256(storiesBuffer);
  const contentFingerprint = sha256(JSON.stringify({
    version: cleanVersion,
    curriculum: curriculumDigest,
    vocabulary: vocabularyDigest,
    levels: levelsDigest,
    stories: storiesDigest,
  }));

  const manifest = {
    version: cleanVersion,
    releaseDate: cleanDate,
    counts: {
      curriculumLessons: BUILTIN_LESSONS.length,
      vocabulary: VOCABULARY.length,
      stories: stories.length,
      storySentences,
      storyTopics: topics.size,
    },
    vocabularyByLevel: vocabularySummary(),
    storiesByLevel,
    hashes: {
      curriculum: curriculumDigest,
      vocabulary: vocabularyDigest,
      levels: levelsDigest,
      stories: storiesDigest,
      content: contentFingerprint,
    },
    files: {
      stories: 'stories.json',
      curriculum: 'curriculum.json',
      vocabulary: 'vocabulary.json',
      levels: 'levels.json',
    },
  };

  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'stories.json'), storiesBuffer);
  fs.writeFileSync(
    path.join(targetDir, 'curriculum.json'),
    JSON.stringify(BUILTIN_LESSONS, null, 2) + '\n',
    'utf8',
  );
  fs.writeFileSync(
    path.join(targetDir, 'vocabulary.json'),
    JSON.stringify(VOCABULARY, null, 2) + '\n',
    'utf8',
  );
  fs.writeFileSync(
    path.join(targetDir, 'levels.json'),
    JSON.stringify(LEVEL_GUIDE, null, 2) + '\n',
    'utf8',
  );
  fs.writeFileSync(
    path.join(targetDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8',
  );

  if (activate) {
    fs.mkdirSync(SEEDS_ROOT, { recursive: true });
    fs.writeFileSync(
      SEED_INDEX_PATH,
      JSON.stringify({ current: cleanVersion }, null, 2) + '\n',
      'utf8',
    );
  }

  return { targetDir, manifest, activated: Boolean(activate) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const version = readOption('--version');
    if (!version) fail(USAGE);
    const result = buildContentSeedPack({
      version,
      releaseDate: readOption('--release-date'),
      activate: process.argv.includes('--activate'),
      force: process.argv.includes('--force'),
    });
    const counts = result.manifest.counts;
    console.log(
      `Content seed pack v${result.manifest.version} written to ${result.targetDir}` +
      `${result.activated ? ' (activated in seeds/index.json)' : ''}`,
    );
    console.log(
      `  curriculum lessons: ${counts.curriculumLessons}, vocabulary: ${counts.vocabulary}, ` +
      `stories: ${counts.stories} (${counts.storySentences} sentences), topics: ${counts.storyTopics}`,
    );
    console.log(`  stories sha256: ${result.manifest.hashes.stories}`);
    console.log(`  content fingerprint: ${result.manifest.hashes.content}`);
  } catch (error) {
    fail(error?.message || error);
  }
}
