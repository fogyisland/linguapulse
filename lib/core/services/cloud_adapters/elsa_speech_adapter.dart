import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import '../../models/cloud_provider_config.dart';
import '../../models/speech_assessment.dart';
import 'cloud_speech_adapter.dart';

/// ELSA Speak API adapter for non-native accent & CEFR/IELTS-aligned scoring.
class ElsaSpeechAdapter implements CloudSpeechAdapter {
  ElsaSpeechAdapter({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  @override
  CloudProviderType get providerType => CloudProviderType.elsaApi;

  @override
  Future<SpeechAssessmentResult> assessPronunciation({
    required Uint8List audioBytes,
    required String referenceText,
    required CloudProviderConfig config,
    SpeechEvaluationContext context = const SpeechEvaluationContext(),
  }) async {
    if (!config.isConfigured) {
      throw CloudAdapterException('ELSA API Token 未配置');
    }

    final sw = Stopwatch()..start();
    final uri = Uri.parse(
      config.endpoint.trim().isNotEmpty
          ? config.endpoint.trim()
          : 'https://api.elsanow.io/api/v1/score_audio',
    );

    final request = http.MultipartRequest('POST', uri)
      ..headers['Authorization'] = 'ELSA ${config.apiKey.trim()}'
      ..fields['sentence'] = referenceText
      ..fields['api_plan'] = 'premium'
      ..fields['return_json'] = 'true'
      ..files.add(
        http.MultipartFile.fromBytes(
          'audio_file',
          audioBytes,
          filename: 'speech.wav',
        ),
      );

    final streamed = await _client
        .send(request)
        .timeout(Duration(seconds: config.timeoutSeconds));
    final body = await streamed.stream.bytesToString();
    sw.stop();

    if (streamed.statusCode != 200) {
      throw CloudAdapterException(
        'ELSA API 请求失败: $body',
        statusCode: streamed.statusCode,
      );
    }

    final jsonMap = jsonDecode(body) as Map<String, dynamic>;
    return parseElsaResponse(
      jsonMap,
      referenceText: referenceText,
      latencyMs: sw.elapsedMilliseconds,
    );
  }

  static SpeechAssessmentResult parseElsaResponse(
    Map<String, dynamic> jsonMap, {
    required String referenceText,
    int latencyMs = 0,
  }) {
    final utterances = (jsonMap['utterances'] as List<dynamic>?) ?? const [];
    final firstUtterance = utterances.isNotEmpty
        ? utterances.first as Map<String, dynamic>
        : jsonMap;

    final rawWords = (firstUtterance['words'] as List<dynamic>?) ?? const [];
    final words = rawWords.map((w) {
      final wMap = w as Map<String, dynamic>;
      final rawPhonemes = (wMap['phonemes'] as List<dynamic>?) ?? const [];
      final phonemes = rawPhonemes.map((p) {
        final pMap = p as Map<String, dynamic>;
        return PhonemeEvaluation(
          symbol: '/${pMap['ipa'] ?? pMap['symbol'] ?? ''}/',
          accuracyScore: _toDouble(pMap['nativeness_score'] ?? pMap['score']),
        );
      }).toList();

      return WordEvaluation(
        word: (wMap['text'] as String?) ?? (wMap['word'] as String?) ?? '',
        accuracyScore: _toDouble(wMap['nativeness_score'] ?? wMap['score']),
        phonemes: phonemes,
      );
    }).toList();

    final overall = _toDouble(
      firstUtterance['nativeness_score'] ?? jsonMap['overall_score'] ?? 0,
    );

    return SpeechAssessmentResult(
      sourceLabel: 'ELSA Speak API',
      isCloudResult: true,
      recognizedText: (firstUtterance['text'] as String?) ?? referenceText,
      overallScore: overall,
      accuracyScore:
          _toDouble(firstUtterance['pronunciation_score'] ?? overall),
      fluencyScore: _toDouble(firstUtterance['fluency_score'] ?? overall),
      completenessScore: 100,
      prosodyScore: _toDouble(firstUtterance['intonation_score'] ?? overall),
      words: words,
      cefrEstimate: jsonMap['cefr_level'] as String?,
      latencyMs: latencyMs,
    );
  }

  @override
  Future<bool> testConnection(CloudProviderConfig config) async {
    return config.isConfigured && config.endpoint.trim().isNotEmpty;
  }

  static double _toDouble(dynamic value) =>
      value is num ? value.toDouble() : 0.0;
}
