import 'lesson_item.dart';

/// A single sentence in today's cloud-curated practice pack.
class DailyPracticeItem {
  const DailyPracticeItem({
    required this.sentenceId,
    required this.text,
    required this.translation,
    required this.ipa,
    required this.difficulty,
    required this.category,
    required this.cues,
    this.dictationScore = 0,
    this.speakingScore = 0,
    this.attemptsToday = 0,
    this.completed = false,
  });

  final String sentenceId;
  final String text;
  final String translation;
  final String ipa;
  final String difficulty;
  final String category;
  final List<PhoneticCue> cues;
  final double dictationScore;
  final double speakingScore;
  final int attemptsToday;

  /// True once today's best score on this sentence reaches 80.
  final bool completed;

  double get bestScore =>
      dictationScore > speakingScore ? dictationScore : speakingScore;

  LessonSentence toLesson() => LessonSentence(
        id: sentenceId,
        text: text,
        translation: translation,
        ipa: ipa,
        difficulty: difficulty,
        category: category,
        cues: cues,
      );

  Map<String, dynamic> toJson() => {
        'sentenceId': sentenceId,
        'text': text,
        'translation': translation,
        'ipa': ipa,
        'difficulty': difficulty,
        'category': category,
        'cues': cues.map((c) => c.toJson()).toList(),
        'dictationScore': dictationScore,
        'speakingScore': speakingScore,
        'attemptsToday': attemptsToday,
        'completed': completed,
      };

  factory DailyPracticeItem.fromJson(Map<String, dynamic> json) {
    final rawCues = json['cues'] as List<dynamic>? ?? const [];
    return DailyPracticeItem(
      sentenceId: json['sentenceId'] as String? ?? '',
      text: json['text'] as String? ?? '',
      translation: json['translation'] as String? ?? '',
      ipa: json['ipa'] as String? ?? '',
      difficulty: json['difficulty'] as String? ?? 'B1',
      category: json['category'] as String? ?? '每日一练',
      cues: rawCues
          .whereType<Map<String, dynamic>>()
          .map(PhoneticCue.fromJson)
          .toList(),
      dictationScore: (json['dictationScore'] as num?)?.toDouble() ?? 0,
      speakingScore: (json['speakingScore'] as num?)?.toDouble() ?? 0,
      attemptsToday: json['attemptsToday'] as int? ?? 0,
      completed: json['completed'] as bool? ?? false,
    );
  }
}

/// Today's practice pack downloaded from the cloud on demand
/// (`GET /api/daily-practice`). Nothing is fetched automatically - the user
/// taps "同步今日数据" to download it.
class DailyPracticePack {
  const DailyPracticePack({
    required this.date,
    required this.items,
    this.syncedAt,
  });

  /// The day this pack belongs to (`yyyy-MM-dd`).
  final String date;
  final List<DailyPracticeItem> items;

  /// When the pack was downloaded from the cloud.
  final DateTime? syncedAt;

  int get completedCount => items.where((i) => i.completed).length;
  bool get allCompleted =>
      items.isNotEmpty && items.every((i) => i.completed);

  Map<String, dynamic> toJson() => {
        'date': date,
        'items': items.map((i) => i.toJson()).toList(),
        'syncedAt': syncedAt?.toIso8601String(),
      };

  factory DailyPracticePack.fromJson(Map<String, dynamic> json) {
    final rawItems = json['items'] as List<dynamic>? ?? const [];
    return DailyPracticePack(
      date: json['date'] as String? ?? '',
      items: rawItems
          .whereType<Map<String, dynamic>>()
          .map(DailyPracticeItem.fromJson)
          .toList(),
      syncedAt: DateTime.tryParse(json['syncedAt'] as String? ?? ''),
    );
  }
}

/// A full snapshot of the cloud's training state, returned by
/// `GET /api/users/me/state`. The cloud is the source of truth: the app
/// mirrors this snapshot instead of owning its own training data.
class CloudStateSnapshot {
  const CloudStateSnapshot({
    required this.level,
    this.progress,
    this.attempts = const [],
    this.customLessons = const [],
    this.settings,
    this.syncedAt,
  });

  final UserLevelAssessment level;
  final UserProgress? progress;
  final List<LearningAttemptRecord> attempts;
  final List<LessonSentence> customLessons;
  final Map<String, dynamic>? settings;
  final DateTime? syncedAt;

  factory CloudStateSnapshot.fromJson(Map<String, dynamic> json) {
    final rawAttempts = json['attempts'] as List<dynamic>? ?? const [];
    final rawLessons = json['lessons'] as List<dynamic>? ?? const [];
    final syncedAt = DateTime.tryParse(json['syncedAt'] as String? ?? '');
    final rawSettings = json['settings'];
    return CloudStateSnapshot(
      level: UserLevelAssessment.fromJson(
        json['level'] as Map<String, dynamic>? ?? const {},
      ),
      progress: json['progress'] is Map<String, dynamic>
          ? UserProgress.fromJson(json['progress'] as Map<String, dynamic>)
          : null,
      attempts: rawAttempts
          .whereType<Map<String, dynamic>>()
          .map(LearningAttemptRecord.fromJson)
          .toList(),
      customLessons: rawLessons
          .whereType<Map<String, dynamic>>()
          .map(LessonSentence.fromJson)
          .toList(),
      settings: rawSettings is Map<String, dynamic> ? rawSettings : null,
      syncedAt: syncedAt,
    );
  }
}

/// Configuration for connecting to the Node.js LinguaPulse Cloud Platform
/// (user registration/login, learning tracking upload, and CEFR evaluation).
class CloudSyncConfig {
  /// Production cloud platform origin. Users never configure a server URL.
  static const String defaultBaseUrl = 'https://english.docsop.com';

  const CloudSyncConfig({
    this.enabled = true,
    this.baseUrl = defaultBaseUrl,
    this.userId = '',
    this.username = '',
    this.token = '',
  });

  final bool enabled;
  final String baseUrl;
  final String userId;
  final String username;
  final String token;

  bool get isLoggedIn => token.trim().isNotEmpty && username.trim().isNotEmpty;

  CloudSyncConfig copyWith({
    bool? enabled,
    String? baseUrl,
    String? userId,
    String? username,
    String? token,
  }) {
    return CloudSyncConfig(
      enabled: enabled ?? this.enabled,
      baseUrl: baseUrl ?? this.baseUrl,
      userId: userId ?? this.userId,
      username: username ?? this.username,
      token: token ?? this.token,
    );
  }

  Map<String, dynamic> toPublicJson() => {
        'enabled': enabled,
        'baseUrl': baseUrl,
        'userId': userId,
        'username': username,
      };

  factory CloudSyncConfig.fromPublicJson(
    Map<String, dynamic> json, {
    String token = '',
  }) {
    final storedBase = (json['baseUrl'] as String? ?? '').trim();
    return CloudSyncConfig(
      enabled: json['enabled'] as bool? ?? true,
      baseUrl: storedBase.isEmpty ? defaultBaseUrl : storedBase,
      userId: json['userId'] as String? ?? '',
      username: json['username'] as String? ?? '',
      token: token,
    );
  }
}

/// Admin-configurable registration rules pushed by the server through the
/// public site-info endpoint. The client register dialog renders and
/// validates against these rules so form requirements always mirror the
/// server contract (missing or corrupted values fall back to the defaults).
class RegistrationRules {
  const RegistrationRules({
    this.requireEmail = false,
    this.minUsernameLength = 2,
    this.minPasswordLength = 8,
    this.requireStrongPassword = false,
  });

  /// Whether the email address is mandatory at registration.
  final bool requireEmail;

  /// Minimum username length (server bounds: 2–32).
  final int minUsernameLength;

  /// Minimum password length (server bounds: 8–64).
  final int minPasswordLength;

  /// Whether the password must contain both letters and digits.
  final bool requireStrongPassword;

  static const RegistrationRules defaults = RegistrationRules();

  factory RegistrationRules.fromJson(Map<String, dynamic> json) {
    final raw = json['registration'];
    final source = raw is Map<String, dynamic> ? raw : json;
    return RegistrationRules(
      requireEmail: source['requireEmail'] as bool? ?? false,
      minUsernameLength:
          (source['minUsernameLength'] as num?)?.toInt().clamp(2, 32) ?? 2,
      minPasswordLength:
          (source['minPasswordLength'] as num?)?.toInt().clamp(8, 64) ?? 8,
      requireStrongPassword: source['requireStrongPassword'] as bool? ?? false,
    );
  }
}

/// A single tracked learning attempt queued for or uploaded to the Node.js cloud.
class LearningAttemptRecord {
  const LearningAttemptRecord({
    required this.clientAttemptId,
    required this.sentenceId,
    required this.mode,
    required this.difficulty,
    required this.overallScore,
    required this.accuracyScore,
    this.fluencyScore = 0,
    this.completenessScore = 100,
    this.prosodyScore = 0,
    this.weakPhonemes = const [],
    this.recognizedText = '',
    this.referenceText = '',
    this.latencyMs = 0,
    required this.createdAt,
    this.localDate = '',
  });

  final String clientAttemptId;
  final String sentenceId;
  final String mode; // 'dictation' | 'pronunciation'
  final String difficulty;
  final double overallScore;
  final double accuracyScore;
  final double fluencyScore;
  final double completenessScore;
  final double prosodyScore;
  final List<String> weakPhonemes;
  final String recognizedText;
  final String referenceText;
  final int latencyMs;
  final String createdAt;

  /// Client-local calendar day (`yyyy-MM-dd`) used by the cloud to bucket
  /// daily XP / streak calculations into the learner's own time zone.
  final String localDate;

  Map<String, dynamic> toJson() => {
        'clientAttemptId': clientAttemptId,
        'sentenceId': sentenceId,
        'mode': mode,
        'difficulty': difficulty,
        'overallScore': overallScore,
        'accuracyScore': accuracyScore,
        'fluencyScore': fluencyScore,
        'completenessScore': completenessScore,
        'prosodyScore': prosodyScore,
        'weakPhonemes': weakPhonemes,
        'recognizedText': recognizedText,
        'referenceText': referenceText,
        'latencyMs': latencyMs,
        'createdAt': createdAt,
        'localDate': localDate,
      };

  factory LearningAttemptRecord.fromJson(Map<String, dynamic> json) {
    return LearningAttemptRecord(
      clientAttemptId: json['clientAttemptId'] as String? ?? '',
      sentenceId: json['sentenceId'] as String? ?? '',
      mode: json['mode'] as String? ?? 'dictation',
      difficulty: json['difficulty'] as String? ?? 'B1',
      overallScore: (json['overallScore'] as num?)?.toDouble() ?? 0,
      accuracyScore: (json['accuracyScore'] as num?)?.toDouble() ?? 0,
      fluencyScore: (json['fluencyScore'] as num?)?.toDouble() ?? 0,
      completenessScore: (json['completenessScore'] as num?)?.toDouble() ?? 100,
      prosodyScore: (json['prosodyScore'] as num?)?.toDouble() ?? 0,
      weakPhonemes: (json['weakPhonemes'] as List<dynamic>? ?? const [])
          .map((e) => e.toString())
          .toList(),
      recognizedText: json['recognizedText'] as String? ?? '',
      referenceText: json['referenceText'] as String? ?? '',
      latencyMs: json['latencyMs'] as int? ?? 0,
      createdAt: json['createdAt'] as String? ?? '',
      localDate: json['localDate'] as String? ?? '',
    );
  }
}

/// Rigorous CEFR proficiency evaluation returned by the Node.js cloud platform
/// and cached locally so the app can display the registered user's level offline.
class UserLevelAssessment {
  const UserLevelAssessment({
    required this.cefrLevel,
    required this.calibratedScore,
    required this.listeningScore,
    required this.speakingScore,
    required this.confidence,
    required this.totalAttempts,
    required this.weakPhonemes,
    required this.recommendation,
    required this.evaluatedAt,
  });

  final String cefrLevel;
  final double calibratedScore;
  final double listeningScore;
  final double speakingScore;
  final double confidence;
  final int totalAttempts;
  final List<String> weakPhonemes;
  final String recommendation;
  final String evaluatedAt;

  Map<String, dynamic> toJson() => {
        'cefrLevel': cefrLevel,
        'calibratedScore': calibratedScore,
        'listeningScore': listeningScore,
        'speakingScore': speakingScore,
        'confidence': confidence,
        'totalAttempts': totalAttempts,
        'weakPhonemes': weakPhonemes,
        'recommendation': recommendation,
        'evaluatedAt': evaluatedAt,
      };

  factory UserLevelAssessment.fromJson(Map<String, dynamic> json) {
    return UserLevelAssessment(
      cefrLevel: json['cefrLevel'] as String? ?? 'A2',
      calibratedScore: (json['calibratedScore'] as num?)?.toDouble() ?? 0,
      listeningScore: (json['listeningScore'] as num?)?.toDouble() ?? 0,
      speakingScore: (json['speakingScore'] as num?)?.toDouble() ?? 0,
      confidence: (json['confidence'] as num?)?.toDouble() ?? 0,
      totalAttempts: json['totalAttempts'] as int? ?? 0,
      weakPhonemes: (json['weakPhonemes'] as List<dynamic>? ?? const [])
          .map((e) => e.toString())
          .toList(),
      recommendation: json['recommendation'] as String? ?? '',
      evaluatedAt: json['evaluatedAt'] as String? ?? '',
    );
  }
}