/**
 * Server-side progress engine.
 *
 * The cloud is the single source of truth for training state: every client
 * uploads its attempts, and the server re-derives the canonical learning
 * progress from the full attempt log. Clients therefore never own their own
 * progress - they mirror what this engine returns.
 *
 * Derivation rules (mirroring the historical on-device rules so numbers stay
 * consistent for existing users):
 *  - dictation success (>= 80)  : +15 XP, failure +5 XP
 *  - speaking success (>= 80)   : +20 XP, failure +10 XP, +10 XP for a new best
 *  - combo multiplier           : x1.0 (<2), x1.5 (>=2), x2.0 (>=4)
 *  - completed sentences        : score >= 80
 *  - review queue               : score < 80
 *  - quests                     : derived from today's attempts
 *  - streak                     : consecutive active days (local date buckets)
 */

const PASS_SCORE = 80;

const DAILY_GOAL_XP = 50;

/**
 * @param {Array<object>} attempts attempt records ordered or not
 * @param {object} [options]
 * @param {object} [options.economic] client-reported counters that are not
 *   derivable from attempts (hint tokens, freeze cards, league, chest, goal)
 * @param {Date} [options.now]
 * @returns {object} authoritative progress snapshot
 */
export function deriveProgress(attempts, options = {}) {
  const { economic = {}, now = new Date() } = options;

  const ordered = [...(Array.isArray(attempts) ? attempts : [])].sort(
    (a, b) => Date.parse(a.createdAt || 0) - Date.parse(b.createdAt || 0),
  );

  const completed = new Set();
  const review = new Set();
  const bestScores = {};
  const activityByDate = {};
  const dayStats = {};
  const weakPhonemeWeight = new Map();

  let combo = 0;
  let maxCombo = 0;
  let totalXp = 0;

  for (const attempt of ordered) {
    const mode = attempt.mode === 'dictation' ? 'dictation' : 'pronunciation';
    const score = normalizeScore(attempt, mode);
    const success = score >= PASS_SCORE;
    const sentenceId = String(attempt.sentenceId || 'unknown');
    const day = dayKeyOf(attempt);
    const previousBest = bestScores[sentenceId] ?? 0;
    const isNewBest = score > previousBest;

    const multiplier = comboMultiplier(combo);
    const baseXp =
      mode === 'dictation'
        ? success
          ? 15
          : 5
        : (success ? 20 : 10) + (isNewBest ? 10 : 0);
    const gainedXp = Math.round(baseXp * multiplier);

    combo = success ? combo + 1 : 0;
    maxCombo = Math.max(maxCombo, combo);
    totalXp += gainedXp;

    bestScores[sentenceId] = Math.max(previousBest, score);
    if (success) {
      completed.add(sentenceId);
      review.delete(sentenceId);
    } else {
      review.add(sentenceId);
    }

    activityByDate[day] = (activityByDate[day] || 0) + gainedXp;
    const stats = dayStats[day] || {
      dictation: 0,
      speaking: 0,
      speakingPassed: 0,
      maxCombo: 0,
    };
    if (mode === 'dictation') {
      stats.dictation += 1;
    } else {
      stats.speaking += 1;
      if (success) stats.speakingPassed += 1;
    }
    stats.maxCombo = Math.max(stats.maxCombo, combo);
    dayStats[day] = stats;

    if (Array.isArray(attempt.weakPhonemes)) {
      for (const phoneme of attempt.weakPhonemes) {
        const clean = String(phoneme).trim();
        if (!clean) continue;
        weakPhonemeWeight.set(clean, (weakPhonemeWeight.get(clean) || 0) + 1);
      }
    }
  }

  const today = todayKey(now);
  const todayStats = dayStats[today] || {
    dictation: 0,
    speaking: 0,
    speakingPassed: 0,
    maxCombo: 0,
  };
  const todayXp = activityByDate[today] || 0;

  const quests = [
    {
      id: 'quest_dictation',
      title: '完成 1 次精听听写',
      targetCount: 1,
      currentCount: Math.min(todayStats.dictation, 1),
      rewardXp: 15,
    },
    {
      id: 'quest_speaking',
      title: '完成 1 次 80+ 分口音评测',
      targetCount: 1,
      currentCount: Math.min(todayStats.speakingPassed, 1),
      rewardXp: 20,
    },
    {
      id: 'quest_combo',
      title: '达成 2 连击高分表现',
      targetCount: 2,
      currentCount: Math.min(todayStats.maxCombo, 2),
      rewardXp: 25,
    },
  ];

  const weakPhonemes = [...weakPhonemeWeight.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([phoneme]) => phoneme);

  const dailyGoalXp = toPositiveInt(economic.dailyGoalXp, DAILY_GOAL_XP);
  const leagueRank = toPositiveInt(economic.leagueRank, 6);
  const xpToPromote = Math.max(
    0,
    toPositiveInt(economic.xpToPromote, 45) - todayXp,
  );

  return {
    streakDays: computeStreak(dayStats, today),
    freezeCards: Math.max(0, toInt(economic.freezeCards, 2)),
    hintTokens: Math.max(0, toInt(economic.hintTokens, 5)),
    totalXp,
    dailyGoalXp,
    todayXp,
    comboCount: combo,
    leagueName: String(economic.leagueName || '黄金联赛'),
    leagueRank,
    xpToPromote,
    chestClaimedToday: Boolean(economic.chestClaimedToday),
    completedSentenceIds: [...completed],
    reviewSentenceIds: [...review],
    bestScoresBySentence: bestScores,
    weakPhonemes:
      weakPhonemes.length > 0
        ? weakPhonemes
        : Array.isArray(economic.weakPhonemes)
          ? economic.weakPhonemes.map(String)
          : ['/θ/', '/æ/', '/v/'],
    dailyQuests: quests,
    activityByDate,
    lastActiveDate: Object.keys(dayStats).sort().pop() || null,
    derivedAt: now.toISOString(),
  };
}

/**
 * Consecutive active days. The streak stays alive until the end of the current
 * day, so a user who trained yesterday but not yet today keeps their streak.
 */
function computeStreak(dayStats, todayKey) {
  const days = new Set(Object.keys(dayStats));
  if (days.size === 0) return 0;

  const cursor = new Date(`${todayKey}T00:00:00Z`);
  if (!days.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    if (!days.has(key)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function comboMultiplier(comboCount) {
  if (comboCount >= 4) return 2.0;
  if (comboCount >= 2) return 1.5;
  return 1.0;
}

function normalizeScore(attempt, mode) {
  const raw =
    mode === 'dictation'
      ? attempt.accuracyScore ?? attempt.overallScore
      : attempt.overallScore ??
        attempt.accuracyScore ??
        attempt.fluencyScore ??
        0;
  const value = Number(raw);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/**
 * Attempts carry the client's local day (`localDate`) so daily buckets stay
 * aligned with the learner's own calendar; otherwise fall back to UTC.
 */
function dayKeyOf(attempt) {
  const local = String(attempt.localDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(local)) return local;
  const parsed = Date.parse(attempt.createdAt || '');
  if (!Number.isFinite(parsed)) return todayKey(new Date());
  return new Date(parsed).toISOString().slice(0, 10);
}

function todayKey(now) {
  const economicToday = now;
  return economicToday.toISOString().slice(0, 10);
}

function toInt(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : fallback;
}

function toPositiveInt(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.round(parsed));
}
