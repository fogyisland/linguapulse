//! Home hub view: CEFR level card + server-curated daily practice pack +
//! Phase-2b learning cards (streak / XP / quests / heatmap / timeline — all
//! cloud-derived from GET /api/users/me/history) + entry buttons.

use std::collections::HashMap;

use eframe::egui;
use lingua_pulse::api::{DailyPracticeItem, HistoryResponse, Lesson};

use crate::{truncate_label, PulseApp, View};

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
            if ui.button("场景训练").clicked() {
                self.view = View::Scenes;
                self.spawn_scenes();
            }
            if ui.button("生词本").clicked() {
                self.view = View::Wordbook;
                self.spawn_wordbook_load();
            }
            if ui.button("发音评估").clicked() {
                self.view = View::Pronounce;
                if self.speech_caps.is_none() && !self.pron_is_busy {
                    self.spawn_speech_caps();
                }
            }
            if ui.button("绘本").clicked() {
                self.view = View::Stories;
                if self.stories.is_empty() && !self.stories_loading {
                    self.spawn_stories();
                }
            }
            if ui.button("设置").clicked() {
                self.view = View::Settings;
                if !self.voice_loaded && self.settings_status.is_empty() {
                    self.spawn_voice_settings();
                }
            }
            if ui.button("关于").clicked() {
                self.view = View::About;
                if self.about_data.is_none() && self.about_status.is_empty() {
                    self.spawn_about();
                }
            }
        });

        self.draw_home_cards(ui);
    }

    /// Phase-2b learning cards: data card, 12-week heatmap, recent timeline.
    fn draw_home_cards(&mut self, ui: &mut egui::Ui) {
        let Some(history) = self.history.clone() else {
            return;
        };
        let progress = history.progress.clone();
        ui.add_space(14.0);

        egui::Frame::default()
            .fill(egui::Color32::WHITE)
            .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xE5, 0xE7, 0xEB)))
            .inner_margin(egui::Margin::symmetric(14, 10))
            .corner_radius(8.0)
            .show(ui, |ui| {
                ui.label(egui::RichText::new("学习数据").strong().size(15.0));
                ui.add_space(4.0);
                ui.horizontal_wrapped(|ui| {
                    let streak = if progress.streak_days > 0 {
                        format!("🔥 连续学习 {} 天", progress.streak_days)
                    } else {
                        String::from("🔥 今天练一句，点亮连续学习")
                    };
                    ui.label(
                        egui::RichText::new(streak)
                            .strong()
                            .color(egui::Color32::from_rgb(0xB4, 0x53, 0x09)),
                    );
                    ui.label(
                        egui::RichText::new(format!(
                            "⚡ 总经验 {} · 今日 {}/{}",
                            progress.total_xp, progress.today_xp, progress.daily_goal_xp
                        ))
                        .strong()
                        .color(egui::Color32::from_rgb(0x43, 0x38, 0xCA)),
                    );
                    if !progress.league_name.is_empty() {
                        ui.label(egui::RichText::new(format!(
                            "{} 第 {} 名 · 晋级还差 {} XP",
                            progress.league_name, progress.league_rank, progress.xp_to_promote
                        )).weak());
                    }
                    if progress.combo_count > 0 {
                        ui.label(egui::RichText::new(format!("连击 ×{}", progress.combo_count)).weak());
                    }
                });
                ui.add_space(6.0);
                let quests = if progress.daily_quests.is_empty() {
                    String::from("今日暂无任务，完成一次听写即可解锁")
                } else {
                    progress
                        .daily_quests
                        .iter()
                        .map(|quest| quest.label())
                        .collect::<Vec<_>>()
                        .join("；")
                };
                ui.label(
                    egui::RichText::new(quests)
                        .color(egui::Color32::from_rgb(0x06, 0x5F, 0x46)),
                );
            });
        ui.add_space(10.0);

        ui.label(
            egui::RichText::new("学习热图（近 12 周 · XP）")
                .strong()
                .size(13.0),
        );
        ui.add_space(4.0);
        let cells = heatmap_cells(&progress.activity_by_date);
        ui.horizontal_wrapped(|ui| {
            for (tooltip, color) in cells {
                let cell = ui.add_sized([14.0, 14.0], egui::Button::new("").fill(color));
                cell.on_hover_text(tooltip);
            }
        });
        ui.add_space(10.0);

        ui.label(
            egui::RichText::new("最近学习")
                .strong()
                .size(13.0),
        );
        ui.add_space(2.0);
        for line in timeline_lines(&history) {
            ui.label(egui::RichText::new(line).weak());
        }
    }
}

/// One 84-cell heatmap square: tooltip + intensity color.
fn heatmap_cells(activity: &HashMap<String, usize>) -> Vec<(String, egui::Color32)> {
    let millis = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0);
    let (today_year, today_month, today_day) =
        lingua_pulse::api::civil_from_days((millis / 86_400_000) as i64);
    let today_days = lingua_pulse::api::days_from_civil(today_year, today_month, today_day);
    let mut cells = Vec::with_capacity(84);
    for offset in (0..84).rev() {
        let (year, month, day) = lingua_pulse::api::civil_from_days(today_days - offset);
        let key = format!("{year:04}-{month:02}-{day:02}");
        let xp = activity.get(&key).copied().unwrap_or(0);
        let color = heatmap_color(xp);
        cells.push((format!("{key} · {xp} XP"), color));
    }
    cells
}

/// Five-step intensity scale (zero → darkest green), WPF parity.
fn heatmap_color(xp: usize) -> egui::Color32 {
    match xp {
        0 => egui::Color32::from_rgb(0xEB, 0xED, 0xF0),
        1..=9 => egui::Color32::from_rgb(0x9B, 0xE9, 0xA8),
        10..=19 => egui::Color32::from_rgb(0x40, 0xC4, 0x63),
        20..=39 => egui::Color32::from_rgb(0x30, 0xA1, 0x4E),
        _ => egui::Color32::from_rgb(0x21, 0x6E, 0x39),
    }
}

/// Recent-learning timeline lines (newest first, server-ordered).
fn timeline_lines(history: &HistoryResponse) -> Vec<String> {
    if history.attempts.is_empty() {
        return vec![String::from("还没有学习记录 —— 从今日练习包开始第一句吧")];
    }
    history
        .attempts
        .iter()
        .take(10)
        .map(|attempt| {
            // Server ISO "2026-12-30T23:50:46.789Z" → "12-30 23:50".
            let time = if attempt.created_at.len() >= 16 {
                attempt.created_at[5..16].replace('T', " ")
            } else {
                String::from("—")
            };
            let mode = if attempt.mode == "dictation" {
                "听写"
            } else {
                "跟读"
            };
            let sentence = if attempt.reference_text.is_empty() {
                attempt.sentence_id.clone()
            } else {
                attempt.reference_text.clone()
            };
            format!(
                "{} · {} · {} · {:.0} 分 · {}",
                time,
                mode,
                attempt.difficulty,
                attempt.overall_score,
                truncate_label(&sentence, 56)
            )
        })
        .collect()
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
