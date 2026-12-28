part of '../pronunciation_screen.dart';

/// ELSA-style assessment report: overall ring, four animated bars, word
/// traffic lights, phoneme breakdown and coaching tip.
class PronunciationResultCard extends StatelessWidget {
  const PronunciationResultCard({
    super.key,
    required this.result,
    required this.isDark,
    required this.isNewBest,
    required this.lastGainedXp,
    required this.selectedWord,
    required this.onWordSelected,
  });

  final SpeechAssessmentResult result;
  final bool isDark;
  final bool isNewBest;
  final int? lastGainedXp;
  final WordEvaluation? selectedWord;
  final ValueChanged<WordEvaluation> onWordSelected;

  @override
  Widget build(BuildContext context) {
    final allPhonemes =
        result.words.expand((w) => w.phonemes).toList(growable: false);
    final greenCount =
        allPhonemes.where((p) => p.grade == PhonemeGrade.good).length;

    return Card(
      key: const ValueKey('spk-result'),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 14,
              runSpacing: 10,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                RepaintBoundary(
                  child: ScoreRing(
                      score: result.overallScore, size: 76, strokeWidth: 7),
                ),
                SizedBox(
                  width: 180,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        result.sourceLabel,
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 15,
                          color: AppTheme.ink(context),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '耗时 ${result.latencyMs}ms'
                        '${result.cefrEstimate != null ? ' · CEFR ${result.cefrEstimate}' : ''}',
                        style: TextStyle(
                            fontSize: 12, color: AppTheme.muted(context)),
                      ),
                    ],
                  ),
                ),
                if (isNewBest)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppTheme.emerald.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text(
                      '新纪录!',
                      style: TextStyle(
                        color: Color(0xFF065F46),
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                      ),
                    ),
                  ),
                if (lastGainedXp != null)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppTheme.amber.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '+$lastGainedXp XP',
                      style: const TextStyle(
                        color: Color(0xFF92400E),
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                      ),
                    ),
                  ),
              ],
            ),
            if (allPhonemes.isNotEmpty) ...[
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '音素通关进度: 已点亮 $greenCount / ${allPhonemes.length} 个绿色音素',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.ink(context),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: greenCount / allPhonemes.length),
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeOutCubic,
                  builder: (context, value, _) => LinearProgressIndicator(
                    value: value,
                    minHeight: 7,
                    color: AppTheme.emerald,
                    backgroundColor: AppTheme.border(context),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 14),
            _AnimatedScoreBar(
                label: '准确度 Accuracy', score: result.accuracyScore),
            _AnimatedScoreBar(label: '流利度 Fluency', score: result.fluencyScore),
            _AnimatedScoreBar(
                label: '完整度 Completeness', score: result.completenessScore),
            if (result.prosodyScore > 0)
              _AnimatedScoreBar(
                  label: '韵律语调 Prosody', score: result.prosodyScore)
            else
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    SizedBox(
                      width: 150,
                      child: Text(
                        '韵律语调 Prosody',
                        style: TextStyle(
                            fontSize: 12, color: AppTheme.ink(context)),
                      ),
                    ),
                    Expanded(
                      child: Text(
                        result.sourceLabel.contains('Azure')
                            ? '未开启（默认关闭以节省费用）'
                            : '暂无评分',
                        style: TextStyle(
                            fontSize: 11, color: AppTheme.muted(context)),
                      ),
                    ),
                  ],
                ),
              ),
            const Divider(height: 24),
            Text(
              '逐词评分（点击单词查看音素详情，针对薄弱词重练）',
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.bold,
                color: AppTheme.ink(context),
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: result.words.map((w) {
                final c = _gradeColor(w.grade);
                final isSelected = identical(selectedWord, w);
                return ChoiceChip(
                  selected: isSelected,
                  onSelected: (_) => onWordSelected(w),
                  label:
                      Text('${w.word} (${w.accuracyScore.toStringAsFixed(0)})'),
                  side: BorderSide(color: c),
                  backgroundColor: c.withValues(alpha: 0.12),
                  selectedColor: c.withValues(alpha: 0.26),
                  labelStyle: TextStyle(
                    fontWeight: FontWeight.w700,
                    color: AppTheme.ink(context),
                  ),
                );
              }).toList(),
            ),
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: selectedWord != null && selectedWord!.phonemes.isNotEmpty
                  ? Container(
                      key: ValueKey(selectedWord!.word),
                      width: double.infinity,
                      margin: const EdgeInsets.only(top: 14),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: isDark
                            ? const Color(0xFF182338)
                            : AppTheme.canvasLight,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppTheme.border(context)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '单词 "${selectedWord!.word}" 音素拆解：',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: AppTheme.ink(context),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 6,
                            children: selectedWord!.phonemes.map((p) {
                              final c = _gradeColor(p.grade);
                              return Chip(
                                backgroundColor: c.withValues(alpha: 0.15),
                                side: BorderSide(color: c),
                                label: Text(
                                  '${p.symbol} ${p.accuracyScore.toStringAsFixed(0)}',
                                  style: const TextStyle(
                                      fontFamily: 'monospace',
                                      fontWeight: FontWeight.w700),
                                ),
                              );
                            }).toList(),
                          ),
                        ],
                      ),
                    )
                  : const SizedBox.shrink(key: ValueKey('no-word')),
            ),
            if (result.coachingTip != null &&
                result.coachingTip!.isNotEmpty) ...[
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.brandIndigo.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                      color: AppTheme.brandIndigo.withValues(alpha: 0.25)),
                ),
                child: Text(
                  '教练建议：${result.coachingTip}',
                  style: TextStyle(
                      fontSize: 13, color: AppTheme.ink(context), height: 1.5),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _AnimatedScoreBar extends StatelessWidget {
  const _AnimatedScoreBar({required this.label, required this.score});

  final String label;
  final double score;

  @override
  Widget build(BuildContext context) {
    final normalized = (score / 100).clamp(0.0, 1.0);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          SizedBox(
            width: 150,
            child: Text(label,
                style: TextStyle(fontSize: 12, color: AppTheme.ink(context))),
          ),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: normalized),
                duration: const Duration(milliseconds: 800),
                curve: Curves.easeOutCubic,
                builder: (context, value, _) => LinearProgressIndicator(
                  value: value,
                  minHeight: 7,
                  color: AppTheme.scoreColor(score),
                  backgroundColor: AppTheme.border(context),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          SizedBox(
            width: 32,
            child: Text(
              score.toStringAsFixed(0),
              textAlign: TextAlign.end,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 12,
                color: AppTheme.scoreColor(score),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

Color _gradeColor(PhonemeGrade grade) {
  switch (grade) {
    case PhonemeGrade.good:
      return AppTheme.emerald;
    case PhonemeGrade.fair:
      return AppTheme.amber;
    case PhonemeGrade.poor:
      return AppTheme.coral;
  }
}
