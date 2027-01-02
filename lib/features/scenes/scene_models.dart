import 'package:flutter/foundation.dart';

/// Data models for the scene-based dialogue trainer (场景式英语).
///
/// Shapes mirror the server contract in `server/src/scenes.js`:
/// - `GET /api/scenes` -> `{ scenes: [SceneSummary], levels: [String] }`
/// - `GET /api/scenes/<id>` -> `{ scene: <full script> }`
/// - `GET /api/scenes/progress` -> `{ progress: { <id>: SceneProgress } }`
///
/// Choices arrive ordered best -> ok -> weak; slot 0 is always the model
/// answer used for shadowing practice.

@immutable
class SceneChoice {
  const SceneChoice({
    required this.en,
    required this.zh,
    required this.quality,
    required this.feedback,
  });

  final String en;
  final String zh;

  /// `best` | `ok` | `weak`.
  final String quality;
  final String feedback;

  static SceneChoice fromJson(Map<String, dynamic> json) {
    return SceneChoice(
      en: (json['en'] ?? '').toString(),
      zh: (json['zh'] ?? '').toString(),
      quality: (json['quality'] ?? 'ok').toString(),
      feedback: (json['feedback'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() =>
      {'en': en, 'zh': zh, 'quality': quality, 'feedback': feedback};
}

@immutable
class SceneLine {
  const SceneLine({required this.en, required this.zh});

  final String en;
  final String zh;

  static SceneLine fromJson(Map<String, dynamic> json) {
    return SceneLine(
      en: (json['en'] ?? '').toString(),
      zh: (json['zh'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {'en': en, 'zh': zh};
}

@immutable
class SceneTurn {
  const SceneTurn({
    required this.system,
    required this.choices,
    required this.speechTip,
  });

  final SceneLine system;

  /// Exactly three choices, ordered best -> ok -> weak.
  final List<SceneChoice> choices;
  final String speechTip;

  static SceneTurn fromJson(Map<String, dynamic> json) {
    final rawChoices = (json['choices'] as List<dynamic>? ?? const [])
        .whereType<Map>()
        .map((item) => SceneChoice.fromJson(Map<String, dynamic>.from(item)))
        .toList(growable: false);
    return SceneTurn(
      system: SceneLine.fromJson(
        Map<String, dynamic>.from(json['system'] as Map? ?? const {}),
      ),
      choices: rawChoices,
      speechTip: (json['speechTip'] ?? '').toString(),
    );
  }
}

@immutable
class ScenePhrase {
  const ScenePhrase({required this.en, required this.zh});

  final String en;
  final String zh;

  static ScenePhrase fromJson(Map<String, dynamic> json) {
    return ScenePhrase(
      en: (json['en'] ?? '').toString(),
      zh: (json['zh'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {'en': en, 'zh': zh};
}

@immutable
class SceneRole {
  const SceneRole({required this.name, required this.nameZh});

  final String name;
  final String nameZh;

  static SceneRole fromJson(Map<String, dynamic> json) {
    return SceneRole(
      name: (json['name'] ?? '').toString(),
      nameZh: (json['nameZh'] ?? json['name'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {'name': name, 'nameZh': nameZh};
}

@immutable
class SceneSummary {
  const SceneSummary({
    required this.id,
    required this.level,
    required this.category,
    required this.title,
    required this.titleZh,
    required this.minutes,
    required this.turnCount,
  });

  final String id;
  final String level;
  final String category;
  final String title;
  final String titleZh;
  final int minutes;
  final int turnCount;

  static SceneSummary fromJson(Map<String, dynamic> json) {
    return SceneSummary(
      id: (json['id'] ?? '').toString(),
      level: (json['level'] ?? '').toString(),
      category: (json['category'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      titleZh: (json['titleZh'] ?? '').toString(),
      minutes: (json['minutes'] as num?)?.toInt() ?? 0,
      turnCount: (json['turnCount'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'level': level,
        'category': category,
        'title': title,
        'titleZh': titleZh,
        'minutes': minutes,
        'turnCount': turnCount,
      };
}

@immutable
class SceneDetail {
  const SceneDetail({
    required this.id,
    required this.level,
    required this.category,
    required this.title,
    required this.titleZh,
    required this.minutes,
    required this.intro,
    required this.systemRole,
    required this.userRole,
    required this.tips,
    required this.keyPhrases,
    required this.turns,
    required this.completion,
  });

  final String id;
  final String level;
  final String category;
  final String title;
  final String titleZh;
  final int minutes;
  final SceneLine intro;
  final SceneRole systemRole;
  final SceneRole userRole;
  final List<String> tips;
  final List<ScenePhrase> keyPhrases;
  final List<SceneTurn> turns;
  final SceneLine completion;

  static SceneDetail fromJson(Map<String, dynamic> json) {
    final roles = Map<String, dynamic>.from(json['roles'] as Map? ?? const {});
    return SceneDetail(
      id: (json['id'] ?? '').toString(),
      level: (json['level'] ?? '').toString(),
      category: (json['category'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      titleZh: (json['titleZh'] ?? '').toString(),
      minutes: (json['minutes'] as num?)?.toInt() ?? 0,
      intro: SceneLine.fromJson(
        Map<String, dynamic>.from(json['intro'] as Map? ?? const {}),
      ),
      systemRole: SceneRole.fromJson(
        Map<String, dynamic>.from(roles['system'] as Map? ?? const {}),
      ),
      userRole: SceneRole.fromJson(
        Map<String, dynamic>.from(roles['user'] as Map? ?? const {}),
      ),
      tips: (json['tips'] as List<dynamic>? ?? const [])
          .map((item) => item.toString())
          .toList(growable: false),
      keyPhrases: (json['keyPhrases'] as List<dynamic>? ?? const [])
          .whereType<Map>()
          .map((item) => ScenePhrase.fromJson(Map<String, dynamic>.from(item)))
          .toList(growable: false),
      turns: (json['turns'] as List<dynamic>? ?? const [])
          .whereType<Map>()
          .map((item) => SceneTurn.fromJson(Map<String, dynamic>.from(item)))
          .toList(growable: false),
      completion: SceneLine.fromJson(
        Map<String, dynamic>.from(json['completion'] as Map? ?? const {}),
      ),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'level': level,
        'category': category,
        'title': title,
        'titleZh': titleZh,
        'minutes': minutes,
        'intro': intro.toJson(),
        'roles': {'system': systemRole.toJson(), 'user': userRole.toJson()},
        'tips': tips,
        'keyPhrases': [
          for (final phrase in keyPhrases) phrase.toJson(),
        ],
        'turns': [
          for (final turn in turns)
            {
              'system': turn.system.toJson(),
              'choices': [
                for (final choice in turn.choices) choice.toJson(),
              ],
              'speechTip': turn.speechTip,
            },
        ],
        'completion': completion.toJson(),
      };
}

/// Per-scene progress derived server-side from pronunciation attempts.
@immutable
class SceneProgress {
  const SceneProgress({
    required this.sceneId,
    required this.level,
    required this.turnCount,
    required this.bestByTurn,
    required this.turnsDone,
    required this.completed,
    required this.avgScore,
    required this.lastAt,
  });

  final String sceneId;
  final String level;
  final int turnCount;
  final Map<int, int> bestByTurn;
  final int turnsDone;
  final bool completed;
  final int avgScore;
  final String lastAt;

  static SceneProgress? tryFromJson(String sceneId, Map<String, dynamic> json) {
    final rawBest = json['bestByTurn'];
    if (rawBest is! Map) return null;
    final best = <int, int>{};
    rawBest.forEach((key, value) {
      final turnIndex = int.tryParse(key.toString());
      final score = (value as num?)?.toInt();
      if (turnIndex != null && score != null) best[turnIndex] = score;
    });
    return SceneProgress(
      sceneId: (json['sceneId'] ?? sceneId).toString(),
      level: (json['level'] ?? '').toString(),
      turnCount: (json['turnCount'] as num?)?.toInt() ?? 0,
      bestByTurn: best,
      turnsDone: (json['turnsDone'] as num?)?.toInt() ?? 0,
      completed: json['completed'] == true,
      avgScore: (json['avgScore'] as num?)?.toInt() ?? 0,
      lastAt: (json['lastAt'] ?? '').toString(),
    );
  }
}
