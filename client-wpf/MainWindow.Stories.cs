using System.Net.Http;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using LinguaPulse.Wpf.Models;

namespace LinguaPulse.Wpf;

/// <summary>
/// Graded picture-book reader (partial of MainWindow). Apple-styled and
/// deliberately light: the library lists the cloud catalog with search plus
/// level/topic filters (iOS segmented control), and the reader streams each
/// page as a large English line with its Chinese gloss beneath. Any page
/// plays through the shared TTS cache (GetAudioForTextAsync). Reading is
/// free-standing — nothing is uploaded and the server stays read-only,
/// mirroring the Rust client (stories_view.rs).
/// </summary>
public partial class MainWindow
{
    private StoriesResponse? storiesCache;
    private StoryDetail? activeStory;
    private string storiesLevel = string.Empty;
    private string storiesTopic = string.Empty;
    private bool suppressTopicReload;

    // ==================== Navigation & filters ====================

    private async void OnOpenStoriesClick(object sender, RoutedEventArgs e)
    {
        ShowView(StoriesPanel);
        await LoadStoriesAsync("绘本目录就绪").ConfigureAwait(true);
    }

    private async void OnStoriesSearchClick(object sender, RoutedEventArgs e)
    {
        await LoadStoriesAsync("搜索完成").ConfigureAwait(true);
    }

    private async void OnStoriesSearchKeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.Enter)
        {
            await LoadStoriesAsync("搜索完成").ConfigureAwait(true);
        }
    }

    private async void OnStoriesLevelChanged(object sender, RoutedEventArgs e)
    {
        if (sender is not RadioButton pill || pill.Tag is not string level || storiesLevel == level)
        {
            return;
        }

        storiesLevel = level;
        // IsChecked="True" on the default pill fires Checked during XAML
        // parsing, before any catalog exists — skip until one has loaded.
        if (storiesCache is not null)
        {
            await LoadStoriesAsync("筛选完成").ConfigureAwait(true);
        }
    }

    private async void OnStoriesTopicChanged(object sender, SelectionChangedEventArgs e)
    {
        if (suppressTopicReload || storiesCache is null || StoriesTopicBox.SelectedItem is not string selected)
        {
            return;
        }

        string next = selected == "全部主题" ? string.Empty : selected;
        if (next == storiesTopic)
        {
            return;
        }

        storiesTopic = next;
        await LoadStoriesAsync("筛选完成").ConfigureAwait(true);
    }

    // ==================== Library loading ====================

    private async Task LoadStoriesAsync(string notice)
    {
        StoriesStatusText.Text = "正在加载绘本目录…";
        StoriesList.ItemsSource = null;
        try
        {
            storiesCache = await apiClient
                .GetStoriesAsync(storiesLevel, storiesTopic, StoriesSearchBox.Text)
                .ConfigureAwait(true);
            RefreshTopicBox(storiesCache.Topics);
            List<StoryRowVm> rows = storiesCache.Items.Select(ToRow).ToList();
            StoriesList.ItemsSource = rows;
            StoriesStatusText.Text = $"{notice}：共 {storiesCache.Total} 本，当前展示 {rows.Count} 本";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            StoriesStatusText.Text = "❌ 绘本目录加载失败：" + error.Message;
        }
    }

    /// <summary>Rebuilds the topic ComboBox with the sentinel first option.</summary>
    private void RefreshTopicBox(List<string> topics)
    {
        suppressTopicReload = true;
        try
        {
            List<string> options = ["全部主题", .. topics];
            StoriesTopicBox.ItemsSource = options;
            int selected = topics.IndexOf(storiesTopic);
            StoriesTopicBox.SelectedIndex = selected >= 0 ? selected + 1 : 0;
            if (StoriesTopicBox.SelectedIndex == 0)
            {
                storiesTopic = string.Empty;
            }
        }
        finally
        {
            suppressTopicReload = false;
        }
    }

    private static StoryRowVm ToRow(StoryListItem story)
    {
        string zh = story.TitleZh.Length == 0 ? string.Empty : story.TitleZh + " · ";
        string topic = story.Topic.Length == 0 ? "未分类" : story.Topic;
        string headline = $"{story.CoverEmoji}  【{story.Level}】{story.Title}".Trim();
        string meta = $"{zh}{topic} · {story.SentenceCount} 页 · {story.WordCount} 词 · 约 {story.ReadingMinutes} 分钟";
        return new StoryRowVm(story.Id, headline, meta);
    }

    // ==================== Reader ====================

    private async void OnStoryOpenClick(object sender, SelectionChangedEventArgs e)
    {
        if (StoriesList.SelectedItem is not StoryRowVm row)
        {
            return;
        }

        // Clear immediately so the same book can be reopened after returning.
        StoriesList.SelectedItem = null;
        await OpenStoryAsync(row.Id).ConfigureAwait(true);
    }

    private async Task OpenStoryAsync(string storyId)
    {
        StoriesStatusText.Text = $"正在打开绘本 {storyId}…";
        try
        {
            activeStory = await apiClient.GetStoryDetailAsync(storyId).ConfigureAwait(true);
            RenderStoryReader();
            ShowView(StoryReaderPanel);
            StoriesStatusText.Text = string.Empty;
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            StoriesStatusText.Text = "❌ 绘本打开失败：" + error.Message;
        }
    }

    private void OnStoryBackClick(object sender, RoutedEventArgs e)
    {
        mediaPlayer.Stop();
        ShowView(StoriesPanel);
    }

    private void OnStoryTranslationChanged(object sender, RoutedEventArgs e)
    {
        if (activeStory is not null)
        {
            RefreshStoryPages();
        }
    }

    private void RenderStoryReader()
    {
        StoryDetail story = activeStory!;
        string title = $"{story.CoverEmoji} {story.Title}".Trim();
        StoryTitleText.Text = story.TitleZh.Length == 0 ? title : $"{title} · {story.TitleZh}";
        StoryMetaText.Text =
            $"【{story.Level}】 · {(story.Topic.Length == 0 ? "未分类" : story.Topic)} · 共 {story.Sentences.Count} 页 · {story.WordCount} 词 · 约 {story.ReadingMinutes} 分钟";
        StoryCoverEmojiText.Text = story.CoverEmoji;
        StorySummaryText.Text = story.Summary;
        StorySummaryText.Visibility = story.Summary.Length == 0 ? Visibility.Collapsed : Visibility.Visible;
        StoryCoverBorder.Background = new SolidColorBrush(StoryLevelTint(story.Level)) { Opacity = 0.12 };
        RefreshStoryPages();
    }

    private void RefreshStoryPages()
    {
        bool showTranslation = StoryTranslationToggle.IsChecked == true;
        StoryPageList.ItemsSource = activeStory!.Sentences
            .Select((page, index) => new StoryPageVm
            {
                Number = index + 1,
                Text = page.Text,
                Translation = page.Translation,
                ShowTranslation = showTranslation,
            })
            .ToList();
    }

    private async void OnStoryPagePlayClick(object sender, RoutedEventArgs e)
    {
        if (sender is not Button button || button.Tag is not StoryPageVm page || activeStory is null)
        {
            return;
        }

        button.IsEnabled = false;
        try
        {
            string audioPath = await GetAudioForTextAsync(
                page.Text, $"story_{activeStory.Id}_{page.Number}").ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath));
            mediaPlayer.Play();
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            StoryMetaText.Text = "❌ 朗读失败：" + error.Message;
        }
        finally
        {
            button.IsEnabled = true;
        }
    }

    /// <summary>CEFR tint for the cover tile, matching the portal chips.</summary>
    private static Color StoryLevelTint(string level) => level switch
    {
        "A2" => Color.FromRgb(0x24, 0x8A, 0x3D),
        "B1" => Color.FromRgb(0x00, 0x71, 0xE3),
        "B2" => Color.FromRgb(0xB2, 0x50, 0x00),
        "C1" => Color.FromRgb(0x58, 0x56, 0xD8),
        _ => Color.FromRgb(0x6E, 0x6E, 0x73),
    };

    /// <summary>Resets all story state (logout / account switch).</summary>
    private void ResetStoryState()
    {
        suppressTopicReload = true;
        storiesCache = null;
        activeStory = null;
        storiesLevel = string.Empty;
        storiesTopic = string.Empty;
        StoriesList.ItemsSource = null;
        StoryPageList.ItemsSource = null;
        StoriesTopicBox.ItemsSource = null;
        StoriesSearchBox.Clear();
        StoriesStatusText.Text = string.Empty;
        suppressTopicReload = false;
    }

    /// <summary>Row view-model for the library list.</summary>
    private sealed record StoryRowVm(string Id, string Headline, string Meta);

    /// <summary>Row view-model for one reader page.</summary>
    private sealed class StoryPageVm
    {
        public int Number { get; init; }

        public string Text { get; init; } = string.Empty;

        public string Translation { get; init; } = string.Empty;

        public bool ShowTranslation { get; init; }

        public Visibility TranslationVisibility =>
            ShowTranslation && Translation.Length > 0 ? Visibility.Visible : Visibility.Collapsed;
    }
}
