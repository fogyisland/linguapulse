part of '../home_screen.dart';

/// Urgent notice for sentences marked for review (weak phonemes). Uses the
/// theme-aware surface tint so it reads correctly in light and dark mode.
class _ReviewBanner extends StatelessWidget {
  const _ReviewBanner({required this.progress, required this.onReview});

  final UserProgress progress;
  final VoidCallback onReview;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const orange = Color(0xFFEA580C);
    final weak = progress.weakPhonemes.take(6).join(' · ');

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: orange.withValues(alpha: isDark ? 0.16 : 0.07),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: orange.withValues(alpha: isDark ? 0.4 : 0.28),
        ),
      ),
      child: Row(
        children: [
          const _IconBadge(
            icon: Icons.history_edu_rounded,
            color: orange,
            size: 40,
            iconSize: 22,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '待巩固复习 (${progress.reviewSentenceIds.length} 句)',
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 14,
                    color: AppTheme.ink(context),
                  ),
                ),
                if (progress.weakPhonemes.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    '重点音标：$weak',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12,
                      color: AppTheme.muted(context),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: orange,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              minimumSize: const Size(0, 40),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: onReview,
            child: const Text('立即巩固'),
          ),
        ],
      ),
    );
  }
}
