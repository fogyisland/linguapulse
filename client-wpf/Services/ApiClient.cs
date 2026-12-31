using System.Net.Http;
using System.Net.Http.Json;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LinguaPulse.Wpf.Models;

namespace LinguaPulse.Wpf.Services;

/// <summary>
/// REST client for the LinguaPulse cloud server. Phase 1 surface: login,
/// lesson list and Edge-TTS synthesis (WAV) through /v1/audio/speech using
/// the cloud account token as Bearer credential.
/// </summary>
public sealed class ApiClient : IDisposable
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    private readonly HttpClient httpClient;

    public ApiClient()
    {
        httpClient = new HttpClient() { Timeout = TimeSpan.FromSeconds(20) };
    }

    public string BaseUrl { get; private set; } = string.Empty;

    public string? Token { get; private set; }

    public bool HasToken => !string.IsNullOrEmpty(Token);

    /// <summary>Sets the server origin (no trailing slash) and bearer token.</summary>
    public void Configure(string baseUrl, string? token)
    {
        BaseUrl = baseUrl.Trim().TrimEnd('/');
        Token = string.IsNullOrWhiteSpace(token) ? null : token;
    }

    /// <summary>Normalizes a user-entered server URL; returns null when invalid.</summary>
    public static string? NormalizeServerUrl(string rawUrl)
    {
        string candidate = rawUrl.Trim().TrimEnd('/');
        if (!Uri.TryCreate(candidate, UriKind.Absolute, out Uri? uri) ||
            (uri.Scheme != "http" && uri.Scheme != "https"))
        {
            return null;
        }
        return candidate;
    }

    public async Task<LoginResponse> LoginAsync(string username, string password, CancellationToken cancellationToken = default)
    {
        var payload = new { username, password };
        using HttpResponseMessage response = await PostJsonAsync("/api/auth/login", payload, cancellationToken);
        return await ReadJsonOrThrowAsync<LoginResponse>(response, "登录").ConfigureAwait(false);
    }

    public async Task LogoutAsync(CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(BaseUrl) || string.IsNullOrEmpty(Token))
        {
            return;
        }
        try
        {
            using HttpResponseMessage _ = await PostJsonAsync("/api/auth/logout", new { }, cancellationToken).ConfigureAwait(false);
        }
        catch (Exception error) when (error is HttpRequestException or TaskCanceledException or InvalidOperationException)
        {
            // Best-effort revocation; local logout always completes.
        }
    }

    public async Task<List<Lesson>> GetLessonsAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/lessons", cancellationToken);
        LessonsResponse body = await ReadJsonOrThrowAsync<LessonsResponse>(response, "获取课程").ConfigureAwait(false);
        return body.Lessons;
    }

    /// <summary>Fetches the CEFR level assessment for the signed-in user.</summary>
    public async Task<LevelAssessment> GetLevelAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/users/me/level", cancellationToken);
        LevelResponse body = await ReadJsonOrThrowAsync<LevelResponse>(response, "获取等级").ConfigureAwait(false);
        return body.Level;
    }

    /// <summary>Fetches the server-curated daily practice pack (3 lessons).</summary>
    public async Task<DailyPracticeResponse> GetDailyPracticeAsync(int count = 3, CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync($"/api/daily-practice?count={count}", cancellationToken);
        return await ReadJsonOrThrowAsync<DailyPracticeResponse>(response, "获取今日练习").ConfigureAwait(false);
    }

    /// <summary>Fetches one merged word-list page (school/CET vocabularies).</summary>
    public async Task<WordSprintPage> GetWordEntriesAsync(string stage = "all", string query = "", int page = 1, int pageSize = 80, CancellationToken cancellationToken = default)
    {
        string path = $"/api/wordlists/all/entries?stage={Uri.EscapeDataString(stage)}&page={page}&pageSize={pageSize}";
        if (query.Trim().Length > 0)
        {
            path += "&q=" + Uri.EscapeDataString(query.Trim());
        }
        using HttpResponseMessage response = await GetAsync(path, cancellationToken);
        return await ReadJsonOrThrowAsync<WordSprintPage>(response, "获取词库").ConfigureAwait(false);
    }

    /// <summary>Fetches sentences and related words around one vocabulary word.</summary>
    public async Task<WordContextResponse> GetWordContextAsync(string word, CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync($"/api/wordlists/context?word={Uri.EscapeDataString(word)}", cancellationToken);
        return await ReadJsonOrThrowAsync<WordContextResponse>(response, "获取语境").ConfigureAwait(false);
    }

    /// <summary>Downloads the user's mistake wordbook (cloud copy).</summary>
    public async Task<List<WordbookEntry>> GetWordbookAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/users/me/wordbook", cancellationToken);
        WordbookResponse body = await ReadJsonOrThrowAsync<WordbookResponse>(response, "获取生词本").ConfigureAwait(false);
        return body.Wordbook.Words;
    }

    /// <summary>Uploads the local wordbook; the server merges per word.</summary>
    public async Task<List<WordbookEntry>> PutWordbookAsync(List<WordbookEntry> wordbook, CancellationToken cancellationToken = default)
    {
        var payload = new { words = wordbook };
        using HttpResponseMessage response = await PostJsonAsync("/api/users/me/wordbook", payload, cancellationToken, put: true);
        WordbookResponse body = await ReadJsonOrThrowAsync<WordbookResponse>(response, "同步生词本").ConfigureAwait(false);
        return body.Wordbook.Words;
    }

    /// <summary>Uploads learning attempts; the cloud re-derives progress/level.</summary>
    public async Task<SyncUploadResponse> SyncUploadAsync(List<AttemptRecord> attempts, CancellationToken cancellationToken = default)
    {
        var payload = new SyncUploadRequest { Attempts = attempts };
        using HttpResponseMessage response = await PostJsonAsync("/api/sync/upload", payload, cancellationToken);
        return await ReadJsonOrThrowAsync<SyncUploadResponse>(response, "上传学习记录").ConfigureAwait(false);
    }

    /// <summary>Learning history: recent attempts + derived progress (quests, streak, heatmap).</summary>
    public async Task<HistoryResponse> GetHistoryAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/users/me/history", cancellationToken);
        return await ReadJsonOrThrowAsync<HistoryResponse>(response, "获取学习历史").ConfigureAwait(false);
    }

    /// <summary>Scene catalog (static registry, no auth required).</summary>
    public async Task<ScenesResponse> GetScenesAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/scenes", cancellationToken);
        return await ReadJsonOrThrowAsync<ScenesResponse>(response, "获取场景目录").ConfigureAwait(false);
    }

    /// <summary>Per-scene progress derived by replaying attempts (login required).</summary>
    public async Task<SceneProgressResponse> GetSceneProgressAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/scenes/progress", cancellationToken);
        return await ReadJsonOrThrowAsync<SceneProgressResponse>(response, "获取场景进度").ConfigureAwait(false);
    }

    /// <summary>Full scene detail (intro, roles, key phrases, dialogue turns).</summary>
    public async Task<SceneDetail> GetSceneDetailAsync(string sceneId, CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync($"/api/scenes/{Uri.EscapeDataString(sceneId)}", cancellationToken);
        SceneDetailResponse body = await ReadJsonOrThrowAsync<SceneDetailResponse>(response, "获取场景详情").ConfigureAwait(false);
        return body.Scene;
    }

    /// <summary>Plan/limits of the pronunciation pipeline for the signed-in user.</summary>
    public async Task<SpeechCapabilities> GetSpeechCapabilitiesAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/assess/speech/capabilities", cancellationToken);
        return await ReadJsonOrThrowAsync<SpeechCapabilities>(response, "获取评测能力").ConfigureAwait(false);
    }

    /// <summary>
    /// Submits one pronunciation assessment. Free plans score locally from
    /// spokenText; paid + Azure plans score the uploaded WAV audio.
    /// </summary>
    public async Task<SpeechAssessResponse> AssessSpeechAsync(SpeechAssessRequest request, CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await PostJsonAsync("/api/assess/speech", request, cancellationToken);
        return await ReadJsonOrThrowAsync<SpeechAssessResponse>(response, "发音评测").ConfigureAwait(false);
    }

    /// <summary>
    /// Loads the graded picture-book catalog with filters applied (public
    /// endpoint; empty filters are omitted from the query string).
    /// </summary>
    public async Task<StoriesResponse> GetStoriesAsync(string level = "", string topic = "", string query = "", int limit = 60, int offset = 0, CancellationToken cancellationToken = default)
    {
        List<string> parts = [$"limit={limit}", $"offset={offset}"];
        if (level.Length > 0)
        {
            parts.Add("level=" + Uri.EscapeDataString(level));
        }
        if (topic.Length > 0)
        {
            parts.Add("topic=" + Uri.EscapeDataString(topic));
        }
        if (query.Trim().Length > 0)
        {
            parts.Add("q=" + Uri.EscapeDataString(query.Trim()));
        }
        string path = "/api/resources/stories?" + string.Join('&', parts);
        using HttpResponseMessage response = await GetAsync(path, cancellationToken);
        return await ReadJsonOrThrowAsync<StoriesResponse>(response, "获取绘本目录").ConfigureAwait(false);
    }

    /// <summary>
    /// Opens one full picture book with pages in order. Story ids come from
    /// the catalog, so anything that could escape the URL path is rejected.
    /// </summary>
    public async Task<StoryDetail> GetStoryDetailAsync(string storyId, CancellationToken cancellationToken = default)
    {
        string clean = storyId.Trim();
        if (clean.Length == 0 || clean.Contains('/') || clean.Any(char.IsWhiteSpace))
        {
            throw new InvalidOperationException($"绘本 ID 无效：{storyId}");
        }
        using HttpResponseMessage response = await GetAsync($"/api/resources/stories/{Uri.EscapeDataString(clean)}", cancellationToken);
        StoryDetailResponse envelope = await ReadJsonOrThrowAsync<StoryDetailResponse>(response, "获取绘本详情").ConfigureAwait(false);
        return envelope.Story;
    }

    /// <summary>
    /// Registers a new cloud account (public). The server answers with the
    /// same envelope as login, so the caller can sign in immediately.
    /// </summary>
    public async Task<LoginResponse> RegisterAsync(string username, string password, string? displayName, CancellationToken cancellationToken = default)
    {
        var payload = new Dictionary<string, object>
        {
            ["username"] = username.Trim(),
            ["password"] = password,
        };
        if (!string.IsNullOrWhiteSpace(displayName))
        {
            payload["displayName"] = displayName.Trim();
        }
        using HttpResponseMessage response = await PostJsonAsync("/api/auth/register", payload, cancellationToken);
        return await ReadJsonOrThrowAsync<LoginResponse>(response, "注册账号").ConfigureAwait(false);
    }

    /// <summary>
    /// Grouped Edge-TTS voice catalogue (public). Catalog is null before the
    /// first daily audit — callers fall back to their bundled list.
    /// </summary>
    public async Task<VoiceCatalogResponse> GetVoiceCatalogAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/voice-catalog", cancellationToken);
        return await ReadJsonOrThrowAsync<VoiceCatalogResponse>(response, "获取音色目录").ConfigureAwait(false);
    }

    /// <summary>
    /// Saves the personal TTS voice on the cloud profile (PUT). Empty clears
    /// the override so the site default chain applies again.
    /// </summary>
    public async Task<ProfileUpdateResponse> UpdatePreferredVoiceAsync(string voice, CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await PostJsonAsync("/api/users/me/profile", new { preferredVoice = voice.Trim() }, cancellationToken, put: true);
        return await ReadJsonOrThrowAsync<ProfileUpdateResponse>(response, "保存朗读音色").ConfigureAwait(false);
    }

    /// <summary>
    /// Loads the cloud-synced device settings doc (personal voice included).
    /// </summary>
    public async Task<UserSettingsResponse> GetUserSettingsAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/users/me/settings", cancellationToken);
        return await ReadJsonOrThrowAsync<UserSettingsResponse>(response, "获取云端设置").ConfigureAwait(false);
    }

    /// <summary>
    /// Rotates the account password. The returned token must replace the
    /// stored session token.
    /// </summary>
    public async Task<PasswordChangeResponse> ChangePasswordAsync(string currentPassword, string newPassword, CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await PostJsonAsync("/api/users/me/password", new { currentPassword, newPassword }, cancellationToken);
        return await ReadJsonOrThrowAsync<PasswordChangeResponse>(response, "修改密码").ConfigureAwait(false);
    }

    /// <summary>Cloud about-page content (public).</summary>
    public async Task<AboutResponse> GetAboutAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/about", cancellationToken);
        return await ReadJsonOrThrowAsync<AboutResponse>(response, "获取项目信息").ConfigureAwait(false);
    }

    /// <summary>Donation goal progress (public; best-effort).</summary>
    public async Task<DonationSummary> GetDonationSummaryAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/donations/summary", cancellationToken);
        return await ReadJsonOrThrowAsync<DonationSummary>(response, "获取捐赠状态").ConfigureAwait(false);
    }

    /// <summary>
    /// Synthesizes speech through the server Edge-TTS proxy. MP3 is the only
    /// format both the built-in Edge path and typical upstreams produce, and
    /// it plays natively through WPF MediaPlayer / rodio (minimp3).
    /// </summary>
    public async Task<byte[]> SynthesizeSpeechAsync(string text, string voice, string format = "mp3", double speed = 1.0, CancellationToken cancellationToken = default)
    {
        var payload = new
        {
            model = "tts-1",
            input = text,
            voice,
            response_format = format,
            speed,
        };
        using HttpResponseMessage response = await PostJsonAsync("/v1/audio/speech", payload, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException(await DescribeFailureAsync(response, "语音合成").ConfigureAwait(false));
        }
        byte[] audio = await response.Content.ReadAsByteArrayAsync(cancellationToken).ConfigureAwait(false);
        if (audio.Length == 0)
        {
            throw new HttpRequestException("语音合成返回了空音频");
        }
        return audio;
    }

    private async Task<HttpResponseMessage> PostJsonAsync(string path, object payload, CancellationToken cancellationToken, bool put = false)
    {
        EnsureConfigured();
        using HttpRequestMessage request = new(put ? HttpMethod.Put : HttpMethod.Post, BaseUrl + path);
        request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        ApplyAuth(request);
        return await httpClient.SendAsync(request, cancellationToken).ConfigureAwait(false);
    }

    private async Task<HttpResponseMessage> GetAsync(string path, CancellationToken cancellationToken)
    {
        EnsureConfigured();
        using HttpRequestMessage request = new(HttpMethod.Get, BaseUrl + path);
        ApplyAuth(request);
        return await httpClient.SendAsync(request, cancellationToken).ConfigureAwait(false);
    }

    private void ApplyAuth(HttpRequestMessage request)
    {
        if (HasToken)
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", Token);
        }
    }

    private void EnsureConfigured()
    {
        if (string.IsNullOrEmpty(BaseUrl))
        {
            throw new InvalidOperationException("ApiClient 未配置服务器地址");
        }
    }

    private static async Task<T> ReadJsonOrThrowAsync<T>(HttpResponseMessage response, string operation)
    {
        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException(await DescribeFailureAsync(response, operation).ConfigureAwait(false));
        }
        T body = await response.Content.ReadFromJsonAsync<T>(JsonOptions).ConfigureAwait(false)
            ?? throw new HttpRequestException(operation + "返回了空数据");
        return body;
    }

    /// <summary>Builds a user-facing error message from the server error body.</summary>
    private static async Task<string> DescribeFailureAsync(HttpResponseMessage response, string operation)
    {
        string raw = await response.Content.ReadAsStringAsync().ConfigureAwait(false);
        string detail = raw;
        try
        {
            ErrorResponse? parsed = JsonSerializer.Deserialize<ErrorResponse>(raw, JsonOptions);
            if (parsed is not null && !string.IsNullOrWhiteSpace(parsed.Error))
            {
                detail = parsed.Error;
            }
        }
        catch (JsonException)
        {
            // Non-JSON body: fall through with the raw text as detail.
        }
        return $"{operation}失败（HTTP {(int)response.StatusCode}）：{detail}";
    }

    public void Dispose()
    {
        httpClient.Dispose();
    }
}
