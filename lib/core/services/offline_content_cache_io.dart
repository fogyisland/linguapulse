import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';

import '../../features/scenes/scene_models.dart';
import 'word_sprint_service.dart';

/// Progress snapshot reported while [OfflineContentCache.cacheAll] runs.
class OfflineCacheProgress {
  const OfflineCacheProgress({required this.done, required this.total, required this.step});

  /// Completed steps out of [total].
  final int done;

  /// Estimated total steps for the current run.
  final int total;

  /// Human-readable description of the step currently running.
  final String step;
}

/// Manifest describing the last successful full cache run.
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

  /// True when the last full cache run is older than 20 hours, so the app
  /// should refresh the snapshot in the background ("每日缓存").
  bool get isStale =>
      cachedAt == null ||
      DateTime.now().difference(cachedAt!) > const Duration(hours: 20);
}

/// On-device snapshot of the cloud content so the app keeps working without
/// a server connection:
///
/// - 单词速记 pages (per stage) and per-word context panels;
/// - 场景练习 catalog and every scene script;
/// - 绘本馆 catalog (book pages stay behind the existing per-book 同步);
/// - 学习路径 curriculum and 每日一练 persist through [ConfigRepository]
///   (`cloud_lessons_v1` / `daily_practice_v1`) and are refreshed by the
///   caller via `AppState.syncWithCloud` / `syncDailyPractice`.
///
/// Online code paths write through on every successful fetch, so the cache
/// always mirrors what the user actually saw. Voice is independent of this
/// cache: Edge TTS needs the network, otherwise the local model engine
/// (TtsModelManager + LocalTtsService) is used, which works fully offline.
class OfflineContentCache {
  OfflineContentCache({
    http.Client? client,
    Future<Directory> Function()? directoryResolver,
  }) : _client = client ?? http.Client(),
       _resolveDir = directoryResolver ?? _defaultDirectoryResolver;

  /// Shared instance used by the write-through call sites.
  static final OfflineContentCache instance = OfflineContentCache();

  final http.Client _client;
  final Future<Directory> Function() _resolveDir;
  bool _isCachingAll = false;

  static const Duration _timeout = Duration(seconds: 12);

  /// Platform-channel lookups (path_provider) can hang forever when no
  /// handler is registered — notably inside `testWidgets`, where unmocked
  /// channels never reply. A short timeout turns that hang into a normal
  /// cache miss instead of a frozen loading state.
  Future<Directory> get _dir => _resolveDir().timeout(const Duration(seconds: 2));

  /// Word-sprint stages pre-fetched by [cacheAll]; mirrors the selector in
  /// `word_sprint_view.dart` (`all/junior/senior/cet46/cet4/cet6`).
  static const List<String> cachedStages = [
    'all',
    'junior',
    'senior',
    'cet46',
    'cet4',
    'cet6',
  ];

  /// Pages fetched per stage by [cacheAll] (80 words each, so ~960 words).
  static const int cachedPagesPerStage = 2;

  static Future<Directory> _defaultDirectoryResolver() async {
    final docs = await getApplicationDocumentsDirectory();
    return Directory(
      '${docs.path}${Platform.pathSeparator}offline_cache',
    );
  }

  bool get isCachingAll => _isCachingAll;

  Future<bool> isStorageAvailable() async {
    try {
      await _dir;
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Paths
  // ---------------------------------------------------------------------------

  File _manifestFile(Directory root) => File(
      '${root.path}${Platform.pathSeparator}manifest.json');

  /// Stable, filename-safe key for a query/word so cache files stay
  /// reproducible across app restarts.
  String _fileKey(String raw) => base64Url.encode(utf8.encode(raw));

  File _wordPageFile(Directory root, String stage, String query, int page) {
    final suffix = query.isEmpty ? '' : '_${_fileKey(query)}';
    return File('${root.path}'
        '${Platform.pathSeparator}word'
        '${Platform.pathSeparator}$stage'
        '_p$page$suffix.json');
  }

  File _wordContextFile(Directory root, String word) {
    final key = _fileKey(word.toLowerCase());
    return File('${root.path}'
        '${Platform.pathSeparator}word_ctx'
        '${Platform.pathSeparator}$key.json');
  }

  File _scenesCatalogFile(Directory root) => File(
      '${root.path}${Platform.pathSeparator}scenes'
      '${Platform.pathSeparator}catalog.json');

  File _sceneFile(Directory root, String sceneId) {
    final key = _fileKey(sceneId);
    return File('${root.path}'
        '${Platform.pathSeparator}scenes'
        '${Platform.pathSeparator}$key.json');
  }

  File _storiesCatalogFile(Directory root) => File(
      '${root.path}${Platform.pathSeparator}stories'
      '${Platform.pathSeparator}catalog.json');

  Future<Directory> _ensureSubDir(Directory root, String name) async {
    final dir = Directory('${root.path}${Platform.pathSeparator}$name');
    if (!dir.existsSync()) await dir.create(recursive: true);
    return dir;
  }

  Future<void> _writeJson(File file, Object payload) async {
    final tmp = File(
        '${file.path}.tmp.${DateTime.now().microsecondsSinceEpoch}');
    await tmp.writeAsString(jsonEncode(payload), flush: true);
    await tmp.rename(file.path);
  }

  Object? _readJson(File file) {
    try {
      if (!file.existsSync()) return null;
      final raw = file.readAsStringSync();
      if (raw.isEmpty) return null;
      return jsonDecode(raw);
    } catch (error) {
      debugPrint('[OfflineCache] read ${file.path} failed: $error');
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Manifest
  // ---------------------------------------------------------------------------

  Future<OfflineCacheManifest> loadManifest() async {
    try {
      final root = await _dir;
      final raw = _readJson(_manifestFile(root));
      if (raw is! Map) return const OfflineCacheManifest();
      return OfflineCacheManifest(
        cachedAt:
            DateTime.tryParse(raw['cachedAt']?.toString() ?? ''),
        baseUrl: raw['baseUrl']?.toString() ?? '',
        wordPages: (raw['wordPages'] as num?)?.toInt() ?? 0,
        words: (raw['words'] as num?)?.toInt() ?? 0,
        scenes: (raw['scenes'] as num?)?.toInt() ?? 0,
        stories: (raw['stories'] as num?)?.toInt() ?? 0,
      );
    } catch (error) {
      debugPrint('[OfflineCache] loadManifest failed: $error');
      return const OfflineCacheManifest();
    }
  }

  Future<void> _saveManifest(Directory root, OfflineCacheManifest manifest) =>
      _writeJson(_manifestFile(root), {
        'cachedAt': manifest.cachedAt?.toIso8601String() ?? '',
        'baseUrl': manifest.baseUrl,
        'wordPages': manifest.wordPages,
        'words': manifest.words,
        'scenes': manifest.scenes,
        'stories': manifest.stories,
      });

  // ---------------------------------------------------------------------------
  // Word sprint pages (write-through + offline reads)
  // ---------------------------------------------------------------------------

  Future<void> writeWordPage({
    required String stage,
    required String query,
    required int page,
    required WordSprintPage result,
  }) async {
    try {
      final root = await _dir;
      await _ensureSubDir(root, 'word');
      await _writeJson(_wordPageFile(root, stage, query, page), {
        'total': result.total,
        'page': result.page,
        'pageSize': result.pageSize,
        'items': [for (final item in result.items) item.toJson()],
      });
    } catch (error) {
      debugPrint('[OfflineCache] writeWordPage failed: $error');
    }
  }

  Future<WordSprintPage?> readWordPage({
    required String stage,
    required String query,
    required int page,
  }) async {
    try {
      final root = await _dir;
      final raw = _readJson(_wordPageFile(root, stage, query, page));
      if (raw is! Map) return null;
      final rawItems = raw['items'];
      if (rawItems is! List) return null;
      final items = rawItems
          .whereType<Map>()
          .map((m) => WordSprintEntry.fromJson(Map<String, dynamic>.from(m)))
          .where((e) => e.word.isNotEmpty)
          .toList(growable: false);
      if (items.isEmpty) return null;
      return WordSprintPage(
        total: (raw['total'] as num?)?.toInt() ?? items.length,
        page: (raw['page'] as num?)?.toInt() ?? page,
        pageSize: (raw['pageSize'] as num?)?.toInt() ?? 80,
        items: items,
      );
    } catch (error) {
      debugPrint('[OfflineCache] readWordPage failed: $error');
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Word context panel (write-through + offline reads)
  // ---------------------------------------------------------------------------

  Future<void> writeWordContext(String word, WordSprintContext context) async {
    try {
      final root = await _dir;
      await _ensureSubDir(root, 'word_ctx');
      await _writeJson(_wordContextFile(root, word), {
        'entry': context.entry?.toJson(),
        'sentences': [
          for (final s in context.sentences)
            {'text': s.text, 'translation': s.translation, 'source': s.source},
        ],
        'articles': [
          for (final a in context.articles)
            {
              'title': a.title,
              'difficulty': a.difficulty,
              'excerptEn': a.excerptEn,
              'matchZh': a.matchZh,
            },
        ],
        'relatedWords': [
          for (final r in context.relatedWords)
            {'word': r.word, 'mean': r.mean},
        ],
      });
    } catch (error) {
      debugPrint('[OfflineCache] writeWordContext failed: $error');
    }
  }

  Future<WordSprintContext?> readWordContext(String word) async {
    try {
      final root = await _dir;
      final raw = _readJson(_wordContextFile(root, word));
      if (raw is! Map) return null;
      final rawEntry = raw['entry'];
      final rawSents = raw['sentences'];
      final rawArts = raw['articles'];
      final rawRel = raw['relatedWords'];
      final hasAny = rawEntry is Map ||
          (rawSents is List && rawSents.isNotEmpty) ||
          (rawArts is List && rawArts.isNotEmpty) ||
          (rawRel is List && rawRel.isNotEmpty);
      if (!hasAny) return null;
      return WordSprintContext(
        entry: rawEntry is Map
            ? WordSprintEntry.fromJson(Map<String, dynamic>.from(rawEntry))
            : null,
        sentences: (rawSents as List? ?? const [])
            .whereType<Map>()
            .map((m) => (
                  text: m['text']?.toString() ?? '',
                  translation: m['translation']?.toString() ?? '',
                  source: m['source']?.toString() ?? '课程',
                ))
            .where((s) => s.text.isNotEmpty)
            .toList(growable: false),
        articles: (rawArts as List? ?? const [])
            .whereType<Map>()
            .map((m) => (
                  title: m['title']?.toString() ?? '',
                  difficulty: m['difficulty']?.toString() ?? 'B1',
                  excerptEn: m['excerptEn']?.toString() ?? '',
                  matchZh: m['matchZh']?.toString() ?? '',
                ))
            .where((a) => a.excerptEn.isNotEmpty)
            .toList(growable: false),
        relatedWords: (rawRel as List? ?? const [])
            .whereType<Map>()
            .map((m) => (
                  word: m['word']?.toString() ?? '',
                  mean: m['mean']?.toString() ?? '',
                ))
            .where((r) => r.word.isNotEmpty)
            .toList(growable: false),
      );
    } catch (error) {
      debugPrint('[OfflineCache] readWordContext failed: $error');
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Scenes (write-through + offline reads)
  // ---------------------------------------------------------------------------

  Future<void> writeScenesCatalog(List<SceneSummary> scenes) async {
    try {
      final root = await _dir;
      await _ensureSubDir(root, 'scenes');
      await _writeJson(_scenesCatalogFile(root), {
        'scenes': [for (final scene in scenes) scene.toJson()],
      });
    } catch (error) {
      debugPrint('[OfflineCache] writeScenesCatalog failed: $error');
    }
  }

  Future<List<SceneSummary>?> readScenesCatalog() async {
    try {
      final root = await _dir;
      final raw = _readJson(_scenesCatalogFile(root));
      if (raw is! Map) return null;
      final rawScenes = raw['scenes'];
      if (rawScenes is! List) return null;
      final scenes = rawScenes
          .whereType<Map>()
          .map((m) => SceneSummary.fromJson(Map<String, dynamic>.from(m)))
          .where((s) => s.id.isNotEmpty)
          .toList(growable: false);
      if (scenes.isEmpty) return null;
      return scenes;
    } catch (error) {
      debugPrint('[OfflineCache] readScenesCatalog failed: $error');
      return null;
    }
  }

  Future<void> writeSceneDetail(SceneDetail detail) async {
    try {
      final root = await _dir;
      await _ensureSubDir(root, 'scenes');
      await _writeJson(_sceneFile(root, detail.id), detail.toJson());
    } catch (error) {
      debugPrint('[OfflineCache] writeSceneDetail failed: $error');
    }
  }

  Future<SceneDetail?> readSceneDetail(String sceneId) async {
    try {
      final root = await _dir;
      final raw = _readJson(_sceneFile(root, sceneId));
      if (raw is! Map) return null;
      final detail =
          SceneDetail.fromJson(Map<String, dynamic>.from(raw));
      if (detail.id.isEmpty || detail.turns.isEmpty) return null;
      return detail;
    } catch (error) {
      debugPrint('[OfflineCache] readSceneDetail failed: $error');
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Story catalog (write-through handled by StoryLibraryService; reads here)
  // ---------------------------------------------------------------------------

  Future<void> writeStoriesCatalog(List<Object?> rawItems) async {
    try {
      final root = await _dir;
      await _ensureSubDir(root, 'stories');
      await _writeJson(_storiesCatalogFile(root), {'items': rawItems});
    } catch (error) {
      debugPrint('[OfflineCache] writeStoriesCatalog failed: $error');
    }
  }

  /// Raw catalog item maps exactly as served by
  /// `/api/resources/stories?limit=...` — [StoryLibraryService] maps them to
  /// `StorySummaryData` so the offline shape stays identical to the online one.
  Future<List<Map<String, dynamic>>?> readStoriesCatalog() async {
    try {
      final root = await _dir;
      final raw = _readJson(_storiesCatalogFile(root));
      if (raw is! Map) return null;
      final rawItems = raw['items'];
      if (rawItems is! List || rawItems.isEmpty) return null;
      return rawItems
          .whereType<Map>()
          .map((m) => Map<String, dynamic>.from(m))
          .toList(growable: false);
    } catch (error) {
      debugPrint('[OfflineCache] readStoriesCatalog failed: $error');
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Full daily cache run
  // ---------------------------------------------------------------------------

  Uri _uri(String baseUrl, String path, [Map<String, String>? query]) {
    final cleanBase = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return Uri.parse('$cleanBase$path').replace(
      queryParameters: query == null || query.isEmpty ? null : query,
    );
  }

  /// Fetches and stores the day's content snapshot. Best-effort per item:
  /// individual failures are logged and skipped, and the run only throws when
  /// nothing at all could be fetched (e.g. pressed while already offline).
  Future<OfflineCacheManifest> cacheAll({
    required String baseUrl,
    void Function(OfflineCacheProgress progress)? onProgress,
  }) async {
    if (_isCachingAll) {
      throw StateError('离线缓存正在进行中，请稍候。');
    }
    _isCachingAll = true;
    try {
      final root = await _dir;
      // Pre-create the target folders so every later write lands cleanly.
      await _ensureSubDir(root, 'word');
      await _ensureSubDir(root, 'scenes');
      await _ensureSubDir(root, 'stories');

      // Rough step budget for the progress bar: word pages + catalog +
      // scene details + story catalog.
      var done = 0;
      var total = cachedStages.length * cachedPagesPerStage + 2;
      final existingScenes = readScenesCatalogSyncSafe(root);
      if (existingScenes.isNotEmpty) {
        // Details are re-fetched every run; reserve one step per scene.
        total += existingScenes.length;
      }

      var wordPages = 0;
      var words = 0;
      for (final stage in cachedStages) {
        for (var page = 1; page <= cachedPagesPerStage; page++) {
          onProgress?.call(OfflineCacheProgress(
            done: done,
            total: total,
            step: '词库 $stage 第 $page 页',
          ));
          try {
            final res = await _client
                .get(_uri(baseUrl, '/api/wordlists/all/entries', {
                  'stage': stage,
                  'page': '$page',
                  'pageSize': '80',
                }))
                .timeout(_timeout);
            if (res.statusCode < 200 || res.statusCode >= 300) {
              debugPrint('[OfflineCache] word page $stage#$page '
                  'HTTP ${res.statusCode}');
            } else {
              final data =
                  jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
              final rawItems = data['items'] as List<dynamic>? ?? const [];
              final items = rawItems
                  .whereType<Map>()
                  .map((m) =>
                      WordSprintEntry.fromJson(Map<String, dynamic>.from(m)))
                  .where((e) => e.word.isNotEmpty)
                  .toList(growable: false);
              if (items.isNotEmpty) {
                await _writeJson(
                  _wordPageFile(root, stage, '', page),
                  {
                    'total': (data['total'] as num?)?.toInt() ?? items.length,
                    'page': page,
                    'pageSize': 80,
                    'items': [
                      for (final item in items) item.toJson(),
                    ],
                  },
                );
                wordPages += 1;
                words += items.length;
              }
            }
          } catch (error) {
            debugPrint('[OfflineCache] word page $stage#$page failed: $error');
          }
          done += 1;
        }
      }

      onProgress?.call(OfflineCacheProgress(
        done: done,
        total: total,
        step: '场景目录',
      ));
      List<Map<String, dynamic>> sceneMaps = const [];
      try {
        final res =
            await _client.get(_uri(baseUrl, '/api/scenes')).timeout(_timeout);
        if (res.statusCode == 200) {
          final data = jsonDecode(utf8.decode(res.bodyBytes));
          if (data is Map && data['scenes'] is List) {
            sceneMaps = (data['scenes'] as List)
                .whereType<Map>()
                .map((m) => Map<String, dynamic>.from(m))
                .toList(growable: false);
            await _writeJson(_scenesCatalogFile(root),
                {'scenes': sceneMaps});
          }
        } else {
          debugPrint('[OfflineCache] scenes catalog HTTP ${res.statusCode}');
        }
      } catch (error) {
        debugPrint('[OfflineCache] scenes catalog failed: $error');
      }
      done += 1;

      var scenesStored = 0;
      for (final scene in sceneMaps) {
        final sceneId = scene['id']?.toString() ?? '';
        if (sceneId.isEmpty) continue;
        onProgress?.call(OfflineCacheProgress(
          done: done,
          total: total,
          step: '场景剧本 ${scene['title'] ?? sceneId}',
        ));
        try {
          final res = await _client
              .get(_uri(baseUrl, '/api/scenes/${Uri.encodeComponent(sceneId)}'))
              .timeout(_timeout);
          if (res.statusCode == 200) {
            final data = jsonDecode(utf8.decode(res.bodyBytes));
            if (data is Map && data['scene'] is Map) {
              await _writeJson(
                _sceneFile(root, sceneId),
                Map<String, dynamic>.from(data['scene'] as Map),
              );
              scenesStored += 1;
            }
          }
        } catch (error) {
          debugPrint('[OfflineCache] scene $sceneId failed: $error');
        }
        done += 1;
      }

      onProgress?.call(OfflineCacheProgress(
        done: done,
        total: total,
        step: '绘本目录',
      ));
      var storiesStored = 0;
      try {
        final res = await _client
            .get(_uri(baseUrl, '/api/resources/stories', {'limit': '500'}))
            .timeout(_timeout);
        if (res.statusCode == 200) {
          final data = jsonDecode(utf8.decode(res.bodyBytes));
          if (data is Map && data['items'] is List) {
            final rawItems =
                (data['items'] as List).whereType<Map>().toList();
            await _writeJson(_storiesCatalogFile(root),
                {'items': rawItems});
            storiesStored = rawItems.length;
          }
        } else {
          debugPrint('[OfflineCache] stories catalog HTTP ${res.statusCode}');
        }
      } catch (error) {
        debugPrint('[OfflineCache] stories catalog failed: $error');
      }
      done += 1;

      if (wordPages == 0 && scenesStored == 0 && storiesStored == 0) {
        throw const OfflineCacheException('无法连接服务器，缓存未更新（请联网后重试）');
      }

      final manifest = OfflineCacheManifest(
        cachedAt: DateTime.now(),
        baseUrl: baseUrl,
        wordPages: wordPages,
        words: words,
        scenes: scenesStored,
        stories: storiesStored,
      );
      await _saveManifest(root, manifest);
      onProgress?.call(OfflineCacheProgress(
        done: done,
        total: total,
        step: '完成',
      ));
      return manifest;
    } finally {
      _isCachingAll = false;
    }
  }

  /// Non-throwing helper used only to estimate the progress budget before the
  /// scene details are re-fetched; a failure simply returns no pre-count.
  List<Map<String, dynamic>> readScenesCatalogSyncSafe(Directory root) {
    try {
      final raw = _readJson(_scenesCatalogFile(root));
      if (raw is! Map) return const [];
      final scenes = raw['scenes'];
      if (scenes is! List) return const [];
      return scenes
          .whereType<Map>()
          .map((m) => Map<String, dynamic>.from(m))
          .toList(growable: false);
    } catch (error) {
      debugPrint('[OfflineCache] scene pre-count failed: $error');
      return const [];
    }
  }
}

/// Thrown by [OfflineContentCache.cacheAll] when a full cache run cannot
/// reach the server at all (nothing was fetched or stored).
class OfflineCacheException implements Exception {
  const OfflineCacheException(this.message);
  final String message;

  @override
  String toString() => message;
}
