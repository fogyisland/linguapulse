using System.Text.Json.Serialization;

namespace LinguaPulse.Wpf.Models;

/// <summary>One phonetic cue attached to a lesson (linking, weak forms, ...).</summary>
public sealed class LessonCue
{
    [JsonPropertyName("phrase")]
    public string Phrase { get; set; } = string.Empty;

    [JsonPropertyName("ipa")]
    public string Ipa { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("explanation")]
    public string Explanation { get; set; } = string.Empty;
}

/// <summary>A dictation lesson served by GET /api/lessons (curriculum.js shape).</summary>
public sealed class Lesson
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;

    [JsonPropertyName("translation")]
    public string Translation { get; set; } = string.Empty;

    [JsonPropertyName("ipa")]
    public string Ipa { get; set; } = string.Empty;

    [JsonPropertyName("difficulty")]
    public string Difficulty { get; set; } = string.Empty;

    [JsonPropertyName("track")]
    public string Track { get; set; } = string.Empty;

    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;

    [JsonPropertyName("cues")]
    public List<LessonCue> Cues { get; set; } = [];
}

/// <summary>Payload of POST /api/auth/login on success.</summary>
public sealed class LoginResponse
{
    [JsonPropertyName("token")]
    public string Token { get; set; } = string.Empty;

    [JsonPropertyName("expiresAt")]
    public string? ExpiresAt { get; set; }

    [JsonPropertyName("user")]
    public PublicUser? User { get; set; }
}

/// <summary>Public user projection returned by the server (never secrets).</summary>
public sealed class PublicUser
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("username")]
    public string Username { get; set; } = string.Empty;

    [JsonPropertyName("displayName")]
    public string? DisplayName { get; set; }
}

/// <summary>Payload of GET /api/lessons.</summary>
public sealed class LessonsResponse
{
    [JsonPropertyName("lessons")]
    public List<Lesson> Lessons { get; set; } = [];

    [JsonPropertyName("total")]
    public int Total { get; set; }
}

/// <summary>Generic server error body: { "error": "..." }.</summary>
public sealed class ErrorResponse
{
    [JsonPropertyName("error")]
    public string Error { get; set; } = string.Empty;
}

// ==================== Phase 2: home hub ====================

/// <summary>CEFR proficiency assessment from GET /api/users/me/level.</summary>
public sealed class LevelAssessment
{
    [JsonPropertyName("cefrLevel")]
    public string CefrLevel { get; set; } = string.Empty;

    [JsonPropertyName("calibratedScore")]
    public double CalibratedScore { get; set; }

    [JsonPropertyName("totalAttempts")]
    public int TotalAttempts { get; set; }
}

/// <summary>Payload of GET /api/users/me/level.</summary>
public sealed class LevelResponse
{
    [JsonPropertyName("user")]
    public PublicUser? User { get; set; }

    [JsonPropertyName("level")]
    public LevelAssessment Level { get; set; } = new();
}

/// <summary>One lesson slot in the server-curated daily practice pack.</summary>
public sealed class DailyPracticeItem
{
    [JsonPropertyName("sentenceId")]
    public string SentenceId { get; set; } = string.Empty;

    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;

    [JsonPropertyName("translation")]
    public string Translation { get; set; } = string.Empty;

    [JsonPropertyName("ipa")]
    public string Ipa { get; set; } = string.Empty;

    [JsonPropertyName("difficulty")]
    public string Difficulty { get; set; } = string.Empty;

    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;

    [JsonPropertyName("dictationScore")]
    public double DictationScore { get; set; }

    [JsonPropertyName("attemptsToday")]
    public int AttemptsToday { get; set; }

    [JsonPropertyName("completed")]
    public bool Completed { get; set; }
}

/// <summary>Payload of GET /api/daily-practice.</summary>
public sealed class DailyPracticeResponse
{
    [JsonPropertyName("date")]
    public string Date { get; set; } = string.Empty;

    [JsonPropertyName("completedCount")]
    public int CompletedCount { get; set; }

    [JsonPropertyName("items")]
    public List<DailyPracticeItem> Items { get; set; } = [];
}

// ==================== Phase 2: word sprint ====================

/// <summary>One vocabulary entry from GET /api/wordlists/all/entries.</summary>
public sealed class WordSprintEntry
{
    [JsonPropertyName("word")]
    public string Word { get; set; } = string.Empty;

    [JsonPropertyName("phonetic")]
    public string Phonetic { get; set; } = string.Empty;

    [JsonPropertyName("phoneticUk")]
    public string PhoneticUk { get; set; } = string.Empty;

    [JsonPropertyName("phoneticUs")]
    public string PhoneticUs { get; set; } = string.Empty;

    [JsonPropertyName("stages")]
    public List<string> Stages { get; set; } = [];

    [JsonPropertyName("translations")]
    public List<WordTranslation> Translations { get; set; } = [];

    [JsonPropertyName("phrases")]
    public List<WordPhrase> Phrases { get; set; } = [];

    [JsonPropertyName("examples")]
    public List<WordExample> Examples { get; set; } = [];

    /// <summary>Short meaning line (first two translations), Flutter parity.</summary>
    public string ConciseMeaning => Translations.Count == 0
        ? "暂无释义"
        : string.Join("；", Translations.Take(2).Select(t =>
            t.Pos.Length > 0 ? t.Pos + " " + t.Mean : t.Mean));

    /// <summary>Stage badge text, mirrors the Flutter stageLabel getter.</summary>
    public string StageLabel
    {
        get
        {
            bool has(string s) => Stages.Contains(s);
            if (has("cet4") && has("cet6")) return "四级 · 六级";
            if (has("cet4")) return "大学四级";
            if (has("cet6")) return "大学六级";
            if (has("junior") && has("senior")) return "初中 · 高中";
            if (has("junior")) return "初中核心";
            if (has("senior")) return "高中核心";
            return "考纲词汇";
        }
    }
}

public sealed class WordTranslation
{
    [JsonPropertyName("pos")]
    public string Pos { get; set; } = string.Empty;

    [JsonPropertyName("mean")]
    public string Mean { get; set; } = string.Empty;
}

public sealed class WordPhrase
{
    [JsonPropertyName("phrase")]
    public string Phrase { get; set; } = string.Empty;

    [JsonPropertyName("mean")]
    public string Mean { get; set; } = string.Empty;
}

public sealed class WordExample
{
    [JsonPropertyName("en")]
    public string En { get; set; } = string.Empty;

    [JsonPropertyName("zh")]
    public string Zh { get; set; } = string.Empty;
}

/// <summary>Payload of GET /api/wordlists/all/entries.</summary>
public sealed class WordSprintPage
{
    [JsonPropertyName("total")]
    public int Total { get; set; }

    [JsonPropertyName("page")]
    public int Page { get; set; }

    [JsonPropertyName("pageSize")]
    public int PageSize { get; set; }

    [JsonPropertyName("items")]
    public List<WordSprintEntry> Items { get; set; } = [];
}

/// <summary>Context bundle from GET /api/wordlists/context.</summary>
public sealed class WordContextResponse
{
    [JsonPropertyName("entry")]
    public WordSprintEntry? Entry { get; set; }

    [JsonPropertyName("sentences")]
    public List<ContextSentence> Sentences { get; set; } = [];

    [JsonPropertyName("relatedWords")]
    public List<RelatedWord> RelatedWords { get; set; } = [];
}

public sealed class ContextSentence
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;

    [JsonPropertyName("translation")]
    public string Translation { get; set; } = string.Empty;
}

public sealed class RelatedWord
{
    [JsonPropertyName("word")]
    public string Word { get; set; } = string.Empty;

    [JsonPropertyName("mean")]
    public string Mean { get; set; } = string.Empty;
}

// ==================== Phase 2: wordbook + sync ====================

/// <summary>One mistake-wordbook entry (server merge model).</summary>
public sealed class WordbookEntry
{
    [JsonPropertyName("word")]
    public string Word { get; set; } = string.Empty;

    [JsonPropertyName("mistakes")]
    public int Mistakes { get; set; } = 1;

    [JsonPropertyName("lastAt")]
    public string LastAt { get; set; } = string.Empty;

    [JsonPropertyName("mastered")]
    public bool Mastered { get; set; }

    [JsonPropertyName("masteredAt")]
    public string MasteredAt { get; set; } = string.Empty;

    [JsonPropertyName("dueDate")]
    public string DueDate { get; set; } = string.Empty;
}

/// <summary>Inner payload of the wordbook endpoints (server merge model).</summary>
public sealed class WordbookPayload
{
    [JsonPropertyName("words")]
    public List<WordbookEntry> Words { get; set; } = [];

    [JsonPropertyName("updatedAt")]
    public string? UpdatedAt { get; set; }
}

/// <summary>Payload of GET / PUT /api/users/me/wordbook (double-nested).</summary>
public sealed class WordbookResponse
{
    [JsonPropertyName("wordbook")]
    public WordbookPayload Wordbook { get; set; } = new();
}

/// <summary>One learning attempt reported through POST /api/sync/upload.</summary>
public sealed class AttemptRecord
{
    [JsonPropertyName("clientAttemptId")]
    public string ClientAttemptId { get; set; } = Guid.NewGuid().ToString("N");

    [JsonPropertyName("sentenceId")]
    public string SentenceId { get; set; } = string.Empty;

    [JsonPropertyName("mode")]
    public string Mode { get; set; } = "dictation";

    [JsonPropertyName("difficulty")]
    public string Difficulty { get; set; } = "B1";

    [JsonPropertyName("overallScore")]
    public double OverallScore { get; set; }

    [JsonPropertyName("accuracyScore")]
    public double AccuracyScore { get; set; }

    [JsonPropertyName("fluencyScore")]
    public double FluencyScore { get; set; }

    [JsonPropertyName("completenessScore")]
    public double CompletenessScore { get; set; } = 100;

    [JsonPropertyName("prosodyScore")]
    public double ProsodyScore { get; set; }

    [JsonPropertyName("weakPhonemes")]
    public List<string> WeakPhonemes { get; set; } = [];

    [JsonPropertyName("recognizedText")]
    public string RecognizedText { get; set; } = string.Empty;

    [JsonPropertyName("referenceText")]
    public string ReferenceText { get; set; } = string.Empty;

    [JsonPropertyName("latencyMs")]
    public int LatencyMs { get; set; }

    [JsonPropertyName("createdAt")]
    public string CreatedAt { get; set; } = DateTimeOffset.UtcNow.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'");

    [JsonPropertyName("localDate")]
    public string LocalDate { get; set; } = DateTimeOffset.Now.ToString("yyyy-MM-dd");
}

/// <summary>Payload of POST /api/sync/upload.</summary>
public sealed class SyncUploadRequest
{
    [JsonPropertyName("attempts")]
    public List<AttemptRecord> Attempts { get; set; } = [];
}

/// <summary>Result of POST /api/sync/upload (progress re-derived server-side).</summary>
public sealed class SyncUploadResponse
{
    [JsonPropertyName("accepted")]
    public int Accepted { get; set; }

    [JsonPropertyName("totalAttempts")]
    public int TotalAttempts { get; set; }
}
