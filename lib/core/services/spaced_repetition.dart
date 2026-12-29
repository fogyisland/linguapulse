import 'dart:math' as math;

// The card data types (ReviewCard and friends) live in core/models so the
// settings document can reference them without models -> services coupling.
// Imported here for the schedulers below and re-exported so every existing
// importer keeps working unchanged.
import '../models/review_card.dart';
export '../models/review_card.dart';

/// FSRS (Free Spaced Repetition Scheduler, v4.5/5 compatible) implementation.
///
/// Replaces SM-2 with an explicit two-component memory model (Stability &
/// Difficulty) targeting 90% retention, reducing redundant reviews by ~20–30%.
class FsrsScheduler {
  const FsrsScheduler._();

  static const double defaultRequestRetention = 0.9;
  static const int maxIntervalDays = 365;
  static const double _decay = -0.5;
  static final double _factor = math.pow(0.9, 1 / _decay) - 1; // 19/81

  /// Default FSRS-4.5 17-parameter weights.
  static const List<double> weights = [
    0.4072, 1.1829, 3.1262, 15.4722, // w0..w3: initial S0(G)
    7.2102, 0.5316, 1.0651, 0.0234,  // w4..w7: difficulty D0 & update
    1.616, 0.1544, 1.0824, 1.9813,   // w8..w11: recall & forget stability
    0.0953, 0.2975, 2.2042, 0.2407,  // w12..w15: forget & hard/easy modifiers
    2.9466,                          // w16: easy bonus
  ];

  /// Maps a 0–100 score onto a 4-point FSRS rating.
  static FsrsRating ratingFromScore(double score) {
    if (score >= 95) return FsrsRating.easy;
    if (score >= 80) return FsrsRating.good;
    if (score >= 65) return FsrsRating.hard;
    return FsrsRating.again;
  }

  /// Power-law forgetting curve: probability of recall after [elapsedDays].
  static double retrievability(double elapsedDays, double stability) {
    if (stability <= 0) return 0.0;
    if (elapsedDays <= 0) return 1.0;
    return math.pow(1 + _factor * elapsedDays / stability, _decay).toDouble();
  }

  static int _nextInterval(
    double stability, {
    double requestRetention = defaultRequestRetention,
  }) {
    final interval = (stability / _factor) *
        (math.pow(requestRetention, 1 / _decay) - 1);
    return interval.round().clamp(1, maxIntervalDays);
  }

  static double _initStability(FsrsRating rating) =>
      math.max(0.1, weights[rating.value - 1]);

  static double _initDifficulty(FsrsRating rating) {
    final d = weights[4] - math.exp(weights[5] * (rating.value - 1)) + 1;
    return d.clamp(1.0, 10.0);
  }

  static double _nextDifficulty(double currentD, FsrsRating rating) {
    final next = currentD - weights[6] * (rating.value - 3);
    final d0Easy = _initDifficulty(FsrsRating.easy);
    // Mean reversion towards D0(Easy) as recommended in FSRS.
    final reverted = weights[7] * d0Easy + (1 - weights[7]) * next;
    return reverted.clamp(1.0, 10.0);
  }

  static double _nextRecallStability(
    double d,
    double s,
    double r,
    FsrsRating rating,
  ) {
    final hardPenalty = rating == FsrsRating.hard ? weights[15] : 1.0;
    final easyBonus = rating == FsrsRating.easy ? weights[16] : 1.0;
    final factor = math.exp(weights[8]) *
        (11 - d) *
        math.pow(s, -weights[9]) *
        (math.exp((1 - r) * weights[10]) - 1) *
        hardPenalty *
        easyBonus;
    return math.max(0.1, s * (1 + factor));
  }

  static double _nextForgetStability(double d, double s, double r) {
    final next = weights[11] *
        math.pow(d, -weights[12]) *
        (math.pow(s + 1, weights[13]) - 1) *
        math.exp((1 - r) * weights[14]);
    return next.clamp(0.1, math.max(0.1, s));
  }

  static int _daysBetween(String fromDay, String toDay) {
    final from = DateTime.tryParse(fromDay);
    final to = DateTime.tryParse(toDay);
    if (from == null || to == null) return 0;
    return math.max(0, to.difference(from).inDays);
  }

  /// Schedules the next review for [card] given [rating] on [today] (`yyyy-MM-dd`).
  ///
  /// [reviewedAtMs] is the wall-clock epoch millisecond of this review. It is
  /// stamped onto the card as the cloud-merge tie-breaker (see
  /// [ReviewCard.remoteWinsOver]); tests pass a fixed value, callers omit it.
  static ReviewCard review(
    ReviewCard card,
    FsrsRating rating,
    String today, {
    double requestRetention = defaultRequestRetention,
    int? reviewedAtMs,
  }) {
    final nowMs = reviewedAtMs ?? DateTime.now().millisecondsSinceEpoch;
    final isNew = card.state == FsrsCardState.newCard || card.stability <= 0;

    if (isNew) {
      final s = _initStability(rating);
      final d = _initDifficulty(rating);
      if (rating == FsrsRating.again) {
        return card.copyWith(
          repetitions: 0,
          intervalDays: 1,
          stability: s,
          difficulty: d,
          lapses: card.lapses,
          state: FsrsCardState.learning,
          dueDate: today,
          lastReviewedAt: today,
          lastReviewedAtMs: nowMs,
        );
      }
      final interval = _nextInterval(s, requestRetention: requestRetention);
      return card.copyWith(
        repetitions: 1,
        intervalDays: interval,
        stability: s,
        difficulty: d,
        state: FsrsCardState.review,
        dueDate: Sm2Scheduler.addDays(today, interval),
        lastReviewedAt: today,
        lastReviewedAtMs: nowMs,
      );
    }

    final elapsed = card.lastReviewedAt.isEmpty
        ? card.intervalDays
        : _daysBetween(card.lastReviewedAt, today);
    final r = retrievability(elapsed.toDouble(), card.stability);
    final nextD = _nextDifficulty(card.difficulty, rating);

    if (rating == FsrsRating.again) {
      final nextS = _nextForgetStability(card.difficulty, card.stability, r);
      return card.copyWith(
        repetitions: 0,
        intervalDays: 1,
        stability: nextS,
        difficulty: nextD,
        lapses: card.lapses + 1,
        state: FsrsCardState.relearning,
        dueDate: today,
        lastReviewedAt: today,
      );
    }

    final nextS =
        _nextRecallStability(card.difficulty, card.stability, r, rating);
    final interval = _nextInterval(nextS, requestRetention: requestRetention);
    return card.copyWith(
      repetitions: card.repetitions + 1,
      intervalDays: interval,
      stability: nextS,
      difficulty: nextD,
      state: FsrsCardState.review,
      dueDate: Sm2Scheduler.addDays(today, interval),
      lastReviewedAt: today,
    );
  }
}

/// Legacy SM-2 spaced repetition scheduler (kept for backward compatibility).
class Sm2Scheduler {
  const Sm2Scheduler._();

  static const double minEase = 1.3;

  /// Applies a review outcome.
  ///
  /// [quality] is 0–5, derived from the score (see [qualityFromScore]).
  /// Follows the classic SM-2 interval progression: 1 day, 6 days, then
  /// interval * ease. Failed reviews reset to re-learning tomorrow.
  /// [reviewedAtMs] stamps the card for cloud-merge tie-breaking
  /// (see [FsrsScheduler.review]).
  static ReviewCard review(
    ReviewCard card,
    int quality,
    String today, {
    int? reviewedAtMs,
  }) {
    final nowMs = reviewedAtMs ?? DateTime.now().millisecondsSinceEpoch;
    if (quality < 3) {
      return ReviewCard(
        sentenceId: card.sentenceId,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: (card.easeFactor - 0.2).clamp(minEase, 3.0),
        dueDate: today,
        lastReviewedAt: today,
        lastReviewedAtMs: nowMs,
      );
    }

    final nextEase = (card.easeFactor +
            (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
        .clamp(minEase, 3.0);
    final nextReps = card.repetitions + 1;
    final nextInterval = nextReps == 1
        ? 1
        : nextReps == 2
            ? 6
            : (card.intervalDays * nextEase).round().clamp(1, 365);

    return ReviewCard(
      sentenceId: card.sentenceId,
      repetitions: nextReps,
      intervalDays: nextInterval,
      easeFactor: nextEase,
      dueDate: addDays(today, nextInterval),
      lastReviewedAt: today,
      lastReviewedAtMs: nowMs,
    );
  }

  /// Maps a 0–100 score onto SM-2 quality (0–5).
  static int qualityFromScore(double score) {
    if (score >= 95) return 5;
    if (score >= 85) return 4;
    if (score >= 75) return 3;
    if (score >= 60) return 2;
    if (score >= 40) return 1;
    return 0;
  }

  static String addDays(String dayKey, int days) {
    final date = DateTime.tryParse(dayKey);
    if (date == null) return dayKey;
    final next = date.add(Duration(days: days));
    final m = next.month.toString().padLeft(2, '0');
    final d = next.day.toString().padLeft(2, '0');
    return '${next.year}-$m-$d';
  }
}

/// A small achievement system to give learners long-term goals beyond XP.
class Achievement {
  const Achievement({
    required this.id,
    required this.title,
    required this.description,
    required this.icon,
    required this.threshold,
    required this.unlocked,
  });

  final String id;
  final String title;
  final String description;

  /// Icon name understood by the UI layer (kept as data so the model stays
  /// Flutter-free and testable).
  final String icon;
  final int threshold;
  final bool unlocked;
}

/// Evaluates achievements from the current progress + review stats.
List<Achievement> evaluateAchievements({
  required int streakDays,
  required int totalXp,
  required int masteredSentences,
  required int totalReviews,
  required int newBestCount,
}) {
  bool check(int value, int target) => value >= target;
  return [
    Achievement(
      id: 'streak_3',
      title: '初露锋芒',
      description: '连续学习 3 天',
      icon: 'local_fire_department',
      threshold: 3,
      unlocked: check(streakDays, 3),
    ),
    Achievement(
      id: 'streak_7',
      title: '一周不断',
      description: '连续学习 7 天',
      icon: 'local_fire_department',
      threshold: 7,
      unlocked: check(streakDays, 7),
    ),
    Achievement(
      id: 'streak_30',
      title: '月度铁人',
      description: '连续学习 30 天',
      icon: 'emoji_events',
      threshold: 30,
      unlocked: check(streakDays, 30),
    ),
    Achievement(
      id: 'master_5',
      title: '小有所成',
      description: '掌握 5 个句子',
      icon: 'school',
      threshold: 5,
      unlocked: check(masteredSentences, 5),
    ),
    Achievement(
      id: 'master_20',
      title: '句子达人',
      description: '掌握 20 个句子',
      icon: 'school',
      threshold: 20,
      unlocked: check(masteredSentences, 20),
    ),
    Achievement(
      id: 'review_10',
      title: '记忆守护者',
      description: '完成 10 次间隔复习',
      icon: 'psychology',
      threshold: 10,
      unlocked: check(totalReviews, 10),
    ),
    Achievement(
      id: 'xp_1000',
      title: '千分俱乐部',
      description: '累计获得 1000 XP',
      icon: 'bolt',
      threshold: 1000,
      unlocked: check(totalXp, 1000),
    ),
    Achievement(
      id: 'best_5',
      title: '超越自我',
      description: '5 次刷新个人最佳',
      icon: 'trending_up',
      threshold: 5,
      unlocked: check(newBestCount, 5),
    ),
  ];
}
