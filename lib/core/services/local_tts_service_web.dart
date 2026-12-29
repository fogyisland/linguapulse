import 'package:flutter/foundation.dart';

/// Web stub for [LocalTtsService]: sherpa-onnx native synthesis is
/// unavailable in browsers, so playback falls through to the cloud
/// Edge-TTS proxy or an audio asset. Paths are plain strings to keep the
/// conditional-import interface free of dart:io types.
class LocalTtsService extends ChangeNotifier {
  LocalTtsService({this.numThreads = 2, this.voiceId = 0});

  final int numThreads;
  final int voiceId;

  bool get isReady => false;
  bool get isLoading => false;
  String? get lastError => null;
  String? get activeModelDir => null;
  int get sampleRate => 0;
  bool get wasInitialized => false;

  Future<bool> ensureLoaded(String modelDirPath) async => false;

  Future<dynamic> synthesize(
    String text, {
    required String outputDirPath,
    double speed = 1.0,
    String fileName = 'local_tts_playback.wav',
  }) async =>
      null;

  Future<dynamic> synthesizeFromModelDir(
    String text, {
    required String modelDirPath,
    required String outputDirPath,
    double speed = 1.0,
  }) async =>
      null;

  Future<void> unload() async {}
}
