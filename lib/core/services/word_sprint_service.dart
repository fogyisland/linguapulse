import 'dart:convert';

import 'package:http/http.dart' as http;

/// One vocabulary entry returned by `/api/wordlists/all/entries`.
class WordSprintEntry {
  const WordSprintEntry({
    required this.word,
    this.phonetic = '',
    this.phoneticUk = '',
    this.phoneticUs = '',
    this.stages = const [],
    this.translations = const [],
    this.phrases = const [],
    this.examples = const [],
  });

  final String word;
  final String phonetic;
  final String phoneticUk;
  final String phoneticUs;
  final List<String> stages;
  final List<({String pos, String mean})> translations;
  final List<({String phrase, String mean})> phrases;
  final List<({String en, String zh})> examples;

  String get conciseMeaning {
    if (translations.isEmpty) return '暂无释义';
    return translations
        .take(2)
        .map((t) => t.pos.isNotEmpty ? '${t.pos} ${t.mean}' : t.mean)
        .join('；');
  }

  String get stageLabel {
    if (stages.contains('gre') && stages.contains('toefl')) return 'GRE · 托福';
    if (stages.contains('gre')) return 'GRE 核心';
    if (stages.contains('toefl')) return '托福核心';
    if (stages.contains('cet4') && stages.contains('cet6')) return '四级 · 六级';
    if (stages.contains('cet4')) return '大学四级';
    if (stages.contains('cet6')) return '大学六级';
    if (stages.contains('junior') && stages.contains('senior')) return '初中 · 高中';
    if (stages.contains('junior')) return '初中核心';
    if (stages.contains('senior')) return '高中核心';
    return '考纲词汇';
  }

  Map<String, dynamic> toJson() => {
        'word': word,
        'phonetic': phonetic,
        'phoneticUk': phoneticUk,
        'phoneticUs': phoneticUs,
        'stages': stages,
        'translations': [
          for (final t in translations) {'pos': t.pos, 'mean': t.mean},
        ],
        'phrases': [
          for (final p in phrases) {'phrase': p.phrase, 'mean': p.mean},
        ],
        'examples': [
          for (final e in examples) {'en': e.en, 'zh': e.zh},
        ],
      };

  factory WordSprintEntry.fromJson(Map<String, dynamic> json) {
    final rawTrans = json['translations'] as List<dynamic>? ?? const [];
    final rawPhrases = json['phrases'] as List<dynamic>? ?? const [];
    final rawExamples = json['examples'] as List<dynamic>? ?? const [];
    final rawStages = json['stages'] as List<dynamic>? ?? const [];
    return WordSprintEntry(
      word: json['word'] as String? ?? '',
      phonetic: json['phonetic'] as String? ?? '',
      phoneticUk: json['phoneticUk'] as String? ?? '',
      phoneticUs: json['phoneticUs'] as String? ?? '',
      stages: rawStages.map((e) => e.toString()).toList(growable: false),
      translations: rawTrans
          .whereType<Map>()
          .map((m) => (
                pos: m['pos']?.toString() ?? '',
                mean: m['mean']?.toString() ?? '',
              ))
          .where((t) => t.mean.isNotEmpty)
          .toList(growable: false),
      phrases: rawPhrases
          .whereType<Map>()
          .map((m) => (
                phrase: m['phrase']?.toString() ?? '',
                mean: m['mean']?.toString() ?? '',
              ))
          .where((p) => p.phrase.isNotEmpty)
          .toList(growable: false),
      examples: rawExamples
          .whereType<Map>()
          .map((m) => (
                en: m['en']?.toString() ?? '',
                zh: m['zh']?.toString() ?? '',
              ))
          .where((e) => e.en.isNotEmpty)
          .toList(growable: false),
    );
  }
}

class WordSprintPage {
  const WordSprintPage({
    required this.total,
    required this.page,
    required this.pageSize,
    required this.items,
  });

  final int total;
  final int page;
  final int pageSize;
  final List<WordSprintEntry> items;
}

class WordSprintContext {
  const WordSprintContext({
    this.entry,
    this.sentences = const [],
    this.articles = const [],
    this.relatedWords = const [],
  });

  final WordSprintEntry? entry;
  final List<({String text, String translation, String source})> sentences;
  final List<({String title, String difficulty, String excerptEn, String matchZh})>
      articles;
  final List<({String word, String mean})> relatedWords;
}

/// Fetches merged school/CET word-list pages and word context from the cloud.
class WordSprintService {
  WordSprintService({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  Future<WordSprintPage> fetchEntries(
    String baseUrl, {
    String stage = 'all',
    String query = '',
    int page = 1,
    int pageSize = 80,
  }) async {
    final trimmed = baseUrl.replaceAll(RegExp(r'/+$'), '');
    final uri = Uri.parse('$trimmed/api/wordlists/all/entries').replace(
      queryParameters: {
        'stage': stage,
        'page': '$page',
        'pageSize': '$pageSize',
        if (query.trim().isNotEmpty) 'q': query.trim(),
      },
    );
    final res = await _client.get(uri).timeout(const Duration(seconds: 12));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('词库请求失败 (${res.statusCode})');
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final rawItems = data['items'] as List<dynamic>? ?? const [];
    return WordSprintPage(
      total: (data['total'] as num?)?.toInt() ?? rawItems.length,
      page: (data['page'] as num?)?.toInt() ?? page,
      pageSize: (data['pageSize'] as num?)?.toInt() ?? pageSize,
      items: rawItems
          .whereType<Map>()
          .map((m) => WordSprintEntry.fromJson(Map<String, dynamic>.from(m)))
          .where((e) => e.word.isNotEmpty)
          .toList(growable: false),
    );
  }

  /// Batch lookup for the wordbook workspace: resolves dictionary entries for
  /// many words in one request (`POST /api/wordlists/lookup`, ≤200 words).
  Future<List<WordSprintEntry>> lookupWords(
    String baseUrl,
    List<String> words,
  ) async {
    if (words.isEmpty) return const [];
    final trimmed = baseUrl.replaceAll(RegExp(r'/+$'), '');
    final res = await _client
        .post(
          Uri.parse('$trimmed/api/wordlists/lookup'),
          headers: const {'Content-Type': 'application/json'},
          body: jsonEncode({'words': words.take(200).toList()}),
        )
        .timeout(const Duration(seconds: 12));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('词条查询失败 (${res.statusCode})');
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final rawItems = data['items'] as List<dynamic>? ?? const [];
    return rawItems
        .whereType<Map>()
        .map((m) => WordSprintEntry.fromJson(Map<String, dynamic>.from(m)))
        .toList(growable: false);
  }

  /// [stage] scopes the related words to the pool being studied; an empty
  /// value keeps the legacy "search every list" behaviour.
  Future<WordSprintContext> fetchContext(
    String baseUrl,
    String word, {
    String stage = '',
  }) async {
    final trimmed = baseUrl.replaceAll(RegExp(r'/+$'), '');
    final uri = Uri.parse('$trimmed/api/wordlists/context').replace(
      queryParameters: {
        'word': word,
        if (stage.trim().isNotEmpty) 'stage': stage.trim(),
      },
    );
    final res = await _client.get(uri).timeout(const Duration(seconds: 12));
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('词库详情请求失败 (${res.statusCode})');
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final rawEntry = data['entry'];
    final rawSents = data['sentences'] as List<dynamic>? ?? const [];
    final rawArts = data['articles'] as List<dynamic>? ?? const [];
    final rawRel = data['relatedWords'] as List<dynamic>? ?? const [];

    return WordSprintContext(
      entry: rawEntry is Map
          ? WordSprintEntry.fromJson(Map<String, dynamic>.from(rawEntry))
          : null,
      sentences: rawSents
          .whereType<Map>()
          .map((m) => (
                text: m['text']?.toString() ?? '',
                translation: m['translation']?.toString() ?? '',
                source: m['category']?.toString() ?? '课程',
              ))
          .where((s) => s.text.isNotEmpty)
          .toList(growable: false),
      articles: rawArts
          .whereType<Map>()
          .map((m) => (
                title: m['title']?.toString() ?? '',
                difficulty: m['difficulty']?.toString() ?? 'B1',
                excerptEn: m['excerptEn']?.toString() ?? '',
                matchZh: m['matchZh']?.toString() ?? '',
              ))
          .where((a) => a.excerptEn.isNotEmpty)
          .toList(growable: false),
      relatedWords: rawRel
          .whereType<Map>()
          .map((m) => (
                word: m['word']?.toString() ?? '',
                mean: m['mean']?.toString() ?? '',
              ))
          .where((r) => r.word.isNotEmpty)
          .toList(growable: false),
    );
  }
}
