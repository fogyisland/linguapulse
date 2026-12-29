import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/models/cloud_provider_config.dart';
import '../../core/services/app_state.dart';
import '../../core/services/story_library_service.dart';
import '../../core/services/speech_audio_service.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/local_file_helper.dart';
import 'word_sprint_view.dart';

/// Picture-book library: browses the cloud catalogue, downloads books with a
/// tap (click-to-sync) and reads them - online or fully offline.
class LibraryScreen extends StatefulWidget {
  const LibraryScreen({super.key, this.libraryService});

  final StoryLibraryService? libraryService;

  @override
  State<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends State<LibraryScreen> {
  static const List<String> _levels = ['', 'A2', 'B1', 'B2', 'C1'];

  late final StoryLibraryService _service =
      widget.libraryService ?? StoryLibraryService();
  final TextEditingController _searchController = TextEditingController();

  List<StorySummaryData> _summaries = const [];
  bool _isLoading = true;
  String? _errorMessage;
  String _levelFilter = '';
  bool _showWordSprint = false;
  final Set<String> _syncingIds = <String>{};

  @override
  void initState() {
    super.initState();
    _loadSummaries();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadSummaries() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    final appState = context.read<AppState>();
    try {
      final items = await _service.fetchSummaries(
        appState.cloudSyncConfig.baseUrl,
        level: _levelFilter,
        query: _searchController.text.trim(),
      );
      if (!mounted) return;
      setState(() {
        _summaries = items;
        _isLoading = false;
      });
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = error.toString().replaceFirst(RegExp(r'^Exception: '), '');
        _isLoading = false;
      });
    }
  }

  Future<void> _syncBook(StorySummaryData summary) async {
    final appState = context.read<AppState>();
    setState(() => _syncingIds.add(summary.id));
    try {
      await _service.syncStory(
        appState.cloudSyncConfig.baseUrl,
        summary.id,
      );
      if (!mounted) return;
      setState(() {
        _syncingIds.remove(summary.id);
        _summaries = _summaries
            .map((item) =>
                item.id == summary.id ? _withSynced(item, true) : item)
            .toList(growable: false);
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('《${summary.title}》已同步，可离线阅读')),
      );
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() => _syncingIds.remove(summary.id));
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('同步失败：$error')),
      );
    }
  }

  Future<void> _deleteOfflineCopy(StorySummaryData summary) async {
    try {
      await _service.deleteSyncedStory(summary.id);
    } on Exception catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('删除失败：$error')));
      return;
    }
    if (!mounted) return;
    setState(() {
      _summaries = _summaries
          .map((item) => item.id == summary.id ? _withSynced(item, false) : item)
          .toList(growable: false);
    });
  }

  StorySummaryData _withSynced(StorySummaryData item, bool synced) {
    return StorySummaryData(
      id: item.id,
      title: item.title,
      titleZh: item.titleZh,
      level: item.level,
      topic: item.topic,
      pageCount: item.pageCount,
      coverUrl: item.coverUrl,
      isSynced: synced,
    );
  }

  void _openReader(StorySummaryData summary) {
    final appState = context.read<AppState>();
    Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => StoryReaderPage(
        summary: summary,
        service: _service,
        baseUrl: appState.cloudSyncConfig.baseUrl,
        edgeTtsConfig: appState.edgeTtsConfig,
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
          child: SizedBox(
            width: double.infinity,
            child: SegmentedButton<bool>(
              segments: const [
                ButtonSegment(
                  value: false,
                  icon: Icon(Icons.menu_book_rounded, size: 18),
                  label: Text('绘本阅读'),
                ),
                ButtonSegment(
                  value: true,
                  icon: Icon(Icons.bolt_rounded, size: 18),
                  label: Text('单词速记 · 4-6级'),
                ),
              ],
              selected: {_showWordSprint},
              onSelectionChanged: (sel) =>
                  setState(() => _showWordSprint = sel.first),
            ),
          ),
        ),
        Expanded(
          child: _showWordSprint
              ? const WordSprintView()
              : RefreshIndicator(
                  onRefresh: _loadSummaries,
                  child: CustomScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    slivers: [
                      SliverToBoxAdapter(child: _buildToolbar()),
                      if (_isLoading)
                        const SliverFillRemaining(
                          hasScrollBody: false,
                          child: Center(child: CircularProgressIndicator()),
                        )
                      else if (_errorMessage != null)
                        SliverFillRemaining(
                          hasScrollBody: false,
                          child: _ErrorPane(
                            message: _errorMessage!,
                            onRetry: _loadSummaries,
                          ),
                        )
                      else if (_summaries.isEmpty)
                        const SliverFillRemaining(
                          hasScrollBody: false,
                          child: Center(
                            child: Text('没有匹配的绘本，换个筛选条件试试'),
                          ),
                        )
                      else
                        SliverPadding(
                          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                          sliver: SliverList.builder(
                            itemCount: _summaries.length,
                            itemBuilder: (context, index) => _StoryCard(
                              summary: _summaries[index],
                              service: _service,
                              isSyncing:
                                  _syncingIds.contains(_summaries[index].id),
                              onOpen: () => _openReader(_summaries[index]),
                              onSync: () => _syncBook(_summaries[index]),
                              onDelete: () =>
                                  _deleteOfflineCopy(_summaries[index]),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
        ),
      ],
    );
  }

  Widget _buildToolbar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${_summaries.length} 本绘本 · StoryWeaver 开源插画书',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: AppTheme.muted(context),
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _searchController,
            textInputAction: TextInputAction.search,
            onSubmitted: (_) => _loadSummaries(),
            decoration: InputDecoration(
              isDense: true,
              prefixIcon: const Icon(Icons.search, size: 20),
              hintText: '搜索书名或主题',
              suffixIcon: IconButton(
                icon: const Icon(Icons.arrow_forward, size: 18),
                onPressed: _loadSummaries,
              ),
              border: const OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            children: [
              for (final level in _levels)
                ChoiceChip(
                  label: Text(level.isEmpty ? '全部' : level),
                  selected: _levelFilter == level,
                  onSelected: (_) {
                    setState(() => _levelFilter = level);
                    _loadSummaries();
                  },
                ),
            ],
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

class _StoryCard extends StatelessWidget {
  const _StoryCard({
    required this.summary,
    required this.service,
    required this.isSyncing,
    required this.onOpen,
    required this.onSync,
    required this.onDelete,
  });

  final StorySummaryData summary;
  final StoryLibraryService service;
  final bool isSyncing;
  final VoidCallback onOpen;
  final VoidCallback onSync;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Card(
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: AppTheme.border(context)),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onOpen,
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                _CoverThumb(summary: summary, service: service),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        summary.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: AppTheme.ink(context),
                        ),
                      ),
                      if (summary.titleZh.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 2),
                          child: Text(
                            summary.titleZh,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
                              color: AppTheme.muted(context),
                            ),
                          ),
                        ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          _LevelBadge(level: summary.level),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              '${summary.topic} · ${summary.pageCount} 页',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                color: AppTheme.muted(context),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                if (isSyncing)
                  SizedBox(
                    width: 34,
                    height: 34,
                    child: CircularProgressIndicator(
                      strokeWidth: 3,
                      color: theme.primary,
                    ),
                  )
                else if (summary.isSynced)
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.offline_pin,
                          size: 18, color: AppTheme.emerald),
                      const SizedBox(width: 2),
                      _SyncIconMenu(onDelete: onDelete),
                    ],
                  )
                else
                  IconButton(
                    tooltip: '同步到手机（离线可读）',
                    icon: const Icon(Icons.download_for_offline_outlined),
                    color: theme.primary,
                    onPressed: onSync,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CoverThumb extends StatelessWidget {
  const _CoverThumb({required this.summary, required this.service});

  final StorySummaryData summary;
  final StoryLibraryService service;

  @override
  Widget build(BuildContext context) {
    final appState = context.read<AppState>();
    final url = '${appState.cloudSyncConfig.baseUrl}${summary.coverUrl}';
    return ClipRRect(
      borderRadius: BorderRadius.circular(10),
      child: Container(
        width: 64,
        height: 84,
        color: AppTheme.brandBlue.withValues(alpha: 0.08),
        child: summary.isSynced
            ? FutureBuilder<String>(
                future: service.localStoryDirPath(summary.id),
                builder: (context, snapshot) {
                  final dirPath = snapshot.data ?? '';
                  final coverPath = dirPath.isEmpty
                      ? ''
                      : joinLocalPath(dirPath, 'cover.webp');
                  if (localFileExists(coverPath)) {
                    return buildLocalImage(
                      coverPath,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => _networkOrFallback(url),
                    );
                  }
                  return _networkOrFallback(url);
                },
              )
            : _networkOrFallback(url),
      ),
    );
  }

  Widget _networkOrFallback(String url) {
    if (summary.coverUrl.isEmpty) return _fallback();
    return Image.network(
      url,
      fit: BoxFit.cover,
      errorBuilder: (_, __, ___) => _fallback(),
    );
  }

  Widget _fallback() => const Center(
      child: Text('📖', style: TextStyle(fontSize: 26)));
}

class _LevelBadge extends StatelessWidget {
  const _LevelBadge({required this.level});

  final String level;

  @override
  Widget build(BuildContext context) {
    final color = AppTheme.difficultyColor(level);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        level,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }
}

class _SyncIconMenu extends StatelessWidget {
  const _SyncIconMenu({required this.onDelete});

  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton<String>(
      padding: EdgeInsets.zero,
      onSelected: (value) {
        if (value == 'delete') onDelete();
      },
      itemBuilder: (context) => const [
        PopupMenuItem(value: 'delete', child: Text('删除离线副本')),
      ],
    );
  }
}

class _ErrorPane extends StatelessWidget {
  const _ErrorPane({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.cloud_off, size: 40, color: AppTheme.muted(context)),
            const SizedBox(height: 12),
            Text(
              message,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: AppTheme.muted(context)),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh, size: 18),
              label: const Text('重试'),
            ),
          ],
        ),
      ),
    );
  }
}

/// Full-screen picture-book reader. Pages swipe horizontally; each page can
/// be read aloud with the configured TTS engine. Offline copies read from
/// local files, cloud books stream their illustrations.
class StoryReaderPage extends StatefulWidget {
  const StoryReaderPage({
    super.key,
    required this.summary,
    required this.service,
    required this.baseUrl,
    required this.edgeTtsConfig,
  });

  final StorySummaryData summary;
  final StoryLibraryService service;
  final String baseUrl;
  final EdgeTtsConfig edgeTtsConfig;

  @override
  State<StoryReaderPage> createState() => _StoryReaderPageState();
}

class _StoryReaderPageState extends State<StoryReaderPage> {
  final PageController _pageController = PageController();
  final SpeechAudioService _audioService = SpeechAudioService();
  final ValueNotifier<int> _pageIndex = ValueNotifier<int>(0);

  StoryData? _story;
  bool _isLoading = true;
  String? _errorMessage;
  bool _isSpeaking = false;
  bool _isOffline = false;
  bool _showTranslation = true;
  String _localDirPath = '';

  @override
  void initState() {
    super.initState();
    _loadStory();
  }

  @override
  void dispose() {
    _pageController.dispose();
    _pageIndex.dispose();
    _audioService.dispose();
    super.dispose();
  }

  Future<void> _loadStory() async {
    try {
      final local = await widget.service.loadSyncedStory(widget.summary.id);
      if (local != null) {
        final dirPath =
            await widget.service.localStoryDirPath(widget.summary.id);
        _applyStory(local, isOffline: true, localDirPath: dirPath);
        return;
      }
      final cloud =
          await widget.service.fetchStory(widget.baseUrl, widget.summary.id);
      _applyStory(cloud, isOffline: false, localDirPath: '');
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = error.toString().replaceFirst(RegExp(r'^Exception: '), '');
        _isLoading = false;
      });
    }
  }

  void _applyStory(
    StoryData story, {
    required bool isOffline,
    required String localDirPath,
  }) {
    if (!mounted) return;
    setState(() {
      _story = story;
      _isOffline = isOffline;
      _localDirPath = localDirPath;
      _isLoading = false;
    });
  }

  Future<void> _toggleSpeak() async {
    final story = _story;
    if (story == null) return;
    if (_isSpeaking) {
      await _audioService.stop();
      if (mounted) setState(() => _isSpeaking = false);
      return;
    }
    setState(() => _isSpeaking = true);
    try {
      await _audioService.speakText(
        text: story.pages[_pageIndex.value].text,
        edgeTtsConfig: widget.edgeTtsConfig,
        authToken: context.read<AppState>().cloudSyncConfig.token,
        localTtsEngine: context.read<AppState>().localTts,
        ttsModelDirPath: context.read<AppState>().ttsModels.localModelPath,
      );
    } finally {
      if (mounted) setState(() => _isSpeaking = false);
    }
  }

  void _goToPage(int index) {
    final story = _story;
    if (story == null) return;
    final clamped = index.clamp(0, story.pages.length - 1);
    _pageController.animateToPage(
      clamped,
      duration: const Duration(milliseconds: 260),
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final title = _story == null
        ? widget.summary.title
        : (_story!.titleZh.isEmpty ? _story!.title : _story!.titleZh);
    return Scaffold(
      appBar: AppBar(
        title: Text(title, overflow: TextOverflow.ellipsis),
        actions: [
          if (_isOffline)
            const Padding(
              padding: EdgeInsets.only(right: 12),
              child: Center(
                child: Icon(Icons.offline_pin, size: 18),
              ),
            ),
          ValueListenableBuilder<int>(
            valueListenable: _pageIndex,
            builder: (context, index, _) => IconButton(
              tooltip: '朗读本页',
              icon: Icon(_isSpeaking ? Icons.stop : Icons.volume_up),
              onPressed: _story == null ? null : _toggleSpeak,
            ),
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_errorMessage != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            _errorMessage!,
            textAlign: TextAlign.center,
            style: TextStyle(color: AppTheme.muted(context)),
          ),
        ),
      );
    }
    final story = _story!;
    return SafeArea(
      child: Column(
        children: [
          Expanded(
            child: PageView.builder(
              controller: _pageController,
              itemCount: story.pages.length,
              onPageChanged: (index) {
                _pageIndex.value = index;
                if (_isSpeaking) {
                  _audioService.stop();
                  setState(() => _isSpeaking = false);
                }
              },
              itemBuilder: (context, index) => _PageView(
                page: story.pages[index],
                index: index,
                total: story.pages.length,
                baseUrl: widget.baseUrl,
                localDirPath: _localDirPath,
                showTranslation: _showTranslation,
              ),
            ),
          ),
          ValueListenableBuilder<int>(
            valueListenable: _pageIndex,
            builder: (context, index, _) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton(
                    icon: const Icon(Icons.chevron_left),
                    onPressed: index > 0 ? () => _goToPage(index - 1) : null,
                  ),
                  Text(
                    '${index + 1} / ${story.pages.length}',
                    style: const TextStyle(
                        fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  IconButton(
                    icon: const Icon(Icons.chevron_right),
                    onPressed: index < story.pages.length - 1
                        ? () => _goToPage(index + 1)
                        : null,
                  ),
                  const SizedBox(width: 4),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Checkbox(
                        value: _showTranslation,
                        visualDensity: VisualDensity.compact,
                        materialTapTargetSize:
                            MaterialTapTargetSize.shrinkWrap,
                        onChanged: (value) =>
                            setState(() => _showTranslation = value ?? true),
                      ),
                      GestureDetector(
                        onTap: () => setState(
                            () => _showTranslation = !_showTranslation),
                        child: const Text(
                          '中文翻译',
                          style: TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          _AttributionFooter(attribution: story.attribution),
        ],
      ),
    );
  }
}

class _PageView extends StatelessWidget {
  const _PageView({
    required this.page,
    required this.index,
    required this.total,
    required this.baseUrl,
    required this.localDirPath,
    required this.showTranslation,
  });

  final StoryPageData page;
  final int index;
  final int total;
  final String baseUrl;

  /// Non-empty when the book was synced offline; page images then come from
  /// local files inside [localDirPath].
  final String localDirPath;

  /// User-controlled toggle: show the Chinese gloss under the English text.
  final bool showTranslation;

  @override
  Widget build(BuildContext context) {
    final isOffline = localDirPath.isNotEmpty;
    final image = isOffline
        ? buildLocalImage(
            joinLocalPath(localDirPath, page.image),
            fit: BoxFit.contain,
            errorBuilder: (_, __, ___) =>
                const Center(child: Text('📖', style: TextStyle(fontSize: 48))),
          )
        : Image.network(
            '$baseUrl${page.image}',
            fit: BoxFit.contain,
            errorBuilder: (_, __, ___) =>
                const Center(child: Text('📖', style: TextStyle(fontSize: 48))),
          );
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
      child: Column(
        children: [
          AspectRatio(
            aspectRatio: 4 / 3,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: image,
            ),
          ),
          const SizedBox(height: 16),
          Text(
            page.text,
            style: TextStyle(
              fontSize: 19,
              height: 1.45,
              fontWeight: FontWeight.w700,
              color: AppTheme.ink(context),
            ),
          ),
          if (showTranslation && page.translation.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              page.translation,
              style: TextStyle(
                fontSize: 15,
                height: 1.5,
                color: AppTheme.muted(context),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _AttributionFooter extends StatelessWidget {
  const _AttributionFooter({required this.attribution});

  final StoryAttribution attribution;

  @override
  Widget build(BuildContext context) {
    final parts = <String>[
      if (attribution.author.isNotEmpty) '文：${attribution.author}',
      if (attribution.illustrator.isNotEmpty) '图：${attribution.illustrator}',
      if (attribution.license.isNotEmpty) attribution.license,
    ];
    if (parts.isEmpty) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 6, 20, 10),
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: AppTheme.border(context))),
      ),
      child: Text(
        '${parts.join(' · ')} · StoryWeaver',
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(fontSize: 11, color: AppTheme.muted(context)),
      ),
    );
  }
}
