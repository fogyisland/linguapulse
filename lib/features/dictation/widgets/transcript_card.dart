part of '../dictation_screen.dart';

/// Reference sentence + IPA, revealed after a dictation check so the learner
/// can compare it against what they heard.
class DictationTranscriptCard extends StatelessWidget {
  const DictationTranscriptCard({
    super.key,
    required this.text,
    required this.ipa,
  });

  final String text;
  final String ipa;

  @override
  Widget build(BuildContext context) {
    return Card(
      key: const ValueKey('transcript'),
      color: Theme.of(context).brightness == Brightness.dark
          ? const Color(0xFF182338)
          : const Color(0xFFF1F5F9),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              text,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: AppTheme.ink(context),
              ),
            ),
            if (ipa.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                ipa,
                style: const TextStyle(
                  fontFamily: 'monospace',
                  fontSize: 13,
                  color: AppTheme.brandBlue,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Collapsible list of linking / weak-form cues for the active sentence.
class DictationCuesCard extends StatelessWidget {
  const DictationCuesCard({
    super.key,
    required this.cues,
    required this.expanded,
    required this.onExpansionChanged,
  });

  final List<PhoneticCue> cues;
  final bool expanded;
  final ValueChanged<bool> onExpansionChanged;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ExpansionTile(
        initiallyExpanded: expanded,
        onExpansionChanged: onExpansionChanged,
        shape: const Border(),
        title: const Text(
          '连读 / 弱读解析（听懂的关键）',
          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
        ),
        children: cues
            .map(
              (cue) => ListTile(
                leading: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppTheme.brandBlue.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.graphic_eq,
                      color: AppTheme.brandBlue, size: 18),
                ),
                title: Text(
                  '${cue.phrase}  ${cue.ipa}',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: Text('${cue.type}：${cue.explanation}'),
              ),
            )
            .toList(),
      ),
    );
  }
}
