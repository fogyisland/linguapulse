import '../../features/scenes/scene_models.dart';
import 'word_sprint_service.dart';

/// Web no-op counterpart of the io [OfflineContentCache]: the browser build
/// keeps every read/site call compiling, but caching is unsupported there
/// (no filesystem). Reads return null so callers fall back to their normal
/// error states.
class OfflineCacheProgress {
  const OfflineCacheProgress({required this.done, required this.total, required this.step});
  final int done;
  final int total;
  final String step;
}

class OfflineCacheManifest {
  const OfflineCacheManifest({
    this.cachedAt,
    this.baseUrl = '',
    this.wordPages = 0,
    this.words = 0,
    this.scenes = 0,
    this.stories = 0,
  });

  final DateTime? cachedAt;
  final String baseUrl;
  final int wordPages;
  final int words;
  final int scenes;
  final int stories;

  bool get isEmpty => cachedAt == null;
  bool get isStale => false;
}

class OfflineCacheException implements Exception {
  const OfflineCacheException(this.message);
  final String message;

  @override
  String toString() => message;
}

class OfflineContentCache {
  OfflineContentCache({Object? client, Object? directoryResolver});

  static final OfflineContentCache instance = OfflineContentCache();

  bool get isCachingAll => false;

  Future<bool> isStorageAvailable() async => false;

  static const List<String> cachedStages = [];
  static const int cachedPagesPerStage = 0;

  Future<OfflineCacheManifest> loadManifest() async =>
      const OfflineCacheManifest();

  Future<void> writeWordPage({
    required String stage,
    required String query,
    required int page,
    required WordSprintPage result,
  }) async {}

  Future<WordSprintPage?> readWordPage({
    required String stage,
    required String query,
    required int page,
  }) async => null;

  Future<void> writeWordContext(String word, WordSprintContext context) async {}

  Future<WordSprintContext?> readWordContext(String word) async => null;

  Future<void> writeScenesCatalog(List<SceneSummary> scenes) async {}

  Future<List<SceneSummary>?> readScenesCatalog() async => null;

  Future<void> writeSceneDetail(SceneDetail detail) async {}

  Future<SceneDetail?> readSceneDetail(String sceneId) async => null;

  Future<void> writeStoriesCatalog(List<Object?> rawItems) async {}

  Future<List<Map<String, dynamic>>?> readStoriesCatalog() async => null;

  Future<OfflineCacheManifest> cacheAll({
    required String baseUrl,
    void Function(OfflineCacheProgress progress)? onProgress,
  }) async {
    throw const OfflineCacheException('浏览器版本暂不支持离线缓存');
  }
}
