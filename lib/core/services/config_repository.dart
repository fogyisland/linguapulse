import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/cloud_provider_config.dart';
import '../models/cloud_sync_models.dart';
import '../models/lesson_item.dart';
import 'spaced_repetition.dart';

/// Persists hybrid routing mode, active cloud provider, public endpoints,
/// and encrypted API keys on-device.
class ConfigRepository {
  ConfigRepository({
    FlutterSecureStorage? secureStorage,
  }) : _secureStorage = secureStorage ??
            // resetOnError lets Android wipe a keystore entry that became
            // undecryptable (e.g. restored backup / invalidated key) instead
            // of failing every future read; _readSecret/_writeSecret still
            // guard against PlatformException on every other platform.
            const FlutterSecureStorage(
              aOptions: AndroidOptions(resetOnError: true),
            );

  final FlutterSecureStorage _secureStorage;

  /// Reads a secret without letting a broken platform keystore abort app
  /// startup config loading; a failure degrades to an empty value.
  Future<String> _readSecret(String key) async {
    try {
      return await _secureStorage.read(key: key) ?? '';
    } catch (error, stack) {
      debugPrint('ConfigRepository secure read failed ($key): $error\n$stack');
      return '';
    }
  }

  /// Writes a secret and logs instead of throwing when the keystore rejects
  /// it, so public (non-secret) settings are still persisted.
  Future<void> _writeSecret(String key, String value) async {
    try {
      await _secureStorage.write(key: key, value: value);
    } catch (error, stack) {
      debugPrint('ConfigRepository secure write failed ($key): $error\n$stack');
    }
  }

  static const _keyRoutingMode = 'hybrid_routing_mode';
  static const _keyActiveProvider = 'active_cloud_provider';
  static const _keyProviderPublicPrefix = 'provider_public_';
  static const _keyProviderSecretPrefix = 'provider_secret_';
  static const _keyProviderSecondaryPrefix = 'provider_secondary_';
  static const _keyUserProgress = 'user_progress_v1';
  static const _keyCustomLessons = 'custom_lessons_v1';
  static const _keyEdgeTtsPublic = 'edge_tts_public_v1';
  static const _keyEdgeTtsSecret = 'edge_tts_secret_v1';
  static const _keyCloudSyncPublic = 'cloud_sync_public_v1';
  static const _keyCloudSyncToken = 'cloud_sync_token_v1';
  static const _keyCloudBaseOverride = 'cloud_base_url_override_v1';
  static const _keyCloudLevelCache = 'cloud_level_cache_v1';
  static const _keyPendingAttempts = 'pending_attempts_v1';
  static const _keyDailyPractice = 'daily_practice_v1';
  static const _keyCloudLessons = 'cloud_lessons_v1';
  static const _keySettingsUpdatedAt = 'settings_sync_updated_at_v1';
  static const _keyReviewState = 'review_state_v1';

  Future<HybridRoutingMode> loadRoutingMode() async {
    final prefs = await SharedPreferences.getInstance();
    final id = prefs.getString(_keyRoutingMode);
    return id == null
        ? HybridRoutingMode.hybridAuto
        : HybridRoutingMode.fromId(id);
  }

  Future<void> saveRoutingMode(HybridRoutingMode mode) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyRoutingMode, mode.id);
  }

  Future<CloudProviderType> loadActiveProvider() async {
    final prefs = await SharedPreferences.getInstance();
    final id = prefs.getString(_keyActiveProvider);
    return id == null
        ? CloudProviderType.linguapulseCloud
        : CloudProviderType.fromId(id);
  }

  Future<void> saveActiveProvider(CloudProviderType type) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyActiveProvider, type.id);
  }

  Future<Map<CloudProviderType, CloudProviderConfig>> loadAllConfigs() async {
    final prefs = await SharedPreferences.getInstance();
    final result = <CloudProviderType, CloudProviderConfig>{};

    for (final type in CloudProviderType.values) {
      final defaults = CloudProviderConfig.defaultFor(type);
      final publicRaw = prefs.getString('$_keyProviderPublicPrefix${type.id}');
      final apiKey =
          await _readSecret('$_keyProviderSecretPrefix${type.id}');
      final secondaryKey =
          await _readSecret('$_keyProviderSecondaryPrefix${type.id}');

      if (publicRaw == null) {
        result[type] =
            defaults.copyWith(apiKey: apiKey, secondaryKey: secondaryKey);
      } else {
        final map = jsonDecode(publicRaw) as Map<String, dynamic>;
        result[type] = defaults.copyWith(
          enabled: map['enabled'] as bool? ?? defaults.enabled,
          endpoint: map['endpoint'] as String? ?? defaults.endpoint,
          region: map['region'] as String? ?? defaults.region,
          modelName: map['modelName'] as String? ?? defaults.modelName,
          accentTarget: map['accentTarget'] as String? ?? defaults.accentTarget,
          timeoutSeconds:
              map['timeoutSeconds'] as int? ?? defaults.timeoutSeconds,
          apiKey: apiKey,
          secondaryKey: secondaryKey,
        );
      }
    }

    return result;
  }

  Future<void> saveProviderConfig(CloudProviderConfig config) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      '$_keyProviderPublicPrefix${config.type.id}',
      jsonEncode(config.toPublicJson()),
    );
    await _writeSecret(
      '$_keyProviderSecretPrefix${config.type.id}',
      config.apiKey,
    );
    await _writeSecret(
      '$_keyProviderSecondaryPrefix${config.type.id}',
      config.secondaryKey,
    );
  }

  Future<UserProgress> loadUserProgress() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyUserProgress);
    if (raw == null || raw.isEmpty) {
      return const UserProgress().rollOverForDate(DateTime.now());
    }
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>;
      return UserProgress.fromJson(map).rollOverForDate(DateTime.now());
    } catch (_) {
      return const UserProgress().rollOverForDate(DateTime.now());
    }
  }

  Future<void> saveUserProgress(UserProgress progress) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyUserProgress, jsonEncode(progress.toJson()));
  }

  Future<List<LessonSentence>> loadCustomLessons() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyCustomLessons);
    if (raw == null || raw.isEmpty) return const [];
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .whereType<Map<String, dynamic>>()
          .map(LessonSentence.fromJson)
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<void> saveCustomLessons(List<LessonSentence> lessons) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _keyCustomLessons,
      jsonEncode(lessons.map((l) => l.toJson()).toList()),
    );
  }

  Future<EdgeTtsConfig> loadEdgeTtsConfig() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyEdgeTtsPublic);
    final apiKey = await _readSecret(_keyEdgeTtsSecret);
    if (raw == null || raw.isEmpty) {
      return EdgeTtsConfig(apiKey: apiKey);
    }
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>;
      return EdgeTtsConfig.fromPublicJson(map, apiKey: apiKey);
    } catch (_) {
      return EdgeTtsConfig(apiKey: apiKey);
    }
  }

  Future<void> saveEdgeTtsConfig(EdgeTtsConfig config) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _keyEdgeTtsPublic,
      jsonEncode(config.toPublicJson()),
    );
    await _writeSecret(_keyEdgeTtsSecret, config.apiKey);
  }

  Future<CloudSyncConfig> loadCloudSyncConfig() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyCloudSyncPublic);
    final token = await _readSecret(_keyCloudSyncToken);
    final override = (prefs.getString(_keyCloudBaseOverride) ?? '').trim();
    CloudSyncConfig base;
    if (raw == null || raw.isEmpty) {
      base = CloudSyncConfig(token: token);
    } else {
      try {
        base = CloudSyncConfig.fromPublicJson(
          jsonDecode(raw) as Map<String, dynamic>,
          token: token,
        );
      } catch (_) {
        base = CloudSyncConfig(token: token);
      }
    }
    final normalized = _normalizeCloudBaseUrl(base);
    // An explicitly configured endpoint (self-hosted server, LAN address or
    // `adb reverse` loopback for local testing) always wins over the
    // production domain.
    if (override.isEmpty) return normalized;
    return normalized.copyWith(baseUrl: override);
  }

  /// Stores the cloud endpoint override used for self-hosted deployments.
  ///
  /// An empty string removes the override and restores the default domain.
  Future<void> saveCloudBaseUrlOverride(String url) async {
    final prefs = await SharedPreferences.getInstance();
    final value = url.trim();
    if (value.isEmpty) {
      await prefs.remove(_keyCloudBaseOverride);
      return;
    }
    await prefs.setString(_keyCloudBaseOverride, value);
  }

  /// Reads the stored cloud endpoint override (empty when unset).
  Future<String> loadCloudBaseUrlOverride() async {
    final prefs = await SharedPreferences.getInstance();
    return (prefs.getString(_keyCloudBaseOverride) ?? '').trim();
  }

  /// The cloud platform lives at a fixed public domain. Legacy development
  /// builds stored a loopback URL; normalise it so upgraded installs keep
  /// reaching the cloud without any manual configuration.
  CloudSyncConfig _normalizeCloudBaseUrl(CloudSyncConfig config) {
    final base = config.baseUrl.trim();
    final host = (Uri.tryParse(base)?.host ?? '').toLowerCase();
    final isLegacyLocal = host == '127.0.0.1' ||
        host == 'localhost' ||
        host == '10.0.2.2' ||
        host == '0.0.0.0';
    if (base.isEmpty || isLegacyLocal) {
      return config.copyWith(baseUrl: CloudSyncConfig.defaultBaseUrl);
    }
    return config;
  }

  Future<String> loadSettingsUpdatedAt() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keySettingsUpdatedAt) ?? '';
  }

  Future<void> saveSettingsUpdatedAt(String value) async {
    final prefs = await SharedPreferences.getInstance();
    if (value.isEmpty) {
      await prefs.remove(_keySettingsUpdatedAt);
    } else {
      await prefs.setString(_keySettingsUpdatedAt, value);
    }
  }

  Future<void> saveCloudSyncConfig(CloudSyncConfig config) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _keyCloudSyncPublic,
      jsonEncode(config.toPublicJson()),
    );
    await _writeSecret(_keyCloudSyncToken, config.token);
  }

  Future<UserLevelAssessment?> loadCachedCloudLevel() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyCloudLevelCache);
    if (raw == null || raw.isEmpty) return null;
    try {
      return UserLevelAssessment.fromJson(
        jsonDecode(raw) as Map<String, dynamic>,
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> saveCachedCloudLevel(UserLevelAssessment? level) async {
    final prefs = await SharedPreferences.getInstance();
    if (level == null) {
      await prefs.remove(_keyCloudLevelCache);
    } else {
      await prefs.setString(_keyCloudLevelCache, jsonEncode(level.toJson()));
    }
  }

  Future<DailyPracticePack?> loadDailyPractice() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyDailyPractice);
    if (raw == null || raw.isEmpty) return null;
    try {
      return DailyPracticePack.fromJson(
        jsonDecode(raw) as Map<String, dynamic>,
      );
    } catch (_) {
      return null;
    }
  }  Future<void> saveDailyPractice(DailyPracticePack? pack) async {
    final prefs = await SharedPreferences.getInstance();
    if (pack == null) {
      await prefs.remove(_keyDailyPractice);
      return;
    }
    await prefs.setString(_keyDailyPractice, jsonEncode(pack.toJson()));
  }

  /// Offline mirror of the cloud curriculum so the real lesson list survives
  /// an app restart (and a dead network) instead of falling back to the
  /// built-in sample sentences.
  Future<List<LessonSentence>> loadCloudLessons() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyCloudLessons);
    if (raw == null || raw.isEmpty) return const [];
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .whereType<Map<String, dynamic>>()
          .map(LessonSentence.fromJson)
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<void> saveCloudLessons(List<LessonSentence> lessons) async {
    final prefs = await SharedPreferences.getInstance();
    if (lessons.isEmpty) {
      await prefs.remove(_keyCloudLessons);
      return;
    }
    await prefs.setString(
      _keyCloudLessons,
      jsonEncode(lessons.map((l) => l.toJson()).toList()),
    );
  }

  Future<List<LearningAttemptRecord>> loadPendingAttempts() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyPendingAttempts);
    if (raw == null || raw.isEmpty) return const [];
    try {
      final list = jsonDecode(raw) as List<dynamic>;
      return list
          .whereType<Map<String, dynamic>>()
          .map(LearningAttemptRecord.fromJson)
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<void> savePendingAttempts(List<LearningAttemptRecord> attempts) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _keyPendingAttempts,
      jsonEncode(attempts.map((a) => a.toJson()).toList()),
    );
  }

  Future<
      ({
        Map<String, ReviewCard> cards,
        int totalReviews,
        int newBestCount,
      })> loadReviewState() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyReviewState);
    if (raw == null || raw.isEmpty) {
      return (cards: const <String, ReviewCard>{}, totalReviews: 0, newBestCount: 0);
    }
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final rawCards = decoded['cards'];
      final cards = <String, ReviewCard>{};
      if (rawCards is Map) {
        for (final entry in rawCards.entries) {
          if (entry.value is Map) {
            final card = ReviewCard.fromJson(
              Map<String, dynamic>.from(entry.value as Map),
            );
            if (card.sentenceId.isNotEmpty) {
              cards[card.sentenceId] = card;
            }
          }
        }
      }
      return (
        cards: Map<String, ReviewCard>.unmodifiable(cards),
        totalReviews: (decoded['totalReviews'] as num?)?.toInt() ?? 0,
        newBestCount: (decoded['newBestCount'] as num?)?.toInt() ?? 0,
      );
    } catch (_) {
      return (cards: const <String, ReviewCard>{}, totalReviews: 0, newBestCount: 0);
    }
  }

  Future<void> saveReviewState(
    Map<String, ReviewCard> cards,
    int totalReviews,
    int newBestCount,
  ) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _keyReviewState,
      jsonEncode({
        'cards': {
          for (final entry in cards.entries) entry.key: entry.value.toJson(),
        },
        'totalReviews': totalReviews,
        'newBestCount': newBestCount,
      }),
    );
  }
}
