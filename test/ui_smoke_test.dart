import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/utils/dictation_diff.dart';
import 'package:lingua_pulse/core/widgets/haptics.dart';
import 'package:lingua_pulse/core/widgets/score_ring.dart';

import 'ui_smoke_harness.dart';

void main() {
  group('DictationDiff LCS alignment', () {
    test('inserted words do not cascade into wrong marks on later words', () {
      final result = DictationDiff.compare(
        expectedSentence: 'I want to grab a cup of coffee',
        userInput: 'I really want to grab a big cup of coffee',
      );

      expect(result.matchedCount, 8);
      expect(result.extraCount, 2);
      expect(result.wrongCount, 0);
      expect(result.missingCount, 0);
      expect(result.accuracyPercent, closeTo(80.0, 0.1));
      expect(result.items.first.status, DiffWordStatus.matched);
      expect(result.items[1].status, DiffWordStatus.extra);
      expect(result.items[1].actual, 'really');
    });

    test('adjacent miss + extra merge into a single substitution chip', () {
      final result = DictationDiff.compare(
        expectedSentence: 'She sells seashells by the shore',
        userInput: 'she sale seashells by the sure',
      );

      expect(result.wrongCount, 2);
      expect(result.items[1].status, DiffWordStatus.wrong);
      expect(result.items[1].actual, 'sale');
      expect(result.items[1].expected, 'sells');
      expect(result.items.last.status, DiffWordStatus.wrong);
      expect(result.items.last.actual, 'sure');
    });

    test('empty input yields zero accuracy and only missing items', () {
      final result = DictationDiff.compare(
        expectedSentence: 'Good morning everyone',
        userInput: '',
      );

      expect(result.accuracyPercent, 0);
      expect(result.missingCount, 3);
      expect(result.matchedCount, 0);
    });
  });

  group('Shared widgets', () {
    testWidgets('ScoreRing renders number and sub label', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(body: ScoreRing(score: 86, size: 80, subLabel: '校准分')),
        ),
      );
      await tester.pump(const Duration(milliseconds: 800));

      expect(find.text('86'), findsOneWidget);
      expect(find.text('校准分'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    test('AppHaptics never throws on platforms without a haptic channel',
        () async {
      await expectLater(AppHaptics.success(), completes);
      await expectLater(AppHaptics.failure(), completes);
      await expectLater(AppHaptics.selection(), completes);
    });
  });

  group('Phone-size UI smoke', () {
    testWidgets('all six tabs render and dictation flow works at 390x844',
        (tester) async {
      await pumpPhoneShell(tester);

      // Tab 1: home shows hero + continue card + lesson list
      expect(find.text('学习路径'), findsWidgets);
      expect(find.textContaining('继续学习 · 第'), findsOneWidget);
      expect(find.text('1. 精听听写'), findsWidgets);

      // Navigate through every bottom-bar tab so each screen lays out. The
      // compact bar has six destinations; 口音评测 intentionally has none
      // and is covered by the home card / dictation CTA push route.
      await tapNavLabel(tester, '速记');
      await tester.pumpAndSettle();
      expect(find.text('初高中 5000+'), findsWidgets);

      await tapNavLabel(tester, '绘本');
      await tester.pumpAndSettle();
      expect(find.textContaining('本绘本'), findsWidgets);

      await tapNavLabel(tester, '场景');
      await tester.pumpAndSettle();
      expect(find.text('场景式英语对话'), findsWidgets);

      await tapNavLabel(tester, '听写');
      await tester.pumpAndSettle();
      expect(find.text('提交听写校验'), findsOneWidget);

      await tapNavLabel(tester, '我的');
      await tester.pumpAndSettle();
      expect(find.text('未登录'), findsOneWidget);
      expect(find.text('登录账号'), findsOneWidget);
      expect(find.text('端云协同路由策略'), findsNothing);

      // Back to dictation: empty submit is rejected without awarding XP.
      await tapNavLabel(tester, '听写');
      await tester.pumpAndSettle();
      final before = appStateOf(tester).progress.totalXp;
      await tester.tap(find.text('提交听写校验'));
      await tester.pumpAndSettle();
      expect(find.text('请先输入你听到的内容再提交校验'), findsOneWidget);
      expect(appStateOf(tester).progress.totalXp, before);

      // Typing a correct sentence and submitting awards XP and shows the ring.
      await tester.enterText(find.byType(TextField).first,
          'I want to grab a cup of coffee before the meeting starts.');
      await tester.pumpAndSettle();
      expect(find.textContaining('WPM'), findsOneWidget);
      await tester.tap(find.text('提交听写校验'));
      // The celebration overlay auto-dismisses at ~2.2s, then the result card
      // scrolls into view. advance step-by-step instead of pumpAndSettle,
      // because the celebration animates continuously until it closes.
      await tester.pump(const Duration(milliseconds: 300));
      await tester.pump(const Duration(milliseconds: 2000));
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pump(const Duration(milliseconds: 500));
      expect(appStateOf(tester).progress.totalXp, greaterThan(before));
      expect(find.text('听写准确率'), findsOneWidget);
      expect(find.text('100'), findsWidgets);

      expect(tester.takeException(), isNull);
    });

    testWidgets('difficulty filter and search narrow the lesson list',
        (tester) async {
      await pumpPhoneShell(tester);
      final total = appStateOf(tester).lessons.length;
      expect(total, greaterThan(0));
      expect(find.textContaining('继续学习 · 第'), findsOneWidget);

      await scrollToLessonList(tester);
      expect(countLessonCardsOnStage(tester), greaterThan(0));

      await revealFilterChip(tester, 'C1');
      await tester.tap(find.text('C1').first);
      await tester.pumpAndSettle();
      final c1Count =
          appStateOf(tester).lessons.where((l) => l.difficulty == 'C1').length;
      expect(c1Count, greaterThan(0));
      await scrollToLessonList(tester);
      expect(countLessonCardsOnStage(tester), c1Count);

      await revealFilterChip(tester, '全部');
      await tester.tap(find.text('全部').first);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField).first, 'quarterly');
      await tester.pumpAndSettle();
      final matches = appStateOf(tester)
          .lessons
          .where((l) => l.text.toLowerCase().contains('quarterly'))
          .length;
      expect(matches, greaterThan(0));
      await scrollToLessonList(tester);
      expect(countLessonCardsOnStage(tester), matches);
      expect(tester.takeException(), isNull);
    });
  });
}
