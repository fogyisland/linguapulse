using LinguaPulse.Wpf.Services;
using Xunit;

namespace LinguaPulse.Wpf.Tests;

/// <summary>
/// Behavior parity tests for the DictationDiff port (Flutter
/// lib/core/utils/dictation_diff.dart). Same inputs must yield the same
/// chips and accuracy as the App.
/// </summary>
public class DictationDiffTests
{
    [Fact]
    public void PerfectInputScoresFullAccuracy()
    {
        DictationCheckResult result = DictationDiff.Compare(
            "I want to grab a cup of coffee before the meeting starts.",
            "I want to grab a cup of coffee before the meeting starts.");

        Assert.Equal(100.0, result.AccuracyPercent, 3);
        Assert.Equal(0, result.WrongCount);
        Assert.Equal(0, result.MissingCount);
        Assert.Equal(0, result.ExtraCount);
        Assert.All(result.Items, item => Assert.Equal(DiffWordStatus.Matched, item.Status));
    }

    [Fact]
    public void SingleSubstitutionMergesIntoOneWrongChip()
    {
        // "two" typed as "to": adjacent miss+extra must collapse into a
        // single substitution instead of cascading every later word wrong.
        DictationCheckResult result = DictationDiff.Compare("I want two apples", "I want to apples");

        Assert.Equal(1, result.WrongCount);
        Assert.Equal(0, result.MissingCount);
        Assert.Equal(0, result.ExtraCount);

        DictationWordDiff wrong = Assert.Single(result.Items, i => i.Status == DiffWordStatus.Wrong);
        Assert.Equal("two", wrong.Expected);
        Assert.Equal("to", wrong.Actual);
        Assert.Equal(75.0, result.AccuracyPercent, 3); // 3 matched / (4 expected + 0 extra)
    }

    [Fact]
    public void MissingWordIsMarkedWithoutCascading()
    {
        DictationCheckResult result = DictationDiff.Compare("She sells sea shells", "She sells shells");

        DictationWordDiff missing = Assert.Single(result.Items, i => i.Status == DiffWordStatus.Missing);
        Assert.Equal("sea", missing.Expected);
        Assert.Equal(3, result.MatchedCount);
        Assert.Equal(75.0, result.AccuracyPercent, 3);
    }

    [Fact]
    public void ExtraWordCountsAgainstAccuracyDenominator()
    {
        DictationCheckResult result = DictationDiff.Compare("Good morning teacher", "Good morning dear teacher");

        DictationWordDiff extra = Assert.Single(result.Items, i => i.Status == DiffWordStatus.Extra);
        Assert.Equal("dear", extra.Actual);
        Assert.Equal(3, result.MatchedCount);
        Assert.Equal(75.0, result.AccuracyPercent, 3); // 3 matched / (3 expected + 1 extra)
    }

    [Fact]
    public void PunctuationAndCaseAreNormalized()
    {
        DictationCheckResult result = DictationDiff.Compare("Hello, World!", "hello world");

        Assert.Equal(100.0, result.AccuracyPercent, 3);
        Assert.All(result.Items, item => Assert.Equal(DiffWordStatus.Matched, item.Status));
    }

    [Fact]
    public void ApostrophesSurviveNormalization()
    {
        DictationCheckResult result = DictationDiff.Compare("I don't know", "I don't know");

        Assert.Equal(100.0, result.AccuracyPercent, 3);
        Assert.Contains(result.Items, i => i.Expected == "don't");
    }

    [Fact]
    public void EmptyInputMarksEverythingMissing()
    {
        DictationCheckResult result = DictationDiff.Compare("Open the door", "   ");

        Assert.Equal(3, result.MissingCount);
        Assert.Equal(0, result.MatchedCount);
        Assert.Equal(0.0, result.AccuracyPercent, 3);
    }

    [Fact]
    public void BothInputsEmptyKeepAccuracyAtZero()
    {
        DictationCheckResult result = DictationDiff.Compare("", "");

        Assert.Equal(0.0, result.AccuracyPercent, 3);
        Assert.Empty(result.Items);
    }
}
