/**
 * Versioned content seed packs.
 *
 * The runtime reads its bundled content snapshot from `server/seeds/`:
 *
 *   seeds/index.json          -> { "current": "1.0" }
 *   seeds/<version>/manifest.json
 *   seeds/<version>/stories.json
 *   seeds/<version>/curriculum.json
 *   seeds/<version>/vocabulary.json
 *   seeds/<version>/levels.json
 *
 * `assets/stories/` remains the media/import working directory (illustrations,
 * translations, raw pipeline output); `npm run content:build` snapshots the
 * current content into a new immutable seed pack directory.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const SEEDS_ROOT = path.resolve(__dirname, '../../seeds');
export const SEED_INDEX_PATH = path.join(SEEDS_ROOT, 'index.json');

/** Reads the active content version from `seeds/index.json`. */
export function getActiveContentVersion() {
  let index;
  try {
    index = JSON.parse(fs.readFileSync(SEED_INDEX_PATH, 'utf8'));
  } catch (error) {
    throw new Error(
      `无法读取内容种子索引 ${SEED_INDEX_PATH}：${error?.message || error}。` +
      '请运行 `npm run content:build -- --version <版本> --activate` 构造内容种子包。',
    );
  }
  const version = String(index?.current || '').trim();
  if (!version) {
    throw new Error(`${SEED_INDEX_PATH} 缺少 current 内容版本`);
  }
  return version;
}

/** Absolute path of a seed pack directory for a version. */
export function seedDirForVersion(version) {
  return path.join(SEEDS_ROOT, String(version));
}

/** Absolute path of the active seed pack directory. */
export function getActiveSeedDir() {
  return seedDirForVersion(getActiveContentVersion());
}

/** Absolute path of a file inside a seed pack (defaults to the active pack). */
export function seedFilePath(fileName, version) {
  return path.join(seedDirForVersion(version || getActiveContentVersion()), fileName);
}

/** Reads a seed pack file as UTF-8 text. */
export function readSeedText(fileName, version) {
  return fs.readFileSync(seedFilePath(fileName, version), 'utf8');
}

/** Reads and parses a JSON file from a seed pack. */
export function readSeedJson(fileName, version) {
  try {
    return JSON.parse(readSeedText(fileName, version));
  } catch (error) {
    throw new Error(
      `Failed to read content seed ${fileName} (version ${version || getActiveContentVersion()}): ` +
      `${error?.message || error}`,
    );
  }
}
