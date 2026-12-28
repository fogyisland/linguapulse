import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Thin wrapper over [HapticFeedback] that never throws into the widget tree
/// and degrades to a no-op on platforms without a haptic driver (desktop, web).
class AppHaptics {
  const AppHaptics._();

  /// Selection changes, tab switches, toggles.
  static Future<void> light() => _safe('light', HapticFeedback.lightImpact);

  /// Correct answer / quest completed / record achieved.
  static Future<void> success() async {
    await _safe('success-light', HapticFeedback.lightImpact);
    await Future<void>.delayed(const Duration(milliseconds: 90));
    await _safe('success-medium', HapticFeedback.mediumImpact);
  }

  /// Wrong answer / missed words.
  static Future<void> failure() => _safe('failure', HapticFeedback.heavyImpact);

  /// Recording start / stop.
  static Future<void> recording() =>
      _safe('recording', HapticFeedback.mediumImpact);

  /// Chips, segmented controls, speed changes.
  static Future<void> selection() =>
      _safe('selection', HapticFeedback.selectionClick);

  static Future<void> _safe(
      String label, Future<void> Function() action) async {
    try {
      await action();
    } catch (err) {
      // Desktop / web targets have no haptic channel; log once per label.
      debugPrint('[AppHaptics] $label unavailable: $err');
    }
  }
}
