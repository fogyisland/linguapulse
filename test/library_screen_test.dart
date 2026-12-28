import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/services/story_library_service.dart';
import 'package:lingua_pulse/features/library/library_screen.dart';
import 'package:provider/provider.dart';

/// In-memory fake: no HTTP, no path_provider, no filesystem writes.
class FakeStoryLibraryService extends StoryLibraryService {
  FakeStoryLibraryService()
      : super(storageDirResolver: _tempRoot);

  static Future<Directory> _tempRoot() async =>
      Directory.systemTemp.createTemp('library_test');

  List<StorySummaryData> summaries = const [];
  List<StoryData> stories = const [];
  int syncCallCount = 0;
  int deleteCallCount = 0;

  @override
  Future<List<StorySummaryData>> fetchSummaries(
    String baseUrl, {
    String level = '',
    String query = '',
  }) async {
    return summaries
        .where((item) => level.isEmpty || item.level == level)
        .toList(growable: false);
  }

  @override
  Future<StoryData> fetchStory(String baseUrl, String storyId) async {
    return stories.firstWhere(
      (story) => story.id == storyId,
      orElse: () => throw StateError('unknown story $storyId'),
    );
  }

  @override
  Future<StoryData> syncStory(
    String baseUrl,
    String storyId, {
    void Function(int done, int total)? onProgress,
  }) async {
    syncCallCount += 1;
    return fetchStory(baseUrl, storyId);
  }

  @override
  Future<List<String>> listSyncedIds() async => const [];

  @override
  Future<StoryData?> loadSyncedStory(String storyId) async => null;

  @override
  Future<String> localStoryDirPath(String storyId) async => '';

  @override
  Future<void> deleteSyncedStory(String storyId) async {
    deleteCallCount += 1;
  }
}

StoryData _sampleStory() {
  return const StoryData(
    id: 'sw_0001',
    title: 'Smile Please!',
    titleZh: '微笑吧！',
    level: 'A2',
    topic: 'Animals',
    summary: 'Smile Please! · 微笑吧！',
    coverImage: '/assets/stories/sw_0001/cover.webp',
    attribution: StoryAttribution(
      author: 'Sanjiv Jaiswal',
      illustrator: 'Ajit Narayan',
      license: 'CC-BY 4.0',
    ),
    pages: [
      StoryPageData(
        text: 'A fawn was racing in the forest.',
        translation: '一只小鹿在森林里奔跑。',
        image: '/assets/stories/sw_0001/01.webp',
      ),
      StoryPageData(
        text: 'He was ahead of the rabbit.',
        translation: '他跑在小兔子前面。',
        image: '/assets/stories/sw_0001/02.webp',
      ),
    ],
  );
}

StorySummaryData _sampleSummary() {
  return const StorySummaryData(
    id: 'sw_0001',
    title: 'Smile Please!',
    titleZh: '微笑吧！',
    level: 'A2',
    topic: 'Animals',
    pageCount: 2,
    coverUrl: '/assets/stories/sw_0001/cover.webp',
    isSynced: false,
  );
}

Widget _host(FakeStoryLibraryService service, {AppState? appState}) {
  return ChangeNotifierProvider<AppState>.value(
    value: appState ?? AppState(),
    child: MaterialApp(
      home: Scaffold(
        body: LibraryScreen(libraryService: service),
      ),
    ),
  );
}

void main() {
  testWidgets('library renders the cloud catalogue with level badge',
      (tester) async {
    final service = FakeStoryLibraryService()
      ..summaries = [_sampleSummary()];
    await tester.pumpWidget(_host(service));
    await tester.pumpAndSettle();

    expect(find.text('Smile Please!'), findsOneWidget);
    expect(find.text('微笑吧！'), findsOneWidget);
    expect(find.textContaining('Animals · 2 页'), findsOneWidget);
    expect(find.byTooltip('同步到手机（离线可读）'), findsOneWidget);
  });

  testWidgets('tap sync button downloads the book and flips the badge',
      (tester) async {
    final service = FakeStoryLibraryService()
      ..summaries = [_sampleSummary()]
      ..stories = [_sampleStory()];
    await tester.pumpWidget(_host(service));
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('同步到手机（离线可读）'));
    await tester.pumpAndSettle();

    expect(service.syncCallCount, 1);
    expect(find.text('《Smile Please!》已同步，可离线阅读'), findsOneWidget);
    expect(find.byTooltip('同步到手机（离线可读）'), findsNothing);
    expect(find.byIcon(Icons.offline_pin), findsOneWidget);
  });

  testWidgets('opening a book shows pages and the pager advances',
      (tester) async {
    final service = FakeStoryLibraryService()
      ..summaries = [_sampleSummary()]
      ..stories = [_sampleStory()];
    await tester.pumpWidget(_host(service));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Smile Please!'));
    await tester.pumpAndSettle();

    expect(find.text('A fawn was racing in the forest.'), findsOneWidget);
    expect(find.text('一只小鹿在森林里奔跑。'), findsOneWidget);
    expect(find.text('1 / 2'), findsOneWidget);
    expect(find.text('文：Sanjiv Jaiswal · 图：Ajit Narayan · CC-BY 4.0 · StoryWeaver'),
        findsOneWidget);

    await tester.tap(find.byIcon(Icons.chevron_right));
    await tester.pumpAndSettle();

    expect(find.text('He was ahead of the rabbit.'), findsOneWidget);
    expect(find.text('2 / 2'), findsOneWidget);
  });

  testWidgets('level chips filter the catalogue', (tester) async {
    final service = FakeStoryLibraryService()
      ..summaries = [
        _sampleSummary(),
        const StorySummaryData(
          id: 'sw_0002',
          title: 'Fat King, Thin Dog',
          titleZh: '胖国王和瘦狗',
          level: 'B1',
          topic: 'Health',
          pageCount: 12,
          coverUrl: '',
          isSynced: false,
        ),
      ];
    await tester.pumpWidget(_host(service));
    await tester.pumpAndSettle();

    expect(find.text('Fat King, Thin Dog'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, 'B1'));
    await tester.pumpAndSettle();

    expect(find.text('Smile Please!'), findsNothing);
    expect(find.text('Fat King, Thin Dog'), findsOneWidget);
  });

  testWidgets('the translation checkbox toggles the Chinese gloss',
      (tester) async {
    final service = FakeStoryLibraryService()
      ..summaries = [_sampleSummary()]
      ..stories = [_sampleStory()];
    await tester.pumpWidget(_host(service));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Smile Please!'));
    await tester.pumpAndSettle();

    // Default: Chinese translation is visible.
    expect(find.text('一只小鹿在森林里奔跑。'), findsOneWidget);
    expect(find.byType(Checkbox), findsOneWidget);

    // Uncheck -> translation hidden, English stays.
    await tester.tap(find.byType(Checkbox));
    await tester.pumpAndSettle();
    expect(find.text('一只小鹿在森林里奔跑。'), findsNothing);
    expect(find.text('A fawn was racing in the forest.'), findsOneWidget);

    // Check again -> translation returns.
    await tester.tap(find.byType(Checkbox));
    await tester.pumpAndSettle();
    expect(find.text('一只小鹿在森林里奔跑。'), findsOneWidget);
  });

  testWidgets('reader loads with the configured Edge-TTS engine handle',
      (tester) async {
    final service = FakeStoryLibraryService()
      ..summaries = [_sampleSummary()]
      ..stories = [_sampleStory()];
    final appState = AppState();
    await tester.pumpWidget(_host(service, appState: appState));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Smile Please!'));
    await tester.pumpAndSettle();

    // The reader exposes a speak action wired to the app's TTS config.
    expect(find.byTooltip('朗读本页'), findsOneWidget);
    expect(appState.edgeTtsConfig.enabled, isFalse);
  });
}
