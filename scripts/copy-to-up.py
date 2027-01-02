#!/usr/bin/env python3
"""Quality gate + deployment package sync for the LinguaPulse cloud server.

Default flow (all gates must pass before anything under `Up/` is touched):
  1. `node --check` on server entry points and `web_ui/*.js`
  2. CSS brace balance check
  3. `test/smoke_webpage.mjs` and `test/check_nav_and_forms.mjs`
  4. `npm test` (unit + integration suites)
  5. MySQL suite via `MYSQL_TEST_URL` from `server/.env` (temp databases only)
  6. Mirror `server/` -> `Up/server/` (robocopy /MIR on Windows, portable
     mirror elsewhere), excluding `node_modules`, `.env`, `db.json`,
     `init-state.json` and sync-drive temp files
  7. Rebuild the flat `Up/server.rar` with WinRAR, run `rar t`, verify the
     flat top-level layout and SHA-256 of key files extracted from the archive
   8. Build the asset-free incremental release bundle
      `Up/release/linguapulse-server-<stamp>.zip` (the same tree without the
      526 MB asset pack) and verify its layout and key file hashes

Usage:
    python scripts/copy-to-up.py [--verbose]

Environment overrides:
    MYSQL_TEST_URL   skip reading MySQL credentials from `server/.env`
    RAR_EXE          explicit path to the `rar` executable
"""

from __future__ import annotations

import argparse
import hashlib
import logging
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Sequence
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SERVER_DIR = ROOT / "server"
UP_DIR = ROOT / "Up"
UP_SERVER_DIR = UP_DIR / "server"
RAR_PATH = UP_DIR / "server.rar"
RAR_TMP_PATH = UP_DIR / "server.new.rar"
RELEASE_DIR = UP_DIR / "release"
RELEASE_STAMP = os.environ.get("RELEASE_STAMP", time.strftime("%Y%m%d"))
RELEASE_ZIP = RELEASE_DIR / f"linguapulse-server-{RELEASE_STAMP}.zip"
TRANSIENT_SUFFIX = ".baiduyun.uploading.cfg"
DEFAULT_WINRAR = Path(r"C:\Program Files\WinRAR\rar.exe")

RAR_ITEMS = (
    ".env.example",
    "assets",
    "data",
    "docs",
    "package.json",
    "package-lock.json",
    "scripts",
    "seeds",
    "sql",
    "src",
    "test",
)
# Incremental release bundle: the same server tree WITHOUT the asset pack
# (526 MB of story illustrations / models that already live on the server).
RELEASE_ITEMS = tuple(item for item in RAR_ITEMS if item != "assets")
TOP_LEVEL_EXPECTED = frozenset(RAR_ITEMS)
FORBIDDEN_FILES = (".env", "db.json", "init-state.json", "server.rar")
# Machine-local runtime data that must never ship in the package: the TTS
# audio cache under data/tts-cache is keyed by voice+text and accumulates on
# production; mirroring a dev box's cache would clobber production's entries.
EXCLUDED_RUNTIME_DIRS = ("tts-cache",)
FORBIDDEN_ENTRY_RE = re.compile(
    r"(?:^|/)(?:\.env|db\.json|init-state\.json|server\.rar)$"
    r"|(?:^|/)node_modules(?:/|$)"
    r"|baiduyun"
    r"|^server(?:/|$)"
)
KEY_FILES = (
    "src/server.js",
    "src/app.js",
    "src/store.js",
    "src/mysql_store.js",
    "src/web_page.js",
    "src/tracking_helpers.js",
    "src/mcp.js",
    "src/schema_migrations.js",
    "src/speech_assessment.js",
    "src/speaking_scorer.js",
    "src/speech_settings.js",
    "src/client_releases.js",
    "src/word_lists.js",
    "src/zip_reader.js",
    "src/story_pack.js",
    "src/web_ui/client_admin_stories.js",
    "docs/picture-book-pack.md",
    "src/about.js",
    "src/asr_models.js",
    "src/tts_models.js",
    "src/donations.js",
    "src/web_ui/body.html",
    "src/web_ui/styles.css",
    "src/web_ui/client_core.js",
    "src/web_ui/client_resources.js",
    "src/web_ui/client_studio.js",
    "src/web_ui/client_account.js",
    "src/web_ui/client_download.js",
    "src/web_ui/client_word_lists.js",
    "src/web_ui/client_word_sprint.js",
    "src/web_ui/client_wordbook.js",
    "src/web_ui/client_search.js",
    "src/web_ui/client_plan.js",
    "src/web_ui/client_help.js",
    "src/web_ui/client_about.js",
    "src/web_ui/client_donate.js",
    "src/web_ui/client_admin_core.js",
    "src/web_ui/client_admin_overview.js",
    "src/web_ui/client_admin_users.js",
    "src/web_ui/client_admin_tracking.js",
    "src/web_ui/client_admin_ops.js",
    "src/web_ui/client_admin_content.js",
    "src/web_ui/client_admin_wordlists.js",
    "src/web_ui/client_admin_releases.js",
    "src/web_ui/client_admin_speech.js",
    "src/web_ui/client_admin_links.js",
    "src/web_ui/client_admin_system.js",
    "src/web_ui/client_boot.js",
    "sql/schema.sql",
    "package.json",
    "package-lock.json",
    ".env.example",
    "assets/models/asr/manifest.json",
    "assets/models/tts/manifest.json",
    "data/wordlists/index.json",
    "assets/donation/README.txt",
    "scripts/import_word_lists.mjs",
    "test/cloud.test.js",
    "test/mysql.test.js",
    "test/features_unit.test.js",
    "test/smoke_webpage.mjs",
    "test/check_nav_and_forms.mjs",
    "test/check_hidden_elements.mjs",
)
ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
LOG = logging.getLogger("copy-to-up")


class BuildError(RuntimeError):
    """Raised when a gate, sync or archive step fails."""


def decode(data: bytes) -> str:
    """Decode subprocess output (UTF-8 for Node, local code page for robocopy)."""
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError as exc:
        LOG.debug("UTF-8 decode failed (%s); falling back to local code page", exc)
        encoding = "mbcs" if os.name == "nt" else "latin-1"
        return data.decode(encoding, errors="replace")


def log_tail(output: str, lines: int = 30) -> None:
    """Log the tail of a failed command's output."""
    kept = [line for line in output.splitlines() if line.strip()][-lines:]
    for line in kept:
        LOG.error("  | %s", line)


def run_command(
    label: str,
    cmd: Sequence[str],
    cwd: Path,
    env: dict[str, str] | None = None,
    timeout: int = 1800,
) -> tuple[int, str]:
    """Run a command, returning (exit_code, combined stdout/stderr text)."""
    LOG.info("[run] %s", label)
    try:
        proc = subprocess.run(
            list(cmd),
            cwd=str(cwd),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=timeout,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        LOG.error("[run] %s failed to execute: %s", label, exc)
        raise BuildError(f"{label} could not be executed: {exc}") from exc
    return proc.returncode, decode(proc.stdout or b"")


def npm_command(args: Sequence[str]) -> list[str]:
    """Build a cross-platform npm invocation."""
    if os.name == "nt":
        return ["cmd", "/c", "npm", *args]
    return ["npm", *args]


def parse_test_counts(output: str) -> dict[str, int]:
    """Extract node:test summary counts (spec reporter or TAP)."""
    clean = ANSI_RE.sub("", output)
    counts: dict[str, int] = {}
    for key in ("tests", "pass", "fail", "skipped"):
        match = re.search(rf"(?:^|\n)\s*(?:[ℹ#])\s*{key}\s+(\d+)", clean)
        if match:
            counts[key] = int(match.group(1))
    return counts


def assert_test_summary(label: str, code: int, output: str) -> None:
    """Require exit code 0 and a complete pass with zero failures/skips."""
    counts = parse_test_counts(output)
    if code != 0 or not counts or counts.get("fail", 1) != 0:
        log_tail(output)
        raise BuildError(f"{label} failed (exit={code}, counts={counts or 'unparsed'})")
    total = counts.get("tests", 0)
    passed = counts.get("pass", 0)
    skipped = counts.get("skipped", 0)
    if total <= 0 or passed != total or skipped:
        log_tail(output)
        raise BuildError(
            f"{label} incomplete (tests={total}, pass={passed}, skipped={skipped})"
        )
    LOG.info("[gates] %s OK: %s/%s passed", label, passed, total)


def gate_js_syntax() -> None:
    """Syntax-check every server module.

    `node --check` only validates the FIRST file passed to it, so each module
    has to be checked in its own invocation.
    """
    targets: list[Path] = []
    for folder in ("src", "scripts", "test"):
        base = SERVER_DIR / folder
        if not base.is_dir():
            continue
        targets += sorted(p for p in base.rglob("*.js") if "node_modules" not in p.parts)
        targets += sorted(p for p in base.rglob("*.mjs") if "node_modules" not in p.parts)
    if not targets:
        raise BuildError("No JavaScript modules found to syntax-check")
    for target in targets:
        code, output = run_command(
            f"node --check {target.name}",
            ["node", "--check", str(target)],
            cwd=SERVER_DIR,
            timeout=120,
        )
        if code != 0:
            log_tail(output)
            raise BuildError(f"JavaScript syntax check failed: {target}")
    LOG.info("[gates] node --check OK (%d files)", len(targets))


def gate_css_balance() -> None:
    """Ensure styles.css has balanced braces before packaging."""
    css_path = SERVER_DIR / "src" / "web_ui" / "styles.css"
    css = css_path.read_text(encoding="utf-8")
    opens, closes = css.count("{"), css.count("}")
    if opens != closes:
        raise BuildError(f"styles.css braces unbalanced: open={opens} close={closes}")
    LOG.info("[gates] styles.css braces balanced (%d blocks)", opens)


def gate_node_script(filename: str) -> None:
    """Run one standalone Node test script under server/test."""
    script = SERVER_DIR / "test" / filename
    code, output = run_command(
        f"node test/{filename}", ["node", str(script)], cwd=SERVER_DIR, timeout=300
    )
    if code != 0:
        log_tail(output)
        raise BuildError(f"{filename} failed (exit={code})")
    lines = [line for line in output.splitlines() if line.strip()]
    LOG.info("[gates] %s OK: %s", filename, lines[-1] if lines else "OK")


def gate_unit_tests() -> None:
    """Run the full server `npm test` suite and validate its summary."""
    code, output = run_command(
        "npm test", npm_command(["test"]), cwd=SERVER_DIR, timeout=600
    )
    assert_test_summary("npm test", code, output)


def read_env_file(path: Path) -> dict[str, str]:
    """Minimal KEY=value reader matching the server's dotenv usage."""
    values: dict[str, str] = {}
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def resolve_mysql_test_url() -> str:
    """Build MYSQL_TEST_URL from the environment or `server/.env`."""
    existing = os.environ.get("MYSQL_TEST_URL", "").strip()
    if existing:
        return existing
    env_path = SERVER_DIR / ".env"
    if not env_path.is_file():
        raise BuildError(
            "server/.env is required for the MySQL suite (or set MYSQL_TEST_URL)"
        )
    env = read_env_file(env_path)
    required = {"MYSQL_HOST", "MYSQL_PORT", "MYSQL_USER", "MYSQL_PASSWORD"}
    missing = sorted(required - env.keys())
    if missing:
        raise BuildError("server/.env is missing MySQL settings: " + ", ".join(missing))
    port = env["MYSQL_PORT"]
    if not port.isdigit():
        raise BuildError("MYSQL_PORT must be numeric in server/.env")
    user = quote(env["MYSQL_USER"], safe="")
    password = quote(env["MYSQL_PASSWORD"], safe="")
    return f"mysql://{user}:{password}@{env['MYSQL_HOST']}:{port}"


def gate_mysql_tests() -> None:
    """Run the MySQL integration suite against temp databases."""
    env = os.environ.copy()
    env["MYSQL_TEST_URL"] = resolve_mysql_test_url()
    code, output = run_command(
        "npm run test:mysql --silent",
        npm_command(["run", "test:mysql", "--silent"]),
        cwd=SERVER_DIR,
        env=env,
        timeout=900,
    )
    assert_test_summary("MySQL test suite", code, output)


def run_gates() -> None:
    """Run every local quality gate; any failure aborts before packaging."""
    LOG.info("========== Quality gates ==========")
    gate_js_syntax()
    gate_css_balance()
    gate_node_script("smoke_webpage.mjs")
    gate_node_script("check_nav_and_forms.mjs")
    gate_node_script("check_hidden_elements.mjs")
    gate_unit_tests()
    gate_mysql_tests()
    LOG.info("All quality gates passed.")


def ensure_up_paths() -> None:
    """Create Up/server and guard against mirrored outside the repo."""
    if UP_SERVER_DIR.resolve().parent != UP_DIR.resolve():
        raise BuildError(f"Unexpected Up/server location: {UP_SERVER_DIR}")
    UP_SERVER_DIR.mkdir(parents=True, exist_ok=True)


def mirror_windows() -> str:
    """Mirror server -> Up/server with robocopy /MIR and exclusion filters."""
    cmd = [
        "robocopy",
        str(SERVER_DIR),
        str(UP_SERVER_DIR),
        "/MIR",
        "/XD",
        "node_modules",
        *EXCLUDED_RUNTIME_DIRS,
        "/XF",
        ".env",
        "db.json",
        "init-state.json",
        "*" + TRANSIENT_SUFFIX,
        "/R:2",
        "/W:1",
        "/NP",
        "/NDL",
        "/NJH",
        "/NJS",
    ]
    code, output = run_command(
        "robocopy /MIR server -> Up/server", cmd, cwd=ROOT, timeout=900
    )
    if code >= 8:
        log_tail(output)
        raise BuildError(f"robocopy failed with exit code {code}")
    return f"robocopy (exit {code})"


def mirror_portable() -> str:
    """Cross-platform mirror fallback for non-Windows hosts."""
    up_root = UP_SERVER_DIR.resolve()
    if up_root.parent != UP_DIR.resolve() or up_root.name != "server":
        raise BuildError(f"Refusing to mirror into unexpected path: {up_root}")
    excluded_dirs = {"node_modules", *EXCLUDED_RUNTIME_DIRS}
    excluded_files = {".env", "db.json", "init-state.json"}
    source_files: set[Path] = set()
    for current, dirs, files in os.walk(SERVER_DIR):
        dirs[:] = [name for name in dirs if name not in excluded_dirs]
        rel_dir = Path(current).relative_to(SERVER_DIR)
        target_dir = up_root / rel_dir
        target_dir.mkdir(parents=True, exist_ok=True)
        for name in files:
            if name in excluded_files or name.endswith(TRANSIENT_SUFFIX):
                continue
            rel = rel_dir / name
            source_files.add(rel)
            src = Path(current) / name
            dst = target_dir / name
            same_size = dst.is_file() and dst.stat().st_size == src.stat().st_size
            same_mtime = same_size and int(dst.stat().st_mtime) == int(src.stat().st_mtime)
            if not same_mtime:
                shutil.copy2(src, dst)
    for current, dirs, files in os.walk(up_root, topdown=False):
        rel_dir = Path(current).relative_to(up_root)
        for name in files:
            if rel_dir / name not in source_files:
                (Path(current) / name).unlink()
        for name in dirs:
            path = Path(current) / name
            try:
                path.rmdir()
            except OSError as exc:
                LOG.debug("Keeping non-empty directory %s: %s", path, exc)
    return "portable mirror"


def remove_forbidden_artifacts() -> list[str]:
    """Delete excluded/transient artifacts that may already sit in Up/server."""
    removed: list[str] = []
    for name in (*FORBIDDEN_FILES, "node_modules"):
        target = UP_SERVER_DIR / name
        if not target.exists() and not target.is_symlink():
            continue
        if target.is_dir() and not target.is_symlink():
            shutil.rmtree(target)
        else:
            target.unlink()
        removed.append(name)
    for runtime_dir in EXCLUDED_RUNTIME_DIRS:
        target = UP_SERVER_DIR / "data" / runtime_dir
        if target.is_dir() and not target.is_symlink():
            shutil.rmtree(target)
            removed.append(f"data/{runtime_dir}")
    for current, dirs, files in os.walk(UP_SERVER_DIR, topdown=True):
        for name in list(files):
            if name.endswith(TRANSIENT_SUFFIX):
                (Path(current) / name).unlink()
                removed.append(str((Path(current) / name).relative_to(UP_SERVER_DIR)))
        for name in list(dirs):
            if name.endswith(TRANSIENT_SUFFIX):
                shutil.rmtree(Path(current) / name)
                removed.append(str((Path(current) / name).relative_to(UP_SERVER_DIR)))
                dirs.remove(name)
    for item in removed:
        LOG.info("[sync] removed artifact from Up/server: %s", item)
    return removed


def assert_clean_mirror() -> None:
    """Fail if the mirror still contains excluded artifacts."""
    for name in (*FORBIDDEN_FILES, "node_modules"):
        if (UP_SERVER_DIR / name).exists():
            raise BuildError(f"Forbidden path still present in Up/server: {name}")
    for runtime_dir in EXCLUDED_RUNTIME_DIRS:
        if (UP_SERVER_DIR / "data" / runtime_dir).exists():
            raise BuildError(
                f"Runtime data dir still present in Up/server: data/{runtime_dir}"
            )
    for current, _dirs, files in os.walk(UP_SERVER_DIR):
        for name in files:
            if name.endswith(TRANSIENT_SUFFIX):
                raise BuildError(f"Transient sync artifact still present: {name}")


def directory_stats(directory: Path) -> tuple[int, int]:
    """Return (file_count, total_bytes) for a directory tree."""
    files = 0
    total = 0
    for current, _dirs, names in os.walk(directory):
        for name in names:
            path = Path(current) / name
            try:
                total += path.stat().st_size
                files += 1
            except OSError as exc:
                raise BuildError(f"Failed to stat {path}: {exc}") from exc
    return files, total


def sync_to_up() -> tuple[int, int]:
    """Mirror server -> Up/server, clean forbidden files and report size."""
    LOG.info("========== Mirror server -> Up/server ==========")
    ensure_up_paths()
    mode = mirror_windows() if os.name == "nt" else mirror_portable()
    removed = remove_forbidden_artifacts()
    assert_clean_mirror()
    files, total_bytes = directory_stats(UP_SERVER_DIR)
    LOG.info(
        "[sync] %s complete: Up/server = %d files / %s bytes (%d stale artifacts removed)",
        mode,
        files,
        f"{total_bytes:,}",
        len(removed),
    )
    return files, total_bytes


def resolve_rar() -> str:
    """Locate the RAR executable (RAR_EXE override, WinRAR default, PATH)."""
    override = os.environ.get("RAR_EXE", "").strip()
    if override:
        if not Path(override).is_file():
            raise BuildError(f"RAR_EXE does not exist: {override}")
        return override
    if os.name == "nt" and DEFAULT_WINRAR.is_file():
        return str(DEFAULT_WINRAR)
    found = shutil.which("rar")
    if found:
        return found
    raise BuildError("WinRAR (rar) was not found; install it or set RAR_EXE")


def build_archive(rar: str) -> int:
    """Build the flat server.rar atomically and return its size in bytes."""
    LOG.info("========== Rebuild Up/server.rar (flat layout) ==========")
    for item in RAR_ITEMS:
        if not (UP_SERVER_DIR / item).exists():
            raise BuildError(f"Missing deployment item in Up/server: {item}")
    if RAR_TMP_PATH.exists():
        RAR_TMP_PATH.unlink()
    cmd = [
        rar,
        "a",
        "-r",
        "-ep1",
        "-m5",
        "-idq",
        str(RAR_TMP_PATH),
        *RAR_ITEMS,
        "-x*" + TRANSIENT_SUFFIX,
    ]
    code, output = run_command(
        "rar a Up/server.new.rar", cmd, cwd=UP_SERVER_DIR, timeout=1200
    )
    if code != 0:
        log_tail(output)
        if RAR_TMP_PATH.exists():
            RAR_TMP_PATH.unlink()
        raise BuildError(f"WinRAR failed with exit code {code}")
    os.replace(RAR_TMP_PATH, RAR_PATH)
    size = int(RAR_PATH.stat().st_size)
    LOG.info("[rar] rebuilt %s bytes", f"{size:,}")
    return size


def sha256_file(path: Path) -> str:
    """Stream a file through SHA-256."""
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_key_files(rar: str) -> int:
    """Extract key files from the archive and compare SHA-256 with server/."""
    files = [rel for rel in KEY_FILES if (SERVER_DIR / rel).is_file()]
    if not files:
        raise BuildError("No key files available for archive verification")
    with tempfile.TemporaryDirectory(prefix="lp-rar-verify-") as temp_dir:
        extract_names = [rel.replace("/", os.sep) for rel in files]
        cmd = [rar, "x", "-o+", "-idq", str(RAR_PATH), *extract_names]
        code, output = run_command("rar x key files", cmd, cwd=Path(temp_dir), timeout=300)
        if code != 0:
            log_tail(output)
            raise BuildError(f"rar extraction failed with exit code {code}")
        mismatches: list[str] = []
        for rel in files:
            extracted = Path(temp_dir) / rel
            if not extracted.is_file():
                mismatches.append(rel + " (missing)")
                continue
            if sha256_file(extracted) != sha256_file(SERVER_DIR / rel):
                mismatches.append(rel)
        if mismatches:
            raise BuildError("Archive content differs from server/: " + ", ".join(mismatches))
    return len(files)


def verify_archive(rar: str) -> dict[str, int]:
    """Run rar t, check flat entries/exclusions and verify key file hashes."""
    LOG.info("========== Verify Up/server.rar ==========")
    code, output = run_command(
        "rar t Up/server.rar", [rar, "t", "-idq", str(RAR_PATH)], cwd=UP_DIR, timeout=900
    )
    if code != 0:
        log_tail(output)
        raise BuildError(f"rar integrity test failed with exit code {code}")
    code, listing = run_command(
        "rar lb Up/server.rar", [rar, "lb", str(RAR_PATH)], cwd=UP_DIR, timeout=120
    )
    if code != 0:
        log_tail(listing)
        raise BuildError(f"rar listing failed with exit code {code}")
    entries = [line.strip().replace("\\", "/") for line in listing.splitlines() if line.strip()]
    if not entries:
        raise BuildError("rar archive contains no entries")
    top_level = {entry.split("/")[0] for entry in entries}
    if top_level != TOP_LEVEL_EXPECTED:
        raise BuildError(
            f"rar top-level mismatch: got {sorted(top_level)}, "
            f"expected {sorted(TOP_LEVEL_EXPECTED)}"
        )
    bad = [entry for entry in entries if FORBIDDEN_ENTRY_RE.search(entry)]
    if bad:
        raise BuildError("rar contains forbidden entries: " + "; ".join(bad[:10]))
    verified_keys = verify_key_files(rar)
    LOG.info(
        "[rar] rar t OK, %d entries, flat top-level layout, %d key files hash-verified",
        len(entries),
        verified_keys,
    )
    return {"entries": len(entries), "key_files": verified_keys}


def build_release_zip() -> tuple[Path, int, int]:
    """Build the asset-free incremental release bundle.

    The full Up/server.rar carries ~526 MB of illustrations and models that
    are already deployed; copying them again for a code-only change is pure
    overhead. This bundle ships everything else (code, docs, word lists,
    seeds, SQL) in a flat layout so it can be extracted straight over the
    installation directory.
    """
    import zipfile

    LOG.info("========== Build asset-free release bundle ==========")
    RELEASE_DIR.mkdir(parents=True, exist_ok=True)
    for item in RELEASE_ITEMS:
        if not (UP_SERVER_DIR / item).exists():
            raise BuildError(f"Missing deployment item in Up/server: {item}")
    temp_path = RELEASE_ZIP.with_suffix(".zip.tmp")
    if temp_path.exists():
        temp_path.unlink()
    written = 0
    total_bytes = 0
    with zipfile.ZipFile(temp_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for item in RELEASE_ITEMS:
            source = UP_SERVER_DIR / item
            if source.is_file():
                archive.write(source, item)
                written += 1
                total_bytes += source.stat().st_size
                continue
            for current, dirs, names in os.walk(source):
                dirs.sort()
                for name in sorted(names):
                    path = Path(current) / name
                    rel = path.relative_to(UP_SERVER_DIR).as_posix()
                    if FORBIDDEN_ENTRY_RE.search(rel):
                        continue
                    archive.write(path, rel)
                    written += 1
                    total_bytes += path.stat().st_size
        # The nginx config and the deploy guide travel with the bundle so the
        # operator can paste them without another download.
        extras = (
            (ROOT / "deploy" / "nginx" / "english.docsop.com.conf",
             "nginx-english.docsop.com.conf"),
            (ROOT / "deploy" / "DEPLOY.md", "DEPLOY.md"),
        )
        for extra, archive_name in extras:
            if extra.is_file():
                archive.write(extra, archive_name)
                written += 1
                total_bytes += extra.stat().st_size
    os.replace(temp_path, RELEASE_ZIP)
    size = int(RELEASE_ZIP.stat().st_size)
    LOG.info(
        "[release] %s: %d entries / %s bytes (source %s bytes, assets excluded)",
        RELEASE_ZIP.name,
        written,
        f"{size:,}",
        f"{total_bytes:,}",
    )
    return RELEASE_ZIP, written, size


def verify_release_zip(archive_path: Path) -> int:
    """Check the release bundle layout and that key files match server/."""
    import zipfile

    with zipfile.ZipFile(archive_path, "r") as archive:
        bad = archive.testzip()
        if bad is not None:
            raise BuildError(f"Release bundle is corrupt at entry: {bad}")
        names = archive.namelist()
        if not names:
            raise BuildError("Release bundle contains no entries")
        if any("/assets/" in name or name.startswith("assets/") for name in names):
            raise BuildError("Release bundle must not contain the asset pack")
        for name in ("src/server.js", "src/story_pack.js", "src/zip_reader.js",
                     "src/http_helpers.js", "docs/picture-book-pack.md",
                     "package.json", "package-lock.json",
                     "nginx-english.docsop.com.conf", "DEPLOY.md"):
            if name not in names:
                raise BuildError(f"Release bundle is missing a required file: {name}")
        mismatches: list[str] = []
        for rel in KEY_FILES:
            if rel.startswith("assets/"):
                continue
            source = SERVER_DIR / rel
            if not source.is_file() or rel not in names:
                continue
            if sha256_file(source) != hashlib.sha256(
                archive.read(rel)
            ).hexdigest():
                mismatches.append(rel)
        if mismatches:
            raise BuildError(
                "Release bundle content differs from server/: " + ", ".join(mismatches)
            )
    LOG.info("[release] verified: %d entries, no assets, key files hash-matched",
             len(names))
    return len(names)


def configure_console() -> None:
    """Force UTF-8 console output so captured Node/npm logs never crash."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except (OSError, ValueError) as exc:
                print(f"[copy-to-up] console reconfigure skipped: {exc}", file=sys.stderr)


def main(argv: Sequence[str]) -> int:
    """Entry point: gates -> mirror -> archive -> verification summary."""
    parser = argparse.ArgumentParser(
        description="Run quality gates, sync Up/server and rebuild Up/server.rar"
    )
    parser.add_argument("--verbose", action="store_true", help="enable debug logging")
    args = parser.parse_args(argv)
    configure_console()
    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        datefmt="%H:%M:%S",
        stream=sys.stdout,
    )
    started = time.time()
    if not SERVER_DIR.is_dir():
        LOG.error("FAILED: server directory not found at %s", SERVER_DIR)
        return 1
    try:
        run_gates()
        up_files, up_bytes = sync_to_up()
        rar = resolve_rar()
        rar_bytes = build_archive(rar)
        archive_info = verify_archive(rar)
        rar_sha = sha256_file(RAR_PATH)
        release_path, release_entries, release_bytes = build_release_zip()
        release_verified = verify_release_zip(release_path)
        release_sha = sha256_file(release_path)
    except BuildError as exc:
        LOG.error("FAILED: %s", exc)
        return 1
    except OSError as exc:
        LOG.error("FAILED: filesystem error: %s", exc)
        return 1
    LOG.info("========== Summary ==========")
    LOG.info("Up/server     : %d files / %s bytes", up_files, f"{up_bytes:,}")
    LOG.info(
        "Up/server.rar : %d entries / %s bytes",
        archive_info["entries"],
        f"{rar_bytes:,}",
    )
    LOG.info("rar sha256    : %s", rar_sha)
    LOG.info("key files     : %d hash-verified inside archive", archive_info["key_files"])
    LOG.info(
        "release bundle: %s = %d entries / %s bytes (assets excluded)",
        release_path.name,
        release_verified,
        f"{release_bytes:,}",
    )
    LOG.info("release sha256: %s", release_sha)
    LOG.info("elapsed       : %.1fs", time.time() - started)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))