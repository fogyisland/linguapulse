part of '../home_screen.dart';

class _LessonCard extends StatelessWidget {
  const _LessonCard({
    super.key,
    required this.lesson,
    required this.index,
    required this.isCompleted,
    required this.isSelected,
    required this.bestScore,
    required this.onDictation,
    required this.onSpeaking,
  });

  final LessonSentence lesson;
  final int index;
  final bool isCompleted;
  final bool isSelected;
  final double? bestScore;
  final VoidCallback onDictation;
  final VoidCallback onSpeaking;

  @override
  Widget build(BuildContext context) {
    final ink = AppTheme.ink(context);
    final muted = AppTheme.muted(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Semantics(
        button: true,
        label: '${lesson.difficulty} ${lesson.category}：${lesson.text}',
        child: Card(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: BorderSide(
              color: isSelected ? AppTheme.brandBlue : AppTheme.border(context),
              width: isSelected ? 1.8 : 1,
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(
                      isCompleted
                          ? Icons.check_circle
                          : Icons.radio_button_unchecked,
                      color: isCompleted ? AppTheme.emerald : muted,
                      size: 20,
                    ),
                    const SizedBox(width: 8),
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
                            color: muted),
                      ),
                    ),
                    if (bestScore != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppTheme.scoreColor(bestScore!)
                              .withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '最佳 ${bestScore!.toStringAsFixed(0)}分',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.scoreColor(bestScore!),
                          ),
                        ),
                      ),
                    if (isSelected) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppTheme.brandBlue,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Text(
                          '当前',
                          style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: Colors.white),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  lesson.text,
                  style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: ink,
                      height: 1.35),
                ),
                const SizedBox(height: 4),
                Text(lesson.translation,
                    style: TextStyle(fontSize: 13, height: 1.35, color: muted)),
                const SizedBox(height: 12),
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
        ),
      ),
    );
  }
}
