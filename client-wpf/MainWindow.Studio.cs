using System.Net.Http;
using System.Windows;
using System.Windows.Controls;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;

namespace LinguaPulse.Wpf;

/// <summary>
/// Lesson library + dictation studio views (partial of MainWindow). The
/// dictation loop mirrors the Flutter dictation screen: play through the
/// server Edge-TTS proxy, type what was heard, validate with the LCS-based
/// DictationDiff port. Submissions also upload an attempt record (mode
/// "dictation") and push wrong/missing words into the cloud mistake wordbook.
/// </summary>
public partial class MainWindow
{
    // ==================== Library ====================

    private async Task LoadLessonsIntoLibraryAsync(string banner)
    {
        LibraryProgressBar.Visibility = Visibility.Visible;
        LibraryStatusText.Text = banner + "，正在获取课程列表…";
        try
        {
            allLessons = await apiClient.GetLessonsAsync().ConfigureAwait(true);
            ApplyDifficultyFilter();
            LibraryStatusText.Text = $"{banner} · 共 {allLessons.Count} 课，选中一课点击「开始听写」";
        }
        catch (HttpRequestException error)
        {
            LibraryStatusText.Text = "❌ " + error.Message;
        }
        catch (InvalidOperationException error)
        {
            LibraryStatusText.Text = "❌ " + error.Message;
        }
        catch (TaskCanceledException)
        {
            LibraryStatusText.Text = "❌ 获取课程超时（20 秒）";
        }
        finally
        {
            LibraryProgressBar.Visibility = Visibility.Collapsed;
        }
    }

    private void ApplyDifficultyFilter()
    {
        filteredLessons = TryGetDifficultyFilter(DifficultyFilter, out string difficulty)
            ? allLessons.Where(lesson => lesson.Difficulty == difficulty).ToList()
            : [.. allLessons];
        LessonsList.ItemsSource = filteredLessons;
        StartDictationButton.IsEnabled = false;
    }

    private void OnDifficultyFilterChanged(object sender, SelectionChangedEventArgs e)
    {
        if (allLessons.Count > 0)
        {
            ApplyDifficultyFilter();
        }
    }

    private void OnLessonSelected(object sender, SelectionChangedEventArgs e)
    {
        StartDictationButton.IsEnabled = LessonsList.SelectedIndex >= 0;
    }

    private void OnStartDictationClick(object sender, RoutedEventArgs e)
    {
        int index = LessonsList.SelectedIndex;
        if (index < 0 || index >= filteredLessons.Count)
        {
            return;
        }
        EnterStudio(filteredLessons, index);
    }

    // ==================== Dictation studio ====================

    /// <summary>Enters the studio bound to an explicit lesson list and start index.</summary>
    private void EnterStudio(List<Lesson> lessons, int index)
    {
        studioLessons = lessons;
        ShowView(StudioPanel);
        OpenLesson(index);
    }

    private void OpenLesson(int index)
    {
        if (index < 0 || index >= studioLessons.Count)
        {
            return;
        }
        currentLessonIndex = index;
        Lesson lesson = studioLessons[index];
        AnswerBox.Clear();
        ClearCheckResult();
        StudioStatusText.Text = string.Empty;
        PlayStatusText.Text = string.Empty;
        StudioTitleText.Text = $"听写工作室 · {lesson.Difficulty} {lesson.Category}（{index + 1}/{studioLessons.Count}）";
        PrevButton.IsEnabled = index > 0;
        NextButton.IsEnabled = index < studioLessons.Count - 1;
        SubmitButton.IsEnabled = false;
        RevealButton.IsEnabled = false;
    }

    private Lesson? CurrentLesson() =>
        currentLessonIndex >= 0 && currentLessonIndex < studioLessons.Count
            ? studioLessons[currentLessonIndex]
            : null;

    private void OnAnswerChanged(object sender, TextChangedEventArgs e)
    {
        bool hasInput = AnswerBox.Text.Trim().Length > 0;
        SubmitButton.IsEnabled = hasInput;
        RevealButton.IsEnabled = hasInput || CurrentLesson() is not null;
        if (isCheckingResult)
        {
            ClearCheckResult();
        }
    }

    private async void OnPlayClick(object sender, RoutedEventArgs e)
    {
        Lesson? lesson = CurrentLesson();
        if (lesson is null)
        {
            return;
        }
        PlayButton.IsEnabled = false;
        PlayStatusText.Text = "正在合成语音…";
        StudioProgressBar.Visibility = Visibility.Visible;
        try
        {
            string audioPath = await GetAudioForTextAsync(lesson.Text, lesson.Id).ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath, UriKind.Absolute));
            mediaPlayer.Play();
            PlayStatusText.Text = "播放中…（可重复点击「播放」重听）";
            StopButton.IsEnabled = true;
        }
        catch (HttpRequestException error)
        {
            PlayStatusText.Text = "❌ " + error.Message;
        }
        catch (InvalidOperationException error)
        {
            PlayStatusText.Text = "❌ " + error.Message;
        }
        catch (TaskCanceledException)
        {
            PlayStatusText.Text = "❌ 语音合成超时（20 秒），请稍后重试";
        }
        finally
        {
            PlayButton.IsEnabled = true;
            StudioProgressBar.Visibility = Visibility.Collapsed;
        }
    }

    private void OnStopClick(object sender, RoutedEventArgs e)
    {
        mediaPlayer.Stop();
        PlayStatusText.Text = "已停止";
        StopButton.IsEnabled = false;
    }

    private void OnSubmitClick(object sender, RoutedEventArgs e)
    {
        Lesson? lesson = CurrentLesson();
        if (lesson is null)
        {
            return;
        }
        string userInput = AnswerBox.Text.Trim();
        if (userInput.Length == 0)
        {
            StudioStatusText.Text = "请先输入你听到的内容再提交校验";
            return;
        }

        SubmitButton.IsEnabled = false;
        try
        {
            DictationCheckResult result = DictationDiff.Compare(lesson.Text, userInput);
            isCheckingResult = true;
            ShowCheckResult(lesson, result, revealed: false);
            UploadDictationAttemptAsync(lesson, result);
            PushWordsToWordbookAsync(CollectWrongWords(result), StudioStatusText)
                .ConfigureAwait(true);
        }
        finally
        {
            SubmitButton.IsEnabled = AnswerBox.Text.Trim().Length > 0;
        }
    }

    private void OnRevealClick(object sender, RoutedEventArgs e)
    {
        Lesson? lesson = CurrentLesson();
        if (lesson is null)
        {
            return;
        }
        isCheckingResult = true;
        string userInput = AnswerBox.Text.Trim();
        if (userInput.Length > 0)
        {
            DictationCheckResult result = DictationDiff.Compare(lesson.Text, userInput);
            ShowCheckResult(lesson, result, revealed: true);
        }
        else
        {
            ShowLessonDetails(lesson);
            AccuracyText.Text = "（未作答）答案：";
            AccuracyText.Visibility = Visibility.Visible;
        }
    }

    private void ShowCheckResult(Lesson lesson, DictationCheckResult result, bool revealed)
    {
        AccuracyText.Text = revealed
            ? $"（已显示答案）准确率 {result.AccuracyPercent:F1}% · 对 {result.MatchedCount} / 错 {result.WrongCount} / 漏 {result.MissingCount} / 多 {result.ExtraCount}"
            : $"准确率 {result.AccuracyPercent:F1}% · 对 {result.MatchedCount} / 错 {result.WrongCount} / 漏 {result.MissingCount} / 多 {result.ExtraCount}";
        AccuracyText.Visibility = Visibility.Visible;
        WordChips.ItemsSource = result.Items.Select(ToChipViewModel).ToList();
        ShowLessonDetails(lesson);
        StudioStatusText.Text = result.ExtraCount == 0 && result.MissingCount == 0 && result.WrongCount == 0
            ? "🎉 完全正确！点击「下一课」继续"
            : "对照下方色块修改：灰=漏写，红=多写，橙=写错（悬停可看期望词）";
    }

    private static WordChipViewModel ToChipViewModel(DictationWordDiff diff) => diff.Status switch
    {
        DiffWordStatus.Matched => new WordChipViewModel(diff.Expected, "#D1FAE5", "正确"),
        DiffWordStatus.Wrong => new WordChipViewModel(diff.Expected + " → " + diff.Actual, "#FDE68A", "写错：" + diff.Expected + " 被写成了 " + diff.Actual),
        DiffWordStatus.Missing => new WordChipViewModel(diff.Expected, "#E5E7EB", "漏写：" + diff.Expected),
        _ => new WordChipViewModel(diff.Actual, "#FCA5A5", "多写了 " + diff.Actual),
    };

    private void ShowLessonDetails(Lesson lesson)
    {
        TranslationText.Text = "译文：" + lesson.Translation;
        TranslationText.Visibility = Visibility.Visible;
        IpaText.Text = "IPA：" + lesson.Ipa;
        IpaText.Visibility = Visibility.Visible;
    }

    private void ClearCheckResult()
    {
        isCheckingResult = false;
        AccuracyText.Visibility = Visibility.Collapsed;
        WordChips.ItemsSource = null;
        TranslationText.Visibility = Visibility.Collapsed;
        IpaText.Visibility = Visibility.Collapsed;
    }

    private void OnPrevLessonClick(object sender, RoutedEventArgs e) => OpenLesson(currentLessonIndex - 1);

    private void OnNextLessonClick(object sender, RoutedEventArgs e) => OpenLesson(currentLessonIndex + 1);

    // ==================== Cloud reporting ====================

    /// <summary>
    /// Uploads one dictation attempt (Flutter recordDictationOutcome parity:
    /// mode "dictation", accuracy both as overall and accuracy score). The
    /// cloud re-derives progress and the CEFR level from the attempt log.
    /// </summary>
    private async void UploadDictationAttemptAsync(Lesson lesson, DictationCheckResult result)
    {
        if (!apiClient.HasToken)
        {
            return;
        }
        var attempt = new AttemptRecord
        {
            ClientAttemptId = "dic_" + DateTimeOffset.UtcNow.Ticks,
            SentenceId = lesson.Id,
            Mode = "dictation",
            Difficulty = string.IsNullOrEmpty(lesson.Difficulty) ? "B1" : lesson.Difficulty,
            OverallScore = result.AccuracyPercent,
            AccuracyScore = result.AccuracyPercent,
            CompletenessScore = 100,
            RecognizedText = AnswerBox.Text.Trim(),
            ReferenceText = lesson.Text,
        };
        try
        {
            SyncUploadResponse upload = await apiClient.SyncUploadAsync([attempt]).ConfigureAwait(true);
            StudioStatusText.Text += $" ☁ 学习记录已同步（云端累计 {upload.TotalAttempts} 条）";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            StudioStatusText.Text += " ☁ 学习记录同步失败：" + error.Message;
        }
    }

    /// <summary>Wrong + missing expected words become wordbook candidates.</summary>
    private static List<string> CollectWrongWords(DictationCheckResult result) => result.Items
        .Where(item => item.Status is DiffWordStatus.Wrong or DiffWordStatus.Missing)
        .Select(item => item.Expected)
        .Where(word => word.Trim().Length > 0)
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToList();

    /// <summary>Bind view-model for one result chip (color carries the status).</summary>
    public sealed record WordChipViewModel(string Display, string ChipBackground, string ToolTip);
}
