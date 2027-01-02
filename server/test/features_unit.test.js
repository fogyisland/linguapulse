import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webUiDir = path.resolve(__dirname, '../src/web_ui');

/* The real escaping helpers live in client_core.js; the unit tests below must
   exercise the shipped implementation instead of a hand-written copy. */
const coreJs = fs.readFileSync(path.join(webUiDir, 'client_core.js'), 'utf8');
const ESC_HELPERS_SRC = (() => {
  const start = coreJs.indexOf('const ESC_MAP = ');
  const marker = 'const lpJsonArgs =';
  const markerStart = coreJs.indexOf(marker);
  assert.ok(start > 0 && markerStart > start, 'client_core.js escaping helpers not found');
  const end = coreJs.indexOf('\n', markerStart);
  return coreJs.slice(start, end === -1 ? undefined : end);
})();

/** Mimics how a browser decodes character references inside an attribute value. */
function decodeHtmlAttribute(value) {
  return String(value)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Extracts the delegated action declared on a rendered HTML element:
 * `data-lp-click="fnName"` plus an optional JSON `data-lp-args` payload.
 * Inline `on*` attributes are forbidden by the strict CSP, so markup must
 * carry these attributes instead.
 */
function delegatedAction(html, event = 'click') {
  const fnMatch = html.match(new RegExp('data-lp-' + event + '="([^"]*)"'));
  assert.ok(fnMatch, `delegated "${event}" action not found in: ${html.slice(0, 160)}`);
  const argsMatch = html.match(/data-lp-args="([^"]*)"/);
  let args = [];
  if (argsMatch) {
    const decoded = decodeHtmlAttribute(argsMatch[1]);
    args = JSON.parse(decoded);
    assert.ok(Array.isArray(args), `data-lp-args must decode to an array: ${decoded}`);
  }
  return {
    fn: fnMatch[1],
    args,
    hasThis: /\sdata-lp-this(?:\s|>)/.test(html),
    hasEvent: /\sdata-lp-event(?:\s|>)/.test(html),
  };
}

function createMockElement(initial = {}) {
  return {
    value: '',
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    dataset: {},
    classList: {
      toggle() {},
      add() {},
      remove() {},
    },
    ...initial,
  };
}

function createWebUiContext(overrides = {}) {
  const elements = new Map();
  const storage = new Map();
  const calls = { api: [], toast: [], opened: [], spoken: [] };

  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, createMockElement());
    return elements.get(id);
  };

  const context = {
    console,
    Math,
    Date,
    JSON,
    Map,
    Set,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Object,
    Promise,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    window: { speechSynthesis: null },
    document: { getElementById: getEl, addEventListener: () => {} },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    $id: getEl,
    toast: (msg, type) => calls.toast.push({ msg, type }),
    showToast: (msg, type) => calls.toast.push({ msg, type }),
    setStatus: (msg, isErr, id) => {
      getEl(id).textContent = msg;
      getEl(id).isErr = Boolean(isErr);
    },
    setLoading: () => {},
    isAdmin: () => Boolean(overrides.isAdmin),
    switchTabByName: (tab) => calls.opened.push({ tab }),
    openLesson: (idx, mode) => calls.opened.push({ idx, mode }),
    renderLessonList: () => {},
    loadLessons: async () => {},
    api: async (url, opts) => {
      calls.api.push({ url, opts });
      return {};
    },
    speakWord: (w) => calls.spoken.push(w),
    onDicInput: () => {
      calls.onDicInput = (calls.onDicInput || 0) + 1;
    },
    state: {
      lessons: [
        {
          id: 'l1',
          text: 'Could you walk me through it?',
          translation: '能带我过一遍吗？',
          difficulty: 'B1',
          category: '商务',
        },
      ],
      currentIdx: 0,
      token: overrides.token || '',
    },
    elements,
    storage,
    calls,
  };
  vm.createContext(context);
  // Inject the shipped escaping helpers (esc / jsStrEsc / attrJsArg).
  vm.runInContext(ESC_HELPERS_SRC, context);
  return context;
}

test('client_help: filterHelpFeatures filters by category and keyword, and respects admin visibility', () => {
  const helpJs = fs.readFileSync(path.join(webUiDir, 'client_help.js'), 'utf8');
  const guestCtx = createWebUiContext({ isAdmin: false });
  vm.runInContext(helpJs, guestCtx);

  guestCtx.setHelpCategory('practice');
  const practiceIds = guestCtx.filterHelpFeatures().map((x) => x.id);
  assert.ok(practiceIds.includes('daily'));
  assert.ok(practiceIds.includes('dictation'));
  assert.ok(!practiceIds.includes('download'));

  guestCtx.setHelpCategory('all');
  guestCtx.onHelpSearchInput('MCP');
  const mcpMatches = guestCtx.filterHelpFeatures();
  assert.equal(mcpMatches.length, 1);
  assert.equal(mcpMatches[0].id, 'account');

  guestCtx.onHelpSearchInput('');
  guestCtx.renderHelpPage();
  const helpHtml = guestCtx.$id('helpBody').innerHTML;
  assert.match(helpHtml, /需管理员登录后访问/);

  const adminCtx = createWebUiContext({ isAdmin: true });
  vm.runInContext(helpJs, adminCtx);
  adminCtx.renderHelpPage();
  assert.doesNotMatch(adminCtx.$id('helpBody').innerHTML, /需管理员登录后访问/);
});

test('client_core: splitEnglishSentences and importBatchLessons handle paragraph splitting and guest/cloud import', async () => {
  const coreJs = fs.readFileSync(path.join(webUiDir, 'client_core.js'), 'utf8');
  // Extract the guest-lesson helpers plus the sentence-splitting & batch-import
  // functions so we don't trigger full DOM boot side-effects in the unit test.
  // The helper block (deterministic ids, localStorage guest store) sits right
  // before splitEnglishSentences, so one slice covers everything under test.
  const start = coreJs.indexOf('/* ---------- Personal sentence idempotency');
  assert.ok(start > 0);
  const snippet = coreJs.slice(start);

  const guestCtx = createWebUiContext({ token: '' });
  vm.runInContext(snippet, guestCtx);

  const split = [...guestCtx.splitEnglishSentences(
    'Hello world! How are you doing today? Ok. 123. Let us practice.',
  )];
  assert.deepEqual(split, [
    'Hello world!',
    'How are you doing today?',
    'Ok.',
    'Let us practice.',
  ]);

  guestCtx.$id('batchText').value = 'First sentence. Second sentence?';
  await guestCtx.importBatchLessons();
  assert.equal(guestCtx.state.lessons.length, 3);
  assert.equal(guestCtx.state.lessons[1].text, 'First sentence.');
  assert.equal(guestCtx.state.lessons[2].text, 'Second sentence?');

  // Guest imports persist to localStorage with a deterministic content id,
  // and re-importing the same paragraph dedupes instead of duplicating.
  const firstGuestId = guestCtx.state.lessons[1].id;
  assert.match(firstGuestId, /^guest_[0-9a-f]{16}$/);
  const persisted = JSON.parse(guestCtx.localStorage.getItem('lp_guest_lessons_v1'));
  assert.equal(persisted.length, 2);

  guestCtx.$id('batchText').value = 'First sentence. Second sentence?';
  await guestCtx.importBatchLessons();
  assert.equal(guestCtx.state.lessons.length, 3, 'same sentences must dedupe by deterministic id');

  // Helpers are stable and distinguish content changes.
  assert.equal(
    guestCtx.customLessonClientId('Hi there, friend.', 'B1', '短文切分'),
    guestCtx.customLessonClientId('Hi there, friend.', 'B1', '短文切分'),
  );
  assert.notEqual(
    guestCtx.customLessonClientId('Hi there, friend.', 'B1', '短文切分'),
    guestCtx.customLessonClientId('Hi there, friend.', 'B2', '短文切分'),
  );

  // Server entries win on id collision; guests append after the cloud list.
  const merged = guestCtx.mergeGuestLessons(
    [{ id: 'custom_x', text: 'cloud copy' }],
    [{ id: 'custom_x', text: 'guest copy' }, { id: 'guest_y', text: 'local only' }],
  );
  assert.equal(merged.length, 2);
  assert.equal(merged[0].text, 'cloud copy');
  assert.equal(merged[1].id, 'guest_y');

  // A corrupted store degrades to an empty list instead of throwing.
  guestCtx.localStorage.setItem('lp_guest_lessons_v1', '{not-json');
  assert.equal(guestCtx.loadGuestLessons().length, 0);

  const cloudCtx = createWebUiContext({ token: 'tok_123' });
  vm.runInContext(snippet, cloudCtx);
  cloudCtx.$id('batchText').value = 'One cloud sentence. Two cloud sentence!';
  await cloudCtx.importBatchLessons();
  assert.equal(cloudCtx.calls.api.length, 2);
  assert.equal(cloudCtx.calls.api[0].url, '/api/lessons');
  assert.equal(cloudCtx.calls.api[0].opts.body.text, 'One cloud sentence.');
  assert.match(cloudCtx.calls.api[0].opts.body.clientId, /^custom_[0-9a-f]{16}$/);

  // Sign-in migration uploads persisted guest lessons with the deterministic
  // cloud id and clears the local store; failures would stay behind.
  guestCtx.state.token = 'tok_guest_migrate';
  await guestCtx.migrateGuestLessonsToCloud();
  assert.equal(guestCtx.calls.api.length, 2);
  assert.equal(
    guestCtx.calls.api[0].opts.body.clientId,
    'custom_' + firstGuestId.slice('guest_'.length),
  );
  assert.equal(JSON.parse(guestCtx.localStorage.getItem('lp_guest_lessons_v1')).length, 0);
  assert.ok(guestCtx.calls.toast.some((t) => t.msg.includes('游客练习')));
});

test('client_studio: toggleDicScramble, appendScrambleWord and mistake wordbook work end-to-end', () => {
  const studioJs = fs.readFileSync(
    path.join(webUiDir, 'client_studio.js'),
    'utf8',
  );
  const start = studioJs.indexOf('function toggleDicScramble(');
  assert.ok(start > 0);
  const snippet =
    'function currentLesson() { return state.lessons[state.currentIdx] || null; }\n' +
    studioJs.slice(start);

  const ctx = createWebUiContext();
  ctx.$id('dicScrambleBox').hidden = true;
  vm.runInContext(snippet, ctx);

  ctx.toggleDicScramble();
  const box = ctx.$id('dicScrambleBox');
  assert.equal(box.hidden, false);
  assert.match(box.innerHTML, /scramble-chip/);

  const fakeBtn = { disabled: false };
  ctx.appendScrambleWord(fakeBtn, 'Could');
  ctx.appendScrambleWord(fakeBtn, 'you');
  assert.equal(ctx.$id('dicInput').value, 'Could you');
  assert.equal(fakeBtn.disabled, true);
  assert.equal(ctx.calls.onDicInput, 2);

  ctx.recordWordbookMistakes([
    { t: 'match', exp: 'could' },
    { t: 'sub', exp: 'through' },
    { t: 'miss', exp: 'quarterly' },
  ]);
  ctx.recordWordbookMistakes([{ t: 'sub', exp: 'through' }]);

  const saved = ctx.loadWordbook();
  assert.equal(saved.length, 2);
  assert.equal(saved.find((x) => x.word === 'through')?.mistakes, 2);
  assert.equal(saved.find((x) => x.word === 'quarterly')?.mistakes, 1);
  assert.match(ctx.$id('dicWordbookBox').innerHTML, /through/);

  ctx.removeWordbookItem('through');
  assert.equal(ctx.loadWordbook().length, 1);
});

test('client_core: FSRS scheduler differentiates ratings and tracks lapses', () => {
  const coreJs = fs.readFileSync(path.join(webUiDir, 'client_core.js'), 'utf8');
  const start = coreJs.indexOf('const FSRS_WEIGHTS =');
  assert.ok(start > 0);
  const snippet = coreJs.slice(start);

  const ctx = createWebUiContext();
  vm.runInContext(snippet, ctx);

  assert.equal(ctx.fsrsRatingFromScore(96), 4);
  assert.equal(ctx.fsrsRatingFromScore(85), 3);
  assert.equal(ctx.fsrsRatingFromScore(70), 2);
  assert.equal(ctx.fsrsRatingFromScore(40), 1);

  const c0 = { sentenceId: 'vocab:inevitable', state: 0, stability: 0, difficulty: 5, lapses: 0 };
  const good = ctx.fsrsReview(c0, 3, '2026-12-28');
  const easy = ctx.fsrsReview(c0, 4, '2026-12-28');
  assert.equal(good.state, 2);
  assert.ok(good.intervalDays >= 2);
  assert.ok(easy.intervalDays > good.intervalDays);

  const recalled = ctx.fsrsReview(good, 3, good.dueDate);
  assert.ok(recalled.stability > good.stability);
  assert.equal(recalled.repetitions, 2);

  const lapsed = ctx.fsrsReview(recalled, 1, recalled.dueDate);
  assert.equal(lapsed.state, 3);
  assert.equal(lapsed.lapses, 1);
  assert.ok(lapsed.stability < recalled.stability);
});

test('word_lists: queryAllWordLists merges 5000+ words and findWordWithRelated returns context', async () => {
  const { queryAllWordLists, findWordWithRelated } = await import('../src/word_lists.js');
  const all = queryAllWordLists({ stage: 'all', page: 1, pageSize: 50 });
  assert.ok(all);
  assert.ok(all.total >= 3500, `expected merged junior+senior word pool >= 3500, got ${all.total}`);
  assert.equal(all.items.length, 50);

  const juniorOnly = queryAllWordLists({ stage: 'junior', page: 1, pageSize: 20 });
  assert.ok(juniorOnly.total > 1000 && juniorOnly.total < all.total);

  const cet46 = queryAllWordLists({ stage: 'cet46', page: 1, pageSize: 20 });
  assert.ok(cet46 && cet46.total > 5000, `expected merged CET-4/6 pool > 5000, got ${cet46 && cet46.total}`);
  const cet4Only = queryAllWordLists({ stage: 'cet4', page: 1, pageSize: 20 });
  assert.ok(cet4Only && cet4Only.total > 3500 && cet4Only.total < cet46.total);

  const gre = queryAllWordLists({ stage: 'gre', page: 1, pageSize: 20 });
  assert.ok(gre && gre.total > 5000, `expected a populated GRE pool, got ${gre && gre.total}`);
  assert.ok(
    gre.items.every((item) => item.stages.includes('gre')),
    'the GRE pool only contains GRE words',
  );

  const toefl = queryAllWordLists({ stage: 'toefl', page: 1, pageSize: 20 });
  assert.ok(toefl && toefl.total > 5000, `expected a populated TOEFL pool, got ${toefl && toefl.total}`);
  assert.ok(
    toefl.items.every((item) => item.stages.includes('toefl')),
    'the TOEFL pool only contains TOEFL words',
  );

  const every = queryAllWordLists({ stage: 'every', page: 1, pageSize: 20 });
  assert.ok(every && every.total > gre.total, 'the combined pool spans every shipped list');

  const firstWord = all.items[0].word;
  const ctx = findWordWithRelated(firstWord);
  assert.ok(ctx.entry);
  assert.equal(ctx.entry.word, firstWord);
  assert.ok(Array.isArray(ctx.relatedWords));

  // Related words must stay inside the pool the learner is studying, otherwise
  // clicking a chip searches a filter that cannot find it.
  const { getWordList } = await import('../src/word_lists.js');
  const greList = getWordList('gre-core');
  assert.ok(greList && greList.entries.length > 5000, 'GRE list is installed');
  const greWords = new Set(greList.entries.map((item) => item.word));
  const greScoped = findWordWithRelated('abacus', { stage: 'gre' });
  assert.ok(greScoped.relatedWords.length > 0, 'the GRE stage still returns related words');
  assert.ok(
    greScoped.relatedWords.every((item) => greWords.has(item.word)),
    'stage-scoped related words stay inside the active pool',
  );
  const unscoped = findWordWithRelated('abacus');
  assert.ok(
    unscoped.relatedWords.length >= greScoped.relatedWords.length,
    'omitting the stage keeps the legacy all-lists behaviour',
  );

  // A word that lives in several lists must show the active stage's entry.
  const multi = findWordWithRelated('abandon', { stage: 'gre' });
  assert.equal(multi.entry.word, 'abandon');
  assert.ok(multi.entry.stages.includes('gre'), 'the entry reports every list it belongs to');
  const greAbandon = greList.entries.find((item) => item.word === 'abandon');
  assert.ok(greAbandon, 'abandon exists in the GRE list');
  assert.deepEqual(
    multi.entry.translations,
    greAbandon.translations,
    'the context entry comes from the active stage list',
  );
});

test('client_word_sprint: renders word hero, checks spelling, and steps through words', () => {
  const sprintJs = fs.readFileSync(
    path.join(webUiDir, 'client_word_sprint.js'),
    'utf8',
  );
  const ctx = createWebUiContext();
  vm.runInContext(sprintJs, ctx);

  vm.runInContext(`
    wordSprintState.quickQuizEnabled = false;
    wordSprintState.items = [
      {
        word: 'abandon',
        phoneticUk: 'əˈbændən',
        phoneticUs: 'əˈbændən',
        stages: ['senior'],
        translations: [{ pos: 'v.', mean: '放弃；抛弃' }],
      },
      {
        word: 'ability',
        phonetic: 'əˈbɪləti',
        stages: ['junior', 'senior'],
        translations: [{ pos: 'n.', mean: '能力；才能' }],
      },
      {
        word: 'accept',
        phonetic: 'əkˈsept',
        stages: ['junior'],
        translations: [{ pos: 'v.', mean: '接受' }],
      },
      {
        word: 'achieve',
        phonetic: 'əˈtʃiːv',
        stages: ['junior', 'senior'],
        translations: [{ pos: 'v.', mean: '实现；达到' }],
      },
    ];
    wordSprintState.total = 4;
    wordSprintState.index = 0;
  `, ctx);

  ctx.renderWordSprintCurrent();
  assert.equal(ctx.$id('wsWordTitle').textContent, 'abandon');
  assert.match(ctx.$id('wsMeaningBox').innerHTML, /放弃/);

  ctx.$id('wsSpellInput').value = 'abandon';
  ctx.checkWordSprintSpell();
  assert.match(ctx.$id('wsSpellFeedback').textContent, /拼写完全正确/);

  // Enable quick memory quiz (4-choice en2zh & zh2en)
  vm.runInContext('wordSprintState.quickQuizEnabled = true;', ctx);
  ctx.setWordSprintQuizDir('zh2en');
  assert.match(ctx.$id('wsWordTitle').textContent, /放弃/);
  assert.match(ctx.$id('wsQuizOptions').innerHTML, /abandon/);
  const opts = vm.runInContext('wordSprintState.quizOptions', ctx);
  assert.equal(opts.length, 4);
  const correctIdx = opts.findIndex((o) => o.isCorrect);
  ctx.answerWordSprintQuiz(correctIdx);
  assert.match(ctx.$id('wsQuizFeedback').textContent, /回答正确/);
  assert.equal(ctx.$id('wsWordTitle').textContent, 'abandon');

  vm.runInContext('wordSprintState.quickQuizEnabled = false;', ctx);
  ctx.stepWordSprint(1);
  assert.equal(ctx.$id('wsWordTitle').textContent, 'ability');

  // The stage filter covers every shipped word list, and the overview
  // shortcuts open the workspace on the requested stage.
  const stageIds = vm.runInContext('WORD_SPRINT_STAGES.map((stage) => stage.id)', ctx);
  assert.deepEqual(Array.from(stageIds), [
    'all',
    'junior',
    'senior',
    'cet46',
    'gre',
    'toefl',
  ]);

  ctx.calls.opened.length = 0;
  ctx.openWordSprintStage('gre');
  assert.equal(vm.runInContext('wordSprintState.stage', ctx), 'gre');
  assert.equal(ctx.$id('wsMainTitle').textContent, 'GRE 核心词汇沉浸速记');
  assert.deepEqual(ctx.calls.opened, [{ tab: 'wordsprint' }]);
  assert.equal(ctx.storage.get('lp_ws_stage'), 'gre');

  // 四级 / 六级 were merged into the 4-6 级 filter: old links and saved
  // preferences must land on the merged pool instead of falling back to 全部.
  ctx.openWordSprintStage('cet4');
  assert.equal(vm.runInContext('wordSprintState.stage', ctx), 'cet46');
  ctx.openWordSprintStage('cet6');
  assert.equal(vm.runInContext('wordSprintState.stage', ctx), 'cet46');

  ctx.openWordSprintStage('not-a-stage');
  assert.equal(vm.runInContext('wordSprintState.stage', ctx), 'all');
});

test('client_word_sprint: deep links, entry points and URL sync agree on the stage', async () => {
  const sprintJs = fs.readFileSync(
    path.join(webUiDir, 'client_word_sprint.js'),
    'utf8',
  );

  const withUrl = (search) => {
    const ctx = createWebUiContext();
    const replaced = [];
    ctx.window.location = { pathname: '/wordsprint', search };
    ctx.window.history = {
      state: { tab: 'wordsprint' },
      replaceState: (_state, _title, url) => replaced.push(url),
    };
    vm.runInContext(sprintJs, ctx);
    return { ctx, replaced };
  };
  const stageOf = (ctx) => vm.runInContext('wordSprintState.stage', ctx);

  // 1. A `?stage=` deep link wins on the first load.
  const deep = withUrl('?stage=gre');
  deep.ctx.loadWordSprint(false);
  assert.equal(stageOf(deep.ctx), 'gre');

  // 2. Picking a chip rewrites the URL, and 全部 clears the parameter.
  deep.ctx.setWordSprintStage('toefl');
  deep.ctx.setWordSprintStage('all');
  assert.deepEqual(deep.replaced, ['/wordsprint?stage=toefl', '/wordsprint']);

  // 3. An entry point must not be overridden by a stale `?stage=` in the URL.
  const entry = withUrl('?stage=gre');
  entry.ctx.openWordSprintStage('cet46');
  entry.ctx.loadWordSprint(false);
  assert.equal(stageOf(entry.ctx), 'cet46');

  // 4. A retired stage id in the URL resolves to the merged 4-6 级 pool.
  const legacy = withUrl('?stage=cet4');
  legacy.ctx.loadWordSprint(false);
  assert.equal(stageOf(legacy.ctx), 'cet46');

  // Let the mocked fetches settle so nothing leaks into the next test.
  await new Promise((resolve) => setTimeout(resolve, 0));
});

test('client_core: lpJsonArgs keeps apostrophes and quotes intact in delegated action attributes', () => {
  const ctx = createWebUiContext();
  const lpJsonArgs = vm.runInContext('lpJsonArgs', ctx);

  // The HTML parser decodes character references inside an attribute value,
  // so the JSON payload must survive `&quot;` / `&#39;` decoding verbatim.
  const samples = ["don't", "it's", 'a "quoted" word', 'back\\slash', 'A & B', '</script><b>'];
  for (const sample of samples) {
    const html =
      '<button data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([sample]) + '">x</button>';
    const action = delegatedAction(html);
    assert.equal(action.fn, 'speakWord');
    assert.equal(action.hasEvent, false);
    assert.equal(action.hasThis, false);
    ctx.calls.spoken.length = 0;
    ctx.speakWord(...action.args);
    assert.deepEqual(ctx.calls.spoken, [sample]);
  }

  // Markup generated by the client must not emit inline event handlers.
  assert.ok(!/\sonclick=/.test('<button' + lpJsonArgs(['x']) + '>'));
});

test('client_studio: scramble chips and wordbook buttons survive apostrophes', () => {
  const studioJs = fs.readFileSync(
    path.join(webUiDir, 'client_studio.js'),
    'utf8',
  );
  const start = studioJs.indexOf('function toggleDicScramble(');
  assert.ok(start > 0);
  const snippet =
    'function currentLesson() { return state.lessons[state.currentIdx] || null; }\n' +
    studioJs.slice(start);

  const ctx = createWebUiContext();
  ctx.state.lessons = [
    { id: "l'1", text: "Don't stop believing", translation: '', difficulty: 'B1', category: 'x' },
  ];
  ctx.state.currentIdx = 0;
  ctx.$id('dicScrambleBox').hidden = true;
  vm.runInContext(snippet, ctx);

  ctx.toggleDicScramble();
  const chipHtml = ctx.$id('dicScrambleBox').innerHTML;
  assert.match(chipHtml, /scramble-chip/);
  // The chips are shuffled on every render, so assert every chip instead of a
  // position-dependent one.
  const chipButtons = [...chipHtml.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)];
  assert.ok(chipButtons.length >= 3, 'expected at least three scramble chips');
  for (const [buttonHtml] of chipButtons) {
    const action = delegatedAction(buttonHtml);
    assert.equal(action.fn, 'appendScrambleWord');
    assert.equal(action.hasThis, true, 'scramble chip passes the clicked element');
    const label = decodeHtmlAttribute(buttonHtml.match(/>([\s\S]*?)<\/button>/)[1]);
    assert.ok(label.length > 0, 'scramble chip must show its word');
    ctx.$id('dicInput').value = '';
    ctx.appendScrambleWord(createMockElement(), ...action.args);
    assert.equal(ctx.$id('dicInput').value, label);
  }

  ctx.recordWordbookMistakes([{ t: 'miss', exp: "don't" }]);
  const bookHtml = ctx.$id('dicWordbookBox').innerHTML;
  const bookAction = delegatedAction(bookHtml);
  assert.equal(bookAction.fn, 'speakWordbookEntry');
  ctx.calls.spoken.length = 0;
  ctx.speakWordbookEntry(...bookAction.args);
  assert.deepEqual(ctx.calls.spoken, ["don't"]);
});

test('ai_client: listAiModels extracts model ids from an OpenAI-compatible endpoint', async () => {
  const http = await import('node:http');
  const { listAiModels, resolveAiModel, normalizeAiSettingsPatch } = await import(
    '../src/ai_client.js'
  );
  const server = http.createServer((req, res) => {
    if (req.url === '/v1/models' && req.headers.authorization === 'Bearer test-key') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: [
            { id: 'text-embedding-3-small' },
            { id: 'deepseek-chat' },
            { id: 'deepseek-reasoner' },
          ],
        }),
      );
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    const ai = { baseUrl: `http://127.0.0.1:${port}/v1`, apiKey: 'test-key' };

    // Chat-capable models come first, the embedding model is pushed to the end.
    const models = await listAiModels(ai);
    assert.deepEqual(models, [
      'deepseek-chat',
      'deepseek-reasoner',
      'text-embedding-3-small',
    ]);

    // No model configured: the endpoint decides which one to use.
    const resolved = await resolveAiModel({ ...ai, model: '' });
    assert.equal(resolved.model, 'deepseek-chat');
    assert.equal(resolved.auto, true);

    // An already configured model is never overwritten.
    const kept = await resolveAiModel({ ...ai, model: 'deepseek-reasoner' });
    assert.equal(kept.model, 'deepseek-reasoner');
    assert.equal(kept.auto, false);

    // A gateway without the models route fails with an actionable message.
    await assert.rejects(
      () => listAiModels({ baseUrl: `http://127.0.0.1:${port}/nope`, apiKey: 'k' }),
      /模型列表接口返回|不支持列出模型/,
    );

    // Model ids may carry the Ollama-style ':' '@' '+' separators.
    const patch = normalizeAiSettingsPatch(
      { baseUrl: 'https://api.example.com/v1', model: 'llama3:8b-q4_0@fp16', apiKey: 'k' },
      {},
    );
    assert.equal(patch.ok, true);
    assert.equal(patch.ai.model, 'llama3:8b-q4_0@fp16');
  } finally {
    server.close();
  }
});
