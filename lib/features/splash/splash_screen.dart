import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/config/app_release_target.dart';
import '../../core/theme/app_theme.dart';
import '../../main.dart';

/// Brand splash shown once before the main shell on every release target.
///
/// All entrypoints (Android phone, Android tablet, Windows, iOS) share
/// `launchLinguaPulse`, so mounting this as the app's `home` gives every
/// terminal the same intro without any per-platform native changes.
///
/// Layout: brand-blue gradient backdrop, glass logo, the brand title
/// "灵光英语" with its tagline "你的口语学习助手", and a waveform equalizer
/// echoing the LinguaPulse logo. After [holdDuration] the main shell fades in
/// and this route is fully replaced.
class SplashScreen extends StatefulWidget {
  const SplashScreen({
    super.key,
    required this.profile,
    this.holdDuration = const Duration(milliseconds: 1800),
  });

  final ReleaseProfile profile;

  /// Brand hold time before the shell takes over; exposed for widget tests.
  final Duration holdDuration;

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  late final AnimationController _entranceController;
  late final AnimationController _equalizerController;
  late final Animation<double> _entranceFade;
  late final Animation<double> _entranceScale;
  Timer? _holdTimer;

  @override
  void initState() {
    super.initState();
    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 620),
    );
    _equalizerController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 920),
    );
    final CurvedAnimation entranceCurve = CurvedAnimation(
      parent: _entranceController,
      curve: Curves.easeOutCubic,
    );
    _entranceFade = entranceCurve;
    _entranceScale = Tween<double>(begin: 0.9, end: 1).animate(entranceCurve);
    _entranceController.forward();
    _equalizerController.repeat();
    _holdTimer = Timer(widget.holdDuration, _openMainShell);
  }

  @override
  void dispose() {
    _holdTimer?.cancel();
    _equalizerController.dispose();
    _entranceController.dispose();
    super.dispose();
  }

  void _openMainShell() {
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 420),
        reverseTransitionDuration: Duration.zero,
        pageBuilder:
            (BuildContext context, Animation<double> animation, _) =>
                FadeTransition(
          opacity: animation,
          child: MainShell(profile: widget.profile),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [AppTheme.brandBlue, AppTheme.brandIndigo],
          ),
        ),
        child: Scaffold(
          backgroundColor: Colors.transparent,
          body: Semantics(
            label: '灵光英语，你的口语学习助手',
            child: Center(
              child: FadeTransition(
                opacity: _entranceFade,
                child: ScaleTransition(
                  scale: _entranceScale,
                  child: _BrandContent(
                    equalizerController: _equalizerController,
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Logo + title + tagline + animated waveform, centered as one block.
class _BrandContent extends StatelessWidget {
  const _BrandContent({required this.equalizerController});

  final AnimationController equalizerController;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const _BrandLogo(),
        const SizedBox(height: 28),
        const Text(
          '灵光英语',
          style: TextStyle(
            fontSize: 34,
            fontWeight: FontWeight.w800,
            color: Colors.white,
            letterSpacing: 4,
          ),
        ),
        const SizedBox(height: 12),
        Text(
          '你的口语学习助手',
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w500,
            color: Colors.white.withValues(alpha: 0.75),
            letterSpacing: 2,
          ),
        ),
        const SizedBox(height: 64),
        _EqualizerBars(controller: equalizerController),
      ],
    );
  }
}

/// Frosted glass tile with the same waveform glyph as the in-app logo.
class _BrandLogo extends StatelessWidget {
  const _BrandLogo();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 86,
      height: 86,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(26),
        border: Border.all(color: Colors.white.withValues(alpha: 0.28)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.18),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: const Icon(Icons.graphic_eq, color: Colors.white, size: 44),
    );
  }
}

/// Five pulsing bars echoing the LinguaPulse waveform identity.
class _EqualizerBars extends StatelessWidget {
  const _EqualizerBars({required this.controller});

  final AnimationController controller;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: controller,
      builder: (BuildContext context, Widget? _) {
        return Row(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: List<Widget>.generate(5, (int index) {
            final double phase = controller.value * 2 * math.pi + index * 0.75;
            final double bounce = 0.5 + 0.5 * math.sin(phase);
            return Container(
              width: 5,
              height: 12 + 26 * bounce,
              margin: const EdgeInsets.symmetric(horizontal: 3.5),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.85),
                borderRadius: BorderRadius.circular(3),
              ),
            );
          }),
        );
      },
    );
  }
}
