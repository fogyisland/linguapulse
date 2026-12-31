import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/cloud_sync_models.dart';
import '../models/lesson_item.dart';

/// Exception thrown when a LinguaPulse Cloud API request fails.
class CloudSyncException implements Exception {
  const CloudSyncException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

/// Client for the Node.js LinguaPulse Cloud Platform:
/// handles user registration/login, attempt & progress upload, and
/// fetching the registered user's rigorous CEFR level assessment.
class CloudSyncService {
  CloudSyncService({http.Client? httpClient})
      : _client = httpClient ?? http.Client();

  final http.Client _client;

  Uri _uri(String baseUrl, String path) {
    final cleanBase = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return Uri.parse('$cleanBase$path');
  }

  Future<bool> checkHealth(String baseUrl) async {
    try {
      final res = await _client
          .get(_uri(baseUrl, '/health'))
          .timeout(const Duration(seconds: 5));
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  /// Fetches the admin-configurable registration rules from the public
  /// site-info endpoint. Any failure degrades to the safe defaults so the
  /// register dialog stays usable against older servers.
  Future<RegistrationRules> fetchRegistrationRules(String baseUrl) async {
    try {
      final res = await _client
          .get(_uri(baseUrl, '/api/site-info'))
          .timeout(const Duration(seconds: 6));
      if (res.statusCode != 200) return RegistrationRules.defaults;
      final map = jsonDecode(res.body);
      if (map is! Map<String, dynamic>) return RegistrationRules.defaults;
      final policy = map['policy'];
      if (policy is! Map<String, dynamic>) return RegistrationRules.defaults;
      return RegistrationRules.fromJson(policy);
    } catch (_) {
      return RegistrationRules.defaults;
    }
  }

  Future<({CloudSyncConfig config, UserLevelAssessment level})> register({
    required String baseUrl,
    required String username,
    required String password,
    String email = '',
    String displayName = '',
  }) async {
    final res = await _client
        .post(
          _uri(baseUrl, '/api/auth/register'),
          headers: const {'Content-Type': 'application/json'},
          body: jsonEncode({
            'username': username,
            'password': password,
            if (email.trim().isNotEmpty) 'email': email.trim(),
            if (displayName.trim().isNotEmpty) 'displayName': displayName.trim(),
          }),
        )
        .timeout(const Duration(seconds: 8));

    final map = _decodeResponse(res);
    final user = map['user'] as Map<String, dynamic>? ?? const {};
    final level = UserLevelAssessment.fromJson(
      map['level'] as Map<String, dynamic>? ?? const {},
    );
    return (
      config: CloudSyncConfig(
        enabled: true,
        baseUrl: baseUrl.trim(),
        userId: user['id'] as String? ?? '',
        username: user['username'] as String? ?? username,
        token: map['token'] as String? ?? '',
      ),
      level: level,
    );
  }

  Future<void> logout(CloudSyncConfig config) async {
    if (!config.isLoggedIn) return;
    try {
      await _client
          .post(
            _uri(config.baseUrl, '/api/auth/logout'),
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ${config.token}',
            },
            body: '{}',
          )
          .timeout(const Duration(seconds: 5));
    } catch (_) {
      // Best-effort revocation; local logout always succeeds offline.
    }
  }

  Future<({CloudSyncConfig config, UserLevelAssessment level})> login({
    required String baseUrl,
    required String username,
    required String password,
  }) async {
    final res = await _client
        .post(
          _uri(baseUrl, '/api/auth/login'),
          headers: const {'Content-Type': 'application/json'},
          body: jsonEncode({'username': username, 'password': password}),
        )
        .timeout(const Duration(seconds: 8));

    final map = _decodeResponse(res);
    final user = map['user'] as Map<String, dynamic>? ?? const {};
    final level = UserLevelAssessment.fromJson(
      map['level'] as Map<String, dynamic>? ?? const {},
    );
    return (
      config: CloudSyncConfig(
        enabled: true,
        baseUrl: baseUrl.trim(),
        userId: user['id'] as String? ?? '',
        username: user['username'] as String? ?? username,
        token: map['token'] as String? ?? '',
      ),
      level: level,
    );
  }

  Future<
      ({
        int accepted,
        UserLevelAssessment level,
        UserProgress? progress,
        Map<String, dynamic>? settings,
      })> uploadSync({
    required CloudSyncConfig config,
    required List<LearningAttemptRecord> attempts,
    required UserProgress progress,
    Map<String, dynamic>? settings,
  }) async {
    final res = await _client
        .post(
          _uri(config.baseUrl, '/api/sync/upload'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ${config.token}',
          },
          body: jsonEncode({
            'attempts': attempts.map((a) => a.toJson()).toList(),
            'progress': progress.toJson(),
            if (settings != null) 'settings': settings,
          }),
        )
        .timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    final rawSettings = map['settings'];
    return (
      accepted: map['accepted'] as int? ?? 0,
      level: UserLevelAssessment.fromJson(
        map['level'] as Map<String, dynamic>? ?? const {},
      ),
      progress: map['progress'] is Map<String, dynamic>
          ? UserProgress.fromJson(map['progress'] as Map<String, dynamic>)
          : null,
      settings: rawSettings is Map<String, dynamic> ? rawSettings : null,
    );
  }

  /// Pulls the cloud-stored device configuration document (routing mode,
  /// provider configs and Edge-TTS settings). Returns `null` when the account
  /// has not synced any configuration yet.
  Future<Map<String, dynamic>?> fetchSettings(CloudSyncConfig config) async {
    final res = await _client.get(
      _uri(config.baseUrl, '/api/users/me/settings'),
      headers: {'Authorization': 'Bearer ${config.token}'},
    ).timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    final raw = map['settings'];
    return raw is Map<String, dynamic> ? raw : null;
  }

  /// Upserts the device configuration on the cloud (last-write-wins) and
  /// returns the authoritative document the cloud kept.
  Future<Map<String, dynamic>?> pushSettings({
    required CloudSyncConfig config,
    required Map<String, dynamic> settings,
  }) async {
    final res = await _client
        .put(
          _uri(config.baseUrl, '/api/users/me/settings'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ${config.token}',
          },
          body: jsonEncode({'settings': settings}),
        )
        .timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    final raw = map['settings'];
    return raw is Map<String, dynamic> ? raw : null;
  }

  /// Pulls the cloud-owned curriculum (built-in lessons + the user's personal
  /// sentences). The app mirrors this instead of shipping its own copy.
  Future<List<LessonSentence>> fetchCurriculum(CloudSyncConfig config) async {
    final res = await _client.get(
      _uri(config.baseUrl, '/api/lessons'),
      headers: {'Authorization': 'Bearer ${config.token}'},
    ).timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    final raw = map['lessons'] as List<dynamic>? ?? const [];
    return raw
        .whereType<Map<String, dynamic>>()
        .map(LessonSentence.fromJson)
        .toList();
  }

  /// Downloads today's curated practice pack from the cloud. Called only when
  /// the user taps "同步今日数据".
  Future<DailyPracticePack> fetchDailyPractice({
    required CloudSyncConfig config,
    String? date,
    int count = 3,
  }) async {
    final query = <String>[
      if (date != null && date.isNotEmpty) 'date=${Uri.encodeComponent(date)}',
      'count=$count',
    ].join('&');
    final res = await _client.get(
      _uri(config.baseUrl, '/api/daily-practice?$query'),
      headers: {'Authorization': 'Bearer ${config.token}'},
    ).timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    final pack = DailyPracticePack.fromJson(map);
    return DailyPracticePack(
      date: pack.date,
      items: pack.items,
      syncedAt: DateTime.tryParse(map['syncedAt'] as String? ?? ''),
    );
  }

  /// Pulls the complete cloud snapshot: level, authoritative progress,
  /// attempt history and the user's cloud sentence library.
  Future<CloudStateSnapshot> fetchState(CloudSyncConfig config) async {
    final res = await _client.get(
      _uri(config.baseUrl, '/api/users/me/state'),
      headers: {'Authorization': 'Bearer ${config.token}'},
    ).timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    return CloudStateSnapshot.fromJson(map);
  }

  /// Pushes only the non-derivable counters (hint tokens, freeze cards,
  /// chest, league) and returns the re-derived authoritative progress.
  Future<UserProgress> pushProgressCounters({
    required CloudSyncConfig config,
    required UserProgress progress,
  }) async {
    final res = await _client
        .put(
          _uri(config.baseUrl, '/api/users/me/progress'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ${config.token}',
          },
          body: jsonEncode({'progress': progress.toJson()}),
        )
        .timeout(const Duration(seconds: 10));

    final map = _decodeResponse(res);
    final raw = map['progress'];
    return raw is Map<String, dynamic>
        ? UserProgress.fromJson(raw)
        : progress;
  }

  /// Pushes locally created sentences to the cloud library. `clientId` keeps
  /// the operation idempotent across devices.
  Future<List<LessonSentence>> pushCustomLessons({
    required CloudSyncConfig config,
    required List<LessonSentence> lessons,
  }) async {
    final pushed = <LessonSentence>[];
    for (final lesson in lessons) {
      final res = await _client
          .post(
            _uri(config.baseUrl, '/api/lessons'),
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ${config.token}',
            },
            body: jsonEncode({
              'clientId': lesson.id,
              'text': lesson.text,
              'translation': lesson.translation,
              'ipa': lesson.ipa,
              'difficulty': lesson.difficulty,
              'category': lesson.category,
              'cues': lesson.cues.map((c) => c.toJson()).toList(),
            }),
          )
          .timeout(const Duration(seconds: 10));
      final map = _decodeResponse(res);
      final raw = map['lesson'];
      if (raw is Map<String, dynamic>) {
        pushed.add(LessonSentence.fromJson(raw));
      }
    }
    return pushed;
  }

  /// Fetches the registered user's current rigorous CEFR level from the cloud.
  Future<UserLevelAssessment> fetchMyLevel(CloudSyncConfig config) async {
    final res = await _client.get(
      _uri(config.baseUrl, '/api/users/me/level'),
      headers: {'Authorization': 'Bearer ${config.token}'},
    ).timeout(const Duration(seconds: 8));

    final map = _decodeResponse(res);
    return UserLevelAssessment.fromJson(
      map['level'] as Map<String, dynamic>? ?? const {},
    );
  }

  Map<String, dynamic> _decodeResponse(http.Response res) {
    final body = res.body.trim();
    Map<String, dynamic> map = const {};
    if (body.isNotEmpty) {
      try {
        final decoded = jsonDecode(body);
        if (decoded is Map<String, dynamic>) {
          map = decoded;
        }
      } catch (_) {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          throw CloudSyncException(
            'HTTP ${res.statusCode}',
            statusCode: res.statusCode,
          );
        }
        rethrow;
      }
    }
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw CloudSyncException(
        map['error'] as String? ?? 'HTTP ${res.statusCode}',
        statusCode: res.statusCode,
      );
    }
    return map;
  }
}
