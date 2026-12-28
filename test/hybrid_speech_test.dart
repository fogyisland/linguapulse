import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:lingua_pulse/core/models/asr_model_info.dart';
import 'package:lingua_pulse/core/models/cloud_provider_config.dart';
import 'package:lingua_pulse/core/models/cloud_sync_models.dart';
import 'package:lingua_pulse/core/models/lesson_item.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/services/asr_model_manager.dart';
import 'package:lingua_pulse/core/services/cloud_adapters/azure_speech_adapter.dart';
import 'package:lingua_pulse/core/services/cloud_adapters/cloud_speech_adapter.dart';
import 'package:lingua_pulse/core/services/cloud_adapters/elsa_speech_adapter.dart';
import 'package:lingua_pulse/core/services/cloud_adapters/lingua_pulse_cloud_adapter.dart';
import 'package:lingua_pulse/core/services/cloud_adapters/speech_super_adapter.dart';
import 'package:lingua_pulse/core/services/cloud_sync_service.dart';
import 'package:lingua_pulse/core/services/edge_speech_engine.dart';
import 'package:lingua_pulse/core/services/hybrid_speech_router.dart';
import 'package:lingua_pulse/core/services/speech_audio_service.dart';
import 'package:lingua_pulse/core/utils/dictation_diff.dart';
import 'package:lingua_pulse/core/utils/wav_encoder.dart';

void main() {
  group('DictationDiff', () {
    test('detects matched, wrong, and missing words accurately', () {
      final result = DictationDiff.compare(
        expectedSentence: 'I want to grab a cup of coffee.',
        userInput: 'I want two grab a cup',
      );

      expect(result.items.length, 8);
      expect(result.items[0].status, DiffWordStatus.matched);
      expect(result.items[2].status, DiffWordStatus.wrong);
      expect(result.items[6].status, DiffWordStatus.missing);
      expect(result.accuracyPercent, closeTo(62.5, 0.1));
    });
  });

  group('Cloud Adapter Parsers', () {
    test('parses Azure phoneme-level pronunciation response', () {
      final sample = {
        'NBest': [
          {
            'Display': 'I want coffee.',
            'PronunciationAssessment': {
              'PronScore': 88.5,
              'AccuracyScore': 90.0,
              'FluencyScore': 86.0,
              'CompletenessScore': 100.0,
              'ProsodyScore': 85.0,
            },
            'Words': [
              {
                'Word': 'coffee',
                'PronunciationAssessment': {
                  'AccuracyScore': 78.0,
                  'ErrorType': 'None',
                },
                'Phonemes': [
                  {
                    'Phoneme': 'k',
                    'PronunciationAssessment': {'AccuracyScore': 92.0},
                  },
                  {
                    'Phoneme': 'ɔ',
                    'PronunciationAssessment': {'AccuracyScore': 64.0},
                  },
                ],
              },
            ],
          },
        ],
      };

      final parsed = AzureSpeechAdapter.parseAzureResponse(sample);
      expect(parsed.sourceLabel, 'Azure AI Speech');
      expect(parsed.overallScore, 88.5);
      expect(parsed.words.length, 1);
      expect(parsed.words.first.phonemes.length, 2);
      expect(parsed.words.first.phonemes[1].symbol, '/ɔ/');
    });

    test('parses SpeechSuper response', () {
      final sample = {
        'result': {
          'overall': 84,
          'pronunciation': 82,
          'fluency': 86,
          'integrity': 100,
          'rhythm': 80,
          'words': [
            {
              'word': 'through',
              'scores': {'overall': 70},
              'phonemes': [
                {'phoneme': 'θ', 'pronunciation': 52},
              ],
            },
          ],
        },
      };

      final parsed = SpeechSuperAdapter.parseSpeechSuperResponse(
        sample,
        referenceText: 'through',
      );
      expect(parsed.overallScore, 84);
      expect(parsed.words.first.phonemes.first.symbol, '/θ/');
    });

    test('parses ELSA response', () {
      final sample = {
        'cefr_level': 'B2',
        'utterances': [
          {
            'text': 'coffee',
            'nativeness_score': 91,
            'pronunciation_score': 90,
            'fluency_score': 92,
            'intonation_score': 89,
            'words': [
              {
                'text': 'coffee',
                'nativeness_score': 91,
                'phonemes': [
                  {'ipa': 'k', 'nativeness_score': 95},
                ],
              },
            ],
          },
        ],
      };

      final parsed = ElsaSpeechAdapter.parseElsaResponse(
        sample,
        referenceText: 'coffee',
      );
      expect(parsed.cefrEstimate, 'B2');
      expect(parsed.overallScore, 91);
    });
  });

  group('HybridSpeechRouter & WavEncoder', () {
    test('encodes valid RIFF/WAVE header for 16kHz mono PCM', () {
      final pcm = Int16List.fromList([0, 100, -100, 0]);
      final wav = WavEncoder.encodePcm16(pcmSamples: pcm);
      expect(wav.length, 44 + 8);
      expect(String.fromCharCodes(wav.sublist(0, 4)), 'RIFF');
      expect(String.fromCharCodes(wav.sublist(8, 12)), 'WAVE');
    });

    test('hybridAuto falls back to edge result when cloud key is empty',
        () async {
      final router = HybridSpeechRouter(edgeEngine: EdgeSpeechEngine());
      final pcm = Int16List(160);
      final wav = WavEncoder.encodePcm16(pcmSamples: pcm);
      final floats = Float32List(160);

      final result = await router.evaluate(
        wavBytes: wav,
        pcmFloatSamples: floats,
        referenceText: 'I want coffee',
        routingMode: HybridRoutingMode.hybridAuto,
        activeCloudConfig:
            CloudProviderConfig.defaultFor(CloudProviderType.azureSpeech),
      );

      expect(result.isCloudResult, isFalse);
      expect(result.words.length, 3);
    });
  });

  group('Retention & Gamification Mechanics', () {
    test('combos, personal best, quests, and daily chest unlock end-to-end',
        () {
      final state = AppState();

      // 1. Dictation success -> combo = 1, quest_dictation completed
      final xp1 = state.recordDictationOutcome(
        sentenceId: 'lesson_01',
        accuracyPercent: 90,
      );
      expect(xp1, 15);
      expect(state.progress.comboCount, 1);

      // 2. Pronunciation success -> combo = 2, quest_speaking & quest_combo completed
      final res2 = state.recordPronunciationOutcome(
        sentenceId: 'lesson_01',
        overallScore: 88,
      );
      expect(res2.isNewBest, isTrue);
      expect(res2.gainedXp, 30);
      expect(state.progress.comboCount, 2);
      expect(state.progress.canClaimDailyChest, isTrue);

      // 3. Claim daily chest -> rewards XP and hint tokens
      final prevHints = state.progress.hintTokens;
      final chestMsg = state.claimDailyChest();
      expect(chestMsg, isNotEmpty);
      expect(state.progress.chestClaimedToday, isTrue);
      expect(state.progress.hintTokens, prevHints + 2);

      // 4. Consume hint token
      expect(state.consumeHintToken(), isTrue);
      expect(state.progress.hintTokens, prevHints + 1);
    });

    test('UserProgress serializes and rolls over streak & freeze cards', () {
      const base = UserProgress(
        streakDays: 5,
        freezeCards: 2,
        todayXp: 40,
        chestClaimedToday: true,
        lastActiveDate: '2026-12-20',
      );

      final roundTrip = UserProgress.fromJson(base.toJson());
      expect(roundTrip.streakDays, 5);
      expect(roundTrip.freezeCards, 2);
      expect(roundTrip.lastActiveDate, '2026-12-20');

      // Next day: increments streak, resets todayXp and chest
      final nextDay = roundTrip.rollOverForDate(DateTime(2026, 12, 21));
      expect(nextDay.streakDays, 6);
      expect(nextDay.todayXp, 0);
      expect(nextDay.chestClaimedToday, isFalse);
      expect(nextDay.lastActiveDate, '2026-12-21');

      // Missed 1 day (2026-12-21 -> 2026-12-23): consumes 1 freeze card, keeps streak
      final afterFreeze = nextDay.rollOverForDate(DateTime(2026, 12, 23));
      expect(afterFreeze.freezeCards, 1);
      expect(afterFreeze.streakDays, 7);

      // Missed 5 days with only 1 freeze card left: resets streak to 1
      final broken = afterFreeze.rollOverForDate(DateTime(2026, 12, 29));
      expect(broken.streakDays, 1);
    });

    test('AppState supports adding custom lessons and selecting by id',
        () async {
      final state = AppState();
      final initialCount = state.lessons.length;

      await state.addCustomLesson(
        text: 'Consistency beats intensity in language learning.',
        translation: '在语言学习中，坚持胜过一时冲刺。',
        difficulty: 'B2',
      );

      expect(state.lessons.length, initialCount + 1);
      expect(state.currentLesson.text,
          'Consistency beats intensity in language learning.');

      state.selectLessonById('lesson_01');
      expect(state.currentLesson.id, 'lesson_01');
    });

    test('earned XP is attributed to today for the weekly footprint strip', () {
      final state = AppState();
      final today = UserProgress.formatDate(DateTime.now());

      final xp = state.recordDictationOutcome(
        sentenceId: 'lesson_01',
        accuracyPercent: 95,
      );

      expect(xp, greaterThan(0));
      expect(state.progress.activityByDate[today], xp);
      expect(state.progress.xpOn(DateTime.now()), xp);
      expect(state.progress.recentDays(7).length, 7);
      expect(
        state.progress.activityByDate,
        containsPair(today, xp),
      );
    });

    test('UserProgress round-trips the activity map through JSON', () {
      const base = UserProgress(
        activityByDate: {'2026-12-20': 40, '2026-12-21': 55},
      );

      final restored = UserProgress.fromJson(base.toJson());

      expect(restored.activityByDate['2026-12-20'], 40);
      expect(restored.activityByDate['2026-12-21'], 55);
      expect(restored.xpOn(DateTime(2026, 12, 21)), 55);
      expect(restored.xpOn(DateTime(2026, 12, 22)), 0);
    });
  });

  group('Edge TTS Port Integration', () {
    test('EdgeTtsConfig serializes and deserializes public fields', () {
      const cfg = EdgeTtsConfig(
        enabled: true,
        endpoint: 'https://tts.example.com/v1/audio/speech',
        voice: 'en-GB-SoniaNeural',
        apiKey: 'secret-token',
      );
      final restored = EdgeTtsConfig.fromPublicJson(
        cfg.toPublicJson(),
        apiKey: 'secret-token',
      );
      expect(restored.enabled, isTrue);
      expect(restored.endpoint, 'https://tts.example.com/v1/audio/speech');
      expect(restored.voice, 'en-GB-SoniaNeural');
      expect(restored.apiKey, 'secret-token');
    });

    test('EdgeTtsConfig defaults to the cloud Edge-TTS proxy endpoint', () {
      const cfg = EdgeTtsConfig();
      expect(cfg.enabled, isFalse);
      expect(cfg.endpoint, 'https://english.docosop.com/v1/audio/speech');
      expect(cfg.endpoint, EdgeTtsConfig.defaultProxyEndpoint);
      expect(cfg.isConfigured, isTrue);

      final restored = EdgeTtsConfig.fromPublicJson(
        const {'voice': 'en-US-GuyNeural'},
        apiKey: 'k',
      );
      expect(restored.endpoint, EdgeTtsConfig.defaultProxyEndpoint);
      expect(restored.voice, 'en-US-GuyNeural');
    });

    test('legacy loopback Edge-TTS endpoints migrate to the cloud proxy', () {
      for (final legacy in const [
        'http://127.0.0.1:5050/v1/audio/speech',
        'http://localhost:5050/v1/audio/speech',
        'http://10.0.2.2:5050/v1/audio/speech',
        'http://0.0.0.0:5050/v1/audio/speech',
        '',
      ]) {
        final migrated = EdgeTtsConfig.fromPublicJson(
          {
            'enabled': true,
            'endpoint': legacy,
            'voice': 'en-GB-SoniaNeural',
            'timeoutSeconds': 12,
          },
          apiKey: 'legacy-key',
        );
        expect(migrated.endpoint, EdgeTtsConfig.defaultProxyEndpoint);
        expect(migrated.enabled, isTrue);
        expect(migrated.voice, 'en-GB-SoniaNeural');
        expect(migrated.apiKey, 'legacy-key');
        expect(migrated.timeoutSeconds, 12);
      }
    });

    test('cloud account token is used when no Edge TTS key is configured',
        () async {
      final mockClient = MockClient((req) async {
        expect(req.method, 'POST');
        expect(
          req.url.toString(),
          'https://english.docosop.com/v1/audio/speech',
        );
        expect(req.headers['Authorization'], 'Bearer cloud-token');
        final payload = jsonDecode(req.body) as Map<String, dynamic>;
        expect(payload['input'], 'Hello cloud');
        expect(payload['voice'], 'en-US-AriaNeural');
        expect(payload['response_format'], 'mp3');
        return http.Response.bytes([0x49, 0x44, 0x33, 0x03, 0x00], 200);
      });

      final service = SpeechAudioService(httpClient: mockClient);
      const cfg = EdgeTtsConfig(enabled: true);

      final result = await service.synthesizeFromEdgePort(
        text: 'Hello cloud',
        config: cfg,
        authToken: 'cloud-token',
      );
      expect(result.ext, 'mp3');
      expect(result.bytes.length, 5);
      await service.dispose();
    });

    test('SpeechAudioService synthesizes MP3 from OpenAI-compatible Edge port',
        () async {
      final mockClient = MockClient((req) async {
        expect(req.method, 'POST');
        expect(req.headers['Authorization'], 'Bearer test-key');
        final payload = jsonDecode(req.body) as Map<String, dynamic>;
        expect(payload['voice'], 'en-US-AriaNeural');
        expect(payload['input'], 'Hello Edge');
        return http.Response.bytes([0x49, 0x44, 0x33, 0x03, 0x00], 200);
      });

      final service = SpeechAudioService(httpClient: mockClient);
      const cfg = EdgeTtsConfig(
        enabled: true,
        voice: 'en-US-AriaNeural',
        apiKey: 'test-key',
      );

      final result = await service.synthesizeFromEdgePort(
        text: 'Hello Edge',
        config: cfg,
      );
      expect(result.ext, 'mp3');
      expect(result.bytes.length, 5);
      await service.dispose();
    });

    test('SpeechAudioService.testEdgePort detects WAV response', () async {
      final wav = WavEncoder.encodePcm16(pcmSamples: Int16List(8));
      final mockClient = MockClient((req) async {
        return http.Response.bytes(wav, 200);
      });
      final service = SpeechAudioService(httpClient: mockClient);
      const cfg = EdgeTtsConfig(
        enabled: true,
        endpoint: 'http://127.0.0.1:8080/tts',
      );

      final res = await service.testEdgePort(cfg);
      expect(res.ok, isTrue);
      expect(res.bytes, wav.length);
      expect(res.message, contains('WAV'));
      await service.dispose();
    });
  });

  group('Node.js Cloud Sync Client', () {
    test('registers user, uploads attempts, and extracts cloud CEFR level',
        () async {
      final mockClient = MockClient((req) async {
        if (req.url.path == '/api/auth/register') {
          return http.Response(
            jsonEncode({
              'token': 'tok_123',
              'user': {'id': 'usr_1', 'username': 'bob'},
              'level': {
                'cefrLevel': 'A2',
                'calibratedScore': 0,
                'listeningScore': 0,
                'speakingScore': 0,
                'confidence': 0,
                'totalAttempts': 0,
                'weakPhonemes': [],
                'recommendation': 'Start practicing',
                'evaluatedAt': '2026-12-23T00:00:00Z',
              },
            }),
            201,
          );
        }
        if (req.url.path == '/api/sync/upload') {
          expect(req.headers['Authorization'], 'Bearer tok_123');
          return http.Response(
            jsonEncode({
              'accepted': 1,
              'level': {
                'cefrLevel': 'B1',
                'calibratedScore': 76.5,
                'listeningScore': 82.0,
                'speakingScore': 74.0,
                'confidence': 0.5,
                'totalAttempts': 4,
                'weakPhonemes': ['/θ/'],
                'recommendation': 'Focus on /θ/',
                'evaluatedAt': '2026-12-23T01:00:00Z',
              },
            }),
            200,
            headers: const {'content-type': 'application/json; charset=utf-8'},
          );
        }
        if (req.url.path == '/api/users/me/level') {
          expect(req.headers['Authorization'], 'Bearer tok_123');
          return http.Response(
            jsonEncode({
              'level': {
                'cefrLevel': 'B2',
                'calibratedScore': 84.2,
                'listeningScore': 85.0,
                'speakingScore': 83.8,
                'confidence': 0.75,
                'totalAttempts': 6,
                'weakPhonemes': ['/θ/'],
                'recommendation': 'Great progress',
                'evaluatedAt': '2026-12-23T02:00:00Z',
              },
            }),
            200,
            headers: const {'content-type': 'application/json; charset=utf-8'},
          );
        }
        return http.Response('Not found', 404);
      });

      final sync = CloudSyncService(httpClient: mockClient);
      final reg = await sync.register(
        baseUrl: 'http://127.0.0.1:8787',
        username: 'bob',
        password: 'secret',
      );
      expect(reg.config.isLoggedIn, isTrue);
      expect(reg.level.cefrLevel, 'A2');

      final uploaded = await sync.uploadSync(
        config: reg.config,
        attempts: const [
          LearningAttemptRecord(
            clientAttemptId: 'a1',
            sentenceId: 'lesson_01',
            mode: 'dictation',
            difficulty: 'B1',
            overallScore: 82,
            accuracyScore: 82,
            createdAt: '2026-12-23T01:00:00Z',
          ),
        ],
        progress: const UserProgress(),
      );
      expect(uploaded.accepted, 1);
      expect(uploaded.level.cefrLevel, 'B1');

      final fetched = await sync.fetchMyLevel(reg.config);
      expect(fetched.cefrLevel, 'B2');
      expect(fetched.calibratedScore, 84.2);
    });
  });

  group('LinguaPulse Server-Managed Cloud Adapter', () {
    test('builds payload with transcript, audio and attempt metadata', () {
      final audio = Uint8List.fromList(List<int>.filled(320, 1));
      const config = CloudProviderConfig(
        type: CloudProviderType.linguapulseCloud,
        enabled: true,
        endpoint: 'https://english.docosop.com/api/assess/speech',
      );
      final payload = LinguaPulseCloudAdapter.buildPayload(
        audioBytes: audio,
        referenceText: 'I want coffee.',
        config: config,
        context: const SpeechEvaluationContext(
          spokenText: 'I want coffee',
          durationMs: 1800,
          sentenceId: 'lesson_01',
          difficulty: 'B1',
          clientAttemptId: 'prn_1',
          localDate: '2026-12-27',
        ),
      );
      expect(payload['referenceText'], 'I want coffee.');
      expect(payload['spokenText'], 'I want coffee');
      expect(payload['audioBase64'], base64Encode(audio));
      expect(payload['durationMs'], 1800);
      expect(payload['sentenceId'], 'lesson_01');
      expect(payload['difficulty'], 'B1');
      expect(payload['clientAttemptId'], 'prn_1');
      expect(payload['localDate'], '2026-12-27');
      expect(payload['accentTarget'], 'en-US');

      expect(
        () => LinguaPulseCloudAdapter.buildPayload(
          audioBytes: Uint8List(0),
          referenceText: 'Hello',
          config: config,
          context: const SpeechEvaluationContext(),
        ),
        throwsA(isA<CloudAdapterException>()),
      );
    });

    test('parses server response mapping assessment, words and coaching tip',
        () {
      final parsed = LinguaPulseCloudAdapter.parseResponse({
        'assessment': {
          'overallScore': 83.5,
          'accuracyScore': 85.0,
          'fluencyScore': 80.0,
          'completenessScore': 100.0,
          'prosodyScore': 78.5,
          'recognizedText': 'I want coffee',
          'coachingTip': '重点关注低分音素 /k/',
          'words': [
            {
              'word': 'coffee',
              'spoken': 'coffee',
              'accuracyScore': 72.0,
              'errorType': 'Mispronunciation',
              'phonemes': [
                {'symbol': '/k/', 'accuracyScore': 61.0, 'errorType': 'None'},
              ],
            },
          ],
        },
        'level': {'cefrLevel': 'B1'},
        'provider': 'local',
        'requestedProvider': 'azure',
        'tier': 'paid',
        'fallback': true,
        'fallbackReason': 'cloud_not_configured',
      }, latencyMs: 145);

      expect(parsed.isCloudResult, isFalse);
      expect(parsed.sourceLabel, contains('服务器本地评分'));
      expect(parsed.overallScore, 83.5);
      expect(parsed.coachingTip, contains('/k/'));
      expect(parsed.cefrEstimate, 'B1');
      expect(parsed.latencyMs, 145);
      expect(parsed.words.single.word, 'coffee');
      expect(parsed.words.single.phonemes.single.symbol, '/k/');
      expect(parsed.words.single.phonemes.single.accuracyScore, 61.0);

      final azure = LinguaPulseCloudAdapter.parseResponse({
        'assessment': {
          'overallScore': 90,
          'recognizedText': 'hello',
          'words': [],
        },
        'provider': 'azure',
        'tier': 'paid',
        'fallback': false,
      });
      expect(azure.isCloudResult, isTrue);
      expect(azure.sourceLabel, contains('Azure'));
    });

    test('sends Bearer token and transcript to /api/assess/speech', () async {
      http.Request? captured;
      final mock = MockClient((req) async {
        captured = req;
        return http.Response(
          jsonEncode({
            'assessment': {
              'overallScore': 88.0,
              'accuracyScore': 88.0,
              'fluencyScore': 86.0,
              'completenessScore': 100.0,
              'prosodyScore': 84.0,
              'recognizedText': 'I want coffee',
              'words': [],
              'coachingTip': '很好',
            },
            'provider': 'local',
            'tier': 'free',
            'fallback': false,
          }),
          200,
          headers: const {'content-type': 'application/json'},
        );
      });
      final adapter = LinguaPulseCloudAdapter(client: mock);
      final result = await adapter.assessPronunciation(
        audioBytes: Uint8List.fromList([1, 2, 3]),
        referenceText: 'I want coffee.',
        config:
            CloudProviderConfig.defaultFor(CloudProviderType.linguapulseCloud),
        context: const SpeechEvaluationContext(
          spokenText: 'I want coffee',
          durationMs: 1500,
          sentenceId: 'lesson_01',
          localDate: '2026-12-27',
          authToken: 'session-token',
        ),
      );
      expect(captured?.method, 'POST');
      expect(captured?.url.path, '/api/assess/speech');
      expect(captured?.headers['Authorization'], 'Bearer session-token');
      final body = jsonDecode(captured!.body) as Map<String, dynamic>;
      expect(body['spokenText'], 'I want coffee');
      expect(result.overallScore, 88.0);
      expect(result.sourceLabel, contains('LinguaPulse'));
    });

    test('maps HTTP errors with server message', () async {
      final mock = MockClient((req) async {
        return http.Response(
          jsonEncode({'error': '本地评测需要提供 spokenText（端侧语音识别文本）'}),
          400,
          headers: const {'content-type': 'application/json'},
        );
      });
      final adapter = LinguaPulseCloudAdapter(client: mock);
      await expectLater(
        adapter.assessPronunciation(
          audioBytes: Uint8List.fromList([1, 2, 3]),
          referenceText: 'Hello',
          config:
              CloudProviderConfig.defaultFor(CloudProviderType.linguapulseCloud),
          context: const SpeechEvaluationContext(spokenText: ''),
        ),
        throwsA(
          isA<CloudAdapterException>().having(
            (e) => e.message,
            'message',
            contains('spokenText'),
          ),
        ),
      );
    });
  });

  group('Offline ASR Model Manager & WAV decoding', () {
    Map<String, dynamic> buildCatalog(Uint8List bytes, String digest) => {
          'models': [
            {
              'id': 'moonshine-tiny-en-int8',
              'name': 'Moonshine Tiny',
              'totalBytes': bytes.length,
              'files': [
                {
                  'name': 'tokens.txt',
                  'size': bytes.length,
                  'sha256': digest,
                  'url':
                      '/assets/models/asr/moonshine-tiny-en-int8/tokens.txt',
                },
              ],
            },
          ],
        };

    test('decodes PCM samples from a WAVE file with extra chunks', () {
      const fmtPayload = 16;
      const listPayload = 4;
      const pcm = [0, 16384, -16384, 32767, -32768];
      final dataBytes = pcm.length * 2;
      final total =
          12 + (8 + fmtPayload) + (8 + listPayload) + (8 + dataBytes);
      final buffer = ByteData(total);
      void writeAscii(int offset, String text) {
        for (var i = 0; i < text.length; i++) {
          buffer.setUint8(offset + i, text.codeUnitAt(i));
        }
      }

      writeAscii(0, 'RIFF');
      buffer.setUint32(4, total - 8, Endian.little);
      writeAscii(8, 'WAVE');
      writeAscii(12, 'fmt ');
      buffer.setUint32(16, fmtPayload, Endian.little);
      buffer.setUint16(20, 1, Endian.little);
      buffer.setUint16(22, 1, Endian.little);
      buffer.setUint32(24, 16000, Endian.little);
      buffer.setUint32(28, 32000, Endian.little);
      buffer.setUint16(32, 2, Endian.little);
      buffer.setUint16(34, 16, Endian.little);
      const listOffset = 12 + 8 + fmtPayload;
      writeAscii(listOffset, 'LIST');
      buffer.setUint32(listOffset + 4, listPayload, Endian.little);
      writeAscii(listOffset + 8, 'INFO');
      const dataOffset = listOffset + 8 + listPayload;
      writeAscii(dataOffset, 'data');
      buffer.setUint32(dataOffset + 4, dataBytes, Endian.little);
      for (var i = 0; i < pcm.length; i++) {
        buffer.setInt16(dataOffset + 8 + i * 2, pcm[i], Endian.little);
      }

      final floats = WavEncoder.decodePcm16ToFloat(
        buffer.buffer.asUint8List(),
      );
      expect(floats.length, pcm.length);
      expect(floats[0], 0.0);
      expect(floats[1], closeTo(0.5, 0.0001));
      expect(floats[2], closeTo(-0.5, 0.0001));
      expect(floats[4], closeTo(-1.0, 0.0001));
      expect(WavEncoder.decodePcm16ToFloat(Uint8List.fromList([1, 2, 3])),
          isEmpty);
      expect(WavEncoder.decodePcm16ToFloat(Uint8List(64)), isEmpty);
    });

    test('downloads, verifies SHA-256, resumes and installs model', () async {
      final root = await Directory.systemTemp.createTemp('lp-asr-test-');
      addTearDown(() => root.delete(recursive: true));
      final bytes =
          Uint8List.fromList(List<int>.generate(1000, (i) => i % 251));
      final digest = sha256.convert(bytes).toString();
      final catalog = buildCatalog(bytes, digest);
      var fileRequests = 0;
      String? rangeHeader;
      final mock = MockClient((req) async {
        if (req.url.path == '/api/speech/models') {
          return http.Response(jsonEncode(catalog), 200);
        }
        fileRequests++;
        rangeHeader = req.headers['Range'] ?? req.headers['range'];
        final rawOffset = rangeHeader == null
            ? 0
            : int.parse(rangeHeader!.replaceAll('bytes=', '').replaceAll('-', ''));
        final slice = bytes.sublist(rawOffset);
        return http.Response.bytes(
          slice,
          rawOffset > 0 ? 206 : 200,
          headers: {
            'content-range':
                'bytes $rawOffset-${bytes.length - 1}/${bytes.length}',
          },
        );
      });
      final manager =
          AsrModelManager(httpClient: mock, rootProvider: () async => root);
      addTearDown(manager.dispose);

      final partial =
          File('${root.path}/moonshine-tiny-en-int8/tokens.txt.part');
      await partial.parent.create(recursive: true);
      await partial.writeAsBytes(bytes.sublist(0, 200));

      final ok = await manager.downloadModel(baseUrl: 'https://example.test');
      expect(ok, isTrue);
      expect(rangeHeader, 'bytes=200-');
      expect(manager.status, AsrModelStatus.ready);
      expect(manager.isReady, isTrue);
      expect(manager.progress, 1.0);
      expect(fileRequests, 1);
      final installed = File('${root.path}/moonshine-tiny-en-int8/tokens.txt');
      expect(await installed.readAsBytes(), bytes);
      expect(
        await File('${root.path}/moonshine-tiny-en-int8/manifest.json')
            .exists(),
        isTrue,
      );

      final again = await manager.downloadModel(baseUrl: 'https://example.test');
      expect(again, isTrue);
      expect(fileRequests, 1);
      await manager.refreshLocalStatus();
      expect(manager.isReady, isTrue);
      expect(manager.localModel?.id, 'moonshine-tiny-en-int8');
    });

    test('rejects corrupted downloads and leaves no final file', () async {
      final root = await Directory.systemTemp.createTemp('lp-asr-corrupt-');
      addTearDown(() => root.delete(recursive: true));
      final bytes = Uint8List.fromList(List<int>.filled(256, 7));
      final catalog = buildCatalog(bytes, List.filled(64, '0').join());
      final mock = MockClient((req) async {
        if (req.url.path == '/api/speech/models') {
          return http.Response(jsonEncode(catalog), 200);
        }
        return http.Response.bytes(bytes, 200);
      });
      final manager = AsrModelManager(
        httpClient: mock,
        rootProvider: () async => root,
        maxRetries: 0,
      );
      addTearDown(manager.dispose);

      final ok = await manager.downloadModel(baseUrl: 'https://example.test');
      expect(ok, isFalse);
      expect(manager.status, AsrModelStatus.error);
      expect(manager.error, contains('校验失败'));
      expect(
        await File('${root.path}/moonshine-tiny-en-int8/tokens.txt').exists(),
        isFalse,
      );
    });

    test('edge engine reports model-missing without echoing referenceText',
        () async {
      final engine = EdgeSpeechEngine();
      addTearDown(engine.dispose);
      final result = await engine.assessLocally(
        pcmFloatSamples: Float32List(160),
        referenceText: 'I want coffee.',
      );
      expect(engine.isReady, isFalse);
      expect(result.recognizedText, isEmpty);
      expect(result.overallScore, 0);
      expect(result.words.length, 3);
      expect(result.coachingTip, contains('下载离线'));

      final scored = EdgeSpeechEngine.scoreTranscriptLocally(
        recognizedText: '',
        referenceText: 'I want coffee.',
        hasModelWeights: true,
      );
      expect(scored.overallScore, 0);
      expect(scored.coachingTip, contains('未识别到有效语音'));
      expect(scored.words.every((w) => w.errorType == 'Omission'), isTrue);
    });

    test('AppState defaults to the server-managed cloud provider', () {
      final state = AppState();
      expect(state.activeProvider, CloudProviderType.linguapulseCloud);
      final cfg =
          CloudProviderConfig.defaultFor(CloudProviderType.linguapulseCloud);
      expect(cfg.isServerManaged, isTrue);
      expect(cfg.isConfigured, isTrue);
      expect(state.modelDownloadBaseUrl, CloudSyncConfig.defaultBaseUrl);
    });
  });
}
