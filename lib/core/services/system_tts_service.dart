import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Thin client for the platform system TTS engine (`linguapulse/system_tts`).
///
/// Implemented natively on Android (`MainActivity` → TextToSpeech, offline).
/// On other platforms the channel is unimplemented, so [speak] returns
/// `false` and callers keep their own offline strategy.
class SystemTtsService {
  static const MethodChannel _channel = MethodChannel('linguapulse/system_tts');

  /// Speaks [text] at [speed] (1.0 = normal) and completes when playback
  /// finishes. Returns `true` only when the platform engine actually played
  /// audio; any failure (missing plugin, no English voice, engine error,
  /// uninitialized binding in plain unit tests, 30s watchdog timeout)
  /// returns `false` so the caller can fall back.
  Future<bool> speak(
    String text, {
    double speed = 1.0,
    String language = 'en-US',
  }) async {
    try {
      final bool? played = await _channel
          .invokeMethod<bool>('speak', <String, dynamic>{
        'text': text,
        'speed': speed,
        'language': language,
      }).timeout(const Duration(seconds: 30));
      return played ?? false;
    } on MissingPluginException catch (error) {
      debugPrint('LinguaPulse system TTS channel missing: $error');
      return false;
    } on PlatformException catch (error) {
      debugPrint(
          'LinguaPulse system TTS failed: ${error.code} ${error.message}');
      return false;
    } on TimeoutException {
      debugPrint('LinguaPulse system TTS timed out, stopping engine');
      await stop();
      return false;
    } catch (error) {
      // Best-effort voice: binding-uninitialized hosts (plain unit tests)
      // and any unexpected channel error must not break playback timing.
      debugPrint('LinguaPulse system TTS unavailable: $error');
      return false;
    }
  }

  /// Interrupts any in-flight system TTS playback. Safe to call when the
  /// platform has no TTS implementation or no Flutter binding (plain tests).
  Future<void> stop() async {
    try {
      await _channel.invokeMethod<void>('stop');
    } catch (error) {
      debugPrint('LinguaPulse system TTS stop unavailable: $error');
    }
  }
}
