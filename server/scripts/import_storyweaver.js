/**
 * Imports the full StoryWeaver / Pratham Books English library into the cloud.
 *
 * Sources (local sparse git clones of the global-asp repos):
 *   pb-source/en/<id>_<slug>.md       CC-BY 4.0 story text (`##` = page break)
 *   pb-imagebank/large/<id>/NN.jpg    CC-BY 4.0 full-page illustrations
 *
 * Clone them once with:
 *   git clone --depth 1 --filter=blob:none --sparse \
 *     https://github.com/global-asp/pb-source.git   <cache>/pb-source
 *   git -C <cache>/pb-source sparse-checkout set en
 *   git clone --depth 1 --filter=blob:none --sparse \
 *     https://github.com/global-asp/pb-imagebank.git <cache>/pb-imagebank
 *   git -C <cache>/pb-imagebank sparse-checkout set large metadata
 *
 * Illustrations are recompressed with sharp (WebP, capped 1280px, q82) so the
 * library keeps print-quality clarity at a mobile-sync friendly size.
 *
 * The pipeline is idempotent: existing WebP files are reused, and Chinese
 * translations stored by translate_storyweaver_ai.js under
 * assets/stories/story_zh/<id>.json are re-applied on every run, so a
 * re-import never wipes translation work.
 *
 * Usage:
 *   node scripts/import_storyweaver.js                # full library
 *   node scripts/import_storyweaver.js --only 0001    # single book (smoke test)
 *   node scripts/import_storyweaver.js --force        # recompress all images
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { gradeReadingText } from '../src/resources/levels.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_BASE = path.join(ROOT, 'assets', 'stories');
const ZH_DIR = path.join(OUT_BASE, 'story_zh');

const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
}
const ONLY_ID = argValue('--only');
const FORCE = args.includes('--force');
const SOURCE_DIR =
  argValue('--src') || 'D:/Temp/opencode/swcache/pb-source/en';
const IMAGE_DIR =
  argValue('--img') || 'D:/Temp/opencode/swcache/pb-imagebank/large';
const MAX_EDGE = 1280;
const WEBP_QUALITY = 82;

/** Keyword rules used to bucket the 400 books into browsable topics. */
const TOPIC_RULES = [
  ['Animals', /\b(animal|dog|cat|lion|tiger|elephant|monkey|bird|fish|frog|rabbit|bear|hippo|snake|cow|goat|hen|mouse|deer|fawn|crocodile|tortoise|turtle|bee|ant|duck|puppy|kitten|donkey|horse|sheep|camel|fox|wolf|owl|sparrow|crow|parrot|peacock|butterfly|insect|spider)\b/i],
  ['Family', /\b(mother|father|sister|brother|grandma|grandmother|grandpa|grandfather|family|baby|mom|dad|aunt|uncle|cousin)\b/i],
  ['Nature', /\b(rain|wind|tree|river|mountain|sun|moon|star|sea|ocean|forest|plant|flower|season|weather|snow|cloud|sky|garden|seed|jungle|island|earth)\b/i],
  ['School', /\b(school|class|teacher|student|homework|book|read|learn|study|library|exam|pencil|classroom)\b/i],
  ['Feelings', /\b(happy|sad|angry|afraid|scared|brave|feel|feeling|smile|cry|tears|lonely|shy|proud|worry|fear|joy)\b/i],
  ['Food', /\b(food|eat|cook|rice|cake|fruit|mango|milk|hungry|bread|apple|banana|vegetable|soup|sweet|sugar|treat|lunch|dinner|breakfast)\b/i],
  ['Counting', /\b(count|number|how many|one|two|three|four|five|ten|math|adding)\b/i],
  ['Play', /\b(play|game|ball|kite|football|soccer|toy|swing|hide|seek|skip|jump rope|marble|doll)\b/i],
  ['Body', /\b(body|hair|eye|ear|hand|foot|teeth|tooth|nose|finger|tail|wing|skin|bone)\b/i],
  ['Adventure', /\b(journey|trip|adventure|travel|visit|explore|treasure|map|quest|forest run|escape)\b/i],
  ['Fables', /\b(folk|tale|fable|once upon|king|queen|prince|princess|dragon|ghost|magic|giant|fairy)\b/i],
];

function classifyTopic(text) {
  for (const [topic, pattern] of TOPIC_RULES) {
    if (pattern.test(text)) return topic;
  }
  return 'General';
}

/**
 * Reading band from the shared multi-factor rubric (levels.js) after dropping
 * long-form books: the library targets primary / junior-high readers only, so
 * anything averaging more than 50 words per page is still excluded.
 * Returns null for dropped books, otherwise { level, score, basis, metrics }.
 */
function estimateLevel(pages) {
  const wordsPerPage = pages.map(
    (page) => page.split(/\s+/).filter(Boolean).length,
  );
  const avg =
    wordsPerPage.reduce((sum, count) => sum + count, 0) /
    Math.max(1, wordsPerPage.length);
  if (avg > 50) return null;
  return gradeReadingText(pages);
}

/** Parses pb-source Markdown into { title, author, illustrator, pages }. */
function parseStory(markdown) {
  const lines = markdown.split(/\r?\n/);
  const title = (lines.find((line) => line.startsWith('# ')) || '')
    .replace(/^#\s+/, '')
    .trim();
  const pages = [];
  let buffer = [];
  let inMeta = false;
  const flush = () => {
    const text = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (text) pages.push(text);
    buffer = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('* License:') || line.startsWith('* Text:')) {
      inMeta = true;
    }
    if (inMeta) continue;
    if (line.startsWith('# ')) continue;
    if (line === '##') {
      flush();
      continue;
    }
    if (line) buffer.push(line);
  }
  flush();
  const pickMeta = (key) => {
    const match = markdown.match(new RegExp(`^\\*\\s*${key}:\\s*(.+)$`, 'm'));
    return match ? match[1].trim() : '';
  };
  return {
    title,
    author: pickMeta('Text'),
    illustrator: pickMeta('Illustration'),
    translator: pickMeta('Translation'),
    pages,
  };
}

/** Compresses one JPEG page into OUT_DIR as WebP. Returns the public path. */
async function compressPage(sourcePath, outDir, outName) {
  const outPath = path.join(outDir, outName);
  if (FORCE || !fs.existsSync(outPath)) {
    await sharp(sourcePath)
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY, effort: 4 })
      .toFile(outPath);
  }
  return `/assets/stories/${path.basename(outDir)}/${outName}`;
}

/** Re-applies stored AI translations (if any) to a freshly built story. */
function applyStoredTranslation(story) {
  const zhPath = path.join(ZH_DIR, `${story.id}.json`);
  if (!fs.existsSync(zhPath)) return false;
  try {
    const stored = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
    if (stored.titleZh) {
      story.titleZh = stored.titleZh;
      story.summary = `${story.title} · ${stored.titleZh}`;
    }
    if (Array.isArray(stored.pages)) {
      story.sentences.forEach((sentence, i) => {
        if (stored.pages[i]) sentence.translation = stored.pages[i];
      });
    }
    return true;
  } catch (error) {
    console.warn(`WARN story_zh/${story.id}.json unreadable: ${error.message}`);
    return false;
  }
}

const manifestPath = path.join(OUT_BASE, 'stories.json');
const previous = JSON.parse(
  fs.readFileSync(manifestPath, 'utf8'),
);
// Keep the curated African-Storybook entries, drop stale sw_ re-imports.
const kept = previous.filter((story) => !String(story.id).startsWith('sw_'));
const manifest = [];
const skipped = [];
let bytesIn = 0;
let bytesOut = 0;
let imagesDone = 0;

const files = fs
  .readdirSync(SOURCE_DIR)
  .filter((name) => name.endsWith('.md'))
  .sort();

for (const fileName of files) {
  const bookId = fileName.split('_')[0];
  if (ONLY_ID && bookId !== ONLY_ID && !fileName.includes(ONLY_ID)) continue;

  const sourcePath = path.join(SOURCE_DIR, fileName);
  const story = parseStory(fs.readFileSync(sourcePath, 'utf8'));
  if (!story.title || story.pages.length === 0) {
    skipped.push(`${bookId} (no parseable text)`);
    continue;
  }

  const imageDir = path.join(IMAGE_DIR, bookId);
  if (!fs.existsSync(imageDir)) {
    skipped.push(`${bookId} "${story.title}" (no illustration folder)`);
    continue;
  }

  // The library targets primary / junior-high readers: drop long-form
  // chapter texts and clear any stale compressed output from earlier runs.
  const grade = estimateLevel(story.pages);
  if (!grade) {
    const staleDir = path.join(OUT_BASE, `sw_${bookId}`);
    if (fs.existsSync(staleDir)) {
      fs.rmSync(staleDir, { recursive: true, force: true });
    }
    skipped.push(`${bookId} "${story.title}" (above junior-high level)`);
    continue;
  }
  const level = grade.level;
  const jpgs = fs
    .readdirSync(imageDir)
    .filter((name) => /\.jpe?g$/i.test(name))
    .sort();

  // pb-imagebank convention: NN.jpg; when there is one more image than text
  // pages the first file is the cover. Otherwise images align 1:1 with pages.
  const hasCover = jpgs.length === story.pages.length + 1;
  const pageCount = hasCover ? jpgs.length - 1 : Math.min(story.pages.length, jpgs.length);
  if (pageCount === 0) {
    skipped.push(`${bookId} "${story.title}" (zero aligned pages)`);
    continue;
  }

  const outDir = path.join(OUT_BASE, `sw_${bookId}`);
  fs.mkdirSync(outDir, { recursive: true });

  let cover = null;
  if (hasCover) {
    cover = await compressPage(
      path.join(imageDir, jpgs[0]),
      outDir,
      'cover.webp',
    );
    for (let i = 0; i < pageCount; i++) {
      await compressPage(path.join(imageDir, jpgs[i + 1]), outDir, `${String(i + 1).padStart(2, '0')}.webp`);
    }
  } else {
    for (let i = 0; i < pageCount; i++) {
      await compressPage(path.join(imageDir, jpgs[i]), outDir, `${String(i + 1).padStart(2, '0')}.webp`);
    }
  }
  imagesDone += hasCover ? pageCount + 1 : pageCount;

  const topic = classifyTopic(story.pages.join(' '));
  const entry = {
    id: `sw_${bookId}`,
    slug: fileName.replace(/\.md$/, ''),
    title: story.title,
    titleZh: '',
    level,
    levelBasis: { method: grade.basis, score: grade.score, ...grade.metrics },
    topic,
    coverEmoji: '📖',
    summary: story.title,
    source: 'StoryWeaver / Pratham Books',
    attribution: {
      author: story.author,
      illustrator: story.illustrator,
      translator: story.translator,
      license: 'CC-BY 4.0',
      nonCommercial: false,
      url: `https://github.com/global-asp/pb-source/blob/master/en/${fileName}`,
    },
    cover,
    sentences: [],
  };
  for (let i = 0; i < pageCount; i++) {
    entry.sentences.push({
      text: story.pages[i],
      translation: '',
      image: `/assets/stories/sw_${bookId}/${String(i + 1).padStart(2, '0')}.webp`,
    });
  }
  entry.pageCount = entry.sentences.length;
  entry.hasImages = true;
  applyStoredTranslation(entry);
  manifest.push(entry);
  console.log(
    `OK sw_${bookId} "${story.title}" | ${level} · ${topic} | ` +
      `${pageCount} pages${hasCover ? ' + cover' : ''}`,
  );
}

const merged = [...kept, ...manifest].sort((a, b) =>
  String(a.id).localeCompare(String(b.id)),
);
fs.mkdirSync(OUT_BASE, { recursive: true });
fs.writeFileSync(manifestPath, JSON.stringify(merged, null, 2), 'utf8');

const swCount = merged.filter((story) => String(story.id).startsWith('sw_')).length;
console.log(`\nImported ${manifest.length} StoryWeaver books (library now holds ${swCount} sw_ + ${kept.length} curated).`);
console.log(`Images recompressed this run: ${imagesDone}.`);
if (skipped.length > 0) {
  console.log(`Skipped ${skipped.length}:`);
  for (const reason of skipped) console.log(`  - ${reason}`);
}
