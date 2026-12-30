import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../../core/models/cloud_provider_config.dart';
import '../../core/models/cloud_sync_models.dart';
import '../../core/services/app_state.dart';
import '../../core/services/speech_audio_service.dart';
import '../../core/theme/theme_controller.dart';
import '../about/about_screen.dart';
import 'widgets/asr_model_card.dart';
import 'widgets/cloud_account_section.dart';
import 'widgets/tts_model_card.dart';

/// "我的" tab.
///
/// Logged out it only shows the unauthenticated account state and login /
/// register form. Once signed in it also exposes the cloud-synced device
/// configuration (routing mode, speech providers and Edge-TTS endpoint).
class ApiSettingsScreen extends StatelessWidget {
  const ApiSettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final isLoggedIn = appState.cloudSyncConfig.isLoggedIn;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const AsrModelCard(),
        const SizedBox(height: 12),
        const CloudAccountSection(),
        const SizedBox(height: 12),
        const AppearanceCard(),
        if (isLoggedIn) ...[
          const SizedBox(height: 8),
          _SettingsConfigSections(
            key: ValueKey(appState.settingsRevision),
          ),
        ],
        const SizedBox(height: 12),
        const TtsModelCard(),
        const SizedBox(height: 12),
        const CloudEndpointCard(),
        const SizedBox(height: 12),
        const AboutEntryTile(),
      ],
    );
  }
}

/// Appearance switch for light ("白天") and dark ("黑夜") themes.
///
/// Mirrors the header [ThemeToggleButton] so the setting is also discoverable
/// from "我的" on every form factor.
class AppearanceCard extends StatelessWidget {
  const AppearanceCard({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<ThemeController>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Card(
      child: SwitchListTile(
        key: const ValueKey('appearance-dark-switch'),
        secondary: Icon(
          isDark ? Icons.dark_mode_outlined : Icons.light_mode_outlined,
        ),
        title: const Text('深色模式'),
        subtitle: Text(isDark ? '当前为黑夜主题' : '当前为白天主题'),
        value: isDark,
        onChanged: (value) {
          controller.setThemeMode(value ? ThemeMode.dark : ThemeMode.light);
        },
      ),
    );
  }
}

/// Entry to the "关于项目" page (project construction, author, donation).
class AboutEntryTile extends StatelessWidget {
  const AboutEntryTile({super.key});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
        leading: const Icon(Icons.info_outline),
        title: const Text('关于项目'),
        subtitle: const Text('项目构造方式 · 作者与联系方式 · 支持项目'),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => const AboutScreen()),
        ),
      ),
    );
  }
}

/// Lets the user point the app at a self-hosted cloud endpoint.
///
/// The production domain (`english.docsop.com`) is the default; deployments
/// that run their own server — or a local one reached through
/// `adb reverse tcp:8787 tcp:8787` — can override it here. Without a
/// resolvable endpoint every cloud call (login, sync, TTS proxy, offline
/// model download) fails with a host lookup error.
class CloudEndpointCard extends StatefulWidget {
  const CloudEndpointCard({super.key});

  @override
  State<CloudEndpointCard> createState() => _CloudEndpointCardState();
}

class _CloudEndpointCardState extends State<CloudEndpointCard> {
  late final TextEditingController _controller =
      TextEditingController(text: context.read<AppState>().cloudBaseUrl);
  bool _saving = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _save(AppState appState) async {
    setState(() => _saving = true);
    final error = await appState.setCloudBaseUrl(_controller.text);
    if (!mounted) return;
    setState(() => _saving = false);
    if (error != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error)));
      return;
    }
    _controller.text = appState.cloudBaseUrl;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('云端地址已更新为 ${appState.cloudBaseUrl}')),
    );
  }

  Future<void> _restoreDefault(AppState appState) async {
    setState(() => _saving = true);
    await appState.setCloudBaseUrl('');
    if (!mounted) return;
    setState(() {
      _saving = false;
      _controller.text = appState.cloudBaseUrl;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('已恢复默认云端地址 ${appState.cloudBaseUrl}')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '云端地址',
              style:
                  theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 4),
            Text(
              '默认使用官方云端 ${CloudSyncConfig.defaultBaseUrl}。自建部署可改成自己的服务器地址；本机调试可用 adb reverse 把 127.0.0.1:8787 转发到电脑上的服务。',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _controller,
              keyboardType: TextInputType.url,
              autocorrect: false,
              decoration: const InputDecoration(
                labelText: '云端服务地址',
                hintText: CloudSyncConfig.defaultBaseUrl,
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: FilledButton.icon(
                    onPressed: _saving ? null : () => _save(appState),
                    icon: const Icon(Icons.save),
                    label: const Text('保存地址'),
                  ),
                ),
                const SizedBox(width: 10),
                OutlinedButton.icon(
                  onPressed: _saving ? null : () => _restoreDefault(appState),
                  icon: const Icon(Icons.restart_alt),
                  label: const Text('恢复默认'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Cloud-synced device configuration form: hybrid routing mode, cloud speech
/// provider credentials and Edge-TTS HTTP endpoint.
class _SettingsConfigSections extends StatefulWidget {
  const _SettingsConfigSections({super.key});

  @override
  State<_SettingsConfigSections> createState() =>
      _SettingsConfigSectionsState();
}

class _SettingsConfigSectionsState extends State<_SettingsConfigSections> {
  late CloudProviderType _editingProvider;
  final _apiKeyController = TextEditingController();
  final _secondaryKeyController = TextEditingController();
  final _endpointController = TextEditingController();
  final _regionController = TextEditingController();
  final _modelController = TextEditingController();
  final _edgeTtsEndpointController = TextEditingController();
  final _edgeTtsKeyController = TextEditingController();

  bool _enabled = true;
  String _accentTarget = 'en-US';
  bool _testing = false;
  String? _statusMessage;

  bool _edgeTtsEnabled = false;
  String _edgeTtsVoice = 'en-US-AriaNeural';
  bool _testingEdgeTts = false;
  bool _demoVoicePlaying = false;
  String? _edgeTtsStatus;

  @override
  void initState() {
    super.initState();
    final appState = context.read<AppState>();
    _editingProvider = appState.activeProvider;
    _loadFieldsFromConfig(appState.activeConfig);
    _loadEdgeTtsFields(appState.edgeTtsConfig);
  }

  void _loadEdgeTtsFields(EdgeTtsConfig cfg) {
    _edgeTtsEnabled = cfg.enabled;
    _edgeTtsEndpointController.text = cfg.endpoint;
    _edgeTtsKeyController.text = cfg.apiKey;
    _edgeTtsVoice = cfg.voice;
  }

  void _loadFieldsFromConfig(CloudProviderConfig cfg) {
    _enabled = cfg.enabled;
    _apiKeyController.text = cfg.apiKey;
    _secondaryKeyController.text = cfg.secondaryKey;
    _endpointController.text = cfg.endpoint;
    _regionController.text = cfg.region;
    _modelController.text = cfg.modelName;
    _accentTarget = cfg.accentTarget;
  }

  @override
  void dispose() {
    _apiKeyController.dispose();
    _secondaryKeyController.dispose();
    _endpointController.dispose();
    _regionController.dispose();
    _modelController.dispose();
    _edgeTtsEndpointController.dispose();
    _edgeTtsKeyController.dispose();
    super.dispose();
  }

  CloudProviderConfig _buildConfigFromFields() {
    return CloudProviderConfig(
      type: _editingProvider,
      enabled: _enabled,
      apiKey: _apiKeyController.text.trim(),
      secondaryKey: _secondaryKeyController.text.trim(),
      endpoint: _endpointController.text.trim(),
      region: _regionController.text.trim(),
      modelName: _modelController.text.trim(),
      accentTarget: _accentTarget,
    );
  }

  Future<void> _saveConfig(AppState appState) async {
    final cfg = _buildConfigFromFields();
    await appState.updateProviderConfig(cfg);
    await appState.setActiveProvider(_editingProvider);
    if (!mounted) return;
    setState(() =>
        _statusMessage = '已加密保存 ${_editingProvider.displayName} 配置并设为当前主平台（已同步到云端）');
  }

  Future<void> _testConnection(AppState appState) async {
    setState(() {
      _testing = true;
      _statusMessage = null;
    });
    final cfg = _buildConfigFromFields();
    await appState.updateProviderConfig(cfg);
    try {
      final ok = await appState.testProviderConnection(_editingProvider);
      if (!mounted) return;
      setState(() {
        _testing = false;
        _statusMessage =
            ok ? '连接测试成功！接口可用。' : '连接未通过，请检查 Key / Endpoint / Region 配置。';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _testing = false;
        _statusMessage = '连接测试异常: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<AppState>();
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 8, 4, 10),
          child: Text(
            '端云接口配置（登录后自动同步）',
            style: theme.textTheme.titleMedium
                ?.copyWith(fontWeight: FontWeight.bold),
          ),
        ),
        // Hybrid routing mode selector
        Text(
          '端云协同路由策略',
          style: theme.textTheme.titleMedium
              ?.copyWith(fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        RadioGroup<HybridRoutingMode>(
          groupValue: appState.routingMode,
          onChanged: (val) {
            if (val != null) appState.setRoutingMode(val);
          },
          child: Column(
            children: HybridRoutingMode.values
                .map(
                  (mode) => RadioListTile<HybridRoutingMode>(
                    value: mode,
                    title: Text(mode.displayName),
                  ),
                )
                .toList(),
          ),
        ),
        const Divider(height: 28),

        // Cloud provider switcher
        Text(
          '云端语音 / AI 接口配置',
          style: theme.textTheme.titleMedium
              ?.copyWith(fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<CloudProviderType>(
          initialValue: _editingProvider,
          isExpanded: true,
          decoration: const InputDecoration(
            labelText: '选择要配置的云端平台',
            border: OutlineInputBorder(),
          ),
          items: CloudProviderType.values
              .map(
                (t) => DropdownMenuItem(
                  value: t,
                  child: Text(t.displayName, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (val) {
            if (val == null) return;
            setState(() {
              _editingProvider = val;
              _statusMessage = null;
              final existing = appState.allConfigs[val] ??
                  CloudProviderConfig.defaultFor(val);
              _loadFieldsFromConfig(existing);
            });
          },
        ),
        const SizedBox(height: 12),

        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('启用此云端平台'),
          value: _enabled,
          onChanged: (v) => setState(() => _enabled = v),
        ),

        if (_editingProvider == CloudProviderType.linguapulseCloud) ...[
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: theme.colorScheme.primary.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              '服务端托管：无需填写任何第三方 API Key。免费用户由服务器本地评分；Pro 用户由服务器自动路由至云端 AI Speech，未配置云端时自动回归本地评分。',
              style: TextStyle(
                fontSize: 12,
                height: 1.4,
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
        ] else ...[
          TextField(
            controller: _apiKeyController,
            obscureText: true,
            decoration: InputDecoration(
              labelText: _editingProvider == CloudProviderType.speechSuper
                  ? 'AppKey'
                  : 'API Key / Token',
              border: const OutlineInputBorder(),
            ),
          ),
        ],
        const SizedBox(height: 12),

        if (_editingProvider == CloudProviderType.speechSuper) ...[
          TextField(
            controller: _secondaryKeyController,
            obscureText: true,
            decoration: const InputDecoration(
              labelText: 'SecretKey',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
        ],

        TextField(
          controller: _endpointController,
          decoration: InputDecoration(
            labelText: _editingProvider == CloudProviderType.linguapulseCloud
                ? '评测接口地址 (POST /api/assess/speech)'
                : 'Endpoint URL',
            border: const OutlineInputBorder(),
          ),
        ),
        const SizedBox(height: 12),

        if (_editingProvider == CloudProviderType.azureSpeech) ...[
          TextField(
            controller: _regionController,
            decoration: const InputDecoration(
              labelText: 'Azure Region (如 eastus / japaneast)',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
        ],

        if (_editingProvider == CloudProviderType.customOpenAi) ...[
          TextField(
            controller: _modelController,
            decoration: const InputDecoration(
              labelText: 'Model Name (如 gpt-4o-mini / deepseek-chat)',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
        ],

        DropdownButtonFormField<String>(
          key: ValueKey('accent_$_editingProvider'),
          initialValue: _accentTarget,
          decoration: const InputDecoration(
            labelText: '目标口音标准',
            border: OutlineInputBorder(),
          ),
          items: const [
            DropdownMenuItem(value: 'en-US', child: Text('美式英语 (en-US)')),
            DropdownMenuItem(value: 'en-GB', child: Text('英式英语 (en-GB)')),
            DropdownMenuItem(value: 'en-AU', child: Text('澳式英语 (en-AU)')),
          ],
          onChanged: (v) {
            if (v != null) setState(() => _accentTarget = v);
          },
        ),
        const SizedBox(height: 16),

        Row(
          children: [
            Expanded(
              child: FilledButton.icon(
                onPressed: () => _saveConfig(appState),
                icon: const Icon(Icons.save),
                label: const Text('保存并设为主平台'),
              ),
            ),
            const SizedBox(width: 10),
            OutlinedButton.icon(
              onPressed: _testing ? null : () => _testConnection(appState),
              icon: const Icon(Icons.network_check),
              label: Text(_testing ? '测试中...' : '测试连接'),
            ),
          ],
        ),

        if (_statusMessage != null) ...[
          const SizedBox(height: 12),
          Text(
            _statusMessage!,
            style: TextStyle(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],

        const Divider(height: 36),

        // Edge TTS Configuration
        Text(
          'Edge TTS 云端语音合成配置',
          style: theme.textTheme.titleMedium
              ?.copyWith(fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 4),
        Text(
          '默认通过 LinguaPulse 云端 Edge-TTS 代理（https://english.docsop.com/v1/audio/speech）合成语音，登录后自动使用账号令牌鉴权；也可改为自建兼容 /v1/audio/speech 的服务。未启用或不可用时将自动降级为系统离线朗读。',
          style: theme.textTheme.bodySmall?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: 8),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('启用 Edge TTS 云端朗读'),
          subtitle: const Text('开启后，精听听写、示范朗读与绘本朗读将优先调用云端 Edge-TTS 代理'),
          value: _edgeTtsEnabled,
          onChanged: (v) => setState(() => _edgeTtsEnabled = v),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _edgeTtsEndpointController,
          decoration: const InputDecoration(
            labelText: 'Edge TTS 代理地址 (Endpoint)',
            hintText: EdgeTtsConfig.defaultProxyEndpoint,
            border: OutlineInputBorder(),
          ),
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: _edgeTtsVoice,
          isExpanded: true,
          decoration: const InputDecoration(
            labelText: 'Edge 神经网络音色 (Voice)',
            border: OutlineInputBorder(),
          ),
          items: const [
            DropdownMenuItem(
              value: 'en-US-AriaNeural',
              child: Text('en-US-AriaNeural (美式女声 · 自然推荐)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-US-JennyNeural',
              child: Text('en-US-JennyNeural (美式女声 · 清晰)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-US-GuyNeural',
              child: Text('en-US-GuyNeural (美式男声)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-GB-SoniaNeural',
              child: Text('en-GB-SoniaNeural (英式女声)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-GB-RyanNeural',
              child: Text('en-GB-RyanNeural (英式男声)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-AU-NatashaNeural',
              child: Text('en-AU-NatashaNeural (澳式女声)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'zh-CN-XiaoxiaoNeural',
              child: Text('zh-CN-XiaoxiaoNeural (中文普通话 · 女声温暖推荐)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'zh-CN-XiaoyiNeural',
              child: Text('zh-CN-XiaoyiNeural (中文普通话 · 女声活泼)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'zh-CN-YunjianNeural',
              child: Text('zh-CN-YunjianNeural (中文普通话 · 男声激昂)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'zh-CN-YunxiNeural',
              child: Text('zh-CN-YunxiNeural (中文普通话 · 男声阳光)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'zh-CN-YunyangNeural',
              child: Text('zh-CN-YunyangNeural (中文普通话 · 男声新闻)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-US-AvaMultilingualNeural',
              child: Text('en-US-AvaMultilingualNeural (多语言女声 · 中英皆可)',
                  overflow: TextOverflow.ellipsis),
            ),
            DropdownMenuItem(
              value: 'en-US-AndrewMultilingualNeural',
              child: Text('en-US-AndrewMultilingualNeural (多语言男声 · 中英皆可)',
                  overflow: TextOverflow.ellipsis),
            ),
          ],
          onChanged: (v) {
            if (v != null) setState(() => _edgeTtsVoice = v);
          },
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _edgeTtsKeyController,
          obscureText: true,
          decoration: const InputDecoration(
            labelText: '代理访问密钥 API Key（可选；已登录时自动使用云端账号令牌）',
            border: OutlineInputBorder(),
          ),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: FilledButton.icon(
                onPressed: () async {
                  final cfg = EdgeTtsConfig(
                    enabled: _edgeTtsEnabled,
                    endpoint: EdgeTtsConfig.normalizeEndpoint(
                      _edgeTtsEndpointController.text.trim(),
                    ),
                    voice: _edgeTtsVoice,
                    apiKey: _edgeTtsKeyController.text.trim(),
                  );
                  await appState.updateEdgeTtsConfig(cfg);
                  if (!mounted) return;
                  setState(() {
                    _edgeTtsEndpointController.text = cfg.endpoint;
                    _edgeTtsStatus = '已保存 Edge TTS 配置（已同步到云端）';
                  });
                },
                icon: const Icon(Icons.save),
                label: const Text('保存 Edge 端口配置'),
              ),
            ),
            const SizedBox(width: 10),
            OutlinedButton.icon(
              onPressed: _testingEdgeTts
                  ? null
                  : () async {
                      setState(() {
                        _testingEdgeTts = true;
                        _edgeTtsStatus = null;
                      });
                      final cfg = EdgeTtsConfig(
                        enabled: _edgeTtsEnabled,
                        endpoint: EdgeTtsConfig.normalizeEndpoint(
                          _edgeTtsEndpointController.text.trim(),
                        ),
                        voice: _edgeTtsVoice,
                        apiKey: _edgeTtsKeyController.text.trim(),
                      );
                      await appState.updateEdgeTtsConfig(cfg);
                      final audio = SpeechAudioService();
                      final res = await audio.testEdgePort(
                        cfg,
                        authToken: appState.cloudSyncConfig.token,
                      );
                      await audio.dispose();
                      if (!mounted) return;
                      setState(() {
                        _testingEdgeTts = false;
                        _edgeTtsEndpointController.text = cfg.endpoint;
                        _edgeTtsStatus = res.message;
                      });
                    },
              icon: const Icon(Icons.graphic_eq),
              label: Text(_testingEdgeTts ? '测试中...' : '测试 Edge 代理'),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _demoVoicePlaying
                    ? null
                    : () async {
                        setState(() {
                          _demoVoicePlaying = true;
                          _edgeTtsStatus = null;
                        });
                        // Demo preview: audition the selected voice with a
                        // locale-matched sentence. enabled:true so the demo
                        // works right here even before the global switch is
                        // on; signed-in users authorize via account token.
                        final cfg = EdgeTtsConfig(
                          enabled: true,
                          endpoint: EdgeTtsConfig.normalizeEndpoint(
                            _edgeTtsEndpointController.text.trim(),
                          ),
                          voice: _edgeTtsVoice,
                          apiKey: _edgeTtsKeyController.text.trim(),
                        );
                        await appState.updateEdgeTtsConfig(cfg);
                        final audio = SpeechAudioService();
                        final sample = _edgeTtsVoice.startsWith('zh-')
                            ? '你好，我是中文朗读音色，负责朗读释义、翻译与中文提示。'
                            : 'Hello! I am your LinguaPulse reading voice for lessons and dialogues.';
                        String message;
                        try {
                          await audio.speakText(
                            text: sample,
                            edgeTtsConfig: cfg,
                            authToken: appState.cloudSyncConfig.token,
                          );
                          message = '试听完成：$_edgeTtsVoice';
                        } catch (e) {
                          message = '试听播放失败: $e';
                        } finally {
                          await audio.dispose();
                        }
                        if (!mounted) return;
                        setState(() {
                          _demoVoicePlaying = false;
                          _edgeTtsStatus = message;
                        });
                      },
                icon: const Icon(Icons.play_arrow),
                label: Text(_demoVoicePlaying ? '播放中...' : '试听音色'),
              ),
            ),
          ],
        ),
        if (_edgeTtsStatus != null) ...[
          const SizedBox(height: 10),
          Text(
            _edgeTtsStatus!,
            style: TextStyle(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
        const SizedBox(height: 24),
      ],
    );
  }
}
