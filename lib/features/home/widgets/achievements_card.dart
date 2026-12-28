part of '../home_screen.dart';

/// Achievement wall: long-term goals with progress bars toward the next
/// unlock. Gives learners a reason beyond the daily streak.
class _AchievementsCard extends StatelessWidget {
  const _AchievementsCard({
    required this.achievements,
    required this.streakDays,
    required this.totalXp,
    required this.masteredSentences,
    required this.totalReviews,
    required this.newBestCount,
  });

  final List<Achievement> achievements;
  final int streakDays;
  final int totalXp;
  final int masteredSentences;
  final int totalReviews;
  final int newBestCount;

  IconData iconData(String name) {
    switch (name) {
      case 'local_fire_department':
        return Icons.local_fire_department_rounded;
      case 'emoji_events':
        return Icons.emoji_events_rounded;
      case 'school':
        return Icons.school_rounded;
      case 'psychology':
        return Icons.psychology_rounded;
      case 'bolt':
        return Icons.bolt_rounded;
      case 'trending_up':
        return Icons.trending_up_rounded;
      default:
        return Icons.star_rounded;
    }
  }

  /// Current value feeding each achievement, keyed by id.
  int valueFor(Achievement a) {
    switch (a.id) {
      case 'streak_3':
      case 'streak_7':
      case 'streak_30':
        return streakDays;
      case 'master_5':
      case 'master_20':
        return masteredSentences;
      case 'review_10':
        return totalReviews;
      case 'xp_1000':
        return totalXp;
      case 'best_5':
        return newBestCount;
      default:
        return 0;
    }
  }

  @override
  Widget build(BuildContext context) {
    final unlocked = achievements.where((a) => a.unlocked).toList();
    final locked = achievements.where((a) => !a.unlocked).toList()
      // Closest to unlocking first.
      ..sort((a, b) {
        final pa = valueFor(a) / a.threshold;
        final pb = valueFor(b) / b.threshold;
        return pb.compareTo(pa);
      });

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CardHeader(
              icon: Icons.emoji_events_rounded,
              color: AppTheme.amber,
              title: '成就',
              subtitle: '已解锁 ${unlocked.length} / ${achievements.length} 项',
            ),
            if (unlocked.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: unlocked
                    .map((a) => _AchievementBadge(
                          achievement: a,
                          icon: iconData(a.icon),
                        ))
                    .toList(),
              ),
            ],
            if (locked.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(
                '即将解锁',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: AppTheme.muted(context),
                ),
              ),
              const SizedBox(height: 8),
              ...locked.take(3).map((a) {
                final value = valueFor(a);
                final ratio = (value / a.threshold).clamp(0.0, 1.0);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(iconData(a.icon),
                              size: 16, color: AppTheme.muted(context)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '${a.title} · ${a.description}',
                              style: TextStyle(
                                fontSize: 13,
                                color: AppTheme.ink(context),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '$value/${a.threshold}',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: AppTheme.muted(context),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          value: ratio,
                          minHeight: 5,
                          backgroundColor: AppTheme.border(context),
                          color: AppTheme.brandBlue,
                        ),
                      ),
                    ],
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }
}

class _AchievementBadge extends StatelessWidget {
  const _AchievementBadge({required this.achievement, required this.icon});

  final Achievement achievement;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final textColor =
        isDark ? const Color(0xFFFCD34D) : const Color(0xFF92400E);
    return Tooltip(
      message: achievement.description,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [
              AppTheme.amber.withValues(alpha: isDark ? 0.18 : 0.2),
              AppTheme.amber.withValues(alpha: isDark ? 0.06 : 0.08),
            ],
          ),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: AppTheme.amber.withValues(alpha: 0.5),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 16, color: AppTheme.amber),
            const SizedBox(width: 6),
            Text(
              achievement.title,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: textColor,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
