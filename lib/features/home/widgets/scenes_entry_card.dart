part of '../home_screen.dart';

/// Entry card for the scene-based dialogue trainer (场景式英语). Pushes the
/// catalog as a route; shadowing attempts sync through the cloud like every
/// other drill, so signed-in users keep cross-device progress.
class _ScenesEntryCard extends StatelessWidget {
  const _ScenesEntryCard();

  Future<void> _openCatalog(BuildContext context) async {
    AppHaptics.light();
    await Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => const ScenesCatalogScreen(),
    ));
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const _CardHeader(
              icon: Icons.theater_comedy_rounded,
              color: AppTheme.brandIndigo,
              title: '场景式英语对话',
              subtitle: '和系统扮演的店员、面试官、入境官过招：选择应答推进剧情，再跟读台词实时打分。',
            ),
            const SizedBox(height: 12),
            FilledButton.tonalIcon(
              onPressed: () => _openCatalog(context),
              icon: const Icon(Icons.arrow_forward_rounded, size: 18),
              label: const Text('进入场景训练'),
            ),
          ],
        ),
      ),
    );
  }
}
