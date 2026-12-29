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
    setTimeout,
    clearTimeout,
    window: { speechSynthesis: null },
    document: { getElementById: getEl },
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

  const firstWord = all.items[0].word;
  const ctx = findWordWithRelated(firstWord);
  assert.ok(ctx.entry);
  assert.equal(ctx.entry.word, firstWord);
  assert.ok(Array.isArray(ctx.relatedWords));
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
