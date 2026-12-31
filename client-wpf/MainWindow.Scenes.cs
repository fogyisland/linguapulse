using System.Net.Http;
using System.Windows;
using System.Windows.Controls;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;

namespace LinguaPulse.Wpf;

/// <summary>
/// Scene trainer views (partial of MainWindow). Mirrors the Flutter
/// scene catalog + player: the catalog is a static server registry with
/// per-user progress derived by replaying attempts. Each turn shows the NPC
/// line, lets the learner pick one of three replies (best/ok/weak), then
/// reinforces the chosen line with a dictation-style shadowing submit —
/// recorded as mode "dictation" with sentenceId "scene:{id}:{turn}" so the
/// cloud progress replay counts desktop training exactly like the app.
/// </summary>
public partial class MainWindow
{
    private List<SceneSummary> sceneCatalog = [];
    private Dictionary<string, SceneProgressEntry> sceneProgress = [];
    private SceneDetail? activeScene;
    private List<SceneChoice> sceneTurnChoices = [];
    private SceneChoice? sceneChosenChoice;
    private int sceneTurnIndex;
    private bool isSceneChecking;

    // ==================== Scene catalog ====================

    private async Task LoadScenesAsync()
    {
        ScenesProgressBar.Visibility = Visibility.Visible;
        ScenesRefreshButton.IsEnabled = false;
        SceneStartButton.IsEnabled = false;
        ScenesStatusText.Text = "正在加载场景目录…";
        try
        {
            Task<ScenesResponse> catalogTask = apiClient.GetScenesAsync();
            Task<SceneProgressResponse> progressTask = apiClient.GetSceneProgressAsync();
            await Task.WhenAll(catalogTask, progressTask).ConfigureAwait(true);
            sceneCatalog = catalogTask.Result.Scenes;
            sceneProgress = progressTask.Result.Progress;
            ApplySceneFilter();
            int completed = sceneProgress.Values.Count(entry => entry.Completed);
            ScenesStatusText.Text = $"共 {sceneCatalog.Count} 个场景 · 已完成 {completed} 个 · 选中一个场景点击「开始场景」";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            ScenesStatusText.Text = "❌ " + error.Message;
        }
        finally
        {
            ScenesProgressBar.Visibility = Visibility.Collapsed;
            ScenesRefreshButton.IsEnabled = true;
        }
    }

    private void ApplySceneFilter()
    {
        string difficulty = (SceneLevelFilter.SelectedItem as ComboBoxItem)?.Content as string ?? "全部";
        List<SceneRow> rows = sceneCatalog
            .Where(scene => difficulty == "全部" || scene.Level == difficulty)
            .OrderBy(scene => scene.Level, StringComparer.Ordinal)
            .ThenBy(scene => scene.Id, StringComparer.Ordinal)
            .Select(scene =>
            {
                sceneProgress.TryGetValue(scene.Id, out SceneProgressEntry? progress);
                return new SceneRow(
                    scene.Id,
                    scene.Level,
                    scene.Category,
                    scene.Title,
                    scene.TitleZh,
                    $"{scene.TurnCount} 句 · 约 {scene.Minutes} 分钟",
                    progress is null
                        ? "未开始"
                        : progress.Completed
                            ? $"✓ 已完成 · 均分 {progress.AvgScore:F0}"
                            : $"练习中 {progress.TurnsDone}/{progress.TurnCount}");
            })
            .ToList();
        ScenesList.ItemsSource = rows;
        ScenesProgressText.Text = $"显示 {rows.Count}/{sceneCatalog.Count} 个场景";
        SceneStartButton.IsEnabled = false;
    }

    private void OnSceneLevelChanged(object sender, SelectionChangedEventArgs e)
    {
        if (IsLoaded && sceneCatalog.Count > 0)
        {
            ApplySceneFilter();
        }
    }

    private void OnSceneSelected(object sender, SelectionChangedEventArgs e)
    {
        SceneStartButton.IsEnabled = ScenesList.SelectedIndex >= 0;
    }

    private async void OnScenesRefreshClick(object sender, RoutedEventArgs e)
    {
        await LoadScenesAsync().ConfigureAwait(true);
    }

    private async void OnSceneStartClick(object sender, RoutedEventArgs e)
    {
        int index = ScenesList.SelectedIndex;
        if (index < 0 || index >= ScenesList.Items.Count)
        {
            return;
        }
        if (ScenesList.ItemsSource is not List<SceneRow> rows || index >= rows.Count)
        {
            return;
        }
        await EnterSceneAsync(rows[index].SceneId).ConfigureAwait(true);
    }

    // ==================== Scene player ====================

    private async Task EnterSceneAsync(string sceneId)
    {
        ScenesProgressBar.Visibility = Visibility.Visible;
        ScenesStatusText.Text = "正在加载场景对话…";
        try
        {
            activeScene = await apiClient.GetSceneDetailAsync(sceneId).ConfigureAwait(true);
            ShowView(ScenePlayerPanel);
            RenderSceneHeader();
            PrepareSceneTurn(0);
            ScenePlayerStatus.Text = "先听 NPC 台词，再选择你的回应；选完跟读打字即可计入云端进度";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            ScenesStatusText.Text = "❌ " + error.Message;
        }
        finally
        {
            ScenesProgressBar.Visibility = Visibility.Collapsed;
        }
    }

    private void RenderSceneHeader()
    {
        if (activeScene is null)
        {
            return;
        }
        ScenePlayerTitle.Text = $"{activeScene.Title} · {activeScene.TitleZh}";
        SceneMetaText.Text = $"{activeScene.Level} · {activeScene.Category} · {activeScene.Turns.Count} 句 · 约 {activeScene.Minutes} 分钟";
        SceneIntroText.Text = "剧情：" + activeScene.Intro.En + "　" + activeScene.Intro.Zh;
        SceneTipsText.Text = activeScene.Tips.Count == 0
            ? string.Empty
            : "口语提示：" + string.Join("；", activeScene.Tips);
        SceneKeyPhrasesText.Text = activeScene.KeyPhrases.Count == 0
            ? string.Empty
            : "关键句型：" + string.Join("；", activeScene.KeyPhrases.Select(p => p.En + "（" + p.Zh + "）"));
    }

    /// <summary>Shows one dialogue turn: NPC line + three shuffled replies.</summary>
    private void PrepareSceneTurn(int turnIndex)
    {
        if (activeScene is null || turnIndex < 0 || turnIndex >= activeScene.Turns.Count)
        {
            return;
        }
        sceneTurnIndex = turnIndex;
        isSceneChecking = false;
        sceneChosenChoice = null;
        SceneTurn turn = activeScene.Turns[turnIndex];
        sceneTurnChoices = turn.Choices;

        SceneNpcName.Text = activeScene.Level + " 场景 · NPC";
        SceneNpcEn.Text = turn.System.En;
        SceneNpcZh.Text = turn.System.Zh;
        SceneTurnProgress.Text = $"第 {turnIndex + 1}/{activeScene.Turns.Count} 句";

        SceneShadowPanel.Visibility = Visibility.Collapsed;
        SceneShadowBox.Clear();
        SceneShadowAccuracy.Text = string.Empty;
        SceneShadowZh.Text = string.Empty;
        SceneShadowChips.ItemsSource = null;
        SceneShadowSubmitButton.IsEnabled = false;
        SceneNextTurnButton.IsEnabled = false;
        SceneChoiceFeedback.Visibility = Visibility.Collapsed;

        // Shuffle the three replies so the best line is not always first.
        List<int> order = [0, 1, 2];
        Shuffle(order);
        Button[] choiceButtons = [SceneChoiceA, SceneChoiceB, SceneChoiceC];
        for (int slot = 0; slot < choiceButtons.Length; slot++)
        {
            bool isValid = slot < order.Count && order[slot] < sceneTurnChoices.Count;
            choiceButtons[slot].Tag = isValid ? order[slot] : -1;
            choiceButtons[slot].Content = isValid ? Truncate(sceneTurnChoices[order[slot]].En, 46) : "—";
            choiceButtons[slot].IsEnabled = isValid;
        }
    }

    private static void Shuffle(List<int> list)
    {
        for (int i = list.Count - 1; i > 0; i--)
        {
            int swap = Random.Shared.Next(i + 1);
            (list[i], list[swap]) = (list[swap], list[i]);
        }
    }

    private static string Truncate(string text, int max) =>
        text.Length <= max ? text : text[..(max - 1)] + "…";

    private void OnSceneChoiceClick(object sender, RoutedEventArgs e)
    {
        if (activeScene is null || sceneTurnChoices.Count == 0)
        {
            return;
        }
        if ((sender as Button)?.Tag is not int choiceIndex
            || choiceIndex < 0 || choiceIndex >= sceneTurnChoices.Count)
        {
            return;
        }
        SceneChoice choice = sceneTurnChoices[choiceIndex];
        sceneChosenChoice = choice;

        SceneChoiceA.IsEnabled = false;
        SceneChoiceB.IsEnabled = false;
        SceneChoiceC.IsEnabled = false;
        string bestLine = sceneTurnChoices[0].En;
        string quality = choice.Quality switch
        {
            "best" => "✓ 最佳表达",
            "ok" => "◯ 可以接受",
            _ => "△ 建议改说：" + bestLine,
        };
        SceneChoiceFeedback.Text = quality + (choice.Feedback.Length > 0 ? " · " + choice.Feedback : string.Empty);
        SceneChoiceFeedback.Visibility = Visibility.Visible;

        SceneShadowPanel.Visibility = Visibility.Visible;
        SceneShadowTarget.Text = choice.En;
        SceneShadowZh.Text = "句意：" + choice.Zh;
        SceneShadowBox.Clear();
        SceneShadowAccuracy.Text = string.Empty;
        SceneShadowChips.ItemsSource = null;
        SceneShadowSubmitButton.IsEnabled = false;
        SceneNextTurnButton.IsEnabled = false;
        ScenePlayerStatus.Text = "点击「跟读播放」听一遍，然后打字输入这句话并提交校验";
    }

    private void OnSceneShadowChanged(object sender, TextChangedEventArgs e)
    {
        SceneShadowSubmitButton.IsEnabled = !isSceneChecking && SceneShadowBox.Text.Trim().Length > 0;
    }

    private async void OnSceneNpcPlayClick(object sender, RoutedEventArgs e)
    {
        if (activeScene is null || sceneTurnIndex >= activeScene.Turns.Count)
        {
            return;
        }
        SceneNpcPlayButton.IsEnabled = false;
        try
        {
            string text = activeScene.Turns[sceneTurnIndex].System.En;
            string cacheId = $"scene_{activeScene.Id}_{sceneTurnIndex}_npc";
            string audioPath = await GetAudioForTextAsync(text, cacheId).ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath, UriKind.Absolute));
            mediaPlayer.Play();
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            ScenePlayerStatus.Text = "❌ " + error.Message;
        }
        finally
        {
            SceneNpcPlayButton.IsEnabled = true;
        }
    }

    private async void OnSceneShadowPlayClick(object sender, RoutedEventArgs e)
    {
        if (activeScene is null || sceneChosenChoice is null)
        {
            return;
        }
        SceneShadowPlayButton.IsEnabled = false;
        try
        {
            string cacheId = $"scene_{activeScene.Id}_{sceneTurnIndex}_reply";
            string audioPath = await GetAudioForTextAsync(sceneChosenChoice.En, cacheId).ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath, UriKind.Absolute));
            mediaPlayer.Play();
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            ScenePlayerStatus.Text = "❌ " + error.Message;
        }
        finally
        {
            SceneShadowPlayButton.IsEnabled = true;
        }
    }

    private void OnSceneShadowSubmitClick(object sender, RoutedEventArgs e)
    {
        if (activeScene is null || sceneChosenChoice is null)
        {
            return;
        }
        string userInput = SceneShadowBox.Text.Trim();
        if (userInput.Length == 0)
        {
            ScenePlayerStatus.Text = "请先打字输入你要跟读的句子";
            return;
        }
        SceneShadowSubmitButton.IsEnabled = false;
        try
        {
            DictationCheckResult result = DictationDiff.Compare(sceneChosenChoice.En, userInput);
            isSceneChecking = true;
            SceneShadowAccuracy.Text = $"准确率 {result.AccuracyPercent:F1}%（对 {result.MatchedCount} / 错 {result.WrongCount} / 漏 {result.MissingCount}）";
            SceneShadowChips.ItemsSource = result.Items.Select(ToChipViewModel).ToList();
            bool isPerfect = result.ExtraCount == 0 && result.MissingCount == 0 && result.WrongCount == 0;
            SceneNextTurnButton.IsEnabled = true;
            ScenePlayerStatus.Text = isPerfect
                ? "🎉 完全正确！点击「下一句」继续对话"
                : "对照色块修改后可再次提交，或点击「下一句」继续";
            UploadSceneAttemptAsync(activeScene, sceneTurnIndex, sceneChosenChoice, result, userInput);
            PushWordsToWordbookAsync(CollectWrongWords(result), ScenePlayerStatus).ConfigureAwait(true);
        }
        finally
        {
            isSceneChecking = false;
            SceneShadowSubmitButton.IsEnabled = SceneShadowBox.Text.Trim().Length > 0;
        }
    }

    private void OnSceneNextTurnClick(object sender, RoutedEventArgs e)
    {
        if (activeScene is null)
        {
            return;
        }
        if (sceneTurnIndex < activeScene.Turns.Count - 1)
        {
            PrepareSceneTurn(sceneTurnIndex + 1);
            ScenePlayerStatus.Text = "继续：听 NPC 台词并选择回应";
        }
        else
        {
            SceneNextTurnButton.IsEnabled = false;
            ScenePlayerStatus.Text = "🎉 场景完成！每句的最佳表达已计入云端学习进度，可返回目录挑选下一个场景";
        }
    }

    private void OnSceneBackToCatalogClick(object sender, RoutedEventArgs e)
    {
        ShowView(ScenesPanel);
        _ = LoadScenesAsync().ConfigureAwait(true);
    }

    // ==================== Cloud reporting ====================

    /// <summary>
    /// Uploads the shadowing submit as a dictation attempt bound to
    /// "scene:{id}:{turn}" — the server replays these to derive scene
    /// progress, streaks, XP and quests (same channel as the Flutter app).
    /// </summary>
    private async void UploadSceneAttemptAsync(
        SceneDetail scene, int turnIndex, SceneChoice choice, DictationCheckResult result, string userInput)
    {
        if (!apiClient.HasToken)
        {
            return;
        }
        var attempt = new AttemptRecord
        {
            ClientAttemptId = "scene_" + DateTimeOffset.UtcNow.Ticks,
            SentenceId = $"scene:{scene.Id}:{turnIndex}",
            Mode = "dictation",
            Difficulty = string.IsNullOrEmpty(scene.Level) ? "B1" : scene.Level,
            OverallScore = result.AccuracyPercent,
            AccuracyScore = result.AccuracyPercent,
            CompletenessScore = 100,
            RecognizedText = userInput,
            ReferenceText = choice.En,
        };
        try
        {
            SyncUploadResponse upload = await apiClient.SyncUploadAsync([attempt]).ConfigureAwait(true);
            ScenePlayerStatus.Text += $" ☁ 场景进度已同步（云端累计 {upload.TotalAttempts} 条）";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            ScenePlayerStatus.Text += " ☁ 场景进度同步失败：" + error.Message;
        }
    }

    /// <summary>Clears all scene state (logout path).</summary>
    private void ResetSceneState()
    {
        sceneCatalog = [];
        sceneProgress = [];
        activeScene = null;
        sceneTurnChoices = [];
        sceneChosenChoice = null;
        sceneTurnIndex = 0;
        isSceneChecking = false;
        ScenesList.ItemsSource = null;
        ScenesProgressText.Text = string.Empty;
        ScenePlayerTitle.Text = string.Empty;
        SceneMetaText.Text = string.Empty;
        SceneIntroText.Text = string.Empty;
        SceneTipsText.Text = string.Empty;
        SceneKeyPhrasesText.Text = string.Empty;
        SceneNpcName.Text = string.Empty;
        SceneNpcEn.Text = string.Empty;
        SceneNpcZh.Text = string.Empty;
        SceneTurnProgress.Text = string.Empty;
        SceneChoiceFeedback.Text = string.Empty;
        SceneChoiceFeedback.Visibility = Visibility.Collapsed;
        SceneShadowPanel.Visibility = Visibility.Collapsed;
        SceneShadowBox.Clear();
        SceneShadowTarget.Text = string.Empty;
        SceneShadowZh.Text = string.Empty;
        SceneShadowAccuracy.Text = string.Empty;
        SceneShadowChips.ItemsSource = null;
        ScenePlayerStatus.Text = string.Empty;
    }

    /// <summary>Bind view-model for one scene catalog row.</summary>
    public sealed record SceneRow(
        string SceneId,
        string Level,
        string Category,
        string Title,
        string TitleZh,
        string MetaLabel,
        string ProgressLabel);
}
