import 'dart:ffi';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:sherpa_onnx/sherpa_onnx.dart' as sherpa;

/// On-device neural TTS through sherpa-onnx (Kokoro int8 multi-lang English
/// subset), used as the fallback voice between the cloud Edge-TTS proxy and
/// the platform system TTS engine.
///
/// The model files are managed by [TtsModelManager] under
/// `<appDocuments>/models/tts/<modelId>/`; this service only wraps synthesis.
/// All paths are passed as plain strings so the conditional-import web stub
/// can share the same interface without dart:io.
class LocalTtsService extends ChangeNotifier {
  LocalTtsService({this.numThreads = 2, this.voiceId = 0});

  final int numThreads;

  /// Kokoro speaker id (voices.bin packs 100+ speakers; 0 = bundle default).
  final int voiceId;

  sherpa.OfflineTts? _tts;
  bool _bindingsReady = false;
  bool _loading = false;
  bool _initialized = false;
  String? _activeModelDir;
  String? _lastError;

  bool get isReady => _tts != null && _activeModelDir != null;
  bool get isLoading => _loading;
  String? get lastError => _lastError;
  String? get activeModelDir => _activeModelDir;

  int get sampleRate => _tts?.sampleRate ?? 0;

  /// Whether the engine has been initialized at least once (diagnostics).
  bool get wasInitialized => _initialized;

  /// Loads the Kokoro model from [modelDirPath]; safe to call repeatedly.
  Future<bool> ensureLoaded(String modelDirPath) async {
    if (_loading) return false;
    if (isReady && _activeModelDir == modelDirPath) return true;
    _loading = true;
    try {
      final missing = await _missingFiles(modelDirPath);
      if (missing.isNotEmpty) {
        _lastError = '模型文件缺失: ${missing.join(', ')}';
        return false;
      }
      if (!_bindingsReady) {
        _pinBundledWindowsOnnxRuntime();
        sherpa.initBindings();
        _bindingsReady = true;
      }
      final tts = _createTts(modelDirPath);
      await _freeCurrent();
      _tts = tts;
      _activeModelDir = modelDirPath;
      _lastError = null;
      _initialized = true;
      debugPrint('LocalTtsService ready: $modelDirPath');
      return true;
    } catch (error, stack) {
      debugPrint('LocalTtsService load failed: $error\n$stack');
      await _freeCurrent();
      _activeModelDir = null;
      _lastError = error.toString();
      return false;
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  /// Synthesizes [text] into a WAV file under [outputDirPath]; returns null
  /// on failure (caller falls back to the next voice in the chain).
  Future<File?> synthesize(
    String text, {
    required String outputDirPath,
    double speed = 1.0,
    String fileName = 'local_tts_playback.wav',
  }) async {
    final tts = _tts;
    if (tts == null) return null;
    try {
      final audio = tts.generate(text: text, sid: voiceId, speed: speed);
      final samples = audio.samples;
      if (samples.isEmpty) {
        debugPrint('LocalTtsService produced no samples');
        return null;
      }
      final dir = Directory(outputDirPath);
      if (!await dir.exists()) await dir.create(recursive: true);
      final file = File('${dir.path}/$fileName');
      final ok = sherpa.writeWave(
        filename: file.path,
        samples: samples,
        sampleRate: audio.sampleRate,
      );
      if (!ok) {
        debugPrint('LocalTtsService writeWave failed');
        return null;
      }
      return file;
    } catch (error, stack) {
      debugPrint('LocalTtsService synthesize failed: $error\n$stack');
      _lastError = error.toString();
      return null;
    }
  }

  /// Loads and synthesizes in one call; returns the WAV file or null.
  Future<File?> synthesizeFromModelDir(
    String text, {
    required String modelDirPath,
    required String outputDirPath,
    double speed = 1.0,
  }) async {
    if (!isReady || _activeModelDir != modelDirPath) {
      final ok = await ensureLoaded(modelDirPath);
      if (!ok) return null;
    }
    return synthesize(text, outputDirPath: outputDirPath, speed: speed);
  }

  /// Releases the native engine (model files stay on disk).
  Future<void> unload() async {
    await _freeCurrent();
    _initialized = false;
    _activeModelDir = null;
    notifyListeners();
  }

  String _modelFile(String modelDirPath, String name) =>
      '$modelDirPath${Platform.pathSeparator}$name';

  sherpa.OfflineTts _createTts(String modelDirPath) {
    return sherpa.OfflineTts(
      sherpa.OfflineTtsConfig(
        model: sherpa.OfflineTtsModelConfig(
          kokoro: sherpa.OfflineTtsKokoroModelConfig(
            model: _modelFile(modelDirPath, 'model.int8.onnx'),
            voices: _modelFile(modelDirPath, 'voices.bin'),
            tokens: _modelFile(modelDirPath, 'tokens.txt'),
            lexicon: _modelFile(modelDirPath, 'lexicon-us-en.txt'),
            lang: 'en',
          ),
          numThreads: numThreads,
          debug: false,
          provider: 'cpu',
        ),
        maxNumSentences: 1,
      ),
    );
  }

  Future<List<String>> _missingFiles(String modelDirPath) async {
    const required = [
      'model.int8.onnx',
      'voices.bin',
      'tokens.txt',
      'lexicon-us-en.txt',
    ];
    final missing = <String>[];
    for (final name in required) {
      final file = File(_modelFile(modelDirPath, name));
      if (!await file.exists() || await file.length() == 0) {
        missing.add(name);
      }
    }
    return missing;
  }

  /// Pins the ONNX Runtime bundled next to the Windows executable before
  /// sherpa-onnx loads its native library (same dance as the ASR bridge).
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
      debugPrint('LocalTtsService pin onnxruntime failed: $error\n$stack');
    }
  }

  Future<void> _freeCurrent() async {
    final tts = _tts;
    _tts = null;
    if (tts == null) return;
    try {
      tts.free();
    } catch (error) {
      debugPrint('LocalTtsService free failed: $error');
    }
  }

  @override
  void dispose() {
    _freeCurrent();
    super.dispose();
  }
}
