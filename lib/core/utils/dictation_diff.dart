import 'dart:math';

enum DiffWordStatus { matched, wrong, missing, extra }

class DictationWordDiff {
  const DictationWordDiff({
    required this.expected,
    required this.actual,
    required this.status,
  });

  final String expected;
  final String actual;
  final DiffWordStatus status;
}

class DictationCheckResult {
  const DictationCheckResult({
    required this.accuracyPercent,
    required this.items,
  });

  final double accuracyPercent;
  final List<DictationWordDiff> items;

  int get matchedCount =>
      items.where((i) => i.status == DiffWordStatus.matched).length;
  int get wrongCount =>
      items.where((i) => i.status == DiffWordStatus.wrong).length;
  int get missingCount =>
      items.where((i) => i.status == DiffWordStatus.missing).length;
  int get extraCount =>
      items.where((i) => i.status == DiffWordStatus.extra).length;
}

enum _OpType { match, miss, extra }

class _Op {
  const _Op(this.type, this.word);
  final _OpType type;
  final String word;
}

/// Evaluates learner dictation input against the target sentence word-by-word.
///
/// Uses longest-common-subsequence alignment so that a single inserted or
/// skipped word does not cascade into marking every following word wrong.
/// Adjacent miss/extra pairs are merged into a substitution (`wrong`) to
/// surface "two → to" style slips as a single actionable chip.
class DictationDiff {
  static DictationCheckResult compare({
    required String expectedSentence,
    required String userInput,
  }) {
    final expectedTokens = _normalizeWords(expectedSentence);
    final actualTokens = _normalizeWords(userInput);

    final ops = _align(expectedTokens, actualTokens);
    final items = <DictationWordDiff>[];

    for (var k = 0; k < ops.length; k++) {
      final current = ops[k];
      final next = k + 1 < ops.length ? ops[k + 1] : null;
      final isSubstitution = next != null &&
          ((current.type == _OpType.miss && next.type == _OpType.extra) ||
              (current.type == _OpType.extra && next.type == _OpType.miss));

      if (isSubstitution) {
        final isMissFirst = current.type == _OpType.miss;
        items.add(DictationWordDiff(
          expected: isMissFirst ? current.word : next.word,
          actual: isMissFirst ? next.word : current.word,
          status: DiffWordStatus.wrong,
        ));
        k++;
        continue;
      }
      switch (current.type) {
        case _OpType.match:
          items.add(DictationWordDiff(
            expected: current.word,
            actual: current.word,
            status: DiffWordStatus.matched,
          ));
        case _OpType.miss:
          items.add(DictationWordDiff(
            expected: current.word,
            actual: '',
            status: DiffWordStatus.missing,
          ));
        case _OpType.extra:
          items.add(DictationWordDiff(
            expected: '',
            actual: current.word,
            status: DiffWordStatus.extra,
          ));
      }
    }

    final result = DictationCheckResult(
      accuracyPercent: 0,
      items: items,
    );
    final denominator = expectedTokens.length + result.extraCount;
    final accuracy =
        denominator == 0 ? 0.0 : (result.matchedCount / denominator) * 100.0;
    return DictationCheckResult(accuracyPercent: accuracy, items: items);
  }

  static List<_Op> _align(List<String> expected, List<String> actual) {
    final n = expected.length;
    final m = actual.length;
    // dp[i][j] = LCS length of expected[i..] and actual[j..]
    final dp = List.generate(n + 1, (_) => List<int>.filled(m + 1, 0));
    for (var i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i][j] = expected[i] == actual[j]
            ? dp[i + 1][j + 1] + 1
            : max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    final ops = <_Op>[];
    var i = 0;
    var j = 0;
    while (i < n && j < m) {
      if (expected[i] == actual[j]) {
        ops.add(_Op(_OpType.match, expected[i]));
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.add(_Op(_OpType.miss, expected[i]));
        i++;
      } else {
        ops.add(_Op(_OpType.extra, actual[j]));
        j++;
      }
    }
    while (i < n) {
      ops.add(_Op(_OpType.miss, expected[i]));
      i++;
    }
    while (j < m) {
      ops.add(_Op(_OpType.extra, actual[j]));
      j++;
    }
    return ops;
  }

  static List<String> _normalizeWords(String text) {
    return text
        .toLowerCase()
        .replaceAll(RegExp(r"[^\w\s']"), '')
        .split(RegExp(r'\s+'))
        .where((w) => w.isNotEmpty)
        .toList();
  }
}
