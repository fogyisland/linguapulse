import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../models/tts_model_info.dart';

/// Raised when a TTS model catalog or download operation fails.
class TtsModelException implements Exception {
  TtsModelException(this.message, {this.code = 'tts_model_error'})
      : retryable = true;

  /// Non-retryable counterpart mirroring the IO implementation's shape.
  TtsModelException.nonRetryable(this.message, {this.code = 'tts_model_error'})
      : retryable = false;

  final String message;
  final String code;
  final bool retryable;

  @override
  String toString() => message;
}

/// Web stub for [TtsModelManager]: local ONNX model storage is unavailable in
/// browsers, so playback uses the cloud Edge-TTS proxy or an audio asset.
class TtsModelManager extends ChangeNotifier {
  TtsModelManager({
    http.Client? httpClient,
    Future<dynamic> Function()? rootProvider,
    this.maxRetries = 2,
  }) : _client = httpClient;

  static const String defaultModelId = 'kokoro-int8-multi-lang-v1_1';
  static const String manifestFileName = 'manifest.json';

  final http.Client? _client;
  final int maxRetries;

  TtsModelStatus get status => TtsModelStatus.notDownloaded;
  double get progress => 0;
  String? get error => null;
  TtsModelInfo? get model => null;
  TtsModelInfo? get localModel => null;

  /// Absolute path of the verified local model directory, or null.
  String? get localModelPath => null;
  bool get isReady => false;
  bool get isDownloading => false;
  int get receivedBytes => 0;
  int get totalBytes => 0;

  Future<void> refreshLocalStatus() async {}

  Future<TtsModelInfo> fetchRemoteModel({String? baseUrl}) {
    throw TtsModelException(
      'Web 端不支持本地离线语音模型下载，请使用云端朗读',
      code: 'unsupported_web',
    );
  }

  Future<bool> downloadModel({String? baseUrl}) async => false;

  Future<void> deleteModel() async {}

  @override
  void dispose() {
    _client?.close();
    super.dispose();
  }
}
