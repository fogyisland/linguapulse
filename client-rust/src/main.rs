//! LinguaPulse Rust desktop client — Phase 0 skeleton.
//!
//! Later phases mount the login screen, lesson library and the dictation
//! studio (see docs/client_port_checklist.md for the full porting roadmap).

use eframe::egui;

/// Root application state. Phase 1 adds auth state and the API client here.
struct PulseApp {
    status: String,
}

impl PulseApp {
    fn new(_cc: &eframe::CreationContext<'_>) -> Self {
        Self {
            status: String::from(
                "Phase 0 骨架 — 登录与听写核心链路将在 Phase 1 挂载",
            ),
        }
    }
}

impl eframe::App for PulseApp {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        ui.heading("LinguaPulse · 流利英语");
        ui.add_space(8.0);
        ui.label(
            egui::RichText::new("Rust 桌面客户端 v0.1.0（平移路线 Phase 0）").weak(),
        );
        ui.separator();
        ui.label(&self.status);
    }
}

fn main() -> eframe::Result<()> {
    let native_options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([720.0, 480.0])
            .with_title("LinguaPulse · 流利英语"),
        ..Default::default()
    };
    eframe::run_native(
        "lingua-pulse",
        native_options,
        Box::new(|cc| Ok(Box::new(PulseApp::new(cc)))),
    )
}
