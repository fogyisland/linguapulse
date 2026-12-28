/**
 * Imports REAL open-licensed picture books from the Global Storybooks /
 * African Storybook project (global-asp on GitHub).
 *
 * For each story we download:
 *   - the English source text (Markdown, `##`-separated pages)
 *   - the Chinese translation when available (best effort)
 *   - every illustration page (JPEG)
 *
 * Everything is stored under `server/assets/stories/<id>/` and a
 * `stories.json` manifest is written so the API can serve real picture books
 * with per-page images, text and licensing/attribution.
 *
 * Licensing: every story keeps its original license (CC BY / CC BY-NC) and
 * the author + illustrator credits. NonCommercial titles are flagged.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_BASE = path.join(ROOT, 'assets', 'stories');

const RAW_TEXT = 'https://raw.githubusercontent.com/global-asp/sbc-source/master';
const RAW_IMG = 'https://raw.githubusercontent.com/global-asp/gsn-imagebank/master';

// Curated starter set: short, clear, well-illustrated stories.
// `level` is our CEFR estimate based on sentence length and vocabulary.
const CURATED = [
  { slug: '0087_i-like-to-read', id: '0087', titleZh: '我喜欢读书！', level: 'A2', topic: 'Daily life' },
  { slug: '0002_look-at-the-animals', id: '0002', titleZh: '看这些动物', level: 'A2', topic: 'Animals' },
  { slug: '0009_where-is-my-cat', id: '0009', titleZh: '我的猫在哪里？', level: 'A2', topic: 'Daily life' },
  { slug: '0030_feelings', id: '0030', titleZh: '各种各样的感受', level: 'A2', topic: 'Feelings' },
  { slug: '0001_a-very-tall-man', id: '0001', titleZh: '一个很高的人', level: 'A2', topic: 'Fables' },
  { slug: '0004_goat-dog-and-cow', id: '0004', titleZh: '山羊、狗和奶牛', level: 'B1', topic: 'Fables' },
  { slug: '0095_zama-is-great', id: '0095', titleZh: '扎马真棒！', level: 'B1', topic: 'Daily life' },
  { slug: '0234_andiswa-soccer-star', id: '0234', titleZh: '足球明星安迪丝瓦', level: 'B1', topic: 'Sports' },
  { slug: '0089_khalai-talks-to-plants', id: '0089', titleZh: '卡莱和植物说话', level: 'B2', topic: 'Nature' },
  { slug: '0111_why-hippos-have-no-hair', id: '0111', titleZh: '为什么河马没有毛', level: 'B2', topic: 'Fables' },
  { slug: '0141_chicken-and-millipede', id: '0141', titleZh: '小鸡和千足虫', level: 'B2', topic: 'Fables' },
  { slug: '0066_nozibele-and-the-three-hairs', id: '0066', titleZh: '诺齐贝勒和三根头发', level: 'C1', topic: 'Fables' },
];

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.text();
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) return false;
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return true;
}

/** Parses the Global Storybooks Markdown into ordered pages. */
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
    if (line.startsWith('* License:') || line.startsWith('* Text:')) { inMeta = true; }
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

const manifest = [];

for (const entry of CURATED) {
  const enUrl = `${RAW_TEXT}/en/${entry.slug}.md`;
  const zhUrl = `${RAW_TEXT}/zh/${entry.slug}.md`;
  const enMd = await fetchText(enUrl);
  if (!enMd) { console.log(`SKIP ${entry.slug} (no English source)`); continue; }

  const { title, pages } = parsePages(enMd);
  const attribution = parseAttribution(enMd);
  const zhMd = await fetchText(zhUrl);
  const zhPages = zhMd ? parsePages(zhMd).pages : [];

  // Download illustrations (up to the number of text pages + 1 cover).
  const images = [];
  for (let i = 1; i <= pages.length + 1; i++) {
    const fileName = `${String(i).padStart(2, '0')}.jpg`;
    const url = `${RAW_IMG}/${entry.id}/${fileName}`;
    const dest = path.join(OUT_BASE, entry.id, fileName);
    const ok = await download(url, dest);
    if (ok) images.push(`/assets/stories/${entry.id}/${fileName}`);
    if (!ok && i > 1) break; // stop at the first missing page
  }

  const pageCount = Math.min(pages.length, images.length);
  const story = {
    id: entry.id,
    slug: entry.slug,
    title: title || entry.slug,
    titleZh: entry.titleZh,
    level: entry.level,
    topic: entry.topic,
    coverEmoji: '📖',
    summary: `${title || entry.slug} · ${entry.titleZh}`,
    source: `Global Storybooks / African Storybook · ${attribution.license}`,
    attribution: {
      author: attribution.author,
      illustrator: attribution.illustrator,
      license: attribution.license,
      nonCommercial: attribution.license.includes('NC'),
      url: `https://github.com/global-asp/sbc-source/blob/master/en/${entry.slug}.md`,
    },
    sentences: [],
  };

  for (let i = 0; i < pageCount; i++) {
    story.sentences.push({
      text: pages[i],
      translation: zhPages[i] || '',
      image: images[i] || null,
    });
  }

  story.pageCount = story.sentences.length;
  story.hasImages = story.sentences.some((s) => s.image);
  manifest.push(story);
  console.log(
    `OK ${entry.id} ${title} | ${story.sentences.length} pages | ` +
    `${images.length} images | zh:${zhPages.length > 0 ? 'yes' : 'no'} | ${attribution.license}`,
  );
}

fs.mkdirSync(OUT_BASE, { recursive: true });
fs.writeFileSync(
  path.join(OUT_BASE, 'stories.json'),
  JSON.stringify(manifest, null, 2),
  'utf8',
);
console.log(`\nWrote ${manifest.length} real picture books to assets/stories/stories.json`);
