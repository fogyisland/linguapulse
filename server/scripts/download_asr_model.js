#!/usr/bin/env node
/**
 * Downloads the offline Moonshine Tiny English (int8) ASR model used by the
 * mobile app, verifies pinned SHA-256 checksums, and writes
 * `server/assets/models/asr/manifest.json` for `GET /api/speech/models`.
 *
 * Usage:
 *   node scripts/download_asr_model.js [--force] [--source <url>]
 *
 * The default `--source` is the hf-mirror.com HuggingFace mirror; pass the
 * official URL or a local mirror when deploying from another network.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, '../assets/models/asr');
const DEFAULT_SOURCE =
  'https://hf-mirror.com/csukuangfj/sherpa-onnx-moonshine-tiny-en-int8/resolve/main';

const MOONSHINE_MODEL = {
  id: 'moonshine-tiny-en-int8',
  name: 'Moonshine Tiny English (int8)',
  description: '端侧英文语音识别模型（sherpa-onnx · Moonshine Tiny · int8 量化）',
  license: 'MIT',
  sampleRate: 16000,
  version: '1',
  files: [
    {
      name: 'preprocess.onnx',
      size: 6800738,
      sha256: 'f33addce61a143460fe753b5ee5b7db255e5140b5b779c065b94f6c83ff0bf4e',
    },
    {
      name: 'encode.int8.onnx',
      size: 18249187,
      sha256: '8774dfba578de027ec6595c2c654a0836434489bc963a0db124a7f181f571acb',
    },
    {
      name: 'uncached_decode.int8.onnx',
      size: 53216096,
      sha256: '216737000dd5881a17aa043f6bbd286add33e4c3b0ae257153e2ec15438bdc41',
    },
    {
      name: 'cached_decode.int8.onnx',
      size: 45264830,
      sha256: '2aff28bba6a03d8dcf5c9feac45462629bae37317442299f28115ad09da773f6',
    },
    {
      name: 'tokens.txt',
      size: 436688,
      sha256: '1165c2aeb9f72f457a83be2d459a09054f27490acd9b41bd43794dfd25e296ea',
    },
  ],
};

/** Parses CLI flags into a normalized options object. */
function parseArgs(argv) {
  const options = {
    force: false,
    source: process.env.ASR_MODEL_SOURCE || DEFAULT_SOURCE,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force') options.force = true;
    else if (arg === '--source' && argv[i + 1]) {
      options.source = argv[i + 1];
      i += 1;
    }
  }
  return options;
}

/** Streams a file into a temp `.part` path while hashing it. */
async function downloadFile(file, targetPath, sourceBase) {
  const url = `${sourceBase.replace(/\/+$/, '')}/${encodeURIComponent(file.name)}`;
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status} while downloading ${file.name}`);
  }
  const partPath = `${targetPath}.part`;
  const hash = crypto.createHash('sha256');
  const handle = await fs.promises.open(partPath, 'w');
  let received = 0;
  try {
    for await (const chunk of response.body) {
      const buffer = Buffer.from(chunk);
      received += buffer.length;
      if (received > file.size) {
        throw new Error(`${file.name}: received more bytes than expected`);
      }
      hash.update(buffer);
      await handle.write(buffer);
    }
  } finally {
    await handle.close();
  }
  const digest = hash.digest('hex');
  if (received !== file.size || digest !== file.sha256) {
    await fs.promises.rm(partPath, { force: true });
    throw new Error(
      `${file.name}: checksum mismatch (size ${received}, sha256 ${digest})`,
    );
  }
  await fs.promises.rename(partPath, targetPath);
  return received;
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

/** Returns true when the local file matches both pinned size and hash. */
async function isFileValid(file, targetPath) {
  if (!fs.existsSync(targetPath)) return false;
  const stat = fs.statSync(targetPath);
  if (stat.size !== file.size) return false;
  return (await sha256File(targetPath)) === file.sha256;
}

/** Downloads every missing/invalid model file and logs progress. */
async function syncModelFiles(model, root, source, force) {
  const modelDir = path.join(root, model.id);
  await fs.promises.mkdir(modelDir, { recursive: true });
  for (const file of model.files) {
    const targetPath = path.join(modelDir, file.name);
    if (!force && (await isFileValid(file, targetPath))) {
      console.log(`[asr] verified ${file.name}`);
      continue;
    }
    console.log(`[asr] downloading ${file.name} (${file.size} bytes)...`);
    await downloadFile(file, targetPath, source);
    console.log(`[asr] downloaded ${file.name}`);
  }
}

/** Writes the manifest consumed by the server catalog endpoint. */
async function writeManifest(root) {
  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    models: [MOONSHINE_MODEL],
  };
  await fs.promises.writeFile(
    path.join(root, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  await fs.promises.mkdir(DEFAULT_ROOT, { recursive: true });
  await syncModelFiles(MOONSHINE_MODEL, DEFAULT_ROOT, options.source, options.force);
  await writeManifest(DEFAULT_ROOT);
  const total = MOONSHINE_MODEL.files.reduce((sum, file) => sum + file.size, 0);
  console.log(`[asr] manifest ready: ${MOONSHINE_MODEL.id} (${total} bytes)`);
}

main().catch((error) => {
  console.error('[asr] Download failed:', error?.message || error);
  process.exit(1);
});