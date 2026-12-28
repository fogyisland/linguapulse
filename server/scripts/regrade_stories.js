/**
 * Re-grades the imported StoryWeaver picture books with the shared
 * readability rubric (readability-v2, see src/resources/levels.js).
 *
 * - Imported books (`sw_*`) get a freshly computed level + `levelBasis`.
 * - Curated books keep their hand-assigned level and are tagged with
 *   `levelBasis: { method: 'manual-curation' }`.
 *
 * Usage:
 *   node scripts/regrade_stories.js            # dry run, prints the diff
 *   node scripts/regrade_stories.js --apply    # writes stories.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CEFR_LEVELS, gradeReadingText } from '../src/resources/levels.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORIES_PATH = path.resolve(__dirname, '../assets/stories/stories.json');
const APPLY = process.argv.includes('--apply');

const stories = JSON.parse(fs.readFileSync(STORIES_PATH, 'utf8'));
if (!Array.isArray(stories)) {
  console.error('stories.json is not an array');
  process.exit(1);
}

const emptyCounts = () => Object.fromEntries(CEFR_LEVELS.map((level) => [level, 0]));
const before = { imported: emptyCounts(), curated: emptyCounts() };
const after = { imported: emptyCounts(), curated: emptyCounts() };
let changed = 0;
const samples = [];

for (const story of stories) {
  const isImported = String(story.id).startsWith('sw_');
  const bucket = isImported ? 'imported' : 'curated';
  if (before[bucket][story.level] !== undefined) before[bucket][story.level] += 1;

  if (isImported) {
    const grade = gradeReadingText(story.sentences);
    if (grade.level !== story.level) {
      changed += 1;
      if (samples.length < 8) {
        samples.push(`${story.id} ${story.level} -> ${grade.level} (score ${grade.score})`);
      }
    }
    story.level = grade.level;
    story.levelBasis = {
      method: grade.basis,
      score: grade.score,
      ...grade.metrics,
    };
  } else if (!story.levelBasis) {
    story.levelBasis = { method: 'manual-curation' };
  }
  after[bucket][story.level] += 1;
}

console.log('imported before:', JSON.stringify(before.imported));
console.log('imported after: ', JSON.stringify(after.imported));
console.log('curated:        ', JSON.stringify(after.curated));
console.log(`imported books re-graded: ${changed} / ${stories.filter((s) => String(s.id).startsWith('sw_')).length}`);
if (samples.length) console.log('samples:\n  ' + samples.join('\n  '));

if (APPLY) {
  fs.writeFileSync(STORIES_PATH, JSON.stringify(stories, null, 2) + '\n');
  console.log(`written: ${STORIES_PATH} (${stories.length} stories)`);
} else {
  console.log('dry run only — pass --apply to write stories.json');
}
