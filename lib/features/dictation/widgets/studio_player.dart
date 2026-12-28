part of '../dictation_screen.dart';

/// Dark studio player for the dictation drill: engine badge, translation,
/// animated waveform, playback controls and the speed selector.
class DictationStudioPlayer extends StatelessWidget {
  const DictationStudioPlayer({
    super.key,
    required this.translation,
    required this.engineLabel,
    required this.isPlaying,
    required this.loopAudio,
    required this.playbackSpeed,
    required this.waveAnimation,
    required this.onTogglePlay,
    required this.onToggleLoop,
    required this.onSpeedChanged,
  });

  final String translation;
  final String engineLabel;
  final bool isPlaying;
  final bool loopAudio;
  final double playbackSpeed;
  final Animation<double> waveAnimation;
  final VoidCallback onTogglePlay;
  final ValueChanged<bool> onToggleLoop;
  final ValueChanged<double> onSpeedChanged;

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
              Expanded(
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    engineLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.85),
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilterChip(
                label: Text(
                  '单句循环',
                  style: TextStyle(
                    color: loopAudio ? AppTheme.inkPrimary : Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                selected: loopAudio,
                selectedColor: AppTheme.amber,
                backgroundColor: Colors.white.withValues(alpha: 0.1),
                side: BorderSide(color: Colors.white.withValues(alpha: 0.2)),
                checkmarkColor: AppTheme.inkPrimary,
                onSelected: (v) {
                  AppHaptics.selection();
                  onToggleLoop(v);
                },
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            translation,
            style: const TextStyle(
                color: Colors.white, fontSize: 16, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 16),

          // Animated Waveform Equalizer
          RepaintBoundary(
            child: SizedBox(
              height: 38,
              child: AnimatedBuilder(
                animation: waveAnimation,
                builder: (context, _) {
                  return Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: List.generate(28, (i) {
                      final phase =
                          (waveAnimation.value * 2 * math.pi) + (i * 0.45);
                      final bell =
                          0.35 + 0.65 * math.sin(math.pi * (i + 0.5) / 28);
                      final height = isPlaying
                          ? 6.0 + 28.0 * bell * ((math.sin(phase) + 1) / 2)
                          : 5.0 + (i % 4) * 3.0;
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 120),
                        width: 5,
                        height: height,
                        decoration: BoxDecoration(
                          color: isPlaying
                              ? const Color(0xFF38BDF8)
                              : Colors.white.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(4),
                        ),
                      );
                    }),
                  );
                },
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Play button + speed selector
          Row(
            children: [
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor:
                      isPlaying ? AppTheme.coral : AppTheme.brandBlue,
                  foregroundColor: Colors.white,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                ),
                onPressed: onTogglePlay,
                icon: Icon(isPlaying ? Icons.stop : Icons.play_arrow),
                label: Text(isPlaying ? '停止播放' : '精听播放'),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [0.5, 0.75, 1.0, 1.25, 1.5].map((spd) {
                      final selected = playbackSpeed == spd;
                      return Expanded(
                        child: Semantics(
                          button: true,
                          selected: selected,
                          label: '语速 ${spd}x',
                          child: GestureDetector(
                            onTap: () => onSpeedChanged(spd),
                            child: Container(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              decoration: BoxDecoration(
                                color: selected
                                    ? Colors.white
                                    : Colors.transparent,
                                borderRadius: BorderRadius.circular(9),
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                '${spd}x',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: selected
                                      ? AppTheme.inkPrimary
                                      : Colors.white70,
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
