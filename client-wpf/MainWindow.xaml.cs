using System.IO;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;

namespace LinguaPulse.Wpf;

/// <summary>
/// Phase-2 main window shell. Owns navigation across the nine views
/// (login, home hub, lesson library, dictation studio, word sprint,
/// wordbook, scene catalog, scene player, pronunciation studio) and the
/// authentication lifecycle; feature logic lives in the partial files next
/// to this one (MainWindow.Studio.cs / MainWindow.Sprint.cs /
/// MainWindow.Scenes.cs / MainWindow.Home.cs / MainWindow.Pronounce.cs).
/// </summary>
public partial class MainWindow : Window
{
    private const string DictationVoice = "en-US-AriaNeural";

    private readonly ApiClient apiClient = new();
    private readonly TokenStore tokenStore = new();
    private readonly MediaPlayer mediaPlayer = new();    private readonly Dictionary<string, string> audioCache = [];

    // Lesson library + dictation studio state (shared with the studio part).
    private List<Lesson> allLessons = [];
    private List<Lesson> filteredLessons = [];
    private List<Lesson> studioLessons = [];
    private int currentLessonIndex = -1;
    private bool isCheckingResult;

    // Cloud mistake wordbook (shared between studio, sprint and wordbook).
    private List<WordbookEntry> wordbookEntries = [];

    public MainWindow()
    {
        InitializeComponent();
        Closed += (_, _) =>
        {
            recordTimer.Stop();
            mediaPlayer.Close();
            speechRecorder.Dispose();
            apiClient.Dispose();
        };
        mediaPlayer.MediaEnded += OnMediaEnded;
        recordTimer.Tick += OnRecordTimerTick;
        Loaded += OnWindowLoaded;
        LoadTtsPrefs();
    }

    private async void OnWindowLoaded(object sender, RoutedEventArgs e)
    {
        Task minSplashDelay = Task.Delay(1000);
        try
        {
            TokenStore.SavedSession? saved = tokenStore.TryLoad();
            if (saved is not null)
            {
                string? serverUrl = ApiClient.NormalizeServerUrl(saved.ServerUrl);
                if (serverUrl is not null && !string.IsNullOrEmpty(saved.Token))
                {
                    ServerUrlBox.Text = serverUrl;
                    apiClient.Configure(serverUrl, saved.Token);
                    await EnterHomeAsync("已恢复上次登录会话").ConfigureAwait(true);
                }
            }
        }
        finally
        {
            await minSplashDelay.ConfigureAwait(true);
            DismissSplashOverlay();
        }
    }

    private void DismissSplashOverlay()
    {
        if (SplashOverlay.Visibility != Visibility.Visible)
        {
            return;
        }
        var fade = new DoubleAnimation(1.0, 0.0, TimeSpan.FromMilliseconds(320))
        {
            EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
        };
        fade.Completed += (_, _) => SplashOverlay.Visibility = Visibility.Collapsed;
        SplashOverlay.BeginAnimation(OpacityProperty, fade);
    }

    private void ShowView(FrameworkElement view)
    {
        LoginPanel.Visibility = view == LoginPanel ? Visibility.Visible : Visibility.Collapsed;
        HomePanel.Visibility = view == HomePanel ? Visibility.Visible : Visibility.Collapsed;
        LibraryPanel.Visibility = view == LibraryPanel ? Visibility.Visible : Visibility.Collapsed;
        StudioPanel.Visibility = view == StudioPanel ? Visibility.Visible : Visibility.Collapsed;
        SprintPanel.Visibility = view == SprintPanel ? Visibility.Visible : Visibility.Collapsed;
        WordbookPanel.Visibility = view == WordbookPanel ? Visibility.Visible : Visibility.Collapsed;
        ScenesPanel.Visibility = view == ScenesPanel ? Visibility.Visible : Visibility.Collapsed;
        ScenePlayerPanel.Visibility = view == ScenePlayerPanel ? Visibility.Visible : Visibility.Collapsed;
        PronouncePanel.Visibility = view == PronouncePanel ? Visibility.Visible : Visibility.Collapsed;
        StoriesPanel.Visibility = view == StoriesPanel ? Visibility.Visible : Visibility.Collapsed;
        StoryReaderPanel.Visibility = view == StoryReaderPanel ? Visibility.Visible : Visibility.Collapsed;
        SettingsPanel.Visibility = view == SettingsPanel ? Visibility.Visible : Visibility.Collapsed;
        AboutPanel.Visibility = view == AboutPanel ? Visibility.Visible : Visibility.Collapsed;
    }

    private static bool TryGetDifficultyFilter(ComboBox comboBox, out string difficulty)
    {
        difficulty = (comboBox.SelectedItem as ComboBoxItem)?.Content as string ?? string.Empty;
        return difficulty.Length > 0 && difficulty != "全部";
    }

    // ==================== Login ====================

    private async void OnLoginClick(object sender, RoutedEventArgs e)
    {
        string? serverUrl = ApiClient.NormalizeServerUrl(ServerUrlBox.Text);
        if (serverUrl is null)
        {
            ShowLoginStatus("❌ 服务器地址无效：需要 http/https 绝对地址");
            return;
        }
        string username = UsernameBox.Text.Trim();
        if (username.Length == 0 || PasswordBox.SecurePassword.Length == 0)
        {
            ShowLoginStatus("❌ 请输入用户名与密码");
            return;
        }

        apiClient.Configure(serverUrl, null);
        LoginButton.IsEnabled = false;
        ShowLoginStatus("正在登录…");
        try
        {
            LoginResponse response = await apiClient.LoginAsync(username, PasswordBox.Password).ConfigureAwait(true);
            apiClient.Configure(serverUrl, response.Token);
            tokenStore.Save(new TokenStore.SavedSession(serverUrl, response.Token));
            string displayName = response.User?.DisplayName is { Length: > 0 } name
                ? name
                : response.User?.Username ?? username;
            UsernameBox.Clear();
            PasswordBox.Clear();
            await EnterHomeAsync($"✅ 登录成功，欢迎 {displayName}").ConfigureAwait(true);
        }
        catch (HttpRequestException error)
        {
            ShowLoginStatus("❌ " + error.Message);
        }
        catch (InvalidOperationException error)
        {
            ShowLoginStatus("❌ " + error.Message);
        }
        catch (TaskCanceledException)
        {
            ShowLoginStatus("❌ 登录超时（20 秒），请检查服务器地址");
        }
        finally
        {
            LoginButton.IsEnabled = true;
        }
    }

    private async void OnPingClick(object sender, RoutedEventArgs e)
    {
        string? serverUrl = ApiClient.NormalizeServerUrl(ServerUrlBox.Text);
        if (serverUrl is null)
        {
            ShowLoginStatus("❌ 服务器地址无效：需要 http/https 绝对地址");
            return;
        }
        apiClient.Configure(serverUrl, null);
        LoginButton.IsEnabled = false;
        ShowLoginStatus("正在连接服务器…");
        try
        {
            List<Lesson> lessons = await apiClient.GetLessonsAsync().ConfigureAwait(true);
            ShowLoginStatus($"✅ 连接成功，服务器共有 {lessons.Count} 课");
        }
        catch (HttpRequestException error)
        {
            ShowLoginStatus("❌ " + error.Message);
        }
        catch (TaskCanceledException)
        {
            ShowLoginStatus("❌ 连接超时（20 秒）");
        }
        finally
        {
            LoginButton.IsEnabled = true;
        }
    }

    private void ShowLoginStatus(string message)
    {
        LoginStatusText.Text = message;
        HomeStatusText.Text = message;
    }

    // ==================== Home hub ====================

    /// <summary>Switches to the home hub and (re)loads level + daily pack.</summary>
    private async Task EnterHomeAsync(string banner)
    {
        ShowView(HomePanel);
        HomeStatusText.Text = banner + "，正在加载主页…";
        await LoadHomeAsync(banner).ConfigureAwait(true);
    }

    /// <summary>
    /// Loads the CEFR level assessment, the server-curated daily practice
    /// pack and the derived learning history (quests, streak, heatmap,
    /// timeline) in parallel; the cloud owns all derivations (Flutter parity:
    /// cloud_level_card + today practice pack + home cards).
    /// </summary>
    private async Task LoadHomeAsync(string banner)
    {
        HomeProgressBar.Visibility = Visibility.Visible;
        HomeRefreshButton.IsEnabled = false;
        HomeDictationButton.IsEnabled = false;
        try
        {
            Task<LevelAssessment> levelTask = apiClient.GetLevelAsync();
            Task<DailyPracticeResponse> dailyTask = apiClient.GetDailyPracticeAsync(3);
            Task<HistoryResponse> historyTask = apiClient.GetHistoryAsync();
            await Task.WhenAll(levelTask, dailyTask, historyTask).ConfigureAwait(true);

            LevelAssessment level = levelTask.Result;
            LevelBadgeText.Text = "CEFR " + (string.IsNullOrEmpty(level.CefrLevel) ? "—" : level.CefrLevel);
            LevelDetailText.Text = level.TotalAttempts == 0
                ? "完成一次听写或发音评测后，云端将生成精准能力画像"
                : $"综合分 {level.CalibratedScore:F0} · 样本 {level.TotalAttempts} 条学习记录";

            DailyPracticeResponse daily = dailyTask.Result;
            List<DailyPracticeRow> rows = daily.Items
                .Select(item => new DailyPracticeRow(
                    item.SentenceId,
                    item.Text,
                    item.Translation,
                    item.Ipa,
                    item.Difficulty,
                    item.Category,
                    item.DictationScore,
                    item.Completed,
                    item.Completed
                        ? "✓ 已完成"
                        : item.DictationScore > 0
                            ? $"今日最佳 {item.DictationScore:F0}"
                            : "未开始"))
                .ToList();
            DailyPracticeList.ItemsSource = rows;
            HomeDictationButton.IsEnabled = rows.Count > 0;
            HomeStatusText.Text = $"{banner} · 今日练习 {daily.CompletedCount}/{daily.Items.Count} 已完成";
            RenderHomeCards(historyTask.Result);
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            HomeStatusText.Text = "❌ " + error.Message;
        }
        finally
        {
            HomeProgressBar.Visibility = Visibility.Collapsed;
            HomeRefreshButton.IsEnabled = true;
        }
    }

    private void OnHomeRefreshClick(object sender, RoutedEventArgs e)
    {
        _ = LoadHomeAsync("刷新完成").ConfigureAwait(true);
    }

    /// <summary>Opens the dictation studio on the selected (or first) daily item.</summary>
    private void OnHomeDictationClick(object sender, RoutedEventArgs e)
    {
        if (DailyPracticeList.ItemsSource is not List<DailyPracticeRow> rows || rows.Count == 0)
        {
            return;
        }
        int index = Math.Max(0, DailyPracticeList.SelectedIndex);
        List<Lesson> lessons = rows
            .Select(row => new Lesson
            {
                Id = row.SentenceId,
                Text = row.Text,
                Translation = row.Translation,
                Ipa = row.Ipa,
                Difficulty = row.Difficulty,
                Category = row.Category,
            })
            .ToList();
        EnterStudio(lessons, index);
    }

    private async void OnOpenLibraryClick(object sender, RoutedEventArgs e)
    {
        ShowView(LibraryPanel);
        if (allLessons.Count == 0)
        {
            await LoadLessonsIntoLibraryAsync("打开课程库").ConfigureAwait(true);
        }
    }

    private async void OnOpenSprintClick(object sender, RoutedEventArgs e)
    {
        ShowView(SprintPanel);
        if (sprintEntries.Count == 0 && sprintTotal == 0)
        {
            await LoadSprintPageAsync().ConfigureAwait(true);
        }
    }

    private async void OnOpenScenesClick(object sender, RoutedEventArgs e)
    {
        ShowView(ScenesPanel);
        await LoadScenesAsync().ConfigureAwait(true);
    }

    private async void OnOpenWordbookClick(object sender, RoutedEventArgs e)
    {
        ShowView(WordbookPanel);
        await LoadWordbookAsync("打开生词本").ConfigureAwait(true);
    }

    private async void OnOpenPronounceClick(object sender, RoutedEventArgs e)
    {
        ShowView(PronouncePanel);
        await LoadPronounceAsync("发音评估就绪").ConfigureAwait(true);
    }

    private void OnLogoutClick(object sender, RoutedEventArgs e)
    {
        _ = apiClient.LogoutAsync();
        tokenStore.Clear();
        apiClient.Configure(apiClient.BaseUrl, null);
        allLessons = [];
        filteredLessons = [];
        studioLessons = [];
        currentLessonIndex = -1;
        wordbookEntries = [];
        sprintEntries = [];
        sprintTotal = 0;
        sprintPage = 1;
        ResetSceneState();
        ResetPronounceState();
        ResetStoryState();
        ResetSettingsState();
        LessonsList.ItemsSource = null;
        DailyPracticeList.ItemsSource = null;
        WordbookList.ItemsSource = null;
        LevelBadgeText.Text = string.Empty;
        LevelDetailText.Text = string.Empty;
        HomeUserText.Text = string.Empty;
        HomeDictationButton.IsEnabled = false;
        ClearHomeCards();
        ShowView(LoginPanel);
        ShowLoginStatus("已退出登录");
    }

    private void OnBackToHomeClick(object sender, RoutedEventArgs e)
    {
        mediaPlayer.Stop();
        StopButton.IsEnabled = false;
        ShowView(HomePanel);
    }

    private void OnMediaEnded(object? sender, EventArgs e)
    {
        Dispatcher.Invoke(() =>
        {
            PlayStatusText.Text = "播放结束";
            StopButton.IsEnabled = false;
        });
    }

    /// <summary>
    /// Synthesizes (or reuses a cached) MP3 file for arbitrary text — shared
    /// by the dictation studio, the word sprint pronunciation button and the
    /// settings voice preview. Honors the personal voice/speed from settings.
    /// </summary>
    private static string ResolveVoiceForText(string text, string configuredVoice)
    {
        bool isChinese = text.Any(c => c >= '\u4e00' && c <= '\u9fff');
        bool isZhVoice = configuredVoice.StartsWith("zh-", StringComparison.OrdinalIgnoreCase);
        if (isChinese && !isZhVoice)
        {
            return "zh-CN-XiaoxiaoNeural";
        }
        if (!isChinese && isZhVoice)
        {
            return DictationVoice;
        }
        return configuredVoice;
    }

    private async Task<string> GetAudioForTextAsync(string text, string cacheId)
    {
        string resolvedVoice = ResolveVoiceForText(text, ttsVoice);
        string safeId = SanitizeCacheId(cacheId);
        string safeVoice = SanitizeCacheId(resolvedVoice);
        string cacheKey = safeId + "|" + safeVoice + "|" + ttsSpeed.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture);
        if (audioCache.TryGetValue(cacheKey, out string? cachedPath) && File.Exists(cachedPath))
        {
            return cachedPath;
        }
        byte[] audio = await apiClient.SynthesizeSpeechAsync(text, resolvedVoice, speed: ttsSpeed).ConfigureAwait(true);
        string tempPath = Path.Combine(Path.GetTempPath(), $"lingua_pulse_{safeId}_{safeVoice}.mp3");
        File.WriteAllBytes(tempPath, audio);
        audioCache[cacheKey] = tempPath;
        return tempPath;
    }

    /// <summary>Keeps temp file names valid on Windows (words may contain quotes).</summary>
    private static string SanitizeCacheId(string cacheId) =>
        Regex.Replace(cacheId, "[^A-Za-z0-9_-]", "_");

    // ==================== Shared cloud sync helpers ====================

    /// <summary>
    /// Merges the given words into the cloud mistake wordbook (server-side
    /// merge: mistakes max, lastAt newer wins). Errors surface in the target
    /// status line instead of blocking the flow.
    /// </summary>
    private async Task PushWordsToWordbookAsync(IReadOnlyCollection<string> words, TextBlock statusTarget)
    {
        if (words.Count == 0 || !apiClient.HasToken)
        {
            return;
        }
        string nowIso = DateTimeOffset.UtcNow.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'");
        int added = 0;
        int updated = 0;
        foreach (string rawWord in words)
        {
            string word = rawWord.Trim().ToLowerInvariant();
            if (word.Length == 0)
            {
                continue;
            }
            WordbookEntry? existing = wordbookEntries.FirstOrDefault(
                entry => string.Equals(entry.Word, word, StringComparison.OrdinalIgnoreCase));
            if (existing is not null)
            {
                existing.Mistakes += 1;
                existing.LastAt = nowIso;
                updated += 1;
            }
            else if (wordbookEntries.Count < 500)
            {
                wordbookEntries.Add(new WordbookEntry { Word = word, Mistakes = 1, LastAt = nowIso });
                added += 1;
            }
        }
        if (added == 0 && updated == 0)
        {
            return;
        }
        try
        {
            wordbookEntries = await apiClient.PutWordbookAsync(wordbookEntries).ConfigureAwait(true);
            statusTarget.Text += $" ☁ 生词本已同步（新增 {added} · 复错 {updated} · 累计 {wordbookEntries.Count} 词）";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            statusTarget.Text += " ☁ 生词本同步失败：" + error.Message;
        }
    }

    /// <summary>Bind view-model for one daily practice row (list + studio hand-off).</summary>
    public sealed record DailyPracticeRow(
        string SentenceId,
        string Text,
        string Translation,
        string Ipa,
        string Difficulty,
        string Category,
        double DictationScore,
        bool Completed,
        string StateLabel);
}
