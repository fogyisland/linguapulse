part of '../pronunciation_screen.dart';

/// Dark focus studio: target sentence, IPA, translation, model playback and
/// recording replay.
class PronunciationStudioCard extends StatelessWidget {
  const PronunciationStudioCard({
    super.key,
    required this.text,
    required this.ipa,
    required this.translation,
    required this.difficultyLabel,
    required this.difficultyColor,
    required this.comboLabel,
    required this.isPlayingModel,
    required this.isReplaying,
    required this.hasRecording,
    required this.onPlayModel,
    required this.onReplay,
  });

  final String text;
  final String ipa;
  final String translation;
  final String difficultyLabel;
  final Color difficultyColor;
  final String? comboLabel;
  final bool isPlayingModel;
  final bool isReplaying;
  final bool hasRecording;
  final VoidCallback onPlayModel;
  final VoidCallback onReplay;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppTheme.studioDark, AppTheme.studioSlate],
        ),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: difficultyColor.withValues(alpha: 0.28),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  difficultyLabel,
                  style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12,
                      fontWeight: FontWeight.w700),
                ),
              ),
              const Spacer(),
              if (comboLabel != null)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppTheme.amber,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    comboLabel!,
                    style: const TextStyle(
                      color: AppTheme.inkPrimary,
                      fontWeight: FontWeight.w800,
                      fontSize: 11,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            text,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w700,
              height: 1.4,
            ),
          ),
          if (ipa.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              ipa,
              style: const TextStyle(
                  fontFamily: 'monospace',
                  fontSize: 13,
                  color: Color(0xFF38BDF8)),
            ),
          ],
          const SizedBox(height: 6),
          Text(
            translation,
            style: TextStyle(
                fontSize: 14, color: Colors.white.withValues(alpha: 0.78)),
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: Colors.white,
                  side: BorderSide(color: Colors.white.withValues(alpha: 0.28)),
                ),
                onPressed: onPlayModel,
                icon: Icon(
                    isPlayingModel ? Icons.stop : Icons.volume_up_outlined,
                    size: 18),
                label: Text(isPlayingModel ? '停止示范' : '听示范朗读'),
              ),
              if (hasRecording)
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF34D399),
                    side: BorderSide(
                        color: const Color(0xFF34D399).withValues(alpha: 0.5)),
                  ),
                  onPressed: onReplay,
                  icon: Icon(isReplaying ? Icons.stop : Icons.replay, size: 18),
                  label: Text(isReplaying ? '停止回放' : '回放我的录音'),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
