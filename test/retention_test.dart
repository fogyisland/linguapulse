import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:lingua_pulse/core/models/learning_report.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/core/services/edge_speech_engine.dart';
import 'package:lingua_pulse/core/services/spaced_repetition.dart';

void main() {
  group('FSRS scheduler', () {
    test('initial ratings differentiate Again, Good, and Easy intervals', () {
      const base = ReviewCard(sentenceId: 's1');
      final again = FsrsScheduler.review(base, FsrsRating.again, '2026-12-28');
      final good = FsrsScheduler.review(base, FsrsRating.good, '2026-12-28');
      final easy = FsrsScheduler.review(base, FsrsRating.easy, '2026-12-28');

      expect(again.state, FsrsCardState.learning);
      expect(again.dueDate, '2026-12-28');
      expect(good.state, FsrsCardState.review);
      expect(good.intervalDays, greaterThanOrEqualTo(2));
      expect(easy.intervalDays, greaterThan(good.intervalDays));
      expect(easy.difficulty, lessThan(good.difficulty));
    });

    test('successful recall grows stability and lapse increases lapses', () {
      var card = const ReviewCard(sentenceId: 's1');
      card = FsrsScheduler.review(card, FsrsRating.good, '2026-12-01');
      final s1 = card.stability;
      card = FsrsScheduler.review(card, FsrsRating.good, card.dueDate);
      expect(card.stability, greaterThan(s1));
      expect(card.repetitions, 2);

      final lapsed = FsrsScheduler.review(card, FsrsRating.again, card.dueDate);
      expect(lapsed.state, FsrsCardState.relearning);
      expect(lapsed.lapses, 1);
      expect(lapsed.repetitions, 0);
      expect(lapsed.stability, lessThan(card.stability));
      expect(lapsed.difficulty, greaterThan(card.difficulty));
    });

    test('migrates legacy SM-2 JSON seamlessly into FSRS ReviewCard', () {
      final legacy = ReviewCard.fromJson({
        'sentenceId': 'lesson_09',
        'repetitions': 3,
        'intervalDays': 14,
        'easeFactor': 2.6,
        'dueDate': '2026-12-30',
        'lastReviewedAt': '2026-12-16',
      });
      expect(legacy.state, FsrsCardState.review);
      expect(legacy.stability, 14.0);
      expect(legacy.itemType, ReviewItemType.sentence);

      final next = FsrsScheduler.review(legacy, FsrsRating.good, '2026-12-30');
      expect(next.stability, greaterThan(14.0));
      expect(next.intervalDays, greaterThan(14));
    });
  });

  group('review card cloud merge', () {
    // Regression for the day-granularity merge flaw: device A finishes
    // good->again on a card, device B only synced the intermediate "good"
    // state (more repetitions) and pushes later. With the old counter-based
    // tie-break the intermediate state would overwrite the final one.
    const finalA = ReviewCard(
      sentenceId: 's1',
      repetitions: 0,
      lapses: 1,
      state: FsrsCardState.relearning,
      dueDate: '2026-12-28',
      lastReviewedAt: '2026-12-28',
      lastReviewedAtMs: 1700000002000,
    );
    const intermediateB = ReviewCard(
      sentenceId: 's1',
      repetitions: 1,
      state: FsrsCardState.review,
      dueDate: '2026-12-29',
      lastReviewedAt: '2026-12-28',
      lastReviewedAtMs: 1700000001000,
    );

    test('later review time beats a stale intermediate state pushed later', () {
      expect(ReviewCard.remoteWinsOver(finalA, intermediateB), isFalse);
      expect(ReviewCard.remoteWinsOver(intermediateB, finalA), isTrue);
    });

    test('identical timestamps keep the richer counters', () {
      const richer = ReviewCard(
        sentenceId: 's1',
        repetitions: 2,
        lapses: 1,
        lastReviewedAt: '2026-12-28',
        lastReviewedAtMs: 1700000001000,
      );
      expect(ReviewCard.remoteWinsOver(richer, intermediateB), isFalse);
      expect(ReviewCard.remoteWinsOver(intermediateB, richer), isTrue);
    });

    test('legacy documents without the timestamp fall back to day heuristics', () {
      const legacyLocal = ReviewCard(
        sentenceId: 's1',
        repetitions: 1,
        lastReviewedAt: '2026-12-28',
      );
      const newerDay = ReviewCard(
        sentenceId: 's1',
        repetitions: 1,
        lastReviewedAt: '2026-12-29',
      );
      const sameDayMoreReps = ReviewCard(
        sentenceId: 's1',
        repetitions: 3,
        lastReviewedAt: '2026-12-28',
      );
      expect(ReviewCard.remoteWinsOver(legacyLocal, newerDay), isTrue);
      expect(ReviewCard.remoteWinsOver(legacyLocal, sameDayMoreReps), isTrue);
      expect(ReviewCard.remoteWinsOver(sameDayMoreReps, legacyLocal), isFalse);
    });

    test('millisecond timestamp round-trips and stays omitted when unset', () {
      final json = finalA.toJson();
      expect(json['lastReviewedAtMs'], 1700000002000);
      expect(ReviewCard.fromJson(json).lastReviewedAtMs, 1700000002000);

      const legacy = ReviewCard(sentenceId: 's1');
      expect(legacy.toJson().containsKey('lastReviewedAtMs'), isFalse);
      expect(ReviewCard.fromJson(legacy.toJson()).lastReviewedAtMs, 0);
    });

    test('schedulers stamp the merge tie-breaker onto reviewed cards', () {
      final fsrs = FsrsScheduler.review(
        const ReviewCard(sentenceId: 's1'),
        FsrsRating.good,
        '2026-12-28',
        reviewedAtMs: 1700000003000,
      );
      expect(fsrs.lastReviewedAtMs, 1700000003000);

      final sm2 = Sm2Scheduler.review(
        const ReviewCard(sentenceId: 's1'),
        4,
        '2026-12-28',
        reviewedAtMs: 1700000004000,
      );
      expect(sm2.lastReviewedAtMs, 1700000004000);
    });
  });

  group('SM-2 scheduler', () {
    test('first success schedules a 1-day interval', () {
      const card = ReviewCard(sentenceId: 's1');
      final next = Sm2Scheduler.review(card, 4, '2026-12-23');
      expect(next.repetitions, 1);
      expect(next.intervalDays, 1);
      expect(next.dueDate, '2026-12-24');
    });

    test('second success jumps to the 6-day interval', () {
      final card = Sm2Scheduler.review(
        const ReviewCard(sentenceId: 's1'),
        4,
        '2026-12-23',
      );
      final next = Sm2Scheduler.review(card, 4, '2026-12-24');
      expect(next.repetitions, 2);
      expect(next.intervalDays, 6);
      expect(next.dueDate, '2026-12-30');
    });

    test('failure resets to re-learning tomorrow', () {
      const mature = ReviewCard(
        sentenceId: 's1',
        repetitions: 5,
        intervalDays: 24,
        easeFactor: 2.5,
      );
      final next = Sm2Scheduler.review(mature, 1, '2026-12-23');
      expect(next.repetitions, 0);
      expect(next.intervalDays, 1);
      expect(next.dueDate, '2026-12-23');
      expect(next.easeFactor, lessThan(2.5));
      expect(next.easeFactor, greaterThanOrEqualTo(1.3));
    });

    test('quality maps from score bands', () {
      expect(Sm2Scheduler.qualityFromScore(96), 5);
      expect(Sm2Scheduler.qualityFromScore(86), 4);
      expect(Sm2Scheduler.qualityFromScore(76), 3);
      expect(Sm2Scheduler.qualityFromScore(61), 2);
      expect(Sm2Scheduler.qualityFromScore(41), 1);
      expect(Sm2Scheduler.qualityFromScore(10), 0);
    });

    test('long successful streaks grow by ease factor', () {
      var card = const ReviewCard(sentenceId: 's1');
      var day = '2026-12-01';
      // Seven consecutive perfect reviews.
      for (var i = 0; i < 7; i++) {
        card = Sm2Scheduler.review(card, 5, day);
        day = card.dueDate;
      }
      expect(card.intervalDays, greaterThan(6));
      expect(card.easeFactor, greaterThanOrEqualTo(2.5));
    });
  });

  group('Weekly report', () {
    Map<String, int> activityWith(List<(String, int)> entries) =>
        Map.fromEntries(entries.map((e) => MapEntry(e.$1, e.$2)));

    test('up trend computes percent change vs last week', () {
      final now = DateTime(2026, 12, 23); // Wednesday
      final report = buildWeeklyReport(
        activityByDate: activityWith([
          ('2026-12-23', 60),
          ('2026-12-22', 40),
          ('2026-12-21', 50),
          ('2026-12-16', 20),
        ]),
        dailyGoalXp: 50,
        now: now,
      );
      expect(report.thisWeekXp, 150);
      expect(report.lastWeekXp, 20);
      expect(report.trend, 'up');
      expect(report.changePercent, 650);
      expect(report.goalDaysThisWeek, 2);
      expect(report.bestDay?.xp, 60);
      expect(report.takeaway, contains('势头很好'));
    });

    test('down trend and active-day counts', () {
      final now = DateTime(2026, 12, 23);
      // This week runs 12-17 .. 12-23 (oldest first); last week 12-10 .. 12-16.
      final report = buildWeeklyReport(
        activityByDate: activityWith([
          ('2026-12-23', 20), // this week (today)
          ('2026-12-10', 80), // last week
          ('2026-12-11', 60), // last week
        ]),
        dailyGoalXp: 50,
        now: now,
      );
      expect(report.thisWeekXp, 20);
      expect(report.lastWeekXp, 140);
      expect(report.trend, 'down');
      expect(report.activeDaysThisWeek, 1);
      expect(report.goalDaysThisWeek, 0);
      expect(report.takeaway, contains('找回节奏'));
    });

    test('no baseline yet -> flat with no percent', () {
      final now = DateTime(2026, 12, 23);
      final report = buildWeeklyReport(
        activityByDate: activityWith([('2026-12-23', 40)]),
        dailyGoalXp: 50,
        now: now,
      );
      expect(report.trend, 'flat');
      expect(report.changePercent, isNull);
      expect(report.hasAnyActivity, isTrue);
    });

    test('month grid pads weekday columns and covers 30 days', () {
      final now = DateTime(2026, 12, 23);
      final grid = buildMonthGrid(
        activityByDate: activityWith([('2026-12-23', 40)]),
        now: now,
      );
      final cells = grid.expand((r) => r).toList();
      final real = cells.where((c) => c.xp >= 0).length;
      expect(real, 30);
      // First cell is the weekday padding for Dec 23 (Wednesday -> 2 pads).
      expect(cells.first.xp, -1);
      expect(grid.last.length, 7);
      // Today is the last real cell.
      final today = cells.lastWhere((c) => c.xp >= 0);
      expect(today.date.day, 23);
      expect(today.xp, 40);
    });
  });

  group('Achievements', () {
    test('unlock thresholds evaluate from progress stats', () {
      final list = evaluateAchievements(
        streakDays: 7,
        totalXp: 1200,
        masteredSentences: 6,
        totalReviews: 12,
        newBestCount: 6,
      );
      final byId = {for (final a in list) a.id: a};
      expect(byId['streak_7']!.unlocked, isTrue);
      expect(byId['streak_3']!.unlocked, isTrue);
      expect(byId['streak_30']!.unlocked, isFalse);
      expect(byId['xp_1000']!.unlocked, isTrue);
      expect(byId['review_10']!.unlocked, isTrue);
      expect(byId['best_5']!.unlocked, isTrue);
      expect(byId['master_20']!.unlocked, isFalse);
    });
  });

  group('AppState integration', () {
    test('training schedules FSRS reviews and feeds due-review queue', () {
      final state = AppState();
      expect(state.dueReviewCount, 0);

      state.recordDictationOutcome(sentenceId: 'lesson_01', accuracyPercent: 90);
      expect(state.totalReviewCount, 1);
      // First Good review -> FSRS schedules ~3 days ahead, not yet due today.
      final card = state.reviewCards.single;
      expect(card.sentenceId, 'lesson_01');
      expect(card.itemType, ReviewItemType.sentence);
      expect(card.intervalDays, greaterThanOrEqualTo(1));
      expect(card.stability, greaterThan(0));

      // Force the card due today to simulate a due review.
      state.debugForceDueToday('lesson_01');
      expect(state.dueReviewCount, 1);
      expect(state.dueReviewLessons.first.id, 'lesson_01');
    });

    test('new-best speaking attempts feed the best_5 achievement', () {
      final state = AppState();
      for (var i = 0; i < 5; i++) {
        state.recordPronunciationOutcome(
          sentenceId: 'lesson_0${i + 1}',
          overallScore: (85 + i).toDouble(),
        );
      }
      expect(state.newBestCount, 5);
      final best = state.achievements.firstWhere((a) => a.id == 'best_5');
      expect(best.unlocked, isTrue);
    });

    test('FSRS review cards persist across AppState restarts', () async {
      TestWidgetsFlutterBinding.ensureInitialized();
      SharedPreferences.setMockInitialValues({});
      final first = AppState();
      first.recordDictationOutcome(sentenceId: 'lesson_01', accuracyPercent: 92);
      await Future<void>.delayed(const Duration(milliseconds: 20));
      expect(first.reviewCards.length, 1);
      final expectedInterval = first.reviewCards.single.intervalDays;

      final second = AppState();
      await second.init();
      expect(second.totalReviewCount, 1);
      expect(second.reviewCards.single.sentenceId, 'lesson_01');
      expect(second.reviewCards.single.intervalDays, expectedInterval);
      expect(second.reviewCards.single.stability, greaterThan(0));
    });

    test('AppState unifies FSRS scheduling across sentences, wordbook, and vocab', () {
      final state = AppState();
      state.recordDictationOutcome(sentenceId: 'lesson_01', accuracyPercent: 85);
      state.recordWordbookReview(word: 'Quarterly', accuracyPercent: 50);
      state.recordVocabularyReview(word: 'inevitable', accuracyPercent: 96);

      expect(state.totalReviewCount, 3);
      // Wordbook entry scored 50% (Again) -> due immediately today.
      expect(state.dueWordbookCards.length, 1);
      expect(state.dueWordbookCards.single.label, 'Quarterly');
      // Vocab entry scored 96% (Easy) -> scheduled well in the future.
      final vocab = state.reviewCards
          .firstWhere((c) => c.itemType == ReviewItemType.vocab);
      expect(vocab.intervalDays, greaterThan(7));
      expect(state.dueVocabCards, isEmpty);
      expect(state.totalDueReviewCount, 1);
    });

    test('EdgeSpeechEngine DP alignment tolerates omitted words without shifting', () {
      final result = EdgeSpeechEngine.scoreTranscriptLocally(
        referenceText: 'Could you walk me through the quarterly report',
        recognizedText: 'Could you walk through the quarterly report',
      );
      final byWord = {for (final w in result.words) w.word: w};
      expect(byWord['me']?.errorType, 'Omission');
      expect(byWord['through']?.accuracyScore, 100);
      expect(byWord['quarterly']?.accuracyScore, 100);
      expect(byWord['report']?.accuracyScore, 100);
    });
  });
}
