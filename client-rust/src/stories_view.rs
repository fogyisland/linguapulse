//! Graded picture-book reader (Phase 2d) — Apple-styled and deliberately
//! light. The library lists the cloud catalog with search plus level and
//! topic filters; the reader streams each page as a large English line with
//! its Chinese gloss beneath, and any page plays through the shared
//! background TTS pipeline. Reading is free-standing: nothing is uploaded,
//! the server stays read-only, and covers render as emoji tiles so no image
//! decoder ships with the binary.

use eframe::egui;

use crate::{truncate_label, PulseApp, View};

impl PulseApp {
    pub fn draw_stories(&mut self, ui: &mut egui::Ui) {
        if self.active_story.is_some() {
            self.draw_story_reader(ui);
        } else {
            self.draw_story_library(ui);
        }
    }

    // ==================== Library ====================

    fn draw_story_library(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("绘本阅读馆");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = View::Home;
                }
                if ui
                    .add_enabled(!self.stories_loading, egui::Button::new("刷新"))
                    .clicked()
                {
                    self.spawn_stories();
                }
            });
        });
        ui.add_space(8.0);

        // Search commits on Enter or on the button — no per-keystroke spam.
        let mut search_committed = false;
        ui.horizontal(|ui| {
            let field = egui::TextEdit::singleline(&mut self.stories_search)
                .desired_width(300.0)
                .hint_text("搜索标题、中文别名或摘要…")
                .show(ui);
            search_committed |=
                field.response.lost_focus() && ui.input(|input| input.key_pressed(egui::Key::Enter));
            if ui.button("搜索").clicked() {
                search_committed = true;
            }
            if self.stories_loading {
                ui.spinner();
            }
            ui.label(egui::RichText::new(&self.stories_status).weak());
        });
        ui.add_space(6.0);

        // Snapshot filters; any change in this frame reloads exactly once.
        let level_before = self.stories_level.clone();
        let topic_before = self.stories_topic.clone();

        // Level pills — Apple segmented feel; every change reloads at once.
        ui.horizontal(|ui| {
            ui.label(egui::RichText::new("难度").weak());
            for (label, value) in [("全部", ""), ("A2", "A2"), ("B1", "B1"), ("B2", "B2"), ("C1", "C1")] {
                let selected = self.stories_level == value;
                if ui
                    .selectable_label(selected, egui::RichText::new(label).strong())
                    .clicked()
                    && self.stories_level != value
                {
                    self.stories_level = String::from(value);
                }
            }
            let topics = self.stories_topics.clone();
            let topic_label = if self.stories_topic.is_empty() {
                String::from("全部主题")
            } else {
                self.stories_topic.clone()
            };
            egui::ComboBox::from_label("主题")
                .selected_text(topic_label)
                .width(140.0)
                .show_ui(ui, |ui| {
                    ui.selectable_value(&mut self.stories_topic, String::new(), "全部主题");
                    for topic in topics {
                        ui.selectable_value(&mut self.stories_topic, topic.clone(), &topic);
                    }
                });
        });
        if self.stories_level != level_before || self.stories_topic != topic_before {
            self.spawn_stories();
        }
        ui.add_space(4.0);

        let rows: Vec<(String, String, String)> = self
            .stories
            .iter()
            .map(|story| {
                let meta = format!(
                    "      {}{}{} · {} 页 · {} 词 · 约 {} 分钟",
                    if story.title_zh.is_empty() { "" } else { &story.title_zh },
                    if story.title_zh.is_empty() { "" } else { " · " },
                    if story.topic.is_empty() { "未分类" } else { &story.topic },
                    story.sentence_count,
                    story.word_count,
                    story.reading_minutes,
                )
                .trim()
                .to_owned();
                (
                    story.id.clone(),
                    format!("{}  【{}】{}", story.cover_emoji, story.level, story.title),
                    meta,
                )
            })
            .collect();

        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if rows.is_empty() && !self.stories_loading {
                    ui.label("（没有匹配的绘本，调整筛选或点「刷新」重试）");
                }
                let mut open_id: Option<String> = None;
                for (id, headline, meta) in rows {
                    let label = format!("{headline}\n{meta}");
                    if ui
                        .add(
                            egui::Button::new(egui::RichText::new(label).size(14.0))
                                .wrap()
                                .min_size(egui::vec2(ui.available_width(), 48.0))
                                .fill(egui::Color32::TRANSPARENT),
                        )
                        .clicked()
                    {
                        open_id = Some(id);
                    }
                }
                if let Some(id) = open_id {
                    self.spawn_story_open(id);
                }
            });
    }

    // ==================== Reader ====================

    fn draw_story_reader(&mut self, ui: &mut egui::Ui) {
        let Some(story) = self.active_story.clone() else {
            ui.label("没有打开的绘本，请返回目录。");
            if ui.button("返回目录").clicked() {
                self.view = View::Stories;
                if self.stories.is_empty() && !self.stories_loading {
                    self.spawn_stories();
                }
            }
            return;
        };

        ui.horizontal(|ui| {
            ui.heading(truncate_label(
                &format!(
                    "{} {} · {}",
                    story.cover_emoji,
                    story.title,
                    story.title_zh
                ),
                46,
            ));
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回目录").clicked() {
                    self.active_story = None;
                }
            });
        });
        let level_label = format!("【{}】", story.level);
        ui.label(
            egui::RichText::new(format!(
                "{level_label} · {} · 共 {} 页 · {} 词 · 约 {} 分钟 · 点句子旁的按钮即可朗读",
                if story.topic.is_empty() { "未分类" } else { &story.topic },
                story.sentences.len(),
                story.word_count,
                story.reading_minutes,
            ))
            .weak(),
        );
        ui.add_space(4.0);
        ui.checkbox(&mut self.story_show_translation, "显示中文释义");
        ui.add_space(6.0);

        let show_translation = self.story_show_translation;
        let story_id = story.id.clone();
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                // Cover: emoji tile over the level color — light, no decode.
                egui::Frame::default()
                    .fill(story_level_color(&story.level).gamma_multiply(0.14))
                    .corner_radius(16.0)
                    .inner_margin(egui::Margin::symmetric(18, 22))
                    .show(ui, |ui| {
                        ui.vertical_centered(|ui| {
                            ui.label(
                                egui::RichText::new(&story.cover_emoji).size(46.0),
                            );
                            ui.label(
                                egui::RichText::new(truncate_label(&story.title, 60))
                                    .strong()
                                    .size(17.0),
                            );
                            if !story.summary.is_empty() {
                                ui.label(
                                    egui::RichText::new(truncate_label(&story.summary, 120))
                                        .weak()
                                        .size(12.5),
                                );
                            }
                        });
                    });
                ui.add_space(10.0);

                for (index, page) in story.sentences.iter().enumerate() {
                    ui.horizontal(|ui| {
                        ui.label(
                            egui::RichText::new(format!("{:>2}", index + 1))
                                .weak()
                                .size(13.0),
                        );
                        ui.label(egui::RichText::new(&page.text).size(17.0));
                        if ui
                            .add(
                                egui::Button::new("🔊 朗读")
                                    .small()
                                    .fill(egui::Color32::TRANSPARENT),
                            )
                            .clicked()
                        {
                            self.request_audio_play(
                                format!("story:{story_id}:{index}"),
                                page.text.clone(),
                            );
                        }
                    });
                    if show_translation && !page.translation.is_empty() {
                        ui.label(
                            egui::RichText::new(format!("      {}", page.translation))
                                .weak()
                                .size(13.5),
                        );
                    }
                    ui.add_space(6.0);
                }
            });
    }
}

/// CEFR level tint used across the portal (A2 green / B1 blue / B2 amber /
/// C1 indigo).
fn story_level_color(level: &str) -> egui::Color32 {
    match level {
        "A2" => egui::Color32::from_rgb(0x24, 0x8A, 0x3D),
        "B1" => egui::Color32::from_rgb(0x00, 0x71, 0xE3),
        "B2" => egui::Color32::from_rgb(0xB2, 0x50, 0x00),
        "C1" => egui::Color32::from_rgb(0x58, 0x56, 0xD8),
        _ => egui::Color32::from_rgb(0x6E, 0x6E, 0x73),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn level_colors_match_portal_tokens() {
        assert_eq!(story_level_color("A2"), egui::Color32::from_rgb(0x24, 0x8A, 0x3D));
        assert_eq!(story_level_color("B1"), egui::Color32::from_rgb(0x00, 0x71, 0xE3));
        assert_eq!(story_level_color("B2"), egui::Color32::from_rgb(0xB2, 0x50, 0x00));
        assert_eq!(story_level_color("C1"), egui::Color32::from_rgb(0x58, 0x56, 0xD8));
        assert_eq!(story_level_color("Z9"), egui::Color32::from_rgb(0x6E, 0x6E, 0x73));
    }
}
