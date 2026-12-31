using System.Windows;
using LinguaPulse.Wpf.Models;

namespace LinguaPulse.Wpf;

/// <summary>
/// Home hub learning cards (partial of MainWindow). Mirrors the Flutter home
/// cards that the cloud derives server-side: streak + XP league progress,
/// daily quests, a 12-week XP heatmap and the recent-learning timeline.
/// All numbers come from GET /api/users/me/history — no local re-derivation.
/// </summary>
public partial class MainWindow
{
    /// <summary>Renders streak / XP / quests / heatmap / timeline from history.</summary>
    private void RenderHomeCards(HistoryResponse history)
    {
        LearningProgress progress = history.Progress;
        StreakText.Text = progress.StreakDays > 0
            ? $"🔥 连续学习 {progress.StreakDays} 天"
            : "🔥 今天练一句，点亮连续学习";
        XpText.Text = $"⚡ 总经验 {progress.TotalXp} · 今日 {progress.TodayXp}/{progress.DailyGoalXp}";
        LeagueText.Text = string.IsNullOrEmpty(progress.LeagueName)
            ? string.Empty
            : $"{progress.LeagueName} 第 {progress.LeagueRank} 名 · 晋级还差 {progress.XpToPromote} XP";
        ComboText.Text = progress.ComboCount > 0 ? $"连击 ×{progress.ComboCount}" : string.Empty;
        QuestsText.Text = BuildQuestLine(progress.DailyQuests);
        HeatmapCells.ItemsSource = BuildHeatmap(progress.ActivityByDate);
        TimelineItems.ItemsSource = BuildTimeline(history.Attempts);
    }

    /// <summary>Builds the quest summary line; ✓ marks a finished quest.</summary>
    private static string BuildQuestLine(List<DailyQuest> quests)
    {
        if (quests.Count == 0)
        {
            return "今日暂无任务，完成一次听写即可解锁";
        }
        return string.Join("；", quests.Select(quest =>
            (quest.CurrentCount >= quest.TargetCount ? "✓ " : "• ")
            + $"{quest.Title} {quest.CurrentCount}/{quest.TargetCount}（+{quest.RewardXp} XP）"));
    }

    /// <summary>
    /// Builds the GitHub-style heatmap: the last 12 weeks ending today, one
    /// cell per local day, colored by that day's XP from the cloud activity map.
    /// </summary>
    private static List<HeatmapCell> BuildHeatmap(Dictionary<string, int> activityByDate)
    {
        List<HeatmapCell> cells = [];
        DateOnly today = DateOnly.FromDateTime(DateTime.Today);
        for (int offset = 83; offset >= 0; offset--)
        {
            DateOnly day = today.AddDays(-offset);
            string key = day.ToString("yyyy-MM-dd");
            int xp = activityByDate.TryGetValue(key, out int value) ? Math.Max(0, value) : 0;
            cells.Add(new HeatmapCell(HeatmapColor(xp), $"{key} · {xp} XP"));
        }
        return cells;
    }

    /// <summary>Five-step intensity scale (zero → darkest green).</summary>
    private static string HeatmapColor(int xp) => xp switch
    {
        <= 0 => "#EBEDF0",
        < 10 => "#9BE9A8",
        < 20 => "#40C463",
        < 40 => "#30A14E",
        _ => "#216E39",
    };

    /// <summary>Builds the recent-learning timeline rows (newest first).</summary>
    private static List<TimelineRow> BuildTimeline(List<HistoryAttempt> attempts)
    {
        if (attempts.Count == 0)
        {
            return [new TimelineRow("还没有学习记录 —— 从今日练习包开始第一句吧")];
        }
        return attempts
            .Take(10)
            .Select(attempt => new TimelineRow(FormatTimelineLine(attempt)))
            .ToList();
    }

    private static string FormatTimelineLine(HistoryAttempt attempt)
    {
        string time = DateTimeOffset.TryParse(attempt.CreatedAt, out DateTimeOffset parsed)
            ? parsed.ToLocalTime().ToString("MM-dd HH:mm")
            : "—";
        string mode = attempt.Mode == "dictation" ? "听写" : "跟读";
        string sentence = attempt.ReferenceText.Length > 0
            ? attempt.ReferenceText
            : attempt.SentenceId;
        return $"{time} · {mode} · {attempt.Difficulty} · {attempt.OverallScore:F0} 分 · {TruncateTimeline(sentence, 56)}";
    }

    private static string TruncateTimeline(string text, int max) =>
        text.Length <= max ? text : text[..(max - 1)] + "…";

    /// <summary>Resets the card block (logout path).</summary>
    private void ClearHomeCards()
    {
        StreakText.Text = string.Empty;
        XpText.Text = string.Empty;
        LeagueText.Text = string.Empty;
        ComboText.Text = string.Empty;
        QuestsText.Text = string.Empty;
        HeatmapCells.ItemsSource = null;
        TimelineItems.ItemsSource = null;
    }

    /// <summary>Bind view-model for one heatmap cell (string → Brush via converter).</summary>
    public sealed record HeatmapCell(string CellColor, string ToolTip);

    /// <summary>Bind view-model for one timeline line.</summary>
    public sealed record TimelineRow(string Line);
}
