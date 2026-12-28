import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/config/app_release_target.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/theme/theme_controller.dart';
import 'package:lingua_pulse/main.dart';
import 'package:provider/provider.dart';

/// Pumps the real [MainShell] at a typical phone size (390x844 logical px,
/// override with [logicalSize]) with a fresh, un-initialised [AppState]
/// (sample lessons + default progress) so no plugin or network calls are
/// required.
Future<void> pumpPhoneShell(
  WidgetTester tester, {
  Size logicalSize = const Size(390, 844),
}) async {
  tester.view.physicalSize = Size(logicalSize.width * 3, logicalSize.height * 3);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AppState()),
        ChangeNotifierProvider(create: (_) => ThemeController()),
      ],
      child: MaterialApp(
        home: MainShell(
          profile: ReleaseProfile.of(AppReleaseTarget.androidMobile),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

AppState appStateOf(WidgetTester tester) =>
    tester.element(find.byType(MainShell)).read<AppState>();

/// Taps a bottom [NavigationBar] destination by its visible label.
Future<void> tapNavLabel(WidgetTester tester, String label) async {
  await tester.tap(
    find.descendant(
      of: find.byType(NavigationBar),
      matching: find.text(label),
    ),
  );
  await tester.pumpAndSettle();
}

/// Scrolls the home list all the way down so the lesson cards are on stage.
Future<void> scrollToLessonList(WidgetTester tester) async {
  await tester.drag(find.byType(CustomScrollView), const Offset(0, -8000));
  await tester.pumpAndSettle();
}

/// Brings a difficulty chip into the vertical viewport. The chips live in a
/// horizontal ListView, so `ensureVisible` alone only scrolls sideways.
Future<void> revealFilterChip(WidgetTester tester, String label) async {
  final chip = find.text(label).first;
  await tester.drag(find.byType(CustomScrollView), const Offset(0, 8000));
  await tester.pumpAndSettle();
  await tester.scrollUntilVisible(
    chip,
    250,
    scrollable: find.byType(Scrollable).first,
  );
  await tester.pumpAndSettle();
  expect(chip.hitTestable(), findsOneWidget);
}

/// Counts lesson cards that are currently built and on stage. Lesson cards are
/// identified by their semantic label (which embeds the sentence text), so the
/// continue-learning card that also shows a sentence is not counted.
int countLessonCardsOnStage(WidgetTester tester) {
  final lessons = appStateOf(tester).lessons;
  return lessons.where((lesson) {
    return find
        .byWidgetPredicate((w) =>
            w is Semantics && (w.properties.label ?? '').contains(lesson.text))
        .evaluate()
        .isNotEmpty;
  }).length;
}
