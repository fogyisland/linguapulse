import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_LESSONS } from '../src/curriculum.js';
import { LEVEL_GUIDE } from '../src/resources/levels.js';
import { VOCABULARY } from '../src/resources/vocabulary.js';
import { STORIES, loadStorySeed, storySeedDigest } from '../src/resources/stories.js';
import { validateStorySeed } from '../src/resources/story_seed.js';
import {
  getActiveContentVersion,
  readSeedJson,
  seedDirForVersion,
} from '../src/resources/content_seed.js';
import {
  CONTENT_VERSION,
  contentVersionSummary,
  getContentManifest,
} from '../src/resources/content_manifest.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');
const BASELINE_STORIES_SHA =
  '18f428803d345d2661ed1ae0ecaa990a22adc4d756bcb9235e10ccdf993f55d3';

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

test('content seed pack v1.0 holds every bundled seed and matches runtime modules', () => {
  assert.equal(getActiveContentVersion(), '1.0');
  assert.equal(CONTENT_VERSION, '1.0');

  const manifest = getContentManifest();
  assert.equal(manifest.version, '1.0');
  assert.equal(manifest.releaseDate, '2026-12-25');
  assert.deepEqual(manifest.counts, {
    curriculumLessons: 42,
    vocabulary: 128,
    stories: 604,
    storySentences: 7282,
    storyTopics: 16,
  });
  assert.deepEqual(manifest.vocabularyByLevel, { A2: 26, B1: 26, B2: 35, C1: 41 });
  assert.deepEqual(manifest.storiesByLevel, { A2: 471, B1: 88, B2: 37, C1: 8 });
  assert.equal(manifest.hashes.stories, BASELINE_STORIES_SHA);
  assert.match(manifest.hashes.content, /^[0-9a-f]{64}$/);
  assert.match(contentVersionSummary(manifest), /内容库 v1\.0/);

  const seedDir = seedDirForVersion('1.0');
  for (const file of [
    'stories.json',
    'curriculum.json',
    'vocabulary.json',
    'levels.json',
    'manifest.json',
  ]) {
    assert.ok(fs.existsSync(path.join(seedDir, file)), `missing seed file ${file}`);
  }

  const storiesPath = path.join(seedDir, 'stories.json');
  assert.equal(sha256(fs.readFileSync(storiesPath)), BASELINE_STORIES_SHA);
  assert.equal(storySeedDigest(), BASELINE_STORIES_SHA);
  const packedStories = JSON.parse(fs.readFileSync(storiesPath, 'utf8'));
  validateStorySeed(packedStories);
  assert.deepEqual(packedStories, STORIES);
  assert.equal(STORIES.length, manifest.counts.stories);
  assert.equal(loadStorySeed().length, manifest.counts.stories);

  assert.deepEqual(readSeedJson('curriculum.json'), BUILTIN_LESSONS);
  assert.deepEqual(readSeedJson('vocabulary.json'), VOCABULARY);
  assert.deepEqual(readSeedJson('levels.json'), LEVEL_GUIDE);
});

test('content seed builder validates versions and protects existing packs', async () => {
  const { buildContentSeedPack } = await import('../scripts/build_content_seed.js');
  assert.throws(() => buildContentSeedPack({ version: 'bad' }), /Invalid content version/);
  assert.throws(
    () => buildContentSeedPack({ version: '1.0', releaseDate: '2026-12-25' }),
    /already exists/,
  );
});
