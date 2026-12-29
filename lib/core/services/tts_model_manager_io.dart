import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';

import '../models/cloud_sync_models.dart';
import '../models/tts_model_info.dart';

/// Raised when a TTS model catalog or download operation fails.
class TtsModelException implements Exception {
  TtsModelException(this.message, {this.code = 'tts_model_error'})
      : retryable = true;

  /// A non-retryable failure (checksum/size mismatch) makes no progress on
  /// repeated attempts, so the download loop aborts on the first occurrence.
  TtsModelException.nonRetryable(this.message, {this.code = 'tts_model_error'})
      : retryable = false;

  final String message;
  final String code;
  final bool retryable;

  @override
  String toString() => message;
}

/// Downloads, verifies, caches and removes the on-device sherpa-onnx TTS
/// (Kokoro) model under `<appDocuments>/models/tts/<modelId>/`.
///
/// Mirrors [AsrModelManager]'s download flow: streamed files with resume
/// support, pinned SHA-256 verification and a local manifest so the offline
/// engine can validate the model directory without the network.
class TtsModelManager extends ChangeNotifier {
  TtsModelManager({
    http.Client? httpClient,
    Future<Directory> Function()? rootProvider,
    this.maxRetries = 2,
  })  : _client = httpClient ?? http.Client(),
        _rootProvider = rootProvider ?? _defaultRoot;

  static const String defaultModelId = 'kokoro-int8-multi-lang-v1_1';
  static const String manifestFileName = 'manifest.json';
  static const int _chunkNotifyBytes = 256 * 1024;
  static const int _requestTimeoutSeconds = 30;

  final http.Client _client;
  final Future<Directory> Function() _rootProvider;
  final int maxRetries;

  TtsModelStatus _status = TtsModelStatus.notDownloaded;
  double _progress = 0;
  String? _error;
  TtsModelInfo? _localModel;
  TtsModelInfo? _remoteModel;
  final String _baseUrl = CloudSyncConfig.defaultBaseUrl;
  bool _isDownloading = false;
  int _receivedBytes = 0;
  int _totalBytes = 0;

  TtsModelStatus get status => _status;
  double get progress => _progress;
  String? get error => _error;
  TtsModelInfo? get model => _localModel ?? _remoteModel;
  TtsModelInfo? get localModel => _localModel;

  /// Absolute path of the verified local model directory, or null.
  String? get localModelPath => _localModelPath;
  bool get isReady =>
      _status == TtsModelStatus.ready && _localModel != null;
  bool get isDownloading => _isDownloading;
  int get receivedBytes => _receivedBytes;
  int get totalBytes =>
      _totalBytes > 0 ? _totalBytes : (model?.totalBytes ?? 0);

  String? _localModelPath;

  static Future<Directory> _defaultRoot() async {
    final docs = await getApplicationDocumentsDirectory();
    return Directory('${docs.path}/models/tts');
  }

  /// Scans the local model directory and marks a verified download as ready.
  Future<void> refreshLocalStatus() async {
    if (_isDownloading) return;
    try {
      final root = await _rootProvider();
      final found = await _findLocalModel(root);
      if (found != null) {
        _localModel = found.$1;
        _localModelPath = found.$2.path;
        _status = TtsModelStatus.ready;
        _error = null;
        _progress = 1;
        _receivedBytes = found.$1.totalBytes;
        _totalBytes = found.$1.totalBytes;
        debugPrint('TTS model ready: ${found.$1.id} (${found.$2.path})');
      } else if (_status != TtsModelStatus.error) {
        _localModel = null;
        _localModelPath = null;
        _status = TtsModelStatus.notDownloaded;
        _error = null;
        _progress = 0;
        _receivedBytes = 0;
      }
      notifyListeners();
    } catch (error, stack) {
      debugPrint('TTS local model check failed: $error\n$stack');
      if (error is MissingPluginException) {
        // Unit tests / unsupported platforms have no documents directory.
        _localModel = null;
        _localModelPath = null;
        _status = TtsModelStatus.notDownloaded;
        _error = null;
        notifyListeners();
        return;
      }
      _status = TtsModelStatus.error;
      _error = '检查本地模型失败: $error';
      notifyListeners();
    }
  }

  /// Fetches the server model catalog and returns the preferred model.
  Future<TtsModelInfo> fetchRemoteModel({String? baseUrl}) async {
    final base = _normalizeBaseUrl(baseUrl ?? _baseUrl);
    final uri = Uri.parse('$base/api/speech/tts-models');
    final response = await _client
        .get(uri)
        .timeout(const Duration(seconds: 15));
    if (response.statusCode != 200) {
      throw TtsModelException('获取模型列表失败（HTTP ${response.statusCode}）');
    }
    final decoded = jsonDecode(response.body);
    final rawList =
        decoded is Map && decoded['models'] is List ? decoded['models'] as List : const [];
    final models = rawList
        .whereType<Map>()
        .map((m) => TtsModelInfo.fromJson(Map<String, dynamic>.from(m)))
        .where((m) => m.id.isNotEmpty && m.files.isNotEmpty)
        .toList();
    if (models.isEmpty) {
      throw TtsModelException('服务器暂无可下载的离线语音模型');
    }
    final picked = models.firstWhere(
      (m) => m.id == defaultModelId,
      orElse: () => models.first,
    );
    _remoteModel = picked;
    _totalBytes = picked.totalBytes;
    return picked;
  }

  /// Downloads missing model files with resume + SHA-256 verification.
  Future<bool> downloadModel({String? baseUrl}) async {
    if (_isDownloading) return false;
    _isDownloading = true;
    _status = TtsModelStatus.downloading;
    _error = null;
    _progress = 0;
    _receivedBytes = 0;
    notifyListeners();
    try {
      final remote = await fetchRemoteModel(baseUrl: baseUrl);
      final root = await _rootProvider();
      final modelDir = Directory('${root.path}/${remote.id}');
      await modelDir.create(recursive: true);
      final base = _normalizeBaseUrl(baseUrl ?? _baseUrl);
      var completedBytes = 0;
      for (final file in remote.files) {
        if (!file.isSafeName) {
          throw TtsModelException('模型文件名不合法: ${file.name}');
        }
        final target = File('${modelDir.path}/${file.name}');
        if (await _isFileValid(target, file)) {
          completedBytes += file.size;
          _updateProgress(completedBytes, remote.totalBytes);
          continue;
        }
        await _downloadFileWithRetries(
          file: file,
          baseUrl: base,
          modelDir: modelDir,
          completedBefore: completedBytes,
          totalBytes: remote.totalBytes,
        );
        completedBytes += file.size;
        _updateProgress(completedBytes, remote.totalBytes);
      }
      await _writeLocalManifest(modelDir, remote);
      _localModel = remote;
      _localModelPath = modelDir.path;
      _remoteModel = remote;
      _status = TtsModelStatus.ready;
      _progress = 1;
      _receivedBytes = remote.totalBytes;
      _error = null;
      notifyListeners();
      return true;
    } catch (error, stack) {
      debugPrint('TTS model download failed: $error\n$stack');
      _status = TtsModelStatus.error;
      _error = error is TtsModelException ? error.message : '模型下载失败: $error';
      notifyListeners();
      return false;
    } finally {
      _isDownloading = false;
    }
  }

  /// Deletes all downloaded model files and resets the state.
  Future<void> deleteModel() async {
    if (_isDownloading) return;
    try {
      final root = await _rootProvider();
      if (await root.exists()) {
        await for (final entity in root.list(followLinks: false)) {
          if (entity is Directory) {
            await entity.delete(recursive: true);
          } else if (entity is File) {
            await entity.delete();
          }
        }
      }
      _localModel = null;
      _localModelPath = null;
      _status = TtsModelStatus.notDownloaded;
      _progress = 0;
      _error = null;
      _receivedBytes = 0;
      _totalBytes = 0;
    } catch (error, stack) {
      debugPrint('TTS model delete failed: $error\n$stack');
      _status = TtsModelStatus.error;
      _error = '删除模型失败: $error';
    }
    notifyListeners();
  }

  /// Finds a complete model directory, preferring the default model id.
  Future<(TtsModelInfo, Directory)?> _findLocalModel(Directory root) async {
    if (!await root.exists()) return null;
    final preferred = Directory('${root.path}/$defaultModelId');
    final dirs = <Directory>[
      if (await preferred.exists()) preferred,
    ];
    await for (final entity in root.list(followLinks: false)) {
      if (entity is Directory && entity.path != preferred.path) {
        dirs.add(entity);
      }
    }
    for (final dir in dirs) {
      final model = await _loadLocalManifest(dir);
      if (model != null) return (model, dir);
    }
    return null;
  }

  /// Reads `manifest.json` from a model directory and verifies file sizes.
  Future<TtsModelInfo?> _loadLocalManifest(Directory dir) async {
    final manifestFile = File('${dir.path}/$manifestFileName');
    if (!await manifestFile.exists()) return null;
    try {
      final decoded = jsonDecode(await manifestFile.readAsString());
      if (decoded is! Map) return null;
      final rawModel = decoded['model'];
      if (rawModel is! Map) return null;
      final info = TtsModelInfo.fromJson(Map<String, dynamic>.from(rawModel));
      if (info.files.isEmpty) return null;
      for (final file in info.files) {
        if (!file.isSafeName) return null;
        final localFile = File('${dir.path}/${file.name}');
        if (!await localFile.exists()) return null;
        if (await localFile.length() != file.size) return null;
      }
      return info;
    } catch (error) {
      debugPrint('TTS local manifest invalid in ${dir.path}: $error');
      return null;
    }
  }

  /// Retries a single model file download, keeping the `.part` for resume.
  Future<void> _downloadFileWithRetries({
    required TtsModelFile file,
    required String baseUrl,
    required Directory modelDir,
    required int completedBefore,
    required int totalBytes,
  }) async {
    Object? lastError;
    for (var attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        await _downloadFileOnce(
          file: file,
          baseUrl: baseUrl,
          directory: modelDir,
          onBytes: (bytes) {
            _updateProgress(completedBefore + bytes, totalBytes);
          },
        );
        return;
      } catch (error) {
        lastError = error;
        debugPrint('TTS file ${file.name} attempt ${attempt + 1} failed: $error');
        // Deterministic failures (checksum/size mismatch) never recover by
        // retrying; only transient transport errors deserve another attempt.
        if (error is TtsModelException && !error.retryable) rethrow;
        if (attempt < maxRetries) {
          await Future<void>.delayed(Duration(milliseconds: 600 * (attempt + 1)));
        }
      }
    }
    throw TtsModelException('下载 ${file.name} 失败: $lastError');
  }

  /// Streams one file to `<name>.part`, resuming with HTTP Range when possible.
  Future<void> _downloadFileOnce({
    required TtsModelFile file,
    required String baseUrl,
    required Directory directory,
    required void Function(int bytes) onBytes,
  }) async {
    final partFile = File('${directory.path}/${file.name}.part');
    var offset = await partFile.exists() ? await partFile.length() : 0;
    if (offset > file.size) {
      await partFile.delete();
      offset = 0;
    }
    final request = http.Request('GET', _resolveFileUri(baseUrl, file.url));
    if (offset > 0) request.headers['Range'] = 'bytes=$offset-';
    final streamed = await _client
        .send(request)
        .timeout(const Duration(seconds: _requestTimeoutSeconds));
    if (streamed.statusCode == 416 && offset > 0) {
      await partFile.delete();
      return _downloadFileOnce(
        file: file,
        baseUrl: baseUrl,
        directory: directory,
        onBytes: onBytes,
      );
    }
    if (streamed.statusCode != 200 && streamed.statusCode != 206) {
      throw TtsModelException('下载 ${file.name} 失败（HTTP ${streamed.statusCode}）');
    }
    final isResume = streamed.statusCode == 206 && offset > 0;
    final sink = partFile.openWrite(mode: isResume ? FileMode.append : FileMode.write);
    var received = isResume ? offset : 0;
    var lastReported = received;
    if (received > 0) onBytes(received);
    try {
      final chunks = streamed.stream.timeout(const Duration(seconds: 60));
      await for (final chunk in chunks) {
        received += chunk.length;
        if (received > file.size) {
          throw TtsModelException.nonRetryable('${file.name} 文件大小超出预期');
        }
        sink.add(chunk);
        if (received - lastReported >= _chunkNotifyBytes) {
          lastReported = received;
          onBytes(received);
        }
      }
      await sink.flush();
    } finally {
      await sink.close();
    }
    if (received != file.size) {
      throw TtsModelException.nonRetryable(
        '${file.name} 下载不完整（$received/${file.size}）',
      );
    }
    if (lastReported != received) onBytes(received);
    await _commitVerifiedFile(partFile, file);
  }

  /// Verifies the downloaded `.part` checksum and renames it into place.
  Future<void> _commitVerifiedFile(File partFile, TtsModelFile file) async {
    if (!await _matchesHash(partFile, file.sha256)) {
      await partFile.delete();
      throw TtsModelException.nonRetryable(
        '${file.name} 校验失败，已删除损坏文件',
      );
    }
    final targetPath = partFile.path.substring(0, partFile.path.length - 5);
    await partFile.rename(targetPath);
  }

  /// Resolves relative catalog URLs against the active server base URL.
  Uri _resolveFileUri(String baseUrl, String rawUrl) {
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      return Uri.parse(rawUrl);
    }
    final suffix = rawUrl.startsWith('/') ? rawUrl : '/$rawUrl';
    return Uri.parse('$baseUrl$suffix');
  }

  Future<bool> _isFileValid(File target, TtsModelFile file) async {
    if (!await target.exists()) return false;
    if (await target.length() != file.size) return false;
    return _matchesHash(target, file.sha256);
  }

  /// Streams a file through SHA-256 and compares it with the pinned digest.
  Future<bool> _matchesHash(File file, String expectedSha256) async {
    final normalized = expectedSha256.trim().toLowerCase();
    if (normalized.isEmpty) return true;
    try {
      final digest = await sha256.bind(file.openRead()).first;
      return digest.toString() == normalized;
    } catch (error) {
      debugPrint('TTS hash check failed for ${file.path}: $error');
      return false;
    }
  }

  Future<void> _writeLocalManifest(Directory modelDir, TtsModelInfo remote) async {
    final payload = {
      'downloadedAt': DateTime.now().toUtc().toIso8601String(),
      'model': remote.toJson(),
    };
    await File('${modelDir.path}/$manifestFileName')
        .writeAsString(jsonEncode(payload), flush: true);
  }

  void _updateProgress(int received, int total) {
    _totalBytes = total;
    _receivedBytes = received.clamp(0, total);
    _progress = total <= 0 ? 0 : (_receivedBytes / total).clamp(0.0, 1.0);
    notifyListeners();
  }

  String _normalizeBaseUrl(String raw) {
    final trimmed = raw.trim().isEmpty
        ? CloudSyncConfig.defaultBaseUrl
        : raw.trim();
    return trimmed.replaceAll(RegExp(r'/+$'), '');
  }

  @override
  void dispose() {
    _client.close();
    super.dispose();
  }
}
