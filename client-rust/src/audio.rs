//! Audio playback engine (rodio 0.23). The device handle must outlive the
//! player, so both live inside this struct owned by the egui app.

use std::path::Path;

/// Blocking playback wrapper around one default-output device player.
pub struct AudioEngine {
    _handle: rodio::stream::MixerDeviceSink,
    player: rodio::Player,
}

impl AudioEngine {
    pub fn new() -> Result<Self, String> {
        let mut handle = rodio::stream::DeviceSinkBuilder::open_default_sink()
            .map_err(|error| format!("无法打开音频设备：{error}"))?;
        // Silence the "dropped" notice when the app exits normally.
        handle.log_on_drop(false);
        let player = rodio::Player::connect_new(handle.mixer());
        Ok(Self {
            _handle: handle,
            player,
        })
    }

    /// Stops any current playback and plays an audio file (MP3/WAV/...).
    pub fn play_file(&self, path: &Path) -> Result<(), String> {
        let file = std::fs::File::open(path)
            .map_err(|error| format!("音频文件打开失败：{error}"))?;
        let source = rodio::decoder::Decoder::try_from(file)
            .map_err(|error| format!("音频解码失败：{error}"))?;
        self.player.stop();
        self.player.append(source);
        Ok(())
    }

    pub fn stop(&self) {
        self.player.stop();
    }

    pub fn is_playing(&self) -> bool {
        !self.player.empty()
    }
}
