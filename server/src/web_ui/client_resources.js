/* ==========================================================================
   LinguaPulse Cloud Portal — resource scripts
   Overview dashboard, CEFR vocabulary browser, graded story reader and the
   daily practice pack. Requires client_core.js to be loaded first.
   ========================================================================== */

const resourceState = {
  vocab: { level: '', track: '', q: '', offset: 0, limit: 24, total: 0, showExamples: true, mode: 'browse', items: [], drillIdx: 0, drillStreak: 0, drillChecked: false },
  stories: { level: '', topic: '', q: '', rate: 0.95, current: null, sentenceIdx: 0, showTranslation: true, speaking: false, autoPlaying: false, limit: 24, offset: 0, total: 0, items: [], loading: false },
  daily: null,
  dailyLoading: false,
  dailyRequestId: 0,
  leaderboard: {
    items: [],
    me: null,
    total: 0,
    metric: 'xp',
    loading: false,
    requestId: 0,
    loaded: false,
    error: '',
  },
};
const resourceCache = new Map();
function cachedApi(url) {
  if (resourceCache.has(url)) return Promise.resolve(resourceCache.get(url));
  return api(url).then((data) => {
    if (resourceCache.size >= 40) resourceCache.delete(resourceCache.keys().next().value);
    resourceCache.set(url, data);
    return data;
  });
}

/* ---------- Overview dashboard ---------- */
function openTrackFromHome(track) {
  // 考试赛道现在有专属词库（GRE / 托福），直接进入对应的速记筛选。
  if ((track === 'toefl' || track === 'gre') && typeof openWordSprintStage === 'function') {
    openWordSprintStage(track);
    return;
  }
  if (typeof setLessonTrack === 'function') setLessonTrack(track);
  switchTabByName('curriculum');
}

/* ---------- Course expansion: turn a picture book into a dictation lesson ---------- */

let storyLessonOptionsLoaded = false;

async function loadStoryLessonOptions() {
  if (storyLessonOptionsLoaded) return;
  const select = $id('storyLessonSelect');
  if (!select) return;
  storyLessonOptionsLoaded = true;
  try {
    const data = await cachedApi('/api/resources/stories?limit=40');
    const items = Array.isArray(data && data.items) ? data.items : [];
    select.innerHTML =
      '<option value="">选择绘本…</option>' +
      items
        .map(function (item) {
          return (
            '<option value="' + esc(item.id) + '">' +
            esc((item.title || item.id) + ' · ' + (item.level || '')) +
            '</option>'
          );
        })
        .join('');
  } catch (err) {
    storyLessonOptionsLoaded = false;
    console.warn('story lesson options failed:', err && err.message ? err.message : err);
  }
}

async function generateStoryLesson() {
  const select = $id('storyLessonSelect');
  const id = select ? String(select.value || '') : '';
  const hint = $id('storyLessonHint');
  if (!id) {
    toast('请先选择一本绘本', 'warn');
    return;
  }
  try {
    const data = await api('/api/resources/stories/' + encodeURIComponent(id) + '/lesson');
    const items = Array.isArray(data && data.items) ? data.items : [];
    if (!items.length) {
      toast('这本绘本没有可用句子', 'warn');
      return;
    }
    const existing = new Set((state.lessons || []).map(function (lesson) { return lesson.id; }));
    const fresh = items.filter(function (item) { return !existing.has(item.id); });
    state.lessons = [...(state.lessons || []), ...fresh];
    if (typeof resetLessonFilters === 'function') resetLessonFilters();
    else if (typeof renderLessonList === 'function') renderLessonList();
    if (state.token) {
      for (const lesson of fresh) {
        api('/api/lessons', { method: 'POST', body: lesson }).catch(function (err) {
          console.warn('save generated lesson failed:', err && err.message ? err.message : err);
        });
      }
    }
    if (hint) {
      hint.textContent =
        '已生成 ' + fresh.length + ' 句（' + (data.title || id) + '）' +
        (state.token ? '，并保存到我的课程。' : '，登录后可保存到我的课程。');
    }
    toast('已生成 ' + fresh.length + ' 句精听课', 'ok');
  } catch (err) {
    toast('生成失败：' + (err && err.message ? err.message : '请稍后重试'), 'error');
  }
}

function openFeaturedStory(id) {
  switchTabByName('stories');
  openStory(id);
}

/** Loads and renders published site announcements in the overview tab. */
async function loadPublicAnnouncements() {
  const box = $id('overviewAnnouncements');
  if (!box) return;
  try {
    const data = await api('/api/announcements?limit=5');
    const items = Array.isArray(data.items) ? data.items : [];
    if (!items.length) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    const typeLabels = { info: '通知', tip: '提示', warn: '重要提醒' };
    const typeIcons = { info: lpIcon('chat', 13), tip: lpIcon('bulb', 13), warn: lpIcon('bolt', 13) };
    const html = items.map(function (item) {
      const type = ['info', 'tip', 'warn'].includes(item.type) ? item.type : 'info';
      const date = item.publishedAt || item.createdAt;
      const parsed = new Date(date);
      const dateText = Number.isNaN(parsed.getTime())
        ? ''
        : parsed.getFullYear() + '-' + String(parsed.getMonth() + 1).padStart(2, '0') + '-' +
          String(parsed.getDate()).padStart(2, '0');
      const body = esc(item.content || '').replace(/\r?\n/g, '<br />');
      return '<article class="announce-card is-' + type + '">' +
        '<div class="announce-head">' +
          '<span class="announce-type">' + (typeIcons[type] || lpIcon('chat', 13)) + ' ' + esc(typeLabels[type] || type) + '</span>' +
          (item.pinned ? '<span class="announce-pin">置顶</span>' : '') +
          '<span class="announce-date">' + esc(dateText) + '</span>' +
        '</div>' +
        '<h3 class="announce-title">' + esc(item.title || '') + '</h3>' +
        '<div class="announce-body">' + body + '</div>' +
      '</article>';
    }).join('');
    box.innerHTML = '<div class="sec-head"><span class="sec-badge" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 11v2a2 2 0 0 0 2 2h1l5 4V5L6 9H5a2 2 0 0 0-2 2z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>' +
      '</span><div><h2>站点公告</h2><p class="sub">来自管理团队的最新通知与学习提示。</p></div></div>' +
      '<div class="announce-list">' + html + '</div>';
    box.hidden = false;
  } catch (err) {
    console.warn('Failed to load announcements:', err);
  }
}

function renderRetentionCockpit() {
  const dueEl = $id('rcDueCount');
  const dueSub = $id('rcDueSub');
  const schedEl = $id('rcTotalScheduled');
  const wbEl = $id('rcWordbookCount');
  const pctEl = $id('rcGoalPct');
  const fillEl = $id('rcGoalFill');
  const hintEl = $id('rcGoalHint');
  if (!dueEl) return;

  const today = new Date().toISOString().slice(0, 10);
  const cards = typeof loadFsrsCards === 'function' ? loadFsrsCards() : {};
  const entries = Object.values(cards);
  const dueCount = entries.filter((c) => !c.dueDate || c.dueDate <= today).length;
  const reviewedToday = entries.filter((c) => c.lastReviewedAt === today).length;

  let wbCount = 0;
  try {
    const wb = JSON.parse(localStorage.getItem('lp_wordbook_v1') || '[]');
    if (Array.isArray(wb)) wbCount = wb.length;
  } catch {}

  dueEl.textContent = dueCount + ' 词';
  if (dueSub) {
    dueSub.textContent = dueCount > 0 ? '点击立即清零今日复习 →' : '今日到期已清空，去刷新词吧 →';
  }
  if (schedEl) schedEl.textContent = entries.length + ' 词已调度';
  if (wbEl) wbEl.textContent = wbCount + ' 词';

  // Daily goal: 10 word/sentence reviews per day for 100% habit bar.
  const prog = state.progress;
  const todayAttempts = prog && typeof prog.todayAttempts === 'number' ? prog.todayAttempts : 0;
  const doneUnits = reviewedToday + todayAttempts;
  const pct = Math.min(100, Math.round((doneUnits / 10) * 100));
  if (pctEl) pctEl.textContent = pct + '%';
  if (fillEl) fillEl.style.width = pct + '%';
  if (hintEl) {
    hintEl.textContent = pct >= 100
      ? '今日学习闭环已达成！保持连续打卡，记忆留存率持续攀升。'
      : '今日已完成 ' + doneUnits + ' / 10 次练习，再完成 ' + Math.max(1, 10 - doneUnits) + ' 次即可点亮今日满格习惯。';
  }
}

function openWordSprintDue() {
  if (typeof wordSprintState === 'object' && wordSprintState) {
    wordSprintState.mode = 'due';
  }
  switchTabByName('wordsprint');
}

async function loadOverview() {
  loadPublicAnnouncements();
  renderOverviewBriefing();
  renderRetentionCockpit();
  loadLeaderboard();
  const bizMeta = $id('overviewBusinessMeta');
  if (bizMeta && Array.isArray(state.lessons) && state.lessons.length) {
    const bizCount = state.lessons.filter((lesson) => lesson && lesson.track === 'business').length;
    if (bizCount > 0) {
      bizMeta.textContent = bizCount + ' 句商务课程 · B2–C1 · 谈判 / 评审 / 高管沟通';
    }
  }
  const tracks = [
    { id: 'daily_spoken', tone: 'is-teal', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>', badge: 'A2–B1', title: '日常口语交流', desc: '点餐、机场出行、酒店入住、电话改期与生活高频连读' },
    { id: 'business', tone: 'is-blue', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>', badge: 'B2–C1', title: '复杂商务对话', desc: '预算对齐、商务谈判、架构评审、异议处理与高管沟通' },
    { id: 'toefl', tone: 'is-indigo', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>', badge: 'B2–C1', title: 'TOEFL 核心词汇', desc: '托福核心词沉浸速记：4 选 1 双向测验 + 例句与绘本联动' },
    { id: 'gre', tone: 'is-violet', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>', badge: 'C1', title: 'GRE 核心词汇', desc: 'GRE 高阶核心词沉浸速记：FSRS 调度 + 搭配与例句' },
  ];
  const tracksEl = $id('overviewTracks');
  if (tracksEl) {
    tracksEl.innerHTML = tracks.map((t) =>
      '<button class="track-card" data-lp-click="openTrackFromHome" data-lp-args="' + lpJsonArgs([t.id]) + '">' +
        '<span class="track-card-top">' +
          '<span class="track-ico-badge ' + t.tone + '" aria-hidden="true">' + t.svg + '</span>' +
          '<span class="badge diff-' + esc(t.badge.split('–')[0]) + '">' + esc(t.badge) + '</span>' +
        '</span>' +
        '<span class="track-title">' + esc(t.title) + '</span>' +
        '<span class="track-desc">' + esc(t.desc) + '</span>' +
      '</button>').join('');
  }

  try {
    const [data, storyData] = await Promise.all([
      api('/api/resources/overview'),
      cachedApi('/api/resources/stories?limit=12'),
    ]);
    const vocab = data.vocabulary || {};
    const stories = data.stories || {};
    const vocabTotal = ['A2', 'B1', 'B2', 'C1'].reduce((sum, key) => sum + (Number(vocab[key]) || 0), 0);
    const curriculumTotal = Number(data.curriculum) || 0;
    const storiesTotal = Number(stories.total) || 0;
    const heroStatText = $id('heroStatText');
    if (heroStatText) {
      heroStatText.textContent = curriculumTotal + ' 句成人/TOEFL/GRE 精听课程 · ' + vocabTotal +
        ' 个分级词汇 · ' + storiesTotal + ' 篇双语插画绘本 · 14 天时间衰减与难度校准的云端能力档案。';
    }
    const vocabSub = $id('overviewVocabSub');
    if (vocabSub) vocabSub.textContent = vocabTotal + ' 词 · 音标释义 + 听音默写训练';
    const storiesSub = $id('overviewStoriesSub');
    if (storiesSub) storiesSub.textContent = storiesTotal + ' 篇双语插画绘本 · 点词查义 + 页内跟读';
    const versionMeta = $id('contentVersionMeta');
    if (versionMeta && data.contentVersion) {
      versionMeta.textContent = '内容库 v' + data.contentVersion;
    }
    const cards = [
      {
        tone: 'is-blue',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
        num: data.curriculum ?? 0, label: '内置分级课程',
        tab: 'curriculum', bars: ['#2563eb', '#4f46e5', '#38bdf8'],
        legend: '日常 · 商务 · TOEFL · GRE',
      },
      {
        tone: 'is-teal',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/></svg>',
        num: (vocab.A2 || 0) + (vocab.B1 || 0) + (vocab.B2 || 0) + (vocab.C1 || 0),
        label: 'CEFR 分级词条', tab: 'vocabulary',
        bars: ['#0d9488', '#2563eb', '#4f46e5', '#7c3aed'],
        legend: `A2 ${vocab.A2 || 0} · B1 ${vocab.B1 || 0} · B2 ${vocab.B2 || 0} · C1 ${vocab.C1 || 0}`,
      },
      {
        tone: 'is-amber',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a4 4 0 0 0-4 4 4 4 0 0 0-4-4z"/></svg>',
        num: stories.total ?? 0, label: '分级绘本故事',
        tab: 'stories', bars: ['#f59e0b', '#ef4444', '#ec4899'],
        legend: `A2 ${stories.byLevel?.A2 || 0} · B1 ${stories.byLevel?.B1 || 0} · B2 ${stories.byLevel?.B2 || 0} · C1 ${stories.byLevel?.C1 || 0}`,
      },
      {
        tone: 'is-emerald',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 15l2 2 4-4"/></svg>',
        num: 3, label: '每日精选练习',
        tab: 'daily', bars: ['#10b981', '#34d399'],
        legend: '每天更新 · 同步到手机',
      },
    ];
    $id('resourceOverview').innerHTML = cards.map((c) =>
      '<button class="resource-card" data-lp-click="switchTabByName" data-lp-args="' + lpJsonArgs([c.tab]) + '">' +
        '<span class="r-top">' +
          '<span class="r-ico ' + c.tone + '" aria-hidden="true">' + c.svg + '</span>' +
          '<span class="r-go" aria-hidden="true">' + lpIcon('arrowRight', 16) + '</span>' +
        '</span>' +
        '<span class="r-num">' + c.num + '</span>' +
        '<span class="r-label">' + c.label + '</span>' +
        '<span class="r-bar" aria-hidden="true">' + c.bars.map(() => '<span></span>').join('') + '</span>' +
        '<span class="level-legend"><span>' + c.legend + '</span></span>' +
      '</button>').join('');

    const featuredEl = $id('overviewStories');
    if (featuredEl) {
      const picks = (storyData.items || []).filter((s) => s.coverImage).slice(0, 4);
      featuredEl.innerHTML = picks.map((s) =>
        '<button class="fstory-card" data-lp-click="openFeaturedStory" data-lp-args="' + lpJsonArgs([s.id]) + '">' +
          '<img class="fstory-cover" src="' + esc(s.coverImage) + '" loading="lazy" decoding="async" alt="" />' +
          '<div class="fstory-body">' +
            '<div class="row" style="gap:6px;">' +
              '<span class="badge diff-' + esc(s.level) + '">' + esc(s.level) + '</span>' +
              '<span class="fstory-meta">' + s.sentenceCount + ' 页 · ' + (s.wordCount || 0) + ' 词</span>' +
            '</div>' +
            '<div class="fstory-title">' + esc(s.titleZh || s.title) + '</div>' +
            '<div class="fstory-meta">' + esc(s.title) + '</div>' +
          '</div>' +
        '</button>').join('');
    }

    const suggestion = $id('overviewSuggestion');
    const level = $id('heroCefr').textContent;
    suggestion.innerHTML =
      '<div class="callout tip">当前云端等级 <strong>' + esc(level === '--' ? '未评估' : level) + '</strong>。' +
      '推荐路径：① 完成今日 3 句精听 → ② 在词汇库「默写训练」刷 5 词 → ③ 精读 1 篇双语绘本并页内跟读。</div>' +
      '<div class="row">' +
        '<button class="btn-primary btn-sm" data-lp-click="switchTabByName" data-lp-args="[&quot;daily&quot;]">开始今日一练</button>' +
        '<button class="btn-outline btn-sm" data-lp-click="openTrackFromHome" data-lp-args="[&quot;business&quot;]">练商务/备考</button>' +
        '<button class="btn-ghost btn-sm" data-lp-click="openOnboarding">4 步新手引导</button>' +
        '<button class="btn-ghost btn-sm" data-lp-click="switchTabByName" data-lp-args="[&quot;profile&quot;]">查看档案</button>' +
      '</div>';
  } catch (err) {
    $id('resourceOverview').innerHTML =
      '<div class="empty-state">资源总览加载失败：' + esc(err.message) + '</div>';
  }
}

/* ---------- Overview briefing: business KPI strip ---------- */
function renderOverviewBriefing() {
  const cefrEl = $id('ovCefr');
  if (!cefrEl) return;
  const hint = $id('ovBriefHint');
  const xpEl = $id('ovXp');
  const streakEl = $id('ovStreak');
  const masteredEl = $id('ovMastered');
  if (!state.token) {
    cefrEl.textContent = '—';
    if (xpEl) xpEl.textContent = '—';
    if (streakEl) streakEl.textContent = '—';
    if (masteredEl) masteredEl.textContent = '—';
    if (hint) {
      hint.textContent = '登录后自动汇总你的 CEFR 等级、累计 XP、连续打卡与已掌握句子；未登录也可直接开始今日一练。';
    }
    return;
  }
  const progress = state.progress && typeof state.progress === 'object' ? state.progress : {};
  const heroCefr = $id('heroCefr');
  const levelText = heroCefr ? String(heroCefr.textContent || '').trim() : '';
  cefrEl.textContent = levelText && levelText !== '--' ? levelText : '待评估';
  if (xpEl) xpEl.textContent = String(Number(progress.totalXp) || 0);
  if (streakEl) streakEl.textContent = (Number(progress.streakDays) || 0) + ' 天';
  if (masteredEl) {
    masteredEl.textContent = String(
      Array.isArray(progress.completedSentenceIds) ? progress.completedSentenceIds.length : 0,
    );
  }
  if (hint) {
    hint.textContent = '云端实时汇总你的 CEFR 等级、累计 XP、连续打卡与已掌握句子，跨端保持一致。';
  }
}

function scrollToLeaderboard() {
  const board = $id('overviewLeaderboard');
  if (board && typeof board.scrollIntoView === 'function') {
    board.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/* ---------- Leaderboard ---------- */
function sortLeaderboardItems(items, metric) {
  const list = Array.isArray(items) ? [...items] : [];
  return list.sort((left, right) => {
    if (metric === 'streak') {
      return (Number(right.streakDays) || 0) - (Number(left.streakDays) || 0) ||
        (Number(right.totalXp) || 0) - (Number(left.totalXp) || 0) ||
        (Number(right.masteredCount) || 0) - (Number(left.masteredCount) || 0) ||
        String(left.username || '').localeCompare(String(right.username || ''));
    }
    return (Number(right.totalXp) || 0) - (Number(left.totalXp) || 0) ||
      (Number(right.masteredCount) || 0) - (Number(left.masteredCount) || 0) ||
      (Number(right.streakDays) || 0) - (Number(left.streakDays) || 0) ||
      String(left.username || '').localeCompare(String(right.username || ''));
  });
}

function setLeaderboardMetric(metric) {
  const next = metric === 'streak' ? 'streak' : 'xp';
  const st = resourceState.leaderboard;
  if (st.metric === next && st.loaded) return;
  st.metric = next;
  document.querySelectorAll('#ovLeaderboardSeg button').forEach((button) => {
    button.classList.toggle('active', button.dataset.metric === next);
  });
  loadLeaderboard();
}

async function loadLeaderboard() {
  const st = resourceState.leaderboard;
  if (!st) return;
  st.loading = true;
  const requestId = ++st.requestId;
  st.error = '';
  const box = $id('overviewLeaderboardList');
  if (box && !st.items.length) {
    box.innerHTML =
      '<div class="skeleton" style="height:44px; margin-bottom:8px;"></div>' +
      '<div class="skeleton" style="height:44px; margin-bottom:8px;"></div>' +
      '<div class="skeleton" style="height:44px;"></div>';
  }
  try {
    const metric = st.metric === 'streak' ? 'streak' : 'xp';
    const data = await api('/api/leaderboard?limit=10&metric=' + metric);
    if (requestId !== st.requestId) return;
    if (data.metric === 'streak' || data.metric === 'xp') {
      st.metric = data.metric;
      document.querySelectorAll('#ovLeaderboardSeg button').forEach((button) => {
        button.classList.toggle('active', button.dataset.metric === st.metric);
      });
    }
    st.items = Array.isArray(data.items) ? data.items : [];
    st.me = data.me && typeof data.me === 'object' ? data.me : null;
    st.total = Number(data.total) || 0;
    st.loaded = true;
    st.loading = false;
    renderLeaderboard();
  } catch (err) {
    if (requestId !== st.requestId) return;
    st.loading = false;
    st.error = err && err.message ? err.message : '排行榜加载失败';
    console.warn('加载排行榜失败:', st.error);
    renderLeaderboard();
  }
}

function renderLeaderboardRow(item, rank, metric, isMe) {
  const color = /^#[0-9a-fA-F]{6}$/.test(String(item.avatarColor || '')) ? item.avatarColor : '#2456d8';
  const name = String(item.displayName || item.username || '学习者');
  const initial = (Array.from(name.trim())[0] || '学').toUpperCase();
  const numericRank = Number(rank) || 0;
  const topClass = numericRank >= 1 && numericRank <= 3 ? ' is-top is-top-' + numericRank : '';
  const cefr = String(item.cefrLevel || '');
  const mastered = Number(item.masteredCount) || 0;
  const average = Number(item.averageScore) || 0;
  const xp = Number(item.totalXp) || 0;
  const streak = Number(item.streakDays) || 0;
  return '<div class="biz-rank-row' + (isMe ? ' is-me' : '') + topClass + '">' +
    '<span class="biz-rank-no" aria-label="第 ' + (numericRank > 0 ? numericRank : '—') + ' 名">' +
      (numericRank > 0 ? String(numericRank) : '·') + '</span>' +
    '<span class="biz-rank-avatar" style="background:' + esc(color) + '" aria-hidden="true">' + esc(initial) + '</span>' +
    '<span class="biz-rank-main">' +
      '<span class="biz-rank-name">' +
        '<span>' + esc(name) + '</span>' +
        (isMe ? '<span class="biz-me-tag">我</span>' : '') +
        (cefr ? '<span class="badge diff-' + esc(cefr) + '">' + esc(cefr) + '</span>' : '') +
      '</span>' +
      '<span class="biz-rank-sub">@' + esc(item.username || 'learner') + ' · 已掌握 ' + mastered + ' 句 · 均分 ' + average + '</span>' +
    '</span>' +
    '<span class="biz-rank-value">' + esc(metric === 'streak' ? streak + ' 天' : xp + ' XP') +
      '<small>' + esc(metric === 'streak' ? '累计 ' + xp + ' XP' : '连续 ' + streak + ' 天') + '</small>' +
    '</span>' +
  '</div>';
}

function renderLeaderboard() {
  const box = $id('overviewLeaderboardList');
  if (!box) return;
  const st = resourceState.leaderboard;
  const meta = $id('overviewLeaderboardMeta');
  const metric = st.metric === 'streak' ? 'streak' : 'xp';
  if (st.error && !st.items.length) {
    box.innerHTML = '<div class="empty-state">排行榜加载失败：' + esc(st.error) +
      '<div style="margin-top:10px;"><button type="button" class="btn-outline btn-sm" data-lp-click="loadLeaderboard">重新加载</button></div></div>';
    return;
  }
  if (st.loading && !st.items.length) return;
  if (!st.items.length) {
    box.innerHTML = '<div class="empty-state">暂无排行榜数据，完成一次训练后即可上榜。</div>';
    if (meta) meta.textContent = '完成一次训练后即可上榜';
    return;
  }
  const sorted = sortLeaderboardItems(st.items, metric);
  const meId = st.me && st.me.id ? String(st.me.id) : '';
  const rows = sorted.map((item, index) => {
    const rank = Number(item.rank) || index + 1;
    return renderLeaderboardRow(
      item,
      rank,
      metric,
      Boolean(item.isMe) || (meId !== '' && String(item.id) === meId),
    );
  });
  const hasMe = sorted.some(
    (item) => Boolean(item.isMe) || (meId !== '' && String(item.id) === meId),
  );
  if (st.me && meId && !hasMe) {
    rows.push(renderLeaderboardRow(st.me, Number(st.me.rank) || 0, metric, true));
  }
  box.innerHTML = rows.join('');
  if (meta) {
    meta.textContent = (Number(st.total) || sorted.length) + ' 位学习者参与 · ' +
      (metric === 'streak' ? '按连续打卡天数排序' : '按累计 XP 排序');
  }
}

function openBusinessVocab() {
  const list = $id('vocabList');
  if (list) list.dataset.loaded = '1';
  if (typeof setVocabTrack === 'function') setVocabTrack('business');
  switchTabByName('vocabulary');
}

/* ---------- Vocabulary ---------- */
async function loadVocabulary() {
  const { level, track, q, offset, limit } = resourceState.vocab;
  const list = $id('vocabList');
  list.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  try {
    const params = new URLSearchParams({
      level, track, q, offset: String(offset), limit: String(limit),
    });
    const data = await cachedApi('/api/resources/vocabulary?' + params.toString());
    resourceState.vocab.total = data.total;
    resourceState.vocab.items = data.items || [];
    resourceState.vocab.drillIdx = 0;
    resourceState.vocab.drillChecked = false;
    renderVocabulary(resourceState.vocab.items);
    if (resourceState.vocab.mode === 'drill') renderVocabDrill();
  } catch (err) {
    list.innerHTML = '<div class="empty-state">词汇加载失败：' + esc(err.message) + '</div>';
  }
}

function setVocabMode(mode) {
  resourceState.vocab.mode = mode;
  document.querySelectorAll('#vocabModeSeg button').forEach((b) =>
    b.classList.toggle('active', b.dataset.vmode === mode));
  const isDrill = mode === 'drill';
  $id('vocabDrillPanel').style.display = isDrill ? 'block' : 'none';
  $id('vocabList').style.display = isDrill ? 'none' : 'block';
  $id('vocabExBtn').style.display = isDrill ? 'none' : '';
  const pag = document.querySelector('#tab-vocabulary .pagination');
  if (pag) pag.style.display = isDrill ? 'none' : '';
  if (isDrill) renderVocabDrill(true);
}

function renderVocabDrill(autoSpeak = false) {
  const panel = $id('vocabDrillPanel');
  const items = resourceState.vocab.items || [];
  if (!items.length) {
    panel.innerHTML = '<div class="empty-state">当前筛选下没有可练习的词汇，请切换等级或关键词。</div>';
    return;
  }
  const idx = resourceState.vocab.drillIdx % items.length;
  resourceState.vocab.drillIdx = idx;
  resourceState.vocab.drillChecked = false;
  const v = items[idx];
  panel.innerHTML =
    '<div class="drill-top">' +
      '<div class="row" style="gap:8px;">' +
        '<span class="badge diff-' + esc(v.level) + '">' + esc(v.level) + '</span>' +
        '<span class="vocab-pos">' + esc(v.pos) + '</span>' +
        '<span class="small muted">第 ' + (idx + 1) + ' / ' + items.length + ' 词</span>' +
      '</div>' +
      '<span class="pill">' + lpIcon('flame', 13) + ' 连对 <b style="margin-left:4px; color:var(--emerald);">' + resourceState.vocab.drillStreak + '</b></span>' +
    '</div>' +
    '<div class="drill-meaning">' + esc(v.meaning) + '</div>' +
    '<div class="drill-ipa">' + esc(v.ipa || '') + '</div>' +
    '<div class="row" style="margin-bottom:10px;">' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([v.word]) + '">' + lpIcon('speaker', 14) + ' 听发音</button>' +
      '<button type="button" class="btn-ghost btn-sm" data-lp-click="revealVocabDrill">' + lpIcon('bulb', 14) + ' 看首字母</button>' +
    '</div>' +
    '<input id="vocabDrillInput" class="drill-input" type="text" placeholder="输入听到的英文单词，按 Enter 校验…" ' +
      'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ' +
      'aria-label="输入听到的英文单词并按 Enter 校验" ' +
      'data-lp-keydown="lpVocabDrillEnter" data-lp-event />' +
    '<div class="row" style="margin-top:12px;">' +
      '<button type="button" class="btn-primary" data-lp-click="checkVocabDrill">校验拼写</button>' +
      '<button type="button" class="btn-outline" data-lp-click="nextVocabDrill">下一词 →</button>' +
    '</div>' +
    '<div id="vocabDrillFeedback"></div>';
  if (autoSpeak) speakWord(v.word);
  setTimeout(() => { const inp = $id('vocabDrillInput'); if (inp) inp.focus(); }, 30);
}

function revealVocabDrill() {
  const v = (resourceState.vocab.items || [])[resourceState.vocab.drillIdx];
  const fb = $id('vocabDrillFeedback');
  if (!v || !fb) return;
  fb.innerHTML = '<div class="callout tip">提示：<b>' + esc(v.word[0]) + '</b>' + '＿'.repeat(Math.max(1, v.word.length - 1)) + '（' + v.word.length + ' 个字母）</div>';
}

function checkVocabDrill() {
  const items = resourceState.vocab.items || [];
  const v = items[resourceState.vocab.drillIdx];
  const inp = $id('vocabDrillInput');
  const fb = $id('vocabDrillFeedback');
  if (!v || !inp || !fb) return;
  const typed = inp.value.trim();
  if (!typed) { inp.focus(); return; }
  const ok = typed.toLowerCase() === v.word.toLowerCase();
  if (resourceState.vocab.drillChecked && ok) { nextVocabDrill(); return; }
  resourceState.vocab.drillChecked = true;
  if (typeof logLearningEvent === 'function') {
    logLearningEvent('vocab_practice', {
      contentId: v.word,
      title: v.word,
      detail: ok ? '拼写正确' : '拼写错误（输入：' + typed + '）',
      score: ok ? 100 : 0,
    });
  }
  if (ok) {
    resourceState.vocab.drillStreak++;
    fb.innerHTML =
      '<div class="drill-feedback ok">' + lpIcon('check', 14) + ' 拼写完全正确！<b>' + esc(v.word) + '</b> ' + esc(v.ipa || '') +
      (v.example ? '<div class="small" style="margin-top:6px; font-weight:600;">例句：' + esc(v.example) + '<br>' + esc(v.translation || '') + '</div>' : '') +
      '<div class="small muted" style="margin-top:4px;">再按一次 Enter 进入下一词</div></div>';
    speakWord(v.word);
  } else {
    resourceState.vocab.drillStreak = 0;
    fb.innerHTML =
      '<div class="drill-feedback bad">' + lpIcon('x', 14) + ' 正确拼写为 <b>' + esc(v.word) + '</b>（你输入了 ' + esc(typed) + '）' +
      (v.example ? '<div class="small" style="margin-top:6px; font-weight:600;">例句：' + esc(v.example) + '</div>' : '') +
      '</div>';
    speakWord(v.word);
  }
}

function nextVocabDrill() {
  const items = resourceState.vocab.items || [];
  if (!items.length) return;
  resourceState.vocab.drillIdx = (resourceState.vocab.drillIdx + 1) % items.length;
  renderVocabDrill(true);
}

function renderVocabulary(items) {
  const list = $id('vocabList');
  const { total, offset, limit } = resourceState.vocab;
  $id('vocabCount').textContent = `（共 ${total} 词）`;
  $id('vocabPageLabel').textContent =
    total === 0 ? '0' : `${Math.floor(offset / limit) + 1} / ${Math.max(1, Math.ceil(total / limit))}`;
  $id('vocabPrev').disabled = offset === 0;
  $id('vocabNext').disabled = offset + limit >= total;

  if (!items.length) {
    list.innerHTML = '<div class="empty-state">没有匹配的词条，换个等级或关键词试试。</div>';
    return;
  }
  list.innerHTML = items.map((v) =>
    '<div class="vocab-card">' +
      '<div class="vocab-head">' +
        '<span class="badge diff-' + esc(v.level) + '">' + esc(v.level) + '</span>' +
        '<span class="vocab-word">' + esc(v.word) + '</span>' +
        '<span class="vocab-pos">' + esc(v.pos) + '</span>' +
        '<span class="ipa" style="margin:0; color:var(--muted);">' + esc(v.ipa) + '</span>' +
        '<button class="btn-ghost btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([v.word]) + '" title="朗读单词" aria-label="朗读 ' + esc(v.word) + '">' + lpIcon('speaker', 14) + '</button>' +
        '<span class="vocab-meaning">' + esc(v.meaning) + '</span>' +
      '</div>' +
      (resourceState.vocab.showExamples
        ? '<div class="vocab-example">' + esc(v.example) + '</div>' +
          '<div class="vocab-translation">' + esc(v.translation) + '</div>'
        : '') +
      '<div class="vocab-tags">' + (v.tags || []).map((t) => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' +
    '</div>').join('');
}

/** Speaks a single word with the unified reading voice (cloud-first, same
 *  sound on every device). Vocabulary, word sprint and the wordbook share
 *  this entry point; `scene` picks the dialogue voice for conversational
 *  phrases, the reading voice otherwise. */
function speakWord(word, scene) {
  const content = String(word || '').trim();
  if (!content) return;
  if (typeof speakEnglishSentence === 'function') {
    speakEnglishSentence(content, {
      scene: scene === 'dialogue' ? 'dialogue' : 'reading',
      rate: 0.9,
    });
    return;
  }
  // Defensive fallback when client_core.js failed to load.
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(content);
  utter.lang = 'en-US';
  utter.rate = 0.9;
  if (typeof resolveEnglishVoice === 'function') {
    const voiceName =
      typeof voiceNameForScene === 'function'
        ? voiceNameForScene(scene === 'dialogue' ? 'dialogue' : 'reading')
        : '';
    const voice = resolveEnglishVoice(voiceName);
    if (voice) {
      utter.voice = voice;
      if (voice.lang) utter.lang = voice.lang;
    }
  }
  window.speechSynthesis.speak(utter);
}

let vocabTimer = 0;
function debounceVocab() {
  clearTimeout(vocabTimer);
  vocabTimer = setTimeout(() => {
    resourceState.vocab.q = $id('vocabSearch').value;
    resourceState.vocab.offset = 0;
    loadVocabulary();
  }, 200);
}

function setVocabLevel(level) {
  resourceState.vocab.level = level;
  resourceState.vocab.offset = 0;
  document.querySelectorAll('#vocabLevelSeg button').forEach((b) =>
    b.classList.toggle('active', b.dataset.level === level));
  loadVocabulary();
}

function setVocabTrack(track) {
  resourceState.vocab.track = track;
  resourceState.vocab.offset = 0;
  const select = $id('vocabTrackSelect');
  if (select && select.value !== track) select.value = track;
  loadVocabulary();
}

function toggleVocabExamples() {
  resourceState.vocab.showExamples = !resourceState.vocab.showExamples;
  loadVocabulary();
}

function vocabPage(direction) {
  const { limit, total } = resourceState.vocab;
  const next = resourceState.vocab.offset + direction * limit;
  if (next < 0 || next >= total) return;
  resourceState.vocab.offset = next;
  loadVocabulary();
}

/* ---------- Stories ---------- */
function renderStoryCard(s) {
  let progressPill = '';
  try {
    const p = Number(localStorage.getItem('lp_story_page_' + s.id) || 0);
    if (p > 0) {
      progressPill = '<span class="pill story-progress">已读 ' +
        Math.min(p + 1, s.sentenceCount) + '/' + s.sentenceCount + '</span>';
    }
  } catch (err) {
    progressPill = '';
  }
  // The card keeps one scannable line of metadata; the prose summary and the
  // source/licence credit live in the tooltip and on the reader page.
  const tooltipParts = [s.title, s.titleZh, s.summary].filter(Boolean);
  if (s.source) tooltipParts.push('来源：' + s.source);
  return '<button class="story-card" data-lp-click="openStory" data-lp-args="' + lpJsonArgs([s.id]) + '" title="' +
      esc(tooltipParts.join(' · ')) + '">' +
    '<div class="story-cover">' +
      (s.coverImage
        ? '<img class="story-cover-img" src="' + esc(s.coverImage) + '" loading="lazy" decoding="async" alt="">'
        : esc(s.coverEmoji)) +
    '</div>' +
    '<div class="story-body">' +
      '<div class="story-tags">' +
        '<span class="badge diff-' + esc(s.level) + '">' + esc(s.level) + '</span>' +
        '<span class="tag">' + esc(s.topic) + '</span>' +
      '</div>' +
      '<div class="story-title">' + esc(s.title) + '</div>' +
      '<div class="story-title-zh">' + esc(s.titleZh) + '</div>' +
      '<div class="story-meta"><span class="small muted">' + s.sentenceCount + ' 页 · ' +
        (s.wordCount || 0) + ' 词 · 约 ' + (s.readingMinutes || 1) + ' 分钟</span>' + progressPill + '</div>' +
    '</div>' +
  '</button>';
}

function renderStoryGrid() {
  const grid = $id('storyGrid');
  const pager = $id('storyPager');
  const st = resourceState.stories;
  if (!grid) return;
  if (!st.items.length) {
    grid.innerHTML = '<div class="empty-state">没有匹配的绘本，换个等级、主题或关键词试试。</div>';
  } else {
    grid.innerHTML = st.items.map(renderStoryCard).join('');
  }
  if (!pager) return;
  const remaining = Math.max(0, (Number(st.total) || 0) - st.items.length);
  if (remaining > 0) {
    pager.innerHTML = '<button type="button" class="btn-outline btn-sm" data-lp-click="loadMoreStories">加载更多（还有 ' +
      remaining + ' 篇）</button>';
  } else if (st.items.length > 0) {
    pager.innerHTML = '<span class="small muted">已显示全部 ' + st.items.length + ' 篇</span>';
  } else {
    pager.innerHTML = '';
  }
}

/**
 * Loads a page of picture books. The first page resets the grid; subsequent
 * pages append to it so the browser never has to lay out all 600+ cards at once.
 */
async function loadStories({ append = false } = {}) {
  const grid = $id('storyGrid');
  const pager = $id('storyPager');
  const st = resourceState.stories;
  if (!grid) return;
  if (append && st.loading) return;
  const requestId = (st.requestId || 0) + 1;
  st.requestId = requestId;
  st.loading = true;
  if (!append) {
    st.offset = 0;
    st.items = [];
    grid.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
    if (pager) pager.innerHTML = '';
  } else if (pager) {
    pager.innerHTML = '<span class="small muted">加载中…</span>';
  }
  try {
    const params = new URLSearchParams({
      level: st.level,
      topic: st.topic,
      q: st.q,
      limit: String(st.limit),
      offset: String(append ? st.offset : 0),
    });
    const data = await cachedApi('/api/resources/stories?' + params.toString());
    if (requestId !== st.requestId) return;
    const topicSel = $id('storyTopicSelect');
    if (topicSel && topicSel.options.length <= 1 && Array.isArray(data.topics)) {
      data.topics.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        topicSel.appendChild(opt);
      });
    }
    st.total = Number(data.total) || 0;
    const pageItems = Array.isArray(data.items) ? data.items : [];
    st.items = append ? st.items.concat(pageItems) : pageItems;
    st.offset = st.items.length;
    $id('storyCount').textContent = '（共 ' + st.total + ' 篇）';
    renderStoryGrid();
  } catch (err) {
    if (requestId !== st.requestId) return;
    if (append) {
      if (pager) pager.innerHTML = '';
      toast('加载更多绘本失败：' + err.message, 'err');
    } else {
      grid.innerHTML = '<div class="empty-state">绘本加载失败：' + esc(err.message) + '</div>';
    }
  } finally {
    if (requestId === st.requestId) st.loading = false;
  }
}

function loadMoreStories() {
  const st = resourceState.stories;
  if (st.loading || st.items.length >= st.total) return;
  loadStories({ append: true });
}

let storySearchTimer = 0;
function debounceStorySearch() {
  clearTimeout(storySearchTimer);
  storySearchTimer = setTimeout(() => {
    resourceState.stories.q = ($id('storySearch')?.value || '').trim();
    loadStories();
  }, 200);
}

function setStoryTopic(topic) {
  resourceState.stories.topic = topic;
  loadStories();
}

function setStoryRate(rate) {
  resourceState.stories.rate = rate;
  document.querySelectorAll('#storyRateSeg button').forEach((b) =>
    b.classList.toggle('active', Number(b.dataset.srate) === rate));
}

function setStoryLevel(level) {
  resourceState.stories.level = level;
  document.querySelectorAll('#storyLevelSeg button').forEach((b) =>
    b.classList.toggle('active', b.dataset.level === level));
  loadStories();
}

/** Context for the "back to story" chip shown inside the studios. */
let storyReturnContext = null;
const storyImageCache = new Set();

/** Preloads a story illustration so page turns never flash an empty frame. */
function preloadStoryImage(src) {
  if (!src || storyImageCache.has(src)) return;
  storyImageCache.add(src);
  const img = new Image();
  img.src = src;
}

async function openStory(id) {
  try {
    const data = await api('/api/resources/stories/' + encodeURIComponent(id));
    resourceState.stories.current = data.story;
    const savedPage = Number(localStorage.getItem('lp_story_page_' + id) || 0);
    resourceState.stories.sentenceIdx =
      savedPage > 0 && savedPage < data.story.sentences.length ? savedPage : 0;
    $id('storyLibrary').style.display = 'none';
    $id('storyReader').style.display = 'block';
    renderStorySkeleton();
    updateStoryPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Best-effort behaviour tracking; never blocks opening the reader.
    if (typeof logLearningEvent === 'function') {
      logLearningEvent('story_read', {
        contentId: data.story.id,
        title: data.story.title,
        detail: '打开绘本 · ' + (data.story.level || '') + (data.story.topic ? ' · ' + data.story.topic : ''),
      });
    }
  } catch (err) {
    toast('打开绘本失败：' + err.message, 'err');
  }
}

function closeStory() {
  stopStorySpeech();
  stopStoryMic();
  storyReturnContext = null;
  syncStoryChips();
  resourceState.stories.current = null;
  $id('storyReader').style.display = 'none';
  $id('storyLibrary').style.display = 'block';
}

/** Builds the reader's static skeleton once per opened story. Page turns and
 *  playback afterwards only patch text/attributes, so nothing ever flickers. */
function renderStorySkeleton() {
  const story = resourceState.stories.current;
  if (!story) return;
  const isPictureBook = story.sentences.some((s) => s.image);

  if (isPictureBook) {
    // Real picture book: one illustrated page at a time, with paging.
    $id('storyContent').innerHTML =
      '<div class="row" style="gap:12px; align-items:center; margin-bottom:14px;">' +
        '<div><h2 style="margin:0;">' + esc(story.title) + '</h2>' +
        '<div class="muted">' + esc(story.titleZh || '') + ' · ' + esc(story.level) + ' · ' + esc(story.topic) + '</div></div>' +
      '</div>' +
      '<div class="book-page">' +
        '<div class="book-image-wrap">' +
          '<img id="storyPageImg" class="book-image" src="" alt="绘本插图" ' +
            'data-lp-click="lpPlayCurrentStorySentence" title="点击朗读本页" />' +
        '</div>' +
        '<div class="book-caption">' +
          '<div id="storyPageText" class="book-text"></div>' +
          '<div id="storyPageTrans" class="book-translation" style="display:none;"></div>' +
          '<div id="storyPageKeywords" class="story-keywords" hidden></div>' +
          '<div id="storyPageTip" class="story-phonics-tip" hidden></div>' +
          '<div id="storyWordCard" class="word-inspector" hidden></div>' +
          '<div class="book-nav">' +
            '<button id="storyPrevBtn" class="btn-outline" data-lp-click="storyPrevPage">← 上一页</button>' +
            '<span id="storyPageNum" class="book-page-num"></span>' +
            '<div class="row" style="gap:6px;">' +
              '<button id="storySpeakBtn" class="btn-outline" data-lp-click="lpPlayCurrentStorySentence">' + lpIcon('speaker', 14) + ' 朗读</button>' +
              '<button id="storyShadowBtn" class="btn-primary" data-lp-click="lpToggleCurrentStoryShadow">' + lpIcon('mic', 14) + ' 跟读</button>' +
              '<button id="storyNextBtn" class="btn-outline" data-lp-click="storyNextPage">下一页 →</button>' +
            '</div>' +
          '</div>' +
          '<div id="storyShadowPanel" class="story-shadow" hidden></div>' +
        '</div>' +
      '</div>' +
      '<div class="book-credit">' + creditLine(story) + '</div>' +
      renderStoryQuizHtml(story);
  } else {
    // Fallback: text-only graded reader.
    $id('storyContent').innerHTML =
      '<h2>' + esc(story.title) + '</h2>' +
      '<div id="storyWordCard" class="word-inspector" hidden style="margin-bottom:12px;"></div>' +
      '<div id="storyShadowPanel" class="story-shadow" hidden style="margin-bottom:12px;"></div>' +
      story.sentences.map((s, i) =>
        '<div class="reader-sentence" id="rs_' + i + '">' +
          '<div class="reader-text">' + renderStoryWordsHtml(s.text) + '</div>' +
          '<div class="reader-translation" style="display:none;">' + esc(s.translation || '') + '</div>' +
          '<div class="row" style="margin-top:6px;">' +
            '<button class="btn-outline btn-sm" data-lp-click="playStorySentence" data-lp-args="' + lpJsonArgs([i]) + '" title="朗读句子" aria-label="朗读句子">' + lpIcon('speaker', 14) + '</button>' +
            '<button class="btn-primary btn-sm" data-lp-click="toggleStoryShadow" data-lp-args="' + lpJsonArgs([i]) + '">' + lpIcon('mic', 14) + ' 跟读</button>' +
          '</div>' +
        '</div>').join('') +
      '<div class="book-credit">' + creditLine(story) + '</div>' +
      renderStoryQuizHtml(story);
  }
  $id('storyProgress').innerHTML = story.sentences.map(() => '<span></span>').join('');
}

function renderStoryQuizHtml(story) {
  const quiz = Array.isArray(story?.quiz) ? story.quiz : [];
  if (!quiz.length) return '';
  return '<div class="story-quiz">' +
    '<h3>' + lpIcon('book', 17) + ' 读后理解自测（' + quiz.length + ' 题）</h3>' +
    quiz.map((q, i) =>
      '<div class="quiz-item">' +
        '<div class="quiz-q">' + (i + 1) + '. ' + esc(q.question) + ' <span class="tag">' + esc(q.type || '理解') + '</span></div>' +
        '<div class="row" style="gap:6px;">' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([q.question]) + '">' + lpIcon('speaker', 14) + ' 朗读问题</button>' +
          '<button type="button" class="btn-ghost btn-sm" data-lp-click="lpToggleHiddenById" data-lp-args="' + lpJsonArgs(['qa_' + i]) + '">显示 / 隐藏参考答案</button>' +
        '</div>' +
        '<div class="quiz-a" id="qa_' + i + '" hidden>参考答案：' + esc(q.answer) + '</div>' +
      '</div>').join('') +
  '</div>';
}

/** Patches the current page content, nav states, progress dots and speech UI
 *  without touching the surrounding DOM. */
function updateStoryPage() {
  const story = resourceState.stories.current;
  if (!story) return;
  syncStoryEditEntry();
  const idx = resourceState.stories.sentenceIdx;
  const page = story.sentences[idx];
  const isPictureBook = story.sentences.some((s) => s.image);

  if (isPictureBook) {
    // Preload neighbours so flipping pages never shows a blank illustration.
    preloadStoryImage(story.sentences[idx + 1] ? story.sentences[idx + 1].image : '');
    preloadStoryImage(story.sentences[idx - 1] ? story.sentences[idx - 1].image : '');
    const img = $id('storyPageImg');
    if (img && img.getAttribute('src') !== page.image) {
      img.classList.add('swapping');
      img.onload = () => img.classList.remove('swapping');
      img.onerror = () => img.classList.remove('swapping');
      img.src = page.image;
    }
    if (img) img.alt = '绘本第 ' + (idx + 1) + ' 页插图';
    const text = $id('storyPageText');
    if (text) text.innerHTML = renderStoryWordsHtml(page.text);
    const kwWrap = $id('storyPageKeywords');
    if (kwWrap) {
      const kws = page.keyWords || [];
      kwWrap.hidden = kws.length === 0;
      kwWrap.innerHTML = kws.length
        ? '<span class="story-kw-label">本页核心词：</span>' + kws.map((k) =>
            '<button type="button" class="story-kw-pill" data-lp-click="onStoryWordClick" data-lp-args="' + lpJsonArgs([null, k.word]) + '">' +
              '<span>' + esc(k.word) + '</span>' +
              (k.meaning ? '<span class="kw-mean">' + esc(k.meaning) + '</span>' : '') +
            '</button>').join('')
        : '';
    }
    const tipWrap = $id('storyPageTip');
    if (tipWrap) {
      tipWrap.hidden = !page.phonicsTip;
      tipWrap.innerHTML = page.phonicsTip ? lpIcon('bulb', 13) + ' 语音提示：' + esc(page.phonicsTip) : '';
    }
    try { localStorage.setItem('lp_story_page_' + story.id, String(idx)); } catch {}
    const wordCard = $id('storyWordCard');
    if (wordCard) wordCard.hidden = true;
    const trans = $id('storyPageTrans');
    if (trans) {
      trans.textContent = page.translation || '';
      trans.style.display =
        (resourceState.stories.showTranslation && page.translation) ? 'block' : 'none';
    }
    const num = $id('storyPageNum');
    if (num) num.textContent = (idx + 1) + ' / ' + story.sentences.length;
    const prev = $id('storyPrevBtn');
    if (prev) prev.disabled = idx === 0;
    const next = $id('storyNextBtn');
    if (next) next.disabled = idx >= story.sentences.length - 1;
    // If a Book Dash book only has a cover illustration and no per-page image,
    // keep the cover visible instead of an empty broken frame.
    if (img && !page.image && story.coverImage) {
      img.src = story.coverImage;
    }
  } else {
    story.sentences.forEach((s, i) => {
      const row = $id('rs_' + i);
      if (!row) return;
      row.classList.toggle('active', i === idx);
      const trans = row.querySelector('.reader-translation');
      if (trans) {
        trans.style.display =
          (resourceState.stories.showTranslation && s.translation) ? 'block' : 'none';
      }
    });
  }
  syncStoryProgress();
  syncStorySpeakButton();
}

function syncStoryProgress() {
  const story = resourceState.stories.current;
  if (!story) return;
  const idx = resourceState.stories.sentenceIdx;
  const dots = $id('storyProgress').children;
  for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('done', i <= idx);
}

/** Reflects playback state on the reader buttons and the page text. */
function syncStorySpeakButton() {
  const playing = resourceState.stories.speaking || resourceState.stories.autoPlaying;
  const pageBtn = $id('storySpeakBtn');
  if (pageBtn) pageBtn.innerHTML = playing ? lpIcon('stop', 12) + ' 停止' : lpIcon('speaker', 14) + ' 朗读';
  const pageText = $id('storyPageText');
  if (pageText) pageText.classList.toggle('speaking', playing);
  const allBtn = $id('storyPlayAll');
  if (allBtn) allBtn.innerHTML = playing ? lpIcon('stop', 12) + ' 停止朗读' : lpIcon('play', 13) + ' 自动翻页朗读';
}

/** Stops story narration and resets playback UI. Safe to call from anywhere;
 *  does nothing when the story reader is not the active speaker. */
function stopStorySpeech() {
  if (!resourceState.stories.speaking && !resourceState.stories.autoPlaying) return;
  resourceState.stories.speaking = false;
  resourceState.stories.autoPlaying = false;
  if (typeof stopEnglishSentencePlayback === 'function') stopEnglishSentencePlayback();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.querySelectorAll('.story-word.is-spoken').forEach((el) => el.classList.remove('is-spoken'));
  syncStorySpeakButton();
}

/* ---------- Admin: picture-book proofreading editor ---------- */
function syncStoryEditEntry() {
  const btn = $id('storyEditBtn');
  if (btn) btn.style.display = isAdmin() ? '' : 'none';
}

function openStoryEditor() {
  const story = resourceState.stories.current;
  if (!story) return;
  if (!isAdmin()) {
    toast('需要管理员权限才能校对绘本内容', 'warn');
    return;
  }
  const idx = resourceState.stories.sentenceIdx;
  const page = story.sentences[idx] || {};
  $id('storyEditMeta').textContent =
    '第 ' + (idx + 1) + ' / ' + story.sentences.length + ' 页 · 绘本 ID：' + story.id;
  $id('storyEditText').value = page.text || '';
  $id('storyEditTranslation').value = page.translation || '';
  $id('storyEditImage').value = page.image || '';
  $id('storyEditTitleInput').value = story.title || '';
  $id('storyEditTitleZh').value = story.titleZh || '';
  $id('storyEditLevel').value = story.level || 'A2';
  $id('storyEditTopic').value = story.topic || '';
  $id('storyEditCoverEmoji').value = story.coverEmoji || '';
  $id('storyEditCoverImage').value = story.coverImage || '';
  $id('storyEditSource').value = story.source || '';
  $id('storyEditLicense').value = story.license || '';
  $id('storyEditSummary').value = story.summary || '';
  $id('storyEditStatus').textContent = '';
  const overlay = $id('storyEditOverlay');
  lpRememberDialogFocus(overlay);
  overlay.hidden = false;
  lpDialogFocusFirst(overlay, '#storyEditText');
}

function closeStoryEditor() {
  const overlay = $id('storyEditOverlay');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  lpRestoreDialogFocus(overlay, 'storyEditBtn');
}

async function reloadEditedStory(storyId) {
  const pageIdx = resourceState.stories.sentenceIdx;
  try {
    localStorage.setItem('lp_story_page_' + storyId, String(pageIdx));
  } catch (err) {
    console.error('[stories] Failed to persist page index:', err);
  }
  closeStoryEditor();
  // Lists and details are cached in memory; drop them so the library and
  // readers immediately reflect the saved correction.
  resourceCache.clear();
  await openStory(storyId);
  loadStories();
}

async function saveStorySentenceEdit() {
  const story = resourceState.stories.current;
  if (!story) return;
  const idx = resourceState.stories.sentenceIdx;
  const image = $id('storyEditImage').value.trim();
  const body = {
    text: $id('storyEditText').value.trim(),
    translation: $id('storyEditTranslation').value.trim(),
    image: image || null,
  };
  if (!body.text) {
    $id('storyEditStatus').textContent = '英文原文不能为空';
    return;
  }
  const btn = $id('storySentenceSaveBtn');
  setLoading(btn, true);
  $id('storyEditStatus').textContent = '正在保存…';
  try {
    await api(
      '/api/admin/content/stories/' + encodeURIComponent(story.id) + '/sentences/' + idx,
      { method: 'PUT', body },
    );
    toast('第 ' + (idx + 1) + ' 页已保存到数据库', 'ok');
    await reloadEditedStory(story.id);
  } catch (err) {
    $id('storyEditStatus').textContent = '保存失败：' + err.message;
    toast('保存失败：' + err.message, 'err', 4500);
  } finally {
    setLoading(btn, false);
  }
}

async function saveStoryInfoEdit() {
  const story = resourceState.stories.current;
  if (!story) return;
  const body = {
    title: $id('storyEditTitleInput').value.trim(),
    titleZh: $id('storyEditTitleZh').value.trim(),
    level: $id('storyEditLevel').value,
    topic: $id('storyEditTopic').value.trim(),
    coverEmoji: $id('storyEditCoverEmoji').value.trim(),
    coverImage: $id('storyEditCoverImage').value.trim(),
    summary: $id('storyEditSummary').value.trim(),
    source: $id('storyEditSource').value.trim(),
    license: $id('storyEditLicense').value.trim(),
  };
  if (!body.title || !body.topic) {
    $id('storyEditStatus').textContent = '英文标题与主题不能为空';
    return;
  }
  const btn = $id('storyInfoSaveBtn');
  setLoading(btn, true);
  $id('storyEditStatus').textContent = '正在保存…';
  try {
    await api('/api/admin/content/stories/' + encodeURIComponent(story.id), {
      method: 'PUT',
      body,
    });
    toast('绘本信息已保存到数据库', 'ok');
    await reloadEditedStory(story.id);
  } catch (err) {
    $id('storyEditStatus').textContent = '保存失败：' + err.message;
    toast('保存失败：' + err.message, 'err', 4500);
  } finally {
    setLoading(btn, false);
  }
}

/* ---------- Inline Picture-Book Shadowing (stays inside Story Reader) ---------- */
let storyRec = null;
let storyMicActive = false;
let storyMicStartedAt = 0;

function stopStoryMic() {
  if (storyRec && storyMicActive) {
    try { storyRec.stop(); } catch {}
  }
  storyMicActive = false;
  const btn = $id('storyMicBtn');
  if (btn) {
    btn.innerHTML = lpIcon('mic', 14) + ' 开始跟读本页';
    btn.classList.remove('recording');
  }
}

function toggleStoryShadow(index) {
  const story = resourceState.stories.current;
  const panel = $id('storyShadowPanel');
  if (!story || !panel) return;
  if (index !== resourceState.stories.sentenceIdx) {
    resourceState.stories.sentenceIdx = index;
    updateStoryPage();
  }
  if (!panel.hidden && Number(panel.dataset.idx) === index) {
    stopStoryMic();
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  panel.dataset.idx = String(index);
  const page = story.sentences[index];
  panel.innerHTML =
    '<div class="story-shadow-head">' +
      '<strong>' + lpIcon('mic', 15) + ' 第 ' + (index + 1) + ' 页跟读评测（页内实时打分）</strong>' +
      '<button type="button" class="btn-ghost btn-sm" data-lp-click="lpStopStoryShadow">收起</button>' +
    '</div>' +
    '<div class="row" style="margin-bottom:8px;">' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="playStorySentence" data-lp-args="' + lpJsonArgs([index]) + '">' + lpIcon('speaker', 14) + ' 先听示范</button>' +
      '<button type="button" class="btn-primary btn-sm mic-btn" id="storyMicBtn" data-lp-click="toggleStoryMic" data-lp-args="' + lpJsonArgs([index]) + '">' + lpIcon('mic', 14) + ' 开始跟读本页</button>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="simulateStoryShadow" data-lp-args="' + lpJsonArgs([index]) + '">' + lpIcon('bolt', 14) + ' 模拟高分</button>' +
    '</div>' +
    '<textarea id="storyShadowInput" rows="2" placeholder="点击「开始跟读本页」或直接输入你朗读的英文…">' + '</textarea>' +
    '<div class="row" style="margin-top:8px;">' +
      '<button type="button" class="btn-primary btn-sm" id="storyShadowSubmitBtn" data-lp-click="submitStoryShadow" data-lp-args="' + lpJsonArgs([index]) + '">提交本页评测</button>' +
      '<span class="small muted" id="storyShadowStatus">目标句：' + esc(page.text) + '</span>' +
    '</div>' +
    '<div id="storyShadowReport" class="story-shadow-report" hidden></div>';
}

function toggleStoryMic(index) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (storyMicActive && storyRec) { stopStoryMic(); return; }
  if (!SR) {
    toast('当前浏览器不支持 Web Speech 识别，可直接输入文本或点击「模拟高分」', 'warn', 4500);
    const inp = $id('storyShadowInput');
    if (inp) inp.focus();
    return;
  }
  stopStorySpeech();
  storyRec = new SR();
  storyRec.lang = 'en-US';
  storyRec.interimResults = true;
  storyRec.continuous = false;
  storyMicActive = true;
  storyMicStartedAt = Date.now();
  const btn = $id('storyMicBtn');
  if (btn) { btn.innerHTML = lpIcon('stop', 12) + ' 停止并评测'; btn.classList.add('recording'); }
  storyRec.onresult = (e) => {
    let t = '';
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
    const inp = $id('storyShadowInput');
    if (inp) inp.value = t.trim();
  };
  storyRec.onerror = (e) => {
    if (e.error === 'not-allowed') toast('麦克风权限被拒绝，请在浏览器地址栏允许访问', 'err', 4500);
  };
  storyRec.onend = () => {
    stopStoryMic();
    const inp = $id('storyShadowInput');
    if (inp && inp.value.trim()) submitStoryShadow(index);
  };
  try {
    storyRec.start();
  } catch (err) {
    stopStoryMic();
    toast('无法启动录音识别：' + err.message, 'err');
  }
}

function simulateStoryShadow(index) {
  const story = resourceState.stories.current;
  const page = story?.sentences?.[index];
  const inp = $id('storyShadowInput');
  if (!page || !inp) return;
  inp.value = page.text;
  submitStoryShadow(index);
}

async function submitStoryShadow(index) {
  const story = resourceState.stories.current;
  const page = story?.sentences?.[index];
  const inp = $id('storyShadowInput');
  const report = $id('storyShadowReport');
  if (!story || !page || !inp || !report) return;
  const spoken = inp.value.trim();
  if (!spoken) { toast('请先跟读或输入朗读文本', 'warn'); inp.focus(); return; }
  const btn = $id('storyShadowSubmitBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/assess/speaking', {
      method: 'POST',
      body: {
        sentenceId: `${story.id}_p${index + 1}`,
        referenceText: page.text,
        spokenText: spoken,
        difficulty: story.level || 'B1',
        durationMs: storyMicStartedAt ? Math.max(1000, Date.now() - storyMicStartedAt) : 2400,
        localDate: todayKey(),
      },
    });
    const a = data.assessment || {};
    const words = a.words || [];
    const chips = words.map((w) =>
      '<span class="chip chip-audio ' + scoreChip(w.accuracyScore) + '" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([w.word]) + '" title="点击听标准发音">' +
        esc(w.word) + ' <span class="muted" style="font-weight:600;">' + Math.round(w.accuracyScore) + '</span></span>').join('');
    report.hidden = false;
    report.innerHTML =
      '<div class="row between" style="margin-bottom:8px;">' +
        '<div class="row" style="gap:10px;">' +
          '<span style="font-size:26px; font-weight:900; color:' + scoreColor(a.overallScore || 0) + ';">' + Math.round(a.overallScore || 0) + ' 分</span>' +
          '<span class="small muted">准确 ' + Math.round(a.accuracyScore || 0) + ' · 流利 ' + Math.round(a.fluencyScore || 0) + ' · 完整 ' + Math.round(a.completenessScore || 0) + '</span>' +
        '</div>' +
        '<span class="pill">匹配 ' + (a.matchedWords || 0) + '/' + (a.totalWords || 0) + ' 词</span>' +
      '</div>' +
      '<div class="diff-wrap">' + (chips || '<span class="small muted">未识别到单词。</span>') + '</div>' +
      (a.coachingTip ? '<div class="callout tip" style="margin-top:8px;">' + lpIcon('bulb', 14) + ' ' + esc(a.coachingTip) + '</div>' : '');
    if (data.level && typeof applyLevelView === 'function') {
      applyLevelView(data.level);
      if (typeof fetchLevelAndHistory === 'function') fetchLevelAndHistory();
    }
  } catch (err) {
    toast('评测失败：' + err.message, 'err');
  } finally {
    setLoading(btn, false);
  }
}

/** Splits sentence text into clickable word spans while preserving punctuation
 *  and recording each word's character start/end offsets for karaoke sync. */
function renderStoryWordsHtml(text) {
  const src = String(text || '');
  let out = '';
  let last = 0;
  const re = /[A-Za-z]+(?:'[A-Za-z]+)?/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) out += esc(src.slice(last, m.index));
    const w = m[0];
    out += '<span class="story-word" data-start="' + m.index + '" data-end="' + (m.index + w.length) + '" ' +
      'data-lp-click="onStoryWordClick" data-lp-this data-lp-args="' + lpJsonArgs([w]) + '" title="点击发音与查词">' +
      esc(w) + '</span>';
    last = m.index + w.length;
  }
  if (last < src.length) out += esc(src.slice(last));
  return out;
}

async function onStoryWordClick(el, word) {
  document.querySelectorAll('.story-word.is-selected').forEach((n) => n.classList.remove('is-selected'));
  if (el) el.classList.add('is-selected');
  speakWord(word);
  const card = $id('storyWordCard');
  if (!card) return;
  card.hidden = false;
  card.innerHTML =
    '<div class="word-inspector-main">' +
      '<div class="word-inspector-head"><strong>' + esc(word) + '</strong><span class="small muted">正在查询分级词库…</span></div>' +
    '</div>' +
    '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([word]) + '">' + lpIcon('speaker', 14) + ' 重听</button>';
  try {
    const data = await cachedApi('/api/resources/vocabulary?q=' + encodeURIComponent(word) + '&limit=5');
    const lower = word.toLowerCase();
    const hit = (data.items || []).find((it) => String(it.word || '').toLowerCase() === lower) ||
      (data.items || [])[0];
    if (hit) {
      card.innerHTML =
        '<div class="word-inspector-main">' +
          '<div class="word-inspector-head">' +
            '<strong>' + esc(hit.word) + '</strong>' +
            '<span class="badge diff-' + esc(hit.level) + '">' + esc(hit.level) + '</span>' +
            '<span class="vocab-pos">' + esc(hit.pos || '') + '</span>' +
            '<span class="ipa" style="margin:0;">' + esc(hit.ipa || '') + '</span>' +
          '</div>' +
          '<div class="small">' + esc(hit.meaning) + '</div>' +
        '</div>' +
        '<div class="row" style="gap:6px;">' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([hit.word]) + '">' + lpIcon('speaker', 14) + ' 发音</button>' +
          '<button type="button" class="btn-ghost btn-sm" data-lp-click="lpPracticeCurrentStorySentence" data-lp-args="[&quot;dictation&quot;]">' + lpIcon('edit', 14) + ' 精听本页</button>' +
        '</div>';
    } else {
      card.innerHTML =
        '<div class="word-inspector-main">' +
          '<div class="word-inspector-head"><strong>' + esc(word) + '</strong><span class="small muted">未在核心分级词库中，已为你朗读发音</span></div>' +
        '</div>' +
        '<div class="row" style="gap:6px;">' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([word]) + '">' + lpIcon('speaker', 14) + ' 再听一遍</button>' +
          '<button type="button" class="btn-ghost btn-sm" data-lp-click="lpPracticeCurrentStorySentence" data-lp-args="[&quot;dictation&quot;]">' + lpIcon('edit', 14) + ' 精听本页</button>' +
        '</div>';
    }
  } catch {
    card.hidden = true;
  }
}

function storyPrevPage() {
  if (resourceState.stories.sentenceIdx > 0) {
    stopStorySpeech();
    stopStoryMic();
    resourceState.stories.sentenceIdx--;
    updateStoryPage();
    const sp = $id('storyShadowPanel');
    if (sp) sp.hidden = true;
  }
}

function storyNextPage() {
  const story = resourceState.stories.current;
  if (story && resourceState.stories.sentenceIdx < story.sentences.length - 1) {
    stopStorySpeech();
    stopStoryMic();
    resourceState.stories.sentenceIdx++;
    updateStoryPage();
    const sp = $id('storyShadowPanel');
    if (sp) sp.hidden = true;
    if (resourceState.stories.sentenceIdx === story.sentences.length - 1 &&
      typeof logLearningEvent === 'function') {
      logLearningEvent('story_finish', {
        contentId: story.id,
        title: story.title,
        detail: '读完全部 ' + story.sentences.length + ' 页',
      });
    }
  }
}

function toggleStoryTranslation() {
  resourceState.stories.showTranslation = !resourceState.stories.showTranslation;
  updateStoryPage();
}

/** Karaoke highlight driven by a character offset - real boundary events on
 *  the local fallback path, proportional playback progress on cloud audio. */
function highlightStoryWordAt(charIndex) {
  document.querySelectorAll('#storyPageText .story-word').forEach((span) => {
    const s = Number(span.dataset.start);
    const end = Number(span.dataset.end);
    span.classList.toggle('is-spoken', charIndex >= s && charIndex < end);
  });
}

/** Resets the playback UI after a sentence finished or stopped. */
function finishStorySpeech() {
  resourceState.stories.speaking = false;
  document.querySelectorAll('.story-word.is-spoken').forEach((el) => el.classList.remove('is-spoken'));
  syncStorySpeakButton();
}

/** Reads one page aloud with the unified cloud-first voice. Clicking again
 *  while the page is speaking stops the narration. */
function playStorySentence(index) {
  const story = resourceState.stories.current;
  if (!story) return;
  if (resourceState.stories.speaking && index === resourceState.stories.sentenceIdx) {
    stopStorySpeech();
    return;
  }
  resourceState.stories.speaking = false;
  resourceState.stories.autoPlaying = false;
  if (index !== resourceState.stories.sentenceIdx) {
    resourceState.stories.sentenceIdx = index;
    updateStoryPage();
  }
  speakEnglishSentence(story.sentences[index].text, {
    rate: resourceState.stories.rate || 0.95,
    onStart: () => {
      resourceState.stories.speaking = true;
      syncStorySpeakButton();
    },
    onBoundary: (charIndex) => highlightStoryWordAt(charIndex),
    onEnd: () => finishStorySpeech(),
  }).then((completed) => {
    if (!completed) finishStorySpeech();
  });
}

/** Auto page-turn narration starting from the current page. Sentences play
 *  sequentially through the unified cloud-first voice; each page change is a
 *  targeted DOM patch (preloaded image swap), never a rebuild. */
async function playStoryAll() {
  const story = resourceState.stories.current;
  if (!story) return;
  if (resourceState.stories.autoPlaying) {
    stopStorySpeech();
    return;
  }
  resourceState.stories.speaking = false;
  resourceState.stories.autoPlaying = true;
  syncStorySpeakButton();
  const startAt = resourceState.stories.sentenceIdx;
  const rate = resourceState.stories.rate || 0.95;
  for (let i = startAt; i < story.sentences.length; i++) {
    if (!resourceState.stories.autoPlaying) return; // stopped by the user
    if (resourceState.stories.sentenceIdx !== i) {
      resourceState.stories.sentenceIdx = i;
      updateStoryPage();
    }
    const completed = await speakEnglishSentence(story.sentences[i].text, {
      rate,
      onStart: () => {
        resourceState.stories.speaking = true;
        syncStorySpeakButton();
      },
      onBoundary: (charIndex) => highlightStoryWordAt(charIndex),
      onEnd: () => {
        resourceState.stories.speaking = false;
        syncStorySpeakButton();
      },
    });
    if (!completed) {
      if (!resourceState.stories.autoPlaying) return; // stopped mid-playback
      break; // playback failed - stop advancing instead of skipping ahead
    }
  }
  if (resourceState.stories.autoPlaying) {
    resourceState.stories.autoPlaying = false;
    syncStorySpeakButton();
  }
}

/** Sends a story sentence into the dictation / speaking studios, leaving a
 *  context chip there so the reader is one click away at the same page. */
function practiceStorySentence(index, tab) {
  const story = resourceState.stories.current;
  if (!story) return;
  const sentence = story.sentences[index];
  const lesson = {
    id: 'story_' + story.id + '_' + index,
    text: sentence.text,
    translation: sentence.translation,
    ipa: '',
    difficulty: story.level,
    category: '绘本 · ' + story.titleZh,
    cues: [],
  };
  const existing = state.lessons.findIndex((l) => l.id === lesson.id);
  if (existing >= 0) state.lessons[existing] = lesson;
  else state.lessons.push(lesson);
  stopStorySpeech();
  storyReturnContext = {
    storyId: story.id,
    sentenceIdx: index,
    title: story.titleZh || story.title,
  };
  openLesson(existing >= 0 ? existing : state.lessons.length - 1, tab);
  syncStoryChips();
  toast('已带入绘本句子：' + story.titleZh, 'ok');
}

/** Shows/hides the "back to story" chip inside both studios. */
function syncStoryChips() {
  const label = storyReturnContext
    ? lpIcon('book', 13) + ' 返回《' + esc(storyReturnContext.title) + '》· 第 ' + (storyReturnContext.sentenceIdx + 1) + ' 页'
    : '';
  ['storyBackDic', 'storyBackSpk'].forEach((chipId) => {
    const chip = $id(chipId);
    if (!chip) return;
    chip.innerHTML = label;
    chip.style.display = label ? 'inline-flex' : 'none';
  });
}

/** Returns to the picture book exactly on the page the user left. */
async function returnToStory() {
  if (!storyReturnContext) return;
  const ctx = storyReturnContext;
  const current = resourceState.stories.current;
  if (!current || current.id !== ctx.storyId) {
    await openStory(ctx.storyId);
  }
  const story = resourceState.stories.current;
  if (!story) return;
  resourceState.stories.sentenceIdx =
    Math.min(ctx.sentenceIdx, story.sentences.length - 1);
  updateStoryPage();
  storyReturnContext = null;
  syncStoryChips();
  switchTabByName('stories');
}

function safeResourceHref(url) {
  const s = String(url || '').trim();
  if (/^(https?:\/\/|mailto:|\/)/i.test(s)) return s;
  return '#';
}

function creditLine(story) {
  const a = story.attribution;
  const source = esc(story.source || 'Global Storybooks / African Storybook');
  if (!a) return source;
  const license = a.nonCommercial ? a.license + '（非商业使用）' : a.license;
  return '文字：' + esc(a.author || '未知') + ' · 插画：' + esc(a.illustrator || '未知') +
    ' · 授权：<a href="' + esc(safeResourceHref(a.url)) + '" target="_blank" rel="noopener">' + esc(license) + '</a>' +
    ' · 来源：' + source;
}

/* ---------- Daily practice ---------- */
// The cloud generates today's pack for every learner automatically, so the
// portal loads it on entry instead of asking for a manual sync click.
async function loadDailyPractice() {
  const list = $id('dailyList');
  const subtitle = $id('dailySubtitle');
  if (!list || resourceState.dailyLoading) return;
  resourceState.dailyLoading = true;
  const requestId = ++resourceState.dailyRequestId;
  if (!resourceState.daily) {
    list.innerHTML =
      '<div class="skeleton" style="height:84px; margin-bottom:10px;"></div>' +
      '<div class="skeleton" style="height:84px; margin-bottom:10px;"></div>' +
      '<div class="skeleton" style="height:84px;"></div>';
  }
  try {
    const data = await api('/api/daily-practice');
    if (requestId !== resourceState.dailyRequestId) return;
    resourceState.daily = data;
    renderDaily(data);
  } catch (err) {
    if (requestId !== resourceState.dailyRequestId) return;
    console.warn('加载每日一练失败:', err && err.message ? err.message : err);
    if (!resourceState.daily) {
      if (subtitle) subtitle.textContent = '云端每天自动为你生成精选练习，无需手动同步。';
      list.innerHTML = '<div class="empty-state">今日精选加载失败：' + esc(err.message) +
        '<div style="margin-top:10px;"><button type="button" class="btn-outline btn-sm" data-lp-click="loadDailyPractice">重新加载</button></div></div>';
    }
  } finally {
    if (requestId === resourceState.dailyRequestId) resourceState.dailyLoading = false;
  }
}

function renderDaily(data) {
  const subtitle = $id('dailySubtitle');
  const list = $id('dailyList');
  if (!subtitle || !list) return;
  const items = Array.isArray(data.items) ? data.items : [];
  subtitle.textContent =
    `${data.date} · 已完成 ${data.completedCount || 0}/${items.length} 句 · 云端自动生成`;
  if (!items.length) {
    list.innerHTML = '<div class="empty-state">今日暂无精选练习，稍后会自动更新。</div>';
    return;
  }
  list.innerHTML = items.map((item, i) =>
    '<div class="daily-item' + (item.completed ? ' done' : '') + '">' +
      '<div class="daily-index">' + (item.completed ? lpIcon('check', 15) : i + 1) + '</div>' +
      '<div style="flex:1; min-width:0;">' +
        '<div style="font-weight:700; font-size:15px;">' + esc(item.text) + '</div>' +
        '<div class="small muted">' + esc(item.translation) + ' · ' + esc(item.difficulty) +
          (item.attemptsToday ? ' · 今日已练 ' + item.attemptsToday + ' 次' : '') + '</div>' +
      '</div>' +
      '<div class="row" style="gap:6px; flex-shrink:0;">' +
        '<button class="btn-outline btn-sm" data-lp-click="practiceDaily" data-lp-args="' + lpJsonArgs([i, 'dictation']) + '">精听</button>' +
        '<button class="btn-primary btn-sm" data-lp-click="practiceDaily" data-lp-args="' + lpJsonArgs([i, 'speaking']) + '">评测</button>' +
      '</div>' +
    '</div>').join('');
}

function practiceDaily(index, tab) {
  const item = resourceState.daily?.items?.[index];
  if (!item) return;
  const lesson = {
    id: item.sentenceId,
    text: item.text,
    translation: item.translation,
    ipa: item.ipa,
    difficulty: item.difficulty,
    category: '每日一练',
    cues: item.cues || [],
  };
  let idx = state.lessons.findIndex((l) => l.id === lesson.id);
  if (idx < 0) { state.lessons.push(lesson); idx = state.lessons.length - 1; }
  openLesson(idx, tab);
}

/* ---------- 4-Page Initialization Onboarding ---------- */
const onboardState = {
  step: 0,
  track: localStorage.getItem('lp_track') || 'daily_spoken',
  level: localStorage.getItem('lp_target_level') || 'B1',
  dailyGoal: Number(localStorage.getItem('lp_daily_goal') || 50),
};

function openOnboarding() {
  onboardState.step = 0;
  const overlay = $id('onboardingOverlay');
  if (!overlay) return;
  lpRememberDialogFocus(overlay);
  overlay.hidden = false;
  renderOnboardPage();
  lpDialogFocusFirst(overlay, '#onboardNextBtn');
}

function onboardStep(delta) {
  const next = onboardState.step + delta;
  if (next < 0) return;
  if (next > 3) {
    finishOnboarding(true);
    return;
  }
  onboardState.step = next;
  renderOnboardPage();
}

function pickOnboard(key, val) {
  onboardState[key] = val;
  renderOnboardPage();
}

function renderOnboardPage() {
  const body = $id('onboardBody');
  const prevBtn = $id('onboardPrevBtn');
  const nextBtn = $id('onboardNextBtn');
  const label = $id('onboardStepLabel');
  const dots = $id('onboardDots')?.children || [];
  const step = onboardState.step;

  for (let i = 0; i < dots.length; i++) {
    dots[i].classList.toggle('is-done', i < step);
    dots[i].classList.toggle('is-active', i === step);
  }
  if (prevBtn) prevBtn.style.visibility = step === 0 ? 'hidden' : 'visible';
  if (label) label.textContent = `第 ${step + 1} / 4 步`;
  if (nextBtn) nextBtn.textContent = step === 3 ? '立即开始第一练 →' : '下一步 →';

  if (step === 0) {
    const tracks = [
      { id: 'daily_spoken', ico: lpIcon('chat', 17), title: '日常口语交流', sub: '点餐、出行、日常连读 (A2–B1)' },
      { id: 'business', ico: lpIcon('briefcase', 17), title: '复杂商务对话', sub: '汇报、谈判、架构评审 (B2–C1)' },
      { id: 'toefl', ico: lpIcon('cap', 17), title: 'TOEFL 听说专项', sub: '学术讲座与综合口语 (B2–C1)' },
      { id: 'gre', ico: lpIcon('layers', 17), title: 'GRE 学术长难句', sub: '高阶词汇与长难句精听 (C1)' },
      { id: 'stories', ico: lpIcon('book', 17), title: '双语绘本与名著', sub: '604 篇分级故事 + 阅读理解' },
    ];
    body.innerHTML =
      '<div class="onboard-eyebrow">STEP 1 / 4 · 学习赛道</div>' +
      '<h2 id="onboardTitle">第 1 步：选择你的核心学习赛道</h2>' +
      '<p class="sub">我们将据此为你推荐起点课程、词汇词库与每日练习。</p>' +
      '<div class="onboard-options">' +
        tracks.map((t) =>
          '<button type="button" class="onboard-opt' + (onboardState.track === t.id ? ' selected' : '') + '" data-lp-click="pickOnboard" data-lp-args="' + lpJsonArgs(['track', t.id]) + '">' +
            '<span class="onboard-opt-ico" aria-hidden="true">' + t.ico + '</span>' +
            '<strong>' + esc(t.title) + '</strong><span>' + esc(t.sub) + '</span>' +
          '</button>').join('') +
      '</div>';
  } else if (step === 1) {
    const levels = [
      { id: 'A2', ico: lpIcon('compass', 17), title: 'A2 · 基础生存', sub: '生活短句与高频词' },
      { id: 'B1', ico: lpIcon('target', 17), title: 'B1 · 独立表达', sub: '常见职场与缩读弱读' },
      { id: 'B2', ico: lpIcon('bolt', 17), title: 'B2 · 流利进阶', sub: '复杂句与商务/TOEFL' },
      { id: 'C1', ico: lpIcon('award', 17), title: 'C1 · 高级精准', sub: '高密度学术与 GRE' },
    ];
    const goals = [
      { xp: 30, ico: lpIcon('clock', 17), title: '30 XP / 天', sub: '轻松保持语感（约 5 分钟）' },
      { xp: 50, ico: lpIcon('target', 17), title: '50 XP / 天', sub: '标准进阶节奏（推荐）' },
      { xp: 100, ico: lpIcon('flame', 17), title: '100 XP / 天', sub: '高强度冲刺备考' },
    ];
    body.innerHTML =
      '<div class="onboard-eyebrow">STEP 2 / 4 · 目标与强度</div>' +
      '<h2 id="onboardTitle">第 2 步：设定目标等级与每日强度</h2>' +
      '<p class="sub">云端会根据你的实际听写与跟读表现动态校准真实 CEFR 等级。</p>' +
      '<div class="onboard-options" style="margin-bottom:12px;">' +
        levels.map((l) =>
          '<button type="button" class="onboard-opt' + (onboardState.level === l.id ? ' selected' : '') + '" data-lp-click="pickOnboard" data-lp-args="' + lpJsonArgs(['level', l.id]) + '">' +
            '<span class="onboard-opt-ico" aria-hidden="true">' + l.ico + '</span>' +
            '<strong>' + esc(l.title) + '</strong><span>' + esc(l.sub) + '</span>' +
          '</button>').join('') +
      '</div>' +
      '<p class="sub" style="margin:0 0 8px;">每日练习强度</p>' +
      '<div class="onboard-options">' +
        goals.map((g) =>
          '<button type="button" class="onboard-opt' + (onboardState.dailyGoal === g.xp ? ' selected' : '') + '" data-lp-click="pickOnboard" data-lp-args="' + lpJsonArgs(['dailyGoal', g.xp]) + '">' +
            '<span class="onboard-opt-ico" aria-hidden="true">' + g.ico + '</span>' +
            '<strong>' + esc(g.title) + '</strong><span>' + esc(g.sub) + '</span>' +
          '</button>').join('') +
      '</div>';
  } else if (step === 2) {
    body.innerHTML =
      '<div class="onboard-eyebrow">STEP 3 / 4 · 学习方法</div>' +
      '<h2 id="onboardTitle">第 3 步：掌握「听 → 写 → 说」闭环</h2>' +
      '<p class="sub">灵光英语 不是被动刷题，而是用同一句话打通输入与输出。</p>' +
      '<div class="onboard-steps">' +
        '<div class="onboard-step-card"><span class="onboard-step-num">1</span><div><strong>盲听抓连读</strong><p>先用 1.0x / 0.75x 盲听，识别弱读与连读现象。</p></div></div>' +
        '<div class="onboard-step-card"><span class="onboard-step-num">2</span><div><strong>精听逐词校对</strong><p>LCS 算法精准标出漏词与错词，点击即可重听发音。</p></div></div>' +
        '<div class="onboard-step-card"><span class="onboard-step-num">3</span><div><strong>音素级跟读评测</strong><p>实时语音识别 + 准确 / 流利 / 完整 / 韵律四维诊断。</p></div></div>' +
      '</div>' +
      '<div style="margin-top:14px;">' +
        '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="[&quot;Could you walk me through the quarterly report?&quot;]">' + lpIcon('play', 12) + ' 试听示例句发音</button>' +
      '</div>';
  } else {
    const trackNames = {
      daily_spoken: '日常口语交流',
      business: '复杂商务对话',
      toefl: 'TOEFL 听说专项',
      gre: 'GRE 学术长难句',
      stories: '双语绘本与名著',
    };
    const levelNames = {
      A2: 'A2 · 基础生存',
      B1: 'B1 · 独立表达',
      B2: 'B2 · 流利进阶',
      C1: 'C1 · 高级精准',
    };
    body.innerHTML =
      '<div class="onboard-eyebrow">STEP 4 / 4 · 方案就绪</div>' +
      '<h2 id="onboardTitle">第 4 步：你的专属学习方案已就绪</h2>' +
      '<p class="sub">所有数据均以云端为唯一权威源，手机端与 Web 端实时同步。</p>' +
      '<div class="onboard-plan">' +
        '<div class="onboard-plan-cell"><div class="k">核心赛道</div><div class="v">' + esc(trackNames[onboardState.track] || '日常口语交流') + '</div></div>' +
        '<div class="onboard-plan-cell"><div class="k">目标等级</div><div class="v">' + esc(levelNames[onboardState.level] || onboardState.level) + '</div></div>' +
        '<div class="onboard-plan-cell"><div class="k">每日强度</div><div class="v">' + onboardState.dailyGoal + ' XP / 天</div></div>' +
      '</div>' +
      '<div class="callout tip" style="margin-bottom:12px;">' +
        '<div><strong>听 → 写 → 说闭环：</strong>每次练习都会回写云端能力档案，并动态校准你的真实 CEFR 等级。</div>' +
      '</div>' +
      '<div class="small muted">点击下方按钮将立即保存偏好并进入对应训练工作区。</div>';
  }
}

async function finishOnboarding(launchWorkspace) {
  const overlay = $id('onboardingOverlay');
  const wasOpen = Boolean(overlay && !overlay.hidden);
  if (overlay) overlay.hidden = true;
  if (wasOpen) lpRestoreDialogFocus(overlay);
  if (wasOpen && tabFromPathname(window.location.pathname) === 'login' && typeof focusAuthUsername === 'function') {
    focusAuthUsername();
  }
  try {
    localStorage.setItem('lp_onboarded', '1');
    localStorage.setItem('lp_track', onboardState.track);
    localStorage.setItem('lp_target_level', onboardState.level);
    localStorage.setItem('lp_daily_goal', String(onboardState.dailyGoal));
  } catch {}

  if (state.token) {
    api('/api/users/me/profile', {
      method: 'PUT',
      body: { targetLevel: onboardState.level, dailyGoalXp: onboardState.dailyGoal },
    }).catch(() => {});
  }

  if (launchWorkspace) {
    if (onboardState.track === 'stories') {
      setStoryLevel(onboardState.level);
      switchTabByName('stories');
    } else {
      openTrackFromHome(onboardState.track);
    }
    toast('已为你配置好专属学习路径！', 'ok');
  }
}

// Show 4-page initialization flow on first visit only.
try {
  if (!localStorage.getItem('lp_onboarded')) {
    openOnboarding();
  }
} catch {}
