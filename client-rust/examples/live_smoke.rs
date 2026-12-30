//! Live smoke for the Rust Phase-1 client stack against a local server.
//!
//! Start the E2E server first (D:\Temp\opencode\voice_e2e\seed_and_start.mjs,
//! port 8792), then run: `cargo run --example live_smoke`
//!
//! Covers: URL normalization → login → lesson list → Edge-TTS MP3 synthesis
//! → dictation diff sanity. Exit code 0 = all critical steps green.

use lingua_pulse::api::{self, ApiClient};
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

    // ==================== Phase 2: home hub ====================

    // CEFR level assessment.
    match authed.level() {
        Ok(level) => check(
            &mut failures,
            "Level assessment shape",
            !level.level.cefr_level.is_empty(),
            &format!(
                "cefr={} attempts={}",
                level.level.cefr_level, level.level.total_attempts
            ),
        ),
        Err(error) => check(&mut failures, "Level assessment shape", false, &error.message),
    }

    // Server-curated daily practice pack.
    match authed.daily_practice(3) {
        Ok(daily) => check(
            &mut failures,
            "Daily practice pack",
            daily.items.len() == 3
                && daily
                    .items
                    .iter()
                    .all(|item| !item.sentence_id.is_empty() && !item.text.is_empty()),
            &format!("completed={}/3 first={}", daily.completed_count, daily.items[0].sentence_id),
        ),
        Err(error) => check(&mut failures, "Daily practice pack", false, &error.message),
    }

    // ==================== Phase 2: word sprint ====================

    // Word list page.
    let page = match authed.word_entries("all", "", 1, 40) {
        Ok(page) => {
            check(
                &mut failures,
                "Word list page",
                !page.items.is_empty() && page.items.len() <= 40 && page.total >= page.items.len(),
                &format!("total={} got={} first={}", page.total, page.items.len(), page.items[0].word),
            );
            page
        }
        Err(error) => {
            check(&mut failures, "Word list page", false, &error.message);
            return finish(failures);
        }
    };
    check(
        &mut failures,
        "Word entry shape",
        !page.items[0].word.is_empty() && !page.items[0].stage_label().is_empty(),
        &format!("{} · {}", page.items[0].word, page.items[0].stage_label()),
    );

    // Context bundle (may be empty but must parse).
    match authed.word_context(&page.items[0].word) {
        Ok(context) => check(
            &mut failures,
            "Word context parses",
            !context.sentences.is_empty(),
            &format!("sentences={}", context.sentences.len()),
        ),
        Err(error) => check(&mut failures, "Word context parses", false, &error.message),
    }

    // ==================== Phase 2: wordbook merge ====================

    let hour_ago = api::format_unix_millis(now_millis() - 3_600_000);
    let hours_ago = api::format_unix_millis(now_millis() - 7_200_000);
    let seed = vec![
        api::WordbookEntry {
            word: String::from("e2ewordsmoke1"),
            mistakes: 2,
            last_at: hour_ago.clone(),
            mastered: false,
            mastered_at: String::new(),
            due_date: String::new(),
        },
        api::WordbookEntry {
            word: String::from("e2ewordsmoke2"),
            mistakes: 1,
            last_at: hour_ago.clone(),
            mastered: false,
            mastered_at: String::new(),
            due_date: String::new(),
        },
    ];
    match authed.put_wordbook(&seed) {
        Ok(merged) => check(
            &mut failures,
            "Wordbook PUT seeds",
            merged.iter().any(|w| w.word == "e2ewordsmoke1")
                && merged.iter().any(|w| w.word == "e2ewordsmoke2"),
            &format!("count={}", merged.len()),
        ),
        Err(error) => check(&mut failures, "Wordbook PUT seeds", false, &error.message),
    }

    // Round 2: higher mistakes but OLDER lastAt on w1; mastery on w2.
    let merge = vec![
        api::WordbookEntry {
            word: String::from("e2ewordsmoke1"),
            mistakes: 5,
            last_at: hours_ago,
            mastered: false,
            mastered_at: String::new(),
            due_date: String::new(),
        },
        api::WordbookEntry {
            word: String::from("e2ewordsmoke2"),
            mistakes: 1,
            last_at: hour_ago.clone(),
            mastered: true,
            mastered_at: hour_ago.clone(),
            due_date: String::new(),
        },
    ];
    match authed.put_wordbook(&merge) {
        Ok(merged) => {
            let w1 = merged.iter().find(|w| w.word == "e2ewordsmoke1");
            let w2 = merged.iter().find(|w| w.word == "e2ewordsmoke2");
            check(
                &mut failures,
                "Wordbook merge mistakes=max",
                w1.is_some_and(|w| w.mistakes == 5),
                &format!("mistakes={}", w1.map(|w| w.mistakes).unwrap_or(-1)),
            );
            check(
                &mut failures,
                "Wordbook merge lastAt=newer",
                w1.is_some_and(|w| w.last_at == hour_ago),
                &format!("lastAt={}", w1.map(|w| w.last_at.as_str()).unwrap_or("?")),
            );
            check(
                &mut failures,
                "Wordbook merge mastered absorbing",
                w2.is_some_and(|w| w.mastered),
                "",
            );
            check(
                &mut failures,
                "Wordbook GET nested shape",
                authed
                    .wordbook()
                    .map(|list| list.iter().any(|w| w.word == "e2ewordsmoke1"))
                    .unwrap_or(false),
                "",
            );
        }
        Err(error) => check(&mut failures, "Wordbook merge", false, &error.message),
    }

    // ==================== Phase 2: attempt sync → level loop ====================

    let attempt = api::AttemptRecord::dictation(
        &first.id,
        &first.difficulty,
        result.accuracy_percent,
        &typed,
        &first.text,
    );
    match authed.sync_upload(std::slice::from_ref(&attempt)) {
        Ok(upload) => {
            check(
                &mut failures,
                "Sync upload accepted",
                upload.accepted == 1 && upload.total_attempts >= 1,
                &format!("accepted={} total={}", upload.accepted, upload.total_attempts),
            );
            match authed.level() {
                Ok(level) => check(
                    &mut failures,
                    "Level re-derives from attempts",
                    level.level.total_attempts >= 1,
                    &format!(
                        "cefr={} attempts={}",
                        level.level.cefr_level, level.level.total_attempts
                    ),
                ),
                Err(error) => {
                    check(&mut failures, "Level re-derives from attempts", false, &error.message);
                }
            }
        }
        Err(error) => check(&mut failures, "Sync upload → level loop", false, &error.message),
    }

    finish(failures)
}

/// Current Unix timestamp in milliseconds.
fn now_millis() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}
