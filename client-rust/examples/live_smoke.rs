//! Live smoke for the Rust client stack against a local server.
//!
//! Start the E2E server first (D:\Temp\opencode\voice_e2e\seed_and_start.mjs,
//! port 8792), then run: `cargo run --example live_smoke`
//!
//! Covers: URL normalization → login → lesson list → Edge-TTS MP3 synthesis
//! → dictation diff → Phase 2 level/daily/sprint/wordbook/sync → Phase 2b
//! scene catalog/detail/progress replay + history home cards → Phase 2c
//! speech capabilities + local pronunciation assessment + level re-derive →
//! Phase 2d story catalog/detail/filters (public, guest client) → Phase 3
//! voice catalog / about / donation + throwaway-account register → voice
//! round-trip → password rotation.
//! Exit code 0 = all critical steps green.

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

    // ==================== Phase 2b: scene trainer ====================

    let scenes = match authed.scenes() {
        Ok(body) => {
            check(
                &mut failures,
                "Scenes catalog",
                body.scenes.len() >= 20 && body.total == body.scenes.len(),
                &format!(
                    "total={} first={} [{}]",
                    body.total, body.scenes[0].id, body.scenes[0].level
                ),
            );
            body
        }
        Err(error) => {
            check(&mut failures, "Scenes catalog", false, &error.message);
            return finish(failures);
        }
    };
    check(
        &mut failures,
        "Scene summary shape",
        !scenes.scenes[0].id.is_empty()
            && !scenes.scenes[0].level.is_empty()
            && scenes.scenes[0].turn_count >= 3
            && scenes.scenes[0].minutes > 0,
        &format!(
            "{} turns={} minutes={}",
            scenes.scenes[0].id, scenes.scenes[0].turn_count, scenes.scenes[0].minutes
        ),
    );

    let probe_id = scenes.scenes[0].id.clone();
    match authed.scene_detail(&probe_id) {
        Ok(detail) => {
            let turn0 = &detail.turns[0];
            check(
                &mut failures,
                "Scene detail shape",
                detail.id == probe_id
                    && detail.turns.len() == scenes.scenes[0].turn_count
                    && !turn0.system.en.is_empty()
                    && turn0.choices.len() == 3,
                &format!("{} turns={} npc=\"{}\"", detail.id, detail.turns.len(), turn0.system.en),
            );
            check(
                &mut failures,
                "Scene choices carry quality+feedback",
                turn0.choices[0].quality == "best"
                    && turn0.choices.iter().all(|choice| !choice.en.is_empty() && !choice.zh.is_empty()),
                &format!(
                    "qualities={}",
                    turn0
                        .choices
                        .iter()
                        .map(|choice| choice.quality.as_str())
                        .collect::<Vec<_>>()
                        .join(",")
                ),
            );
        }
        Err(error) => {
            check(&mut failures, "Scene detail shape", false, &error.message);
            return finish(failures);
        }
    }

    // Scene progress replay on a dedicated probe scene (the catalog's last
    // entry — no other smoke touches it), uploading its first unpracticed
    // turn. Rerun-safe: each run advances turnsDone by exactly one until the
    // scene completes, then the completed flag is asserted instead.
    let probe_id = scenes.scenes[scenes.scenes.len() - 1].id.clone();
    let probe_detail = match authed.scene_detail(&probe_id) {
        Ok(detail) => detail,
        Err(error) => {
            check(&mut failures, "Probe scene detail", false, &error.message);
            return finish(failures);
        }
    };
    let turns_before = authed
        .scene_progress()
        .ok()
        .and_then(|body| body.progress.get(&probe_id).map(|entry| entry.turns_done))
        .unwrap_or(0);
    let turn_index = turns_before.min(probe_detail.turns.len() - 1);
    let best_line = probe_detail.turns[turn_index].choices[0].en.clone();
    let scene_result = diff::compare(&best_line, &best_line);
    let scene_attempt = api::AttemptRecord::dictation(
        &format!("scene:{probe_id}:{turn_index}"),
        &probe_detail.level,
        scene_result.accuracy_percent,
        &best_line,
        &best_line,
    );
    match authed.sync_upload(std::slice::from_ref(&scene_attempt)) {
        Ok(upload) => {
            check(
                &mut failures,
                "Scene attempt accepted",
                upload.accepted == 1,
                &format!("accepted={}", upload.accepted),
            );
            match authed.scene_progress() {
                Ok(body) => {
                    let entry = body.progress.get(&probe_id);
                    let expected_done =
                        (turns_before + 1).min(probe_detail.turns.len());
                    check(
                        &mut failures,
                        "Scene progress replays attempts",
                        entry.is_some_and(|entry| {
                            entry.turns_done == expected_done
                                && entry.turn_count == probe_detail.turns.len()
                                && entry.completed == (expected_done == probe_detail.turns.len())
                        }),
                        &format!(
                            "turnsDone={}/{} completed={} avg={:.0} (before={turns_before})",
                            entry.map(|entry| entry.turns_done).unwrap_or(0),
                            entry.map(|entry| entry.turn_count).unwrap_or(0),
                            entry.map(|entry| entry.completed).unwrap_or(false),
                            entry.map(|entry| entry.avg_score).unwrap_or(0.0),
                        ),
                    );
                }
                Err(error) => check(&mut failures, "Scene progress replays attempts", false, &error.message),
            }
        }
        Err(error) => check(&mut failures, "Scene attempt accepted", false, &error.message),
    }

    // ==================== Phase 2b: home cards (history) ====================

    match authed.history() {
        Ok(history) => {
            let newest = history.attempts.first();
            check(
                &mut failures,
                "History attempts newest-first",
                newest.is_some_and(|attempt| !attempt.sentence_id.is_empty()),
                &format!(
                    "attempts={} first={} [{:.0}]",
                    history.attempts.len(),
                    newest.map(|attempt| attempt.sentence_id.as_str()).unwrap_or("?"),
                    newest.map(|attempt| attempt.overall_score).unwrap_or(0.0),
                ),
            );
            check(
                &mut failures,
                "History progress quests derived",
                history.progress.daily_quests.len() == 3
                    && history
                        .progress
                        .daily_quests
                        .iter()
                        .all(|quest| !quest.id.is_empty() && quest.target_count >= 1),
                &format!(
                    "quests={} streak={} xp={} today={}/{}",
                    history.progress.daily_quests.len(),
                    history.progress.streak_days,
                    history.progress.total_xp,
                    history.progress.today_xp,
                    history.progress.daily_goal_xp,
                ),
            );
            let today_key = {
                let (year, month, day) =
                    api::civil_from_days((now_millis() / 86_400_000) as i64);
                format!("{year:04}-{month:02}-{day:02}")
            };
            check(
                &mut failures,
                "History heatmap keys include today",
                history.progress.activity_by_date.get(&today_key).copied().unwrap_or(0) > 0,
                &format!(
                    "today={today_key} xp={}",
                    history.progress.activity_by_date.get(&today_key).copied().unwrap_or(0)
                ),
            );
            check(
                &mut failures,
                "History timeline has reference text",
                newest.is_some_and(|attempt| !attempt.reference_text.is_empty()),
                &format!("\"{}\"", newest.map(|attempt| attempt.reference_text.as_str()).unwrap_or("?")),
            );
        }
        Err(error) => check(&mut failures, "History bundle", false, &error.message),
    }

    // ==================== Phase 2c: pronunciation assessment ====================

    match authed.speech_capabilities() {
        Ok(caps) => {
            check(
                &mut failures,
                "Speech capabilities shape",
                caps.local_available
                    && caps.limits.max_audio_bytes > 0
                    && caps.limits.max_duration_ms >= 1000
                    && caps.limits.max_reference_chars > 0,
                &format!(
                    "plan={} tier={} cloud={} upload={} maxAudio={}B",
                    caps.plan, caps.tier, caps.cloud_available, caps.uploaded_audio_supported,
                    caps.limits.max_audio_bytes,
                ),
            );
        }
        Err(error) => check(&mut failures, "Speech capabilities shape", false, &error.message),
    }

    // Local-scoring path: free plans must score from the typed transcript.
    // Rerun-safe: clientAttemptId is unique per run; the server records the
    // pronunciation attempt itself and re-derives the CEFR level.
    let reference = String::from("Hello world, this is a pronunciation smoke test");
    let spoken = String::from("hello world this is a pronunciation smoke test");
    let before_attempts = authed
        .level()
        .ok()
        .map(|level| level.level.total_attempts)
        .unwrap_or(0);
    match authed.assess_speech(&api::SpeechAssessRequest::transcribe(&reference, &spoken, "B1")) {
        Ok(response) => {
            let assessment = &response.assessment;
            check(
                &mut failures,
                "Speech assessment local scores",
                assessment.overall_score > 0.0
                    && assessment.accuracy_score > 0.0
                    && assessment.total_words == 8
                    && response.provider == "local",
                &format!(
                    "overall={:.0} accuracy={:.0} words={}/{} provider={} tier={} fallback={} ({})",
                    assessment.overall_score,
                    assessment.accuracy_score,
                    assessment.matched_words,
                    assessment.total_words,
                    response.provider,
                    response.tier,
                    response.fallback,
                    response.fallback_reason,
                ),
            );
            check(
                &mut failures,
                "Speech assessment word traffic lights",
                assessment.words.len() == 8
                    && assessment.words.iter().all(|word| !word.word.is_empty()),
                &format!(
                    "weakPhonemes={} first=\"{}\" [{}]",
                    assessment.weak_phonemes.len(),
                    assessment.words.first().map(|word| word.word.as_str()).unwrap_or("?"),
                    assessment.words.first().map(|word| word.error_type.as_str()).unwrap_or("?"),
                ),
            );
            check(
                &mut failures,
                "Speech assessment re-derives level",
                response
                    .level
                    .as_ref()
                    .is_some_and(|level| level.total_attempts == before_attempts + 1),
                &format!(
                    "attempts {} → {} cefr={}",
                    before_attempts,
                    response.level.as_ref().map(|level| level.total_attempts).unwrap_or(0),
                    response.level.as_ref().map(|level| level.cefr_level.clone()).unwrap_or_default(),
                ),
            );
            match authed.history() {
                Ok(history) => {
                    check(
                        &mut failures,
                        "Pronunciation attempt lands in history",
                        history
                            .attempts
                            .first()
                            .is_some_and(|attempt| attempt.mode == "pronunciation" && attempt.sentence_id == "custom"),
                        &format!(
                            "first={} [{}]",
                            history.attempts.first().map(|attempt| attempt.mode.as_str()).unwrap_or("?"),
                            history.attempts.first().map(|attempt| attempt.sentence_id.as_str()).unwrap_or("?"),
                        ),
                    );
                }
                Err(error) => check(&mut failures, "Pronunciation attempt lands in history", false, &error.message),
            }
        }
        Err(error) => {
            check(&mut failures, "Speech assessment local scores", false, &error.message);
        }
    }

    // ---- Phase 2d: graded picture books (public catalog + reader) ----
    match guest.stories("", "", "", 60, 0) {
        Ok(catalog) => {
            check(
                &mut failures,
                "Story catalog loads with facets",
                catalog.total > 0 && !catalog.items.is_empty(),
                &format!(
                    "total={} items={} topics={}",
                    catalog.total,
                    catalog.items.len(),
                    catalog.topics.len()
                ),
            );
            check(
                &mut failures,
                "Story list payload stays lean",
                catalog
                    .items
                    .iter()
                    .all(|story| story.sentence_count > 0 && story.reading_minutes >= 1),
                &format!(
                    "first=\"{}\" pages={} minutes={}",
                    catalog.items.first().map(|story| story.title.as_str()).unwrap_or("?"),
                    catalog.items.first().map(|story| story.sentence_count).unwrap_or(0),
                    catalog.items.first().map(|story| story.reading_minutes).unwrap_or(0),
                ),
            );
            match catalog.items.first() {
                Some(first) => {
                    let level = first.level.clone();
                    let story_id = first.id.clone();
                    match guest.stories(&level, "", "", 60, 0) {
                        Ok(filtered) => check(
                            &mut failures,
                            "Story level filter narrows the shelf",
                            !filtered.items.is_empty()
                                && filtered.items.iter().all(|story| story.level == level),
                            &format!("level={level} hits={}", filtered.items.len()),
                        ),
                        Err(error) => check(
                            &mut failures,
                            "Story level filter narrows the shelf",
                            false,
                            &error.message,
                        ),
                    }
                    match guest.story_detail(&story_id) {
                        Ok(story) => check(
                            &mut failures,
                            "Story reader payload carries pages",
                            story.sentences.len() == first.sentence_count as usize
                                && story
                                    .sentences
                                    .iter()
                                    .all(|page| !page.text.is_empty()),
                            &format!(
                                "\"{}\" pages={} words={} minutes={}",
                                story.title,
                                story.sentences.len(),
                                story.word_count,
                                story.reading_minutes,
                            ),
                        ),
                        Err(error) => check(
                            &mut failures,
                            "Story reader payload carries pages",
                            false,
                            &error.message,
                        ),
                    }
                }
                None => {
                    check(&mut failures, "Story level filter narrows the shelf", false, "no items");
                    check(&mut failures, "Story reader payload carries pages", false, "no items");
                }
            }
            check(
                &mut failures,
                "Story id traversal is rejected",
                guest.story_detail("a/b").is_err() && guest.story_detail("bad id").is_err(),
                "path separators and whitespace refused client-side",
            );
        }
        Err(error) => {
            check(&mut failures, "Story catalog loads with facets", false, &error.message);
            check(&mut failures, "Story list payload stays lean", false, "-");
            check(&mut failures, "Story level filter narrows the shelf", false, "-");
            check(&mut failures, "Story reader payload carries pages", false, "-");
            check(&mut failures, "Story id traversal is rejected", false, "-");
        }
    }

    // ---- Phase 3: settings & about (public payloads + throwaway account) ----
    match guest.about() {
        Ok(about) => check(
            &mut failures,
            "About payload carries project identity",
            about.project.as_ref().is_some_and(|project| !project.name.is_empty()),
            &format!(
                "name={}",
                about
                    .project
                    .as_ref()
                    .map(|project| project.name.as_str())
                    .unwrap_or("?")
            ),
        ),
        Err(error) => check(
            &mut failures,
            "About payload carries project identity",
            false,
            &error.message,
        ),
    }
    match guest.donation_summary() {
        Ok(summary) => check(
            &mut failures,
            "Donation summary shape",
            summary.goal_cents >= 0 && summary.raised_cents >= 0,
            &format!(
                "enabled={} raised={} supporters={}",
                summary.enabled, summary.raised_cents, summary.supporters
            ),
        ),
        Err(error) => check(&mut failures, "Donation summary shape", false, &error.message),
    }

    let fresh_username = format!("e2ep3{}", now_millis());
    match guest.register(&fresh_username, "E2ePass123!", "Phase3 E2E") {
        Ok(login) => {
            check(
                &mut failures,
                "Register returns a usable session",
                !login.token.is_empty()
                    && login.user.as_ref().is_some_and(|user| user.username == fresh_username),
                &format!(
                    "user={}",
                    login
                        .user
                        .as_ref()
                        .map(|user| user.username.as_str())
                        .unwrap_or("?")
                ),
            );
            let mut fresh = ApiClient::new();
            fresh.configure(&server, Some(login.token.clone()));
            match fresh.voice_catalog() {
                Ok(body) => check(
                    &mut failures,
                    "Voice catalog fetches after sign-in",
                    body.catalog.as_ref().is_none_or(|catalog| !catalog.voices.is_empty()),
                    &format!(
                        "voices={}",
                        body.catalog.as_ref().map(|catalog| catalog.voices.len()).unwrap_or(0)
                    ),
                ),
                Err(error) => check(
                    &mut failures,
                    "Voice catalog fetches after sign-in",
                    false,
                    &error.message,
                ),
            }
            match fresh.update_preferred_voice("en-GB-SoniaNeural") {
                Ok(_) => match fresh.user_settings() {
                    Ok(settings) => check(
                        &mut failures,
                        "Preferred voice round-trips through profile",
                        settings.preferred_voice == "en-GB-SoniaNeural",
                        &settings.preferred_voice,
                    ),
                    Err(error) => check(
                        &mut failures,
                        "Preferred voice round-trips through profile",
                        false,
                        &error.message,
                    ),
                },
                Err(error) => check(
                    &mut failures,
                    "Preferred voice round-trips through profile",
                    false,
                    &error.message,
                ),
            }
            match fresh.change_password("E2ePass123!", "E2ePass456!") {
                Ok(response) => check(
                    &mut failures,
                    "Password change rotates the token",
                    response.ok && response.token.as_deref().is_some_and(|token| !token.is_empty()),
                    &response.message,
                ),
                Err(error) => check(
                    &mut failures,
                    "Password change rotates the token",
                    false,
                    &error.message,
                ),
            }
        }
        Err(error) => {
            check(&mut failures, "Register returns a usable session", false, &error.message);
            check(&mut failures, "Voice catalog fetches after sign-in", false, "-");
            check(&mut failures, "Preferred voice round-trips through profile", false, "-");
            check(&mut failures, "Password change rotates the token", false, "-");
        }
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
