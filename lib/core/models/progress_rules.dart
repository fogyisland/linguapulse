import 'dart:math';

import 'lesson_item.dart';

/// Result of applying a training outcome to the local progress snapshot.
class ProgressOutcome {
  const ProgressOutcome({
    required this.progress,
    required this.gainedXp,
    this.isNewBest = false,
  });

  /// The updated snapshot.
  final UserProgress progress;

  /// XP earned by this attempt.
  final int gainedXp;

  /// True when a new personal best was reached (speaking only).
  final bool isNewBest;
}

/// Pure rules for the optimistic on-device progress update.
///
/// The cloud re-derives the authoritative progress from the attempt log;
/// these rules only exist so the phone can react instantly (XP counter,
/// combo, quest ticks) before the next synchronization returns.
class ProgressRules {
  const ProgressRules._();

  /// Applies a dictation result (accuracy 0-100).
  static ProgressOutcome afterDictation(
    UserProgress current, {
    required String sentenceId,
    required double accuracyPercent,
  }) {
    final isSuccess = accuracyPercent >= 80;
    final nextCombo = isSuccess ? current.comboCount + 1 : 0;
    final baseXp = isSuccess ? 15 : 5;
    final gainedXp = (baseXp * current.comboMultiplier).round();

    final completed = {...current.completedSentenceIds};
    final review = {...current.reviewSentenceIds};
    if (isSuccess) {
      completed.add(sentenceId);
      review.remove(sentenceId);
    } else {
      review.add(sentenceId);
    }

    final quests = current.dailyQuests.map((q) {
      if (q.id == 'quest_dictation' && !q.isCompleted) {
        return q.copyWith(currentCount: q.currentCount + 1);
      }
      if (q.id == 'quest_combo' && isSuccess && !q.isCompleted) {
        return q.copyWith(currentCount: max(q.currentCount, nextCombo));
      }
      return q;
    }).toList();

    return ProgressOutcome(
      progress: _withXp(
        current,
        gainedXp: gainedXp,
        comboCount: nextCombo,
        completedSentenceIds: completed,
        reviewSentenceIds: review,
        dailyQuests: quests,
      ),
      gainedXp: gainedXp,
    );
  }

  /// Applies a speaking result (overall score 0-100).
  static ProgressOutcome afterSpeaking(
    UserProgress current, {
    required String sentenceId,
    required double overallScore,
  }) {
    final isSuccess = overallScore >= 80;
    final previousBest = current.bestScoresBySentence[sentenceId] ?? 0.0;
    final isNewBest = overallScore > previousBest;
    final nextCombo = isSuccess ? current.comboCount + 1 : 0;
    final baseXp = (isSuccess ? 20 : 10) + (isNewBest ? 10 : 0);
    final gainedXp = (baseXp * current.comboMultiplier).round();

    final bestScores = Map<String, double>.from(current.bestScoresBySentence);
    if (isNewBest) {
      bestScores[sentenceId] = overallScore;
    }

    final completed = {...current.completedSentenceIds};
    final review = {...current.reviewSentenceIds};
    if (isSuccess) {
      completed.add(sentenceId);
      review.remove(sentenceId);
    } else {
      review.add(sentenceId);
    }

    final quests = current.dailyQuests.map((q) {
      if (q.id == 'quest_speaking' && isSuccess && !q.isCompleted) {
        return q.copyWith(currentCount: q.currentCount + 1);
      }
      if (q.id == 'quest_combo' && isSuccess && !q.isCompleted) {
        return q.copyWith(currentCount: max(q.currentCount, nextCombo));
      }
      return q;
    }).toList();

    return ProgressOutcome(
      progress: _withXp(
        current,
        gainedXp: gainedXp,
        comboCount: nextCombo,
        completedSentenceIds: completed,
        reviewSentenceIds: review,
        bestScoresBySentence: bestScores,
        dailyQuests: quests,
      ),
      gainedXp: gainedXp,
      isNewBest: isNewBest,
    );
  }

  static UserProgress _withXp(
    UserProgress current, {
    required int gainedXp,
    required int comboCount,
    required Set<String> completedSentenceIds,
    required Set<String> reviewSentenceIds,
    required List<DailyQuest> dailyQuests,
    Map<String, double>? bestScoresBySentence,
  }) {
    final nextPromote = max(0, current.xpToPromote - gainedXp);
    final promoted = current.xpToPromote > 0 && nextPromote == 0;
    final today = UserProgress.formatDate(DateTime.now());
    final activity = Map<String, int>.from(current.activityByDate);
    activity[today] = (activity[today] ?? 0) + gainedXp;

    return current.copyWith(
      totalXp: current.totalXp + gainedXp,
      todayXp: current.todayXp + gainedXp,
      comboCount: comboCount,
      xpToPromote: nextPromote,
      leagueRank:
          promoted ? max(1, current.leagueRank - 1) : current.leagueRank,
      completedSentenceIds: completedSentenceIds,
      reviewSentenceIds: reviewSentenceIds,
      bestScoresBySentence: bestScoresBySentence ?? current.bestScoresBySentence,
      dailyQuests: dailyQuests,
      activityByDate: activity,
    );
  }
}
