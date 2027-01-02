import 'dart:convert';
import 'package:http/http.dart' as http;

/// One illustrated page of a picture book: English text, Chinese gloss and
/// the page image.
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
      coverImage:
          json['cover'] as String? ?? json['coverImage'] as String? ?? '',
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

/// Compact row model for the library list.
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

/// Parity type with the io build (never thrown on web).
class StoryCatalogOfflineException implements Exception {
  const StoryCatalogOfflineException({
    required this.summaries,
    required this.note,
  });

  final List<StorySummaryData> summaries;
  final String note;

  @override
  String toString() => note;
}

/// Web implementation of [StoryLibraryService]: reads directly from the cloud
/// without `dart:io` filesystem caching.
class StoryLibraryService {
  StoryLibraryService({
    http.Client? httpClient,
    Future<dynamic> Function()? storageDirResolver,
  }) : _client = httpClient ?? http.Client();

  final http.Client _client;

  Uri _uri(String baseUrl, String path) {
    final cleanBase = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return Uri.parse('$cleanBase$path');
  }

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
    final res = await _client
        .get(_uri(baseUrl, '/api/resources/stories?$queryPart'))
        .timeout(const Duration(seconds: 10));
    if (res.statusCode != 200) {
      throw Exception('cloud list failed: HTTP ${res.statusCode}');
    }
    final map = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    final items = map['items'] as List<dynamic>? ?? const [];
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
        isSynced: false,
      );
    }).toList(growable: false);
  }

  Future<StoryData> fetchStory(String baseUrl, String storyId) async {
    final res = await _client
        .get(_uri(baseUrl, '/api/resources/stories/$storyId'))
        .timeout(const Duration(seconds: 10));
    if (res.statusCode != 200) {
      throw Exception('story fetch failed: HTTP ${res.statusCode}');
    }
    final map = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    return StoryData.fromJson(
      map['story'] as Map<String, dynamic>? ?? const {},
    );
  }

  Future<StoryData> syncStory(
    String baseUrl,
    String storyId, {
    void Function(int done, int total)? onProgress,
  }) async {
    final story = await fetchStory(baseUrl, storyId);
    onProgress?.call(story.pages.length, story.pages.length);
    return story;
  }

  Future<List<String>> listSyncedIds() async => const [];

  Future<String> localStoryDirPath(String storyId) async => '';

  Future<StoryData?> loadSyncedStory(String storyId) async => null;

  Future<void> deleteSyncedStory(String storyId) async {}
}
