import '../../models/cloud_provider_config.dart';
import 'azure_speech_adapter.dart';
import 'cloud_speech_adapter.dart';
import 'custom_openai_adapter.dart';
import 'elsa_speech_adapter.dart';
import 'lingua_pulse_cloud_adapter.dart';
import 'speech_super_adapter.dart';

/// Resolves the appropriate [CloudSpeechAdapter] implementation for a provider.
class CloudAdapterFactory {
  static CloudSpeechAdapter create(CloudProviderType type) {
    switch (type) {
      case CloudProviderType.linguapulseCloud:
        return LinguaPulseCloudAdapter();
      case CloudProviderType.azureSpeech:
        return AzureSpeechAdapter();
      case CloudProviderType.speechSuper:
        return SpeechSuperAdapter();
      case CloudProviderType.elsaApi:
        return ElsaSpeechAdapter();
      case CloudProviderType.customOpenAi:
        return CustomOpenAiAdapter();
    }
  }
}
