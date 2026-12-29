/// Spaced-repetition domain data types (FSRS card model).
///
/// Lives in `core/models` because the settings document
/// (`app_settings_document.dart`) serialises review cards for cloud sync —
/// the models layer must not depend on `core/services`. The schedulers that
/// operate on these types stay in `core/services/spaced_repetition.dart`,
/// which re-exports this file for backward compatibility.
library;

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
    this.lastReviewedAtMs = 0,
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

  /// Wall-clock epoch milliseconds of the last review.
  ///
  /// [lastReviewedAt] is a `yyyy-MM-dd` day key (the FSRS scheduler works in
  /// whole days), so two devices reviewing the same card on the same day
  /// produce identical day keys. This millisecond timestamp is the merge
  /// tie-breaker: without it a device that synced an intermediate state could
  /// overwrite another device's later final state. `0` means the field is
  /// absent (documents saved by older app versions).
  final int lastReviewedAtMs;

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
    int? lastReviewedAtMs,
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
        lastReviewedAtMs: lastReviewedAtMs ?? this.lastReviewedAtMs,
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
        if (lastReviewedAtMs > 0) 'lastReviewedAtMs': lastReviewedAtMs,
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
      lastReviewedAtMs: (json['lastReviewedAtMs'] as num?)?.toInt() ?? 0,
    );
  }

  /// Decides whether [remote] should replace [local] during a cloud merge.
  ///
  /// - When both cards carry the millisecond timestamp, the later review wins:
  ///   "last reviewed" rather than "last pushed", so a device uploading a
  ///   stale intermediate state cannot undo another device's newer final
  ///   state. Identical timestamps mean the same review event, so the card
  ///   with the richer counters is kept.
  /// - When the timestamp is missing on either side (legacy documents), fall
  ///   back to the day-granularity + counter heuristic used before this field
  ///   existed.
  static bool remoteWinsOver(ReviewCard? local, ReviewCard remote) {
    if (local == null) return true;
    if (remote.lastReviewedAtMs > 0 && local.lastReviewedAtMs > 0) {
      if (remote.lastReviewedAtMs != local.lastReviewedAtMs) {
        return remote.lastReviewedAtMs > local.lastReviewedAtMs;
      }
      return remote.repetitions > local.repetitions ||
          remote.lapses > local.lapses;
    }
    return remote.lastReviewedAt.compareTo(local.lastReviewedAt) > 0 ||
        (remote.lastReviewedAt == local.lastReviewedAt &&
            (remote.repetitions > local.repetitions ||
                remote.lapses > local.lapses));
  }
}
