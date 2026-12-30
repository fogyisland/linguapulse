/**
 * AI deep-response branch for B2/C1 scene dialogues (AI 深度应答).
 *
 * When a learner picks a non-best scripted line in an eligible scene, the
 * system role can improvise an in-character reply through the admin-configured
 * OpenAI-compatible endpoint (ai_client.js). Design invariants:
 *
 * 1. The learner's utterance is never free text — `chosenSlot` must index one
 *    of the scene's own scripted choices, so no untrusted prompt payload ever
 *    reaches the model.
 * 2. The model must answer with a strict JSON object; a malformed reply is
 *    converted into a short error and the client falls back to the scripted
 *    next turn without breaking the dialogue flow.
 * 3. Replies are length-capped so a runaway model cannot flood the UI.
 */

import { chatCompletion } from './ai_client.js';
import { getSceneById } from './scenes.js';

/** Levels whose scenes may use the AI deep-response branch. */
export const SCENE_AI_LEVELS = Object.freeze(['B2', 'C1']);

/** Output-length caps (characters) applied after parsing the model reply. */
const REPLY_EN_MAX = 600;
const REPLY_ZH_MAX = 300;
const COACHING_MAX = 240;

/**
 * True when the scene qualifies for the AI branch (B2/C1 only).
 */
export function isSceneAiEligible(scene) {
  return Boolean(scene && SCENE_AI_LEVELS.includes(scene.level));
}

/**
 * Validates an AI-reply request against the static scene registry.
 * Returns `{ ok: true, scene, turnIndex, choice }` on success or
 * `{ ok: false, status, error }` with an HTTP status for the caller.
 */
export function validateAiReplyRequest({ sceneId, turnIndex, chosenSlot }) {
  const scene = getSceneById(sceneId);
  if (!scene) {
    return { ok: false, status: 404, error: '场景不存在或尚未上线' };
  }
  if (!isSceneAiEligible(scene)) {
    return { ok: false, status: 400, error: 'AI 深度应答仅面向 B2/C1 场景开放' };
  }
  const turn = Number(turnIndex);
  if (!Number.isInteger(turn) || turn < 0 || turn >= scene.turns.length) {
    return { ok: false, status: 400, error: 'turnIndex 超出场景回合范围' };
  }
  const slot = Number(chosenSlot);
  if (!Number.isInteger(slot) || slot < 0 || slot >= scene.turns[turn].choices.length) {
    return { ok: false, status: 400, error: 'chosenSlot 必须指向该回合的三个选项之一' };
  }
  return { ok: true, scene, turnIndex: turn, choice: scene.turns[turn].choices[slot] };
}

/**
 * Builds the chat messages for one deep-response call. Past turns replay the
 * canonical (best) script; the current turn carries the learner's actually
 * chosen line so the model can react to its wording.
 */
export function buildAiReplyMessages({ scene, turnIndex, choice }) {
  const qualityLabels = { best: 'best/idiomatic', ok: 'acceptable', weak: 'suboptimal' };
  const bestLine = scene.turns[turnIndex].choices[0].en;
  const systemPrompt = [
    `You are "${scene.roles.system.name}" (${scene.roles.system.nameZh}), roleplaying in a scripted English-learning dialogue.`,
    `Scenario: ${scene.intro.en}`,
    `The learner plays "${scene.roles.user.name}". This is a CEFR ${scene.level} speaking exercise.`,
    'The dialogue so far replays below. React ONLY to the last learner line, in character, staying inside the scenario.',
    'If the learner\'s line was unclear, awkward or impolite, respond the way a real person would (ask for clarification, gently push back, or steer on) and keep the scenario moving.',
    'Never break character. Never mention that you are an AI or a language model.',
    'Respond with ONLY a JSON object, no markdown fences, exactly this shape:',
    '{"replyEn": "1-3 sentences of in-character English", "replyZh": "对应的中文大意", "coaching": "用中文点评学员这句台词：问题在哪、如何向更地道的说法靠拢（1-2 句）"}',
  ].join(' ');
  const messages = [{ role: 'system', content: systemPrompt }];
  for (let index = 0; index < turnIndex; index++) {
    const turn = scene.turns[index];
    messages.push({ role: 'assistant', content: turn.system.en });
    messages.push({ role: 'user', content: turn.choices[0].en });
  }
  messages.push({
    role: 'user',
    content:
      `${choice.en}\n\n` +
      `[This line is rated ${qualityLabels[choice.quality] || choice.quality} for this moment. ` +
      `The best scripted line would have been: "${bestLine}"]`,
  });
  return messages;
}

/**
 * Extracts and sanitises the JSON reply from a model completion. Tolerates
 * markdown fences and stray prose around the object; throws a short,
 * user-facing error when the payload is unusable.
 */
export function extractAiReplyJson(content) {
  const raw = String(content || '');
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) {
    throw new Error('AI 返回缺少 JSON 对象');
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch (error) {
    throw new Error('AI 返回的 JSON 无法解析');
  }
  const replyEn = String(parsed?.replyEn ?? '').trim();
  const replyZh = String(parsed?.replyZh ?? '').trim();
  const coaching = String(parsed?.coaching ?? '').trim();
  if (!replyEn) throw new Error('AI 返回缺少 replyEn');
  if (!replyZh) throw new Error('AI 返回缺少 replyZh');
  return {
    replyEn: replyEn.slice(0, REPLY_EN_MAX),
    replyZh: replyZh.slice(0, REPLY_ZH_MAX),
    coaching: coaching.slice(0, COACHING_MAX),
  };
}

/**
 * Full deep-response call: prompt build → chatCompletion → JSON extraction.
 * Throws with a short user-facing message on any failure so the HTTP layer
 * can surface it and the client can fall back to the scripted dialogue.
 */
export async function generateSceneAiReply({ ai, scene, turnIndex, choice }) {
  const messages = buildAiReplyMessages({ scene, turnIndex, choice });
  const result = await chatCompletion(ai, messages, {
    maxTokens: 400,
    temperature: 0.8,
  });
  const reply = extractAiReplyJson(result.content);
  return { ...reply, model: result.model };
}
