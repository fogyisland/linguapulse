import 'dart:typed_data';

/// Web stub for [EdgeSpeechNativeBridge]: offline sherpa-onnx FFI is not
/// available in browsers, so callers fall back to cloud assessment.
class EdgeSpeechNativeBridge {
  EdgeSpeechNativeBridge({required this.requiredModelFiles});

  final List<String> requiredModelFiles;
  bool _initialized = false;

  bool get isInitialized => _initialized;
  bool get hasLocalModelFiles => false;
  bool get isReady => false;
  String? get lastError => 'Web 端不支持本地离线语音识别，请使用云端评测';
  String? get activeModelDir => null;

  Future<void> initialize({bool force = false}) async {
    _initialized = true;
  }

  Future<void> reload() async {
    _initialized = true;
  }

  Future<String> transcribe(Float32List pcmFloatSamples) async => '';

  void release() {}
}
