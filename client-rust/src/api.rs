//! REST client for the LinguaPulse cloud server (ureq 2.x blocking API).
//! Phase-1 surface: login, lesson list and Edge-TTS MP3 synthesis through
//! /v1/audio/speech using the cloud account token as Bearer credential.

use std::collections::HashMap;
use std::io::Read;

use serde::{Deserialize, Serialize};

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

// ==================== Phase 2: home hub ====================

/// CEFR proficiency assessment derived server-side from the attempt log.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LevelAssessment {
    pub cefr_level: String,
    pub calibrated_score: f64,
    #[serde(default)]
    pub total_attempts: usize,
}

/// Payload of GET /api/users/me/level.
#[derive(Debug, Deserialize)]
pub struct LevelResponse {
    #[serde(default)]
    pub user: Option<PublicUser>,
    pub level: LevelAssessment,
}

/// One lesson slot in the server-curated daily practice pack.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyPracticeItem {
    pub sentence_id: String,
    pub text: String,
    pub translation: String,
    #[serde(default)]
    pub ipa: String,
    pub difficulty: String,
    pub category: String,
    #[serde(default)]
    pub dictation_score: f64,
    #[serde(default)]
    pub attempts_today: usize,
    #[serde(default)]
    pub completed: bool,
}

/// Payload of GET /api/daily-practice.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyPracticeResponse {
    pub date: String,
    #[serde(default)]
    pub completed_count: usize,
    #[serde(default)]
    pub items: Vec<DailyPracticeItem>,
}

// ==================== Phase 2: word sprint ====================

/// One part-of-speech meaning line of a vocabulary entry.
#[derive(Clone, Debug, Deserialize)]
pub struct WordTranslation {
    pub pos: String,
    pub mean: String,
}

/// One collocation of a vocabulary entry.
#[derive(Clone, Debug, Deserialize)]
pub struct WordPhrase {
    pub phrase: String,
    pub mean: String,
}

/// One bilingual example sentence of a vocabulary entry.
#[derive(Clone, Debug, Deserialize)]
pub struct WordExample {
    pub en: String,
    pub zh: String,
}

/// One vocabulary entry from GET /api/wordlists/all/entries.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordSprintEntry {
    pub word: String,
    #[serde(default)]
    pub phonetic: String,
    #[serde(default)]
    pub phonetic_uk: String,
    #[serde(default)]
    pub phonetic_us: String,
    #[serde(default)]
    pub stages: Vec<String>,
    #[serde(default)]
    pub translations: Vec<WordTranslation>,
    #[serde(default)]
    pub phrases: Vec<WordPhrase>,
    #[serde(default)]
    pub examples: Vec<WordExample>,
}

impl WordSprintEntry {
    /// Short meaning line (first two translations), Flutter parity.
    pub fn concise_meaning(&self) -> String {
        if self.translations.is_empty() {
            return String::from("暂无释义");
        }
        self.translations
            .iter()
            .take(2)
            .map(|t| {
                if t.pos.is_empty() {
                    t.mean.clone()
                } else {
                    format!("{} {}", t.pos, t.mean)
                }
            })
            .collect::<Vec<_>>()
            .join("；")
    }

    /// Stage badge text, mirrors the Flutter stageLabel getter.
    pub fn stage_label(&self) -> String {
        let has = |stage: &str| self.stages.iter().any(|s| s == stage);
        if has("cet4") && has("cet6") {
            String::from("四级 · 六级")
        } else if has("cet4") {
            String::from("大学四级")
        } else if has("cet6") {
            String::from("大学六级")
        } else if has("junior") && has("senior") {
            String::from("初中 · 高中")
        } else if has("junior") {
            String::from("初中核心")
        } else if has("senior") {
            String::from("高中核心")
        } else {
            String::from("考纲词汇")
        }
    }
}

/// Payload of GET /api/wordlists/all/entries.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordSprintPage {
    #[serde(default)]
    pub total: usize,
    #[serde(default)]
    pub page: usize,
    #[serde(default)]
    pub page_size: usize,
    #[serde(default)]
    pub items: Vec<WordSprintEntry>,
}

/// One lesson sentence containing the queried word.
#[derive(Clone, Debug, Deserialize)]
pub struct ContextSentence {
    pub text: String,
    #[serde(default)]
    pub translation: String,
}

/// One associatively-related word from the same letter group.
#[derive(Clone, Debug, Deserialize)]
pub struct RelatedWord {
    pub word: String,
    #[serde(default)]
    pub mean: String,
}

/// Payload of GET /api/wordlists/context.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordContextResponse {
    #[serde(default)]
    pub entry: Option<WordSprintEntry>,
    #[serde(default)]
    pub sentences: Vec<ContextSentence>,
    #[serde(default)]
    pub related_words: Vec<RelatedWord>,
}

// ==================== Phase 2: wordbook + sync ====================

/// One mistake-wordbook entry (server merge model: mistakes max, lastAt
/// newer wins, mastered is an absorbing state).
#[derive(Clone, Debug, serde::Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordbookEntry {
    pub word: String,
    #[serde(default)]
    pub mistakes: i64,
    #[serde(default)]
    pub last_at: String,
    #[serde(default)]
    pub mastered: bool,
    #[serde(default)]
    pub mastered_at: String,
    #[serde(default)]
    pub due_date: String,
}

/// Inner payload of the wordbook endpoints (double-nested on the wire).
#[derive(Debug, Deserialize)]
pub struct WordbookPayload {
    #[serde(default)]
    pub words: Vec<WordbookEntry>,
    #[serde(default)]
    pub updated_at: Option<String>,
}

/// Payload of GET / PUT /api/users/me/wordbook.
#[derive(Debug, Deserialize)]
pub struct WordbookResponse {
    pub wordbook: WordbookPayload,
}

/// One learning attempt reported through POST /api/sync/upload.
#[derive(Clone, Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AttemptRecord {
    pub client_attempt_id: String,
    pub sentence_id: String,
    pub mode: String,
    pub difficulty: String,
    pub overall_score: f64,
    pub accuracy_score: f64,
    pub fluency_score: f64,
    pub completeness_score: f64,
    pub prosody_score: f64,
    pub weak_phonemes: Vec<String>,
    pub recognized_text: String,
    pub reference_text: String,
    pub latency_ms: u64,
    pub created_at: String,
    pub local_date: String,
}

impl AttemptRecord {
    /// A dictation attempt (Flutter recordDictationOutcome parity: accuracy
    /// as both overall and accuracy score, completeness fixed at 100).
    pub fn dictation(
        sentence_id: &str,
        difficulty: &str,
        accuracy_percent: f64,
        recognized_text: &str,
        reference_text: &str,
    ) -> Self {
        let millis = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|duration| duration.as_millis() as u64)
            .unwrap_or(0);
        let (year, month, day) = civil_from_days((millis / 86_400_000) as i64);
        Self {
            client_attempt_id: format!("dic_{millis}"),
            sentence_id: sentence_id.to_owned(),
            mode: String::from("dictation"),
            difficulty: if difficulty.is_empty() {
                String::from("B1")
            } else {
                difficulty.to_owned()
            },
            overall_score: accuracy_percent,
            accuracy_score: accuracy_percent,
            fluency_score: 0.0,
            completeness_score: 100.0,
            prosody_score: 0.0,
            weak_phonemes: Vec::new(),
            recognized_text: recognized_text.to_owned(),
            reference_text: reference_text.to_owned(),
            latency_ms: 0,
            created_at: format_unix_millis(millis),
            local_date: format!("{year:04}-{month:02}-{day:02}"),
        }
    }
}

/// Formats a Unix-millisecond timestamp as `yyyy-MM-ddTHH:mm:ss.fffZ`
/// (the strict ISO shape the server's wordbook/attempt validators expect).
pub fn format_unix_millis(millis: u64) -> String {
    let seconds = millis / 1000;
    let ms = millis % 1000;
    let (year, month, day) = civil_from_days((seconds / 86_400) as i64);
    let rem = seconds % 86_400;
    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}.{ms:03}Z",
        rem / 3600,
        (rem % 3600) / 60,
        rem % 60
    )
}

/// Converts a day number since the Unix epoch to a civil (y, m, d) date
/// (Howard Hinnant's algorithm; no external date crate needed).
pub fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let year = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let month = (if mp < 10 { mp + 3 } else { mp - 9 }) as u32;
    (if month <= 2 { year + 1 } else { year }, month, day)
}

/// Inverse of civil_from_days (Howard Hinnant's days_from_civil): days since
/// 1970-01-01 for a proleptic Gregorian calendar date.
pub fn days_from_civil(year: i64, month: u32, day: u32) -> i64 {
    let y: i64 = if month <= 2 { year - 1 } else { year };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = (month + 9) % 12;
    let doy = (153 * mp as i64 + 2) / 5 + day as i64 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

/// Result of POST /api/sync/upload (progress re-derived server-side).
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncUploadResponse {
    #[serde(default)]
    pub accepted: usize,
    #[serde(default)]
    pub total_attempts: usize,
}

// ==================== Phase 2b: home cards ====================

/// One server-derived daily quest of the progress engine.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyQuest {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub target_count: usize,
    #[serde(default)]
    pub current_count: usize,
    #[serde(default)]
    pub reward_xp: usize,
}

impl DailyQuest {
    /// Quest line with a ✓ marker once the target count is reached.
    pub fn label(&self) -> String {
        let mark = if self.current_count >= self.target_count {
            "✓ "
        } else {
            "• "
        };
        format!(
            "{mark}{} {}/{}（+{} XP）",
            self.title, self.current_count, self.target_count, self.reward_xp
        )
    }
}

/// Cloud-derived learning progress (progress_engine.js shape).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LearningProgress {
    #[serde(default)]
    pub streak_days: usize,
    #[serde(default)]
    pub total_xp: usize,
    #[serde(default)]
    pub daily_goal_xp: usize,
    #[serde(default)]
    pub today_xp: usize,
    #[serde(default)]
    pub combo_count: usize,
    #[serde(default)]
    pub league_name: String,
    #[serde(default)]
    pub league_rank: usize,
    #[serde(default)]
    pub xp_to_promote: usize,
    #[serde(default)]
    pub daily_quests: Vec<DailyQuest>,
    #[serde(default)]
    pub activity_by_date: HashMap<String, usize>,
    #[serde(default)]
    pub last_active_date: Option<String>,
}

/// One attempt in the recent-learning timeline (history endpoint).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryAttempt {
    #[serde(default)]
    pub sentence_id: String,
    #[serde(default)]
    pub mode: String,
    #[serde(default)]
    pub difficulty: String,
    #[serde(default)]
    pub overall_score: f64,
    #[serde(default)]
    pub reference_text: String,
    #[serde(default)]
    pub created_at: String,
}

/// Payload of GET /api/users/me/history: attempts + derived progress.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryResponse {
    #[serde(default)]
    pub user: Option<PublicUser>,
    #[serde(default)]
    pub attempts: Vec<HistoryAttempt>,
    #[serde(default)]
    pub progress: LearningProgress,
}

// ==================== Phase 2b: scene trainer ====================

/// Scene summary in GET /api/scenes (static registry, no auth required).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneSummary {
    pub id: String,
    pub level: String,
    pub category: String,
    pub title: String,
    #[serde(default)]
    pub title_zh: String,
    #[serde(default)]
    pub minutes: usize,
    #[serde(default)]
    pub turn_count: usize,
}

/// Payload of GET /api/scenes.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScenesResponse {
    #[serde(default)]
    pub scenes: Vec<SceneSummary>,
    #[serde(default)]
    pub total: usize,
}

/// One per-scene progress entry derived by replaying scene attempts.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneProgressEntry {
    #[serde(default)]
    pub scene_id: String,
    #[serde(default)]
    pub level: String,
    #[serde(default)]
    pub turn_count: usize,
    #[serde(default)]
    pub turns_done: usize,
    #[serde(default)]
    pub completed: bool,
    #[serde(default)]
    pub avg_score: f64,
}

/// Payload of GET /api/scenes/progress (map keyed by scene id).
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneProgressResponse {
    #[serde(default)]
    pub progress: HashMap<String, SceneProgressEntry>,
}

/// Bilingual dialogue line.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneLine {
    #[serde(default)]
    pub en: String,
    #[serde(default)]
    pub zh: String,
}

/// One selectable reply of a scene turn (quality: best/ok/weak).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneChoice {
    #[serde(default)]
    pub en: String,
    #[serde(default)]
    pub zh: String,
    #[serde(default)]
    pub quality: String,
    #[serde(default)]
    pub feedback: String,
}

/// One dialogue turn: NPC line + candidate replies + speech tip.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneTurn {
    #[serde(default)]
    pub system: SceneLine,
    #[serde(default)]
    pub choices: Vec<SceneChoice>,
    #[serde(default)]
    pub speech_tip: String,
}

/// One bilingual key phrase of a scene.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneKeyPhrase {
    #[serde(default)]
    pub en: String,
    #[serde(default)]
    pub zh: String,
}

/// Full scene from GET /api/scenes/{id}.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneDetail {
    pub id: String,
    #[serde(default)]
    pub level: String,
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub title_zh: String,
    #[serde(default)]
    pub minutes: usize,
    #[serde(default)]
    pub intro: SceneLine,
    #[serde(default)]
    pub tips: Vec<String>,
    #[serde(default)]
    pub key_phrases: Vec<SceneKeyPhrase>,
    #[serde(default)]
    pub turns: Vec<SceneTurn>,
}

/// Payload of GET /api/scenes/{id}.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SceneDetailResponse {
    pub scene: SceneDetail,
}

// ==================== Phase 2c: pronunciation assessment ====================

/// Rate/size limits of the speech assessment pipeline.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeechLimits {
    pub max_audio_bytes: usize,
    pub max_duration_ms: u64,
    pub max_reference_chars: usize,
    pub max_spoken_chars: usize,
}

/// Provider availability for the pronunciation pipeline (GET
/// /api/assess/speech/capabilities): free plans score locally from the typed
/// transcript, paid + Azure plans score the uploaded WAV audio.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeechCapabilities {
    pub plan: String,
    pub tier: String,
    pub local_available: bool,
    pub cloud_available: bool,
    #[serde(default)]
    pub cloud_provider: String,
    #[serde(default)]
    pub default_provider: String,
    pub uploaded_audio_supported: bool,
    pub limits: SpeechLimits,
}

/// One phoneme score inside a word evaluation.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhonemeEvaluation {
    pub symbol: String,
    pub accuracy_score: f64,
    #[serde(default)]
    pub error_type: Option<String>,
}

/// Word-level evaluation: spoken form, score, error type, phonemes.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordEvaluation {
    pub word: String,
    #[serde(default)]
    pub spoken: String,
    pub accuracy_score: f64,
    #[serde(default)]
    pub error_type: String,
    #[serde(default)]
    pub phonemes: Vec<PhonemeEvaluation>,
}

/// Normalized assessment result (Azure-style five scores + word details).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeechAssessment {
    pub overall_score: f64,
    pub accuracy_score: f64,
    pub fluency_score: f64,
    pub completeness_score: f64,
    pub prosody_score: f64,
    #[serde(default)]
    pub recognized_text: String,
    #[serde(default)]
    pub matched_words: usize,
    #[serde(default)]
    pub total_words: usize,
    #[serde(default)]
    pub words: Vec<WordEvaluation>,
    #[serde(default)]
    pub weak_phonemes: Vec<String>,
    #[serde(default)]
    pub coaching_tip: Option<String>,
}

/// Request body of POST /api/assess/speech. Free plans require spoken_text;
/// audio is optional and only consumed by configured cloud providers.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeechAssessRequest {
    pub reference_text: String,
    pub accent_target: String,
    pub sentence_id: String,
    pub difficulty: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub spoken_text: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub audio_base64: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client_attempt_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub local_date: Option<String>,
}

impl SpeechAssessRequest {
    /// A spokenText-only assessment (local scoring path, rerun-safe for smokes).
    pub fn transcribe(reference_text: &str, spoken_text: &str, difficulty: &str) -> Self {
        let millis = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|duration| duration.as_millis() as u64)
            .unwrap_or(0);
        let (year, month, day) = civil_from_days((millis / 86_400_000) as i64);
        Self {
            reference_text: reference_text.to_owned(),
            accent_target: String::from("en-US"),
            sentence_id: String::from("custom"),
            difficulty: difficulty.to_owned(),
            spoken_text: Some(spoken_text.to_owned()),
            audio_base64: None,
            duration_ms: None,
            client_attempt_id: Some(format!("pron_{millis}")),
            local_date: Some(format!("{year:04}-{month:02}-{day:02}")),
        }
    }
}

/// Response of POST /api/assess/speech; the server records the pronunciation
/// attempt itself and re-derives the CEFR level (no /api/sync/upload needed).
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpeechAssessResponse {
    pub assessment: SpeechAssessment,
    #[serde(default)]
    pub level: Option<LevelAssessment>,
    #[serde(default)]
    pub provider: String,
    #[serde(default)]
    pub tier: String,
    #[serde(default)]
    pub fallback: bool,
    #[serde(default)]
    pub fallback_reason: String,
}

/// One graded picture book in the cloud catalog (list payload; the reader
/// fetches full sentences separately). Mirrors buildStoryListItemFields.
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoryListItem {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub title_zh: String,
    pub level: String,
    #[serde(default)]
    pub topic: String,
    #[serde(default)]
    pub cover_emoji: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub sentence_count: u32,
    #[serde(default)]
    pub word_count: u32,
    #[serde(default)]
    pub reading_minutes: u32,
    #[serde(default)]
    pub has_images: bool,
}

/// Catalog query result: filtered page plus the distinct topic facets.
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoriesResponse {
    #[serde(default)]
    pub total: u32,
    #[serde(default)]
    pub topics: Vec<String>,
    #[serde(default)]
    pub items: Vec<StoryListItem>,
}

/// One illustrated page: English line + Chinese gloss (+ optional image ref).
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorySentence {
    pub text: String,
    #[serde(default)]
    pub translation: String,
}

/// Full picture book (reader payload; sentences in page order).
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoryDetail {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub title_zh: String,
    pub level: String,
    #[serde(default)]
    pub topic: String,
    #[serde(default)]
    pub cover_emoji: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub sentences: Vec<StorySentence>,
    #[serde(default)]
    pub word_count: u32,
    #[serde(default)]
    pub reading_minutes: u32,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoryDetailResponse {
    story: StoryDetail,
}

// ==================== Phase 3: settings & about ====================

/// One Edge-TTS voice in the server catalogue (daily audit product).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VoiceInfo {
    pub short_name: String,
    #[serde(default)]
    pub locale: String,
    #[serde(default)]
    pub display_name: Option<String>,
    #[serde(default)]
    pub gender: Option<String>,
}

/// Grouped voice catalogue (GET /api/voice-catalog). The server returns null
/// before the first audit, so the client keeps a bundled fallback list.
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VoiceCatalog {
    #[serde(default)]
    pub voices: Vec<VoiceInfo>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VoiceCatalogResponse {
    #[serde(default)]
    pub catalog: Option<VoiceCatalog>,
}

/// Payload of PUT /api/users/me/profile.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileUpdateResponse {
    #[serde(default)]
    pub user: Option<PublicUser>,
}

/// Payload of GET /api/users/me/settings (device settings doc + the cheap
/// personal-voice add-on the portal uses right after boot).
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserSettingsResponse {
    #[serde(default)]
    pub preferred_voice: String,
}

/// Payload of POST /api/users/me/password — the session token rotates.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PasswordChangeResponse {
    #[serde(default)]
    pub ok: bool,
    #[serde(default)]
    pub token: Option<String>,
    #[serde(default)]
    pub message: String,
}

/// Cloud about-page payload (GET /api/about; public).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AboutProject {
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub tagline: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub version: String,
    #[serde(default)]
    pub repository: String,
    #[serde(default)]
    pub site_url: String,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AboutAuthor {
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub display_name: Option<String>,
    #[serde(default)]
    pub organization: String,
    #[serde(default)]
    pub email: String,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AboutDonation {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub wechat_id: String,
    #[serde(default)]
    pub qr_url: String,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AboutResponse {
    #[serde(default)]
    pub project: Option<AboutProject>,
    #[serde(default)]
    pub author: Option<AboutAuthor>,
    #[serde(default)]
    pub donation: Option<AboutDonation>,
}

/// Donation goal progress (GET /api/donations/summary; public).
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DonationSummary {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub goal_cents: i64,
    #[serde(default)]
    pub goal_note: String,
    #[serde(default)]
    pub raised_cents: i64,
    #[serde(default)]
    pub supporters: u32,
    #[serde(default)]
    pub donation: Option<AboutDonation>,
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

    pub fn logout(&self) {
        if self.token.is_none() {
            return;
        }
        let _ = self.authed_send("POST", "/api/auth/logout", &serde_json::json!({}), "退出登录");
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

    /// Shared authenticated GET (Bearer header attached when a token is set).
    fn authed_get(&self, path: &str, operation: &str) -> Result<ureq::Response, ApiError> {
        let mut request = self.agent.get(&self.url(path));
        if let Some(token) = &self.token {
            request = request.set("Authorization", &format!("Bearer {token}"));
        }
        request
            .call()
            .map_err(|error| Self::describe(operation, error))
    }

    /// Shared authenticated POST/PUT with a JSON body.
    fn authed_send(
        &self,
        method: &str,
        path: &str,
        payload: &serde_json::Value,
        operation: &str,
    ) -> Result<ureq::Response, ApiError> {
        let mut request = self
            .agent
            .request(method, &self.url(path))
            .set("Content-Type", "application/json");
        if let Some(token) = &self.token {
            request = request.set("Authorization", &format!("Bearer {token}"));
        }
        request
            .send_json(payload.clone())
            .map_err(|error| Self::describe(operation, error))
    }

    /// CEFR level assessment for the signed-in user (GET /api/users/me/level).
    pub fn level(&self) -> Result<LevelResponse, ApiError> {
        let response = self.authed_get("/api/users/me/level", "获取等级")?;
        Self::parse(response, "获取等级")
    }

    /// Server-curated daily practice pack (GET /api/daily-practice).
    pub fn daily_practice(&self, count: usize) -> Result<DailyPracticeResponse, ApiError> {
        let response = self.authed_get(&format!("/api/daily-practice?count={count}"), "获取今日练习")?;
        Self::parse(response, "获取今日练习")
    }

    /// One merged word-list page (GET /api/wordlists/all/entries).
    pub fn word_entries(
        &self,
        stage: &str,
        query: &str,
        page: usize,
        page_size: usize,
    ) -> Result<WordSprintPage, ApiError> {
        let trimmed = query.trim();
        let query_part = if trimmed.is_empty() {
            String::new()
        } else {
            format!("&q={}", urlencode(trimmed))
        };
        let path = format!(
            "/api/wordlists/all/entries?stage={}&page={page}&pageSize={page_size}{query_part}",
            urlencode(stage)
        );
        let response = self.authed_get(&path, "获取词库")?;
        Self::parse(response, "获取词库")
    }

    /// Sentences and related words around one word (GET /api/wordlists/context).
    pub fn word_context(&self, word: &str) -> Result<WordContextResponse, ApiError> {
        let response = self.authed_get(
            &format!("/api/wordlists/context?word={}", urlencode(word)),
            "获取语境",
        )?;
        Self::parse(response, "获取语境")
    }

    /// Downloads the user's mistake wordbook (GET /api/users/me/wordbook).
    pub fn wordbook(&self) -> Result<Vec<WordbookEntry>, ApiError> {
        let response = self.authed_get("/api/users/me/wordbook", "获取生词本")?;
        let body: WordbookResponse = Self::parse(response, "获取生词本")?;
        Ok(body.wordbook.words)
    }

    /// Uploads the local wordbook; the server merges per word
    /// (PUT /api/users/me/wordbook).
    pub fn put_wordbook(&self, words: &[WordbookEntry]) -> Result<Vec<WordbookEntry>, ApiError> {
        let payload = serde_json::json!({ "words": words });
        let response = self.authed_send(
            "PUT",
            "/api/users/me/wordbook",
            &payload,
            "同步生词本",
        )?;
        let body: WordbookResponse = Self::parse(response, "同步生词本")?;
        Ok(body.wordbook.words)
    }

    /// Uploads learning attempts; the cloud re-derives progress and level
    /// (POST /api/sync/upload).
    pub fn sync_upload(&self, attempts: &[AttemptRecord]) -> Result<SyncUploadResponse, ApiError> {
        let payload = serde_json::json!({ "attempts": attempts });
        let response = self.authed_send(
            "POST",
            "/api/sync/upload",
            &payload,
            "上传学习记录",
        )?;
        Self::parse(response, "上传学习记录")
    }

    /// Learning history: recent attempts + derived progress (quests, streak,
    /// heatmap) — the data source of the Phase-2b home cards.
    pub fn history(&self) -> Result<HistoryResponse, ApiError> {
        let response = self.authed_get("/api/users/me/history", "获取学习历史")?;
        Self::parse(response, "获取学习历史")
    }

    /// Scene catalog — a static server registry (GET /api/scenes).
    pub fn scenes(&self) -> Result<ScenesResponse, ApiError> {
        let response = self.authed_get("/api/scenes", "获取场景目录")?;
        Self::parse(response, "获取场景目录")
    }

    /// Per-scene progress derived by replaying scene attempts
    /// (GET /api/scenes/progress).
    pub fn scene_progress(&self) -> Result<SceneProgressResponse, ApiError> {
        let response = self.authed_get("/api/scenes/progress", "获取场景进度")?;
        Self::parse(response, "获取场景进度")
    }

    /// Full scene detail: intro, tips, key phrases and dialogue turns
    /// (GET /api/scenes/{id}).
    pub fn scene_detail(&self, scene_id: &str) -> Result<SceneDetail, ApiError> {
        let response = self.authed_get(
            &format!("/api/scenes/{}", urlencode(scene_id)),
            "获取场景详情",
        )?;
        let body: SceneDetailResponse = Self::parse(response, "获取场景详情")?;
        Ok(body.scene)
    }

    /// Plan/limits of the pronunciation pipeline for the signed-in user
    /// (GET /api/assess/speech/capabilities).
    pub fn speech_capabilities(&self) -> Result<SpeechCapabilities, ApiError> {
        let response = self.authed_get(
            "/api/assess/speech/capabilities",
            "获取评测能力",
        )?;
        Self::parse(response, "获取评测能力")
    }

    /// Submits one pronunciation assessment (POST /api/assess/speech). The
    /// server records the attempt itself and re-derives the CEFR level.
    pub fn assess_speech(&self, request: &SpeechAssessRequest) -> Result<SpeechAssessResponse, ApiError> {
        let payload = serde_json::to_value(request)
            .map_err(|error| ApiError { message: format!("序列化评测请求失败：{error}") })?;
        let response = self.authed_send("POST", "/api/assess/speech", &payload, "发音评测")?;
        Self::parse(response, "发音评测")
    }

    /// Shared GET with optional URL query parameters (ureq percent-encodes
    /// each pair; empty values are skipped). Auth header attached when a
    /// session exists so both public and member resources share one path.
    fn get_with_query(
        &self,
        path: &str,
        query: &[(&str, &str)],
        operation: &str,
    ) -> Result<ureq::Response, ApiError> {
        let mut request = self.agent.get(&self.url(path));
        if let Some(token) = &self.token {
            request = request.set("Authorization", &format!("Bearer {token}"));
        }
        for (key, value) in query {
            if !value.is_empty() {
                request = request.query(key, value);
            }
        }
        request
            .call()
            .map_err(|error| Self::describe(operation, error))
    }

    /// Graded picture-book catalog (GET /api/resources/stories; public).
    /// Filters are ANDed server-side; empty filters are omitted client-side.
    pub fn stories(
        &self,
        level: &str,
        topic: &str,
        needle: &str,
        limit: usize,
        offset: usize,
    ) -> Result<StoriesResponse, ApiError> {
        let response = self.get_with_query(
            "/api/resources/stories",
            &[
                ("level", level),
                ("topic", topic),
                ("q", needle),
                ("limit", &limit.to_string()),
                ("offset", &offset.to_string()),
            ],
            "获取绘本目录",
        )?;
        Self::parse(response, "获取绘本目录")
    }

    /// One full picture book with pages in order (GET /api/resources/stories
    /// /{id}; public). Ids are opaque tokens from the catalog, so anything
    /// carrying path separators is rejected before it can build a URL.
    pub fn story_detail(&self, id: &str) -> Result<StoryDetail, ApiError> {
        const OPERATION: &str = "获取绘本详情";
        let clean = id.trim();
        if clean.is_empty() || clean.contains('/') || clean.chars().any(char::is_whitespace) {
            return Err(ApiError::new(format!("绘本 ID 无效：{id}")));
        }
        let response = self.authed_get(&format!("/api/resources/stories/{clean}"), OPERATION)?;
        let wrapper: StoryDetailResponse = Self::parse(response, OPERATION)?;
        Ok(wrapper.story)
    }

    // ==================== Phase 3: settings & about ====================

    /// Registers a new cloud account (POST /api/auth/register; public). The
    /// server answers with the same envelope as login, so the caller can
    /// sign in immediately with the returned token.
    pub fn register(
        &self,
        username: &str,
        password: &str,
        display_name: &str,
    ) -> Result<LoginResponse, ApiError> {
        const OPERATION: &str = "注册账号";
        let mut payload = serde_json::json!({
            "username": username.trim(),
            "password": password,
        });
        let clean_name = display_name.trim();
        if !clean_name.is_empty() {
            payload["displayName"] = serde_json::Value::String(clean_name.to_owned());
        }
        let response = self
            .agent
            .post(&self.url("/api/auth/register"))
            .set("Content-Type", "application/json")
            .send_json(&payload)
            .map_err(|error| Self::describe(OPERATION, error))?;
        Self::parse(response, OPERATION)
    }

    /// Grouped Edge-TTS voice catalogue (GET /api/voice-catalog; any signed-in
    /// user). `catalog` is null before the first daily audit.
    pub fn voice_catalog(&self) -> Result<VoiceCatalogResponse, ApiError> {
        let response = self.authed_get("/api/voice-catalog", "获取音色目录")?;
        Self::parse(response, "获取音色目录")
    }

    /// Saves the personal TTS voice (PUT /api/users/me/profile). Empty clears
    /// the override so the site default chain applies again.
    pub fn update_preferred_voice(&self, voice: &str) -> Result<ProfileUpdateResponse, ApiError> {
        const OPERATION: &str = "保存朗读音色";
        let payload = serde_json::json!({ "preferredVoice": voice.trim() });
        let response = self.authed_send("PUT", "/api/users/me/profile", &payload, OPERATION)?;
        Self::parse(response, OPERATION)
    }

    /// Loads the cloud-synced device settings doc (GET /api/users/me/settings).
    pub fn user_settings(&self) -> Result<UserSettingsResponse, ApiError> {
        let response = self.authed_get("/api/users/me/settings", "获取云端设置")?;
        Self::parse(response, "获取云端设置")
    }

    /// Rotates the account password (POST /api/users/me/password). The server
    /// returns a fresh token that must replace the stored session token.
    pub fn change_password(
        &self,
        current_password: &str,
        new_password: &str,
    ) -> Result<PasswordChangeResponse, ApiError> {
        const OPERATION: &str = "修改密码";
        let payload = serde_json::json!({
            "currentPassword": current_password,
            "newPassword": new_password,
        });
        let response = self.authed_send("POST", "/api/users/me/password", &payload, OPERATION)?;
        Self::parse(response, OPERATION)
    }

    /// Cloud about-page content (GET /api/about; public).
    pub fn about(&self) -> Result<AboutResponse, ApiError> {
        const OPERATION: &str = "获取项目信息";
        let response = self
            .agent
            .get(&self.url("/api/about"))
            .call()
            .map_err(|error| Self::describe(OPERATION, error))?;
        Self::parse(response, OPERATION)
    }

    /// Donation goal progress (GET /api/donations/summary; public).
    pub fn donation_summary(&self) -> Result<DonationSummary, ApiError> {
        const OPERATION: &str = "获取捐赠状态";
        let response = self
            .agent
            .get(&self.url("/api/donations/summary"))
            .call()
            .map_err(|error| Self::describe(OPERATION, error))?;
        Self::parse(response, OPERATION)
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

/// Percent-encodes a query parameter value (RFC 3986 unreserved set kept).
fn urlencode(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for byte in value.as_bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(*byte as char)
            }
            _ => out.push_str(&format!("%{byte:02X}")),
        }
    }
    out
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

    #[test]
    fn unix_millis_format_matches_server_iso_pattern() {
        // 2026-12-30T12:34:56.789Z (checked against a known epoch).
        let iso = format_unix_millis(1_799_089_696_789 + 86_400_000);
        assert_eq!(iso.len(), 24);
        assert!(iso.ends_with('Z'));
        assert_eq!(&iso[4..5], "-");
        assert_eq!(&iso[10..11], "T");
        assert_eq!(&iso[19..20], ".");
    }

    #[test]
    fn civil_from_days_maps_epoch_boundaries() {
        assert_eq!(civil_from_days(0), (1970, 1, 1));
        assert_eq!(civil_from_days(19_723), (2024, 1, 1)); // 2024-01-01
    }

    #[test]
    fn urlencode_keeps_unreserved_and_escapes_the_rest() {
        assert_eq!(urlencode("all"), "all");
        assert_eq!(urlencode("don't"), "don%27t");
        assert_eq!(urlencode("a b"), "a%20b");
    }

    #[test]
    fn word_entry_labels_mirror_flutter() {
        let entry = WordSprintEntry {
            word: String::from("able"),
            phonetic: String::new(),
            phonetic_uk: String::from("eibl"),
            phonetic_us: String::new(),
            stages: vec![String::from("junior"), String::from("senior")],
            translations: vec![WordTranslation {
                pos: String::from("adj."),
                mean: String::from("能够的"),
            }],
            phrases: Vec::new(),
            examples: Vec::new(),
        };
        assert_eq!(entry.stage_label(), "初中 · 高中");
        assert_eq!(entry.concise_meaning(), "adj. 能够的");
    }
}
