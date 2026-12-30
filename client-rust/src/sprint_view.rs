//! Word sprint view: server word-list pages, TTS pronunciation, meaning
//! reveal and a three-key self grade feeding a local FSRS-lite schedule.

use eframe::egui;
use lingua_pulse::api::WordSprintEntry;

use crate::{save_vocab_reviews, PulseApp, VocabReview};

const STAGE_OPTIONS: [(&str, &str); 5] = [
    ("全部", "all"),
    ("初中", "junior"),
    ("高中", "senior"),
    ("四级", "cet4"),
    ("六级", "cet6"),
];

impl PulseApp {
    pub fn draw_sprint(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("听词冲刺");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = crate::View::Home;
                    return;
                }
                ui.label(
                    egui::RichText::new(format!("共 {} 词", self.sprint_total)).weak(),
                );
            });
        });
        ui.add_space(8.0);

        ui.horizontal(|ui| {
            let previous = self.sprint_stage.clone();
            egui::ComboBox::from_label("词库")
                .selected_text(stage_label(&self.sprint_stage))
                .show_ui(ui, |ui| {
                    for (label, stage) in STAGE_OPTIONS {
                        ui.selectable_value(
                            &mut self.sprint_stage,
                            stage.to_owned(),
                            label,
                        );
                    }
                });
            if self.sprint_stage != previous && !self.is_loading_sprint {
                self.spawn_sprint_page(1);
            }
            let search_response = ui.add_sized([180.0, 24.0], egui::TextEdit::singleline(&mut self.sprint_search));
            let search_submitted = (search_response.lost_focus()
                && ui.input(|input| input.key_pressed(egui::Key::Enter)))
                || ui.button("搜索").clicked();
            if search_submitted && !self.is_loading_sprint {
                self.spawn_sprint_page(1);
            }
            if ui
                .add_enabled(!self.is_loading_sprint, egui::Button::new("换一批"))
                .clicked()
            {
                self.spawn_sprint_page(self.sprint_page + 1);
            }
            if self.is_loading_sprint {
                ui.spinner();
            }
            if ui
                .add_enabled(
                    !self.sprint_entries.is_empty(),
                    egui::Button::new("加入生词本"),
                )
                .clicked()
                && let Some(entry) = self.current_sprint_entry()
            {
                let word = entry.word.clone();
                self.spawn_wordbook_push(vec![word], crate::WordbookTarget::Sprint);
            }
        });
        ui.add_space(12.0);

        let Some(entry) = self.current_sprint_entry().cloned() else {
            ui.label("（词库为空，点击「换一批」或调整筛选）");
            if !self.sprint_status.is_empty() {
                ui.label(egui::RichText::new(&self.sprint_status).weak());
            }
            return;
        };

        ui.horizontal(|ui| {
            ui.label(
                egui::RichText::new(&entry.word)
                    .strong()
                    .size(34.0),
            );
            if ui.button("▶ 发音").clicked() {
                self.speak_word(&entry.word);
            }
            if ui.button("显示释义").clicked() {
                self.reveal_sprint_meaning(&entry);
            }
            ui.label(
                egui::RichText::new(entry.stage_label())
                    .strong()
                    .color(egui::Color32::from_rgb(0x43, 0x38, 0xCA)),
            );
        });
        let phonetic = phonetic_line(&entry);
        if !phonetic.is_empty() {
            ui.label(egui::RichText::new(phonetic).weak());
        }
        ui.add_space(8.0);

        if self.sprint_meaning_shown {
            ui.label(
                egui::RichText::new(meaning_line(&entry))
                    .strong()
                    .size(15.0),
            );
            let phrases = phrase_line(&entry);
            if !phrases.is_empty() {
                ui.label(egui::RichText::new(phrases).weak());
            }
            let examples = example_line(&entry);
            if !examples.is_empty() {
                ui.label(egui::RichText::new(examples).weak());
            }
            if let Some(context) = &self.sprint_context {
                let sentences = context
                    .sentences
                    .iter()
                    .take(3)
                    .map(|s| {
                        if s.translation.is_empty() {
                            s.text.clone()
                        } else {
                            format!("{}（{}）", s.text, s.translation)
                        }
                    })
                    .collect::<Vec<_>>()
                    .join("；");
                if !sentences.is_empty() {
                    ui.label(egui::RichText::new(format!("课程语境：{sentences}")).weak());
                }
            }
        }
        ui.add_space(12.0);

        ui.horizontal(|ui| {
            ui.label("自评掌握度：");
            if ui.button("记住了").clicked() {
                self.grade_sprint(&entry, 100.0);
            }
            if ui.button("模糊").clicked() {
                self.grade_sprint(&entry, 60.0);
            }
            if ui.button("没记住").clicked() {
                self.grade_sprint(&entry, 0.0);
            }
            ui.add_space(20.0);
            if ui
                .add_enabled(self.sprint_index > 0, egui::Button::new("上一词"))
                .clicked()
            {
                self.sprint_index -= 1;
                self.prepare_sprint_turn();
            }
            if ui.button("下一词").clicked() {
                if self.sprint_index + 1 < self.sprint_entries.len() {
                    self.sprint_index += 1;
                    self.prepare_sprint_turn();
                } else {
                    self.spawn_sprint_page(self.sprint_page + 1);
                }
            }
            ui.label(
                egui::RichText::new(format!(
                    "本页 {}/{}",
                    self.sprint_index + 1,
                    self.sprint_entries.len()
                ))
                .weak(),
            );
        });

        if !self.sprint_status.is_empty() {
            ui.add_space(10.0);
            ui.label(egui::RichText::new(&self.sprint_status).weak());
        }
    }

    /// Resets the per-turn card state for the current sprint index.
    pub fn prepare_sprint_turn(&mut self) {
        self.sprint_meaning_shown = false;
        self.sprint_context = None;
        self.sprint_status = self.describe_vocab_review_for_current();
    }

    fn current_sprint_entry(&self) -> Option<&WordSprintEntry> {
        self.sprint_entries.get(self.sprint_index)
    }

    /// Speaks one word (cached MP3, else background synthesis).
    fn speak_word(&mut self, word: &str) {
        let cache_id = format!("word_{word}");
        let key = format!("{cache_id}|{}", crate::DICTATION_VOICE);
        if let Some(path) = self.audio_cache.get(&key).cloned()
            && path.exists()
        {
            self.play_file(&path);
            return;
        }
        if self.is_synthesizing.is_none() {
            self.spawn_audio_fetch(cache_id, word.to_owned());
        }
    }

    /// Reveals the meaning and fetches lesson contexts in the background.
    fn reveal_sprint_meaning(&mut self, entry: &WordSprintEntry) {
        if self.sprint_meaning_shown {
            return;
        }
        self.sprint_meaning_shown = true;
        self.spawn_context(entry.word.clone());
    }

    /// Records the grade locally (FSRS-lite) and advances the card.
    fn grade_sprint(&mut self, entry: &WordSprintEntry, score: f64) {
        let key = entry.word.trim().to_lowercase();
        let previous = self.vocab_reviews.get(&key).cloned();
        let interval_days = match score {
            s if s >= 80.0 => {
                let base = previous.map(|state| state.interval_days).unwrap_or(0);
                if base <= 0 { 1 } else { (base * 2).min(30) }
            }
            s if s >= 40.0 => previous.map(|state| state.interval_days.max(1)).unwrap_or(1),
            _ => 0,
        };
        let review = VocabReview {
            accuracy: score,
            interval_days,
            due_date: crate::due_date_from_today(interval_days),
        };
        let feedback = if interval_days == 0 {
            format!("已记录自评 {score:.0} 分 · 标记为生词，建议今天再听一遍")
        } else {
            format!("已记录自评 {score:.0} 分 · 下次复习 {}", review.due_date)
        };
        self.vocab_reviews.insert(key, review);
        save_vocab_reviews(&self.vocab_reviews);
        if self.sprint_index + 1 < self.sprint_entries.len() {
            self.sprint_index += 1;
            let next_status = self.describe_vocab_review_for_current();
            self.prepare_sprint_turn();
            self.sprint_status = format!("{feedback} · {next_status}");
        } else {
            self.sprint_status = format!("{feedback} · 本页完毕，点击「换一批」继续冲刺");
        }
    }

    /// Human-readable schedule state for the current word.
    fn describe_vocab_review_for_current(&self) -> String {
        let Some(entry) = self.current_sprint_entry() else {
            return String::new();
        };
        let key = entry.word.trim().to_lowercase();
        match self.vocab_reviews.get(&key) {
            None => String::from("新词 · 点击「发音」听音辨词，再自评掌握度"),
            Some(state) => {
                if state.interval_days == 0 {
                    format!("生词（上次自评 {:.0} 分）· 建议今天再听一遍", state.accuracy)
                } else {
                    format!(
                        "复习计划：{} 天后（{}）· 上次自评 {:.0} 分",
                        state.interval_days, state.due_date, state.accuracy
                    )
                }
            }
        }
    }
}

/// Stage id → display label.
fn stage_label(stage: &str) -> &'static str {
    match stage {
        "junior" => "初中",
        "senior" => "高中",
        "cet4" => "四级",
        "cet6" => "六级",
        _ => "全部",
    }
}

/// UK/US phonetic line, falling back to the generic phonetic field.
fn phonetic_line(entry: &WordSprintEntry) -> String {
    let mut parts: Vec<String> = Vec::new();
    if !entry.phonetic_uk.is_empty() {
        parts.push(format!("UK /{}/", entry.phonetic_uk));
    }
    if !entry.phonetic_us.is_empty() {
        parts.push(format!("US /{}/", entry.phonetic_us));
    }
    if parts.is_empty() && !entry.phonetic.is_empty() {
        return format!("/{}/", entry.phonetic);
    }
    parts.join(" · ")
}

/// All part-of-speech meaning lines joined with "；".
fn meaning_line(entry: &WordSprintEntry) -> String {
    if entry.translations.is_empty() {
        return String::from("暂无释义");
    }
    entry
        .translations
        .iter()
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

/// Up to four collocations.
fn phrase_line(entry: &WordSprintEntry) -> String {
    if entry.phrases.is_empty() {
        return String::new();
    }
    format!(
        "短语：{}",
        entry
            .phrases
            .iter()
            .take(4)
            .map(|p| format!("{} — {}", p.phrase, p.mean))
            .collect::<Vec<_>>()
            .join("；")
    )
}

/// Up to three bilingual examples.
fn example_line(entry: &WordSprintEntry) -> String {
    if entry.examples.is_empty() {
        return String::new();
    }
    format!(
        "例句：{}",
        entry
            .examples
            .iter()
            .take(3)
            .map(|x| format!("{} — {}", x.en, x.zh))
            .collect::<Vec<_>>()
            .join("；")
    )
}
