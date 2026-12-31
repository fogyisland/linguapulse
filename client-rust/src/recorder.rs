//! Microphone capture for the pronunciation studio (Phase 2c). Direct cpal
//! dependency — rodio already pulls cpal into the tree, so no new native
//! code. Captures the default input device at its native rate, resamples to
//! 16 kHz mono and hands out complete RIFF/WAV bytes for
//! POST /api/assess/speech (server caps: 30 s / 1.4 MB, Azure REST limit).

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};

/// Server-side duration cap for pronunciation audio (seconds).
pub const MAX_RECORDING_SECONDS: u64 = 30;
/// Azure Speech expects 16 kHz mono 16-bit PCM.
pub const TARGET_SAMPLE_RATE: u32 = 16000;
/// 16 kHz × 1 ch × 2 B (for size sanity checks before upload).
pub const WAV_BYTES_PER_SECOND: usize = 32_000;

/// Live microphone capture. Create with `SpeechRecorder::start()`, read
/// `elapsed_ms()` from the UI loop, finish with `stop()` to get the WAV file.
pub struct SpeechRecorder {
    stream: Option<cpal::Stream>,
    samples: Arc<Mutex<Vec<f32>>>,
    sample_rate: u32,
    failed: Arc<AtomicBool>,
    failure_message: Arc<Mutex<String>>,
    started_at: Instant,
}

impl SpeechRecorder {
    /// Opens the default microphone and starts streaming. Errors carry a
    /// user-facing description (device missing / unsupported format).
    pub fn start() -> Result<Self, String> {
        let host = cpal::default_host();
        let device = host
            .default_input_device()
            .ok_or_else(|| String::from("未找到可用的录音设备（麦克风）"))?;
        let config = device
            .default_input_config()
            .map_err(|error| format!("读取麦克风默认配置失败：{error}"))?;
        let sample_rate = config.sample_rate();
        let sample_format = config.sample_format();

        let samples = Arc::new(Mutex::new(Vec::<f32>::new()));
        let failed = Arc::new(AtomicBool::new(false));
        let failure_message = Arc::new(Mutex::new(String::new()));

        // Callback state (failures are surfaced through stop(), never silent).
        let push_samples = Arc::clone(&samples);
        let push_failed = Arc::clone(&failed);
        let push_message = Arc::clone(&failure_message);
        let data_handler = move |data: &[f32], _: &cpal::InputCallbackInfo| {
            if let Ok(mut buffer) = push_samples.lock() {
                buffer.extend_from_slice(data);
            } else {
                push_failed.store(true, Ordering::Relaxed);
                if let Ok(mut message) = push_message.lock() {
                    *message = String::from("录音缓冲互斥锁失效，录音中断");
                }
            }
        };
        let err_failed = Arc::clone(&failed);
        let err_message = Arc::clone(&failure_message);
        let error_handler = move |error: cpal::Error| {
            err_failed.store(true, Ordering::Relaxed);
            if let Ok(mut message) = err_message.lock() {
                *message = format!("录音设备错误：{error}");
            }
        };

        let stream_config: cpal::StreamConfig = config.into();
        let build_result = match sample_format {
            cpal::SampleFormat::F32 => {
                device.build_input_stream(stream_config, data_handler, error_handler, None)
            }
            cpal::SampleFormat::I16 => {
                let push_samples = Arc::clone(&samples);
                let convert_handler = move |data: &[i16], _: &cpal::InputCallbackInfo| {
                    if let Ok(mut buffer) = push_samples.lock() {
                        buffer.extend(data.iter().map(|sample| f32::from(*sample) / 32_768.0));
                    }
                };
                device.build_input_stream(stream_config, convert_handler, error_handler, None)
            }
            other => {
                return Err(format!("不支持的麦克风采样格式：{other:?}（需要 f32/i16）"));
            }
        };
        let stream = build_result.map_err(|error| format!("打开录音流失败：{error}"))?;
        stream.play().map_err(|error| format!("启动录音失败：{error}"))?;

        Ok(Self {
            stream: Some(stream),
            samples,
            sample_rate,
            failed,
            failure_message,
            started_at: Instant::now(),
        })
    }

    pub fn is_recording(&self) -> bool {
        self.stream.is_some()
    }

    /// Milliseconds elapsed since start (UI timer + 30 s auto-stop).
    pub fn elapsed_ms(&self) -> u64 {
        self.started_at.elapsed().as_millis() as u64
    }

    /// Backend failure flag: true when the capture callback broke down.
    pub fn has_failed(&self) -> Option<String> {
        if self.failed.load(Ordering::Relaxed) {
            let message = self
                .failure_message
                .lock()
                .map(|message| message.clone())
                .unwrap_or_else(|_| String::from("录音设备错误"));
            Some(message)
        } else {
            None
        }
    }

    /// Stops capture, resamples to 16 kHz mono and returns RIFF/WAV bytes.
    /// Consumes the recorder (the stream must drop to end the callbacks).
    pub fn stop(mut self) -> Result<Vec<u8>, String> {
        drop(self.stream.take()); // ends the callbacks before reading samples
        if let Some(message) = self.final_failure() {
            return Err(message);
        }
        let raw = self
            .samples
            .lock()
            .map(|mut buffer| std::mem::take(&mut *buffer))
            .map_err(|_| String::from("录音缓冲互斥锁失效，无法读取录音数据"))?;
        if raw.is_empty() {
            return Err(String::from("录音缓冲为空：麦克风未采集到数据，请检查设备与隐私权限"));
        }
        let resampled = resample_to_16k(&raw, self.sample_rate);
        let pcm: Vec<i16> = resampled
            .iter()
            .map(|sample| (sample.clamp(-1.0, 1.0) * 32_767.0) as i16)
            .collect();
        if pcm.is_empty() {
            return Err(String::from("录音数据为空，无法生成 WAV"));
        }
        Ok(build_wav_file(&pcm))
    }

    fn final_failure(&self) -> Option<String> {
        if self.failed.load(Ordering::Relaxed) {
            return Some(
                self.failure_message
                    .lock()
                    .map(|message| message.clone())
                    .unwrap_or_else(|_| String::from("录音设备错误")),
            );
        }
        None
    }
}

impl Drop for SpeechRecorder {
    fn drop(&mut self) {
        // Dropping the stream stops capture even on early error paths.
        self.stream.take();
    }
}

/// Linear-interpolation resample to the 16 kHz Azure target (mono f32).
fn resample_to_16k(samples: &[f32], from_rate: u32) -> Vec<f32> {
    if from_rate == TARGET_SAMPLE_RATE || samples.len() < 2 {
        return samples.to_vec();
    }
    let ratio = f64::from(from_rate) / f64::from(TARGET_SAMPLE_RATE);
    let output_length = ((samples.len() as f64) / ratio) as usize;
    let mut output = Vec::with_capacity(output_length);
    for index in 0..output_length {
        let source_position = index as f64 * ratio;
        let lower = source_position as usize;
        let upper = (lower + 1).min(samples.len() - 1);
        let frac = (source_position - lower as f64) as f32;
        output.push(samples[lower] * (1.0 - frac) + samples[upper] * frac);
    }
    output
}

/// Builds the 44-byte RIFF/WAVE header expected by Azure Speech (16 kHz mono
/// 16-bit PCM — Flutter WavEncoder parity).
pub fn build_wav_file(pcm_data: &[i16]) -> Vec<u8> {
    let mut pcm_bytes = Vec::with_capacity(pcm_data.len() * 2);
    for sample in pcm_data {
        let value = *sample as u16;
        pcm_bytes.extend_from_slice(&value.to_le_bytes());
    }
    let data_byte_length = pcm_bytes.len();
    let mut wav = Vec::with_capacity(44 + data_byte_length);
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&((36 + data_byte_length) as u32).to_le_bytes());
    wav.extend_from_slice(b"WAVE");
    wav.extend_from_slice(b"fmt ");
    wav.extend_from_slice(&16_u32.to_le_bytes()); // PCM chunk size
    wav.extend_from_slice(&1_u16.to_le_bytes()); // AudioFormat = PCM
    wav.extend_from_slice(&1_u16.to_le_bytes()); // Channels
    wav.extend_from_slice(&TARGET_SAMPLE_RATE.to_le_bytes());
    wav.extend_from_slice(&(TARGET_SAMPLE_RATE * 2).to_le_bytes()); // ByteRate
    wav.extend_from_slice(&2_u16.to_le_bytes()); // BlockAlign
    wav.extend_from_slice(&16_u16.to_le_bytes()); // BitsPerSample
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&(data_byte_length as u32).to_le_bytes());
    wav.extend_from_slice(&pcm_bytes);
    wav
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wav_header_is_azure_shaped() {
        let wav = build_wav_file(&[0, 1000, -1000]);
        assert_eq!(wav.len(), 44 + 6);
        assert_eq!(&wav[0..4], b"RIFF");
        assert_eq!(&wav[8..12], b"WAVE");
        assert_eq!(&wav[36..40], b"data");
        assert_eq!(u32::from_le_bytes(wav[40..44].try_into().unwrap()), 6);
    }

    #[test]
    fn resample_48k_downsamples_correctly() {
        // 48 samples at 48 kHz → 16 samples at 16 kHz.
        let samples: Vec<f32> = (0..48).map(|index| index as f32 / 48.0).collect();
        let resampled = resample_to_16k(&samples, 48_000);
        assert_eq!(resampled.len(), 16);
        assert!((resampled[0] - 0.0).abs() < 0.02);
    }

    #[test]
    fn resample_same_rate_is_identity() {
        let samples = vec![0.25_f32, -0.5];
        assert_eq!(resample_to_16k(&samples, 16_000), samples);
    }
}
