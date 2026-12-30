//! Lesson library view: difficulty filter + selectable lesson list.

use eframe::egui;

use crate::PulseApp;

const DIFFICULTY_OPTIONS: [&str; 5] = ["全部", "A2", "B1", "B2", "C1"];

impl PulseApp {
    pub fn draw_library(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("课程库");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = crate::View::Home;
                    return;
                }
                let label = format!("{} 课", self.lessons.len());
                ui.label(egui::RichText::new(label).weak());
            });
        });
        ui.add_space(8.0);

        ui.horizontal(|ui| {
            let previous = self.difficulty_filter.clone();
            egui::ComboBox::from_label("难度筛选")
                .selected_text(self.difficulty_filter.clone())
                .show_ui(ui, |ui| {
                    for option in DIFFICULTY_OPTIONS {
                        ui.selectable_value(
                            &mut self.difficulty_filter,
                            option.to_owned(),
                            option,
                        );
                    }
                });
            if self.difficulty_filter != previous {
                self.refresh_filter();
            }
            if ui
                .add_enabled(
                    self.list_selected.is_some(),
                    egui::Button::new("开始听写"),
                )
                .clicked()
                && let Some(index) = self.list_selected
            {
                let lessons = self.filtered.clone();
                self.open_lesson(lessons, index);
            }
        });
        ui.add_space(6.0);

        let rows: Vec<String> = self
            .filtered
            .iter()
            .map(|lesson| {
                format!("【{}】{} — {}", lesson.difficulty, lesson.category, lesson.text)
            })
            .collect();
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if rows.is_empty() && self.lessons.is_empty() {
                    ui.label("（正在加载课程…）");
                } else if rows.is_empty() {
                    ui.label("（没有符合条件的课程）");
                }
                for (index, row) in rows.iter().enumerate() {
                    let selected = self.list_selected == Some(index);
                    if ui.selectable_label(selected, row).clicked() {
                        self.list_selected = if selected { None } else { Some(index) };
                    }
                }
            });

        if !self.library_status.is_empty() {
            ui.add_space(8.0);
            ui.label(egui::RichText::new(&self.library_status).weak());
        }
    }
}
