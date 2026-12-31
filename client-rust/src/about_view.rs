//! About (Phase 3) — project identity, author contact and donation goal,
//! rendered from the public /api/about + /api/donations/summary payloads
//! with a bundled offline fallback (same contract as the Flutter AboutScreen).

use eframe::egui;

use crate::PulseApp;

impl PulseApp {
    pub fn draw_about(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("关于项目");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = crate::View::Home;
                }
                if ui.button("刷新云端信息").clicked() {
                    self.spawn_about();
                }
            });
        });
        ui.add_space(8.0);

        let Some(about) = self.about_data.clone() else {
            ui.label(
                egui::RichText::new(if self.about_status.is_empty() {
                    "（尚未加载云端信息，点「刷新云端信息」重试）"
                } else {
                    &self.about_status
                })
                .weak(),
            );
            ui.label("LinguaPulse · 流利英语 —— 分级英语学习桌面客户端。");
            return;
        };

        // ---- Hero: project identity ----
        if let Some(project) = &about.project {
            let name = if project.name.is_empty() { "LinguaPulse · 流利英语" } else { &project.name };
            ui.label(egui::RichText::new(name).strong().size(20.0));
            if !project.tagline.is_empty() {
                ui.label(egui::RichText::new(&project.tagline).weak());
            }
            if !project.summary.is_empty() {
                ui.add_space(4.0);
                ui.label(egui::RichText::new(&project.summary));
            }
            let mut facts = Vec::new();
            if !project.version.is_empty() {
                facts.push(format!("版本 {}", project.version));
            }
            if !project.repository.is_empty() {
                facts.push(format!("仓库 {}", project.repository));
            }
            if !project.site_url.is_empty() {
                facts.push(format!("官网 {}", project.site_url));
            }
            if !facts.is_empty() {
                ui.add_space(4.0);
                ui.label(egui::RichText::new(facts.join(" · ")).weak().size(12.5));
            }
        }
        ui.add_space(10.0);

        // ---- Author ----
        if let Some(author) = &about.author {
            egui::Frame::default()
                .fill(egui::Color32::from_rgb(0xF5, 0xF5, 0xF7))
                .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xD2, 0xD2, 0xD7)))
                .corner_radius(14.0)
                .inner_margin(egui::Margin::same(14))
                .show(ui, |ui| {
                    ui.label(egui::RichText::new("作者").strong());
                    ui.add_space(4.0);
                    let display = author
                        .display_name
                        .clone()
                        .filter(|name| !name.trim().is_empty())
                        .unwrap_or_else(|| author.name.clone());
                    if !display.is_empty() {
                        ui.label(display);
                    }
                    if !author.organization.is_empty() {
                        ui.label(egui::RichText::new(&author.organization).weak());
                    }
                    if !author.email.is_empty() {
                        ui.label(egui::RichText::new(format!("联系：{}", author.email)).weak());
                    }
                });
            ui.add_space(10.0);
        }

        // ---- Donation ----
        if let Some(donation) = &about.donation {
            egui::Frame::default()
                .fill(egui::Color32::from_rgb(0xF5, 0xF5, 0xF7))
                .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(0xD2, 0xD2, 0xD7)))
                .corner_radius(14.0)
                .inner_margin(egui::Margin::same(14))
                .show(ui, |ui| {
                    ui.label(egui::RichText::new("支持项目").strong());
                    ui.add_space(4.0);
                    if !donation.enabled {
                        ui.label(egui::RichText::new("捐赠通道未开启。").weak());
                        return;
                    }
                    if !donation.note.is_empty() {
                        ui.label(&donation.note);
                    }
                    if !donation.wechat_id.is_empty() {
                        ui.label(egui::RichText::new(format!("微信赞赏：{}", donation.wechat_id)).weak());
                    }
                });
            ui.add_space(10.0);
        }

        // ---- Donation goal progress (best-effort) ----
        if let Some(summary) = &self.donation
            && summary.enabled
        {
            let goal = summary.goal_cents as f64 / 100.0;
            let raised = summary.raised_cents as f64 / 100.0;
            ui.label(format!(
                "捐赠目标 ¥{goal:.0} · 已筹 ¥{raised:.0} · {} 位支持者",
                summary.supporters,
            ));
            if !summary.goal_note.is_empty() {
                ui.label(egui::RichText::new(&summary.goal_note).weak().size(12.5));
            }
        }

        if !self.about_status.is_empty() {
            ui.label(egui::RichText::new(&self.about_status).weak());
        }
    }
}
