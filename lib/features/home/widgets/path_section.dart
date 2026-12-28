part of '../home_screen.dart';

/// Header for the lesson path: section title, add-custom CTA, one-line
/// progress summary and a slim mastery bar.
class _PathHeader extends StatelessWidget {
  const _PathHeader({
    required this.masteredCount,
    required this.total,
    required this.onAddCustom,
  });

  final int masteredCount;
  final int total;
  final VoidCallback onAddCustom;

  @override
  Widget build(BuildContext context) {
    final double ratio =
        total == 0 ? 0 : (masteredCount / total).clamp(0.0, 1.0).toDouble();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionHeader(
          icon: Icons.route_rounded,
          title: '学习路径',
          trailing: OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              visualDensity: VisualDensity.compact,
              minimumSize: const Size(0, 40),
              padding: const EdgeInsets.symmetric(horizontal: 12),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: onAddCustom,
            icon: const Icon(Icons.add, size: 17),
            label: const Text('自定义句'),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          '输入 → 输出闭环 · 已掌握 $masteredCount/$total 句',
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: AppTheme.muted(context),
          ),
        ),
        const SizedBox(height: 10),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: LinearProgressIndicator(
            value: ratio,
            minHeight: 6,
            backgroundColor: AppTheme.border(context),
            color: AppTheme.emerald,
          ),
        ),
      ],
    );
  }
}

/// Designed empty state for the lesson path (no lessons or no filter match).
class _PathEmptyState extends StatelessWidget {
  const _PathEmptyState({
    required this.hasLessons,
    required this.hasActiveFilter,
    required this.onClearFilters,
  });

  final bool hasLessons;
  final bool hasActiveFilter;
  final VoidCallback onClearFilters;

  @override
  Widget build(BuildContext context) {
    final message = hasLessons ? '没有匹配的句子' : '还没有课程';
    final hint =
        hasLessons ? '试试调整筛选条件或搜索关键词' : '点击上方「自定义句」添加一句开始';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.border(context)),
      ),
      child: Column(
        children: [
          Icon(
            hasLessons ? Icons.search_off_rounded : Icons.playlist_add_rounded,
            size: 30,
            color: AppTheme.muted(context),
          ),
          const SizedBox(height: 10),
          Text(
            message,
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: AppTheme.ink(context),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            hint,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12, color: AppTheme.muted(context)),
          ),
          if (hasLessons && hasActiveFilter) ...[
            const SizedBox(height: 8),
            TextButton.icon(
              onPressed: onClearFilters,
              icon: const Icon(Icons.filter_alt_off_rounded, size: 17),
              label: const Text('清除筛选条件'),
            ),
          ],
        ],
      ),
    );
  }
}
