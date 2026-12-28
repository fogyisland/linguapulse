import 'dart:typed_data';
import '../../models/cloud_provider_config.dart';
import '../../models/speech_assessment.dart';

/// Exception thrown when a cloud speech adapter fails or is misconfigured.
class CloudAdapterException implements Exception {
  CloudAdapterException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => statusCode != null
      ? 'CloudAdapterException($statusCode): $message'
      : message;
}

/// Extra request metadata supplied by the router to cloud adapters.
class SpeechEvaluationContext {
  const SpeechEvaluationContext({
    this.spokenText = '',
    this.durationMs = 0,
    this.sentenceId = 'custom',
    this.difficulty = 'B1',
    this.clientAttemptId = '',
    this.localDate = '',
    this.authToken = '',
  });

  final String spokenText;
  final int durationMs;
  final String sentenceId;
  final String difficulty;
  final String clientAttemptId;
  final String localDate;

  /// Account session token forwarded to the server-managed cloud endpoint.
  final String authToken;
}

/// Pluggable interface for all cloud pronunciation assessment / AI providers.
abstract class CloudSpeechAdapter {
  CloudProviderType get providerType;

  /// Evaluates spoken [audioBytes] (WAV 16kHz mono PCM) against [referenceText].
  Future<SpeechAssessmentResult> assessPronunciation({
    required Uint8List audioBytes,
    required String referenceText,
    required CloudProviderConfig config,
    SpeechEvaluationContext context = const SpeechEvaluationContext(),
  });

  /// Verifies that the configured credentials and endpoint are reachable.
  Future<bool> testConnection(CloudProviderConfig config);
}
