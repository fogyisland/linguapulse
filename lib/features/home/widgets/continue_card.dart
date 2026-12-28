part of '../home_screen.dart';

/// Current lesson card inside the "今日计划" chapter: shows the sentence the
/// learner is on and the two steps of the input -> output loop.
class _ContinueCard extends StatelessWidget {
  const _ContinueCard({
    required this.lesson,
    required this.index,
    required this.total,
    required this.onDictation,
    required this.onSpeaking,
  });

  final LessonSentence lesson;
  final int index;
  final int total;
  final VoidCallback onDictation;
  final VoidCallback onSpeaking;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const _IconBadge(
                  icon: Icons.play_arrow_rounded,
                  color: AppTheme.emerald,
                  size: 40,
                  iconSize: 26,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '继续学习 · 第 ${index + 1}/$total 句',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.6,
                          color: AppTheme.muted(context),
                        ),
                      ),
                      const SizedBox(height: 5),
                      Row(
                        children: [
                          _DifficultyTag(label: lesson.difficulty),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              lesson.category,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: AppTheme.muted(context),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              lesson.text,
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                height: 1.4,
                color: AppTheme.ink(context),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              lesson.translation,
              style: TextStyle(
                fontSize: 13,
                height: 1.4,
                color: AppTheme.muted(context),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 12),
                    ),
                    onPressed: onDictation,
                    icon: const Icon(Icons.headphones, size: 17),
                    label: const Text('1. 精听听写'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppTheme.brandBlue,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 12),
                    ),
                    onPressed: onSpeaking,
                    icon: const Icon(Icons.mic, size: 17),
                    label: const Text('2. 口音评测'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
