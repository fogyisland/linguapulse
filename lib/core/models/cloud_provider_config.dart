/// Supported cloud speech & AI provider types.
enum CloudProviderType {
  linguapulseCloud('linguapulse_cloud', 'LinguaPulse 云端评测（服务端托管）'),
  azureSpeech('azure_speech', 'Microsoft Azure AI Speech'),
  speechSuper('speech_super', 'SpeechSuper (驰声)'),
  elsaApi('elsa_api', 'ELSA Speak API'),
  customOpenAi('custom_openai', '自定义 OpenAI / 兼容 REST');

  const CloudProviderType(this.id, this.displayName);

  final String id;
  final String displayName;

  static CloudProviderType fromId(String id) {
    return CloudProviderType.values.firstWhere(
      (e) => e.id == id,
      orElse: () => CloudProviderType.linguapulseCloud,
    );
  }
}

/// Routing mode between on-device sherpa-onnx and cloud APIs.
enum HybridRoutingMode {
  edgeOnly('edge_only', '纯端侧离线 (零成本/零延迟)'),
  hybridAuto('hybrid_auto', '端云智能混合 (推荐)'),
  cloudOnly('cloud_only', '纯云端高精度评测');

  const HybridRoutingMode(this.id, this.displayName);

  final String id;
  final String displayName;

  static HybridRoutingMode fromId(String id) {
    return HybridRoutingMode.values.firstWhere(
      (e) => e.id == id,
      orElse: () => HybridRoutingMode.hybridAuto,
    );
  }
}

/// Configuration for a single cloud speech/AI provider.
class CloudProviderConfig {
  const CloudProviderConfig({
    required this.type,
    this.enabled = false,
    this.apiKey = '',
    this.secondaryKey = '',
    this.endpoint = '',
    this.region = 'eastus',
    this.modelName = '',
    this.accentTarget = 'en-US',
    this.timeoutSeconds = 15,
  });

  final CloudProviderType type;
  final bool enabled;
  final String apiKey;

  /// Used for SpeechSuper AppSecret or extra auth header if needed.
  final String secondaryKey;
  final String endpoint;
  final String region;
  final String modelName;
  final String accentTarget;
  final int timeoutSeconds;

  bool get isServerManaged => type == CloudProviderType.linguapulseCloud;

  bool get isConfigured => type == CloudProviderType.linguapulseCloud
      ? endpoint.trim().isNotEmpty
      : apiKey.trim().isNotEmpty;

  CloudProviderConfig copyWith({
    bool? enabled,
    String? apiKey,
    String? secondaryKey,
    String? endpoint,
    String? region,
    String? modelName,
    String? accentTarget,
    int? timeoutSeconds,
  }) {
    return CloudProviderConfig(
      type: type,
      enabled: enabled ?? this.enabled,
      apiKey: apiKey ?? this.apiKey,
      secondaryKey: secondaryKey ?? this.secondaryKey,
      endpoint: endpoint ?? this.endpoint,
      region: region ?? this.region,
      modelName: modelName ?? this.modelName,
      accentTarget: accentTarget ?? this.accentTarget,
      timeoutSeconds: timeoutSeconds ?? this.timeoutSeconds,
    );
  }

  Map<String, dynamic> toPublicJson() => {
        'type': type.id,
        'enabled': enabled,
        'endpoint': endpoint,
        'region': region,
        'modelName': modelName,
        'accentTarget': accentTarget,
        'timeoutSeconds': timeoutSeconds,
      };

  factory CloudProviderConfig.defaultFor(CloudProviderType type) {
    switch (type) {
      case CloudProviderType.linguapulseCloud:
        return const CloudProviderConfig(
          type: CloudProviderType.linguapulseCloud,
          enabled: true,
          endpoint: 'https://english.docosop.com/api/assess/speech',
          accentTarget: 'en-US',
        );
      case CloudProviderType.azureSpeech:
        return const CloudProviderConfig(
          type: CloudProviderType.azureSpeech,
          enabled: true,
          region: 'eastus',
          endpoint:
              'https://eastus.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1',
          accentTarget: 'en-US',
        );
      case CloudProviderType.speechSuper:
        return const CloudProviderConfig(
          type: CloudProviderType.speechSuper,
          endpoint: 'https://api.speechsuper.com/',
          accentTarget: 'en-US',
        );
      case CloudProviderType.elsaApi:
        return const CloudProviderConfig(
          type: CloudProviderType.elsaApi,
          endpoint: 'https://api.elsanow.io/api/v1/score_audio',
          accentTarget: 'en-US',
        );
      case CloudProviderType.customOpenAi:
        return const CloudProviderConfig(
          type: CloudProviderType.customOpenAi,
          endpoint: 'https://api.openai.com/v1/chat/completions',
          modelName: 'gpt-4o-mini',
          accentTarget: 'en-US',
        );
    }
  }
}

/// Configuration for the cloud Edge-TTS proxy.
///
/// When [enabled] is true, `SpeechAudioService` synthesizes speech through
/// the LinguaPulse server-side Edge-TTS gateway (OpenAI-compatible
/// `/v1/audio/speech`); when false it falls back to the offline system voice.
class EdgeTtsConfig {
  /// Default server-side Edge-TTS gateway endpoint.
  static const String defaultProxyEndpoint =
      'https://english.docosop.com/v1/audio/speech';

  const EdgeTtsConfig({
    this.enabled = false,
    this.endpoint = defaultProxyEndpoint,
    this.voice = 'en-US-AriaNeural',
    this.apiKey = '',
    this.timeoutSeconds = 8,
  });

  final bool enabled;
  final String endpoint;
  final String voice;
  final String apiKey;
  final int timeoutSeconds;

  bool get isConfigured => endpoint.trim().isNotEmpty;

  EdgeTtsConfig copyWith({
    bool? enabled,
    String? endpoint,
    String? voice,
    String? apiKey,
    int? timeoutSeconds,
  }) {
    return EdgeTtsConfig(
      enabled: enabled ?? this.enabled,
      endpoint: endpoint ?? this.endpoint,
      voice: voice ?? this.voice,
      apiKey: apiKey ?? this.apiKey,
      timeoutSeconds: timeoutSeconds ?? this.timeoutSeconds,
    );
  }

  Map<String, dynamic> toPublicJson() => {
        'enabled': enabled,
        'endpoint': endpoint,
        'voice': voice,
        'timeoutSeconds': timeoutSeconds,
      };

  factory EdgeTtsConfig.fromPublicJson(
    Map<String, dynamic> json, {
    String apiKey = '',
  }) {
    final rawEndpoint = (json['endpoint'] as String? ?? '').trim();
    return EdgeTtsConfig(
      enabled: json['enabled'] as bool? ?? false,
      endpoint: normalizeEndpoint(rawEndpoint),
      voice: json['voice'] as String? ?? 'en-US-AriaNeural',
      apiKey: apiKey,
      timeoutSeconds: json['timeoutSeconds'] as int? ?? 8,
    );
  }

  /// Legacy builds stored a loopback/LAN Edge-TTS port (`127.0.0.1:5050`
  /// etc.). Requests now go through the cloud Edge-TTS gateway whenever Edge
  /// TTS is enabled, so those legacy endpoints migrate to the proxy URL.
  static String normalizeEndpoint(String rawEndpoint) {
    final trimmed = rawEndpoint.trim();
    if (trimmed.isEmpty) return defaultProxyEndpoint;
    final uri = Uri.tryParse(trimmed);
    if (uri == null || uri.host.isEmpty) return defaultProxyEndpoint;
    final host = uri.host.toLowerCase();
    final isLegacyLocal = host == '127.0.0.1' ||
        host == 'localhost' ||
        host == '10.0.2.2' ||
        host == '0.0.0.0';
    return isLegacyLocal ? defaultProxyEndpoint : trimmed;
  }
}
