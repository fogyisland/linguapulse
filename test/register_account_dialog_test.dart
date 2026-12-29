import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:lingua_pulse/core/models/cloud_provider_config.dart';
import 'package:lingua_pulse/core/models/cloud_sync_models.dart';
import 'package:lingua_pulse/core/models/lesson_item.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/services/cloud_sync_service.dart';
import 'package:lingua_pulse/core/services/config_repository.dart';
import 'package:lingua_pulse/features/settings/widgets/register_account_dialog.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// In-memory repository so the test never touches SharedPreferences or the
/// platform secure-storage channel.
class _FakeConfigRepository extends ConfigRepository {
  _FakeConfigRepository();

  @override
  Future<void> saveCloudSyncConfig(CloudSyncConfig config) async {}

  @override
  Future<void> saveCachedCloudLevel(UserLevelAssessment? level) async {}

  @override
  Future<void> saveUserProgress(UserProgress progress) async {}

  @override
  Future<void> savePendingAttempts(List<LearningAttemptRecord> attempts) async {}

  @override
  Future<void> saveCustomLessons(List<LessonSentence> lessons) async {}

  @override
  Future<DailyPracticePack?> loadDailyPractice() async => null;

  @override
  Future<void> saveDailyPractice(DailyPracticePack? pack) async {}

  @override
  Future<CloudSyncConfig> loadCloudSyncConfig() async => const CloudSyncConfig();

  @override
  Future<UserProgress> loadUserProgress() async => const UserProgress();

  @override
  Future<List<LearningAttemptRecord>> loadPendingAttempts() async => const [];

  @override
  Future<List<LessonSentence>> loadCustomLessons() async => const [];

  @override
  Future<UserLevelAssessment?> loadCachedCloudLevel() async => null;

  @override
  Future<HybridRoutingMode> loadRoutingMode() async => HybridRoutingMode.hybridAuto;

  @override
  Future<CloudProviderType> loadActiveProvider() async => CloudProviderType.azureSpeech;

  @override
  Future<Map<CloudProviderType, CloudProviderConfig>> loadAllConfigs() async => {
        for (final type in CloudProviderType.values)
          type: CloudProviderConfig.defaultFor(type),
      };

  @override
  Future<EdgeTtsConfig> loadEdgeTtsConfig() async => const EdgeTtsConfig();

  @override
  Future<void> saveRoutingMode(HybridRoutingMode mode) async {}

  @override
  Future<void> saveActiveProvider(CloudProviderType type) async {}

  @override
  Future<void> saveProviderConfig(CloudProviderConfig config) async {}

  @override
  Future<void> saveEdgeTtsConfig(EdgeTtsConfig config) async {}

  @override
  Future<String> loadSettingsUpdatedAt() async => '';

  @override
  Future<void> saveSettingsUpdatedAt(String value) async {}
}

Map<String, dynamic> _cloudLevel() => {
      'cefrLevel': 'A2',
      'calibratedScore': 40.0,
      'listeningScore': 40.0,
      'speakingScore': 40.0,
      'confidence': 0.5,
      'totalAttempts': 0,
      'weakPhonemes': [],
      'recommendation': '',
      'evaluatedAt': '2026-12-29T00:00:00Z',
    };

/// Strict registration rules pushed by the fake site-info endpoint.
Map<String, dynamic> _strictRules() => {
      'registration': {
        'requireEmail': true,
        'minUsernameLength': 4,
        'minPasswordLength': 10,
        'requireStrongPassword': true,
      },
    };

void main() {
  late int registerCalls;
  late Map<String, dynamic>? lastRegisterBody;

  setUp(() {
    registerCalls = 0;
    lastRegisterBody = null;
  });

  MockClient buildMockClient() {
    return MockClient((req) async {
      final path = req.url.path;
      if (path == '/api/site-info') {
        return http.Response.bytes(
          utf8.encode(jsonEncode({
            'site': {'name': 'LinguaPulse'},
            'policy': {'allowRegistration': true, ..._strictRules()},
          })),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (path == '/api/auth/register') {
        registerCalls += 1;
        lastRegisterBody =
            jsonDecode(req.body) as Map<String, dynamic>? ?? {};
        return http.Response.bytes(
          utf8.encode(jsonEncode({
            'token': 'tok_reg',
            'user': {'id': 'usr_reg', 'username': 'learnerg'},
            'level': _cloudLevel(),
          })),
          201,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (path == '/api/sync/upload') {
        return http.Response.bytes(
          utf8.encode(jsonEncode({
            'accepted': 0,
            'level': _cloudLevel(),
            'progress': {
              'streakDays': 0,
              'freezeCards': 0,
              'hintTokens': 0,
              'totalXp': 0,
              'dailyGoalXp': 50,
              'todayXp': 0,
              'comboCount': 0,
              'leagueName': '',
              'leagueRank': 0,
              'xpToPromote': 50,
              'chestClaimedToday': false,
              'completedSentenceIds': [],
              'reviewSentenceIds': [],
              'bestScoresBySentence': {},
              'weakPhonemes': [],
              'dailyQuests': [],
              'activityByDate': {},
              'lastActiveDate': '2026-12-29',
            },
          })),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (path == '/api/users/me/state') {
        return http.Response.bytes(
          utf8.encode(jsonEncode({
            'level': _cloudLevel(),
            'progress': {},
            'attempts': [],
            'lessons': [],
            'syncedAt': '2026-12-29T00:00:00Z',
          })),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (path == '/api/lessons') {
        return http.Response.bytes(
          utf8.encode(jsonEncode({'lessons': [], 'total': 0})),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      return http.Response('Not found', 404);
    });
  }

  Future<AppState> buildState(MockClient client) async {
    return AppState(
      configRepository: _FakeConfigRepository(),
      cloudSyncService: CloudSyncService(httpClient: client),
    );
  }

  Widget wrap(AppState state) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider<AppState>.value(value: state),
      ],
      child: const MaterialApp(
        home: Scaffold(body: Center(child: RegisterAccountDialog())),
      ),
    );
  }

  Future<void> fillValidForm(WidgetTester tester) async {
    await tester.enterText(
      find.widgetWithText(TextFormField, '用户名 *'),
      'learnerg',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '密码 *（至少 10 位，需含字母和数字）'),
      'Str0ngPass',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '确认密码 *'),
      'Str0ngPass',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '邮箱 *'),
      'learner@example.com',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '昵称（选填）'),
      '好学的人',
    );
    await tester.pump();
  }

  testWidgets('renders fields and validation labels from server rules',
      (tester) async {
    final state = await buildState(buildMockClient());
    await tester.pumpWidget(wrap(state));
    await tester.pumpAndSettle();

    // Email is mandatory per the strict rules: the label says so.
    expect(find.text('邮箱 *'), findsOneWidget);
    expect(find.text('邮箱（选填）'), findsNothing);
    expect(find.text('密码 *（至少 10 位，需含字母和数字）'), findsOneWidget);
    expect(find.text('确认密码 *'), findsOneWidget);
    expect(find.text('昵称（选填）'), findsOneWidget);
  });

  testWidgets('blocks submission until mandatory fields are valid',
      (tester) async {
    final state = await buildState(buildMockClient());
    await tester.pumpWidget(wrap(state));
    await tester.pumpAndSettle();

    // Submit an empty form: validators must fire, no request may be sent.
    await tester.tap(find.text('注册并登录'));
    await tester.pump();

    expect(find.text('请输入用户名'), findsOneWidget);
    expect(find.text('请输入密码'), findsOneWidget);
    expect(find.text('请再次输入密码'), findsOneWidget);
    expect(find.text('请输入邮箱'), findsOneWidget);
    expect(registerCalls, 0);
  });

  testWidgets('rejects a weak password per the strong-password rule',
      (tester) async {
    final state = await buildState(buildMockClient());
    await tester.pumpWidget(wrap(state));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextFormField, '用户名 *'),
      'learnerg',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '密码 *（至少 10 位，需含字母和数字）'),
      'onlyletters',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '确认密码 *'),
      'onlyletters',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '邮箱 *'),
      'learner@example.com',
    );
    await tester.pump();
    await tester.tap(find.text('注册并登录'));
    await tester.pump();

    expect(find.text('密码必须同时包含字母和数字'), findsOneWidget);
    expect(registerCalls, 0);
  });

  testWidgets('rejects mismatched password confirmation', (tester) async {
    final state = await buildState(buildMockClient());
    await tester.pumpWidget(wrap(state));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextFormField, '用户名 *'),
      'learnerg',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '密码 *（至少 10 位，需含字母和数字）'),
      'Str0ngPass',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '确认密码 *'),
      'different',
    );
    await tester.pump();
    await tester.enterText(
      find.widgetWithText(TextFormField, '邮箱 *'),
      'learner@example.com',
    );
    await tester.pump();
    await tester.tap(find.text('注册并登录'));
    await tester.pump();

    expect(find.text('两次输入的密码不一致'), findsOneWidget);
    expect(registerCalls, 0);
  });

  testWidgets('registers with email and displayName, then closes the dialog',
      (tester) async {
    final state = await buildState(buildMockClient());
    await tester.pumpWidget(wrap(state));
    await tester.pumpAndSettle();

    await fillValidForm(tester);
    await tester.tap(find.text('注册并登录'));
    await tester.pumpAndSettle();

    expect(registerCalls, 1);
    expect(lastRegisterBody?['username'], 'learnerg');
    expect(lastRegisterBody?['email'], 'learner@example.com');
    expect(lastRegisterBody?['displayName'], '好学的人');
    expect(find.byType(RegisterAccountDialog), findsNothing,
        reason: 'a successful registration closes the dialog');
    expect(state.cloudSyncConfig.isLoggedIn, isTrue);
  });

  testWidgets('shows server-side rejection without closing the dialog',
      (tester) async {
    final client = MockClient((req) async {
      final path = req.url.path;
      if (path == '/api/site-info') {
        return http.Response.bytes(
          utf8.encode(jsonEncode({
            'site': {},
            'policy': _strictRules(),
          })),
          200,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      if (path == '/api/auth/register') {
        return http.Response.bytes(
          utf8.encode(jsonEncode({'error': '该用户名已注册'})),
          409,
          headers: {'content-type': 'application/json; charset=utf-8'},
        );
      }
      return http.Response('Not found', 404);
    });
    final state = await buildState(client);
    await tester.pumpWidget(wrap(state));
    await tester.pumpAndSettle();

    await fillValidForm(tester);
    await tester.tap(find.text('注册并登录'));
    await tester.pumpAndSettle();

    expect(find.textContaining('该用户名已注册'), findsOneWidget);
    expect(find.byType(RegisterAccountDialog), findsOneWidget,
        reason: 'server errors keep the dialog open so the user can retry');
  });
}
