/**
 * Bundled content release metadata ("content version").
 *
 * Current seeds are published as immutable seed packs under `server/seeds/`;
 * `seeds/index.json` points at the active version and
 * `seeds/<version>/manifest.json` is the generated manifest (counts, hashes,
 * release date). The runtime never computes counts by hand — it reports the
 * manifest that was built together with the snapshot files by
 * `npm run content:build`.
 */

import { getActiveContentVersion, readSeedJson } from './content_seed.js';

/** Release identifier of the active bundled content pack. */
export const CONTENT_VERSION = getActiveContentVersion();

let cachedManifest = null;

/**
 * Returns the active seed pack manifest. The result is cached once per
 * process because an active seed pack is immutable.
 */
export function getContentManifest() {
  if (cachedManifest) return cachedManifest;
  const manifest = readSeedJson('manifest.json', CONTENT_VERSION);
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('Content seed manifest.json must be a JSON object');
  }
  if (String(manifest.version || '') !== CONTENT_VERSION) {
    throw new Error(
      `Content seed manifest version (${manifest.version}) does not match ` +
      `seeds/index.json (${CONTENT_VERSION})`,
    );
  }
  cachedManifest = manifest;
  return cachedManifest;
}

/** Human-readable release date of the active content pack (YYYY-MM-DD). */
export const CONTENT_RELEASE_DATE = getContentManifest().releaseDate;

/** Compact version line used in logs and CLI output. */
export function contentVersionSummary(manifest = getContentManifest()) {
  const counts = manifest.counts || {};
  return (
    `内容库 v${manifest.version}（${manifest.releaseDate}）：` +
    `课程 ${counts.curriculumLessons ?? 0} 句 / 词汇 ${counts.vocabulary ?? 0} 词 / ` +
    `绘本 ${counts.stories ?? 0} 册（${counts.storySentences ?? 0} 句）`
  );
}
