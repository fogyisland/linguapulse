import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:lingua_pulse/core/models/cloud_provider_config.dart';
import 'package:lingua_pulse/core/models/cloud_sync_models.dart';
import 'package:lingua_pulse/core/services/config_repository.dart';

/// Simulates a broken Android keystore (BadPaddingException after a restored
/// backup or invalidated key) on both reads and writes.
class _FailingSecureStorage extends FlutterSecureStorage {
  const _FailingSecureStorage();

  static PlatformException _keystoreError() => PlatformException(
        code: 'read_error',
        message: 'javax.crypto.BadPaddingException: EVP_DecryptFinal_ex',
      );

  @override
  Future<String?> read({
    required String key,
    IOSOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    MacOsOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    throw _keystoreError();
  }

  @override
  Future<void> write({
    required String key,
    required String? value,
    IOSOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    MacOsOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    throw _keystoreError();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  test('secure storage read failures degrade to empty secrets', () async {
    final repo = ConfigRepository(
      secureStorage: const _FailingSecureStorage(),
    );

    final configs = await repo.loadAllConfigs();
    expect(configs.length, CloudProviderType.values.length);
    for (final config in configs.values) {
      expect(config.apiKey, isEmpty);
      expect(config.secondaryKey, isEmpty);
    }

    final edge = await repo.loadEdgeTtsConfig();
    expect(edge.apiKey, isEmpty);

    final cloud = await repo.loadCloudSyncConfig();
    expect(cloud.token, isEmpty);
  });

  test('secure storage write failures still persist public settings', () async {
    final repo = ConfigRepository(
      secureStorage: const _FailingSecureStorage(),
    );

    await expectLater(
      repo.saveEdgeTtsConfig(const EdgeTtsConfig(apiKey: 'edge-secret')),
      completes,
    );
    await expectLater(
      repo.saveCloudSyncConfig(const CloudSyncConfig(token: 'sync-token')),
      completes,
    );
    await expectLater(
      repo.saveProviderConfig(
        CloudProviderConfig.defaultFor(CloudProviderType.linguapulseCloud)
            .copyWith(apiKey: 'provider-secret', secondaryKey: 'provider-2'),
      ),
      completes,
    );

    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString('edge_tts_public_v1'), isNotNull);
    expect(prefs.getString('cloud_sync_public_v1'), isNotNull);
    expect(prefs.getString('provider_public_linguapulse_cloud'), isNotNull);
  });

  test('a self-hosted cloud endpoint overrides the production domain', () async {
    final repo = ConfigRepository(
      secureStorage: const _FailingSecureStorage(),
    );

    // Without an override the production domain is used.
    final defaults = await repo.loadCloudSyncConfig();
    expect(defaults.baseUrl, CloudSyncConfig.defaultBaseUrl);
    expect(defaults.baseUrl, 'https://english.docsop.com');

    // An explicit endpoint wins, even for loopback addresses used by
    // `adb reverse` during local testing.
    await repo.saveCloudBaseUrlOverride('http://127.0.0.1:8787');
    final local = await repo.loadCloudSyncConfig();
    expect(local.baseUrl, 'http://127.0.0.1:8787');
    expect(await repo.loadCloudBaseUrlOverride(), 'http://127.0.0.1:8787');

    // Clearing the override restores the default domain.
    await repo.saveCloudBaseUrlOverride('');
    final restored = await repo.loadCloudSyncConfig();
    expect(restored.baseUrl, CloudSyncConfig.defaultBaseUrl);
  });
}