//! Live smoke for the Rust Phase-1 client stack against a local server.
//!
//! Start the E2E server first (D:\Temp\opencode\voice_e2e\seed_and_start.mjs,
//! port 8792), then run: `cargo run --example live_smoke`
//!
//! Covers: URL normalization → login → lesson list → Edge-TTS MP3 synthesis
//! → dictation diff sanity. Exit code 0 = all critical steps green.

use lingua_pulse::api::ApiClient;
use lingua_pulse::diff;

fn check(failures: &mut usize, name: &str, ok: bool, detail: &str) {
    let mark = if ok { "PASS" } else { "FAIL" };
    println!("{mark} {name}  {detail}");
    if !ok {
        *failures += 1;
    }
}

fn finish(failures: usize) -> std::process::ExitCode {
    if failures == 0 {
        println!("SMOKE OK");
        std::process::ExitCode::SUCCESS
    } else {
        println!("SMOKE FAILED ({failures})");
        std::process::ExitCode::FAILURE
    }
}

fn main() -> std::process::ExitCode {
    let mut failures = 0usize;

    let server = ApiClient::normalize_server_url("http://127.0.0.1:8792 ")
        .expect("normalize should accept a valid URL");
    check(
        &mut failures,
        "NormalizeServerUrl trims and validates",
        server == "http://127.0.0.1:8792",
        &server,
    );
    check(
        &mut failures,
        "NormalizeServerUrl rejects junk",
        ApiClient::normalize_server_url("ftp://x").is_none(),
        "",
    );

    let mut guest = ApiClient::new();
    guest.configure(&server, None);
    let login = match guest.login("e2eadmin", "E2eAdmin123") {
        Ok(login) => {
            let username = login
                .user
                .as_ref()
                .map(|user| user.username.as_str())
                .unwrap_or("?");
            check(
                &mut failures,
                "Login returns token + user",
                !login.token.is_empty(),
                &format!("user={username}"),
            );
            login
        }
        Err(error) => {
            check(&mut failures, "Login", false, &error.message);
            return finish(failures);
        }
    };

    let client = ApiClient::new();
    let mut authed = client;
    authed.configure(&server, Some(login.token.clone()));

    let lessons = match authed.lessons() {
        Ok(lessons) => {
            check(
                &mut failures,
                "Lessons list non-empty",
                lessons.len() >= 10,
                &format!("{} lessons", lessons.len()),
            );
            lessons
        }
        Err(error) => {
            check(&mut failures, "Lessons", false, &error.message);
            return finish(failures);
        }
    };

    let first = &lessons[0];
    check(
        &mut failures,
        "Lesson shape has text/translation/difficulty",
        !first.text.is_empty() && !first.translation.is_empty() && !first.difficulty.is_empty(),
        &format!("{} [{}]", first.id, first.difficulty),
    );

    // MP3 only: the built-in Edge path rejects WAV/PCM (Microsoft endpoint).
    match authed.synthesize_speech(&first.text, "en-US-AriaNeural", 1.0) {
        Ok(audio) => {
            check(
                &mut failures,
                "TTS MP3 synthesis",
                audio.len() > 1000,
                &format!("{} bytes", audio.len()),
            );
            let header_ok = audio.len() > 10
                && ((audio[0] == b'I' && audio[1] == b'D' && audio[2] == b'3')
                    || (audio[0] == 0xFF && (audio[1] & 0xE0) == 0xE0));
            check(
                &mut failures,
                "TTS MP3 header",
                header_ok,
                &format!("first bytes: {:02X} {:02X}", audio[0], audio[1]),
            );
        }
        Err(error) => {
            check(&mut failures, "TTS MP3 synthesis (network-dependent)", false, &error.message);
        }
    }

    // Dictation diff sanity on the real lesson text: appending an extra word
    // must lower accuracy below 100 without cascading.
    let typed = format!("{} definitely", first.text);
    let result = diff::compare(&first.text, &typed);
    check(
        &mut failures,
        "Diff detects extra word on real lesson",
        result.accuracy_percent > 0.0
            && result.accuracy_percent < 100.0
            && result.extra_count() == 1,
        &format!(
            "accuracy={:.1}% extra={}",
            result.accuracy_percent,
            result.extra_count()
        ),
    );

    finish(failures)
}
