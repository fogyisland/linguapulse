part of '../home_screen.dart';

/// The "Today" hero: one glance, one action.
///
/// Priority order (mirrors Duolingo / Elevate home):
///   1. Due reviews   — memory pressure, highest retention value
///   2. Continue      — resume where the learner stopped
///   3. Daily goal    — visible progress ring
/// The hero owns the single primary CTA of the home feed; all other cards
/// below are supporting actions grouped under section headers.
class _TodayHero extends StatelessWidget {
  const _TodayHero({
    required this.appState,
    required this.onStartReview,
    required this.onContinue,
    this.onOpenDictation,
  });

  final AppState appState;
  final VoidCallback onStartReview;
  final VoidCallback? onContinue;
  final VoidCallback? onOpenDictation;

  @override
  Widget build(BuildContext context) {
    final progress = appState.progress;
    final dueCount = appState.dueReviewCount;
    final wordDue = appState.dueWordbookCards.length + appState.dueVocabCards.length;
    final totalDue = appState.totalDueReviewCount;
    final hasToday = appState.hasTodayPractice;
    final goalProgress = progress.dailyProgress;
    final goalMet = progress.todayXp >= progress.dailyGoalXp;

    // Decide the single primary action.
    final String ctaLabel;
    final IconData ctaIcon;
    final VoidCallback ctaAction;
    final bool isUrgent;
    if (dueCount > 0) {
      ctaLabel = wordDue > 0
          ? '开始今日复习（$dueCount 句 · $wordDue 词）'
          : '开始今日复习（$dueCount 句到期）';
      ctaIcon = Icons.psychology_rounded;
      ctaAction = onStartReview;
      isUrgent = true;
    } else if (hasToday) {
      ctaLabel = '继续今日一练';
      ctaIcon = Icons.play_arrow_rounded;
      ctaAction = onContinue ?? onOpenDictation ?? () {};
      isUrgent = false;
    } else {
      ctaLabel = '开始今日训练';
      ctaIcon = Icons.bolt_rounded;
      ctaAction = onOpenDictation ?? () {};
      isUrgent = false;
    }

    final headline = totalDue > 0
        ? '今天有 $totalDue 项 FSRS 待复习'
        : goalMet
            ? '今日目标已达成'
            : '今天学一点，胜过明天补';
    final subline = totalDue > 0
        ? '包含 $dueCount 个句子与 $wordDue 个生词/词汇，趁记忆还没溜走巩固一下'
        : '保持连续打卡，词汇和语感会一起长大';

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppTheme.studioDark, Color(0xFF1E3A8A)],
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: AppTheme.brandIndigo.withValues(alpha: 0.24),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              _TodayChip(
                icon: Icons.local_fire_department_rounded,
                color: const Color(0xFFFB923C),
                text: '连续 ${progress.streakDays} 天',
              ),
              const Spacer(),
              if (progress.comboCount > 0)
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppTheme.amber,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    '${progress.comboCount} 连击 ×${progress.comboMultiplier}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.inkPrimary,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      headline,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.3,
                        height: 1.3,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      subline,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.75),
                        fontSize: 13,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              _GoalRing(progress: goalProgress, goalMet: goalMet),
            ],
          ),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor:
                    isUrgent ? const Color(0xFFEA580C) : Colors.white,
                foregroundColor:
                    isUrgent ? Colors.white : AppTheme.studioDark,
                padding: const EdgeInsets.symmetric(vertical: 16),
                textStyle: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
              onPressed: () {
                AppHaptics.light();
                ctaAction();
              },
              icon: Icon(ctaIcon),
              label: Text(ctaLabel),
            ),
          ),
          const SizedBox(height: 12),
          Text.rich(
            TextSpan(
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.75),
                fontSize: 12,
                height: 1.35,
              ),
              children: [
                TextSpan(
                  text: '${progress.todayXp} / ${progress.dailyGoalXp} XP',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                const TextSpan(text: '  ·  再获 '),
                TextSpan(text: '${progress.xpToPromote} XP'),
                const TextSpan(text: ' 晋级'),
              ],
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
}

class _GoalRing extends StatelessWidget {
  const _GoalRing({required this.progress, required this.goalMet});

  final double progress;
  final bool goalMet;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 72,
      height: 72,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: progress.clamp(0.0, 1.0)),
        duration: const Duration(milliseconds: 800),
        curve: Curves.easeOutCubic,
        builder: (context, value, _) {
          return Stack(
            alignment: Alignment.center,
            children: [
              SizedBox.expand(
                child: CircularProgressIndicator(
                  value: 1,
                  strokeWidth: 7,
                  color: Colors.white.withValues(alpha: 0.15),
                ),
              ),
              SizedBox.expand(
                child: CircularProgressIndicator(
                  value: value,
                  strokeWidth: 7,
                  strokeCap: StrokeCap.round,
                  color: goalMet
                      ? AppTheme.emerald
                      : const Color(0xFF38BDF8),
                ),
              ),
              Icon(
                goalMet ? Icons.check : Icons.bolt,
                color: goalMet ? AppTheme.emerald : Colors.white,
                size: 28,
              ),
            ],
          );
        },
      ),
    );
  }
}

class _TodayChip extends StatelessWidget {
  const _TodayChip({
    required this.icon,
    required this.color,
    required this.text,
  });

  final IconData icon;
  final Color color;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 16),
          const SizedBox(width: 4),
          Text(
            text,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
