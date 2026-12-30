//! REST client for the LinguaPulse cloud server (ureq 2.x blocking API).
//! Phase-1 surface: login, lesson list and Edge-TTS MP3 synthesis through
//! /v1/audio/speech using the cloud account token as Bearer credential.

use std::io::Read;

use serde::Deserialize;

/// One phonetic cue attached to a lesson (linking, weak forms, ...).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LessonCue {
    pub phrase: String,
    pub ipa: String,
    #[serde(rename = "type")]
    pub cue_type: String,
    pub explanation: String,
}

/// A dictation lesson served by GET /api/lessons (curriculum.js shape).
#[derive(Clone, Debug, Deserialize)]
pub struct Lesson {
    pub id: String,
    pub text: String,
    pub translation: String,
    pub ipa: String,
    pub difficulty: String,
    pub track: String,
    pub category: String,
    #[serde(default)]
    pub cues: Vec<LessonCue>,
}

/// Public user projection returned by the server (never secrets).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicUser {
    pub id: String,
    pub username: String,
    #[serde(default)]
    pub display_name: Option<String>,
}

/// Payload of POST /api/auth/login on success.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginResponse {
    pub token: String,
    #[serde(default)]
    pub expires_at: Option<String>,
    #[serde(default)]
    pub user: Option<PublicUser>,
}

/// Payload of GET /api/lessons.
#[derive(Debug, Deserialize)]
pub struct LessonsResponse {
    #[serde(default)]
    pub lessons: Vec<Lesson>,
    #[serde(default)]
    pub total: usize,
}

/// Generic server error body: { "error": "..." }.
#[derive(Debug, Deserialize)]
struct ErrorResponse {
    #[serde(default)]
    error: String,
}

/// User-facing API failure with the server message embedded.
#[derive(Debug)]
pub struct ApiError {
    pub message: String,
}

impl std::fmt::Display for ApiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.message)
    }
}

impl ApiError {
    fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}

/// Blocking REST client. `ureq::Agent` is Send + Sync, so background threads
/// can clone the values they need and synthesize audio off the UI thread.
pub struct ApiClient {
    agent: ureq::Agent,
    base_url: String,
    token: Option<String>,
}

impl Default for ApiClient {
    fn default() -> Self {
        Self::new()
    }
}

impl ApiClient {
    pub fn new() -> Self {
        Self {
            agent: ureq::AgentBuilder::new()
                .timeout(std::time::Duration::from_secs(20))
                .build(),
            base_url: String::new(),
            token: None,
        }
    }

    /// Sets the server origin (no trailing slash) and bearer token.
    pub fn configure(&mut self, base_url: &str, token: Option<String>) {
        self.base_url = base_url.trim().trim_end_matches('/').to_owned();
        self.token = token.filter(|t| !t.trim().is_empty());
    }

    pub fn base_url(&self) -> &str {
        &self.base_url
    }

    pub fn has_token(&self) -> bool {
        self.token.is_some()
    }

    /// Normalizes a user-entered server URL; returns None when invalid.
    pub fn normalize_server_url(raw: &str) -> Option<String> {
        let candidate = raw.trim().trim_end_matches('/');
        let rest = candidate
            .strip_prefix("https://")
            .or_else(|| candidate.strip_prefix("http://"))?;
        if rest.is_empty() || rest.starts_with('/') {
            return None;
        }
        Some(candidate.to_owned())
    }

    pub fn login(&self, username: &str, password: &str) -> Result<LoginResponse, ApiError> {
        let payload = serde_json::json!({ "username": username, "password": password });
        let response = self
            .agent
            .post(&self.url("/api/auth/login"))
            .send_json(payload)
            .map_err(|error| Self::describe("登录", error))?;
        Self::parse(response, "登录")
    }

    pub fn lessons(&self) -> Result<Vec<Lesson>, ApiError> {
        let mut request = self.agent.get(&self.url("/api/lessons"));
        if let Some(token) = &self.token {
            request = request.set("Authorization", &format!("Bearer {token}"));
        }
        let response = request
            .call()
            .map_err(|error| Self::describe("获取课程", error))?;
        let body: LessonsResponse = Self::parse(response, "获取课程")?;
        Ok(body.lessons)
    }

    /// Synthesizes speech through the server Edge-TTS proxy. MP3 is the only
    /// format the built-in Edge path produces (Microsoft rejects WAV), and it
    /// decodes natively with rodio's default symphonia feature set.
    pub fn synthesize_speech(
        &self,
        text: &str,
        voice: &str,
        speed: f64,
    ) -> Result<Vec<u8>, ApiError> {
        let payload = serde_json::json!({
            "model": "tts-1",
            "input": text,
            "voice": voice,
            "response_format": "mp3",
            "speed": speed,
        });
        let mut request = self
            .agent
            .post(&self.url("/v1/audio/speech"))
            .set("Content-Type", "application/json");
        if let Some(token) = &self.token {
            request = request.set("Authorization", &format!("Bearer {token}"));
        }
        let response = request
            .send_json(payload)
            .map_err(|error| Self::describe("语音合成", error))?;
        let length = response
            .header("Content-Length")
            .and_then(|value| value.parse::<usize>().ok())
            .unwrap_or(0);
        let mut reader = response.into_reader();
        let mut audio = Vec::with_capacity(length);
        reader
            .read_to_end(&mut audio)
            .map_err(|error| ApiError::new(format!("语音合成读取失败：{error}")))?;
        if audio.is_empty() {
            return Err(ApiError::new("语音合成返回了空音频"));
        }
        Ok(audio)
    }

    fn url(&self, path: &str) -> String {
        format!("{}{path}", self.base_url)
    }

    fn parse<T: serde::de::DeserializeOwned>(
        response: ureq::Response,
        operation: &str,
    ) -> Result<T, ApiError> {
        let status = response.status();
        if !(200..300).contains(&status) {
            return Err(ApiError::new(Self::status_detail(response, operation)));
        }
        response
            .into_json::<T>()
            .map_err(|error| ApiError::new(format!("{operation}响应解析失败：{error}")))
    }

    /// Builds a user-facing message from the server error body.
    fn describe(operation: &str, error: ureq::Error) -> ApiError {
        match error {
            ureq::Error::Status(_status, response) => {
                ApiError::new(Self::status_detail(response, operation))
            }
            ureq::Error::Transport(transport) => {
                ApiError::new(format!("{operation}连接失败：{transport}"))
            }
        }
    }

    fn status_detail(response: ureq::Response, operation: &str) -> String {
        let status = response.status();
        let body = response.into_string().unwrap_or_default();
        let detail: Option<String> = serde_json::from_str::<ErrorResponse>(&body)
            .ok()
            .filter(|parsed| !parsed.error.trim().is_empty())
            .map(|parsed| parsed.error);
        match detail {
            Some(message) => format!("{operation}失败（HTTP {status}）：{message}"),
            None => format!(
                "{operation}失败（HTTP {status}）：{}",
                truncate(&body, 200)
            ),
        }
    }
}

fn truncate(value: &str, max_chars: usize) -> String {
    if value.chars().count() <= max_chars {
        value.to_owned()
    } else {
        let cut: String = value.chars().take(max_chars).collect();
        format!("{cut}…")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalize_server_url_accepts_http_and_https() {
        assert_eq!(
            ApiClient::normalize_server_url("  http://127.0.0.1:8792/  ").as_deref(),
            Some("http://127.0.0.1:8792")
        );
        assert_eq!(
            ApiClient::normalize_server_url("https://english.docsop.com").as_deref(),
            Some("https://english.docsop.com")
        );
    }

    #[test]
    fn normalize_server_url_rejects_junk() {
        assert!(ApiClient::normalize_server_url("ftp://x").is_none());
        assert!(ApiClient::normalize_server_url("http://").is_none());
        assert!(ApiClient::normalize_server_url("").is_none());
    }
}
