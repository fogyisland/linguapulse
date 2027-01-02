import 'dart:async';
import 'dart:math';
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
import '../../core/widgets/haptics.dart';
import '../../core/widgets/score_ring.dart';
import 'scene_models.dart';

/// The three phases of one scene run. The `choices` phase also hosts the
/// post-selection feedback panel; `shadow` is the pronunciation drill that
/// follows a confirmed answer.
enum ScenePhase { intro, choices, shadow, completion }

/// Interactive dialogue player for one scene (场景式英语).
///
/// Mirrors the web trainer: the system character speaks a line, the learner
/// picks one of three replies (best / ok / weak with coaching feedback), then
/// shadows the model answer with on-device pronunciation scoring. Attempts are
/// posted as `scene:<sceneId>:<turnIndex>` sentence ids so the server
/// aggregates cross-device progress from the existing speaking history.
class ScenePlayerScreen extends StatefulWidget {
  const ScenePlayerScreen({
    super.key,
    required this.scene,
    this.initialProgress,
  });

  final SceneDetail scene;
  final SceneProgress? initialProgress;

  @override
  State<ScenePlayerScreen> createState() => _ScenePlayerScreenState();
}

class _ScenePlayerScreenState extends State<ScenePlayerScreen> {
  final SpeechAudioService _audioService = SpeechAudioService();
  final AudioRecorder _recorder = AudioRecorder();
  final GlobalKey<ScaffoldMessengerState> _messengerKey =
      GlobalKey<ScaffoldMessengerState>();

  late List<int> _bestScores;
  ScenePhase _phase = ScenePhase.intro;
  int _turnIndex = 0;
  List<SceneChoice> _shuffledChoices = const [];
  SceneChoice? _selectedChoice;
  SpeechAssessmentResult? _result;
  bool _isSpeaking = false;
  bool _isRecording = false;
  bool _isEvaluating = false;
  int _recordSeconds = 0;
  Timer? _recordTimer;
  String? _errorMsg;

  SceneDetail get _scene => widget.scene;

  @override
  void initState() {
    super.initState();
    final initial = widget.initialProgress;
    _bestScores = List<int>.filled(_scene.turns.length, 0, growable: false);
    // Resume: server progress replays past attempts, so the run restarts at
    // the first turn without a recorded score.
    if (_scene.turns.isEmpty) {
      _bestScores = const [];
      return;
    }
    if (initial != null && initial.turnsDone > 0) {
      for (final entry in initial.bestByTurn.entries) {
        if (entry.key >= 0 && entry.key < _bestScores.length) {
          _bestScores[entry.key] = entry.value;
        }
      }
      _turnIndex = initial.turnsDone.clamp(0, _scene.turns.length - 1);
    }
  }

  @override
  void dispose() {
    _recordTimer?.cancel();
    _audioService.dispose();
    _recorder.dispose();
    super.dispose();
  }

  void _goToPhase(ScenePhase phase) {
    if (!mounted) return;
    setState(() {
      _phase = phase;
      _errorMsg = null;
    });
  }

  /// Deterministic shuffle keyed by scene id + turn index: the best answer
  /// never sits in a fixed slot, yet the order is stable across rebuilds.
  List<SceneChoice> _shuffleChoices(int turnIndex) {
    final choices = List<SceneChoice>.of(_scene.turns[turnIndex].choices);
    final rng = Random('${_scene.id}:$turnIndex'.hashCode);
    for (var i = choices.length - 1; i > 0; i--) {
      final j = rng.nextInt(i + 1);
      final tmp = choices[i];
      choices[i] = choices[j];
      choices[j] = tmp;
    }
    return List.unmodifiable(choices);
  }

  Future<void> _speakSystemLine(int turnIndex) async {
    if (_isSpeaking) {
      await _audioService.stop();
      if (mounted) setState(() => _isSpeaking = false);
      return;
    }
    final appState = context.read<AppState>();
    setState(() => _isSpeaking = true);
    try {
      await _audioService.speakText(
        text: _scene.turns[turnIndex].system.en,
        edgeTtsConfig: appState.edgeTtsConfig,
        authToken: appState.cloudSyncConfig.token,
        localTtsEngine: appState.localTts,
        ttsModelDirPath: appState.ttsModels.localModelPath,
      );
    } on Exception catch (error) {
      if (!mounted) return;
      _messengerKey.currentState?.showSnackBar(
        SnackBar(content: Text('台词播报失败：$error')),
      );
    } finally {
      if (mounted) setState(() => _isSpeaking = false);
    }
  }

  void _beginTurn(int turnIndex) {
    setState(() {
      _turnIndex = turnIndex;
      _shuffledChoices = _shuffleChoices(turnIndex);
      _selectedChoice = null;
      _result = null;
      _errorMsg = null;
    });
    _goToPhase(ScenePhase.choices);
    // Auto-play the counterpart's line like the web trainer; ignore async
    // completion, the speaking state is managed inside _speakSystemLine.
    unawaited(_speakSystemLine(turnIndex));
  }

  void _confirmChoice(SceneChoice choice) {
    AppHaptics.selection();
    setState(() => _selectedChoice = choice);
  }

  void _enterShadow() {
    setState(() {
      _result = null;
      _errorMsg = null;
    });
    _goToPhase(ScenePhase.shadow);
  }

  Future<void> _evaluateFromPath(AppState appState, String? path) async {
    if (!_canRunEvaluation(appState)) {
      AppHaptics.failure();
      setState(() {
        _isEvaluating = false;
        _errorMsg = '请先下载离线识别模型，或在「我的」中配置云端评测';
      });
      return;
    }
    try {
      final Uint8List wavBytes;
      final Float32List pcmFloats;
      final fileBytes = await readLocalFileBytes(path);
      if (fileBytes != null && fileBytes.isNotEmpty) {
        wavBytes = fileBytes;
        pcmFloats = WavEncoder.decodePcm16ToFloat(wavBytes);
      } else {
        final emptyPcm = Int16List(16000);
        wavBytes = WavEncoder.encodePcm16(pcmSamples: emptyPcm);
        pcmFloats = Float32List(16000);
      }
      await _submitEvaluation(
        appState,
        wavBytes: wavBytes,
        pcmSamples: pcmFloats,
      );
    } on Exception catch (error) {
      AppHaptics.failure();
      setState(() {
        _isEvaluating = false;
        _errorMsg = '评测失败：$error';
      });
    }
  }

  /// Guest-friendly fallback: silent audio + the reference transcript, so the
  /// full scoring pipeline runs without a microphone (same as the web demo).
  Future<void> _runSimulatedCheck(AppState appState) async {
    setState(() {
      _isEvaluating = true;
      _errorMsg = null;
    });
    AppHaptics.light();
    final silentPcm = Int16List(16000);
    final wav = WavEncoder.encodePcm16(pcmSamples: silentPcm);
    final floats = Float32List(16000);
    await _submitEvaluation(
      appState,
      wavBytes: wav,
      pcmSamples: floats,
      simulatedTranscript: _modelAnswer.en,
    );
  }

  Future<void> _submitEvaluation(
    AppState appState, {
    required Uint8List wavBytes,
    required Float32List pcmSamples,
    String? simulatedTranscript,
  }) async {
    final turn = _scene.turns[_turnIndex];
    setState(() {
      _isEvaluating = true;
      _errorMsg = null;
    });
    try {
      final referenceText = turn.choices.isNotEmpty
          ? turn.choices[0].en
          : turn.system.en;
      final result = await appState.evaluateSample(
        wavBytes: wavBytes,
        pcmSamples: pcmSamples,
        referenceText: referenceText,
        simulatedTranscript: simulatedTranscript,
        sentenceId: 'scene:${_scene.id}:$_turnIndex',
        difficulty: _scene.level,
      );
      if (!mounted) return;
      setState(() {
        _result = result;
        _isEvaluating = false;
        final rounded = result.overallScore.round();
        if (rounded > _bestScores[_turnIndex]) _bestScores[_turnIndex] = rounded;
      });
      AppHaptics.success();
    } on Exception catch (error) {
      if (!mounted) return;
      AppHaptics.failure();
      setState(() {
        _isEvaluating = false;
        _errorMsg = '评测失败：$error';
      });
    }
  }

  Future<void> _toggleRecording(AppState appState) async {
    setState(() => _errorMsg = null);
    if (_isRecording) {
      AppHaptics.recording();
      _recordTimer?.cancel();
      String? path;
      try {
        path = await _recorder.stop();
      } catch (error, stack) {
        debugPrint('ScenePlayer stop recording failed: $error\n$stack');
      }
      if (!mounted) return;
      setState(() => _isRecording = false);
      await _evaluateFromPath(appState, path);
      return;
    }
    try {
      final hasPermission = await _recorder.hasPermission();
      if (!hasPermission) {
        setState(() => _errorMsg = '未获得麦克风权限，可使用「模拟高分」体验评测流程。');
        return;
      }
      final path = await createTempWavPath() ?? 'scene_shadow_16k.wav';
      await _recorder.start(
        const RecordConfig(
          encoder: AudioEncoder.wav,
          sampleRate: 16000,
          numChannels: 1,
        ),
        path: path,
      );
      _recordSeconds = 0;
      _recordTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _recordSeconds += 1);
      });
      if (!mounted) return;
      setState(() => _isRecording = true);
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() => _errorMsg = '录音启动失败：$error');
    }
  }

  bool _canRunEvaluation(AppState appState) {
    if (appState.edgeEngine.isReady) return true;
    if (appState.routingMode == HybridRoutingMode.edgeOnly) return false;
    final cloudConfig = appState.activeConfig;
    if (!cloudConfig.enabled || !cloudConfig.isConfigured) return false;
    // The server-managed endpoint scores the on-device transcript, so only
    // direct cloud providers can assess raw audio without local ASR.
    return cloudConfig.type != CloudProviderType.linguapulseCloud;
  }

  void _advanceTurn() {
    final next = _turnIndex + 1;
    unawaited(_audioService.stop());
    if (next >= _scene.turns.length) {
      _goToPhase(ScenePhase.completion);
    } else {
      _beginTurn(next);
    }
  }

  void _restartScene() {
    setState(() {
      _bestScores = List<int>.filled(_scene.turns.length, 0, growable: false);
      _turnIndex = 0;
      _selectedChoice = null;
      _result = null;
    });
    _beginTurn(0);
  }

  int get _doneCount =>
      _bestScores.where((score) => score > 0).length;

  double get _averageScore {
    final scored =
        _bestScores.where((score) => score > 0).toList(growable: false);
    if (scored.isEmpty) return 0;
    return scored.reduce((a, b) => a + b) / scored.length;
  }

  SceneChoice get _modelAnswer {
    final choices = _scene.turns[_turnIndex].choices;
    if (choices.isEmpty) {
      return SceneChoice(
        en: _scene.turns[_turnIndex].system.en,
        zh: _scene.turns[_turnIndex].system.zh,
        quality: 'good',
        feedback: '',
      );
    }
    return choices[0];
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    if (_scene.turns.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text('${_scene.titleZh} · ${_scene.level}')),
        body: const Center(child: Text('该场景暂无对话内容')),
      );
    }
    final turn = _turnIndex < _scene.turns.length
        ? _scene.turns[_turnIndex]
        : _scene.turns.last;
    return ScaffoldMessenger(
      key: _messengerKey,
      child: Scaffold(
        appBar: AppBar(
          title: Text('${_scene.titleZh} · ${_scene.level}'),
          actions: [
            IconButton(
              tooltip: '重听台词',
              onPressed: _phase == ScenePhase.choices
                  ? () => unawaited(_speakSystemLine(_turnIndex))
                  : null,
              icon: Icon(_isSpeaking
                  ? Icons.volume_up_rounded
                  : Icons.volume_off_rounded),
            ),
          ],
        ),
        body: SafeArea(
          child: switch (_phase) {
            ScenePhase.intro => _IntroPane(
                scene: _scene,
                onStart: () => _beginTurn(0),
              ),
            ScenePhase.choices => _buildChoicesPane(turn),
            ScenePhase.shadow => _ShadowPane(
                scene: _scene,
                turnIndex: _turnIndex,
                modelAnswer: turn.choices[0],
                result: _result,
                isRecording: _isRecording,
                isEvaluating: _isEvaluating,
                recordSeconds: _recordSeconds,
                errorMsg: _errorMsg,
                bestScores: _bestScores,
                onToggleRecord: () => unawaited(_toggleRecording(appState)),
                onSimulate: () => unawaited(_runSimulatedCheck(appState)),
                onAdvance: _advanceTurn,
              ),
            ScenePhase.completion => _CompletionPane(
                scene: _scene,
                doneCount: _doneCount,
                averageScore: _averageScore,
                onRestart: _restartScene,
                onBack: () => Navigator.of(context).maybePop(),
              ),
          },
        ),
      ),
    );
  }

  Widget _buildChoicesPane(SceneTurn turn) {
    final theme = Theme.of(context);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      children: [
        _ProgressDots(
          total: _scene.turns.length,
          current: _turnIndex,
          bestScores: _bestScores,
        ),
        const SizedBox(height: 14),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CircleAvatar(
              radius: 16,
              backgroundColor:
                  AppTheme.brandBlue.withValues(alpha: 0.14),
              child: Text(
                _scene.systemRole.name.isEmpty
                    ? '?'
                    : _scene.systemRole.name[0].toUpperCase(),
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: AppTheme.brandBlue,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _scene.systemRole.name,
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: AppTheme.brandBlue,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppTheme.brandBlue.withValues(alpha: 0.06),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          turn.system.en,
                          style: theme.textTheme.bodyMedium
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          turn.system.zh,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurface
                                .withValues(alpha: 0.6),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Text(
          '${_scene.userRole.nameZh}（你）会如何回应？',
          style: theme.textTheme.titleSmall,
        ),
        const SizedBox(height: 8),
        for (var i = 0; i < _shuffledChoices.length; i++) ...[
          _ChoiceTile(
            index: i,
            choice: _shuffledChoices[i],
            selected: identical(_selectedChoice, _shuffledChoices[i]) ||
                _selectedChoice?.en == _shuffledChoices[i].en,
            revealed: _selectedChoice != null,
            onTap: _selectedChoice == null
                ? () => _confirmChoice(_shuffledChoices[i])
                : null,
          ),
          const SizedBox(height: 8),
        ],
        if (_selectedChoice != null) ...[
          _FeedbackCard(
            scene: _scene,
            turn: turn,
            choice: _selectedChoice!,
            onShadow: _enterShadow,
          ),
        ],
      ],
    );
  }
}

/// Scene opening card: setting intro, coaching tips and the key phrases to
/// reuse while answering.
class _IntroPane extends StatelessWidget {
  const _IntroPane({required this.scene, required this.onStart});

  final SceneDetail scene;
  final VoidCallback onStart;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
      children: [
        Text(
          '${scene.intro.en}\n${scene.intro.zh}',
          style: theme.textTheme.bodyMedium,
        ),
        const SizedBox(height: 16),
        if (scene.tips.isNotEmpty) ...[
          Text('教练提示', style: theme.textTheme.titleSmall),
          const SizedBox(height: 6),
          for (final tip in scene.tips)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('• '),
                  Expanded(child: Text(tip, style: theme.textTheme.bodySmall)),
                ],
              ),
            ),
          const SizedBox(height: 12),
        ],
        if (scene.keyPhrases.isNotEmpty) ...[
          Text('关键句式', style: theme.textTheme.titleSmall),
          const SizedBox(height: 6),
          for (final phrase in scene.keyPhrases)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Text(
                '${phrase.en}  —  ${phrase.zh}',
                style: theme.textTheme.bodySmall
                    ?.copyWith(fontWeight: FontWeight.w600),
              ),
            ),
          const SizedBox(height: 12),
        ],
        FilledButton.icon(
          onPressed: onStart,
          icon: const Icon(Icons.play_arrow_rounded),
          label: const Text('开始对话'),
        ),
      ],
    );
  }
}

/// One selectable reply. Once a choice is confirmed every tile reveals its
/// quality so the learner can compare; tapping is locked until the run
/// continues.
class _ChoiceTile extends StatelessWidget {
  const _ChoiceTile({
    required this.index,
    required this.choice,
    required this.selected,
    required this.revealed,
    this.onTap,
  });

  final int index;
  final SceneChoice choice;
  final bool selected;
  final bool revealed;
  final VoidCallback? onTap;

  Color _qualityColor() {
    return switch (choice.quality) {
      'best' => AppTheme.emerald,
      'weak' => AppTheme.coral,
      _ => AppTheme.amber,
    };
  }

  String _qualityLabel() {
    return switch (choice.quality) {
      'best' => '最地道',
      'weak' => '欠妥',
      _ => '可以',
    };
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final accent = revealed ? _qualityColor() : AppTheme.brandBlue;
    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: selected ? accent : theme.dividerColor.withValues(alpha: 0.6),
          width: selected ? 1.6 : 1,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  if (selected)
                    Icon(Icons.check_circle_rounded,
                        size: 18, color: accent)
                  else
                    CircleAvatar(
                      radius: 9,
                      backgroundColor:
                          theme.colorScheme.onSurface.withValues(alpha: 0.1),
                      child: Text(
                        '${index + 1}',
                        style: const TextStyle(
                            fontSize: 10, fontWeight: FontWeight.w700),
                      ),
                    ),
                  const SizedBox(width: 8),
                  if (revealed)
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 1),
                      decoration: BoxDecoration(
                        color: accent.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        _qualityLabel(),
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: accent,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                choice.en,
                style: theme.textTheme.bodyMedium
                    ?.copyWith(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 2),
              Text(
                choice.zh,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Coaching feedback after a pick, with the entry into the shadowing drill.
class _FeedbackCard extends StatelessWidget {
  const _FeedbackCard({
    required this.scene,
    required this.turn,
    required this.choice,
    required this.onShadow,
  });

  final SceneDetail scene;
  final SceneTurn turn;
  final SceneChoice choice;
  final VoidCallback onShadow;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final accent = switch (choice.quality) {
      'best' => AppTheme.emerald,
      'weak' => AppTheme.coral,
      _ => AppTheme.amber,
    };
    return Container(
      margin: const EdgeInsets.only(top: 6),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: accent.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: accent.withValues(alpha: 0.4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(choice.feedback, style: theme.textTheme.bodySmall),
          if (choice.quality != 'best') ...[
            const SizedBox(height: 8),
            Text(
              '更地道的说法：${turn.choices[0].en}',
              style: theme.textTheme.bodySmall
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            Text(
              turn.choices[0].zh,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
              ),
            ),
          ],
          if (turn.speechTip.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              '发音提示：${turn.speechTip}',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.75),
              ),
            ),
          ],
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: onShadow,
            icon: const Icon(Icons.mic_rounded, size: 18),
            label: const Text('进入跟读评测'),
          ),
        ],
      ),
    );
  }
}

/// Shadowing drill: plays the model answer, records the learner, then shows
/// the pronunciation report and hands over to the next turn.
class _ShadowPane extends StatelessWidget {
  const _ShadowPane({
    required this.scene,
    required this.turnIndex,
    required this.modelAnswer,
    required this.result,
    required this.isRecording,
    required this.isEvaluating,
    required this.recordSeconds,
    required this.errorMsg,
    required this.bestScores,
    required this.onToggleRecord,
    required this.onSimulate,
    required this.onAdvance,
  });

  final SceneDetail scene;
  final int turnIndex;
  final SceneChoice modelAnswer;
  final SpeechAssessmentResult? result;
  final bool isRecording;
  final bool isEvaluating;
  final int recordSeconds;
  final String? errorMsg;
  final List<int> bestScores;
  final VoidCallback onToggleRecord;
  final VoidCallback onSimulate;
  final VoidCallback onAdvance;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isLastTurn = turnIndex >= scene.turns.length - 1;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      children: [
        _ProgressDots(
          total: scene.turns.length,
          current: turnIndex,
          bestScores: bestScores,
        ),
        const SizedBox(height: 14),
        Text('跟读示范台词（第 ${turnIndex + 1}/${scene.turns.length} 轮）',
            style: theme.textTheme.titleSmall),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppTheme.brandBlue.withValues(alpha: 0.06),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                modelAnswer.en,
                style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                modelAnswer.zh,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Center(
          child: Column(
            children: [
              IconButton.filledTonal(
                onPressed: isEvaluating ? null : onToggleRecord,
                iconSize: 34,
                style: IconButton.styleFrom(
                  backgroundColor: isRecording
                      ? AppTheme.coral.withValues(alpha: 0.16)
                      : null,
                ),
                icon: Icon(
                  isRecording
                      ? Icons.stop_rounded
                      : Icons.mic_none_rounded,
                  color:
                      isRecording ? AppTheme.coral : AppTheme.brandBlue,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                isRecording
                    ? '录音中 $recordSeconds 秒 · 点按停止并评测'
                    : isEvaluating
                        ? '评测中…'
                        : '点按麦克风开始跟读',
                style: theme.textTheme.bodySmall,
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: isEvaluating || isRecording ? null : onSimulate,
                icon: const Icon(Icons.bolt, size: 18),
                label: const Text('模拟高分（无麦克风也能体验）'),
              ),
            ],
          ),
        ),
        if (errorMsg != null) ...[
          const SizedBox(height: 12),
          Text(
            errorMsg!,
            style: theme.textTheme.bodySmall
                ?.copyWith(color: AppTheme.coral),
          ),
        ],
        if (result != null) ...[
          const SizedBox(height: 16),
          _SceneReportCard(result: result!),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: onAdvance,
            icon: Icon(isLastTurn
                ? Icons.emoji_events_rounded
                : Icons.arrow_forward_rounded),
            label: Text(isLastTurn ? '完成场景' : '下一轮'),
          ),
        ],
      ],
    );
  }
}

/// Word-level pronunciation report for the shadowed line.
class _SceneReportCard extends StatelessWidget {
  const _SceneReportCard({required this.result});

  final SpeechAssessmentResult result;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
            color: theme.dividerColor.withValues(alpha: 0.7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              ScoreRing(score: result.overallScore, size: 62),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('准确 ${result.accuracyScore.round()} · 流利 ${result.fluencyScore.round()} · 完整 ${result.completenessScore.round()}',
                        style: theme.textTheme.bodySmall),
                    const SizedBox(height: 4),
                    Text(
                      '识别：${result.recognizedText.isEmpty ? '—' : result.recognizedText}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurface
                            .withValues(alpha: 0.65),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (result.words.isNotEmpty) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final word in result.words)
                  _WordChip(
                      label: word.word, accuracy: word.accuracyScore),
              ],
            ),
          ],
          if (result.coachingTip != null &&
              result.coachingTip!.trim().isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              result.coachingTip!,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.75),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _WordChip extends StatelessWidget {
  const _WordChip({required this.label, required this.accuracy});

  final String label;
  final double accuracy;

  @override
  Widget build(BuildContext context) {
    final color = accuracy >= 80
        ? AppTheme.emerald
        : accuracy >= 55
            ? AppTheme.amber
            : AppTheme.coral;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        '$label ${accuracy.round()}',
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}

/// Turn tracker shared by the choices and shadow phases.
class _ProgressDots extends StatelessWidget {
  const _ProgressDots({
    required this.total,
    required this.current,
    required this.bestScores,
  });

  final int total;
  final int current;
  final List<int> bestScores;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        for (var i = 0; i < total; i++) ...[
          if (i > 0) const SizedBox(width: 4),
          Expanded(
            child: Container(
              height: 5,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(999),
                color: i == current
                    ? AppTheme.brandBlue
                    : bestScores[i] > 0
                        ? AppTheme.emerald.withValues(alpha: 0.75)
                        : Theme.of(context)
                            .colorScheme
                            .onSurface
                            .withValues(alpha: 0.12),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

/// Scene summary shown after the last turn, mirroring the web completion
/// banner with the average shadowing score.
class _CompletionPane extends StatelessWidget {
  const _CompletionPane({
    required this.scene,
    required this.doneCount,
    required this.averageScore,
    required this.onRestart,
    required this.onBack,
  });

  final SceneDetail scene;
  final int doneCount;
  final double averageScore;
  final VoidCallback onRestart;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final accent = AppTheme.scoreColor(averageScore);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 24, 16, 24),
      children: [
        Center(
          child: ScoreRing(
            score: averageScore,
            size: 120,
            strokeWidth: 9,
            subLabel: '平均跟读分',
          ),
        ),
        const SizedBox(height: 16),
        Text(
          '场景完成！',
          textAlign: TextAlign.center,
          style: theme.textTheme.titleLarge
              ?.copyWith(fontWeight: FontWeight.w800, color: accent),
        ),
        const SizedBox(height: 8),
        Text(
          '${scene.completion.en}\n${scene.completion.zh}',
          textAlign: TextAlign.center,
          style: theme.textTheme.bodyMedium,
        ),
        const SizedBox(height: 8),
        Text(
          '已完成 $doneCount / ${scene.turns.length} 轮 · 登录后跟读成绩自动计入云同步进度',
          textAlign: TextAlign.center,
          style: theme.textTheme.bodySmall?.copyWith(
            color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
          ),
        ),
        const SizedBox(height: 20),
        FilledButton.icon(
          onPressed: onRestart,
          icon: const Icon(Icons.replay_rounded),
          label: const Text('重新演练'),
        ),
        const SizedBox(height: 8),
        OutlinedButton.icon(
          onPressed: onBack,
          icon: const Icon(Icons.list_rounded),
          label: const Text('返回场景列表'),
        ),
      ],
    );
  }
}
