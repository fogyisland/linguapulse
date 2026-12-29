import 'dart:async';
import 'dart:typed_data';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:record/record.dart';
import '../../core/models/cloud_provider_config.dart';
import '../../core/models/speech_assessment.dart';
import '../../core/services/app_state.dart';
import '../../core/services/speech_audio_service.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/local_file_helper.dart';
import '../../core/utils/wav_encoder.dart';
import '../../core/widgets/celebration_overlay.dart';
import '../../core/widgets/score_ring.dart';
import '../../core/widgets/haptics.dart';
import 'widgets/model_readiness_banner.dart';

part 'widgets/result_card.dart';
part 'widgets/studio_card.dart';

/// Pronunciation & phoneme-level accent assessment screen following the
/// ELSA-style report hierarchy: overall ring -> four animated bars -> word
/// traffic lights -> phoneme breakdown -> coaching tip. Recording uses a
/// large tactile mic button with a pulsing halo and live timer.
class PronunciationScreen extends StatefulWidget {
  const PronunciationScreen({super.key});

  @override
  State<PronunciationScreen> createState() => _PronunciationScreenState();
}

class _PronunciationScreenState extends State<PronunciationScreen>
    with SingleTickerProviderStateMixin {
  final AudioRecorder _recorder = AudioRecorder();
  final SpeechAudioService _audioService = SpeechAudioService();
  final GlobalKey _resultKey = GlobalKey();
  late final AnimationController _pulseController;

  bool _isRecording = false;
  bool _isEvaluating = false;
  bool _isReplaying = false;
  bool _isPlayingModel = false;
  bool _forceDeepCloud = false;
  String? _recordingPath;
  SpeechAssessmentResult? _result;
  WordEvaluation? _selectedWord;
  String? _errorMsg;
  int? _lastGainedXp;
  bool _isNewBest = false;
  int _recordSeconds = 0;
  Timer? _recordTimer;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
  }

  @override
  void dispose() {
    _recordTimer?.cancel();
    _pulseController.dispose();
    _audioService.dispose();
    _recorder.dispose();
    super.dispose();
  }

  Future<void> _playModelAudio(AppState appState, String text) async {
    if (_isPlayingModel) {
      await _audioService.stop();
      if (mounted) setState(() => _isPlayingModel = false);
      return;
    }
    AppHaptics.light();
    setState(() {
      _isPlayingModel = true;
      _isReplaying = false;
    });
    try {
      await _audioService.speakText(
        text: text,
        edgeTtsConfig: appState.edgeTtsConfig,
        authToken: appState.cloudSyncConfig.token,
        localTtsEngine: appState.localTts,
        ttsModelDirPath: appState.ttsModels.localModelPath,
      );
    } catch (error) {
      debugPrint('LinguaPulse model audio playback failed: $error');
    } finally {
      if (mounted) setState(() => _isPlayingModel = false);
    }
  }

  Future<void> _replayRecording() async {
    final path = _recordingPath;
    if (path == null || !localFileExists(path)) return;
    if (_isReplaying) {
      await _audioService.stop();
      if (mounted) setState(() => _isReplaying = false);
      return;
    }
    AppHaptics.light();
    setState(() {
      _isReplaying = true;
      _isPlayingModel = false;
    });
    try {
      await _audioService.playWavFile(path);
    } catch (error) {
      debugPrint('LinguaPulse recording replay failed: $error');
    } finally {
      if (mounted) setState(() => _isReplaying = false);
    }
  }

  // Azure's short-audio REST pronunciation assessment accepts at most 30
  // seconds of audio, and the recorded WAV starts slightly before this timer
  // does. Stop at 29 s so the payload stays safely inside the 30 s limit.
  static const int _maxRecordSeconds = 29;

  void _startRecordTimer(AppState appState) {
    _recordSeconds = 0;
    _recordTimer?.cancel();
    _recordTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() => _recordSeconds++);
      if (_recordSeconds >= _maxRecordSeconds) {
        _stopRecordingAndEvaluate(appState);
      }
    });
  }

  Future<void> _stopRecordingAndEvaluate(AppState appState) async {
    if (!_isRecording) return;
    AppHaptics.recording();
    _recordTimer?.cancel();
    _pulseController.stop();
    String? path;
    try {
      path = await _recorder.stop();
    } catch (error, stack) {
      debugPrint('PronunciationScreen stop recording failed: $error\n$stack');
    }
    if (!mounted) return;
    setState(() {
      _isRecording = false;
      _isEvaluating = true;
    });
    await _evaluateAudioFile(appState, path ?? _recordingPath);
  }

  Future<void> _toggleRecording(AppState appState) async {
    setState(() => _errorMsg = null);

    if (_isRecording) {
      await _stopRecordingAndEvaluate(appState);
      return;
    }

    try {
      final hasPermission = await _recorder.hasPermission();
      if (!hasPermission) {
        setState(() => _errorMsg = '未获得麦克风权限，可使用下方「模拟评测」体验端云流程。');
        return;
      }

      final path = await createTempWavPath() ?? 'utterance_16k.wav';
      _recordingPath = path;

      await _recorder.start(
        const RecordConfig(
          encoder: AudioEncoder.wav,
          sampleRate: 16000,
          numChannels: 1,
          bitRate: 256000,
        ),
        path: path,
      );
      AppHaptics.recording();
      _pulseController.repeat(reverse: true);
      _startRecordTimer(appState);
      setState(() => _isRecording = true);
    } catch (e) {
      setState(() {
        _isRecording = false;
        _errorMsg = '录音启动失败: $e';
      });
    }
  }

  bool _canRunEvaluation(AppState appState) {
    if (appState.edgeEngine.isReady) return true;
    if (appState.routingMode == HybridRoutingMode.edgeOnly) return false;
    final cloudConfig = appState.activeConfig;
    if (!cloudConfig.enabled || !cloudConfig.isConfigured) return false;
    // The server-managed endpoint needs the on-device transcript for local
    // scoring; only direct cloud providers can assess raw audio without it.
    return cloudConfig.type != CloudProviderType.linguapulseCloud;
  }

  Future<void> _evaluateAudioFile(AppState appState, String? path) async {
    if (!_canRunEvaluation(appState)) {
      if (!mounted) return;
      AppHaptics.failure();
      setState(() {
        _isEvaluating = false;
        _errorMsg = '请先下载离线识别模型，或切换云端评测';
      });
      return;
    }
    try {
      Uint8List wavBytes;
      Float32List pcmFloats;

      final fileBytes = await readLocalFileBytes(path);
      if (fileBytes != null && fileBytes.isNotEmpty) {
        wavBytes = fileBytes;
        pcmFloats = WavEncoder.decodePcm16ToFloat(wavBytes);
      } else {
        final emptyPcm = Int16List(16000);
        wavBytes = WavEncoder.encodePcm16(pcmSamples: emptyPcm);
        pcmFloats = Float32List(16000);
      }

      final lesson = appState.currentLesson;
      final result = await appState.evaluateSample(
        wavBytes: wavBytes,
        pcmSamples: pcmFloats,
        referenceText: lesson.text,
        forceDeepCloud: _forceDeepCloud,
        sentenceId: lesson.id,
        difficulty: lesson.difficulty,
      );

      _applyEvaluationResult(appState, result);
    } catch (e) {
      if (!mounted) return;
      AppHaptics.failure();
      setState(() {
        _isEvaluating = false;
        _errorMsg = '评测失败: $e';
      });
    }
  }

  Future<void> _runSimulatedCheck(AppState appState) async {
    AppHaptics.light();
    setState(() {
      _isEvaluating = true;
      _errorMsg = null;
    });
    final silentPcm = Int16List(16000);
    final wav = WavEncoder.encodePcm16(pcmSamples: silentPcm);
    final floats = Float32List(16000);

    final lesson = appState.currentLesson;
    try {
      final result = await appState.evaluateSample(
        wavBytes: wav,
        pcmSamples: floats,
        referenceText: lesson.text,
        forceDeepCloud: _forceDeepCloud,
        simulatedTranscript: lesson.text,
        sentenceId: lesson.id,
        difficulty: lesson.difficulty,
      );
      _applyEvaluationResult(appState, result);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isEvaluating = false;
        _errorMsg = '模拟评测失败: $e';
      });
    }
  }

  void _applyEvaluationResult(
    AppState appState,
    SpeechAssessmentResult result,
  ) {
    final comboBefore = appState.progress.comboCount;
    final outcome = appState.recordPronunciationOutcome(
      sentenceId: appState.currentLesson.id,
      overallScore: result.overallScore,
    );
    if (!mounted) return;
    if (result.overallScore >= 80) {
      AppHaptics.success();
    } else {
      AppHaptics.failure();
    }
    setState(() {
      _result = result;
      _selectedWord = result.words.isNotEmpty ? result.words.first : null;
      _isEvaluating = false;
      _lastGainedXp = outcome.gainedXp;
      _isNewBest = outcome.isNewBest;
    });
    // Completion-moment celebration: the emotional payoff.
    final copy = CelebrationCopy.forOutcome(
      isSuccess: result.overallScore >= 80,
      score: result.overallScore,
      comboCount: appState.progress.comboCount,
      comboBefore: comboBefore,
      streakDays: appState.progress.streakDays,
      isNewBest: outcome.isNewBest,
    );
    unawaited(
      CelebrationOverlay.show(
        context,
        headline: copy.headline,
        subline: copy.subline,
        score: result.overallScore,
        isNewBest: outcome.isNewBest,
        comboCount: appState.progress.comboCount,
        comboLeveledUp: copy.comboLeveledUp,
        streakDays: appState.progress.streakDays,
      ),
    );
    // The report sits below the mic controls; bring it into view on phones
    // once the celebration has closed.
    Future<void>.delayed(const Duration(milliseconds: 360), () {
      final ctx = _resultKey.currentContext;
      if (ctx == null || !ctx.mounted) return;
      Scrollable.ensureVisible(
        ctx,
        alignment: 0.1,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
      );
    });
  }

  Future<void> _showProviderSwitcher(
    BuildContext context,
    AppState appState,
  ) async {
    final selected = await showModalBottomSheet<CloudProviderType>(
      context: context,
      showDragHandle: true,
      builder: (sheetContext) {
        return SafeArea(
          child: ListView(
            shrinkWrap: true,
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            children: [
              const Padding(
                padding: EdgeInsets.only(bottom: 8),
                child: Text(
                  '切换云端评测模型',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                ),
              ),
              RadioGroup<CloudProviderType>(
                groupValue: appState.activeProvider,
                onChanged: (value) {
                  if (value != null) Navigator.of(sheetContext).pop(value);
                },
                child: Column(
                  children: CloudProviderType.values.map((type) {
                    final cfg = appState.allConfigs[type] ??
                        CloudProviderConfig.defaultFor(type);
                    final subtitle = type == CloudProviderType.linguapulseCloud
                        ? '服务端托管 · 免费用户本地评分 / Pro 自动云端'
                        : (cfg.isConfigured
                            ? '已配置，可直接调用'
                            : '未填写 API Key，暂不可用');
                    return RadioListTile<CloudProviderType>(
                      value: type,
                      title: Text(type.displayName),
                      subtitle: Text(
                        subtitle,
                        style: const TextStyle(fontSize: 12),
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        );
      },
    );
    if (selected != null && selected != appState.activeProvider) {
      await appState.setActiveProvider(selected);
    }
  }

  String get _recordLabel {
    final m = (_recordSeconds ~/ 60).toString().padLeft(2, '0');
    final s = (_recordSeconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final lesson = appState.currentLesson;
    final progress = appState.progress;
    final bestScore = progress.bestScoresBySentence[lesson.id];
    final diffColor = AppTheme.difficultyColor(lesson.difficulty);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
      children: [
        // Routing mode + active provider + Personal Best bar
        Container(
          padding: const EdgeInsets.fromLTRB(14, 8, 8, 10),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppTheme.border(context)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.hub_outlined,
                      size: 18, color: AppTheme.brandBlue),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '${appState.routingMode.displayName} · ${appState.activeProvider.displayName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.ink(context)),
                    ),
                  ),
                  TextButton(
                    onPressed: () => _showProviderSwitcher(context, appState),
                    style: TextButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                    ),
                    child: const Text('切换云端模型',
                        style: TextStyle(fontSize: 12)),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.only(left: 26, right: 6),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        appState.activeProvider ==
                                CloudProviderType.linguapulseCloud
                            ? '服务端托管评分：免费用户本地评分，Pro 自动云端'
                            : (appState.activeConfig.isConfigured
                                ? '云端接口已配置'
                                : '尚未填写云端 API Key'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                            fontSize: 11, color: AppTheme.muted(context)),
                      ),
                    ),
                    if (bestScore != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.scoreColor(bestScore)
                              .withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '最佳 ${bestScore.toStringAsFixed(0)}分',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppTheme.scoreColor(bestScore),
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        const ModelReadinessBanner(),
        const SizedBox(height: 12),

        // Dark Focus Speech Studio Card
        PronunciationStudioCard(
          text: lesson.text,
          ipa: lesson.ipa,
          translation: lesson.translation,
          difficultyLabel: '${lesson.difficulty} · ${lesson.category}',
          difficultyColor: diffColor,
          comboLabel: progress.comboCount > 0
              ? '${progress.comboCount}连击 ${progress.comboMultiplier}x XP'
              : null,
          isPlayingModel: _isPlayingModel,
          isReplaying: _isReplaying,
          hasRecording: localFileExists(_recordingPath),
          onPlayModel: () => _playModelAudio(appState, lesson.text),
          onReplay: _replayRecording,
        ),
        const SizedBox(height: 12),

        // Tactile record control with pulsing halo
        Semantics(
          button: true,
          label: _isRecording ? '停止录音并开始评测' : '开始跟读录音',
          child: GestureDetector(
            onTap: _isEvaluating ? null : () => _toggleRecording(appState),
            child: SizedBox(
              width: double.infinity,
              child: Column(
                children: [
                  SizedBox(
                    width: 112,
                    height: 112,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        if (_isRecording)
                          AnimatedBuilder(
                            animation: _pulseController,
                            builder: (context, _) {
                              final t = _pulseController.value;
                              return Container(
                                width: 96 + 16 * t,
                                height: 96 + 16 * t,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: AppTheme.coral
                                      .withValues(alpha: 0.28 * (1 - t)),
                                ),
                              );
                            },
                          ),
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          width: _isEvaluating ? 88 : 96,
                          height: _isEvaluating ? 88 : 96,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                              colors: _isRecording
                                  ? const [Color(0xFFEF4444), Color(0xFFDC2626)]
                                  : const [
                                      AppTheme.brandBlue,
                                      AppTheme.brandIndigo
                                    ],
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: (_isRecording
                                        ? AppTheme.coral
                                        : AppTheme.brandBlue)
                                    .withValues(alpha: 0.45),
                                blurRadius: 18,
                                spreadRadius: 2,
                              ),
                            ],
                          ),
                          child: _isEvaluating
                              ? const Padding(
                                  padding: EdgeInsets.all(26),
                                  child: CircularProgressIndicator(
                                    strokeWidth: 3,
                                    valueColor: AlwaysStoppedAnimation<Color>(
                                        Colors.white),
                                  ),
                                )
                              : Icon(
                                  _isRecording
                                      ? Icons.stop_rounded
                                      : Icons.mic_rounded,
                                  color: Colors.white,
                                  size: 42,
                                ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    _isEvaluating
                        ? '正在评测…'
                        : _isRecording
                            ? '录音中 $_recordLabel / 00:30 · 点击停止并评测'
                            : '点击开始跟读评测',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color:
                          _isRecording ? AppTheme.coral : AppTheme.ink(context),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),

        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed:
                    _isEvaluating ? null : () => _runSimulatedCheck(appState),
                icon: const Icon(Icons.bolt),
                label: const Text('模拟评测（无麦克风也可体验）'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),

        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('强制云端音素级精评',
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
          subtitle: Text(
            '在端云混合模式下，直接调用所选云端平台做深度韵律与音素评分',
            style: TextStyle(fontSize: 12, color: AppTheme.muted(context)),
          ),
          value: _forceDeepCloud,
          onChanged: (v) {
            AppHaptics.selection();
            setState(() => _forceDeepCloud = v);
          },
        ),

        if (_errorMsg != null) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: AppTheme.coral.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppTheme.coral.withValues(alpha: 0.4)),
            ),
            child: Row(
              children: [
                const Icon(Icons.error_outline,
                    size: 18, color: AppTheme.coral),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _errorMsg!,
                    style: const TextStyle(
                        fontSize: 13,
                        color: AppTheme.coral,
                        fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ),
          ),
        ],

        AnimatedSwitcher(
          duration: const Duration(milliseconds: 320),
          switchInCurve: Curves.easeOutCubic,
          transitionBuilder: (child, animation) => FadeTransition(
            opacity: animation,
            child: SizeTransition(
                sizeFactor: animation,
                alignment: AlignmentDirectional.topStart,
                child: child),
          ),
          child: _result == null
              ? const SizedBox.shrink(key: ValueKey('spk-result-empty'))
              : KeyedSubtree(
                  key: _resultKey,
                  child: PronunciationResultCard(
                    result: _result!,
                    isDark: isDark,
                    isNewBest: _isNewBest,
                    lastGainedXp: _lastGainedXp,
                    selectedWord: _selectedWord,
                    onWordSelected: (word) {
                      AppHaptics.selection();
                      setState(() => _selectedWord = word);
                    },
                  ),
                ),
        ),
      ],
    );
  }
}
