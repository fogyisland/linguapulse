//! Login view of the Rust desktop client (server URL + credentials).

use eframe::egui;

use crate::PulseApp;

impl PulseApp {
    pub fn draw_login(&mut self, ui: &mut egui::Ui) {
        ui.heading("登录 LinguaPulse");
        ui.label(
            egui::RichText::new("Rust 桌面客户端 v0.6.0 · Phase 2d 绘本阅读器").weak(),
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
}
