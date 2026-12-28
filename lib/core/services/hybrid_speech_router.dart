import 'package:flutter/foundation.dart';

import '../models/cloud_provider_config.dart';
import '../models/speech_assessment.dart';
import 'cloud_adapters/cloud_adapter_factory.dart';
import 'cloud_adapters/cloud_speech_adapter.dart';
import 'cloud_adapters/custom_openai_adapter.dart';
import 'cloud_adapters/lingua_pulse_cloud_adapter.dart';
import 'edge_speech_engine.dart';

/// Routes speech assessment between on-device [EdgeSpeechEngine] and
/// the user-selected [CloudSpeechAdapter] according to [HybridRoutingMode].
class HybridSpeechRouter {
  HybridSpeechRouter({required EdgeSpeechEngine edgeEngine})
      : _edgeEngine = edgeEngine;

  final EdgeSpeechEngine _edgeEngine;

  Future<SpeechAssessmentResult> evaluate({
    required Uint8List wavBytes,
    required Float32List pcmFloatSamples,
    required String referenceText,
    required HybridRoutingMode routingMode,
    required CloudProviderConfig activeCloudConfig,
    bool forceDeepCloud = false,
    String authToken = '',
    String? simulatedTranscript,
    SpeechEvaluationContext context = const SpeechEvaluationContext(),
  }) async {
    final cloudContext = _withAudioMeta(context, pcmFloatSamples, authToken);
    if (routingMode == HybridRoutingMode.edgeOnly) {
      return _edgeEngine.assessLocally(
        pcmFloatSamples: pcmFloatSamples,
        referenceText: referenceText,
        simulatedTranscript: simulatedTranscript,
      );
    }

    if (routingMode == HybridRoutingMode.cloudOnly) {
      return _runCloud(
        wavBytes: wavBytes,
        pcmSamples: pcmFloatSamples,
        referenceText: referenceText,
        config: activeCloudConfig,
        context: cloudContext,
        simulatedTranscript: simulatedTranscript,
      );
    }

    // HybridAuto: run edge first for an instant baseline, then escalate to
    // cloud if configured and either deep analysis is requested or the edge
    // score is below 88.
    final edgeResult = await _edgeEngine.assessLocally(
      pcmFloatSamples: pcmFloatSamples,
      referenceText: referenceText,
      simulatedTranscript: simulatedTranscript,
    );
    final shouldCallCloud = activeCloudConfig.enabled &&
        activeCloudConfig.isConfigured &&
        (forceDeepCloud || edgeResult.overallScore < 88);
    if (!shouldCallCloud) return edgeResult;

    try {
      return await _runCloud(
        wavBytes: wavBytes,
        pcmSamples: pcmFloatSamples,
        referenceText: referenceText,
        config: activeCloudConfig,
        context: cloudContext,
        precomputedTranscript: edgeResult.recognizedText,
      );
    } catch (error, stack) {
      debugPrint('HybridSpeechRouter cloud fallback: $error\n$stack');
      return _fallbackResult(edgeResult, error);
    }
  }

  SpeechEvaluationContext _withAudioMeta(
    SpeechEvaluationContext base,
    Float32List pcmSamples,
    String authToken,
  ) {
    final durationMs = pcmSamples.isEmpty
        ? base.durationMs
        : (pcmSamples.length * 1000 / 16000).round();
    return SpeechEvaluationContext(
      spokenText: base.spokenText,
      durationMs: durationMs,
      sentenceId: base.sentenceId,
      difficulty: base.difficulty,
      clientAttemptId: base.clientAttemptId,
      localDate: base.localDate,
      authToken: authToken,
    );
  }

  Future<SpeechAssessmentResult> _runCloud({
    required Uint8List wavBytes,
    required Float32List pcmSamples,
    required String referenceText,
    required CloudProviderConfig config,
    required SpeechEvaluationContext context,
    String? simulatedTranscript,
    String? precomputedTranscript,
  }) async {
    final adapter = CloudAdapterFactory.create(config.type);
    final transcript = await _resolveTranscript(
      adapter: adapter,
      pcmSamples: pcmSamples,
      simulatedTranscript: simulatedTranscript,
      precomputedTranscript: precomputedTranscript,
    );
    if (adapter is CustomOpenAiAdapter) {
      return adapter.evaluateTranscriptWithLlm(
        spokenTranscript: transcript,
        referenceText: referenceText,
        config: config,
      );
    }
    final withTranscript = SpeechEvaluationContext(
      spokenText: transcript,
      durationMs: context.durationMs,
      sentenceId: context.sentenceId,
      difficulty: context.difficulty,
      clientAttemptId: context.clientAttemptId,
      localDate: context.localDate,
      authToken: context.authToken,
    );
    return adapter.assessPronunciation(
      audioBytes: wavBytes,
      referenceText: referenceText,
      config: config,
      context: withTranscript,
    );
  }

  /// Resolves the on-device transcript only for adapters that consume text:
  /// the LLM coach and the server-managed endpoint (which scores locally for
  /// free accounts and calls its own STT for paid accounts).
  Future<String> _resolveTranscript({
    required CloudSpeechAdapter adapter,
    required Float32List pcmSamples,
    String? simulatedTranscript,
    String? precomputedTranscript,
  }) async {
    if (simulatedTranscript != null) return simulatedTranscript;
    if (precomputedTranscript != null) return precomputedTranscript;
    final needsTranscript = adapter is CustomOpenAiAdapter ||
        adapter is LinguaPulseCloudAdapter;
    if (!needsTranscript || !_edgeEngine.isReady) return '';
    return _edgeEngine.transcribe(pcmSamples);
  }

  SpeechAssessmentResult _fallbackResult(
    SpeechAssessmentResult edgeResult,
    Object error,
  ) {
    final isModelMissing = !_edgeEngine.isReady &&
        edgeResult.recognizedText.isEmpty &&
        edgeResult.overallScore <= 0;
    final tip = isModelMissing
        ? '${edgeResult.coachingTip} 云端评分未能完成：$error'
        : '云端调用失败已自动降级为端侧结果: $error';
    return SpeechAssessmentResult(
      sourceLabel: '${edgeResult.sourceLabel} (云端异常已降级)',
      isCloudResult: false,
      recognizedText: edgeResult.recognizedText,
      overallScore: edgeResult.overallScore,
      accuracyScore: edgeResult.accuracyScore,
      fluencyScore: edgeResult.fluencyScore,
      completenessScore: edgeResult.completenessScore,
      prosodyScore: edgeResult.prosodyScore,
      words: edgeResult.words,
      coachingTip: tip,
      latencyMs: edgeResult.latencyMs,
    );
  }
}