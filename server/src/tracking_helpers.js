/**
 * Shared learning-tracking helpers.
 *
 * Both storage engines feed raw attempts + learning events into these pure
 * functions so the learner's personal archive (/api/users/me/records) and the
 * administrator tracking console (/api/admin/tracking) always agree, no matter
 * whether the data lives in db.json or MySQL.
 */

import crypto from 'node:crypto';

export const LEARNING_EVENT_KINDS = Object.freeze([
  'story_read',
  'story_finish',
  'vocab_practice',
]);
export const LEARNING_EVENT_KIND_LABELS = Object.freeze({
  story_read: '绘本阅读',
  story_finish: '读完绘本',
  vocab_practice: '词汇拼写',
});
export const LEARNING_EVENT_MAX_BATCH = 200;
export const TRACKING_DEFAULT_DAYS = 30;
export const TRACKING_MAX_DAYS = 180;
export const MASTERY_SCORE = 80;
export const CONTENT_STATUS_LABELS = Object.freeze({
  mastered: '已掌握',
  review: '待复习',
  learning: '学习中',
});
export const CEFR_ORDER = Object.freeze(['A1', 'A2', 'B1', 'B2', 'C1']);
const DAY_MS = 86400000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const clampNumber = (value, min, max) =>
  Math.min(max, Math.max(min, value));

function round1(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * 10) / 10;
}

function percent(part, total) {
  if (!total) return 0;
  return round1((part / total) * 100);
}

function cleanString(value, maxLength) {
  return String(value ?? '').trim().slice(0, maxLength);
}

function average(values) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  let sum = 0;
  for (const value of values) sum += Number(value) || 0;
  return sum / values.length;
}

function parseDayKey(dayKey) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''));
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function dayNumber(dayKey) {
  const timestamp = parseDayKey(dayKey);
  return timestamp === null ? null : Math.floor(timestamp / DAY_MS);
}

function utcDayKey(iso) {
  const parsed = Date.parse(iso || '');
  return Number.isFinite(parsed)
    ? new Date(parsed).toISOString().slice(0, 10)
    : '';
}

/** Local calendar day of an attempt/event, falling back to the UTC timestamp. */
export function recordDayKey(record) {
  const localDate = String(record?.localDate || '');
  if (DATE_RE.test(localDate)) return localDate;
  return utcDayKey(record?.createdAt);
}

/** Normalizes the `days` query parameter for tracking endpoints. */
export function normalizeTrackingDays(
  value,
  { fallback = TRACKING_DEFAULT_DAYS, max = TRACKING_MAX_DAYS } = {},
) {
  const raw = String(value ?? '').trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(1, Math.trunc(parsed)));
}

/**
 * Builds UTC day keys oldest-first ending at `anchorDayKey` (or today UTC).
 */
export function buildDayKeys(days = TRACKING_DEFAULT_DAYS, now = new Date(), anchorDayKey = '') {
  const count = normalizeTrackingDays(days, { fallback: TRACKING_DEFAULT_DAYS, max: TRACKING_MAX_DAYS });
  let anchor = parseDayKey(anchorDayKey);
  if (anchor === null) {
    anchor = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }
  const keys = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(new Date(anchor - offset * DAY_MS).toISOString().slice(0, 10));
  }
  return keys;
}

/**
 * `created_at` lower bound with a one-day buffer so learner-local dates
 * (localDate) near midnight are never dropped by a UTC query.
 */
export function trackingRangeSinceIso(days = TRACKING_DEFAULT_DAYS, now = new Date()) {
  const count = normalizeTrackingDays(days, { fallback: TRACKING_DEFAULT_DAYS, max: TRACKING_MAX_DAYS });
  const anchor = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const first = anchor - (count - 1) * DAY_MS;
  return new Date(first - DAY_MS).toISOString();
}

/** Validates and normalizes one learning event sent by the portal client. */
export function normalizeLearningEvent(input, { now = new Date() } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: '学习事件格式无效' };
  }
  const kind = cleanString(input.kind, 32).toLowerCase();
  if (!LEARNING_EVENT_KINDS.includes(kind)) {
    return { ok: false, error: `不支持的学习事件类型：${kind || '空'}` };
  }
  let score = null;
  if (input.score !== undefined && input.score !== null && String(input.score).trim() !== '') {
    const parsed = Number(input.score);
    if (Number.isFinite(parsed)) score = round1(clampNumber(parsed, 0, 100));
  }
  const localDate = DATE_RE.test(String(input.localDate || ''))
    ? String(input.localDate)
    : now.toISOString().slice(0, 10);
  return {
    ok: true,
    event: {
      clientEventId: cleanString(input.clientEventId, 128) || `srv_${crypto.randomUUID()}`,
      kind,
      contentId: cleanString(input.contentId, 160),
      title: cleanString(input.title, 255),
      detail: cleanString(input.detail, 512),
      score,
      localDate,
    },
  };
}

/** Normalizes a batch of learning events, collecting per-item errors. */
export function normalizeLearningEventBatch(input, { now = new Date() } = {}) {
  const list = Array.isArray(input) ? input : input ? [input] : [];
  if (list.length === 0) return { ok: false, error: 'events 不能为空' };
  if (list.length > LEARNING_EVENT_MAX_BATCH) {
    return { ok: false, error: `单次最多上报 ${LEARNING_EVENT_MAX_BATCH} 条学习事件` };
  }
  const events = [];
  const skipped = [];
  list.forEach((item, index) => {
    const result = normalizeLearningEvent(item, { now });
    if (result.ok) events.push(result.event);
    else skipped.push({ index, error: result.error });
  });
  if (events.length === 0) {
    return { ok: false, error: skipped[0]?.error || '没有有效的学习事件' };
  }
  return { ok: true, events, skipped };
}

function normalizeAttempts(attempts) {
  return (Array.isArray(attempts) ? attempts : [])
    .filter((item) => item && typeof item === 'object')
    .slice()
    .sort((a, b) => {
      const left = String(a.createdAt || '');
      const right = String(b.createdAt || '');
      if (left === right) return String(a.id || '').localeCompare(String(b.id || ''));
      return left.localeCompare(right);
    });
}

function normalizeEvents(events) {
  return (Array.isArray(events) ? events : [])
    .filter((item) => item && typeof item === 'object')
    .slice()
    .sort((a, b) => {
      const left = String(a.createdAt || '');
      const right = String(b.createdAt || '');
      if (left === right) return String(a.id || '').localeCompare(String(b.id || ''));
      return left.localeCompare(right);
    });
}

function scoreOfAttempt(attempt) {
  const number = Number(attempt?.overallScore);
  return Number.isFinite(number) ? clampNumber(number, 0, 100) : 0;
}

function contentSourceOf(sentenceId) {
  const id = String(sentenceId || '');
  if (id.startsWith('story_')) {
    const rest = id.slice('story_'.length);
    const split = rest.lastIndexOf('_');
    return {
      source: 'story',
      storyId: split > 0 ? rest.slice(0, split) : rest,
      sentenceIndex: split > 0 ? Number(rest.slice(split + 1)) || 0 : 0,
    };
  }
  if (id.startsWith('custom_')) return { source: 'custom', storyId: '', sentenceIndex: null };
  return { source: 'lesson', storyId: '', sentenceIndex: null };
}

function sortCounts(map) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function aggregateContents(attempts) {
  const groups = new Map();
  for (const attempt of attempts) {
    const sentenceId = String(attempt.sentenceId || 'unknown');
    if (!groups.has(sentenceId)) groups.set(sentenceId, []);
    groups.get(sentenceId).push(attempt);
  }
  const items = [];
  for (const [sentenceId, group] of groups.entries()) {
    const scores = group.map(scoreOfAttempt);
    const bestScore = Math.max(...scores);
    const latest = group[group.length - 1];
    const latestScore = scoreOfAttempt(latest);
    const text =
      [...group].reverse().find((item) => String(item.referenceText || '').trim())?.referenceText ||
      sentenceId;
    const source = contentSourceOf(sentenceId);
    const weakCounts = new Map();
    for (const attempt of group) {
      for (const phoneme of Array.isArray(attempt.weakPhonemes) ? attempt.weakPhonemes : []) {
        const key = String(phoneme || '').trim();
        if (key) weakCounts.set(key, (weakCounts.get(key) || 0) + 1);
      }
    }
    const modes = {
      dictation: { count: 0, best: 0 },
      pronunciation: { count: 0, best: 0 },
    };
    for (const attempt of group) {
      const mode = attempt.mode === 'dictation' ? 'dictation' : 'pronunciation';
      modes[mode].count += 1;
      modes[mode].best = Math.max(modes[mode].best, scoreOfAttempt(attempt));
    }
    const dictationCount = modes.dictation.count;
    const pronunciationCount = modes.pronunciation.count;
    let status = 'learning';
    if (bestScore >= MASTERY_SCORE) status = 'mastered';
    else if (group.length > 1 || dictationCount + pronunciationCount > 1) status = 'review';
    items.push({
      sentenceId,
      text,
      difficulty: String(latest.difficulty || 'B1').toUpperCase(),
      source: source.source,
      storyId: source.storyId,
      sentenceIndex: source.sentenceIndex,
      attemptCount: group.length,
      dictationCount,
      pronunciationCount,
      bestScore: round1(bestScore),
      averageScore: round1(average(scores)),
      latestScore: round1(latestScore),
      latestMode: latest.mode === 'dictation' ? 'dictation' : 'pronunciation',
      status,
      statusLabel: CONTENT_STATUS_LABELS[status],
      firstAt: group[0].createdAt || '',
      lastAt: latest.createdAt || '',
      weakPhonemes: sortCounts(weakCounts).slice(0, 5).map(([phoneme]) => phoneme),
      modes: {
        dictation: { count: modes.dictation.count, best: round1(modes.dictation.best) },
        pronunciation: { count: modes.pronunciation.count, best: round1(modes.pronunciation.best) },
      },
    });
  }
  items.sort((a, b) => String(b.lastAt || '').localeCompare(String(a.lastAt || '')));
  return items;
}

function aggregateStories(events) {
  const map = new Map();
  for (const event of events) {
    if (event.kind !== 'story_read' && event.kind !== 'story_finish') continue;
    const storyId = String(event.contentId || '').trim() || 'unknown';
    if (!map.has(storyId)) {
      map.set(storyId, {
        storyId,
        title: '',
        reads: 0,
        finishes: 0,
        firstAt: event.createdAt || '',
        lastAt: event.createdAt || '',
        learners: new Set(),
      });
    }
    const entry = map.get(storyId);
    if (event.title && !entry.title) entry.title = String(event.title);
    if (event.kind === 'story_read') entry.reads += 1;
    else entry.finishes += 1;
    if (event.createdAt && (!entry.firstAt || event.createdAt < entry.firstAt)) entry.firstAt = event.createdAt;
    if (event.createdAt && (!entry.lastAt || event.createdAt > entry.lastAt)) entry.lastAt = event.createdAt;
    if (event.userId) entry.learners.add(String(event.userId));
  }
  return [...map.values()]
    .map((entry) => ({
      storyId: entry.storyId,
      title: entry.title || entry.storyId,
      reads: entry.reads,
      finishes: entry.finishes,
      learners: entry.learners.size,
      firstAt: entry.firstAt,
      lastAt: entry.lastAt,
    }))
    .sort((a, b) => String(b.lastAt || '').localeCompare(String(a.lastAt || '')));
}

function aggregateVocabulary(events) {
  const map = new Map();
  for (const event of events) {
    if (event.kind !== 'vocab_practice') continue;
    const key = String(event.contentId || event.title || '').trim().toLowerCase() || 'unknown';
    if (!map.has(key)) {
      map.set(key, {
        word: String(event.title || event.contentId || key),
        practices: 0,
        correct: 0,
        wrong: 0,
        firstAt: event.createdAt || '',
        lastAt: event.createdAt || '',
        learners: new Set(),
      });
    }
    const entry = map.get(key);
    if (event.title && event.title.length > entry.word.length) entry.word = String(event.title);
    entry.practices += 1;
    const score = event.score === null || event.score === undefined ? 100 : Number(event.score);
    if (Number(score) >= MASTERY_SCORE) entry.correct += 1;
    else entry.wrong += 1;
    if (event.createdAt && (!entry.firstAt || event.createdAt < entry.firstAt)) entry.firstAt = event.createdAt;
    if (event.createdAt && (!entry.lastAt || event.createdAt > entry.lastAt)) entry.lastAt = event.createdAt;
    if (event.userId) entry.learners.add(String(event.userId));
  }
  return [...map.values()]
    .map((entry) => ({
      word: entry.word,
      contentId: entry.word.toLowerCase(),
      practices: entry.practices,
      correct: entry.correct,
      wrong: entry.wrong,
      accuracy: percent(entry.correct, entry.practices),
      learners: entry.learners.size,
      firstAt: entry.firstAt,
      lastAt: entry.lastAt,
    }))
    .sort((a, b) => String(b.lastAt || '').localeCompare(String(a.lastAt || '')));
}

function computeStreaks(activeDaySet, now) {
  const todayNumber = dayNumber(buildDayKeys(1, now)[0]);
  const numbers = [...activeDaySet]
    .map((key) => dayNumber(key))
    .filter((value) => value !== null)
    .sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const number of numbers) {
    run = previous !== null && number === previous + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
    previous = number;
  }
  let current = 0;
  if (numbers.length > 0) {
    const latest = numbers[numbers.length - 1];
    if (latest === todayNumber || latest === todayNumber + 1 || latest === todayNumber - 1) {
      current = 1;
      for (let index = numbers.length - 1; index > 0; index -= 1) {
        if (numbers[index] === numbers[index - 1] + 1) current += 1;
        else break;
      }
    }
  }
  return { currentStreak: current, longestStreak: longest };
}

function pickAnchorDayKey(activeDaySet, now) {
  const todayKey = buildDayKeys(1, now)[0];
  const todayNum = dayNumber(todayKey);
  let anchor = todayKey;
  for (const key of activeDaySet) {
    const num = dayNumber(key);
    if (num !== null && num === todayNum + 1) anchor = key;
  }
  return anchor;
}

function buildDailyBuckets(dayKeys, attempts, events, extra = {}) {
  const indexes = new Map(dayKeys.map((key, index) => [key, index]));
  const buckets = dayKeys.map((date) => ({
    date,
    attempts: 0,
    dictation: 0,
    pronunciation: 0,
    avgScore: 0,
    storyReads: 0,
    storyFinishes: 0,
    vocabPractices: 0,
    activeUsers: 0,
    newUsers: 0,
    active: false,
    _scores: [],
    _users: new Set(),
  }));
  const isKnown = (key) => indexes.has(key);
  for (const attempt of attempts) {
    const key = recordDayKey(attempt);
    if (!isKnown(key)) continue;
    const bucket = buckets[indexes.get(key)];
    bucket.attempts += 1;
    if (attempt.mode === 'dictation') bucket.dictation += 1;
    else bucket.pronunciation += 1;
    bucket._scores.push(scoreOfAttempt(attempt));
    if (attempt.userId) bucket._users.add(String(attempt.userId));
  }
  for (const event of events) {
    const key = recordDayKey(event);
    if (!isKnown(key)) continue;
    const bucket = buckets[indexes.get(key)];
    if (event.kind === 'story_read') bucket.storyReads += 1;
    else if (event.kind === 'story_finish') bucket.storyFinishes += 1;
    else if (event.kind === 'vocab_practice') bucket.vocabPractices += 1;
    if (event.userId) bucket._users.add(String(event.userId));
  }
  if (Array.isArray(extra.newUserDayKeys)) {
    for (const key of extra.newUserDayKeys) {
      if (!isKnown(key)) continue;
      buckets[indexes.get(key)].newUsers += 1;
    }
  }
  return buckets.map((bucket) => {
    const avgScore = round1(average(bucket._scores));
    const activeUsers = bucket._users.size;
    return {
      date: bucket.date,
      attempts: bucket.attempts,
      dictation: bucket.dictation,
      pronunciation: bucket.pronunciation,
      avgScore,
      storyReads: bucket.storyReads,
      storyFinishes: bucket.storyFinishes,
      vocabPractices: bucket.vocabPractices,
      activeUsers,
      newUsers: bucket.newUsers,
      active: bucket.attempts > 0 || activeUsers > 0 || bucket.storyReads + bucket.storyFinishes + bucket.vocabPractices > 0,
    };
  });
}

function buildModeDistribution(attempts) {
  const defs = [
    ['dictation', '精听听写'],
    ['pronunciation', '口音评测'],
  ];
  const total = attempts.length;
  return defs.map(([mode, label]) => {
    const items = attempts.filter((attempt) =>
      mode === 'dictation' ? attempt.mode === 'dictation' : attempt.mode !== 'dictation');
    return {
      mode,
      label,
      count: items.length,
      percent: percent(items.length, total),
      avgScore: round1(average(items.map(scoreOfAttempt))),
    };
  });
}

function buildDifficultyDistribution(attempts) {
  const map = new Map();
  for (const attempt of attempts) {
    const difficulty = String(attempt.difficulty || 'B1').toUpperCase();
    if (!map.has(difficulty)) map.set(difficulty, []);
    map.get(difficulty).push(attempt);
  }
  const all = [...new Set([...CEFR_ORDER, ...map.keys()])];
  return all
    .filter((difficulty) => map.has(difficulty))
    .map((difficulty) => {
      const items = map.get(difficulty);
      return {
        difficulty,
        count: items.length,
        avgScore: round1(average(items.map(scoreOfAttempt))),
        mastered: items.filter((attempt) => scoreOfAttempt(attempt) >= MASTERY_SCORE).length,
        percent: percent(items.length, attempts.length),
      };
    });
}

function buildScoreBuckets(attempts) {
  const defs = [
    { key: '0-59', label: '未达标 (0–59)', min: 0, max: 59.999 },
    { key: '60-74', label: '基础 (60–74)', min: 60, max: 74.999 },
    { key: '75-84', label: '良好 (75–84)', min: 75, max: 84.999 },
    { key: '85-100', label: '优秀 (85–100)', min: 85, max: 100 },
  ];
  return defs.map((def) => {
    const count = attempts.filter((attempt) => {
      const score = scoreOfAttempt(attempt);
      return score >= def.min && score <= def.max;
    }).length;
    return {
      key: def.key,
      label: def.label,
      count,
      percent: percent(count, attempts.length),
    };
  });
}

function daysSince(iso, now) {
  const timestamp = Date.parse(iso || '');
  if (!Number.isFinite(timestamp)) return Infinity;
  return (now.getTime() - timestamp) / DAY_MS;
}

/** Aggregates evaluator sub-scores (accuracy / fluency / completeness / prosody). */
function buildSkillAnalysis(attempts, now) {
  const recentCutoff = now.getTime() - 7 * DAY_MS;
  const dims = [
    { key: 'accuracy', label: '准确度', field: 'accuracyScore', includeDictation: true },
    { key: 'fluency', label: '流利度', field: 'fluencyScore', includeDictation: false },
    { key: 'completeness', label: '完整度', field: 'completenessScore', includeDictation: false },
    { key: 'prosody', label: '韵律语调', field: 'prosodyScore', includeDictation: false },
  ];
  return dims.map((dim) => {
    const items = attempts.filter((attempt) => {
      const isDictation = attempt.mode === 'dictation';
      return dim.includeDictation || !isDictation;
    });
    const valueOf = (attempt) => {
      const raw = Number(attempt[dim.field]);
      return Number.isFinite(raw) ? clampNumber(raw, 0, 100) : scoreOfAttempt(attempt);
    };
    const values = items.map(valueOf);
    const recentValues = items
      .filter((attempt) => {
        const timestamp = Date.parse(attempt.createdAt || '');
        return Number.isFinite(timestamp) && timestamp >= recentCutoff;
      })
      .map(valueOf);
    const avg = round1(average(values));
    const recentAvg = round1(average(recentValues));
    return {
      key: dim.key,
      label: dim.label,
      avg,
      recentAvg,
      delta: round1(recentAvg - avg),
      best: values.length ? round1(Math.max(...values)) : 0,
      count: items.length,
    };
  });
}

/** Sorted weak-phoneme summary for the personal archive. */
function summarizeWeakPhonemes(attempts) {
  const counts = new Map();
  for (const attempt of attempts) {
    for (const phoneme of Array.isArray(attempt.weakPhonemes) ? attempt.weakPhonemes : []) {
      const key = String(phoneme || '').trim();
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return sortCounts(counts)
    .slice(0, 8)
    .map(([phoneme, count]) => ({ phoneme, count }));
}

/** Rolling 7-day comparison: current window vs the 7 days before it. */
function buildWeekComparison(attempts, events, now) {
  const currentStart = now.getTime() - 7 * DAY_MS;
  const previousStart = now.getTime() - 14 * DAY_MS;
  const inWindow = (item, from, to) => {
    const timestamp = Date.parse(item.createdAt || '');
    return Number.isFinite(timestamp) && timestamp >= from && timestamp < to;
  };
  const summarize = (from, to) => {
    const windowAttempts = attempts.filter((attempt) => inWindow(attempt, from, to));
    const windowEvents = events.filter((event) => inWindow(event, from, to));
    const daySet = new Set();
    for (const item of [...windowAttempts, ...windowEvents]) {
      const key = recordDayKey(item);
      if (key) daySet.add(key);
    }
    return {
      attempts: windowAttempts.length,
      avgScore: round1(average(windowAttempts.map(scoreOfAttempt))),
      activeDays: daySet.size,
      eventCount: windowEvents.length,
      storyReads: windowEvents.filter(
        (event) => event.kind === 'story_read' || event.kind === 'story_finish',
      ).length,
      vocabPractices: windowEvents.filter((event) => event.kind === 'vocab_practice').length,
    };
  };
  const current = summarize(currentStart, now.getTime() + 1);
  const previous = summarize(previousStart, currentStart);
  return {
    current,
    previous,
    delta: {
      attempts: current.attempts - previous.attempts,
      avgScore: round1(current.avgScore - previous.avgScore),
      activeDays: current.activeDays - previous.activeDays,
      eventCount: current.eventCount - previous.eventCount,
    },
  };
}

/** Milestone badges derived from the learner summary. */
function buildAchievements(summary) {
  const defs = [
    { id: 'first_step', icon: '🌱', title: '迈出第一步', description: '完成第一次听写或口语评测', target: 1, value: summary.totalAttempts },
    { id: 'streak_3', icon: '🔥', title: '连续 3 天', description: '最长连续学习达到 3 天', target: 3, value: summary.longestStreak },
    { id: 'streak_7', icon: '⚡', title: '连续 7 天', description: '最长连续学习达到 7 天', target: 7, value: summary.longestStreak },
    { id: 'streak_30', icon: '🏆', title: '连续 30 天', description: '最长连续学习达到 30 天', target: 30, value: summary.longestStreak },
    { id: 'attempts_50', icon: '🎯', title: '50 次训练', description: '累计完成 50 次听写或口语评测', target: 50, value: summary.totalAttempts },
    { id: 'attempts_100', icon: '🚀', title: '100 次训练', description: '累计完成 100 次听写或口语评测', target: 100, value: summary.totalAttempts },
    { id: 'mastered_10', icon: '📚', title: '掌握 10 句', description: '10 个句子达到 80 分掌握线', target: 10, value: summary.masteredCount },
    { id: 'mastered_50', icon: '🎓', title: '掌握 50 句', description: '50 个句子达到 80 分掌握线', target: 50, value: summary.masteredCount },
    { id: 'story_first', icon: '📖', title: '绘本初读', description: '打开第一本分级绘本', target: 1, value: summary.storyReads },
    { id: 'story_10', icon: '🌍', title: '绘本达人', description: '累计阅读绘本 10 次', target: 10, value: summary.storyReads },
    { id: 'vocab_10', icon: '🔤', title: '拼写新秀', description: '累计完成 10 次词汇拼写', target: 10, value: summary.vocabPractices },
    { id: 'high_score', icon: '⭐', title: '高分表现', description: '单次训练达到 90 分以上', target: 90, value: Math.round(summary.bestScore || 0) },
  ];
  return defs.map((def) => {
    const value = Number(def.value) || 0;
    const unlocked = value >= def.target;
    return {
      id: def.id,
      icon: def.icon,
      title: def.title,
      description: def.description,
      unlocked,
      value: def.value,
      target: def.target,
      progress: unlocked ? 100 : Math.min(100, Math.round((value / def.target) * 100)),
    };
  });
}

function buildSuggestions({ contents, attempts, events, level, user, now, activeDaySet }) {
  const suggestions = [];
  const todayKey = pickAnchorDayKey(activeDaySet, now);
  const nonMastered = contents
    .filter((item) => item.status !== 'mastered')
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'review' ? -1 : 1;
      return String(a.lastAt || '').localeCompare(String(b.lastAt || ''));
    });
  for (const item of nonMastered.slice(0, 3)) {
    suggestions.push({
      id: 'review:' + item.sentenceId,
      priority: item.status === 'review' ? 'high' : 'medium',
      category: '复习',
      title: (item.status === 'review' ? '复习：' : '继续练习：') + truncateText(item.text, 46),
      reason: '最近得分 ' + item.latestScore + ' 分，尚未达到 ' + MASTERY_SCORE + ' 分掌握线；再完成一次' +
        (item.mode === 'dictation' ? '听写' : '跟读') + '即可巩固。',
      actionLabel: '立即复习',
      action: {
        type: 'practice',
        sentenceId: item.sentenceId,
        text: item.text,
        difficulty: item.difficulty,
        tab: 'dictation',
      },
    });
  }

  const weakMap = new Map();
  for (const attempt of attempts) {
    for (const phoneme of Array.isArray(attempt.weakPhonemes) ? attempt.weakPhonemes : []) {
      const key = String(phoneme || '').trim();
      if (!key) continue;
      if (!weakMap.has(key)) weakMap.set(key, { count: 0, sample: attempt });
      weakMap.get(key).count += 1;
    }
  }
  const phonemeCounts = sortCounts(
    new Map([...weakMap.entries()].map(([key, value]) => [key, value.count])),
  );
  const topPhoneme = phonemeCounts[0];
  if (topPhoneme) {
    const [phoneme, count] = topPhoneme;
    const sample = weakMap.get(phoneme)?.sample;
    if (sample) {
      suggestions.push({
        id: 'phoneme:' + phoneme,
        priority: 'high',
        category: '发音',
        title: '薄弱音素 ' + phoneme + ' 专项强化',
        reason: '该音素在 ' + count + ' 次训练中被标记为薄弱，建议对包含它的句子做口语跟读。',
        actionLabel: '口语强化',
        action: {
          type: 'practice',
          sentenceId: String(sample.sentenceId || 'unknown'),
          text: sample.referenceText || String(sample.sentenceId || 'unknown'),
          difficulty: String(sample.difficulty || 'B1').toUpperCase(),
          tab: 'speaking',
        },
      });
    }
  }

  const overdue = contents
    .filter((item) => item.status === 'mastered' && daysSince(item.lastAt, now) >= 7)
    .sort((a, b) => String(a.lastAt || '').localeCompare(String(b.lastAt || '')))[0];
  if (overdue) {
    suggestions.push({
      id: 'overdue:' + overdue.sentenceId,
      priority: 'medium',
      category: '复习',
      title: '超期未复习：' + truncateText(overdue.text, 42),
      reason: '这句已掌握但超过 7 天没有复习，建议再听写一次防止遗忘。',
      actionLabel: '巩固一次',
      action: {
        type: 'practice',
        sentenceId: overdue.sentenceId,
        text: overdue.text,
        difficulty: overdue.difficulty,
        tab: 'dictation',
      },
    });
  }

  const currentLevel = String(level?.cefrLevel || 'A2').toUpperCase();
  const targetLevel = String(user?.targetLevel || 'B1').toUpperCase();
  const currentIndex = CEFR_ORDER.indexOf(currentLevel);
  const targetIndex = CEFR_ORDER.indexOf(targetLevel);
  if (currentIndex >= 0 && targetIndex > currentIndex) {
    suggestions.push({
      id: 'target:' + targetLevel,
      priority: 'medium',
      category: '目标',
      title: '向目标等级 ' + targetLevel + ' 进阶',
      reason: '当前评估为 ' + currentLevel + '，目标为 ' + targetLevel + '；建议逐步挑战更高难度句子并保持双模式训练。',
      actionLabel: '查看 ' + targetLevel + ' 课程',
      action: { type: 'curriculum', level: targetLevel },
    });
  }

  const storyEvents = events.filter((event) =>
    event.kind === 'story_read' || event.kind === 'story_finish');
  const lastStoryAt = storyEvents.length ? storyEvents[storyEvents.length - 1].createdAt : '';
  if (!storyEvents.length || daysSince(lastStoryAt, now) >= 7) {
    suggestions.push({
      id: 'stories',
      priority: 'low',
      category: '绘本',
      title: storyEvents.length ? '再读一本英文绘本' : '开启绘本阅读',
      reason: storyEvents.length
        ? '距离上次绘本阅读已超过 7 天，分级绘本有助于在语境中积累表达。'
        : '还没有绘本阅读记录，可以从当前等级的分级绘本开始。',
      actionLabel: '前往绘本馆',
      action: { type: 'stories' },
    });
  }

  const vocabEvents = events.filter((event) => event.kind === 'vocab_practice');
  const lastVocabAt = vocabEvents.length ? vocabEvents[vocabEvents.length - 1].createdAt : '';
  if (!vocabEvents.length || daysSince(lastVocabAt, now) >= 7) {
    suggestions.push({
      id: 'vocabulary',
      priority: 'low',
      category: '词汇',
      title: vocabEvents.length ? '做一组词汇拼写练习' : '开始词汇拼写挑战',
      reason: vocabEvents.length
        ? '距离上次词汇练习已超过 7 天，拼写训练能帮助把被动词汇转为主动输出。'
        : '还没有词汇练习记录，试试词汇馆里的拼写模式。',
      actionLabel: '前往词汇馆',
      action: { type: 'vocabulary' },
    });
  }

  if (!activeDaySet.has(todayKey) && activeDaySet.size > 0) {
    const lastActiveAt = attempts.length || events.length
      ? [...attempts, ...events]
          .map((item) => String(item.createdAt || ''))
          .sort()
          .pop()
      : '';
    suggestions.push({
      id: 'daily',
      priority: daysSince(lastActiveAt, now) >= 2 ? 'high' : 'low',
      category: '节奏',
      title: daysSince(lastActiveAt, now) >= 2 ? '重新找回学习节奏' : '完成今日训练',
      reason: daysSince(lastActiveAt, now) >= 2
        ? '已超过 2 天没有新的训练记录，从今日计划开始完成一次短练习。'
        : '今天还没有新的训练记录，完成每日练习可保持连续打卡。',
      actionLabel: '前往今日计划',
      action: { type: 'daily' },
    });
  }

  const priorityRank = { high: 0, medium: 1, low: 2 };
  return suggestions
    .sort((a, b) => (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3))
    .slice(0, 8);
}

function truncateText(text, maxLength) {
  const value = String(text || '');
  return value.length > maxLength ? value.slice(0, maxLength - 1) + '…' : value;
}

function paginate(items, page, pageSize, { defaultPageSize = 10, maxPageSize = 50 } = {}) {
  const size = clampNumber(Math.trunc(Number(pageSize)) || defaultPageSize, 1, maxPageSize);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = clampNumber(Math.trunc(Number(page)) || 1, 1, totalPages);
  return {
    total,
    page: current,
    pageSize: size,
    totalPages,
    hasMore: current < totalPages,
    items: items.slice((current - 1) * size, current * size),
  };
}

/**
 * Builds the complete personal learning archive for one learner.
 */
export function buildUserRecords({
  attempts = [],
  events = [],
  user = null,
  level = null,
  now = new Date(),
  days = TRACKING_DEFAULT_DAYS,
  mode = '',
  status = '',
  q = '',
  page = 1,
  pageSize = 10,
  timelinePage = 1,
  timelinePageSize = 10,
} = {}) {
  const sortedAttempts = normalizeAttempts(attempts);
  const sortedEvents = normalizeEvents(events);
  const safeDays = normalizeTrackingDays(days, { fallback: TRACKING_DEFAULT_DAYS, max: TRACKING_MAX_DAYS });
  const allContents = aggregateContents(sortedAttempts);
  const activeDaySet = new Set();
  for (const attempt of sortedAttempts) {
    const key = recordDayKey(attempt);
    if (key) activeDaySet.add(key);
  }
  for (const event of sortedEvents) {
    const key = recordDayKey(event);
    if (key) activeDaySet.add(key);
  }
  const streaks = computeStreaks(activeDaySet, now);
  const dayKeys = buildDayKeys(safeDays, now, pickAnchorDayKey(activeDaySet, now));
  const daily = buildDailyBuckets(dayKeys, sortedAttempts, sortedEvents);

  const scores = sortedAttempts.map(scoreOfAttempt);
  const dictationCount = sortedAttempts.filter((attempt) => attempt.mode === 'dictation').length;
  const pronunciationCount = sortedAttempts.length - dictationCount;
  const storyReads = sortedEvents.filter((event) => event.kind === 'story_read').length;
  const storyFinishes = sortedEvents.filter((event) => event.kind === 'story_finish').length;
  const vocabPractices = sortedEvents.filter((event) => event.kind === 'vocab_practice').length;
  const allCreatedAt = [...sortedAttempts, ...sortedEvents]
    .map((item) => String(item.createdAt || ''))
    .filter(Boolean)
    .sort();

  const summary = {
    totalAttempts: sortedAttempts.length,
    dictationCount,
    pronunciationCount,
    avgScore: round1(average(scores)),
    bestScore: scores.length ? round1(Math.max(...scores)) : 0,
    activeDays: activeDaySet.size,
    currentStreak: streaks.currentStreak,
    longestStreak: streaks.longestStreak,
    contentCount: allContents.length,
    masteredCount: allContents.filter((item) => item.status === 'mastered').length,
    reviewCount: allContents.filter((item) => item.status === 'review').length,
    learningCount: allContents.filter((item) => item.status === 'learning').length,
    storyReads,
    storyFinishes,
    vocabPractices,
    eventCount: sortedEvents.length,
    firstStudyAt: allCreatedAt[0] || null,
    lastStudyAt: allCreatedAt[allCreatedAt.length - 1] || null,
  };

  const modeFilter = ['dictation', 'pronunciation'].includes(String(mode || ''))
    ? String(mode)
    : '';
  const statusFilter = ['mastered', 'review', 'learning'].includes(String(status || ''))
    ? String(status)
    : '';
  const needle = cleanString(q, 80).toLowerCase();
  const filteredContents = allContents.filter((item) => {
    if (modeFilter === 'dictation' && item.dictationCount === 0) return false;
    if (modeFilter === 'pronunciation' && item.pronunciationCount === 0) return false;
    if (statusFilter && item.status !== statusFilter) return false;
    if (needle && !item.text.toLowerCase().includes(needle) &&
      !item.sentenceId.toLowerCase().includes(needle)) return false;
    return true;
  });
  const contentsPage = paginate(filteredContents, page, pageSize, {
    defaultPageSize: 10,
    maxPageSize: 50,
  });

  const timelineItems = [];
  for (const attempt of sortedAttempts) {
    const modeLabel = attempt.mode === 'dictation' ? '精听听写' : '口音评测';
    timelineItems.push({
      id: String(attempt.id || ''),
      type: 'attempt',
      kind: attempt.mode === 'dictation' ? 'dictation' : 'pronunciation',
      title: String(attempt.referenceText || attempt.sentenceId || '训练句子'),
      subtitle: String(attempt.recognizedText || ''),
      sentenceId: String(attempt.sentenceId || ''),
      score: round1(scoreOfAttempt(attempt)),
      difficulty: String(attempt.difficulty || 'B1').toUpperCase(),
      detail: modeLabel + ' · ' + String(attempt.difficulty || 'B1').toUpperCase(),
      source: contentSourceOf(attempt.sentenceId).source,
      createdAt: attempt.createdAt || '',
      localDate: recordDayKey(attempt),
    });
  }
  for (const event of sortedEvents) {
    timelineItems.push({
      id: String(event.id || ''),
      type: 'event',
      kind: event.kind,
      title: String(event.title || event.contentId || LEARNING_EVENT_KIND_LABELS[event.kind] || event.kind),
      subtitle: String(event.detail || ''),
      contentId: String(event.contentId || ''),
      score: event.score === null || event.score === undefined ? null : round1(event.score),
      detail: String(event.detail || ''),
      createdAt: event.createdAt || '',
      localDate: recordDayKey(event),
    });
  }
  timelineItems.sort((a, b) => {
    const diff = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    return diff !== 0 ? diff : String(b.id || '').localeCompare(String(a.id || ''));
  });
  const timeline = paginate(timelineItems, timelinePage, timelinePageSize, {
    defaultPageSize: 10,
    maxPageSize: 50,
  });
  timeline.totalEvents = sortedEvents.length;
  timeline.totalAttempts = sortedAttempts.length;

  return {
    user: user || null,
    level: level || null,
    summary,
    daily,
    week: buildWeekComparison(sortedAttempts, sortedEvents, now),
    skills: buildSkillAnalysis(sortedAttempts, now),
    weakPhonemes: summarizeWeakPhonemes(sortedAttempts),
    achievements: buildAchievements(summary),
    modes: buildModeDistribution(sortedAttempts),
    difficulties: buildDifficultyDistribution(sortedAttempts),
    contents: {
      ...contentsPage,
      filters: { mode: modeFilter, status: statusFilter, q: needle },
      statusLabels: CONTENT_STATUS_LABELS,
    },
    stories: aggregateStories(sortedEvents),
    vocabulary: aggregateVocabulary(sortedEvents),
    timeline,
    suggestions: buildSuggestions({
      contents: allContents,
      attempts: sortedAttempts,
      events: sortedEvents,
      level,
      user,
      now,
      activeDaySet,
    }),
    generatedAt: now.toISOString(),
  };
}

/**
 * Builds the administrator tracking dashboard for a date range and user search.
 */
export function buildAdminTracking({
  attempts = [],
  events = [],
  users = [],
  now = new Date(),
  days = TRACKING_DEFAULT_DAYS,
  q = '',
  userPage = 1,
  userPageSize = 10,
} = {}) {
  const safeDays = normalizeTrackingDays(days, { fallback: TRACKING_DEFAULT_DAYS, max: TRACKING_MAX_DAYS });
  const dayKeys = buildDayKeys(safeDays, now);
  const daySet = new Set(dayKeys);
  const needle = cleanString(q, 80).toLowerCase();
  const filteredUsers = (Array.isArray(users) ? users : []).filter((user) => {
    if (!needle) return true;
    return (
      String(user.username || '').toLowerCase().includes(needle) ||
      String(user.displayName || '').toLowerCase().includes(needle) ||
      String(user.email || '').toLowerCase().includes(needle) ||
      String(user.id || '').toLowerCase().includes(needle)
    );
  });
  const scopedUserIds = new Set(filteredUsers.map((user) => String(user.id || '')));
  const inRange = (item) => scopedUserIds.has(String(item.userId || '')) && daySet.has(recordDayKey(item));
  const rangeAttempts = normalizeAttempts(attempts.filter(inRange));
  const rangeEvents = normalizeEvents(events.filter(inRange));
  const newUserDayKeys = filteredUsers
    .map((user) => utcDayKey(user.createdAt))
    .filter((key) => key && daySet.has(key));

  const activeUserIds = new Set();
  for (const item of [...rangeAttempts, ...rangeEvents]) {
    if (item.userId) activeUserIds.add(String(item.userId));
  }
  const trainedUserIds = new Set();
  for (const attempt of rangeAttempts) {
    if (attempt.userId) trainedUserIds.add(String(attempt.userId));
  }
  const storyLearnerIds = new Set();
  const vocabLearnerIds = new Set();
  for (const event of rangeEvents) {
    if (!event.userId) continue;
    if (event.kind === 'story_read' || event.kind === 'story_finish') {
      storyLearnerIds.add(String(event.userId));
    } else if (event.kind === 'vocab_practice') {
      vocabLearnerIds.add(String(event.userId));
    }
  }
  const scores = rangeAttempts.map(scoreOfAttempt);
  const storyReads = rangeEvents.filter((event) => event.kind === 'story_read').length;
  const storyFinishes = rangeEvents.filter((event) => event.kind === 'story_finish').length;
  const vocabPractices = rangeEvents.filter((event) => event.kind === 'vocab_practice').length;
  const dictationCount = rangeAttempts.filter((attempt) => attempt.mode === 'dictation').length;
  const summary = {
    days: safeDays,
    totalUsers: filteredUsers.length,
    activeUsers: activeUserIds.size,
    activeRate: percent(activeUserIds.size, filteredUsers.length),
    trainedUsers: trainedUserIds.size,
    storyLearners: storyLearnerIds.size,
    vocabLearners: vocabLearnerIds.size,
    newUsers: newUserDayKeys.length,
    trainingTotal: rangeAttempts.length,
    dictationCount,
    pronunciationCount: rangeAttempts.length - dictationCount,
    avgScore: round1(average(scores)),
    bestScore: scores.length ? round1(Math.max(...scores)) : 0,
    passCount: rangeAttempts.filter((attempt) => scoreOfAttempt(attempt) >= MASTERY_SCORE).length,
    passRate: percent(rangeAttempts.filter((attempt) => scoreOfAttempt(attempt) >= MASTERY_SCORE).length, rangeAttempts.length),
    storyReads,
    storyFinishes,
    vocabPractices,
    eventCount: rangeEvents.length,
  };
  const daily = buildDailyBuckets(dayKeys, rangeAttempts, rangeEvents, { newUserDayKeys });

  const contentGroups = new Map();
  for (const attempt of rangeAttempts) {
    const sentenceId = String(attempt.sentenceId || 'unknown');
    if (!contentGroups.has(sentenceId)) {
      contentGroups.set(sentenceId, {
        sentenceId,
        text: '',
        difficulty: String(attempt.difficulty || 'B1').toUpperCase(),
        attempts: 0,
        scores: [],
        learners: new Set(),
        lastAt: '',
      });
    }
    const entry = contentGroups.get(sentenceId);
    if (attempt.referenceText && !entry.text) entry.text = String(attempt.referenceText);
    entry.attempts += 1;
    entry.scores.push(scoreOfAttempt(attempt));
    if (attempt.userId) entry.learners.add(String(attempt.userId));
    if (attempt.createdAt && (!entry.lastAt || attempt.createdAt > entry.lastAt)) entry.lastAt = attempt.createdAt;
  }
  const contentStats = [...contentGroups.values()]
    .map((entry) => {
      const avgScore = round1(average(entry.scores));
      const belowCount = entry.scores.filter((score) => score < MASTERY_SCORE).length;
      return {
        sentenceId: entry.sentenceId,
        text: entry.text || entry.sentenceId,
        difficulty: entry.difficulty,
        source: contentSourceOf(entry.sentenceId).source,
        attempts: entry.attempts,
        learners: entry.learners.size,
        avgScore,
        bestScore: round1(Math.max(...entry.scores)),
        failRate: percent(belowCount, entry.scores.length),
        lastAt: entry.lastAt,
      };
    })
    .sort((a, b) => b.attempts - a.attempts || b.avgScore - a.avgScore);
  const topContent = contentStats.slice(0, 10);
  const hardestContent = contentStats
    .filter((item) => item.attempts >= 2 && item.avgScore < MASTERY_SCORE)
    .slice()
    .sort((a, b) => a.avgScore - b.avgScore || b.attempts - a.attempts)
    .slice(0, 8);

  const attemptsByUser = new Map();
  for (const attempt of rangeAttempts) {
    const key = String(attempt.userId || '');
    if (!attemptsByUser.has(key)) attemptsByUser.set(key, []);
    attemptsByUser.get(key).push(attempt);
  }
  const eventsByUser = new Map();
  for (const event of rangeEvents) {
    const key = String(event.userId || '');
    if (!eventsByUser.has(key)) eventsByUser.set(key, []);
    eventsByUser.get(key).push(event);
  }
  const userRows = filteredUsers.map((user) => {
    const id = String(user.id || '');
    const mineAttempts = attemptsByUser.get(id) || [];
    const mineEvents = eventsByUser.get(id) || [];
    const mineScores = mineAttempts.map(scoreOfAttempt);
    const activeDays = new Set();
    for (const item of [...mineAttempts, ...mineEvents]) {
      const key = recordDayKey(item);
      if (key) activeDays.add(key);
    }
    const streaks = computeStreaks(activeDays, now);
    const lastActiveAt = [...mineAttempts, ...mineEvents]
      .map((item) => String(item.createdAt || ''))
      .filter(Boolean)
      .sort()
      .pop() || '';
    const mineDictation = mineAttempts.filter((attempt) => attempt.mode === 'dictation').length;
    return {
      id,
      username: user.username || '',
      displayName: user.displayName || user.username || '',
      email: user.email || '',
      role: user.role || 'user',
      status: user.status || 'active',
      targetLevel: user.targetLevel || 'B1',
      createdAt: user.createdAt || '',
      lastLoginAt: user.lastLoginAt || null,
      attempts: mineAttempts.length,
      dictation: mineDictation,
      pronunciation: mineAttempts.length - mineDictation,
      avgScore: round1(average(mineScores)),
      bestScore: mineScores.length ? round1(Math.max(...mineScores)) : 0,
      activeDays: activeDays.size,
      currentStreak: streaks.currentStreak,
      storyReads: mineEvents.filter((event) => event.kind === 'story_read').length,
      storyFinishes: mineEvents.filter((event) => event.kind === 'story_finish').length,
      vocabPractices: mineEvents.filter((event) => event.kind === 'vocab_practice').length,
      lastActiveAt,
    };
  });
  userRows.sort((a, b) => {
    const activityDiff = (b.attempts + b.storyReads + b.vocabPractices) -
      (a.attempts + a.storyReads + a.vocabPractices);
    if (activityDiff !== 0) return activityDiff;
    const lastDiff = String(b.lastActiveAt || '').localeCompare(String(a.lastActiveAt || ''));
    if (lastDiff !== 0) return lastDiff;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
  const userTable = paginate(userRows, userPage, userPageSize, {
    defaultPageSize: 10,
    maxPageSize: 5000,
  });

  const userMap = new Map(filteredUsers.map((user) => [String(user.id || ''), user]));
  const recent = [];
  for (const attempt of rangeAttempts) {
    const user = userMap.get(String(attempt.userId || ''));
    if (!user) continue;
    const modeLabel = attempt.mode === 'dictation' ? '精听听写' : '口音评测';
    recent.push({
      id: String(attempt.id || ''),
      type: 'attempt',
      kind: attempt.mode === 'dictation' ? 'dictation' : 'pronunciation',
      userId: String(user.id),
      username: user.username || '',
      displayName: user.displayName || user.username || '',
      title: String(attempt.referenceText || attempt.sentenceId || '训练句子'),
      detail: modeLabel + ' · ' + String(attempt.difficulty || 'B1').toUpperCase(),
      score: round1(scoreOfAttempt(attempt)),
      createdAt: attempt.createdAt || '',
      localDate: recordDayKey(attempt),
    });
  }
  for (const event of rangeEvents) {
    const user = userMap.get(String(event.userId || ''));
    if (!user) continue;
    const kindLabel = LEARNING_EVENT_KIND_LABELS[event.kind] || event.kind;
    recent.push({
      id: String(event.id || ''),
      type: 'event',
      kind: event.kind,
      userId: String(user.id),
      username: user.username || '',
      displayName: user.displayName || user.username || '',
      title: String(event.title || event.contentId || kindLabel),
      detail: String(event.detail || kindLabel),
      score: event.score === null || event.score === undefined ? null : round1(event.score),
      createdAt: event.createdAt || '',
      localDate: recordDayKey(event),
    });
  }
  recent.sort((a, b) => {
    const diff = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    return diff !== 0 ? diff : String(b.id || '').localeCompare(String(a.id || ''));
  });

  // Learners who registered a while ago but have gone quiet for 7+ days.
  const inactiveAll = filteredUsers
    .map((user) => {
      const lastActiveAt = user.lastActiveAt || null;
      const inactiveDays = lastActiveAt ? Math.floor(daysSince(lastActiveAt, now)) : null;
      const registeredDays = Math.floor(daysSince(user.createdAt, now));
      return {
        id: String(user.id || ''),
        username: user.username || '',
        displayName: user.displayName || user.username || '',
        status: user.status || 'active',
        createdAt: user.createdAt || '',
        lastActiveAt,
        inactiveDays: Number.isFinite(inactiveDays) ? inactiveDays : null,
        registeredDays: Number.isFinite(registeredDays) ? registeredDays : null,
        attempts: Number(user.attempts) || 0,
      };
    })
    .filter((row) => {
      if (row.status !== 'active') return false;
      if (row.registeredDays !== null && row.registeredDays < 3) return false;
      return row.inactiveDays === null || row.inactiveDays >= 7;
    })
    .sort((a, b) => {
      if (a.inactiveDays === null && b.inactiveDays === null) {
        return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      }
      if (a.inactiveDays === null) return -1;
      if (b.inactiveDays === null) return 1;
      return b.inactiveDays - a.inactiveDays;
    });
  const inactiveUsers = inactiveAll.slice(0, 8);

  return {
    range: {
      days: safeDays,
      from: dayKeys[0],
      to: dayKeys[dayKeys.length - 1],
    },
    summary,
    daily,
    modes: buildModeDistribution(rangeAttempts),
    difficulties: buildDifficultyDistribution(rangeAttempts),
    scoreBuckets: buildScoreBuckets(rangeAttempts),
    topContent,
    stories: aggregateStories(rangeEvents),
    vocabulary: aggregateVocabulary(rangeEvents),
    insights: {
      inactiveUsers,
      inactiveCount: inactiveAll.length,
      hardestContent,
    },
    userTable,
    recent: recent.slice(0, 40),
    filters: { q: needle, days: safeDays },
    generatedAt: now.toISOString(),
  };
}