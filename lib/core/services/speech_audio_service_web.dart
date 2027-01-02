import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:just_audio/just_audio.dart';
import '../models/cloud_provider_config.dart';
import 'local_tts_service.dart';

/// Web implementation of [SpeechAudioService] using [just_audio] with
/// in-memory data URIs / bundled assets (no `dart:io` temp files or `Process`).
class SpeechAudioService {
  SpeechAudioService({http.Client? httpClient})
      : _httpClient = httpClient ?? http.Client();

  final http.Client _httpClient;
  AudioPlayer? _justAudioPlayer;
  bool _isPlaying = false;

  bool get isPlaying => _isPlaying;

  Future<({Uint8List bytes, String ext})> synthesizeFromEdgePort({
    required String text,
    required EdgeTtsConfig config,
    double speed = 1.0,
    String? authToken,
  }) async {
    final uri = Uri.parse(config.endpoint.trim());
    final configuredKey = config.apiKey.trim();
    final cloudToken = authToken?.trim() ?? '';
    final bearer = configuredKey.isNotEmpty ? configuredKey : cloudToken;
    final headers = <String, String>{
      'Content-Type': 'application/json',
      if (bearer.isNotEmpty) 'Authorization': 'Bearer $bearer',
    };

    final lowerPath = uri.path.toLowerCase();
    final isOpenAiStyle = lowerPath.endsWith('/audio/speech') ||
        lowerPath.endsWith('/v1/audio/speech');

    final body = isOpenAiStyle
        ? jsonEncode({
            'model': 'tts-1',
            'input': text,
            'voice': config.voice,
            'speed': speed,
            'response_format': 'mp3',
          })
        : jsonEncode({
            'text': text,
            'voice': config.voice,
            'speed': speed,
            'rate': speed,
          });

    http.Response response = await _httpClient
        .post(uri, headers: headers, body: body)
        .timeout(Duration(seconds: config.timeoutSeconds));

    if (response.statusCode == 405) {
      final getUri = uri.replace(
        queryParameters: {
          ...uri.queryParameters,
          'text': text,
          'voice': config.voice,
          'speed': speed.toString(),
        },
      );
      response = await _httpClient
          .get(getUri, headers: headers)
          .timeout(Duration(seconds: config.timeoutSeconds));
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(
        'Edge TTS 端口返回 HTTP ${response.statusCode}: ${response.body}',
      );
    }

    final bytes = response.bodyBytes;
    if (bytes.isEmpty) {
      throw const FormatException('Edge TTS 端口返回空音频数据');
    }

    final isWav = bytes.length >= 4 &&
        bytes[0] == 0x52 &&
        bytes[1] == 0x49 &&
        bytes[2] == 0x46 &&
        bytes[3] == 0x46;
    return (bytes: bytes, ext: isWav ? 'wav' : 'mp3');
  }

  Future<({bool ok, int bytes, int latencyMs, String message})> testEdgePort(
    EdgeTtsConfig config, {
    String? authToken,
  }) async {
    if (!config.isConfigured) {
      return (
        ok: false,
        bytes: 0,
        latencyMs: 0,
        message: '未配置 Edge TTS 代理地址',
      );
    }
    final sw = Stopwatch()..start();
    try {
      final audio = await synthesizeFromEdgePort(
        text: 'Hello, LinguaPulse Edge TTS is ready.',
        config: config,
        authToken: authToken,
      );
      sw.stop();
      return (
        ok: true,
        bytes: audio.bytes.length,
        latencyMs: sw.elapsedMilliseconds,
        message:
            '连接成功：收到 ${audio.bytes.length} 字节 ${audio.ext.toUpperCase()} 音频（${sw.elapsedMilliseconds}ms）',
      );
    } catch (error) {
      sw.stop();
      return (
        ok: false,
        bytes: 0,
        latencyMs: sw.elapsedMilliseconds,
        message: '连接失败：$error',
      );
    }
  }

  static bool _containsChinese(String text) =>
      RegExp(r'[\u4e00-\u9fff]').hasMatch(text);

  static EdgeTtsConfig _resolveVoiceForText(
    String text,
    EdgeTtsConfig config,
  ) {
    final isChinese = _containsChinese(text);
    final isZhVoice = config.voice.toLowerCase().startsWith('zh-');
    if (isChinese && !isZhVoice) {
      return config.copyWith(voice: 'zh-CN-XiaoxiaoNeural');
    }
    if (!isChinese && isZhVoice) {
      return config.copyWith(voice: 'en-US-AriaNeural');
    }
    return config;
  }

  /// Returns whether audible speech was actually produced (web: throws when
  /// no engine is available so callers can surface the error).
  Future<bool> speakText({
    required String text,
    double speed = 1.0,
    String? audioAssetPath,
    EdgeTtsConfig? edgeTtsConfig,
    String? authToken,
    LocalTtsService? localTtsEngine,
    String? ttsModelDirPath,
  }) async {
    await stop();
    final bool canUseEdgeProxy = edgeTtsConfig != null &&
        edgeTtsConfig.isConfigured &&
        (edgeTtsConfig.enabled || (authToken?.isNotEmpty ?? false));
    if (canUseEdgeProxy) {
      try {
        final audio = await synthesizeFromEdgePort(
          text: text,
          config: _resolveVoiceForText(text, edgeTtsConfig),
          speed: speed,
          authToken: authToken,
        );
        final mime = audio.ext == 'wav' ? 'audio/wav' : 'audio/mpeg';
        final dataUri = Uri.dataFromBytes(audio.bytes, mimeType: mime);
        final player = _justAudioPlayer ??= AudioPlayer();
        _isPlaying = true;
        await player.setAudioSource(AudioSource.uri(dataUri));
        await player.play();
        _isPlaying = false;
        return true;
      } catch (error) {
        _isPlaying = false;
        debugPrint('Edge-TTS Web playback fallback: $error');
      }
    }

    if (audioAssetPath != null && audioAssetPath.isNotEmpty) {
      try {
        final player = _justAudioPlayer ??= AudioPlayer();
        _isPlaying = true;
        await player.setAsset(audioAssetPath);
        await player.setSpeed(speed.clamp(0.5, 2.0));
        await player.play();
        _isPlaying = false;
        return true;
      } catch (_) {
        _isPlaying = false;
      }
    }
    throw Exception('Web 端请启用云端 Edge-TTS 语音服务以朗读句子');
  }

  Future<void> playWavFile(String filePath) async {
    await stop();
    final player = _justAudioPlayer ??= AudioPlayer();
    _isPlaying = true;
    try {
      await player.setAudioSource(AudioSource.uri(Uri.parse(filePath)));
      await player.play();
    } finally {
      _isPlaying = false;
    }
  }

  Future<void> stop() async {
    _isPlaying = false;
    try {
      await _justAudioPlayer?.stop();
    } catch (_) {}
  }

  Future<void> dispose() async {
    await stop();
    await _justAudioPlayer?.dispose();
    _justAudioPlayer = null;
  }
}
