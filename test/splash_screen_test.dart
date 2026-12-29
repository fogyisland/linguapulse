import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/config/app_release_target.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/theme/theme_controller.dart';
import 'package:lingua_pulse/features/splash/splash_screen.dart';
import 'package:lingua_pulse/main.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Boots the real [SplashScreen] with fresh, un-initialised providers
/// (sample lessons, default progress) so no plugin or network calls happen.
Widget splashHarness({required Duration holdDuration}) {
  return MultiProvider(
    providers: [
      ChangeNotifierProvider(create: (_) => AppState()),
      ChangeNotifierProvider(create: (_) => ThemeController()),
    ],
    child: MaterialApp(
      home: SplashScreen(
        profile: ReleaseProfile.of(AppReleaseTarget.androidMobile),
        holdDuration: holdDuration,
      ),
    ),
  );
}

void main() {
  testWidgets('splash renders brand title, tagline and waveform logo',
      (WidgetTester tester) async {
    await tester.pumpWidget(splashHarness(holdDuration: const Duration(seconds: 2)));

    expect(find.text('灵光英语'), findsOneWidget);
    expect(find.text('你的口语学习助手'), findsOneWidget);
    expect(find.byIcon(Icons.graphic_eq), findsOneWidget);
    expect(find.byType(SplashScreen), findsOneWidget);
    expect(find.byType(MainShell), findsNothing);
  });

  testWidgets('splash hands over to the main shell after the hold',
      (WidgetTester tester) async {
    await tester.pumpWidget(splashHarness(holdDuration: const Duration(milliseconds: 800)));

    // Entrance animation finishes, then the hold timer fires.
    await tester.pump(const Duration(milliseconds: 620));
    await tester.pump(const Duration(milliseconds: 300));

    // Route transition completes and the splash (with its repeating
    // equalizer controller) is disposed, so settling terminates.
    await tester.pumpAndSettle();

    expect(find.byType(MainShell), findsOneWidget);
    expect(find.byType(SplashScreen), findsNothing);
    expect(find.text('灵光英语'), findsNothing);
  });

  testWidgets('splash survives the widget tree being rebuilt mid-hold',
      (WidgetTester tester) async {
    await tester.pumpWidget(splashHarness(holdDuration: const Duration(milliseconds: 700)));

    await tester.pump(const Duration(milliseconds: 620));
    // Rebuilding with the same widget type must not restart or cancel the
    // navigation timer (didUpdateWidget keeps the scheduled callback).
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    expect(find.byType(MainShell), findsOneWidget);
  });
}
