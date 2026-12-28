import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  detectPiperPackage,
  ensurePiperInstalled,
  ensureVoiceModel,
  getVenvPiperPath,
  getVenvPythonPath,
  PIPER_TTS_SPEC,
  PIPER_TTS_VERSION,
  resolveVoiceModelPath,
  runCommand,
  verifyEdgeTts,
  verifyPiperSynthesis,
  verifyVoiceModelIntegrity,
} from '../src/init_environment.js';

function createTempDir(prefix = 'lp-init-env-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function buildWav(sampleCount = 16) {
  const sampleRate = 16000;
  const dataBytes = sampleCount * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0, 'ascii');
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write('WAVE', 8, 'ascii');
  wav.write('fmt ', 12, 'ascii');
  wav.writeUInt32LE(16, 16, 'ascii');
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'ascii');
  wav.writeUInt32LE(dataBytes, 40);
  return wav;
}

function sendServerFrame(socket, opcode, payload) {
  const header = [];
  header.push(0x80 | opcode);
  if (payload.length < 126) {
    header.push(payload.length);
  } else if (payload.length < 65536) {
    header.push(126);
    header.push((payload.length >> 8) & 0xff);
    header.push(payload.length & 0xff);
  } else {
    header.push(127);
    const length = Buffer.alloc(8);
    length.writeBigUInt64BE(BigInt(payload.length));
    for (const byte of length) header.push(byte);
  }
  socket.write(Buffer.concat([Buffer.from(header), payload]));
}

function createFakeEdgeTtsServer() {
  const requests = [];
  const frames = [];
  const server = http.createServer((req, res) => {
    res.writeHead(426, { 'Content-Type': 'text/plain' });
    res.end('Upgrade Required');
  });

  server.on('upgrade', (req, socket) => {
    requests.push({ url: req.url, headers: req.headers });
    const key = req.headers['sec-websocket-key'];
    const accept = crypto
      .createHash('sha1')
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );

    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 2) {
        const first = buffer[0];
        const second = buffer[1];
        const opcode = first & 0x0f;
        const isMasked = (second & 0x80) !== 0;
        let length = second & 0x7f;
        let offset = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          length = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        let maskKey = null;
        if (isMasked) {
          if (buffer.length < offset + 4) return;
          maskKey = buffer.subarray(offset, offset + 4);
          offset += 4;
        }
        if (buffer.length < offset + length) return;
        const payload = Buffer.from(buffer.subarray(offset, offset + length));
        if (isMasked && maskKey) {
          for (let index = 0; index < payload.length; index += 1) {
            payload[index] ^= maskKey[index & 3];
          }
        }
        buffer = buffer.subarray(offset + length);

        if (opcode === 0x8) {
          socket.end();
          return;
        }
        if (opcode !== 0x1) continue;

        const text = payload.toString('utf8');
        frames.push(text);
        if (!text.includes('Path:ssml')) continue;

        const metadata = Buffer.from(
          'X-RequestId:test\r\nContent-Type:application/json; charset=utf-8\r\n' +
            'Path:audio.metadata\r\n\r\n{"Metadata":[]}',
          'utf8',
        );
        sendServerFrame(socket, 0x1, metadata);

        const audio = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x01, 0x02]);
        const header = Buffer.from(
          'Path:audio\r\nContent-Type:audio/mpeg\r\n',
          'utf8',
        );
        const binary = Buffer.alloc(2 + header.length + audio.length);
        binary.writeUInt16BE(header.length, 0);
        header.copy(binary, 2);
        audio.copy(binary, 2 + header.length);
        sendServerFrame(socket, 0x2, binary);

        const turnEnd = Buffer.from(
          'X-RequestId:test\r\nPath:turn.end\r\n\r\n',
          'utf8',
        );
        sendServerFrame(socket, 0x1, turnEnd);
      }
    });
  });

  return { server, requests, frames };
}

test('platform paths and voice model path resolution', () => {
  assert.equal(
    getVenvPythonPath('/opt/piper/venv', 'linux'),
    path.join('/opt/piper/venv', 'bin', 'python'),
  );
  assert.equal(
    getVenvPythonPath('C:\\piper\\venv', 'win32'),
    path.join('C:\\piper\\venv', 'Scripts', 'python.exe'),
  );
  assert.equal(
    getVenvPiperPath('/opt/piper/venv', 'linux'),
    path.join('/opt/piper/venv', 'bin', 'piper'),
  );
  assert.equal(
    getVenvPiperPath('C:\\piper\\venv', 'win32'),
    path.join('C:\\piper\\venv', 'Scripts', 'piper.exe'),
  );

  const dir = createTempDir();
  try {
    assert.equal(
      resolveVoiceModelPath({ voicesDir: dir, voiceModel: 'en_US-lessac-medium' }),
      path.join(dir, 'en_US-lessac-medium.onnx'),
    );
    const explicit = path.join(dir, 'custom.onnx');
    assert.equal(
      resolveVoiceModelPath({ voicesDir: '/ignored', voiceModel: explicit }),
      path.resolve(explicit),
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('runCommand captures output, forwards lines, supports stdin input, errors and timeouts', async () => {
  const lines = [];
  const success = await runCommand(
    process.execPath,
    ['-e', "process.stdout.write('line-1\\nline-2\\n'); process.stderr.write('err-line\\n')"],
    { onLine: (line) => lines.push(line) },
  );
  assert.equal(success.code, 0);
  assert.equal(success.timedOut, false);
  assert.ok(success.stdout.includes('line-1'));
  assert.ok(success.stderr.includes('err-line'));
  assert.ok(lines.includes('line-1'));
  assert.ok(lines.includes('line-2'));
  assert.ok(lines.includes('err-line'));

  const echoed = await runCommand(
    process.execPath,
    [
      '-e',
      "let data = ''; process.stdin.on('data', (chunk) => { data += chunk; }); process.stdin.on('end', () => { process.stdout.write(data.trim()); });",
    ],
    { input: 'hello-piper\n' },
  );
  assert.equal(echoed.code, 0);
  assert.equal(echoed.stdout, 'hello-piper');

  const missing = await runCommand('lp-definitely-missing-binary', ['--version'], {
    timeoutMs: 3000,
  });
  assert.equal(missing.code, -1);
  assert.ok(missing.error);
  assert.equal(missing.error.code, 'ENOENT');

  const startedAt = Date.now();
  const timedOut = await runCommand(
    process.execPath,
    ['-e', 'setInterval(() => {}, 1000);'],
    { timeoutMs: 1000 },
  );
  assert.equal(timedOut.timedOut, true);
  assert.equal(timedOut.code, -1);
  assert.ok(Date.now() - startedAt < 6000);
});

test('detectPiperPackage parses module probe and pip show version', async () => {
  const calls = [];
  const successRun = async (command, args) => {
    calls.push({ command, args });
    if (args.includes('-c')) {
      return { code: 0, stdout: 'piper_tts\n', stderr: '', timedOut: false };
    }
    return {
      code: 0,
      stdout: 'Name: piper-tts\nVersion: 1.9.2\nLocation: /venv/site-packages\n',
      stderr: '',
      timedOut: false,
    };
  };
  const success = await detectPiperPackage('/venv/bin/python', { run: successRun });
  assert.deepEqual(success, {
    installed: true,
    version: '1.9.2',
    module: 'piper_tts',
  });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].args, ['-m', 'pip', 'show', 'piper-tts']);

  // Legacy installs expose `piper` and may not respond to the module probe.
  const legacyRun = async (command, args) => {
    if (args.includes('-c')) {
      return { code: 0, stdout: 'piper\n', stderr: '', timedOut: false };
    }
    return { code: 0, stdout: 'Version: 1.2.0\n', stderr: '', timedOut: false };
  };
  assert.deepEqual(await detectPiperPackage('/venv/bin/python', { run: legacyRun }), {
    installed: true,
    version: '1.2.0',
    module: 'piper',
  });

  const pipOnlyRun = async (command, args) => {
    if (args.includes('-c')) {
      return { code: 1, stdout: '', stderr: 'not found', timedOut: false };
    }
    return { code: 0, stdout: 'Version: 1.9.2\n', stderr: '', timedOut: false };
  };
  assert.deepEqual(await detectPiperPackage('/venv/bin/python', { run: pipOnlyRun }), {
    installed: true,
    version: '1.9.2',
    module: '',
  });

  const noneRun = async () => ({
    code: 1,
    stdout: '',
    stderr: 'missing',
    timedOut: false,
  });
  assert.deepEqual(await detectPiperPackage('/venv/bin/python', { run: noneRun }), {
    installed: false,
    version: '',
    module: '',
  });
});

test('verifyPiperSynthesis runs the venv module, validates WAV and cleans up', async () => {
  const dir = createTempDir();
  try {
    const voicesDir = path.join(dir, 'voices');
    fs.mkdirSync(voicesDir, { recursive: true });
    fs.writeFileSync(path.join(voicesDir, 'en_US-lessac-medium.onnx'), 'model');
    const config = {
      venvDir: path.join(dir, 'venv'),
      voicesDir,
      voiceModel: 'en_US-lessac-medium',
    };
    const detect = async () => ({
      installed: true,
      version: '1.9.2',
      module: 'piper_tts',
    });

    const captured = {};
    const logs = [];
    const ok = await verifyPiperSynthesis(
      config,
      (line) => logs.push(line),
      {
        detect,
        run: async (command, args, options) => {
          captured.command = command;
          captured.args = args;
          captured.options = options;
          const outputIndex = args.indexOf('-f');
          const outputPath = args[outputIndex + 1];
          captured.outputPath = outputPath;
          fs.writeFileSync(outputPath, buildWav());
          return { code: 0, stdout: '', stderr: '', timedOut: false };
        },
      },
    );
    assert.equal(ok.ok, true);
    assert.equal(ok.module, 'piper_tts');
    assert.equal(ok.version, '1.9.2');
    assert.ok(ok.bytes > 44);
    assert.equal(captured.command, getVenvPythonPath(config.venvDir));
    assert.deepEqual(captured.args.slice(0, 2), ['-m', 'piper_tts']);
    assert.ok(captured.args.includes('--data_dir'));
    assert.ok(captured.args.includes(path.join(voicesDir, 'en_US-lessac-medium.onnx')));
    assert.ok(captured.options.input.includes('Piper voice test'));
    assert.equal(captured.options.onLine, logs ? captured.options.onLine : null);
    assert.ok(logs.some((line) => line.includes('Piper 语音合成验证通过')));
    assert.equal(fs.existsSync(captured.outputPath), false);

    // Non-zero exit code.
    await assert.rejects(
      verifyPiperSynthesis(config, () => {}, {
        detect,
        run: async () => ({
          code: 1,
          stdout: '',
          stderr: 'boom',
          timedOut: false,
        }),
      }),
      /Piper 语音合成验证失败/,
    );

    // Exit code 0 but no output file.
    await assert.rejects(
      verifyPiperSynthesis(config, () => {}, {
        detect,
        run: async () => ({ code: 0, stdout: '', stderr: '', timedOut: false }),
      }),
      /未生成有效的 WAV/,
    );

    // Output file is not a WAV.
    await assert.rejects(
      verifyPiperSynthesis(config, () => {}, {
        detect,
        run: async (command, args) => {
          const outputPath = args[args.indexOf('-f') + 1];
          fs.writeFileSync(outputPath, Buffer.alloc(128, 0x41));
          return { code: 0, stdout: '', stderr: '', timedOut: false };
        },
      }),
      /不是有效的 WAV/,
    );

    // No importable Piper module.
    await assert.rejects(
      verifyPiperSynthesis(config, () => {}, {
        detect: async () => ({ installed: false, version: '', module: '' }),
        run: async () => {
          throw new Error('should not be called');
        },
      }),
      /未能检测到 piper 模块/,
    );

    // Missing voice model.
    await assert.rejects(
      verifyPiperSynthesis(
        { ...config, voiceModel: 'en_US-missing-medium' },
        () => {},
        {
          detect,
          run: async () => {
            throw new Error('should not be called');
          },
        },
      ),
      /找不到 Piper 音色模型文件/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ensureVoiceModel reuses existing models and rejects missing explicit files', async () => {
  const dir = createTempDir();
  try {
    const voicesDir = path.join(dir, 'voices');
    fs.mkdirSync(voicesDir, { recursive: true });
    const modelFile = path.join(voicesDir, 'en_US-lessac-medium.onnx');
    const modelContent = Buffer.from('model');
    fs.writeFileSync(modelFile, modelContent);
    const manifest = {
      'en_US-lessac-medium': {
        sha256: crypto.createHash('sha256').update(modelContent).digest('hex'),
        bytes: modelContent.length,
      },
    };
    const logs = [];
    const reused = await ensureVoiceModel(
      {
        venvDir: path.join(dir, 'venv'),
        voicesDir,
        voiceModel: 'en_US-lessac-medium',
      },
      (line) => logs.push(line),
      { modelManifest: manifest },
    );
    assert.equal(reused.downloaded, false);
    assert.equal(reused.modelPath, modelFile);
    assert.ok(logs.some((line) => line.includes('SHA-256 校验通过')));
    assert.ok(logs.some((line) => line.includes('音色模型已存在')));

    // A tampered or corrupted existing model is rejected.
    await assert.rejects(
      ensureVoiceModel(
        {
          venvDir: path.join(dir, 'venv'),
          voicesDir,
          voiceModel: 'en_US-lessac-medium',
        },
        () => {},
        {
          modelManifest: {
            'en_US-lessac-medium': { sha256: '0'.repeat(64), bytes: modelContent.length },
          },
        },
      ),
      /SHA-256 校验失败/,
    );

    // Unknown voices fall back to the MD5 digest from the official index.
    const otherFile = path.join(voicesDir, 'en_US-other-medium.onnx');
    const otherContent = Buffer.from('other-model');
    fs.writeFileSync(otherFile, otherContent);
    const otherMd5 = crypto.createHash('md5').update(otherContent).digest('hex');
    const otherLogs = [];
    const other = await ensureVoiceModel(
      {
        venvDir: path.join(dir, 'venv'),
        voicesDir,
        voiceModel: 'en_US-other-medium',
      },
      (line) => otherLogs.push(line),
      {
        fetch: async () => ({
          ok: true,
          status: 200,
          json: async () => ({
            'en_US-other-medium': {
              files: {
                'en/en_US/other/medium/en_US-other-medium.onnx': { md5_digest: otherMd5 },
              },
            },
          }),
        }),
      },
    );
    assert.equal(other.downloaded, false);
    assert.ok(otherLogs.some((line) => line.includes('MD5 校验通过')));

    // Missing index metadata fails closed.
    await assert.rejects(
      verifyVoiceModelIntegrity(otherFile, 'en_US-missing-medium', () => {}, {
        fetch: async () => ({ ok: true, status: 200, json: async () => ({}) }),
      }),
      /未找到音色 en_US-missing-medium 的官方校验信息/,
    );
    await assert.rejects(
      verifyVoiceModelIntegrity(otherFile, 'en_US-other-medium', () => {}, {
        fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }),
      }),
      /无法获取 Piper 音色索引/,
    );

    const explicit = await ensureVoiceModel(
      {
        venvDir: path.join(dir, 'venv'),
        voicesDir,
        voiceModel: modelFile,
      },
      () => {},
    );
    assert.equal(explicit.downloaded, false);
    assert.equal(explicit.modelPath, path.resolve(modelFile));

    await assert.rejects(
      ensureVoiceModel(
        {
          venvDir: path.join(dir, 'venv'),
          voicesDir,
          voiceModel: path.join(dir, 'missing.onnx'),
        },
        () => {},
      ),
      /找不到指定的 Piper 模型文件/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ensurePiperInstalled pins piper-tts version and rejects mismatches', async () => {
  const dir = createTempDir();
  try {
    const config = { venvDir: path.join(dir, 'venv') };

    // Already on the pinned version: no pip invocation.
    const skipCalls = [];
    const skipped = await ensurePiperInstalled(config, () => {}, {
      detect: async () => ({ installed: true, version: PIPER_TTS_VERSION, module: 'piper_tts' }),
      run: async (command, args) => {
        skipCalls.push(args);
        return { code: 0, stdout: '', stderr: '', timedOut: false };
      },
    });
    assert.equal(skipped.installed, false);
    assert.equal(skipCalls.length, 0);

    // Older versions trigger a pinned install and version re-check.
    const installCalls = [];
    const logs = [];
    let detectCount = 0;
    const upgraded = await ensurePiperInstalled(
      config,
      (line) => logs.push(line),
      {
        detect: async () => {
          detectCount += 1;
          return detectCount === 1
            ? { installed: true, version: '1.2.0', module: 'piper' }
            : { installed: true, version: PIPER_TTS_VERSION, module: 'piper_tts' };
        },
        run: async (command, args) => {
          installCalls.push({ command, args });
          return { code: 0, stdout: '', stderr: '', timedOut: false };
        },
      },
    );
    assert.equal(upgraded.installed, true);
    assert.equal(upgraded.version, PIPER_TTS_VERSION);
    assert.equal(installCalls.length, 1);
    assert.ok(installCalls[0].args.includes(PIPER_TTS_SPEC));
    assert.equal(installCalls[0].args.includes('--upgrade'), false);
    assert.ok(logs.some((line) => line.includes(PIPER_TTS_SPEC)));

    // An install that reports another version is rejected.
    await assert.rejects(
      ensurePiperInstalled(config, () => {}, {
        detect: async () => ({ installed: true, version: '1.9.1', module: 'piper_tts' }),
        run: async () => ({ code: 0, stdout: '', stderr: '', timedOut: false }),
      }),
      /piper-tts 版本校验失败/,
    );

    // pip failures surface with their output.
    await assert.rejects(
      ensurePiperInstalled(config, () => {}, {
        detect: async () => ({ installed: false, version: '', module: '' }),
        run: async () => ({ code: 1, stdout: '', stderr: 'network down', timedOut: false }),
      }),
      /安装 piper-tts 失败/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('verifyEdgeTts succeeds against a fake Edge endpoint and reports failures', async () => {
  const fake = createFakeEdgeTtsServer();
  await new Promise((resolve) => fake.server.listen(0, '127.0.0.1', resolve));
  const port = fake.server.address().port;
  const previousWsUrl = process.env.EDGE_TTS_WS_URL;

  try {
    process.env.EDGE_TTS_WS_URL = `ws://127.0.0.1:${port}/consumer/speech/synthesize/readaloud/edge/v1`;
    const result = await verifyEdgeTts({ timeoutMs: 5000 });
    assert.equal(result.ok, true);
    assert.equal(result.voice, 'en-US-AriaNeural');
    assert.ok(result.bytes > 0);
    assert.ok(result.latencyMs >= 0);
    assert.ok(result.message.includes('Edge TTS 验证成功'));
    assert.equal(fake.requests.length, 1);
    assert.ok(fake.frames.some((frame) => frame.includes('LinguaPulse voice test')));
    assert.ok(fake.frames.some((frame) => frame.includes('Path:ssml')));

    // Unreachable endpoint → structured failure, never throws.
    process.env.EDGE_TTS_WS_URL = 'ws://127.0.0.1:1/consumer/speech/synthesize/readaloud/edge/v1';
    const failed = await verifyEdgeTts({ timeoutMs: 3000 });
    assert.equal(failed.ok, false);
    assert.equal(failed.bytes, 0);
    assert.ok(failed.message.includes('Edge TTS 验证失败'));
  } finally {
    if (previousWsUrl === undefined) delete process.env.EDGE_TTS_WS_URL;
    else process.env.EDGE_TTS_WS_URL = previousWsUrl;
    await new Promise((resolve) => fake.server.close(resolve));
  }
});
