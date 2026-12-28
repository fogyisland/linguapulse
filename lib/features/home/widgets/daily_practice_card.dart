part of '../home_screen.dart';

/// Daily practice card: the cloud curates a fresh pack every day, but nothing
/// is downloaded until the user taps "同步今日数据". Once downloaded, each
/// sentence shows its completion state and jumps straight into the drill.
class _DailyPracticeCard extends StatelessWidget {
  const _DailyPracticeCard({
    required this.appState,
    required this.onOpenDictation,
    required this.onOpenSpeaking,
  });

  final AppState appState;
  final VoidCallback? onOpenDictation;
  final VoidCallback? onOpenSpeaking;

  @override
  Widget build(BuildContext context) {
    final pack = appState.dailyPractice;
    final hasToday = appState.hasTodayPractice;
    final isLoggedIn = appState.cloudSyncConfig.isLoggedIn;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CardHeader(
              icon: Icons.today_rounded,
              color: AppTheme.brandIndigo,
              title: '每日一练',
              subtitle: hasToday
                  ? '${pack!.date} · ${pack.completedCount}/${pack.items.length} 已完成'
                  : pack != null
                      ? '上次同步 ${pack.date}，点击更新今日内容'
                      : '云端每天精选 3 句，点击下载今日练习',
              trailing: hasToday && pack!.allCompleted
                  ? const _SoftPill(label: '今日完成', color: AppTheme.emerald)
                  : null,
            ),
            const SizedBox(height: 12),
            if (hasToday && pack != null) ...[
              for (var i = 0; i < pack.items.length; i++)
                _DailyPracticeRow(
                  index: i + 1,
                  item: pack.items[i],
                  onPractice: () {
                    appState.selectDailyPracticeItem(
                        pack.items[i].sentenceId);
                    AppHaptics.light();
                    (onOpenDictation ?? onOpenSpeaking)?.call();
                  },
                ),
              const SizedBox(height: 6),
              _SyncTodayButton(
                appState: appState,
                label: '刷新今日数据',
                filled: false,
              ),
            ] else ...[
              if (appState.isDailyPracticeStale && pack != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Text(
                    '上次同步的是 ${pack.date} 的练习（${pack.items.length} 句），'
                    '同步后将替换为今日内容。',
                    style: TextStyle(
                      fontSize: 12,
                      color: AppTheme.muted(context),
                    ),
                  ),
                ),
              _SyncTodayButton(
                appState: appState,
                label: isLoggedIn ? '同步今日数据' : '登录后同步今日数据',
                filled: true,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _SyncTodayButton extends StatelessWidget {
  const _SyncTodayButton({
    required this.appState,
    required this.label,
    required this.filled,
  });

  final AppState appState;
  final String label;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    final isBusy = appState.isDownloadingDaily;
    final isLoggedIn = appState.cloudSyncConfig.isLoggedIn;

    Future<void> handle() async {
      if (!isLoggedIn) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('请先在「我的」中登录云端账号')),
        );
        return;
      }
      try {
        final pack = await appState.syncDailyPractice();
        if (!context.mounted) return;
        AppHaptics.success();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              '已下载 ${pack.date} 练习 ${pack.items.length} 句，开始今日训练吧！',
            ),
          ),
        );
      } catch (error) {
        if (!context.mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('同步今日数据失败：$error')),
        );
      }
    }

    final child = Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (isBusy)
          const SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(strokeWidth: 2),
          )
        else
          const Icon(Icons.cloud_download_outlined, size: 18),
        const SizedBox(width: 8),
        Text(label),
      ],
    );

    return SizedBox(
      width: double.infinity,
      child: filled
          ? FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: AppTheme.brandIndigo,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              onPressed: isBusy ? null : handle,
              child: child,
            )
          : OutlinedButton(
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
              onPressed: isBusy ? null : handle,
              child: child,
            ),
    );
  }
}

class _DailyPracticeRow extends StatelessWidget {
  const _DailyPracticeRow({
    required this.index,
    required this.item,
    required this.onPractice,
  });

  final int index;
  final DailyPracticeItem item;
  final VoidCallback onPractice;

  @override
  Widget build(BuildContext context) {
    final diffColor = AppTheme.difficultyColor(item.difficulty);
    final score = item.bestScore;
    final scoreColor = AppTheme.scoreColor(score);

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: onPractice,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: item.completed
                ? AppTheme.emerald.withValues(alpha: 0.08)
                : Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: item.completed
                  ? AppTheme.emerald.withValues(alpha: 0.5)
                  : AppTheme.border(context),
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 26,
                height: 26,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: item.completed
                      ? AppTheme.emerald
                      : diffColor.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: item.completed
                    ? const Icon(Icons.check, size: 16, color: Colors.white)
                    : Text(
                        '$index',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: diffColor,
                        ),
                      ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.text,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        height: 1.35,
                        color: AppTheme.ink(context),
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${item.difficulty} · ${item.category}'
                      '${item.attemptsToday > 0 ? ' · 今日已练 ${item.attemptsToday} 次' : ''}',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppTheme.muted(context),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              if (score > 0)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: scoreColor.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    score.toStringAsFixed(0),
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: scoreColor,
                    ),
                  ),
                )
              else
                const Icon(Icons.play_arrow_rounded,
                    size: 20, color: AppTheme.brandBlue),
            ],
          ),
        ),
      ),
    );
  }
}
