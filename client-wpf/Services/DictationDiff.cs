using System.Text.RegularExpressions;

namespace LinguaPulse.Wpf.Services;

public enum DiffWordStatus
{
    Matched,
    Wrong,
    Missing,
    Extra,
}

public sealed record DictationWordDiff(string Expected, string Actual, DiffWordStatus Status);

public sealed record DictationCheckResult(double AccuracyPercent, IReadOnlyList<DictationWordDiff> Items)
{
    public int MatchedCount => Items.Count(i => i.Status == DiffWordStatus.Matched);
    public int WrongCount => Items.Count(i => i.Status == DiffWordStatus.Wrong);
    public int MissingCount => Items.Count(i => i.Status == DiffWordStatus.Missing);
    public int ExtraCount => Items.Count(i => i.Status == DiffWordStatus.Extra);
}

/// <summary>
/// Evaluates learner dictation input against the target sentence word-by-word.
/// Port of lib/core/utils/dictation_diff.dart: longest-common-subsequence
/// alignment so a single inserted or skipped word does not cascade into
/// marking every following word wrong; adjacent miss/extra pairs merge into a
/// substitution (Wrong) to surface "two → to" style slips as one chip.
/// </summary>
public static partial class DictationDiff
{
    [GeneratedRegex(@"[^\w\s']", RegexOptions.ECMAScript)]
    private static partial Regex PunctuationRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    private enum OpType
    {
        Match,
        Miss,
        Extra,
    }

    private readonly record struct Op(OpType Type, string Word);

    public static DictationCheckResult Compare(string expectedSentence, string userInput)
    {
        List<string> expectedTokens = NormalizeWords(expectedSentence);
        List<string> actualTokens = NormalizeWords(userInput);

        List<Op> ops = Align(expectedTokens, actualTokens);
        var items = new List<DictationWordDiff>();

        for (int k = 0; k < ops.Count; k++)
        {
            Op current = ops[k];
            Op? next = k + 1 < ops.Count ? ops[k + 1] : null;
            bool isSubstitution = next is not null &&
                ((current.Type == OpType.Miss && next.Value.Type == OpType.Extra) ||
                 (current.Type == OpType.Extra && next.Value.Type == OpType.Miss));

            if (isSubstitution)
            {
                bool isMissFirst = current.Type == OpType.Miss;
                items.Add(new DictationWordDiff(
                    Expected: isMissFirst ? current.Word : next!.Value.Word,
                    Actual: isMissFirst ? next!.Value.Word : current.Word,
                    Status: DiffWordStatus.Wrong));
                k++;
                continue;
            }

            switch (current.Type)
            {
                case OpType.Match:
                    items.Add(new DictationWordDiff(current.Word, current.Word, DiffWordStatus.Matched));
                    break;
                case OpType.Miss:
                    items.Add(new DictationWordDiff(current.Word, string.Empty, DiffWordStatus.Missing));
                    break;
                case OpType.Extra:
                    items.Add(new DictationWordDiff(string.Empty, current.Word, DiffWordStatus.Extra));
                    break;
            }
        }

        int denominator = expectedTokens.Count + items.Count(i => i.Status == DiffWordStatus.Extra);
        int matchedCount = items.Count(i => i.Status == DiffWordStatus.Matched);
        double accuracy = denominator == 0 ? 0.0 : matchedCount * 100.0 / denominator;
        return new DictationCheckResult(accuracy, items);
    }

    private static List<Op> Align(List<string> expected, List<string> actual)
    {
        int n = expected.Count;
        int m = actual.Count;
        // dp[i][j] = LCS length of expected[i..] and actual[j..]
        int[,] dp = new int[n + 1, m + 1];
        for (int i = n - 1; i >= 0; i--)
        {
            for (int j = m - 1; j >= 0; j--)
            {
                dp[i, j] = expected[i] == actual[j]
                    ? dp[i + 1, j + 1] + 1
                    : Math.Max(dp[i + 1, j], dp[i, j + 1]);
            }
        }

        var ops = new List<Op>(n + m);
        int x = 0;
        int y = 0;
        while (x < n && y < m)
        {
            if (expected[x] == actual[y])
            {
                ops.Add(new Op(OpType.Match, expected[x]));
                x++;
                y++;
            }
            else if (dp[x + 1, y] >= dp[x, y + 1])
            {
                ops.Add(new Op(OpType.Miss, expected[x]));
                x++;
            }
            else
            {
                ops.Add(new Op(OpType.Extra, actual[y]));
                y++;
            }
        }
        while (x < n)
        {
            ops.Add(new Op(OpType.Miss, expected[x]));
            x++;
        }
        while (y < m)
        {
            ops.Add(new Op(OpType.Extra, actual[y]));
            y++;
        }
        return ops;
    }

    private static List<string> NormalizeWords(string text)
    {
        string lowered = text.ToLowerInvariant();
        string stripped = PunctuationRegex().Replace(lowered, string.Empty);
        return WhitespaceRegex()
            .Split(stripped.Trim())
            .Where(word => word.Length > 0)
            .ToList();
    }
}
