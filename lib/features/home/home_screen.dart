import 'package:material_ui/material_ui.dart';
import '../../core/models/cloud_sync_models.dart';
import 'package:provider/provider.dart';
import '../../core/models/lesson_item.dart';
import '../../core/models/learning_report.dart';
import '../../core/services/app_state.dart';
import '../../core/services/spaced_repetition.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/haptics.dart';
import '../../core/widgets/score_ring.dart';
import '../scenes/scenes_catalog_screen.dart';
part 'widgets/home_chrome.dart';
part 'widgets/continue_card.dart';
part 'widgets/cloud_level_card.dart';
part 'widgets/daily_quests_card.dart';
part 'widgets/scenes_entry_card.dart';
part 'widgets/daily_practice_card.dart';
part 'widgets/today_hero.dart';
part 'widgets/insights_section.dart';
part 'widgets/month_heatmap.dart';
part 'widgets/memory_strength_card.dart';
part 'widgets/weekly_report_card.dart';
part 'widgets/achievements_card.dart';
part 'widgets/review_banner.dart';
part 'widgets/path_section.dart';
part 'widgets/filter_bar.dart';
part 'widgets/lesson_card.dart';

/// Formats a synchronization timestamp as `M/D HH:MM:SS`.
String _formatSyncTime(DateTime time) {
  final h = time.hour.toString().padLeft(2, '0');
  final m = time.minute.toString().padLeft(2, '0');
  final s = time.second.toString().padLeft(2, '0');
  return '${time.month}/${time.day} $h:$m:$s';
}

/// High-retention home hub following the "three essentials" pattern used by
/// Duolingo / Quizlet, organised into three scannable chapters:
///
///   1. 今日计划 — hero (single primary CTA + goal ring), review notice,
///      current lesson, daily practice pack and daily quests/chest.
///   2. 学习路径 — mastery progress, filterable lesson path with the full
///      input (dictation) -> output (speaking) loop.
///   3. 学习洞察 — compact summary strip that expands into weekly report,
///      memory strength, achievements, 30-day activity grid and cloud CEFR.
///
/// Insights live at the end and stay collapsed by default so the actionable
/// content (today's plan and the lesson path) is never buried under stats.
class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    this.onOpenDictation,
    this.onOpenSpeaking,
  });

  final VoidCallback? onOpenDictation;
  final VoidCallback? onOpenSpeaking;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final TextEditingController _searchController = TextEditingController();
  String _difficultyFilter = '';

  static const List<String> _difficulties = ['', 'A2', 'B1', 'B2', 'C1'];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<LessonSentence> _filterLessons(List<LessonSentence> lessons) {
    final needle = _searchController.text.trim().toLowerCase();
    return lessons.where((lesson) {
      if (_difficultyFilter.isNotEmpty &&
          lesson.difficulty != _difficultyFilter) {
        return false;
      }
      if (needle.isEmpty) return true;
      return '${lesson.text} ${lesson.translation} ${lesson.category}'
          .toLowerCase()
          .contains(needle);
    }).toList(growable: false);
  }

  void _openLesson(AppState appState, int index, {required bool speaking}) {
    AppHaptics.light();
    appState.selectLesson(index);
    if (speaking) {
      (widget.onOpenSpeaking ?? widget.onOpenDictation)?.call();
    } else {
      widget.onOpenDictation?.call();
    }
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() => _difficultyFilter = '');
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final progress = appState.progress;
    final lessons = appState.lessons;
    final visibleLessons = _filterLessons(lessons);
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final hasActiveFilter = _difficultyFilter.isNotEmpty ||
        _searchController.text.trim().isNotEmpty;

    final nextIndex = lessons
        .indexWhere((l) => !progress.completedSentenceIds.contains(l.id));
    final continueIndex =
        nextIndex >= 0 ? nextIndex : appState.selectedLessonIndex;
    final continueLesson = lessons.isNotEmpty
        ? lessons[continueIndex.clamp(0, lessons.length - 1)]
        : null;

    void startReview() {
      final due = appState.dueReviewLessons;
      if (due.isEmpty) return;
      AppHaptics.light();
      appState.selectLessonById(due.first.id);
      widget.onOpenDictation?.call();
    }

    void continueToday() {
      final pack = appState.dailyPractice;
      if (pack != null && pack.items.isNotEmpty) {
        appState.selectDailyPracticeItem(pack.items.first.sentenceId);
      }
      widget.onOpenDictation?.call();
    }

    return CustomScrollView(
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _TodayHero(
                  appState: appState,
                  onStartReview: startReview,
                  onContinue: continueToday,
                  onOpenDictation: widget.onOpenDictation,
                ),
                if (progress.reviewSentenceIds.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  _ReviewBanner(
                    progress: progress,
                    onReview: () {
                      AppHaptics.light();
                      final due = appState.dueReviewLessons;
                      appState.selectLessonById(
                        due.isNotEmpty
                            ? due.first.id
                            : progress.reviewSentenceIds.first,
                      );
                      widget.onOpenSpeaking?.call();
                    },
                  ),
                ],
                const SizedBox(height: 28),
                const _SectionHeader(
                  icon: Icons.today_rounded,
                  title: '今日计划',
                  subtitle: '完成当前句子，再做每日一练与微任务',
                ),
                const SizedBox(height: 12),
                if (continueLesson != null) ...[
                  _ContinueCard(
                    lesson: continueLesson,
                    index: continueIndex,
                    total: lessons.length,
                    onDictation: () =>
                        _openLesson(appState, continueIndex, speaking: false),
                    onSpeaking: () =>
                        _openLesson(appState, continueIndex, speaking: true),
                  ),
                  const SizedBox(height: 12),
                ],
                _DailyPracticeCard(
                  appState: appState,
                  onOpenDictation: widget.onOpenDictation,
                  onOpenSpeaking: widget.onOpenSpeaking,
                ),
                const SizedBox(height: 12),
                _DailyQuestsCard(appState: appState),
                const SizedBox(height: 12),
                const _ScenesEntryCard(),
                const SizedBox(height: 28),
                _PathHeader(
                  masteredCount: progress.completedSentenceIds.length,
                  total: lessons.length,
                  onAddCustom: () =>
                      _showAddCustomLessonDialog(context, appState),
                ),
                const SizedBox(height: 10),
                _FilterBar(
                  difficulties: _difficulties,
                  selected: _difficultyFilter,
                  searchController: _searchController,
                  onSelectDifficulty: (d) =>
                      setState(() => _difficultyFilter = d),
                  onSearchChanged: (_) => setState(() {}),
                ),
                const SizedBox(height: 14),
              ],
            ),
          ),
        ),
        if (visibleLessons.isEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: _PathEmptyState(
                hasLessons: lessons.isNotEmpty,
                hasActiveFilter: hasActiveFilter,
                onClearFilters: _clearFilters,
              ),
            ),
          )
        else ...[
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            sliver: SliverList.builder(
              itemCount: visibleLessons.length,
              itemBuilder: (context, i) {
                final lesson = visibleLessons[i];
                final index = lessons.indexOf(lesson);
                return _LessonCard(
                  key: ValueKey(lesson.id),
                  lesson: lesson,
                  index: index,
                  isCompleted:
                      progress.completedSentenceIds.contains(lesson.id),
                  isSelected: appState.selectedLessonIndex == index,
                  bestScore: progress.bestScoresBySentence[lesson.id],
                  onDictation: () =>
                      _openLesson(appState, index, speaking: false),
                  onSpeaking: () =>
                      _openLesson(appState, index, speaking: true),
                );
              },
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 2, 20, 0),
              child: Center(
                child: Text(
                  '已显示全部 ${visibleLessons.length} 句',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppTheme.muted(context),
                  ),
                ),
              ),
            ),
          ),
        ],
        SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.fromLTRB(20, 28, 20, 24 + bottomInset),
            child: _InsightsSection(appState: appState),
          ),
        ),
      ],
    );
  }

  Future<void> _showAddCustomLessonDialog(
    BuildContext context,
    AppState appState,
  ) async {
    final textController = TextEditingController();
    final transController = TextEditingController();
    String difficulty = 'B1';

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('添加自定义练习句'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: textController,
                  maxLines: 3,
                  autofocus: true,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: '英文原句 *',
                    hintText: '例如：Practice makes perfect every single day.',
                  ),
                  onSubmitted: (_) => Navigator.of(ctx).pop(true),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: transController,
                  decoration: const InputDecoration(labelText: '中文释义（可选）'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: difficulty,
                  decoration: const InputDecoration(labelText: '难度等级'),
                  items: const [
                    DropdownMenuItem(value: 'A2', child: Text('A2 基础')),
                    DropdownMenuItem(value: 'B1', child: Text('B1 进阶')),
                    DropdownMenuItem(value: 'B2', child: Text('B2 流利')),
                    DropdownMenuItem(value: 'C1', child: Text('C1 高阶')),
                  ],
                  onChanged: (v) {
                    if (v != null) setDialogState(() => difficulty = v);
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('取消'),
            ),
            FilledButton(
              onPressed: () {
                if (textController.text.trim().isEmpty) return;
                Navigator.of(ctx).pop(true);
              },
              child: const Text('添加并练习'),
            ),
          ],
        ),
      ),
    );

    if (confirmed == true && textController.text.trim().isNotEmpty) {
      await appState.addCustomLesson(
        text: textController.text,
        translation: transController.text,
        difficulty: difficulty,
      );
      if (!context.mounted) return;
      AppHaptics.success();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('已添加到学习路径并设为当前句子！')),
      );
      widget.onOpenDictation?.call();
    }
    textController.dispose();
    transController.dispose();
  }
}