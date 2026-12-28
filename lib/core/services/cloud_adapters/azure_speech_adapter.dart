import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import '../../models/cloud_provider_config.dart';
import '../../models/speech_assessment.dart';
import 'cloud_speech_adapter.dart';

/// Microsoft Azure AI Speech Pronunciation Assessment REST adapter.
class AzureSpeechAdapter implements CloudSpeechAdapter {
  AzureSpeechAdapter({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  @override
  CloudProviderType get providerType => CloudProviderType.azureSpeech;

  Uri _buildUri(CloudProviderConfig config) {
    final base = config.endpoint.trim().isNotEmpty
        ? config.endpoint.trim()
        : 'https://${config.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1';
    final uri = Uri.parse(base);
    return uri.replace(
      queryParameters: {
        ...uri.queryParameters,
        'language': config.accentTarget,
        'format': 'detailed',
      },
    );
  }

  String _buildAssessmentHeader(String referenceText) {
    final payload = {
      'ReferenceText': referenceText,
      'GradingSystem': 'HundredMark',
      'Granularity': 'Phoneme',
      'Dimension': 'Comprehensive',
      'EnableMiscue': true,
      'EnableProsodyAssessment': true,
    };
    return base64Encode(utf8.encode(jsonEncode(payload)));
  }

  @override
  Future<SpeechAssessmentResult> assessPronunciation({
    required Uint8List audioBytes,
    required String referenceText,
    required CloudProviderConfig config,
    SpeechEvaluationContext context = const SpeechEvaluationContext(),
  }) async {
    if (!config.isConfigured) {
      throw CloudAdapterException('Azure Speech API Key 未配置');
    }

    final sw = Stopwatch()..start();
    final response = await _client
        .post(
          _buildUri(config),
          headers: {
            'Ocp-Apim-Subscription-Key': config.apiKey.trim(),
            'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
            'Accept': 'application/json',
            'Pronunciation-Assessment': _buildAssessmentHeader(referenceText),
          },
          body: audioBytes,
        )
        .timeout(Duration(seconds: config.timeoutSeconds));
    sw.stop();

    if (response.statusCode != 200) {
      throw CloudAdapterException(
        'Azure 请求失败: ${response.body}',
        statusCode: response.statusCode,
      );
    }

    final jsonMap = jsonDecode(response.body) as Map<String, dynamic>;
    return parseAzureResponse(jsonMap, latencyMs: sw.elapsedMilliseconds);
  }

  /// Parses Azure detailed pronunciation JSON into [SpeechAssessmentResult].
  static SpeechAssessmentResult parseAzureResponse(
    Map<String, dynamic> jsonMap, {
    int latencyMs = 0,
  }) {
    final nBestList = (jsonMap['NBest'] as List<dynamic>?) ?? const [];
    if (nBestList.isEmpty) {
      throw CloudAdapterException('Azure 未返回有效的语音识别结果');
    }

    final best = nBestList.first as Map<String, dynamic>;
    final pa = (best['PronunciationAssessment'] as Map<String, dynamic>?) ??
        const <String, dynamic>{};

    final rawWords = (best['Words'] as List<dynamic>?) ?? const [];
    final words = rawWords.map((w) {
      final wMap = w as Map<String, dynamic>;
      final wPa = (wMap['PronunciationAssessment'] as Map<String, dynamic>?) ??
          const <String, dynamic>{};
      final rawPhonemes = (wMap['Phonemes'] as List<dynamic>?) ?? const [];

      final phonemes = rawPhonemes.map((p) {
        final pMap = p as Map<String, dynamic>;
        final pPa =
            (pMap['PronunciationAssessment'] as Map<String, dynamic>?) ??
                const <String, dynamic>{};
        return PhonemeEvaluation(
          symbol: '/${pMap['Phoneme'] ?? ''}/',
          accuracyScore: _toDouble(pPa['AccuracyScore']),
          errorType: pPa['ErrorType'] as String?,
        );
      }).toList();

      return WordEvaluation(
        word: (wMap['Word'] as String?) ?? '',
        accuracyScore: _toDouble(wPa['AccuracyScore']),
        errorType: (wPa['ErrorType'] as String?) ?? 'None',
        phonemes: phonemes,
      );
    }).toList();

    return SpeechAssessmentResult(
      sourceLabel: 'Azure AI Speech',
      isCloudResult: true,
      recognizedText: (best['Display'] as String?) ??
          (jsonMap['DisplayText'] as String?) ??
          '',
      overallScore: _toDouble(pa['PronScore']),
      accuracyScore: _toDouble(pa['AccuracyScore']),
      fluencyScore: _toDouble(pa['FluencyScore']),
      completenessScore: _toDouble(pa['CompletenessScore']),
      prosodyScore: _toDouble(pa['ProsodyScore']),
      words: words,
      latencyMs: latencyMs,
    );
  }

  @override
  Future<bool> testConnection(CloudProviderConfig config) async {
    if (!config.isConfigured) return false;
    final tokenUri = Uri.parse(
      'https://${config.region}.api.cognitive.microsoft.com/sts/v1.0/issueToken',
    );
    final res = await _client.post(
      tokenUri,
      headers: {'Ocp-Apim-Subscription-Key': config.apiKey.trim()},
    ).timeout(Duration(seconds: config.timeoutSeconds));
    return res.statusCode == 200;
  }

  static double _toDouble(dynamic value) =>
      value is num ? value.toDouble() : 0.0;
}
