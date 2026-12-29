import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../core/models/lesson_item.dart';
import '../../core/services/app_state.dart';
import '../../core/services/speech_audio_service.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/dictation_diff.dart';
import '../../core/widgets/celebration_overlay.dart';
import '../../core/widgets/haptics.dart';
import 'dart:async';
import '../../core/widgets/score_ring.dart';

part 'widgets/result_card.dart';
part 'widgets/studio_player.dart';
part 'widgets/transcript_card.dart';

/// Intensive listening & dictation drill with a dark audio studio player,
/// animated equalizer waveform, live word-by-word highlighting, typing stats,
/// progressive word hints, linking/weak-form cues, and handoff to speaking.
class DictationScreen extends StatefulWidget {
  const DictationScreen({super.key, this.onProceedToSpeaking});

  final VoidCallback? onProceedToSpeaking;

  @override
  State<DictationScreen> createState() => _DictationScreenState();
}

class _DictationScreenState extends State<DictationScreen>
    with SingleTickerProviderStateMixin {
  final TextEditingController _inputController = TextEditingController();
  final SpeechAudioService _audioService = SpeechAudioService();
  final FocusNode _inputFocus = FocusNode();
  final GlobalKey _resultKey = GlobalKey();
  late final AnimationController _waveController;

  double _playbackSpeed = 1.0;
  bool _loopAudio = false;
  bool _isPlaying = false;
  bool _showTranscript = false;
  bool _showCues = true;
  DictationCheckResult? _checkResult;
  int? _lastGainedXp;
  String? _hintPreview;
  DateTime? _typingStart;

  @override
  void initState() {
    super.initState();
    _waveController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
  }

  @override
  void dispose() {
    _waveController.dispose();
    _audioService.dispose();
    _inputController.dispose();
    _inputFocus.dispose();
    super.dispose();
  }

  Future<void> _togglePlay(AppState appState) async {
    if (_isPlaying) {
      await _audioService.stop();
      _waveController.stop();
      if (mounted) setState(() => _isPlaying = false);
      return;
    }

    AppHaptics.light();
    setState(() => _isPlaying = true);
    _waveController.repeat();
    while (_isPlaying && mounted) {
      final lesson = appState.currentLesson;
      await _audioService.speakText(
        text: lesson.text,
        speed: _playbackSpeed,
        audioAssetPath: lesson.audioAssetPath,
        edgeTtsConfig: appState.edgeTtsConfig,
        authToken: appState.cloudSyncConfig.token,
        localTtsEngine: appState.localTts,
        ttsModelDirPath: appState.ttsModels.localModelPath,
      );
      if (!mounted || !_isPlaying) return;
      if (!_loopAudio) {
        _waveController.stop();
        setState(() => _isPlaying = false);
        break;
      }
      await Future<void>.delayed(const Duration(milliseconds: 650));
    }
  }

  void _setSpeed(double speed, AppState appState) {
    AppHaptics.selection();
    setState(() => _playbackSpeed = speed);
    if (_isPlaying) _togglePlay(appState).then((_) => _togglePlay(appState));
  }

  void _useHint(AppState appState) {
    if (!appState.consumeHintToken()) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('提示卡已用完，完成每日任务宝箱可获取更多！')),
      );
      return;
    }
    AppHaptics.light();

    final expectedWords = appState.currentLesson.text.split(RegExp(r'\s+'));
    final typedWords = _typedWords();

    final nextIndex =
        typedWords.length < expectedWords.length ? typedWords.length : 0;
    final targetWord = expectedWords[nextIndex];
    final masked = targetWord.length <= 1
        ? targetWord
        : '${targetWord[0]}${'_' * (targetWord.length - 1)}';

    setState(() {
      _hintPreview =
          '第 ${nextIndex + 1} 个词提示: $masked (${targetWord.length} 字母)';
    });
  }

  List<String> _typedWords() => _inputController.text
      .trim()
      .split(RegExp(r'\s+'))
      .where((w) => w.isNotEmpty)
      .toList();

  void _onInputChanged(String value) {
    _typingStart ??= DateTime.now();
    if (_checkResult != null || _hintPreview != null) {
      setState(() {
        _checkResult = null;
        _lastGainedXp = null;
        _hintPreview = null;
      });
    }
  }

  Widget _buildTypingStats() {
    return ValueListenableBuilder<TextEditingValue>(
      valueListenable: _inputController,
      builder: (context, value, _) {
        final typed = value.text
            .trim()
            .split(RegExp(r'\s+'))
            .where((w) => w.isNotEmpty)
            .length;
        final elapsedMinutes = _typingStart == null
            ? 0.0
            : DateTime.now().difference(_typingStart!).inMilliseconds / 60000;
        final wpm =
            elapsedMinutes > 0.02 ? (typed / elapsedMinutes).round() : 0;
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: AppTheme.border(context).withValues(alpha: 0.4),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            '$typed 词 · $wpm WPM',
            style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: AppTheme.muted(context)),
          ),
        );
      },
    );
  }

  void _checkDictation(AppState appState) {
    final lesson = appState.currentLesson;
    if (_inputController.text.trim().isEmpty) {
      AppHaptics.failure();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('请先输入你听到的内容再提交校验')),
      );
      _inputFocus.requestFocus();
      return;
    }

    final comboBefore = appState.progress.comboCount;
    final result = DictationDiff.compare(
      expectedSentence: lesson.text,
      userInput: _inputController.text,
    );
    final gained = appState.recordDictationOutcome(
      sentenceId: lesson.id,
      accuracyPercent: result.accuracyPercent,
    );
    for (final item in result.items) {
      if ((item.status == DiffWordStatus.wrong ||
              item.status == DiffWordStatus.missing) &&
          item.expected.length >= 2) {
        appState.recordWordbookReview(
          word: item.expected,
          accuracyPercent: 0,
        );
      }
    }
    if (result.accuracyPercent >= 80) {
      AppHaptics.success();
    } else {
      AppHaptics.failure();
    }
    setState(() {
      _checkResult = result;
      _lastGainedXp = gained;
      _showTranscript = true;
    });
    // Completion-moment celebration (shares copy rules with pronunciation).
    final copy = CelebrationCopy.forOutcome(
      isSuccess: result.accuracyPercent >= 80,
      score: result.accuracyPercent,
      comboCount: appState.progress.comboCount,
      comboBefore: comboBefore,
      streakDays: appState.progress.streakDays,
    );
    unawaited(
      CelebrationOverlay.show(
        context,
        headline: copy.headline,
        subline: copy.subline,
        score: result.accuracyPercent,
        comboCount: appState.progress.comboCount,
        comboLeveledUp: copy.comboLeveledUp,
        streakDays: appState.progress.streakDays,
      ),
    );
    _revealResultCard();
  }

  /// Phones often cut the result card below the fold (AppBar + NavigationBar
  /// leave ~700px of body). Scrolls it into view once the switch-in animation
  /// has given it a real size.
  void _revealResultCard() {
    // The result card is revealed after the celebration overlay closes.
    Future<void>.delayed(const Duration(milliseconds: 2400), () {
      final ctx = _resultKey.currentContext;
      if (ctx == null || !ctx.mounted) return;
      Scrollable.ensureVisible(
        ctx,
        alignment: 0.15,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
      );
    });
  }

  void _switchToNextLesson(AppState appState) {
    _audioService.stop();
    _waveController.stop();
    AppHaptics.selection();
    appState.selectNextLesson();
    _inputController.clear();
    setState(() {
      _isPlaying = false;
      _checkResult = null;
      _lastGainedXp = null;
      _hintPreview = null;
      _showTranscript = false;
      _typingStart = null;
    });
  }

  Widget _buildLiveChips(LessonSentence lesson) {
    return ValueListenableBuilder<TextEditingValue>(
      valueListenable: _inputController,
      builder: (context, value, _) {
        final typed = value.text
            .trim()
            .split(RegExp(r'\s+'))
            .where((w) => w.isNotEmpty)
            .toList();
        if (typed.isEmpty || _checkResult != null) {
          return const SizedBox.shrink();
        }
        final probe = DictationDiff.compare(
          expectedSentence: lesson.text,
          userInput: typed.join(' '),
        );
        final shown =
            probe.items.where((i) => i.status != DiffWordStatus.missing);
        final remaining = probe.missingCount;
        return Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            for (final item in shown)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: item.status == DiffWordStatus.matched
                      ? AppTheme.emerald.withValues(alpha: 0.14)
                      : AppTheme.amber.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: item.status == DiffWordStatus.matched
                        ? AppTheme.emerald.withValues(alpha: 0.5)
                        : AppTheme.amber.withValues(alpha: 0.6),
                  ),
                ),
                child: Text(
                  item.actual,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: item.status == DiffWordStatus.matched
                        ? const Color(0xFF065F46)
                        : const Color(0xFF92400E),
                  ),
                ),
              ),
            if (remaining > 0)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: AppTheme.border(context).withValues(alpha: 0.5),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  '+$remaining',
                  style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.muted(context)),
                ),
              ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final lesson = appState.currentLesson;
    final progress = appState.progress;
    final diffColor = AppTheme.difficultyColor(lesson.difficulty);
    final usingEdgePort = appState.edgeTtsConfig.isConfigured &&
        (appState.edgeTtsConfig.enabled ||
            appState.cloudSyncConfig.token.isNotEmpty);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
      children: [
        // Top bar: difficulty, combo, typing stats, next sentence
        Wrap(
          spacing: 8,
          runSpacing: 8,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: diffColor.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                '${lesson.difficulty} · ${lesson.category}',
                style: TextStyle(
                    color: diffColor,
                    fontWeight: FontWeight.w700,
                    fontSize: 12),
              ),
            ),
            if (progress.comboCount > 0)
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: AppTheme.amber.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.local_fire_department,
                        size: 15, color: Colors.deepOrange),
                    const SizedBox(width: 4),
                    Text(
                      '${progress.comboCount}连击 (${progress.comboMultiplier}x)',
                      style: const TextStyle(
                          fontWeight: FontWeight.w700, fontSize: 12),
                    ),
                  ],
                ),
              ),
            _buildTypingStats(),
          ],
        ),
        Row(
          children: [
            const Spacer(),
            TextButton.icon(
              onPressed: () => _switchToNextLesson(appState),
              icon: const Icon(Icons.skip_next, size: 18),
              label: Text(
                  '下一句 (${appState.selectedLessonIndex + 1}/${appState.lessons.length})'),
            ),
          ],
        ),

        // Dark Audio Studio Player
        DictationStudioPlayer(
          translation: lesson.translation,
          engineLabel: usingEdgePort
              ? 'Edge 神经网络 · ${appState.edgeTtsConfig.voice}'
              : appState.localTts.isReady
                  ? 'Kokoro 离线真声 · 本地模型'
                  : '系统离线语音引擎',
          isPlaying: _isPlaying,
          loopAudio: _loopAudio,
          playbackSpeed: _playbackSpeed,
          waveAnimation: _waveController,
          onTogglePlay: () => _togglePlay(appState),
          onToggleLoop: (v) {
            AppHaptics.selection();
            setState(() => _loopAudio = v);
          },
          onSpeedChanged: (spd) => _setSpeed(spd, appState),
        ),
        const SizedBox(height: 16),

        // Dictation input: suggestions / autocorrect / spell-check are disabled
        // on purpose because the keyboard would otherwise reveal the answer.
        CallbackShortcuts(
          bindings: {
            const SingleActivator(LogicalKeyboardKey.enter, control: true):
                () => _checkDictation(appState),
            const SingleActivator(LogicalKeyboardKey.enter, meta: true): () =>
                _checkDictation(appState),
          },
          child: TextField(
            controller: _inputController,
            focusNode: _inputFocus,
            onChanged: _onInputChanged,
            maxLines: 3,
            minLines: 2,
            textInputAction: TextInputAction.newline,
            keyboardType: TextInputType.multiline,
            autocorrect: false,
            enableSuggestions: false,
            smartQuotesType: SmartQuotesType.disabled,
            smartDashesType: SmartDashesType.disabled,
            spellCheckConfiguration: const SpellCheckConfiguration.disabled(),
            textCapitalization: TextCapitalization.none,
            style: TextStyle(
                fontSize: 16, height: 1.4, color: AppTheme.ink(context)),
            decoration: InputDecoration(
              labelText: '听写输入区（输入你听到的英文句子）',
              hintText: '卡壳时可点下方「提示」获取首字母线索',
              alignLabelWithHint: true,
              suffixIcon: IconButton(
                tooltip: '清空',
                icon: const Icon(Icons.clear),
                onPressed: () {
                  _inputController.clear();
                  _onInputChanged('');
                },
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        _buildLiveChips(lesson),
        if (_hintPreview != null) ...[
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: const Color(0xFFF0FDFA),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFF99F6E4)),
            ),
            child: Row(
              children: [
                const Icon(Icons.lightbulb, size: 18, color: Color(0xFF0D9488)),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _hintPreview!,
                    style: const TextStyle(
                        fontWeight: FontWeight.w600, color: Color(0xFF115E59)),
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 12),

        Row(
          children: [
            Expanded(
              child: FilledButton.icon(
                style:
                    FilledButton.styleFrom(backgroundColor: AppTheme.brandBlue),
                onPressed: () => _checkDictation(appState),
                icon: const Icon(Icons.check_circle_outline),
                label: const Text('提交听写校验'),
              ),
            ),
            const SizedBox(width: 8),
            OutlinedButton.icon(
              onPressed: () => _useHint(appState),
              icon: const Icon(Icons.lightbulb_outline, size: 18),
              label: Text('提示 (${progress.hintTokens})'),
            ),
            const SizedBox(width: 8),
            OutlinedButton(
              onPressed: () {
                AppHaptics.selection();
                setState(() => _showTranscript = !_showTranscript);
              },
              child: Text(_showTranscript ? '隐藏' : '原文'),
            ),
          ],
        ),

        AnimatedSwitcher(
          duration: const Duration(milliseconds: 280),
          switchInCurve: Curves.easeOutCubic,
          transitionBuilder: (child, animation) => FadeTransition(
            opacity: animation,
            child: SizeTransition(
                sizeFactor: animation,
                alignment: AlignmentDirectional.topStart,
                child: child),
          ),
          child: _showTranscript
              ? DictationTranscriptCard(text: lesson.text, ipa: lesson.ipa)
              : const SizedBox.shrink(key: ValueKey('transcript-empty')),
        ),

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
          child: _checkResult == null
              ? const SizedBox.shrink(key: ValueKey('result-empty'))
              : KeyedSubtree(
                  key: _resultKey,
                  child: DictationResultCard(
                    result: _checkResult!,
                    gainedXp: _lastGainedXp,
                  ),
                ),
        ),

        if (lesson.cues.isNotEmpty) ...[
          const SizedBox(height: 14),
          DictationCuesCard(
            cues: lesson.cues,
            expanded: _showCues,
            onExpansionChanged: (v) => setState(() => _showCues = v),
          ),
        ],
        const SizedBox(height: 14),

        if (widget.onProceedToSpeaking != null)
          SizedBox(
            width: double.infinity,
            child: FilledButton.tonalIcon(
              style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14)),
              onPressed: () {
                AppHaptics.light();
                widget.onProceedToSpeaking?.call();
              },
              icon: const Icon(Icons.mic),
              label: const Text('下一步：带着这句去做口音评测 (+20 XP)'),
            ),
          ),
      ],
    );
  }
}
