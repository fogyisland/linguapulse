//! Home hub view: CEFR level card + server-curated daily practice pack +
//! entry buttons to the four feature views.

use eframe::egui;
use lingua_pulse::api::{DailyPracticeItem, Lesson};

use crate::{PulseApp, View};

impl PulseApp {
    pub fn draw_home(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("LinguaPulse");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("退出登录").clicked() {
                    self.logout();
                    return;
                }
                let label = if !self.user_display.is_empty() {
                    format!("已登录：{}", self.user_display)
                } else {
                    String::from("已登录")
                };
                ui.label(egui::RichText::new(label).weak());
            });
        });
        ui.add_space(10.0);

        // CEFR level card (cloud-derived).
        let (badge, detail) = match &self.level {
            Some(level) => (
                format!("CEFR {}", level.level.cefr_level),
                if level.level.total_attempts == 0 {
                    String::from("完成一次听写或发音评测后，云端将生成精准能力画像")
                } else {
                    format!(
                        "综合分 {:.0} · 样本 {} 条学习记录",
                        level.level.calibrated_score, level.level.total_attempts
                    )
                },
            ),
            None => (
                String::from("CEFR —"),
                String::from("正在加载能力画像…"),
            ),
        };
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xEE, 0xF2, 0xFF))
            .inner_margin(egui::Margin::symmetric(14, 10))
            .corner_radius(8.0)
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.label(
                        egui::RichText::new(badge)
                            .strong()
                            .size(18.0)
                            .color(egui::Color32::from_rgb(0x43, 0x38, 0xCA)),
                    );
                    ui.label(egui::RichText::new(detail).weak());
                });
            });
        ui.add_space(10.0);

        ui.horizontal(|ui| {
            ui.label(egui::RichText::new("今日练习包").strong().size(15.0));
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui
                    .add_enabled(!self.is_loading_home, egui::Button::new("刷新"))
                    .clicked()
                {
                    self.spawn_home(String::from("刷新完成"));
                }
                if self.is_loading_home {
                    ui.spinner();
                }
                ui.label(egui::RichText::new(&self.home_status).weak());
            });
        });
        ui.add_space(6.0);

        // Daily practice rows (indices snapshot: borrow-safe iteration).
        let rows: Vec<(usize, String, bool)> = self
            .daily
            .iter()
            .enumerate()
            .map(|(index, item)| (index, daily_row_label(item), item.completed))
            .collect();
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if rows.is_empty() {
                    ui.label("（暂无今日练习，点击「刷新」重试）");
                }
                for (index, label, completed) in rows {
                    let selected = self.daily_selected == Some(index);
                    let text = if completed {
                        egui::RichText::new(label).weak().strikethrough()
                    } else {
                        egui::RichText::new(label)
                    };
                    if ui.selectable_label(selected, text).clicked() {
                        self.daily_selected = Some(index);
                    }
                }
            });
        ui.add_space(10.0);

        ui.horizontal(|ui| {
            if ui
                .add_enabled(self.daily_selected.is_some(), egui::Button::new("开始听写"))
                .clicked()
                && let Some(index) = self.daily_selected
            {
                let lessons: Vec<Lesson> = self
                    .daily
                    .iter()
                    .map(|item| Lesson {
                        id: item.sentence_id.clone(),
                        text: item.text.clone(),
                        translation: item.translation.clone(),
                        ipa: item.ipa.clone(),
                        difficulty: item.difficulty.clone(),
                        track: String::new(),
                        category: item.category.clone(),
                        cues: Vec::new(),
                    })
                    .collect();
                self.open_lesson(lessons, index);
            }
            if ui.button("词库课程").clicked() {
                self.view = View::Library;
                if self.lessons.is_empty() {
                    self.spawn_lessons_fetch(String::from("打开课程库"));
                }
            }
            if ui.button("词冲刺").clicked() {
                self.view = View::Sprint;
                if self.sprint_entries.is_empty() && self.sprint_total == 0 {
                    self.spawn_sprint_page(1);
                }
            }
            if ui.button("生词本").clicked() {
                self.view = View::Wordbook;
                self.spawn_wordbook_load();
            }
        });
    }
}

/// One daily-pack row: 【难度】正文 — 状态（完成打勾/今日最佳/未开始）。
fn daily_row_label(item: &DailyPracticeItem) -> String {
    let state = if item.completed {
        String::from("✓ 已完成")
    } else if item.dictation_score > 0.0 {
        format!("今日最佳 {:.0}", item.dictation_score)
    } else {
        String::from("未开始")
    };
    format!("【{}】{} — {state}", item.difficulty, item.text)
}
