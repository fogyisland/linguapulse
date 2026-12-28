import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

/// The three distinct release targets for LinguaPulse:
/// 1. [desktopTablet] — PC (Windows/macOS/Linux/Web) & Tablet (Android/iOS)
/// 2. [androidMobile] — Android smartphones (Material 3 + bottom NavigationBar)
/// 3. [iosMobile] — iPhone / iOS smartphones (Cupertino frosted tab bar + bouncing physics)
enum AppReleaseTarget {
  desktopTablet,
  androidMobile,
  iosMobile,
}

/// Platform-specific UX & layout profile for a release target.
class ReleaseProfile {
  const ReleaseProfile({
    required this.target,
    required this.displayName,
    required this.maxContentWidth,
    required this.useCupertinoChrome,
    required this.preferNavigationRail,
    required this.scrollPhysics,
    required this.targetPlatform,
  });

  final AppReleaseTarget target;
  final String displayName;
  final double maxContentWidth;
  final bool useCupertinoChrome;
  final bool preferNavigationRail;
  final ScrollPhysics scrollPhysics;
  final TargetPlatform? targetPlatform;

  static ReleaseProfile of(AppReleaseTarget target) {
    switch (target) {
      case AppReleaseTarget.desktopTablet:
        return const ReleaseProfile(
          target: AppReleaseTarget.desktopTablet,
          displayName: 'LinguaPulse HD (PC / 平板)',
          maxContentWidth: 1120,
          useCupertinoChrome: false,
          preferNavigationRail: true,
          scrollPhysics: ClampingScrollPhysics(),
          targetPlatform: null,
        );
      case AppReleaseTarget.androidMobile:
        return const ReleaseProfile(
          target: AppReleaseTarget.androidMobile,
          displayName: 'LinguaPulse Android',
          maxContentWidth: 640,
          useCupertinoChrome: false,
          preferNavigationRail: false,
          scrollPhysics: ClampingScrollPhysics(),
          targetPlatform: TargetPlatform.android,
        );
      case AppReleaseTarget.iosMobile:
        return const ReleaseProfile(
          target: AppReleaseTarget.iosMobile,
          displayName: 'LinguaPulse iOS',
          maxContentWidth: 640,
          useCupertinoChrome: true,
          preferNavigationRail: false,
          scrollPhysics: BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          targetPlatform: TargetPlatform.iOS,
        );
    }
  }

  /// Resolves `--dart-define=LP_TARGET=...` or falls back to runtime platform.
  static AppReleaseTarget resolveDefault() {
    const raw = String.fromEnvironment('LP_TARGET', defaultValue: '');
    switch (raw) {
      case 'desktopTablet':
        return AppReleaseTarget.desktopTablet;
      case 'androidMobile':
        return AppReleaseTarget.androidMobile;
      case 'iosMobile':
        return AppReleaseTarget.iosMobile;
    }
    if (kIsWeb) return AppReleaseTarget.desktopTablet;
    switch (defaultTargetPlatform) {
      case TargetPlatform.iOS:
        return AppReleaseTarget.iosMobile;
      case TargetPlatform.android:
        return AppReleaseTarget.androidMobile;
      case TargetPlatform.windows:
      case TargetPlatform.macOS:
      case TargetPlatform.linux:
      case TargetPlatform.fuchsia:
        return AppReleaseTarget.desktopTablet;
    }
  }
}
