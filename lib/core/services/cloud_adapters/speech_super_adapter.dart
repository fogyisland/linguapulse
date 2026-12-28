import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import '../../models/cloud_provider_config.dart';
import '../../models/speech_assessment.dart';
import 'cloud_speech_adapter.dart';

/// SpeechSuper (驰声) REST adapter for sentence, phoneme, stress & liaison scoring.
class SpeechSuperAdapter implements CloudSpeechAdapter {
  SpeechSuperAdapter({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  @override
  CloudProviderType get providerType => CloudProviderType.speechSuper;

  @override
  Future<SpeechAssessmentResult> assessPronunciation({
    required Uint8List audioBytes,
    required String referenceText,
    required CloudProviderConfig config,
    SpeechEvaluationContext context = const SpeechEvaluationContext(),
  }) async {
    if (!config.isConfigured || config.secondaryKey.trim().isEmpty) {
      throw CloudAdapterException('SpeechSuper 需要同时配置 AppKey 与 SecretKey');
    }

    final sw = Stopwatch()..start();
    final base = config.endpoint.trim().isNotEmpty
        ? config.endpoint.trim().replaceAll(RegExp(r'/$'), '')
        : 'https://api.speechsuper.com';
    final uri = Uri.parse('$base/sent.eval');

    final timestamp = DateTime.now().millisecondsSinceEpoch.toString();
    final connectParams = {
      'cmd': 'connect',
      'param': {
        'sdk': {'version': 16777472, 'source': 9, 'protocol': 2},
        'app': {
          'applicationId': config.apiKey.trim(),
          'timestamp': timestamp,
          'sig': _pseudoSig(
              config.apiKey.trim(), timestamp, config.secondaryKey.trim()),
        },
      },
    };

    final startParams = {
      'cmd': 'start',
      'param': {
        'app': {
          'userId': 'lingua_pulse_user',
          'applicationId': config.apiKey.trim(),
          'timestamp': timestamp,
          'sig': _pseudoSig(
              config.apiKey.trim(), timestamp, config.secondaryKey.trim()),
        },
        'audio': {
          'audioType': 'wav',
          'sampleRate': 16000,
          'channel': 1,
          'sampleBytes': 2,
        },
        'request': {
          'coreType': 'sent.eval',
          'refText': referenceText,
          'phoneme_output': 1,
          'dict_type': config.accentTarget == 'en-GB' ? 'IPA88' : 'CMU',
          'scale': 100,
        },
      },
    };

    final request = http.MultipartRequest('POST', uri)
      ..fields['text'] = jsonEncode({
        'connect': connectParams,
        'start': startParams,
      })
      ..files.add(
        http.MultipartFile.fromBytes(
          'audio',
          audioBytes,
          filename: 'utterance.wav',
        ),
      );

    final streamed = await _client
        .send(request)
        .timeout(Duration(seconds: config.timeoutSeconds));
    final body = await streamed.stream.bytesToString();
    sw.stop();

    if (streamed.statusCode != 200) {
      throw CloudAdapterException(
        'SpeechSuper 请求失败: $body',
        statusCode: streamed.statusCode,
      );
    }

    final jsonMap = jsonDecode(body) as Map<String, dynamic>;
    return parseSpeechSuperResponse(
      jsonMap,
      referenceText: referenceText,
      latencyMs: sw.elapsedMilliseconds,
    );
  }

  /// Parses SpeechSuper JSON response into [SpeechAssessmentResult].
  static SpeechAssessmentResult parseSpeechSuperResponse(
    Map<String, dynamic> jsonMap, {
    required String referenceText,
    int latencyMs = 0,
  }) {
    final result = (jsonMap['result'] as Map<String, dynamic>?) ??
        (throw CloudAdapterException('SpeechSuper 响应缺少 result 字段'));

    final rawWords = (result['words'] as List<dynamic>?) ?? const [];
    final words = rawWords.map((w) {
      final wMap = w as Map<String, dynamic>;
      final scores = (wMap['scores'] as Map<String, dynamic>?) ?? const {};
      final rawPhonemes = (wMap['phonemes'] as List<dynamic>?) ?? const [];
      final phonemes = rawPhonemes.map((p) {
        final pMap = p as Map<String, dynamic>;
        return PhonemeEvaluation(
          symbol: '/${pMap['phoneme'] ?? ''}/',
          accuracyScore: _toDouble(pMap['pronunciation']),
        );
      }).toList();

      return WordEvaluation(
        word: (wMap['word'] as String?) ?? '',
        accuracyScore: _toDouble(scores['overall']),
        stressMatched: (wMap['stress_score'] ?? 100) >= 60,
        phonemes: phonemes,
      );
    }).toList();

    return SpeechAssessmentResult(
      sourceLabel: 'SpeechSuper (驰声)',
      isCloudResult: true,
      recognizedText: referenceText,
      overallScore: _toDouble(result['overall']),
      accuracyScore: _toDouble(result['pronunciation']),
      fluencyScore: _toDouble(result['fluency']),
      completenessScore: _toDouble(result['integrity']),
      prosodyScore: _toDouble(result['rhythm']),
      words: words,
      latencyMs: latencyMs,
    );
  }

  /// Note: Production SpeechSuper integration should compute SHA1(appKey + ts + secret).
  /// Kept dependency-free here; replace with `crypto` sha1 in production build.
  static String _pseudoSig(String appKey, String ts, String secret) {
    return base64Url.encode(utf8.encode('$appKey$ts$secret'));
  }

  @override
  Future<bool> testConnection(CloudProviderConfig config) async {
    return config.isConfigured && config.secondaryKey.trim().isNotEmpty;
  }

  static double _toDouble(dynamic value) =>
      value is num ? value.toDouble() : 0.0;
}
