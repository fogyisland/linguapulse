import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/models/review_card.dart';
import 'package:lingua_pulse/core/services/word_sprint_ordering.dart';
import 'package:lingua_pulse/core/services/word_sprint_service.dart';

WordSprintEntry entry(String word) => WordSprintEntry(word: word);

void main() {
  group('smartOrderWordSprintItems', () {
    final words = List.generate(24, (i) => 'w${i.toString().padLeft(2, '0')}');
    final items = words.map(entry).toList();

    ReviewCard? mixedLookup(String key) {
      if (key == 'vocab:w00') {
        // 答错 bucket: lapses > 0 with a poor error rate.
        return ReviewCard(
          sentenceId: key,
          itemType: ReviewItemType.vocab,
          repetitions: 2,
          lapses: 3,
          dueDate: '2027-01-01',
          lastReviewedAt: '2026-12-31',
        );
      }
      if (key == 'vocab:w01') {
        // 已掌握 bucket: reviewed, no lapses.
        return ReviewCard(
          sentenceId: key,
          itemType: ReviewItemType.vocab,
          repetitions: 4,
          lapses: 0,
          dueDate: '2026-12-30',
          lastReviewedAt: '2026-12-29',
        );
      }
      return null; // everything else is 新词
    }

    test('returns a permutation of the input for mixed card states', () {
      final ordered =
          smartOrderWordSprintItems(items, cardLookup: mixedLookup, rng: Random(7));
      expect(ordered.length, items.length);
      expect(
        ordered.map((e) => e.word).toSet(),
        items.map((e) => e.word).toSet(),
      );
    });

    test('same seed reproduces the order, another seed reshuffles it', () {
      ReviewCard? noCards(String _) => null;
      final first =
          smartOrderWordSprintItems(items, cardLookup: noCards, rng: Random(11));
      final second =
          smartOrderWordSprintItems(items, cardLookup: noCards, rng: Random(11));
      final third =
          smartOrderWordSprintItems(items, cardLookup: noCards, rng: Random(12));
      expect(first.map((e) => e.word), second.map((e) => e.word));
      expect(
        first.map((e) => e.word).join(','),
        isNot(third.map((e) => e.word).join(',')),
      );
    });

    test('drained buckets hand their weight to the rest', () {
      final single = [entry('solo')];
      ReviewCard? failedCard(String key) => ReviewCard(
            sentenceId: key,
            itemType: ReviewItemType.vocab,
            repetitions: 1,
            lapses: 1,
            dueDate: '2027-01-05',
            lastReviewedAt: '2027-01-01',
          );
      final ordered =
          smartOrderWordSprintItems(single, cardLookup: failedCard, rng: Random(3));
      expect(ordered.map((e) => e.word), ['solo']);
    });

    test('failed words keep worst-error-rate-first priority within runs', () {
      // Two failed words and nothing else: the interleave can only draw
      // from that bucket, so the deterministic priority order shows up.
      final pair = [entry('aaa'), entry('bbb')];
      ReviewCard? lookup(String key) => ReviewCard(
            sentenceId: key,
            itemType: ReviewItemType.vocab,
            repetitions: 1,
            lapses: key == 'vocab:aaa' ? 1 : 5,
            dueDate: '2027-01-05',
            lastReviewedAt: '2027-01-01',
          );
      final ordered =
          smartOrderWordSprintItems(pair, cardLookup: lookup, rng: Random(5));
      // bbb (5/6 error rate) must lead aaa (1/2).
      expect(ordered.map((e) => e.word), ['bbb', 'aaa']);
    });
  });
}
