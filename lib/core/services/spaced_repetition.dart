import 'dart:math' as math;

/// Item category managed by the unified FSRS spaced-repetition scheduler.
enum ReviewItemType {
  sentence('sentence'),
  wordbook('wordbook'),
  vocab('vocab');

  const ReviewItemType(this.id);
  final String id;

  static ReviewItemType fromId(String? raw) {
    for (final value in ReviewItemType.values) {
      if (value.id == raw) return value;
    }
    return ReviewItemType.sentence;
  }
}

/// Memory state of a card in FSRS.
enum FsrsCardState {
  newCard(0),
  learning(1),
  review(2),
  relearning(3);

  const FsrsCardState(this.code);
  final int code;

  static FsrsCardState fromCode(int? code) {
    for (final value in FsrsCardState.values) {
      if (value.code == code) return value;
    }
    return FsrsCardState.newCard;
  }
}

/// 4-point FSRS recall rating.
enum FsrsRating {
  again(1),
  hard(2),
  good(3),
  easy(4);

  const FsrsRating(this.value);
  final int value;
}

/// Spaced-repetition memory card supporting both FSRS and legacy SM-2 fields.
///
/// Unifies scheduling across sentences, mistake-wordbook entries, and graded
/// vocabulary items, while remaining backward-compatible with persisted SM-2
/// JSON documents.
class ReviewCard {
  const ReviewCard({
    required this.sentenceId,
    this.itemType = ReviewItemType.sentence,
    this.label = '',
    this.repetitions = 0,
    this.intervalDays = 0,
    this.easeFactor = 2.5,
    this.stability = 0.0,
    this.difficulty = 5.0,
    this.lapses = 0,
    this.state = FsrsCardState.newCard,
    this.dueDate = '',
    this.lastReviewedAt = '',
  });

  /// Canonical card identifier (bare lesson id for sentences, or
  /// `wordbook:<word>` / `vocab:<word>` for lexical items).
  final String sentenceId;
  final ReviewItemType itemType;
  final String label;

  /// Consecutive successful reviews.
  final int repetitions;

  /// Current interval in days (0 = new / learning).
  final int intervalDays;

  /// Legacy SM-2 easiness factor (>= 1.3), kept for backward compatibility.
  final double easeFactor;

  /// FSRS memory stability (in days, time for retrievability to drop to 90%).
  final double stability;

  /// FSRS item difficulty in [1.0, 10.0].
  final double difficulty;

  /// Number of times the card was forgotten after entering review state.
  final int lapses;

  /// Current FSRS state.
  final FsrsCardState state;

  /// When this card is next due (`yyyy-MM-dd`).
  final String dueDate;
  final String lastReviewedAt;

  bool isDueOn(String day) =>
      dueDate.isEmpty || dueDate.compareTo(day) <= 0;

  ReviewCard copyWith({
    String? sentenceId,
    ReviewItemType? itemType,
    String? label,
    int? repetitions,
    int? intervalDays,
    double? easeFactor,
    double? stability,
    double? difficulty,
    int? lapses,
    FsrsCardState? state,
    String? dueDate,
    String? lastReviewedAt,
  }) =>
      ReviewCard(
        sentenceId: sentenceId ?? this.sentenceId,
        itemType: itemType ?? this.itemType,
        label: label ?? this.label,
        repetitions: repetitions ?? this.repetitions,
        intervalDays: intervalDays ?? this.intervalDays,
        easeFactor: easeFactor ?? this.easeFactor,
        stability: stability ?? this.stability,
        difficulty: difficulty ?? this.difficulty,
        lapses: lapses ?? this.lapses,
        state: state ?? this.state,
        dueDate: dueDate ?? this.dueDate,
        lastReviewedAt: lastReviewedAt ?? this.lastReviewedAt,
      );

  Map<String, dynamic> toJson() => {
        'sentenceId': sentenceId,
        'itemType': itemType.id,
        if (label.isNotEmpty) 'label': label,
        'repetitions': repetitions,
        'intervalDays': intervalDays,
        'easeFactor': easeFactor,
        'stability': double.parse(stability.toStringAsFixed(4)),
        'difficulty': double.parse(difficulty.toStringAsFixed(4)),
        'lapses': lapses,
        'state': state.code,
        'dueDate': dueDate,
        'lastReviewedAt': lastReviewedAt,
      };

  factory ReviewCard.fromJson(Map<String, dynamic> json) {
    final reps = (json['repetitions'] as num?)?.toInt() ?? 0;
    final interval = (json['intervalDays'] as num?)?.toInt() ?? 0;
    final ease = (json['easeFactor'] as num?)?.toDouble() ?? 2.5;
    final rawStability = (json['stability'] as num?)?.toDouble();
    final rawDifficulty = (json['difficulty'] as num?)?.toDouble();
    final rawState = (json['state'] as num?)?.toInt();

    // Migrate legacy SM-2 cards smoothly when FSRS fields are absent.
    final stability = rawStability ?? (interval > 0 ? interval.toDouble() : 0.0);
    final difficulty = rawDifficulty ??
        (10.0 - ((ease - 1.3) / (3.0 - 1.3)).clamp(0.0, 1.0) * 7.0)
            .clamp(1.0, 10.0);
    final state = rawState != null
        ? FsrsCardState.fromCode(rawState)
        : (reps > 0 ? FsrsCardState.review : FsrsCardState.newCard);

    return ReviewCard(
      sentenceId: json['sentenceId'] as String? ?? '',
      itemType: ReviewItemType.fromId(json['itemType'] as String?),
      label: json['label'] as String? ?? '',
      repetitions: reps,
      intervalDays: interval,
      easeFactor: ease,
      stability: stability,
      difficulty: difficulty,
      lapses: (json['lapses'] as num?)?.toInt() ?? 0,
      state: state,
      dueDate: json['dueDate'] as String? ?? '',
      lastReviewedAt: json['lastReviewedAt'] as String? ?? '',
    );
  }
}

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
  static ReviewCard review(
    ReviewCard card,
    FsrsRating rating,
    String today, {
    double requestRetention = defaultRequestRetention,
  }) {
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
  static ReviewCard review(ReviewCard card, int quality, String today) {
    if (quality < 3) {
      return ReviewCard(
        sentenceId: card.sentenceId,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: (card.easeFactor - 0.2).clamp(minEase, 3.0),
        dueDate: today,
        lastReviewedAt: today,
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
