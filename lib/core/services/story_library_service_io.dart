import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';

/// One illustrated page of a picture book: English text, Chinese gloss and
/// the page image. [image] is a local file name for synced books, or a
/// server path such as `/assets/stories/sw_0001/01.webp` for cloud books.
class StoryPageData {
  const StoryPageData({
    required this.text,
    required this.translation,
    required this.image,
  });

  final String text;
  final String translation;
  final String image;

  factory StoryPageData.fromJson(Map<String, dynamic> json) {
    return StoryPageData(
      text: json['text'] as String? ?? '',
      translation: json['translation'] as String? ?? '',
      image: json['image'] as String? ?? '',
    );
  }

  Map<String, dynamic> toJson() =>
      {'text': text, 'translation': translation, 'image': image};
}

/// Licensing information kept with every book (CC-BY 4.0 for StoryWeaver).
class StoryAttribution {
  const StoryAttribution({
    this.author = '',
    this.illustrator = '',
    this.translator = '',
    this.license = '',
    this.url = '',
  });

  final String author;
  final String illustrator;
  final String translator;
  final String license;
  final String url;

  factory StoryAttribution.fromJson(Map<String, dynamic> json) {
    return StoryAttribution(
      author: json['author'] as String? ?? '',
      illustrator: json['illustrator'] as String? ?? '',
      translator: json['translator'] as String? ?? '',
      license: json['license'] as String? ?? '',
      url: json['url'] as String? ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
        'author': author,
        'illustrator': illustrator,
        'translator': translator,
        'license': license,
        'url': url,
      };
}

/// A full picture book (list payload + reader payload share this shape).
class StoryData {
  const StoryData({
    required this.id,
    required this.title,
    required this.titleZh,
    required this.level,
    required this.topic,
    required this.summary,
    required this.coverImage,
    required this.attribution,
    required this.pages,
  });

  final String id;
  final String title;
  final String titleZh;
  final String level;
  final String topic;
  final String summary;
  final String coverImage;
  final StoryAttribution attribution;
  final List<StoryPageData> pages;

  bool get isTranslated => titleZh.isNotEmpty;

  factory StoryData.fromJson(Map<String, dynamic> json) {
    final sentences = json['sentences'] as List<dynamic>? ?? const [];
    return StoryData(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      titleZh: json['titleZh'] as String? ?? '',
      level: json['level'] as String? ?? 'A2',
      topic: json['topic'] as String? ?? 'General',
      summary: json['summary'] as String? ?? '',
      coverImage: json['cover'] as String? ??
          json['coverImage'] as String? ??
          '',
      attribution: StoryAttribution.fromJson(
        json['attribution'] as Map<String, dynamic>? ?? const {},
      ),
      pages: sentences
          .whereType<Map<String, dynamic>>()
          .map(StoryPageData.fromJson)
          .toList(growable: false),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'titleZh': titleZh,
        'level': level,
        'topic': topic,
        'summary': summary,
        'cover': coverImage,
        'attribution': attribution.toJson(),
        'sentences': pages.map((page) => page.toJson()).toList(),
      };
}

/// Compact row model for the library list: cloud metadata plus the local
/// sync state so cards can render their 同步 / 已同步 badge instantly.
class StorySummaryData {
  const StorySummaryData({
    required this.id,
    required this.title,
    required this.titleZh,
    required this.level,
    required this.topic,
    required this.pageCount,
    required this.coverUrl,
    required this.isSynced,
  });

  final String id;
  final String title;
  final String titleZh;
  final String level;
  final String topic;
  final int pageCount;
  final String coverUrl;
  final bool isSynced;
}

/// Client for the cloud picture-book library (`/api/resources/stories`)
/// with click-to-sync: every book can be downloaded once into the app
/// documents folder and read fully offline afterwards.
class StoryLibraryService {
  StoryLibraryService({
    http.Client? httpClient,
    Future<Directory> Function()? storageDirResolver,
  })  : _client = httpClient ?? http.Client(),
        _resolveStorageDir =
            storageDirResolver ?? _defaultStorageDirResolver;

  final http.Client _client;
  final Future<Directory> Function() _resolveStorageDir;

  static Future<Directory> _defaultStorageDirResolver() async {
    final docs = await getApplicationDocumentsDirectory();
    return Directory('${docs.path}${Platform.pathSeparator}lingua_stories');
  }

  Uri _uri(String baseUrl, String path) {
    final cleanBase = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return Uri.parse('$cleanBase$path');
  }

  Directory _storyDir(Directory root, String storyId) =>
      Directory('${root.path}${Platform.pathSeparator}$storyId');

  File _manifestFile(Directory storyDir) => File(
      '${storyDir.path}${Platform.pathSeparator}story.json');

  /// Fetches the library list (all books in one call; the cloud manifest is
  /// small because list payloads strip page contents).
  Future<List<StorySummaryData>> fetchSummaries(
    String baseUrl, {
    String level = '',
    String query = '',
  }) async {
    final params = <String, String>{'limit': '500'};
    if (level.isNotEmpty) params['level'] = level;
    if (query.isNotEmpty) params['q'] = query;
    final queryPart = params.entries
        .map((e) => '${e.key}=${Uri.encodeQueryComponent(e.value)}')
        .join('&');
    try {
      final res = await _client
          .get(_uri(baseUrl, '/api/resources/stories?$queryPart'))
          .timeout(const Duration(seconds: 10));
      if (res.statusCode != 200) {
        throw HttpException('cloud list failed: HTTP ${res.statusCode}');
      }
      final map = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
      final items = map['items'] as List<dynamic>? ?? const [];
      final syncedIds = await listSyncedIds();
      return items.whereType<Map<String, dynamic>>().map((item) {
        final id = item['id'] as String? ?? '';
        return StorySummaryData(
          id: id,
          title: item['title'] as String? ?? '',
          titleZh: item['titleZh'] as String? ?? '',
          level: item['level'] as String? ?? 'A2',
          topic: item['topic'] as String? ?? 'General',
          pageCount: item['pageCount'] as int? ?? 0,
          coverUrl: item['coverImage'] as String? ?? '',
          isSynced: syncedIds.contains(id),
        );
      }).toList(growable: false);
    } on SocketException catch (error) {
      throw HttpException('无法连接云端（${error.message}），请检查服务器地址');
    }
  }

  /// Fetches the full book (pages + text + translations) from the cloud.
  Future<StoryData> fetchStory(String baseUrl, String storyId) async {
    try {
      final res = await _client
          .get(_uri(baseUrl, '/api/resources/stories/$storyId'))
          .timeout(const Duration(seconds: 10));
      if (res.statusCode != 200) {
        throw HttpException('story fetch failed: HTTP ${res.statusCode}');
      }
      final map = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
      return StoryData.fromJson(
        map['story'] as Map<String, dynamic>? ?? const {},
      );
    } on SocketException catch (error) {
      throw HttpException('无法连接云端（${error.message}）');
    }
  }

  /// Click-to-sync: downloads the story manifest and every page illustration
  /// into the app documents folder. Already-downloaded images are skipped so
  /// an interrupted sync resumes where it stopped.
  Future<StoryData> syncStory(
    String baseUrl,
    String storyId, {
    void Function(int done, int total)? onProgress,
  }) async {
    final story = await fetchStory(baseUrl, storyId);
    if (story.pages.isEmpty) {
      throw const HttpException('云端返回的绘本没有内容页');
    }
    final root = await _resolveStorageDir();
    final storyDir = _storyDir(root, storyId);
    await storyDir.create(recursive: true);

    final total = story.pages.length + (story.coverImage.isEmpty ? 0 : 1);
    var done = 0;
    onProgress?.call(done, total);

    if (story.coverImage.isNotEmpty) {
      await _downloadImage(
        baseUrl,
        story.coverImage,
        storyDir,
        'cover.webp',
      );
      done += 1;
      onProgress?.call(done, total);
    }
    for (var i = 0; i < story.pages.length; i++) {
      final serverPath = story.pages[i].image;
      final localName = serverPath.split('/').last;
      await _downloadImage(baseUrl, serverPath, storyDir, localName);
      done += 1;
      onProgress?.call(done, total);
    }

    // Rewrite the manifest with local file references for offline reading.
    final localPages = story.pages.map((page) {
      final localName = page.image.split('/').last;
      return StoryPageData(
        text: page.text,
        translation: page.translation,
        image: localName,
      );
    }).toList(growable: false);
    final localStory = StoryData(
      id: story.id,
      title: story.title,
      titleZh: story.titleZh,
      level: story.level,
      topic: story.topic,
      summary: story.summary,
      coverImage: story.coverImage.isEmpty ? '' : 'cover.webp',
      attribution: story.attribution,
      pages: localPages,
    );
    await _manifestFile(storyDir).writeAsString(
      jsonEncode(localStory.toJson()),
      flush: true,
    );
    return localStory;
  }

  /// Downloads one image unless a non-empty copy already exists locally.
  Future<void> _downloadImage(
    String baseUrl,
    String serverPath,
    Directory storyDir,
    String localName,
  ) async {
    if (serverPath.isEmpty) return;
    final file = File('${storyDir.path}${Platform.pathSeparator}$localName');
    if (file.existsSync() && file.lengthSync() > 0) return;
    final res = await _client
        .get(_uri(baseUrl, serverPath))
        .timeout(const Duration(seconds: 20));
    if (res.statusCode != 200) {
      throw HttpException('图片下载失败 HTTP ${res.statusCode}: $serverPath');
    }
    await file.writeAsBytes(res.bodyBytes, flush: true);
  }

  /// IDs that already have a local offline copy.
  Future<List<String>> listSyncedIds() async {
    final root = await _resolveStorageDir();
    if (!root.existsSync()) return const [];
    final synced = <String>[];
    for (final entity in root.listSync()) {
      if (entity is! Directory) continue;
      if (!_manifestFile(entity).existsSync()) continue;
      synced.add(entity.path.split(Platform.pathSeparator).last);
    }
    synced.sort();
    return synced;
  }

  /// Absolute path of the local folder holding one story's offline copy.
  /// Empty string when the story has never been synced.
  Future<String> localStoryDirPath(String storyId) async {
    final root = await _resolveStorageDir();
    final storyDir = _storyDir(root, storyId);
    return storyDir.existsSync() ? storyDir.path : '';
  }

  /// Loads a synced book from disk, or null when it is not synced.
  Future<StoryData?> loadSyncedStory(String storyId) async {
    final root = await _resolveStorageDir();
    final manifest = _manifestFile(_storyDir(root, storyId));
    if (!manifest.existsSync()) return null;
    try {
      final map =
          jsonDecode(await manifest.readAsString()) as Map<String, dynamic>;
      return StoryData.fromJson(map);
    } on FormatException {
      throw FileSystemException('本地绘本清单损坏，请重新同步', manifest.path);
    }
  }

  /// Removes the offline copy of a book.
  Future<void> deleteSyncedStory(String storyId) async {
    final root = await _resolveStorageDir();
    final storyDir = _storyDir(root, storyId);
    if (storyDir.existsSync()) {
      await storyDir.delete(recursive: true);
    }
  }
}
