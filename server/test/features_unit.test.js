import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webUiDir = path.resolve(__dirname, '../src/web_ui');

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
    esc: (v) =>
      String(v ?? '').replace(
        /[&<>"']/g,
        (c) =>
          ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
          })[c],
      ),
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
  // Extract only the pure sentence-splitting & batch-import functions so we
  // don't trigger full DOM boot side-effects in the unit test.
  const start = coreJs.indexOf('function splitEnglishSentences(');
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

  const cloudCtx = createWebUiContext({ token: 'tok_123' });
  vm.runInContext(snippet, cloudCtx);
  cloudCtx.$id('batchText').value = 'One cloud sentence. Two cloud sentence!';
  await cloudCtx.importBatchLessons();
  assert.equal(cloudCtx.calls.api.length, 2);
  assert.equal(cloudCtx.calls.api[0].url, '/api/lessons');
  assert.equal(cloudCtx.calls.api[0].opts.body.text, 'One cloud sentence.');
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
