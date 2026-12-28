import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';

import '../models/asr_model_info.dart';
import '../models/cloud_sync_models.dart';

/// Raised when an ASR model catalog or download operation fails.
class AsrModelException implements Exception {
  AsrModelException(this.message, {this.code = 'asr_model_error'});

  final String message;
  final String code;

  @override
  String toString() => message;
}

/// Downloads, verifies, caches and removes the on-device sherpa-onnx ASR model
/// under `<appDocuments>/models/asr/<modelId>/`.
class AsrModelManager extends ChangeNotifier {
  AsrModelManager({
    http.Client? httpClient,
    Future<Directory> Function()? rootProvider,
    this.maxRetries = 2,
  })  : _client = httpClient ?? http.Client(),
        _rootProvider = rootProvider ?? _defaultRoot;

  static const String defaultModelId = 'moonshine-tiny-en-int8';
  static const String manifestFileName = 'manifest.json';
  static const int _chunkNotifyBytes = 256 * 1024;
  static const int _requestTimeoutSeconds = 30;

  final http.Client _client;
  final Future<Directory> Function() _rootProvider;
  final int maxRetries;

  AsrModelStatus _status = AsrModelStatus.notDownloaded;
  double _progress = 0;
  String? _error;
  AsrModelInfo? _localModel;
  AsrModelInfo? _remoteModel;
  final String _baseUrl = CloudSyncConfig.defaultBaseUrl;
  bool _isDownloading = false;
  int _receivedBytes = 0;
  int _totalBytes = 0;

  AsrModelStatus get status => _status;
  double get progress => _progress;
  String? get error => _error;
  AsrModelInfo? get model => _localModel ?? _remoteModel;
  AsrModelInfo? get localModel => _localModel;
  bool get isReady =>
      _status == AsrModelStatus.ready && _localModel != null;
  bool get isDownloading => _isDownloading;
  int get receivedBytes => _receivedBytes;
  int get totalBytes =>
      _totalBytes > 0 ? _totalBytes : (model?.totalBytes ?? 0);

  static Future<Directory> _defaultRoot() async {
    final docs = await getApplicationDocumentsDirectory();
    return Directory('${docs.path}/models/asr');
  }

  /// Scans the local model directory and marks a verified download as ready.
  Future<void> refreshLocalStatus() async {
    if (_isDownloading) return;
    try {
      final root = await _rootProvider();
      final found = await _findLocalModel(root);
      if (found != null) {
        _localModel = found.$1;
        _status = AsrModelStatus.ready;
        _error = null;
        _progress = 1;
        _receivedBytes = found.$1.totalBytes;
        _totalBytes = found.$1.totalBytes;
        debugPrint('ASR model ready: ${found.$1.id} (${found.$2.path})');
      } else if (_status != AsrModelStatus.error) {
        _localModel = null;
        _status = AsrModelStatus.notDownloaded;
        _error = null;
        _progress = 0;
        _receivedBytes = 0;
      }
      notifyListeners();
    } catch (error, stack) {
      debugPrint('ASR local model check failed: $error\n$stack');
      if (error is MissingPluginException) {
        // Unit tests / unsupported platforms have no documents directory.
        _localModel = null;
        _status = AsrModelStatus.notDownloaded;
        _error = null;
        notifyListeners();
        return;
      }
      _status = AsrModelStatus.error;
      _error = '检查本地模型失败: $error';
      notifyListeners();
    }
  }

  /// Fetches the server model catalog and returns the preferred model.
  Future<AsrModelInfo> fetchRemoteModel({String? baseUrl}) async {
    final base = _normalizeBaseUrl(baseUrl ?? _baseUrl);
    final uri = Uri.parse('$base/api/speech/models');
    final response = await _client
        .get(uri)
        .timeout(const Duration(seconds: 15));
    if (response.statusCode != 200) {
      throw AsrModelException('获取模型列表失败（HTTP ${response.statusCode}）');
    }
    final decoded = jsonDecode(response.body);
    final rawList =
        decoded is Map && decoded['models'] is List ? decoded['models'] as List : const [];
    final models = rawList
        .whereType<Map>()
        .map((m) => AsrModelInfo.fromJson(Map<String, dynamic>.from(m)))
        .where((m) => m.id.isNotEmpty && m.files.isNotEmpty)
        .toList();
    if (models.isEmpty) {
      throw AsrModelException('服务器暂无可下载的离线模型');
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
    _status = AsrModelStatus.downloading;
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
          throw AsrModelException('模型文件名不合法: ${file.name}');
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
      _remoteModel = remote;
      _status = AsrModelStatus.ready;
      _progress = 1;
      _receivedBytes = remote.totalBytes;
      _error = null;
      notifyListeners();
      return true;
    } catch (error, stack) {
      debugPrint('ASR model download failed: $error\n$stack');
      _status = AsrModelStatus.error;
      _error = error is AsrModelException ? error.message : '模型下载失败: $error';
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
      _status = AsrModelStatus.notDownloaded;
      _progress = 0;
      _error = null;
      _receivedBytes = 0;
      _totalBytes = 0;
    } catch (error, stack) {
      debugPrint('ASR model delete failed: $error\n$stack');
      _status = AsrModelStatus.error;
      _error = '删除模型失败: $error';
    }
    notifyListeners();
  }

  /// Finds a complete model directory, preferring the default model id.
  Future<(AsrModelInfo, Directory)?> _findLocalModel(Directory root) async {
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
  Future<AsrModelInfo?> _loadLocalManifest(Directory dir) async {
    final manifestFile = File('${dir.path}/$manifestFileName');
    if (!await manifestFile.exists()) return null;
    try {
      final decoded = jsonDecode(await manifestFile.readAsString());
      if (decoded is! Map) return null;
      final rawModel = decoded['model'];
      if (rawModel is! Map) return null;
      final info = AsrModelInfo.fromJson(Map<String, dynamic>.from(rawModel));
      if (info.files.isEmpty) return null;
      for (final file in info.files) {
        if (!file.isSafeName) return null;
        final localFile = File('${dir.path}/${file.name}');
        if (!await localFile.exists()) return null;
        if (await localFile.length() != file.size) return null;
      }
      return info;
    } catch (error) {
      debugPrint('ASR local manifest invalid in ${dir.path}: $error');
      return null;
    }
  }

  /// Retries a single model file download, keeping the `.part` for resume.
  Future<void> _downloadFileWithRetries({
    required AsrModelFile file,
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
        debugPrint('ASR file ${file.name} attempt ${attempt + 1} failed: $error');
        if (attempt < maxRetries) {
          await Future<void>.delayed(Duration(milliseconds: 600 * (attempt + 1)));
        }
      }
    }
    throw AsrModelException('下载 ${file.name} 失败: $lastError');
  }

  /// Streams one file to `<name>.part`, resuming with HTTP Range when possible.
  Future<void> _downloadFileOnce({
    required AsrModelFile file,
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
      throw AsrModelException('下载 ${file.name} 失败（HTTP ${streamed.statusCode}）');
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
          throw AsrModelException('${file.name} 文件大小超出预期');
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
      throw AsrModelException('${file.name} 下载不完整（$received/${file.size}）');
    }
    if (lastReported != received) onBytes(received);
    await _commitVerifiedFile(partFile, file);
  }

  /// Verifies the downloaded `.part` checksum and renames it into place.
  Future<void> _commitVerifiedFile(File partFile, AsrModelFile file) async {
    if (!await _matchesHash(partFile, file.sha256)) {
      await partFile.delete();
      throw AsrModelException('${file.name} 校验失败，已删除损坏文件');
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

  Future<bool> _isFileValid(File target, AsrModelFile file) async {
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
      debugPrint('ASR hash check failed for ${file.path}: $error');
      return false;
    }
  }

  Future<void> _writeLocalManifest(Directory modelDir, AsrModelInfo remote) async {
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
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return CloudSyncConfig.defaultBaseUrl;
    return trimmed.replaceAll(RegExp(r'/+$'), '');
  }

  @override
  void dispose() {
    _client.close();
    super.dispose();
  }
}