'use strict';
/* ==========================================================================
   LinguaPulse Cloud Portal — scene-based dialogue trainer (场景式英语)
   The system plays the other role (barista, interviewer, officer...); the
   learner answers through three choices, then shadows the model line with
   pronunciation scoring. Shadowing attempts are recorded server-side via
   /api/assess/speaking with sentenceId "scene:<id>:<turn>", so progress
   survives reloads and follows the account across devices.
   ========================================================================== */

const SCENE_LEVEL_FILTERS = ['', 'A2', 'B1', 'B2', 'C1'];
const SCENE_QUALITY_LABELS = { best: '地道', ok: '可用', weak: '欠佳' };
const SCENE_QUALITY_COLORS = {
  best: 'var(--emerald)',
  ok: 'var(--amber)',
  weak: 'var(--coral)',
};

const scenesState = {
  loaded: false,
  loading: false,
  catalog: [],
  levels: SCENE_LEVEL_FILTERS.slice(1),
  filter: { level: '', category: '' },
  progress: {},
  progressLoaded: false,
  aiCoach: null, // { enabled, levels } from the catalog; null = unknown
  playing: null, // active session: { scene, turn, phase, chosenSlot, displayOrder, report, spokenKey, aiReplies, aiBusy }
};

/* ---------- tiny deterministic PRNG so the best choice is not always first ---------- */

function sceneSeedFrom(text) {
  let hash = 2166136261;
  const raw = String(text || '');
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function sceneShuffledOrder(sceneId, turnIndex) {
  let seed = sceneSeedFrom(`${sceneId}:${turnIndex}`);
  const next = () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = [0, 1, 2];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/* ---------- data loading ---------- */

async function loadScenesSection(force = false) {
  const catalog = $id('sceneGrid');
  if (!catalog) return;
  if (scenesState.loading) return;
  if (scenesState.loaded && !force) {
    renderScenesCatalog();
    return;
  }
  scenesState.loading = true;
  catalog.innerHTML = '<div class="status-msg">加载场景库…</div>';
  const requests = [api('/api/scenes')];
  if (state.token) requests.push(api('/api/scenes/progress'));
  try {
    const [catalogResult, progressResult] = await Promise.allSettled(requests);
    if (catalogResult.status === 'rejected') throw catalogResult.reason;
    const data = catalogResult.value;
    scenesState.catalog = Array.isArray(data.scenes) ? data.scenes : [];
    scenesState.levels = Array.isArray(data.levels) && data.levels.length
      ? data.levels
      : SCENE_LEVEL_FILTERS.slice(1);
    scenesState.aiCoach = data.aiCoach && typeof data.aiCoach === 'object' ? data.aiCoach : null;
    scenesState.loaded = true;
    if (progressResult && progressResult.status === 'fulfilled') {
      scenesState.progress = progressResult.value.progress || {};
      scenesState.progressLoaded = true;
    } else if (progressResult && progressResult.status === 'rejected') {
      console.warn('[scenes] progress unavailable', progressResult.reason);
      scenesState.progressLoaded = false;
    }
    renderScenesCatalog();
  } catch (err) {
    catalog.innerHTML = '<div class="status-msg err">场景库加载失败：' + esc(err?.message || '未知错误') +
      ' <button type="button" class="btn-ghost btn-sm" data-lp-click="loadScenesSection" data-lp-args="[true]">重试</button></div>';
  } finally {
    scenesState.loading = false;
  }
}

async function refreshSceneProgress() {
  if (!state.token) return;
  try {
    const data = await api('/api/scenes/progress');
    scenesState.progress = data.progress || {};
    scenesState.progressLoaded = true;
  } catch (err) {
    console.warn('[scenes] progress refresh failed:', err?.message || err);
  }
}

function sceneProgressEntry(sceneId) {
  return scenesState.progress[sceneId] || null;
}

/* ---------- catalog view ---------- */

function renderScenesCatalog() {
  const box = $id('scenesCatalogBox');
  const grid = $id('sceneGrid');
  if (!box || !grid) return;
  const player = $id('scenesPlayerBox');
  if (player) player.hidden = true;
  box.hidden = false;

  const { level, category } = scenesState.filter;
  const categories = [...new Set(scenesState.catalog.map((s) => s.category))];
  const filtered = scenesState.catalog.filter((s) =>
    (!level || s.level === level) && (!category || s.category === category));

  const totals = scenesState.catalog.reduce((acc, s) => {
    const entry = sceneProgressEntry(s.id);
    acc.scenes += 1;
    if (entry && entry.completed) acc.completed += 1;
    return acc;
  }, { scenes: 0, completed: 0 });
  const summaryEl = $id('sceneProgressSummary');
  if (summaryEl) {
    summaryEl.textContent = state.token
      ? `共 ${totals.scenes} 个场景 · 已完成 ${totals.completed} 个（跟读记录跨设备同步）`
      : `共 ${totals.scenes} 个场景 · 登录后自动保存跟读进度`;
  }

  const seg = $id('sceneLevelSeg');
  if (seg) {
    seg.querySelectorAll('button').forEach((btn) =>
      btn.classList.toggle('active', (btn.dataset.level || '') === level));
  }
  const categorySelect = $id('sceneCategorySelect');
  const categoryKey = categories.join('|');
  if (categorySelect && categorySelect.dataset.built !== categoryKey) {
    categorySelect.dataset.built = categoryKey;
    categorySelect.innerHTML = '<option value="">全部分类</option>' +
      categories.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('');
  }
  if (categorySelect && categorySelect.value !== category) categorySelect.value = category;

  if (!filtered.length) {
    grid.innerHTML = '<div class="status-msg">该筛选条件下暂无场景，换个难度或分类看看。</div>';
    return;
  }
  grid.innerHTML = filtered.map((scene) => {
    const entry = sceneProgressEntry(scene.id);
    const done = entry ? entry.turnsDone : 0;
    const pct = Math.round((done / scene.turnCount) * 100);
    const status = entry && entry.completed
      ? '<span class="pill" style="color:var(--emerald);">已完成 · 均分 ' + entry.avgScore + '</span>'
      : done > 0
        ? '<span class="pill" style="color:var(--amber);">进行中 ' + done + '/' + scene.turnCount + '</span>'
        : '<span class="pill">未开始</span>';
    return '<div class="card scene-card" data-lp-click="openScene" data-lp-args="' + lpJsonArgs([scene.id]) + '" role="button" tabindex="0">' +
      '<div class="row between" style="align-items:flex-start;">' +
        '<div>' +
          '<div class="row" style="gap:8px;">' +
            '<span class="tag tag-level">' + esc(scene.level) + '</span>' +
            '<span class="tag">' + esc(scene.category) + '</span>' +
            '<span class="small muted">约 ' + scene.minutes + ' 分钟 · ' + scene.turnCount + ' 轮</span>' +
          '</div>' +
          '<h3 style="margin:10px 0 2px;">' + esc(scene.titleZh) + '</h3>' +
          '<div class="muted" style="font-size:13px;">' + esc(scene.title) + '</div>' +
        '</div>' +
        status +
      '</div>' +
      '<div class="scene-progress-track" aria-hidden="true"><div class="scene-progress-fill" style="width:' + pct + '%;"></div></div>' +
      '<div class="row between" style="margin-top:10px;">' +
        '<span class="small muted">' + (done > 0 ? '已跟读 ' + done + ' 轮' : '系统扮演 ' + '对话对手') + '</span>' +
        '<span class="btn-outline btn-sm">' + (entry && entry.completed ? '重新演练' : done > 0 ? '继续对话' : '开始对话') + ' →</span>' +
      '</div>' +
    '</div>';
  }).join('');
}

function filterSceneLevel(value) {
  scenesState.filter.level = SCENE_LEVEL_FILTERS.includes(value) ? value : '';
  renderScenesCatalog();
}

function filterSceneCategory() {
  const select = $id('sceneCategorySelect');
  scenesState.filter.category = select ? String(select.value || '') : '';
  renderScenesCatalog();
}

/* ---------- dialogue player ---------- */

async function openScene(sceneId) {
  let scene = null;
  if (scenesState.playing && scenesState.playing.scene.id === sceneId) {
    scene = scenesState.playing.scene;
  } else {
    try {
      const data = await api('/api/scenes/' + encodeURIComponent(sceneId));
      scene = data.scene;
    } catch (err) {
      toast('场景加载失败：' + (err?.message || '未知错误'), 'err');
      return;
    }
  }
  if (!scene) {
    toast('场景不存在或尚未上线', 'warn');
    return;
  }
  await refreshSceneProgress();
  scenesState.playing = buildSceneSession(scene);
  renderScenePlayer();
}

/** Resumes at the first turn without a stored attempt; guests start fresh. */
function buildSceneSession(scene) {
  const entry = sceneProgressEntry(scene.id);
  let turn = 0;
  if (entry) {
    while (turn < scene.turns.length && entry.bestByTurn[turn] !== undefined) turn += 1;
  }
  return {
    scene,
    turn: Math.min(turn, scene.turns.length),
    phase: turn >= scene.turns.length ? 'done' : 'choice',
    chosenSlot: null,
    displayOrder: sceneShuffledOrder(scene.id, Math.min(turn, scene.turns.length - 1)),
    report: null,
    spokenKey: '',
    aiReplies: {}, // turnIndex -> { replyEn, replyZh, coaching, model }
    aiBusy: false,
  };
}

function currentSceneTurn() {
  const session = scenesState.playing;
  if (!session) return null;
  return session.scene.turns[session.turn] || null;
}

function sceneBubble(roleName, en, zh, isSystem, turnIndex) {
  const replay = isSystem
    ? '<button type="button" class="btn-ghost btn-sm" data-lp-click="replaySceneSystemLine" title="重听这句话">' + lpIcon('speaker', 13) + '</button>'
    : '';
  return '<div class="scene-line ' + (isSystem ? 'scene-line-system' : 'scene-line-user') + '">' +
    '<div class="scene-line-head">' +
      '<span class="scene-avatar">' + esc(roleName) + '</span>' +
      '<span class="small muted">' + (isSystem ? '对方说' : '你回答') + '</span>' +
      replay +
    '</div>' +
    '<div class="scene-line-en">' + esc(en) + '</div>' +
    '<div class="scene-line-zh muted">' + esc(zh) + '</div>' +
  '</div>';
}

/* ---------- AI deep-response branch (B2/C1, admin-gated) ---------- */

function sceneAiAvailable(scene) {
  const coach = scenesState.aiCoach;
  return Boolean(
    coach && coach.enabled && Array.isArray(coach.levels) && coach.levels.includes(scene.level),
  );
}

function renderSceneAiBubble(reply, roleName, turnIndex) {
  if (!reply) return '';
  return '<div class="scene-line scene-line-system scene-line-ai">' +
    '<div class="scene-line-head">' +
      '<span class="scene-avatar">' + esc(roleName) + '</span>' +
      '<span class="small muted">' + lpIcon('bolt', 12) + ' AI 即兴回应' +
        (reply.model ? ' <span class="muted">· ' + esc(reply.model) + '</span>' : '') + '</span>' +
      '<button type="button" class="btn-ghost btn-sm" data-lp-click="replaySceneAiReply" data-lp-args="' +
        lpJsonArgs([turnIndex]) + '" title="重听 AI 回应" aria-label="重听 AI 回应">' + lpIcon('speaker', 13) + '</button>' +
    '</div>' +
    '<div class="scene-line-en">' + esc(reply.replyEn) + '</div>' +
    (reply.replyZh ? '<div class="scene-line-zh muted">' + esc(reply.replyZh) + '</div>' : '') +
    (reply.coaching
      ? '<div class="callout tip" style="margin-top:8px;">' + lpIcon('bulb', 14) + ' ' + esc(reply.coaching) + '</div>'
      : '') +
  '</div>';
}

function replaySceneAiReply(turnIndex) {
  const session = scenesState.playing;
  if (!session) return;
  const index = Number.isInteger(Number(turnIndex)) ? Number(turnIndex) : session.turn;
  const reply = session.aiReplies && session.aiReplies[index];
  if (reply && reply.replyEn) speakScenePhrase(reply.replyEn);
}

async function requestSceneAiReply() {
  const session = scenesState.playing;
  const turn = currentSceneTurn();
  if (!session || !turn || session.phase !== 'feedback' || session.chosenSlot == null) return;
  if (session.aiBusy) return;
  if (!sceneAiAvailable(session.scene)) {
    toast('AI 深度应答仅面向 B2/C1 场景，且需管理员在后台启用 AI 服务', 'warn', 4500);
    return;
  }
  session.aiBusy = true;
  renderScenePlayer();
  try {
    const data = await api('/api/scenes/' + encodeURIComponent(session.scene.id) + '/ai-reply', {
      method: 'POST',
      body: { turnIndex: session.turn, chosenSlot: session.chosenSlot },
      timeoutMs: 30000,
    });
    const reply = data.reply || {};
    if (!reply.replyEn) throw new Error('AI 返回内容为空');
    session.aiReplies[session.turn] = reply;
    toast('AI 即兴回应已生成', 'ok');
  } catch (err) {
    toast('AI 深度应答暂不可用：' + (err?.message || '未知错误') + '，可继续使用剧本回应', 'warn', 5000);
  } finally {
    session.aiBusy = false;
    renderScenePlayer();
  }
}

function renderSceneProgressDots(session) {
  const entry = sceneProgressEntry(session.scene.id);
  return '<div class="scene-dots">' +
    session.scene.turns.map((_, index) => {
      const score = entry ? entry.bestByTurn[index] : undefined;
      const state2 = index < session.turn ? (score !== undefined ? 'done' : 'skip') : index === session.turn ? 'now' : 'todo';
      const label = score !== undefined ? '第' + (index + 1) + '轮 ' + score + ' 分' : '第' + (index + 1) + '轮';
      return '<span class="scene-dot scene-dot-' + state2 + '" title="' + esc(label) + '">' + (state2 === 'done' ? score : index + 1) + '</span>';
    }).join('') +
  '</div>';
}

function renderSceneChoicePanel(session, turn) {
  if (session.phase === 'choice') {
    return '<div class="scene-choices">' +
      '<div class="scene-ask">你会怎么回答？选一句推进剧情。</div>' +
      session.displayOrder.map((slot) => {
        const choice = turn.choices[slot];
        return '<button type="button" class="scene-choice" data-lp-click="chooseSceneLine" data-lp-args="' + lpJsonArgs([slot]) + '">' +
          '<span class="scene-choice-en">' + esc(choice.en) + '</span>' +
          '<span class="scene-choice-zh muted">' + esc(choice.zh) + '</span>' +
        '</button>';
      }).join('') +
    '</div>';
  }
  if (session.phase === 'feedback') {
    const chosen = turn.choices[session.chosenSlot ?? 0];
    const model = turn.choices[0];
    const aiReady = sceneAiAvailable(session.scene);
    const aiReply = session.aiReplies && session.aiReplies[session.turn];
    return '<div class="scene-feedback">' +
      '<div class="row" style="gap:10px; margin-bottom:6px;">' +
        '<span class="pill" style="color:' + SCENE_QUALITY_COLORS[chosen.quality] + '; border-color:' + SCENE_QUALITY_COLORS[chosen.quality] + ';">' +
          SCENE_QUALITY_LABELS[chosen.quality] + '</span>' +
        '<span class="small">' + esc(chosen.feedback) + '</span>' +
      '</div>' +
      (chosen.quality !== 'best'
        ? '<div class="callout tip" style="margin-top:8px;"><strong>更地道的说法：</strong>' + esc(model.en) + '</div>'
        : '') +
      renderSceneAiBubble(aiReply, session.scene.roles.system.name, session.turn) +
      (aiReady && chosen.quality !== 'best'
        ? '<div class="row" style="margin-top:10px;">' +
            '<button type="button" class="btn-outline btn-sm" data-lp-click="requestSceneAiReply"' +
              (session.aiBusy ? ' disabled' : '') + '>' +
              lpIcon('bolt', 14) + (aiReply ? ' 让 AI 再即兴一次' : ' 让 AI 角色即兴回应') +
              (session.aiBusy ? '…' : '') + '</button>' +
          '</div>'
        : '') +
      '<div class="row" style="margin-top:12px;">' +
        '<button type="button" class="btn-primary btn-sm" data-lp-click="startSceneShadow">' + lpIcon('mic', 14) + ' 进入跟读评测</button>' +
      '</div>' +
    '</div>';
  }
  return '';
}

function renderSceneShadowPanel(session, turn) {
  if (session.phase !== 'shadow') return '';
  const model = turn.choices[0];
  const reportHtml = session.report || '';
  const lastTurn = session.turn === session.scene.turns.length - 1;
  return '<div class="scene-shadow card">' +
    '<div class="scene-shadow-title">' + lpIcon('mic', 15) + ' 跟读这句台词（实时打分）</div>' +
    '<div class="scene-line-en" style="font-size:20px; font-weight:800;">' + esc(model.en) + '</div>' +
    '<div class="scene-line-zh muted" style="margin-bottom:10px;">' + esc(model.zh) + '</div>' +
    '<div class="callout tip" style="margin-bottom:10px;">' + lpIcon('bulb', 14) + ' ' + esc(turn.speechTip) + '</div>' +
    '<div class="row" style="margin-bottom:8px;">' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="replaySceneSystemLine">' + lpIcon('speaker', 14) + ' 重听示范</button>' +
      '<button type="button" class="btn-primary btn-sm mic-btn" id="sceneMicBtn" data-lp-click="toggleSceneMic">' + lpIcon('mic', 14) + ' 开始跟读</button>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="simulateSceneShadow">' + lpIcon('bolt', 14) + ' 模拟高分</button>' +
    '</div>' +
    '<textarea id="sceneShadowInput" rows="2" placeholder="点击「开始跟读」说出这句台词，或直接输入你朗读的英文…"></textarea>' +
    '<div class="row" style="margin-top:8px;">' +
      '<button type="button" class="btn-primary btn-sm" id="sceneShadowSubmitBtn" data-lp-click="submitSceneShadow">提交评测</button>' +
    '</div>' +
    '<div id="sceneShadowReport" class="story-shadow-report" style="margin-top:10px;">' + reportHtml + '</div>' +
    (session.report
      ? '<div class="row" style="margin-top:12px;">' +
          '<button type="button" class="btn-primary btn-sm" data-lp-click="advanceSceneTurn">' +
            (lastTurn ? '完成场景 🎉' : '下一轮 →') + '</button>' +
        '</div>'
      : '') +
  '</div>';
}

function renderScenePlayer() {
  const session = scenesState.playing;
  const box = $id('scenesPlayerBox');
  const catalog = $id('scenesCatalogBox');
  if (!session || !box || !catalog) return;
  box.hidden = false;
  catalog.hidden = true;
  const scene = session.scene;
  const turn = currentSceneTurn();

  const historyHtml = [];
  for (let index = 0; index < session.turn; index++) {
    const past = scene.turns[index];
    const entry = sceneProgressEntry(scene.id);
    const score = entry ? entry.bestByTurn[index] : undefined;
    historyHtml.push(sceneBubble(scene.roles.system.name, past.system.en, past.system.zh, true, index));
    if (score !== undefined) {
      // The learner shadowed the model line for this turn.
      historyHtml.push(sceneBubble(scene.roles.user.name, past.choices[0].en, past.choices[0].zh, false, index));
    }
    const pastReply = session.aiReplies && session.aiReplies[index];
    if (pastReply) {
      historyHtml.push(renderSceneAiBubble(pastReply, scene.roles.system.name, index));
    }
  }

  let currentHtml = '';
  if (session.phase === 'done') {
    const entry = sceneProgressEntry(scene.id);
    currentHtml =
      '<div class="scene-completion card">' +
        '<h3 style="margin-bottom:6px;">🎉 场景完成！</h3>' +
        '<div class="scene-line-en" style="font-weight:700;">' + esc(scene.completion.en) + '</div>' +
        '<div class="scene-line-zh muted" style="margin-bottom:10px;">' + esc(scene.completion.zh) + '</div>' +
        (entry
          ? '<div class="row" style="gap:12px;"><span class="pill" style="color:var(--emerald);">全程均分 ' + entry.avgScore + '</span>' +
            '<span class="small muted">' + entry.turnCount + ' 轮跟读已存入学习档案</span></div>'
          : '<div class="small muted">本组跟读未同步存档（游客模式），登录后练习将自动记录。</div>') +
        '<div class="row" style="margin-top:14px;">' +
          '<button type="button" class="btn-primary btn-sm" data-lp-click="restartScene">🔄 重新演练</button>' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="closeScene">返回场景列表</button>' +
        '</div>' +
      '</div>';
  } else if (turn) {
    currentHtml =
      sceneBubble(scene.roles.system.name, turn.system.en, turn.system.zh, true, session.turn) +
      renderSceneChoicePanel(session, turn) +
      renderSceneShadowPanel(session, turn);
  }

  box.innerHTML =
    '<div class="card">' +
      '<div class="row between" style="align-items:flex-start; margin-bottom:10px;">' +
        '<div>' +
          '<div class="row" style="gap:8px;">' +
            '<span class="tag tag-level">' + esc(scene.level) + '</span>' +
            '<span class="tag">' + esc(scene.category) + '</span>' +
            '<span class="small muted">约 ' + scene.minutes + ' 分钟 · 你扮演 ' + esc(scene.roles.user.nameZh) + '，对方是 ' + esc(scene.roles.system.nameZh) + '</span>' +
          '</div>' +
          '<h2 style="margin:10px 0 2px;">' + esc(scene.titleZh) + '</h2>' +
          '<div class="muted" style="font-size:13px;">' + esc(scene.title) + '</div>' +
        '</div>' +
        '<button type="button" class="btn-ghost btn-sm" data-lp-click="closeScene">← 返回列表</button>' +
      '</div>' +
      renderSceneProgressDots(session) +
      '<div class="callout" style="margin:12px 0;">' + esc(scene.intro.zh) + '<br/><span class="muted">' + esc(scene.intro.en) + '</span></div>' +
      '<div class="scene-log" id="sceneLog">' + historyHtml.join('') + currentHtml + '</div>' +
    '</div>' +
    '<div class="card" style="margin-top:16px;">' +
      '<h3 style="margin-bottom:8px;">📌 场景贴士</h3>' +
      scene.tips.map((tip) => '<div class="small" style="margin-bottom:6px;">• ' + esc(tip) + '</div>').join('') +
      '<div class="diff-wrap" style="margin-top:10px;">' +
        scene.keyPhrases.map((phrase) =>
          '<span class="chip chip-audio" data-lp-click="speakScenePhrase" data-lp-args="' + lpJsonArgs([phrase.en]) + '" title="点击听发音">' +
            esc(phrase.en) + '<span class="muted" style="font-weight:600;">' + esc(phrase.zh) + '</span></span>').join('') +
      '</div>' +
    '</div>';

  window.scrollTo({ top: 0, behavior: 'auto' });
  if (session.phase === 'choice' && session.spokenKey !== sceneKeyForTurn(session)) {
    session.spokenKey = sceneKeyForTurn(session);
    speakSceneSystemLine();
  }
}

function sceneKeyForTurn(session) {
  return session.scene.id + ':' + session.turn;
}

function speakSceneSystemLine() {
  const turn = currentSceneTurn();
  if (!turn) return;
  speakWord(turn.system.en, 'dialogue');
}

function replaySceneSystemLine() {
  speakSceneSystemLine();
}

function speakScenePhrase(text) {
  speakWord(String(text || ''), 'dialogue');
}

/* ---------- choice interaction ---------- */

function chooseSceneLine(slot) {
  const session = scenesState.playing;
  const turn = currentSceneTurn();
  if (!session || !turn || session.phase !== 'choice') return;
  const choiceIndex = Number(slot);
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= turn.choices.length) return;
  session.chosenSlot = choiceIndex;
  session.phase = 'feedback';
  renderScenePlayer();
}

function startSceneShadow() {
  const session = scenesState.playing;
  if (!session || session.phase !== 'feedback') return;
  session.phase = 'shadow';
  renderScenePlayer();
}

/* ---------- shadowing + assessment ---------- */

let sceneRec = null;
let sceneMicActive = false;
let sceneMicStartedAt = 0;

function toggleSceneMic() {
  const session = scenesState.playing;
  const turn = currentSceneTurn();
  if (!session || !turn || session.phase !== 'shadow') return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (sceneMicActive && sceneRec) {
    stopSceneMic(false);
    return;
  }
  if (!SR) {
    toast('当前浏览器不支持 Web Speech 识别，可直接输入文本或点击「模拟高分」', 'warn', 4500);
    const input = $id('sceneShadowInput');
    if (input) input.focus();
    return;
  }
  if (typeof stopEnglishSentencePlayback === 'function') stopEnglishSentencePlayback();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  sceneRec = new SR();
  sceneRec.lang = 'en-US';
  sceneRec.interimResults = true;
  sceneRec.continuous = false;
  sceneMicActive = true;
  sceneMicStartedAt = Date.now();
  const btn = $id('sceneMicBtn');
  if (btn) { btn.innerHTML = lpIcon('stop', 12) + ' 停止并评测'; btn.classList.add('recording'); }
  sceneRec.onresult = (event) => {
    let transcript = '';
    for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript + ' ';
    const input = $id('sceneShadowInput');
    if (input) input.value = transcript.trim();
  };
  sceneRec.onerror = (event) => {
    if (event.error === 'not-allowed') toast('麦克风权限被拒绝，请在浏览器地址栏允许访问', 'err', 4500);
  };
  sceneRec.onend = () => {
    stopSceneMic(true);
    const input = $id('sceneShadowInput');
    if (input && input.value.trim()) submitSceneShadow();
  };
  try {
    sceneRec.start();
  } catch (err) {
    stopSceneMic(false);
    toast('无法启动录音识别：' + (err?.message || '未知错误'), 'err');
  }
}

function stopSceneMic(autoSubmit) {
  sceneMicActive = false;
  const btn = $id('sceneMicBtn');
  if (btn) { btn.innerHTML = lpIcon('mic', 14) + ' 开始跟读'; btn.classList.remove('recording'); }
  if (sceneRec) {
    const rec = sceneRec;
    sceneRec = null;
    try { rec.stop(); } catch (err) { console.warn('[scenes] failed to stop recognition:', err?.message || err); }
  }
  if (!autoSubmit) {
    const input = $id('sceneShadowInput');
    if (input) input.focus();
  }
}

/** Leaving the workspace (or starting narration elsewhere) releases the mic. */
function stopScenePlayback() {
  if (sceneMicActive || sceneRec) stopSceneMic(false);
  if (typeof stopEnglishSentencePlayback === 'function') stopEnglishSentencePlayback();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function simulateSceneShadow() {
  const session = scenesState.playing;
  const turn = currentSceneTurn();
  if (!session || !turn || session.phase !== 'shadow') return;
  const input = $id('sceneShadowInput');
  if (input) input.value = turn.choices[0].en;
  submitSceneShadow();
}

async function submitSceneShadow() {
  const session = scenesState.playing;
  const turn = currentSceneTurn();
  if (!session || !turn || session.phase !== 'shadow') return;
  const model = turn.choices[0];
  const input = $id('sceneShadowInput');
  const spoken = input ? input.value.trim() : '';
  if (!spoken) {
    toast('请先跟读或输入朗读文本', 'warn');
    if (input) input.focus();
    return;
  }
  const btn = $id('sceneShadowSubmitBtn');
  setLoading(btn, true);
  try {
    const data = await api('/api/assess/speaking', {
      method: 'POST',
      body: {
        sentenceId: 'scene:' + session.scene.id + ':' + session.turn,
        referenceText: model.en,
        spokenText: spoken,
        difficulty: session.scene.level,
        durationMs: sceneMicStartedAt ? Math.max(1000, Date.now() - sceneMicStartedAt) : 2400,
        localDate: todayKey(),
      },
    });
    const assessment = data.assessment || {};
    session.report = buildSceneReport(assessment);
    mergeSceneProgress(session, assessment.overallScore || 0);
    if (data.level && typeof applyLevelView === 'function') applyLevelView(data.level);
    renderScenePlayer();
    toast('本轮跟读已记录' + (state.token ? '，进度已保存' : ''), 'ok');
  } catch (err) {
    toast('评测提交失败：' + (err?.message || '未知错误'), 'err');
  } finally {
    setLoading(btn, false);
  }
}

function buildSceneReport(assessment) {
  const words = Array.isArray(assessment.words) ? assessment.words : [];
  const chips = words.map((word) =>
    '<span class="chip chip-audio ' + scoreChip(word.accuracyScore) + '" data-lp-click="speakScenePhrase" data-lp-args="' +
      lpJsonArgs([word.word]) + '" title="点击听标准发音">' +
      esc(word.word) + ' <span class="muted" style="font-weight:600;">' + Math.round(word.accuracyScore) + '</span></span>').join('');
  return '<div class="row between" style="margin-bottom:8px;">' +
      '<div class="row" style="gap:10px;">' +
        '<span style="font-size:26px; font-weight:900; color:' + scoreColor(assessment.overallScore || 0) + ';">' +
          Math.round(assessment.overallScore || 0) + ' 分</span>' +
        '<span class="small muted">准确 ' + Math.round(assessment.accuracyScore || 0) +
          ' · 流利 ' + Math.round(assessment.fluencyScore || 0) +
          ' · 完整 ' + Math.round(assessment.completenessScore || 0) + '</span>' +
      '</div>' +
      '<span class="pill">匹配 ' + (assessment.matchedWords || 0) + '/' + (assessment.totalWords || 0) + ' 词</span>' +
    '</div>' +
    '<div class="diff-wrap">' + (chips || '<span class="small muted">未识别到单词。</span>') + '</div>' +
    (assessment.coachingTip
      ? '<div class="callout tip" style="margin-top:8px;">' + lpIcon('bulb', 14) + ' ' + esc(assessment.coachingTip) + '</div>'
      : '');
}

/** Mirrors the server-side aggregation for instant UI feedback. */
function mergeSceneProgress(session, overallScore) {
  const score = Math.max(0, Math.min(100, Math.round(Number(overallScore) || 0)));
  let entry = sceneProgressEntry(session.scene.id);
  if (!entry) {
    entry = {
      sceneId: session.scene.id,
      level: session.scene.level,
      turnCount: session.scene.turns.length,
      bestByTurn: {},
      turnsDone: 0,
      completed: false,
      avgScore: 0,
      lastAt: null,
    };
    scenesState.progress[session.scene.id] = entry;
  }
  const known = entry.bestByTurn[session.turn] !== undefined;
  if (!known || score > entry.bestByTurn[session.turn]) {
    if (!known) entry.turnsDone += 1;
    entry.bestByTurn[session.turn] = score;
  }
  entry.lastAt = new Date().toISOString();
  const scores = Object.values(entry.bestByTurn);
  entry.avgScore = scores.length
    ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
    : 0;
  entry.completed = entry.turnsDone >= entry.turnCount;
}

/* ---------- navigation ---------- */

function advanceSceneTurn() {
  const session = scenesState.playing;
  if (!session || session.phase !== 'shadow') return;
  if (session.turn >= session.scene.turns.length - 1) {
    session.phase = 'done';
  } else {
    session.turn += 1;
    session.phase = 'choice';
    session.chosenSlot = null;
    session.report = null;
    session.displayOrder = sceneShuffledOrder(session.scene.id, session.turn);
  }
  renderScenePlayer();
}

function restartScene() {
  const session = scenesState.playing;
  if (!session) return;
  session.turn = 0;
  session.phase = 'choice';
  session.chosenSlot = null;
  session.report = null;
  session.displayOrder = sceneShuffledOrder(session.scene.id, 0);
  session.spokenKey = '';
  session.aiReplies = {};
  session.aiBusy = false;
  renderScenePlayer();
}

function closeScene() {
  stopScenePlayback();
  scenesState.playing = null;
  renderScenesCatalog();
}
