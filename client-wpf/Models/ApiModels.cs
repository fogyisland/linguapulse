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
