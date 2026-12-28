import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../models/asr_model_info.dart';

/// Raised when an ASR model catalog or download operation fails.
class AsrModelException implements Exception {
  AsrModelException(this.message, {this.code = 'asr_model_error'});

  final String message;
  final String code;

  @override
  String toString() => message;
}

/// Web stub for [AsrModelManager]: local ONNX model storage is unavailable in
/// browsers, so callers use cloud speech assessment instead.
class AsrModelManager extends ChangeNotifier {
  AsrModelManager({
    http.Client? httpClient,
    Future<dynamic> Function()? rootProvider,
    this.maxRetries = 2,
  }) : _client = httpClient;

  static const String defaultModelId = 'moonshine-tiny-en-int8';
  static const String manifestFileName = 'manifest.json';

  final http.Client? _client;
  final int maxRetries;

  AsrModelStatus get status => AsrModelStatus.notDownloaded;
  double get progress => 0;
  String? get error => null;
  AsrModelInfo? get model => null;
  AsrModelInfo? get localModel => null;
  bool get isReady => false;
  bool get isDownloading => false;
  int get receivedBytes => 0;
  int get totalBytes => 0;

  Future<void> refreshLocalStatus() async {}

  Future<AsrModelInfo> fetchRemoteModel({String? baseUrl}) {
    throw AsrModelException(
      'Web 端不支持本地离线模型下载，请使用云端评测',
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
