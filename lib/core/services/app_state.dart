import 'dart:async';
import 'dart:math';
import 'package:flutter/foundation.dart';
import '../data/sample_lessons.dart';
import '../models/app_settings_document.dart';
import '../models/cloud_provider_config.dart';
import '../models/cloud_sync_models.dart';
import '../models/lesson_item.dart';
import '../models/progress_rules.dart';
import '../models/speech_assessment.dart';
import 'asr_model_manager.dart';
import 'cloud_adapters/cloud_adapter_factory.dart';
import 'cloud_adapters/cloud_speech_adapter.dart';
import 'cloud_state_sync.dart';
import 'cloud_sync_service.dart';
import 'local_tts_service.dart';
import 'spaced_repetition.dart';
import 'config_repository.dart';
import 'edge_speech_engine.dart';
import 'hybrid_speech_router.dart';
import 'offline_content_cache.dart';
import 'tts_model_manager.dart';

/// Central application state.
///
/// The Node.js cloud platform owns all training data: the curriculum, the
/// attempt log, the derived progress (XP, quests, streak, mastered
/// sentences) and the CEFR evaluation. This class mirrors that state on the
/// device and only *reports* local actions (training attempts, counter
/// changes, personal sentences) back to the cloud, which returns the
/// authoritative values.
class AppState extends ChangeNotifier {
  AppState({
    ConfigRepository? configRepository,
    EdgeSpeechEngine? edgeEngine,
    CloudSyncService? cloudSyncService,
    AsrModelManager? asrModelManager,
    TtsModelManager? ttsModelManager,
    LocalTtsService? localTtsEngine,
  })  : _configRepo = configRepository ?? ConfigRepository(),
        _edgeEngine = edgeEngine ?? EdgeSpeechEngine(),
        _cloudSync = cloudSyncService ?? CloudSyncService(),
        _asrModels = asrModelManager ?? AsrModelManager(),
        _ownsAsrModels = asrModelManager == null,
        _ttsModels = ttsModelManager ?? TtsModelManager(),
        _ownsTtsModels = ttsModelManager == null,
        _localTts = localTtsEngine ?? LocalTtsService(),
        _ownsLocalTts = localTtsEngine == null {
    _router = HybridSpeechRouter(edgeEngine: _edgeEngine);
    _stateSync = CloudStateSync(service: _cloudSync);
    _asrModels.addListener(_onAsrModelChanged);
    _ttsModels.addListener(_onTtsModelChanged);
  }

  final ConfigRepository _configRepo;
  final EdgeSpeechEngine _edgeEngine;
  final CloudSyncService _cloudSync;
  final AsrModelManager _asrModels;
  final bool _ownsAsrModels;
  final TtsModelManager _ttsModels;
  final bool _ownsTtsModels;
  final LocalTtsService _localTts;
  final bool _ownsLocalTts;
  late final HybridSpeechRouter _router;
  late final CloudStateSync _stateSync;

  bool _isLoaded = false;
  HybridRoutingMode _routingMode = HybridRoutingMode.hybridAuto;
  CloudProviderType _activeProvider = CloudProviderType.linguapulseCloud;
  Map<CloudProviderType, CloudProviderConfig> _configs = {
    for (final t in CloudProviderType.values)
      t: CloudProviderConfig.defaultFor(t),
  };
  EdgeTtsConfig _edgeTtsConfig = const EdgeTtsConfig();
  CloudSyncConfig _cloudSyncConfig = const CloudSyncConfig();
  UserLevelAssessment? _cloudLevel;
  List<LearningAttemptRecord> _pendingAttempts = const [];

  UserProgress _progress = const UserProgress();
  List<LessonSentence> _customLessons = const [];
  int _selectedLessonIndex = 0;

  /// Curriculum owned by the cloud (built-in lessons + personal sentences).
  List<LessonSentence> _cloudLessons = const [];

  /// Immutable merged view of the active curriculum, rebuilt only when the
  /// cloud or the local personal list changes.
  List<LessonSentence> _lessonsCache = sampleLessonSentences;

  bool _isSyncing = false;
  DateTime? _lastCloudSyncAt;
  String? _lastCloudSyncError;
  Timer? _syncTimer;
  Timer? _counterPushTimer;
  Timer? _settingsPushTimer;

  /// Timestamp of the last local settings change, shared with the cloud for
  /// last-write-wins reconciliation. Empty until the user edits settings.
  String _settingsUpdatedAt = '';

  /// Incremented whenever a cloud settings document is applied, so the
  /// settings form rebuilds its text fields with the synced values.
  int _settingsRevision = 0;

  /// Baseline timestamp used before any local change so an existing cloud
  /// configuration always wins on first login.
  static const String _settingsEpoch = '1970-01-01T00:00:00.000Z';

  /// Spaced-repetition memory state across sentences, mistake wordbook, and
  /// vocabulary items (FSRS).
  Map<String, ReviewCard> _reviewCards = const {};

  /// Whether the local review state has unpublished changes (or has never
  /// been pushed). The settings payload embeds the full review-state section
  /// only while this flag is set — otherwise the section is omitted and the
  /// server preserves its copy, keeping review-card data out of the routine
  /// configuration round-trips (thousands of cards would push the settings
  /// document towards the request size limit on every sync).
  bool _reviewStateDirty = true;
  int _totalReviews = 0;
  int _newBestCount = 0;

  /// Total completed spaced-repetition reviews (for achievements).
  int get totalReviewCount => _totalReviews;

  /// Times the learner beat their own best score (for achievements).
  int get newBestCount => _newBestCount;

  /// Read-only view of all scheduled review cards, soonest due first.
  List<ReviewCard> get reviewCards {
    final cards = _reviewCards.values.toList()
      ..sort((a, b) => a.dueDate.compareTo(b.dueDate));
    return List<ReviewCard>.unmodifiable(cards);
  }

  /// Look-up for a single scheduled card by its exact key
  /// (`vocab:<word>` / `wordbook:<word>`). The word-sprint smart ordering
  /// uses it to bucket words by learning state without walking the whole
  /// sorted [reviewCards] list.
  ReviewCard? reviewCardByKey(String key) => _reviewCards[key];

  /// All cards due for review today (sentences + wordbook + vocabulary).
  List<ReviewCard> get dueAllReviewCards {
    final today = _todayDateKey();
    final due = _reviewCards.values
        .where((c) => c.isDueOn(today))
        .toList()
      ..sort((a, b) => a.dueDate.compareTo(b.dueDate));
    return List<ReviewCard>.unmodifiable(due);
  }

  /// Mistake wordbook cards due today.
  List<ReviewCard> get dueWordbookCards => dueAllReviewCards
      .where((c) => c.itemType == ReviewItemType.wordbook)
      .toList(growable: false);

  /// Graded vocabulary cards due today.
  List<ReviewCard> get dueVocabCards => dueAllReviewCards
      .where((c) => c.itemType == ReviewItemType.vocab)
      .toList(growable: false);

  /// Total number of due items across sentences, wordbook, and vocabulary.
  int get totalDueReviewCount => dueAllReviewCards.length;

  /// Sentences due for review today, ordered by most overdue first.
  List<LessonSentence> get dueReviewLessons {
    final due = dueAllReviewCards
        .where((c) => c.itemType == ReviewItemType.sentence);
    return due
        .map((c) => _lessonsCache.firstWhere(
              (l) => l.id == c.sentenceId,
              orElse: () => LessonSentence(
                id: c.sentenceId,
                text: '',
                translation: '',
                ipa: '',
                difficulty: 'B1',
                category: '复习',
              ),
            ))
        .where((l) => l.text.isNotEmpty)
        .toList(growable: false);
  }

  int get dueReviewCount => dueReviewLessons.length;

  /// Achievements derived from the current progress and review history.
  List<Achievement> get achievements => evaluateAchievements(
        streakDays: _progress.streakDays,
        totalXp: _progress.totalXp,
        masteredSentences: _progress.completedSentenceIds.length,
        totalReviews: _totalReviews,
        newBestCount: _newBestCount,
      );

  int get unlockedAchievementCount =>
      achievements.where((a) => a.unlocked).length;

  /// Records a review outcome and reschedules the card using FSRS.
  void _scheduleReview(
    String cardId,
    double score, {
    ReviewItemType itemType = ReviewItemType.sentence,
    String label = '',
  }) {
    final today = _todayDateKey();
    final existing = _reviewCards[cardId] ??
        ReviewCard(
          sentenceId: cardId,
          itemType: itemType,
          label: label,
          dueDate: today,
        );
    final rating = FsrsScheduler.ratingFromScore(score);
    final next = FsrsScheduler.review(existing, rating, today);
    _reviewCards = {..._reviewCards, cardId: next};
    _totalReviews += 1;
    _reviewStateDirty = true;
    unawaited(
      _configRepo
          .saveReviewState(_reviewCards, _totalReviews, _newBestCount)
          .catchError((_) {}),
    );
    final nowIso = DateTime.now().toUtc().toIso8601String();
    _settingsUpdatedAt = nowIso;
    unawaited(_configRepo.saveSettingsUpdatedAt(nowIso).catchError((_) {}));
    _scheduleSettingsPush();
  }

  /// Schedules a mistake-wordbook word review using FSRS.
  void recordWordbookReview({
    required String word,
    required double accuracyPercent,
  }) {
    final normalized = word.trim().toLowerCase();
    if (normalized.isEmpty) return;
    _scheduleReview(
      'wordbook:$normalized',
      accuracyPercent,
      itemType: ReviewItemType.wordbook,
      label: word.trim(),
    );
    notifyListeners();
  }

  /// Schedules a graded vocabulary entry review using FSRS.
  void recordVocabularyReview({
    required String word,
    required double accuracyPercent,
  }) {
    final normalized = word.trim().toLowerCase();
    if (normalized.isEmpty) return;
    _scheduleReview(
      'vocab:$normalized',
      accuracyPercent,
      itemType: ReviewItemType.vocab,
      label: word.trim(),
    );
    notifyListeners();
  }

  /// Today's curated practice pack, downloaded only on explicit user action.
  DailyPracticePack? _dailyPractice;
  bool _isDownloadingDaily = false;

  bool get isDownloadingDaily => _isDownloadingDaily;

  /// The pack cached on-device (may belong to an earlier day).
  DailyPracticePack? get dailyPractice => _dailyPractice;

  /// True when today's pack has been downloaded.
  bool get hasTodayPractice =>
      _dailyPractice != null && _dailyPractice!.date == _todayDateKey();

  /// True when the cached pack belongs to an earlier day and needs refreshing.
  bool get isDailyPracticeStale =>
      _dailyPractice != null && !hasTodayPractice;

  /// Today's local calendar key (yyyy-MM-dd).
  static String _todayDateKey() => UserProgress.formatDate(DateTime.now());

  bool get isLoaded => _isLoaded;
  HybridRoutingMode get routingMode => _routingMode;
  CloudProviderType get activeProvider => _activeProvider;
  CloudProviderConfig get activeConfig =>
      _configs[_activeProvider] ?? CloudProviderConfig.defaultFor(_activeProvider);
  Map<CloudProviderType, CloudProviderConfig> get allConfigs => _configs;
  EdgeTtsConfig get edgeTtsConfig => _edgeTtsConfig;
  CloudSyncConfig get cloudSyncConfig => _cloudSyncConfig;
  int get settingsRevision => _settingsRevision;
  UserLevelAssessment? get cloudLevel => _cloudLevel;
  int get pendingSyncCount => _pendingAttempts.length;

  /// True while a cloud round-trip is in flight.
  bool get isSyncing => _isSyncing;

  /// Timestamp of the last successful cloud synchronization.
  DateTime? get lastCloudSyncAt => _lastCloudSyncAt;

  /// Last synchronization error message (null when the last sync succeeded).
  String? get lastCloudSyncError => _lastCloudSyncError;

  /// True when the cloud curriculum is in use (the app mirrors the cloud).
  bool get isCloudCurriculumLoaded => _cloudLessons.isNotEmpty;

  /// Test-only: forces a review card to be due today so the due-review queue
  /// can be verified without waiting a real day.
  void debugForceDueToday(String sentenceId) {
    final card = _reviewCards[sentenceId];
    if (card == null) return;
    _reviewCards = {
      ..._reviewCards,
      sentenceId: card.copyWith(dueDate: _todayDateKey()),
    };
    _reviewStateDirty = true;
  }

  UserProgress get progress => _progress;
  List<LessonSentence> get lessons => _lessonsCache;
  LessonSentence get currentLesson {
    if (_lessonsCache.isEmpty) {
      throw StateError('No lessons available: add a custom sentence to begin.');
    }
    final index = _selectedLessonIndex.clamp(0, _lessonsCache.length - 1);
    return _lessonsCache[index];
  }

  int get selectedLessonIndex => _selectedLessonIndex;
  HybridSpeechRouter get router => _router;
  EdgeSpeechEngine get edgeEngine => _edgeEngine;

  /// Manager for the downloadable offline ASR model package.
  AsrModelManager get asrModels => _asrModels;

  /// Manager for the downloadable offline TTS (Kokoro) model package.
  TtsModelManager get ttsModels => _ttsModels;

  /// On-device neural TTS engine used as the offline fallback voice.
  LocalTtsService get localTts => _localTts;

  /// Origin used for model catalog + downloads (the signed-in cloud server,
  /// or the production domain for guests).
  String get modelDownloadBaseUrl {
    final base = _cloudSyncConfig.baseUrl.trim();
    return base.isEmpty ? CloudSyncConfig.defaultBaseUrl : base;
  }

  /// Current cloud endpoint (self-hosted override or the production domain).
  String get cloudBaseUrl => modelDownloadBaseUrl;

  /// Points the app at a self-hosted cloud endpoint.
  ///
  /// Self-hosted deployments (own server, LAN address, or a loopback address
  /// forwarded with `adb reverse`) need their own origin, otherwise every
  /// cloud call - login, sync, TTS proxy, offline model download - fails with
  /// a DNS error. Pass an empty string to restore the default domain.
  ///
  /// Returns an error message when the address is not a valid http(s) URL.
  Future<String?> setCloudBaseUrl(String url) async {
    final value = url.trim();
    if (value.isEmpty) {
      await _configRepo.saveCloudBaseUrlOverride('');
      _cloudSyncConfig = _cloudSyncConfig.copyWith(
        baseUrl: CloudSyncConfig.defaultBaseUrl,
      );
      await _configRepo.saveCloudSyncConfig(_cloudSyncConfig);
      notifyListeners();
      return null;
    }
    final uri = Uri.tryParse(value);
    if (uri == null || !uri.hasAuthority || !['http', 'https'].contains(uri.scheme)) {
      return '云端地址必须是有效的 http:// 或 https:// 地址';
    }
    final normalized = value.replaceAll(RegExp(r'/+$'), '');
    await _configRepo.saveCloudBaseUrlOverride(normalized);
    _cloudSyncConfig = _cloudSyncConfig.copyWith(baseUrl: normalized);
    await _configRepo.saveCloudSyncConfig(_cloudSyncConfig);
    notifyListeners();
    return null;
  }

  void _onAsrModelChanged() {
    notifyListeners();
  }

  void _onTtsModelChanged() {
    // Warm up the synthesis engine as soon as the model lands on disk so the
    // first offline playback does not pay the load cost.
    final path = _ttsModels.localModelPath;
    if (_ttsModels.isReady && path != null && !_localTts.isReady) {
      unawaited(
        _localTts
            .ensureLoaded(path)
            .catchError((Object _) => false),
      );
    }
    notifyListeners();
  }

  /// Downloads the offline TTS model, verifies it and preloads the local
  /// synthesis engine so playback works without any network.
  Future<void> downloadTtsModel() async {
    final ok = await _ttsModels.downloadModel(baseUrl: modelDownloadBaseUrl);
    if (ok) {
      final path = _ttsModels.localModelPath;
      if (path != null) {
        await _localTts.ensureLoaded(path);
      }
      debugPrint(
        'TTS model installed; local engine ready=${_localTts.isReady}',
      );
    }
    notifyListeners();
  }

  /// Removes the downloaded TTS model and unloads the local engine.
  Future<void> deleteTtsModel() async {
    await _localTts.unload();
    await _ttsModels.deleteModel();
    notifyListeners();
  }

  /// Downloads the offline ASR model with progress + SHA-256 verification,
  /// then reloads the on-device engine so evaluations work without network.
  Future<void> downloadAsrModel() async {
    final ok = await _asrModels.downloadModel(baseUrl: modelDownloadBaseUrl);
    if (ok) {
      await _edgeEngine.reload();
      debugPrint('ASR model installed; edge engine ready=${_edgeEngine.isReady}');
    }
    notifyListeners();
  }

  /// Removes the downloaded ASR model and unloads the on-device engine.
  Future<void> deleteAsrModel() async {
    await _asrModels.deleteModel();
    await _edgeEngine.reload();
    notifyListeners();
  }

  Future<void> init() async {
    await _edgeEngine.initialize();
    await _asrModels.refreshLocalStatus();
    await _ttsModels.refreshLocalStatus();
    final ttsModelPath = _ttsModels.localModelPath;
    if (ttsModelPath != null && !_localTts.isReady) {
      unawaited(_localTts.ensureLoaded(ttsModelPath).catchError((Object _) => false));
    }
    _routingMode = await _configRepo.loadRoutingMode();
    _activeProvider = await _configRepo.loadActiveProvider();
    _configs = await _configRepo.loadAllConfigs();
    await _migrateLegacyDefaultProvider();
    _edgeTtsConfig = await _configRepo.loadEdgeTtsConfig();
    _cloudSyncConfig = await _configRepo.loadCloudSyncConfig();
    _settingsUpdatedAt = await _configRepo.loadSettingsUpdatedAt();
    _cloudLevel = await _configRepo.loadCachedCloudLevel();
    _pendingAttempts = await _configRepo.loadPendingAttempts();
    _progress = await _configRepo.loadUserProgress();
    final reviewState = await _configRepo.loadReviewState();
    _reviewCards = reviewState.cards;
    _totalReviews = reviewState.totalReviews;
    _newBestCount = reviewState.newBestCount;
    _customLessons = await _configRepo.loadCustomLessons();
    _dailyPractice = await _configRepo.loadDailyPractice();
    _cloudLessons = await _configRepo.loadCloudLessons();
    _refreshLessonCache();
    _isLoaded = true;
    notifyListeners();
    // A cached session continues from the cloud right away.
    if (_cloudSyncConfig.isLoggedIn) {
      unawaited(syncWithCloud().catchError((Object _) => null));
    }
    // Refresh the offline content snapshot in the background once per day
    // ("每日缓存"); failures stay silent — the last snapshot remains usable.
    if (!kIsWeb) {
      unawaited(_autoRefreshOfflineCache());
    }
  }

  bool _disposed = false;

  @override
  void notifyListeners() {
    if (_disposed) return;
    super.notifyListeners();
  }

  /// Re-downloads the offline content snapshot when the last full cache is
  /// older than 20 hours. Never surfaces errors: offline caching is a
  /// background convenience, not a blocking boot step.
  Future<void> _autoRefreshOfflineCache() async {
    try {
      final cache = OfflineContentCache.instance;
      if (!await cache.isStorageAvailable()) return;
      final manifest = await cache.loadManifest();
      if (!manifest.isStale || cache.isCachingAll) return;
      debugPrint('[AppState] offline cache stale; refreshing in background');
      if (_cloudSyncConfig.isLoggedIn) {
        try {
          await syncWithCloud();
        } catch (error) {
          debugPrint('[AppState] offline auto-sync skipped: $error');
        }
      }
      await cache.cacheAll(baseUrl: _cloudSyncConfig.baseUrl);
      debugPrint('[AppState] offline cache refreshed');
    } catch (error) {
      debugPrint('[AppState] offline cache refresh failed: $error');
    }
  }

  /// Moves devices that still point at an unconfigured Azure provider to the
  /// server-managed provider, which works out of the box at zero cost.
  Future<void> _migrateLegacyDefaultProvider() async {
    if (_activeProvider != CloudProviderType.azureSpeech) return;
    final azure = _configs[CloudProviderType.azureSpeech];
    if (azure != null && azure.isConfigured) return;
    _activeProvider = CloudProviderType.linguapulseCloud;
    await _configRepo.saveActiveProvider(_activeProvider);
  }

  void _refreshLessonCache() {
    final source = _cloudLessons.isNotEmpty
        ? _cloudLessons
        : [...sampleLessonSentences, ..._customLessons];
    _lessonsCache = List<LessonSentence>.unmodifiable(source);
    if (_lessonsCache.isNotEmpty) {
      _selectedLessonIndex =
          _selectedLessonIndex.clamp(0, _lessonsCache.length - 1);
    }
  }

  void selectLesson(int index) {
    if (index < 0 || index >= _lessonsCache.length) return;
    _selectedLessonIndex = index;
    notifyListeners();
  }

  void selectLessonById(String id) {
    final idx = _lessonsCache.indexWhere((l) => l.id == id);
    if (idx != -1) {
      selectLesson(idx);
    }
  }

  /// Creates a personal sentence locally and mirrors it into the cloud
  /// library so it becomes available on every device.
  Future<void> addCustomLesson({
    required String text,
    String translation = '',
    String difficulty = 'B1',
    String category = '自定义练习',
  }) async {
    final trimmed = text.trim();
    if (trimmed.length < 3) return;
    final lesson = LessonSentence(
      id: 'custom_${DateTime.now().microsecondsSinceEpoch}',
      text: trimmed,
      translation:
          translation.trim().isEmpty ? '自定义练习句' : translation.trim(),
      ipa: '',
      difficulty: difficulty,
      category: category,
    );
    _customLessons = [..._customLessons, lesson];
    _refreshLessonCache();
    _selectedLessonIndex = _lessonsCache.length - 1;
    notifyListeners();
    if (_isLoaded) {
      await _configRepo.saveCustomLessons(_customLessons);
    }
    if (_cloudSyncConfig.isLoggedIn) {
      await _pushCloudLessons([lesson]);
    }
  }

  void selectNextLesson() {
    if (_lessonsCache.isEmpty) return;
    _selectedLessonIndex = (_selectedLessonIndex + 1) % _lessonsCache.length;
    notifyListeners();
  }

  Future<void> setRoutingMode(HybridRoutingMode mode) async {
    final isChanged = _routingMode != mode;
    _routingMode = mode;
    await _configRepo.saveRoutingMode(mode);
    if (isChanged) _markSettingsChanged();
    notifyListeners();
  }

  Future<void> setActiveProvider(CloudProviderType type) async {
    final isChanged = _activeProvider != type;
    _activeProvider = type;
    await _configRepo.saveActiveProvider(type);
    if (isChanged) _markSettingsChanged();
    notifyListeners();
  }

  Future<void> updateProviderConfig(CloudProviderConfig config) async {
    _configs[config.type] = config;
    await _configRepo.saveProviderConfig(config);
    _markSettingsChanged();
    notifyListeners();
  }

  Future<void> updateEdgeTtsConfig(EdgeTtsConfig config) async {
    _edgeTtsConfig = config;
    await _configRepo.saveEdgeTtsConfig(config);
    _markSettingsChanged();
    notifyListeners();
  }

  Future<void> registerCloudAccount({
    String? baseUrl,
    required String username,
    required String password,
    String email = '',
    String displayName = '',
  }) async {
    final res = await _cloudSync.register(
      baseUrl: _resolveCloudBaseUrl(baseUrl),
      username: username,
      password: password,
      email: email,
      displayName: displayName,
    );
    _cloudSyncConfig = res.config;
    _cloudLevel = res.level;
    await _configRepo.saveCloudSyncConfig(_cloudSyncConfig);
    await _configRepo.saveCachedCloudLevel(_cloudLevel);
    notifyListeners();
    await syncWithCloud();
  }

  /// Fetches the admin-configurable registration rules for the register
  /// dialog. Falls back to the safe defaults on any error.
  Future<RegistrationRules> fetchRegistrationRules({String? baseUrl}) {
    return _cloudSync.fetchRegistrationRules(_resolveCloudBaseUrl(baseUrl));
  }

  Future<void> loginCloudAccount({
    String? baseUrl,
    required String username,
    required String password,
  }) async {
    final res = await _cloudSync.login(
      baseUrl: _resolveCloudBaseUrl(baseUrl),
      username: username,
      password: password,
    );
    _cloudSyncConfig = res.config;
    _cloudLevel = res.level;
    await _configRepo.saveCloudSyncConfig(_cloudSyncConfig);
    await _configRepo.saveCachedCloudLevel(_cloudLevel);
    notifyListeners();
    // The cloud owns the training data and the device settings: the initial
    // sync pushes local data and adopts whatever the cloud holds.
    await syncWithCloud();
  }

  /// Resolves the cloud origin from an explicit override (tests / legacy
  /// callers) or the current configuration, falling back to the production
  /// domain.
  String _resolveCloudBaseUrl(String? override) {
    final trimmedOverride = override?.trim() ?? '';
    if (trimmedOverride.isNotEmpty) return trimmedOverride;
    final current = _cloudSyncConfig.baseUrl.trim();
    return current.isEmpty ? CloudSyncConfig.defaultBaseUrl : current;
  }

  Future<void> logoutCloudAccount() async {
    _syncTimer?.cancel();
    _counterPushTimer?.cancel();
    _settingsPushTimer?.cancel();
    final previous = _cloudSyncConfig;
    _cloudSyncConfig = CloudSyncConfig(baseUrl: _cloudSyncConfig.baseUrl);
    _cloudLevel = null;
    _cloudLessons = const [];
    _pendingAttempts = const [];
    _dailyPractice = null;
    _progress = const UserProgress();
    _lastCloudSyncAt = null;
    _lastCloudSyncError = null;
    _refreshLessonCache();
    await _configRepo.saveCloudSyncConfig(_cloudSyncConfig);
    await _configRepo.saveCachedCloudLevel(null);
    await _configRepo.savePendingAttempts(const []);
    await _configRepo.saveDailyPractice(null);
    await _configRepo.saveUserProgress(_progress);
    // Personal sentences must not leak across accounts; the offline cache
    // file snapshot (public word/scene/story content) is intentionally kept.
    try {
      await _configRepo.saveCloudLessons(const []);
    } catch (error) {
      debugPrint('[AppState] clear saved cloud lessons failed: $error');
    }
    notifyListeners();
    if (previous.isLoggedIn) {
      unawaited(_cloudSync.logout(previous));
    }
  }

  Future<UserLevelAssessment?> refreshCloudLevel() async {
    if (!_cloudSyncConfig.isLoggedIn) return null;
    final level = await _cloudSync.fetchMyLevel(_cloudSyncConfig);
    _cloudLevel = level;
    await _configRepo.saveCachedCloudLevel(_cloudLevel);
    notifyListeners();
    return level;
  }

  Future<bool> testProviderConnection(CloudProviderType type) async {
    final cfg = _configs[type] ?? CloudProviderConfig.defaultFor(type);
    final adapter = CloudAdapterFactory.create(type);
    return adapter.testConnection(cfg);
  }

  /// Records a dictation attempt locally for instant feedback and reports it
  /// to the cloud, which owns the authoritative progress.
  int recordDictationOutcome({
    required String sentenceId,
    required double accuracyPercent,
  }) {
    final outcome = ProgressRules.afterDictation(
      _progress,
      sentenceId: sentenceId,
      accuracyPercent: accuracyPercent,
    );
    _progress = outcome.progress;
    _scheduleReview(sentenceId, accuracyPercent);
    notifyListeners();
    _persistProgress();
    _enqueueAttempt(
      LearningAttemptRecord(
        clientAttemptId: 'dic_${DateTime.now().microsecondsSinceEpoch}',
        sentenceId: sentenceId,
        mode: 'dictation',
        difficulty: _difficultyForSentence(sentenceId),
        overallScore: accuracyPercent,
        accuracyScore: accuracyPercent,
        createdAt: DateTime.now().toUtc().toIso8601String(),
        localDate: UserProgress.formatDate(DateTime.now()),
      ),
    );
    return outcome.gainedXp;
  }

  /// Records a speaking assessment outcome (personal best, quests, combo)
  /// and reports it to the cloud.
  ({int gainedXp, bool isNewBest}) recordPronunciationOutcome({
    required String sentenceId,
    required double overallScore,
  }) {
    final outcome = ProgressRules.afterSpeaking(
      _progress,
      sentenceId: sentenceId,
      overallScore: overallScore,
    );
    _progress = outcome.progress;
    if (outcome.isNewBest) _newBestCount += 1;
    _scheduleReview(sentenceId, overallScore);
    notifyListeners();
    _persistProgress();
    _enqueueAttempt(
      LearningAttemptRecord(
        clientAttemptId: 'spk_${DateTime.now().microsecondsSinceEpoch}',
        sentenceId: sentenceId,
        mode: 'pronunciation',
        difficulty: _difficultyForSentence(sentenceId),
        overallScore: overallScore,
        accuracyScore: overallScore,
        fluencyScore: overallScore,
        completenessScore: overallScore,
        prosodyScore: overallScore,
        createdAt: DateTime.now().toUtc().toIso8601String(),
        localDate: UserProgress.formatDate(DateTime.now()),
      ),
    );
    return (gainedXp: outcome.gainedXp, isNewBest: outcome.isNewBest);
  }

  String _difficultyForSentence(String sentenceId) {
    final idx = _lessonsCache.indexWhere((l) => l.id == sentenceId);
    return idx >= 0 ? _lessonsCache[idx].difficulty : 'B1';
  }

  void _enqueueAttempt(LearningAttemptRecord record) {
    _pendingAttempts = [..._pendingAttempts, record];
    if (_isLoaded) {
      _configRepo.savePendingAttempts(_pendingAttempts);
      if (_cloudSyncConfig.enabled && _cloudSyncConfig.isLoggedIn) {
        _scheduleCloudSync();
      }
    }
  }

  /// Consumes 1 hint token in dictation mode to prevent frustration churn.
  bool consumeHintToken() {
    if (_progress.hintTokens <= 0) return false;
    _progress = _progress.copyWith(hintTokens: _progress.hintTokens - 1);
    notifyListeners();
    _persistProgress();
    _scheduleCounterPush();
    return true;
  }

  /// Claims the daily mystery chest once all daily quests are complete.
  String claimDailyChest() {
    if (!_progress.canClaimDailyChest) return '';
    _progress = _progress.copyWith(
      chestClaimedToday: true,
      totalXp: _progress.totalXp + 30,
      todayXp: _progress.todayXp + 30,
      hintTokens: _progress.hintTokens + 2,
      xpToPromote: max(0, _progress.xpToPromote - 30),
    );
    notifyListeners();
    _persistProgress();
    _scheduleCounterPush();
    return '宝箱开启成功！获得 +30 XP 与 2 张听写提示卡';
  }

  void awardXp(int xp, {String? completedSentenceId}) {
    final nextCompleted = {..._progress.completedSentenceIds};
    if (completedSentenceId != null) {
      nextCompleted.add(completedSentenceId);
    }
    _applyProgressUpdate(
      gainedXp: xp,
      completedSentenceIds: nextCompleted,
    );
  }

  void useFreezeCard() {
    if (_progress.freezeCards <= 0) return;
    _progress = _progress.copyWith(freezeCards: _progress.freezeCards - 1);
    notifyListeners();
    _persistProgress();
    _scheduleCounterPush();
  }

  void _persistProgress() {
    if (_isLoaded) {
      _configRepo.saveUserProgress(_progress);
    }
  }

  void _applyProgressUpdate({
    required int gainedXp,
    int? comboCount,
    Set<String>? completedSentenceIds,
    Set<String>? reviewSentenceIds,
    Map<String, double>? bestScoresBySentence,
    List<DailyQuest>? dailyQuests,
  }) {
    final nextPromote = max(0, _progress.xpToPromote - gainedXp);
    final promoted = _progress.xpToPromote > 0 && nextPromote == 0;
    _progress = _progress.copyWith(
      totalXp: _progress.totalXp + gainedXp,
      todayXp: _progress.todayXp + gainedXp,
      comboCount: comboCount ?? _progress.comboCount,
      xpToPromote: nextPromote,
      leagueRank:
          promoted ? max(1, _progress.leagueRank - 1) : _progress.leagueRank,
      completedSentenceIds:
          completedSentenceIds ?? _progress.completedSentenceIds,
      reviewSentenceIds: reviewSentenceIds ?? _progress.reviewSentenceIds,
      bestScoresBySentence:
          bestScoresBySentence ?? _progress.bestScoresBySentence,
      dailyQuests: dailyQuests ?? _progress.dailyQuests,
      activityByDate: _activityWith(gainedXp),
    );
    notifyListeners();
    _persistProgress();
  }

  /// Returns the activity map with [xp] attributed to today, powering the
  /// weekly footprint strip.
  Map<String, int> _activityWith(int xp) {
    if (xp <= 0) return _progress.activityByDate;
    final today = UserProgress.formatDate(DateTime.now());
    final next = Map<String, int>.from(_progress.activityByDate);
    next[today] = (next[today] ?? 0) + xp;
    return next;
  }

  /// Downloads today's curated practice pack from the cloud. This is the only
  /// place the daily pack is fetched - it runs when the user taps
  /// "同步今日数据" (and never automatically on launch).
  Future<DailyPracticePack> syncDailyPractice({int count = 3}) async {
    if (!_cloudSyncConfig.isLoggedIn) {
      throw StateError('请先登录云端账号，再同步今日练习。');
    }
    if (_isDownloadingDaily) {
      if (_dailyPractice != null) return _dailyPractice!;
      throw StateError('正在同步今日练习，请稍候。');
    }
    _isDownloadingDaily = true;
    notifyListeners();
    try {
      final pack = await _cloudSync.fetchDailyPractice(
        config: _cloudSyncConfig,
        count: count,
      );
      _dailyPractice = pack;
      await _configRepo.saveDailyPractice(pack);

      // Merge today's sentences into the curriculum so "开始练习" can select
      // them directly, even when the cloud library has not been pulled yet.
      if (_cloudLessons.isEmpty) {
        final merged = [...sampleLessonSentences, ..._customLessons];
        final existingIds = merged.map((l) => l.id).toSet();
        for (final item in pack.items) {
          if (!existingIds.contains(item.sentenceId)) {
            merged.add(item.toLesson());
          }
        }
        _lessonsCache = List<LessonSentence>.unmodifiable(merged);
      } else {
        final merged = [..._cloudLessons];
        final existingIds = merged.map((l) => l.id).toSet();
        for (final item in pack.items) {
          if (!existingIds.contains(item.sentenceId)) {
            merged.add(item.toLesson());
          }
        }
        _cloudLessons = merged;
        _refreshLessonCache();
      }

      _lastCloudSyncAt = DateTime.now();
      _lastCloudSyncError = null;
      return pack;
    } catch (error) {
      _lastCloudSyncError = error.toString();
      rethrow;
    } finally {
      _isDownloadingDaily = false;
      notifyListeners();
    }
  }

  /// Selects one of today's sentences and switches the practice tabs to it.
  void selectDailyPracticeItem(String sentenceId) {
    selectLessonById(sentenceId);
  }

  /// Full cloud round-trip: uploads local actions and adopts the
  /// authoritative cloud progress, level and curriculum.
  Future<CloudSyncResult?> syncWithCloud() async {
    if (!_cloudSyncConfig.enabled || !_cloudSyncConfig.isLoggedIn) return null;
    if (_isSyncing) return null;
    _isSyncing = true;
    notifyListeners();
    try {
      final attempts = List<LearningAttemptRecord>.from(_pendingAttempts);
      final includedReviewState = _reviewStateDirty;
      final result = await _stateSync.push(
        config: _cloudSyncConfig,
        attempts: attempts,
        progress: _progress,
        settings: _buildSettingsPayload(),
      );
      if (attempts.isNotEmpty) {
        final uploadedIds = attempts.map((a) => a.clientAttemptId).toSet();
        _pendingAttempts = _pendingAttempts
            .where((a) => !uploadedIds.contains(a.clientAttemptId))
            .toList(growable: false);
        await _configRepo.savePendingAttempts(_pendingAttempts);
      }
      if (includedReviewState) {
        _reviewStateDirty = false;
      }
      await _applyCloudResult(result);
      _lastCloudSyncAt = result.syncedAt;
      _lastCloudSyncError = null;
      return result;
    } catch (error) {
      _lastCloudSyncError = error.toString();
      rethrow;
    } finally {
      _isSyncing = false;
      notifyListeners();
    }
  }

  /// Pushes only the client-side counters (hint tokens, chest, league).
  Future<CloudSyncResult?> pushCloudCounters() async {
    if (!_cloudSyncConfig.isLoggedIn) return null;
    final result = await _stateSync.pushCounters(
      config: _cloudSyncConfig,
      progress: _progress,
    );
    await _applyCloudResult(result);
    _lastCloudSyncAt = result.syncedAt;
    _lastCloudSyncError = null;
    notifyListeners();
    return result;
  }

  /// Mirrors the authoritative cloud state onto the device.
  Future<void> _applyCloudResult(CloudSyncResult result) async {
    if (result.progress != null) {
      _progress = result.progress!;
      try {
        await _configRepo.saveUserProgress(_progress);
      } catch (error) {
        debugPrint('[AppState] saveUserProgress failed: $error');
      }
    }
    if (result.level != null) {
      _cloudLevel = result.level;
      try {
        await _configRepo.saveCachedCloudLevel(_cloudLevel);
      } catch (error) {
        debugPrint('[AppState] saveCachedCloudLevel failed: $error');
      }
    }
    if (result.curriculum.isNotEmpty) {
      _cloudLessons = result.curriculum;
      _refreshLessonCache();
      // Persist the cloud-owned curriculum so an offline restart still
      // serves the real lesson list instead of the built-in samples.
      try {
        await _configRepo.saveCloudLessons(_cloudLessons);
      } catch (error) {
        debugPrint('[AppState] saveCloudLessons failed: $error');
      }
    }
    if (result.settings != null) {
      await _applySettingsDocument(result.settings!);
    }
  }

  /// Serialises the current device configuration for cloud synchronization.
  ///
  /// The review-state section is embedded only while [_reviewStateDirty] is
  /// set (cards changed locally, or never pushed). Omitting it on routine
  /// configuration round-trips lets the server preserve its per-user copy
  /// instead of re-uploading every card each time.
  Map<String, dynamic> _buildSettingsPayload() {
    final document = AppSettingsDocument(
      routingMode: _routingMode,
      activeProvider: _activeProvider,
      providerConfigs: Map<CloudProviderType, CloudProviderConfig>.unmodifiable(
        _configs,
      ),
      edgeTtsConfig: _edgeTtsConfig,
      reviewCards: _reviewStateDirty ? _reviewCards : null,
      totalReviews: _reviewStateDirty ? _totalReviews : null,
      newBestCount: _reviewStateDirty ? _newBestCount : null,
      updatedAt: _settingsUpdatedAt.isEmpty ? _settingsEpoch : _settingsUpdatedAt,
    );
    return document.toJson();
  }

  /// Marks local settings as edited (new last-write-wins timestamp) so the
  /// cloud accepts this device's configuration and other devices pick it up.
  void _markSettingsChanged() {
    _settingsUpdatedAt = DateTime.now().toUtc().toIso8601String();
    if (_isLoaded) {
      unawaited(_configRepo.saveSettingsUpdatedAt(_settingsUpdatedAt));
    }
    _scheduleSettingsPush();
  }

  /// Adopts a cloud configuration document, persisting every applied value so
  /// the sync survives an app restart.
  Future<void> _applySettingsDocument(Map<String, dynamic> raw) async {
    final doc = AppSettingsDocument.tryParse(raw);
    if (doc == null) return;
    var hasConfigChanged = false;
    if (doc.routingMode != null && doc.routingMode != _routingMode) {
      _routingMode = doc.routingMode!;
      await _configRepo.saveRoutingMode(_routingMode);
      hasConfigChanged = true;
    }
    if (doc.activeProvider != null && doc.activeProvider != _activeProvider) {
      _activeProvider = doc.activeProvider!;
      await _configRepo.saveActiveProvider(_activeProvider);
      hasConfigChanged = true;
    }
    for (final entry in doc.providerConfigs.entries) {
      final existing = _configs[entry.key];
      // Cloud settings documents omit secrets; preserve locally stored keys
      // so a routine sync never overwrites them with empty strings.
      final merged = existing == null
          ? entry.value
          : entry.value.copyWith(
              apiKey: entry.value.apiKey.isEmpty
                  ? existing.apiKey
                  : entry.value.apiKey,
              secondaryKey: entry.value.secondaryKey.isEmpty
                  ? existing.secondaryKey
                  : entry.value.secondaryKey,
            );
      if (existing == null || !_sameProviderConfig(existing, merged)) {
        _configs[entry.key] = merged;
        await _configRepo.saveProviderConfig(merged);
        hasConfigChanged = true;
      }
    }
    if (doc.edgeTtsConfig != null) {
      final rawIncoming = doc.edgeTtsConfig!;
      final incoming = rawIncoming.apiKey.isEmpty &&
              _edgeTtsConfig.apiKey.isNotEmpty
          ? rawIncoming.copyWith(apiKey: _edgeTtsConfig.apiKey)
          : rawIncoming;
      if (!_sameEdgeTtsConfig(_edgeTtsConfig, incoming)) {
        _edgeTtsConfig = incoming;
        await _configRepo.saveEdgeTtsConfig(_edgeTtsConfig);
        hasConfigChanged = true;
      }
    }
    if (doc.reviewCards != null) {
      final merged = Map<String, ReviewCard>.from(_reviewCards);
      var reviewChanged = false;
      for (final entry in doc.reviewCards!.entries) {
        final remote = entry.value;
        if (ReviewCard.remoteWinsOver(merged[entry.key], remote)) {
          merged[entry.key] = remote;
          reviewChanged = true;
        }
      }
      final nextTotal = max(_totalReviews, doc.totalReviews ?? 0);
      final nextBest = max(_newBestCount, doc.newBestCount ?? 0);
      if (reviewChanged ||
          nextTotal != _totalReviews ||
          nextBest != _newBestCount) {
        _reviewCards = Map<String, ReviewCard>.unmodifiable(merged);
        _totalReviews = nextTotal;
        _newBestCount = nextBest;
        await _configRepo.saveReviewState(
          _reviewCards,
          _totalReviews,
          _newBestCount,
        );
      }
    }
    final updatedAt = doc.updatedAt.trim();
    if (updatedAt.isNotEmpty) {
      _settingsUpdatedAt = updatedAt;
      await _configRepo.saveSettingsUpdatedAt(updatedAt);
    }
    if (hasConfigChanged) {
      _settingsRevision += 1;
    }
    notifyListeners();
  }

  static bool _sameProviderConfig(
    CloudProviderConfig a,
    CloudProviderConfig b,
  ) =>
      a.type == b.type &&
      a.enabled == b.enabled &&
      a.apiKey == b.apiKey &&
      a.secondaryKey == b.secondaryKey &&
      a.endpoint == b.endpoint &&
      a.region == b.region &&
      a.modelName == b.modelName &&
      a.accentTarget == b.accentTarget &&
      a.timeoutSeconds == b.timeoutSeconds;

  static bool _sameEdgeTtsConfig(EdgeTtsConfig a, EdgeTtsConfig b) =>
      a.enabled == b.enabled &&
      a.endpoint == b.endpoint &&
      a.voice == b.voice &&
      a.apiKey == b.apiKey &&
      a.timeoutSeconds == b.timeoutSeconds;

  /// Pushes the device configuration to the cloud account and adopts the
  /// authoritative (last-write-wins) document the cloud returns.
  Future<void> pushSettingsToCloud() async {
    if (!_cloudSyncConfig.isLoggedIn) return;
    final includedReviewState = _reviewStateDirty;
    final saved = await _stateSync.pushSettings(
      config: _cloudSyncConfig,
      settings: _buildSettingsPayload(),
    );
    if (saved != null) {
      if (includedReviewState) {
        _reviewStateDirty = false;
      }
      await _applySettingsDocument(saved);
    }
  }

  Future<void> _pushSettingsSafely() async {
    try {
      await pushSettingsToCloud();
    } catch (error) {
      _lastCloudSyncError = error.toString();
      notifyListeners();
      debugPrint('LinguaPulse settings push failed: $error');
    }
  }

  /// Debounced settings push so quick edits coalesce into one cloud request.
  void _scheduleSettingsPush() {
    if (!_cloudSyncConfig.isLoggedIn) return;
    _settingsPushTimer?.cancel();
    _settingsPushTimer = Timer(const Duration(milliseconds: 900), () {
      unawaited(_pushSettingsSafely());
    });
  }

  /// Debounced auto-sync so a burst of actions produces one round-trip.
  void _scheduleCloudSync() {
    if (!_cloudSyncConfig.isLoggedIn) return;
    _syncTimer?.cancel();
    _syncTimer = Timer(const Duration(milliseconds: 900), () {
      unawaited(syncWithCloud().catchError((_) => null));
    });
  }

  /// Debounced push of non-derivable counters.
  void _scheduleCounterPush() {
    if (!_cloudSyncConfig.isLoggedIn) return;
    _counterPushTimer?.cancel();
    _counterPushTimer = Timer(const Duration(milliseconds: 900), () {
      unawaited(pushCloudCounters().catchError((_) => null));
    });
  }

  /// Pushes personal sentences into the cloud library and refreshes the
  /// cloud-owned curriculum so the new sentence shows up on every device.
  Future<void> _pushCloudLessons(List<LessonSentence> lessons) async {
    if (!_cloudSyncConfig.isLoggedIn) return;
    try {
      final curriculum = await _stateSync.pushLessons(
        config: _cloudSyncConfig,
        lessons: lessons,
      );
      if (curriculum.isNotEmpty) {
        _cloudLessons = curriculum;
        _refreshLessonCache();
      }
      _lastCloudSyncAt = DateTime.now();
      _lastCloudSyncError = null;
      notifyListeners();
    } catch (error) {
      _lastCloudSyncError = error.toString();
      notifyListeners();
    }
  }

  Future<SpeechAssessmentResult> evaluateSample({
    required Uint8List wavBytes,
    required Float32List pcmSamples,
    required String referenceText,
    bool forceDeepCloud = false,
    String? simulatedTranscript,
    String? sentenceId,
    String? difficulty,
  }) {
    var resolvedId = sentenceId ?? 'custom';
    var resolvedDifficulty = difficulty ?? 'B1';
    if (sentenceId == null) {
      for (final lesson in _lessonsCache) {
        if (lesson.text == referenceText) {
          resolvedId = lesson.id;
          resolvedDifficulty = difficulty ?? lesson.difficulty;
          break;
        }
      }
    }
    return _router.evaluate(
      wavBytes: wavBytes,
      pcmFloatSamples: pcmSamples,
      referenceText: referenceText,
      routingMode: _routingMode,
      activeCloudConfig: activeConfig,
      forceDeepCloud: forceDeepCloud,
      authToken: _cloudSyncConfig.token,
      simulatedTranscript: simulatedTranscript,
      context: SpeechEvaluationContext(
        sentenceId: resolvedId,
        difficulty: resolvedDifficulty,
        clientAttemptId: 'prn_${DateTime.now().microsecondsSinceEpoch}',
        localDate: _todayDateKey(),
      ),
    );
  }

  @override
  void dispose() {
    _disposed = true;
    _syncTimer?.cancel();
    _counterPushTimer?.cancel();
    _settingsPushTimer?.cancel();
    _asrModels.removeListener(_onAsrModelChanged);
    if (_ownsAsrModels) {
      _asrModels.dispose();
    }
    _ttsModels.removeListener(_onTtsModelChanged);
    if (_ownsTtsModels) {
      _ttsModels.dispose();
    }
    if (_ownsLocalTts) {
      _localTts.dispose();
    }
    _edgeEngine.dispose();
    super.dispose();
  }
}