/**
 * Fills Chinese translations for the imported StoryWeaver books using any
 * OpenAI-compatible chat endpoint.
 *
 * Configured via environment variables:
 *   AI_BASE_URL  (default https://api.openai.com/v1)
 *   AI_API_KEY   (required unless the endpoint is a keyless proxy)
 *   AI_MODEL     (default gpt-4o-mini)
 *
 * Translations are written per book to assets/stories/story_zh/<id>.json and
 * merged into stories.json after every book, so the pipeline is resumable and
 * crash-safe - re-running it skips already-translated books. The English text
 * and illustrations stay CC-BY 4.0 with their original attribution; the
 * Chinese glosses are our own AI-assisted translations for learners.
 *
 * Usage:
 *   node scripts/translate_storyweaver_ai.js              # everything missing
 *   node scripts/translate_storyweaver_ai.js --limit 5    # first 5 books only
 *   node scripts/translate_storyweaver_ai.js --only sw_0001
 *   node scripts/translate_storyweaver_ai.js --force      # re-translate all
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_BASE = path.join(ROOT, 'assets', 'stories');
const ZH_DIR = path.join(OUT_BASE, 'story_zh');
const MANIFEST_PATH = path.join(OUT_BASE, 'stories.json');

const args = process.argv.slice(2);
function argValue(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
}
const ONLY_ID = argValue('--only');
const FORCE = args.includes('--force');
const LIMIT = Number(argValue('--limit')) || Infinity;
const BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
const API_KEY = process.env.AI_API_KEY || '';
const MODEL = process.env.AI_MODEL || 'gpt-4o-mini';

const SYSTEM_PROMPT =
  'You are a professional children picture-book translator. ' +
  'Translate English picture-book pages into simple, natural, warm Chinese ' +
  'suitable for young English learners. Keep each page to 1-2 short ' +
  'sentences, preserve tone and onomatopoeia, and never add explanations. ' +
  'Respond with STRICT JSON only: {"titleZh": "<book title in Chinese>", ' +
  '"pages": ["<page 1 Chinese>", ...]} where pages.length equals the number ' +
  'of input pages. No markdown, no commentary.';

/** Calls the chat endpoint for one book. Retries with backoff. */
async function translateBook(story) {
  const payload = {
    model: MODEL,
    temperature: 0.3,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: JSON.stringify({
          title: story.title,
          pages: story.sentences.map((sentence) => sentence.text),
        }),
      },
    ],
  };
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || '';
      return parseTranslation(content, story.sentences.length);
    } catch (error) {
      lastError = error;
      console.warn(`  attempt ${attempt} failed: ${error.message}`);
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * attempt * 2000));
      }
    }
  }
  throw lastError;
}

/** Parses the model reply into { titleZh, pages }, validating page count. */
function parseTranslation(content, expectedPages) {
  let text = String(content).trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('reply is not JSON');
  const parsed = JSON.parse(text.slice(start, end + 1));
  if (typeof parsed.titleZh !== 'string' || !Array.isArray(parsed.pages)) {
    throw new Error('reply JSON missing titleZh/pages');
  }
  const pages = parsed.pages.map((page) => String(page).trim());
  if (pages.length !== expectedPages) {
    throw new Error(`page count mismatch: got ${pages.length}, want ${expectedPages}`);
  }
  if (pages.some((page) => page.length === 0)) {
    throw new Error('reply contains an empty page translation');
  }
  return { titleZh: parsed.titleZh.trim(), pages };
}

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error('stories.json not found - run import_storyweaver.js first.');
  process.exit(1);
}
if (!API_KEY && !BASE_URL.includes('localhost') && !BASE_URL.includes('127.0.0.1')) {
  console.error('AI_API_KEY is not set (export it, or point AI_BASE_URL at a keyless local proxy).');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
fs.mkdirSync(ZH_DIR, { recursive: true });

const pending = manifest.filter((story) => {
  if (!String(story.id).startsWith('sw_')) return false;
  if (ONLY_ID && story.id !== ONLY_ID) return false;
  if (FORCE) return true;
  return story.sentences.some((sentence) => !sentence.translation);
});

if (pending.length === 0) {
  console.log('Nothing to translate - every StoryWeaver book already has Chinese.');
  process.exit(0);
}
console.log(`Translating ${Math.min(pending.length, LIMIT)} book(s) via ${MODEL} @ ${BASE_URL}`);

let done = 0;
let failed = 0;
for (const story of pending.slice(0, LIMIT === Infinity ? undefined : LIMIT)) {
  process.stdout.write(`${story.id} "${story.title}" (${story.sentences.length} pages) ... `);
  try {
    const { titleZh, pages } = await translateBook(story);
    const record = {
      id: story.id,
      titleZh,
      pages,
      model: MODEL,
      translatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(
      path.join(ZH_DIR, `${story.id}.json`),
      JSON.stringify(record, null, 2),
      'utf8',
    );
    story.titleZh = titleZh;
    story.summary = `${story.title} · ${titleZh}`;
    story.sentences.forEach((sentence, i) => {
      sentence.translation = pages[i];
    });
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
    done += 1;
    console.log(`OK "${titleZh}"`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  } catch (error) {
    failed += 1;
    console.log(`FAILED: ${error.message}`);
  }
}

console.log(`\nDone. translated=${done} failed=${failed}. Manifest updated in place.`);
if (failed > 0) process.exit(2);
