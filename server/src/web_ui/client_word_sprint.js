/**
 * Dedicated "初高中单词快速记忆" (/wordsprint) workspace.
 *
 * Merges the Junior (3000) and Senior (5000) curated word lists into a single
 * 5,000+ word rapid-memory stream:
 *   - Top hero card: focused word, UK/US phonetics, pronunciation, FSRS 4-level
 *     scheduling (Again / Hard / Good / Easy), and quick spelling self-test.
 *   - Bottom context panels: real example sentences, matching story/article
 *     passages, common phrases, and associative related words.
 */

const WORD_SPRINT_MODES = ['smart', 'seq', 'random', 'due'];

const wordSprintState = {
  group: 'school',
  stage: 'all',
  // Smart review (default): today's seen words never repeat; the rest of the
  // queue is a weighted random mix of ~7 new words, 3 previously-failed words
  // (highest error rate first) and 1 mastered word. Persisted via lp_ws_mode.
  mode: (() => {
    try {
      const saved = localStorage.getItem('lp_ws_mode');
      return WORD_SPRINT_MODES.includes(saved) ? saved : 'smart';
    } catch {
      return 'smart';
    }
  })(),
  letter: '',
  query: '',
  page: 1,
  pageSize: 120,
  total: 0,
  letters: [],
  items: [],
  index: 0,
  hideMeaning: false,
  spellOpen: false,
  loading: false,
  loadedOnce: false,
  contextRequestId: 0,
  searchTimer: null,
  keyBound: false,
  quickQuizEnabled: true,
  quizDir: 'mixed',
  quizActiveDir: 'en2zh',
  quizOptions: [],
  quizAnswered: false,
  quizAutoTimer: null,
  quizTurnCount: 0,
};

function wsEscRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wsHighlightWord(text, word) {
  const safe = esc(text || '');
  const clean = String(word || '').trim();
  if (!clean) return safe;
  const re = new RegExp('\\b(' + wsEscRegex(esc(clean)) + '[a-z]*)\\b', 'gi');
  return safe.replace(re, '<mark class="ws-highlight">$1</mark>');
}

function wsCurrentEntry() {
  if (!wordSprintState.items.length) return null;
  const idx = Math.max(0, Math.min(wordSprintState.index, wordSprintState.items.length - 1));
  return wordSprintState.items[idx] || null;
}

/* ---------- Smart review: no same-day repeats, failed words first ---------- */

const WS_SEEN_STORAGE_KEY = 'lp_ws_seen_v1';

/** Reads the day-scoped set of words already shown today. The entry resets
 *  itself when the calendar day changes, so "today" never leaks across days. */
function wsSeenTodayWords() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = JSON.parse(localStorage.getItem(WS_SEEN_STORAGE_KEY) || 'null');
    if (raw && raw.day === today && raw.words && typeof raw.words === 'object') {
      return raw.words;
    }
  } catch (err) {
    console.warn('word sprint seen-set read failed:', err && err.message ? err.message : err);
  }
  return {};
}

/** Marks a word as shown today so smart review will not repeat it. */
function wsMarkSeenToday(word) {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const words = wsSeenTodayWords();
    if (!words[key]) {
      words[key] = 1;
      localStorage.setItem(WS_SEEN_STORAGE_KEY, JSON.stringify({ day: today, words }));
    }
  } catch (err) {
    console.warn('word sprint seen-set write failed:', err && err.message ? err.message : err);
  }
}

/** True when the word was already shown today (or scheduled by FSRS today). */
function wsWasSeenToday(word) {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return false;
  if (wsSeenTodayWords()[key]) return true;
  if (typeof loadFsrsCards === 'function') {
    const card = loadFsrsCards()['vocab:' + key] || loadFsrsCards()['wordbook:' + key];
    if (card && card.lastReviewedAt === new Date().toISOString().slice(0, 10)) return true;
  }
  return false;
}

/**
 * Splits the candidate pool into the three smart-review buckets after
 * dropping words shown or reviewed today:
 *   - fresh: never quizzed (no FSRS card), keeps catalogue order;
 *   - failed: answered wrong at least once (lapses > 0), highest error rate
 *     (lapses / attempts) first so the words the user keeps failing lead;
 *   - mastered: answered right every time, most overdue first - FSRS does
 *     not need them yet, but an occasional refresher keeps them warm.
 */
function wsSplitSmartBuckets(items, cards) {
  const fresh = [];
  const failed = [];
  const mastered = [];
  for (const item of items) {
    const word = String(item.word || '').toLowerCase();
    if (!word || wsWasSeenToday(word)) continue;
    const card = cards['vocab:' + word] || cards['wordbook:' + word];
    if (!card || !card.lastReviewedAt) {
      fresh.push(item);
      continue;
    }
    const attempts = (card.repetitions || 0) + (card.lapses || 0);
    const errorRate = attempts > 0 ? (card.lapses || 0) / attempts : 1;
    if ((card.lapses || 0) > 0) {
      failed.push({ item, errorRate, lapses: card.lapses || 0 });
    } else {
      mastered.push({
        item,
        dueDate: String(card.dueDate || ''),
        reviewedAt: String(card.lastReviewedAt || ''),
      });
    }
  }
  failed.sort((a, b) =>
    (b.errorRate - a.errorRate) || (b.lapses - a.lapses) ||
    String(a.item.word || '').localeCompare(String(b.item.word || ''), 'en'));
  mastered.sort((a, b) =>
    a.dueDate.localeCompare(b.dueDate) || a.reviewedAt.localeCompare(b.reviewedAt) ||
    String(a.item.word || '').localeCompare(String(b.item.word || ''), 'en'));
  return {
    fresh,
    failed: failed.map((entry) => entry.item),
    mastered: mastered.map((entry) => entry.item),
  };
}

/**
 * Interleaves the buckets into one queue: every slot draws a bucket with
 * probability 7/11, 3/11, 1/11 (new : failed : mastered) - the mix lands at
 * random positions ("不定期") instead of blocked runs. A bucket that runs
 * dry hands its weight to the others, so a profile without history degrades
 * to plain catalogue order.
 */
function wsInterleaveByWeight(buckets) {
  const ordered = [];
  for (;;) {
    let totalWeight = 0;
    for (const bucket of buckets) {
      if (bucket.queue.length) totalWeight += bucket.weight;
    }
    if (!totalWeight) break;
    let roll = Math.random() * totalWeight;
    let chosen = null;
    for (const bucket of buckets) {
      if (!bucket.queue.length) continue;
      roll -= bucket.weight;
      if (roll < 0) {
        chosen = bucket;
        break;
      }
    }
    if (!chosen) chosen = buckets.find((bucket) => bucket.queue.length);
    ordered.push(chosen.queue.shift());
  }
  return ordered;
}

function wsSmartOrderItems(items) {
  const cards = typeof loadFsrsCards === 'function' ? loadFsrsCards() : {};
  const { fresh, failed, mastered } = wsSplitSmartBuckets(items, cards);
  return wsInterleaveByWeight([
    { weight: 7, queue: fresh },
    { weight: 3, queue: failed },
    { weight: 1, queue: mastered },
  ]);
}

function wsStageLabel(stages) {
  const list = Array.isArray(stages) ? stages : [];
  if (list.includes('cet4') && list.includes('cet6')) return '四级 · 六级核心';
  if (list.includes('cet4')) return '大学四级 CET-4';
  if (list.includes('cet6')) return '大学六级 CET-6';
  if (list.includes('junior') && list.includes('senior')) return '初中 · 高中必考';
  if (list.includes('junior')) return '初中核心';
  if (list.includes('senior')) return '高中核心';
  return '考纲词汇';
}

function wsApplyGroupLayout(group) {
  const targetGroup = group === 'cet' ? 'cet' : 'school';
  const changed = wordSprintState.group !== targetGroup;
  wordSprintState.group = targetGroup;

  const shell = typeof document !== 'undefined' ? document.querySelector('.ws-shell') : null;
  const schoolTab = $id('tab-wordsprint');
  const cetHost = $id('wsCetHost');
  if (shell) {
    if (targetGroup === 'cet' && cetHost && shell.parentElement !== cetHost) {
      cetHost.appendChild(shell);
    } else if (targetGroup === 'school' && schoolTab && shell.parentElement !== schoolTab) {
      schoolTab.appendChild(shell);
    }
  }

  const eyebrow = $id('wsEyebrow');
  const title = $id('wsMainTitle');
  const seg = $id('wsStageSeg');
  if (targetGroup === 'cet') {
    if (eyebrow) eyebrow.textContent = 'CET-4 / CET-6 · 大学四六级单词快速记忆';
    if (title) title.textContent = '大学 4-6 级核心词汇沉浸速记';
    if (seg) {
      seg.innerHTML =
        '<button type="button" class="active" data-stage="cet46" data-lp-click="setWordSprintStage" data-lp-args="[&quot;cet46&quot;]">全部 4-6 级</button>' +
        '<button type="button" data-stage="cet4" data-lp-click="setWordSprintStage" data-lp-args="[&quot;cet4&quot;]">大学四级</button>' +
        '<button type="button" data-stage="cet6" data-lp-click="setWordSprintStage" data-lp-args="[&quot;cet6&quot;]">大学六级</button>';
    }
    if (changed || !['cet46', 'cet4', 'cet6'].includes(wordSprintState.stage)) {
      wordSprintState.stage = 'cet46';
    }
  } else {
    if (eyebrow) eyebrow.textContent = 'RAPID MEMORY · 初高中单词快速记忆';
    if (title) title.textContent = '5000+ 考纲词汇沉浸速记';
    if (seg) {
      seg.innerHTML =
        '<button type="button" class="active" data-stage="all" data-lp-click="setWordSprintStage" data-lp-args="[&quot;all&quot;]">全部 5000+</button>' +
        '<button type="button" data-stage="junior" data-lp-click="setWordSprintStage" data-lp-args="[&quot;junior&quot;]">初中词汇</button>' +
        '<button type="button" data-stage="senior" data-lp-click="setWordSprintStage" data-lp-args="[&quot;senior&quot;]">高中词汇</button>';
    }
    if (changed || !['all', 'junior', 'senior'].includes(wordSprintState.stage)) {
      wordSprintState.stage = 'all';
    }
  }
  return changed;
}

function loadWordSprint(force, group) {
  if (!wordSprintState.keyBound && typeof document !== 'undefined') {
    wordSprintState.keyBound = true;
    document.addEventListener('keydown', onWordSprintKeydown);
  }
  const groupChanged = wsApplyGroupLayout(group || wordSprintState.group);
  if (groupChanged) {
    wordSprintState.letter = '';
    wordSprintState.query = '';
    const search = $id('wsSearchInput');
    if (search) search.value = '';
  }
  wsSyncModeButtons();
  if (wordSprintState.loadedOnce && !force && !groupChanged) {
    renderWordSprintCurrent();
    return;
  }
  wordSprintState.loadedOnce = true;
  fetchWordSprintPage(1, 0);
}

/** How many pages (server caps pageSize at 100) the smart mode aggregates
 *  into its client-ordered candidate pool. 10 pages ≈ 1000 words, enough to
 *  cover several days of due reviews plus fresh words. */
const WORD_SPRINT_SMART_POOL_PAGES = 10;

async function fetchWordSprintPage(page, targetIndex) {
  if (wordSprintState.loading) return;
  wordSprintState.loading = true;
  const params = new URLSearchParams();
  params.set('stage', wordSprintState.stage);
  params.set('page', String(page));
  params.set('pageSize', String(wordSprintState.pageSize));
  if (wordSprintState.letter) params.set('letter', wordSprintState.letter);
  if (wordSprintState.query) params.set('q', wordSprintState.query);

  try {
    let data;
    let items;
    if (wordSprintState.mode === 'smart') {
      // Aggregate the first WORD_SPRINT_SMART_POOL_PAGES pages (the server
      // caps pageSize at 100) into one candidate pool, then order it
      // client-side: seen-today words dropped, the rest mixed ~7:3:1
      // (new : previously-failed : mastered). The pool covers the
      // alphabetical head of the word list, so
      // stepping past its end refetches - words learned today then drop out
      // and the next unseen slice rotates in.
      const poolRequests = [];
      for (let poolPage = 1; poolPage <= WORD_SPRINT_SMART_POOL_PAGES; poolPage++) {
        const poolParams = new URLSearchParams(params);
        poolParams.set('page', String(poolPage));
        poolParams.set('pageSize', '100');
        poolRequests.push(
          api('/api/wordlists/all/entries?' + poolParams.toString()).catch((err) => {
            console.warn('word sprint smart page fetch failed:',
              err && err.message ? err.message : err);
            return null;
          }),
        );
      }
      const poolPages = await Promise.all(poolRequests);
      const merged = [];
      const mergedWords = new Set();
      for (const result of poolPages) {
        if (!result) continue;
        if (!data) data = result;
        for (const item of (Array.isArray(result.items) ? result.items : [])) {
          const word = String(item.word || '').toLowerCase();
          if (word && !mergedWords.has(word)) {
            mergedWords.add(word);
            merged.push(item);
          }
        }
      }
      if (!data) throw new Error('词库加载失败');
      wordSprintState.page = 1;
      wordSprintState.smartExhausted = merged.length > 0;
      items = wsSmartOrderItems(merged);
      // The progress label uses this as the ordered candidate count.
      wordSprintState.total = items.length;
    } else {
      data = await api('/api/wordlists/all/entries?' + params.toString());
      wordSprintState.page = Number(data && data.page) || page;
      wordSprintState.total = Number(data && data.total) || 0;
      items = Array.isArray(data && data.items) ? data.items : [];
      if (wordSprintState.mode === 'due' && typeof loadFsrsCards === 'function') {
        const today = new Date().toISOString().slice(0, 10);
        const cards = loadFsrsCards();
        const due = items.filter((item) => {
          const key = 'wordbook:' + String(item.word || '').toLowerCase();
          const c = cards[key] || cards['vocab:' + String(item.word || '').toLowerCase()];
          return !c || !c.dueDate || c.dueDate <= today;
        });
        if (due.length) items = due;
      }
    }
    wordSprintState.letters = Array.isArray(data && data.letters) ? data.letters : [];

    wordSprintState.items = items;
    if (targetIndex === 'last') {
      wordSprintState.index = Math.max(0, items.length - 1);
    } else if (wordSprintState.mode === 'random' && items.length > 1) {
      wordSprintState.index = Math.floor(Math.random() * items.length);
    } else {
      wordSprintState.index = Math.max(0, Math.min(Number(targetIndex) || 0, Math.max(0, items.length - 1)));
    }
    renderWordSprintLetters();
    renderWordSprintStats();
    renderWordSprintCurrent();
  } catch (err) {
    const titleEl = $id('wsWordTitle');
    if (titleEl) titleEl.textContent = '词库加载失败';
    const box = $id('wsMeaningBox');
    if (box) box.innerHTML = '<div class="small muted">' + esc(err && err.message ? err.message : '请稍后重试') + '</div>';
  } finally {
    wordSprintState.loading = false;
  }
}

function renderWordSprintStats() {
  const pill = $id('wsStatsPill');
  if (!pill) return;
  if (wordSprintState.mode === 'smart') {
    const seenCount = Object.keys(wsSeenTodayWords()).length;
    const cards = typeof loadFsrsCards === 'function' ? loadFsrsCards() : {};
    let freshCount = 0;
    let failedCount = 0;
    let masteredCount = 0;
    for (const item of wordSprintState.items) {
      const word = String(item.word || '').toLowerCase();
      const card = cards['vocab:' + word] || cards['wordbook:' + word];
      if (!card || !card.lastReviewedAt) freshCount++;
      else if ((card.lapses || 0) > 0) failedCount++;
      else masteredCount++;
    }
    pill.textContent = '智能池 ' + wordSprintState.items.length + ' 词 · 今日已学 ' + seenCount +
      ' · 错词 ' + failedCount + ' · 新词 ' + freshCount + ' · 已会 ' + masteredCount;
    return;
  }
  const cards = typeof loadFsrsCards === 'function' ? loadFsrsCards() : {};
  const reviewedCount = Object.keys(cards).filter((k) => k.startsWith('wordbook:') || k.startsWith('vocab:')).length;
  pill.textContent = '当前词池 ' + wordSprintState.total + ' 词 · 已调度 ' + reviewedCount + ' 词';
}

function renderWordSprintLetters() {
  const box = $id('wsLetters');
  if (!box) return;
  const letters = wordSprintState.letters;
  if (!letters.length) {
    box.innerHTML = '';
    return;
  }
  const chips = [
    '<button type="button" class="wordlist-letter' +
      (wordSprintState.letter ? '' : ' is-active') +
      '" data-lp-click="filterWordSprintLetter" data-lp-args="[&quot;&quot;]">全部</button>',
  ];
  for (const item of letters) {
    const l = String(item.letter || '');
    if (!l) continue;
    chips.push(
      '<button type="button" class="wordlist-letter' +
        (wordSprintState.letter === l ? ' is-active' : '') +
        '" data-lp-click="filterWordSprintLetter" data-lp-args="' + lpJsonArgs([l]) + '">' +
        esc(l.toUpperCase()) + '<span>' + Number(item.count || 0) + '</span></button>',
    );
  }
  box.innerHTML = chips.join('');
}

function wsFormatMeaning(entry) {
  const senses = Array.isArray(entry && entry.translations) ? entry.translations : [];
  if (!senses.length) return '暂无释义';
  return senses
    .slice(0, 2)
    .map((s) => (s.pos ? s.pos + ' ' : '') + s.mean)
    .join('；');
}

function wsSpeakZh(text) {
  // Delegates to the shared Chinese narrator so the site-configured
  // 中文播音音色 (admin setting) applies to word-sprint prompts too.
  if (typeof speakChineseText === 'function') {
    speakChineseText(text);
    return;
  }
  const content = String(text || '').trim();
  if (!content || typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(content);
    u.lang = 'zh-CN';
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
  } catch (err) {
    console.warn('chinese speech failed:', err && err.message ? err.message : err);
  }
}

function wsBuildQuizOptions(entry, dir) {
  const pool = wordSprintState.items.filter(
    (item) => item && item.word && item.word.toLowerCase() !== entry.word.toLowerCase(),
  );
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const distractors = [];
  const usedLabels = new Set([dir === 'zh2en' ? entry.word.toLowerCase() : wsFormatMeaning(entry)]);
  for (const item of shuffled) {
    const label = dir === 'zh2en' ? item.word : wsFormatMeaning(item);
    const key = label.toLowerCase();
    if (!label || label === '暂无释义' || usedLabels.has(key)) continue;
    usedLabels.add(key);
    distractors.push({ word: item.word, label, isCorrect: false });
    if (distractors.length >= 3) break;
  }
  const options = [
    {
      word: entry.word,
      label: dir === 'zh2en' ? entry.word : wsFormatMeaning(entry),
      isCorrect: true,
    },
    ...distractors,
  ];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = options[i];
    options[i] = options[j];
    options[j] = tmp;
  }
  return options;
}

function setWordSprintQuizMode(mode) {
  if (mode === 'card') {
    wordSprintState.quickQuizEnabled = false;
  } else {
    wordSprintState.quickQuizEnabled = true;
    wordSprintState.quizDir = mode === 'en2zh' || mode === 'zh2en' ? mode : 'mixed';
  }
  const activeKey = wordSprintState.quickQuizEnabled ? wordSprintState.quizDir : 'card';
  const seg = $id('wsQuizDirSeg');
  if (seg && seg.querySelectorAll) {
    for (const btn of seg.querySelectorAll('button')) {
      btn.classList.toggle('active', btn.dataset.dir === activeKey);
    }
  }
  renderWordSprintCurrent();
}

function toggleWordSprintQuiz() {
  setWordSprintQuizMode(wordSprintState.quickQuizEnabled ? 'card' : wordSprintState.quizDir);
}

function setWordSprintQuizDir(dir) {
  setWordSprintQuizMode(dir === 'en2zh' || dir === 'zh2en' ? dir : 'mixed');
}

function renderWordSprintCurrent() {
  if (wordSprintState.quizAutoTimer) {
    clearTimeout(wordSprintState.quizAutoTimer);
    wordSprintState.quizAutoTimer = null;
  }
  const entry = wsCurrentEntry();
  const titleEl = $id('wsWordTitle');
  const phoneticsEl = $id('wsPhonetics');
  const stageBadge = $id('wsStageBadge');
  const progressEl = $id('wsProgressLabel');
  const fsrsBadge = $id('wsFsrsBadge');
  const meaningBox = $id('wsMeaningBox');
  const spellFeedback = $id('wsSpellFeedback');
  const spellInput = $id('wsSpellInput');
  const quizBox = $id('wsQuizBox');
  const quizOptsEl = $id('wsQuizOptions');
  const quizFbEl = $id('wsQuizFeedback');
  const promptHint = $id('wsQuizPromptHint');

  if (spellFeedback) spellFeedback.textContent = '';
  if (spellInput) spellInput.value = '';
  if (quizFbEl) quizFbEl.textContent = '';

  if (!entry) {
    if (wordSprintState.mode === 'smart' && wordSprintState.smartExhausted) {
      // The candidate pool existed but every word in it was learned today or
      // already mastered - the day's smart queue is done.
      if (titleEl) titleEl.textContent = '今日智能复习已完成 ✓';
      if (meaningBox) {
        meaningBox.innerHTML = '<div class="small muted">今天的词都已学过。下次按「7 新词 : 3 错词 : 1 已会」混合出词，错误率高的词优先，已会的单词也会偶尔回来复习。想现在继续可切换「顺序速记 / 随机抽取」。</div>';
      }
      if (progressEl) progressEl.textContent = '0 / 0';
      if (quizBox) quizBox.hidden = true;
      if (promptHint) promptHint.hidden = true;
      return;
    }
    if (titleEl) titleEl.textContent = '暂无匹配单词';
    if (phoneticsEl) phoneticsEl.innerHTML = '';
    if (meaningBox) meaningBox.innerHTML = '<div class="small muted">请更换筛选条件或关键词。</div>';
    if (progressEl) progressEl.textContent = '0 / 0';
    if (quizBox) quizBox.hidden = true;
    if (promptHint) promptHint.hidden = true;
    return;
  }

  const globalIdx = (wordSprintState.page - 1) * wordSprintState.pageSize + wordSprintState.index + 1;
  if (stageBadge) stageBadge.textContent = wsStageLabel(entry.stages);
  if (progressEl) progressEl.textContent = globalIdx + ' / ' + wordSprintState.total;
  // Showing a word counts as "heard today" for smart review dedup, even if
  // the user never answers its quiz.
  if (wordSprintState.mode === 'smart') wsMarkSeenToday(entry.word);

  if (fsrsBadge && typeof loadFsrsCards === 'function') {
    const cards = loadFsrsCards();
    const card = cards['vocab:' + entry.word.toLowerCase()] || cards['wordbook:' + entry.word.toLowerCase()];
    if (!card) {
      fsrsBadge.textContent = '新词 · 未调度';
    } else {
      fsrsBadge.textContent = 'FSRS · 间隔 ' + (card.intervalDays || 1) + ' 天 · 下次 ' + (card.dueDate || '今天');
    }
  }

  const quizOn = wordSprintState.quickQuizEnabled;
  let activeDir = wordSprintState.quizDir;
  if (activeDir === 'mixed') {
    wordSprintState.quizTurnCount += 1;
    activeDir = wordSprintState.quizTurnCount % 2 === 1 ? 'en2zh' : 'zh2en';
  }
  wordSprintState.quizActiveDir = activeDir;
  wordSprintState.quizAnswered = false;

  if (quizOn) {
    if (quizBox) quizBox.hidden = false;
    if (promptHint) {
      promptHint.hidden = false;
      promptHint.textContent = activeDir === 'zh2en'
        ? '汉选英 · 根据中文含义选择正确的英文单词（4 选 1）'
        : '英选汉 · 听读音看单词，选择正确的中文含义（4 选 1）';
    }
    if (activeDir === 'zh2en') {
      if (titleEl) titleEl.textContent = wsFormatMeaning(entry);
      if (phoneticsEl) phoneticsEl.innerHTML = '<span class="muted">选出英文后显示音标与发音</span>';
      wsSpeakZh('请选择正确的英文单词');
    } else {
      if (titleEl) titleEl.textContent = entry.word;
      if (phoneticsEl) {
        const parts = [];
        if (entry.phoneticUk) parts.push('<span>英 /' + esc(entry.phoneticUk) + '/</span>');
        if (entry.phoneticUs) parts.push('<span>美 /' + esc(entry.phoneticUs) + '/</span>');
        if (!parts.length && entry.phonetic) parts.push('<span>/' + esc(entry.phonetic) + '/</span>');
        phoneticsEl.innerHTML = parts.join('') || '<span class="muted">暂无音标</span>';
      }
      speakWordSprintText(entry.word);
    }

    const opts = wsBuildQuizOptions(entry, activeDir);
    wordSprintState.quizOptions = opts;
    const keys = ['A', 'B', 'C', 'D'];
    if (quizOptsEl) {
      quizOptsEl.innerHTML = opts
        .map(
          (o, idx) =>
            '<button type="button" class="ws-quiz-opt" data-idx="' + idx + '" data-lp-click="answerWordSprintQuiz" data-lp-args="' + lpJsonArgs([idx]) + '">' +
              '<span class="ws-quiz-opt-key">' + keys[idx] + '</span>' +
              '<span>' + esc(o.label) + '</span>' +
            '</button>',
        )
        .join('');
    }
    if (meaningBox) meaningBox.hidden = true;
  } else {
    if (quizBox) quizBox.hidden = true;
    if (promptHint) promptHint.hidden = true;
    if (titleEl) titleEl.textContent = entry.word;
    if (phoneticsEl) {
      const parts = [];
      if (entry.phoneticUk) parts.push('<span>英 /' + esc(entry.phoneticUk) + '/</span>');
      if (entry.phoneticUs) parts.push('<span>美 /' + esc(entry.phoneticUs) + '/</span>');
      if (!parts.length && entry.phonetic) parts.push('<span>/' + esc(entry.phonetic) + '/</span>');
      phoneticsEl.innerHTML = parts.join('') || '<span class="muted">暂无音标</span>';
    }
    if (meaningBox) {
      meaningBox.hidden = false;
      if (wordSprintState.hideMeaning) {
        meaningBox.innerHTML = '<div class="small muted">释义已隐藏（点击「显示释义」查看，先回忆再核对）</div>';
      } else {
        const senses = Array.isArray(entry.translations) ? entry.translations : [];
        meaningBox.innerHTML = senses.length
          ? senses
              .map(
                (s) =>
                  '<div class="ws-meaning-row">' +
                    (s.pos ? '<span class="wordlist-pos">' + esc(s.pos) + '</span>' : '') +
                    '<span>' + esc(s.mean) + '</span>' +
                  '</div>',
              )
              .join('')
          : '<div class="small muted">暂无中文释义</div>';
      }
    }
  }

  loadWordSprintContext(entry);
}

function answerWordSprintQuiz(optIdx) {
  if (wordSprintState.quizAnswered) return;
  const entry = wsCurrentEntry();
  const opts = wordSprintState.quizOptions || [];
  const chosen = opts[optIdx];
  if (!entry || !chosen) return;
  wordSprintState.quizAnswered = true;

  const optsEl = $id('wsQuizOptions');
  if (optsEl && optsEl.querySelectorAll) {
    for (const btn of optsEl.querySelectorAll('.ws-quiz-opt')) {
      const idx = Number(btn.dataset.idx);
      const item = opts[idx];
      btn.disabled = true;
      if (item && item.isCorrect) btn.classList.add('is-correct');
      else if (idx === optIdx && !chosen.isCorrect) btn.classList.add('is-wrong');
    }
  }

  // Reveal full word, phonetics, and meaning after answering.
  const titleEl = $id('wsWordTitle');
  if (titleEl) titleEl.textContent = entry.word;
  const meaningBox = $id('wsMeaningBox');
  if (meaningBox) {
    meaningBox.hidden = false;
    const senses = Array.isArray(entry.translations) ? entry.translations : [];
    meaningBox.innerHTML = senses.length
      ? senses
          .map(
            (s) =>
              '<div class="ws-meaning-row">' +
                (s.pos ? '<span class="wordlist-pos">' + esc(s.pos) + '</span>' : '') +
                '<span>' + esc(s.mean) + '</span>' +
              '</div>',
          )
          .join('')
      : '<div class="small muted">暂无中文释义</div>';
  }
  speakWordSprintText(entry.word);

  const fb = $id('wsQuizFeedback');
  if (chosen.isCorrect) {
    if (fb) {
      fb.textContent = '✓ 回答正确！已按 FSRS「记住」调度复习，即将进入下一词…';
      if (fb.style) fb.style.color = 'var(--green, #10b981)';
    }
    if (typeof fsrsScheduleLocalCard === 'function') {
      fsrsScheduleLocalCard('vocab:' + entry.word.toLowerCase(), 85, {
        itemType: 'vocab',
        label: entry.word,
      });
      renderWordSprintStats();
    }
    wordSprintState.quizAutoTimer = setTimeout(() => stepWordSprint(1), 850);
  } else {
    if (fb) {
      fb.textContent = '✗ 正确答案是「' + entry.word + '」，已记入 FSRS「忘记」并收录生词本，可查看下方例句巩固。';
      if (fb.style) fb.style.color = 'var(--red, #e5484d)';
    }
    if (typeof fsrsScheduleLocalCard === 'function') {
      fsrsScheduleLocalCard('vocab:' + entry.word.toLowerCase(), 40, {
        itemType: 'vocab',
        label: entry.word,
      });
      renderWordSprintStats();
    }
    if (typeof recordWordbookMistakes === 'function') {
      recordWordbookMistakes([{ t: 'sub', exp: entry.word }]);
    }
  }
}

async function loadWordSprintContext(entry) {
  const reqId = ++wordSprintState.contextRequestId;
  const sentBody = $id('wsSentencesBody');
  const artBody = $id('wsArticlesBody');
  const extraBody = $id('wsExtraBody');
  const sentCount = $id('wsSentenceCount');
  const artCount = $id('wsArticleCount');
  const extraCount = $id('wsExtraCount');

  if (sentBody) sentBody.innerHTML = '<div class="small muted">正在加载语境例句…</div>';
  if (artBody) artBody.innerHTML = '<div class="small muted">正在检索绘本与文章段落…</div>';
  if (extraBody) extraBody.innerHTML = '<div class="small muted">正在整理常用搭配与关联词…</div>';

  try {
    const data = await api('/api/wordlists/context?word=' + encodeURIComponent(entry.word));
    if (reqId !== wordSprintState.contextRequestId) return;

    const fullEntry = (data && data.entry) || entry;
    const entryExamples = Array.isArray(fullEntry.examples) ? fullEntry.examples : [];
    const lessonSents = Array.isArray(data && data.sentences) ? data.sentences : [];
    const allSentences = [
      ...entryExamples.map((e) => ({ en: e.en, zh: e.zh, source: '考纲例句', id: '' })),
      ...lessonSents.map((l) => ({ en: l.text, zh: l.translation, source: '课程 · ' + (l.category || l.difficulty), id: l.id })),
    ];

    if (sentCount) sentCount.textContent = allSentences.length ? allSentences.length + ' 条' : '暂无';
    if (sentBody) {
      sentBody.innerHTML = allSentences.length
        ? allSentences
            .slice(0, 6)
            .map(
              (s) =>
                '<div class="ws-context-item">' +
                  '<div class="ws-context-item-head">' +
                    '<span class="badge">' + esc(s.source) + '</span>' +
                    '<div class="row au-gap-8">' +
                      (s.id
                        ? '<button type="button" class="btn-outline btn-sm" data-lp-click="openWordSprintLessonInDictation" data-lp-args="' + lpJsonArgs([s.id]) + '">去精听</button>'
                        : '') +
                      '<button type="button" class="btn-ghost btn-sm" data-lp-click="speakWordSprintText" data-lp-args="' + lpJsonArgs([s.en]) + '">朗读</button>' +
                    '</div>' +
                  '</div>' +
                  '<div>' + wsHighlightWord(s.en, entry.word) + '</div>' +
                  (s.zh ? '<div class="small muted">' + esc(s.zh) + '</div>' : '') +
                '</div>',
            )
            .join('')
        : '<div class="small muted">该词条暂未收录例句，可点击下方关联词或朗读单词记忆。</div>';
    }

    const articles = Array.isArray(data && data.articles) ? data.articles : [];
    if (artCount) artCount.textContent = articles.length ? articles.length + ' 篇' : '暂无';
    if (artBody) {
      artBody.innerHTML = articles.length
        ? articles
            .map(
              (a) =>
                '<div class="ws-context-item">' +
                  '<div class="ws-context-item-head">' +
                    '<strong>' + esc(a.title) + ' <span class="badge diff-' + esc(a.difficulty) + '">' + esc(a.difficulty) + '</span></strong>' +
                    '<button type="button" class="btn-ghost btn-sm" data-lp-click="speakWordSprintText" data-lp-args="' + lpJsonArgs([a.matchEn]) + '">朗读</button>' +
                  '</div>' +
                  '<div>' + wsHighlightWord(a.excerptEn, entry.word) + '</div>' +
                  (a.matchZh ? '<div class="small muted">' + esc(a.matchZh) + '</div>' : '') +
                '</div>',
            )
            .join('')
        : '<div class="small muted">当前绘本库暂无直接包含该词的段落，可结合左侧例句与下方搭配记忆。</div>';
    }

    const phrases = Array.isArray(fullEntry.phrases) ? fullEntry.phrases : [];
    const related = Array.isArray(data && data.relatedWords) ? data.relatedWords : [];
    if (extraCount) extraCount.textContent = (phrases.length + related.length) + ' 项';
    if (extraBody) {
      const phraseHtml =
        '<div><h4>常用搭配与短语</h4>' +
        (phrases.length
          ? '<ul class="wordlist-phrases">' +
            phrases
              .slice(0, 6)
              .map((p) => '<li><strong>' + esc(p.phrase) + '</strong><span>' + esc(p.mean) + '</span></li>')
              .join('') +
            '</ul>'
          : '<div class="small muted">暂无常见搭配记录</div>') +
        '</div>';

      const relatedHtml =
        '<div><h4>同前缀 / 关联词快跳</h4>' +
        (related.length
          ? '<div class="ws-chip-list">' +
            related
              .map(
                (r) =>
                  '<button type="button" class="ws-related-chip" data-lp-click="jumpWordSprintTo" data-lp-args="' + lpJsonArgs([r.word]) + '"><strong>' + esc(r.word) + '</strong> ' +
                    '<span class="muted">' + esc(r.mean || '') + '</span></button>',
              )
              .join('') +
            '</div>'
          : '<div class="small muted">暂无关联词</div>') +
        '</div>';

      extraBody.innerHTML = phraseHtml + relatedHtml;
    }
  } catch (err) {
    if (reqId !== wordSprintState.contextRequestId) return;
    if (sentBody) sentBody.innerHTML = '<div class="small muted">上下文加载失败</div>';
  }
}

function setWordSprintStage(stage) {
  wordSprintState.stage = stage || 'all';
  const seg = $id('wsStageSeg');
  if (seg && seg.querySelectorAll) {
    for (const btn of seg.querySelectorAll('button')) {
      btn.classList.toggle('active', btn.dataset.stage === wordSprintState.stage);
    }
  }
  fetchWordSprintPage(1, 0);
}

/** Keeps the mode segment buttons in sync with the persisted state (the
 *  static HTML marks smart as active, but the saved preference wins). */
function wsSyncModeButtons() {
  const seg = $id('wsModeSeg');
  if (seg && seg.querySelectorAll) {
    for (const btn of seg.querySelectorAll('button')) {
      btn.classList.toggle('active', btn.dataset.mode === wordSprintState.mode);
    }
  }
}

function setWordSprintMode(mode) {
  wordSprintState.mode = WORD_SPRINT_MODES.includes(mode) ? mode : 'smart';
  try {
    localStorage.setItem('lp_ws_mode', wordSprintState.mode);
  } catch (err) {
    console.warn('word sprint mode persist failed:', err && err.message ? err.message : err);
  }
  wordSprintState.smartExhausted = false;
  wsSyncModeButtons();
  fetchWordSprintPage(1, 0);
}

function filterWordSprintLetter(letter) {
  wordSprintState.letter = /^[a-z]$/.test(String(letter || '')) ? letter : '';
  fetchWordSprintPage(1, 0);
}

function onWordSprintSearchInput() {
  if (wordSprintState.searchTimer) clearTimeout(wordSprintState.searchTimer);
  wordSprintState.searchTimer = setTimeout(() => {
    const input = $id('wsSearchInput');
    wordSprintState.query = input ? String(input.value || '').trim() : '';
    fetchWordSprintPage(1, 0);
  }, 240);
}

function jumpWordSprintTo(word) {
  const input = $id('wsSearchInput');
  if (input) input.value = word;
  wordSprintState.query = word;
  wordSprintState.letter = '';
  fetchWordSprintPage(1, 0);
}

function stepWordSprint(delta) {
  if (!wordSprintState.items.length) return;
  if (wordSprintState.mode === 'random' && wordSprintState.items.length > 1) {
    wordSprintState.index = Math.floor(Math.random() * wordSprintState.items.length);
    renderWordSprintCurrent();
    return;
  }
  const next = wordSprintState.index + (Number(delta) || 0);
  if (next >= wordSprintState.items.length) {
    if (wordSprintState.mode === 'smart') {
      // Pool exhausted: refetching drops the words seen today and rotates in
      // the next unseen slice, so the queue never dead-ends.
      fetchWordSprintPage(1, 0);
      return;
    }
    const totalPages = Math.max(1, Math.ceil(wordSprintState.total / wordSprintState.pageSize));
    if (wordSprintState.page < totalPages) {
      fetchWordSprintPage(wordSprintState.page + 1, 0);
    } else {
      fetchWordSprintPage(1, 0);
    }
    return;
  }
  if (next < 0) {
    if (wordSprintState.page > 1) {
      fetchWordSprintPage(wordSprintState.page - 1, 'last');
    }
    return;
  }
  wordSprintState.index = next;
  renderWordSprintCurrent();
}

function openWordSprintLessonInDictation(lessonId) {
  if (!lessonId || typeof state !== 'object' || !Array.isArray(state.lessons)) return;
  const idx = state.lessons.findIndex((l) => l && l.id === lessonId);
  if (idx >= 0 && typeof openLesson === 'function') {
    openLesson(idx, 'dictation');
    return;
  }
  if (typeof switchTabByName === 'function') switchTabByName('dictation');
}

function rateWordSprint(rating) {
  const entry = wsCurrentEntry();
  if (!entry) return;
  const scoreMap = { 1: 40, 2: 70, 3: 85, 4: 98 };
  const labelMap = { 1: '忘记 · 今天再练', 2: '模糊 · 短期巩固', 3: '记住 · 正常间隔', 4: '秒杀 · 延长间隔' };
  if (typeof fsrsScheduleLocalCard === 'function') {
    const next = fsrsScheduleLocalCard('vocab:' + entry.word.toLowerCase(), scoreMap[rating] || 85, {
      itemType: 'vocab',
      label: entry.word,
    });
    if (typeof showRetentionToast === 'function') {
      showRetentionToast(entry.word + ' · ' + (labelMap[rating] || '') + '（下次 ' + next.dueDate + '）');
    }
  }
  renderWordSprintStats();
  stepWordSprint(1);
}

function toggleWordSprintMeaning() {
  wordSprintState.hideMeaning = !wordSprintState.hideMeaning;
  const btn = $id('wsToggleMeaningBtn');
  if (btn) btn.textContent = wordSprintState.hideMeaning ? '显示释义' : '隐藏释义';
  renderWordSprintCurrent();
}

function toggleWordSprintSpell() {
  wordSprintState.spellOpen = !wordSprintState.spellOpen;
  const box = $id('wsSpellBox');
  if (box) box.hidden = !wordSprintState.spellOpen;
  if (wordSprintState.spellOpen) {
    const input = $id('wsSpellInput');
    if (input) input.focus();
  }
}

function checkWordSprintSpell() {
  const entry = wsCurrentEntry();
  const input = $id('wsSpellInput');
  const fb = $id('wsSpellFeedback');
  if (!entry || !input || !fb) return;
  const typed = String(input.value || '').trim().toLowerCase();
  const target = entry.word.trim().toLowerCase();
  if (!typed) return;
  if (typed === target) {
    fb.textContent = '✓ 拼写完全正确';
    if (fb.style) fb.style.color = 'var(--green, #10b981)';
  } else {
    fb.textContent = '✗ 正确拼写为：' + entry.word;
    if (fb.style) fb.style.color = 'var(--red, #e5484d)';
  }
}

function bookmarkWordSprintCurrent() {
  const entry = wsCurrentEntry();
  if (!entry) return;
  if (typeof recordWordbookMistakes === 'function') {
    recordWordbookMistakes([{ t: 'sub', exp: entry.word }]);
  }
  const btn = $id('wsBookmarkBtn');
  if (btn) {
    btn.textContent = '已加入生词本 ✓';
    setTimeout(() => {
      if (btn) btn.textContent = '加入生词本';
    }, 1500);
  }
}

function speakWordSprintText(text) {
  if (!text) return;
  if (typeof speakWord === 'function') {
    speakWord(text);
    return;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    window.speechSynthesis.speak(u);
  }
}

function speakWordSprintCurrent() {
  const entry = wsCurrentEntry();
  if (entry) speakWordSprintText(entry.word);
}

function onWordSprintKeydown(event) {
  const tab = $id('tab-wordsprint');
  const cetTab = $id('tab-cetsprint');
  const active = (tab && tab.classList.contains('active')) || (cetTab && cetTab.classList.contains('active'));
  if (!active) return;
  const tag = event.target && event.target.tagName ? event.target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepWordSprint(1);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepWordSprint(-1);
  } else if (event.key === ' ') {
    event.preventDefault();
    speakWordSprintCurrent();
  } else if (event.key >= '1' && event.key <= '4') {
    event.preventDefault();
    rateWordSprint(Number(event.key));
  }
}
