/**
 * Server-side pronunciation & transcript alignment scorer for web & client
 * speaking drills, producing word-level and phoneme-level diagnostics.
 */
export function assessSpeakingTranscript({
  referenceText,
  spokenText,
  durationMs = 2400,
}) {
  const targetWords = tokenize(referenceText);
  const spokenWords = tokenize(spokenText);
  const aligned = alignWordSequences(targetWords, spokenWords);

  const words = [];
  const weakPhonemes = [];
  let scoreSum = 0;
  let matched = 0;

  for (const { target, spoken } of aligned) {
    const sim = similarity(target, spoken);
    const wordScore = Math.round(clamp(sim * 100, 0, 100) * 10) / 10;
    if (wordScore >= 75) matched++;
    scoreSum += wordScore;

    const phonemes = estimatePhonemes(target, wordScore);
    for (const p of phonemes) {
      if (p.accuracyScore < 70 && !weakPhonemes.includes(p.symbol)) {
        weakPhonemes.push(p.symbol);
      }
    }

    words.push({
      word: target,
      spoken,
      accuracyScore: wordScore,
      errorType: !spoken
        ? 'Omission'
        : wordScore < 65
          ? 'Mispronunciation'
          : 'None',
      phonemes,
    });
  }

  const accuracyScore =
    targetWords.length === 0 ? 0 : round1(scoreSum / targetWords.length);
  const completenessScore =
    targetWords.length === 0
      ? 0
      : round1(Math.min(100, (spokenWords.length / targetWords.length) * 100));

  // Estimate fluency based on speaking rate (ideal ~2.3 words/sec)
  const seconds = Math.max(0.8, durationMs / 1000);
  const wps = spokenWords.length / seconds;
  const fluencyPenalty = Math.abs(wps - 2.3) * 8;
  const fluencyScore = round1(
    clamp(accuracyScore * 0.85 + (100 - fluencyPenalty) * 0.15, 0, 100),
  );
  const prosodyScore = round1(
    clamp(accuracyScore * 0.55 + fluencyScore * 0.45, 0, 100),
  );
  const overallScore = round1(
    accuracyScore * 0.4 +
      fluencyScore * 0.25 +
      prosodyScore * 0.2 +
      completenessScore * 0.15,
  );

  let coachingTip = '发音清晰自然，可以尝试加速至母语者连读节奏！';
  if (completenessScore < 80) {
    coachingTip = '检测到部分漏词，建议先放慢语速完整跟读每个实词。';
  } else if (weakPhonemes.length > 0) {
    coachingTip = `重点关注低分音素 ${weakPhonemes.slice(0, 3).join(' ')}，点击下方标红单词可查看拆解。`;
  }

  return {
    overallScore,
    accuracyScore,
    fluencyScore,
    completenessScore,
    prosodyScore,
    recognizedText: spokenText,
    matchedWords: matched,
    totalWords: targetWords.length,
    words,
    weakPhonemes,
    coachingTip,
  };
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function similarity(a, b) {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;
  const dist = levenshtein(a, b);
  return 1 - dist / Math.max(a.length, b.length);
}

function levenshtein(s, t) {
  const m = s.length;
  const n = t.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n];
}

/**
 * Word-level Needleman-Wunsch alignment so an omitted or inserted word does
 * not shift and penalize every subsequent word in the sentence.
 */
function alignWordSequences(targetWords, spokenWords) {
  const m = targetWords.length;
  const n = spokenWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const gapPenalty = 0.65;

  for (let i = 1; i <= m; i++) dp[i][0] = i * gapPenalty;
  for (let j = 1; j <= n; j++) dp[0][j] = j * gapPenalty;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const subCost = 1 - similarity(targetWords[i - 1], spokenWords[j - 1]);
      dp[i][j] = Math.min(
        dp[i - 1][j - 1] + subCost,
        dp[i - 1][j] + gapPenalty,
        dp[i][j - 1] + gapPenalty,
      );
    }
  }

  const pairs = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const subCost = 1 - similarity(targetWords[i - 1], spokenWords[j - 1]);
      if (Math.abs(dp[i][j] - (dp[i - 1][j - 1] + subCost)) < 1e-9) {
        pairs.push({ target: targetWords[i - 1], spoken: spokenWords[j - 1] });
        i--;
        j--;
        continue;
      }
    }
    if (i > 0 && Math.abs(dp[i][j] - (dp[i - 1][j] + gapPenalty)) < 1e-9) {
      pairs.push({ target: targetWords[i - 1], spoken: '' });
      i--;
    } else {
      // Extra spoken word (insertion): skip without penalizing later targets.
      j--;
    }
  }
  return pairs.reverse();
}

function estimatePhonemes(word, wordScore) {
  const pairs = [
    ['th', '/θ/'],
    ['sh', '/ʃ/'],
    ['ch', '/tʃ/'],
    ['ng', '/ŋ/'],
    ['oo', '/u/'],
    ['ee', '/i/'],
  ];
  const found = [];
  let cursor = word;
  for (const [digraph, ipa] of pairs) {
    if (cursor.includes(digraph)) {
      found.push({ symbol: ipa, accuracyScore: wordScore });
      cursor = cursor.replace(digraph, '');
    }
  }
  return found;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}
