//! Scene trainer views: catalog (static registry + cloud-replayed progress)
//! and the dialogue player. Each turn shows the NPC line, lets the learner
//! pick one of three replies (best/ok/weak), then reinforces the chosen line
//! with a dictation-style shadowing submit recorded as a
//! "scene:{id}:{turn}" attempt — the same channel the Flutter app uses, so
//! scene progress, streaks, XP and quests stay in lock-step.

use eframe::egui;
use lingua_pulse::api::{SceneChoice, SceneDetail, SceneSummary};
use lingua_pulse::diff::{compare, DiffWordStatus};

use crate::{cache_key, chip_view, truncate_label, PulseApp, View, WordbookTarget};

impl PulseApp {
    // ==================== Scene catalog ====================

    pub fn draw_scenes(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("场景训练");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = View::Home;
                }
                if ui
                    .add_enabled(!self.is_loading_scenes, egui::Button::new("刷新"))
                    .clicked()
                {
                    self.spawn_scenes();
                }
            });
        });
        ui.add_space(8.0);

        ui.horizontal(|ui| {
            egui::ComboBox::from_label("难度")
                .selected_text(&self.scene_level_filter)
                .show_ui(ui, |ui| {
                    for level in ["全部", "A2", "B1", "B2", "C1"] {
                        ui.selectable_value(
                            &mut self.scene_level_filter,
                            String::from(level),
                            level,
                        );
                    }
                });
            let selected_in_range = self
                .scene_list_selected
                .is_some_and(|index| index < self.filtered_scenes().len());
            if ui
                .add_enabled(selected_in_range, egui::Button::new("开始场景"))
                .clicked()
                && let Some(index) = self.scene_list_selected
                && let Some(scene) = self.filtered_scenes().get(index).cloned()
            {
                self.spawn_scene_detail(scene.id);
            }
            if self.is_loading_scenes {
                ui.spinner();
            }
            ui.label(egui::RichText::new(&self.scenes_status).weak());
        });
        ui.add_space(6.0);

        // Row snapshot: (index, level, label, progress tail) — borrow-safe.
        let rows: Vec<(usize, SceneSummary, String)> = self
            .filtered_scenes()
            .iter()
            .enumerate()
            .map(|(index, scene)| {
                let progress_tail = self.scene_progress.get(&scene.id).map_or_else(
                    || String::from("未开始"),
                    |entry| {
                        if entry.completed {
                            format!("✓ 已完成 · 均分 {:.0}", entry.avg_score)
                        } else {
                            format!("练习中 {}/{}", entry.turns_done, entry.turn_count)
                        }
                    },
                );
                (index, scene.clone(), progress_tail)
            })
            .collect();
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if rows.is_empty() {
                    ui.label("（暂无场景，点击「刷新」重试）");
                }
                for (index, scene, progress_tail) in rows {
                    let label = format!(
                        "【{}】{} {} · {} · {} 句 · 约 {} 分钟 — {}",
                        scene.level,
                        scene.category,
                        scene.title,
                        scene.title_zh,
                        scene.turn_count,
                        scene.minutes,
                        progress_tail
                    );
                    let selected = self.scene_list_selected == Some(index);
                    if ui.selectable_label(selected, label).clicked() {
                        self.scene_list_selected = Some(index);
                    }
                }
            });
    }

    /// Catalog rows after the level filter (全部 shows everything).
    fn filtered_scenes(&self) -> Vec<SceneSummary> {
        if self.scene_level_filter == "全部" {
            self.scenes.clone()
        } else {
            self.scenes
                .iter()
                .filter(|scene| scene.level == self.scene_level_filter)
                .cloned()
                .collect()
        }
    }

    // ==================== Scene player ====================

    pub fn draw_scene_player(&mut self, ui: &mut egui::Ui) {
        let Some(scene) = self.active_scene.clone() else {
            ui.label("没有打开的场景，请返回目录");
            if ui.button("返回目录").clicked() {
                self.view = View::Scenes;
                self.spawn_scenes();
            }
            return;
        };

        ui.horizontal(|ui| {
            ui.heading(format!("{} · {}", scene.title, scene.title_zh));
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回目录").clicked() {
                    self.view = View::Scenes;
                    self.spawn_scenes();
                }
            });
        });
        ui.label(
            egui::RichText::new(format!(
                "{} · {} · {} 句 · 约 {} 分钟",
                scene.level, scene.category, scene.turns.len(), scene.minutes
            ))
            .weak(),
        );
        ui.label(format!("剧情：{}　{}", scene.intro.en, scene.intro.zh));
        if !scene.tips.is_empty() {
            ui.label(
                egui::RichText::new(format!("口语提示：{}", scene.tips.join("；")))
                    .color(egui::Color32::from_rgb(0x06, 0x5F, 0x46)),
            );
        }
        if !scene.key_phrases.is_empty() {
            let phrases = scene
                .key_phrases
                .iter()
                .map(|phrase| format!("{}（{}）", phrase.en, phrase.zh))
                .collect::<Vec<_>>()
                .join("；");
            ui.label(
                egui::RichText::new(format!("关键句型：{phrases}"))
                    .color(egui::Color32::from_rgb(0x43, 0x38, 0xCA)),
            );
        }
        ui.add_space(10.0);

        self.draw_scene_npc(ui, &scene);
        ui.add_space(10.0);
        self.draw_scene_choices(ui);
        ui.add_space(10.0);
        self.draw_scene_shadow(ui, &scene);

        if !self.scene_status.is_empty() {
            ui.add_space(8.0);
            ui.label(egui::RichText::new(&self.scene_status).weak());
        }
    }

    /// NPC dialogue frame: play button + bilingual line + turn progress.
    fn draw_scene_npc(&mut self, ui: &mut egui::Ui, scene: &SceneDetail) {
        let turn_index = self.scene_turn_index;
        let Some(turn) = scene.turns.get(turn_index) else {
            return;
        };
        let npc_en = turn.system.en.clone();
        let cache_id = format!("scene_{}_{}_npc", scene.id, turn_index);
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xF3, 0xF4, 0xF6))
            .inner_margin(egui::Margin::symmetric(12, 10))
            .corner_radius(8.0)
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.label(
                        egui::RichText::new("NPC")
                            .strong()
                            .color(egui::Color32::from_rgb(0x43, 0x38, 0xCA)),
                    );
                    let synthesizing = self.is_synthesizing.as_deref() == Some(cache_id.as_str());
                    if ui
                        .add_enabled(!synthesizing, egui::Button::new("▶ 播放"))
                        .clicked()
                    {
                        self.request_audio_play(cache_id, npc_en);
                    }
                    if synthesizing {
                        ui.spinner();
                    }
                    ui.label(
                        egui::RichText::new(format!(
                            "第 {}/{} 句",
                            turn_index + 1,
                            scene.turns.len()
                        ))
                        .weak(),
                    );
                });
                ui.label(egui::RichText::new(&turn.system.en).strong().size(15.0));
                ui.label(egui::RichText::new(&turn.system.zh).weak());
            });
    }

    /// Three shuffled replies; choosing one reveals quality feedback.
    fn draw_scene_choices(&mut self, ui: &mut egui::Ui) {
        ui.label(
            egui::RichText::new("选择你的回应（best 是最佳表达）：会话完成后跟读打字强化").weak(),
        );
        ui.add_space(4.0);
        let slots = self.scene_choice_slots;
        let choices = self.scene_turn_choices.clone();
        let chosen = self.scene_chosen.is_some();
        ui.horizontal_wrapped(|ui| {
            for &choice_index in &slots {
                let Some(choice) = choices.get(choice_index) else {
                    continue;
                };
                let label = truncate_label(&choice.en, 46);
                if ui.add_enabled(!chosen, egui::Button::new(label)).clicked() {
                    self.choose_scene_reply(choice.clone());
                }
            }
        });
        if let Some(feedback) = &self.scene_chosen {
            ui.add_space(4.0);
            ui.label(
                egui::RichText::new(self.scene_feedback_line(&choices, feedback)).strong(),
            );
        }
    }

    /// Shadowing panel: play the chosen line, type it, submit the diff.
    fn draw_scene_shadow(&mut self, ui: &mut egui::Ui, scene: &SceneDetail) {
        let Some(choice) = self.scene_chosen.clone() else {
            return;
        };
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xFB, 0xFD, 0xFF))
            .inner_margin(egui::Margin::symmetric(12, 10))
            .corner_radius(8.0)
            .show(ui, |ui| {
                let cache_id = format!("scene_{}_{}_reply", scene.id, self.scene_turn_index);
                let synthesizing = self.is_synthesizing.as_deref() == Some(cache_id.as_str());
                ui.horizontal(|ui| {
                    if ui
                        .add_enabled(!synthesizing, egui::Button::new("▶ 跟读播放"))
                        .clicked()
                    {
                        self.request_audio_play(cache_id, choice.en.clone());
                    }
                    if synthesizing {
                        ui.spinner();
                    }
                    ui.label(egui::RichText::new(&choice.en).strong());
                });
                ui.label(egui::RichText::new(format!("句意：{}", choice.zh)).weak());
                ui.add_space(6.0);

                let before = self.scene_shadow_answer.clone();
                let response = ui.add(
                    egui::TextEdit::singleline(&mut self.scene_shadow_answer)
                        .desired_width(ui.available_width())
                        .hint_text("打字输入这句话（跟读校验）"),
                );
                if self.scene_shadow_answer != before && self.scene_check_result.is_some() {
                    self.scene_check_result = None;
                    self.scene_submitted = false;
                }
                let enter_submits = response.lost_focus()
                    && ui.input(|input| input.key_pressed(egui::Key::Enter));

                ui.add_space(6.0);
                ui.horizontal(|ui| {
                    let has_input = !self.scene_shadow_answer.trim().is_empty();
                    let should_submit = ui
                        .add_enabled(has_input, egui::Button::new("提交跟读校验"))
                        .clicked()
                        || (enter_submits && has_input);
                    if should_submit {
                        self.submit_scene_shadow(scene);
                    }
                    let is_last = self.scene_turn_index + 1 >= scene.turns.len();
                    let next_label = if is_last { "完成场景" } else { "下一句" };
                    if ui
                        .add_enabled(self.scene_submitted, egui::Button::new(next_label))
                        .clicked()
                    {
                        self.advance_scene_turn(scene);
                    }
                    if let Some(result) = &self.scene_check_result {
                        ui.label(
                            egui::RichText::new(format!(
                                "准确率 {:.1}%（对 {} / 错 {} / 漏 {}）",
                                result.accuracy_percent,
                                result.matched_count(),
                                result.wrong_count(),
                                result.missing_count()
                            ))
                            .strong(),
                        );
                    }
                });

                if let Some(result) = self.scene_check_result.clone() {
                    ui.add_space(4.0);
                    ui.horizontal_wrapped(|ui| {
                        for item in &result.items {
                            let (label, color) = chip_view(item);
                            ui.label(egui::RichText::new(label).color(color).strong());
                            ui.add_space(8.0);
                        }
                    });
                }
            });
    }

    // ==================== Scene turn actions ====================

    /// Sets up one dialogue turn: NPC data + three shuffled reply slots.
    pub fn prepare_scene_turn(&mut self, scene: &SceneDetail, turn_index: usize) {
        let Some(turn) = scene.turns.get(turn_index) else {
            return;
        };
        self.scene_turn_index = turn_index;
        self.scene_turn_choices = turn.choices.clone();
        self.scene_choice_slots = shuffle_slots();
        self.scene_chosen = None;
        self.scene_shadow_answer.clear();
        self.scene_check_result = None;
        self.scene_submitted = false;
    }

    /// Picks one reply: freezes the choices and opens the shadowing panel.
    fn choose_scene_reply(&mut self, choice: SceneChoice) {
        self.scene_chosen = Some(choice);
        self.scene_shadow_answer.clear();
        self.scene_check_result = None;
        self.scene_submitted = false;
        self.scene_status = String::from("点击「跟读播放」听一遍，然后打字输入这句话并提交校验");
    }

    /// Quality-prefixed feedback for the chosen reply.
    fn scene_feedback_line(&self, all_choices: &[SceneChoice], chosen: &SceneChoice) -> String {
        let quality = match chosen.quality.as_str() {
            "best" => String::from("✓ 最佳表达"),
            "ok" => String::from("◯ 可以接受"),
            _ => {
                let best = all_choices
                    .first()
                    .map(|first| first.en.as_str())
                    .unwrap_or("");
                format!("△ 建议改说：{best}")
            }
        };
        if chosen.feedback.is_empty() {
            quality
        } else {
            format!("{quality} · {}", chosen.feedback)
        }
    }

    /// Diff-checks the shadowing input and reports to the cloud.
    fn submit_scene_shadow(&mut self, scene: &SceneDetail) {
        let input = self.scene_shadow_answer.trim().to_owned();
        if input.is_empty() {
            self.scene_status = String::from("请先打字输入你要跟读的句子");
            return;
        }
        let Some(choice) = self.scene_chosen.clone() else {
            return;
        };
        let result = compare(&choice.en, &input);
        let perfect = result.wrong_count() == 0
            && result.missing_count() == 0
            && result.extra_count() == 0;
        self.scene_check_result = Some(result.clone());
        self.scene_submitted = true;
        self.scene_status = if perfect {
            String::from("🎉 完全正确！点击「下一句」继续对话")
        } else {
            String::from("对照色块修改后可再次提交，或点击「下一句」继续")
        };

        let wrong_words: Vec<String> = result
            .items
            .iter()
            .filter(|item| {
                item.status == DiffWordStatus::Wrong || item.status == DiffWordStatus::Missing
            })
            .map(|item| item.expected.clone())
            .filter(|word| !word.trim().is_empty())
            .collect();
        let accuracy = result.accuracy_percent;
        let scene_id = scene.id.clone();
        let difficulty = if scene.level.is_empty() {
            String::from("B1")
        } else {
            scene.level.clone()
        };
        let turn_index = self.scene_turn_index;
        self.spawn_scene_attempt_sync(
            scene_id,
            turn_index,
            difficulty,
            choice.en.clone(),
            input,
            accuracy,
        );
        if !wrong_words.is_empty() {
            self.spawn_wordbook_push(wrong_words, WordbookTarget::Scene);
        }
    }

    /// Advances to the next dialogue turn, or closes the finished scene.
    fn advance_scene_turn(&mut self, scene: &SceneDetail) {
        if self.scene_turn_index + 1 < scene.turns.len() {
            self.prepare_scene_turn(scene, self.scene_turn_index + 1);
            self.scene_status = String::from("继续：听 NPC 台词并选择回应");
        } else {
            self.scene_submitted = false;
            self.scene_status = String::from(
                "🎉 场景完成！每句的最佳表达已计入云端学习进度，可返回目录挑选下一个场景",
            );
        }
    }

    /// Plays arbitrary text through the cached/background TTS pipeline.
    pub fn request_audio_play(&mut self, cache_id: String, text: String) {
        let key = cache_key(&cache_id, &self.tts_voice);
        if let Some(path) = self.audio_cache.get(&key).cloned()
            && path.exists()
        {
            self.play_file(&path);
            return;
        }
        if self.is_synthesizing.is_none() {
            self.spawn_audio_fetch(cache_id, text);
        }
    }
}

/// Fisher–Yates shuffle over [0, 1, 2] seeded by wall-clock nanos, so the
/// best reply is not always rendered first.
fn shuffle_slots() -> [usize; 3] {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.subsec_nanos() as u64 ^ (duration.as_secs() << 20))
        .unwrap_or(0x9E37_79B9_7F4A_7C15);
    let mut state = nanos | 1;
    let mut slots = [0usize, 1, 2];
    for index in (1..slots.len()).rev() {
        state ^= state << 13;
        state ^= state >> 7;
        state ^= state << 17;
        let swap = (state as usize) % (index + 1);
        slots.swap(index, swap);
    }
    slots
}
