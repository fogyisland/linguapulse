/**
 * Built-in Piper TTS adapter.
 *
 * Spawns a local Piper CLI/process on demand as a fallback when Microsoft
 * Edge TTS is unavailable, without running a separate HTTP wrapper service.
 * The model is loaded per invocation, outputs are cached by tts_proxy.js, and
 * concurrency is bounded so transient memory stays within the 4C8G budget.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_STDERR_CHARS = 500;
const MAX_QUEUE_LENGTH = 16;
const DEFAULT_MAX_CONCURRENCY = 1;

let activeProcesses = 0;
const waiters = [];

export class PiperError extends Error {
  constructor(message, { code = 'EDGE_PIPER_ERROR', statusCode } = {}) {
    super(message);
    this.name = 'PiperError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Returns true when a Piper model has been configured.
 *
 * @returns {boolean}
 */
export function isPiperConfigured() {
  return readEnv('PIPER_MODEL') !== '';
}

/**
 * Resolves the Piper model for an Edge TTS voice using `PIPER_VOICE_MAP`
 * (comma-separated `EdgeVoice=piper-model` pairs) and falls back to
 * `PIPER_MODEL`.
 *
 * @param {string} [voice]
 * @returns {string}
 */
export function resolvePiperModel(voice) {
  const voiceMap = readEnv('PIPER_VOICE_MAP');
  const normalizedVoice = String(voice ?? '').trim().toLowerCase();
  if (voiceMap && normalizedVoice) {
    for (const entry of voiceMap.split(',')) {
      const separator = entry.indexOf('=');
      if (separator <= 0) continue;
      const key = entry.slice(0, separator).trim().toLowerCase();
      const value = entry.slice(separator + 1).trim();
      if (key && value && key === normalizedVoice) return value;
    }
  }
  return readEnv('PIPER_MODEL');
}

/**
 * Synthesizes speech with a local Piper process and returns WAV bytes.
 *
 * @param {{ text: string, voice?: string, speed?: number, model?: string, timeoutMs?: number }} options
 * @returns {Promise<{ audio: Buffer, contentType: string }>}
 */
export async function synthesizePiperSpeech({
  text,
  voice = '',
  speed = 1.0,
  model = '',
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const sanitizedText = sanitizeText(text);
  if (!sanitizedText) {
    throw new PiperError('Piper text is empty after sanitization', {
      code: 'EDGE_PIPER_EMPTY_TEXT',
      statusCode: 400,
    });
  }

  const resolvedModel = model || resolvePiperModel(voice);
  if (!resolvedModel) {
    throw new PiperError(
      'Piper is not configured (set PIPER_MODEL or PIPER_VOICE_MAP)',
      { code: 'EDGE_PIPER_NOT_CONFIGURED', statusCode: 503 },
    );
  }

  const budgetMs = Math.max(1000, Number(timeoutMs) || DEFAULT_TIMEOUT_MS);
  const startedAt = Date.now();
  const release = await acquireSlot(budgetMs);
  try {
    const remainingMs = Math.max(1000, budgetMs - (Date.now() - startedAt));
    return await runPiperProcess({
      text: sanitizedText,
      model: resolvedModel,
      speed: Number.isFinite(speed) && speed > 0 ? speed : 1.0,
      timeoutMs: remainingMs,
    });
  } finally {
    release();
  }
}

async function runPiperProcess({ text, model, speed, timeoutMs }) {
  const outputPath = path.join(
    os.tmpdir(),
    `lp-piper-${process.pid}-${crypto.randomUUID()}.wav`,
  );
  const { command, args } = buildPiperCommand(model, outputPath, speed);

  return new Promise((resolve, reject) => {
    let isSettled = false;
    let stderr = '';
    let child;

    const cleanupOutput = () => {
      try {
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      } catch (error) {
        console.error(
          '[piper] Failed to remove temporary output file:',
          error?.message || error,
        );
      }
    };

    const finish = (error, result) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      cleanupOutput();
      if (error) reject(error);
      else resolve(result);
    };

    const timer = setTimeout(() => {
      try {
        child?.kill('SIGKILL');
      } catch (error) {
        console.error('[piper] Failed to kill timed out process:', error?.message || error);
      }
      finish(
        new PiperError(`Piper synthesis timed out after ${timeoutMs}ms`, {
          code: 'EDGE_PIPER_TIMEOUT',
          statusCode: 504,
        }),
      );
    }, timeoutMs);

    try {
      child = spawn(command, args, {
        stdio: ['pipe', 'ignore', 'pipe'],
        windowsHide: true,
      });
    } catch (error) {
      finish(
        new PiperError(`Failed to start Piper: ${error.message}`, {
          code: 'EDGE_PIPER_START_FAILED',
          statusCode: 503,
        }),
      );
      return;
    }

    child.on('error', (error) => {
      finish(
        new PiperError(
          `Failed to start Piper (${command}): ${error.message}`,
          { code: 'EDGE_PIPER_START_FAILED', statusCode: 503 },
        ),
      );
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length >= MAX_STDERR_CHARS) return;
      stderr += chunk.toString('utf8').slice(0, MAX_STDERR_CHARS - stderr.length);
    });

    child.on('close', (code, signal) => {
      if (isSettled) return;
      if (code !== 0) {
        const detail = stderr.trim();
        finish(
          new PiperError(
            `Piper exited with code ${code}${signal ? ` (${signal})` : ''}${
              detail ? `: ${detail}` : ''
            }`,
            { code: 'EDGE_PIPER_FAILED', statusCode: 502 },
          ),
        );
        return;
      }
      try {
        const audio = fs.readFileSync(outputPath);
        if (
          audio.length < 44 ||
          audio[0] !== 0x52 ||
          audio[1] !== 0x49 ||
          audio[2] !== 0x46 ||
          audio[3] !== 0x46 ||
          audio[8] !== 0x57 ||
          audio[9] !== 0x41 ||
          audio[10] !== 0x56 ||
          audio[11] !== 0x45
        ) {
          finish(
            new PiperError('Piper produced an invalid or empty WAV file', {
              code: 'EDGE_PIPER_INVALID_AUDIO',
              statusCode: 502,
            }),
          );
          return;
        }
        finish(null, { audio, contentType: 'audio/wav' });
      } catch (error) {
        finish(
          new PiperError(`Failed to read Piper output: ${error.message}`, {
            code: 'EDGE_PIPER_IO',
            statusCode: 502,
          }),
        );
      }
    });

    child.stdin.on('error', (error) => {
      if (isSettled) return;
      console.error('[piper] Failed to write text to Piper stdin:', error?.message || error);
    });
    child.stdin.end(`${text}\n`);
  });
}

function buildPiperCommand(model, outputPath, speed) {
  const scriptPath = readEnv('PIPER_SCRIPT');
  const moduleName = readEnv('PIPER_PYTHON_MODULE');
  let command;
  const args = [];

  if (scriptPath) {
    command = readEnv('PIPER_BIN', process.execPath);
    args.push(scriptPath);
  } else if (moduleName) {
    command = readEnv(
      'PIPER_BIN',
      process.platform === 'win32' ? 'python' : 'python3',
    );
    args.push('-m', moduleName);
  } else {
    command = readEnv('PIPER_BIN', 'piper');
  }

  args.push('-m', model, '-f', outputPath);

  const dataDir = readEnv('PIPER_DATA_DIR');
  if (dataDir) args.push('--data_dir', dataDir);

  const configuredScale = Number(readEnv('PIPER_LENGTH_SCALE', '1'));
  const baseScale =
    Number.isFinite(configuredScale) && configuredScale > 0 ? configuredScale : 1;
  const lengthScale = baseScale / (Number.isFinite(speed) && speed > 0 ? speed : 1);
  if (Number.isFinite(lengthScale) && lengthScale > 0) {
    args.push('--length_scale', lengthScale.toFixed(3));
  }

  const speakerId = readEnv('PIPER_SPEAKER_ID');
  if (speakerId) args.push('--speaker', speakerId);

  const sentenceSilence = readEnv('PIPER_SENTENCE_SILENCE');
  if (sentenceSilence) args.push('--sentence_silence', sentenceSilence);

  return { command, args };
}

function acquireSlot(timeoutMs) {
  const concurrency = getMaxConcurrency();
  if (activeProcesses < concurrency) {
    activeProcesses += 1;
    return Promise.resolve(() => releaseSlot());
  }
  if (waiters.length >= MAX_QUEUE_LENGTH) {
    return Promise.reject(
      new PiperError('Piper TTS queue is full, please retry later', {
        code: 'EDGE_PIPER_BUSY',
        statusCode: 503,
      }),
    );
  }
  return new Promise((resolve, reject) => {
    const waiter = { resolve, reject, timer: null };
    waiter.timer = setTimeout(() => {
      const index = waiters.indexOf(waiter);
      if (index !== -1) waiters.splice(index, 1);
      reject(
        new PiperError('Timed out waiting for a Piper TTS worker', {
          code: 'EDGE_PIPER_TIMEOUT',
          statusCode: 504,
        }),
      );
    }, Math.max(1000, Number(timeoutMs) || DEFAULT_TIMEOUT_MS));
    waiters.push(waiter);
  });
}

function releaseSlot() {
  activeProcesses = Math.max(0, activeProcesses - 1);
  const next = waiters.shift();
  if (!next) return;
  clearTimeout(next.timer);
  activeProcesses += 1;
  next.resolve(() => releaseSlot());
}

function getMaxConcurrency() {
  const configured = Number(readEnv('PIPER_MAX_CONCURRENCY', String(DEFAULT_MAX_CONCURRENCY)));
  if (Number.isFinite(configured) && configured > 0) {
    return Math.min(4, Math.floor(configured));
  }
  return DEFAULT_MAX_CONCURRENCY;
}

function sanitizeText(text) {
  return String(text ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .trim();
}

function readEnv(name, fallback = '') {
  const raw = process.env[name];
  return raw === undefined ? fallback : String(raw).trim();
}
