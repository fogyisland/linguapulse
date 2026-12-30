import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORDBOOK_MAX,
  mergeWordbookEntries,
  normalizeWordbookEntry,
  normalizeWordbookList,
  wordbookView,
} from '../src/wordbook.js';

test('wordbook: normalize drops malformed entries and canonicalizes fields', () => {
  assert.equal(normalizeWordbookEntry(null), null);
  assert.equal(normalizeWordbookEntry('word'), null);
  assert.equal(normalizeWordbookEntry({ word: 'A' }), null, 'single char is too short');
  assert.equal(normalizeWordbookEntry({ word: '' }), null);
  assert.equal(normalizeWordbookEntry({ word: '你好' }), null, 'non-latin words are rejected');

  const entry = normalizeWordbookEntry({
    word: '  Apple   Pie ',
    mistakes: 0,
    lastAt: 'not-a-date',
    mastered: 'yes',
  });
  assert.ok(entry);
  assert.equal(entry.word, 'apple pie');
  assert.equal(entry.mistakes, 1, 'mistakes clamps to >= 1');
  assert.ok(/^\d{4}-\d{2}-\d{2}T/.test(entry.lastAt), 'invalid date falls back to now');
  assert.equal(entry.mastered, false, 'mastered must be exactly true');
  assert.equal(entry.masteredAt, '');
  assert.equal(entry.dueDate, '');

  const mastered = normalizeWordbookEntry({
    word: "don't",
    mistakes: 12,
    lastAt: '2026-12-30T01:02:03.000Z',
    mastered: true,
    dueDate: '2026-12-31T00:00:00.000Z',
  });
  assert.equal(mastered.word, "don't", 'apostrophes and hyphens are valid word characters');
  assert.equal(mastered.mastered, true);
  assert.ok(mastered.masteredAt, 'mastered entries get a default masteredAt');
  assert.equal(mastered.dueDate, '2026-12-31T00:00:00.000Z');

  const clamped = normalizeWordbookEntry({ word: 'overflow', mistakes: 999999 });
  assert.equal(clamped.mistakes, 99999);
});

test('wordbook: normalizeWordbookList dedupes by word and caps the size', () => {
  const list = normalizeWordbookList([
    { word: 'apple', mistakes: 1, lastAt: '2026-01-01T00:00:00.000Z' },
    { word: 'APPLE', mistakes: 3, lastAt: '2026-02-01T00:00:00.000Z' },
    { word: 'bad!', mistakes: 1, lastAt: '2026-02-01T00:00:00.000Z' },
    42,
  ]);
  assert.equal(list.length, 1);
  assert.equal(list[0].word, 'apple');
  assert.equal(list[0].mistakes, 3, 'in-payload duplicates fold with max mistakes');
  assert.equal(list[0].lastAt, '2026-02-01T00:00:00.000Z', 'in-payload duplicates keep the newer date');

  const flood = normalizeWordbookList(
    Array.from({ length: WORDBOOK_MAX + 50 }, (_, i) => ({
      word: 'w' + i,
      mistakes: 1,
      lastAt: '2026-01-01T00:00:00.000Z',
    })),
  );
  assert.equal(flood.length, WORDBOOK_MAX);

  assert.deepEqual(normalizeWordbookList('nope'), []);
  assert.deepEqual(normalizeWordbookList(null), []);
});

test('wordbook: merge keeps max mistakes, newer lastAt, either-side mastery', () => {
  const merged = mergeWordbookEntries(
    [
      { word: 'apple', mistakes: 2, lastAt: '2026-01-01T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '2026-01-10T00:00:00.000Z' },
      { word: 'grape', mistakes: 5, lastAt: '2026-01-02T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '' },
    ],
    [
      { word: 'apple', mistakes: 4, lastAt: '2026-03-01T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '2026-03-15T00:00:00.000Z' },
      { word: 'fig', mistakes: 1, lastAt: '2026-03-02T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '' },
      { word: 'pear', mistakes: 2, lastAt: '2026-03-03T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '' },
    ],
  );
  const byWord = Object.fromEntries(merged.map((entry) => [entry.word, entry]));
  assert.equal(Object.keys(byWord).length, 4, 'stored-only and incoming-only words both survive');

  assert.equal(byWord.apple.mistakes, 4, 'mistakes takes the max');
  assert.equal(byWord.apple.lastAt, '2026-03-01T00:00:00.000Z', 'lastAt takes the newer');
  assert.equal(byWord.apple.dueDate, '2026-03-15T00:00:00.000Z', 'dueDate follows the newer side');
  assert.deepEqual(merged.map((entry) => entry.word), ['pear', 'fig', 'apple', 'grape'], 'newest activity first');

  // Mastery from either side sticks, and survives older pushes (absorbing).
  const masteredThen = mergeWordbookEntries(
    [{ word: 'grape', mistakes: 5, lastAt: '2026-01-02T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '' }],
    [{ word: 'grape', mistakes: 5, lastAt: '2026-01-02T00:00:00.000Z', mastered: true, masteredAt: '2026-01-02T09:00:00.000Z', dueDate: '' }],
  );
  assert.equal(masteredThen[0].mastered, true);
  assert.equal(masteredThen[0].masteredAt, '2026-01-02T09:00:00.000Z');

  const olderUnmasteredPush = mergeWordbookEntries(
    [{ word: 'grape', mistakes: 5, lastAt: '2026-01-02T00:00:00.000Z', mastered: true, masteredAt: '2026-01-02T09:00:00.000Z', dueDate: '' }],
    [{ word: 'grape', mistakes: 6, lastAt: '2026-01-02T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '' }],
  );
  assert.equal(
    olderUnmasteredPush[0].mastered,
    true,
    'an un-mastering push from the other device never reverts mastery',
  );
});

test('wordbook: merge is idempotent — replaying the same PUT changes nothing', () => {
  const stored = [{ word: 'melon', mistakes: 2, lastAt: '2026-02-01T00:00:00.000Z', mastered: false, masteredAt: '', dueDate: '' }];
  const incoming = [{ word: 'melon', mistakes: 3, lastAt: '2026-02-05T00:00:00.000Z', mastered: true, masteredAt: '2026-02-05T00:00:00.000Z', dueDate: '' }];

  const first = mergeWordbookEntries(stored, incoming);
  const second = mergeWordbookEntries(first, incoming);
  assert.deepEqual(second, first);
});

test('wordbook: wordbookView hides null docs and returns the stable shape', () => {
  assert.deepEqual(wordbookView(null), { words: [], updatedAt: null });
  const view = wordbookView({ words: [{ word: 'kiwi', mistakes: 2, lastAt: '2026-02-01T00:00:00.000Z', mastered: true, masteredAt: '2026-02-01T00:00:00.000Z', dueDate: '' }], updatedAt: '2026-02-02T00:00:00.000Z' });
  assert.deepEqual(view, {
    words: [{ word: 'kiwi', mistakes: 2, lastAt: '2026-02-01T00:00:00.000Z', mastered: true, masteredAt: '2026-02-01T00:00:00.000Z', dueDate: '' }],
    updatedAt: '2026-02-02T00:00:00.000Z',
  });
});
