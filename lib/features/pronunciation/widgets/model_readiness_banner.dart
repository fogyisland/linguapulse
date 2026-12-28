import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../../core/models/asr_model_info.dart';
import '../../../core/services/app_state.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/format_bytes.dart';

/// Banner on the speaking screen that nudges users to download the offline
/// ASR model (with live progress) whenever the local engine is not ready.
class ModelReadinessBanner extends StatelessWidget {
  const ModelReadinessBanner({super.key});

  Future<void> _download(BuildContext context, AppState appState) async {
    final messenger = ScaffoldMessenger.of(context);
    await appState.downloadAsrModel();
    if (appState.edgeEngine.isReady) return;
    if (appState.asrModels.isReady) {
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            '模型已下载但离线引擎加载失败：${appState.edgeEngine.lastError ?? '未知错误'}',
          ),
        ),
      );
    } else {
      messenger.showSnackBar(
        SnackBar(
          content: Text('模型下载失败：${appState.asrModels.error ?? '请稍后重试'}'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    if (appState.edgeEngine.isReady) return const SizedBox.shrink();
    final manager = appState.asrModels;
    final isDownloading = manager.status == AsrModelStatus.downloading;
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      decoration: BoxDecoration(
        color: AppTheme.brandBlue.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppTheme.brandBlue.withValues(alpha: 0.25)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(
                Icons.download_for_offline_outlined,
                size: 18,
                color: AppTheme.brandBlue,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  isDownloading
                      ? '正在下载离线识别模型…'
                      : '离线识别模型未就绪：请先下载离线模型，或切换云端模型评测',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: AppTheme.ink(context),
                  ),
                ),
              ),
              if (!isDownloading)
                TextButton(
                  onPressed: () => _download(context, appState),
                  child: const Text('下载离线模型'),
                ),
            ],
          ),
          if (isDownloading) ...[
            const SizedBox(height: 6),
            LinearProgressIndicator(
              value: manager.progress > 0 ? manager.progress : null,
            ),
            const SizedBox(height: 4),
            Text(
              '${(manager.progress * 100).clamp(0, 100).toStringAsFixed(0)}% · ${formatFileSize(manager.receivedBytes)} / ${formatFileSize(manager.totalBytes)}',
              style: TextStyle(fontSize: 11, color: AppTheme.muted(context)),
            ),
          ] else if (manager.status == AsrModelStatus.error &&
              manager.error != null) ...[
            const SizedBox(height: 4),
            Text(
              manager.error!,
              style: const TextStyle(
                fontSize: 11,
                color: AppTheme.coral,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ],
      ),
    );
  }
}