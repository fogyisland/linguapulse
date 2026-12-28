part of '../home_screen.dart';

/// Month view (30-day) activity grid, GitHub-contribution style.
/// Collapsed by default: the header always shows the 30-day summary so the
/// card stays useful without taking vertical space.
class _MonthHeatmap extends StatefulWidget {
  const _MonthHeatmap({required this.progress});

  final UserProgress progress;

  @override
  State<_MonthHeatmap> createState() => _MonthHeatmapState();
}

class _MonthHeatmapState extends State<_MonthHeatmap>
    with SingleTickerProviderStateMixin {
  bool _expanded = false;
  late final AnimationController _reveal;

  static const List<String> _weekdayLabels = [
    '一', '二', '三', '四', '五', '六', '日',
  ];

  @override
  void initState() {
    super.initState();
    _reveal = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
  }

  @override
  void dispose() {
    _reveal.dispose();
    super.dispose();
  }

  void _toggle() {
    setState(() {
      _expanded = !_expanded;
      if (_expanded) {
        _reveal.forward();
      } else {
        _reveal.reverse();
      }
    });
  }

  Color _cellColor(int xp, int maxXp) {
    final ratio = maxXp == 0 ? 0.0 : (xp / maxXp).clamp(0.0, 1.0);
    return Color.lerp(
      AppTheme.brandBlue.withValues(alpha: 0.3),
      AppTheme.brandBlue,
      ratio,
    )!;
  }

  @override
  Widget build(BuildContext context) {
    final grid = buildMonthGrid(
      activityByDate: widget.progress.activityByDate,
      now: DateTime.now(),
    );
    final allCells = grid.expand((row) => row).toList();
    final totalXp =
        allCells.fold<int>(0, (sum, c) => c.xp > 0 ? sum + c.xp : sum);
    final activeDays = allCells.where((c) => c.xp > 0).length;
    final maxXp = allCells.fold<int>(0, (a, c) => c.xp > a ? c.xp : a);

    return Card(
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            InkWell(
              onTap: _toggle,
              borderRadius: BorderRadius.circular(10),
              child: _CardHeader(
                icon: Icons.grid_on_rounded,
                color: const Color(0xFF0EA5E9),
                title: '30 天活动图',
                subtitle: '共 $totalXp XP · 活跃 $activeDays 天',
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      _expanded ? '收起' : '展开',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.brandBlue,
                      ),
                    ),
                    Icon(
                      _expanded
                          ? Icons.expand_less_rounded
                          : Icons.expand_more_rounded,
                      size: 20,
                      color: AppTheme.brandBlue,
                    ),
                  ],
                ),
              ),
            ),
            AnimatedSize(
              duration: const Duration(milliseconds: 320),
              curve: Curves.easeOutCubic,
              alignment: Alignment.topCenter,
              child: !_expanded
                  ? const SizedBox(width: double.infinity)
                  : Column(
                      children: [
                        const SizedBox(height: 8),
                        Row(
                          children: _weekdayLabels
                              .map(
                                (label) => Expanded(
                                  child: Center(
                                    child: Text(
                                      label,
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700,
                                        color: AppTheme.muted(context),
                                      ),
                                    ),
                                  ),
                                ),
                              )
                              .toList(),
                        ),
                        const SizedBox(height: 4),
                        ...grid.map(
                          (row) => Padding(
                            padding: const EdgeInsets.only(bottom: 4),
                            child: Row(
                              children: row.map((cell) {
                                if (cell.xp < 0) {
                                  return const Expanded(child: SizedBox());
                                }
                                return Expanded(
                                  child: Padding(
                                    padding: const EdgeInsets.all(2),
                                    child: Tooltip(
                                      message:
                                          '${cell.date.month}/${cell.date.day} · ${cell.xp} XP',
                                      child: AspectRatio(
                                        aspectRatio: 1,
                                        child: Container(
                                          decoration: BoxDecoration(
                                            color: cell.xp == 0
                                                ? AppTheme.border(context)
                                                : _cellColor(cell.xp, maxXp),
                                            borderRadius:
                                                BorderRadius.circular(5),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                '30 天共 $totalXp XP · 活跃 $activeDays 天',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: AppTheme.muted(context),
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              '少 ',
                              style: TextStyle(
                                fontSize: 11,
                                color: AppTheme.muted(context),
                              ),
                            ),
                            for (final ratio in [0.25, 0.5, 0.75, 1.0])
                              Container(
                                width: 10,
                                height: 10,
                                margin:
                                    const EdgeInsets.symmetric(horizontal: 1),
                                decoration: BoxDecoration(
                                  color: _cellColor(
                                      (maxXp * ratio).round(), maxXp),
                                  borderRadius: BorderRadius.circular(3),
                                ),
                              ),
                            Text(
                              ' 多',
                              style: TextStyle(
                                fontSize: 11,
                                color: AppTheme.muted(context),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
