//! Settings (Phase 3) — account management, personal TTS voice, and the
//! server-side speech capability card. Deliberately light: the voice lives
//! in the cloud profile (same field the portal edits) with a local vault
//! copy for offline startup, and "ASR/TTS model management" is the
//! capability read-out since recognition/scoring run server-side.

use eframe::egui;

use crate::PulseApp;

/// The bundled default voice — shown as the local fallback in the combo.
use crate::DICTATION_VOICE;

impl PulseApp {
    pub fn draw_settings(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("设置");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = crate::View::Home;
                }
            });
        });
        ui.add_space(8.0);

        // ---- Account: password change ----
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xFF, 0xFF, 0xFF))
            .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xD2, 0xD2, 0xD7)))
            .corner_radius(14.0)
            .inner_margin(egui::Margin::same(14))
            .show(ui, |ui| {
                ui.label(egui::RichText::new("云账号").strong());
                ui.add_space(4.0);
                ui.label(
                    egui::RichText::new(if self.user_display.is_empty() {
                        "未登录".to_owned()
                    } else {
                        format!("当前用户：{}", self.user_display)
                    })
                    .weak(),
                );
                ui.add_space(6.0);
                egui::Grid::new("pw_grid").num_columns(2).spacing([10.0, 6.0]).show(ui, |ui| {
                    ui.label("当前密码");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.pw_current)
                            .password(true)
                            .desired_width(240.0),
                    );
                    ui.end_row();
                    ui.label("新密码");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.pw_new)
                            .password(true)
                            .desired_width(240.0),
                    );
                    ui.end_row();
                });
                if ui.button("修改密码").clicked() {
                    self.spawn_change_password();
                }
            });
        ui.add_space(10.0);

        // ---- Register ----
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xFF, 0xFF, 0xFF))
            .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xD2, 0xD2, 0xD7)))
            .corner_radius(14.0)
            .inner_margin(egui::Margin::same(14))
            .show(ui, |ui| {
                ui.label(egui::RichText::new("注册新账号").strong());
                ui.add_space(4.0);
                egui::Grid::new("reg_grid").num_columns(2).spacing([10.0, 6.0]).show(ui, |ui| {
                    ui.label("用户名");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.reg_username)
                            .desired_width(240.0)
                            .hint_text("字母或数字"),
                    );
                    ui.end_row();
                    ui.label("昵称（可选）");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.reg_display)
                            .desired_width(240.0),
                    );
                    ui.end_row();
                    ui.label("密码");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.reg_password)
                            .password(true)
                            .desired_width(240.0),
                    );
                    ui.end_row();
                    ui.label("确认密码");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.reg_password2)
                            .password(true)
                            .desired_width(240.0),
                    );
                    ui.end_row();
                });
                if ui.button("注册并登录").clicked() {
                    self.spawn_register();
                }
            });
        ui.add_space(10.0);

        // ---- Personal TTS voice ----
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xFF, 0xFF, 0xFF))
            .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xD2, 0xD2, 0xD7)))
            .corner_radius(14.0)
            .inner_margin(egui::Margin::same(14))
            .show(ui, |ui| {
                ui.label(egui::RichText::new("朗读设置（Edge-TTS）").strong());
                ui.add_space(4.0);
                ui.horizontal(|ui| {
                    ui.label("音色");
                    egui::ComboBox::from_id_salt("voice_combo")
                        .selected_text(if self.voice_selected.is_empty() {
                            String::from("跟随站点默认")
                        } else {
                            self.voice_selected.clone()
                        })
                        .width(260.0)
                        .show_ui(ui, |ui| {
                            ui.selectable_value(&mut self.voice_selected, String::new(), "跟随站点默认");
                            for voice in self.voice_options.clone() {
                                ui.selectable_value(&mut self.voice_selected, voice.clone(), &voice);
                            }
                        });
                });
                ui.horizontal(|ui| {
                    ui.label("自定义");
                    ui.add(
                        egui::TextEdit::singleline(&mut self.voice_custom)
                            .desired_width(260.0)
                            .hint_text("留空用上方选择（仅限字母、数字、连字符）"),
                    );
                });
                ui.horizontal(|ui| {
                    ui.label("语速");
                    ui.add(
                        egui::Slider::new(&mut self.tts_speed, 0.5..=1.5)
                            .step_by(0.05)
                            .text("×"),
                    );
                });
                ui.horizontal(|ui| {
                    if ui.button("保存到云端").clicked() {
                        self.spawn_save_voice();
                    }
                    if ui.button("🔊 试听").clicked() {
                        let custom = self.voice_custom.trim().to_owned();
                        self.tts_voice = if !custom.is_empty() {
                            custom
                        } else if !self.voice_selected.is_empty() {
                            self.voice_selected.clone()
                        } else {
                            String::from(DICTATION_VOICE)
                        };
                        self.request_audio_play(
                            String::from("settings_preview"),
                            String::from(
                                "Hello! This is how your lessons and stories will sound.",
                            ),
                        );
                    }
                });
            });
        ui.add_space(10.0);

        // ---- Speech pipeline capabilities (server-side ASR/TTS read-out) ----
        egui::Frame::default()
            .fill(egui::Color32::from_rgb(0xFF, 0xFF, 0xFF))
            .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xD2, 0xD2, 0xD7)))
            .corner_radius(14.0)
            .inner_margin(egui::Margin::same(14))
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.label(egui::RichText::new("语音能力（服务端）").strong());
                    if ui.small_button("刷新").clicked() {
                        self.spawn_speech_caps();
                    }
                });
                ui.add_space(4.0);
                match &self.speech_caps {
                    Some(caps) => {
                        ui.label(format!(
                            "套餐 {} / {} · 本地评分 {} · 云端评分 {}（{}） · 音频上传 {} · 上限 {} KB",
                            caps.plan,
                            caps.tier,
                            if caps.local_available { "可用" } else { "不可用" },
                            if caps.cloud_available { "可用" } else { "不可用" },
                            if caps.cloud_provider.is_empty() {
                                caps.default_provider.as_str()
                            } else {
                                caps.cloud_provider.as_str()
                            },
                            if caps.uploaded_audio_supported { "支持" } else { "不支持" },
                            caps.limits.max_audio_bytes / 1024,
                        ));
                    }
                    None => {
                        ui.label(
                            egui::RichText::new("尚未加载——点「刷新」获取评测能力档位。")
                                .weak(),
                        );
                    }
                }
            });
        ui.add_space(10.0);

        if !self.settings_status.is_empty() {
            ui.label(egui::RichText::new(&self.settings_status).weak());
        }
    }
}
