//! Pronunciation studio (Phase 2c): record through cpal, submit the typed
//! shadowing transcript (required for free/local scoring) plus the WAV audio
//! (used by paid + Azure cloud scoring) to POST /api/assess/speech, then
//! render the ELSA-style report — overall score, four score bars, word
//! traffic lights, weak phonemes and the coaching tip. The server records
//! the pronunciation attempt itself and re-derives the CEFR level.

use eframe::egui;
use lingua_pulse::api::{SpeechAssessRequest, WordEvaluation};

use crate::recorder::{SpeechRecorder, MAX_RECORDING_SECONDS, WAV_BYTES_PER_SECOND};
use crate::{truncate_label, PulseApp, View};

impl PulseApp {
    pub fn draw_pronounce(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("发音评估");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = View::Home;
                }
            });
        });
        ui.add_space(6.0);

        if self.speech_caps.is_none() && !self.pron_is_busy {
            self.spawn_speech_caps();
        }
        ui.horizontal(|ui| {
            ui.label(egui::RichText::new(&self.pron_status).weak());
            if self.pron_is_busy {
                ui.spinner();
            }
        });
        ui.add_space(6.0);

        // Reference sentence + demo playback.
        ui.label("朗读目标（大声读出下面这句话）：");
        egui::TextEdit::singleline(&mut self.pron_reference)
            .desired_width(ui.available_width())
            .font(egui::TextStyle::Body)
            .hint_text("粘贴或输入要朗读的句子…")
            .show(ui);
        ui.horizontal(|ui| {
            if ui.button("▶ 播放示范").clicked() {
                let text = self.pron_reference.trim().to_owned();
                if text.is_empty() {
                    self.pron_status = String::from("❌ 请先填写朗读目标");
                } else {
                    self.request_audio_play(String::from("pron_demo"), text);
                }
            }
            egui::ComboBox::from_label("难度")
                .selected_text(&self.pron_difficulty)
                .width(80.0)
                .show_ui(ui, |ui| {
                    for level in ["A2", "B1", "B2", "C1"] {
                        ui.selectable_value(
                            &mut self.pron_difficulty,
                            String::from(level),
                            level,
                        );
                    }
                });
        });
        ui.add_space(6.0);

        self.draw_recording_row(ui);
        ui.add_space(6.0);

        // Typed shadowing transcript (free/local scoring requirement).
        ui.label(
            egui::RichText::new(
                "跟读打字：把你读出来的内容打在下面（免费档本地评分必需；云端评测将使用录音）",
            )
            .weak(),
        );
        egui::TextEdit::singleline(&mut self.pron_spoken)
            .desired_width(ui.available_width())
            .font(egui::TextStyle::Body)
            .hint_text("按听到的自己复述，逐词打字…")
            .show(ui);
        ui.add_space(6.0);

        self.draw_submit_row(ui);
        self.draw_assessment_report(ui);
    }

    // ==================== Recording ====================

    fn draw_recording_row(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            let recording = self.pron_recorder.is_some();
            let elapsed = self
                .pron_recorder
                .as_ref()
                .map_or(0, SpeechRecorder::elapsed_ms);
            if recording {
                // Auto-stop at the 30 s server cap (Azure REST duration limit).
                if elapsed >= MAX_RECORDING_SECONDS * 1000 {
                    self.stop_pron_recording();
                    self.pron_status = String::from("已达 30 秒上限，录音自动停止");
                }
            }
            let label = if recording {
                format!("■ 停止录音 ({:.1}s)", elapsed as f64 / 1000.0)
            } else {
                String::from("🎙 点击录音")
            };
            let button = if recording {
                egui::Button::new(egui::RichText::new(label).strong())
            } else {
                egui::Button::new(label)
            };
            if ui.add(button).clicked() {
                self.toggle_pron_recording();
            }
            let wav_ready = !self.pron_wav.is_empty();
            if ui
                .add_enabled(wav_ready, egui::Button::new("▶ 试听录音"))
                .clicked()
            {
                self.playback_pron_wav();
            }
            if let Some(recorder) = self.pron_recorder.as_ref()
                && let Some(message) = recorder.has_failed()
            {
                self.pron_status = format!("❌ {message}");
            }
        });
    }

    fn toggle_pron_recording(&mut self) {
        if self.pron_recorder.is_some() {
            self.stop_pron_recording();
            return;
        }
        match SpeechRecorder::start() {
            Ok(recorder) => {
                self.pron_wav.clear();
                self.pron_assessment = None;
                self.pron_recorder = Some(recorder);
                self.pron_status = String::from("录音中…（对着麦克风大声朗读目标句）");
            }
            Err(message) => {
                self.pron_status = format!("❌ {message}");
            }
        }
    }

    /// Stops capture and keeps the WAV bytes for the submit step.
    fn stop_pron_recording(&mut self) {
        let Some(recorder) = self.pron_recorder.take() else {
            return;
        };
        match recorder.stop() {
            Ok(wav) => {
                self.pron_status = format!(
                    "录音完成：{:.1}s · {} KB（提交后按档位评分）",
                    wav.len() as f64 / WAV_BYTES_PER_SECOND as f64,
                    wav.len() / 1024
                );
                self.pron_wav = wav;
            }
            Err(message) => {
                self.pron_wav.clear();
                self.pron_status = format!("❌ {message}");
            }
        }
    }

    /// Audition through the same rodio engine used for TTS playback.
    fn playback_pron_wav(&mut self) {
        if self.pron_wav.is_empty() {
            return;
        }
        let path = std::env::temp_dir().join("lingua_pulse_pronounce_playback.wav");
        match std::fs::write(&path, &self.pron_wav) {
            Ok(()) => self.play_file(&path),
            Err(error) => {
                self.pron_status = format!("❌ 试听文件写入失败：{error}");
            }
        }
    }

    // ==================== Submit ====================

    fn draw_submit_row(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            let reference = self.pron_reference.trim().to_owned();
            let spoken = self.pron_spoken.trim().to_owned();
            let has_audio = !self.pron_wav.is_empty();
            let can_submit = !self.pron_is_busy
                && !reference.is_empty()
                && (has_audio || !spoken.is_empty());
            let hint = if reference.is_empty() {
                "填写朗读目标后提交"
            } else if !has_audio && spoken.is_empty() {
                "先录音或填写跟读文本"
            } else {
                "提交评测"
            };
            if ui
                .add_enabled(can_submit, egui::Button::new(egui::RichText::new(hint).strong()))
                .clicked()
            {
                self.submit_pron_assessment(reference, spoken, has_audio);
            }
        });
    }

    /// Assembles and dispatches the assessment request. Free plans score
    /// locally from spoken_text; audio is attached only when the server
    /// reports uploaded_audio_supported (paid + Azure).
    fn submit_pron_assessment(&mut self, reference: String, spoken: String, has_audio: bool) {
        let millis = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|duration| duration.as_millis() as u64)
            .unwrap_or(0);
        let (year, month, day) = lingua_pulse::api::civil_from_days((millis / 86_400_000) as i64);
        let attach_audio = has_audio
            && self
                .speech_caps
                .as_ref()
                .is_some_and(|caps| caps.tier == "paid" && caps.uploaded_audio_supported);
        let request = SpeechAssessRequest {
            reference_text: reference,
            accent_target: String::from("en-US"),
            sentence_id: String::from("custom"),
            difficulty: self.pron_difficulty.clone(),
            spoken_text: (!spoken.is_empty()).then_some(spoken),
            audio_base64: attach_audio.then(|| base64_encode(&self.pron_wav)),
            duration_ms: None,
            client_attempt_id: Some(format!("pron_{millis}")),
            local_date: Some(format!("{year:04}-{month:02}-{day:02}")),
        };
        self.spawn_speech_assess(request);
    }

    // ==================== Report ====================

    fn draw_assessment_report(&mut self, ui: &mut egui::Ui) {
        let Some(assessment) = self.pron_assessment.clone() else {
            return;
        };
        ui.add_space(8.0);
        egui::Frame::default()
            .fill(egui::Color32::WHITE)
            .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xE5, 0xE7, 0xEB)))
            .inner_margin(egui::Margin::symmetric(14, 10))
            .corner_radius(8.0)
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.label(egui::RichText::new("总分").weak());
                    ui.label(
                        egui::RichText::new(format!("{:.0}", assessment.overall_score))
                            .strong()
                            .size(28.0)
                            .color(score_color(assessment.overall_score)),
                    );
                    ui.label(
                        egui::RichText::new(format!(
                            "{} · 识别词 {}/{}",
                            self.pron_provider_line,
                            assessment.matched_words,
                            assessment.total_words
                        ))
                        .weak(),
                    );
                });
                score_bar(ui, "准确度", assessment.accuracy_score);
                score_bar(ui, "流利度", assessment.fluency_score);
                score_bar(ui, "完整度", assessment.completeness_score);
                score_bar(ui, "韵律", assessment.prosody_score);
                ui.add_space(6.0);

                ui.label(
                    egui::RichText::new("逐词红绿灯（悬停看识别结果与得分）")
                        .weak()
                        .size(12.0),
                );
                ui.horizontal_wrapped(|ui| {
                    for word in &assessment.words {
                        let (label, color) = word_chip(word);
                        let chip = ui.add(
                            egui::Button::new(
                                egui::RichText::new(truncate_label(&label, 30)).color(color),
                            )
                            .small(),
                        );
                        chip.on_hover_text(format!(
                            "{} → {} · {:.0} 分 · {}",
                            word.word,
                            word.spoken,
                            word.accuracy_score,
                            word_error_label(&word.error_type)
                        ));
                    }
                });

                if !assessment.weak_phonemes.is_empty() {
                    ui.add_space(4.0);
                    ui.label(
                        egui::RichText::new(format!(
                            "弱音素：{}",
                            assessment.weak_phonemes.join("  ")
                        ))
                        .color(egui::Color32::from_rgb(0xB4, 0x53, 0x09))
                        .strong(),
                    );
                }
                if let Some(tip) = assessment.coaching_tip.clone().filter(|tip| !tip.is_empty())
                {
                    ui.label(
                        egui::RichText::new(tip)
                            .color(egui::Color32::from_rgb(0x06, 0x5F, 0x46)),
                    );
                }
            });
    }
}

/// egui ProgressBar row for one subscore (0-100).
fn score_bar(ui: &mut egui::Ui, label: &str, score: f64) {
    ui.horizontal(|ui| {
        ui.label(egui::RichText::new(label).weak());
        let fraction = ((score / 100.0).clamp(0.0, 1.0)) as f32;
        ui.add(
            egui::ProgressBar::new(fraction)
                .text(format!("{score:.0}"))
                .desired_width(220.0),
        );
    });
}

/// Word traffic light: label + color (None → green, Omission → amber, else red).
fn word_chip(word: &WordEvaluation) -> (String, egui::Color32) {
    let label = if word.error_type == "Omission" {
        format!("{}（漏）", word.word)
    } else {
        word.word.clone()
    };
    let color = match word.error_type.as_str() {
        "None" => egui::Color32::from_rgb(0x05, 0x96, 0x69),
        "Omission" => egui::Color32::from_rgb(0xB4, 0x53, 0x09),
        _ => egui::Color32::from_rgb(0xB9, 0x1C, 0x1C),
    };
    (label, color)
}

/// User-facing word error label.
fn word_error_label(error_type: &str) -> String {
    match error_type {
        "None" => String::from("发音正确"),
        "Omission" => String::from("漏读"),
        "Mispronunciation" => String::from("发音不准"),
        other => other.to_owned(),
    }
}

/// Five-step score → color (parity with the WPF ScoreBrush).
fn score_color(score: f64) -> egui::Color32 {
    match score {
        s if s >= 85.0 => egui::Color32::from_rgb(0x05, 0x96, 0x69),
        s if s >= 70.0 => egui::Color32::from_rgb(0x43, 0x38, 0xCA),
        s if s >= 50.0 => egui::Color32::from_rgb(0xB4, 0x53, 0x09),
        _ => egui::Color32::from_rgb(0xB9, 0x1C, 0x1C),
    }
}

/// Minimal standard base64 encoder (zero extra dependencies; feeds
/// audioBase64 uploads).
fn base64_encode(data: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(data.len().div_ceil(3) * 4);
    for chunk in data.chunks(3) {
        let byte0 = u32::from(chunk[0]);
        let byte1 = chunk.first().and_then(|_| chunk.get(1)).map_or(0, |v| u32::from(*v));
        let byte2 = chunk.get(2).map_or(0, |v| u32::from(*v));
        let packed = (byte0 << 16) | (byte1 << 8) | byte2;
        out.push(TABLE[(packed >> 18) as usize & 63] as char);
        out.push(TABLE[(packed >> 12) as usize & 63] as char);
        if chunk.len() > 1 {
            out.push(TABLE[(packed >> 6) as usize & 63] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[packed as usize & 63] as char);
        } else {
            out.push('=');
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base64_matches_standard_vectors() {
        assert_eq!(base64_encode(b""), "");
        assert_eq!(base64_encode(b"f"), "Zg==");
        assert_eq!(base64_encode(b"fo"), "Zm8=");
        assert_eq!(base64_encode(b"foo"), "Zm9v");
        assert_eq!(base64_encode(b"foobar"), "Zm9vYmFy");
    }

    #[test]
    fn score_color_buckets_match_wpf() {
        assert_eq!(score_color(90.0), egui::Color32::from_rgb(0x05, 0x96, 0x69));
        assert_eq!(score_color(75.0), egui::Color32::from_rgb(0x43, 0x38, 0xCA));
        assert_eq!(score_color(55.0), egui::Color32::from_rgb(0xB4, 0x53, 0x09));
        assert_eq!(score_color(20.0), egui::Color32::from_rgb(0xB9, 0x1C, 0x1C));
    }
}
