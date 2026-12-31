using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;

namespace LinguaPulse.Wpf;

/// <summary>
/// Settings (partial of MainWindow): cloud account management (password
/// change + registration), personal Edge-TTS voice/speed, and the
/// server-side speech capability card. Apple-minimal: the voice lives in the
/// cloud profile (the same preferredVoice field the portal edits) with a
/// local prefs.json copy for offline startup; ASR/TTS "model management" is
/// the capability read-out because recognition and scoring run server-side.
/// </summary>
public partial class MainWindow
{
    private static readonly string[] FallbackVoices =
    [
        "en-US-AriaNeural",
        "en-US-GuyNeural",
        "en-GB-SoniaNeural",
        "en-GB-RyanNeural",
        "en-AU-NatashaNeural",
        "en-AU-WilliamNeural",
    ];

    private string ttsVoice = DictationVoice;
    private double ttsSpeed = 1.0;
    private bool voiceLoaded;
    private string selectedVoice = string.Empty; // "" = follow the site default
    private bool suppressVoiceCombo;
    private AboutResponse? aboutContent;
    private bool aboutLoaded;

    // ==================== Local preferences (voice + speed) ====================

    private static string PrefsPath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "LinguaPulse", "prefs.json");

    private sealed record TtsPrefs(string TtsVoice, double TtsSpeed);

    /// <summary>Loads device TTS prefs; a corrupted file degrades to defaults.</summary>
    private void LoadTtsPrefs()
    {
        try
        {
            if (!File.Exists(PrefsPath)) return;
            TtsPrefs? prefs = JsonSerializer.Deserialize<TtsPrefs>(File.ReadAllText(PrefsPath));
            if (prefs is null) return;
            if (!string.IsNullOrWhiteSpace(prefs.TtsVoice)) ttsVoice = prefs.TtsVoice;
            if (prefs.TtsSpeed is > 0.4 and < 1.6) ttsSpeed = prefs.TtsSpeed;
        }
        catch (Exception error) when (error is IOException or JsonException or UnauthorizedAccessException)
        {
            Debug.WriteLine($"prefs read failed: {error.Message}");
        }
    }

    /// <summary>Persists device TTS prefs; failures degrade silently (Debug).</summary>
    private void SaveTtsPrefs()
    {
        try
        {
            string json = JsonSerializer.Serialize(new TtsPrefs(ttsVoice, ttsSpeed));
            Directory.CreateDirectory(Path.GetDirectoryName(PrefsPath)!);
            File.WriteAllText(PrefsPath, json);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            Debug.WriteLine($"prefs write failed: {error.Message}");
        }
    }

    /// <summary>The voice a new synthesis will actually use right now.</summary>
    private string EffectiveVoice()
    {
        string custom = SettingsVoiceCustomBox.Text.Trim();
        if (custom.Length > 0) return custom;
        return selectedVoice.Length > 0 ? selectedVoice : DictationVoice;
    }

    // ==================== Navigation ====================

    private async void OnOpenSettingsClick(object sender, RoutedEventArgs e)
    {
        ShowView(SettingsPanel);
        if (!voiceLoaded && SettingsStatusText.Text.Length == 0)
        {
            await LoadVoiceSettingsAsync().ConfigureAwait(true);
        }
        if (speechCaps is null)
        {
            await RefreshSettingsCapsAsync().ConfigureAwait(true);
        }
    }

    private void OnSettingsBackClick(object sender, RoutedEventArgs e)
    {
        ShowView(HomePanel);
    }

    private async void OnOpenAboutClick(object sender, RoutedEventArgs e)
    {
        ShowView(AboutPanel);
        if (!aboutLoaded && AboutStatusText.Text.Length == 0)
        {
            await LoadAboutAsync().ConfigureAwait(true);
        }
    }

    private void OnAboutBackClick(object sender, RoutedEventArgs e)
    {
        ShowView(SettingsPanel);
    }

    // ==================== Password change ====================

    private async void OnChangePasswordClick(object sender, RoutedEventArgs e)
    {
        string current = SettingsCurrentPasswordBox.Password;
        string next = SettingsNewPasswordBox.Password;
        if (current.Length == 0 || next.Length < 8)
        {
            SettingsStatusText.Text = "❌ 当前密码与新密码（至少 8 位）都要填写";
            return;
        }

        SettingsChangePwButton.IsEnabled = false;
        SettingsStatusText.Text = "正在修改密码…";
        try
        {
            PasswordChangeResponse response = await apiClient
                .ChangePasswordAsync(current, next).ConfigureAwait(true);
            if (!response.Ok)
            {
                SettingsStatusText.Text = "❌ " + (response.Message.Length == 0 ? "修改失败" : response.Message);
                return;
            }
            if (!string.IsNullOrEmpty(response.Token))
            {
                apiClient.Configure(apiClient.BaseUrl, response.Token);
                tokenStore.Save(new TokenStore.SavedSession(apiClient.BaseUrl, response.Token));
            }
            SettingsCurrentPasswordBox.Clear();
            SettingsNewPasswordBox.Clear();
            SettingsStatusText.Text = "✅ " + (response.Message.Length == 0 ? "密码已更新" : response.Message);
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            SettingsStatusText.Text = "❌ 修改密码失败：" + error.Message;
        }
        finally
        {
            SettingsChangePwButton.IsEnabled = true;
        }
    }

    // ==================== Registration (auto-login) ====================

    private async void OnRegisterClick(object sender, RoutedEventArgs e)
    {
        string username = RegUsernameBox.Text.Trim();
        string password = RegPasswordBox.Password;
        if (username.Length == 0 || password.Length < 8)
        {
            RegStatusText.Text = "❌ 用户名不能为空，密码至少 8 位";
            return;
        }
        if (password != RegPassword2Box.Password)
        {
            RegStatusText.Text = "❌ 两次输入的密码不一致";
            return;
        }

        RegButton.IsEnabled = false;
        RegStatusText.Text = "正在注册…";
        try
        {
            LoginResponse response = await apiClient
                .RegisterAsync(username, password, RegDisplayNameBox.Text)
                .ConfigureAwait(true);
            apiClient.Configure(apiClient.BaseUrl, response.Token);
            tokenStore.Save(new TokenStore.SavedSession(apiClient.BaseUrl, response.Token));
            string displayName = response.User?.DisplayName is { Length: > 0 } name
                ? name
                : response.User?.Username ?? username;
            RegUsernameBox.Clear();
            RegDisplayNameBox.Clear();
            RegPasswordBox.Clear();
            RegPassword2Box.Clear();
            RegStatusText.Text = "✅ 注册成功，已自动登录";
            await EnterHomeAsync($"🎉 欢迎加入，{displayName}").ConfigureAwait(true);
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            RegStatusText.Text = "❌ 注册失败：" + error.Message;
        }
        finally
        {
            RegButton.IsEnabled = true;
        }
    }

    // ==================== Personal TTS voice ====================

    private async Task LoadVoiceSettingsAsync()
    {
        SettingsStatusText.Text = "正在加载朗读设置…";
        try
        {
            VoiceCatalogResponse catalog = await apiClient.GetVoiceCatalogAsync().ConfigureAwait(true);
            UserSettingsResponse settings = await apiClient.GetUserSettingsAsync().ConfigureAwait(true);
            List<string> options = catalog.Catalog?.Voices
                .Select(voice => voice.ShortName)
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .ToList() ?? [];
            foreach (string voice in FallbackVoices)
            {
                if (!options.Contains(voice)) options.Add(voice);
            }
            options.Sort(StringComparer.Ordinal);

            suppressVoiceCombo = true;
            try
            {
                List<string> comboItems = ["跟随站点默认", .. options];
                SettingsVoiceBox.ItemsSource = comboItems;
                string preferred = settings.PreferredVoice.Trim();
                if (preferred.Length == 0)
                {
                    selectedVoice = string.Empty;
                    SettingsVoiceBox.SelectedIndex = 0;
                    SettingsVoiceCustomBox.Clear();
                }
                else if (options.Contains(preferred))
                {
                    selectedVoice = preferred;
                    SettingsVoiceBox.SelectedItem = preferred;
                    SettingsVoiceCustomBox.Clear();
                }
                else
                {
                    selectedVoice = string.Empty;
                    SettingsVoiceBox.SelectedIndex = 0;
                    SettingsVoiceCustomBox.Text = preferred;
                }
            }
            finally
            {
                suppressVoiceCombo = false;
            }
            voiceLoaded = true;
            SettingsStatusText.Text = $"朗读音色：{ttsVoice} · 语速 {ttsSpeed:0.00}×";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            SettingsStatusText.Text = "❌ 朗读设置加载失败：" + error.Message;
        }
    }

    private static bool IsValidVoiceName(string voice) =>
        voice.Length <= 64 && voice.All(c => char.IsAsciiLetterOrDigit(c) || c == '-');

    private async void OnSaveVoiceClick(object sender, RoutedEventArgs e)
    {
        string custom = SettingsVoiceCustomBox.Text.Trim();
        string voice = custom.Length > 0
            ? custom
            : selectedVoice;
        if (!IsValidVoiceName(voice))
        {
            SettingsStatusText.Text = "❌ 音色名称仅限字母、数字与连字符";
            return;
        }

        SettingsSaveVoiceButton.IsEnabled = false;
        SettingsStatusText.Text = "正在保存朗读音色…";
        try
        {
            await apiClient.UpdatePreferredVoiceAsync(voice).ConfigureAwait(true);
            ttsVoice = voice.Length == 0 ? DictationVoice : voice;
            SaveTtsPrefs();
            SettingsStatusText.Text = $"✅ 已保存：{ttsVoice} · 语速 {ttsSpeed:0.00}×";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            SettingsStatusText.Text = "❌ 保存失败：" + error.Message;
        }
        finally
        {
            SettingsSaveVoiceButton.IsEnabled = true;
        }
    }

    private async void OnPreviewVoiceClick(object sender, RoutedEventArgs e)
    {
        string candidate = EffectiveVoice();
        if (!IsValidVoiceName(candidate))
        {
            SettingsStatusText.Text = "❌ 音色名称仅限字母、数字与连字符";
            return;
        }
        ttsVoice = candidate;
        SaveTtsPrefs();
        SettingsPreviewButton.IsEnabled = false;
        try
        {
            string audioPath = await GetAudioForTextAsync(
                "Hello! This is how your lessons and stories will sound.",
                "settings_preview").ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath));
            mediaPlayer.Play();
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            SettingsStatusText.Text = "❌ 试听失败：" + error.Message;
        }
        finally
        {
            SettingsPreviewButton.IsEnabled = true;
        }
    }

    private async void OnVoiceComboChanged(object sender, SelectionChangedEventArgs e)
    {
        if (suppressVoiceCombo) return;
        if (SettingsVoiceBox.SelectedItem is not string selected) return;
        selectedVoice = selected == "跟随站点默认" ? string.Empty : selected;
        await LoadVoiceSettingsStatusAsync().ConfigureAwait(true);
    }

    private void OnVoiceCustomChanged(object sender, TextChangedEventArgs e)
    {
        if (suppressVoiceCombo) return;
        LoadVoiceSettingsStatusAsync().ConfigureAwait(true);
    }

    private void OnSpeedSliderChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        ttsSpeed = Math.Round(e.NewValue, 2);
        if (SettingsSpeedLabel is not null)
        {
            SettingsSpeedLabel.Text = $"{ttsSpeed:0.00}×";
        }
        LoadVoiceSettingsStatusAsync().ConfigureAwait(true);
    }

    private Task LoadVoiceSettingsStatusAsync()
    {
        SettingsStatusText.Text = $"将使用 {EffectiveVoice()} · 语速 {ttsSpeed:0.00}×（点「保存到云端」生效到所有设备）";
        return Task.CompletedTask;
    }

    // ==================== Speech capability card ====================

    /// <summary>XAML refresh button for the capability card.</summary>
    private async void OnRefreshCapsClick(object sender, RoutedEventArgs e)
    {
        await RefreshSettingsCapsAsync().ConfigureAwait(true);
    }

    private async Task RefreshSettingsCapsAsync()
    {
        try
        {
            speechCaps = await apiClient.GetSpeechCapabilitiesAsync().ConfigureAwait(true);
            RenderSettingsCaps();
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            SettingsCapsText.Text = "语音能力加载失败：" + error.Message;
        }
    }

    private void RenderSettingsCaps()
    {
        if (speechCaps is not { } caps)
        {
            SettingsCapsText.Text = "尚未加载——点「刷新」获取评测能力档位。";
            return;
        }
        string provider = caps.CloudProvider.Length == 0 ? caps.DefaultProvider : caps.CloudProvider;
        SettingsCapsText.Text =
            $"套餐 {caps.Plan} / {caps.Tier} · 本地评分 {(caps.LocalAvailable ? "可用" : "不可用")} · " +
            $"云端评分 {(caps.CloudAvailable ? "可用" : "不可用")}（{provider}） · " +
            $"音频上传 {(caps.UploadedAudioSupported ? "支持" : "不支持")} · 上限 {caps.Limits.MaxAudioBytes / 1024} KB";
    }

    // ==================== About / donation ====================

    private async Task LoadAboutAsync()
    {
        AboutStatusText.Text = "正在加载项目信息…";
        try
        {
            aboutContent = await apiClient.GetAboutAsync().ConfigureAwait(true);
            try
            {
                DonationSummary summary = await apiClient.GetDonationSummaryAsync().ConfigureAwait(true);
                RenderDonationSummary(summary);
            }
            catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
            {
                // Donation figures are best-effort; the about page still renders.
                Debug.WriteLine($"donation summary skipped: {error.Message}");
            }
            RenderAbout();
            aboutLoaded = true;
            AboutStatusText.Text = "信息来自云端";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            AboutStatusText.Text = "离线模式：云端信息不可用（" + error.Message + "）";
            RenderAbout();
        }
    }

    private void RenderAbout()
    {
        AboutProject project = aboutContent?.Project ?? new AboutProject();
        AboutTitleText.Text = project.Name.Length == 0 ? "LinguaPulse · 流利英语" : project.Name;
        AboutTaglineText.Text = project.Tagline;
        AboutTaglineText.Visibility = project.Tagline.Length == 0 ? Visibility.Collapsed : Visibility.Visible;
        AboutSummaryText.Text = project.Summary;
        AboutSummaryText.Visibility = project.Summary.Length == 0 ? Visibility.Collapsed : Visibility.Visible;

        List<string> facts = [];
        if (project.Version.Length > 0) facts.Add("版本 " + project.Version);
        if (project.Repository.Length > 0) facts.Add("仓库 " + project.Repository);
        if (project.SiteUrl.Length > 0) facts.Add("官网 " + project.SiteUrl);
        AboutFactsText.Text = string.Join(" · ", facts);
        AboutFactsText.Visibility = facts.Count == 0 ? Visibility.Collapsed : Visibility.Visible;

        AboutAuthor author = aboutContent?.Author ?? new AboutAuthor();
        string display = author.DisplayName is { Length: > 0 } name ? name : author.Name;
        List<string> authorLines = [];
        if (display.Length > 0) authorLines.Add(display);
        if (author.Organization.Length > 0) authorLines.Add(author.Organization);
        if (author.Email.Length > 0) authorLines.Add("联系：" + author.Email);
        AboutAuthorText.Text = string.Join("\n", authorLines);
        AboutAuthorText.Visibility = authorLines.Count == 0 ? Visibility.Collapsed : Visibility.Visible;

        AboutDonation donation = aboutContent?.Donation ?? new AboutDonation();
        if (!donation.Enabled)
        {
            AboutDonationText.Text = "捐赠通道未开启。";
            return;
        }
        List<string> donationLines = [];
        if (donation.Note.Length > 0) donationLines.Add(donation.Note);
        if (donation.WechatId.Length > 0) donationLines.Add("微信赞赏：" + donation.WechatId);
        AboutDonationText.Text = string.Join("\n", donationLines);
        AboutDonationText.Visibility = donationLines.Count == 0 ? Visibility.Collapsed : Visibility.Visible;
    }

    private void RenderDonationSummary(DonationSummary summary)
    {
        if (!summary.Enabled)
        {
            AboutGoalText.Visibility = Visibility.Collapsed;
            return;
        }
        AboutGoalText.Text =
            $"捐赠目标 ¥{summary.GoalCents / 100.0:0} · 已筹 ¥{summary.RaisedCents / 100.0:0} · {summary.Supporters} 位支持者";
        AboutGoalNoteText.Text = summary.GoalNote;
        AboutGoalNoteText.Visibility = summary.GoalNote.Length == 0 ? Visibility.Collapsed : Visibility.Visible;
        AboutGoalText.Visibility = Visibility.Visible;
    }

    /// <summary>Resets settings/about view state (logout).</summary>
    private void ResetSettingsState()
    {
        voiceLoaded = false;
        aboutLoaded = false;
        aboutContent = null;
        selectedVoice = string.Empty;
        suppressVoiceCombo = true;
        SettingsVoiceBox.ItemsSource = null;
        SettingsVoiceCustomBox.Clear();
        suppressVoiceCombo = false;
        RegUsernameBox.Clear();
        RegDisplayNameBox.Clear();
        RegPasswordBox.Clear();
        RegPassword2Box.Clear();
        SettingsCurrentPasswordBox.Clear();
        SettingsNewPasswordBox.Clear();
        SettingsStatusText.Text = string.Empty;
        RegStatusText.Text = string.Empty;
        AboutStatusText.Text = string.Empty;
        AboutGoalText.Visibility = Visibility.Collapsed;
        AboutGoalNoteText.Visibility = Visibility.Collapsed;
    }
}
