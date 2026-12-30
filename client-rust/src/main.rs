//! LinguaPulse Rust desktop client — Phase 1 dictation loop.
//!
//! Login → lesson library → dictation studio: play the lesson sentence
//! through the server Edge-TTS proxy (synthesized on a background thread),
//! type what was heard and validate with the LCS-based diff port. Mirrors
//! the WPF client (client-wpf) and the Flutter dictation screen.

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::mpsc::{self, Receiver, Sender};

use eframe::egui;
use lingua_pulse::api::{ApiClient, Lesson, LoginResponse};
use lingua_pulse::audio::AudioEngine;
use lingua_pulse::diff::{DiffWordStatus, DictationWordDiff, compare};
use lingua_pulse::secure::{self, StoredSession};

/// Edge voice used for dictation playback (matches the Flutter/WPF clients).
const DICTATION_VOICE: &str = "en-US-AriaNeural";
/// Playback speed factor (1.0 = normal).
const PLAYBACK_SPEED: f64 = 1.0;

const DIFFICULTY_OPTIONS: [&str; 5] = ["全部", "A2", "B1", "B2", "C1"];

#[derive(Clone, Copy, PartialEq, Eq)]
enum View {
    Login,
    Library,
    Studio,
}

/// Results delivered from background threads back to the UI loop.
enum BackgroundEvent {
    /// Login succeeded (with a fresh lesson list) or failed.
    LoginComplete(Result<(LoginResponse, Vec<Lesson>), String>),
    /// A lesson fetch finished (session restore flow).
    LessonsFetched {
        banner: String,
        result: Result<Vec<Lesson>, String>,
    },
    /// Connectivity probe finished (login-screen "仅测试连接").
    PingComplete(Result<usize, String>),
    /// TTS synthesis for one lesson finished.
    AudioFetched {
        lesson_id: String,
        result: Result<PathBuf, String>,
    },
}

struct PulseApp {
    view: View,
    events_tx: Sender<BackgroundEvent>,
    events_rx: Receiver<BackgroundEvent>,

    // Login form state.
    server_url: String,
    username: String,
    password: String,
    login_status: String,
    is_busy: bool,

    // Authenticated client state.
    api_server: String,
    api_token: Option<String>,
    user_display: String,

    // Library state.
    lessons: Vec<Lesson>,
    filtered: Vec<Lesson>,
    difficulty_filter: String,
    list_selected: Option<usize>,
    library_status: String,

    // Dictation studio state.
    current_index: Option<usize>,
    answer: String,
    check_result: Option<lingua_pulse::diff::DictationCheckResult>,
    revealed: bool,
    studio_status: String,
    play_status: String,
    is_synthesizing: Option<String>,

    // Audio playback.
    audio: Option<AudioEngine>,
    audio_cache: HashMap<String, PathBuf>,
}

impl PulseApp {
    fn new(cc: &eframe::CreationContext<'_>) -> Self {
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
            current_index: None,
            answer: String::new(),
            check_result: None,
            revealed: false,
            studio_status: String::new(),
            play_status: String::new(),
            is_synthesizing: None,
            audio: None,
            audio_cache: HashMap::new(),
        };
        // Restore the previous session and silently fetch lessons.
        if let Some(session) = secure::load_session()
            && let Some(server) = ApiClient::normalize_server_url(&session.server_url)
            && !session.token.is_empty()
        {
            app.server_url = server.clone();
            app.api_server = server;
            app.api_token = Some(session.token);
            app.login_status = String::from("已恢复上次登录会话，正在获取课程…");
            app.spawn_lessons_fetch(String::from("已恢复上次登录会话"));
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
                .map_err(|error| error.message)
                .and_then(|login| {
                    let token = login.token.clone();
                    let authed = build_client(&server, Some(&token));
                    let lessons = authed.lessons().map_err(|error| error.message)?;
                    Ok((login, lessons))
                });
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

    fn spawn_audio_fetch(&mut self, lesson_id: String, text: String) {
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.is_synthesizing = Some(lesson_id.clone());
        self.play_status = String::from("正在合成语音…");
        std::thread::spawn(move || {
            let client = build_client(&server, token.as_deref());
            let result = client
                .synthesize_speech(&text, DICTATION_VOICE, PLAYBACK_SPEED)
                .map_err(|error| error.message)
                .and_then(|bytes| {
                    let path = audio_cache_path(&lesson_id);
                    std::fs::write(&path, &bytes)
                        .map_err(|error| format!("音频文件写入失败：{error}"))?;
                    Ok(path)
                });
            let _ = tx.send(BackgroundEvent::AudioFetched { lesson_id, result });
        });
    }

    // ==================== Event handling ====================

    fn handle_event(&mut self, event: BackgroundEvent) {
        match event {
            BackgroundEvent::LoginComplete(result) => {
                self.is_busy = false;
                match result {
                    Ok((login, lessons)) => {
                        let count = lessons.len();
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
                        let token = login.token.clone();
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
                        self.apply_lessons(
                            lessons,
                            format!("✅ 登录成功，欢迎 {} · 共 {count} 课，选择一课开始听写", self.user_display),
                        );
                        self.login_status.clear();
                    }
                    Err(message) => {
                        self.login_status = format!("❌ {message}");
                    }
                }
            }
            BackgroundEvent::LessonsFetched { banner, result } => match result {
                Ok(lessons) => {
                    let count = lessons.len();
                    self.apply_lessons(
                        lessons,
                        format!("{banner} · 共 {count} 课，选择一课开始听写"),
                    );
                }
                Err(message) => {
                    self.view = View::Login;
                    self.login_status = format!("❌ {message}");
                }
            },
            BackgroundEvent::PingComplete(result) => {
                self.is_busy = false;
                self.login_status = match result {
                    Ok(count) => format!("✅ 连接成功，服务器共有 {count} 课"),
                    Err(message) => format!("❌ {message}"),
                };
            }
            BackgroundEvent::AudioFetched { lesson_id, result } => {
                self.is_synthesizing = None;
                match result {
                    Ok(path) => {
                        self.audio_cache.insert(cache_key(&lesson_id), path.clone());
                        self.play_file(&path);
                    }
                    Err(message) => {
                        self.play_status = format!("❌ {message}");
                    }
                }
            }
        }
    }

    fn apply_lessons(&mut self, lessons: Vec<Lesson>, status: String) {
        self.lessons = lessons;
        self.refresh_filter();
        self.library_status = status;
        self.view = View::Library;
    }

    fn refresh_filter(&mut self) {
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

    // ==================== Actions ====================

    fn try_login(&mut self) {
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

    fn try_ping(&mut self) {
        let Some(server) = ApiClient::normalize_server_url(&self.server_url) else {
            self.login_status = String::from("❌ 服务器地址无效：需要 http/https 绝对地址");
            return;
        };
        self.server_url = server;
        self.login_status = String::from("正在连接服务器…");
        self.spawn_ping();
    }

    fn logout(&mut self) {
        secure::clear_session();
        self.api_token = None;
        self.user_display.clear();
        self.lessons.clear();
        self.refresh_filter();
        self.current_index = None;
        self.check_result = None;
        self.revealed = false;
        self.answer.clear();
        self.view = View::Login;
        self.login_status = String::from("已退出登录");
    }

    fn open_lesson(&mut self, index: usize) {
        if index >= self.filtered.len() {
            return;
        }
        self.stop_playback();
        self.current_index = Some(index);
        self.answer.clear();
        self.check_result = None;
        self.revealed = false;
        self.studio_status.clear();
        self.play_status.clear();
        self.view = View::Studio;
    }

    fn submit_answer(&mut self) {
        let input = self.answer.trim().to_owned();
        if input.is_empty() {
            self.studio_status = String::from("请先输入你听到的内容再提交校验");
            return;
        }
        let Some(lesson) = self.current_lesson() else {
            return;
        };
        let text = lesson.text.clone();
        let result = compare(&text, &input);
        let perfect = result.wrong_count() == 0
            && result.missing_count() == 0
            && result.extra_count() == 0;
        self.check_result = Some(result);
        self.revealed = false;
        self.studio_status = if perfect {
            String::from("🎉 完全正确！点击「下一课」继续")
        } else {
            String::from("对照下方色块：绿=正确，橙=写错，灰=漏写，红=多写")
        };
    }

    fn reveal_answer(&mut self) {
        let Some(lesson) = self.current_lesson() else {
            return;
        };
        let text = lesson.text.clone();
        let input = self.answer.trim().to_owned();
        self.revealed = true;
        if !input.is_empty() {
            self.check_result = Some(compare(&text, &input));
        }
    }

    fn request_play(&mut self) {
        let Some(lesson) = self.current_lesson() else {
            return;
        };
        let lesson_id = lesson.id.clone();
        let key = cache_key(&lesson_id);
        if let Some(path) = self.audio_cache.get(&key).cloned()
            && path.exists()
        {
            self.play_file(&path);
            return;
        }
        if self.is_synthesizing.is_none() {
            let text = lesson.text.clone();
            self.spawn_audio_fetch(lesson_id, text);
        }
    }

    fn play_file(&mut self, path: &std::path::Path) {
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
                self.play_status = String::from("播放中…（可重复点击「播放」重听）");
            }
            Err(message) => {
                self.play_status = format!("❌ {message}");
            }
        }
    }

    fn stop_playback(&mut self) {
        if let Some(engine) = self.audio.as_ref() {
            engine.stop();
            self.play_status = String::from("已停止");
        }
    }

    fn current_lesson(&self) -> Option<&Lesson> {
        let index = self.current_index?;
        self.filtered.get(index)
    }

    // ==================== Drawing ====================

    fn draw_login(&mut self, ui: &mut egui::Ui) {
        ui.heading("登录 LinguaPulse");
        ui.label(
            egui::RichText::new("Rust 桌面客户端 v0.2.0 · Phase 1 听写闭环").weak(),
        );
        ui.add_space(12.0);

        let mut name_response = None;
        let mut pass_response = None;
        egui::Grid::new("login_grid")
            .num_columns(2)
            .spacing([12.0, 8.0])
            .show(ui, |ui| {
                ui.label("服务器地址");
                ui.add_sized(
                    [360.0, 26.0],
                    egui::TextEdit::singleline(&mut self.server_url),
                );
                ui.end_row();
                ui.label("用户名");
                name_response = Some(ui.add_sized(
                    [360.0, 26.0],
                    egui::TextEdit::singleline(&mut self.username),
                ));
                ui.end_row();
                ui.label("密码");
                pass_response = Some(ui.add_sized(
                    [360.0, 26.0],
                    egui::TextEdit::singleline(&mut self.password).password(true),
                ));
                ui.end_row();
            });
        ui.add_space(10.0);

        let enter_submit = ui.input(|input| input.key_pressed(egui::Key::Enter))
            && (name_response.as_ref().is_some_and(|r| r.lost_focus())
                || pass_response.as_ref().is_some_and(|r| r.lost_focus()));
        if enter_submit {
            self.try_login();
        }

        ui.horizontal(|ui| {
            if ui
                .add_enabled(!self.is_busy, egui::Button::new("登录"))
                .clicked()
            {
                self.try_login();
            }
            if ui
                .add_enabled(!self.is_busy, egui::Button::new("仅测试连接"))
                .clicked()
            {
                self.try_ping();
            }
            if self.is_busy {
                ui.spinner();
            }
        });
        if !self.login_status.is_empty() {
            ui.add_space(8.0);
            ui.label(&self.login_status);
        }
    }

    fn draw_library(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("课程库");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("退出登录").clicked() {
                    self.logout();
                    return;
                }
                let label = if self.api_token.is_some() && !self.user_display.is_empty() {
                    format!("已登录：{} · {} 课", self.user_display, self.lessons.len())
                } else if self.api_token.is_some() {
                    format!("已登录 · {} 课", self.lessons.len())
                } else {
                    format!("游客 · {} 课", self.lessons.len())
                };
                ui.label(egui::RichText::new(label).weak());
            });
        });
        ui.add_space(8.0);

        ui.horizontal(|ui| {
            let previous = self.difficulty_filter.clone();
            egui::ComboBox::from_label("难度筛选")
                .selected_text(self.difficulty_filter.clone())
                .show_ui(ui, |ui| {
                    for option in DIFFICULTY_OPTIONS {
                        ui.selectable_value(
                            &mut self.difficulty_filter,
                            option.to_owned(),
                            option,
                        );
                    }
                });
            if self.difficulty_filter != previous {
                self.refresh_filter();
            }
            if ui
                .add_enabled(
                    self.list_selected.is_some(),
                    egui::Button::new("开始听写"),
                )
                .clicked()
                && let Some(index) = self.list_selected
            {
                self.open_lesson(index);
            }
        });
        ui.add_space(6.0);

        let rows: Vec<String> = self
            .filtered
            .iter()
            .map(|lesson| {
                format!("【{}】{} — {}", lesson.difficulty, lesson.category, lesson.text)
            })
            .collect();
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if rows.is_empty() {
                    ui.label("（没有符合条件的课程）");
                }
                for (index, row) in rows.iter().enumerate() {
                    let selected = self.list_selected == Some(index);
                    if ui.selectable_label(selected, row).clicked() {
                        self.list_selected = if selected { None } else { Some(index) };
                    }
                }
            });

        if !self.library_status.is_empty() {
            ui.add_space(8.0);
            ui.label(egui::RichText::new(&self.library_status).weak());
        }
    }

    fn draw_studio(&mut self, ui: &mut egui::Ui) {
        let Some(lesson) = self.current_lesson() else {
            ui.label("没有选中的课程，请返回课程库");
            if ui.button("返回课程库").clicked() {
                self.stop_playback();
                self.view = View::Library;
            }
            return;
        };
        let title = format!(
            "听写工作室 · {} {}（{}/{}）",
            lesson.difficulty,
            lesson.category,
            self.current_index.unwrap_or(0) + 1,
            self.filtered.len()
        );
        let translation = lesson.translation.clone();
        let ipa = lesson.ipa.clone();
        let is_first = self.current_index.unwrap_or(0) == 0;
        let is_last = self.current_index.unwrap_or(0) + 1 >= self.filtered.len();

        ui.horizontal(|ui| {
            ui.heading(&title);
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回课程库").clicked() {
                    self.stop_playback();
                    self.view = View::Library;
                }
            });
        });
        ui.add_space(10.0);

        let synthesizing = self.is_synthesizing.is_some();
        ui.horizontal(|ui| {
            if ui
                .add_enabled(!synthesizing, egui::Button::new("▶ 播放课文"))
                .clicked()
            {
                self.request_play();
            }
            let playing = self.audio.as_ref().is_some_and(|engine| engine.is_playing());
            if ui.add_enabled(playing, egui::Button::new("■ 停止")).clicked() {
                self.stop_playback();
            }
            if synthesizing {
                ui.spinner();
            }
            if !self.play_status.is_empty() {
                ui.label(egui::RichText::new(&self.play_status).weak());
            }
        });
        ui.add_space(10.0);

        ui.label(
            egui::RichText::new("输入你听到的句子（听写时课文是隐藏的）：").weak(),
        );
        let before = self.answer.clone();
        let answer_response = ui.add(
            egui::TextEdit::singleline(&mut self.answer)
                .desired_width(ui.available_width())
                .font(egui::TextStyle::Body),
        );
        if self.answer != before && self.check_result.is_some() {
            // Editing the answer invalidates the previous check (Flutter parity).
            self.check_result = None;
            self.revealed = false;
            self.studio_status.clear();
        }
        let enter_submits =
            answer_response.lost_focus() && ui.input(|input| input.key_pressed(egui::Key::Enter));

        ui.add_space(10.0);
        ui.horizontal(|ui| {
            let has_input = !self.answer.trim().is_empty();
            let should_submit = ui
                .add_enabled(has_input, egui::Button::new("提交听写校验"))
                .clicked()
                || (enter_submits && has_input);
            if should_submit {
                self.submit_answer();
            }
            if ui.button("显示答案").clicked() {
                self.reveal_answer();
            }
            let index = self.current_index.unwrap_or(0);
            if ui.add_enabled(!is_first, egui::Button::new("上一课")).clicked() {
                self.open_lesson(index - 1);
            }
            if ui
                .add_enabled(!is_last, egui::Button::new("下一课"))
                .clicked()
            {
                self.open_lesson(index + 1);
            }
        });

        if let Some(result) = self.check_result.clone() {
            ui.add_space(12.0);
            let prefix = if self.revealed {
                "（已显示答案）"
            } else {
                ""
            };
            ui.strong(format!(
                "{prefix}准确率 {:.1}% · 对 {} / 错 {} / 漏 {} / 多 {}",
                result.accuracy_percent,
                result.matched_count(),
                result.wrong_count(),
                result.missing_count(),
                result.extra_count()
            ));
            ui.add_space(4.0);
            ui.horizontal_wrapped(|ui| {
                for item in &result.items {
                    let (label, color) = chip_view(item);
                    ui.label(egui::RichText::new(label).color(color).strong());
                    ui.add_space(8.0);
                }
            });
        }

        if self.check_result.is_some() || self.revealed {
            ui.add_space(6.0);
            ui.label(egui::RichText::new(format!("译文：{translation}")).weak());
            if !ipa.is_empty() {
                ui.label(egui::RichText::new(format!("IPA：{ipa}")).weak());
            }
        }

        if !self.studio_status.is_empty() {
            ui.add_space(10.0);
            ui.label(&self.studio_status);
        }
    }
}

impl eframe::App for PulseApp {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        while let Ok(event) = self.events_rx.try_recv() {
            self.handle_event(event);
        }

        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| match self.view {
                View::Login => self.draw_login(ui),
                View::Library => self.draw_library(ui),
                View::Studio => self.draw_studio(ui),
            });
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

/// Cache key binding a lesson to the dictation voice.
fn cache_key(lesson_id: &str) -> String {
    format!("{lesson_id}|{DICTATION_VOICE}")
}

/// Temp-file path for one lesson's synthesized MP3.
fn audio_cache_path(lesson_id: &str) -> PathBuf {
    std::env::temp_dir().join(format!("lingua_pulse_{lesson_id}_{DICTATION_VOICE}.mp3"))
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
