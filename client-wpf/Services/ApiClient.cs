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

    public async Task<List<Lesson>> GetLessonsAsync(CancellationToken cancellationToken = default)
    {
        using HttpResponseMessage response = await GetAsync("/api/lessons", cancellationToken);
        LessonsResponse body = await ReadJsonOrThrowAsync<LessonsResponse>(response, "获取课程").ConfigureAwait(false);
        return body.Lessons;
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

    private async Task<HttpResponseMessage> PostJsonAsync(string path, object payload, CancellationToken cancellationToken)
    {
        EnsureConfigured();
        using HttpRequestMessage request = new(HttpMethod.Post, BaseUrl + path);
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
