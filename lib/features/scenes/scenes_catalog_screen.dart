import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/services/app_state.dart';
import '../../core/services/offline_content_cache.dart';
import '../../core/theme/app_theme.dart';
import 'scene_models.dart';
import 'scene_player_screen.dart';
import 'scenes_service.dart';

/// Catalog of dialogue scenes (场景式英语), grouped behind a CEFR level
/// filter with per-scene shadowing progress. Guests can browse and play;
/// signed-in users get progress synced through pronunciation attempts.
class ScenesCatalogScreen extends StatefulWidget {
  const ScenesCatalogScreen({super.key});

  @override
  State<ScenesCatalogScreen> createState() => _ScenesCatalogScreenState();
}

class _ScenesCatalogScreenState extends State<ScenesCatalogScreen> {
  final ScenesService _service = ScenesService();

  final List<String> _levels = const ['', 'A2', 'B1', 'B2', 'C1'];
  String _levelFilter = '';
  bool _isLoading = true;
  String? _errorMessage;

  /// True while the catalog came from the offline content cache.
  bool _isOfflineCache = false;
  List<SceneSummary> _scenes = const [];
  Map<String, SceneProgress> _progress = const {};

  @override
  void initState() {
    super.initState();
    _reload();
  }

  Future<void> _reload() async {
    if (!mounted) return;
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    final appState = context.read<AppState>();
    final baseUrl = appState.cloudBaseUrl;
    final token = appState.cloudSyncConfig.token;
    try {
      final results = await Future.wait<dynamic>([
        _service.fetchCatalog(baseUrl),
        _service.fetchProgress(baseUrl, token),
      ]);
      if (!mounted) return;
      final scenes = results[0] as List<SceneSummary>;
      // Write-through: keep the catalog playable offline.
      unawaited(OfflineContentCache.instance.writeScenesCatalog(scenes));
      setState(() {
        _scenes = scenes;
        _progress = results[1] as Map<String, SceneProgress>;
        _isOfflineCache = false;
        _isLoading = false;
      });
    } on Exception catch (error) {
      final cached = await OfflineContentCache.instance.readScenesCatalog();
      if (!mounted) return;
      if (cached != null && cached.isNotEmpty) {
        setState(() {
          _scenes = cached;
          _isOfflineCache = true;
          _isLoading = false;
          _errorMessage = null;
        });
        return;
      }
      setState(() {
        _isLoading = false;
        _errorMessage = error.toString();
      });
    }
  }

  List<SceneSummary> get _filteredScenes => _levelFilter.isEmpty
      ? _scenes
      : _scenes.where((scene) => scene.level == _levelFilter).toList(growable: false);

  int get _completedCount =>
      _progress.values.where((entry) => entry.completed).length;

  bool _openingScene = false;

  Future<void> _openScene(SceneSummary summary) async {
    if (_openingScene) return;
    _openingScene = true;
    final appState = context.read<AppState>();
    try {
      if (_isOfflineCache) {
        final cached =
            await OfflineContentCache.instance.readSceneDetail(summary.id);
        if (!mounted) return;
        if (cached != null) {
          await Navigator.of(context).push(MaterialPageRoute<void>(
            builder: (_) => ScenePlayerScreen(
              scene: cached,
              initialProgress: _progress[summary.id],
            ),
          ));
          await _reload();
          return;
        }
      }
      final detail = await _service.fetchScene(appState.cloudBaseUrl, summary.id);
      if (!mounted) return;
      // Write-through: downloaded scripts replay offline.
      unawaited(OfflineContentCache.instance.writeSceneDetail(detail));
      await Navigator.of(context).push(MaterialPageRoute<void>(
        builder: (_) => ScenePlayerScreen(
          scene: detail,
          initialProgress: _progress[summary.id],
        ),
      ));
      // Progress may have advanced during the run; refresh quietly.
      await _reload();
    } on Exception catch (error) {
      final cached =
          await OfflineContentCache.instance.readSceneDetail(summary.id);
      if (!mounted) return;
      if (cached != null) {
        await Navigator.of(context).push(MaterialPageRoute<void>(
          builder: (_) => ScenePlayerScreen(
            scene: cached,
            initialProgress: _progress[summary.id],
          ),
        ));
        await _reload();
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('场景加载失败：$error')),
      );
    } finally {
      _openingScene = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isLoggedIn = context.watch<AppState>().cloudSyncConfig.isLoggedIn;
    return RefreshIndicator(
      onRefresh: _reload,
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('场景式英语对话', style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: 4),
                  Text(
                    isLoggedIn
                        ? '系统扮演对话对手，你选择应答、跟读台词。已完成 $_completedCount / ${_scenes.length} 个场景'
                        : '系统扮演对话对手，你选择应答、跟读台词。登录后进度将跨设备同步',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: Theme.of(context)
                              .colorScheme
                              .onSurface
                              .withValues(alpha: 0.65),
                        ),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      for (final level in _levels)
                        ChoiceChip(
                          label: Text(level.isEmpty ? '全部' : level),
                          selected: _levelFilter == level,
                          onSelected: (_) =>
                              setState(() => _levelFilter = level),
                        ),
                    ],
                  ),
                  if (_isOfflineCache) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Icon(
                          Icons.cloud_off_outlined,
                          size: 16,
                          color: Theme.of(context)
                              .colorScheme
                              .onSurfaceVariant,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            '离线模式：展示缓存的场景（连接服务器后自动更新）',
                            style:
                                Theme.of(context).textTheme.bodySmall?.copyWith(
                                      color: Theme.of(context)
                                          .colorScheme
                                          .onSurfaceVariant,
                                    ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (_isLoading)
            const SliverFillRemaining(
              hasScrollBody: false,
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_errorMessage != null)
            SliverFillRemaining(
              hasScrollBody: false,
              child: _ErrorPane(message: _errorMessage!, onRetry: _reload),
            )
          else if (_filteredScenes.isEmpty)
            const SliverFillRemaining(
              hasScrollBody: false,
              child: Center(child: Text('该难度暂无场景，换个筛选条件试试')),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
              sliver: SliverList.separated(
                itemCount: _filteredScenes.length,
                separatorBuilder: (_, __) => const SizedBox(height: 10),
                itemBuilder: (context, index) {
                  final scene = _filteredScenes[index];
                  return _SceneCard(
                    scene: scene,
                    progress: _progress[scene.id],
                    onTap: () => _openScene(scene),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }
}

class _SceneCard extends StatelessWidget {
  const _SceneCard({required this.scene, this.progress, this.onTap});

  final SceneSummary scene;
  final SceneProgress? progress;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final done = progress?.turnsDone ?? 0;
    final completed = progress?.completed ?? false;
    final fraction =
        scene.turnCount <= 0 ? 0.0 : (done / scene.turnCount).clamp(0.0, 1.0);
    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: theme.dividerColor.withValues(alpha: 0.6)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _LevelBadge(level: scene.level),
                  const SizedBox(width: 8),
                  _CategoryBadge(category: scene.category),
                  const Spacer(),
                  if (completed)
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.check_circle_rounded,
                            size: 16,
                            color: AppTheme.scoreColor(
                                (progress?.avgScore ?? 0).toDouble())),
                        const SizedBox(width: 4),
                        Text(
                          '均分 ${progress?.avgScore ?? 0}',
                          style: theme.textTheme.bodySmall,
                        ),
                      ],
                    )
                  else if (done > 0)
                    Text(
                      '进行中 $done/${scene.turnCount}',
                      style: theme.textTheme.bodySmall,
                    )
                  else
                    Text(
                      '约 ${scene.minutes} 分钟 · ${scene.turnCount} 轮',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color:
                            theme.colorScheme.onSurface.withValues(alpha: 0.55),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                scene.titleZh,
                style: theme.textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 2),
              Text(
                scene.title,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                ),
              ),
              const SizedBox(height: 10),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: completed ? 1.0 : fraction,
                  minHeight: 5,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                completed ? '已完成 · 点按重新演练' : done > 0 ? '继续对话 →' : '开始对话 →',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: completed
                      ? AppTheme.scoreColor((progress?.avgScore ?? 0).toDouble())
                      : theme.colorScheme.onSurface.withValues(alpha: 0.65),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LevelBadge extends StatelessWidget {
  const _LevelBadge({required this.level});

  final String level;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: AppTheme.brandBlue.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        level,
        style: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          color: AppTheme.brandBlue,
        ),
      ),
    );
  }
}

class _CategoryBadge extends StatelessWidget {
  const _CategoryBadge({required this.category});

  final String category;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: theme.colorScheme.onSurface.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        category,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: theme.colorScheme.onSurface.withValues(alpha: 0.75),
        ),
      ),
    );
  }
}

class _ErrorPane extends StatelessWidget {
  const _ErrorPane({required this.message, required this.onRetry});

  final String message;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.cloud_off_rounded, size: 40),
            const SizedBox(height: 12),
            Text(
              '场景库加载失败',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: const Text('重试'),
            ),
          ],
        ),
      ),
    );
  }
}
