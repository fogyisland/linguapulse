const DIFFICULTY_WEIGHT = {
  A2: 0.85,
  B1: 1.0,
  B2: 1.15,
  C1: 1.3,
};

/**
 * Rigorous proficiency evaluator combining:
 * 1. Exponential time-decay weighting (14-day half-life)
 * 2. Difficulty calibration (A2=0.85 .. C1=1.30)
 * 3. Multi-dimensional composite scoring (Dictation 35% + Speaking 65%)
 * 4. Sample-size confidence gating before unlocking higher CEFR tiers
 * 5. Weak phoneme frequency & severity ranking
 */
export function evaluateUserProficiency(attempts, now = new Date()) {
  if (!attempts || attempts.length === 0) {
    return {
      cefrLevel: 'A2',
      calibratedScore: 0,
      listeningScore: 0,
      speakingScore: 0,
      confidence: 0,
      totalAttempts: 0,
      weakPhonemes: [],
      breakdownByDifficulty: {},
      recommendation: '请先完成至少 1 次精听听写或口音评测，云端将为您生成精准 CEFR 能力画像。',
      evaluatedAt: now.toISOString(),
    };
  }

  const halfLifeDays = 14;
  const decayLambda = Math.LN2 / halfLifeDays;

  let listeningWeightedSum = 0;
  let listeningWeightTotal = 0;
  let speakingWeightedSum = 0;
  let speakingWeightTotal = 0;
  let calibratedSum = 0;
  let calibratedWeightTotal = 0;

  const difficultyStats = {};
  const phonemeStats = new Map();
  const highDifficultySet = new Set();

  for (const att of attempts) {
    const attDate = new Date(att.createdAt || now.toISOString());
    const ageDays = Math.max(
      0,
      (now.getTime() - attDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const timeWeight = Math.exp(-decayLambda * ageDays);
    const diffKey = DIFFICULTY_WEIGHT[att.difficulty] ? att.difficulty : 'B1';
    const diffMult = DIFFICULTY_WEIGHT[diffKey];

    // Multi-dimensional speaking score vs dictation accuracy
    const rawScore =
      att.mode === 'dictation'
        ? clampScore(att.accuracyScore || att.overallScore)
        : clampScore(
            att.accuracyScore * 0.4 +
              att.fluencyScore * 0.25 +
              att.prosodyScore * 0.2 +
              att.completenessScore * 0.15,
          );

    const calibrated = clampScore(rawScore * diffMult);
    calibratedSum += calibrated * timeWeight;
    calibratedWeightTotal += timeWeight;

    if (att.mode === 'dictation') {
      listeningWeightedSum += rawScore * timeWeight;
      listeningWeightTotal += timeWeight;
    } else {
      speakingWeightedSum += rawScore * timeWeight;
      speakingWeightTotal += timeWeight;
    }

    if (!difficultyStats[diffKey]) {
      difficultyStats[diffKey] = { count: 0, sum: 0 };
    }
    difficultyStats[diffKey].count += 1;
    difficultyStats[diffKey].sum += rawScore;

    if ((diffKey === 'B2' || diffKey === 'C1') && rawScore >= 75) {
      highDifficultySet.add(att.sentenceId);
    }

    if (Array.isArray(att.weakPhonemes)) {
      for (const ph of att.weakPhonemes) {
        const clean = String(ph).trim();
        if (!clean) continue;
        phonemeStats.set(clean, (phonemeStats.get(clean) || 0) + timeWeight);
      }
    }
  }

  const listeningScore =
    listeningWeightTotal > 0
      ? round1(listeningWeightedSum / listeningWeightTotal)
      : 0;
  const speakingScore =
    speakingWeightTotal > 0
      ? round1(speakingWeightedSum / speakingWeightTotal)
      : 0;

  let compositeScore;
  if (listeningWeightTotal > 0 && speakingWeightTotal > 0) {
    compositeScore = round1(
      (calibratedSum / calibratedWeightTotal) * 0.4 +
        (listeningScore * 0.35 + speakingScore * 0.65) * 0.6,
    );
  } else {
    compositeScore = round1(calibratedSum / calibratedWeightTotal);
  }

  const confidence = round2(Math.min(1, attempts.length / 8));
  const cefrLevel = mapToRigorousCefr({
    compositeScore,
    attemptsCount: attempts.length,
    highDifficultyCount: highDifficultySet.size,
  });

  const weakPhonemes = [...phonemeStats.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([ph]) => ph);

  const breakdownByDifficulty = {};
  for (const [k, v] of Object.entries(difficultyStats)) {
    breakdownByDifficulty[k] = {
      attempts: v.count,
      averageScore: round1(v.sum / v.count),
    };
  }

  const recommendation = buildRecommendation({
    cefrLevel,
    listeningScore,
    speakingScore,
    weakPhonemes,
    confidence,
  });

  return {
    cefrLevel,
    calibratedScore: compositeScore,
    listeningScore,
    speakingScore,
    confidence,
    totalAttempts: attempts.length,
    weakPhonemes,
    breakdownByDifficulty,
    recommendation,
    evaluatedAt: now.toISOString(),
  };
}

function mapToRigorousCefr({
  compositeScore,
  attemptsCount,
  highDifficultyCount,
}) {
  // Rigorous gating: higher CEFR levels require both score AND sample breadth
  if (compositeScore >= 92 && attemptsCount >= 8 && highDifficultyCount >= 3) {
    return 'C1';
  }
  if (compositeScore >= 80 && attemptsCount >= 4 && highDifficultyCount >= 1) {
    return 'B2';
  }
  if (compositeScore >= 66 && attemptsCount >= 2) {
    return 'B1';
  }
  if (compositeScore >= 45) {
    return 'A2';
  }
  return 'A1';
}

function buildRecommendation({
  cefrLevel,
  listeningScore,
  speakingScore,
  weakPhonemes,
  confidence,
}) {
  if (confidence < 0.5) {
    return `当前样本置信度 ${(confidence * 100).toFixed(0)}%，建议再完成 ${Math.max(1, 4 - Math.round(confidence * 8))} 次听写/口语训练以解锁更精确的 ${cefrLevel} 评估。`;
  }
  const gap = listeningScore - speakingScore;
  const phonemeHint =
    weakPhonemes.length > 0 ? `重点攻克音素 ${weakPhonemes.slice(0, 3).join(' ')}。` : '';
  if (gap > 12) {
    return `当前评估 ${cefrLevel}：听力输入明显强于口语输出，建议多做跟读评测。${phonemeHint}`;
  }
  if (gap < -12) {
    return `当前评估 ${cefrLevel}：口语表达流畅，建议加强盲听精听以提升连读弱读辨识。${phonemeHint}`;
  }
  return `当前评估 ${cefrLevel}：听说能力均衡发展，可尝试 B2/C1 高阶句子挑战。${phonemeHint}`;
}

function clampScore(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}
