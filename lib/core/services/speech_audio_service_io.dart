import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:just_audio/just_audio.dart';
import 'package:path_provider/path_provider.dart';
import '../models/cloud_provider_config.dart';
import 'local_tts_service.dart';
import 'system_tts_service.dart';

/// Cross-platform audio service for lesson sentence TTS playback (Dictation),
/// cloud Edge-TTS proxy synthesis, and user recording WAV replay
/// (Pronunciation).
///
/// Priority for [speakText]:
/// 1. If [edgeTtsConfig] is enabled in the local settings, requests audio
///    from the server-side Edge-TTS gateway (OpenAI `/v1/audio/speech`),
///    authenticating with the config key or the cloud account token, saves
///    to a temp file, and plays MP3/WAV.
/// 2. Falls back to the on-device Kokoro neural voice when the offline model
///    is installed ([localTtsEngine] + [ttsModelDirPath]).
/// 3. Falls back automatically to Windows `System.Speech.Synthesis` offline TTS
///    (or [audioAssetPath] on mobile) when both are disabled or unreachable.
class SpeechAudioService {
  SpeechAudioService({http.Client? httpClient})
      : _httpClient = httpClient ?? http.Client();

  final http.Client _httpClient;
  final SystemTtsService _systemTts = SystemTtsService();
  Process? _activeProcess;
  AudioPlayer? _justAudioPlayer;
  bool _isPlaying = false;
  int _playbackGen = 0;

  bool get isPlaying => _isPlaying;

  /// Synthesizes [text] via the Edge-TTS gateway and returns raw audio bytes
  /// plus detected extension (`'wav'` or `'mp3'`).
  ///
  /// [authToken] is the cloud account token used as a fallback bearer
  /// credential when the local Edge TTS access key ([EdgeTtsConfig.apiKey])
  /// is empty.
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
      throw HttpException(
        'Edge TTS 端口返回 HTTP ${response.statusCode}: ${response.body}',
      );
    }

    final bytes = response.bodyBytes;
    if (bytes.isEmpty) {
      throw const FormatException('Edge TTS 端口返回空音频数据');
    }

    final isWav = bytes.length >= 4 &&
        bytes[0] == 0x52 && // R
        bytes[1] == 0x49 && // I
        bytes[2] == 0x46 && // F
        bytes[3] == 0x46; // F
    return (bytes: bytes, ext: isWav ? 'wav' : 'mp3');
  }

  /// Tests connectivity to the Edge-TTS gateway.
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
      final result = await synthesizeFromEdgePort(
        text: 'Hello, Edge TTS port is ready.',
        config: config,
        authToken: authToken,
      );
      sw.stop();
      return (
        ok: true,
        bytes: result.bytes.length,
        latencyMs: sw.elapsedMilliseconds,
        message:
            'Edge TTS 代理测试成功！收到 ${result.bytes.length} 字节 ${result.ext.toUpperCase()} 音频 (${sw.elapsedMilliseconds}ms)',
      );
    } catch (e) {
      sw.stop();
      return (
        ok: false,
        bytes: 0,
        latencyMs: sw.elapsedMilliseconds,
        message: 'Edge TTS 代理连接失败: $e',
      );
    }
  }

  /// Speaks [text] at [speed] (0.75x - 1.25x) and awaits completion or [stop].
  ///
  /// When [edgeTtsConfig] is enabled the audio is fetched through the server
  /// Edge-TTS proxy; otherwise (or on failure) the offline voice is used. When
  /// [localTtsEngine] and [ttsModelDirPath] are provided the on-device Kokoro
  /// neural voice takes priority over the platform system TTS engine.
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

  /// Returns whether audible speech was actually produced. False means every
  /// engine failed (callers can surface a hint instead of leaving silence).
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
    final gen = ++_playbackGen;
    _isPlaying = true;

    try {
      final bool isChinese = _containsChinese(text);
      // Cloud voice is available when explicitly enabled in the settings OR
      // when the user is signed in to a cloud account (the server accepts the
      // account token as credentials), so a fresh install only needs a login
      // for real neural playback instead of a manual setup detour.
      final bool canUseEdgeProxy = edgeTtsConfig != null &&
          edgeTtsConfig.isConfigured &&
          (edgeTtsConfig.enabled || (authToken?.isNotEmpty ?? false));
      if (canUseEdgeProxy) {
        try {
          final synth = await synthesizeFromEdgePort(
            text: text,
            config: _resolveVoiceForText(text, edgeTtsConfig),
            speed: speed,
            authToken: authToken,
          );
          if (!_isPlaying || gen != _playbackGen) return false;
          final tempDir = await getTemporaryDirectory();
          if (!_isPlaying || gen != _playbackGen) return false;
          final file = File(
              '${tempDir.path}/edge_tts_playback_$gen.${synth.ext}');
          await file.writeAsBytes(synth.bytes, flush: true);
          if (!_isPlaying || gen != _playbackGen) return false;
          await _playAudioFileInternal(file.path, isWav: synth.ext == 'wav');
          return true;
        } catch (error) {
          // Graceful fallback to local offline TTS when the proxy fails.
          debugPrint('LinguaPulse Edge TTS proxy failed, using offline voice: $error');
        }
      }

      // On-device neural voice (Kokoro via sherpa-onnx) once the offline
      // model is downloaded; Kokoro is English-only, so skip it for Chinese
      // text so Chinese falls through to the Chinese system TTS engine.
      if (!isChinese && localTtsEngine != null && ttsModelDirPath != null) {
        try {
          final tempDir = await getTemporaryDirectory();
          if (!_isPlaying || gen != _playbackGen) return false;
          final wav = await localTtsEngine.synthesizeFromModelDir(
            text,
            modelDirPath: ttsModelDirPath,
            outputDirPath: '${tempDir.path}${Platform.pathSeparator}tts_local',
            speed: speed,
          );
          if (!_isPlaying || gen != _playbackGen) return false;
          if (wav != null) {
            await _playAudioFileInternal(wav.path, isWav: true);
            return true;
          }
        } catch (error) {
          debugPrint('LinguaPulse local Kokoro TTS failed: $error');
        }
      }

      if (!kIsWeb && Platform.isWindows) {
        final b64 = base64Encode(utf8.encode(text));
        final rate = ((speed - 1.0) * 10).round().clamp(-5, 5);
        final cultureName = isChinese ? 'zh-CN' : 'en-US';
        final script = '''
Add-Type -AssemblyName System.Speech
\$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  \$culture = [System.Globalization.CultureInfo]::GetCultureInfo('$cultureName')
  \$synth.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet, [System.Speech.Synthesis.VoiceAge]::NotSet, 0, \$culture)
} catch {}
\$synth.Rate = $rate
\$text = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('$b64'))
\$synth.Speak(\$text)
\$synth.Dispose()
''';
        _activeProcess = await Process.start(
          'powershell',
          ['-NoProfile', '-NonInteractive', '-Command', script],
        );
        await _activeProcess!.exitCode;
        _activeProcess = null;
        return true;
      } else if (audioAssetPath != null && audioAssetPath.isNotEmpty) {
        _justAudioPlayer ??= AudioPlayer();
        await _justAudioPlayer!.setAsset(audioAssetPath);
        await _justAudioPlayer!.setSpeed(speed);
        await _justAudioPlayer!.play();
        return true;
      } else if (!kIsWeb && (Platform.isAndroid || Platform.isIOS)) {
        // Real offline voice through the platform system TTS engine; falls
        // back to a silent wait when the engine is unavailable (e.g. missing
        // English voice data) so dictation timing still works.
        final bool spoken = await _systemTts.speak(
          text,
          speed: speed,
          language: isChinese ? 'zh-CN' : 'en-US',
        );
        if (!spoken) {
          final durationMs = (2600 / speed).round();
          await Future<void>.delayed(Duration(milliseconds: durationMs));
        }
        return spoken;
      } else {
        final durationMs = (2600 / speed).round();
        await Future<void>.delayed(Duration(milliseconds: durationMs));
        return false;
      }
    } catch (error) {
      debugPrint('LinguaPulse local audio playback failed: $error');
      final durationMs = (2400 / speed).round();
      await Future<void>.delayed(Duration(milliseconds: durationMs));
      return false;
    } finally {
      _isPlaying = false;
    }
  }

  /// Plays a local WAV file (e.g. user's recorded utterance) and awaits completion.
  Future<void> playWavFile(String filePath) async {
    await stop();
    if (!File(filePath).existsSync()) return;
    _isPlaying = true;
    try {
      await _playAudioFileInternal(filePath, isWav: true);
    } finally {
      _isPlaying = false;
    }
  }

  Future<void> _playAudioFileInternal(
    String filePath, {
    required bool isWav,
  }) async {
    if (!kIsWeb && Platform.isWindows) {
      final b64Path = base64Encode(utf8.encode(filePath));
      final script = isWav
          ? '''
\$path = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('$b64Path'))
\$player = New-Object System.Media.SoundPlayer(\$path)
\$player.PlaySync()
\$player.Dispose()
'''
          : '''
Add-Type -AssemblyName PresentationCore
\$path = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('$b64Path'))
\$player = New-Object System.Windows.Media.MediaPlayer
\$player.Open([Uri]::new(\$path))
\$player.Play()
\$waited = 0
while (-not \$player.NaturalDuration.HasTimeSpan -and \$waited -lt 3000) {
  Start-Sleep -Milliseconds 50
  \$waited += 50
}
if (\$player.NaturalDuration.HasTimeSpan) {
  \$ms = [int]\$player.NaturalDuration.TimeSpan.TotalMilliseconds + 150
  Start-Sleep -Milliseconds \$ms
} else {
  Start-Sleep -Milliseconds 3000
}
\$player.Stop()
\$player.Close()
''';
      _activeProcess = await Process.start(
        'powershell',
        ['-NoProfile', '-NonInteractive', '-Command', script],
      );
      await _activeProcess!.exitCode;
      _activeProcess = null;
    } else {
      _justAudioPlayer ??= AudioPlayer();
      await _justAudioPlayer!.setFilePath(filePath);
      await _justAudioPlayer!.play();
    }
  }

  /// Stops any ongoing TTS or audio playback immediately.
  Future<void> stop() async {
    _isPlaying = false;
    await _systemTts.stop();
    final proc = _activeProcess;
    _activeProcess = null;
    if (proc != null) {
      try {
        proc.kill();
      } catch (_) {}
    }
    if (_justAudioPlayer != null) {
      try {
        await _justAudioPlayer!.stop();
      } catch (_) {}
    }
  }

  Future<void> dispose() async {
    await stop();
    await _justAudioPlayer?.dispose();
    _justAudioPlayer = null;
  }
}
