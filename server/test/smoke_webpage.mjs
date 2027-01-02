import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CloudStore } from '../src/store.js';
import { startServer } from '../src/app.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-smoke-'));
const store = new CloudStore(path.join(dir, 'db.json'));
const server = await startServer({ store, port: 0, host: '127.0.0.1' });
const base = `http://127.0.0.1:${server.address().port}`;

try {
  const res = await fetch(`${base}/`, { headers: { 'Accept-Encoding': 'br, gzip' } });
  const html = await res.text();
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(res.headers.get('etag'), 'ETag header present');
  assert.ok(['br', 'gzip'].includes(res.headers.get('content-encoding')), 'compressed response');

  const cached = await fetch(`${base}/`, { headers: { 'If-None-Match': res.headers.get('etag') } });
  assert.equal(cached.status, 304, '304 Not Modified on matching ETag');

  for (const id of ['themeToggle', 'continueCard', 'lessonSearch', 'dicWave', 'spkWave', 'historySpark', 'weekStrip', 'cloudProgressBox', 'toastStack', 'mainContent', 'slowPlayBtn', 'vocabDrillPanel', 'vocabModeSeg', 'storySearch', 'storyTopicSelect', 'storyRateSeg', 'trackSeg', 'vocabTrackSelect', 'overviewTracks', 'overviewStories', 'onboardingOverlay']) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
  assert.ok(html.includes('skip-link'), 'skip-to-content link present');
  assert.ok(html.includes('studio-flow'), '3-step studio stepper present');
  assert.ok(html.includes('id="tab-login"'), 'standalone login page panel present');
  assert.ok(html.includes('id="tab-download"'), 'client download workspace present');
  assert.ok(html.includes('id="downloadGrid"'), 'download grid container present');
  assert.ok(html.includes('id="tab-wordlists"'), 'word list workspace present');
  assert.ok(html.includes('id="wordListCatalog"'), 'word list catalogue container present');
  assert.ok(html.includes('id="wordListBrowser"'), 'word list browser container present');
  assert.ok(html.includes('id="tab-about"'), 'about workspace present');
  assert.ok(html.includes('id="aboutBody"'), 'about body container present');
  assert.ok(html.includes('id="tab-donate"'), 'donate workspace present');
  assert.ok(html.includes('id="donateBody"'), 'donate body container present');
  assert.ok(html.includes('id="adminTab-releases"'), 'admin releases section tab present');
  assert.ok(html.includes('id="adminTab-speech"'), 'admin speech section tab present');
  assert.ok(html.includes('id="adminTab-donations"'), 'admin donations section tab present');
  assert.ok(!html.includes('id="authModal"'), 'legacy auth modal removed');

  const downloadPage = await fetch(`${base}/download`);
  assert.equal(downloadPage.status, 200, 'standalone /download route reachable');
  const downloadHtml = await downloadPage.text();
  assert.ok(downloadHtml.includes('data-route="download"'), 'download route attribute');
  assert.ok(downloadHtml.includes('id="downloadGrid"'), 'download page contains grid container');
  assert.ok(downloadHtml.includes('data-tab="download"'), 'download page highlights nav entry');

  const wordListPage = await fetch(`${base}/wordlists`);
  assert.equal(wordListPage.status, 200, 'standalone /wordlists route reachable');
  const wordListHtml = await wordListPage.text();
  assert.ok(wordListHtml.includes('data-route="wordlists"'), 'word list route attribute');
  assert.ok(wordListHtml.includes('id="tab-wordlists"'), 'word list page contains the workspace panel');
  assert.ok(wordListHtml.includes('data-tab="wordlists"'), 'word list page highlights nav entry');

  const wordListApi = await fetch(`${base}/api/wordlists`);
  assert.equal(wordListApi.status, 200, 'word list catalogue API reachable');
  const wordListJson = await wordListApi.json();
  assert.equal(wordListJson.available, true, 'word list data is installed');
  assert.equal(wordListJson.total, 6, 'junior, senior, CET-4, CET-6, GRE and TOEFL word lists are published');
  const juniorEntries = await fetch(`${base}/api/wordlists/junior-3000/entries?pageSize=3`);
  assert.equal(juniorEntries.status, 200, 'word list entries API reachable');
  const juniorJson = await juniorEntries.json();
  assert.equal(juniorJson.items.length, 3, 'entries honour the requested page size');
  assert.ok(juniorJson.total > 1000, 'junior word list carries the full vocabulary');

  const allEntries = await fetch(`${base}/api/wordlists/all/entries?stage=all&pageSize=5`);
  assert.equal(allEntries.status, 200, 'merged word list entries API reachable');
  for (const stage of ['cet46', 'gre', 'toefl']) {
    const stageEntries = await fetch(`${base}/api/wordlists/all/entries?stage=${stage}&pageSize=5`);
    assert.equal(stageEntries.status, 200, `merged entries API reachable for stage=${stage}`);
    const stageJson = await stageEntries.json();
    assert.equal(stageJson.stage, stage, `stage=${stage} is echoed back`);
    assert.equal(stageJson.items.length, 5, `stage=${stage} returns a full page`);
    assert.ok(stageJson.total > 1000, `stage=${stage} pool is populated`);
  }
  const ctxRes = await fetch(`${base}/api/wordlists/context?word=a`);
  assert.equal(ctxRes.status, 200, 'word context API returns 200 without 500');
  const ctxJson = await ctxRes.json();
  assert.ok(Array.isArray(ctxJson.sentences) && Array.isArray(ctxJson.articles));

  // `stage` scopes the related words to the pool the sprint page is showing.
  const scopedCtx = await (await fetch(`${base}/api/wordlists/context?word=abacus&stage=gre`)).json();
  assert.ok(scopedCtx.entry, 'scoped context still returns the entry');
  assert.ok(scopedCtx.relatedWords.length > 0, 'scoped context returns related words');
  for (const related of scopedCtx.relatedWords) {
    const hit = await (
      await fetch(`${base}/api/wordlists/gre-core/entries?q=${encodeURIComponent(related.word)}&pageSize=50`)
    ).json();
    assert.ok(
      hit.items.some((entry) => entry.word === related.word),
      `related word ${related.word} belongs to the GRE list`,
    );
  }

  // Legacy route: 大学 4-6 级速记 left the nav; its old route must still land on
  // the 单词速记 stage filter instead of 404.
  const cetRedirect = await fetch(`${base}/cetsprint`, { redirect: 'manual' });
  assert.equal(cetRedirect.status, 302, 'legacy /cetsprint route redirects');
  assert.equal(cetRedirect.headers.get('location'), '/wordsprint?stage=cet46');

  // Batch lookup (wordbook workspace) resolves entries from every list.
  const lookup = await fetch(`${base}/api/wordlists/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ words: ['abacus', 'not-a-real-word-xyz'] }),
  });
  assert.equal(lookup.status, 200, 'batch lookup reachable');
  const lookupJson = await lookup.json();
  assert.equal(lookupJson.items.length, 2);
  assert.equal(lookupJson.items[0].word, 'abacus');
  assert.equal(lookupJson.items[0].found, true);
  assert.equal(lookupJson.items[1].found, false);

  // CSV / Anki export of one list.
  const csvExport = await fetch(`${base}/api/wordlists/gre-core/export?format=csv&letter=a`);
  assert.equal(csvExport.status, 200, 'CSV export reachable');
  assert.match(csvExport.headers.get('content-type') || '', /text\/csv/);
  const csvText = await csvExport.text();
  // `Response.text()` strips the UTF-8 BOM that sendCsv prepends.
  assert.ok(csvText.startsWith('单词,音标,释义,词组,例句,例句翻译'));
  assert.ok(csvText.split('\r\n').length > 10, 'the export carries the matching entries');
  const ankiExport = await fetch(`${base}/api/wordlists/gre-core/export?format=anki&letter=a`);
  assert.equal(ankiExport.status, 200, 'Anki export reachable');
  assert.match(ankiExport.headers.get('content-type') || '', /tab-separated-values/);

  // Cross-content search.
  const searchRes = await fetch(`${base}/api/search?q=${encodeURIComponent('abacus')}`);
  assert.equal(searchRes.status, 200, 'global search reachable');
  const searchJson = await searchRes.json();
  assert.ok(Array.isArray(searchJson.words) && Array.isArray(searchJson.stories));
  assert.ok(searchJson.words.some((item) => item.word === 'abacus'));

  // Course expansion: a picture book becomes a dictation lesson pack.
  const storyList = await (await fetch(`${base}/api/resources/stories?limit=1`)).json();
  const firstStory = storyList.items && storyList.items[0];
  assert.ok(firstStory, 'at least one story is published');
  const lessonRes = await fetch(`${base}/api/resources/stories/${encodeURIComponent(firstStory.id)}/lesson`);
  assert.equal(lessonRes.status, 200, 'story lesson endpoint reachable');
  const lessonJson = await lessonRes.json();
  assert.ok(Array.isArray(lessonJson.items) && lessonJson.items.length > 0);
  assert.ok(lessonJson.items.every((item) => item.text && item.id));

  // PWA assets are public and served before the init gate.
  const manifest = await fetch(`${base}/manifest.webmanifest`);
  assert.equal(manifest.status, 200, 'web app manifest reachable');
  assert.match(manifest.headers.get('content-type') || '', /manifest\+json/);
  const sw = await fetch(`${base}/sw.js`);
  assert.equal(sw.status, 200, 'service worker reachable');
  assert.match(sw.headers.get('content-type') || '', /javascript/);

  const aboutPage = await fetch(`${base}/about`);
  assert.equal(aboutPage.status, 200, 'standalone /about route reachable');
  const aboutHtml = await aboutPage.text();
  assert.ok(aboutHtml.includes('data-route="about"'), 'about route attribute');
  assert.ok(aboutHtml.includes('id="tab-about"'), 'about page contains the workspace panel');
  assert.ok(aboutHtml.includes('id="aboutBody"'), 'about page contains the content container');
  assert.ok(aboutHtml.includes('data-tab="about"'), 'about page highlights nav entry');
  const aboutApi = await fetch(`${base}/api/about`);
  assert.equal(aboutApi.status, 200, 'about API reachable');
  const aboutJson = await aboutApi.json();
  assert.ok(aboutJson.project && aboutJson.project.name, 'about payload carries the project metadata');
  assert.ok(Array.isArray(aboutJson.project.architecture) && aboutJson.project.architecture.length > 0, 'about payload documents the architecture');
  assert.ok(aboutJson.author && aboutJson.author.email, 'about payload carries the author contact');
  assert.ok(aboutJson.donation && typeof aboutJson.donation.enabled === 'boolean', 'about payload carries the donation block');

  const donatePage = await fetch(`${base}/donate`);
  assert.equal(donatePage.status, 200, 'standalone /donate route reachable');
  const donateHtml = await donatePage.text();
  assert.ok(donateHtml.includes('data-route="donate"'), 'donate route attribute');
  assert.ok(donateHtml.includes('id="tab-donate"'), 'donate page contains the workspace panel');
  assert.ok(donateHtml.includes('id="donateBody"'), 'donate page contains the content container');
  assert.ok(donateHtml.includes('data-tab="donate"'), 'donate page highlights nav entry');
  const donateSummaryApi = await fetch(`${base}/api/donations/summary`);
  assert.equal(donateSummaryApi.status, 200, 'donation summary API reachable');
  const donateSummaryJson = await donateSummaryApi.json();
  assert.equal(typeof donateSummaryJson.enabled, 'boolean', 'donation summary carries enabled flag');
  assert.ok(Array.isArray(donateSummaryJson.recent), 'donation summary carries the recent list');
  const donateListApi = await fetch(`${base}/api/donations`);
  assert.equal(donateListApi.status, 200, 'donation leaderboard API reachable');

  // Every workspace route must mark its own panel on the server-rendered first
  // paint; otherwise the client bootstrap hides the panel and the page renders
  // empty (this previously broke the newly added word list route).
  for (const route of ['overview', 'daily', 'curriculum', 'vocabulary', 'wordlists', 'wordsprint', 'wordbook', 'stories', 'dictation', 'speaking', 'profile', 'account', 'download', 'donate', 'about', 'admin']) {
    const routeRes = await fetch(`${base}/${route === 'overview' ? '' : route}`);
    assert.equal(routeRes.status, 200, `route /${route} is reachable`);
    const routeHtml = await routeRes.text();
    assert.ok(
      routeHtml.includes(`id="tab-${route}" class="tab-panel is-route"`),
      `route /${route} marks its panel as the first-paint panel`,
    );
  }

  const loginPage = await fetch(`${base}/login`);
  assert.equal(loginPage.status, 200, 'standalone /login route reachable');
  const loginHtml = await loginPage.text();
  assert.ok(loginHtml.includes('data-route="login"'), 'login route attribute');
  assert.ok(loginHtml.includes('id="authForm"'), 'login form present');
  assert.ok(!loginHtml.includes('id="authModal"'), 'login page has no auth modal');

  // CSS/JS ship as content-hashed external assets so every workspace reuses
  // the same cached files; no inline <script> or inline event handlers remain,
  // which lets the page run under a strict `script-src 'self'` policy.
  const cssPath = html.match(/<link rel="stylesheet" href="(\/portal-assets\/app-[a-f0-9]+\.css)" \/>/)?.[1] || '';
  const scriptPath = html.match(/<script src="(\/portal-assets\/app-[a-f0-9]+\.js)" defer><\/script>/)?.[1] || '';
  const themePath = html.match(/<script src="(\/portal-assets\/theme-[a-f0-9]+\.js)"><\/script>/)?.[1] || '';
  assert.ok(cssPath, 'hashed stylesheet link present');
  assert.ok(scriptPath, 'hashed script tag present');
  assert.ok(themePath, 'hashed theme bootstrap script present');
  assert.ok(!html.includes('<style>'), 'inline stylesheet removed');
  assert.ok(!html.includes('<script>'), 'no inline script tags remain');
  assert.ok(
    !/\son(?:click|input|change|submit|keydown)\s*=/i.test(html),
    'no inline event handler attributes remain',
  );

  const cssRes = await fetch(`${base}${cssPath}`, { headers: { 'Accept-Encoding': 'br, gzip' } });
  assert.equal(cssRes.status, 200);
  assert.equal(cssRes.headers.get('content-type'), 'text/css; charset=utf-8');
  assert.ok((cssRes.headers.get('cache-control') || '').includes('immutable'), 'css cached as immutable');
  assert.ok(['br', 'gzip'].includes(cssRes.headers.get('content-encoding')), 'css compressed');
  const css = await cssRes.text();
  assert.ok(css.includes('[data-theme="dark"]'), 'dark theme tokens present in stylesheet');
  assert.ok(css.includes('prefers-reduced-motion'), 'reduced motion support present');

  const scriptRes = await fetch(`${base}${scriptPath}`, { headers: { 'Accept-Encoding': 'br, gzip' } });
  assert.equal(scriptRes.status, 200);
  assert.equal(scriptRes.headers.get('content-type'), 'text/javascript; charset=utf-8');
  assert.ok((scriptRes.headers.get('cache-control') || '').includes('immutable'), 'js cached as immutable');
  assert.ok(scriptRes.headers.get('etag'), 'js ETag present');
  assert.ok(['br', 'gzip'].includes(scriptRes.headers.get('content-encoding')), 'js compressed');
  const scriptCached = await fetch(`${base}${scriptPath}`, {
    headers: { 'If-None-Match': scriptRes.headers.get('etag') },
  });
  assert.equal(scriptCached.status, 304, '304 Not Modified for matching asset ETag');
  const staleAsset = await fetch(`${base}/portal-assets/app-000000000000.js`);
  assert.equal(staleAsset.status, 404, 'unknown asset hash returns 404');

  // Extract and syntax-check the hosted client script exactly as the browser receives it.
  const script = await scriptRes.text();
  new Function(script);
  console.log(
    'html bytes:', Buffer.byteLength(html),
    '| external script bytes:', Buffer.byteLength(script),
    '| styles bytes:', Buffer.byteLength(css),
  );
  assert.ok(script.includes('function renderStoryWordsHtml'), 'interactive story words present');
  assert.ok(script.includes('function toggleStoryShadow'), 'inline story shadowing present');
  assert.ok(script.includes('function submitStoryShadow'), 'inline story shadowing scoring present');
  assert.ok(script.includes('function checkVocabDrill'), 'vocabulary drill present');
  assert.ok(script.includes('function alignWords'), 'alignment present');
  assert.ok(script.includes('function renderCloudProgress'), 'cloud progress view present');
  assert.ok(script.includes('function loadDownloadPage'), 'client download workspace script present');
  assert.ok(script.includes('function loadWordListCatalog'), 'word list workspace script present');
  assert.ok(script.includes('function openWordList'), 'word list browser entry present');
  assert.ok(script.includes('function loadAboutPage'), 'about workspace script present');
  assert.ok(script.includes('function renderAboutPage'), 'about page renderer present');
  assert.ok(script.includes('function loadDonatePage'), 'donate workspace script present');
  assert.ok(script.includes('function renderDonatePage'), 'donate page renderer present');
  assert.ok(script.includes('function loadAdminDonationsSection'), 'admin donations script present');
  assert.ok(script.includes('function loadAdminReleasesSection'), 'admin releases script present');
  assert.ok(script.includes('function loadAdminSpeechSection'), 'admin speech script present');

  // Pure-function check of the LCS alignment via the same algorithm body.
  const fnSrc = script.slice(script.indexOf('function normWords'), script.indexOf('function accuracyOf'));
  const { normWords, alignWords } = new Function(`${fnSrc}; return { normWords, alignWords };`)();
  const ops = alignWords(normWords('I want to grab a cup of coffee.'), normWords('I want two grab a cup'));
  assert.equal(ops.filter((o) => o.t === 'match').length, 5);
  assert.equal(ops[2].t, 'sub');
  assert.equal(ops[2].exp, 'to');
  assert.equal(ops[2].got, 'two');
  assert.equal(ops[6].t, 'miss');
  const extra = alignWords(normWords('I want coffee'), normWords('I really want a coffee'));
  assert.deepEqual(extra.map((o) => o.t), ['match', 'extra', 'match', 'extra', 'match']);
  console.log('alignment OK');
} finally {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
}