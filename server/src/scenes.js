/**
 * Scene-based English learning (场景式英语) — static content registry and
 * per-user progress aggregation.
 *
 * Scene scripts ship as four static data modules (A2 / B1 / B2 / C1), each
 * holding five hand-curated dialogue scenes. Nothing here touches the
 * database: every shadowing turn is recorded through the existing
 * `/api/assess/speaking` channel with `sentenceId: "scene:<id>:<turn>"`, so
 * per-user progress is derived by replaying pronunciation attempts.
 *
 * Data integrity is validated once at module load — a malformed content
 * module fails fast at boot instead of rendering a broken dialogue mid-run.
 */

import { A2_SCENES } from './scene_data_a2.js';
import { B1_SCENES } from './scene_data_b1.js';
import { B2_SCENES } from './scene_data_b2.js';
import { C1_SCENES } from './scene_data_c1.js';

export const SCENE_LEVELS = Object.freeze(['A2', 'B1', 'B2', 'C1']);

/** Attempt sentenceId namespace used by the scene trainer. */
export const SCENE_SENTENCE_PREFIX = 'scene:';

/** Choice slots are ordered best -> ok -> weak; slot 0 is the shadowing line. */
const SCENE_QUALITY_ORDER = ['best', 'ok', 'weak'];

/** Minimum turns for a scene to count as a dialogue. */
const MIN_TURNS = 3;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateChoice(choice, where, slot) {
  if (!choice || typeof choice !== 'object') {
    throw new Error(`${where} choices[${slot}] is missing`);
  }
  if (choice.quality !== SCENE_QUALITY_ORDER[slot]) {
    throw new Error(`${where} choices[${slot}] must have quality "${SCENE_QUALITY_ORDER[slot]}"`);
  }
  for (const field of ['en', 'zh', 'feedback']) {
    if (!isNonEmptyString(choice[field])) {
      throw new Error(`${where} choices[${slot}].${field} must be a non-empty string`);
    }
  }
}

function validateTurn(turn, where, turnIndex) {
  if (!turn || typeof turn !== 'object') {
    throw new Error(`${where} turn ${turnIndex} is not an object`);
  }
  if (!turn.system || typeof turn.system !== 'object' ||
      !isNonEmptyString(turn.system.en) || !isNonEmptyString(turn.system.zh)) {
    throw new Error(`${where} turn ${turnIndex} needs bilingual system lines`);
  }
  if (!Array.isArray(turn.choices) || turn.choices.length !== SCENE_QUALITY_ORDER.length) {
    throw new Error(`${where} turn ${turnIndex} must offer exactly ${SCENE_QUALITY_ORDER.length} choices`);
  }
  turn.choices.forEach((choice, slot) => validateChoice(choice, `${where} turn ${turnIndex}`, slot));
  if (!isNonEmptyString(turn.speechTip)) {
    throw new Error(`${where} turn ${turnIndex}.speechTip must be a non-empty string`);
  }
}

function validateScene(scene, index) {
  const where = `scene#${index}`;
  if (!scene || typeof scene !== 'object') {
    throw new Error(`${where} is not an object`);
  }
  if (!isNonEmptyString(scene.id) || !/^[a-z0-9-]{3,60}$/.test(scene.id)) {
    throw new Error(`${where} has an invalid id`);
  }
  const whereId = `scene "${scene.id}"`;
  if (!SCENE_LEVELS.includes(scene.level)) {
    throw new Error(`${whereId} has unknown level "${scene.level}"`);
  }
  for (const field of ['category', 'title', 'titleZh']) {
    if (!isNonEmptyString(scene[field])) {
      throw new Error(`${whereId}.${field} must be a non-empty string`);
    }
  }
  if (!Number.isInteger(scene.minutes) || scene.minutes <= 0 || scene.minutes > 60) {
    throw new Error(`${whereId}.minutes must be a positive integer`);
  }
  if (!scene.intro || typeof scene.intro !== 'object' ||
      !isNonEmptyString(scene.intro.en) || !isNonEmptyString(scene.intro.zh)) {
    throw new Error(`${whereId}.intro needs bilingual copy`);
  }
  if (!scene.roles || typeof scene.roles !== 'object' ||
      !scene.roles.system || !isNonEmptyString(scene.roles.system.name) ||
      !scene.roles.user || !isNonEmptyString(scene.roles.user.name)) {
    throw new Error(`${whereId}.roles needs named system/user roles`);
  }
  if (!Array.isArray(scene.tips) || scene.tips.length === 0 || !scene.tips.every(isNonEmptyString)) {
    throw new Error(`${whereId}.tips must be a non-empty string list`);
  }
  if (!Array.isArray(scene.keyPhrases) || scene.keyPhrases.length === 0 ||
      !scene.keyPhrases.every((p) => p && isNonEmptyString(p.en) && isNonEmptyString(p.zh))) {
    throw new Error(`${whereId}.keyPhrases must be a bilingual phrase list`);
  }
  if (!Array.isArray(scene.turns) || scene.turns.length < MIN_TURNS) {
    throw new Error(`${whereId} needs at least ${MIN_TURNS} turns`);
  }
  scene.turns.forEach((turn, turnIndex) => validateTurn(turn, whereId, turnIndex));
  if (!scene.completion || typeof scene.completion !== 'object' ||
      !isNonEmptyString(scene.completion.en) || !isNonEmptyString(scene.completion.zh)) {
    throw new Error(`${whereId}.completion needs bilingual copy`);
  }
}

const ALL_SCENES = [...A2_SCENES, ...B1_SCENES, ...B2_SCENES, ...C1_SCENES];
ALL_SCENES.forEach(validateScene);

const seenSceneIds = new Set();
for (const scene of ALL_SCENES) {
  if (seenSceneIds.has(scene.id)) throw new Error(`duplicate scene id: ${scene.id}`);
  seenSceneIds.add(scene.id);
}

const SCENE_INDEX = new Map(ALL_SCENES.map((scene) => [scene.id, scene]));

/** Catalog view of every scene (no heavy turn payloads). */
export function listSceneSummaries() {
  return ALL_SCENES.map((scene) => ({
    id: scene.id,
    level: scene.level,
    category: scene.category,
    title: scene.title,
    titleZh: scene.titleZh,
    minutes: scene.minutes,
    turnCount: scene.turns.length,
  }));
}

/** Full scene by id, or null when unknown. */
export function getSceneById(sceneId) {
  return SCENE_INDEX.get(String(sceneId || '')) || null;
}

/** Attempt sentenceId for one shadowing turn. */
export function sceneSentenceId(sceneId, turnIndex) {
  return `${SCENE_SENTENCE_PREFIX}${sceneId}:${turnIndex}`;
}

/** Parses "scene:<sceneId>:<turnIndex>"; returns null for foreign ids. */
function parseSceneSentenceId(sentenceId) {
  const raw = String(sentenceId || '');
  if (!raw.startsWith(SCENE_SENTENCE_PREFIX)) return null;
  const rest = raw.slice(SCENE_SENTENCE_PREFIX.length);
  const separator = rest.lastIndexOf(':');
  if (separator <= 0) return null;
  const turnIndex = Number(rest.slice(separator + 1));
  if (!Number.isInteger(turnIndex) || turnIndex < 0) return null;
  return { sceneId: rest.slice(0, separator), turnIndex };
}

/**
 * Aggregates pronunciation attempts into per-scene progress.
 *
 * `attempts` is the user's attempt list from the store (order not guaranteed).
 * Returns a map keyed by scene id: `{ turnsDone, bestByTurn, completed,
 * avgScore, lastAt }`. Foreign sentenceIds and unknown/overrun turn indexes
 * are ignored so stale or hand-crafted attempts cannot corrupt the summary.
 */
export function summarizeSceneProgress(attempts) {
  const progress = {};
  const list = Array.isArray(attempts) ? attempts : [];
  for (const attempt of list) {
    const parsed = parseSceneSentenceId(attempt?.sentenceId);
    if (!parsed) continue;
    const scene = SCENE_INDEX.get(parsed.sceneId);
    if (!scene || parsed.turnIndex >= scene.turns.length) continue;
    let entry = progress[parsed.sceneId];
    if (!entry) {
      entry = progress[parsed.sceneId] = {
        sceneId: parsed.sceneId,
        level: scene.level,
        turnCount: scene.turns.length,
        bestByTurn: {},
        turnsDone: 0,
        completed: false,
        avgScore: 0,
        lastAt: null,
      };
    }
    const score = Math.round(Number(attempt?.overallScore ?? 0));
    const safeScore = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0;
    const known = entry.bestByTurn[parsed.turnIndex] !== undefined;
    if (!known || safeScore > entry.bestByTurn[parsed.turnIndex]) {
      if (!known) entry.turnsDone += 1;
      entry.bestByTurn[parsed.turnIndex] = safeScore;
    }
    const createdAt = typeof attempt?.createdAt === 'string' ? attempt.createdAt : '';
    if (createdAt && (!entry.lastAt || createdAt > entry.lastAt)) entry.lastAt = createdAt;
  }
  for (const entry of Object.values(progress)) {
    entry.completed = entry.turnsDone >= entry.turnCount;
    const scores = Object.values(entry.bestByTurn);
    entry.avgScore = scores.length
      ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
      : 0;
  }
  return progress;
}
