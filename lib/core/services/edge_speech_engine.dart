import 'dart:ffi';
import 'dart:io';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'package:sherpa_onnx/sherpa_onnx.dart' as sherpa;

import '../models/speech_assessment.dart';

/// On-device speech engine powered by sherpa-onnx (Moonshine ASR) with local
/// Levenshtein + phonetic alignment scoring.
class EdgeSpeechEngine {
  static const List<String> requiredModelFiles = [
    'preprocess.onnx',
    'encode.int8.onnx',
    'uncached_decode.int8.onnx',
    'cached_decode.int8.onnx',
    'tokens.txt',
  ];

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

  /// Loads sherpa-onnx bindings and the first complete model under
  /// `<appDocuments>/models/asr/`.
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
        _releaseRecognizer();
        _activeModelDir = null;
        _lastError = '未找到已下载的离线识别模型';
        return;
      }
      final recognizer = await _createRecognizer(modelDir);
      _releaseRecognizer();
      _recognizer = recognizer;
      _hasLocalModelFiles = true;
      _activeModelDir = modelDir.path;
      _lastError = null;
    } catch (error, stack) {
      debugPrint('EdgeSpeechEngine initialize failed: $error\n$stack');
      _releaseRecognizer();
      _activeModelDir = null;
      _lastError = error.toString();
    } finally {
      _loading = false;
      _initialized = true;
    }
  }

  /// Reloads the model after the ASR package was downloaded or deleted.
  Future<void> reload() async {
    _releaseRecognizer();
    _initialized = false;
    await initialize(force: true);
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
  ///
  /// Windows 11 ships an older `onnxruntime.dll` (1.17) in System32, while
  /// sherpa-onnx 2.x requires ORT API version 28. If the system copy is
  /// resolved first (for example under the "prefer System32 images"
  /// mitigation), the native load fails; opening the bundled DLL by absolute
  /// path forces Windows to reuse it for sherpa-onnx's import instead.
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

  /// Builds the Moonshine recognizer off the UI isolate: sherpa-onnx 2.x runs
  /// the native create call in a short-lived isolate, so loading the ~124 MB
  /// model no longer freezes the frame loop while it initializes.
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

  /// Recognizes speech from 16kHz mono normalized [-1, 1] samples.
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

  /// Evaluates spoken [pcmFloatSamples] locally (ASR + transcript scoring).
  ///
  /// When [simulatedTranscript] is supplied, the transcript is echoed back as
  /// an explicitly labelled demo result (used by the "模拟评测" button). Real
  /// evaluations never fall back to [referenceText] as a recognized result.
  Future<SpeechAssessmentResult> assessLocally({
    required Float32List pcmFloatSamples,
    required String referenceText,
    String? simulatedTranscript,
  }) async {
    final sw = Stopwatch()..start();
    if (simulatedTranscript != null) {
      sw.stop();
      final base = scoreTranscriptLocally(
        recognizedText: simulatedTranscript,
        referenceText: referenceText,
        hasModelWeights: isReady,
        latencyMs: sw.elapsedMilliseconds,
      );
      return SpeechAssessmentResult(
        sourceLabel: '模拟评测（演示，未使用真实录音）',
        isCloudResult: false,
        recognizedText: base.recognizedText,
        overallScore: base.overallScore,
        accuracyScore: base.accuracyScore,
        fluencyScore: base.fluencyScore,
        completenessScore: base.completenessScore,
        prosodyScore: base.prosodyScore,
        words: base.words,
        coachingTip: '这是模拟评测演示结果；真实评测请点击麦克风跟读录音。',
        latencyMs: base.latencyMs,
      );
    }
    if (!_initialized) await initialize();
    final recognizedText = await transcribe(pcmFloatSamples);
    sw.stop();
    if (!isReady) {
      return _modelMissingResult(referenceText, sw.elapsedMilliseconds);
    }
    return scoreTranscriptLocally(
      recognizedText: recognizedText,
      referenceText: referenceText,
      hasModelWeights: true,
      latencyMs: sw.elapsedMilliseconds,
    );
  }

  static SpeechAssessmentResult _modelMissingResult(
    String referenceText,
    int latencyMs,
  ) {
    final words = _tokenize(referenceText)
        .map((word) => WordEvaluation(
              word: word,
              accuracyScore: 0,
              errorType: 'Omission',
              phonemes: _estimatePhonemes(word, 0),
            ))
        .toList();
    return SpeechAssessmentResult(
      sourceLabel: '端侧本地引擎 (未下载模型)',
      isCloudResult: false,
      recognizedText: '',
      overallScore: 0,
      accuracyScore: 0,
      fluencyScore: 0,
      completenessScore: 0,
      prosodyScore: 0,
      words: words,
      coachingTip: '尚未下载离线语音识别模型。请在「我的」或评测页点击「下载离线模型」，或切换为云端评测。',
      latencyMs: latencyMs,
    );
  }

  /// Computes word-level & estimated phoneme-level scores locally using
  /// normalized token alignment and edit distance.
  static SpeechAssessmentResult scoreTranscriptLocally({
    required String recognizedText,
    required String referenceText,
    bool hasModelWeights = false,
    int latencyMs = 12,
  }) {
    final targetWords = _tokenize(referenceText);
    final spokenWords = _tokenize(recognizedText);

    final wordEvaluations = <WordEvaluation>[];
    var scoreSum = 0.0;
    var matchedCount = 0;

    for (var i = 0; i < targetWords.length; i++) {
      final target = targetWords[i];
      final spoken = i < spokenWords.length ? spokenWords[i] : '';
      final sim = _similarity(target, spoken);
      final score = (sim * 100).clamp(0.0, 100.0);
      if (score >= 70) matchedCount++;
      scoreSum += score;

      wordEvaluations.add(
        WordEvaluation(
          word: target,
          accuracyScore: score,
          errorType: spoken.isEmpty
              ? 'Omission'
              : (score < 60 ? 'Mispronunciation' : 'None'),
          phonemes: _estimatePhonemes(target, score),
        ),
      );
    }

    final avgScore =
        targetWords.isEmpty ? 0.0 : (scoreSum / targetWords.length);
    final completeness = targetWords.isEmpty
        ? 0.0
        : ((matchedCount / targetWords.length) * 100).clamp(0.0, 100.0);
    final hasSpeech = spokenWords.isNotEmpty;

    return SpeechAssessmentResult(
      sourceLabel: hasModelWeights ? '端侧 sherpa-onnx (离线)' : '端侧本地引擎 (轻量预估)',
      isCloudResult: false,
      recognizedText: recognizedText,
      overallScore: avgScore,
      accuracyScore: avgScore,
      fluencyScore: hasSpeech ? (avgScore * 0.95).clamp(0.0, 100.0) : 0.0,
      completenessScore: completeness,
      prosodyScore: hasSpeech ? (avgScore * 0.9).clamp(0.0, 100.0) : 0.0,
      words: wordEvaluations,
      coachingTip: _buildCoachingTip(
        hasSpeech: hasSpeech,
        hasModelWeights: hasModelWeights,
      ),
      latencyMs: latencyMs,
    );
  }

  static String _buildCoachingTip({
    required bool hasSpeech,
    required bool hasModelWeights,
  }) {
    if (!hasSpeech) {
      return '未识别到有效语音内容，请靠近麦克风并清晰跟读整句后重试。';
    }
    if (hasModelWeights) {
      return '端侧实时初筛完成；如需深度音素与语调诊断，可开启端云混合模式。';
    }
    return '未检测到本地 ONNX 模型包，当前使用端侧轻量对齐预估；可在「我的」中下载离线模型或配置云端 API 获取音素级精评。';
  }

  static List<String> _tokenize(String text) {
    return text
        .toLowerCase()
        .replaceAll(RegExp(r"[^\w\s']"), '')
        .split(RegExp(r'\s+'))
        .where((w) => w.isNotEmpty)
        .toList();
  }

  static double _similarity(String a, String b) {
    if (a.isEmpty && b.isEmpty) return 1.0;
    if (a.isEmpty || b.isEmpty) return 0.0;
    final dist = _levenshtein(a, b);
    return 1.0 - (dist / max(a.length, b.length));
  }

  static int _levenshtein(String s, String t) {
    final m = s.length;
    final n = t.length;
    final dp = List.generate(m + 1, (_) => List<int>.filled(n + 1, 0));
    for (var i = 0; i <= m; i++) {
      dp[i][0] = i;
    }
    for (var j = 0; j <= n; j++) {
      dp[0][j] = j;
    }
    for (var i = 1; i <= m; i++) {
      for (var j = 1; j <= n; j++) {
        final cost = s[i - 1] == t[j - 1] ? 0 : 1;
        dp[i][j] = min(
          min(dp[i - 1][j] + 1, dp[i][j - 1] + 1),
          dp[i - 1][j - 1] + cost,
        );
      }
    }
    return dp[m][n];
  }

  static List<PhonemeEvaluation> _estimatePhonemes(String word, double score) {
    if (word.isEmpty) return const [];
    final chars = word.split('');
    return chars
        .take(4)
        .map((c) => PhonemeEvaluation(symbol: '/$c/', accuracyScore: score))
        .toList();
  }

  void _releaseRecognizer() {
    _recognizer?.free();
    _recognizer = null;
    _hasLocalModelFiles = false;
  }

  void dispose() {
    _releaseRecognizer();
  }
}