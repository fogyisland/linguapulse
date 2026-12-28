import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';

import 'ui_smoke_harness.dart';

void main() {
  group('Home information architecture', () {
    testWidgets('sections are grouped into today plan, path and insights',
        (tester) async {
      await pumpPhoneShell(tester);

      // Above the fold the feed leads with today's plan, not statistics.
      expect(find.text('今日计划'), findsOneWidget);
      expect(find.textContaining('继续学习 · 第'), findsOneWidget);

      // The path section exposes its progress summary and custom entry point.
      await tester.scrollUntilVisible(
        find.text('自定义句'),
        250,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      expect(find.text('学习路径'), findsWidgets);
      expect(find.textContaining('输入 → 输出闭环 · 已掌握'), findsOneWidget);

      // Detailed reports stay collapsed behind "展开全部" by default.
      await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
      await tester.pumpAndSettle();
      expect(find.text('学习洞察'), findsOneWidget);
      expect(find.text('本周学习报告'), findsNothing);
      expect(find.text('记忆强度'), findsNothing);
      expect(find.text('30 天活动图'), findsNothing);
      expect(find.text('展开全部'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('insights expand and collapse the detailed reports',
        (tester) async {
      await pumpPhoneShell(tester);

      await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
      await tester.pumpAndSettle();
      expect(find.text('本周学习报告'), findsNothing);

      await tester.tap(find.byKey(const ValueKey('insights-toggle')));
      await tester.pumpAndSettle();

      expect(find.text('本周学习报告'), findsOneWidget);
      expect(find.text('记忆强度'), findsOneWidget);
      expect(find.text('成就'), findsOneWidget);
      expect(find.text('30 天活动图'), findsOneWidget);
      expect(find.text('收起全部'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('insights-toggle')));
      await tester.pumpAndSettle();
      expect(find.text('本周学习报告'), findsNothing);
      expect(find.text('展开全部'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('empty filter result offers a one-tap reset', (tester) async {
      await pumpPhoneShell(tester);

      await tester.enterText(
        find.byType(TextField).first,
        'no-such-sentence-xyz',
      );
      await tester.pumpAndSettle();

      await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
      await tester.pumpAndSettle();

      expect(find.text('没有匹配的句子'), findsOneWidget);
      expect(find.text('清除筛选条件'), findsOneWidget);

      await tester.tap(find.text('清除筛选条件'));
      await tester.pumpAndSettle();
      expect(find.text('没有匹配的句子'), findsNothing);
      expect(tester.takeException(), isNull);
    });

    testWidgets('bottom of the feed ends with the insights strip and footer',
        (tester) async {
      await pumpPhoneShell(tester);

      await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
      await tester.pumpAndSettle();

      // The end-of-list marker and the collapsed insights strip are the last
      // content on screen: the path is no longer buried below the stats.
      expect(find.text('已显示全部 8 句'), findsOneWidget);
      expect(find.text('学习洞察'), findsOneWidget);
      expect(find.text('本周 XP'), findsOneWidget);
      expect(find.text('达标天数'), findsOneWidget);
      expect(find.text('已掌握句子'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('layout holds without overflow on a 320x640 screen',
        (tester) async {
      await pumpPhoneShell(tester, logicalSize: const Size(320, 640));
      expect(tester.takeException(), isNull);

      await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);

      await tester.tap(find.byKey(const ValueKey('insights-toggle')));
      await tester.pumpAndSettle();
      expect(find.text('本周学习报告'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    });
  });
}
