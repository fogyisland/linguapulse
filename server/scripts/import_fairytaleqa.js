/**
 * Imports public-domain classic stories + annotated reading comprehension Q&A
 * from `uci-edu/FairytaleQAData` and merges idempotently into
 * `server/assets/stories/stories.json`.
 *
 * Usage:
 *   node scripts/import_fairytaleqa.js --src D:/Temp/opencode/FairytaleQAData
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gradeReadingText } from '../src/resources/levels.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STORIES_JSON = path.join(ROOT, 'assets', 'stories', 'stories.json');

const args = process.argv.slice(2);
const srcIdx = args.indexOf('--src');
const SOURCE_DIR =
  (srcIdx >= 0 ? args[srcIdx + 1] : null) ||
  'D:/Temp/opencode/FairytaleQAData';

const TOPIC_RULES = [
  ['Animals', /\b(animal|dog|cat|lion|tiger|wolf|fox|bird|fish|frog|rabbit|bear|dragon|mouse|horse|owl|duck)\b/i],
  ['Family', /\b(mother|father|sister|brother|queen|king|prince|princess|daughter|son|wife|husband)\b/i],
  ['Nature', /\b(forest|river|mountain|sea|ocean|sun|moon|star|wind|tree|fire|water|island)\b/i],
  ['Fables', /\b(magic|witch|giant|fairy|spirit|spell|castle|treasure|crown)\b/i],
];

function inferTopic(text) {
  for (const [topic, re] of TOPIC_RULES) {
    if (re.test(text)) return topic;
  }
  return 'Classics';
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (r[idx] ?? '').trim();
    });
    return obj;
  });
}

function main() {
  const storyBase = path.join(SOURCE_DIR, 'data-by-train-split', 'section-stories');
  const qaBase = path.join(SOURCE_DIR, 'data-by-train-split', 'questions');
  if (!fs.existsSync(storyBase)) {
    console.error('FairytaleQAData not found at:', storyBase);
    process.exit(1);
  }

  const existing = fs.existsSync(STORIES_JSON)
    ? JSON.parse(fs.readFileSync(STORIES_JSON, 'utf8'))
    : [];
  const byId = new Map(existing.map((s) => [s.id, s]));

  let imported = 0;
  for (const split of ['train', 'val', 'test']) {
    const sDir = path.join(storyBase, split);
    const qDir = path.join(qaBase, split);
    if (!fs.existsSync(sDir)) continue;

    for (const file of fs.readdirSync(sDir).filter((f) => f.endsWith('-story.csv')).sort()) {
      const slug = file.replace(/-story\.csv$/, '');
      const id = `fq-${slug}`;
      const sections = parseCsv(fs.readFileSync(path.join(sDir, file), 'utf8'))
        .map((r) => String(r.text || '').replace(/\s+/g, ' ').trim())
        .filter((t) => t.length >= 12);

      if (sections.length < 2) continue;

      const qFile = path.join(qDir, `${slug}-questions.csv`);
      let quiz = [];
      if (fs.existsSync(qFile)) {
        quiz = parseCsv(fs.readFileSync(qFile, 'utf8'))
          .filter((q) => q.question && q.answer1)
          .slice(0, 4)
          .map((q) => ({
            question: q.question,
            answer: q.answer1,
            type: q['local-or-sum'] === 'summary' ? '主旨理解' : '细节理解',
          }));
      }

      const fullText = sections.join(' ');
      const grading = gradeReadingText(fullText);
      const title = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

      byId.set(id, {
        id,
        title,
        titleZh: title,
        level: grading.level,
        topic: inferTopic(fullText),
        coverEmoji: '📜',
        summary: sections[0].slice(0, 140),
        source: 'FairytaleQA · Project Gutenberg (Public Domain)',
        license: 'Public Domain',
        ...(quiz.length ? { quiz } : {}),
        sentences: sections.map((text) => ({ text, translation: '' })),
      });
      imported++;
    }
  }

  fs.writeFileSync(STORIES_JSON, JSON.stringify([...byId.values()], null, 2), 'utf8');
  console.log(`Imported ${imported} FairytaleQA stories (total ${byId.size} stories).`);
}

main();
