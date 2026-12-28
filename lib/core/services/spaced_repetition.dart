/// SM-2 spaced repetition scheduling.
///
/// Drives the "come back tomorrow" mechanic: instead of a flat review list,
/// each sentence has a memory state and a due date. Reviews scheduled for
/// today are surfaced on the home screen as the primary daily task.
class ReviewCard {
  const ReviewCard({
    required this.sentenceId,
    this.repetitions = 0,
    this.intervalDays = 0,
    this.easeFactor = 2.5,
    this.dueDate = '',
    this.lastReviewedAt = '',
  });

  final String sentenceId;

  /// Consecutive successful reviews.
  final int repetitions;

  /// Current interval in days (0 = new / learning).
  final int intervalDays;

  /// SM-2 easiness factor (>= 1.3).
  final double easeFactor;

  /// When this card is next due (`yyyy-MM-dd`).
  final String dueDate;
  final String lastReviewedAt;

  bool isDueOn(String day) =>
      dueDate.isEmpty || dueDate.compareTo(day) <= 0;

  Map<String, dynamic> toJson() => {
        'sentenceId': sentenceId,
        'repetitions': repetitions,
        'intervalDays': intervalDays,
        'easeFactor': easeFactor,
        'dueDate': dueDate,
        'lastReviewedAt': lastReviewedAt,
      };

  factory ReviewCard.fromJson(Map<String, dynamic> json) => ReviewCard(
        sentenceId: json['sentenceId'] as String? ?? '',
        repetitions: json['repetitions'] as int? ?? 0,
        intervalDays: json['intervalDays'] as int? ?? 0,
        easeFactor: (json['easeFactor'] as num?)?.toDouble() ?? 2.5,
        dueDate: json['dueDate'] as String? ?? '',
        lastReviewedAt: json['lastReviewedAt'] as String? ?? '',
      );
}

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
