#!/usr/bin/env node
/**
 * Downloads the offline Kokoro int8 multi-lang v1.1 TTS model (English
 * subset) used by the mobile app, verifies pinned SHA-256 checksums, and
 * writes `server/assets/models/tts/manifest.json` for
 * `GET /api/speech/tts-models`.
 *
 * The upstream package is the sherpa-onnx release archive
 * `kokoro-int8-multi-lang-v1_1.tar.bz2` (~147 MB). Only the English subset
 * (model.int8.onnx + voices.bin + tokens.txt + lexicon-us-en.txt,
 * ~174 MB uncompressed) is shipped; sherpa-onnx 2.0.4 no longer uses
 * espeak-ng-data, so the Chinese dict/espeak payloads are discarded.
 *
 * Usage:
 *   node scripts/download_tts_model.js [--force] [--tar <path|url>]
 *
 * `--tar` accepts a local archive path (e.g. a manually downloaded copy for
 * offline servers) or an HTTP(S) URL; the default downloads from GitHub.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, '../assets/models/tts');
const DEFAULT_TAR_URL =
  'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2';

const KOKORO_ENGLISH_SUBSET = {
  id: 'kokoro-int8-multi-lang-v1_1',
  name: 'Kokoro int8 multi-lang v1.1 (English subset)',
  description: '端侧离线英文朗读模型（sherpa-onnx · Kokoro int8 · 断网真声合成）',
  license: 'Apache-2.0',
  sampleRate: 24000,
  version: '1',
  engine: 'kokoro',
  files: [
    {
      name: 'model.int8.onnx',
      size: 114261456,
      sha256: '6fecfd4acbca77f759df4236dfd67b029942147cc04c033999e794d950cad467',
    },
    {
      name: 'voices.bin',
      size: 53790720,
      sha256: 'e64a5a581d8c2a350d848f51c3121657cd83aa07ed6109172177345874a7244c',
    },
    {
      name: 'tokens.txt',
      size: 1111,
      sha256: '931ab2df2400cd65d580a22402024c2347ced8ae9ea300e545144b1aacc48e14',
    },
    {
      name: 'lexicon-us-en.txt',
      size: 5956885,
      sha256: '7daaab53a181be9885b853a8582bf1838186317e5dadacbcef9c426d6fa0da14',
    },
  ],
};

/** Parses CLI flags into a normalized options object. */
function parseArgs(argv) {
  const options = { force: false, tar: process.env.TTS_MODEL_TAR || DEFAULT_TAR_URL };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force') options.force = true;
    else if (arg === '--tar' && argv[i + 1]) {
      options.tar = argv[i + 1];
      i += 1;
    }
  }
  return options;
}

/** Computes the SHA-256 of an on-disk file using a streaming read. */
function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

/** Downloads the release archive to a temp file unless a local copy exists. */
async function ensureArchive(tarOption) {
  if (!/^https?:\/\//i.test(tarOption)) {
    if (!fs.existsSync(tarOption)) {
      throw new Error(`local archive not found: ${tarOption}`);
    }
    return tarOption;
  }
  const response = await fetch(tarOption);
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status} while downloading the archive`);
  }
  const archivePath = path.join(os.tmpdir(), 'kokoro-int8-multi-lang-v1_1.tar.bz2');
  const handle = await fs.promises.open(archivePath, 'w');
  let received = 0;
  try {
    for await (const chunk of response.body) {
      const buffer = Buffer.from(chunk);
      received += buffer.length;
      await handle.write(buffer);
    }
  } finally {
    await handle.close();
  }
  console.log(`[tts] archive downloaded (${received} bytes)`);
  return archivePath;
}

/** Lists archive members ending with [name] so the subset extracts directly. */
function findArchiveMembers(archivePath, fileNames) {
  const list = spawnSync('tar', ['-tf', archivePath], { encoding: 'utf8' });
  if (list.status !== 0) {
    throw new Error(`tar -tf failed: ${list.stderr || list.error?.message}`);
  }
  const members = fileNames.map((name) => {
    const match = list.stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .find((line) => line === name || line.endsWith(`/${name}`));
    if (!match) throw new Error(`archive member not found: ${name}`);
    return match;
  });
  return members;
}

/** Extracts only the pinned subset members into [outDir]. */
function extractSubset(archivePath, members, outDir) {
  const result = spawnSync('tar', ['-xjf', archivePath, '-C', outDir, ...members], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`tar extraction failed: ${result.stderr || result.error?.message}`);
  }
}

/** Returns true when the local file matches both pinned size and hash. */
async function isFileValid(file, targetPath) {
  if (!fs.existsSync(targetPath)) return false;
  const stat = fs.statSync(targetPath);
  if (stat.size !== file.size) return false;
  return (await sha256File(targetPath)) === file.sha256;
}

/** Writes the manifest consumed by the server catalog endpoint. */
async function writeManifest(root) {
  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    models: [KOKORO_ENGLISH_SUBSET],
  };
  await fs.promises.writeFile(
    path.join(root, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const model = KOKORO_ENGLISH_SUBSET;
  const modelDir = path.join(DEFAULT_ROOT, model.id);
  await fs.promises.mkdir(modelDir, { recursive: true });

  const pending = [];
  for (const file of model.files) {
    const targetPath = path.join(modelDir, file.name);
    if (!options.force && (await isFileValid(file, targetPath))) {
      console.log(`[tts] verified ${file.name}`);
    } else {
      pending.push(file);
    }
  }

  if (pending.length > 0) {
    const archivePath = await ensureArchive(options.tar);
    const members = findArchiveMembers(
      archivePath,
      pending.map((file) => file.name),
    );
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kokoro-tts-'));
    try {
      extractSubset(archivePath, members, tempDir);
      for (const file of pending) {
        const extractedPath = path.join(tempDir, file.name);
        if (!fs.existsSync(extractedPath)) {
          throw new Error(`extracted file missing: ${file.name}`);
        }
        const targetPath = path.join(modelDir, file.name);
        await fs.promises.copyFile(extractedPath, targetPath);
        if (!(await isFileValid(file, targetPath))) {
          throw new Error(
            `${file.name}: checksum mismatch after extraction (size ${fs.statSync(
              targetPath,
            ).size}, sha256 ${await sha256File(targetPath)})`,
          );
        }
        console.log(`[tts] installed ${file.name} (${file.size} bytes)`);
      }
    } finally {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    }
  }

  await writeManifest(DEFAULT_ROOT);
  const total = model.files.reduce((sum, file) => sum + file.size, 0);
  console.log(`[tts] manifest ready: ${model.id} (${total} bytes)`);
}

main().catch((error) => {
  console.error('[tts] Download failed:', error?.message || error);
  process.exit(1);
});
