using System.IO;
using System.Net.Http;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;

namespace LinguaPulse.Wpf;

/// <summary>
/// Phase-1 main window: login → lesson library → dictation studio.
/// The dictation loop mirrors the Flutter dictation screen: play the lesson
/// sentence through the server Edge-TTS proxy, type what was heard, validate
/// with the LCS-based DictationDiff port and review word chips, accuracy,
/// translation and IPA. Phase 2 will add cloud progress sync.
/// </summary>
public partial class MainWindow : Window
{
    private const string DictationVoice = "en-US-AriaNeural";

    private readonly ApiClient apiClient = new();
    private readonly TokenStore tokenStore = new();
    private readonly MediaPlayer mediaPlayer = new();
    private readonly Dictionary<string, string> audioCache = [];

    private List<Lesson> allLessons = [];
    private List<Lesson> filteredLessons = [];
    private int currentLessonIndex = -1;
    private bool isCheckingResult;

    public MainWindow()
    {
        InitializeComponent();
        Closed += (_, _) => apiClient.Dispose();
        mediaPlayer.MediaEnded += OnMediaEnded;
        Loaded += OnWindowLoaded;
    }

    private async void OnWindowLoaded(object sender, RoutedEventArgs e)
    {
        TokenStore.SavedSession? saved = tokenStore.TryLoad();
        if (saved is null)
        {
            return;
        }
        string? serverUrl = ApiClient.NormalizeServerUrl(saved.ServerUrl);
        if (serverUrl is null || string.IsNullOrEmpty(saved.Token))
        {
            return;
        }
        ServerUrlBox.Text = serverUrl;
        apiClient.Configure(serverUrl, saved.Token);
        await LoadLessonsIntoLibraryAsync("已恢复上次登录会话").ConfigureAwait(true);
    }

    private void ShowView(Grid view)
    {
        LoginPanel.Visibility = view == LoginPanel ? Visibility.Visible : Visibility.Collapsed;
        LibraryPanel.Visibility = view == LibraryPanel ? Visibility.Visible : Visibility.Collapsed;
        StudioPanel.Visibility = view == StudioPanel ? Visibility.Visible : Visibility.Collapsed;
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
            await LoadLessonsIntoLibraryAsync($"✅ 登录成功，欢迎 {displayName}").ConfigureAwait(true);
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
        LibraryStatusText.Text = message;
    }

    // ==================== Library ====================

    private async Task LoadLessonsIntoLibraryAsync(string banner)
    {
        LibraryProgressBar.Visibility = Visibility.Visible;
        LibraryStatusText.Text = banner + "，正在获取课程列表…";
        try
        {
            allLessons = await apiClient.GetLessonsAsync().ConfigureAwait(true);
            ApplyDifficultyFilter();
            LibraryUserText.Text = string.IsNullOrEmpty(apiClient.Token)
                ? "游客（只读）"
                : "已登录 · " + allLessons.Count + " 课";
            LibraryStatusText.Text = $"{banner} · 共 {allLessons.Count} 课，选中一课点击「开始听写」";
            ShowView(LibraryPanel);
        }
        catch (HttpRequestException error)
        {
            ShowView(LoginPanel);
            LibraryStatusText.Text = "❌ " + error.Message;
            MessageBox.Show(this, error.Message, "获取课程失败", MessageBoxButton.OK, MessageBoxImage.Warning);
        }
        finally
        {
            LibraryProgressBar.Visibility = Visibility.Collapsed;
        }
    }

    private void ApplyDifficultyFilter()
    {
        filteredLessons = TryGetDifficultyFilter(DifficultyFilter, out string difficulty)
            ? allLessons.Where(l => l.Difficulty == difficulty).ToList()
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

    private void OnLogoutClick(object sender, RoutedEventArgs e)
    {
        tokenStore.Clear();
        apiClient.Configure(apiClient.BaseUrl, null);
        allLessons = [];
        filteredLessons = [];
        LessonsList.ItemsSource = null;
        ShowView(LoginPanel);
    }

    // ==================== Dictation studio ====================

    private void OnStartDictationClick(object sender, RoutedEventArgs e)
    {
        int index = LessonsList.SelectedIndex;
        if (index < 0 || index >= filteredLessons.Count)
        {
            return;
        }
        OpenLesson(index);
    }

    private void OpenLesson(int index)
    {
        if (index < 0 || index >= filteredLessons.Count)
        {
            return;
        }
        currentLessonIndex = index;
        Lesson lesson = filteredLessons[index];
        AnswerBox.Clear();
        ClearCheckResult();
        StudioStatusText.Text = string.Empty;
        PlayStatusText.Text = string.Empty;
        StudioTitleText.Text = $"听写工作室 · {lesson.Difficulty} {lesson.Category}（{index + 1}/{filteredLessons.Count}）";
        PrevButton.IsEnabled = index > 0;
        NextButton.IsEnabled = index < filteredLessons.Count - 1;
        SubmitButton.IsEnabled = false;
        RevealButton.IsEnabled = false;
        ShowView(StudioPanel);
    }

    private Lesson? CurrentLesson() =>
        currentLessonIndex >= 0 && currentLessonIndex < filteredLessons.Count
            ? filteredLessons[currentLessonIndex]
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
            string audioPath = await GetLessonAudioAsync(lesson).ConfigureAwait(true);            mediaPlayer.Open(new Uri(audioPath, UriKind.Absolute));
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

    private void OnMediaEnded(object? sender, EventArgs e)
    {
        Dispatcher.Invoke(() =>
        {
            PlayStatusText.Text = "播放结束";
            StopButton.IsEnabled = false;
        });
    }

    /// <summary>Synthesizes (or reuses a cached) MP3 file for the lesson text.</summary>
    private async Task<string> GetLessonAudioAsync(Lesson lesson)
    {
        string cacheKey = lesson.Id + "|" + DictationVoice;
        if (audioCache.TryGetValue(cacheKey, out string? cachedPath) && File.Exists(cachedPath))
        {
            return cachedPath;
        }
        byte[] audio = await apiClient.SynthesizeSpeechAsync(lesson.Text, DictationVoice).ConfigureAwait(true);
        string tempPath = Path.Combine(Path.GetTempPath(), $"lingua_pulse_{lesson.Id}_{DictationVoice}.mp3");
        File.WriteAllBytes(tempPath, audio);
        audioCache[cacheKey] = tempPath;
        return tempPath;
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

    private void OnBackToLibraryClick(object sender, RoutedEventArgs e)
    {
        mediaPlayer.Stop();
        StopButton.IsEnabled = false;
        ShowView(LibraryPanel);
    }

    /// <summary>Bind view-model for one result chip (color carries the status).</summary>
    public sealed record WordChipViewModel(string Display, string ChipBackground, string ToolTip);
}
