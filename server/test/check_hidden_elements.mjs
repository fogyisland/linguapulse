/**
 * Detects elements that carry the HTML `hidden` attribute but whose CSS class
 * sets an explicit `display`, which would defeat the UA `[hidden]` rule.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webUiDir = path.resolve(__dirname, '../src/web_ui');
const html = fs.readFileSync(path.join(webUiDir, 'body.html'), 'utf8');
const css = fs.readFileSync(path.join(webUiDir, 'styles.css'), 'utf8');

const hiddenIds = new Set();
const tagRe = /<([a-zA-Z][\w-]*)((?:\s+[^<>]*?)?)\bhidden\b((?:\s+[^<>]*?)?)>/g;
let match;
while ((match = tagRe.exec(html)) !== null) {
  const attrs = match[2] + ' ' + match[3];
  const idMatch = attrs.match(/\bid="([^"]+)"/);
  const classMatch = attrs.match(/\bclass="([^"]+)"/);
  if (idMatch) hiddenIds.add(idMatch[1]);
  if (classMatch) {
    for (const cls of classMatch[1].split(/\s+/).filter(Boolean)) {
      hiddenIds.add('.' + cls);
    }
  }
}

const cssRules = css.match(/[^{}]+\{[^{}]*\}/g) || [];
const problems = [];
for (const selector of hiddenIds) {
  if (selector.startsWith('#')) continue;
  const re = new RegExp(
    '(^|[,}\\s])' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(,[^{]*)?\\{([^}]*)\\}',
    'g',
  );
  let m;
  while ((m = re.exec(cssRules.join('\n'))) !== null) {
    const body = m[3] || '';
    if (/(^|[;\s])display\s*:\s*(flex|grid|inline-flex|inline-grid|block|inline-block|table)/.test(body)) {
      const hasHiddenGuard = new RegExp(
        selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\[hidden\\]',
      ).test(css);
      if (!hasHiddenGuard) {
        problems.push(selector + '  ->  ' + m[0].replace(/\s+/g, ' ').slice(0, 120));
      }
    }
  }
}

if (problems.length) {
  console.error('hidden-attribute elements whose display is NOT reset to none:');
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}
console.log('hidden-attribute display audit OK (' + hiddenIds.size + ' selectors checked)');
