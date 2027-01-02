import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/models/cloud_sync_models.dart';
import '../../core/services/app_state.dart';
import '../../core/theme/app_theme.dart';
import 'about_content.dart';
import 'about_service.dart';
import 'encrypted_donation_qr.dart';

/// "关于项目" page shared by every client target (Android phone, Android
/// tablet, Windows desktop and iOS).
///
/// The page documents how the system is built, who maintains it and how to
/// support the project. The static documentation is bundled with the app; the
/// author projects, donation note and WeChat QR code are refreshed from the
/// cloud (`GET /api/about`) whenever the device is online.
class AboutScreen extends StatefulWidget {
  const AboutScreen({super.key, this.service});

  /// Injectable loader (tests provide a stub).
  final AboutService? service;

  @override
  State<AboutScreen> createState() => _AboutScreenState();
}

class _AboutScreenState extends State<AboutScreen> {
  late final AboutService _service = widget.service ?? AboutService();
  AboutContent _content = AboutContent.fallback;
  bool _loading = true;
  bool _fromCloud = false;

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  @override
  void dispose() {
    if (widget.service == null) _service.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final baseUrl = _resolveBaseUrl();
    final loaded = await _service.load(baseUrl: baseUrl);
    if (!mounted) return;
    setState(() {
      _loading = false;
      _fromCloud = loaded != null;
      if (loaded != null) _content = loaded;
    });
  }

  String _resolveBaseUrl() {
    final configured = context.read<AppState>().cloudSyncConfig.baseUrl;
    if (configured.trim().isEmpty) return CloudSyncConfig.defaultBaseUrl;
    return configured;
  }

  @override
  Widget build(BuildContext context) {
    final content = _content;
    return Scaffold(
      appBar: AppBar(
        title: const Text('关于项目'),
        actions: [
          IconButton(
            tooltip: '刷新云端信息',
            onPressed: _loading ? null : _refresh,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
        children: [
          _AboutHero(content: content, fromCloud: _fromCloud),
          const SizedBox(height: 12),
          _AboutSection(
            title: '设计原则',
            child: _PointGrid(points: content.principles),
          ),
          const SizedBox(height: 12),
          _AboutSection(
            title: '项目构造方式',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  '整体由三层组成：Flutter 多端客户端负责交互与离线能力，Node 云端服务负责权威数据与评测，Web 门户提供同一套能力的管理与浏览界面；它们共享同一份云端契约与质量门禁。',
                ),
                const SizedBox(height: 12),
                _PointGrid(points: content.architecture),
                const SizedBox(height: 14),
                const _SubTitle('数据流'),
                _PointGrid(points: content.dataFlow),
                const SizedBox(height: 14),
                const _SubTitle('目录与关键模块'),
                _ModuleList(modules: content.modules),
                const SizedBox(height: 14),
                const _SubTitle('技术栈'),
                _BulletList(items: content.stack),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _AboutSection(
            title: '质量门禁',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  '每次代码或配置改动都必须先在本地通过以下检查，门禁通过后才会生成部署包（scripts/copy-to-up.py）。',
                ),
                const SizedBox(height: 10),
                _GateList(gates: content.quality),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _AboutSection(
            title: '作者与联系',
            child: _AuthorBlock(content: content),
          ),
          const SizedBox(height: 12),
          _AboutSection(
            title: '作者其他作品',
            child: _ProjectList(projects: content.projects),
          ),
          const SizedBox(height: 12),
          _AboutSection(
            title: '第三方与许可',
            child: _ThirdPartyList(items: content.thirdParty),
          ),
          const SizedBox(height: 12),
          _AboutSection(
            title: '支持项目',
            child: _DonationBlock(
              donation: content.donation,
              summary: content.donationSummary,
              baseUrl: _resolveBaseUrl(),
            ),
          ),
        ],
      ),
    );
  }
}

/// Hero card with the project identity.
class _AboutHero extends StatelessWidget {
  const _AboutHero({required this.content, required this.fromCloud});

  final AboutContent content;
  final bool fromCloud;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'ABOUT · 关于项目',
              style: theme.textTheme.labelSmall?.copyWith(
                color: AppTheme.muted(context),
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              content.projectName,
              style: theme.textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              content.tagline,
              style: theme.textTheme.titleSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            Text(content.summary),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                _Tag(text: '版本 v${content.version}'),
                _Tag(text: content.repository),
                _Tag(text: fromCloud ? '云端信息已同步' : '离线内置信息'),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// A compact rounded label used in the hero row.
class _Tag extends StatelessWidget {
  const _Tag({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(99),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 11.5,
          fontWeight: FontWeight.w700,
          color: AppTheme.muted(context),
        ),
      ),
    );
  }
}

/// Card wrapper with a section title.
class _AboutSection extends StatelessWidget {
  const _AboutSection({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              title,
              style: theme.textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}

/// Small caption above a nested block.
class _SubTitle extends StatelessWidget {
  const _SubTitle(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: Theme.of(context).textTheme.labelLarge?.copyWith(
            color: AppTheme.muted(context),
            fontWeight: FontWeight.w800,
          ),
    );
  }
}

/// Responsive grid of titled paragraphs.
///
/// Uses a [Wrap] so every card keeps its natural height instead of being
/// stretched to a fixed grid ratio (which left large empty areas on tablets).
class _PointGrid extends StatelessWidget {
  const _PointGrid({required this.points});

  final List<AboutPoint> points;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        const gap = 12.0;
        final columns = constraints.maxWidth >= 720 ? 2 : 1;
        final itemWidth = (constraints.maxWidth - gap * (columns - 1)) / columns;
        return Wrap(
          spacing: gap,
          runSpacing: gap,
          children: points
              .map(
                (point) => SizedBox(
                  width: itemWidth,
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      borderRadius: AppTheme.borderRadius,
                      border: Border.all(color: AppTheme.border(context)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          point.title,
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          point.detail,
                          style: theme.textTheme.bodySmall?.copyWith(
                            height: 1.5,
                            color: AppTheme.muted(context),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              )
              .toList(),
        );
      },
    );
  }
}

/// Module path / responsibility list.
class _ModuleList extends StatelessWidget {
  const _ModuleList({required this.modules});

  final List<AboutModule> modules;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: modules
          .map(
            (module) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(
                    width: 190,
                    child: Text(
                      module.path,
                      style: theme.textTheme.bodySmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        fontFamily: 'monospace',
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      module.detail,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: AppTheme.muted(context),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          )
          .toList(),
    );
  }
}

/// Plain bullet list (technology stack).
class _BulletList extends StatelessWidget {
  const _BulletList({required this.items});

  final List<String> items;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: items
          .map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text(
                '• $item',
                style: theme.textTheme.bodySmall?.copyWith(height: 1.5),
              ),
            ),
          )
          .toList(),
    );
  }
}

/// Quality gate commands with their guarantee.
class _GateList extends StatelessWidget {
  const _GateList({required this.gates});

  final List<AboutGate> gates;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: gates
          .map(
            (gate) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.verified_outlined,
                    size: 16,
                    color: AppTheme.brandBlue,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          gate.gate,
                          style: theme.textTheme.bodySmall?.copyWith(
                            fontWeight: FontWeight.w800,
                            fontFamily: 'monospace',
                          ),
                        ),
                        Text(
                          gate.detail,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppTheme.muted(context),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          )
          .toList(),
    );
  }
}

/// Author identity, contact and copy-to-clipboard helper.
class _AuthorBlock extends StatelessWidget {
  const _AuthorBlock({required this.content});

  final AboutContent content;

  Future<void> _copyEmail(BuildContext context) async {
    await Clipboard.setData(ClipboardData(text: content.email));
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('已复制邮箱：${content.email}')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(14),
                color: AppTheme.brandBlue.withValues(alpha: 0.12),
              ),
              alignment: Alignment.center,
              child: const Text(
                'LP',
                style: TextStyle(fontWeight: FontWeight.w900, fontSize: 18),
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    content.authorDisplayName,
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '作者：${content.authorName} · ${content.organization}',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: AppTheme.muted(context),
                    ),
                  ),
                  const SizedBox(height: 2),
                  SelectableText(
                    '邮箱：${content.email}',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: AppTheme.muted(context),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            ...content.authorLinks.map(
              (link) => _LinkChip(label: link.label, url: link.url),
            ),
            ActionChip(
              avatar: const Icon(Icons.copy, size: 16),
              label: const Text('复制邮箱'),
              onPressed: () => _copyEmail(context),
            ),
          ],
        ),
      ],
    );
  }
}

/// Read-only link chip (the app does not bundle a browser launcher).
class _LinkChip extends StatelessWidget {
  const _LinkChip({required this.label, required this.url});

  final String label;
  final String url;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: url,
      child: Chip(
        avatar: const Icon(Icons.open_in_new, size: 16),
        label: Text(label),
      ),
    );
  }
}

/// Other software by the same author.
class _ProjectList extends StatelessWidget {
  const _ProjectList({required this.projects});

  final List<AboutProject> projects;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    if (projects.isEmpty) {
      return Text(
        '暂无其他作品',
        style: theme.textTheme.bodySmall?.copyWith(
          color: AppTheme.muted(context),
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: projects
          .map(
            (project) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  borderRadius: AppTheme.borderRadius,
                  border: Border.all(color: AppTheme.border(context)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            project.title,
                            style: theme.textTheme.titleSmall?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        Icon(
                          Icons.open_in_new,
                          size: 14,
                          color: AppTheme.muted(context),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      project.summary,
                      style: theme.textTheme.bodySmall?.copyWith(
                        height: 1.5,
                        color: AppTheme.muted(context),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      project.url,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: AppTheme.brandBlue,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          )
          .toList(),
    );
  }
}

/// Third-party components and licences.
class _ThirdPartyList extends StatelessWidget {
  const _ThirdPartyList({required this.items});

  final List<AboutThirdParty> items;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: items
          .map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: RichText(
                text: TextSpan(
                  style: theme.textTheme.bodySmall?.copyWith(height: 1.5),
                  children: [
                    TextSpan(
                      text: '${item.name} ',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    TextSpan(
                      text: item.detail,
                      style: TextStyle(color: AppTheme.muted(context)),
                    ),
                  ],
                ),
              ),
            ),
          )
          .toList(),
    );
  }
}

/// Formats integer cents as `¥1,234.56` (trailing zeros trimmed).
String _formatYuan(int cents) {
  final yuan = cents / 100;
  final text = yuan
      .toStringAsFixed(2)
      .replaceFirst(RegExp(r'0+$'), '')
      .replaceFirst(RegExp(r'\.$'), '');
  return '¥$text';
}

/// Donation block with the WeChat QR code fetched from the cloud.
///
/// When the live donation summary is available it also shows the server cost
/// goal progress and a link to the full web donate workspace (amount entry,
/// pledge tracking and leaderboard).
class _DonationBlock extends StatelessWidget {
  const _DonationBlock({
    required this.donation,
    required this.baseUrl,
    this.summary,
  });

  final AboutDonation donation;
  final String baseUrl;
  final AboutDonationSummary? summary;

  String get _qrUrl {
    final path = donation.qrUrl;
    if (path.isEmpty) return '';
    if (path.startsWith('http')) return path;
    final clean = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return '$clean$path';
  }

  String get _donatePageUrl {
    final clean = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    return '$clean/donate';
  }

  Future<void> _openDonatePage() async {
    final uri = Uri.parse(_donatePageUrl);
    try {
      final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!ok) {
        debugPrint('Failed to open donate page: $_donatePageUrl');
      }
    } catch (error) {
      debugPrint('Failed to open donate page: $error');
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    if (!donation.enabled) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '支持项目',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            '当前未开放捐助通道，感谢关注与反馈。',
            style: theme.textTheme.bodySmall?.copyWith(
              color: AppTheme.muted(context),
            ),
          ),
        ],
      );
    }
    final summary = this.summary;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '支持项目 · 小额捐助',
          style: theme.textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          donation.note,
          style: theme.textTheme.bodySmall?.copyWith(
            height: 1.5,
            color: AppTheme.muted(context),
          ),
        ),
        if (summary != null) ...[
          const SizedBox(height: 10),
          _DonationProgress(
            goalCents: donation.goalCents,
            raisedCents: summary.raisedCents,
            supporters: summary.supporters,
            goalNote: donation.goalNote,
          ),
        ],
        const SizedBox(height: 10),
        InkWell(
          borderRadius: AppTheme.borderRadius,
          onTap: _openDonatePage,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.favorite, size: 15),
                const SizedBox(width: 6),
                Flexible(
                  child: Text(
                    '捐赠支持 · 填写金额与查看爱心榜单',
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: theme.colorScheme.primary,
                    ),
                  ),
                ),
                const SizedBox(width: 4),
                const Icon(Icons.open_in_new, size: 13),
              ],
            ),
          ),
        ),
        if (donation.wechatId.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(
            '微信号：${donation.wechatId}',
            style: theme.textTheme.bodySmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
        const SizedBox(height: 10),
        Center(
          child: Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: AppTheme.borderRadius,
              border: Border.all(color: AppTheme.border(context)),
            ),
            child: _EncryptedQrImage(fallbackUrl: _qrUrl),
          ),
        ),
      ],
    );
  }
}

/// Renders the tamper-proof encrypted bundled WeChat QR code (verified via
/// HMAC-SHA256 in memory), falling back to [fallbackUrl] only if the asset
/// cannot be loaded.
class _EncryptedQrImage extends StatefulWidget {
  const _EncryptedQrImage({required this.fallbackUrl});

  final String fallbackUrl;

  @override
  State<_EncryptedQrImage> createState() => _EncryptedQrImageState();
}

class _EncryptedQrImageState extends State<_EncryptedQrImage> {
  late final Future<Uint8List?> _bytesFuture =
      EncryptedDonationQr.loadVerifiedBytes();

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Uint8List?>(
      future: _bytesFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const SizedBox(
            width: 168,
            height: 168,
            child: Center(child: CircularProgressIndicator()),
          );
        }
        final bytes = snapshot.data;
        if (bytes != null && bytes.isNotEmpty) {
          return Image.memory(
            bytes,
            width: 168,
            height: 168,
            fit: BoxFit.contain,
          );
        }
        if (widget.fallbackUrl.isEmpty) {
          return const SizedBox(
            width: 168,
            height: 168,
            child: Center(child: Text('收款码校验失败')),
          );
        }
        return Image.network(
          widget.fallbackUrl,
          width: 168,
          height: 168,
          fit: BoxFit.contain,
          loadingBuilder: (context, child, progress) {
            if (progress == null) return child;
            return const SizedBox(
              width: 168,
              height: 168,
              child: Center(child: CircularProgressIndicator()),
            );
          },
          errorBuilder: (context, error, stackTrace) => const SizedBox(
            width: 168,
            height: 168,
            child: Center(child: Text('收款码加载失败')),
          ),
        );
      },
    );
  }
}

/// Goal progress row: raised / goal amounts, supporter count and a bar.
class _DonationProgress extends StatelessWidget {
  const _DonationProgress({
    required this.goalCents,
    required this.raisedCents,
    required this.supporters,
    required this.goalNote,
  });

  final int goalCents;
  final int raisedCents;
  final int supporters;
  final String goalNote;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final overGoal = goalCents > 0 && raisedCents > goalCents;
    final percent =
        goalCents > 0 ? (raisedCents / goalCents).clamp(0.0, 1.0) : 0.0;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.muted(context).withValues(alpha: 0.06),
        borderRadius: AppTheme.borderRadius,
        border: Border.all(color: AppTheme.border(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Wrap instead of Row+Spacer: keeps one line when it fits and never
          // overflows on narrow screens (or under test fonts where every
          // glyph is a full-width square).
          Wrap(
            spacing: 6,
            runSpacing: 2,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(
                _formatYuan(raisedCents),
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w900,
                  color: theme.colorScheme.primary,
                ),
              ),
              if (goalCents > 0)
                Text(
                  '/ 目标 ${_formatYuan(goalCents)}',
                  style: theme.textTheme.bodySmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.muted(context),
                  ),
                ),
              Text(
                '$supporters 位支持者',
                style: theme.textTheme.bodySmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: AppTheme.muted(context),
                ),
              ),
            ],
          ),
          if (goalCents > 0) ...[
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(
                value: percent,
                minHeight: 8,
                backgroundColor: AppTheme.border(context),
              ),
            ),
            if (overGoal) ...[
              const SizedBox(height: 6),
              Text(
                '已超出目标，超出部分将用于后续版本维护与新功能开发，感谢每一位支持者！',
                style: theme.textTheme.bodySmall?.copyWith(
                  height: 1.5,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.muted(context),
                ),
              ),
            ],
          ],
          const SizedBox(height: 6),
          Text(
            '目标用途：$goalNote',
            style: theme.textTheme.bodySmall?.copyWith(
              color: AppTheme.muted(context),
            ),
          ),
        ],
      ),
    );
  }
}
