part of '../home_screen.dart';

class _CloudLevelCard extends StatelessWidget {
  const _CloudLevelCard({required this.appState});

  final AppState appState;

  @override
  Widget build(BuildContext context) {
    final level = appState.cloudLevel;
    final config = appState.cloudSyncConfig;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _CardHeader(
              icon: Icons.verified_user_rounded,
              color: AppTheme.brandIndigo,
              title: '云端 CEFR 水平评估',
              subtitle: config.username.isEmpty
                  ? '云端为唯一数据源'
                  : '账号 ${config.username} · 云端为唯一数据源',
              trailing: _SoftPill(
                label: 'CEFR ${level?.cefrLevel ?? 'A2'}',
                color: AppTheme.brandIndigo,
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.cloud_done_outlined,
                    size: 14, color: AppTheme.emerald),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '已掌握 ${appState.progress.completedSentenceIds.length} 句 · '
                    '${appState.isCloudCurriculumLoaded ? '课程库已从云端拉取' : '课程库待同步'}',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.muted(context),
                    ),
                  ),
                ),
                if (appState.isSyncing)
                  const SizedBox(
                    width: 13,
                    height: 13,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                else if (appState.lastCloudSyncAt != null)
                  Text(
                    '同步于 ${_formatSyncTime(appState.lastCloudSyncAt!)}',
                    style: TextStyle(
                      fontSize: 11,
                      color: AppTheme.muted(context),
                    ),
                  ),
              ],
            ),
            if (level != null) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  ScoreRing(
                    score: level.calibratedScore,
                    size: 76,
                    strokeWidth: 7,
                    subLabel: '校准分',
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _MetricLine(
                            label: '听力输入', value: level.listeningScore),
                        const SizedBox(height: 6),
                        _MetricLine(
                            label: '口语输出', value: level.speakingScore),
                        const SizedBox(height: 6),
                        _MetricLine(
                          label: '置信度',
                          value: level.confidence * 100,
                          suffix: '%',
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                level.recommendation,
                style: TextStyle(
                    fontSize: 12, color: AppTheme.muted(context), height: 1.4),
              ),
            ],
            const SizedBox(height: 10),
            Row(
              children: [
                Text(
                  '待上传记录: ${appState.pendingSyncCount} 条',
                  style:
                      TextStyle(fontSize: 12, color: AppTheme.muted(context)),
                ),
                const Spacer(),
                TextButton.icon(
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    minimumSize: const Size(0, 40),
                  ),
                  onPressed: () async {
                    try {
                      await appState.syncWithCloud();
                      if (!context.mounted) return;
                      AppHaptics.success();
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('已同步云端并更新 CEFR 水平评估！')),
                      );
                    } catch (e) {
                      if (!context.mounted) return;
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('云端同步失败: $e')),
                      );
                    }
                  },
                  icon: const Icon(Icons.cloud_sync_outlined, size: 17),
                  label: const Text('同步并提取水平'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _MetricLine extends StatelessWidget {
  const _MetricLine(
      {required this.label, required this.value, this.suffix = ''});

  final String label;
  final double value;
  final String suffix;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        SizedBox(
          width: 64,
          child: Text(label,
              style: TextStyle(fontSize: 12, color: AppTheme.muted(context))),
        ),
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: (value / 100).clamp(0.0, 1.0),
              minHeight: 7,
              backgroundColor: AppTheme.border(context),
              color: AppTheme.scoreColor(value),
            ),
          ),
        ),
        const SizedBox(width: 8),
        SizedBox(
          width: 44,
          child: Text(
            '${value.toStringAsFixed(1)}$suffix',
            textAlign: TextAlign.end,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: AppTheme.ink(context),
            ),
          ),
        ),
      ],
    );
  }
}
