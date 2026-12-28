/**
 * Imports open-licensed (CC BY 4.0) picture books from Book Dash
 * (https://github.com/bookdash/bookdash-books) and merges them idempotently
 * into `server/assets/stories/stories.json`.
 *
 * Clone once:
 *   git clone --depth 1 https://github.com/bookdash/bookdash-books.git <cache>/bookdash-books
 *
 * Usage:
 *   node scripts/import_bookdash.js --src <cache>/bookdash-books
 *   node scripts/import_bookdash.js --src <cache>/bookdash-books --only <slug>
 *   node scripts/import_bookdash.js --src <cache>/bookdash-books --dry-run
 *   node scripts/import_bookdash.js --src <cache>/bookdash-books --force
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { gradeReadingText } from '../src/resources/levels.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_BASE = path.join(ROOT, 'assets', 'stories');
const STORIES_JSON = path.join(OUT_BASE, 'stories.json');

const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
}

const SOURCE_DIR = argValue('--src') || 'D:/Temp/opencode/bookdash-books';
const ONLY_SLUG = argValue('--only');
const DRY_RUN = args.includes('--dry-run');
const FORCE = args.includes('--force');
const MAX_EDGE = 1280;
const WEBP_QUALITY = 82;

const TOPIC_RULES = [
  ['Animals', /\b(animal|dog|cat|lion|tiger|elephant|monkey|bird|fish|frog|rabbit|bear|hippo|snake|cow|goat|hen|mouse|owl|bee|ant|duck|fox|zebra|giraffe)\b/i],
  ['Family', /\b(mother|father|sister|brother|grandma|grandmother|grandpa|grandfather|family|baby|mom|dad|mama|gogo|koko)\b/i],
  ['Nature', /\b(rain|wind|tree|river|mountain|sun|moon|star|sea|ocean|forest|plant|flower|sky|garden|seed|earth)\b/i],
  ['School', /\b(school|class|teacher|student|book|read|learn|study|library|pencil)\b/i],
  ['Feelings', /\b(happy|sad|angry|afraid|scared|brave|feel|smile|cry|shy|proud|friend|love)\b/i],
];

function inferTopic(text) {
  for (const [topic, re] of TOPIC_RULES) {
    if (re.test(text)) return topic;
  }
  return 'Stories';
}

function stripFrontmatterAndMd(raw) {
  const withoutFm = raw.replace(/^---[\s\S]*?---\s*/, '');
  return withoutFm
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findBookDirs(rootDir) {
  if (!fs.existsSync(rootDir)) return [];
  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  const dirs = [];
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const full = path.join(rootDir, e.name);
    if (fs.existsSync(path.join(full, 'en', 'index.md'))) {
      dirs.push({ slug: e.name, dir: full });
    }
  }
  return dirs;
}

function parseTitleFromFrontmatter(raw, fallbackSlug) {
  const fm = raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (fm) {
    const m = fm[1].match(/^title:\s*(.+)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  return fallbackSlug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractBookPages(bookDir) {
  const indexPath = path.join(bookDir, 'en', 'index.md');
  const imgDir = path.join(bookDir, 'en', 'images');
  const raw = fs.readFileSync(indexPath, 'utf8');
  const title = parseTitleFromFrontmatter(raw, path.basename(bookDir));
  const body = raw.replace(/^---[\s\S]*?---\s*/, '');

  // Match each image marker: ![alt]({{ site.image-set }}/NN.jpg)
  const imgRe = /!\[([^\]]*)\]\(\s*(?:\{\{\s*site\.image-set\s*\}\}\/)?([^)\s]+)\s*\)/g;
  const matches = [...body.matchAll(imgRe)];
  const pages = [];

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const alt = stripFrontmatterAndMd(m[1] || '');
    const imgFile = path.basename(m[2] || '');
    if (/logo|cover/i.test(imgFile)) continue;

    const start = m.index + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    const chunk = body.slice(start, end)
      .replace(/\{:[^}]+\}/g, '')
      .replace(/^#+\s+.*$/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

    const text = chunk.length >= 6 ? chunk : alt;
    if (text.length < 6) continue;

    const imgPath = path.join(imgDir, imgFile);
    pages.push({
      text,
      imageSrc: fs.existsSync(imgPath) ? imgPath : null,
    });
  }

  const coverPath = path.join(imgDir, 'cover.jpg');
  return {
    title,
    coverSrc: fs.existsSync(coverPath) ? coverPath : null,
    pages,
  };
}

async function ensureWebp(srcPath, destPath) {
  if (!srcPath || !fs.existsSync(srcPath)) return false;
  if (!FORCE && fs.existsSync(destPath)) return true;
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  await sharp(srcPath)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(destPath);
  return true;
}

async function main() {
  const candidates = findBookDirs(SOURCE_DIR)
    .filter((b) => !ONLY_SLUG || b.slug === ONLY_SLUG);

  if (candidates.length === 0) {
    console.log(`No Book Dash books found in "${SOURCE_DIR}".`);
    console.log('Clone first: git clone --depth 1 https://github.com/bookdash/bookdash-books.git');
    return;
  }

  let existing = [];
  if (fs.existsSync(STORIES_JSON)) {
    try {
      existing = JSON.parse(fs.readFileSync(STORIES_JSON, 'utf8'));
    } catch {
      existing = [];
    }
  }
  const byId = new Map(existing.map((s) => [s.id, s]));
  let importedCount = 0;

  for (const { slug, dir } of candidates) {
    const { title, coverSrc, pages } = extractBookPages(dir);
    if (pages.length < 3) continue;

    const id = `bd-${slug}`;
    const fullText = pages.map((p) => p.text).join(' ');
    const grading = gradeReadingText(fullText);
    const sentences = [];

    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const fileName = `${String(i + 1).padStart(2, '0')}.webp`;
      const destFile = path.join(OUT_BASE, id, fileName);
      let imageUrl = '';
      if (!DRY_RUN && p.imageSrc) {
        const ok = await ensureWebp(p.imageSrc, destFile);
        if (ok) imageUrl = `/assets/stories/${id}/${fileName}`;
      }
      sentences.push({
        text: p.text,
        translation: '',
        ...(imageUrl ? { image: imageUrl } : {}),
      });
    }

    let coverImage = sentences.find((s) => s.image)?.image || '';
    if (!DRY_RUN && coverSrc) {
      const coverDest = path.join(OUT_BASE, id, 'cover.webp');
      if (await ensureWebp(coverSrc, coverDest)) {
        coverImage = `/assets/stories/${id}/cover.webp`;
      }
    }
    const record = {
      id,
      title,
      titleZh: title,
      level: grading.level,
      topic: inferTopic(fullText),
      coverEmoji: '📖',
      ...(coverImage ? { coverImage } : {}),
      summary: pages[0].text.slice(0, 120),
      source: 'Book Dash (CC BY 4.0)',
      license: 'CC BY 4.0',
      sentences,
    };
    byId.set(id, record);
    importedCount++;
  }

  console.log(`Processed ${importedCount} Book Dash stories (dryRun=${DRY_RUN}).`);
  if (!DRY_RUN && importedCount > 0) {
    fs.mkdirSync(OUT_BASE, { recursive: true });
    fs.writeFileSync(STORIES_JSON, JSON.stringify([...byId.values()], null, 2), 'utf8');
    console.log(`Updated ${STORIES_JSON} (total ${byId.size} stories).`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
