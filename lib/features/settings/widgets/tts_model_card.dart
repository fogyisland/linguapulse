import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/models/tts_model_info.dart';
import '../../../core/services/app_state.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/format_bytes.dart';

/// Card in the "我的" tab that manages the downloadable offline TTS model:
/// shows readiness, streams download progress, and supports delete/retry.
class TtsModelCard extends StatelessWidget {
  const TtsModelCard({super.key});

  Future<void> _download(BuildContext context, AppState appState) async {
    final messenger = ScaffoldMessenger.of(context);
    await appState.downloadTtsModel();
    final loaded = appState.localTts.isReady;
    final filesReady = appState.ttsModels.isReady;
    final message = loaded
        ? '离线朗读模型已就绪，断网也能用真声朗读句子'
        : filesReady
            ? '模型文件已下载，但本地朗读引擎加载失败：${appState.localTts.lastError ?? '未知错误'}'
            : '模型下载未完成：${appState.ttsModels.error ?? '请稍后重试'}';
    messenger.showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _delete(BuildContext context, AppState appState) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('删除离线朗读模型？'),
        content: const Text(
          '删除后离线朗读回退到系统语音，需要重新下载约 174 MB 的模型文件；云端朗读与学习记录不受影响。',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('取消'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('删除'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    await appState.deleteTtsModel();
    messenger.showSnackBar(const SnackBar(content: Text('离线朗读模型已删除')));
  }

  String _statusText(AppState appState) {
    final manager = appState.ttsModels;
    if (manager.status == TtsModelStatus.downloading) {
      return '正在下载模型文件，请保持网络畅通…';
    }
    if (appState.localTts.isReady) {
      final size = formatFileSize(
        manager.localModel?.totalBytes ?? manager.totalBytes,
      );
      return '已就绪 · 断网也能用真声朗读（$size）';
    }
    if (manager.isReady) {
      return '模型文件已下载，但本地朗读引擎加载失败：${appState.localTts.lastError ?? '未知错误'}';
    }
    if (manager.status == TtsModelStatus.error) {
      return manager.error ?? '模型下载失败，请重试';
    }
    return '未下载 · 约 ${formatFileSize(manager.model?.totalBytes ?? 0)}；下载后断网也能真声朗读';
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final manager = appState.ttsModels;
    final isDownloading = manager.status == TtsModelStatus.downloading;
    final isReady = appState.localTts.isReady;
    final hasError = manager.status == TtsModelStatus.error;
    final theme = Theme.of(context);

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  isReady
                      ? Icons.record_voice_over
                      : Icons.record_voice_over_outlined,
                  color: isReady
                      ? Colors.green
                      : (hasError ? AppTheme.coral : AppTheme.brandBlue),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '离线朗读模型',
                        style: theme.textTheme.titleSmall
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Kokoro int8 multi-lang v1.1 英文 · sherpa-onnx · Apache-2.0 许可',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppTheme.muted(context),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _statusText(appState),
                        style: TextStyle(
                          fontSize: 12,
                          height: 1.35,
                          color: hasError ? AppTheme.coral : AppTheme.ink(context),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (isDownloading) ...[
              LinearProgressIndicator(
                value: manager.progress > 0 ? manager.progress : null,
              ),
              const SizedBox(height: 6),
              Text(
                '${(manager.progress * 100).clamp(0, 100).toStringAsFixed(0)}% · ${formatFileSize(manager.receivedBytes)} / ${formatFileSize(manager.totalBytes)}',
                style: TextStyle(fontSize: 12, color: AppTheme.muted(context)),
              ),
            ] else
              Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: () => _download(context, appState),
                      icon: Icon(hasError ? Icons.refresh : Icons.download),
                      label: Text(
                        isReady || manager.isReady
                            ? '重新下载 / 校验模型'
                            : (hasError ? '重试下载' : '下载离线模型'),
                      ),
                    ),
                  ),
                  if (isReady || manager.isReady) ...[
                    const SizedBox(width: 8),
                    OutlinedButton.icon(
                      onPressed: () => _delete(context, appState),
                      icon: const Icon(Icons.delete_outline),
                      label: const Text('删除模型'),
                    ),
                  ],
                ],
              ),
          ],
        ),
      ),
    );
  }
}
