import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../theme/app_theme.dart';

/// Animated circular score gauge used on the home hub (daily goal) and the
/// pronunciation report (overall score). Animates from 0 to [score] once.
class ScoreRing extends StatelessWidget {
  const ScoreRing({
    super.key,
    required this.score,
    this.size = 68,
    this.strokeWidth = 6,
    this.animate = true,
    this.centerLabel,
    this.subLabel,
    this.color,
  });

  /// 0–100 value rendered by the ring.
  final double score;
  final double size;
  final double strokeWidth;

  /// When false the ring renders at [score] immediately (no tween).
  final bool animate;

  /// Overrides the auto number; falls back to `score.toStringAsFixed(0)`.
  final String? centerLabel;

  /// Optional small caption drawn under the number inside the ring.
  final String? subLabel;

  /// Overrides the semantic [AppTheme.scoreColor] derived from [score].
  final Color? color;

  @override
  Widget build(BuildContext context) {
    Widget gauge(double value) {
      final ringColor = color ?? AppTheme.scoreColor(value);
      final numberStyle = TextStyle(
        fontSize: size >= 100 ? 28 : 20,
        fontWeight: FontWeight.w800,
        color: ringColor,
        letterSpacing: -0.5,
        height: 1,
      );
      return SizedBox(
        width: size,
        height: size,
        child: Semantics(
          value: '${score.round()} / 100',
          label: '得分 ${score.round()}',
          child: CustomPaint(
            painter: _ScoreRingPainter(
              score: value,
              color: ringColor,
              strokeWidth: strokeWidth,
            ),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(centerLabel ?? value.toStringAsFixed(0),
                      style: numberStyle),
                  if (subLabel != null)
                    Text(
                      subLabel!,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.muted(context),
                        height: 1.2,
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    if (!animate) return gauge(score);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: score),
      duration: const Duration(milliseconds: 650),
      curve: Curves.easeOutCubic,
      builder: (context, value, _) => gauge(value),
    );
  }
}

class _ScoreRingPainter extends CustomPainter {
  const _ScoreRingPainter({
    required this.score,
    required this.color,
    required this.strokeWidth,
  });

  final double score;
  final Color color;
  final double strokeWidth;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius =
        (math.min(size.width, size.height) / 2) - strokeWidth / 2 - 1;
    final trackPaint = Paint()
      ..color = AppTheme.borderSubtle.withValues(alpha: 0.9)
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth;
    final arcPaint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = strokeWidth;

    canvas.drawCircle(center, radius, trackPaint);
    final sweep = 2 * math.pi * (score.clamp(0, 100) / 100);
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      sweep,
      false,
      arcPaint,
    );
  }

  @override
  bool shouldRepaint(covariant _ScoreRingPainter oldDelegate) {
    return oldDelegate.score != score ||
        oldDelegate.color != color ||
        oldDelegate.strokeWidth != strokeWidth;
  }
}
