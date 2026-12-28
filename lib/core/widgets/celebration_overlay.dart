import 'dart:async';
import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';

/// Full-screen celebration overlay shown at the moment a learner finishes a
/// drill: confetti burst, the headline (new best / combo / streak), and a
/// quick stat row. Auto-dismisses; tap to close early.
///
/// Usage: push it with a transparent barrier and let it remove itself.
class CelebrationOverlay extends StatefulWidget {
  const CelebrationOverlay({
    super.key,
    required this.headline,
    required this.subline,
    this.score,
    this.isNewBest = false,
    this.comboCount = 0,
    this.comboLeveledUp = false,
    this.streakDays = 0,
    this.onDismiss,
  });

  final String headline;
  final String subline;
  final double? score;
  final bool isNewBest;
  final int comboCount;
  final bool comboLeveledUp;
  final int streakDays;
  final VoidCallback? onDismiss;

  /// Convenience: shows the overlay as a dialog-style route.
  static Future<void> show(
    BuildContext context, {
    required String headline,
    required String subline,
    double? score,
    bool isNewBest = false,
    int comboCount = 0,
    bool comboLeveledUp = false,
    int streakDays = 0,
  }) {
    return showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: '关闭庆祝',
      barrierColor: Colors.black.withValues(alpha: 0.45),
      pageBuilder: (context, animation, secondaryAnimation) => CelebrationOverlay(
        headline: headline,
        subline: subline,
        score: score,
        isNewBest: isNewBest,
        comboCount: comboCount,
        comboLeveledUp: comboLeveledUp,
        streakDays: streakDays,
      ),
      transitionBuilder: (context, animation, _, child) {
        final curved = CurvedAnimation(parent: animation, curve: Curves.easeOutBack);
        return FadeTransition(
          opacity: animation,
          child: ScaleTransition(scale: Tween(begin: 0.8, end: 1.0).animate(curved), child: child),
        );
      },
    );
  }

  @override
  State<CelebrationOverlay> createState() => _CelebrationOverlayState();
}

class _CelebrationOverlayState extends State<CelebrationOverlay>
    with SingleTickerProviderStateMixin {
  late final AnimationController _burst;
  late final List<_Confetti> _confetti;
  final math.Random _random = math.Random();

  @override
  void initState() {
    super.initState();
    _burst = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    )..forward();

    _confetti = List.generate(36, (_) {
      final angle = _random.nextDouble() * math.pi * 2;
      final speed = 120 + _random.nextDouble() * 220;
      return _Confetti(
        angle: angle,
        speed: speed,
        size: 5 + _random.nextDouble() * 6,
        color: _palette[_random.nextInt(_palette.length)],
        spin: (_random.nextDouble() - 0.5) * 6,
      );
    });

    // Auto-dismiss after a beat so the flow keeps moving.
    Future.delayed(const Duration(milliseconds: 2200), () {
      if (mounted) Navigator.of(context).maybePop();
    });
  }

  static const List<Color> _palette = [
    AppTheme.amber,
    AppTheme.emerald,
    Color(0xFF38BDF8),
    AppTheme.brandIndigo,
    Color(0xFFEC4899),
    Color(0xFFFB923C),
  ];

  @override
  void dispose() {
    _burst.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => Navigator.of(context).maybePop(),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedBuilder(
              animation: _burst,
              builder: (context, _) => CustomPaint(
                painter: _ConfettiPainter(_burst.value, _confetti),
                child: const SizedBox(width: 320, height: 320),
              ),
            ),
            Transform.translate(
              offset: const Offset(0, -120),
              child: _CelebrationCard(
                headline: widget.headline,
                subline: widget.subline,
                score: widget.score,
                isNewBest: widget.isNewBest,
                comboCount: widget.comboCount,
                comboLeveledUp: widget.comboLeveledUp,
                streakDays: widget.streakDays,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CelebrationCard extends StatelessWidget {
  const _CelebrationCard({
    required this.headline,
    required this.subline,
    this.score,
    this.isNewBest = false,
    this.comboCount = 0,
    this.comboLeveledUp = false,
    this.streakDays = 0,
  });

  final String headline;
  final String subline;
  final double? score;
  final bool isNewBest;
  final int comboCount;
  final bool comboLeveledUp;
  final int streakDays;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 32),
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppTheme.border(context)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.3),
            blurRadius: 32,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (isNewBest)
            const _Pill(
              icon: Icons.trending_up, text: '新纪录！', color: AppTheme.emerald),
          if (comboLeveledUp)
            _Pill(icon: Icons.bolt, text: '连击升级 ×${_multiplier(comboCount)}', color: AppTheme.amber),
          if (streakDays > 0 && streakDays % 7 == 0)
            _Pill(icon: Icons.local_fire_department, text: '$streakDays 天打卡里程碑', color: const Color(0xFFFB923C)),
          const SizedBox(height: 12),
          if (score != null)
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: score!.clamp(0, 100)),
              duration: const Duration(milliseconds: 900),
              curve: Curves.easeOutCubic,
              builder: (context, value, _) => Text(
                value.toStringAsFixed(0),
                style: TextStyle(
                  fontSize: 64,
                  fontWeight: FontWeight.w900,
                  height: 1,
                  letterSpacing: -2,
                  color: AppTheme.scoreColor(value),
                ),
              ),
            ),
          const SizedBox(height: 8),
          Text(
            headline,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w800,
              color: AppTheme.ink(context),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            subline,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 13,
              height: 1.5,
              color: AppTheme.muted(context),
            ),
          ),
        ],
      ),
    );
  }

  static String _multiplier(int combo) {
    if (combo >= 4) return '2.0';
    if (combo >= 2) return '1.5';
    return '1.0';
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.text, required this.color});

  final IconData icon;
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.5)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 6),
          Text(
            text,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

class _Confetti {
  const _Confetti({
    required this.angle,
    required this.speed,
    required this.size,
    required this.color,
    required this.spin,
  });

  final double angle;
  final double speed;
  final double size;
  final Color color;
  final double spin;
}

/// Piecewise confetti: burst outward, then fall with gravity.
class _ConfettiPainter extends CustomPainter {
  const _ConfettiPainter(this.progress, this.confetti);

  final double progress;
  final List<_Confetti> confetti;

  @override
  void paint(Canvas canvas, Size size) {
    final origin = Offset(size.width / 2, size.height / 2);
    for (final piece in confetti) {
      // Phase 1 (0-0.35): radial burst. Phase 2: gravity fall.
      final t = progress;
      final burst = math.min(1.0, t / 0.35);
      final fall = math.max(0.0, (t - 0.35) / 0.65);
      final distance = piece.speed * burst * 1.6;
      final dx = math.cos(piece.angle) * distance;
      final dy = math.sin(piece.angle) * distance * 0.8 +
          fall * fall * 260;
      final opacity = (1.0 - fall).clamp(0.0, 1.0);
      if (opacity <= 0.02) continue;

      final paint = Paint()..color = piece.color.withValues(alpha: opacity);
      canvas.save();
      canvas.translate(origin.dx + dx, origin.dy + dy);
      canvas.rotate(piece.spin * t * math.pi);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset.zero,
            width: piece.size,
            height: piece.size * 0.55,
          ),
          const Radius.circular(2),
        ),
        paint,
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_ConfettiPainter oldDelegate) =>
      oldDelegate.progress != progress;
}

/// Builds the headline/subline for a training outcome, keeping the copy rules
/// in one place so both dictation and pronunciation celebrate identically.
class CelebrationCopy {
  const CelebrationCopy._();

  static ({
    String headline,
    String subline,
    bool comboLeveledUp,
  }) forOutcome({
    required bool isSuccess,
    required double score,
    required int comboCount,
    required int comboBefore,
    required int streakDays,
    bool isNewBest = false,
  }) {
    final comboLeveledUp = comboCount >= 2 && comboBefore < 2;
    final String headline;
    if (isSuccess && score >= 95) {
      headline = '完美表现！';
    } else if (isNewBest) {
      headline = '超越了自己！';
    } else if (isSuccess) {
      headline = '又拿下一句！';
    } else {
      headline = '不错的尝试';
    }

    final String subline;
    if (!isSuccess) {
      subline = '漏掉的句子已进入复习队列，明天再见它。';
    } else if (comboCount >= 2) {
      subline = '$comboCount 连击进行中，保持这个节奏。';
    } else {
      subline = '句子已加入记忆计划，到期会提醒你复习。';
    }

    return (
      headline: headline,
      subline: subline,
      comboLeveledUp: comboLeveledUp,
    );
  }
}
