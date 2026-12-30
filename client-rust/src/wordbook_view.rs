//! Wordbook view: browse and master the cloud mistake wordbook
//! (GET/PUT /api/users/me/wordbook; mastery is an absorbing state).

use eframe::egui;

use crate::PulseApp;

impl PulseApp {
    pub fn draw_wordbook(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("生词本");
            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                if ui.button("返回主页").clicked() {
                    self.view = crate::View::Home;
                    return;
                }
                if ui.button("刷新云端").clicked() {
                    self.spawn_wordbook_load();
                }
                if ui
                    .add_enabled(
                        self.wordbook_selected.is_some(),
                        egui::Button::new("标记已掌握"),
                    )
                    .clicked()
                {
                    self.master_selected();
                }
            });
        });
        ui.add_space(8.0);

        let rows: Vec<(usize, String)> = self
            .wordbook
            .iter()
            .enumerate()
            .map(|(index, entry)| (index, wordbook_row_label(entry)))
            .collect();
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if rows.is_empty() {
                    ui.label("（生词本是空的：听写写错或漏写的词会自动进入这里）");
                }
                for (index, label) in rows {
                    let selected = self.wordbook_selected == Some(index);
                    if ui.selectable_label(selected, label).clicked() {
                        self.wordbook_selected = if selected { None } else { Some(index) };
                    }
                }
            });

        if !self.wordbook_status.is_empty() {
            ui.add_space(8.0);
            ui.label(egui::RichText::new(&self.wordbook_status).weak());
        }
    }

    /// Marks the selected entry mastered and PUTs the merged list.
    fn master_selected(&mut self) {
        let Some(index) = self.wordbook_selected else {
            return;
        };
        let Some(entry) = self.wordbook.get_mut(index) else {
            return;
        };
        if entry.mastered {
            return;
        }
        entry.mastered = true;
        entry.mastered_at = crate::iso_now();
        let snapshot = self.wordbook.clone();
        let server = self.api_server.clone();
        let token = self.api_token.clone();
        let tx = self.events_tx.clone();
        self.wordbook_status = String::from("正在标记…");
        std::thread::spawn(move || {
            let client = crate::build_client(&server, token.as_deref());
            let result = client.put_wordbook(&snapshot).map_err(|error| error.message);
            let _ = tx.send(crate::BackgroundEvent::WordbookMastered(result));
        });
    }
}

/// One wordbook row: word · 错 N 次 · 最近错于 … · ✓ 已掌握。
fn wordbook_row_label(entry: &lingua_pulse::api::WordbookEntry) -> String {
    let mut label = entry.word.clone();
    if entry.mistakes > 0 {
        label.push_str(&format!(" · 错 {} 次", entry.mistakes));
    }
    if let Ok(parsed) = chrono_like_parse(&entry.last_at) {
        label.push_str(&format!(" · 最近错于 {parsed}"));
    }
    if entry.mastered {
        label.push_str(" · ✓ 已掌握");
    }
    label
}

/// Extracts `yyyy-MM-dd` from an ISO timestamp without a date crate.
fn chrono_like_parse(iso: &str) -> Result<String, ()> {
    let bytes = iso.as_bytes();
    if bytes.len() >= 10
        && bytes[4] == b'-'
        && bytes[7] == b'-'
        && bytes[0..4].iter().all(u8::is_ascii_digit)
        && bytes[5..7].iter().all(u8::is_ascii_digit)
        && bytes[8..10].iter().all(u8::is_ascii_digit)
    {
        return Ok(iso[0..10].to_owned());
    }
    Err(())
}
