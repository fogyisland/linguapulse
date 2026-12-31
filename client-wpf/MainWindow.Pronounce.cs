using System.IO;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Threading;
using LinguaPulse.Wpf.Models;
using LinguaPulse.Wpf.Services;

namespace LinguaPulse.Wpf;

/// <summary>
/// Pronunciation studio (partial of MainWindow). Mirrors the Flutter ELSA-style
/// report: record through winmm, then submit spokenText (typed shadowing —
/// required for free/local scoring) plus the WAV audio (used by paid + Azure
/// cloud scoring) to POST /api/assess/speech. The server records the attempt
/// itself (mode "pronunciation") and re-derives the CEFR level, so the desktop
/// client never double-uploads through /api/sync/upload.
/// </summary>
public partial class MainWindow
{
    private readonly SpeechRecorder speechRecorder = new();
    private readonly DispatcherTimer recordTimer = new() { Interval = TimeSpan.FromMilliseconds(200) };
    private byte[] recordedWav = [];
    private int recordedDurationMs;
    private SpeechCapabilities? speechCaps;

    // ==================== Pronunciation studio ====================

    private async Task LoadPronounceAsync(string operation)
    {
        PronounceProgressBar.Visibility = Visibility.Visible;
        PronounceCapsText.Text = "正在获取评测能力…";
        try
        {
            speechCaps = await apiClient.GetSpeechCapabilitiesAsync().ConfigureAwait(true);
            string mode = speechCaps.CloudAvailable
                ? $"云端评测（{speechCaps.CloudProvider}）已启用，上传录音可获得逐音素报告"
                : "当前为本地文本评分模式：跟读打字后即可评分（服务器未配置云端评测密钥）";
            PronounceCapsText.Text = $"{operation} · 账号档位 {speechCaps.Tier} · {mode}";
            PronounceSubmitButton.IsEnabled = true;
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            PronounceCapsText.Text = "❌ " + error.Message;
            PronounceSubmitButton.IsEnabled = false;
        }
        finally
        {
            PronounceProgressBar.Visibility = Visibility.Collapsed;
        }
        PrefillPronounceReference();
    }

    /// <summary>Seeds the reference sentence from the daily practice pack.</summary>
    private void PrefillPronounceReference()
    {
        if (PronounceReferenceBox.Text.Trim().Length > 0)
        {
            return;
        }
        if (DailyPracticeList.ItemsSource is List<DailyPracticeRow> rows && rows.Count > 0)
        {
            DailyPracticeRow seed = rows[Math.Max(0, DailyPracticeList.SelectedIndex)];
            PronounceReferenceBox.Text = seed.Text;
            PronounceDifficultyBox.SelectedItem = PronounceDifficultyBox.Items
                .OfType<ComboBoxItem>()
                .FirstOrDefault(item => item.Content as string == seed.Difficulty)
                ?? PronounceDifficultyBox.SelectedItem;
        }
    }

    private async void OnPronouncePlayReferenceClick(object sender, RoutedEventArgs e)
    {
        string reference = PronounceReferenceBox.Text.Trim();
        if (reference.Length == 0)
        {
            PronounceStatusText.Text = "❌ 请先填写朗读目标";
            return;
        }
        try
        {
            PronouncePlayButton.IsEnabled = false;
            string audioPath = await GetAudioForTextAsync(reference, "pron_" + reference.GetHashCode().ToString("X")).ConfigureAwait(true);
            mediaPlayer.Open(new Uri(audioPath));
            mediaPlayer.Play();
            PronounceStatusText.Text = "正在播放示范朗读…";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            PronounceStatusText.Text = "❌ 示范播放失败：" + error.Message;
        }
        finally
        {
            PronouncePlayButton.IsEnabled = true;
        }
    }

    private void OnPronounceRecordClick(object sender, RoutedEventArgs e)
    {
        if (speechRecorder.IsRecording)
        {
            StopPronounceRecording();
            return;
        }
        try
        {
            PronounceRecordButton.IsEnabled = false;
            speechRecorder.StartRecording();
            recordedWav = [];
            recordedDurationMs = 0;
            PronounceRecordButton.Content = "■ 停止录音";
            PronounceRecordButton.IsEnabled = true;
            PronouncePlaybackButton.IsEnabled = false;
            PronounceSubmitButton.IsEnabled = false;
            PronounceRecordStatus.Text = "● 0.0s";
            recordTimer.Start();
        }
        catch (Exception error) when (error is InvalidOperationException or ExternalException)
        {
            PronounceRecordStatus.Text = string.Empty;
            PronounceStatusText.Text = "❌ " + error.Message;
            PronounceRecordButton.IsEnabled = true;
            PronounceRecordButton.Content = "🎙 点击录音";
        }
    }

    private void StopPronounceRecording()
    {
        recordTimer.Stop();
        try
        {
            recordedWav = speechRecorder.StopAndSave();
            recordedDurationMs = Math.Max(0, speechRecorder.ElapsedMs);
            PronounceRecordButton.Content = "🎙 点击录音";
            PronounceRecordStatus.Text = $"已录制 {recordedDurationMs / 1000.0:F1}s · {recordedWav.Length / 1024.0:F0}KB";
            PronouncePlaybackButton.IsEnabled = recordedWav.Length > 0;
            PronounceSubmitButton.IsEnabled = true;
            PronounceStatusText.Text = speechCaps is { CloudAvailable: true }
                ? "录音完成：提交后云端将按录音逐音素评分"
                : "录音完成：提交后按跟读打字文本本地评分";
        }
        catch (Exception error) when (error is InvalidOperationException or ExternalException)
        {
            PronounceRecordButton.Content = "🎙 点击录音";
            PronounceRecordStatus.Text = string.Empty;
            PronounceStatusText.Text = "❌ 录音失败：" + error.Message;
        }
    }

    private void OnRecordTimerTick(object? sender, EventArgs e)
    {
        if (!speechRecorder.IsRecording)
        {
            recordTimer.Stop();
            return;
        }
        int elapsedMs = speechRecorder.ElapsedMs;
        PronounceRecordStatus.Text = $"● {elapsedMs / 1000.0:F1}s";
        if (elapsedMs >= SpeechRecorder.MaxRecordingSeconds * 1000)
        {
            // Server cap (Azure REST 30 s): stop automatically and keep data.
            StopPronounceRecording();
            PronounceStatusText.Text = "已达 30 秒上限，录音自动停止";
        }
    }

    private void OnPronouncePlaybackClick(object sender, RoutedEventArgs e)
    {
        if (recordedWav.Length == 0)
        {
            return;
        }
        try
        {
            string tempPath = Path.Combine(Path.GetTempPath(), "lingua_pulse_pronounce_playback.wav");
            File.WriteAllBytes(tempPath, recordedWav);
            mediaPlayer.Open(new Uri(tempPath));
            mediaPlayer.Play();
        }
        catch (Exception error) when (error is InvalidOperationException or IOException or UriFormatException)
        {
            PronounceStatusText.Text = "❌ 试听失败：" + error.Message;
        }
    }

    private async void OnPronounceSubmitClick(object sender, RoutedEventArgs e)
    {
        string reference = PronounceReferenceBox.Text.Trim();
        string spoken = PronounceSpokenBox.Text.Trim();
        if (reference.Length == 0)
        {
            PronounceStatusText.Text = "❌ 请先填写朗读目标句子";
            return;
        }
        if (spoken.Length == 0 && recordedWav.Length == 0)
        {
            PronounceStatusText.Text = "❌ 请先录音或填写跟读文本（免费档必须提供跟读文本）";
            return;
        }
        if (reference.Length > speechCaps?.Limits.MaxReferenceChars)
        {
            PronounceStatusText.Text = $"❌ 朗读目标超过 {speechCaps.Limits.MaxReferenceChars} 字上限";
            return;
        }

        PronounceSubmitButton.IsEnabled = false;
        PronounceProgressBar.Visibility = Visibility.Visible;
        PronounceStatusText.Text = "正在评测…";
        try
        {
            string difficulty = (PronounceDifficultyBox.SelectedItem as ComboBoxItem)?.Content as string ?? "B1";
            var request = new SpeechAssessRequest
            {
                ReferenceText = reference,
                AccentTarget = "en-US",
                SentenceId = "custom",
                Difficulty = difficulty,
                SpokenText = spoken.Length > 0 ? spoken : null,
                AudioBase64 = recordedWav.Length > 0 && speechCaps is { Tier: "paid", UploadedAudioSupported: true }
                    ? Convert.ToBase64String(recordedWav)
                    : null,
                DurationMs = recordedDurationMs > 0 ? recordedDurationMs : null,
            };
            SpeechAssessResponse response = await apiClient.AssessSpeechAsync(request).ConfigureAwait(true);
            RenderSpeechAssessment(response);
            PronounceStatusText.Text = "✅ 评测完成，学习记录已同步云端（发音 attempt + 等级重推导）";
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            PronounceStatusText.Text = "❌ " + error.Message;
        }
        finally
        {
            PronounceSubmitButton.IsEnabled = true;
            PronounceProgressBar.Visibility = Visibility.Collapsed;
        }
    }

    private void RenderSpeechAssessment(SpeechAssessResponse response)
    {
        SpeechAssessment assessment = response.Assessment;
        PronounceResultPanel.Visibility = Visibility.Visible;
        PronounceOverallText.Text = assessment.OverallScore.ToString("F0");
        PronounceOverallText.Foreground = ScoreBrush(assessment.OverallScore);
        string providerLabel = response.Provider == "local" ? "本地文本评分" : "云端评测 · " + response.Provider;
        PronounceProviderText.Text = $"{providerLabel} · 识别词 {assessment.MatchedWords}/{assessment.TotalWords}"
            + (response.Fallback && response.FallbackReason.Length > 0 ? $"（回退：{response.FallbackReason}）" : string.Empty);

        SetScoreBar(PronounceAccuracyBar, PronounceAccuracyScore, assessment.AccuracyScore);
        SetScoreBar(PronounceFluencyBar, PronounceFluencyScore, assessment.FluencyScore);
        SetScoreBar(PronounceCompletenessBar, PronounceCompletenessScore, assessment.CompletenessScore);
        SetScoreBar(PronounceProsodyBar, PronounceProsodyScore, assessment.ProsodyScore);

        List<WordChipViewModel> chips = assessment.Words
            .Select(word => new WordChipViewModel(
                WordChipLabel(word),
                WordChipBackground(word),
                $"{word.Word} → {word.Spoken} · {word.AccuracyScore:F0} 分 · {WordErrorLabel(word.ErrorType)}"))
            .ToList();
        PronounceWordChips.ItemsSource = chips;

        PronounceWeakPhonemesText.Text = assessment.WeakPhonemes.Count > 0
            ? "弱音素：" + string.Join("  ", assessment.WeakPhonemes)
            : string.Empty;
        PronounceTipText.Text = assessment.CoachingTip ?? string.Empty;
        if (response.Level is { } level)
        {
            LevelBadgeText.Text = "CEFR " + (string.IsNullOrEmpty(level.CefrLevel) ? "—" : level.CefrLevel);
            LevelDetailText.Text = $"综合分 {level.CalibratedScore:F0} · 样本 {level.TotalAttempts} 条学习记录";
        }
    }

    private static void SetScoreBar(ProgressBar bar, TextBlock scoreText, double score)
    {
        double clamped = Math.Clamp(score, 0, 100);
        bar.Value = clamped;
        bar.Foreground = ScoreBrush(clamped);
        scoreText.Text = clamped.ToString("F0");
    }

    private static string WordChipLabel(WordEvaluation word) =>
        word.ErrorType == "Omission" ? word.Word + " (漏读)" : word.Word;

    private static string WordChipBackground(WordEvaluation word) => word.ErrorType switch
    {
        "None" => word.AccuracyScore >= 90 ? "#A7F3D0" : "#D1FAE5",
        "Omission" => "#FDE68A",
        _ => "#FECACA",
    };

    private static string WordErrorLabel(string errorType) => errorType switch
    {
        "None" => "发音正确",
        "Omission" => "漏读",
        "Mispronunciation" => "发音不准",
        _ => errorType,
    };

    private static System.Windows.Media.Brush ScoreBrush(double score) => score switch
    {
        >= 85 => new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(0x05, 0x96, 0x69)),
        >= 70 => new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(0x43, 0x38, 0xCA)),
        >= 50 => new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(0xB4, 0x53, 0x09)),
        _ => new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(0xB9, 0x1C, 0x1C)),
    };

    /// <summary>Clears pronunciation state (logout / session reset).</summary>
    private void ResetPronounceState()
    {
        recordTimer.Stop();
        if (speechRecorder.IsRecording)
        {
            speechRecorder.CancelRecording();
        }
        recordedWav = [];
        recordedDurationMs = 0;
        speechCaps = null;
        PronounceRecordButton.Content = "🎙 点击录音";
        PronounceRecordStatus.Text = string.Empty;
        PronouncePlaybackButton.IsEnabled = false;
        PronounceSubmitButton.IsEnabled = false;
        PronounceReferenceBox.Clear();
        PronounceSpokenBox.Clear();
        PronounceCapsText.Text = string.Empty;
        PronounceStatusText.Text = string.Empty;
        PronounceResultPanel.Visibility = Visibility.Collapsed;
        PronounceWordChips.ItemsSource = null;
    }
}