/**
 * CEFR level metadata and the transparent grading rubric shared by the cloud
 * API, the web portal and the import scripts.
 *
 * Content grading rules (documented in one place so the UI can explain them):
 *   - Curriculum sentences: hand-authored by the teaching team from sentence
 *     structure, vocabulary difficulty and connected-speech phenomena.
 *   - Vocabulary: each headword is explicitly assigned a CEFR band.
 *   - Reading library: multi-factor readability rubric (gradeReadingText)
 *     combining sentence length, long-word share, average word length and
 *     total volume.
 *   - Learner level: evaluated from real attempts by evaluator.js (score +
 *     sample breadth + difficulty gating) — never from content labels alone.
 */

export const CEFR_LEVELS = ['A2', 'B1', 'B2', 'C1'];

export const LEVEL_GUIDE = {
  A2: {
    name: '基础生存',
    tagline: '生活短句 · 高频词 · 清晰语流',
    description: '能在出行、购物、日常交流等熟悉场景中听懂并说出结构直接的短句，重点建立辨音与开口习惯。',
    criteria: ['生活场景短句，结构直接', '日常高频词与熟悉话题', '语流清晰，偶有连读弱读'],
  },
  B1: {
    name: '独立表达',
    tagline: '常见话题 · 复合句 · 缩读弱读',
    description: '能独立应对职场礼貌、日常协作等常见话题，开始捕捉缩读、弱读与常见连读。',
    criteria: ['常见职场 / 生活话题', '含从句或礼貌请求等复合结构', '出现缩读、弱读与基础连读'],
  },
  B2: {
    name: '流利进阶',
    tagline: '复杂句 · 地道表达 · 多重语流',
    description: '能听懂并复述结构复杂、表达地道的句子，理解连读、同化、失去爆破等叠加现象。',
    criteria: ['复合句与地道习语表达', '商务、技术协作等较复杂话题', '多重语流现象叠加'],
  },
  C1: {
    name: '高级精准',
    tagline: '抽象观点 · 专业话题 · 信息密度高',
    description: '能处理抽象观点与专业话题的长难句，关注信息层次、弱读与细微语气差异。',
    criteria: ['抽象观点、专业或技术面试话题', '长难句与较高信息密度', '需要分层切分与弱读辨识'],
  },
};

export function levelGuide() {
  return CEFR_LEVELS.map((level) => ({ level, ...LEVEL_GUIDE[level] }));
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

/**
 * Reading-band rubric (readability-v2) for picture books / graded readers.
 *
 * Metrics are computed from the full text (sentences array joined):
 *   - avgWordsPerSentence : sentence load      (5 -> 18 words maps 0 -> 1)
 *   - longWordShare       : long-word load     (8% -> 22% of words >= 7 letters)
 *   - avgWordLength       : lexical complexity (3.8 -> 4.6 letters per word)
 *   - totalWords          : volume             (80 -> 400 words total)
 *
 * Weighted score 0..100 -> A2 <= 30, B1 <= 50, B2 <= 68, C1 > 68.
 *
 * @param {Array<string|{text?: string}>} sentences
 * @returns {{ level: string, score: number, basis: string, metrics: object }}
 */
export function gradeReadingText(sentences) {
  const text = (Array.isArray(sentences) ? sentences : [])
    .map((sentence) => (typeof sentence === 'string' ? sentence : (sentence && sentence.text) || ''))
    .join(' ')
    .trim();
  const words = (text.match(/[A-Za-z][A-Za-z'’-]*/g) || []).map((word) => word.toLowerCase());
  const totalWords = words.length;
  const sentenceParts = text
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter((part) => /[A-Za-z]/.test(part));
  const sentenceCount = Math.max(1, sentenceParts.length);
  const avgWordsPerSentence = totalWords / sentenceCount;
  const longWordShare = totalWords
    ? words.filter((word) => word.length >= 7).length / totalWords
    : 0;
  const avgWordLength = totalWords
    ? words.reduce((sum, word) => sum + word.length, 0) / totalWords
    : 0;

  const score = Math.round(
    100 * (
      0.40 * clamp01((avgWordsPerSentence - 5) / 13) +
      0.25 * clamp01((longWordShare - 0.08) / 0.14) +
      0.20 * clamp01((avgWordLength - 3.8) / 0.8) +
      0.15 * clamp01((totalWords - 80) / 320)
    ),
  );
  const level = score <= 30 ? 'A2' : score <= 50 ? 'B1' : score <= 68 ? 'B2' : 'C1';

  return {
    level,
    score,
    basis: 'readability-v2',
    metrics: {
      totalWords,
      sentenceCount,
      avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
      longWordShare: Math.round(longWordShare * 100) / 100,
      avgWordLength: Math.round(avgWordLength * 10) / 10,
    },
  };
}
