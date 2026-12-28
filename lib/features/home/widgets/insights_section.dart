part of '../home_screen.dart';

/// "学习洞察" chapter: a compact summary strip that expands into the deeper
/// reports (weekly report, memory strength, achievements, 30-day heatmap and
/// cloud level) only when the learner asks for them. Keeps the home feed
/// focused on today's actions and the lesson path.
class _InsightsSection extends StatefulWidget {
  const _InsightsSection({required this.appState});

  final AppState appState;

  @override
  State<_InsightsSection> createState() => _InsightsSectionState();
}

class _InsightsSectionState extends State<_InsightsSection> {
  bool _expanded = false;

  void _toggle() {
    AppHaptics.selection();
    setState(() => _expanded = !_expanded);
  }

  @override
  Widget build(BuildContext context) {
    final appState = widget.appState;
    final progress = appState.progress;
    final lessons = appState.lessons;
    final report = buildWeeklyReport(
      activityByDate: progress.activityByDate,
      dailyGoalXp: progress.dailyGoalXp,
      now: DateTime.now(),
    );
    final showCloud =
        appState.cloudSyncConfig.isLoggedIn || appState.cloudLevel != null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionHeader(
          icon: Icons.insights_rounded,
          color: AppTheme.brandIndigo,
          title: '学习洞察',
          subtitle: '本周回顾、记忆强度、成就与云端评估',
          trailing: TextButton.icon(
            key: const ValueKey('insights-toggle'),
            style: TextButton.styleFrom(
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              minimumSize: const Size(0, 40),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: _toggle,
            icon: Icon(
              _expanded
                  ? Icons.expand_less_rounded
                  : Icons.expand_more_rounded,
              size: 18,
            ),
            label: Text(_expanded ? '收起全部' : '展开全部'),
          ),
        ),
        const SizedBox(height: 12),
        _InsightStrip(
          report: report,
          mastered: progress.completedSentenceIds.length,
          totalLessons: lessons.length,
          onTap: _toggle,
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOutCubic,
          alignment: Alignment.topCenter,
          child: !_expanded
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(top: 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _WeeklyReportCard(report: report),
                      const SizedBox(height: 14),
                      _MemoryStrengthCard(
                        cards: appState.reviewCards,
                        today: DateTime.now(),
                        lessons: lessons,
                      ),
                      const SizedBox(height: 14),
                      _AchievementsCard(
                        achievements: appState.achievements,
                        streakDays: progress.streakDays,
                        totalXp: progress.totalXp,
                        masteredSentences:
                            progress.completedSentenceIds.length,
                        totalReviews: appState.totalReviewCount,
                        newBestCount: appState.newBestCount,
                      ),
                      const SizedBox(height: 14),
                      _MonthHeatmap(progress: progress),
                      if (showCloud) ...[
                        const SizedBox(height: 14),
                        _CloudLevelCard(appState: appState),
                      ],
                    ],
                  ),
                ),
        ),
      ],
    );
  }
}

/// Three-glance summary strip shown while the detailed reports are collapsed.
class _InsightStrip extends StatelessWidget {
  const _InsightStrip({
    required this.report,
    required this.mastered,
    required this.totalLessons,
    required this.onTap,
  });

  final WeeklyReport report;
  final int mastered;
  final int totalLessons;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
          child: Row(
            children: [
              Expanded(
                child: _InsightTile(
                  value: '${report.thisWeekXp}',
                  label: '本周 XP',
                ),
              ),
              const _InsightDivider(),
              Expanded(
                child: _InsightTile(
                  value: '${report.goalDaysThisWeek}/7',
                  label: '达标天数',
                ),
              ),
              const _InsightDivider(),
              Expanded(
                child: _InsightTile(
                  value: '$mastered/$totalLessons',
                  label: '已掌握句子',
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _InsightDivider extends StatelessWidget {
  const _InsightDivider();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 1,
      height: 30,
      color: AppTheme.border(context),
    );
  }
}

class _InsightTile extends StatelessWidget {
  const _InsightTile({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            value,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              letterSpacing: -0.3,
              height: 1.15,
              color: AppTheme.ink(context),
            ),
          ),
        ),
        const SizedBox(height: 2),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppTheme.muted(context),
            ),
          ),
        ),
      ],
    );
  }
}
