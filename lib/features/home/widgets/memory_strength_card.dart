part of '../home_screen.dart';

/// Memory-strength card: every scheduled review card visualized by its SM-2
/// interval (the longer the interval, the stronger the memory). Sentence ids
/// are resolved to the real lesson text so the card never shows raw ids.
class _MemoryStrengthCard extends StatelessWidget {
  const _MemoryStrengthCard({
    required this.cards,
    required this.today,
    required this.lessons,
  });

  final List<ReviewCard> cards;
  final DateTime today;
  final List<LessonSentence> lessons;

  String _intervalLabel(int days) {
    if (days <= 1) return '明天复习';
    if (days <= 6) return '$days 天后';
    if (days < 30) return '${(days / 7).round()} 周后';
    return '${(days / 30).round()} 个月';
  }

  Color _strengthColor(int intervalDays) {
    if (intervalDays >= 21) return AppTheme.emerald;
    if (intervalDays >= 6) return const Color(0xFF38BDF8);
    return AppTheme.amber;
  }

  String _sentenceTitle(String sentenceId) {
    for (final lesson in lessons) {
      if (lesson.id == sentenceId) return lesson.text;
    }
    return sentenceId.replaceAll('_', ' ').trim();
  }

  @override
  Widget build(BuildContext context) {
    if (cards.isEmpty) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _CardHeader(
                icon: Icons.psychology_rounded,
                color: AppTheme.brandIndigo,
                title: '记忆强度',
                subtitle: '完成训练后自动生成复习计划',
              ),
              const SizedBox(height: 10),
              Text(
                '完成几次训练后，这里会显示每个句子的记忆等级（间隔越长 = 记得越牢）。',
                style: TextStyle(
                  fontSize: 13,
                  height: 1.5,
                  color: AppTheme.muted(context),
                ),
              ),
            ],
          ),
        ),
      );
    }

    final dueToday =
        cards.where((c) => c.isDueOn(UserProgress.formatDate(today))).length;
    final mature = cards.where((c) => c.intervalDays >= 21).length;
    final learning = cards.length - mature;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CardHeader(
              icon: Icons.psychology_rounded,
              color: AppTheme.brandIndigo,
              title: '记忆强度',
              subtitle: '$learning 个句子在巩固期 · $mature 个已进入长期记忆',
              trailing: _SoftPill(
                label: dueToday > 0 ? '$dueToday 句到期' : '今日无到期',
                color:
                    dueToday > 0 ? const Color(0xFFEA580C) : AppTheme.emerald,
              ),
            ),
            const SizedBox(height: 12),
            ...cards.take(6).map((card) {
              final ratio =
                  (card.intervalDays / 30).clamp(0.04, 1.0).toDouble();
              final color = _strengthColor(card.intervalDays);
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            _sentenceTitle(card.sentenceId),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: AppTheme.ink(context),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          _intervalLabel(card.intervalDays),
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: color,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: ratio),
                        duration: const Duration(milliseconds: 700),
                        curve: Curves.easeOutCubic,
                        builder: (context, value, _) =>
                            LinearProgressIndicator(
                          value: value,
                          minHeight: 6,
                          backgroundColor: AppTheme.border(context),
                          color: color,
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
            if (cards.length > 6)
              Text(
                '还有 ${cards.length - 6} 句在记忆计划中',
                style: TextStyle(
                  fontSize: 12,
                  color: AppTheme.muted(context),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
