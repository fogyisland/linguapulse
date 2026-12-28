import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../../models/cloud_provider_config.dart';
import '../../models/speech_assessment.dart';
import 'cloud_speech_adapter.dart';

/// Adapter for the self-hosted LinguaPulse speech assessment endpoint
/// (`POST /api/assess/speech`). The server keeps all third-party keys: free
/// users are scored locally from the on-device transcript while pro users are
/// routed to the configured cloud provider with automatic local fallback.
class LinguaPulseCloudAdapter implements CloudSpeechAdapter {
  LinguaPulseCloudAdapter({http.Client? client})
      : _client = client ?? http.Client();

  static const int maxInlineAudioBytes = 1400000;

  final http.Client _client;

  @override
  CloudProviderType get providerType => CloudProviderType.linguapulseCloud;

  @override
  Future<SpeechAssessmentResult> assessPronunciation({
    required Uint8List audioBytes,
    required String referenceText,
    required CloudProviderConfig config,
    SpeechEvaluationContext context = const SpeechEvaluationContext(),
  }) async {
    final endpoint = config.endpoint.trim();
    if (endpoint.isEmpty) {
      throw CloudAdapterException('LinguaPulse 云端评测地址未配置');
    }
    final payload = buildPayload(
      audioBytes: audioBytes,
      referenceText: referenceText,
      config: config,
      context: context,
    );
    final sw = Stopwatch()..start();
    final bearer = context.authToken.trim().isNotEmpty
        ? context.authToken.trim()
        : config.apiKey.trim();
    final response = await _client
        .post(
          Uri.parse(endpoint),
          headers: {
            'Content-Type': 'application/json',
            if (bearer.isNotEmpty) 'Authorization': 'Bearer $bearer',
          },
          body: jsonEncode(payload),
        )
        .timeout(Duration(seconds: config.timeoutSeconds));
    sw.stop();
    if (response.statusCode != 200) {
      throw CloudAdapterException(
        _readErrorMessage(response.body, response.statusCode),
        statusCode: response.statusCode,
      );
    }
    final decoded = jsonDecode(response.body);
    if (decoded is! Map) {
      throw CloudAdapterException('LinguaPulse 评测接口返回格式无效');
    }
    return parseResponse(
      Map<String, dynamic>.from(decoded),
      latencyMs: sw.elapsedMilliseconds,
    );
  }

  /// Builds the JSON payload sent to `/api/assess/speech`.
  static Map<String, dynamic> buildPayload({
    required Uint8List audioBytes,
    required String referenceText,
    required CloudProviderConfig config,
    required SpeechEvaluationContext context,
  }) {
    final trimmedSpoken = context.spokenText.trim();
    final canSendAudio =
        audioBytes.isNotEmpty && audioBytes.length <= maxInlineAudioBytes;
    if (trimmedSpoken.isEmpty && !canSendAudio) {
      throw CloudAdapterException('缺少端侧识别文本且音频为空或过大，无法调用云端评测');
    }
    return {
      'referenceText': referenceText,
      'accentTarget': config.accentTarget,
      'sentenceId': context.sentenceId,
      'difficulty': context.difficulty,
      if (trimmedSpoken.isNotEmpty) 'spokenText': trimmedSpoken,
      if (canSendAudio) 'audioBase64': base64Encode(audioBytes),
      if (context.durationMs > 0) 'durationMs': context.durationMs,
      if (context.clientAttemptId.trim().isNotEmpty)
        'clientAttemptId': context.clientAttemptId.trim(),
      if (context.localDate.trim().isNotEmpty)
        'localDate': context.localDate.trim(),
    };
  }

  /// Maps the `/api/assess/speech` response into [SpeechAssessmentResult].
  static SpeechAssessmentResult parseResponse(
    Map<String, dynamic> body, {
    int latencyMs = 0,
  }) {
    final assessment = body['assessment'] is Map
        ? Map<String, dynamic>.from(body['assessment'] as Map)
        : const <String, dynamic>{};
    final provider = '${body['provider'] ?? assessment['provider'] ?? 'local'}';
    final fallback = body['fallback'] == true;
    final level =
        body['level'] is Map ? Map<String, dynamic>.from(body['level'] as Map) : null;
    final rawWords = assessment['words'] is List
        ? assessment['words'] as List
        : const <dynamic>[];
    final words = rawWords
        .whereType<Map>()
        .map((raw) => _parseWord(Map<String, dynamic>.from(raw)))
        .toList();
    return SpeechAssessmentResult(
      sourceLabel: _sourceLabel(provider, fallback),
      isCloudResult: provider != 'local',
      recognizedText: '${assessment['recognizedText'] ?? ''}',
      overallScore: _double(assessment['overallScore']),
      accuracyScore: _double(assessment['accuracyScore']),
      fluencyScore: _double(assessment['fluencyScore']),
      completenessScore: _double(assessment['completenessScore']),
      prosodyScore: _double(assessment['prosodyScore']),
      words: words,
      cefrEstimate: level?['cefrLevel'] as String?,
      coachingTip: assessment['coachingTip'] as String?,
      latencyMs: latencyMs,
    );
  }

  static WordEvaluation _parseWord(Map<String, dynamic> raw) {
    final rawPhonemes =
        raw['phonemes'] is List ? raw['phonemes'] as List : const <dynamic>[];
    final phonemes = rawPhonemes.whereType<Map>().map((entry) {
      final map = Map<String, dynamic>.from(entry);
      return PhonemeEvaluation(
        symbol: '${map['symbol'] ?? ''}',
        accuracyScore: _double(map['accuracyScore']),
        errorType: map['errorType'] as String?,
      );
    }).toList();
    return WordEvaluation(
      word: '${raw['word'] ?? ''}',
      accuracyScore: _double(raw['accuracyScore']),
      errorType: '${raw['errorType'] ?? 'None'}',
      phonemes: phonemes,
    );
  }

  static String _sourceLabel(String provider, bool fallback) {
    if (provider == 'azure') return 'LinguaPulse 云端 · Azure AI Speech';
    if (provider == 'local' && fallback) {
      return 'LinguaPulse 服务器本地评分（云端降级）';
    }
    return 'LinguaPulse 服务器本地评分';
  }

  static String _readErrorMessage(String body, int statusCode) {
    try {
      final decoded = jsonDecode(body);
      if (decoded is Map && decoded['error'] is String) {
        return 'LinguaPulse 评测失败: ${decoded['error']}';
      }
    } catch (error) {
      debugPrint('LinguaPulse error body parse failed: $error');
    }
    return 'LinguaPulse 评测请求失败（HTTP $statusCode）';
  }

  static double _double(dynamic value) {
    if (value is num) return value.toDouble();
    return double.tryParse('$value') ?? 0.0;
  }

  @override
  Future<bool> testConnection(CloudProviderConfig config) async {
    final endpoint = config.endpoint.trim();
    if (endpoint.isEmpty) return false;
    final base = endpoint.replaceAll(RegExp(r'/+$'), '');
    final capsUrl = base.endsWith('/api/assess/speech')
        ? '$base/capabilities'
        : '$base/api/assess/speech/capabilities';
    try {
      final response = await _client.get(
        Uri.parse(capsUrl),
        headers: {
          if (config.apiKey.trim().isNotEmpty)
            'Authorization': 'Bearer ${config.apiKey.trim()}',
        },
      ).timeout(Duration(seconds: config.timeoutSeconds));
      return response.statusCode == 200;
    } catch (error) {
      debugPrint('LinguaPulse cloud connection test failed: $error');
      return false;
    }
  }
}