part of '../home_screen.dart';

/// Daily quests + mystery chest. The daily goal ring lives in the hero, so
/// this card focuses purely on the quest checklist and the chest reward.
class _DailyQuestsCard extends StatelessWidget {
  const _DailyQuestsCard({required this.appState});

  final AppState appState;

  @override
  Widget build(BuildContext context) {
    final progress = appState.progress;
    final quests = progress.dailyQuests;
    final completedCount = quests.where((q) => q.isCompleted).length;
    final allQuestsDone = quests.isNotEmpty && completedCount == quests.length;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CardHeader(
              icon: Icons.task_alt_rounded,
              color: AppTheme.brandBlue,
              title: '今日微任务与宝箱',
              subtitle: '完成全部任务即可开启神秘宝箱，获得额外 XP 与提示卡。',
              trailing: quests.isEmpty
                  ? null
                  : _SoftPill(
                      label: '$completedCount/${quests.length} 完成',
                      color: allQuestsDone
                          ? AppTheme.emerald
                          : AppTheme.brandBlue,
                    ),
            ),
            const SizedBox(height: 12),
            for (final q in quests)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    Icon(
                      q.isCompleted
                          ? Icons.check_circle_rounded
                          : Icons.radio_button_unchecked,
                      size: 20,
                      color: q.isCompleted
                          ? AppTheme.emerald
                          : AppTheme.muted(context),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        q.title,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight:
                              q.isCompleted ? FontWeight.w600 : FontWeight.w500,
                          color: q.isCompleted
                              ? AppTheme.muted(context)
                              : AppTheme.ink(context),
                          decoration:
                              q.isCompleted ? TextDecoration.lineThrough : null,
                        ),
                      ),
                    ),
                    Text(
                      '${q.currentCount}/${q.targetCount}',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: q.isCompleted
                            ? AppTheme.emerald
                            : AppTheme.muted(context),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Icon(Icons.bolt_rounded,
                        size: 14, color: AppTheme.amber.withValues(alpha: 0.85)),
                    Text(
                      '+${q.rewardXp}',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: AppTheme.amber,
                      ),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 4),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor:
                      progress.canClaimDailyChest ? AppTheme.amber : null,
                  foregroundColor:
                      progress.canClaimDailyChest ? AppTheme.inkPrimary : null,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                ),
                onPressed: progress.canClaimDailyChest
                    ? () {
                        final msg = appState.claimDailyChest();
                        if (msg.isEmpty) return;
                        AppHaptics.success();
                        ScaffoldMessenger.of(context)
                            .showSnackBar(SnackBar(content: Text(msg)));
                      }
                    : null,
                icon: Icon(
                  progress.chestClaimedToday
                      ? Icons.lock_open
                      : Icons.card_giftcard,
                ),
                label: Text(
                  progress.chestClaimedToday
                      ? '今日宝箱已开启 (+30 XP & 2 提示卡)'
                      : progress.canClaimDailyChest
                          ? '开启每日神秘宝箱 (+30 XP & 2 提示卡)'
                          : '完成全部微任务即可开启宝箱',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
