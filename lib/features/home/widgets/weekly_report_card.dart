part of '../home_screen.dart';

/// Weekly learning report: this week vs last week with a trend pill, a mini
/// bar chart, three glanceable stats and a one-line takeaway.
class _WeeklyReportCard extends StatelessWidget {
  const _WeeklyReportCard({required this.report});

  final WeeklyReport report;

  Color get trendColor {
    switch (report.trend) {
      case 'up':
        return AppTheme.emerald;
      case 'down':
        return AppTheme.coral;
      default:
        return AppTheme.brandBlue;
    }
  }

  IconData get trendIcon {
    switch (report.trend) {
      case 'up':
        return Icons.trending_up_rounded;
      case 'down':
        return Icons.trending_down_rounded;
      default:
        return Icons.trending_flat_rounded;
    }
  }

  /// Human-readable trend label; [WeeklyReport.changePercent] is always a
  /// non-negative magnitude, so the sign comes from [WeeklyReport.trend].
  String get trendLabel {
    if (report.changePercent == null) {
      return report.hasAnyActivity ? '新起点' : '暂无记录';
    }
    switch (report.trend) {
      case 'up':
        return '+${report.changePercent}%';
      case 'down':
        return '-${report.changePercent}%';
      default:
        return '持平';
    }
  }

  @override
  Widget build(BuildContext context) {
    final maxBar = report.days.fold<int>(1, (m, d) => d.xp > m ? d.xp : m);
    final bestDay = report.bestDay;
    final goal = _dailyGoalFor(context);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CardHeader(
              icon: Icons.insights_rounded,
              color: AppTheme.emerald,
              title: '本周学习报告',
              trailing: _SoftPill(
                label: trendLabel,
                color: trendColor,
                icon: trendIcon,
              ),
            ),
            const SizedBox(height: 14),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  '${report.thisWeekXp}',
                  style: TextStyle(
                    fontSize: 34,
                    fontWeight: FontWeight.w900,
                    height: 1,
                    letterSpacing: -1,
                    color: AppTheme.ink(context),
                  ),
                ),
                const SizedBox(width: 6),
                Padding(
                  padding: const EdgeInsets.only(bottom: 3),
                  child: Text(
                    'XP 本周',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.muted(context),
                    ),
                  ),
                ),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(bottom: 3),
                  child: Text(
                    '上周 ${report.lastWeekXp}',
                    style: TextStyle(
                      fontSize: 12,
                      color: AppTheme.muted(context),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 64,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: report.days.map((day) {
                  final ratio = (day.xp / maxBar).clamp(0.0, 1.0).toDouble();
                  final hitGoal = day.xp > 0 && day.xp >= goal;
                  final isToday =
                      DateUtils.isSameDay(day.date, DateTime.now());
                  final barColor = day.xp == 0
                      ? AppTheme.border(context)
                      : hitGoal
                          ? AppTheme.emerald
                          : AppTheme.brandBlue
                              .withValues(alpha: isToday ? 1 : 0.45);
                  return Expanded(
                    child: Tooltip(
                      message:
                          '${day.date.month}/${day.date.day} · ${day.xp} XP',
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 3),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            Container(
                              height: 56 * ratio + (day.xp > 0 ? 6 : 3),
                              width: double.infinity,
                              decoration: BoxDecoration(
                                color: barColor,
                                borderRadius: BorderRadius.circular(5),
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _weekdayLabel(day.date),
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: isToday
                                    ? AppTheme.brandBlue
                                    : AppTheme.muted(context),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 20,
              runSpacing: 10,
              children: [
                _MiniStat(
                  label: '活跃天数',
                  value:
                      '${report.activeDaysThisWeek}/${report.activeDaysLastWeek}',
                ),
                _MiniStat(
                  label: '达标天数',
                  value: '${report.goalDaysThisWeek}/7',
                ),
                if (bestDay != null)
                  _MiniStat(
                    label: '最佳一天',
                    value:
                        '${bestDay.date.month}/${bestDay.date.day} · ${bestDay.xp} XP',
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppTheme.brandBlue.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: AppTheme.brandBlue.withValues(alpha: 0.2),
                ),
              ),
              child: Text(
                report.takeaway,
                style: TextStyle(
                  fontSize: 13,
                  height: 1.5,
                  color: AppTheme.ink(context),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  int _dailyGoalFor(BuildContext context) {
    final appState = context.read<AppState>();
    return appState.progress.dailyGoalXp;
  }

  String _weekdayLabel(DateTime date) {
    const labels = ['一', '二', '三', '四', '五', '六', '日'];
    return labels[date.weekday - 1];
  }
}

class _MiniStat extends StatelessWidget {
  const _MiniStat({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          value,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: AppTheme.ink(context),
          ),
        ),
        Text(
          label,
          style: TextStyle(
            fontSize: 11,
            color: AppTheme.muted(context),
          ),
        ),
      ],
    );
  }
}
