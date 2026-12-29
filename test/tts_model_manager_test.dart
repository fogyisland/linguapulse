import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:lingua_pulse/core/models/tts_model_info.dart';
import 'package:lingua_pulse/core/services/tts_model_manager.dart';

/// The manager must never mark a model ready unless every file landed on
/// disk with the pinned SHA-256, and [TtsModelManager.refreshLocalStatus]
/// must recover the ready state in a fresh process (no network involved).
void main() {
  late Directory tempRoot;
  const modelId = 'kokoro-int8-multi-lang-v1_1';
  const tokensContent = _fixtureTokensContent;
  const lexiconContent = _fixtureLexiconContent;
  // Same length as [lexiconContent] but different bytes: forces the pinned
  // SHA-256 check to fail instead of the size check.
  const tamperedLexiconContent = _fixtureTamperedLexiconContent;

  String sha256Of(String content) =>
      sha256.convert(utf8.encode(content)).toString();

  setUp(() {
    tempRoot = Directory.systemTemp.createTempSync('lingua_tts_test');
  });

  tearDown(() {
    tempRoot.deleteSync(recursive: true);
  });

  TtsModelInfo buildCatalog() {
    return TtsModelInfo(
      id: modelId,
      name: 'Kokoro int8 multi-lang v1.1 (English subset)',
      description: 'test fixture',
      license: 'Apache-2.0',
      version: '1',
      sampleRate: 24000,
      engine: 'kokoro',
      files: [
        TtsModelFile(
          name: 'tokens.txt',
          size: utf8.encode(tokensContent).length,
          sha256: sha256Of(tokensContent),
          url: '/assets/models/tts/$modelId/tokens.txt',
        ),
        TtsModelFile(
          name: 'lexicon-us-en.txt',
          size: utf8.encode(lexiconContent).length,
          sha256: sha256Of(lexiconContent),
          url: '/assets/models/tts/$modelId/lexicon-us-en.txt',
        ),
      ],
    );
  }

  http.Client mockServer(
    TtsModelInfo catalog, {
    Map<String, String>? overrides,
  }) {
    return MockClient((request) async {
      final url = request.url.toString();
      if (url.endsWith('/api/speech/tts-models')) {
        return http.Response(
          jsonEncode({
            'models': [catalog.toJson()],
          }),
          200,
          headers: {'Content-Type': 'application/json'},
        );
      }
      for (final file in catalog.files) {
        if (url.endsWith(file.url)) {
          final content = overrides?[file.name] ?? _fixtureBody(file.name);
          return http.Response.bytes(utf8.encode(content), 200);
        }
      }
      return http.Response('not found', 404);
    });
  }

  test('downloadModel streams, verifies and marks the model ready',
      () async {
    final catalog = buildCatalog();
    final manager = TtsModelManager(
      httpClient: mockServer(catalog),
      rootProvider: () async => tempRoot,
    );
    addTearDown(manager.dispose);

    final ok = await manager.downloadModel(baseUrl: 'http://test.local');
    expect(ok, isTrue);
    expect(manager.status, TtsModelStatus.ready);
    expect(manager.isReady, isTrue);
    expect(manager.localModelPath, endsWith(modelId));
    expect(manager.progress, 1);

    final dir = Directory(manager.localModelPath!);
    expect(File('${dir.path}/manifest.json').existsSync(), isTrue);
    expect(File('${dir.path}/tokens.txt').readAsStringSync(), tokensContent);
    expect(File('${dir.path}/lexicon-us-en.txt').existsSync(), isTrue);
  });

  test('refreshLocalStatus recovers the ready state without network',
      () async {
    final catalog = buildCatalog();
    final first = TtsModelManager(
      httpClient: mockServer(catalog),
      rootProvider: () async => tempRoot,
    );
    addTearDown(first.dispose);
    await first.downloadModel(baseUrl: 'http://test.local');

    final fresh = TtsModelManager(
      httpClient: mockServer(catalog),
      rootProvider: () async => tempRoot,
    );
    addTearDown(fresh.dispose);
    await fresh.refreshLocalStatus();
    expect(fresh.isReady, isTrue);
    expect(fresh.localModel?.id, modelId);
    expect(fresh.totalBytes, catalog.totalBytes);
    expect(fresh.localModelPath, isNotNull);
  });

  test('a corrupted file aborts the download and clears the bad artifact',
      () async {
    final catalog = buildCatalog();
    final manager = TtsModelManager(
      httpClient: mockServer(catalog, overrides: {
        'lexicon-us-en.txt': tamperedLexiconContent,
      }),
      rootProvider: () async => tempRoot,
    );
    addTearDown(manager.dispose);

    final ok = await manager.downloadModel(baseUrl: 'http://test.local');
    expect(ok, isFalse);
    expect(manager.status, TtsModelStatus.error);
    expect(manager.error, contains('校验失败'));
    final partFile = File(
      '${tempRoot.path}${Platform.pathSeparator}$modelId'
      '${Platform.pathSeparator}lexicon-us-en.txt.part',
    );
    expect(partFile.existsSync(), isFalse,
        reason: 'the .part file must be removed after a checksum failure');
  });

  test('deleteModel wipes the model directory', () async {
    final catalog = buildCatalog();
    final manager = TtsModelManager(
      httpClient: mockServer(catalog),
      rootProvider: () async => tempRoot,
    );
    addTearDown(manager.dispose);
    await manager.downloadModel(baseUrl: 'http://test.local');
    expect(manager.isReady, isTrue);

    await manager.deleteModel();
    expect(manager.isReady, isFalse);
    expect(manager.localModelPath, isNull);
    expect(
      Directory(
        '${tempRoot.path}${Platform.pathSeparator}$modelId',
      ).existsSync(),
      isFalse,
    );
  });
}

/// Deterministic fixture bodies so catalog sizes stay stable across tests.
const String _fixtureTokensContent = 'a 1\nb 2\nc 3\n';
const String _fixtureLexiconContent = 'hello=hEH lOW\nworld=w ER l D\n';
// Same length as [_fixtureLexiconContent] but different bytes: forces the
// pinned SHA-256 check to fail instead of the size check.
const String _fixtureTamperedLexiconContent = 'XXXXX=hEH lOW\nworld=w ER l D\n';

String _fixtureBody(String name) {
  if (name == 'tokens.txt') return _fixtureTokensContent;
  if (name == 'lexicon-us-en.txt') return _fixtureLexiconContent;
  throw StateError('unexpected fixture file: $name');
}
