import 'package:cupertino_ui/cupertino_ui.dart' show CupertinoPageTransitionsBuilder;
import 'package:material_ui/material_ui.dart';

/// Central design tokens and theme for LinguaPulse.
/// Balances energetic gamification colors on a crisp daylight canvas
/// with high-contrast dark studio surfaces for audio & speech drills.
/// Provides matching light and dark themes driven by system setting.
class AppTheme {
  static const Color canvasLight = Color(0xFFF8FAFC);
  static const Color canvasDark = Color(0xFF0B1220);
  static const Color surfaceWhite = Color(0xFFFFFFFF);
  static const Color surfaceDark = Color(0xFF121B2E);
  static const Color borderSubtle = Color(0xFFE2E8F0);
  static const Color borderDark = Color(0xFF243149);
  static const Color inkPrimary = Color(0xFF0F172A);
  static const Color inkDark = Color(0xFFE7EEF9);
  static const Color inkMuted = Color(0xFF64748B);
  static const Color inkMutedDark = Color(0xFF93A4BD);

  static const Color brandBlue = Color(0xFF0071E3);
  static const Color brandIndigo = Color(0xFF4F46E5);
  static const Color studioDark = Color(0xFF0F172A);
  static const Color studioSlate = Color(0xFF1E293B);

  static const Color emerald = Color(0xFF10B981);
  static const Color amber = Color(0xFFF59E0B);
  static const Color coral = Color(0xFFEF4444);

  static const double radius = 12;
  static const BorderRadius borderRadius =
      BorderRadius.all(Radius.circular(radius));

  /// Returns the ink / muted text colors that stay legible on the current theme.
  static Color ink(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark ? inkDark : inkPrimary;
  static Color muted(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark ? inkMutedDark : inkMuted;
  static Color border(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark
          ? borderDark
          : borderSubtle;

  static Color difficultyColor(String level) {
    switch (level.toUpperCase()) {
      case 'A2':
        return const Color(0xFF0D9488);
      case 'B1':
        return brandBlue;
      case 'B2':
        return brandIndigo;
      case 'C1':
        return const Color(0xFF7C3AED);
      default:
        return brandBlue;
    }
  }

  static Color scoreColor(double score) {
    if (score >= 85) return emerald;
    if (score >= 70) return amber;
    return coral;
  }

  static ThemeData light({TargetPlatform? platform}) =>
      _build(Brightness.light, platform: platform);
  static ThemeData dark({TargetPlatform? platform}) =>
      _build(Brightness.dark, platform: platform);

  static ThemeData _build(Brightness brightness, {TargetPlatform? platform}) {
    final isDark = brightness == Brightness.dark;
    final isIos = platform == TargetPlatform.iOS;
    final scheme = ColorScheme.fromSeed(
      seedColor: brandBlue,
      brightness: brightness,
      surface: isDark ? surfaceDark : surfaceWhite,
    );
    final borderColor = isDark ? borderDark : borderSubtle;
    final inkColor = isDark ? inkDark : inkPrimary;

    const buttonShape = RoundedRectangleBorder(borderRadius: borderRadius);
    const minTouchSize = Size(64, 44);

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      platform: platform,
      colorScheme: scheme,
      scaffoldBackgroundColor: isDark ? canvasDark : canvasLight,
      splashFactory: isIos ? NoSplash.splashFactory : InkSparkle.splashFactory,
      visualDensity: platform == null
          ? VisualDensity.compact
          : VisualDensity.standard,
      pageTransitionsTheme: isIos
          ? const PageTransitionsTheme(
              builders: {
                TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
                TargetPlatform.android: CupertinoPageTransitionsBuilder(),
              },
            )
          : null,
      appBarTheme: AppBarTheme(
        backgroundColor: isDark ? canvasDark : canvasLight,
        foregroundColor: inkColor,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: inkColor,
          fontSize: 20,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.3,
        ),
      ),
      cardTheme: CardThemeData(
        color: scheme.surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: borderColor),
        ),
      ),
      // Explicit label ink: a colorless labelStyle makes the material_ui
      // fork resolve chip text to white, which vanishes on light surfaces.
      chipTheme: ChipThemeData(
        shape: const RoundedRectangleBorder(borderRadius: borderRadius),
        side: BorderSide(color: isDark ? borderDark : borderSubtle),
        backgroundColor: isDark ? surfaceDark : surfaceWhite,
        selectedColor: brandBlue.withValues(alpha: isDark ? 0.30 : 0.14),
        labelStyle: TextStyle(
            fontSize: 13, fontWeight: FontWeight.w700, color: inkColor),
        secondaryLabelStyle: TextStyle(
            fontSize: 13, fontWeight: FontWeight.w700, color: inkColor),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surface,
        surfaceTintColor: Colors.transparent,
        indicatorColor: brandBlue.withValues(alpha: 0.12),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: states.contains(WidgetState.selected)
                ? brandBlue
                : (isDark ? inkMutedDark : inkMuted),
          ),
        ),
      ),
      navigationRailTheme: NavigationRailThemeData(
        backgroundColor: scheme.surface,
        indicatorColor: brandBlue.withValues(alpha: 0.12),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          shape: buttonShape,
          minimumSize: minTouchSize,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
            shape: buttonShape, minimumSize: minTouchSize),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          shape: buttonShape,
          minimumSize: minTouchSize,
          side: BorderSide(color: borderColor),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style:
            TextButton.styleFrom(shape: buttonShape, minimumSize: minTouchSize),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(minimumSize: const Size(44, 44)),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark ? const Color(0xFF182338) : surfaceWhite,
        border: OutlineInputBorder(
          borderRadius: borderRadius,
          borderSide: BorderSide(color: borderColor),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: borderRadius,
          borderSide: BorderSide(color: borderColor),
        ),
        focusedBorder: const OutlineInputBorder(
          borderRadius: borderRadius,
          borderSide: BorderSide(color: brandBlue, width: 1.6),
        ),
      ),
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: borderRadius),
      ),
      dividerTheme: DividerThemeData(color: borderColor, space: 1),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith(
          (states) =>
              states.contains(WidgetState.selected) ? Colors.white : null,
        ),
        trackColor: WidgetStateProperty.resolveWith(
          (states) => states.contains(WidgetState.selected) ? brandBlue : null,
        ),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: isDark ? inkMutedDark : inkMuted,
      ),
    );
  }
}
