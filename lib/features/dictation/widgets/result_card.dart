part of '../dictation_screen.dart';

/// Result card shown after a dictation submission: accuracy ring, word
/// traffic lights and the XP reward. Split out to respect the project
/// file-size budget while keeping the private call site unchanged.
class DictationResultCard extends StatelessWidget {
  const DictationResultCard({
    super.key,
    required this.result,
    this.gainedXp,
  });

  final DictationCheckResult result;
  final int? gainedXp;

  @override
  Widget build(BuildContext context) {
    return Card(
      key: const ValueKey('result'),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                ScoreRing(
                    score: result.accuracyPercent, size: 64, subLabel: '%'),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '听写准确率',
                        style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.muted(context)),
                      ),
                      Text(
                        '正确 ${result.matchedCount} · 听错 ${result.wrongCount} · 漏听 ${result.missingCount}'
                        '${result.extraCount > 0 ? ' · 多余 ${result.extraCount}' : ''}',
                        style: TextStyle(
                            fontSize: 12, color: AppTheme.muted(context)),
                      ),
                      if (gainedXp != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: AppTheme.amber.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              '+$gainedXp XP',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 12,
                                color: Color(0xFF92400E),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: result.items.map((item) {
                final (color, textColor, label) = switch (item.status) {
                  DiffWordStatus.matched => (
                      AppTheme.emerald,
                      const Color(0xFF065F46),
                      item.expected,
                    ),
                  DiffWordStatus.wrong => (
                      AppTheme.amber,
                      const Color(0xFF92400E),
                      '${item.actual} → ${item.expected}',
                    ),
                  DiffWordStatus.missing => (
                      AppTheme.coral,
                      const Color(0xFF991B1B),
                      item.expected,
                    ),
                  DiffWordStatus.extra => (
                      AppTheme.muted(context),
                      AppTheme.muted(context),
                      '${item.actual}（多余）',
                    ),
                };
                return Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: color.withValues(alpha: 0.5)),
                  ),
                  child: Text(
                    label,
                    style: TextStyle(
                        color: textColor,
                        fontWeight: FontWeight.w700,
                        fontSize: 13),
                  ),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }
}
