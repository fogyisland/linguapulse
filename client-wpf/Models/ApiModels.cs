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

// ==================== Phase 2b: home cards ====================

/// <summary>One server-derived daily quest of the progress engine.</summary>
public sealed class DailyQuest
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("targetCount")]
    public int TargetCount { get; set; }

    [JsonPropertyName("currentCount")]
    public int CurrentCount { get; set; }

    [JsonPropertyName("rewardXp")]
    public int RewardXp { get; set; }
}

/// <summary>Cloud-derived learning progress (progress_engine.js shape).</summary>
public sealed class LearningProgress
{
    [JsonPropertyName("streakDays")]
    public int StreakDays { get; set; }

    [JsonPropertyName("totalXp")]
    public int TotalXp { get; set; }

    [JsonPropertyName("dailyGoalXp")]
    public int DailyGoalXp { get; set; }

    [JsonPropertyName("todayXp")]
    public int TodayXp { get; set; }

    [JsonPropertyName("comboCount")]
    public int ComboCount { get; set; }

    [JsonPropertyName("leagueName")]
    public string LeagueName { get; set; } = string.Empty;

    [JsonPropertyName("leagueRank")]
    public int LeagueRank { get; set; }

    [JsonPropertyName("xpToPromote")]
    public int XpToPromote { get; set; }

    [JsonPropertyName("dailyQuests")]
    public List<DailyQuest> DailyQuests { get; set; } = [];

    [JsonPropertyName("activityByDate")]
    public Dictionary<string, int> ActivityByDate { get; set; } = [];

    [JsonPropertyName("lastActiveDate")]
    public string? LastActiveDate { get; set; }
}

/// <summary>One attempt in the recent-learning timeline (history endpoint).</summary>
public sealed class HistoryAttempt
{
    [JsonPropertyName("sentenceId")]
    public string SentenceId { get; set; } = string.Empty;

    [JsonPropertyName("mode")]
    public string Mode { get; set; } = string.Empty;

    [JsonPropertyName("difficulty")]
    public string Difficulty { get; set; } = string.Empty;

    [JsonPropertyName("overallScore")]
    public double OverallScore { get; set; }

    [JsonPropertyName("referenceText")]
    public string ReferenceText { get; set; } = string.Empty;

    [JsonPropertyName("createdAt")]
    public string CreatedAt { get; set; } = string.Empty;
}

/// <summary>Payload of GET /api/users/me/history.</summary>
public sealed class HistoryResponse
{
    [JsonPropertyName("attempts")]
    public List<HistoryAttempt> Attempts { get; set; } = [];

    [JsonPropertyName("progress")]
    public LearningProgress Progress { get; set; } = new();
}

// ==================== Phase 2b: scene trainer ====================

/// <summary>Scene summary in GET /api/scenes.</summary>
public sealed class SceneSummary
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("level")]
    public string Level { get; set; } = string.Empty;

    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("titleZh")]
    public string TitleZh { get; set; } = string.Empty;

    [JsonPropertyName("minutes")]
    public int Minutes { get; set; }

    [JsonPropertyName("turnCount")]
    public int TurnCount { get; set; }
}

/// <summary>Payload of GET /api/scenes.</summary>
public sealed class ScenesResponse
{
    [JsonPropertyName("scenes")]
    public List<SceneSummary> Scenes { get; set; } = [];

    [JsonPropertyName("total")]
    public int Total { get; set; }
}

/// <summary>One per-scene progress entry (server replays attempts).</summary>
public sealed class SceneProgressEntry
{
    [JsonPropertyName("sceneId")]
    public string SceneId { get; set; } = string.Empty;

    [JsonPropertyName("turnCount")]
    public int TurnCount { get; set; }

    [JsonPropertyName("turnsDone")]
    public int TurnsDone { get; set; }

    [JsonPropertyName("completed")]
    public bool Completed { get; set; }

    [JsonPropertyName("avgScore")]
    public double AvgScore { get; set; }
}

/// <summary>Payload of GET /api/scenes/progress.</summary>
public sealed class SceneProgressResponse
{
    [JsonPropertyName("progress")]
    public Dictionary<string, SceneProgressEntry> Progress { get; set; } = [];
}

/// <summary>One selectable reply of a scene turn (quality: best/ok/weak).</summary>
public sealed class SceneChoice
{
    [JsonPropertyName("en")]
    public string En { get; set; } = string.Empty;

    [JsonPropertyName("zh")]
    public string Zh { get; set; } = string.Empty;

    [JsonPropertyName("quality")]
    public string Quality { get; set; } = string.Empty;

    [JsonPropertyName("feedback")]
    public string Feedback { get; set; } = string.Empty;
}

/// <summary>One dialogue turn: NPC line + candidate replies + speech tip.</summary>
public sealed class SceneTurn
{
    [JsonPropertyName("system")]
    public SceneLine System { get; set; } = new();

    [JsonPropertyName("choices")]
    public List<SceneChoice> Choices { get; set; } = [];

    [JsonPropertyName("speechTip")]
    public string SpeechTip { get; set; } = string.Empty;
}

/// <summary>Bilingual NPC line.</summary>
public sealed class SceneLine
{
    [JsonPropertyName("en")]
    public string En { get; set; } = string.Empty;

    [JsonPropertyName("zh")]
    public string Zh { get; set; } = string.Empty;
}

/// <summary>One bilingual key phrase of a scene.</summary>
public sealed class SceneKeyPhrase
{
    [JsonPropertyName("en")]
    public string En { get; set; } = string.Empty;

    [JsonPropertyName("zh")]
    public string Zh { get; set; } = string.Empty;
}

/// <summary>Full scene from GET /api/scenes/{id}.</summary>
public sealed class SceneDetail
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("level")]
    public string Level { get; set; } = string.Empty;

    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("titleZh")]
    public string TitleZh { get; set; } = string.Empty;

    [JsonPropertyName("minutes")]
    public int Minutes { get; set; }

    [JsonPropertyName("intro")]
    public SceneLine Intro { get; set; } = new();

    [JsonPropertyName("tips")]
    public List<string> Tips { get; set; } = [];

    [JsonPropertyName("keyPhrases")]
    public List<SceneKeyPhrase> KeyPhrases { get; set; } = [];

    [JsonPropertyName("turns")]
    public List<SceneTurn> Turns { get; set; } = [];
}

/// <summary>Payload of GET /api/scenes/{id}.</summary>
public sealed class SceneDetailResponse
{
    [JsonPropertyName("scene")]
    public SceneDetail Scene { get; set; } = new();
}

// ==================== Phase 2c: pronunciation assessment ====================

/// <summary>Rate/size limits of the speech assessment pipeline.</summary>
public sealed class SpeechLimits
{
    [JsonPropertyName("maxAudioBytes")]
    public int MaxAudioBytes { get; set; }

    [JsonPropertyName("maxDurationMs")]
    public int MaxDurationMs { get; set; }

    [JsonPropertyName("maxReferenceChars")]
    public int MaxReferenceChars { get; set; }

    [JsonPropertyName("maxSpokenChars")]
    public int MaxSpokenChars { get; set; }
}

/// <summary>Provider availability for the speech assessment pipeline.</summary>
public sealed class SpeechCapabilities
{
    [JsonPropertyName("plan")]
    public string Plan { get; set; } = string.Empty;

    [JsonPropertyName("tier")]
    public string Tier { get; set; } = string.Empty;

    [JsonPropertyName("localAvailable")]
    public bool LocalAvailable { get; set; }

    [JsonPropertyName("cloudAvailable")]
    public bool CloudAvailable { get; set; }

    [JsonPropertyName("cloudProvider")]
    public string CloudProvider { get; set; } = string.Empty;

    [JsonPropertyName("defaultProvider")]
    public string DefaultProvider { get; set; } = string.Empty;

    [JsonPropertyName("uploadedAudioSupported")]
    public bool UploadedAudioSupported { get; set; }

    [JsonPropertyName("limits")]
    public SpeechLimits Limits { get; set; } = new();
}

/// <summary>One phoneme score inside a word evaluation.</summary>
public sealed class PhonemeEvaluation
{
    [JsonPropertyName("symbol")]
    public string Symbol { get; set; } = string.Empty;

    [JsonPropertyName("accuracyScore")]
    public double AccuracyScore { get; set; }

    [JsonPropertyName("errorType")]
    public string? ErrorType { get; set; }
}

/// <summary>Word-level evaluation: spoken form, score, error type, phonemes.</summary>
public sealed class WordEvaluation
{
    [JsonPropertyName("word")]
    public string Word { get; set; } = string.Empty;

    [JsonPropertyName("spoken")]
    public string Spoken { get; set; } = string.Empty;

    [JsonPropertyName("accuracyScore")]
    public double AccuracyScore { get; set; }

    [JsonPropertyName("errorType")]
    public string ErrorType { get; set; } = string.Empty;

    [JsonPropertyName("phonemes")]
    public List<PhonemeEvaluation> Phonemes { get; set; } = [];
}

/// <summary>Normalized assessment result (Azure-style five scores + words).</summary>
public sealed class SpeechAssessment
{
    [JsonPropertyName("overallScore")]
    public double OverallScore { get; set; }

    [JsonPropertyName("accuracyScore")]
    public double AccuracyScore { get; set; }

    [JsonPropertyName("fluencyScore")]
    public double FluencyScore { get; set; }

    [JsonPropertyName("completenessScore")]
    public double CompletenessScore { get; set; }

    [JsonPropertyName("prosodyScore")]
    public double ProsodyScore { get; set; }

    [JsonPropertyName("recognizedText")]
    public string RecognizedText { get; set; } = string.Empty;

    [JsonPropertyName("matchedWords")]
    public int MatchedWords { get; set; }

    [JsonPropertyName("totalWords")]
    public int TotalWords { get; set; }

    [JsonPropertyName("words")]
    public List<WordEvaluation> Words { get; set; } = [];

    [JsonPropertyName("weakPhonemes")]
    public List<string> WeakPhonemes { get; set; } = [];

    [JsonPropertyName("coachingTip")]
    public string? CoachingTip { get; set; }
}

/// <summary>Request body of POST /api/assess/speech (spokenText or audio).</summary>
public sealed class SpeechAssessRequest
{
    [JsonPropertyName("referenceText")]
    public string ReferenceText { get; set; } = string.Empty;

    [JsonPropertyName("accentTarget")]
    public string AccentTarget { get; set; } = "en-US";

    [JsonPropertyName("sentenceId")]
    public string SentenceId { get; set; } = "custom";

    [JsonPropertyName("difficulty")]
    public string Difficulty { get; set; } = "B1";

    [JsonPropertyName("spokenText")]
    public string? SpokenText { get; set; }

    [JsonPropertyName("audioBase64")]
    public string? AudioBase64 { get; set; }

    [JsonPropertyName("durationMs")]
    public int? DurationMs { get; set; }

    [JsonPropertyName("clientAttemptId")]
    public string? ClientAttemptId { get; set; }

    [JsonPropertyName("localDate")]
    public string? LocalDate { get; set; }
}

/// <summary>Response of POST /api/assess/speech; the server records the
/// pronunciation attempt itself and re-derives the CEFR level.</summary>
public sealed class SpeechAssessResponse
{
    [JsonPropertyName("assessment")]
    public SpeechAssessment Assessment { get; set; } = new();

    [JsonPropertyName("level")]
    public LevelAssessment? Level { get; set; }

    [JsonPropertyName("provider")]
    public string Provider { get; set; } = string.Empty;

    [JsonPropertyName("tier")]
    public string Tier { get; set; } = string.Empty;

    [JsonPropertyName("fallback")]
    public bool Fallback { get; set; }

    [JsonPropertyName("fallbackReason")]
    public string FallbackReason { get; set; } = string.Empty;
}

/// <summary>One graded picture book in the catalog (list payload; pages are
/// fetched separately by the reader).</summary>
public sealed class StoryListItem
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("titleZh")]
    public string TitleZh { get; set; } = string.Empty;

    [JsonPropertyName("level")]
    public string Level { get; set; } = string.Empty;

    [JsonPropertyName("topic")]
    public string Topic { get; set; } = string.Empty;

    [JsonPropertyName("coverEmoji")]
    public string CoverEmoji { get; set; } = string.Empty;

    [JsonPropertyName("summary")]
    public string Summary { get; set; } = string.Empty;

    [JsonPropertyName("sentenceCount")]
    public int SentenceCount { get; set; }

    [JsonPropertyName("wordCount")]
    public int WordCount { get; set; }

    [JsonPropertyName("readingMinutes")]
    public int ReadingMinutes { get; set; }

    [JsonPropertyName("hasImages")]
    public bool HasImages { get; set; }
}

/// <summary>Payload of GET /api/resources/stories.</summary>
public sealed class StoriesResponse
{
    [JsonPropertyName("total")]
    public int Total { get; set; }

    [JsonPropertyName("topics")]
    public List<string> Topics { get; set; } = [];

    [JsonPropertyName("items")]
    public List<StoryListItem> Items { get; set; } = [];
}

/// <summary>One illustrated page: English line plus Chinese gloss.</summary>
public sealed class StorySentence
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;

    [JsonPropertyName("translation")]
    public string Translation { get; set; } = string.Empty;
}

/// <summary>Full picture book (reader payload).</summary>
public sealed class StoryDetail
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("title")]
    public string Title { get; set; } = string.Empty;

    [JsonPropertyName("titleZh")]
    public string TitleZh { get; set; } = string.Empty;

    [JsonPropertyName("level")]
    public string Level { get; set; } = string.Empty;

    [JsonPropertyName("topic")]
    public string Topic { get; set; } = string.Empty;

    [JsonPropertyName("coverEmoji")]
    public string CoverEmoji { get; set; } = string.Empty;

    [JsonPropertyName("summary")]
    public string Summary { get; set; } = string.Empty;

    [JsonPropertyName("sentences")]
    public List<StorySentence> Sentences { get; set; } = [];

    [JsonPropertyName("wordCount")]
    public int WordCount { get; set; }

    [JsonPropertyName("readingMinutes")]
    public int ReadingMinutes { get; set; }
}

/// <summary>Envelope of GET /api/resources/stories/{id}.</summary>
public sealed class StoryDetailResponse
{
    [JsonPropertyName("story")]
    public StoryDetail Story { get; set; } = new();
}

// ==================== Phase 3: settings & about ====================

/// <summary>One Edge-TTS voice in the server catalogue (daily audit).</summary>
public sealed class VoiceInfo
{
    [JsonPropertyName("shortName")]
    public string ShortName { get; set; } = string.Empty;

    [JsonPropertyName("locale")]
    public string Locale { get; set; } = string.Empty;

    [JsonPropertyName("displayName")]
    public string? DisplayName { get; set; }

    [JsonPropertyName("gender")]
    public string? Gender { get; set; }
}

/// <summary>Grouped voice catalogue; null before the first audit.</summary>
public sealed class VoiceCatalog
{
    [JsonPropertyName("voices")]
    public List<VoiceInfo> Voices { get; set; } = [];
}

/// <summary>Payload of GET /api/voice-catalog.</summary>
public sealed class VoiceCatalogResponse
{
    [JsonPropertyName("catalog")]
    public VoiceCatalog? Catalog { get; set; }
}

/// <summary>Payload of PUT /api/users/me/profile.</summary>
public sealed class ProfileUpdateResponse
{
    [JsonPropertyName("user")]
    public PublicUser? User { get; set; }
}

/// <summary>Payload of GET /api/users/me/settings.</summary>
public sealed class UserSettingsResponse
{
    [JsonPropertyName("preferredVoice")]
    public string PreferredVoice { get; set; } = string.Empty;
}

/// <summary>Payload of POST /api/users/me/password (token rotates).</summary>
public sealed class PasswordChangeResponse
{
    [JsonPropertyName("ok")]
    public bool Ok { get; set; }

    [JsonPropertyName("token")]
    public string? Token { get; set; }

    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;
}

/// <summary>Cloud about-page payload (GET /api/about; public).</summary>
public sealed class AboutProject
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("tagline")]
    public string Tagline { get; set; } = string.Empty;

    [JsonPropertyName("summary")]
    public string Summary { get; set; } = string.Empty;

    [JsonPropertyName("version")]
    public string Version { get; set; } = string.Empty;

    [JsonPropertyName("repository")]
    public string Repository { get; set; } = string.Empty;

    [JsonPropertyName("siteUrl")]
    public string SiteUrl { get; set; } = string.Empty;
}

public sealed class AboutAuthor
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("displayName")]
    public string? DisplayName { get; set; }

    [JsonPropertyName("organization")]
    public string Organization { get; set; } = string.Empty;

    [JsonPropertyName("email")]
    public string Email { get; set; } = string.Empty;
}

public sealed class AboutDonation
{
    [JsonPropertyName("enabled")]
    public bool Enabled { get; set; }

    [JsonPropertyName("note")]
    public string Note { get; set; } = string.Empty;

    [JsonPropertyName("wechatId")]
    public string WechatId { get; set; } = string.Empty;

    [JsonPropertyName("qrUrl")]
    public string QrUrl { get; set; } = string.Empty;
}

public sealed class AboutResponse
{
    [JsonPropertyName("project")]
    public AboutProject? Project { get; set; }

    [JsonPropertyName("author")]
    public AboutAuthor? Author { get; set; }

    [JsonPropertyName("donation")]
    public AboutDonation? Donation { get; set; }
}

/// <summary>Donation goal progress (GET /api/donations/summary; public).</summary>
public sealed class DonationSummary
{
    [JsonPropertyName("enabled")]
    public bool Enabled { get; set; }

    [JsonPropertyName("goalCents")]
    public long GoalCents { get; set; }

    [JsonPropertyName("goalNote")]
    public string GoalNote { get; set; } = string.Empty;

    [JsonPropertyName("raisedCents")]
    public long RaisedCents { get; set; }

    [JsonPropertyName("supporters")]
    public int Supporters { get; set; }

    [JsonPropertyName("donation")]
    public AboutDonation? Donation { get; set; }
}
