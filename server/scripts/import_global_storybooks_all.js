/**
 * Imports ALL open-licensed bilingual (EN + ZH) picture books from a local
 * clone of `global-asp/sbc-source` + `global-asp/gsn-imagebank`, compresses
 * illustrations to WebP, auto-grades CEFR level, and merges idempotently into
 * `server/assets/stories/stories.json`.
 *
 * Usage:
 *   node scripts/import_global_storybooks_all.js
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

const SBC_DIR = 'D:/Temp/opencode/sbc-source';
const IMG_DIR = 'D:/Temp/opencode/gsn-imagebank';
const MAX_EDGE = 1280;
const WEBP_QUALITY = 82;

const TOPIC_RULES = [
  ['Animals', /\b(animal|dog|cat|lion|tiger|elephant|monkey|bird|fish|frog|rabbit|bear|hippo|snake|cow|goat|hen|mouse|owl|bee|ant|duck|fox|zebra|giraffe|chicken|millipede)\b/i],
  ['Family', /\b(mother|father|sister|brother|grandma|grandmother|grandpa|grandfather|family|baby|mom|dad|aunt|uncle)\b/i],
  ['Nature', /\b(rain|wind|tree|river|mountain|sun|moon|star|sea|ocean|forest|plant|flower|sky|garden|seed|earth)\b/i],
  ['School', /\b(school|class|teacher|student|book|read|learn|study|library|pencil|uniform|clothes)\b/i],
  ['Feelings', /\b(happy|sad|angry|afraid|scared|brave|feel|feeling|smile|cry|shy|proud|friend|love|decision)\b/i],
  ['Sports', /\b(soccer|football|ball|run|race|play|game|team|win|sport)\b/i],
];

function inferTopic(text) {
  for (const [topic, re] of TOPIC_RULES) {
    if (re.test(text)) return topic;
  }
  return 'Fables';
}

function parsePages(markdown) {
  const lines = markdown.split(/\r?\n/);
  const title = (lines.find((l) => l.startsWith('# ')) || '').replace(/^#\s+/, '').trim();
  const pages = [];
  let buffer = [];
  const flush = () => {
    const text = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (text) pages.push(text);
    buffer = [];
  };
  let inMeta = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('* License:') || line.startsWith('* Text:')) inMeta = true;
    if (inMeta) continue;
    if (line.startsWith('# ')) continue;
    if (line === '##') { flush(); continue; }
    if (line) buffer.push(line);
  }
  flush();
  return { title, pages };
}

function parseAttribution(markdown) {
  const pick = (key) => {
    const m = markdown.match(new RegExp(`^\\*\\s*${key}:\\s*(.+)$`, 'm'));
    return m ? m[1].trim() : '';
  };
  return {
    license: (markdown.match(/License:\s*\[?([A-Z\-]+)/i) || [])[1] || 'CC-BY',
    author: pick('Text'),
    illustrator: pick('Illustration'),
  };
}

async function ensureWebp(srcPath, destPath) {
  if (!fs.existsSync(srcPath)) return false;
  if (fs.existsSync(destPath)) return true;
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  await sharp(srcPath)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(destPath);
  return true;
}

async function main() {
  const enDir = path.join(SBC_DIR, 'en');
  const zhDir = path.join(SBC_DIR, 'zh');
  if (!fs.existsSync(enDir)) {
    console.error('Missing sbc-source/en at', enDir);
    process.exit(1);
  }

  const existing = fs.existsSync(STORIES_JSON)
    ? JSON.parse(fs.readFileSync(STORIES_JSON, 'utf8'))
    : [];
  const byId = new Map(existing.map((s) => [s.id, s]));

  const files = fs.readdirSync(enDir).filter((f) => f.endsWith('.md')).sort();
  const zhById = new Map();
  if (fs.existsSync(zhDir)) {
    for (const f of fs.readdirSync(zhDir).filter((x) => x.endsWith('.md'))) {
      zhById.set(f.split('_')[0], path.join(zhDir, f));
    }
  }
  let added = 0;
  let updated = 0;

  for (const file of files) {
    const id = file.split('_')[0];
    const enMd = fs.readFileSync(path.join(enDir, file), 'utf8');
    const { title, pages } = parsePages(enMd);
    if (!title || pages.length < 2) continue;

    const zhPath = zhById.get(id);
    const zhParsed = zhPath && fs.existsSync(zhPath)
      ? parsePages(fs.readFileSync(zhPath, 'utf8'))
      : { title: '', pages: [] };

    const attr = parseAttribution(enMd);
    const imgFolder = path.join(IMG_DIR, id);
    const prev = byId.get(id);
    const imgFiles = fs.existsSync(imgFolder)
      ? fs.readdirSync(imgFolder).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()
      : [];
    const hasCover = imgFiles.length >= pages.length + 1;
    const sentences = [];

    let coverImage = '';
    if (hasCover) {
      const coverSrc = path.join(imgFolder, imgFiles[0]);
      const coverDest = path.join(OUT_BASE, id, 'cover.webp');
      if (await ensureWebp(coverSrc, coverDest)) {
        coverImage = `/assets/stories/${id}/cover.webp`;
      }
    }

    for (let i = 0; i < pages.length; i++) {
      const srcName = imgFiles[hasCover ? i + 1 : i];
      const srcImg = srcName ? path.join(imgFolder, srcName) : null;
      const idxStr = String(i + 1).padStart(2, '0');
      const destWebp = path.join(OUT_BASE, id, `${idxStr}.webp`);
      if (srcImg && fs.existsSync(srcImg)) {
        fs.mkdirSync(path.dirname(destWebp), { recursive: true });
        await sharp(srcImg)
          .rotate()
          .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY })
          .toFile(destWebp);
      }
      const imageUrl = fs.existsSync(destWebp) ? `/assets/stories/${id}/${idxStr}.webp` : '';
      sentences.push({
        text: pages[i],
        translation: zhParsed.pages[i] || prev?.sentences?.[i]?.translation || '',
        ...(imageUrl ? { image: imageUrl } : {}),
      });
    }

    const fullText = pages.join(' ');
    const grading = gradeReadingText(fullText);
    coverImage = coverImage || sentences.find((s) => s.image)?.image || prev?.coverImage || '';
    const record = {
      id,
      title,
      titleZh: zhParsed.title || prev?.titleZh || title,
      level: prev?.level || grading.level,
      topic: prev?.topic || inferTopic(fullText),
      coverEmoji: prev?.coverEmoji || '📖',
      ...(coverImage ? { coverImage } : {}),
      summary: prev?.summary || pages[0].slice(0, 120),
      source: `Global Storybooks / African Storybook · ${attr.license}`,
      attribution: prev?.attribution || {
        license: attr.license,
        author: attr.author,
        illustrator: attr.illustrator,
      },
      sentences,
    };

    if (prev) updated++;
    else added++;
    byId.set(id, record);
  }

  fs.writeFileSync(STORIES_JSON, JSON.stringify([...byId.values()], null, 2), 'utf8');
  console.log(`Global Storybooks done: added=${added}, updated=${updated}, total=${byId.size}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
