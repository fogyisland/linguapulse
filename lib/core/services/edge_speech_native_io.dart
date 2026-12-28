import 'dart:ffi';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'package:sherpa_onnx/sherpa_onnx.dart' as sherpa;

/// Native (IO) sherpa-onnx recognizer bridge for on-device ASR.
class EdgeSpeechNativeBridge {
  EdgeSpeechNativeBridge({required this.requiredModelFiles});

  final List<String> requiredModelFiles;

  sherpa.OfflineRecognizer? _recognizer;
  bool _initialized = false;
  bool _loading = false;
  bool _bindingsReady = false;
  bool _hasLocalModelFiles = false;
  String? _lastError;
  String? _activeModelDir;

  bool get isInitialized => _initialized;
  bool get hasLocalModelFiles => _hasLocalModelFiles;
  bool get isReady => _recognizer != null && _hasLocalModelFiles;
  String? get lastError => _lastError;
  String? get activeModelDir => _activeModelDir;

  Future<void> initialize({bool force = false}) async {
    if (_loading || (_initialized && !force)) return;
    _loading = true;
    try {
      if (!_bindingsReady) {
        _pinBundledWindowsOnnxRuntime();
        sherpa.initBindings();
        _bindingsReady = true;
      }
      final modelDir = await _findModelDirectory();
      if (modelDir == null) {
        release();
        _activeModelDir = null;
        _lastError = '未找到已下载的离线识别模型';
        return;
      }
      final recognizer = await _createRecognizer(modelDir);
      release();
      _recognizer = recognizer;
      _hasLocalModelFiles = true;
      _activeModelDir = modelDir.path;
      _lastError = null;
    } catch (error, stack) {
      debugPrint('EdgeSpeechEngine initialize failed: $error\n$stack');
      release();
      _activeModelDir = null;
      _lastError = error.toString();
    } finally {
      _loading = false;
      _initialized = true;
    }
  }

  Future<void> reload() async {
    release();
    _initialized = false;
    await initialize(force: true);
  }

  Future<String> transcribe(Float32List pcmFloatSamples) async {
    if (!_initialized) await initialize();
    final recognizer = _recognizer;
    if (recognizer == null || pcmFloatSamples.isEmpty) return '';
    sherpa.OfflineStream? stream;
    try {
      stream = recognizer.createStream();
      stream.acceptWaveform(samples: pcmFloatSamples, sampleRate: 16000);
      recognizer.decode(stream);
      return recognizer.getResult(stream).text.trim();
    } catch (error, stack) {
      debugPrint('EdgeSpeechEngine transcribe failed: $error\n$stack');
      _lastError = error.toString();
      return '';
    } finally {
      stream?.free();
    }
  }

  void release() {
    _recognizer?.free();
    _recognizer = null;
    _hasLocalModelFiles = false;
  }

  Future<Directory?> _findModelDirectory() async {
    final docsDir = await getApplicationDocumentsDirectory();
    final root = Directory('${docsDir.path}/models/asr');
    if (!await root.exists()) return null;
    if (await _hasRequiredFiles(root)) return root;
    final dirs = <Directory>[];
    await for (final entity in root.list(followLinks: false)) {
      if (entity is Directory) dirs.add(entity);
    }
    dirs.sort((a, b) => a.path.compareTo(b.path));
    for (final dir in dirs) {
      if (await _hasRequiredFiles(dir)) return dir;
    }
    return null;
  }

  Future<bool> _hasRequiredFiles(Directory dir) async {
    for (final name in requiredModelFiles) {
      final file = File('${dir.path}/$name');
      if (!await file.exists() || await file.length() == 0) return false;
    }
    return true;
  }

  /// Pins the ONNX Runtime bundled next to the Windows executable before
  /// sherpa-onnx loads its native library.
  void _pinBundledWindowsOnnxRuntime() {
    if (!Platform.isWindows) return;
    final exeDir = File(Platform.resolvedExecutable).parent;
    final bundled = File(
      '${exeDir.path}${Platform.pathSeparator}onnxruntime.dll',
    );
    if (!bundled.existsSync()) return;
    try {
      DynamicLibrary.open(bundled.path);
    } catch (error, stack) {
      debugPrint('EdgeSpeechEngine pin onnxruntime failed: $error\n$stack');
    }
  }

  Future<sherpa.OfflineRecognizer> _createRecognizer(Directory dir) async {
    final config = sherpa.OfflineRecognizerConfig(
      model: sherpa.OfflineModelConfig(
        moonshine: sherpa.OfflineMoonshineModelConfig(
          preprocessor: '${dir.path}/preprocess.onnx',
          encoder: '${dir.path}/encode.int8.onnx',
          uncachedDecoder: '${dir.path}/uncached_decode.int8.onnx',
          cachedDecoder: '${dir.path}/cached_decode.int8.onnx',
        ),
        tokens: '${dir.path}/tokens.txt',
        numThreads: 2,
        provider: 'cpu',
      ),
    );
    return sherpa.OfflineRecognizer.createAsync(config);
  }
}
