/**
 * Python / Piper environment detection and preparation for the web installer.
 *
 * Every command is spawned with an argument array (never a shell string) and
 * bounded by a timeout, so user-provided paths cannot inject shell commands.
 * The functions here are used both by page 2 ("环境准备") and by the final
 * initialization job on page 5.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { synthesizeEdgeSpeech } from './edge_tts.js';

const MAX_CAPTURE_CHARS = 20000;
const MAX_LOG_LINE_CHARS = 400;
const PIP_INSTALL_TIMEOUT_MS = 300000;
const VOICE_DOWNLOAD_TIMEOUT_MS = 300000;
const PIPER_VERIFY_TIMEOUT_MS = 60000;
const EDGE_VERIFY_TIMEOUT_MS = 15000;
const EDGE_VERIFY_TEXT = 'Hello, this is a LinguaPulse voice test.';
const EDGE_VERIFY_VOICE = 'en-US-AriaNeural';
const PIPER_VERIFY_TEXT = 'Hello, this is a Piper voice test.';
const PIPER_MODULE_CANDIDATES = ['piper_tts', 'piper'];

/**
 * Pinned Piper package version installed by the wizard. Pinning prevents a
 * compromised or unexpectedly changed upstream release from being pulled in
 * silently on the production host.
 */
export const PIPER_TTS_VERSION = '1.9.2';
export const PIPER_TTS_SPEC = `piper-tts==${PIPER_TTS_VERSION}`;
const PIPER_VOICES_INDEX_URL =
  'https://huggingface.co/rhasspy/piper-voices/resolve/main/voices.json';

/**
 * Known-good digests for the default voice models. `sha256` comes from the
 * HuggingFace LFS object id and is checked locally without any network call.
 * Voices not listed here are verified against the MD5 digest published in the
 * official piper-voices `voices.json` index.
 */
export const PIPER_MODEL_MANIFEST = Object.freeze({
  'en_US-lessac-medium': Object.freeze({
    sha256: '5efe09e69902187827af646e1a6e9d269dee769f9877d17b16b1b46eeaaf019f',
    bytes: 63201294,
  }),
});

const PIPER_MODULE_PROBE = [
  'import importlib.util, sys',
  "for name in ('piper_tts', 'piper'):",
  '    if importlib.util.find_spec(name):',
  '        print(name)',
  '        sys.exit(0)',
  'sys.exit(1)',
].join('\n');

/**
 * Returns the Python executable path inside a virtual environment.
 *
 * @param {string} venvDir
 * @param {NodeJS.Platform} [platform]
 * @returns {string}
 */
export function getVenvPythonPath(venvDir, platform = process.platform) {
  return platform === 'win32'
    ? path.join(venvDir, 'Scripts', 'python.exe')
    : path.join(venvDir, 'bin', 'python');
}

/**
 * Returns the Piper console script path inside a virtual environment.
 *
 * @param {string} venvDir
 * @param {NodeJS.Platform} [platform]
 * @returns {string}
 */
export function getVenvPiperPath(venvDir, platform = process.platform) {
  return platform === 'win32'
    ? path.join(venvDir, 'Scripts', 'piper.exe')
    : path.join(venvDir, 'bin', 'piper');
}

/**
 * Runs a command without a shell and captures bounded stdout/stderr output.
 *
 * @param {string} command
 * @param {string[]} args
 * @param {{ timeoutMs?: number, cwd?: string, input?: string, onLine?: (line: string) => void }} [options]
 * @returns {Promise<{ code: number, stdout: string, stderr: string, timedOut: boolean, error?: Error }>}
 */
export function runCommand(command, args, options = {}) {
  const timeoutMs = Math.max(1000, Number(options.timeoutMs) || 120000);
  const onLine = typeof options.onLine === 'function' ? options.onLine : null;
  const hasInput = options.input !== undefined;

  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, {
        cwd: options.cwd,
        windowsHide: true,
        stdio: [hasInput ? 'pipe' : 'ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      resolve({
        code: -1,
        stdout: '',
        stderr: '',
        timedOut: false,
        error: error instanceof Error ? error : new Error(String(error)),
      });
      return;
    }

    let stdout = '';
    let stderr = '';
    let isSettled = false;
    let timedOut = false;
    const partial = { stdout: '', stderr: '' };

    const forwardLines = (streamName, chunk) => {
      if (!onLine) return;
      const text = partial[streamName] + chunk.toString('utf8');
      const lines = text.split(/\r?\n/);
      partial[streamName] = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed) onLine(trimmed.slice(0, MAX_LOG_LINE_CHARS));
      }
    };

    const appendCapture = (streamName, chunk) => {
      const text = chunk.toString('utf8');
      if (streamName === 'stdout') {
        if (stdout.length < MAX_CAPTURE_CHARS) {
          stdout += text.slice(0, MAX_CAPTURE_CHARS - stdout.length);
        }
      } else if (stderr.length < MAX_CAPTURE_CHARS) {
        stderr += text.slice(0, MAX_CAPTURE_CHARS - stderr.length);
      }
    };

    const finish = (result) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      if (onLine) {
        for (const streamName of ['stdout', 'stderr']) {
          const remaining = partial[streamName].trim();
          if (remaining) onLine(remaining.slice(0, MAX_LOG_LINE_CHARS));
        }
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch (error) {
        console.error(
          '[init-env] Failed to kill timed out command:',
          error?.message || error,
        );
      }
      finish({ code: -1, stdout, stderr, timedOut: true });
    }, timeoutMs);

    child.stdout?.on('data', (chunk) => {
      appendCapture('stdout', chunk);
      forwardLines('stdout', chunk);
    });
    child.stderr?.on('data', (chunk) => {
      appendCapture('stderr', chunk);
      forwardLines('stderr', chunk);
    });
    const reportStreamError = (streamName) => (error) => {
      console.error(
        `[init-env] ${streamName} stream error:`,
        error?.message || error,
      );
    };
    child.stdout?.on('error', reportStreamError('stdout'));
    child.stderr?.on('error', reportStreamError('stderr'));
    child.on('error', (error) => {
      finish({ code: -1, stdout, stderr, timedOut, error });
    });
    child.on('close', (code, signal) => {
      finish({
        code: typeof code === 'number' ? code : -1,
        stdout,
        stderr,
        timedOut,
        signal: signal || undefined,
      });
    });
    if (hasInput) {
      child.stdin?.on('error', (error) => {
        console.error('[init-env] Failed to write command input:', error?.message || error);
      });
      child.stdin?.end(String(options.input));
    }
  });
}

function summarizeCommandOutput(result) {
  if (result.timedOut) return '命令执行超时';
  if (result.error) return result.error.message;
  const text = `${result.stderr || ''}\n${result.stdout || ''}`.trim();
  if (!text) return `退出码 ${result.code}`;
  return text.split(/\r?\n/).slice(-4).join(' | ').slice(0, 400);
}

function parseVersionOutput(result) {
  const text = `${result.stdout || ''}\n${result.stderr || ''}`.trim();
  return text.split(/\r?\n/)[0]?.trim().slice(0, 120) || '';
}

function parsePipShowVersion(stdout) {
  const match = String(stdout || '').match(/^Version:\s*(\S+)/m);
  return match ? match[1] : '';
}

/**
 * Resolves the on-disk `.onnx` model path for the configured voice model.
 *
 * @param {{ voicesDir: string, voiceModel: string }} config
 * @returns {string}
 */
export function resolveVoiceModelPath(config) {
  return config.voiceModel.endsWith('.onnx')
    ? path.resolve(config.voiceModel)
    : path.join(config.voicesDir, `${config.voiceModel}.onnx`);
}

/**
 * Performs a real synthesis round-trip against the built-in Microsoft Edge TTS
 * endpoint to prove the cloud host can reach it and produce audio.
 *
 * @param {{ voice?: string, timeoutMs?: number }} [options]
 * @returns {Promise<{ ok: boolean, voice: string, latencyMs: number, bytes: number, message: string }>}
 */
export async function verifyEdgeTts(options = {}) {
  const voice = options.voice || EDGE_VERIFY_VOICE;
  const timeoutMs = options.timeoutMs || EDGE_VERIFY_TIMEOUT_MS;
  const startedAt = Date.now();
  try {
    const result = await synthesizeEdgeSpeech({
      text: EDGE_VERIFY_TEXT,
      voice,
      speed: 1.0,
      format: 'mp3',
      timeoutMs,
    });
    const bytes = result?.audio?.length || 0;
    if (bytes <= 0) {
      throw new Error('Edge TTS 返回了空音频');
    }
    const latencyMs = Date.now() - startedAt;
    return {
      ok: true,
      voice,
      latencyMs,
      bytes,
      message: `Edge TTS 验证成功（${voice}，${bytes} 字节，${latencyMs} ms）`,
    };
  } catch (error) {
    return {
      ok: false,
      voice,
      latencyMs: Date.now() - startedAt,
      bytes: 0,
      message: `Edge TTS 验证失败：${error?.message || error}`,
    };
  }
}

/**
 * Runs the deployed Piper CLI once with a short sentence and checks that it
 * wrote a valid WAV file, proving the venv + package + voice model actually
 * work together.
 *
 * @param {{ venvDir: string, voicesDir: string, voiceModel: string }} config
 * @param {(line: string) => void} [log]
 * @returns {Promise<{ ok: boolean, modelPath: string, bytes: number, module: string }>}
 */
export async function verifyPiperSynthesis(config, log = () => {}, options = {}) {
  const venvPython = getVenvPythonPath(config.venvDir);
  const detect = typeof options.detect === 'function' ? options.detect : detectPiperPackage;
  const run = typeof options.run === 'function' ? options.run : runCommand;
  const packageInfo = await detect(venvPython, { run });
  if (!packageInfo.module) {
    throw new Error('未能检测到 piper 模块，无法验证 Piper 语音合成');
  }
  const modelPath = resolveVoiceModelPath(config);
  if (!fs.existsSync(modelPath)) {
    throw new Error(`找不到 Piper 音色模型文件：${modelPath}`);
  }

  const outputPath = path.join(
    os.tmpdir(),
    `lp-piper-verify-${process.pid}-${Date.now()}.wav`,
  );
  try {
    log(
      `执行：${venvPython} -m ${packageInfo.module} -m ${modelPath} -f ${outputPath} --data_dir ${config.voicesDir}`,
    );
    const result = await run(
      venvPython,
      [
        '-m',
        packageInfo.module,
        '-m',
        modelPath,
        '-f',
        outputPath,
        '--data_dir',
        config.voicesDir,
      ],
      {
        timeoutMs: PIPER_VERIFY_TIMEOUT_MS,
        onLine: log,
        input: `${PIPER_VERIFY_TEXT}\n`,
      },
    );
    if (result.code !== 0) {
      throw new Error(`Piper 语音合成验证失败：${summarizeCommandOutput(result)}`);
    }
    const stat = fs.existsSync(outputPath) ? fs.statSync(outputPath) : null;
    if (!stat || !stat.isFile() || stat.size <= 44) {
      throw new Error('Piper 语音合成验证失败：未生成有效的 WAV 文件');
    }
    const audio = fs.readFileSync(outputPath);
    const isWav =
      audio.length >= 12 &&
      audio[0] === 0x52 &&
      audio[1] === 0x49 &&
      audio[2] === 0x46 &&
      audio[3] === 0x46 &&
      audio[8] === 0x57 &&
      audio[9] === 0x41 &&
      audio[10] === 0x56 &&
      audio[11] === 0x45;
    if (!isWav) {
      throw new Error('Piper 语音合成验证失败：输出文件不是有效的 WAV 音频');
    }
    log(`Piper 语音合成验证通过（${audio.length} 字节，模块 ${packageInfo.module}）`);
    return {
      ok: true,
      modelPath,
      bytes: audio.length,
      module: packageInfo.module,
      version: packageInfo.version,
    };
  } finally {
    try {
      if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    } catch (error) {
      console.error(
        '[init-env] Failed to remove Piper verification output:',
        error?.message || error,
      );
    }
  }
}

/**
 * Detects whether `piper-tts` is installed in the virtual environment and
 * resolves the importable module name (current releases ship `piper_tts`;
 * old releases shipped `piper`).
 *
 * @param {string} venvPython
 * @returns {Promise<{ installed: boolean, version: string, module: string }>}
 */
export async function detectPiperPackage(venvPython, options = {}) {
  const run = typeof options.run === 'function' ? options.run : runCommand;
  const moduleProbe = await run(venvPython, ['-c', PIPER_MODULE_PROBE], {
    timeoutMs: 15000,
  });
  const module =
    moduleProbe.code === 0 &&
    PIPER_MODULE_CANDIDATES.includes(moduleProbe.stdout.trim())
      ? moduleProbe.stdout.trim()
      : '';

  const show = await run(venvPython, ['-m', 'pip', 'show', 'piper-tts'], {
    timeoutMs: 20000,
  });
  const version = show.code === 0 ? parsePipShowVersion(show.stdout) : '';
  const installed = Boolean(module) || show.code === 0;
  return { installed, version, module };
}

/**
 * Checks the configured Python interpreter, virtual environment, Piper package
 * and voice model without modifying anything.
 *
 * @param {{ pythonBin: string, venvDir: string, voicesDir: string, voiceModel: string }} config
 * @returns {Promise<object>}
 */
export async function detectEnvironment(config) {
  const venvPython = getVenvPythonPath(config.venvDir);
  const hasVenvPython = fs.existsSync(venvPython);

  const pythonResult = await runCommand(config.pythonBin, ['--version'], {
    timeoutMs: 8000,
  });
  const pythonOk = pythonResult.code === 0;
  const pythonVersion = parseVersionOutput(pythonResult);

  let venvVersion = '';
  let venvOk = false;
  if (hasVenvPython) {
    const venvResult = await runCommand(venvPython, ['--version'], {
      timeoutMs: 8000,
    });
    venvOk = venvResult.code === 0;
    venvVersion = parseVersionOutput(venvResult);
  }

  let piperInstalled = false;
  let piperVersion = '';
  let piperModule = '';
  if (venvOk) {
    const packageInfo = await detectPiperPackage(venvPython);
    piperInstalled = packageInfo.installed;
    piperVersion = packageInfo.version;
    piperModule = packageInfo.module;
  }

  const modelPath = resolveVoiceModelPath(config);
  const voiceReady = fs.existsSync(modelPath);

  return {
    platform: process.platform,
    nodeVersion: process.version,
    python: {
      bin: config.pythonBin,
      ok: pythonOk,
      version: pythonVersion,
      message: pythonOk
        ? `已检测到 ${pythonVersion || config.pythonBin}`
        : `未找到可用的 Python：${summarizeCommandOutput(pythonResult)}`,
    },
    venv: {
      dir: config.venvDir,
      pythonPath: venvPython,
      exists: hasVenvPython,
      ok: venvOk,
      version: venvVersion,
      message: venvOk
        ? `虚拟环境已就绪（${venvVersion || venvPython}）`
        : hasVenvPython
          ? '虚拟环境存在但 Python 无法运行'
          : '尚未创建虚拟环境',
    },
    piper: {
      installed: piperInstalled,
      version: piperVersion,
      module: piperModule,
      message: piperInstalled
        ? `Piper 已安装（${piperVersion || piperModule || 'piper-tts'}）`
        : '尚未安装 piper-tts',
    },
    voice: {
      model: config.voiceModel,
      path: modelPath,
      ready: voiceReady,
      message: voiceReady
        ? `音色模型已就绪：${path.basename(modelPath)}`
        : `尚未下载音色模型 ${config.voiceModel}`,
    },
  };
}

/**
 * Creates (or reuses) the Python virtual environment.
 *
 * @param {{ pythonBin: string, venvDir: string }} config
 * @param {(line: string) => void} log
 */
export async function ensureVenv(config, log) {
  const venvPython = getVenvPythonPath(config.venvDir);
  if (fs.existsSync(venvPython)) {
    const existing = await runCommand(venvPython, ['--version'], {
      timeoutMs: 8000,
      onLine: log,
    });
    if (existing.code === 0) {
      log(`复用已有虚拟环境：${config.venvDir}`);
      return { pythonPath: venvPython, created: false };
    }
    log('已有虚拟环境无法运行，正在重建…');
  }

  log(`执行：${config.pythonBin} -m venv ${config.venvDir}`);
  const result = await runCommand(
    config.pythonBin,
    [
      '-m',
      'venv',
      ...(fs.existsSync(config.venvDir) ? ['--clear'] : []),
      config.venvDir,
    ],
    { timeoutMs: 120000, onLine: log },
  );
  if (result.code !== 0) {
    const summary = summarizeCommandOutput(result);
    const permissionHint = /Permission denied/i.test(summary)
      ? '；当前用户无权写入该目录，请改用服务进程有写权限的目录（如 data/piper/venv）'
      : '';
    throw new Error(`创建 Python 虚拟环境失败：${summary}${permissionHint}`);
  }
  if (!fs.existsSync(venvPython)) {
    throw new Error(`虚拟环境创建后未找到解释器：${venvPython}`);
  }
  const verify = await runCommand(venvPython, ['--version'], {
    timeoutMs: 8000,
    onLine: log,
  });
  if (verify.code !== 0) {
    throw new Error(`虚拟环境 Python 验证失败：${summarizeCommandOutput(verify)}`);
  }
  log(`虚拟环境创建完成：${venvPython}`);
  return { pythonPath: venvPython, created: true };
}

/**
 * Installs the `piper-tts` Python package into the virtual environment when
 * it is not already available. Returns the detected module name so callers can
 * write `PIPER_PYTHON_MODULE` into `.env`.
 *
 * @param {{ venvDir: string }} config
 * @param {(line: string) => void} log
 */
export async function ensurePiperInstalled(config, log, options = {}) {
  const run = typeof options.run === 'function' ? options.run : runCommand;
  const detect =
    typeof options.detect === 'function' ? options.detect : detectPiperPackage;
  const venvPython = getVenvPythonPath(config.venvDir);
  const existing = await detect(venvPython, { run });
  if (existing.installed && existing.version === PIPER_TTS_VERSION) {
    log(`piper-tts 已安装（${existing.version}），跳过安装步骤`);
    return {
      installed: false,
      version: existing.version,
      module: existing.module,
    };
  }
  if (existing.installed) {
    log(
      `检测到 piper-tts ${existing.version || '未知版本'}，将安装锁定版本 ${PIPER_TTS_VERSION}`,
    );
  }

  log(`正在安装锁定版本的 piper-tts（pip install ${PIPER_TTS_SPEC}）…`);
  const result = await run(
    venvPython,
    [
      '-m',
      'pip',
      'install',
      '--disable-pip-version-check',
      '--no-input',
      PIPER_TTS_SPEC,
    ],
    { timeoutMs: PIP_INSTALL_TIMEOUT_MS, onLine: log },
  );
  if (result.code !== 0) {
    throw new Error(`安装 piper-tts 失败：${summarizeCommandOutput(result)}`);
  }
  const verify = await detect(venvPython, { run });
  if (!verify.installed) {
    throw new Error('piper-tts 安装后仍无法检测到模块，请检查 pip 输出');
  }
  if (verify.version && verify.version !== PIPER_TTS_VERSION) {
    throw new Error(
      `piper-tts 版本校验失败：期望 ${PIPER_TTS_VERSION}，实际 ${verify.version}`,
    );
  }
  log(
    `piper-tts 安装完成（${verify.version || PIPER_TTS_VERSION}），模块：${
      verify.module || 'piper'
    }`,
  );
  return { installed: true, version: verify.version, module: verify.module };
}

/**
 * Downloads the requested Piper voice model into the voices directory when it
 * is not already present.
 *
 * @param {{ venvDir: string, voicesDir: string, voiceModel: string }} config
 * @param {(line: string) => void} log
 */
export async function ensureVoiceModel(config, log, options = {}) {
  if (config.voiceModel.endsWith('.onnx')) {
    const modelPath = path.resolve(config.voiceModel);
    if (!fs.existsSync(modelPath)) {
      throw new Error(`找不到指定的 Piper 模型文件：${modelPath}`);
    }
    log(`使用已有模型文件：${modelPath}`);
    return { modelPath, downloaded: false };
  }

  const venvPython = getVenvPythonPath(config.venvDir);
  const modelPath = resolveVoiceModelPath(config);
  if (fs.existsSync(modelPath)) {
    await verifyVoiceModelIntegrity(modelPath, config.voiceModel, log, options);
    log(`音色模型已存在：${modelPath}`);
    return { modelPath, downloaded: false };
  }

  try {
    fs.mkdirSync(config.voicesDir, { recursive: true });
  } catch (error) {
    const permissionHint = /EACCES|EPERM|Permission denied/i.test(
      error?.message || '',
    )
      ? '；当前用户无权写入该目录，请改用服务进程有写权限的目录（如 data/piper/voices）'
      : '';
    throw new Error(
      `创建音色模型目录失败（${config.voicesDir}）：${error?.message || error}${permissionHint}`,
    );
  }
  const packageInfo = await detectPiperPackage(venvPython);
  if (!packageInfo.module) {
    throw new Error('未能检测到 piper 模块，无法下载音色模型');
  }
  const downloadModule = `${packageInfo.module}.download_voices`;
  log(
    `执行：${venvPython} -m ${downloadModule} ${config.voiceModel} --data-dir ${config.voicesDir}`,
  );
  const result = await runCommand(
    venvPython,
    [
      '-m',
      downloadModule,
      config.voiceModel,
      '--data-dir',
      config.voicesDir,
    ],
    { timeoutMs: VOICE_DOWNLOAD_TIMEOUT_MS, onLine: log },
  );
  if (result.code !== 0) {
    throw new Error(`下载 Piper 音色模型失败：${summarizeCommandOutput(result)}`);
  }
  if (!fs.existsSync(modelPath)) {
    throw new Error(`音色下载完成后未找到模型文件：${modelPath}`);
  }
  try {
    await verifyVoiceModelIntegrity(modelPath, config.voiceModel, log, options);
  } catch (error) {
    // Never leave an unverified download on disk for the next run to trust.
    try {
      fs.rmSync(modelPath, { force: true });
    } catch (cleanupError) {
      console.error(
        '[init-env] Failed to remove unverified voice model:',
        cleanupError?.message || cleanupError,
      );
    }
    throw error;
  }
  log(`音色模型下载完成：${modelPath}`);
  return { modelPath, downloaded: true };
}

/**
 * Verifies the integrity of a downloaded Piper voice model.
 *
 * Known default voices are checked locally against the pinned SHA-256 digest
 * in `PIPER_MODEL_MANIFEST`. Other voices are checked against the MD5 digest
 * published in the official piper-voices `voices.json` index; if no digest can
 * be obtained the model is rejected (fail closed).
 *
 * @param {string} modelPath
 * @param {string} voiceModel
 * @param {(line: string) => void} [log]
 * @param {{ fetch?: typeof fetch, modelManifest?: Record<string, { sha256?: string, bytes?: number }> }} [options]
 * @returns {Promise<{ algorithm: string, digest: string }>}
 */
export async function verifyVoiceModelIntegrity(modelPath, voiceModel, log = () => {}, options = {}) {
  const manifest = options.modelManifest || PIPER_MODEL_MANIFEST;
  const pinned = manifest[voiceModel];
  const stat = fs.statSync(modelPath);

  if (pinned?.sha256) {
    if (pinned.bytes && stat.size !== pinned.bytes) {
      throw new Error(
        `音色模型大小校验失败（${voiceModel}）：期望 ${pinned.bytes} 字节，实际 ${stat.size} 字节`,
      );
    }
    const actual = await hashFile(modelPath, 'sha256');
    if (actual !== pinned.sha256) {
      throw new Error(
        `音色模型 SHA-256 校验失败（${voiceModel}）：期望 ${pinned.sha256}，实际 ${actual}`,
      );
    }
    log(`音色模型 SHA-256 校验通过（${voiceModel}）`);
    return { algorithm: 'sha256', digest: actual };
  }

  const fetchImpl = typeof options.fetch === 'function' ? options.fetch : globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new Error(`无法校验音色模型 ${voiceModel}：当前运行环境不支持获取官方校验信息`);
  }
  const response = await fetchImpl(PIPER_VOICES_INDEX_URL, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(
      `无法获取 Piper 音色索引（HTTP ${response.status}），拒绝使用未校验的模型 ${voiceModel}`,
    );
  }
  const index = await response.json();
  const voiceEntry = index?.[voiceModel];
  const files = voiceEntry?.files;
  if (!files || typeof files !== 'object') {
    throw new Error(`未找到音色 ${voiceModel} 的官方校验信息，拒绝使用未校验的模型`);
  }
  const fileKey = Object.keys(files).find(
    (key) => key === `${voiceModel}.onnx` || key.endsWith(`/${voiceModel}.onnx`),
  );
  const expectedMd5 = String(files[fileKey]?.md5_digest || '').toLowerCase();
  if (!expectedMd5) {
    throw new Error(`音色 ${voiceModel} 缺少官方 MD5 校验值，拒绝使用未校验的模型`);
  }
  const actual = await hashFile(modelPath, 'md5');
  if (actual !== expectedMd5) {
    throw new Error(
      `音色模型 MD5 校验失败（${voiceModel}）：期望 ${expectedMd5}，实际 ${actual}`,
    );
  }
  log(`音色模型 MD5 校验通过（${voiceModel}）`);
  return { algorithm: 'md5', digest: actual };
}

function hashFile(filePath, algorithm) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash(algorithm);
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}
