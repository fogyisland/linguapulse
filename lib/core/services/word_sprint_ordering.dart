import 'dart:math';

import '../models/review_card.dart';
import 'word_sprint_service.dart';

/// Smart session ordering for the word sprint, ported from the web portal
/// (`wsSmartOrderItems` + `wsInterleaveByWeight`):
///
/// 1. Every word is bucketed by its FSRS card state — 新词 (never
///    reviewed), 答错 (lapses > 0, worst error rate first) and 已掌握
///    (all correct, most overdue first).
/// 2. The buckets are interleaved into one queue; every slot draws a
///    bucket with probability 7/10 : 2/10 : 1/10, so the mix lands at
///    random positions instead of blocked runs. A drained bucket hands
///    its weight to the rest, so a profile without history still yields
///    every word exactly once.
///
/// 新词 are additionally shuffled, so every entry into the sprint
/// presents the words in a different sequence — the server returns a
/// fixed word-list order and simply keeping it verbatim made every
/// session walk the catalogue the same way.
List<WordSprintEntry> smartOrderWordSprintItems(
  List<WordSprintEntry> items, {
  required ReviewCard? Function(String key) cardLookup,
  Random? rng,
}) {
  final random = rng ?? Random();
  final fresh = <WordSprintEntry>[];
  final failed = <({WordSprintEntry item, double errorRate, int lapses})>[];
  final mastered =
      <({WordSprintEntry item, String dueDate, String reviewedAt})>[];

  for (final item in items) {
    final word = item.word.trim().toLowerCase();
    if (word.isEmpty) continue;
    final card = cardLookup('vocab:$word') ?? cardLookup('wordbook:$word');
    if (card == null || card.lastReviewedAt.isEmpty) {
      fresh.add(item);
      continue;
    }
    final attempts = card.repetitions + card.lapses;
    final errorRate = attempts > 0 ? card.lapses / attempts : 1.0;
    if (card.lapses > 0) {
      failed.add((item: item, errorRate: errorRate, lapses: card.lapses));
    } else {
      mastered.add((
        item: item,
        dueDate: card.dueDate,
        reviewedAt: card.lastReviewedAt,
      ));
    }
  }

  // 新词 have no priority signal — pure shuffle. 答错 lead with the worst
  // error rate and 已掌握 lead with the most overdue card, mirroring the
  // portal's deterministic bucket order; the weighted interleave below
  // still varies their positions from session to session.
  fresh.shuffle(random);
  failed.sort((a, b) {
    final byRate = b.errorRate.compareTo(a.errorRate);
    if (byRate != 0) return byRate;
    final byLapses = b.lapses.compareTo(a.lapses);
    if (byLapses != 0) return byLapses;
    return a.item.word.compareTo(b.item.word);
  });
  mastered.sort((a, b) {
    final byDue = a.dueDate.compareTo(b.dueDate);
    if (byDue != 0) return byDue;
    final byReviewed = a.reviewedAt.compareTo(b.reviewedAt);
    if (byReviewed != 0) return byReviewed;
    return a.item.word.compareTo(b.item.word);
  });

  return interleaveWordSprintBuckets(
    buckets: [
      (weight: 7, queue: fresh),
      (weight: 2, queue: [for (final f in failed) f.item]),
      (weight: 1, queue: [for (final m in mastered) m.item]),
    ],
    rng: random,
  );
}

/// Weighted interleaving (portal `wsInterleaveByWeight`): every slot draws
/// a bucket with probability [bucket.weight]/total; a drained bucket hands
/// its weight to the rest.
List<WordSprintEntry> interleaveWordSprintBuckets({
  required List<({int weight, List<WordSprintEntry> queue})> buckets,
  required Random rng,
}) {
  final ordered = <WordSprintEntry>[];
  for (;;) {
    var totalWeight = 0;
    for (final bucket in buckets) {
      if (bucket.queue.isNotEmpty) totalWeight += bucket.weight;
    }
    if (totalWeight == 0) break;
    var roll = rng.nextDouble() * totalWeight;
    List<WordSprintEntry>? chosen;
    for (final bucket in buckets) {
      if (bucket.queue.isEmpty) continue;
      roll -= bucket.weight;
      if (roll < 0) {
        chosen = bucket.queue;
        break;
      }
    }
    chosen ??= buckets.firstWhere((b) => b.queue.isNotEmpty).queue;
    ordered.add(chosen.removeAt(0));
  }
  return ordered;
}
