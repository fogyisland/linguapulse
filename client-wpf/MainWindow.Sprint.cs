using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using LinguaPulse.Wpf.Models;

namespace LinguaPulse.Wpf;

/// <summary>
/// Word sprint + wordbook views (partial of MainWindow). The sprint mirrors
/// the Flutter word_sprint_view: server word-list pages, TTS pronunciation,
/// meaning reveal and a three-key self grade. Grades feed a local FSRS-lite
/// schedule (Flutter keeps FSRS local too — the cloud only receives the
/// mistake wordbook). The wordbook view browses and masters the cloud copy.
/// </summary>
public partial class MainWindow
{
    private List<WordSprintEntry> sprintEntries = [];
    private WordContextResponse? sprintContext;
    private int sprintIndex;
    private int sprintPage = 1;
    private int sprintTotal;
    private bool sprintMeaningShown;

    // Local FSRS-lite review schedule (word → state), persisted next to the session.
    private Dictionary<string, VocabReviewState> vocabReviews = [];
    private static readonly string VocabReviewsFilePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "LinguaPulse",
        "vocab_reviews.json");

    private static readonly JsonSerializerOptions VocabJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        WriteIndented = true,
    };

    // ==================== Word sprint ====================

    private async Task LoadSprintPageAsync()
    {
        SetSprintBusy(true);
        SprintStatusText.Text = "正在加载词库…";
        try
        {
            string stage = (SprintStageFilter.SelectedItem as ComboBoxItem)?.Tag as string ?? "all";
            WordSprintPage page = await apiClient
                .GetWordEntriesAsync(stage, SprintSearchBox.Text, sprintPage, 40)
                .ConfigureAwait(true);
            if (page.Items.Count == 0 && sprintPage > 1)
            {
                // Paged past the end: bounce back to the first batch.
                sprintPage = 1;
                page = await apiClient
                    .GetWordEntriesAsync(stage, SprintSearchBox.Text, sprintPage, 40)
                    .ConfigureAwait(true);
            }
            sprintEntries = page.Items;
            sprintTotal = page.Total;
            if (sprintEntries.Count == 0)
            {
                ClearSprintCard();
                SprintProgressText.Text = "共 0 词";
                SprintStatusText.Text = "没有匹配的单词，试试其它词库或搜索词";
                return;
            }
            sprintIndex = 0;
            PrepareSprintTurn();
        }
        catch (HttpRequestException error)
        {
            SprintStatusText.Text = "❌ " + error.Message;
        }
        catch (InvalidOperationException error)
        {
            SprintStatusText.Text = "❌ " + error.Message;
        }
        catch (TaskCanceledException)
        {
            SprintStatusText.Text = "❌ 加载词库超时（20 秒）";
        }
        finally
        {
            SetSprintBusy(false);
        }
    }

    private void PrepareSprintTurn()
    {
        if (sprintIndex < 0 || sprintIndex >= sprintEntries.Count)
        {
            return;
        }
        WordSprintEntry entry = sprintEntries[sprintIndex];
        sprintMeaningShown = false;
        sprintContext = null;
        SprintMeaningPanel.Visibility = Visibility.Collapsed;
        SprintWordText.Text = entry.Word;
        SprintStageBadge.Text = entry.StageLabel;
        SprintPhoneticText.Text = BuildPhoneticLine(entry);
        SprintMeaningText.Text = string.Empty;
        SprintPhrasesText.Text = string.Empty;
        SprintExamplesText.Text = string.Empty;
        SprintContextText.Text = string.Empty;
        SprintProgressText.Text = $"共 {sprintTotal} 词 · 本页 {sprintIndex + 1}/{sprintEntries.Count}";
        SprintAddWordbookButton.IsEnabled = true;
        SprintPrevButton.IsEnabled = sprintIndex > 0;
        SprintNextButton.IsEnabled = sprintIndex < sprintEntries.Count - 1;
        SprintStatusText.Text = DescribeVocabReview(entry.Word);
    }

    private void ClearSprintCard()
    {
        sprintIndex = 0;
        sprintMeaningShown = false;
        SprintWordText.Text = string.Empty;
        SprintStageBadge.Text = string.Empty;
        SprintPhoneticText.Text = string.Empty;
        SprintMeaningPanel.Visibility = Visibility.Collapsed;
        SprintAddWordbookButton.IsEnabled = false;
        SprintPrevButton.IsEnabled = false;
        SprintNextButton.IsEnabled = false;
    }

    private static string BuildPhoneticLine(WordSprintEntry entry)
    {
        string uk = entry.PhoneticUk.Length > 0 ? "UK /" + entry.PhoneticUk + "/" : string.Empty;
        string us = entry.PhoneticUs.Length > 0 ? "US /" + entry.PhoneticUs + "/" : string.Empty;
        string combined = string.Join(" · ", new[] { uk, us }.Where(part => part.Length > 0));
        if (combined.Length > 0)
        {
            return combined;
        }
        return entry.Phonetic.Length > 0 ? "/" + entry.Phonetic + "/" : string.Empty;
    }

    private void SetSprintBusy(bool busy)
    {
        SprintStageFilter.IsEnabled = !busy;
        SprintSearchButton.IsEnabled = !busy;
        SprintNextPageButton.IsEnabled = !busy;
        SprintSearchBox.IsEnabled = !busy;
    }

    private async void OnSprintStageChanged(object sender, SelectionChangedEventArgs e)
    {
        if (!IsLoaded || SprintStageFilter.SelectedIndex < 0)
        {
            return;
        }
        sprintPage = 1;
        await LoadSprintPageAsync().ConfigureAwait(true);
    }

    private void OnSprintSearchKeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.Enter)
        {
            sprintPage = 1;
            _ = LoadSprintPageAsync().ConfigureAwait(true);
        }
    }

    private void OnSprintSearchClick(object sender, RoutedEventArgs e)
    {
        sprintPage = 1;
        _ = LoadSprintPageAsync().ConfigureAwait(true);
    }

    private void OnSprintNextPageClick(object sender, RoutedEventArgs e)
    {
        sprintPage += 1;
        _ = LoadSprintPageAsync().ConfigureAwait(true);
    }

    private async void OnSprintPlayClick(object sender, RoutedEventArgs e)
    {
        if (sprintIndex < 0 || sprintIndex >= sprintEntries.Count)
        {
            return;
        }
        WordSprintEntry entry = sprintEntries[sprintIndex];
        SprintPlayButton.IsEnabled = false;
        try
        {
            string audioPath = await GetAudioForTextAsync(entry.Word, "word_" + entry.Word).ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath, UriKind.Absolute));
            mediaPlayer.Play();
            SprintStatusText.Text = "播放中…（听音辨词，先别看释义）";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            SprintStatusText.Text = "❌ " + error.Message;
        }
        finally
        {
            SprintPlayButton.IsEnabled = true;
        }
    }

    private async void OnSprintRevealClick(object sender, RoutedEventArgs e)
    {
        if (sprintMeaningShown || sprintIndex < 0 || sprintIndex >= sprintEntries.Count)
        {
            return;
        }
        WordSprintEntry entry = sprintEntries[sprintIndex];
        sprintMeaningShown = true;
        SprintMeaningPanel.Visibility = Visibility.Visible;
        SprintMeaningText.Text = entry.Translations.Count == 0
            ? "暂无释义"
            : string.Join("；", entry.Translations.Select(t =>
                t.Pos.Length > 0 ? t.Pos + " " + t.Mean : t.Mean));
        SprintPhrasesText.Text = entry.Phrases.Count == 0
            ? string.Empty
            : "短语：" + string.Join("；", entry.Phrases.Take(4).Select(p => p.Phrase + " — " + p.Mean));
        SprintExamplesText.Text = entry.Examples.Count == 0
            ? string.Empty
            : "例句：" + string.Join("；", entry.Examples.Take(3).Select(x => x.En + " — " + x.Zh));
        await LoadSprintContextAsync(entry.Word).ConfigureAwait(true);
    }

    /// <summary>Loads sentences containing the word (server context bundle).</summary>
    private async Task LoadSprintContextAsync(string word)
    {
        try
        {
            sprintContext = await apiClient.GetWordContextAsync(word).ConfigureAwait(true);
            List<ContextSentence> sentences = sprintContext.Sentences.Take(3).ToList();
            SprintContextText.Text = sentences.Count == 0
                ? string.Empty
                : "课程语境：" + string.Join("；", sentences.Select(s => s.Text + "（" + s.Translation + "）"));
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            // Context is a nice-to-have; keep the card usable without it.
            SprintContextText.Text = "（语境加载失败：" + error.Message + "）";
        }
    }

    private void OnSprintGradeClick(object sender, RoutedEventArgs e)
    {
        if (sprintIndex < 0 || sprintIndex >= sprintEntries.Count)
        {
            return;
        }
        if (!double.TryParse((sender as Button)?.Tag as string, out double score))
        {
            return;
        }
        WordSprintEntry entry = sprintEntries[sprintIndex];
        string feedback = RecordVocabReview(entry.Word, score);
        if (sprintIndex < sprintEntries.Count - 1)
        {
            sprintIndex += 1;
            PrepareSprintTurn();
            SprintStatusText.Text = feedback + " · " + DescribeVocabReview(sprintEntries[sprintIndex].Word);
        }
        else
        {
            SprintStatusText.Text = feedback + " · 本页完毕，点击「换一批」继续冲刺";
        }
    }

    private void OnSprintPrevClick(object sender, RoutedEventArgs e)
    {
        if (sprintIndex > 0)
        {
            sprintIndex -= 1;
            PrepareSprintTurn();
        }
    }

    private void OnSprintNextClick(object sender, RoutedEventArgs e)
    {
        if (sprintIndex < sprintEntries.Count - 1)
        {
            sprintIndex += 1;
            PrepareSprintTurn();
        }
        else
        {
            sprintPage += 1;
            _ = LoadSprintPageAsync().ConfigureAwait(true);
        }
    }

    private async void OnSprintAddWordbookClick(object sender, RoutedEventArgs e)
    {
        if (sprintIndex < 0 || sprintIndex >= sprintEntries.Count)
        {
            return;
        }
        WordSprintEntry entry = sprintEntries[sprintIndex];
        SprintAddWordbookButton.IsEnabled = false;
        await PushWordsToWordbookAsync([entry.Word], SprintStatusText).ConfigureAwait(true);
        SprintAddWordbookButton.IsEnabled = true;
    }

    // ==================== Local FSRS-lite review schedule ====================

    /// <summary>
    /// Records one self grade into the local review schedule. 记住了 doubles
    /// the interval (1 → 30 days cap), 模糊 keeps it, 没记住 resets it.
    /// </summary>
    private string RecordVocabReview(string word, double score)
    {
        LoadVocabReviews();
        string key = word.Trim().ToLowerInvariant();
        vocabReviews.TryGetValue(key, out VocabReviewState? state);
        state ??= new VocabReviewState();
        int intervalDays = score >= 80
            ? (state.IntervalDays <= 0 ? 1 : Math.Min(state.IntervalDays * 2, 30))
            : score >= 40
                ? Math.Max(state.IntervalDays, 1)
                : 0;
        var updated = new VocabReviewState
        {
            Accuracy = score,
            IntervalDays = intervalDays,
            DueDate = DateTimeOffset.Now.AddDays(intervalDays).ToString("yyyy-MM-dd"),
        };
        vocabReviews[key] = updated;
        SaveVocabReviews();
        return intervalDays == 0
            ? $"已记录自评 {score:F0} 分 · 标记为生词，建议今天再听一遍"
            : $"已记录自评 {score:F0} 分 · 下次复习 {updated.DueDate}";
    }

    /// <summary>Human-readable schedule state for the sprint status line.</summary>
    private string DescribeVocabReview(string word)
    {
        LoadVocabReviews();
        if (!vocabReviews.TryGetValue(word.Trim().ToLowerInvariant(), out VocabReviewState? state))
        {
            return "新词 · 点击「发音」听音辨词，再自评掌握度";
        }
        return state.IntervalDays == 0
            ? $"生词（上次自评 {state.Accuracy:F0} 分）· 建议今天再听一遍"
            : $"复习计划：{state.IntervalDays} 天后（{state.DueDate}）· 上次自评 {state.Accuracy:F0} 分";
    }

    private void LoadVocabReviews()
    {
        if (vocabReviews.Count > 0)
        {
            return;
        }
        try
        {
            if (File.Exists(VocabReviewsFilePath))
            {
                vocabReviews = JsonSerializer.Deserialize<Dictionary<string, VocabReviewState>>(
                    File.ReadAllText(VocabReviewsFilePath), VocabJsonOptions) ?? [];
            }
        }
        catch (Exception error) when (error is IOException or JsonException or UnauthorizedAccessException)
        {
            Trace.WriteLine("复习计划加载失败（按空计划继续）：" + error.Message);
            vocabReviews = [];
        }
    }

    private void SaveVocabReviews()
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(VocabReviewsFilePath)!);
            File.WriteAllText(VocabReviewsFilePath, JsonSerializer.Serialize(vocabReviews, VocabJsonOptions));
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            Trace.WriteLine("复习计划保存失败：" + error.Message);
        }
    }

    // ==================== Wordbook view ====================

    private async Task LoadWordbookAsync(string banner)
    {
        WordbookProgressBar.Visibility = Visibility.Visible;
        WordbookRefreshButton.IsEnabled = false;
        WordbookMasterButton.IsEnabled = false;
        WordbookStatusText.Text = banner + "，正在同步云端生词本…";
        try
        {
            wordbookEntries = await apiClient.GetWordbookAsync().ConfigureAwait(true);
            RenderWordbook($"{banner} · 云端共 {wordbookEntries.Count} 词（未掌握 {CountUnmastered()}）");
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            WordbookStatusText.Text = "❌ " + error.Message;
        }
        finally
        {
            WordbookProgressBar.Visibility = Visibility.Collapsed;
            WordbookRefreshButton.IsEnabled = true;
        }
    }

    private int CountUnmastered() => wordbookEntries.Count(entry => !entry.Mastered);

    private void RenderWordbook(string status)
    {
        List<WordbookRow> rows = wordbookEntries
            .OrderByDescending(entry => entry.Mastered ? 1 : 0)
            .ThenByDescending(entry => entry.Mistakes)
            .Select(entry => new WordbookRow(
                !entry.Mastered,
                entry.Word,
                entry.Mastered ? "✓ 已掌握" : string.Empty,
                FormatLastAt(entry.LastAt),
                entry.Mistakes))
            .ToList();
        WordbookList.ItemsSource = rows;
        WordbookStatusText.Text = status;
        WordbookMasterButton.IsEnabled = false;
    }

    private static string FormatLastAt(string iso)
    {
        if (DateTimeOffset.TryParse(iso, out DateTimeOffset parsed))
        {
            return "最近错于 " + parsed.ToLocalTime().ToString("yyyy-MM-dd");
        }
        return string.Empty;
    }

    private void OnWordbookSelected(object sender, SelectionChangedEventArgs e)
    {
        WordbookMasterButton.IsEnabled = WordbookList.SelectedIndex >= 0;
    }

    private async void OnWordbookRefreshClick(object sender, RoutedEventArgs e)
    {
        await LoadWordbookAsync("刷新完成").ConfigureAwait(true);
    }

    private async void OnWordbookMasterClick(object sender, RoutedEventArgs e)
    {
        if (WordbookList.ItemsSource is not List<WordbookRow> rows || WordbookList.SelectedIndex < 0)
        {
            return;
        }
        string word = rows[WordbookList.SelectedIndex].Word;
        WordbookEntry? entry = wordbookEntries.FirstOrDefault(
            candidate => string.Equals(candidate.Word, word, StringComparison.OrdinalIgnoreCase));
        if (entry is null || entry.Mastered)
        {
            return;
        }
        entry.Mastered = true;
        entry.MasteredAt = DateTimeOffset.UtcNow.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'");
        WordbookMasterButton.IsEnabled = false;
        try
        {
            wordbookEntries = await apiClient.PutWordbookAsync(wordbookEntries).ConfigureAwait(true);
            RenderWordbook($"「{word}」已标记掌握（云端为吸收态，不可撤销）· 共 {wordbookEntries.Count} 词（未掌握 {CountUnmastered()}）");
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            entry.Mastered = false;
            entry.MasteredAt = string.Empty;
            WordbookStatusText.Text = "❌ 标记失败：" + error.Message;
        }
        finally
        {
            WordbookMasterButton.IsEnabled = WordbookList.SelectedIndex >= 0;
        }
    }

    /// <summary>Bind view-model for one wordbook row (bool drives badge visibility).</summary>
    public sealed record WordbookRow(
        bool MistakeBadgeVisible,
        string Word,
        string MasteredLabel,
        string LastAtLabel,
        int Mistakes);
}

/// <summary>One persisted local review schedule entry (FSRS-lite).</summary>
public sealed class VocabReviewState
{
    [System.Text.Json.Serialization.JsonPropertyName("accuracy")]
    public double Accuracy { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("intervalDays")]
    public int IntervalDays { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("dueDate")]
    public string DueDate { get; set; } = string.Empty;
}
