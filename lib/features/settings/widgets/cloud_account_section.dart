import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../../../core/models/cloud_sync_models.dart';
import '../../../core/services/app_state.dart';
import '../../../core/theme/app_theme.dart';
import 'register_account_dialog.dart';

/// Small label/value pair used by the account summary card.
class _SyncStat extends StatelessWidget {
  const _SyncStat({required this.label, required this.value});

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
            fontSize: 15,
            fontWeight: FontWeight.w800,
            color: AppTheme.ink(context),
          ),
        ),
        Text(
          label,
          style: TextStyle(fontSize: 11, color: AppTheme.muted(context)),
        ),
      ],
    );
  }
}

/// "我的" account panel.
///
/// Logged out it shows the unauthenticated app state (default avatar, 未登录
/// banner and the login / register form). Once signed in it shows the account
/// summary, cloud sync controls and logout, while the cloud-synced device
/// configuration becomes available on the same tab.
class CloudAccountSection extends StatefulWidget {
  const CloudAccountSection({super.key});

  @override
  State<CloudAccountSection> createState() => _CloudAccountSectionState();
}

class _CloudAccountSectionState extends State<CloudAccountSection> {
  final TextEditingController _userController = TextEditingController();
  final TextEditingController _passController = TextEditingController();

  bool _busy = false;
  bool _statusIsError = false;
  String? _status;

  @override
  void dispose() {
    _userController.dispose();
    _passController.dispose();
    super.dispose();
  }

  Future<void> _run(Future<String> Function(AppState appState) action) async {
    setState(() {
      _busy = true;
      _status = null;
      _statusIsError = false;
    });
    try {
      final message = await action(context.read<AppState>());
      if (!mounted) return;
      setState(() {
        _busy = false;
        _status = message;
        _statusIsError = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _status = '操作失败: $error';
        _statusIsError = true;
      });
    }
  }

  Future<void> _login() {
    return _run((state) async {
      await state.loginCloudAccount(
        username: _userController.text.trim(),
        password: _passController.text,
      );
      _passController.clear();
      return '登录成功！已同步云端配置与学习数据 · 当前水平 '
          '${state.cloudLevel?.cefrLevel ?? 'A2'}';
    });
  }

  /// Opens the dedicated register dialog. Registration never reuses the
  /// login-form values silently: the dialog collects and validates every
  /// mandatory field (username, password, confirmation and the email address
  /// when the server rules require it) before creating the account.
  Future<void> _register() async {
    final message = await showDialog<String>(
      context: context,
      barrierDismissible: false,
      builder: (_) => const RegisterAccountDialog(),
    );
    if (!mounted || message == null) return;
    setState(() {
      _status = message;
      _statusIsError = false;
    });
  }

  static String _formatSyncTime(DateTime time) {
    final h = time.hour.toString().padLeft(2, '0');
    final m = time.minute.toString().padLeft(2, '0');
    final s = time.second.toString().padLeft(2, '0');
    return '${time.month}/${time.day} $h:$m:$s';
  }

  static String _initial(String name) {
    final clean = name.trim();
    if (clean.isEmpty) return 'L';
    return clean.substring(0, 1).toUpperCase();
  }

  Widget _buildStatusText(ThemeData theme) {
    if (_status == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Text(
        _status!,
        style: TextStyle(
          color: _statusIsError
              ? theme.colorScheme.error
              : theme.colorScheme.primary,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  Widget _buildLoggedOut(BuildContext context, ThemeData theme) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    color: AppTheme.muted(context).withValues(alpha: 0.14),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.person_outline,
                    size: 32,
                    color: AppTheme.muted(context),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '未登录',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          color: AppTheme.ink(context),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '当前为未登录状态，登录后自动同步学习进度与端云配置',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  '登录 LinguaPulse 云端账号',
                  style: theme.textTheme.titleMedium
                      ?.copyWith(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 6),
                Text(
                  '使用云端账号登录，课程、训练记录、CEFR 水平与接口配置会自动同步到本设备。没有账号？点下方按钮注册。',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _userController,
                  textInputAction: TextInputAction.next,
                  autofillHints: const [AutofillHints.username],
                  decoration: const InputDecoration(
                    labelText: '用户名',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _passController,
                  obscureText: true,
                  textInputAction: TextInputAction.done,
                  autofillHints: const [AutofillHints.password],
                  onSubmitted: (_) {
                    if (!_busy) _login();
                  },
                  decoration: const InputDecoration(
                    labelText: '密码（至少 8 位）',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 14),
                FilledButton.icon(
                  onPressed: _busy ? null : _login,
                  icon: const Icon(Icons.login),
                  label: const Text('登录账号'),
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  onPressed: _busy ? null : _register,
                  icon: const Icon(Icons.person_add_outlined),
                  label: const Text('注册新账号'),
                ),
                if (_busy)
                  const Padding(
                    padding: EdgeInsets.only(top: 12),
                    child: Center(
                      child: SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ),
                  ),
                _buildStatusText(theme),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildLoggedIn(
    BuildContext context,
    ThemeData theme,
    AppState appState,
    CloudSyncConfig config,
  ) {
    final level = appState.cloudLevel;
    final progress = appState.progress;
    final lastSync = appState.lastCloudSyncAt;
    final error = appState.lastCloudSyncError;
    final statusText = appState.isSyncing
        ? '正在同步…'
        : error != null
            ? '上次同步失败：$error'
            : lastSync == null
                ? '尚未同步'
                : '上次同步 ${_formatSyncTime(lastSync)}';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 52,
                      height: 52,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [AppTheme.brandBlue, AppTheme.brandIndigo],
                        ),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Text(
                        _initial(config.username),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            config.username,
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: AppTheme.ink(context),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '已登录 · CEFR ${level?.cefrLevel ?? 'A2'} · 置信度 '
                            '${((level?.confidence ?? 0) * 100).toStringAsFixed(0)}%',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () => appState.logoutCloudAccount(),
                      child: const Text('退出登录'),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 14,
                  runSpacing: 6,
                  children: [
                    _SyncStat(label: '累计 XP', value: '${progress.totalXp}'),
                    _SyncStat(
                      label: '今日 XP',
                      value: '${progress.todayXp}/${progress.dailyGoalXp}',
                    ),
                    _SyncStat(label: '连续打卡', value: '${progress.streakDays} 天'),
                    _SyncStat(
                      label: '已掌握',
                      value: '${progress.completedSentenceIds.length} 句',
                    ),
                    _SyncStat(label: '待上传', value: '${appState.pendingSyncCount} 条'),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        statusText,
                        style: TextStyle(
                          fontSize: 12,
                          color: error != null
                              ? theme.colorScheme.error
                              : theme.colorScheme.onSurfaceVariant,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (appState.isSyncing)
                      const SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: _busy || appState.isSyncing
                            ? null
                            : () => _run((state) async {
                                  final res = await state.syncWithCloud();
                                  return '同步完成！上传 ${res?.accepted ?? 0} 条，'
                                      '当前水平 ${res?.level?.cefrLevel ?? '-'} '
                                      '(${res?.level?.calibratedScore ?? 0}分)';
                                }),
                        icon: const Icon(Icons.cloud_sync_outlined),
                        label: const Text('立即全量同步'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    OutlinedButton.icon(
                      onPressed: _busy
                          ? null
                          : () => _run((state) async {
                                final lvl = await state.refreshCloudLevel();
                                return '已刷新云端水平: ${lvl?.cefrLevel ?? '-'} '
                                    '(综合 ${lvl?.calibratedScore ?? 0}分)';
                              }),
                      icon: const Icon(Icons.download),
                      label: const Text('刷新水平'),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  '端云路由、接口与 Edge TTS 配置已开启云端同步：登录后自动下发到本机，修改后自动回传云端。',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
                _buildStatusText(theme),
              ],
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final theme = Theme.of(context);
    final config = appState.cloudSyncConfig;
    return config.isLoggedIn
        ? _buildLoggedIn(context, theme, appState, config)
        : _buildLoggedOut(context, theme);
  }
}
