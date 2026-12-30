//! Dictation studio view: play → type → LCS check → result chips, plus
//! cloud reporting (attempt upload + wrong words into the wordbook).

use eframe::egui;
use lingua_pulse::diff::{compare, DiffWordStatus};

use crate::{chip_view, PulseApp, WordbookTarget};

impl PulseApp {
    pub fn draw_studio(&mut self, ui: &mut egui::Ui) {
        let Some(lesson) = self.current_lesson() else {
            ui.label("没有选中的课程，请返回主页");
            if ui.button("返回主页").clicked() {
                self.stop_playback();
                self.view = crate::View::Home;
            }
            return;
        };
        let title = format!(
            "听写工作室 · {} {}（{}/{}）",
            lesson.difficulty,
            lesson.category,
            self.current_index.unwrap_or(0) + 1,
            self.studio_lessons.len()
        );
        let translation = lesson.translation.clone();
        let ipa = lesson.ipa.clone();
        let is_first = self.current_index.unwrap_or(0) == 0;
        let is_last = self.current_index.unwrap_or(0) + 1 >= self.studio_lessons.len();

        ui.horizontal(|ui| {
            ui.heading(&title);
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.stop_playback();
                    self.view = crate::View::Home;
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
                let lessons = self.studio_lessons.clone();
                self.open_lesson(lessons, index - 1);
            }
            if ui
                .add_enabled(!is_last, egui::Button::new("下一课"))
                .clicked()
            {
                let lessons = self.studio_lessons.clone();
                self.open_lesson(lessons, index + 1);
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

    /// Plays the current lesson (cached MP3, else background synthesis).
    pub fn request_play(&mut self) {
        let Some(lesson) = self.current_lesson() else {
            return;
        };
        let cache_id = lesson.id.clone();
        let key = cache_key_of(&cache_id);
        if let Some(path) = self.audio_cache.get(&key).cloned()
            && path.exists()
        {
            self.play_file(&path);
            return;
        }
        if self.is_synthesizing.is_none() {
            let text = lesson.text.clone();
            self.spawn_audio_fetch(cache_id, text);
        }
    }

    fn submit_answer(&mut self) {
        let input = self.answer.trim().to_owned();
        if input.is_empty() {
            self.studio_status = String::from("请先输入你听到的内容再提交校验");
            return;
        }
        // Clone the lesson out of self so the borrow ends before the
        // check_result assignment and the background spawns.
        let Some(lesson) = self.current_lesson().cloned() else {
            return;
        };
        let text = lesson.text.clone();
        let result = compare(&text, &input);
        let perfect = result.wrong_count() == 0
            && result.missing_count() == 0
            && result.extra_count() == 0;
        self.check_result = Some(result.clone());
        self.revealed = false;
        self.studio_status = if perfect {
            String::from("🎉 完全正确！点击「下一课」继续")
        } else {
            String::from("对照下方色块：绿=正确，橙=写错，灰=漏写，红=多写")
        };

        // Cloud reporting (background): attempt upload + wrong words into
        // the wordbook. Reveal-only never reports.
        let accuracy = result.accuracy_percent;
        let wrong_words: Vec<String> = result
            .items
            .iter()
            .filter(|item| item.status == DiffWordStatus::Wrong || item.status == DiffWordStatus::Missing)
            .map(|item| item.expected.clone())
            .filter(|word| !word.trim().is_empty())
            .collect();
        self.spawn_attempt_sync(&lesson, accuracy);
        if !wrong_words.is_empty() {
            self.spawn_wordbook_push(wrong_words, WordbookTarget::Studio);
        }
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
}

/// Cache key helper matching the shell's `cache_key` (same rule).
fn cache_key_of(cache_id: &str) -> String {
    format!("{cache_id}|{}", crate::DICTATION_VOICE)
}
