import '../models/cloud_sync_models.dart';
import '../models/lesson_item.dart';
import 'cloud_sync_service.dart';

/// Result of a cloud round-trip.
class CloudSyncResult {
  const CloudSyncResult({
    required this.accepted,
    required this.level,
    required this.progress,
    required this.curriculum,
    required this.attempts,
    required this.syncedAt,
    this.settings,
  });

  /// Attempts newly accepted by the cloud.
  final int accepted;

  /// CEFR level re-evaluated by the cloud.
  final UserLevelAssessment? level;

  /// Authoritative progress derived by the cloud from the attempt log.
  final UserProgress? progress;

  /// Cloud-owned curriculum (built-in lessons + personal sentences).
  final List<LessonSentence> curriculum;

  /// Cloud attempt history (most recent first).
  final List<LearningAttemptRecord> attempts;

  /// Authoritative (last-write-wins) device configuration document.
  final Map<String, dynamic>? settings;

  /// When the round-trip finished.
  final DateTime syncedAt;

  /// Total attempts the cloud holds for this account.
  int get cloudAttempts => attempts.length;
}

/// Bidirectional synchronization between the device and the Node.js cloud.
///
/// The cloud is the single source of truth for training data: this service
/// uploads local actions (attempts, counter changes, personal sentences) and
/// returns the authoritative progress, level and curriculum that the device
/// then mirrors.
class CloudStateSync {
  CloudStateSync({CloudSyncService? service}) : _service = service ?? CloudSyncService();

  final CloudSyncService _service;

  /// Uploads pending attempts plus the current counters and settings, then
  /// returns the authoritative cloud state.
  Future<CloudSyncResult> push({
    required CloudSyncConfig config,
    required List<LearningAttemptRecord> attempts,
    required UserProgress progress,
    Map<String, dynamic>? settings,
  }) async {
    final upload = await _service.uploadSync(
      config: config,
      attempts: attempts,
      progress: progress,
      settings: settings,
    );
    final snapshot = await _service.fetchState(config);
    final curriculum = await _fetchCurriculum(config);
    return CloudSyncResult(
      accepted: upload.accepted,
      level: upload.level,
      progress: upload.progress ?? snapshot.progress,
      curriculum: curriculum,
      attempts: snapshot.attempts,
      settings: upload.settings ?? snapshot.settings,
      syncedAt: snapshot.syncedAt ?? DateTime.now(),
    );
  }

  /// Pulls the cloud snapshot without uploading anything.
  Future<CloudSyncResult> pull({required CloudSyncConfig config}) async {
    final snapshot = await _service.fetchState(config);
    final curriculum = await _fetchCurriculum(config);
    return CloudSyncResult(
      accepted: 0,
      level: snapshot.level,
      progress: snapshot.progress,
      curriculum: curriculum,
      attempts: snapshot.attempts,
      settings: snapshot.settings,
      syncedAt: snapshot.syncedAt ?? DateTime.now(),
    );
  }

  /// Pushes the device configuration document (last-write-wins) and returns
  /// the authoritative document kept by the cloud.
  Future<Map<String, dynamic>?> pushSettings({
    required CloudSyncConfig config,
    required Map<String, dynamic> settings,
  }) {
    return _service.pushSettings(config: config, settings: settings);
  }

  /// Pulls the cloud-stored device configuration document, if any.
  Future<Map<String, dynamic>?> fetchSettings({
    required CloudSyncConfig config,
  }) {
    return _service.fetchSettings(config);
  }

  /// Pushes only the non-derivable counters (hint tokens, freeze cards,
  /// chest claim, league) and returns the re-derived authoritative progress.
  Future<CloudSyncResult> pushCounters({
    required CloudSyncConfig config,
    required UserProgress progress,
  }) async {
    final updated = await _service.pushProgressCounters(
      config: config,
      progress: progress,
    );
    return CloudSyncResult(
      accepted: 0,
      level: null,
      progress: updated,
      curriculum: const [],
      attempts: const [],
      syncedAt: DateTime.now(),
    );
  }

  /// Mirrors personal sentences into the cloud library and returns the
  /// refreshed cloud curriculum.
  Future<List<LessonSentence>> pushLessons({
    required CloudSyncConfig config,
    required List<LessonSentence> lessons,
  }) async {
    if (lessons.isNotEmpty) {
      await _service.pushCustomLessons(config: config, lessons: lessons);
    }
    return _fetchCurriculum(config);
  }

  Future<List<LessonSentence>> _fetchCurriculum(CloudSyncConfig config) async {
    try {
      return await _service.fetchCurriculum(config);
    } catch (_) {
      return const [];
    }
  }
}
