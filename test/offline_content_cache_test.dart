import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/models/review_card.dart';
import 'package:lingua_pulse/core/services/offline_content_cache.dart';
import 'package:lingua_pulse/core/services/word_sprint_ordering.dart';
import 'package:lingua_pulse/core/services/word_sprint_service.dart';
import 'package:lingua_pulse/features/scenes/scene_models.dart';

/// Builds a fake cloud: word-list pages, scenes catalog + one script and the
/// picture-book catalog, all served from in-memory payloads.
http.Client _fakeCloud() {
  Future<http.Response> json(Map<String, dynamic> payload) async =>
      // Response(String) encodes latin-1 and throws on non-ASCII payloads;
      // the cloud always serves UTF-8, so mirror that here.
      http.Response.bytes(
        utf8.encode(jsonEncode(payload)),
        200,
        headers: {'content-type': 'application/json; charset=utf-8'},
      );

  return MockClient((request) async {
    final path = request.url.path;
    if (path.endsWith('/api/wordlists/all/entries')) {
      final stage = request.url.queryParameters['stage'] ?? 'all';
      final page = request.url.queryParameters['page'] ?? '1';
      return json({
        'total': 3,
        'page': int.parse(page),
        'pageSize': 80,
        'items': [
          for (var i = 0; i < 3; i++)
            {
              'word': '${stage}_p${page}_w$i',
              'phonetic': '/fəˈnetɪk/',
              'phoneticUk': '/fəˈnetɪk/',
              'phoneticUs': '/fəˈnetɪk/',
              'stages': ['junior'],
              'translations': [
                {'pos': 'n.', 'mean': '含义$i'},
              ],
              'phrases': [
                {'phrase': 'a phrase', 'mean': '一个短语'},
              ],
              'examples': [
                {'en': 'This is an example.', 'zh': '这是一个例子。'},
              ],
            },
        ],
      });
    }
    if (path.endsWith('/api/scenes')) {
      return json({
        'scenes': [
          {
            'id': 'sc1',
            'level': 'B1',
            'category': 'office',
            'title': 'Standup',
            'titleZh': '晨会',
            'minutes': 5,
            'turnCount': 3,
          },
        ],
      });
    }
    if (path.endsWith('/api/scenes/sc1')) {
      return json({'scene': _sceneDetailJson()});
    }
    if (path.endsWith('/api/resources/stories')) {
      return json({
        'items': [
          {
            'id': 'sw_0001',
            'title': 'A Day Out',
            'titleZh': '外出的一天',
            'level': 'A2',
            'topic': 'General',
            'pageCount': 2,
            'coverImage': '/assets/stories/sw_0001/cover.webp',
          },
        ],
      });
    }
    return http.Response('not found', 404);
  });
}

Map<String, dynamic> _sceneDetailJson() => {
      'id': 'sc1',
      'level': 'B1',
      'category': 'office',
      'title': 'Standup',
      'titleZh': '晨会',
      'minutes': 5,
      'intro': {'en': 'Good morning!', 'zh': '早上好！'},
      'roles': {
        'system': {'name': 'Lead', 'nameZh': '主管'},
        'user': {'name': 'You', 'nameZh': '你'},
      },
      'tips': ['Speak slowly.'],
      'keyPhrases': [
        {'en': 'on track', 'zh': '按计划进行'},
      ],
      'turns': [
        {
          'system': {'en': 'How is the task going?', 'zh': '任务进展如何？'},
          'choices': [
            {
              'en': 'On track, done by Friday.',
              'zh': '按计划进行，周五完成。',
              'quality': 'best',
              'feedback': 'Perfect answer.',
            },
            {
              'en': 'I think it is fine.',
              'zh': '我觉得还行。',
              'quality': 'ok',
              'feedback': 'Too vague.',
            },
            {
              'en': 'Not sure.',
              'zh': '不确定。',
              'quality': 'weak',
              'feedback': 'Avoid this.',
            },
          ],
          'speechTip': 'Stress "Friday".',
        },
      ],
      'completion': {'en': 'Great standup!', 'zh': '很棒的晨会！'},
    };

void main() {
  late Directory tempDir;
  late OfflineContentCache cache;

  setUp(() async {
    tempDir = await Directory.systemTemp.createTemp('offline_cache_test');
    cache = OfflineContentCache(
      client: _fakeCloud(),
      directoryResolver: () async => tempDir,
    );
  });

  tearDown(() async {
    if (await tempDir.exists()) {
      await tempDir.delete(recursive: true);
    }
  });

  group('OfflineContentCache.cacheAll', () {
    test('stores word pages, scenes, scene scripts and story catalog',
        () async {
      final manifest = await cache.cacheAll(baseUrl: 'https://cloud.test');

      // 6 stages × 2 pages × 3 words per fake page.
      expect(manifest.wordPages, 12);
      expect(manifest.words, 36);
      expect(manifest.scenes, 1);
      expect(manifest.stories, 1);
      expect(manifest.cachedAt, isNotNull);
      expect(manifest.baseUrl, 'https://cloud.test');

      final page = await cache.readWordPage(stage: 'all', query: '', page: 1);
      expect(page, isNotNull);
      expect(page!.items.length, 3);
      expect(page.items.first.word, 'all_p1_w0');
      expect(page.items.first.examples.first.en, 'This is an example.');

      final searchPage = await cache.readWordPage(
        stage: 'all',
        query: 'abc',
        page: 1,
      );
      expect(searchPage, isNull, reason: 'cacheAll only caches empty-query pages');

      final catalog = await cache.readScenesCatalog();
      expect(catalog, isNotNull);
      expect(catalog!.single.id, 'sc1');

      final detail = await cache.readSceneDetail('sc1');
      expect(detail, isNotNull);
      expect(detail!.turns.length, 1);
      expect(detail.turns.single.choices.first.quality, 'best');

      final stories = await cache.readStoriesCatalog();
      expect(stories, isNotNull);
      expect(stories!.single['id'], 'sw_0001');
    });

    test('reentrant cacheAll is rejected while a run is in flight', () async {
      // A hung client keeps the first run busy; the second call must fail.
      final hungClient = MockClient((request) async {
        await Future<void>.delayed(const Duration(seconds: 1));
        return http.Response('{}', 200);
      });
      final slowCache = OfflineContentCache(
        client: hungClient,
        directoryResolver: () async => tempDir,
      );
      final first = slowCache.cacheAll(baseUrl: 'https://cloud.test');
      await Future<void>.delayed(const Duration(milliseconds: 50));
      await expectLater(
        slowCache.cacheAll(baseUrl: 'https://cloud.test'),
        throwsStateError,
      );
      await first.catchError((Object _) => const OfflineCacheManifest());
    });
  });

  group('offline fallback reads', () {
    test('word context round-trips through the cache', () async {
      const context = WordSprintContext(
        entry: WordSprintEntry(word: 'delta'),
        sentences: [
          (text: 'Delta rises.', translation: '德尔塔上升。', source: '课程'),
        ],
        articles: [
          (
            title: 'News',
            difficulty: 'B1',
            excerptEn: 'Delta is on the rise.',
            matchZh: '德尔塔正在上升',
          ),
        ],
        relatedWords: [(word: 'gamma', mean: '伽马')],
      );
      await cache.writeWordContext('Delta', context);
      final read = await cache.readWordContext('delta');
      expect(read, isNotNull);
      expect(read!.entry?.word, 'delta');
      expect(read.sentences.single.text, 'Delta rises.');
      expect(read.articles.single.excerptEn, 'Delta is on the rise.');
      expect(read.relatedWords.single.word, 'gamma');
      expect(await cache.readWordContext('missing'), isNull);
    });

    test('scene detail survives a toJson/fromJson round-trip', () async {
      final detail = SceneDetail.fromJson(_sceneDetailJson());
      final rebuilt =
          SceneDetail.fromJson(Map<String, dynamic>.from(detail.toJson()));
      expect(rebuilt.toJson(), detail.toJson());
    });

    test('word entry survives a toJson/fromJson round-trip', () {
      const entry = WordSprintEntry(
        word: 'swift',
        phonetic: '/swɪft/',
        phoneticUk: '/swɪft/',
        phoneticUs: '/swɪft/',
        stages: ['cet4'],
        translations: [(pos: 'adj.', mean: '迅速的')],
        phrases: [(phrase: 'swift action', mean: '迅速行动')],
        examples: [(en: 'A swift reply.', zh: '迅速的回复。')],
      );
      final rebuilt = WordSprintEntry.fromJson(
        Map<String, dynamic>.from(entry.toJson()),
      );
      expect(rebuilt.toJson(), entry.toJson());
      expect(rebuilt.stageLabel, '大学四级');
    });
  });

  group('smartOrderWordSprintItems stays compatible', () {
    test('cached entries can be re-ordered with the portal algorithm',
        () async {
      await cache.cacheAll(baseUrl: 'https://cloud.test');
      final page = await cache.readWordPage(stage: 'all', query: '', page: 1);
      expect(page, isNotNull);
      final ordered = smartOrderWordSprintItems(
        page!.items,
        cardLookup: (String key) {
          if (key == 'vocab:all_p1_w0') {
            return ReviewCard(
              sentenceId: key,
              itemType: ReviewItemType.vocab,
              repetitions: 2,
              lapses: 3,
              dueDate: '2027-01-01',
              lastReviewedAt: '2026-12-31',
            );
          }
          return null;
        },
      );
      expect(ordered.length, page.items.length);
      expect(
        ordered.map((e) => e.word).toSet(),
        page.items.map((e) => e.word).toSet(),
      );
    });
  });
}
