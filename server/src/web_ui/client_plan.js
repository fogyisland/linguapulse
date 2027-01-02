/* ==========================================================================
   LinguaPulse Cloud Portal — 学习计划卡片 + 打卡海报

   The plan card lives in the profile workspace: it turns the onboarding
   answers (track / target level / daily XP) plus today's real activity into a
   concrete "what should I do next" list. The poster renders the same numbers
   on a canvas so learners can share a check-in image.
   ========================================================================== */

const studyPlanState = {
  profile: null,
  loading: false,
};

/** Words whose FSRS card is due today (or never scheduled). */
function studyPlanDueCount() {
  if (typeof loadFsrsCards !== 'function') return 0;
  const today = typeof todayKey === 'function' ? todayKey() : new Date().toISOString().slice(0, 10);
  let due = 0;
  for (const [key, card] of Object.entries(loadFsrsCards())) {
    if (!key.startsWith('vocab:') && !key.startsWith('wordbook:')) continue;
    if (!card || !card.dueDate || card.dueDate <= today) due += 1;
  }
  return due;
}

function studyPlanTodayUnits() {
  const progress = state.progress;
  const attempts = progress && typeof progress.todayAttempts === 'number' ? progress.todayAttempts : 0;
  let reviewed = 0;
  if (typeof loadFsrsCards === 'function') {
    const today = typeof todayKey === 'function' ? todayKey() : new Date().toISOString().slice(0, 10);
    for (const card of Object.values(loadFsrsCards())) {
      if (card && card.lastReviewedAt === today) reviewed += 1;
    }
  }
  return { attempts, reviewed, total: attempts + reviewed };
}

function studyPlanNextSteps() {
  const due = studyPlanDueCount();
  const wordbook = typeof loadWordbook === 'function' ? loadWordbook() : [];
  const learning = wordbook.filter(function (item) { return !item.mastered; }).length;
  const steps = [];
  if (due > 0) {
    steps.push({
      label: '复习到期单词 ' + due + ' 个',
      action: 'openWordSprintDue',
      args: [],
      hint: 'FSRS 到期队列',
    });
  }
  if (learning > 0) {
    steps.push({
      label: '巩固生词本 ' + learning + ' 词',
      action: 'switchTabByName',
      args: ['wordbook'],
      hint: '逐个复习',
    });
  }
  steps.push({
    label: '今日一练（精听 + 评测）',
    action: 'switchTabByName',
    args: ['daily'],
    hint: '输入 + 输出闭环',
  });
  steps.push({
    label: '读一本绘本',
    action: 'switchTabByName',
    args: ['stories'],
    hint: '分级阅读',
  });
  return steps.slice(0, 4);
}

async function renderStudyPlanCard() {
  const box = $id('profilePlanCard');
  if (!box) return;
  if (!state.token) {
    box.innerHTML =
      '<h3>我的学习计划</h3>' +
      '<div class="empty-state">登录后可以保存目标等级与每日目标，并在多设备间同步学习进度。</div>';
    return;
  }
  if (studyPlanState.loading) return;
  studyPlanState.loading = true;
  try {
    if (!studyPlanState.profile) {
      const data = await api('/api/users/me/profile');
      studyPlanState.profile = (data && (data.user || data.profile)) || null;
    }
  } catch (err) {
    console.warn('study plan profile failed:', err && err.message ? err.message : err);
  } finally {
    studyPlanState.loading = false;
  }

  const profile = studyPlanState.profile || {};
  const progress = state.progress || {};
  const goal = Number(profile.dailyGoalXp || profile.dailyGoal || 50) || 50;
  const units = studyPlanTodayUnits();
  const pct = Math.min(100, Math.round((units.total / 10) * 100));
  const steps = studyPlanNextSteps();

  box.innerHTML =
    '<h3>我的学习计划</h3>' +
    '<div class="biz-kpi-grid">' +
      '<div class="biz-kpi"><span class="biz-kpi-label">目标等级</span><strong class="biz-kpi-value">' +
        esc(profile.targetLevel || 'B1') + '</strong><span class="biz-kpi-note">可在下方修改</span></div>' +
      '<div class="biz-kpi"><span class="biz-kpi-label">每日目标</span><strong class="biz-kpi-value">' +
        esc(String(goal)) + ' XP</strong><span class="biz-kpi-note">今日已完成 ' + esc(String(units.total)) + ' 次练习</span></div>' +
      '<div class="biz-kpi"><span class="biz-kpi-label">连续打卡</span><strong class="biz-kpi-value">' +
        esc(String(progress.streakDays || 0)) + ' 天</strong><span class="biz-kpi-note">累计 ' + esc(String(progress.totalXp || 0)) + ' XP</span></div>' +
      '<div class="biz-kpi"><span class="biz-kpi-label">今日习惯</span><strong class="biz-kpi-value">' +
        esc(String(pct)) + '%</strong><span class="biz-kpi-note">10 次练习点亮满格</span></div>' +
    '</div>' +
    '<div class="retention-bar au-mt-10"><div class="retention-bar-fill" style="width:' + pct + '%"></div></div>' +
    '<h4 class="au-mt-10">今天建议这样练</h4>' +
    '<div class="plan-steps">' +
      steps
        .map(function (step) {
          return (
            '<button type="button" class="rc-card" data-lp-click="' + esc(step.action) + '" data-lp-args="' + lpJsonArgs(step.args) + '">' +
              '<span class="rc-kicker">' + esc(step.hint) + '</span>' +
              '<strong class="rc-val">' + esc(step.label) + '</strong>' +
              '<span class="rc-sub">立即开始 →</span>' +
            '</button>'
          );
        })
        .join('') +
    '</div>';
}

/* ---------- 打卡海报 ---------- */

function sharePosterStats() {
  const progress = state.progress || {};
  const wordbook = typeof loadWordbook === 'function' ? loadWordbook() : [];
  const units = studyPlanTodayUnits();
  return {
    streak: Number(progress.streakDays || 0),
    xp: Number(progress.totalXp || 0),
    mastered: Number(progress.masteredSentences || 0),
    wordbook: wordbook.length,
    today: units.total,
    date: new Date().toISOString().slice(0, 10),
  };
}

function buildSharePosterCanvas() {
  const stats = sharePosterStats();
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 720, 960);
  gradient.addColorStop(0, '#2563eb');
  gradient.addColorStop(1, '#0f172a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 720, 960);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('LinguaPulse 学习打卡', 56, 120);
  ctx.font = '24px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText(stats.date + ' · 每天 10 分钟，输入输出闭环', 56, 168);

  const cards = [
    ['连续打卡', stats.streak + ' 天'],
    ['累计 XP', String(stats.xp)],
    ['今日练习', stats.today + ' 次'],
    ['生词本', stats.wordbook + ' 词'],
  ];
  cards.forEach(function (card, index) {
    const x = 56 + (index % 2) * 310;
    const y = 240 + Math.floor(index / 2) * 200;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, 280, 160);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '22px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card[0], x + 24, y + 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(card[1], x + 24, y + 118);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '22px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('english.docsop.com', 56, 900);
  return canvas;
}

async function shareCheckInPoster() {
  const canvas = buildSharePosterCanvas();
  const dataUrl = canvas.toDataURL('image/png');
  try {
    if (navigator.share && navigator.canShare) {
      const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, 'image/png'); });
      const file = blob ? new File([blob], 'linguapulse-checkin.png', { type: 'image/png' }) : null;
      if (file && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'LinguaPulse 学习打卡',
          text: '今天也在坚持学英语！',
        });
        return;
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    console.warn('share failed, falling back to download:', err && err.message ? err.message : err);
  }
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'linguapulse-checkin.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
  if (typeof toast === 'function') toast('打卡海报已生成并下载', 'ok');
}
