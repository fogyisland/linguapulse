import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/services/app_state.dart';
import '../../core/services/edge_voice_catalog.dart';
import '../../core/theme/app_theme.dart';

/// Friendly display names for the bundled curated voices; unknown voices
/// fall back to their raw ShortName.
const Map<String, String> _bundledVoiceLabels = <String, String>{
  'en-US-AriaNeural': 'en-US-AriaNeural (美式女声 · 自然推荐)',
  'en-US-JennyNeural': 'en-US-JennyNeural (美式女声 · 清晰)',
  'en-US-GuyNeural': 'en-US-GuyNeural (美式男声)',
  'en-GB-SoniaNeural': 'en-GB-SoniaNeural (英式女声)',
  'en-GB-RyanNeural': 'en-GB-RyanNeural (英式男声)',
  'en-AU-NatashaNeural': 'en-AU-NatashaNeural (澳式女声)',
  'zh-CN-XiaoxiaoNeural': 'zh-CN-XiaoxiaoNeural (中文普通话 · 女声温暖推荐)',
  'zh-CN-XiaoyiNeural': 'zh-CN-XiaoyiNeural (中文普通话 · 女声活泼)',
  'zh-CN-YunjianNeural': 'zh-CN-YunjianNeural (中文普通话 · 男声激昂)',
  'zh-CN-YunxiNeural': 'zh-CN-YunxiNeural (中文普通话 · 男声阳光)',
  'zh-CN-YunyangNeural': 'zh-CN-YunyangNeural (中文普通话 · 男声新闻)',
  'en-US-AvaMultilingualNeural': 'en-US-AvaMultilingualNeural (多语言女声 · 中英皆可)',
  'en-US-AndrewMultilingualNeural': 'en-US-AndrewMultilingualNeural (多语言男声 · 中英皆可)',
};

String edgeVoiceDisplayName(String shortName) =>
    _bundledVoiceLabels[shortName] ?? shortName;

/// Settings field showing the current voice; taps open the searchable
/// catalogue sheet backed by the cloud voice catalog.
class EdgeVoiceField extends StatefulWidget {
  const EdgeVoiceField({
    super.key,
    required this.voice,
    required this.onChanged,
  });

  final String voice;
  final ValueChanged<String> onChanged;

  @override
  State<EdgeVoiceField> createState() => _EdgeVoiceFieldState();
}

class _EdgeVoiceFieldState extends State<EdgeVoiceField> {
  Future<void> _openPicker() async {
    final selected = await showEdgeVoicePicker(context, current: widget.voice);
    if (selected != null && selected != widget.voice && mounted) {
      widget.onChanged(selected);
    }
  }

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: _openPicker,
      child: InputDecorator(
        decoration: const InputDecoration(
          labelText: 'Edge 神经网络音色 (Voice)',
          border: OutlineInputBorder(),
          suffixIcon: Icon(Icons.arrow_drop_down),
        ),
        child: Text(
          edgeVoiceDisplayName(widget.voice),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ),
    );
  }
}

/// Opens the full Edge TTS voice catalogue (315 voices when the server has
/// audited the Microsoft list, the bundled curated list otherwise).
Future<String?> showEdgeVoicePicker(
  BuildContext context, {
  required String current,
}) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    useSafeArea: true,
    builder: (_) => _EdgeVoicePickerSheet(current: current),
  );
}

class _EdgeVoicePickerSheet extends StatefulWidget {
  const _EdgeVoicePickerSheet({required this.current});

  final String current;

  @override
  State<_EdgeVoicePickerSheet> createState() => _EdgeVoicePickerSheetState();
}

class _EdgeVoicePickerSheetState extends State<_EdgeVoicePickerSheet> {
  late final EdgeVoiceCatalogService _catalogService = EdgeVoiceCatalogService();
  final TextEditingController _searchController = TextEditingController();

  List<EdgeVoiceCatalogEntry>? _voices;
  bool _fromCloud = false;
  String _query = '';

  @override
  void initState() {
    super.initState();
    _loadCatalog();
  }

  @override
  void dispose() {
    _catalogService.dispose();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadCatalog() async {
    final appState = context.read<AppState>();
    try {
      final voices = await _catalogService.load(
        baseUrl: appState.cloudSyncConfig.baseUrl,
        token: appState.cloudSyncConfig.token,
      );
      if (!mounted) return;
      setState(() {
        _voices = voices;
        _fromCloud = voices.length > kBundledEdgeVoices.length;
      });
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() {
        _voices = kBundledEdgeVoices;
        _fromCloud = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('云端音色目录不可用，已使用内置精选：$error')),
      );
    }
  }

  List<EdgeVoiceCatalogEntry> get _filteredVoices {
    final voices = _voices;
    if (voices == null) return const [];
    final query = _query.trim().toLowerCase();
    if (query.isEmpty) return voices;
    return voices
        .where((voice) =>
            voice.shortName.toLowerCase().contains(query) ||
            voice.locale.toLowerCase().contains(query))
        .toList(growable: false);
  }

  @override
  Widget build(BuildContext context) {
    final voices = _voices;
    return SizedBox(
      height: MediaQuery.sizeOf(context).height * 0.85,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              '选择 Edge 神经网络音色',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 4),
            Text(
              voices == null
                  ? '正在加载云端目录…'
                  : '共 ${voices.length} 个音色 · ${_fromCloud ? "云端完整目录" : "内置精选列表"}',
              style: TextStyle(
                fontSize: 12,
                color: AppTheme.muted(context),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _searchController,
              onChanged: (value) => setState(() => _query = value),
              decoration: const InputDecoration(
                isDense: true,
                prefixIcon: Icon(Icons.search, size: 20),
                hintText: '搜索音色名或语言区（如 zh-CN、en-GB）',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            Expanded(child: _buildVoiceList()),
          ],
        ),
      ),
    );
  }

  Widget _buildVoiceList() {
    final voices = _voices;
    if (voices == null) {
      return const Center(child: CircularProgressIndicator());
    }
    final filtered = _filteredVoices;
    if (filtered.isEmpty) {
      return const Center(child: Text('没有匹配的音色，换个关键词试试'));
    }
    // Group by locale while preserving the locale-then-name ordering.
    final groups = <String, List<EdgeVoiceCatalogEntry>>{};
    for (final voice in filtered) {
      groups.putIfAbsent(voice.locale, () => []).add(voice);
    }
    return ListView.builder(
      itemCount: groups.length,
      itemBuilder: (context, index) {
        final locale = groups.keys.elementAt(index);
        final group = groups[locale]!;
        return _VoiceLocaleGroup(
          locale: locale,
          voices: group,
          current: widget.current,
        );
      },
    );
  }
}

class _VoiceLocaleGroup extends StatelessWidget {
  const _VoiceLocaleGroup({
    required this.locale,
    required this.voices,
    required this.current,
  });

  final String locale;
  final List<EdgeVoiceCatalogEntry> voices;
  final String current;

  String get _localeLabel {
    const labels = <String, String>{
      'zh-CN': '中文普通话',
      'en-US': '英语（美国）',
      'en-GB': '英语（英国）',
      'en-AU': '英语（澳大利亚）',
      'en-IN': '英语（印度）',
    };
    return labels[locale] ?? locale;
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 10, bottom: 4, left: 4),
          child: Text(
            '$_localeLabel (${voices.length})',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppTheme.muted(context),
            ),
          ),
        ),
        for (final voice in voices)
          _VoiceTile(voice: voice, isSelected: voice.shortName == current),
      ],
    );
  }
}

class _VoiceTile extends StatelessWidget {
  const _VoiceTile({required this.voice, required this.isSelected});

  final EdgeVoiceCatalogEntry voice;
  final bool isSelected;

  @override
  Widget build(BuildContext context) {
    final isFemale = voice.gender.toLowerCase() == 'female';
    final isMale = voice.gender.toLowerCase() == 'male';
    return ListTile(
      dense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 4),
      leading: Icon(
        isFemale
            ? Icons.female
            : isMale
                ? Icons.male
                : Icons.record_voice_over,
        size: 20,
        color: isSelected ? AppTheme.brandBlue : AppTheme.muted(context),
      ),
      title: Text(
        voice.shortName,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontSize: 13.5,
          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
          color: isSelected ? AppTheme.brandBlue : null,
        ),
      ),
      subtitle: voice.isMultilingual
          ? const Text('多语言 · 中英皆可', style: TextStyle(fontSize: 11.5))
          : null,
      trailing: isSelected
          ? const Icon(Icons.check_circle, size: 18, color: AppTheme.brandBlue)
          : null,
      onTap: () => Navigator.of(context).pop(voice.shortName),
    );
  }
}
