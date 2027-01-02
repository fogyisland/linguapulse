'use strict';
/* ==========================================================================
   LinguaPulse Cloud Portal — client core
   State, utilities, theme, toasts, API layer, curriculum, auth, profile.
   ========================================================================== */
const CEFR_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];
const TAB_ORDER = ['overview', 'daily', 'curriculum', 'vocabulary', 'wordlists', 'wordsprint', 'wordbook', 'stories', 'scenes', 'dictation', 'speaking', 'profile', 'account', 'download', 'donate', 'help', 'about', 'admin'];
// The curriculum library reveals lessons progressively: only the first batch
// renders on entry, and a "继续展开" control unveils further batches so the page
// never opens as one very long list.
const LESSON_INITIAL_VISIBLE = 8;
const LESSON_EXPAND_STEP = 12;
let lessonVisibleCount = LESSON_INITIAL_VISIBLE;
let lessonFilterSig = '';

const state = {
  lessons: [],
  currentIdx: 0,
  filter: { diff: '', track: '', q: '', cat: '' },
  showOrig: false,
  speed: 1,
  isSpeaking: false,
  token: localStorage.getItem('lp_token') || '',
  username: localStorage.getItem('lp_username') || '',
  // Stored so admin-only tools (content proofreading) survive a page reload.
  role: localStorage.getItem('lp_token') ? (localStorage.getItem('lp_role') || '') : '',
  history: [],
  histMode: '',
  progress: null,
  levelGuide: [],
  theme: localStorage.getItem('lp_theme') || '',
  lastLessonId: localStorage.getItem('lp_last_lesson') || '',
  typingStart: 0,
};

/**
 * Voices configured by the administrator through /api/site-info.
 * `readingVoice` is used for single-sentence playback (vocabulary, stories,
 * dictation/pronunciation studios); `dialogueVoice` is used for conversational
 * lessons (daily spoken, business, campus dialogue); `chineseVoice` narrates
 * Chinese content (definition readouts, word-sprint Chinese prompts). All
 * fall back to `defaultVoice` when left empty.
 */
const siteVoiceSettings = {
  defaultVoice: '',
  readingVoice: '',
  dialogueVoice: '',
  chineseVoice: '',
};

/**
 * Personal TTS voices chosen by the signed-in user on their profile page.
 * Mirrors the site voice chain: `defaultVoice` is the personal fallback and
 * the scene fields win for their specific playback scene; an empty field
 * means "follow the site setting for that slot". When all four are empty the
 * whole site chain applies unchanged.
 */
const userVoiceSettings = {
  defaultVoice: '',
  readingVoice: '',
  dialogueVoice: '',
  chineseVoice: '',
};

/** Applies a partial personal-voice patch (trimmed strings only). */
function setUserVoiceSettings(voices) {
  if (!voices || typeof voices !== 'object') return;
  for (const key of Object.keys(userVoiceSettings)) {
    const value = voices[key];
    if (typeof value === 'string') userVoiceSettings[key] = value.trim();
  }
}

/** Reads the personal voice slots off a publicUser-style payload. */
function applyUserVoicePayload(user) {
  if (!user || typeof user !== 'object') return;
  setUserVoiceSettings({
    defaultVoice: user.preferredVoice || '',
    readingVoice: user.preferredReadingVoice || '',
    dialogueVoice: user.preferredDialogueVoice || '',
    chineseVoice: user.preferredChineseVoice || '',
  });
}

/* Fallback copy of the CEFR guide served by /api/lessons (levels.js). */
const DEFAULT_LEVEL_GUIDE = [
  { level: 'A2', name: '基础生存', tagline: '生活短句 · 高频词 · 清晰语流', criteria: ['生活场景短句，结构直接', '日常高频词与熟悉话题', '语流清晰，偶有连读弱读'] },
  { level: 'B1', name: '独立表达', tagline: '常见话题 · 复合句 · 缩读弱读', criteria: ['常见职场 / 生活话题', '含从句或礼貌请求等复合结构', '出现缩读、弱读与基础连读'] },
  { level: 'B2', name: '流利进阶', tagline: '复杂句 · 地道表达 · 多重语流', criteria: ['复合句与地道习语表达', '商务、技术协作等较复杂话题', '多重语流现象叠加'] },
  { level: 'C1', name: '高级精准', tagline: '抽象观点 · 专业话题 · 信息密度高', criteria: ['抽象观点、专业或技术面试话题', '长难句与较高信息密度', '需要分层切分与弱读辨识'] },
];

const GRADE_METHODS = [
  { title: '课程句子', text: '教研按句式复杂度、词汇难度与语流现象人工定级，并标注话题与语音点。' },
  { title: '分级词汇', text: 'A2–C1 各 20 词，每个词条显式携带等级，不再依赖列表下标推断。' },
  { title: '分级绘本', text: '按句长、长词占比、平均词长与篇幅四项加权评分（readability-v2）；精选绘本由教研人工定级。' },
  { title: '你的等级', text: '云端按「听写 35% + 口语 65%」综合分，结合训练次数与高难度样本门槛评定，不由内容标签直接决定。' },
];

const $id = (id) => document.getElementById(id);

/// Local calendar day (`yyyy-MM-dd`) sent with every attempt so the cloud
/// buckets daily XP / streak into the learner's own time zone.
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
/* Escapes a value for the JavaScript string-literal context (single quotes).
   Used before HTML escaping: the HTML parser decodes attribute entities before
   the inline handler is compiled, so a raw `&#39;` would come back as a bare
   `'` and break the literal (`SyntaxError: missing ) after argument list`). */
const JS_STR_ESC = { '\\': '\\\\', "'": "\\'", '\n': '\\n', '\r': '\\r' };
const jsStrEsc = (v) => String(v ?? '').replace(/[\\'\n\r]/g, (c) => JS_STR_ESC[c]);
/* Legacy argument escaper for JS string literals embedded in HTML attributes. */
const attrJsArg = (v) => esc(jsStrEsc(v));
/* Serialises delegated action arguments (see installDelegatedActions) as an
   HTML-attribute-safe JSON array: `data-lp-args="[&quot;word&quot;]"`. */
const lpJsonArgs = (args) => esc(JSON.stringify(Array.isArray(args) ? args : []));
const scoreColor = (s) => (s >= 85 ? 'var(--emerald)' : s >= 70 ? 'var(--amber)' : 'var(--coral)');
const scoreChip = (s) => (s >= 85 ? 'chip-ok' : s >= 65 ? 'chip-warn' : 'chip-bad');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Declarative event delegation (CSP-safe interactions) ----------
   A strict `script-src 'self'` policy forbids inline `onclick`-style
   attributes, so markup declares handlers as `data-lp-<event>="fnName"` with
   an optional JSON argument list in `data-lp-args`. `data-lp-event` prepends
   the DOM event and `data-lp-this` prepends the element itself. One
   bubble-phase listener per event type resolves the global function by name
   (no eval) and calls it with the element as `this`; returning `false`
   cancels the default action. */
const LP_DELEGATED_EVENTS = ['click', 'input', 'change', 'submit', 'keydown'];
let lpDelegatedActionsInstalled = false;

function lpActionHandler(name) {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) return null;
  const fn = window[name];
  return typeof fn === 'function' ? fn : null;
}

function lpParseActionArgs(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (err) {
    console.error('[ui] Invalid data-lp-args payload:', err);
    return null;
  }
}

function lpInvokeDelegatedAction(target, event, type) {
  const name = String(target.getAttribute('data-lp-' + type) || '').trim();
  if (!name) return;
  const handler = lpActionHandler(name);
  if (!handler) {
    console.error('[ui] Unknown delegated action: ' + name);
    return;
  }
  const args = lpParseActionArgs(target.getAttribute('data-lp-args'));
  if (!args) return;
  const callArgs = args.slice();
  if (target.hasAttribute('data-lp-event')) callArgs.unshift(event);
  if (target.hasAttribute('data-lp-this')) callArgs.unshift(target);
  let result;
  try {
    result = handler.apply(target, callArgs);
  } catch (err) {
    console.error('[ui] Delegated action failed: ' + name, err);
    return;
  }
  if (result === false && typeof event.preventDefault === 'function') event.preventDefault();
}

function installDelegatedActions() {
  if (lpDelegatedActionsInstalled) return;
  lpDelegatedActionsInstalled = true;
  LP_DELEGATED_EVENTS.forEach((type) => {
    const attr = 'data-lp-' + type;
    document.addEventListener(type, (event) => {
      let node = event.target && event.target.nodeType === 1 ? event.target : null;
      if (!node && event.target && event.target.parentElement) node = event.target.parentElement;
      while (node && node !== document.documentElement) {
        if (typeof node.hasAttribute === 'function' && node.hasAttribute(attr)) {
          lpInvokeDelegatedAction(node, event, type);
        }
        node = node.parentElement;
      }
    });
  });
}

/* Wrappers for markup that used to rely on inline `event` / `this`. */
function lpTabLink(event, name) {
  return handleTabLink(event, name);
}

function lpUserMenuLink(event, name) {
  return handleUserMenuLink(event, name);
}

function lpToggleUserMenu(event) {
  toggleUserMenu(event);
}

function lpScrollAccountSection(event, sectionId) {
  scrollToAccountSection(event, sectionId);
}

function lpSetStoryTopic() {
  setStoryTopic(this.value);
}

function lpSetVocabTrack() {
  setVocabTrack(this.value);
}

function lpToggleSwitchClass() {
  this.parentElement.classList.toggle('on', this.checked);
}

function lpWordSprintEnter(event) {
  if (event.key === 'Enter') checkWordSprintSpell();
}

function lpSubmitChangePassword(event) {
  event.preventDefault();
  changePassword();
}

function lpSubmitAuthForm(event) {
  event.preventDefault();
  submitAuthForm();
}

function lpToggleHiddenById(id) {
  const el = $id(id);
  if (el) el.hidden = !el.hidden;
}

function lpStopStoryShadow() {
  stopStoryMic();
  const panel = $id('storyShadowPanel');
  if (panel) panel.hidden = true;
}

function lpPlayCurrentStorySentence() {
  playStorySentence(resourceState.stories.sentenceIdx);
}

function lpToggleCurrentStoryShadow() {
  toggleStoryShadow(resourceState.stories.sentenceIdx);
}

function lpPracticeCurrentStorySentence(mode) {
  practiceStorySentence(resourceState.stories.sentenceIdx, mode);
}

function lpVocabDrillEnter(event) {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  checkVocabDrill();
}

function lpHelpSearchInput() {
  onHelpSearchInput(this.value);
}

/* ---------- Shared line-icon set (replaces decorative emoji in UI chrome) ---------- */
const LP_ICON_BODY = {
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  dot: '<circle cx="12" cy="12" r="7"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none"/>',
  speaker: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 20 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.6c.6.5 1 1.3 1 2.1V17h6v-.3c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  book: '<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a4 4 0 0 0-4 4 4 4 0 0 0-4-4z"/>',
  pin: '<path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z"/>',
  award: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12.5-1.5 9 5-3 5 3-1.5-9"/>',
  chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.4-2.8A8 8 0 1 1 21 12Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-6.5 0-3.2-2.1-5.2-4-7.5-.4 2-1.3 3-2.4 3.4.4-3.6-1.3-7.4-3.6-9.4.3 3.2-1.9 5.2-2.9 8.2C5 13 5 14.4 5 15.5 5 19.3 8 22 12 22Z"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3"/><path d="M20 20v-4h-4"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
};
function lpIcon(name, size = 14) {
  const body = LP_ICON_BODY[name] || LP_ICON_BODY.dot;
  return '<svg class="lp-ico" viewBox="0 0 24 24" width="' + size + '" height="' + size +
    '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
}

/* ---------- Theme ---------- */
function applyTheme() {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const mode = state.theme || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', mode);
  // The sun / moon icons are swapped by CSS on [data-theme], so the correct
  // glyph is painted on the very first frame. The label states the *action*
  // ("switch to dark / light") so the state is obvious to assistive tech.
  const button = $id('themeToggle');
  if (button) {
    const action = mode === 'dark' ? '切换到浅色主题' : '切换到深色主题';
    button.setAttribute('aria-label', action);
    button.setAttribute('title', action);
  }
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  state.theme = current === 'dark' ? 'light' : 'dark';
  localStorage.setItem('lp_theme', state.theme);
  applyTheme();
}

/* ---------- Toasts & loading ---------- */
function toast(message, kind = 'info', ttl = 3200) {
  const stack = $id('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 300); }, ttl);
}
function setLoading(btn, on) {
  if (!btn) return;
  btn.classList.toggle('loading', Boolean(on));
  btn.disabled = Boolean(on);
}
function setStatus(msg, isError, elId = 'authStatus') {
  const el = $id(elId);
  if (!el) return;
  el.textContent = msg || '';
  el.className = isError ? 'status-msg error-msg' : 'status-msg';
}

/* ---------- Modal dialogs: focus trap, focus restore & confirm ---------- */
const DIALOG_FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled]):not([hidden])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');
// Top-most first: the confirm dialog can open on top of any other modal.
const DIALOG_IDS = ['lpConfirmOverlay', 'adminModal', 'storyEditOverlay', 'onboardingOverlay'];
const dialogReturnFocus = new WeakMap();
let lpConfirmResolve = null;

/** Visible, focusable descendants of `container` in DOM order. */
function lpFocusableIn(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(DIALOG_FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.closest('[hidden]') || el.getAttribute('aria-hidden') === 'true') return false;
    return el.getClientRects().length > 0;
  });
}

/** Returns the top-most open modal dialog element (or null). */
function lpOpenDialog() {
  for (const id of DIALOG_IDS) {
    const el = $id(id);
    if (el && !el.hidden) return el;
  }
  return null;
}

/** Records the element that had focus before a dialog opened. */
function lpRememberDialogFocus(dialog) {
  if (!dialog || dialogReturnFocus.has(dialog)) return;
  const active = document.activeElement;
  if (active && active !== document.body && !dialog.contains(active)) dialogReturnFocus.set(dialog, active);
}

/** Moves focus into an open dialog (prefers `preferredSelector` when given). */
function lpDialogFocusFirst(dialog, preferredSelector) {
  if (!dialog) return;
  let target = preferredSelector ? dialog.querySelector(preferredSelector) : null;
  if (!target || target.closest('[hidden]') || target.disabled || target.getClientRects().length === 0) {
    target = lpFocusableIn(dialog)[0] || null;
  }
  if (!target) target = dialog;
  try {
    target.focus({ preventScroll: true });
  } catch (err) {
    console.warn('[dialog] Failed to focus dialog:', err);
  }
}

/** Restores focus to the opener (or `fallbackId`) after a dialog closes. */
function lpRestoreDialogFocus(dialog, fallbackId) {
  if (!dialog) return;
  const opener = dialogReturnFocus.get(dialog) || null;
  dialogReturnFocus.delete(dialog);
  let target = opener;
  if (!target || !document.contains(target) || target.closest('[hidden]') || target.getClientRects().length === 0) {
    target = fallbackId ? $id(fallbackId) : null;
  }
  if (target && typeof target.focus === 'function' && target.getClientRects().length > 0) {
    try {
      target.focus({ preventScroll: true });
    } catch (err) {
      console.warn('[dialog] Failed to restore focus:', err);
    }
  }
}

/** Keeps Tab / Shift+Tab cycling inside the top-most open dialog. */
function lpTrapDialogTab(event) {
  const dialog = lpOpenDialog();
  if (!dialog) return false;
  const items = lpFocusableIn(dialog);
  if (!items.length) {
    event.preventDefault();
    try {
      dialog.focus({ preventScroll: true });
    } catch (err) {
      console.warn('[dialog] Failed to focus empty dialog:', err);
    }
    return true;
  }
  const active = document.activeElement;
  const first = items[0];
  const last = items[items.length - 1];
  if (!dialog.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return true;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

/** Lazily creates the shared confirmation dialog. */
function ensureLpConfirmOverlay() {
  let overlay = $id('lpConfirmOverlay');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'lpConfirmOverlay';
  overlay.className = 'onboard-backdrop lp-confirm-backdrop';
  overlay.hidden = true;
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'lpConfirmTitle');
  overlay.setAttribute('aria-describedby', 'lpConfirmMessage');
  overlay.setAttribute('tabindex', '-1');
  overlay.innerHTML =
    '<div class="onboard-modal lp-confirm-modal">' +
      '<h2 class="lp-confirm-title" id="lpConfirmTitle">请确认操作</h2>' +
      '<p class="lp-confirm-message" id="lpConfirmMessage"></p>' +
      '<div class="lp-confirm-actions">' +
        '<button type="button" class="btn-outline" id="lpConfirmCancel" data-lp-click="settleLpConfirm" data-lp-args="[false]">取消</button>' +
        '<button type="button" class="btn-primary lp-confirm-ok" id="lpConfirmOk" data-lp-click="settleLpConfirm" data-lp-args="[true]">确定</button>' +
      '</div>' +
    '</div>';
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) settleLpConfirm(false);
  });
  document.body.appendChild(overlay);
  return overlay;
}

/**
 * Promise-based replacement for `window.confirm`: keeps focus inside the
 * dialog, restores it to the opener afterwards and never blocks the event loop.
 * Resolves `true` when confirmed, `false` when cancelled / dismissed with Esc.
 */
function lpConfirm(message, options) {
  const opts = options || {};
  return new Promise((resolve) => {
    const overlay = ensureLpConfirmOverlay();
    if (lpConfirmResolve) {
      const superseded = lpConfirmResolve;
      lpConfirmResolve = null;
      superseded(false);
    }
    lpConfirmResolve = resolve;
    const title = $id('lpConfirmTitle');
    const text = $id('lpConfirmMessage');
    const ok = $id('lpConfirmOk');
    const cancel = $id('lpConfirmCancel');
    if (title) title.textContent = opts.title || '请确认操作';
    if (text) text.textContent = String(message || '');
    if (ok) {
      ok.textContent = opts.okText || '确定';
      ok.classList.toggle('is-danger', opts.danger !== false);
    }
    if (cancel) cancel.textContent = opts.cancelText || '取消';
    lpRememberDialogFocus(overlay);
    overlay.hidden = false;
    // Destructive confirmations start on “取消” so Enter never deletes by accident.
    const initial = opts.danger === false ? ok : cancel;
    if (initial) {
      try {
        initial.focus({ preventScroll: true });
      } catch (err) {
        console.warn('[confirm] Failed to focus confirm action:', err);
      }
    }
  });
}

/** Closes the confirm dialog and resolves the pending promise. */
function settleLpConfirm(result) {
  const overlay = $id('lpConfirmOverlay');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  const resolve = lpConfirmResolve;
  lpConfirmResolve = null;
  lpRestoreDialogFocus(overlay);
  if (resolve) resolve(Boolean(result));
}

/* ---------- Tabs & URL routes ---------- */
const TAB_TITLES = {
  overview: '学习总览',
  daily: '每日一练',
  curriculum: '课程路径',
  vocabulary: '分级词汇',
  wordlists: '考纲与考试词表',
  wordsprint: '单词速记',
  wordbook: '生词本',
  stories: '分级绘本',
  dictation: '精听听写',
  speaking: '口音评测',
  profile: '学习档案',
  account: '个人中心',
  download: '客户端下载',
  donate: '捐赠支持',
  help: '帮助导航',
  about: '关于项目',
  admin: '管理后台',
  login: '登录',
};

/**
 * Canonical URL path for a workspace tab. The overview is the default page
 * served at `/` (it has no dedicated nav entry); every other workspace keeps
 * its own route, e.g. `daily` -> `/daily`.
 */
function routePathForTab(name) {
  if (name === 'login') return '/login';
  const tab = TAB_ORDER.includes(name) ? name : 'overview';
  return tab === 'overview' ? '/' : '/' + tab;
}

/** Resolves the workspace tab from a browser pathname (`/`, `/index.html` -> overview). */
function tabFromPathname(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return 'overview';
  const key = clean.replace(/^\/+/, '').toLowerCase();
  if (key === 'login') return 'login';
  return TAB_ORDER.includes(key) ? key : 'overview';
}

function titleForTab(name, siteName) {
  const brand = siteName || document.documentElement.dataset.siteName || '灵光英语';
  return name === 'overview'
    ? brand + ' · 端云英语精听与口音评估平台'
    : (TAB_TITLES[name] || brand) + ' · ' + brand;
}

/** Applies the public operational policy (maintenance notice, registration). */
function applyPublicSitePolicy(policy) {
  const safe = policy && typeof policy === 'object' ? policy : {};
  const rawRules =
    safe.registration && typeof safe.registration === 'object'
      ? safe.registration
      : {};
  registrationRules = {
    requireEmail: Boolean(rawRules.requireEmail),
    minUsernameLength: Math.min(
      32,
      Math.max(2, Math.trunc(Number(rawRules.minUsernameLength)) || 2),
    ),
    minPasswordLength: Math.min(
      64,
      Math.max(8, Math.trunc(Number(rawRules.minPasswordLength)) || 8),
    ),
    requireStrongPassword: Boolean(rawRules.requireStrongPassword),
  };
  const banner = $id('maintenanceBanner');
  if (banner) {
    const on = Boolean(safe.maintenanceMode);
    banner.hidden = !on;
    if (on) {
      const message =
        typeof safe.maintenanceMessage === 'string' && safe.maintenanceMessage.trim()
          ? safe.maintenanceMessage.trim()
          : '站点正在维护中，部分功能可能暂时不可用，请稍后再试。';
      banner.innerHTML = '<strong>维护公告</strong><span>' + esc(message) + '</span>';
    } else {
      banner.innerHTML = '';
    }
  }
  document.documentElement.dataset.registration =
    safe.allowRegistration === false ? 'closed' : 'open';
  if (typeof syncAuthPageMode === 'function') syncAuthPageMode();
}

/**
 * Loads public site identity written by the installer / admin console and
 * applies it to the header brand, page title and meta description.
 */
async function loadPublicSiteInfo() {
  try {
    const data = await api('/api/site-info');
    applyPublicSitePolicy(data && data.policy);
    const site = data && data.site ? data.site : {};
    if (site && typeof site === 'object') {
      for (const key of ['defaultVoice', 'readingVoice', 'dialogueVoice', 'chineseVoice']) {
        siteVoiceSettings[key] =
          typeof site[key] === 'string' ? site[key].trim() : '';
      }
    }
    const name = typeof site.name === 'string' ? site.name.trim() : '';
    if (name) {
      document.documentElement.dataset.siteName = name;
      const brand = $id('brandName');
      if (brand) brand.textContent = name;
      const authBrand = $id('authBrandName');
      if (authBrand) authBrand.textContent = name;
      const currentTab = tabFromPathname(window.location.pathname);
      document.title = titleForTab(currentTab, name);
    }
    const meta = document.querySelector('meta[name="description"]');
    if (meta && typeof site.description === 'string' && site.description.trim()) {
      meta.setAttribute('content', site.description.trim());
    }
  } catch (err) {
    console.warn('Failed to load public site info:', err);
  }
}

/** Whether a lesson belongs to a conversational English track. */
function voiceSceneForLesson(lesson) {
  const track = String(lesson && lesson.track || '').toLowerCase();
  const category = String(lesson && lesson.category || '');
  if (track === 'daily_spoken' || track === 'business' || category.includes('对话')) {
    return 'dialogue';
  }
  return 'reading';
}

/** Configured TTS voice id for a playback scene. Precedence: the signed-in
    user's scene override, their personal default, then the site scene voice
    and finally the site default. The personal default is language-scoped:
    a zh voice set as the default belongs to the Chinese narration chain
    (users often pick a Chinese speaker as their default intending the
    中文播报) and must not read English scenes, mirroring how the Chinese
    chain ignores non-zh defaults. Explicit scene overrides are honored
    as-is - a user who deliberately assigns a zh voice to a scene keeps it. */
function voiceNameForScene(scene) {
  const key = scene === 'dialogue' ? 'dialogueVoice' : 'readingVoice';
  const personalDefault = /^zh/i.test(userVoiceSettings.defaultVoice)
    ? ''
    : userVoiceSettings.defaultVoice;
  return userVoiceSettings[key]
    || personalDefault
    || siteVoiceSettings[key]
    || siteVoiceSettings.defaultVoice
    || '';
}

/** Fetches the personal voice overrides for the restored session (if any). */
async function loadPreferredVoice() {
  if (!state.token) return;
  try {
    const data = await api('/api/users/me/settings');
    applyUserVoicePayload(data);
  } catch (err) {
    console.warn('[voice] Failed to load preferred voice:', err && err.message);
  }
}

/**
 * Extracts a browser-comparable short name from a TTS voice id, e.g.
 * `en-US-AriaNeural` -> `aria`, `en-US-AvaMultilingualNeural` -> `ava`.
 */
function voiceShortName(voiceName) {
  return String(voiceName || '').trim()
    .replace(/^[A-Za-z]{2,3}-[A-Za-z]{2,4}-/, '')
    .replace(/(Multilingual)?Neural$/i, '')
    .toLowerCase();
}

/**
 * Finds a local SpeechSynthesis voice matching the configured TTS voice id.
 * Browsers expose different display names than Edge TTS ids, so matching is
 * done on the speaker short name (e.g. "aria" matches "Microsoft Aria Online")
 * within the language implied by the id (`zh-CN-XiaoxiaoNeural` matches
 * zh-locale voices containing "xiaoxiao", `en-US-AriaNeural` matches en ones).
 */
function findBrowserVoiceByName(voiceName) {
  if (!voiceName || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const short = voiceShortName(voiceName);
  if (!short) return null;
  const langRe = /^zh/i.test(String(voiceName)) ? /^zh/i : /^en/i;
  return voices.find((v) =>
    langRe.test(v.lang || '') &&
    String(v.name || '').toLowerCase().includes(short)) || null;
}

/**
 * The configured Chinese TTS id for narration: the user's personal 中文播音音色,
 * their personal default (when it is a zh voice), then the site 中文播音音色
 * and the site default (zh only). Empty when nothing is configured - local
 * playback then falls back to any installed browser Chinese voice.
 */
function configuredChineseVoiceId() {
  const personal = userVoiceSettings.chineseVoice
    || (/^zh/i.test(userVoiceSettings.defaultVoice) ? userVoiceSettings.defaultVoice : '');
  const site = siteVoiceSettings.chineseVoice
    || (/^zh/i.test(siteVoiceSettings.defaultVoice) ? siteVoiceSettings.defaultVoice : '');
  return String(personal || site || '').trim();
}

/**
 * Picks the browser voice for Chinese narration (local fallback path).
 * Matches the configured id against installed voices by speaker short name;
 * when nothing matches, any local Chinese voice keeps narration working.
 */
function resolveChineseBrowserVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const configured = configuredChineseVoiceId();
  const exact = configured ? findBrowserVoiceByName(configured) : null;
  if (exact) return exact;
  return voices.find((v) => /^zh/i.test(v.lang || '')) || null;
}

/* ---------- Chinese narration: cloud neural voice first, browser fallback ---------- */

let chineseNarrationAudio = null;
let chineseNarrationSeq = 0;

/** Stops any in-flight Chinese narration (cloud audio and local speech). */
function stopChineseNarration() {
  chineseNarrationSeq++;
  if (chineseNarrationAudio) {
    const audio = chineseNarrationAudio;
    chineseNarrationAudio = null;
    try { audio.pause(); } catch (err) {
      console.warn('chinese narration stop failed:', err && err.message ? err.message : err);
    }
    try { URL.revokeObjectURL(audio.src); } catch (err) {
      console.warn('chinese narration URL cleanup failed:', err && err.message ? err.message : err);
    }
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

/**
 * Narrates Chinese copy (definition readouts, word-sprint Chinese prompts).
 * Signed-in users hear the exact configured neural voice (e.g. Xiaoxiao)
 * through the server Edge-TTS proxy - browsers without that speaker (Chrome
 * ships no Xiaoxiao) would otherwise silently fall back to a different
 * Chinese voice. The proxy's disk cache means repeated prompts never
 * re-contact Microsoft. Signed-out users play through local speechSynthesis.
 * Exposed on `window` so sibling client modules can call it through the same
 * delegated-action scope.
 */
function speakChineseText(text) {
  const content = String(text || '').trim();
  if (!content || typeof window === 'undefined') return;
  stopChineseNarration();
  const voiceId = configuredChineseVoiceId();
  const seq = chineseNarrationSeq;
  const validVoiceId = voiceId && /^[A-Za-z0-9-]{1,64}$/.test(voiceId);
  if (state.token && validVoiceId) {
    // Signed in: arbitrary Chinese text goes through the authenticated
    // proxy with the full personal->site voice chain.
    speakChineseViaCloud(content, voiceId, seq);
    return;
  }
  if (validVoiceId) {
    // Signed out: the public narration endpoint serves the site's own
    // whitelisted prompt phrases with the site-configured neural voice,
    // so guests hear the real configured voice too (e.g. Xiaoxiao on
    // browsers that ship no such local voice).
    speakChineseViaPublicNarration(content, seq);
    return;
  }
  speakChineseLocally(content);
}

/**
 * Guest path: fetch the whitelisted phrase from the public narration
 * endpoint (voice resolved server-side from the site config). Non-whitelisted
 * text gets a 403 and falls back to local speech.
 */
async function speakChineseViaPublicNarration(content, seq) {
  try {
    // `referrerPolicy: 'strict-origin'` keeps the Referer header present on
    // every fetch so the server's same-host guard always accepts portal
    // pages, regardless of any page-level referrer policy.
    const res = await fetch('/api/narration/zh?text=' + encodeURIComponent(content), {
      referrerPolicy: 'strict-origin',
    });
    if (seq !== chineseNarrationSeq) return; // superseded by a newer narration
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const type = String(res.headers.get('content-type') || '');
    if (!/^audio\//i.test(type)) throw new Error('non-audio payload: ' + type);
    const audio = new Audio(URL.createObjectURL(blob));
    chineseNarrationAudio = audio;
    await audio.play();
  } catch (err) {
    if (err && err.name === 'AbortError') return; // a newer narration owns playback
    console.warn('public narration failed, using browser speech:',
      err && err.message ? err.message : err);
    if (seq === chineseNarrationSeq) speakChineseLocally(content);
  }
}

/**
 * Cloud path: fetch neural audio for the configured voice and play it.
 * `preview: true` marks the request as caller-resolved so the proxy never
 * stomps the requested voice with a personal default; playback races are
 * arbitrated by the narration sequence number.
 */
async function speakChineseViaCloud(content, voiceId, seq) {
  try {
    const res = await fetch('/v1/audio/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.token },
      body: JSON.stringify({
        model: 'tts-1',
        input: content,
        voice: voiceId,
        response_format: 'mp3',
        preview: true,
      }),
    });
    if (seq !== chineseNarrationSeq) return; // superseded by a newer narration
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const type = String(res.headers.get('content-type') || '');
    if (!/^audio\//i.test(type)) throw new Error('non-audio payload: ' + type);
    const audio = new Audio(URL.createObjectURL(blob));
    chineseNarrationAudio = audio;
    await audio.play();
  } catch (err) {
    if (err && err.name === 'AbortError') return; // a newer narration owns playback
    console.warn('chinese cloud narration failed, using browser speech:',
      err && err.message ? err.message : err);
    if (seq === chineseNarrationSeq) speakChineseLocally(content);
  }
}

/** Local fallback: browser speechSynthesis with the best matching zh voice. */
function speakChineseLocally(content) {
  if (!('speechSynthesis' in window)) return;
  try {
    const utter = new SpeechSynthesisUtterance(content);
    utter.lang = 'zh-CN';
    utter.rate = 1.05;
    const voice = resolveChineseBrowserVoice();
    if (voice) {
      utter.voice = voice;
      if (voice.lang) utter.lang = voice.lang;
    }
    utter.onerror = (event) => {
      const reason = event && event.error ? event.error : 'unknown';
      if (reason === 'interrupted' || reason === 'canceled') return; // superseded by a newer playback
      console.warn('chinese speech failed:', reason);
    };
    window.speechSynthesis.speak(utter);
  } catch (err) {
    console.warn('chinese speech failed:', err && err.message ? err.message : err);
  }
}
window.speakChineseText = speakChineseText;

/* ---------- English sentence narration: cloud neural voice first, browser fallback ---------- */

let englishSentenceAudio = null;
let englishSentenceSeq = 0;

/** Stops any in-flight English sentence playback (cloud audio + local speech). */
function stopEnglishSentencePlayback() {
  englishSentenceSeq++;
  if (englishSentenceAudio) {
    const audio = englishSentenceAudio;
    englishSentenceAudio = null;
    try { audio.pause(); } catch (err) {
      console.warn('english sentence stop failed:', err && err.message ? err.message : err);
    }
    try { URL.revokeObjectURL(audio.src); } catch (err) {
      console.warn('english sentence URL cleanup failed:', err && err.message ? err.message : err);
    }
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

/** Plays one audio blob with story hooks. Resolves true when playback
 *  finished, false when it failed or was cancelled (seq superseded). */
function playEnglishSentenceBlob(blob, seq, contentLength, hooks) {
  return new Promise((resolve) => {
    const audio = new Audio(URL.createObjectURL(blob));
    englishSentenceAudio = audio;
    const finish = (completed) => {
      if (englishSentenceAudio === audio) {
        englishSentenceAudio = null;
        try { URL.revokeObjectURL(audio.src); } catch (err) {
          console.warn('english sentence URL cleanup failed:', err && err.message ? err.message : err);
        }
      }
      if (completed && typeof hooks.onEnd === 'function') hooks.onEnd();
      resolve(completed);
    };
    if (typeof hooks.onStart === 'function') hooks.onStart();
    audio.ontimeupdate = () => {
      if (seq !== englishSentenceSeq) return;
      if (typeof hooks.onBoundary === 'function' &&
          Number.isFinite(audio.duration) && audio.duration > 0) {
        // Cloud audio has no word-boundary events: map playback progress
        // proportionally onto the sentence so the karaoke highlight follows.
        hooks.onBoundary(Math.round((audio.currentTime / audio.duration) * contentLength));
      }
    };
    audio.onended = () => finish(true);
    // Browsers also fire `pause` right before `ended` on natural completion;
    // only a real interruption (pause while not ended) counts as cancelled.
    audio.onpause = () => { if (!audio.ended) finish(false); };
    audio.onerror = () => finish(false);
    audio.play().catch((err) => {
      console.warn('english narration playback failed:', err && err.message ? err.message : err);
      finish(false);
    });
  });
}

/** Cloud path for signed-in users: the personal->site reading voice through
 *  the authenticated Edge-TTS proxy (preview=true keeps the caller-resolved
 *  voice; the proxy disk cache means repeated sentences never re-contact
 *  Microsoft). Returns true when playback finished, false on failure. */
async function speakEnglishViaCloud(content, voiceId, seq, rate, hooks) {
  try {
    const res = await fetch('/v1/audio/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.token },
      body: JSON.stringify({
        model: 'tts-1',
        input: content,
        voice: voiceId,
        response_format: 'mp3',
        speed: rate,
        preview: true,
      }),
    });
    if (seq !== englishSentenceSeq) return true; // superseded: caller stops waiting
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const type = String(res.headers.get('content-type') || '');
    if (!/^audio\//i.test(type)) throw new Error('non-audio payload: ' + type);
    return await playEnglishSentenceBlob(blob, seq, content.length, hooks);
  } catch (err) {
    if (err && err.name === 'AbortError') return true;
    console.warn('english cloud narration failed, using browser speech:',
      err && err.message ? err.message : err);
    return false;
  }
}

/** Guest path: the same sentence from the public narration endpoint (site
 *  voice resolved server-side). Non-English or overlong text gets a 400 and
 *  falls back to local speech. Returns true when playback finished. */
async function speakEnglishViaPublic(content, seq, rate, hooks) {
  try {
    const res = await fetch(
      '/api/narration/en?text=' + encodeURIComponent(content) +
      '&speed=' + encodeURIComponent(String(rate)),
      { referrerPolicy: 'strict-origin' },
    );
    if (seq !== englishSentenceSeq) return true;
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const type = String(res.headers.get('content-type') || '');
    if (!/^audio\//i.test(type)) throw new Error('non-audio payload: ' + type);
    return await playEnglishSentenceBlob(blob, seq, content.length, hooks);
  } catch (err) {
    if (err && err.name === 'AbortError') return true;
    console.warn('public english narration failed, using browser speech:',
      err && err.message ? err.message : err);
    return false;
  }
}

/** Local fallback: browser speechSynthesis with the configured voice matched
 *  by speaker short name, so devices that do ship the voice (desktop Edge/
 *  Windows) keep hearing it when the cloud is unreachable. */
function speakEnglishLocally(content, seq, rate, hooks) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      if (typeof hooks.onStart === 'function') hooks.onStart();
      if (typeof hooks.onEnd === 'function') hooks.onEnd();
      resolve(true);
      return;
    }
    try {
      const utter = new SpeechSynthesisUtterance(content);
      utter.lang = 'en-US';
      utter.rate = Math.min(2, Math.max(0.5, rate));
      const voice = findBrowserVoiceByName(voiceNameForScene(
        hooks.scene === 'dialogue' ? 'dialogue' : 'reading')) ||
        (window.speechSynthesis.getVoices() || []).find((v) => /^en-(US|GB)/i.test(v.lang));
      if (voice) {
        utter.voice = voice;
        if (voice.lang) utter.lang = voice.lang;
      }
      if (typeof hooks.onStart === 'function') hooks.onStart();
      utter.onboundary = (event) => {
        if (seq !== englishSentenceSeq) return;
        if (typeof event.charIndex === 'number' && typeof hooks.onBoundary === 'function') {
          hooks.onBoundary(event.charIndex);
        }
      };
      const done = () => {
        if (typeof hooks.onEnd === 'function') hooks.onEnd();
        resolve(true);
      };
      utter.onend = () => { if (seq === englishSentenceSeq) done(); else resolve(false); };
      utter.onerror = (event) => {
        const reason = event && event.error ? event.error : 'unknown';
        if (reason === 'interrupted' || reason === 'canceled') { resolve(false); return; }
        console.warn('english speech failed:', reason);
        resolve(false);
      };
      window.speechSynthesis.speak(utter);
    } catch (err) {
      console.warn('english speech failed:', err && err.message ? err.message : err);
      resolve(false);
    }
  });
}

/**
 * Speaks one English sentence with the unified reading voice - the same sound
 * on every device. Signed-in users hear the personal->site neural voice
 * through the authenticated Edge-TTS proxy; guests fetch the same sentence
 * from the public /api/narration/en endpoint with the site voice resolved
 * server-side; any failure falls back to local speechSynthesis so playback
 * never dead-ends. hooks: { rate, onStart(), onBoundary(charIndex), onEnd() }.
 * Resolves true when playback finished, false when it failed or was stopped.
 * Exposed on `window` so sibling client modules share one implementation.
 */
async function speakEnglishSentence(text, hooks = {}) {
  const content = String(text || '').trim();
  if (!content || typeof window === 'undefined') return false;
  // Stop any in-flight sentence first: overlapping playbacks must never stack.
  stopEnglishSentencePlayback();
  const seq = englishSentenceSeq;
  const scene = hooks.scene === 'dialogue' ? 'dialogue' : 'reading';
  const rate = Number(hooks.rate) > 0 ? Number(hooks.rate) : 1;
  const safeHooks = {
    scene,
    rate,
    onStart: typeof hooks.onStart === 'function' ? hooks.onStart : null,
    onBoundary: typeof hooks.onBoundary === 'function' ? hooks.onBoundary : null,
    onEnd: typeof hooks.onEnd === 'function' ? hooks.onEnd : null,
  };
  const voiceId = String(voiceNameForScene(scene) || '').trim();
  if (voiceId && /^[A-Za-z0-9-]{1,64}$/.test(voiceId)) {
    const completed = state.token
      ? await speakEnglishViaCloud(content, voiceId, seq, rate, safeHooks)
      : await speakEnglishViaPublic(content, seq, rate, safeHooks);
    if (completed || seq !== englishSentenceSeq) return completed;
  }
  return speakEnglishLocally(content, seq, rate, safeHooks);
}
window.speakEnglishSentence = speakEnglishSentence;
window.stopEnglishSentencePlayback = stopEnglishSentencePlayback;

/* ---------- Voice demo preview (admin site voices + personal profile) ---------- */
let voiceDemoAudio = null;
let voiceDemoButton = null; // the audition button that requested the current demo

const VOICE_DEMO_ICONS = {
  play: '<svg class="ico-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  stop: '<svg class="ico-stop" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>',
};

/** Compact circular audition button shown beside every voice picker. */
function voiceDemoButtonHtml(handlerName, args) {
  return (
    '<button type="button" class="voice-demo-btn" data-lp-click="' + handlerName +
    '" data-lp-args="' + lpJsonArgs(args) + '" aria-label="试听" title="试听">' +
    VOICE_DEMO_ICONS.play + VOICE_DEMO_ICONS.stop + '</button>'
  );
}

function clearVoiceDemoPlayingState() {
  document.querySelectorAll('.voice-demo-btn.is-playing').forEach((btn) => btn.classList.remove('is-playing'));
}

/** Picks a demo sentence matching the voice's language. */
function voiceDemoSampleText(voiceName) {
  return /^zh-/i.test(String(voiceName || ''))
    ? '你好，我是中文朗读音色，负责朗读释义、翻译与中文提示。'
    : 'Hello! I am your 灵光英语 reading voice for lessons and dialogues.';
}

function stopVoiceDemo() {
  if (voiceDemoAudio) {
    try { voiceDemoAudio.pause(); } catch (err) {
      console.warn('voice demo stop failed:', err && err.message ? err.message : err);
    }
    voiceDemoAudio = null;
  }
  clearVoiceDemoPlayingState();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

/**
 * Plays a short sample with the given Edge TTS voice. Prefers the server
 * Edge-TTS proxy (real neural voice; preview=true skips the personal voice
 * override) and falls back to the browser Web Speech voices when the proxy
 * is unavailable, so the demo works even offline or signed out.
 */
async function speakVoiceSample(voiceName) {
  const voice = String(voiceName || '').trim();
  if (!voice) {
    toast('请先选择要试听的音色', 'warn');
    return;
  }
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(voice)) {
    toast('音色名称格式无效', 'warn');
    return;
  }
  stopVoiceDemo();
  const text = voiceDemoSampleText(voice);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    const res = await fetch('/v1/audio/speech', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: 'tts-1',
        input: text,
        voice,
        response_format: 'mp3',
        preview: true,
      }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const type = String(res.headers.get('content-type') || '');
      if (!/^audio\//i.test(type)) {
        console.warn('voice demo proxy returned non-audio payload:', type);
        toast('云端语音返回异常，已改用浏览器本地朗读', 'warn');
      } else {
        const audio = new Audio(URL.createObjectURL(blob));
        voiceDemoAudio = audio;
        try {
          await audio.play();
          const playingButton = voiceDemoButton;
          voiceDemoButton = null;
          if (playingButton) {
            playingButton.classList.add('is-playing');
            audio.onended = () => playingButton.classList.remove('is-playing');
          }
          return;
        } catch (playErr) {
          if (playErr && playErr.name === 'AbortError') {
            // A newer audition click already paused this audio; it owns the
            // demo now, so do not fall back (and do not spam a toast).
            console.warn('voice demo superseded by a newer click:', playErr.message);
            return;
          }
          console.warn('voice demo audio blocked, using browser speech:',
            playErr && playErr.message ? playErr.message : playErr);
          toast('浏览器拦截了云端音频播放，已改用本地朗读', 'warn');
        }
      }
    } else {
      console.warn('voice demo proxy unavailable, using browser speech:', res.status);
      toast('云端语音暂不可用（HTTP ' + res.status + '），已改用浏览器本地朗读', 'warn', 4500);
    }
  } catch (err) {
    console.warn('voice demo proxy failed, using browser speech:', err && err.message ? err.message : err);
    toast('云端语音请求失败，已改用浏览器本地朗读', 'warn', 4500);
  }
  if (!('speechSynthesis' in window)) {
    toast('当前环境无法播放试听音频', 'warn');
    return;
  }
  const playingButton = voiceDemoButton;
  voiceDemoButton = null;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = /^zh-/i.test(voice) ? 'zh-CN' : 'en-US';
  const local = /^zh-/i.test(voice)
    ? (findBrowserVoiceByName(voice) || resolveChineseBrowserVoice())
    : findBrowserVoiceByName(voice);
  if (local) utter.voice = local;
  const clearPlaying = () => { if (playingButton) playingButton.classList.remove('is-playing'); };
  utter.onend = clearPlaying;
  utter.onerror = (event) => {
    clearPlaying();
    const reason = event && event.error ? event.error : 'unknown';
    if (reason === 'interrupted' || reason === 'canceled') return; // superseded by a newer demo click
    console.warn('browser speech failed:', reason);
    toast('浏览器本地语音朗读失败：' + reason, 'warn', 4500);
  };
  if (playingButton) playingButton.classList.add('is-playing');
  window.speechSynthesis.speak(utter);
}

/** Demo handler for the admin site voice fields (four selects). */
function speakAdminVoiceDemo(fieldId) {
  const select = $id(fieldId + 'Select');
  const input = $id(fieldId);
  let voice = select ? String(select.value || '').trim() : '';
  if (voice === ADMIN_VOICE_CUSTOM_VALUE) {
    voice = input ? String(input.value || '').trim() : '';
  }
  voiceDemoButton = Array.from(document.querySelectorAll('[data-lp-click="speakAdminVoiceDemo"]'))
    .find((btn) => {
      try { return (JSON.parse(btn.dataset.lpArgs || '[]')[0]) === fieldId; } catch (err) { return false; }
    }) || null;
  speakVoiceSample(voice);
}

/**
 * Demo handler for the four personal profile voice pickers. `fieldId` names
 * one of the profile voice selects; when left empty ("follow site") the
 * audition falls back to the voice that would actually play for that scene.
 */
function speakProfileVoiceDemo(fieldId) {
  const id = fieldId || 'profilePreferredVoice';
  const select = $id(id);
  const custom = $id(id + 'Custom');
  let voice = select ? String(select.value || '').trim() : '';
  if (voice === '__custom__') {
    voice = custom ? String(custom.value || '').trim() : '';
  }
  if (!voice) {
    // Empty slot ("follow the chain"): audition whichever voice playback
    // would actually resolve for this slot — mirrors voiceNameForScene and
    // resolveChineseBrowserVoice, using configured TTS ids only so the cloud
    // audition stays valid.
    if (id === 'profilePreferredVoice') {
      voice = userVoiceSettings.defaultVoice || siteVoiceSettings.defaultVoice || '';
    } else if (id === 'profilePreferredChineseVoice') {
      voice = userVoiceSettings.chineseVoice
        || (/^zh/i.test(userVoiceSettings.defaultVoice) ? userVoiceSettings.defaultVoice : '')
        || siteVoiceSettings.chineseVoice
        || (/^zh/i.test(siteVoiceSettings.defaultVoice) ? siteVoiceSettings.defaultVoice : '')
        || '';
    } else {
      const key = id === 'profilePreferredDialogueVoice' ? 'dialogueVoice' : 'readingVoice';
      voice = userVoiceSettings[key] || userVoiceSettings.defaultVoice
        || siteVoiceSettings[key] || siteVoiceSettings.defaultVoice || '';
    }
  }
  voiceDemoButton = Array.from(document.querySelectorAll('[data-lp-click="speakProfileVoiceDemo"]'))
    .find((btn) => {
      try { return (JSON.parse(btn.dataset.lpArgs || '[]')[0] || 'profilePreferredVoice') === id; } catch (err) {
        return id === 'profilePreferredVoice';
      }
    }) || null;
  speakVoiceSample(voice);
}

/**
 * Resolves whether a tab is reachable for the current visitor. The admin
 * workspace falls back to the overview for non-administrators.
 */
function resolveTabAccess(name) {
  if (name === 'login') return { tab: 'login', denied: false };
  const tab = TAB_ORDER.includes(name) ? name : 'overview';
  if (tab === 'admin' && !isAdmin()) return { tab: 'overview', denied: true };
  return { tab, denied: false };
}

/** Applies the visual state (panels, nav highlight, route attribute, title). */
function applyTabView(name) {
  document.body.dataset.tab = name;
  document.documentElement.dataset.route = name;
  document.title = titleForTab(name);
  document.querySelectorAll('.brand[data-home]').forEach((home) => {
    if (name === 'overview') home.setAttribute('aria-current', 'page'); else home.removeAttribute('aria-current');
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    const on = p.id === 'tab-' + name;
    p.classList.toggle('active', on);
    // `is-route` mirrors the server-rendered first paint marker so the visible
    // panel never depends on a hard-coded route list in the stylesheet.
    p.classList.toggle('is-route', on);
  });
  document.querySelectorAll('.nav-tab, .bottom-tab').forEach((b) => {
    const on = b.dataset.tab === name;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  // Personal workspaces live in the account dropdown, not the primary nav strip.
  document.querySelectorAll('.user-menu-item[data-tab]').forEach((item) => {
    const on = item.dataset.tab === name;
    item.classList.toggle('active', on);
    if (on) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  });
  const trigger = $id('navUserPill');
  if (trigger) trigger.classList.toggle('is-route', name === 'profile' || name === 'account');
}

/**
 * Thin aurora progress line shown at the top of the viewport while a workspace
 * switch is settling. Purely decorative and safe when the node is absent.
 */
function pulseRouteProgress() {
  const bar = $id('routeProgress');
  if (!bar) return;
  clearTimeout(bar._lpProgressTimer);
  clearTimeout(bar._lpProgressReset);
  bar.classList.remove('is-active', 'is-done');
  void bar.offsetWidth;
  bar.classList.add('is-active');
  bar._lpProgressTimer = setTimeout(() => {
    bar.classList.add('is-done');
    bar._lpProgressReset = setTimeout(() => bar.classList.remove('is-active', 'is-done'), 460);
  }, 340);
}

/**
 * Activates a workspace tab and keeps the browser URL in sync.
 *
 * @param {string} name                         Tab id from TAB_ORDER.
 * @param {Element} [btnEl]                     Kept for inline callers.
 * @param {{ history?: 'push' | 'replace' | 'none', scroll?: boolean, notify?: boolean, search?: string }} [options]
 */
function switchTab(name, btnEl, options = {}) {
  const access = resolveTabAccess(name);
  const tab = access.tab;
  const historyMode = options.history || 'push';
  if (access.denied && options.notify !== false) {
    toast('需要管理员权限才能访问管理后台', 'warn');
  }
  // The archive is member-only: guests are sent to the standalone sign-in
  // page and returned to /profile once authenticated.
  if (tab === 'profile' && !state.token) {
    switchTab('login', null, {
      history: historyMode === 'none' ? 'replace' : historyMode,
      scroll: options.scroll,
      search: '?next=' + encodeURIComponent('/profile'),
    });
    return;
  }
  // Signed-in members never see the sign-in page: continue to the next target.
  if (tab === 'login' && state.token) {
    const nextRaw = options.search !== undefined
      ? readAuthNextFromSearch(options.search)
      : readAuthQuery().next;
    const target = authNextTarget(nextRaw);
    switchTab(target.tab, null, {
      history: historyMode === 'none' ? 'replace' : historyMode,
      scroll: options.scroll,
      search: target.search,
    });
    return;
  }
  if (historyMode !== 'none') {
    const path = routePathForTab(tab);
    const hasExplicitSearch = options.search !== undefined;
    const targetSearch = hasExplicitSearch
      ? (options.search || '')
      : (window.location.pathname === path ? window.location.search : '');
    if (window.location.pathname !== path || targetSearch !== window.location.search) {
      const url = path + targetSearch;
      if (historyMode === 'replace') window.history.replaceState({ tab }, '', url);
      else window.history.pushState({ tab }, '', url);
    }
  }
  const previousTab = document.body.dataset.tab || '';
  applyTabView(tab);
  pulseRouteProgress();
  if (typeof closeUserMenu === 'function') closeUserMenu(false);
  // Every workspace is its own page: land at the top so content is never off-screen.
  if (options.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
  if (tab !== 'dictation' && state.isSpeaking) stopSpeak();
  // Leaving the story workspace stops in-reader narration so audio never leaks
  // into other workspaces.
  if (tab !== 'stories' && typeof stopStorySpeech === 'function') stopStorySpeech();
  // Leaving the scene trainer releases its microphone and narration as well.
  if (tab !== 'scenes' && typeof stopScenePlayback === 'function') stopScenePlayback();
  if (tab === 'overview') loadOverview();
  if (tab === 'daily' && typeof loadDailyPractice === 'function') loadDailyPractice();
  if (tab === 'vocabulary' && !$id('vocabList').dataset.loaded) {
    $id('vocabList').dataset.loaded = '1';
    loadVocabulary();
  }
  if (tab === 'wordlists' && typeof loadWordListCatalog === 'function') loadWordListCatalog();
  if (tab === 'wordsprint' && typeof loadWordSprint === 'function') loadWordSprint(false);
  if (tab === 'wordbook' && typeof loadWordbookWorkspace === 'function') loadWordbookWorkspace();
  if (tab === 'profile' && typeof renderStudyPlanCard === 'function') renderStudyPlanCard();
  if (tab === 'curriculum' && typeof loadStoryLessonOptions === 'function') loadStoryLessonOptions();
  if (tab === 'stories' && !$id('storyGrid').dataset.loaded) {
    $id('storyGrid').dataset.loaded = '1';
    loadStories();
  }
  if (tab === 'scenes' && typeof loadScenesSection === 'function') loadScenesSection();
  if (tab === 'account') loadAccount();
  if (tab === 'profile') loadProfilePage();
  if (tab === 'download' && typeof loadDownloadPage === 'function') loadDownloadPage();
  if (tab === 'help' && typeof loadHelpPage === 'function') loadHelpPage();
  if (tab === 'about' && typeof loadAboutPage === 'function') loadAboutPage();
  if (tab === 'donate' && typeof loadDonatePage === 'function') loadDonatePage();
  if (tab === 'admin') loadAdminConsole();
  if (tab === 'login') enterAuthPage({ fresh: previousTab !== 'login' });
}

/**
 * Inline handler for navigation links (`<a href="/daily">`). Plain left
 * clicks navigate inside the SPA; modified clicks keep the browser's
 * "open in new tab / window" behaviour.
 */
function handleTabLink(event, name) {
  if (!event || event.defaultPrevented) return true;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return true;
  event.preventDefault();
  switchTab(name, event.currentTarget);
  return false;
}

/** Handles browser Back / Forward between workspace routes. */
function handleRoutePopState() {
  const requestedTab = tabFromPathname(window.location.pathname);
  const access = resolveTabAccess(requestedTab);
  switchTab(requestedTab, null, {
    history: access.denied ? 'replace' : 'none',
    scroll: true,
    notify: access.denied,
  });
}

function switchTabByName(name) {
  const btn = document.querySelector('.nav-tab[data-tab="' + name + '"], .bottom-tab[data-tab="' + name + '"], .user-menu-item[data-tab="' + name + '"]');
  switchTab(name, btn || undefined);
}
const activeTab = () => {
  const panel = document.querySelector('.tab-panel.active');
  return panel ? panel.id.replace('tab-', '') : tabFromPathname(window.location.pathname);
};

/* ---------- API layer ---------- */
async function api(path, { method = 'GET', body = null, timeoutMs = 15000, signal = null } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = function () { controller.abort(); };
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
  try {
    const res = await fetch(path, {
      method,
      headers,
      body: body === null ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    // Auth endpoints return their own 401/403/429 errors (wrong password,
    // disabled account, rate limit); only authenticated workspace calls should
    // clear the stored session and prompt for a fresh sign-in.
    const isAuthEndpoint = path === '/api/auth/login' || path === '/api/auth/register';
    if (res.status === 401 && !isAuthEndpoint) { handleInvalidToken(); throw new Error('登录令牌已失效，请重新登录'); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ('请求失败 (HTTP ' + res.status + ')'));
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      if (signal && signal.aborted) {
        const aborted = new Error('请求已取消');
        aborted.isAborted = true;
        throw aborted;
      }
      throw new Error('请求超时，请检查网络后重试');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
}

/**
 * Uploads a non-assessment learning behaviour event (story reading completed,
 * vocabulary drill answered …). Failures are logged but never interrupt the
 * learning flow; duplicate clientEventIds are de-duplicated server-side.
 */
function logLearningEvent(kind, payload = {}) {
  if (!state.token) return Promise.resolve({ accepted: 0 });
  const event = {
    clientEventId: 'web_evt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10),
    kind: String(kind || ''),
    contentId: String(payload.contentId || '').slice(0, 160),
    title: String(payload.title || '').slice(0, 255),
    detail: String(payload.detail || '').slice(0, 512),
    score: payload.score === undefined ? null : payload.score,
    localDate: todayKey(),
  };
  return api('/api/learning/events', {
    method: 'POST',
    body: { events: [event] },
    timeoutMs: 8000,
  })
    .then((data) => {
      if (data && data.accepted > 0 &&
        document.getElementById('tab-account')?.classList.contains('active') &&
        typeof refreshAccountRecords === 'function') {
        refreshAccountRecords({ focus: false });
      }
      return data || { accepted: 0 };
    })
    .catch((err) => {
      console.warn('记录学习事件失败:', kind, err && err.message ? err.message : err);
      return { accepted: 0 };
    });
}

/* ---------- Curriculum ---------- */
async function loadLessons() {
  const list = $id('lessonList');
  try {
    const data = await api('/api/lessons');
    state.lessons = Array.isArray(data.lessons) ? data.lessons : [];
    applyGuestOverlay();
    if (Array.isArray(data.levels) && data.levels.length) state.levelGuide = data.levels;
    if (state.currentIdx >= state.lessons.length) state.currentIdx = 0;
    if (state.lastLessonId) {
      const idx = state.lessons.findIndex((l) => l.id === state.lastLessonId);
      if (idx >= 0) state.currentIdx = idx;
    }
    populateCategories();
    renderPathHero();
    renderLessonList();
    renderActiveLesson();
    renderContinueCard();
  } catch (err) {
    list.innerHTML = '<div class="empty-state">课程库加载失败：' + esc(err.message) + '</div>';
  }
}

function guideFor(level) {
  const list = state.levelGuide.length ? state.levelGuide : DEFAULT_LEVEL_GUIDE;
  return list.find((g) => g.level === level) ||
    DEFAULT_LEVEL_GUIDE.find((g) => g.level === level) ||
    { level, name: level, tagline: '', criteria: [] };
}

function pathCurrentLevel() {
  const el = $id('heroCefr');
  const raw = el ? el.textContent.trim() : '';
  return CEFR_ORDER.includes(raw) ? raw : '';
}

function renderPathHero() {
  const levelEl = $id('pathNowLevel');
  if (!levelEl) return;
  const list = state.levelGuide.length ? state.levelGuide : DEFAULT_LEVEL_GUIDE;
  const current = pathCurrentLevel();
  if (!current) {
    levelEl.textContent = '—';
    $id('pathNowNote').textContent = '登录后按训练表现评定';
  } else {
    levelEl.textContent = current;
    const curIdx = CEFR_ORDER.indexOf(current);
    const next = list.find((g) => CEFR_ORDER.indexOf(g.level) > curIdx);
    $id('pathNowNote').textContent = next
      ? '已同步云端画像 · 下一阶 ' + next.level + ' ' + next.name
      : '已同步云端画像 · 当前为最高阶';
  }
  renderLevelRail();
  renderGradeBasis();
}

function renderGradeBasis() {
  const box = $id('gradeBasisBox');
  if (!box) return;
  const list = state.levelGuide.length ? state.levelGuide : DEFAULT_LEVEL_GUIDE;
  box.innerHTML =
    '<div class="basis-levels">' + list.map((g) =>
      '<div class="basis-row"><span class="badge diff-' + esc(g.level) + '">' + esc(g.level) + '</span>' +
        '<div><strong>' + esc(g.name) + '</strong><span>' + esc((g.criteria || []).join(' · ')) + '</span></div></div>'
    ).join('') + '</div>' +
    '<ul class="basis-methods">' + GRADE_METHODS.map((m) =>
      '<li><b>' + esc(m.title) + '</b>' + esc(m.text) + '</li>'
    ).join('') + '</ul>';
}

function masteredLessonIds() {
  const prog = state.progress;
  return new Set(prog && Array.isArray(prog.completedSentenceIds) ? prog.completedSentenceIds : []);
}

function renderLevelRail() {
  const rail = $id('levelRail');
  if (!rail) return;
  const list = state.levelGuide.length ? state.levelGuide : DEFAULT_LEVEL_GUIDE;
  const current = pathCurrentLevel();
  const currentIdx = CEFR_ORDER.indexOf(current);
  const counts = {};
  CEFR_ORDER.forEach((l) => { counts[l] = 0; });
  for (const l of state.lessons) {
    if (counts[l.difficulty] !== undefined) counts[l.difficulty] += 1;
  }
  const mastered = masteredLessonIds();
  const diff = state.filter.diff;
  rail.innerHTML = list.map((g) => {
    const level = g.level;
    const idx = CEFR_ORDER.indexOf(level);
    const total = counts[level] || 0;
    const done = state.lessons.filter((l) => l.difficulty === level && mastered.has(l.id)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const isActive = diff === level;
    const isCurrent = current === level;
    const tag = isCurrent
      ? '<span class="ls-tag is-now">当前</span>'
      : (current && idx < currentIdx
        ? '<span class="ls-tag is-passed">已达成</span>'
        : (current && idx > currentIdx ? '<span class="ls-tag">挑战</span>' : ''));
    const progress = state.token
      ? '<span class="ls-progress" aria-label="已掌握 ' + done + ' / ' + total + ' 句"><i style="width:' + pct + '%"></i></span>' +
        '<span class="ls-mastery">已掌握 ' + done + ' / ' + total + ' 句</span>'
      : '';
    return '<button class="level-step' + (isActive ? ' is-active' : '') + (isCurrent ? ' is-current' : '') +
      '" role="tab" aria-selected="' + isActive + '" data-level="' + esc(level) + '" data-lp-click="toggleLevelFilter" data-lp-args="' + lpJsonArgs([level]) + '">' +
      '<span class="ls-top"><span class="ls-code">' + esc(level) + '</span>' + tag + '</span>' +
      '<span class="ls-name">' + esc(g.name) + '</span>' +
      '<span class="ls-tagline">' + esc(g.tagline || '') + '</span>' +
      progress +
      '<span class="ls-foot"><span>' + total + ' 句课程</span><span class="ls-go">' + (isActive ? '已筛选 ' + lpIcon('check', 12) : '筛选 ' + lpIcon('arrowRight', 12)) + '</span></span>' +
    '</button>';
  }).join('');
  const note = $id('levelRailNote');
  if (note) {
    note.textContent = diff
      ? '当前只看 ' + diff + ' · ' + (guideFor(diff).name || '') + '；再次点击该等级或「清除筛选」恢复全部。'
      : '点击等级可筛选下方课程；再次点击恢复全部。';
  }
}

function toggleLevelFilter(level) {
  filterLessons(state.filter.diff === level ? '' : level);
}

function setLessonTrack(track) {
  state.filter.track = track;
  document.querySelectorAll('#trackSeg button').forEach((b) =>
    b.classList.toggle('active', b.dataset.track === track));
  renderLessonList();
}

function visibleLessons() {
  const { diff, track, q, cat } = state.filter;
  const needle = q.trim().toLowerCase();
  return state.lessons
    .filter((l) => {
      if (diff && l.difficulty !== diff) return false;
      if (track && l.track !== track) return false;
      if (cat && l.category !== cat) return false;
      if (needle && !(l.text + ' ' + l.translation + ' ' + l.category).toLowerCase().includes(needle)) return false;
      return true;
    })
    // Path order: A2 -> B1 -> B2 -> C1; sort() is stable, so authored order
    // inside the same band is preserved.
    .sort((a, b) => CEFR_ORDER.indexOf(a.difficulty) - CEFR_ORDER.indexOf(b.difficulty));
}

function populateCategories() {
  const sel = $id('catSelect');
  const current = sel.value;
  const cats = [...new Set(state.lessons.map((l) => l.category).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">全部分类</option>' + cats.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('');
  if (cats.includes(current)) sel.value = current;
}

let searchTimer = 0;
function debounceSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.filter.q = $id('lessonSearch').value; renderLessonList(); }, 160);
}

function filterLessons(diff) {
  state.filter.diff = diff;
  renderLessonList();
}

function resetLessonFilters() {
  state.filter = { diff: '', q: '', cat: '' };
  const search = $id('lessonSearch');
  const cat = $id('catSelect');
  if (search) search.value = '';
  if (cat) cat.value = '';
  renderLessonList();
}

function lessonStatusInfo(lesson) {
  const prog = state.progress || {};
  const masteredIds = Array.isArray(prog.completedSentenceIds) ? prog.completedSentenceIds : [];
  const reviewIds = Array.isArray(prog.reviewSentenceIds) ? prog.reviewSentenceIds : [];
  const mine = (state.history || []).filter((a) => a && a.sentenceId === lesson.id);
  const bestMode = (mode) => mine
    .filter((a) => a.mode === mode)
    .reduce((max, a) => Math.max(max, Math.round(Number(a.overallScore) || 0)), 0);
  const dic = bestMode('dictation');
  const spk = bestMode('pronunciation');
  const parts = [];
  if (dic) parts.push('听写 ' + dic);
  if (spk) parts.push('口语 ' + spk);
  const detail = parts.join(' · ');
  if (masteredIds.includes(lesson.id)) return { cls: 'is-mastered', label: '已掌握', detail };
  if (reviewIds.includes(lesson.id)) return { cls: 'is-review', label: '待复习', detail };
  if (parts.length) return { cls: 'is-doing', label: '练习中', detail };
  const best = Math.round(Number((prog.bestScoresBySentence || {})[lesson.id]) || 0);
  if (best > 0) return { cls: 'is-doing', label: '练习中', detail: '最佳 ' + best };
  return { cls: 'is-new', label: '未开始', detail: '' };
}

function renderLessonList() {
  const list = $id('lessonList');
  const end = $id('lessonListEnd');
  const items = visibleLessons();
  const filterSig = [
    state.filter.diff || '',
    state.filter.track || '',
    state.filter.q || '',
    state.filter.cat || '',
  ].join('\u0001');
  if (filterSig !== lessonFilterSig) {
    lessonFilterSig = filterSig;
    lessonVisibleCount = LESSON_INITIAL_VISIBLE;
  }
  const filtered = Boolean(state.filter.diff || state.filter.track || state.filter.q.trim() || state.filter.cat);
  $id('lessonCount').textContent = state.lessons.length
    ? (filtered
      ? '筛选结果 ' + items.length + ' / ' + state.lessons.length + ' 句'
      : '共 ' + state.lessons.length + ' 句 · 按等级从 A2 到 C1 递进')
    : '';
  const clearBtn = $id('clearFilterBtn');
  if (clearBtn) clearBtn.hidden = !filtered;
  renderLevelRail();
  if (items.length === 0) {
    list.innerHTML = '<div class="empty-state">' +
      (state.lessons.length
        ? '没有匹配的课程，试试调整等级、分类或搜索词。'
        : '课程库为空，可以在右侧添加自定义练习句。') +
      '</div>';
    if (end) end.innerHTML = '';
    return;
  }
  const shown = items.slice(0, Math.min(lessonVisibleCount, items.length));
  const remaining = items.length - shown.length;
  list.innerHTML = shown.map((l, pos) => {
    const idx = state.lessons.indexOf(l);
    const selected = idx === state.currentIdx;
    const status = lessonStatusInfo(l);
    const isCustom = l.id.startsWith('custom_') || l.id.startsWith('guest_');
    const cueCount = (l.cues || []).length;
    return '<article class="lesson-card' + (selected ? ' selected' : '') + ' ' + status.cls + '" data-idx="' + idx + '">' +
      '<div class="lesson-index" aria-hidden="true">' + String(pos + 1).padStart(2, '0') + '</div>' +
      '<div class="lesson-body">' +
        '<div class="lesson-top">' +
          '<div class="lesson-tags">' +
            '<span class="badge diff-' + esc(l.difficulty) + '">' + esc(l.difficulty) + '</span>' +
            '<span class="cat">' + esc(l.category) + '</span>' +
            '<span class="lesson-src">' + (isCustom ? '自定义' : '内置') + '</span>' +
          '</div>' +
          '<span class="lesson-status ' + status.cls + '">' + esc(status.label) +
            (status.detail ? ' · ' + esc(status.detail) : '') + '</span>' +
        '</div>' +
        '<div class="lesson-text">' + esc(l.text) + '</div>' +
        '<div class="lesson-trans">' + esc(l.translation) + '</div>' +
        '<div class="lesson-foot">' +
          '<span class="lesson-cues">' + (cueCount ? cueCount + ' 个语音点' : '暂无语音点') +
            (selected ? ' · <b>当前句子</b>' : '') + '</span>' +
          '<div class="lesson-actions">' +
            '<button class="btn-outline btn-sm" data-lp-click="openLesson" data-lp-args="' + lpJsonArgs([idx, 'dictation']) + '">1. 精听听写</button>' +
            '<button class="btn-primary btn-sm" data-lp-click="openLesson" data-lp-args="' + lpJsonArgs([idx, 'speaking']) + '">2. 口音评测</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }).join('');
  if (end) {
    if (remaining > 0) {
      end.innerHTML = '<div class="lesson-end-info">' +
          '<span>已展示 ' + shown.length + ' / ' + items.length + ' 句</span>' +
          '<span class="muted">按等级从 A2 到 C1 递进，继续展开查看后续课程</span>' +
        '</div>' +
        '<button type="button" class="btn-outline btn-sm lesson-more-btn" id="lessonMoreBtn" ' +
          'data-lp-click="showMoreLessons" aria-controls="lessonList">继续展开（还有 ' + remaining + ' 句）' +
          lpIcon('chevronDown', 14) + '</button>';
    } else {
      end.innerHTML = '<span>已显示全部 ' + items.length + ' 句' + (filtered ? '（已按条件筛选）' : '') + '</span>' +
        (filtered
          ? '<button class="btn-ghost btn-sm" data-lp-click="resetLessonFilters">查看全部课程</button>'
          : '<span class="lesson-end-actions">' +
              '<span class="muted">可从右侧添加自定义练习句继续扩展</span>' +
              (lessonVisibleCount > LESSON_INITIAL_VISIBLE
                ? '<button type="button" class="btn-ghost btn-sm" id="lessonCollapseBtn" data-lp-click="collapseLessonList">收起列表</button>'
                : '') +
            '</span>');
    }
  }
}

function showMoreLessons() {
  const total = visibleLessons().length;
  if (lessonVisibleCount >= total) return;
  lessonVisibleCount = Math.min(total, lessonVisibleCount + LESSON_EXPAND_STEP);
  renderLessonList();
  const next = $id('lessonMoreBtn') || $id('lessonCollapseBtn');
  if (next) next.focus({ preventScroll: true });
}

function collapseLessonList() {
  lessonVisibleCount = LESSON_INITIAL_VISIBLE;
  renderLessonList();
  const more = $id('lessonMoreBtn');
  if (more) more.focus({ preventScroll: true });
}

function openLesson(idx, tab) {
  if (idx < 0 || idx >= state.lessons.length) return;
  state.currentIdx = idx;
  state.showOrig = false;
  state.typingStart = 0;
  localStorage.setItem('lp_last_lesson', state.lessons[idx].id);
  $id('dicInput').value = '';
  $id('dicResult').innerHTML = '';
  $id('dicHint').textContent = '';
  $id('dicLive').innerHTML = '';
  $id('spkInput').value = '';
  updateDicStats();
  renderLessonList();
  renderActiveLesson();
  if (tab) switchTabByName(tab);
}

function nextLesson() {
  const items = visibleLessons();
  const pool = items.length ? items : state.lessons;
  if (pool.length === 0) return;
  const pos = pool.findIndex((l) => state.lessons.indexOf(l) === state.currentIdx);
  const next = pool[(pos + 1 + pool.length) % pool.length];
  openLesson(state.lessons.indexOf(next), activeTab() === 'speaking' ? 'speaking' : 'dictation');
}

function prevLesson() {
  const items = visibleLessons();
  const pool = items.length ? items : state.lessons;
  if (pool.length === 0) return;
  const pos = pool.findIndex((l) => state.lessons.indexOf(l) === state.currentIdx);
  const prev = pool[(pos - 1 + pool.length) % pool.length];
  openLesson(state.lessons.indexOf(prev), activeTab() === 'speaking' ? 'speaking' : 'dictation');
}

function renderContinueCard() {
  const l = state.lessons[state.currentIdx];
  if (!l) return;
  $id('continueText').textContent = l.text;
  $id('continueMeta').textContent = l.difficulty + ' · ' + l.category + ' · ' + l.translation;
}
function resumeLesson() {
  switchTabByName('dictation');
  setTimeout(() => toggleSpeak(), 350);
}

/** Primary hero CTA: start a dictation session with the current (or first)
 *  lesson so a brand-new visitor reaches the listening lab in one click. */
function startHeroPractice() {
  if (!state.lessons.length) {
    switchTabByName('daily');
    return;
  }
  const idx = Number.isInteger(state.currentIdx) && state.currentIdx >= 0 && state.currentIdx < state.lessons.length
    ? state.currentIdx
    : 0;
  openLesson(idx, 'dictation');
}

/* ---------- Friend links (site-wide, admin-managed) ---------- */
let friendLinksCache = null;
let friendLinksLoading = false;

/** Fetches the public friend links once and paints both mount points.
 *  Failures degrade to an empty list: the sidebar boxes simply stay hidden. */
async function loadFriendLinks() {
  if (friendLinksLoading) return;
  friendLinksLoading = true;
  try {
    const data = await api('/api/friend-links');
    friendLinksCache = Array.isArray(data.items) ? data.items : [];
  } catch (err) {
    console.warn('友情链接加载失败:', err && err.message ? err.message : err);
    friendLinksCache = [];
  } finally {
    friendLinksLoading = false;
  }
  renderFriendLinks();
}

function friendLinkItemHtml(link) {
  const description = String(link.description || '').trim();
  return '<a class="friend-link" href="' + esc(link.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(description || link.name) + '">' +
    '<span class="friend-link-name">' + esc(link.name) + '</span>' +
    (description ? '<span class="friend-link-desc">' + esc(description) + '</span>' : '') +
  '</a>';
}

/** Paints the hero and curriculum-page sidebar mount points. */
function renderFriendLinks() {
  const links = Array.isArray(friendLinksCache) ? friendLinksCache : [];
  const html = links.map(friendLinkItemHtml).join('');
  const hasLinks = links.length > 0;
  const heroBox = $id('heroFriendLinks');
  if (heroBox) heroBox.hidden = !hasLinks;
  const heroList = $id('heroFriendLinkList');
  if (heroList) heroList.innerHTML = html;
  const pathBox = $id('pathFriendLinks');
  if (pathBox) pathBox.hidden = !hasLinks;
  const pathList = $id('pathFriendLinkList');
  if (pathList) pathList.innerHTML = html;
  syncHeroRightVisibility();
}

/** The hero right column shows member stats for signed-in users, and stays
 *  visible for signed-out visitors when friend links exist so the two-column
 *  hero never renders an empty right half (member numbers stay hidden then). */
function syncHeroRightVisibility() {
  const stats = $id('heroStats');
  if (!stats) return;
  const hasLinks = Array.isArray(friendLinksCache) && friendLinksCache.length > 0;
  const loggedIn = Boolean(state.token);
  stats.hidden = !loggedIn && !hasLinks;
  const numbers = stats.querySelector('.hero-stats');
  if (numbers) numbers.hidden = !loggedIn;
}

/** Keeps the hero in sync with the auth state: guests get a focused
 *  single-column value proposition + CTAs; members also see their live stats
 *  and the resume ticket (two-column layout via `.hero.is-member`). Guests
 *  keep the two-column layout when friend links occupy the right column. */
function syncHeroMode() {
  const loggedIn = Boolean(state.token);
  const hero = document.querySelector('.hero');
  if (hero) {
    const hasLinks = Array.isArray(friendLinksCache) && friendLinksCache.length > 0;
    hero.classList.toggle('is-member', loggedIn || hasLinks);
  }
  syncHeroRightVisibility();
  const card = $id('continueCard');
  if (card) card.hidden = !loggedIn;
}

async function addCustomLesson() {
  const text = $id('customText').value.trim();
  const translation = $id('customTrans').value.trim();
  const difficulty = $id('customDiff').value;
  const category = $id('customCat').value.trim() || '自定义练习';
  const btn = $id('addLessonBtn');
  if (text.length < 3) { setStatus('请输入至少 3 个字符的英文句子', true, 'customLessonStatus'); return; }
  setLoading(btn, true);
  try {
    if (!state.token) {
      const entry = {
        id: guestLessonId(text, difficulty, category),
        text,
        translation: translation || '自定义练习句',
        ipa: '',
        difficulty,
        category,
        cues: [],
      };
      addGuestLessonEntry(entry);
      applyGuestOverlay();
      openLesson(state.lessons.length - 1, 'dictation');
      setStatus('已保存到本地，登录后自动同步到云端', false, 'customLessonStatus');
    } else {
      await api('/api/lessons', {
        method: 'POST',
        body: { text, translation, difficulty, category, clientId: customLessonClientId(text, difficulty, category) },
      });
      $id('customText').value = '';
      $id('customTrans').value = '';
      setStatus('已保存到云端个人句库！', false, 'customLessonStatus');
      toast('自定义句子已同步到云端', 'ok');
      await loadLessons();
      openLesson(state.lessons.length - 1, 'dictation');
    }
  } catch (err) {
    setStatus(err.message, true, 'customLessonStatus');
  } finally {
    setLoading(btn, false);
  }
}

/* ---------- Personal sentence idempotency & guest lesson store ----------
   Deterministic content-hash ids make sentence imports idempotent everywhere:
   a batch retry, a login-time migration or a second device re-importing the
   same sentence all reuse one `custom_<hash>` id instead of piling up
   `custom_<random>` rows. Guest (signed-out) imports persist to localStorage
   so they survive a page refresh, and migrate to the cloud on sign-in. */

const GUEST_LESSONS_STORAGE_KEY = 'lp_guest_lessons_v1';
const GUEST_LESSONS_MAX = 200;

function fnv1a32(input, seed) {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * Stable 16-hex-char content fingerprint. Translation is deliberately
 * excluded: the server already defaults it (`自定义练习句`), and the guest
 * path stores a display translation while the signed-in path posts an empty
 * one — the same sentence must map to the same id on both routes.
 */
function customLessonHash(text, difficulty, category) {
  const basis = [String(text || ''), String(difficulty || ''), String(category || '')].join('\u0001');
  return fnv1a32(basis, 0x811c9dc5) + fnv1a32(basis, 0x9747b28c);
}

function customLessonClientId(text, difficulty, category) {
  return 'custom_' + customLessonHash(text, difficulty, category);
}

function guestLessonId(text, difficulty, category) {
  return 'guest_' + customLessonHash(text, difficulty, category);
}

/**
 * Pure guest-store reader: validates shape, caps the entry count, and never
 * throws (a corrupted or quota-exceeded store degrades to an empty list).
 * [storage] is injected so tests can run without a real localStorage.
 */
function readGuestLessonStore(storage, key, maxEntries) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string' && typeof entry.text === 'string' && entry.text.length >= 3)
      .slice(0, maxEntries);
  } catch (err) {
    console.warn('[lessons] guest lesson store unreadable:', err && err.message ? err.message : err);
    return [];
  }
}

/** Pure guest-store writer with the same cap; quota failures are non-fatal. */
function writeGuestLessonStore(entries, storage, key, maxEntries) {
  try {
    storage.setItem(key, JSON.stringify(entries.slice(0, maxEntries)));
  } catch (err) {
    console.warn('[lessons] guest lesson store write failed:', err && err.message ? err.message : err);
  }
}

/**
 * Merges guest entries under the server-owned lesson list. Server entries
 * win on id collision (a guest sentence that already migrated is served from
 * the cloud), so the result never contains duplicates.
 */
function mergeGuestLessons(serverLessons, guestEntries) {
  const seen = new Set(serverLessons.map((lesson) => String(lesson.id || '')));
  const merged = serverLessons.slice();
  for (const entry of guestEntries) {
    if (seen.has(entry.id)) continue;
    merged.push(entry);
    seen.add(entry.id);
  }
  return merged;
}

function loadGuestLessons() {
  return readGuestLessonStore(localStorage, GUEST_LESSONS_STORAGE_KEY, GUEST_LESSONS_MAX);
}

function saveGuestLessons(entries) {
  writeGuestLessonStore(entries, localStorage, GUEST_LESSONS_STORAGE_KEY, GUEST_LESSONS_MAX);
}

/** Adds (or replaces, by id) one guest entry and persists the store. */
function addGuestLessonEntry(entry) {
  guestLessons = guestLessons.filter((existing) => existing.id !== entry.id);
  guestLessons.push(entry);
  saveGuestLessons(guestLessons);
}

/** Re-attaches the persisted guest lessons under the freshly loaded server list. */
function applyGuestOverlay() {
  const serverOwned = state.lessons.filter((lesson) => !String(lesson.id || '').startsWith('guest_'));
  state.lessons = mergeGuestLessons(serverOwned, guestLessons);
}

let guestLessons = loadGuestLessons();

/**
 * Uploads persisted guest lessons to the personal library after sign-in.
 * Deterministic clientIds make the migration idempotent (a retried login
 * cannot duplicate rows); entries that fail stay local for the next attempt.
 */
async function migrateGuestLessonsToCloud() {
  if (!state.token || !guestLessons.length) return;
  const remaining = [];
  let migrated = 0;
  for (const entry of guestLessons) {
    try {
      await api('/api/lessons', {
        method: 'POST',
        body: {
          text: entry.text,
          translation: entry.translation,
          difficulty: entry.difficulty,
          category: entry.category,
          clientId: customLessonClientId(entry.text, entry.difficulty, entry.category),
        },
      });
      migrated += 1;
    } catch (err) {
      console.warn('[lessons] guest lesson migration failed:', entry.id, err && err.message ? err.message : err);
      remaining.push(entry);
    }
  }
  guestLessons = remaining;
  saveGuestLessons(guestLessons);
  if (migrated > 0) toast('已把 ' + migrated + ' 句游客练习同步到云端', 'ok');
  if (remaining.length > 0) toast(remaining.length + ' 句练习暂未同步，已保留本地', 'warn');
}

/**
 * Splits a pasted English paragraph into clean sentence drills (inspired by
 * DictaLearn) and imports up to 20 sentences into the active curriculum.
 */
function splitEnglishSentences(raw) {
  return String(raw || '')
    .replace(/\r?\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3 && /[a-zA-Z]/.test(s))
    .slice(0, 20);
}

async function importBatchLessons() {
  const raw = ($id('batchText')?.value || '').trim();
  const sentences = splitEnglishSentences(raw);
  const difficulty = $id('batchDiff')?.value || 'B1';
  const category = ($id('batchCat')?.value || '').trim() || '短文切分';
  const btn = $id('batchImportBtn');
  if (!sentences.length) {
    setStatus('请粘贴包含至少 1 句英文的短文', true, 'batchImportStatus');
    return;
  }
  setLoading(btn, true);
  try {
    const startIdx = state.lessons.length;
    if (!state.token) {
      sentences.forEach((text) => {
        addGuestLessonEntry({
          id: guestLessonId(text, difficulty, category),
          text,
          translation: '短文切分练习句',
          ipa: '',
          difficulty,
          category,
          cues: [],
        });
      });
      applyGuestOverlay();
      $id('batchText').value = '';
      renderLessonList();
      openLesson(startIdx, 'dictation');
      setStatus('已切分并导入 ' + sentences.length + ' 句到本地，登录后自动同步到云端', false, 'batchImportStatus');
    } else {
      for (const text of sentences) {
        await api('/api/lessons', {
          method: 'POST',
          body: { text, translation: '', difficulty, category, clientId: customLessonClientId(text, difficulty, category) },
        });
      }
      $id('batchText').value = '';
      setStatus('已切分并同步 ' + sentences.length + ' 句到云端课程库！', false, 'batchImportStatus');
      toast('成功导入 ' + sentences.length + ' 条练习句', 'ok');
      await loadLessons();
      openLesson(Math.min(startIdx, Math.max(0, state.lessons.length - 1)), 'dictation');
    }
  } catch (err) {
    setStatus(err.message, true, 'batchImportStatus');
  } finally {
    setLoading(btn, false);
  }
}

async function uploadAttempt(att) {
  try {
    const data = await api('/api/sync/upload', { method: 'POST', body: { attempts: [att] } });
    if (data.level) { applyLevelView(data.level); fetchLevelAndHistory(); }
  } catch (err) {
    toast('云端同步失败：' + err.message, 'err');
  }
}

/* ---------- Auth & profile ---------- */
const AUTH_PAGE_COPY = {
  login: {
    title: '登录 灵光英语',
    sub: '登录后同步你的 CEFR 档案、训练历史与个人句库。',
    hint: '还没有账号？',
    switchLabel: '立即注册',
  },
  register: {
    title: '创建 灵光英语 账号',
    sub: '注册后即可云端保存学习档案，并与手机端实时同步。',
    hint: '已有账号？',
    switchLabel: '直接登录',
  },
};
let authMode = 'login';

/** Admin-configurable registration rules pushed via /api/site-info. */
const DEFAULT_REGISTRATION_RULES = Object.freeze({
  requireEmail: false,
  minUsernameLength: 2,
  minPasswordLength: 8,
  requireStrongPassword: false,
});
let registrationRules = { ...DEFAULT_REGISTRATION_RULES };

const REGISTRATION_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Registration can be switched off from the admin site policy. */
function isRegistrationOpen() {
  return document.documentElement.dataset.registration !== 'closed';
}

/** Applies the stored rules to the register form (labels, min lengths,
 *  required flags) so validation always mirrors the server contract. */
function applyRegistrationRulesToForm() {
  const emailLabel = document.querySelector('label[for="emailInput"]');
  const emailInput = $id('emailInput');
  const usernameInput = $id('usernameInput');
  const passwordInput = $id('passwordInput');
  const confirmInput = $id('passwordConfirmInput');
  const isRegister = authMode === 'register';
  if (emailLabel) {
    emailLabel.textContent = isRegister && registrationRules.requireEmail
      ? '邮箱（必填）'
      : '邮箱（选填）';
  }
  if (emailInput) emailInput.required = isRegister && registrationRules.requireEmail;
  if (usernameInput) {
    usernameInput.minLength = registrationRules.minUsernameLength;
  }
  if (passwordInput) {
    passwordInput.minLength = registrationRules.minPasswordLength;
  }
  if (confirmInput) {
    confirmInput.minLength = registrationRules.minPasswordLength;
  }
  const passwordLabel = document.querySelector('label[for="passwordInput"]');
  if (passwordLabel && isRegister) {
    const strongHint = registrationRules.requireStrongPassword ? '、需含字母和数字' : '';
    passwordLabel.textContent = `密码（至少 ${registrationRules.minPasswordLength} 位${strongHint}）`;
  }
}

/** Canonical route paths a post-login `next` target may point to. */
function authRoutePaths() {
  return TAB_ORDER.map((tab) => routePathForTab(tab));
}

/**
 * Validates a `next` query value. Only same-origin portal routes are accepted,
 * and the sign-in page itself is never a valid return destination.
 */
function normalizeAuthNext(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || value.charAt(0) !== '/' || value.charAt(1) === '/' || value.includes('\\')) return '';
  if (/[\u0000-\u001F\u007F]/.test(value)) return '';
  let url;
  try {
    url = new URL(value, window.location.origin);
  } catch (err) {
    console.warn('[auth] Ignoring invalid next target:', err);
    return '';
  }
  if (url.origin !== window.location.origin) return '';
  const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
  const canonical = authRoutePaths().find((path) => path === cleanPath);
  if (!canonical || canonical === '/login') return '';
  return canonical + (url.search || '');
}

/** Resolves a `next` value into a workspace tab plus its query string. */
function authNextTarget(rawNext) {
  const next = normalizeAuthNext(rawNext);
  if (!next) return { tab: 'overview', search: '' };
  let url;
  try {
    url = new URL(next, window.location.origin);
  } catch (err) {
    console.warn('[auth] Failed to resolve next target:', err);
    return { tab: 'overview', search: '' };
  }
  return { tab: tabFromPathname(url.pathname), search: url.search || '' };
}

/** Reads the `next` value from an already-formatted query string. */
function readAuthNextFromSearch(search) {
  try {
    return normalizeAuthNext(new URLSearchParams(search || '').get('next'));
  } catch (err) {
    console.warn('[auth] Failed to parse next query:', err);
    return '';
  }
}

/** Reads the mode and return target carried by the current /login URL. */
function readAuthQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    mode: params.get('mode') === 'register' ? 'register' : 'login',
    next: normalizeAuthNext(params.get('next')),
  };
}

/** Builds the canonical `/login` URL for a mode and optional return target. */
function authPageUrl(mode, next) {
  const params = new URLSearchParams();
  if (mode === 'register') params.set('mode', 'register');
  const safeNext = normalizeAuthNext(next);
  if (safeNext) params.set('next', safeNext);
  const qs = params.toString();
  return '/login' + (qs ? '?' + qs : '');
}

/** Keeps the /login URL in sync when the sign-in / registration mode changes. */
function syncAuthUrl(historyMode = 'replace') {
  if (tabFromPathname(window.location.pathname) !== 'login') return;
  const next = readAuthQuery().next;
  const url = authPageUrl(authMode, next);
  if (url === window.location.pathname + window.location.search) return;
  try {
    if (historyMode === 'push') window.history.pushState({ tab: 'login' }, '', url);
    else window.history.replaceState({ tab: 'login' }, '', url);
  } catch (err) {
    console.warn('[auth] Failed to sync sign-in URL:', err);
  }
}

/** Applies mode copy, control visibility and ARIA state to the login page. */
function syncAuthPageMode() {
  const wasRegister = authMode === 'register';
  if (authMode === 'register' && !isRegistrationOpen()) authMode = 'login';
  const isRegister = authMode === 'register';
  const copy = AUTH_PAGE_COPY[authMode] || AUTH_PAGE_COPY.login;
  const setText = (id, text) => { const el = $id(id); if (el) el.textContent = text; };
  const setHidden = (id, hidden) => { const el = $id(id); if (el) el.hidden = hidden; };
  setText('authPageTitle', copy.title);
  setText('authPageSub', copy.sub);
  setText('authSwitchHint', copy.hint);
  setText('authSwitchBtn', copy.switchLabel);
  const registrationOpen = isRegistrationOpen();
  setHidden('authPageTabs', !registrationOpen);
  setHidden('authPageFoot', !registrationOpen);
  setHidden('authConfirmField', !isRegister);
  setHidden('authEmailField', !isRegister);
  applyRegistrationRulesToForm();
  setHidden('loginBtn', isRegister);
  setHidden('registerBtn', !isRegister);
  const loginTab = $id('authTabLogin');
  if (loginTab) loginTab.setAttribute('aria-selected', String(!isRegister));
  const registerTab = $id('authTabRegister');
  if (registerTab) registerTab.setAttribute('aria-selected', String(isRegister));
  const password = $id('passwordInput');
  if (password) password.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
  const panel = $id('tab-login');
  if (panel) panel.dataset.mode = authMode;
  // A late site-policy response may close registration while /login?mode=register
  // is open: drop the stale mode from the URL once we fall back to login.
  if (wasRegister && !isRegister && tabFromPathname(window.location.pathname) === 'login') {
    syncAuthUrl('replace');
  }
}

/** Restores the password inputs and feedback to their neutral state. */
function resetAuthForm() {
  ['usernameInput', 'passwordInput', 'passwordConfirmInput', 'emailInput'].forEach((id) => {
    const input = $id(id);
    if (input) input.value = '';
  });
  const password = $id('passwordInput');
  const eye = $id('authTogglePassword');
  if (password && password.type !== 'password') password.type = 'password';
  if (eye) {
    eye.setAttribute('aria-pressed', 'false');
    eye.setAttribute('aria-label', '显示密码');
  }
  setStatus('', false);
}

/**
 * Navigates to the standalone sign-in page. `next` is a same-origin portal
 * path the visitor should land on after a successful sign-in.
 */
function goToAuthPage(mode = 'login', next = '') {
  const requested = mode === 'register' && isRegistrationOpen() ? 'register' : 'login';
  const search = authPageUrl(requested, next).slice('/login'.length);
  switchTab('login', null, { search });
}

/** Applies the URL mode/next when the login page becomes visible, then focuses. */
function enterAuthPage(options = {}) {
  const query = readAuthQuery();
  const requestedMode = query.mode;
  const nextMode = requestedMode === 'register' && isRegistrationOpen() ? 'register' : 'login';
  const modeChanged = nextMode !== authMode;
  authMode = nextMode;
  if (options.fresh || modeChanged) resetAuthForm();
  syncAuthPageMode();
  if (requestedMode === 'register' && nextMode !== 'register') syncAuthUrl('replace');
  focusAuthUsername();
}

/** Focuses the username field unless a modal (e.g. onboarding) owns focus. */
function focusAuthUsername() {
  const onboarding = $id('onboardingOverlay');
  if (onboarding && !onboarding.hidden) return;
  const input = $id('usernameInput');
  if (!input || !input.getClientRects().length) return;
  try {
    input.focus({ preventScroll: true });
  } catch (err) {
    console.warn('[auth] Failed to focus username field:', err);
  }
}

/** Switches between sign-in and registration on the login page. */
function setAuthMode(mode) {
  const next = mode === 'register' ? 'register' : 'login';
  if (next === 'register' && !isRegistrationOpen()) {
    setStatus('当前站点已关闭新用户注册，请联系管理员', true);
    return;
  }
  if (authMode === next) {
    syncAuthUrl('replace');
    return;
  }
  authMode = next;
  const usernameEl = $id('usernameInput');
  const keptUsername = usernameEl ? usernameEl.value : '';
  resetAuthForm();
  if (usernameEl) usernameEl.value = keptUsername;
  syncAuthPageMode();
  syncAuthUrl('replace');
  focusAuthUsername();
}

/** Footer link: toggles between the sign-in and registration tabs. */
function toggleAuthMode() {
  setAuthMode(authMode === 'register' ? 'login' : 'register');
}

/** Shows or masks the password field inside the dialog. */
function toggleAuthPassword() {
  const input = $id('passwordInput');
  const eye = $id('authTogglePassword');
  if (!input || !eye) return;
  const reveal = input.type === 'password';
  input.type = reveal ? 'text' : 'password';
  eye.setAttribute('aria-pressed', String(reveal));
  eye.setAttribute('aria-label', reveal ? '隐藏密码' : '显示密码');
}

/** The form's primary action routes to the active tab's request. */
function submitAuthForm() {
  if (authMode === 'register') registerAccount();
  else loginAccount();
}

async function loginAccount() { await authRequest('/api/auth/login', 'login'); }
async function registerAccount() { await authRequest('/api/auth/register', 'register'); }

async function authRequest(path, mode = authMode) {
  const isRegister = mode === 'register';
  if (isRegister && !isRegistrationOpen()) {
    setStatus('当前站点已关闭新用户注册，请联系管理员', true);
    return;
  }
  const usernameEl = $id('usernameInput');
  const passwordEl = $id('passwordInput');
  if (!usernameEl || !passwordEl) return;
  const u = usernameEl.value.trim();
  const p = passwordEl.value;
  if (u.length < registrationRules.minUsernameLength) {
    setStatus(`用户名至少 ${registrationRules.minUsernameLength} 位`, true);
    usernameEl.focus();
    return;
  }
  if (p.length < registrationRules.minPasswordLength) {
    setStatus(`密码至少 ${registrationRules.minPasswordLength} 位`, true);
    passwordEl.focus();
    return;
  }
  if (
    isRegister &&
    registrationRules.requireStrongPassword &&
    (!/[A-Za-z]/.test(p) || !/\d/.test(p))
  ) {
    setStatus('密码必须同时包含字母和数字', true);
    passwordEl.focus();
    return;
  }
  if (isRegister) {
    const confirmEl = $id('passwordConfirmInput');
    if (confirmEl && confirmEl.value !== p) {
      setStatus('两次输入的密码不一致', true);
      confirmEl.focus();
      return;
    }
    const emailEl = $id('emailInput');
    const email = emailEl ? emailEl.value.trim() : '';
    if (registrationRules.requireEmail && !email) {
      setStatus('请填写邮箱后再完成注册', true);
      if (emailEl) emailEl.focus();
      return;
    }
    if (email && !REGISTRATION_EMAIL_PATTERN.test(email)) {
      setStatus('邮箱格式不正确', true);
      if (emailEl) emailEl.focus();
      return;
    }
    if (email && email.length > 120) {
      setStatus('邮箱最多 120 个字符', true);
      if (emailEl) emailEl.focus();
      return;
    }
  }
  const loginBtn = $id('loginBtn');
  const registerBtn = $id('registerBtn');
  setLoading(loginBtn, true);
  setLoading(registerBtn, true);
  setStatus(isRegister ? '正在创建账号…' : '正在登录…', false);
  try {
    const payload = { username: u, password: p };
    if (isRegister) {
      const emailEl = $id('emailInput');
      payload.email = emailEl ? emailEl.value.trim() : '';
    }
    const data = await api(path, { method: 'POST', body: payload });
    const returnTarget = authNextTarget(readAuthQuery().next);
    state.token = data.token;
    state.username = data.user.username;
    applyUserVoicePayload(data.user);
    localStorage.setItem('lp_token', state.token);
    localStorage.setItem('lp_username', state.username);
    setRole(data.user.role || 'user');
    toast(isRegister ? '注册成功，已自动登录' : '登录成功', 'ok');
    updateAuthUi();
    if (data.level) applyLevelView(data.level);
    // Guest sentences saved while signed out move into the cloud library now.
    await migrateGuestLessonsToCloud();
    // Same idea for the dictation wordbook: push local, adopt the merged copy.
    if (typeof syncWordbookWithCloud === 'function') {
      syncWordbookWithCloud().catch((err) => {
        console.warn('wordbook sync skipped:', err && err.message ? err.message : err);
      });
    }
    await Promise.all([loadLessons(), fetchLevelAndHistory()]);
    if (typeof renderOverviewBriefing === 'function') renderOverviewBriefing();
    if (typeof loadLeaderboard === 'function') loadLeaderboard();
    // Leave the sign-in page for the requested workspace (or home by default).
    switchTab(returnTarget.tab, null, { history: 'replace', search: returnTarget.search });
  } catch (err) {
    setStatus(err.message || (isRegister ? '注册失败，请稍后重试' : '登录失败，请稍后重试'), true);
  } finally {
    setLoading(loginBtn, false);
    setLoading(registerBtn, false);
  }
}

function logoutAccount(options = {}) {
  const wasOnProfile = tabFromPathname(window.location.pathname) === 'profile';
  const tokenToRevoke = state.token;
  // Revoke the server-side session before dropping the local copy so a stolen
  // token cannot outlive the sign-out. Best-effort: never blocks local logout.
  if (options.revoke !== false && tokenToRevoke) {
    fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + tokenToRevoke },
      keepalive: true,
    }).catch((err) => console.warn('[auth] Failed to revoke session:', err));
  }
  state.token = ''; state.username = ''; state.role = ''; state.history = []; state.progress = null;
  setUserVoiceSettings({ defaultVoice: '', readingVoice: '', dialogueVoice: '', chineseVoice: '' });
  localStorage.removeItem('lp_token');
  localStorage.removeItem('lp_username');
  localStorage.removeItem('lp_role');
  ['heroCefr', 'heroScore'].forEach((id) => { $id(id).textContent = '--'; });
  $id('heroCount').textContent = '0';
  updateAuthUi();
  renderPathHero();
  if (typeof renderOverviewBriefing === 'function') renderOverviewBriefing();
  if (typeof loadLeaderboard === 'function') loadLeaderboard();
  loadLessons();
  // The archive is member-only: signing out there returns to the login page.
  if (options.redirect !== false && wasOnProfile) {
    switchTab('login', null, {
      history: 'replace',
      search: '?next=' + encodeURIComponent('/profile'),
    });
  }
}

function handleInvalidToken() {
  if (!state.token) return;
  const currentTab = tabFromPathname(window.location.pathname);
  const returnPath = currentTab !== 'login' && currentTab !== 'overview'
    ? window.location.pathname + window.location.search
    : '';
  logoutAccount({ redirect: false, revoke: false });
  const search = authPageUrl('login', returnPath).slice('/login'.length);
  switchTab('login', null, { history: 'replace', search });
  setStatus('登录令牌已失效，请重新登录。', true);
}

async function fetchLevelAndHistory() {
  if (!state.token) return;
  const btn = $id('refreshBtn');
  setLoading(btn, true);
  try {
    const [lvlData, histData] = await Promise.all([api('/api/users/me/level'), api('/api/users/me/history')]);
    if (lvlData.level) applyLevelView(lvlData.level);
    if (lvlData.progress) renderCloudProgress(lvlData.progress);
    state.history = Array.isArray(histData.attempts) ? histData.attempts : [];
    renderHistory();
    renderPathHero();
    if (state.lessons.length) renderLessonList();
  } catch (err) {
    toast('加载云端档案失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

function countUp(el, target, decimals = 0) {
  const start = performance.now();
  const dur = 700;
  const step = (now) => {
    const t = clamp((now - start) / dur, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = (target * eased).toFixed(decimals);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/// Renders the cloud-authoritative learning progress ("what has been done").
/// The cloud derives this from the attempt log, so every device shows the
/// exact same numbers.
function renderCloudProgress(progress) {
  state.progress = progress || null;
  const box = $id('cloudProgressBox');
  if (!box) return;
  const mastered = Array.isArray(progress.completedSentenceIds)
    ? progress.completedSentenceIds.length : 0;
  const review = Array.isArray(progress.reviewSentenceIds)
    ? progress.reviewSentenceIds.length : 0;
  const bestCount = Object.keys(progress.bestScoresBySentence || {}).length;
  const quests = Array.isArray(progress.dailyQuests) ? progress.dailyQuests : [];

  const stat = (label, value, accent) =>
    '<div class="metric-box"><div class="m-val"' + (accent ? ' style="color:' + accent + '"' : '') +
    '>' + value + '</div><div class="m-lbl">' + label + '</div></div>';

  box.innerHTML =
    '<div class="small" style="font-weight:800; margin-bottom:6px; display:flex; align-items:center; gap:6px;">' +
      '<span class="dot"></span>云端学习进度（唯一数据源）</div>' +
    '<div class="metrics-grid" style="grid-template-columns:repeat(4,1fr);">' +
      stat('累计 XP', progress.totalXp ?? 0, 'var(--blue)') +
      stat('今日 XP', (progress.todayXp ?? 0) + ' / ' + (progress.dailyGoalXp ?? 0), 'var(--emerald)') +
      stat('连续打卡', (progress.streakDays ?? 0) + ' 天', 'var(--amber)') +
      stat('已掌握句子', mastered, 'var(--indigo)') +
    '</div>' +
    '<div class="metrics-grid" style="grid-template-columns:repeat(4,1fr);">' +
      stat('待复习', review, 'var(--coral)') +
      stat('最佳成绩', bestCount + ' 条') +
      stat('提示卡', progress.hintTokens ?? 0) +
      stat('冻结卡', progress.freezeCards ?? 0) +
    '</div>' +
    (quests.length
      ? '<div class="small" style="font-weight:800; margin:10px 0 4px;">今日任务（云端结算）</div>' +
        quests.map((q) => {
          const done = q.currentCount >= q.targetCount;
          return '<div class="row" style="gap:8px; margin-bottom:4px; font-size:13px;">' +
            '<span class="chip ' + (done ? 'chip-ok' : 'chip-idle') + '">' + (done ? lpIcon('check', 12) : lpIcon('dot', 12)) + '</span>' +
            '<span>' + esc(q.title) + '</span>' +
            '<span class="muted small">' + q.currentCount + '/' + q.targetCount + '</span>' +
            '<span class="small" style="color:var(--amber); font-weight:800;">+' + q.rewardXp + ' XP</span>' +
          '</div>';
        }).join('')
      : '');
  if (typeof renderOverviewBriefing === 'function') renderOverviewBriefing();
}

function applyLevelView(lvl) {
  countUp($id('heroScore'), Number(lvl.calibratedScore || 0), 1);
  countUp($id('heroCount'), Number(lvl.totalAttempts || 0), 0);
  $id('heroCefr').textContent = lvl.cefrLevel || 'A2';
  $id('cefrLevelText').textContent = 'CEFR ' + (lvl.cefrLevel || 'A2');
  const conf = Math.round((lvl.confidence || 0) * 100);
  $id('confidenceText').textContent = '置信度 ' + conf + '% · 共 ' + (lvl.totalAttempts || 0) + ' 次训练';
  $id('mCalibrated').textContent = Number(lvl.calibratedScore || 0).toFixed(1);
  $id('mListening').textContent = Number(lvl.listeningScore || 0).toFixed(1);
  $id('mSpeaking').textContent = Number(lvl.speakingScore || 0).toFixed(1);
  $id('recommendationBox').textContent = lvl.recommendation || '';
  renderProfileRing(Number(lvl.calibratedScore || 0));
  renderCefrLadder(lvl.cefrLevel || 'A2');
  renderPathHero();
  if (typeof renderOverviewBriefing === 'function') renderOverviewBriefing();

  const wp = lvl.weakPhonemes || [];
  $id('weakPhonemesBox').innerHTML = wp.length === 0 ? '' :
    '<div class="small" style="font-weight:800; margin-bottom:6px;">薄弱音素重点</div><div class="diff-wrap" style="margin-top:0;">' +
    wp.map((p, i) => '<span class="chip ' + (i < 2 ? 'chip-bad' : 'chip-warn') + '">' + esc(p) + '</span>').join('') + '</div>';

  const bd = lvl.breakdownByDifficulty || {};
  const keys = Object.keys(bd).sort((a, b) => CEFR_ORDER.indexOf(a) - CEFR_ORDER.indexOf(b));
  $id('diffBreakdownBox').innerHTML = keys.length === 0 ? '' :
    '<div class="small" style="font-weight:800; margin-bottom:6px;">分难度表现</div>' +
    keys.map((k) => barRow(k + ' (' + bd[k].attempts + ' 次)', bd[k].averageScore)).join('');
}

function barRow(label, value, width = 96) {
  const v = Number(value) || 0;
  return '<div class="bar-row"><span class="lbl" style="width:' + width + 'px;">' + esc(label) + '</span>' +
    '<div class="bar-track"><div class="bar-fill" data-w="' + Math.round(v) + '" style="background:' + scoreColor(v) + ';"></div></div>' +
    '<span class="num">' + Math.round(v) + '</span></div>';
}
function animateBars(root) {
  (root || document).querySelectorAll('.bar-fill[data-w]').forEach((el) => {
    requestAnimationFrame(() => { el.style.width = el.dataset.w + '%'; });
  });
}

function renderCefrLadder(level) {
  const idx = Math.max(0, CEFR_ORDER.indexOf(level));
  $id('cefrLadder').innerHTML = CEFR_ORDER.map((l, i) =>
    '<span class="' + (i < idx ? 'done' : i === idx ? 'now' : '') + '">' + l + '</span>').join('');
}

function renderProfileRing(score) {
  const wrap = $id('profileRing');
  const r = 56, c = 2 * Math.PI * r, pct = clamp(score, 0, 100);
  wrap.innerHTML = '<svg width="132" height="132" viewBox="0 0 132 132">' +
    '<circle class="ring-track" cx="66" cy="66" r="' + r + '" fill="none" stroke-width="10"/>' +
    '<circle class="ring-val" cx="66" cy="66" r="' + r + '" fill="none" stroke-width="10" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + c.toFixed(1) + '" data-off="' + (c * (1 - pct / 100)).toFixed(1) + '"/></svg>' +
    '<div class="ring-center"><div><div class="n" style="color:' + scoreColor(score) + '">' + Math.round(score) + '</div><div class="t">校准分</div></div></div>';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const ring = wrap.querySelector('.ring-val');
    ring.style.stroke = scoreColor(score);
    ring.style.strokeDashoffset = ring.dataset.off;
  }));
}

/** Records the signed-in role and persists it for reloads. */
function setRole(role) {
  state.role = role === 'admin' ? 'admin' : (role || 'user');
  try {
    if (state.token) localStorage.setItem('lp_role', state.role);
    else localStorage.removeItem('lp_role');
  } catch (err) {
    console.error('[auth] Failed to persist role:', err);
  }
  syncAdminNav();
}

/** True only for a signed-in administrator. */
function isAdmin() {
  return Boolean(state.token) && state.role === 'admin';
}

/** Shows the admin console tab only to administrators. */
function syncAdminNav() {
  const admin = isAdmin();
  const tab = $id('adminNavTab');
  if (tab) tab.style.display = admin ? '' : 'none';
  const menuEntry = $id('userMenuAdmin');
  if (menuEntry) menuEntry.hidden = !admin;
}

/** Opens the signed-in account dropdown. */
function openUserMenu() {
  const pop = $id('userMenuPop');
  if (!pop || !state.token) return;
  pop.hidden = false;
  const trigger = $id('navUserPill');
  if (trigger) {
    trigger.setAttribute('aria-expanded', 'true');
    trigger.classList.add('is-open');
  }
  const first = pop.querySelector('.user-menu-item:not([hidden])');
  if (first && typeof first.focus === 'function') first.focus();
}

/** Closes the account dropdown and optionally restores focus to its trigger. */
function closeUserMenu(restoreFocus) {
  const pop = $id('userMenuPop');
  if (!pop || pop.hidden) return;
  pop.hidden = true;
  const trigger = $id('navUserPill');
  if (trigger) {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.classList.remove('is-open');
    if (restoreFocus) trigger.focus();
  }
}

/** Trigger handler: guests open the sign-in page, members open the menu. */
function toggleUserMenu(event) {
  if (!state.token) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    const tab = tabFromPathname(window.location.pathname);
    const next = tab !== 'login' && tab !== 'overview'
      ? window.location.pathname + window.location.search
      : '';
    goToAuthPage('login', next);
    return;
  }
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  const pop = $id('userMenuPop');
  if (pop && pop.hidden) openUserMenu(); else closeUserMenu(false);
}

/** Inline handler for account dropdown links; keeps SPA navigation + URL sync. */
function handleUserMenuLink(event, name) {
  closeUserMenu(false);
  return handleTabLink(event, name);
}

/** Signs out from the dropdown and refreshes the current personal workspace. */
function logoutFromMenu() {
  closeUserMenu(false);
  const current = document.body.dataset.tab;
  logoutAccount();
  if (current === 'account' && typeof loadAccount === 'function') loadAccount();
  if (current === 'profile' && typeof loadProfilePage === 'function') loadProfilePage();
  if (current === 'admin' && !isAdmin()) switchTab('overview', null, { history: 'replace' });
}

/** Wires global dismissal + keyboard navigation for the account dropdown. */
function initUserMenuEvents() {
  document.addEventListener('click', (event) => {
    const menu = $id('userMenu');
    if (menu && !menu.contains(event.target)) closeUserMenu(false);
  });
  const pop = $id('userMenuPop');
  if (pop) {
    pop.addEventListener('keydown', (event) => {
      const items = Array.from(pop.querySelectorAll('.user-menu-item:not([hidden])'));
      if (!items.length) return;
      const current = items.indexOf(document.activeElement);
      if (event.key === 'Escape') {
        event.preventDefault();
        closeUserMenu(true);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        items[(current + 1) % items.length].focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        items[(current - 1 + items.length) % items.length].focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        items[0].focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        items[items.length - 1].focus();
      }
    });
  }
}

function updateAuthUi() {
  const loggedIn = Boolean(state.token);
  const profileBox = $id('profileBox');
  if (profileBox) profileBox.style.display = loggedIn ? 'block' : 'none';
  const pill = $id('navUserPill');
  const firstChar = String(state.username || '').trim().charAt(0).toUpperCase();
  document.querySelectorAll('.user-menu-avatar').forEach((node) => {
    node.textContent = loggedIn ? (firstChar || '用') : '';
  });
  if (pill) {
    pill.classList.toggle('is-in', loggedIn);
    pill.setAttribute('aria-haspopup', loggedIn ? 'true' : 'false');
    pill.setAttribute('aria-expanded', 'false');
    pill.classList.remove('is-open');
    pill.title = loggedIn ? '打开账号菜单' : '登录 / 注册账号';
    pill.setAttribute('aria-label', loggedIn ? ('账号菜单：' + state.username) : '登录或注册账号');
  }
  const label = $id('navUserLabel');
  if (label) label.textContent = loggedIn ? (state.username || '账号') : '登录';
  const nameEl = $id('userMenuName');
  if (nameEl) nameEl.textContent = loggedIn ? (state.username || '用户') : '用户';
  const roleEl = $id('userMenuRole');
  if (roleEl) roleEl.textContent = isAdmin() ? '管理员' : '普通用户';
  if (!loggedIn) closeUserMenu(false);
  syncHeroMode();
  syncAdminNav();
}

/* ---------- History ---------- */
function setHistFilter(mode) {
  state.histMode = mode;
  document.querySelectorAll('#histFilter button').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  renderHistory();
}

function relTime(iso) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const diff = Date.now() - t;
  const m = Math.round(diff / 60000);
  if (m < 1) return '刚刚';
  if (m < 60) return m + ' 分钟前';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' 小时前';
  return Math.round(h / 24) + ' 天前';
}

function renderHistory() {
  const list = $id('historyList');
  const items = state.history.filter((a) => !state.histMode || a.mode === state.histMode).slice(0, 20);
  if (!state.token) {
    list.innerHTML = '<div class="empty-state">登录后可查看完整云端训练历史。</div>';
    $id('historySpark').innerHTML = '';
    $id('historyStats').innerHTML = '';
    $id('weekStrip').innerHTML = '';
    return;
  }
  if (items.length === 0) {
    list.innerHTML = '<div class="empty-state">暂无' + (state.histMode ? '该类型' : '') + '云端训练记录。</div>';
    $id('historySpark').innerHTML = '';
    $id('historyStats').innerHTML = '';
    $id('weekStrip').innerHTML = '';
    return;
  }
  const scores = items.map((a) => Number(a.overallScore) || 0);
  const avg = scores.reduce((s, v) => s + v, 0) / scores.length;
  $id('historyStats').innerHTML =
    '<span class="pill">平均 <b style="margin-left:4px; color:' + scoreColor(avg) + '">' + avg.toFixed(1) + '</b></span>' +
    '<span class="pill">最佳 <b style="margin-left:4px; color:var(--emerald)">' + Math.max(...scores) + '</b></span>' +
    '<span class="pill">共 <b style="margin-left:4px">' + scores.length + '</b> 次</span>';
  renderSpark([...scores].reverse());
  renderWeekStrip();
  list.innerHTML = items.map((a) => {
    const isDic = a.mode === 'dictation';
    const score = Math.round(Number(a.overallScore) || 0);
    return '<div class="history-item">' +
      '<div class="row" style="gap:10px; min-width:0;">' +
        '<span class="mode-ico ' + (isDic ? 'mode-dictation' : 'mode-pronunciation') + '">' + (isDic ? lpIcon('edit', 15) : lpIcon('mic', 15)) + '</span>' +
        '<div style="min-width:0;"><div style="font-weight:700;">' + (isDic ? '精听听写' : '口音评测') + ' · <span class="badge diff-' + esc(a.difficulty) + '">' + esc(a.difficulty) + '</span></div>' +
        '<div class="small muted" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:260px;">' + esc(a.referenceText || a.sentenceId) + ' · ' + relTime(a.createdAt) + '</div></div>' +
      '</div>' +
      '<span class="score-pill" style="background:color-mix(in srgb, ' + scoreColor(score) + ' 14%, transparent); color:' + scoreColor(score) + '">' + score + '</span>' +
    '</div>';
  }).join('');
}

/// Renders the last 7 days of training activity as a heat strip.
function renderWeekStrip() {
  const wrap = $id('weekStrip');
  if (!wrap) return;
  const labels = ['一', '二', '三', '四', '五', '六', '日'];
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push(d);
  }
  const counts = days.map((d) => {
    const key = dayKey(d);
    return state.history.filter((a) => dayKey(new Date(a.createdAt)) === key).length;
  });
  const max = Math.max(1, ...counts);
  // Screen-reader summary: the strip itself is visual-only.
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', '最近 7 天训练次数：' + days.map((d, i) =>
    (d.getMonth() + 1) + '/' + d.getDate() + ' ' + counts[i] + ' 次').join('，'));
  wrap.innerHTML = days.map((d, i) => {
    const ratio = counts[i] / max;
    const bg = counts[i] === 0
      ? 'var(--surface-2)'
      : 'color-mix(in srgb, var(--blue) ' + Math.round(25 + ratio * 75) + '%, var(--surface))';
    return '<div class="week-cell' + (i === days.length - 1 ? ' today' : '') + '" title="' +
      (d.getMonth() + 1) + '/' + d.getDate() + ' · ' + counts[i] + ' 次训练">' +
      '<div class="week-bar" style="background:' + bg + '">' + (counts[i] === 0 ? '' : counts[i]) + '</div>' +
      '<div class="week-day">' + labels[(d.getDay() + 6) % 7] + '</div></div>';
  }).join('');
}

function dayKey(d) {
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function renderSpark(scores) {
  const wrap = $id('historySpark');
  if (scores.length < 2) {
    wrap.removeAttribute('role');
    wrap.removeAttribute('aria-label');
    wrap.innerHTML = '<div class="small muted">再完成 1 次训练即可生成趋势线。</div>';
    return;
  }
  const w = 420, h = 72, pad = 6;
  const lo = Math.min(...scores) - 5, hi = Math.max(...scores) + 5;
  const x = (i) => pad + (i / (scores.length - 1)) * (w - pad * 2);
  const y = (v) => h - pad - ((v - lo) / Math.max(1, hi - lo)) * (h - pad * 2);
  const pts = scores.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
  const area = pad + ',' + h + ' ' + pts + ' ' + (w - pad) + ',' + h;
  const last = scores[scores.length - 1];
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', '最近 ' + scores.length + ' 次训练成绩趋势：最低 ' + Math.min(...scores) +
    ' 分，最高 ' + Math.max(...scores) + ' 分，最近 ' + last + ' 分');
  wrap.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
    '<polygon class="spark-area" points="' + area + '"/><polyline class="spark-line" points="' + pts + '"/>' +
    '<circle class="spark-dot" cx="' + x(scores.length - 1).toFixed(1) + '" cy="' + y(last).toFixed(1) + '" r="4" style="fill:' + scoreColor(last) + '"/></svg>';
}

/* ---------- FSRS Spaced Repetition (v4.5/5 compatible) ---------- */
const FSRS_WEIGHTS = [
  0.4072, 1.1829, 3.1262, 15.4722,
  7.2102, 0.5316, 1.0651, 0.0234,
  1.616, 0.1544, 1.0824, 1.9813,
  0.0953, 0.2975, 2.2042, 0.2407,
  2.9466,
];
const FSRS_DECAY = -0.5;
const FSRS_FACTOR = Math.pow(0.9, 1 / FSRS_DECAY) - 1;
const FSRS_STORAGE_KEY = 'lp_fsrs_cards_v1';

function fsrsRatingFromScore(score) {
  if (score >= 95) return 4; // Easy
  if (score >= 80) return 3; // Good
  if (score >= 65) return 2; // Hard
  return 1; // Again
}

function fsrsAddDays(dayStr, days) {
  const d = new Date(dayStr + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return dayStr;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function fsrsDaysBetween(fromDay, toDay) {
  const a = new Date(fromDay + 'T00:00:00Z');
  const b = new Date(toDay + 'T00:00:00Z');
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

function fsrsReview(card, rating, today, requestRetention) {
  const retention = typeof requestRetention === 'number' ? requestRetention : 0.9;
  const w = FSRS_WEIGHTS;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const nextInterval = (s) => clamp(
    Math.round((s / FSRS_FACTOR) * (Math.pow(retention, 1 / FSRS_DECAY) - 1)),
    1,
    365,
  );
  const initD = (r) => clamp(w[4] - Math.exp(w[5] * (r - 1)) + 1, 1, 10);
  const isNew = !card || !card.state || card.stability <= 0;

  if (isNew) {
    const s = Math.max(0.1, w[rating - 1]);
    const d = initD(rating);
    if (rating === 1) {
      return Object.assign({}, card, {
        repetitions: 0,
        intervalDays: 1,
        stability: Number(s.toFixed(4)),
        difficulty: Number(d.toFixed(4)),
        lapses: (card && card.lapses) || 0,
        state: 1,
        dueDate: today,
        lastReviewedAt: today,
      });
    }
    const iv = nextInterval(s);
    return Object.assign({}, card, {
      repetitions: 1,
      intervalDays: iv,
      stability: Number(s.toFixed(4)),
      difficulty: Number(d.toFixed(4)),
      lapses: (card && card.lapses) || 0,
      state: 2,
      dueDate: fsrsAddDays(today, iv),
      lastReviewedAt: today,
    });
  }

  const elapsed = card.lastReviewedAt ? fsrsDaysBetween(card.lastReviewedAt, today) : (card.intervalDays || 0);
  const r = elapsed <= 0 ? 1 : Math.pow(1 + (FSRS_FACTOR * elapsed) / card.stability, FSRS_DECAY);
  const nextD = clamp(w[7] * initD(4) + (1 - w[7]) * (card.difficulty - w[6] * (rating - 3)), 1, 10);

  if (rating === 1) {
    const nextS = clamp(
      w[11] * Math.pow(card.difficulty, -w[12]) * (Math.pow(card.stability + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]),
      0.1,
      Math.max(0.1, card.stability),
    );
    return Object.assign({}, card, {
      repetitions: 0,
      intervalDays: 1,
      stability: Number(nextS.toFixed(4)),
      difficulty: Number(nextD.toFixed(4)),
      lapses: (card.lapses || 0) + 1,
      state: 3,
      dueDate: today,
      lastReviewedAt: today,
    });
  }

  const hardPen = rating === 2 ? w[15] : 1;
  const easyBonus = rating === 4 ? w[16] : 1;
  const factor = Math.exp(w[8]) * (11 - card.difficulty) * Math.pow(card.stability, -w[9]) *
    (Math.exp((1 - r) * w[10]) - 1) * hardPen * easyBonus;
  const nextS = Math.max(0.1, card.stability * (1 + factor));
  const iv = nextInterval(nextS);
  return Object.assign({}, card, {
    repetitions: (card.repetitions || 0) + 1,
    intervalDays: iv,
    stability: Number(nextS.toFixed(4)),
    difficulty: Number(nextD.toFixed(4)),
    state: 2,
    dueDate: fsrsAddDays(today, iv),
    lastReviewedAt: today,
  });
}

function loadFsrsCards() {
  try {
    const raw = JSON.parse(localStorage.getItem(FSRS_STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function fsrsScheduleLocalCard(cardId, score, meta) {
  const cards = loadFsrsCards();
  const today = new Date().toISOString().slice(0, 10);
  const existing = cards[cardId] || Object.assign({ sentenceId: cardId, state: 0, stability: 0, difficulty: 5, lapses: 0 }, meta || {});
  const next = fsrsReview(existing, fsrsRatingFromScore(score), today);
  cards[cardId] = next;
  try {
    localStorage.setItem(FSRS_STORAGE_KEY, JSON.stringify(cards));
  } catch {}
  return next;
}

let _lpToastTimer = null;
function showRetentionToast(message) {
  if (typeof document === 'undefined' || !message) return;
  let el = document.getElementById('lpToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lpToast';
    el.className = 'lp-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('is-visible');
  if (_lpToastTimer) clearTimeout(_lpToastTimer);
  _lpToastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, 2200);
}
