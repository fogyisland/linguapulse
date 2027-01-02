import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/config/app_release_target.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/theme/app_theme.dart';
import 'package:lingua_pulse/core/theme/theme_controller.dart';
import 'package:lingua_pulse/core/widgets/theme_toggle_button.dart';
import 'package:lingua_pulse/features/settings/api_settings_screen.dart';
import 'package:lingua_pulse/main.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'ui_smoke_harness.dart';

/// Pumps the real shell inside a MaterialApp whose theme is driven by the
/// [ThemeController], matching how `LinguaPulseApp` wires them together.
Future<void> pumpThemedShell(WidgetTester tester) async {
  tester.view.physicalSize = const Size(390 * 3, 844 * 3);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AppState()),
        ChangeNotifierProvider(create: (_) => ThemeController()),
      ],
      child: Consumer<ThemeController>(
        builder: (context, themeController, _) => MaterialApp(
          theme: AppTheme.light(platform: TargetPlatform.android),
          darkTheme: AppTheme.dark(platform: TargetPlatform.android),
          themeMode: themeController.themeMode,
          home: MainShell(
            profile: ReleaseProfile.of(AppReleaseTarget.androidMobile),
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('ThemeController', () {
    setUp(() {
      SharedPreferences.setMockInitialValues({});
    });

    test('defaults to following the system and loads as ready', () async {
      final controller = ThemeController();
      expect(controller.themeMode, ThemeMode.system);
      expect(controller.isLoaded, isFalse);

      await controller.init();

      expect(controller.isLoaded, isTrue);
      expect(controller.themeMode, ThemeMode.system);
      expect(controller.isDarkMode, isFalse);
    });

    test('toggle flips light <-> dark and persists the choice', () async {
      final controller = ThemeController();
      await controller.init();

      await controller.toggle(Brightness.light);
      expect(controller.themeMode, ThemeMode.dark);
      expect(controller.isDarkMode, isTrue);

      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getString(ThemeController.storageKey), 'dark');

      await controller.toggle(Brightness.dark);
      expect(controller.themeMode, ThemeMode.light);
      expect(prefs.getString(ThemeController.storageKey), 'light');
    });

    test('restores a previously stored dark preference', () async {
      SharedPreferences.setMockInitialValues({
        ThemeController.storageKey: 'dark',
      });
      final controller = ThemeController();
      await controller.init();
      expect(controller.themeMode, ThemeMode.dark);
    });

    test('ignores unknown stored values and falls back to system', () async {
      SharedPreferences.setMockInitialValues({
        ThemeController.storageKey: 'sepia',
      });
      final controller = ThemeController();
      await controller.init();
      expect(controller.themeMode, ThemeMode.system);
    });
  });

  group('Theme toggle UI', () {
    setUp(() {
      SharedPreferences.setMockInitialValues({});
    });

    testWidgets('header button switches the app between day and night',
        (tester) async {
      // System starts in light mode in the test environment.
      await pumpThemedShell(tester);
      final controller =
          tester.element(find.byType(ThemeToggleButton)).read<ThemeController>();
      expect(
        Theme.of(tester.element(find.byType(ThemeToggleButton))).brightness,
        Brightness.light,
      );
      expect(find.byKey(const ValueKey('theme-toggle')), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('theme-toggle')));
      await tester.pumpAndSettle();

      expect(controller.themeMode, ThemeMode.dark);
      expect(
        Theme.of(tester.element(find.byType(ThemeToggleButton))).brightness,
        Brightness.dark,
      );
      expect(find.byTooltip('切换到白天模式'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('theme-toggle')));
      await tester.pumpAndSettle();

      expect(controller.themeMode, ThemeMode.light);
      expect(
        Theme.of(tester.element(find.byType(ThemeToggleButton))).brightness,
        Brightness.light,
      );
      expect(find.byTooltip('切换到黑夜模式'), findsOneWidget);
    });

    testWidgets('appearance switch in 我的 mirrors the current theme',
        (tester) async {
      await pumpThemedShell(tester);
      await tapNavLabel(tester, '我的');

      final switchFinder = find.byKey(const ValueKey('appearance-dark-switch'));
      expect(switchFinder, findsOneWidget);

      await tester.scrollUntilVisible(
        switchFinder,
        200,
        scrollable: find
            .descendant(
              of: find.byType(ApiSettingsScreen),
              matching: find.byType(Scrollable),
            )
            .first,
      );
      await tester.pumpAndSettle();
      await tester.tap(switchFinder);
      await tester.pump(const Duration(seconds: 2));
      await tester.pumpAndSettle();

      final controller = tester
          .element(find.byType(ThemeToggleButton))
          .read<ThemeController>();
      expect(controller.themeMode, ThemeMode.dark);
      expect(controller.isDarkMode, isTrue);
      expect(tester.takeException(), isNull);
    });
  });
}
