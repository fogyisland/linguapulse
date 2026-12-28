/// Represents a phonetic feature such as linking or weak form in a sentence.
class PhoneticCue {
  const PhoneticCue({
    required this.phrase,
    required this.ipa,
    required this.type,
    required this.explanation,
  });

  final String phrase;
  final String ipa;
  final String type; // e.g., '连读 Linking', '弱读 Weak Form', '失爆 Elision'
  final String explanation;

  Map<String, dynamic> toJson() => {
        'phrase': phrase,
        'ipa': ipa,
        'type': type,
        'explanation': explanation,
      };

  factory PhoneticCue.fromJson(Map<String, dynamic> json) {
    return PhoneticCue(
      phrase: json['phrase'] as String? ?? '',
      ipa: json['ipa'] as String? ?? '',
      type: json['type'] as String? ?? '',
      explanation: json['explanation'] as String? ?? '',
    );
  }
}

/// A single sentence drill shared between Dictation and Pronunciation modules
/// to form an Input -> Output learning loop.
class LessonSentence {
  const LessonSentence({
    required this.id,
    required this.text,
    required this.translation,
    required this.ipa,
    required this.difficulty,
    required this.category,
    this.audioAssetPath,
    this.cues = const [],
  });

  final String id;
  final String text;
  final String translation;
  final String ipa;
  final String difficulty; // A2, B1, B2, C1
  final String category;
  final String? audioAssetPath;
  final List<PhoneticCue> cues;

  Map<String, dynamic> toJson() => {
        'id': id,
        'text': text,
        'translation': translation,
        'ipa': ipa,
        'difficulty': difficulty,
        'category': category,
        if (audioAssetPath != null) 'audioAssetPath': audioAssetPath,
        'cues': cues.map((c) => c.toJson()).toList(),
      };

  factory LessonSentence.fromJson(Map<String, dynamic> json) {
    final rawCues = json['cues'] as List<dynamic>? ?? const [];
    return LessonSentence(
      id: json['id'] as String? ?? '',
      text: json['text'] as String? ?? '',
      translation: json['translation'] as String? ?? '',
      ipa: json['ipa'] as String? ?? '',
      difficulty: json['difficulty'] as String? ?? 'B1',
      category: json['category'] as String? ?? '自定义',
      audioAssetPath: json['audioAssetPath'] as String?,
      cues: rawCues
          .whereType<Map<String, dynamic>>()
          .map(PhoneticCue.fromJson)
          .toList(),
    );
  }
}

/// A daily micro-quest to drive short-term session completion and chest rewards.
class DailyQuest {
  const DailyQuest({
    required this.id,
    required this.title,
    required this.targetCount,
    required this.currentCount,
    required this.rewardXp,
  });

  final String id;
  final String title;
  final int targetCount;
  final int currentCount;
  final int rewardXp;

  bool get isCompleted => currentCount >= targetCount;
  double get progress =>
      targetCount == 0 ? 0 : (currentCount / targetCount).clamp(0.0, 1.0);

  DailyQuest copyWith({int? currentCount}) {
    return DailyQuest(
      id: id,
      title: title,
      targetCount: targetCount,
      currentCount: currentCount ?? this.currentCount,
      rewardXp: rewardXp,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'targetCount': targetCount,
        'currentCount': currentCount,
        'rewardXp': rewardXp,
      };

  factory DailyQuest.fromJson(Map<String, dynamic> json) {
    return DailyQuest(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      targetCount: json['targetCount'] as int? ?? 1,
      currentCount: json['currentCount'] as int? ?? 0,
      rewardXp: json['rewardXp'] as int? ?? 10,
    );
  }
}

const List<DailyQuest> defaultDailyQuests = [
  DailyQuest(
    id: 'quest_dictation',
    title: '完成 1 次精听听写',
    targetCount: 1,
    currentCount: 0,
    rewardXp: 15,
  ),
  DailyQuest(
    id: 'quest_speaking',
    title: '完成 1 次 80+ 分口音评测',
    targetCount: 1,
    currentCount: 0,
    rewardXp: 20,
  ),
  DailyQuest(
    id: 'quest_combo',
    title: '达成 2 连击高分表现',
    targetCount: 2,
    currentCount: 0,
    rewardXp: 25,
  ),
];

/// Tracks user gamification & retention state.
class UserProgress {
  const UserProgress({
    this.streakDays = 7,
    this.freezeCards = 2,
    this.hintTokens = 5,
    this.totalXp = 1240,
    this.dailyGoalXp = 50,
    this.todayXp = 20,
    this.comboCount = 0,
    this.leagueName = '黄金联赛',
    this.leagueRank = 6,
    this.xpToPromote = 45,
    this.chestClaimedToday = false,
    this.completedSentenceIds = const {},
    this.reviewSentenceIds = const {'lesson_02'},
    this.bestScoresBySentence = const {},
    this.weakPhonemes = const ['/θ/', '/æ/', '/v/'],
    this.dailyQuests = defaultDailyQuests,
    this.activityByDate = const {},
    this.lastActiveDate,
  });

  final int streakDays;
  final int freezeCards;
  final int hintTokens;
  final int totalXp;
  final int dailyGoalXp;
  final int todayXp;
  final int comboCount;
  final String leagueName;
  final int leagueRank;
  final int xpToPromote;
  final bool chestClaimedToday;
  final Set<String> completedSentenceIds;
  final Set<String> reviewSentenceIds;
  final Map<String, double> bestScoresBySentence;
  final List<String> weakPhonemes;
  final List<DailyQuest> dailyQuests;

  /// XP earned per calendar day (key `yyyy-MM-dd`) powering the weekly
  /// activity strip. Kept as a plain map so it stays JSON round-trippable.
  final Map<String, int> activityByDate;
  final String? lastActiveDate;

  double get dailyProgress =>
      dailyGoalXp == 0 ? 0 : (todayXp / dailyGoalXp).clamp(0.0, 1.0);

  bool get canClaimDailyChest =>
      !chestClaimedToday && dailyQuests.every((q) => q.isCompleted);

  double get comboMultiplier {
    if (comboCount >= 4) return 2.0;
    if (comboCount >= 2) return 1.5;
    return 1.0;
  }

  UserProgress copyWith({
    int? streakDays,
    int? freezeCards,
    int? hintTokens,
    int? totalXp,
    int? dailyGoalXp,
    int? todayXp,
    int? comboCount,
    String? leagueName,
    int? leagueRank,
    int? xpToPromote,
    bool? chestClaimedToday,
    Set<String>? completedSentenceIds,
    Set<String>? reviewSentenceIds,
    Map<String, double>? bestScoresBySentence,
    List<String>? weakPhonemes,
    List<DailyQuest>? dailyQuests,
    Map<String, int>? activityByDate,
    String? lastActiveDate,
  }) {
    return UserProgress(
      streakDays: streakDays ?? this.streakDays,
      freezeCards: freezeCards ?? this.freezeCards,
      hintTokens: hintTokens ?? this.hintTokens,
      totalXp: totalXp ?? this.totalXp,
      dailyGoalXp: dailyGoalXp ?? this.dailyGoalXp,
      todayXp: todayXp ?? this.todayXp,
      comboCount: comboCount ?? this.comboCount,
      leagueName: leagueName ?? this.leagueName,
      leagueRank: leagueRank ?? this.leagueRank,
      xpToPromote: xpToPromote ?? this.xpToPromote,
      chestClaimedToday: chestClaimedToday ?? this.chestClaimedToday,
      completedSentenceIds: completedSentenceIds ?? this.completedSentenceIds,
      reviewSentenceIds: reviewSentenceIds ?? this.reviewSentenceIds,
      bestScoresBySentence: bestScoresBySentence ?? this.bestScoresBySentence,
      weakPhonemes: weakPhonemes ?? this.weakPhonemes,
      dailyQuests: dailyQuests ?? this.dailyQuests,
      activityByDate: activityByDate ?? this.activityByDate,
      lastActiveDate: lastActiveDate ?? this.lastActiveDate,
    );
  }

  /// The last [days] calendar days ending today, oldest first.
  List<DateTime> recentDays(int days) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    return List<DateTime>.generate(
      days,
      (i) => today.subtract(Duration(days: days - 1 - i)),
    );
  }

  /// XP earned on [day] (0 when the day has no recorded activity).
  int xpOn(DateTime day) => activityByDate[formatDate(day)] ?? 0;

  /// Rolls over daily quests, todayXp, and streak/freeze cards when entering a new day.
  UserProgress rollOverForDate(DateTime now) {
    final todayOnly = DateTime(now.year, now.month, now.day);
    final todayStr = formatDate(todayOnly);
    if (lastActiveDate == null) {
      return copyWith(lastActiveDate: todayStr);
    }
    if (lastActiveDate == todayStr) {
      return this;
    }

    final parsed = DateTime.tryParse(lastActiveDate!);
    if (parsed == null) {
      return copyWith(lastActiveDate: todayStr);
    }
    final lastOnly = DateTime(parsed.year, parsed.month, parsed.day);
    final dayDiff = todayOnly.difference(lastOnly).inDays;
    if (dayDiff <= 0) {
      return this;
    }

    var nextStreak = streakDays;
    var nextFreeze = freezeCards;
    if (dayDiff == 1) {
      nextStreak = streakDays + 1;
    } else {
      final missedDays = dayDiff - 1;
      if (freezeCards >= missedDays) {
        nextFreeze = freezeCards - missedDays;
        nextStreak = streakDays + 1;
      } else {
        nextStreak = 1;
      }
    }

    return copyWith(
      streakDays: nextStreak,
      freezeCards: nextFreeze,
      todayXp: 0,
      chestClaimedToday: false,
      dailyQuests: defaultDailyQuests,
      lastActiveDate: todayStr,
    );
  }

  /// Canonical `yyyy-MM-dd` day key used by [activityByDate].
  static String formatDate(DateTime d) {
    final m = d.month.toString().padLeft(2, '0');
    final day = d.day.toString().padLeft(2, '0');
    return '${d.year}-$m-$day';
  }

  Map<String, dynamic> toJson() => {
        'streakDays': streakDays,
        'freezeCards': freezeCards,
        'hintTokens': hintTokens,
        'totalXp': totalXp,
        'dailyGoalXp': dailyGoalXp,
        'todayXp': todayXp,
        'comboCount': comboCount,
        'leagueName': leagueName,
        'leagueRank': leagueRank,
        'xpToPromote': xpToPromote,
        'chestClaimedToday': chestClaimedToday,
        'completedSentenceIds': completedSentenceIds.toList(),
        'reviewSentenceIds': reviewSentenceIds.toList(),
        'bestScoresBySentence': bestScoresBySentence,
        'weakPhonemes': weakPhonemes,
        'dailyQuests': dailyQuests.map((q) => q.toJson()).toList(),
        'activityByDate': activityByDate,
        'lastActiveDate': lastActiveDate,
      };

  factory UserProgress.fromJson(Map<String, dynamic> json) {
    final rawCompleted =
        json['completedSentenceIds'] as List<dynamic>? ?? const [];
    final rawReview =
        json['reviewSentenceIds'] as List<dynamic>? ?? const ['lesson_02'];
    final rawBest =
        json['bestScoresBySentence'] as Map<String, dynamic>? ?? const {};
    final rawWeak =
        json['weakPhonemes'] as List<dynamic>? ?? const ['/θ/', '/æ/', '/v/'];
    final rawQuests = json['dailyQuests'] as List<dynamic>?;
    final rawActivity =
        json['activityByDate'] as Map<String, dynamic>? ?? const {};

    return UserProgress(
      streakDays: json['streakDays'] as int? ?? 7,
      freezeCards: json['freezeCards'] as int? ?? 2,
      hintTokens: json['hintTokens'] as int? ?? 5,
      totalXp: json['totalXp'] as int? ?? 1240,
      dailyGoalXp: json['dailyGoalXp'] as int? ?? 50,
      todayXp: json['todayXp'] as int? ?? 20,
      comboCount: json['comboCount'] as int? ?? 0,
      leagueName: json['leagueName'] as String? ?? '黄金联赛',
      leagueRank: json['leagueRank'] as int? ?? 6,
      xpToPromote: json['xpToPromote'] as int? ?? 45,
      chestClaimedToday: json['chestClaimedToday'] as bool? ?? false,
      completedSentenceIds: rawCompleted.map((e) => e.toString()).toSet(),
      reviewSentenceIds: rawReview.map((e) => e.toString()).toSet(),
      bestScoresBySentence: rawBest.map(
        (k, v) => MapEntry(k, (v as num).toDouble()),
      ),
      weakPhonemes: rawWeak.map((e) => e.toString()).toList(),
      dailyQuests: rawQuests == null
          ? defaultDailyQuests
          : rawQuests
              .whereType<Map<String, dynamic>>()
              .map(DailyQuest.fromJson)
              .toList(),
      activityByDate: rawActivity.map(
        (k, v) => MapEntry(k, (v as num).toInt()),
      ),
      lastActiveDate: json['lastActiveDate'] as String?,
    );
  }
}
