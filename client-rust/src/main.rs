//! LinguaPulse Rust desktop client — Phase 2c pronunciation studio.
//!
//! Login → home hub (CEFR level + daily pack + learning cards) → lesson
//! library / dictation studio / word sprint / wordbook / scene trainer /
//! pronunciation studio. Dictation submissions upload attempts through
//! /api/sync/upload and push wrong words into the cloud mistake wordbook;
//! the sprint keeps its FSRS-lite schedule locally (Flutter parity — the
//! cloud only stores the wordbook). Scene turns are recorded as
//! "scene:{id}:{turn}" dictation attempts so the cloud progress replay
//! counts desktop training. Pronunciation assessments record through
//! POST /api/assess/speech (spokenText + optional WAV audio; the server
//! writes the attempt and re-derives the level). TTS runs on background
//! threads and reports back over an mpsc channel.

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::mpsc::{self, Receiver, Sender};

use eframe::egui;
use lingua_pulse::api::{
    ApiClient, AboutResponse, AttemptRecord, DailyPracticeItem, DailyPracticeResponse,
    DonationSummary, HistoryResponse, Lesson, LevelAssessment, LevelResponse, LoginResponse,
    PasswordChangeResponse, ProfileUpdateResponse, SceneChoice, SceneDetail,
    SceneProgressEntry, SceneSummary, ScenesResponse, SpeechAssessRequest, SpeechAssessResponse,
    SpeechAssessment, SpeechCapabilities, StoriesResponse, StoryDetail, StoryListItem,
    SyncUploadResponse, UserSettingsResponse, VoiceCatalogResponse, WordContextResponse,
    WordSprintEntry, WordSprintPage, WordbookEntry,
};
use lingua_pulse::audio::AudioEngine;
use lingua_pulse::diff::{DictationCheckResult, DiffWordStatus, DictationWordDiff};
use lingua_pulse::secure::{self, StoredSession};

use crate::recorder::SpeechRecorder;

mod about_view;
mod home_view;
mod library_view;
mod login_view;
mod pronounce_view;
mod recorder;
mod scenes_view;
mod settings_view;
mod sprint_view;
mod stories_view;
mod studio_view;
mod wordbook_view;

/// Edge voice used for dictation playback (matches the Flutter/WPF clients).
const DICTATION_VOICE: &str = "en-US-AriaNeural";
/// Bundled curated voices used when the server catalogue is not ready yet
/// (mirrors the portal's grouped fallback).
const FALLBACK_VOICES: &[&str] = &[
    "en-US-AriaNeural",
    "en-US-GuyNeural",
    "en-GB-SoniaNeural",
    "en-GB-RyanNeural",
    "en-AU-NatashaNeural",
    "en-AU-WilliamNeural",
];

/// Word-sprint page size (Flutter word_sprint_view parity).
const SPRINT_PAGE_SIZE: usize = 40;
/// Hard ceiling of the cloud mistake wordbook (server WORDBOOK_MAX).
const WORDBOOK_MAX: usize = 500;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum View {
    Login,
    Home,
    Library,
    Studio,
    Sprint,
    Wordbook,
    Scenes,
    ScenePlayer,
    Pronounce,
    Stories,
    Settings,
    About,
}

/// Which view a wordbook push should report its status to.
#[derive(Clone, Copy)]
pub enum WordbookTarget {
    Studio,
    Sprint,
    Scene,
}

/// Results delivered from background threads back to the UI loop.
pub enum BackgroundEvent {
    /// Login succeeded (fresh session) or failed.
    LoginComplete(Result<LoginResponse, String>),
    /// A lesson fetch finished (library entry / refresh).
    LessonsFetched {
        banner: String,
        result: Result<Vec<Lesson>, String>,
    },
    /// Connectivity probe finished (login-screen "仅测试连接").
    PingComplete(Result<usize, String>),
    /// TTS synthesis for one cache id (lesson or word) finished.
    AudioFetched {
        cache_id: String,
        voice: String,
        result: Result<PathBuf, String>,
    },
    /// Home hub payload (level + daily pack + history cards) finished loading.
    HomeLoaded {
        banner: String,
        result: Box<Result<(LevelResponse, DailyPracticeResponse, HistoryResponse), String>>,
    },
    /// Scene catalog + per-scene progress finished loading.
    ScenesLoaded(Result<(ScenesResponse, HashMap<String, SceneProgressEntry>), String>),
    /// One full scene detail finished loading.
    SceneDetailLoaded(Result<SceneDetail, String>),
    /// One word-sprint page finished loading.
    SprintPageLoaded {
        page: usize,
        result: Result<WordSprintPage, String>,
    },
    /// Context bundle for the sprint reveal finished loading.
    ContextLoaded(Result<WordContextResponse, String>),
    /// Wordbook fetch finished.
    WordbookLoaded(Result<Vec<WordbookEntry>, String>),
    /// Wordbook merge-PUT finished.
    WordbookPushed {
        target: WordbookTarget,
        added: usize,
        updated: usize,
        result: Result<Vec<WordbookEntry>, String>,
    },
    /// Attempt upload finished (dictation studio).
    AttemptSynced(Result<SyncUploadResponse, String>),
    /// Scene shadowing attempt upload finished (scene player).
    SceneAttemptSynced(Result<SyncUploadResponse, String>),
    /// Wordbook mastery PUT finished (wordbook view).
    WordbookMastered(Result<Vec<WordbookEntry>, String>),
    /// Pronunciation pipeline capabilities finished loading (studio entry).
    SpeechCapsLoaded(Result<SpeechCapabilities, String>),
    /// One pronunciation assessment finished (spokenText + optional audio).
    SpeechAssessed(Result<SpeechAssessResponse, String>),
    /// Graded story catalog finished loading (reader library).
    StoriesLoaded(Result<StoriesResponse, String>),
    /// One full picture book finished loading (reader page).
    StoryOpened(Result<StoryDetail, String>),
    /// Registration finished — the envelope doubles as auto-login.
    Registered(Result<LoginResponse, String>),
    /// Voice catalogue + cloud preferred voice finished loading.
    VoiceSettingsLoaded(Result<(VoiceCatalogResponse, UserSettingsResponse), String>),
    /// Personal voice saved to the cloud profile.
    VoiceSaved(Result<ProfileUpdateResponse, String>),
    /// Password change finished (token rotates on success).
    PasswordChanged(Result<PasswordChangeResponse, String>),
    /// About page + donation summary finished loading.
    AboutLoaded(Result<(AboutResponse, Option<DonationSummary>), String>),
}

/// One persisted local review schedule entry (FSRS-lite).
#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
pub struct VocabReview {
    pub accuracy: f64,
    pub interval_days: i64,
    pub due_date: String,
}

pub struct PulseApp {
    pub view: View,
    pub splash_started_at: Option<std::time::Instant>,
    pub events_tx: Sender<BackgroundEvent>,
    pub events_rx: Receiver<BackgroundEvent>,

    // Login form state.
    pub server_url: String,
    pub username: String,
    pub password: String,
    pub login_status: String,
    pub is_busy: bool,

    // Authenticated client state.
    pub api_server: String,
    pub api_token: Option<String>,
    pub user_display: String,

    // Library state.
    pub lessons: Vec<Lesson>,
    pub filtered: Vec<Lesson>,
    pub difficulty_filter: String,
    pub list_selected: Option<usize>,
    pub library_status: String,

    // Dictation studio state.
    pub studio_lessons: Vec<Lesson>,
    pub current_index: Option<usize>,
    pub answer: String,
    pub check_result: Option<DictationCheckResult>,
    pub revealed: bool,
    pub studio_status: String,
    pub play_status: String,
    pub is_synthesizing: Option<String>,

    // Audio playback.
    pub audio: Option<AudioEngine>,
    pub audio_cache: HashMap<String, PathBuf>,

    // Home hub state.
    pub level: Option<LevelResponse>,
    pub daily: Vec<DailyPracticeItem>,
    pub daily_selected: Option<usize>,
    pub home_status: String,
    pub is_loading_home: bool,

    // Home learning cards (Phase 2b, all cloud-derived from /history).
    pub history: Option<HistoryResponse>,

    // Scene catalog state.
    pub scenes: Vec<SceneSummary>,
    pub scene_progress: HashMap<String, SceneProgressEntry>,
    pub scene_level_filter: String,
    pub scene_list_selected: Option<usize>,
    pub scenes_status: String,
    pub is_loading_scenes: bool,

    // Scene player state.
    pub active_scene: Option<SceneDetail>,
    pub scene_turn_index: usize,
    pub scene_turn_choices: Vec<SceneChoice>,
    pub scene_choice_slots: [usize; 3],
    pub scene_chosen: Option<SceneChoice>,
    pub scene_shadow_answer: String,
    pub scene_check_result: Option<DictationCheckResult>,
    pub scene_submitted: bool,
    pub scene_status: String,

    // Pronunciation studio state (Phase 2c).
    pub speech_caps: Option<SpeechCapabilities>,
    pub pron_reference: String,
    pub pron_difficulty: String,
    pub pron_spoken: String,
    pub pron_recorder: Option<SpeechRecorder>,
    pub pron_wav: Vec<u8>,
    pub pron_assessment: Option<SpeechAssessment>,
    pub pron_provider_line: String,
    pub pron_level: Option<LevelAssessment>,
    pub pron_status: String,
    pub pron_is_busy: bool,

    // Story reader state (Phase 2d).
    pub stories: Vec<StoryListItem>,
    pub stories_topics: Vec<String>,
    pub stories_total: usize,
    pub stories_level: String,
    pub stories_topic: String,
    pub stories_search: String,
    pub stories_status: String,
    pub stories_loading: bool,
    pub active_story: Option<StoryDetail>,
    pub story_show_translation: bool,

    // Settings & about state (Phase 3).
    pub tts_voice: String,
    pub tts_speed: f64,
    pub voice_options: Vec<String>,
    pub voice_selected: String,
    pub voice_custom: String,
    pub voice_loaded: bool,
    pub settings_status: String,
    pub reg_username: String,
    pub reg_display: String,
    pub reg_password: String,
    pub reg_password2: String,
    pub pw_current: String,
    pub pw_new: String,
    pub about_data: Option<AboutResponse>,
    pub donation: Option<DonationSummary>,
    pub about_status: String,

    // Word sprint state.
    pub sprint_entries: Vec<WordSprintEntry>,
    pub sprint_index: usize,
    pub sprint_page: usize,
    pub sprint_total: usize,
    pub sprint_stage: String,
    pub sprint_search: String,
    pub sprint_meaning_shown: bool,
    pub sprint_context: Option<WordContextResponse>,
    pub sprint_status: String,
    pub is_loading_sprint: bool,

    // Wordbook state.
    pub wordbook: Vec<WordbookEntry>,
    pub wordbook_selected: Option<usize>,
    pub wordbook_status: String,

    // Local FSRS-lite review schedule (word → state).
    pub vocab_reviews: HashMap<String, VocabReview>,
}

impl PulseApp {
    pub fn new(cc: &eframe::CreationContext<'_>) -> Self {
        install_cjk_fonts(&cc.egui_ctx);
        let (events_tx, events_rx) = mpsc::channel();
        let mut app = Self {
            view: View::Login,
            events_tx,
            events_rx,
            server_url: String::from("http://127.0.0.1:8792"),
            username: String::new(),
            password: String::new(),
            login_status: String::new(),
            is_busy: false,
            api_server: String::new(),
            api_token: None,
            user_display: String::new(),
            lessons: Vec::new(),
            filtered: Vec::new(),
            difficulty_filter: String::from("全部"),
            list_selected: None,
            library_status: String::new(),
            studio_lessons: Vec::new(),
            current_index: None,
            answer: String::new(),
            check_result: None,
            revealed: false,
            studio_status: String::new(),
            play_status: String::new(),
            is_synthesizing: None,
            audio: None,
            audio_cache: HashMap::new(),
            level: None,
            daily: Vec::new(),
            daily_selected: None,
            home_status: String::new(),
            is_loading_home: false,
            history: None,
            scenes: Vec::new(),
            scene_progress: HashMap::new(),
            scene_level_filter: String::from("全部"),
            scene_list_selected: None,
            scenes_status: String::new(),
            is_loading_scenes: false,
            active_scene: None,
            scene_turn_index: 0,
            scene_turn_choices: Vec::new(),
            scene_choice_slots: [0, 1, 2],
            scene_chosen: None,
            scene_shadow_answer: String::new(),
            scene_check_result: None,
            scene_submitted: false,
            scene_status: String::new(),
            speech_caps: None,
            pron_reference: String::new(),
            pron_difficulty: String::from("B1"),
            pron_spoken: String::new(),
            pron_recorder: None,
            pron_wav: Vec::new(),
            pron_assessment: None,
            pron_provider_line: String::new(),
            pron_level: None,
            pron_status: String::new(),
            pron_is_busy: false,
            stories: Vec::new(),
            stories_topics: Vec::new(),
            stories_total: 0,
            stories_level: String::new(),
            stories_topic: String::new(),
            stories_search: String::new(),
            stories_status: String::new(),
            stories_loading: false,
            active_story: None,
            story_show_translation: true,
            tts_voice: String::from(DICTATION_VOICE),
            splash_started_at: Some(std::time::Instant::now()),
            tts_speed: 1.0,
            voice_options: Vec::new(),
            voice_selected: String::new(),
            voice_custom: String::new(),
            voice_loaded: false,
            settings_status: String::new(),
            reg_username: String::new(),
            reg_display: String::new(),
            reg_password: String::new(),
            reg_password2: String::new(),
            pw_current: String::new(),
            pw_new: String::new(),
            about_data: None,
            donation: None,
            about_status: String::new(),
            sprint_entries: Vec::new(),
            sprint_index: 0,
            sprint_page: 1,
            sprint_total: 0,
            sprint_stage: String::from("all"),
            sprint_search: String::new(),
            sprint_meaning_shown: false,
            sprint_context: None,
            sprint_status: String::new(),
            is_loading_sprint: false,
            wordbook: Vec::new(),
            wordbook_selected: None,
            wordbook_status: String::new(),
            vocab_reviews: load_vocab_reviews(),
        };
        // Restore saved TTS preferences (device-level, survives accounts).
        if let Some(prefs) = secure::load_prefs() {
            if !prefs.tts_voice.is_empty() {
                app.tts_voice = prefs.tts_voice;
            }
            if prefs.tts_speed > 0.0 {
                app.tts_speed = prefs.tts_speed;
            }
        }
        // Restore the previous session and silently load the home hub.
        if let Some(session) = secure::load_session()
            && let Some(server) = ApiClient::normalize_server_url(&session.server_url)
            && !session.token.is_empty()
        {
            app.server_url = server.clone();
            app.api_server = server;
            app.api_token = Some(session.token);
            app.spawn_home(String::from("已恢复上次登录会话"));
        }
        app
    }

    // ==================== Background jobs ====================

    fn spawn_login(&mut self) {
        let server = self.server_url.trim().trim_end_matches('/').to_owned();
        let username = self.username.trim().to_owned();
        let password = self.password.clone();
        let tx = self.events_tx.clone();
        self.is_busy = true;
        std::thread::spawn(move || {
            let client = build_client(&server, None);
            let outcome = client
                .login(&username, &password)
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::LoginComplete(outcome));
        });
    }

    fn spawn_ping(&mut self) {
        let server = self.server_url.trim().trim_end_matches('/').to_owned();
        let tx = self.events_tx.clone();
        self.is_busy = true;
        std::thread::spawn(move || {
            let client = build_client(&server, None);
            let result = client
                .lessons()
                .map(|lessons| lessons.len())
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::PingComplete(result));
        });
    }

    fn spawn_lessons_fetch(&mut self, banner: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.lessons().map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::LessonsFetched { banner, result });
        });
    }

    fn resolve_voice_for_text(text: &str, configured_voice: &str) -> String {
        let is_chinese = text.chars().any(|c| ('\u{4E00}'..='\u{9FFF}').contains(&c));
        let is_zh_voice = configured_voice.to_ascii_lowercase().starts_with("zh-");
        if is_chinese && !is_zh_voice {
            return String::from("zh-CN-XiaoxiaoNeural");
        }
        if !is_chinese && is_zh_voice {
            return String::from(DICTATION_VOICE);
        }
        configured_voice.to_owned()
    }

    fn spawn_audio_fetch(&mut self, cache_id: String, text: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let voice = Self::resolve_voice_for_text(&text, &self.tts_voice);
        let speed = self.tts_speed;
        self.is_synthesizing = Some(cache_id.clone());
        self.play_status = String::from("正在合成语音…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .synthesize_speech(&text, &voice, speed)
                .map_err(|error| error.message)
                .and_then(|bytes| {
                    let path = audio_cache_path(&cache_id, &voice);
                    std::fs::write(&path, &bytes)
                        .map_err(|error| format!("音频文件写入失败：{error}"))?;
                    Ok(path)
                });
            let _ = tx.send(BackgroundEvent::AudioFetched { cache_id, voice, result });
        });
    }

    fn spawn_home(&mut self, banner: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.is_loading_home = true;
        self.home_status = format!("{banner}，正在加载主页…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .level()
                .map_err(|error| error.message)
                .and_then(|level| {
                    let daily = client.daily_practice(3).map_err(|error| error.message)?;
                    let history = client.history().map_err(|error| error.message)?;
                    Ok((level, daily, history))
                });
            let _ = tx.send(BackgroundEvent::HomeLoaded {
                banner,
                result: Box::new(result),
            });
        });
    }

    /// Scene catalog + per-user scene progress (catalog view entry).
    fn spawn_scenes(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.is_loading_scenes = true;
        self.scenes_status = String::from("正在加载场景目录…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .scenes()
                .map_err(|error| error.message)
                .and_then(|body| {
                    let progress = client.scene_progress().map_err(|error| error.message)?;
                    Ok((body, progress.progress))
                });
            let _ = tx.send(BackgroundEvent::ScenesLoaded(result));
        });
    }

    /// One full scene for the dialogue player.
    fn spawn_scene_detail(&mut self, scene_id: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.scenes_status = String::from("正在加载场景对话…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.scene_detail(&scene_id).map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::SceneDetailLoaded(result));
        });
    }

    /// Uploads one scene shadowing attempt bound to "scene:{id}:{turn}".
    fn spawn_scene_attempt_sync(
        &mut self,
        scene_id: String,
        turn_index: usize,
        difficulty: String,
        reference: String,
        recognized: String,
        accuracy_percent: f64,
    ) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let attempt = AttemptRecord::dictation(
            &format!("scene:{scene_id}:{turn_index}"),
            &difficulty,
            accuracy_percent,
            &recognized,
            &reference,
        );
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .sync_upload(std::slice::from_ref(&attempt))
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::SceneAttemptSynced(result));
        });
    }

    /// Pronunciation pipeline capabilities (studio view entry).
    fn spawn_speech_caps(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.pron_is_busy = true;
        self.pron_status = String::from("正在获取评测能力…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.speech_capabilities().map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::SpeechCapsLoaded(result));
        });
    }

    /// Submits one pronunciation assessment (spokenText + optional WAV audio).
    fn spawn_speech_assess(&mut self, request: SpeechAssessRequest) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.pron_is_busy = true;
        self.pron_status = String::from("正在评测…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.assess_speech(&request).map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::SpeechAssessed(result));
        });
    }

    /// Loads the graded story catalog with the current filters applied.
    fn spawn_stories(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let level = self.stories_level.clone();
        let topic = self.stories_topic.clone();
        let needle = self.stories_search.trim().to_owned();
        self.stories_loading = true;
        self.stories_status = String::from("正在加载绘本目录…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .stories(&level, &topic, &needle, 60, 0)
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::StoriesLoaded(result));
        });
    }

    /// Opens one picture book (all pages) in the reader.
    fn spawn_story_open(&mut self, story_id: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.stories_loading = true;
        self.stories_status = format!("正在打开绘本 {story_id}…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.story_detail(&story_id).map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::StoryOpened(result));
        });
    }

    /// Registers a new cloud account; success signs the user in immediately.
    fn spawn_register(&mut self) {
        let server = self.api_server.clone();
        let tx = self.events_tx.clone();
        let username = self.reg_username.trim().to_owned();
        let password = self.reg_password.clone();
        let display = self.reg_display.trim().to_owned();
        if username.is_empty() || password.is_empty() {
            self.settings_status = String::from("❌ 用户名与密码不能为空");
            return;
        }
        if password.len() < 8 {
            self.settings_status = String::from("❌ 密码至少 8 位");
            return;
        }
        if self.reg_password2 != password {
            self.settings_status = String::from("❌ 两次输入的密码不一致");
            return;
        }
        self.settings_status = String::from("正在注册…");
        std::thread::spawn(move || {
            let client = build_client(&server, None);
            let result = client
                .register(&username, &password, &display)
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::Registered(result));
        });
    }

    /// Loads the voice catalogue plus the cloud preferred voice in one go.
    fn spawn_voice_settings(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.settings_status = String::from("正在加载朗读设置…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = (|| {
                let catalog = client.voice_catalog().map_err(|error| error.message)?;
                let settings = client.user_settings().map_err(|error| error.message)?;
                Ok((catalog, settings))
            })();
            let _ = tx.send(BackgroundEvent::VoiceSettingsLoaded(result));
        });
    }

    /// Saves the chosen voice to the cloud profile and the local vault.
    fn spawn_save_voice(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let custom = self.voice_custom.trim().to_owned();
        let voice = if custom.is_empty() {
            self.voice_selected.clone()
        } else {
            custom
        };
        // Charset guard mirrors the server: ^[A-Za-z0-9-]{1,64}$.
        if !voice.is_empty()
            && (voice.len() > 64 || !voice.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'))
        {
            self.settings_status = String::from("❌ 音色名称仅限字母、数字与连字符");
            return;
        }
        self.settings_status = String::from("正在保存朗读音色…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .update_preferred_voice(&voice)
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::VoiceSaved(result));
        });
    }

    /// Rotates the account password (token rotates server-side).
    fn spawn_change_password(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let current = self.pw_current.clone();
        let next = self.pw_new.clone();
        if current.is_empty() || next.len() < 8 {
            self.settings_status = String::from("❌ 当前密码与新密码（至少 8 位）都要填写");
            return;
        }
        self.settings_status = String::from("正在修改密码…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .change_password(&current, &next)
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::PasswordChanged(result));
        });
    }

    /// Loads the about page and donation summary (both public).
    fn spawn_about(&mut self) {
        let server = self.api_server.clone();
        let tx = self.events_tx.clone();
        self.about_status = String::from("正在加载项目信息…");
        std::thread::spawn(move || {
            let client = build_client(&server, None);
            let result = (|| {
                let about = client.about().map_err(|error| error.message)?;
                let donation = client.donation_summary().ok();
                Ok((about, donation))
            })();
            let _ = tx.send(BackgroundEvent::AboutLoaded(result));
        });
    }

    fn spawn_sprint_page(&mut self, page: usize) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let stage = self.sprint_stage.clone();
        let search = self.sprint_search.trim().to_owned();
        let tx = self.events_tx.clone();
        self.is_loading_sprint = true;
        self.sprint_status = String::from("正在加载词库…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let mut result = client
                .word_entries(&stage, &search, page, SPRINT_PAGE_SIZE)
                .map_err(|error| error.message);
            if let Ok(body) = &result
                && body.items.is_empty()
                && page > 1
            {
                // Paged past the end: bounce back to the first batch.
                result = client
                    .word_entries(&stage, &search, 1, SPRINT_PAGE_SIZE)
                    .map_err(|error| error.message);
            }
            let _ = tx.send(BackgroundEvent::SprintPageLoaded { page, result });
        });
    }

    fn spawn_context(&mut self, word: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.word_context(&word).map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::ContextLoaded(result));
        });
    }

    fn spawn_wordbook_load(&mut self) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.wordbook_status = String::from("正在同步云端生词本…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client.wordbook().map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::WordbookLoaded(result));
        });
    }

    /// Merges the words into the local list then PUTs it; the server applies
    /// mistakes=max / lastAt=newer / mastered absorbing per word.
    fn spawn_wordbook_push(&mut self, words: Vec<String>, target: WordbookTarget) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let now_iso = iso_now();
        let mut added = 0usize;
        let mut updated = 0usize;
        for word in words {
            let word = word.trim().to_lowercase();
            if word.is_empty() {
                continue;
            }
            if let Some(existing) = self
                .wordbook
                .iter_mut()
                .find(|entry| entry.word.eq_ignore_ascii_case(&word))
            {
                existing.mistakes += 1;
                existing.last_at = now_iso.clone();
                updated += 1;
            } else if self.wordbook.len() < WORDBOOK_MAX {
                self.wordbook.push(WordbookEntry {
                    word,
                    mistakes: 1,
                    last_at: now_iso.clone(),
                    mastered: false,
                    mastered_at: String::new(),
                    due_date: String::new(),
                });
                added += 1;
            }
        }
        if added == 0 && updated == 0 {
            return;
        }
        let snapshot = self.wordbook.clone();
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .put_wordbook(&snapshot)
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::WordbookPushed {
                target,
                added,
                updated,
                result,
            });
        });
    }

    fn spawn_attempt_sync(&mut self, lesson: &Lesson, accuracy_percent: f64) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        let attempt = AttemptRecord::dictation(
            &lesson.id,
            &lesson.difficulty,
            accuracy_percent,
            self.answer.trim(),
            &lesson.text,
        );
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .sync_upload(std::slice::from_ref(&attempt))
                .map_err(|error| error.message);
            let _ = tx.send(BackgroundEvent::AttemptSynced(result));
        });
    }

    // ==================== Event handling ====================

    fn handle_event(&mut self, event: BackgroundEvent) {
        match event {
            BackgroundEvent::LoginComplete(result) => {
                self.is_busy = false;
                match result {
                    Ok(login) => {
                        let display = login
                            .user
                            .as_ref()
                            .and_then(|user| {
                                user.display_name
                                    .clone()
                                    .filter(|name| !name.trim().is_empty())
                            })
                            .or_else(|| login.user.as_ref().map(|user| user.username.clone()))
                            .unwrap_or_else(|| self.username.trim().to_owned());
                        let token = login.token;
                        self.api_server = self.server_url.trim().trim_end_matches('/').to_owned();
                        self.api_token = Some(token.clone());
                        if let Err(message) = secure::save_session(&StoredSession {
                            server_url: self.api_server.clone(),
                            token,
                        }) {
                            eprintln!("会话保存失败：{message}");
                        }
                        self.user_display = display;
                        self.username.clear();
                        self.password.clear();
                        self.login_status.clear();
                        self.spawn_home(format!("✅ 登录成功，欢迎 {}", self.user_display));
                    }
                    Err(message) => {
                        self.login_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::LessonsFetched { banner, result } => match result {
                Ok(lessons) => {
                    let count = lessons.len();
                    self.lessons = lessons;
                    self.refresh_filter();
                    self.library_status = format!("{banner} · 共 {count} 课，选中一课点击「开始听写」");
                }
                Err(message) => {
                    self.library_status = format!("❌ {message}");
                }
            },
            BackgroundEvent::PingComplete(result) => {
                self.is_busy = false;
                self.login_status = match result {
                    Ok(count) => format!("✅ 连接成功，服务器共有 {count} 课"),
                    Err(message) => format!("❌ {message}"),
                };
            }
            BackgroundEvent::AudioFetched { cache_id, voice, result } => {
                self.is_synthesizing = None;
                match result {
                    Ok(path) => {
                        self.audio_cache
                            .insert(cache_key(&cache_id, &voice), path.clone());
                        self.play_file(&path);
                    }
                    Err(message) => {
                        self.play_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::HomeLoaded { banner, result } => {
                self.is_loading_home = false;
                match *result {
                    Ok((level, daily, history)) => {
                        let completed = daily.completed_count;
                        let total = daily.items.len();
                        self.level = Some(level);
                        self.daily = daily.items;
                        self.daily_selected = None;
                        self.history = Some(history);
                        self.home_status =
                            format!("{banner} · 今日练习 {completed}/{total} 已完成");
                        self.view = View::Home;
                    }
                    Err(message) => {
                        self.home_status = format!("❌ {message}");
                        self.view = View::Home;
                    }
                }
            }
            BackgroundEvent::ScenesLoaded(result) => {
                self.is_loading_scenes = false;
                match result {
                    Ok((body, progress)) => {
                        let total = body.scenes.len();
                        let completed = progress.values().filter(|entry| entry.completed).count();
                        self.scenes = body.scenes;
                        self.scene_progress = progress;
                        self.scene_list_selected = None;
                        self.scenes_status = format!(
                            "共 {total} 个场景 · 已完成 {completed} 个 · 选中一个场景点击「开始场景」"
                        );
                    }
                    Err(message) => {
                        self.scenes_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::SceneDetailLoaded(result) => match result {
                Ok(scene) => {
                    self.prepare_scene_turn(&scene, 0);
                    self.active_scene = Some(scene);
                    self.view = View::ScenePlayer;
                    self.scene_status =
                        String::from("先听 NPC 台词，再选择你的回应；选完跟读打字即可计入云端进度");
                }
                Err(message) => {
                    self.scenes_status = format!("❌ {message}");
                }
            },
            BackgroundEvent::SprintPageLoaded { page, result } => {
                self.is_loading_sprint = false;
                self.sprint_page = page;
                match result {
                    Ok(body) => {
                        self.sprint_total = body.total;
                        self.sprint_entries = body.items;
                        self.sprint_index = 0;
                        if self.sprint_entries.is_empty() {
                            self.sprint_status = String::from("没有匹配的单词，试试其它词库或搜索词");
                        } else {
                            self.prepare_sprint_turn();
                        }
                    }
                    Err(message) => {
                        self.sprint_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::ContextLoaded(result) => match result {
                Ok(context) => {
                    self.sprint_context = Some(context);
                }
                Err(message) => {
                    // Context is a nice-to-have; keep the card usable.
                    self.sprint_status = format!("（语境加载失败：{message}）");
                }
            },
            BackgroundEvent::WordbookLoaded(result) => match result {
                Ok(wordbook) => {
                    let count = wordbook.len();
                    let unmastered = wordbook.iter().filter(|entry| !entry.mastered).count();
                    self.wordbook = wordbook;
                    self.wordbook_selected = None;
                    self.wordbook_status =
                        format!("云端生词本已同步 · 共 {count} 词（未掌握 {unmastered}）");
                }
                Err(message) => {
                    self.wordbook_status = format!("❌ {message}");
                }
            },
            BackgroundEvent::WordbookPushed {
                target,
                added,
                updated,
                result,
            } => {
                let tail = match result {
                    Ok(wordbook) => {
                        self.wordbook = wordbook;
                        format!(
                            " ☁ 生词本已同步（新增 {added} · 复错 {updated} · 累计 {} 词）",
                            self.wordbook.len()
                        )
                    }
                    Err(message) => format!(" ☁ 生词本同步失败：{message}"),
                };
                match target {
                    WordbookTarget::Studio => self.studio_status.push_str(&tail),
                    WordbookTarget::Sprint => self.sprint_status.push_str(&tail),
                    WordbookTarget::Scene => self.scene_status.push_str(&tail),
                }
            }
            BackgroundEvent::AttemptSynced(result) => match result {
                Ok(upload) => {
                    self.studio_status
                        .push_str(&format!(" ☁ 学习记录已同步（云端累计 {} 条）", upload.total_attempts));
                }
                Err(message) => {
                    self.studio_status.push_str(&format!(" ☁ 学习记录同步失败：{message}"));
                }
            },
            BackgroundEvent::SceneAttemptSynced(result) => match result {
                Ok(upload) => {
                    self.scene_status
                        .push_str(&format!(" ☁ 场景进度已同步（云端累计 {} 条）", upload.total_attempts));
                }
                Err(message) => {
                    self.scene_status.push_str(&format!(" ☁ 场景进度同步失败：{message}"));
                }
            },
            BackgroundEvent::WordbookMastered(result) => match result {
                Ok(wordbook) => {
                    let unmastered = wordbook.iter().filter(|entry| !entry.mastered).count();
                    self.wordbook = wordbook;
                    self.wordbook_status = format!(
                        "已标记掌握（云端为吸收态，不可撤销）· 共 {} 词（未掌握 {unmastered}）",
                        self.wordbook.len()
                    );
                }
                Err(message) => {
                    // Roll the optimistic local flag back so the UI stays truthful.
                    if let Some(index) = self.wordbook_selected
                        && let Some(entry) = self.wordbook.get_mut(index)
                    {
                        entry.mastered = false;
                        entry.mastered_at.clear();
                    }
                    self.wordbook_status = format!("❌ 标记失败：{message}");
                }
            },
            BackgroundEvent::SpeechCapsLoaded(result) => {
                self.pron_is_busy = false;
                match result {
                    Ok(caps) => {
                        self.pron_status = if caps.cloud_available {
                            format!(
                                "评测档位 {} · 云端评测（{}）已启用，录音上传可获得逐音素报告",
                                caps.tier, caps.cloud_provider
                            )
                        } else {
                            format!(
                                "评测档位 {} · 本地文本评分模式：跟读打字后即可评分",
                                caps.tier
                            )
                        };
                        self.speech_caps = Some(caps);
                    }
                    Err(message) => {
                        self.pron_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::SpeechAssessed(result) => {
                self.pron_is_busy = false;
                match result {
                    Ok(response) => {
                        self.pron_provider_line = if response.provider == "local" {
                            String::from("本地文本评分")
                        } else {
                            format!("云端评测 · {}", response.provider)
                        };
                        self.pron_level = response.level.clone();
                        self.pron_assessment = Some(response.assessment);
                        self.pron_status =
                            String::from("✅ 评测完成，发音 attempt 已同步云端（等级已重推导）");
                    }
                    Err(message) => {
                        self.pron_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::StoriesLoaded(result) => {
                self.stories_loading = false;
                match result {
                    Ok(body) => {
                        self.stories_total = body.total as usize;
                        self.stories_topics = body.topics;
                        self.stories = body.items;
                        self.stories_status =
                            format!("共 {} 本绘本 · 当前展示 {} 本", self.stories_total, self.stories.len());
                    }
                    Err(message) => {
                        self.stories_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::StoryOpened(result) => {
                self.stories_loading = false;
                match result {
                    Ok(story) => {
                        self.stories_status.clear();
                        self.active_story = Some(story);
                    }
                    Err(message) => {
                        self.stories_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::Registered(result) => {
                match result {
                    Ok(login) => {
                        let display = login
                            .user
                            .as_ref()
                            .and_then(|user| {
                                user.display_name
                                    .clone()
                                    .filter(|name| !name.trim().is_empty())
                            })
                            .or_else(|| {
                                login
                                    .user
                                    .as_ref()
                                    .map(|user| user.username.clone())
                            })
                            .unwrap_or_else(|| self.reg_username.trim().to_owned());
                        let token = login.token;
                        self.api_token = Some(token.clone());
                        if let Err(message) = secure::save_session(&StoredSession {
                            server_url: self.api_server.clone(),
                            token,
                        }) {
                            eprintln!("会话保存失败：{message}");
                        }
                        self.user_display = display;
                        self.reg_username.clear();
                        self.reg_display.clear();
                        self.reg_password.clear();
                        self.reg_password2.clear();
                        self.settings_status = String::from("✅ 注册成功，已自动登录");
                        self.view = View::Home;
                        self.spawn_home(format!("🎉 欢迎加入，{}", self.user_display));
                    }
                    Err(message) => {
                        self.settings_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::VoiceSettingsLoaded(result) => {
                match result {
                    Ok((catalog, settings)) => {
                        let mut options: Vec<String> = catalog
                            .catalog
                            .map(|entry| {
                                entry
                                    .voices
                                    .iter()
                                    .map(|voice| voice.short_name.clone())
                                    .collect()
                            })
                            .unwrap_or_default();
                        for voice in FALLBACK_VOICES {
                            if !options.iter().any(|known| known == voice) {
                                options.push(String::from(*voice));
                            }
                        }
                        options.sort();
                        self.voice_options = options;
                        let preferred = settings.preferred_voice.trim().to_owned();
                        if preferred.is_empty() {
                            self.voice_selected.clear();
                            self.voice_custom.clear();
                        } else if self.voice_options.contains(&preferred) {
                            self.voice_selected = preferred;
                            self.voice_custom.clear();
                        } else {
                            self.voice_selected.clear();
                            self.voice_custom = preferred;
                        }
                        self.voice_loaded = true;
                        self.settings_status.clear();
                    }
                    Err(message) => {
                        self.settings_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::VoiceSaved(result) => {
                match result {
                    Ok(_) => {
                        if !self.voice_custom.trim().is_empty() {
                            self.tts_voice = self.voice_custom.trim().to_owned();
                        } else if !self.voice_selected.is_empty() {
                            self.tts_voice = self.voice_selected.clone();
                        } else {
                            self.tts_voice = String::from(DICTATION_VOICE);
                        }
                        if let Err(message) = secure::save_prefs(&secure::StoredPrefs {
                            tts_voice: self.tts_voice.clone(),
                            tts_speed: self.tts_speed,
                        }) {
                            eprintln!("偏好保存失败：{message}");
                        }
                        self.settings_status = format!(
                            "✅ 朗读音色已保存：{}（语速 {:.2}）",
                            self.tts_voice, self.tts_speed
                        );
                    }
                    Err(message) => {
                        self.settings_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::PasswordChanged(result) => {
                match result {
                    Ok(response) if response.ok => {
                        if let Some(token) = response.token {
                            self.api_token = Some(token.clone());
                            if let Err(message) = secure::save_session(&StoredSession {
                                server_url: self.api_server.clone(),
                                token,
                            }) {
                                eprintln!("会话保存失败：{message}");
                            }
                        }
                        self.pw_current.clear();
                        self.pw_new.clear();
                        self.settings_status = if response.message.is_empty() {
                            String::from("✅ 密码已更新")
                        } else {
                            format!("✅ {}", response.message)
                        };
                    }
                    Ok(response) => {
                        self.settings_status = if response.message.is_empty() {
                            String::from("❌ 修改失败")
                        } else {
                            format!("❌ {}", response.message)
                        };
                    }
                    Err(message) => {
                        self.settings_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::AboutLoaded(result) => {
                match result {
                    Ok((about, donation)) => {
                        self.about_data = Some(about);
                        self.donation = donation;
                        self.about_status.clear();
                    }
                    Err(message) => {
                        self.about_status = format!("❌ {message}");
                    }
                }
            }
        }
    }

    // ==================== Shared actions ====================

    pub fn apply_lessons(&mut self, lessons: Vec<Lesson>, status: String) {
        self.lessons = lessons;
        self.refresh_filter();
        self.library_status = status;
        self.view = View::Library;
    }

    pub fn refresh_filter(&mut self) {
        self.filtered = if self.difficulty_filter == "全部" {
            self.lessons.clone()
        } else {
            self.lessons
                .iter()
                .filter(|lesson| lesson.difficulty == self.difficulty_filter)
                .cloned()
                .collect()
        };
        self.list_selected = None;
    }

    /// Enters the studio bound to an explicit lesson list and start index.
    pub fn open_lesson(&mut self, lessons: Vec<Lesson>, index: usize) {
        if index >= lessons.len() {
            return;
        }
        self.stop_playback();
        self.studio_lessons = lessons;
        self.current_index = Some(index);
        self.answer.clear();
        self.check_result = None;
        self.revealed = false;
        self.studio_status.clear();
        self.play_status.clear();
        self.view = View::Studio;
    }

    pub fn try_login(&mut self) {
        let Some(server) = ApiClient::normalize_server_url(&self.server_url) else {
            self.login_status = String::from("❌ 服务器地址无效：需要 http/https 绝对地址");
            return;
        };
        if self.username.trim().is_empty() || self.password.is_empty() {
            self.login_status = String::from("❌ 请输入用户名与密码");
            return;
        }
        self.server_url = server;
        self.login_status = String::from("正在登录…");
        self.spawn_login();
    }

    pub fn try_ping(&mut self) {
        let Some(server) = ApiClient::normalize_server_url(&self.server_url) else {
            self.login_status = String::from("❌ 服务器地址无效：需要 http/https 绝对地址");
            return;
        };
        self.server_url = server;
        self.login_status = String::from("正在连接服务器…");
        self.spawn_ping();
    }

    pub fn logout(&mut self) {
        if let (Some(server), Some(token)) = (
            ApiClient::normalize_server_url(&self.server_url),
            self.api_token.as_deref(),
        ) {
            let client = build_client(&server, Some(token));
            std::thread::spawn(move || {
                client.logout();
            });
        }
        secure::clear_session();
        self.api_token = None;
        self.user_display.clear();
        self.lessons.clear();
        self.filtered.clear();
        self.studio_lessons.clear();
        self.current_index = None;
        self.check_result = None;
        self.revealed = false;
        self.answer.clear();
        self.daily.clear();
        self.daily_selected = None;
        self.level = None;
        self.sprint_entries.clear();
        self.sprint_total = 0;
        self.sprint_page = 1;
        self.wordbook.clear();
        self.wordbook_selected = None;
        self.history = None;
        self.scenes.clear();
        self.scene_progress.clear();
        self.scene_list_selected = None;
        self.active_scene = None;
        self.scene_turn_index = 0;
        self.scene_choice_slots = [0, 1, 2];
        self.scene_chosen = None;
        self.scene_shadow_answer.clear();
        self.scene_check_result = None;
        self.scene_submitted = false;
        self.scene_status.clear();
        self.scenes_status.clear();
        self.pron_recorder = None;
        self.pron_wav.clear();
        self.speech_caps = None;
        self.pron_assessment = None;
        self.pron_provider_line.clear();
        self.pron_level = None;
        self.pron_reference.clear();
        self.pron_spoken.clear();
        self.pron_status.clear();
        self.pron_is_busy = false;
        self.stories.clear();
        self.stories_topics.clear();
        self.stories_total = 0;
        self.stories_level.clear();
        self.stories_topic.clear();
        self.stories_search.clear();
        self.stories_status.clear();
        self.stories_loading = false;
        self.active_story = None;
        self.story_show_translation = true;
        self.voice_loaded = false;
        self.voice_options.clear();
        self.voice_selected.clear();
        self.voice_custom.clear();
        self.settings_status.clear();
        self.reg_username.clear();
        self.reg_display.clear();
        self.reg_password.clear();
        self.reg_password2.clear();
        self.pw_current.clear();
        self.pw_new.clear();
        self.about_data = None;
        self.donation = None;
        self.about_status.clear();
        self.view = View::Login;
        self.login_status = String::from("已退出登录");
    }

    pub fn current_lesson(&self) -> Option<&Lesson> {
        let index = self.current_index?;
        self.studio_lessons.get(index)
    }

    pub fn play_file(&mut self, path: &std::path::Path) {
        if self.audio.is_none() {
            match AudioEngine::new() {
                Ok(engine) => self.audio = Some(engine),
                Err(message) => {
                    self.play_status = format!("❌ {message}");
                    return;
                }
            }
        }
        let Some(engine) = self.audio.as_ref() else {
            return;
        };
        match engine.play_file(path) {
            Ok(()) => {
                self.play_status = String::from("播放中…（可重复点击重听）");
            }
            Err(message) => {
                self.play_status = format!("❌ {message}");
            }
        }
    }

    pub fn stop_playback(&mut self) {
        if let Some(engine) = self.audio.as_ref() {
            engine.stop();
            self.play_status = String::from("已停止");
        }
    }
}

impl eframe::App for PulseApp {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        while let Ok(event) = self.events_rx.try_recv() {
            self.handle_event(event);
        }

        if let Some(started) = self.splash_started_at {
            let elapsed = started.elapsed().as_secs_f32();
            let dismissed = ui.input(|i| {
                i.pointer.any_click()
                    || i.key_pressed(egui::Key::Enter)
                    || i.key_pressed(egui::Key::Space)
                    || i.key_pressed(egui::Key::Escape)
            });
            if elapsed < 1.4 && !dismissed {
                draw_brand_splash(ui, elapsed);
                ui.ctx().request_repaint();
                return;
            }
            self.splash_started_at = None;
        }

        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| match self.view {
                View::Login => self.draw_login(ui),
                View::Home => self.draw_home(ui),
                View::Library => self.draw_library(ui),
                View::Studio => self.draw_studio(ui),
                View::Sprint => self.draw_sprint(ui),
                View::Wordbook => self.draw_wordbook(ui),
                View::Scenes => self.draw_scenes(ui),
                View::ScenePlayer => self.draw_scene_player(ui),
                View::Pronounce => self.draw_pronounce(ui),
                View::Stories => self.draw_stories(ui),
                View::Settings => self.draw_settings(ui),
                View::About => self.draw_about(ui),
            });
    }
}

/// Brand splash rendered on launch (matches Flutter/WPF/Web "灵光英语").
fn draw_brand_splash(ui: &mut egui::Ui, elapsed: f32) {
    let rect = ui.available_rect_before_wrap();
    let painter = ui.painter_at(rect);
    let bg_top = egui::Color32::from_rgb(0x25, 0x63, 0xEB);
    let bg_bottom = egui::Color32::from_rgb(0x4F, 0x46, 0xE5);

    // Subtle vertical gradient approximation using two blended bands.
    let mut mesh = egui::Mesh::default();
    mesh.colored_vertex(rect.left_top(), bg_top);
    mesh.colored_vertex(rect.right_top(), bg_top);
    mesh.colored_vertex(rect.right_bottom(), bg_bottom);
    mesh.colored_vertex(rect.left_bottom(), bg_bottom);
    mesh.add_triangle(0, 1, 2);
    mesh.add_triangle(0, 2, 3);
    painter.add(egui::Shape::mesh(mesh));

    let center = rect.center();
    let badge_rect = egui::Rect::from_center_size(
        egui::pos2(center.x, center.y - 78.0),
        egui::vec2(84.0, 84.0),
    );
    painter.rect_filled(
        badge_rect,
        20.0,
        egui::Color32::from_rgba_unmultiplied(255, 255, 255, 42),
    );
    painter.rect_stroke(
        badge_rect,
        20.0,
        egui::Stroke::new(1.5, egui::Color32::from_rgba_unmultiplied(255, 255, 255, 96)),
        egui::StrokeKind::Inside,
    );
    painter.text(
        badge_rect.center(),
        egui::Align2::CENTER_CENTER,
        "LP",
        egui::FontId::proportional(32.0),
        egui::Color32::WHITE,
    );
    painter.text(
        egui::pos2(center.x, center.y + 4.0),
        egui::Align2::CENTER_CENTER,
        "灵光英语",
        egui::FontId::proportional(32.0),
        egui::Color32::WHITE,
    );
    painter.text(
        egui::pos2(center.x, center.y + 40.0),
        egui::Align2::CENTER_CENTER,
        "你的口语学习助手",
        egui::FontId::proportional(15.0),
        egui::Color32::from_rgba_unmultiplied(255, 255, 255, 200),
    );

    // 5 animated equalizer bars echoing the LinguaPulse logo.
    for i in 0..5 {
        let phase = elapsed * 6.0 + (i as f32) * 0.7;
        let h = 10.0 + (phase.sin() * 0.5 + 0.5) * 18.0;
        let x = center.x + (i as f32 - 2.0) * 12.0;
        let bar = egui::Rect::from_center_size(
            egui::pos2(x, center.y + 92.0),
            egui::vec2(5.0, h),
        );
        painter.rect_filled(
            bar,
            2.5,
            egui::Color32::from_rgba_unmultiplied(255, 255, 255, 220),
        );
    }
}

/// Colored chip rendering for one aligned word pair.
fn chip_view(item: &DictationWordDiff) -> (String, egui::Color32) {
    match item.status {
        DiffWordStatus::Matched => (
            item.expected.clone(),
            egui::Color32::from_rgb(0x1B, 0x7F, 0x4B),
        ),
        DiffWordStatus::Wrong => (
            format!("{} → {}", item.expected, item.actual),
            egui::Color32::from_rgb(0xC2, 0x5E, 0x00),
        ),
        DiffWordStatus::Missing => (
            format!("{}（漏）", item.expected),
            egui::Color32::from_rgb(0x6E, 0x76, 0x81),
        ),
        DiffWordStatus::Extra => (
            format!("{}（多）", item.actual),
            egui::Color32::from_rgb(0xB3, 0x26, 0x1E),
        ),
    }
}

/// Cache key binding a text id to the dictation voice.
fn cache_key(cache_id: &str, voice: &str) -> String {
    format!("{cache_id}|{voice}")
}

/// Char-safe truncation for button labels and list rows (CJK aware).
pub fn truncate_label(value: &str, max_chars: usize) -> String {
    if value.chars().count() <= max_chars {
        value.to_owned()
    } else {
        let cut: String = value.chars().take(max_chars.saturating_sub(1)).collect();
        format!("{cut}…")
    }
}

/// Temp-file path for one synthesized MP3 (id sanitized to safe chars).
fn audio_cache_path(cache_id: &str, voice: &str) -> PathBuf {
    let safe: String = cache_id
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .collect();
    let safe_voice: String = voice
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .collect();
    std::env::temp_dir().join(format!("lingua_pulse_{safe}_{safe_voice}.mp3"))
}

/// Local FSRS-lite schedule file (next to the temp audio cache).
fn vocab_reviews_path() -> PathBuf {
    std::env::temp_dir().join("lingua_pulse_vocab_reviews.json")
}

fn load_vocab_reviews() -> HashMap<String, VocabReview> {
    match std::fs::read(vocab_reviews_path()) {
        Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_else(|error| {
            eprintln!("复习计划加载失败（按空计划继续）：{error}");
            HashMap::new()
        }),
        Err(_) => HashMap::new(),
    }
}

fn save_vocab_reviews(reviews: &HashMap<String, VocabReview>) {
    match serde_json::to_vec_pretty(reviews) {
        Ok(bytes) => {
            if let Err(error) = std::fs::write(vocab_reviews_path(), bytes) {
                eprintln!("复习计划保存失败：{error}");
            }
        }
        Err(error) => eprintln!("复习计划序列化失败：{error}"),
    }
}

/// Current UTC timestamp in the strict server ISO shape (ms precision).
fn iso_now() -> String {
    let millis = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0);
    lingua_pulse::api::format_unix_millis(millis)
}

/// Calendar date (UTC) `days` from today, as `yyyy-MM-dd` — used by the
/// local FSRS-lite schedule.
fn due_date_from_today(days: i64) -> String {
    let millis = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis() as i64)
        .unwrap_or(0);
    let target = (millis + days * 86_400_000).max(0) as u64;
    lingua_pulse::api::format_unix_millis(target)[0..10].to_owned()
}

/// Fresh blocking client bound to a server origin and optional token.
fn build_client(server: &str, token: Option<&str>) -> ApiClient {
    let mut client = ApiClient::new();
    client.configure(server, token.map(str::to_owned));
    client
}

/// egui ships without CJK glyphs; load the OS font so Chinese UI renders.
fn install_cjk_fonts(ctx: &egui::Context) {
    const CANDIDATES: [&str; 4] = [
        "C:\\Windows\\Fonts\\msyh.ttc",
        "C:\\Windows\\Fonts\\simhei.ttf",
        "/System/Library/Fonts/PingFang.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    ];
    for path in CANDIDATES {
        let Ok(bytes) = std::fs::read(path) else {
            continue;
        };
        let mut fonts = egui::FontDefinitions::default();
        fonts
            .font_data
            .insert(String::from("cjk"), egui::FontData::from_owned(bytes).into());
        for family in [egui::FontFamily::Proportional, egui::FontFamily::Monospace] {
            fonts
                .families
                .entry(family)
                .or_default()
                .push(String::from("cjk"));
        }
        ctx.set_fonts(fonts);
        return;
    }
}

fn main() -> eframe::Result<()> {
    let native_options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([980.0, 640.0])
            .with_title("LinguaPulse · 流利英语"),
        ..Default::default()
    };
    eframe::run_native(
        "lingua-pulse",
        native_options,
        Box::new(|cc| Ok(Box::new(PulseApp::new(cc)))),
    )
}
