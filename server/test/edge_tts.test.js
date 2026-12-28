import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { synthesizeEdgeSpeech, EdgeTtsError } from '../src/edge_tts.js';
import { generateSecMsGec } from '../src/edge_tts_drm.js';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const AUDIO_BYTES = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x01, 0x02]);

function buildServerFrame(opcode, payload) {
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
  return Buffer.concat([Buffer.from(header), payload]);
}

function consumeClientFrames(state, chunk, onFrame) {
  state.buffer = state.buffer.length
    ? Buffer.concat([state.buffer, chunk])
    : chunk;
  while (state.buffer.length >= 2) {
    const first = state.buffer[0];
    const second = state.buffer[1];
    const opcode = first & 0x0f;
    const isMasked = (second & 0x80) !== 0;
    let length = second & 0x7f;
    let offset = 2;
    if (length === 126) {
      if (state.buffer.length < 4) return;
      length = state.buffer.readUInt16BE(2);
      offset = 4;
    } else if (length === 127) {
      if (state.buffer.length < 10) return;
      length = Number(state.buffer.readBigUInt64BE(2));
      offset = 10;
    }
    let maskKey = null;
    if (isMasked) {
      if (state.buffer.length < offset + 4) return;
      maskKey = Buffer.from(state.buffer.subarray(offset, offset + 4));
      offset += 4;
    }
    if (state.buffer.length < offset + length) return;
    const payload = Buffer.from(state.buffer.subarray(offset, offset + length));
    if (isMasked && maskKey) {
      for (let index = 0; index < payload.length; index += 1) {
        payload[index] ^= maskKey[index & 3];
      }
    }
    state.buffer = state.buffer.subarray(offset + length);
    onFrame(opcode, payload);
  }
}

/**
 * Fake Edge TTS WebSocket server.
 *
 * Modes:
 * - `normal`: replies with audio + turn.end, closes gracefully on client close.
 * - `reset-after-close`: same reply, then sends TCP RST once the client sends
 *   its WebSocket close frame (after the client cleaned up protocol listeners).
 * - `reset-midstream`: sends audio without turn.end, then resets the socket.
 * - `reset-after-upgrade`: completes the handshake and immediately resets.
 * - `close-before-audio-once`: closes the first SSML request without audio,
 *   then serves the retry normally (mirrors edge-tts 7.4.1 behavior).
 * - `no-audio`: sends turn.end without any audio (not retried upstream).
 */
function createFakeEdgeServer(mode = 'normal') {
  const state = {
    upgradeCount: 0,
    closeFrames: 0,
    resets: 0,
    closedBeforeAudio: 0,
    serverErrors: [],
    frames: [],
    headers: [],
    sockets: new Set(),
  };

  const resetSocket = (socket) => {
    state.resets += 1;
    if (typeof socket.resetAndDestroy === 'function') {
      socket.resetAndDestroy();
    } else {
      socket.destroy();
    }
  };

  const sendAudio = (socket) => {
    const metadata = Buffer.from(
      'X-RequestId:test\r\nContent-Type:application/json; charset=utf-8\r\n' +
        'Path:audio.metadata\r\n\r\n{"Metadata":[]}',
      'utf8',
    );
    socket.write(buildServerFrame(0x1, metadata));

    const header = Buffer.from(
      'Path:audio\r\nContent-Type:audio/mpeg\r\n',
      'utf8',
    );
    const binary = Buffer.alloc(2 + header.length + AUDIO_BYTES.length);
    binary.writeUInt16BE(header.length, 0);
    header.copy(binary, 2);
    AUDIO_BYTES.copy(binary, 2 + header.length);
    socket.write(buildServerFrame(0x2, binary));
  };

  const server = http.createServer((req, res) => {
    res.writeHead(426, { 'Content-Type': 'text/plain' });
    res.end('Upgrade Required');
  });

  server.on('upgrade', (req, socket) => {
    state.upgradeCount += 1;
    state.headers.push(req.headers);
    state.sockets.add(socket);
    socket.on('close', () => state.sockets.delete(socket));
    socket.on('error', (error) => {
      state.serverErrors.push(error);
    });

    const key = req.headers['sec-websocket-key'];
    const accept = crypto
      .createHash('sha1')
      .update(`${key}${WS_GUID}`)
      .digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );

    if (mode === 'reset-after-upgrade') {
      setImmediate(() => resetSocket(socket));
    }

    const parserState = { buffer: Buffer.alloc(0) };
    socket.on('data', (chunk) => {
      consumeClientFrames(parserState, chunk, (opcode, payload) => {
        if (opcode === 0x8) {
          state.closeFrames += 1;
          if (mode === 'reset-after-close') {
            resetSocket(socket);
          } else if (!socket.destroyed) {
            socket.end();
          }
          return;
        }
        if (opcode !== 0x1) return;
        const text = payload.toString('utf8');
        state.frames.push(text);
        if (!text.includes('Path:ssml')) return;

        if (mode === 'reset-midstream') {
          sendAudio(socket);
          setImmediate(() => resetSocket(socket));
          return;
        }

        if (mode === 'close-before-audio-once' && state.closedBeforeAudio < 1) {
          state.closedBeforeAudio += 1;
          socket.end();
          return;
        }

        if (mode === 'no-audio') {
          const turnEndOnly = Buffer.from(
            'X-RequestId:test\r\nPath:turn.end\r\n\r\n',
            'utf8',
          );
          socket.write(buildServerFrame(0x1, turnEndOnly));
          return;
        }

        sendAudio(socket);
        const turnEnd = Buffer.from(
          'X-RequestId:test\r\nPath:turn.end\r\n\r\n',
          'utf8',
        );
        socket.write(buildServerFrame(0x1, turnEnd));
      });
    });
  });

  async function listen() {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return server.address().port;
  }

  async function close() {
    for (const socket of state.sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
  }

  return { server, state, listen, close };
}

async function waitFor(predicate, timeoutMs = 2000) {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('Timed out waiting for test condition');
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

function captureConsoleError() {
  const original = console.error;
  const logs = [];
  console.error = (...args) => {
    logs.push(
      args
        .map((arg) => (arg instanceof Error ? arg.message : String(arg)))
        .join(' '),
    );
  };
  return {
    logs,
    restore() {
      console.error = original;
    },
  };
}

function wsUrl(port) {
  return `ws://127.0.0.1:${port}/consumer/speech/synthesize/readaloud/edge/v1`;
}

test('synthesizeEdgeSpeech succeeds against a healthy fake Edge TTS server', async () => {
  const fake = createFakeEdgeServer('normal');
  const port = await fake.listen();
  try {
    const result = await synthesizeEdgeSpeech({
      text: 'Hello, this is a LinguaPulse voice test.',
      voice: 'en-US-AriaNeural',
      wsUrl: wsUrl(port),
      timeoutMs: 5000,
    });
    assert.equal(result.contentType, 'audio/mpeg');
    assert.deepEqual(result.audio, AUDIO_BYTES);
    assert.equal(fake.state.upgradeCount, 1);
    assert.ok(fake.state.frames.some((frame) => frame.includes('Path:ssml')));
    await waitFor(() => fake.state.closeFrames >= 1);
  } finally {
    await fake.close();
  }
});

test('synthesizeEdgeSpeech survives ECONNRESET after response socket cleanup', async () => {
  const fake = createFakeEdgeServer('reset-after-close');
  const port = await fake.listen();
  const captured = captureConsoleError();
  try {
    const result = await synthesizeEdgeSpeech({
      text: 'Hello, this is a LinguaPulse voice test.',
      voice: 'en-US-AriaNeural',
      wsUrl: wsUrl(port),
      timeoutMs: 5000,
    });
    assert.deepEqual(result.audio, AUDIO_BYTES);
    await waitFor(() => fake.state.resets >= 1);
    await waitFor(() =>
      captured.logs.some((line) =>
        line.includes('[edge-tts] Socket error guard caught'),
      ),
    );
  } finally {
    captured.restore();
    await fake.close();
  }
});

test('synthesizeEdgeSpeech turns a mid-stream ECONNRESET into EdgeTtsError', async () => {
  const fake = createFakeEdgeServer('reset-midstream');
  const port = await fake.listen();
  const captured = captureConsoleError();
  try {
    await assert.rejects(
      synthesizeEdgeSpeech({
        text: 'Hello, this is a LinguaPulse voice test.',
        voice: 'en-US-AriaNeural',
        wsUrl: wsUrl(port),
        timeoutMs: 5000,
      }),
      (error) => {
        assert.ok(error instanceof EdgeTtsError);
        assert.equal(error.code, 'EDGE_TTS_NETWORK');
        return true;
      },
    );
    await waitFor(() => fake.state.resets >= 1);
  } finally {
    captured.restore();
    await fake.close();
  }
});

test('synthesizeEdgeSpeech rejects cleanly when peer resets right after upgrade', async () => {
  const fake = createFakeEdgeServer('reset-after-upgrade');
  const port = await fake.listen();
  const captured = captureConsoleError();
  try {
    await assert.rejects(
      synthesizeEdgeSpeech({
        text: 'Hello, this is a LinguaPulse voice test.',
        voice: 'en-US-AriaNeural',
        wsUrl: wsUrl(port),
        timeoutMs: 2000,
      }),
      (error) => {
        assert.ok(error instanceof EdgeTtsError);
        assert.equal(error.code, 'EDGE_TTS_NETWORK');
        return true;
      },
    );
    await waitFor(() => fake.state.resets >= 1);
  } finally {
    captured.restore();
    await fake.close();
  }
});

test('synthesizeEdgeSpeech retries when Edge closes before audio and sends upstream headers', async () => {
  const fake = createFakeEdgeServer('close-before-audio-once');
  const port = await fake.listen();
  try {
    const result = await synthesizeEdgeSpeech({
      text: 'Hello retry',
      voice: 'en-US-AriaNeural',
      wsUrl: wsUrl(port),
      timeoutMs: 7000,
    });
    assert.deepEqual(result.audio, AUDIO_BYTES);
    assert.equal(fake.state.upgradeCount, 2);
    assert.equal(fake.state.closedBeforeAudio, 1);
    assert.equal(
      fake.state.headers[0]['accept-encoding'],
      'gzip, deflate, br, zstd',
    );
  } finally {
    await fake.close();
  }
});

test('synthesizeEdgeSpeech does not retry a clean turn.end without audio', async () => {
  const fake = createFakeEdgeServer('no-audio');
  const port = await fake.listen();
  try {
    await assert.rejects(
      synthesizeEdgeSpeech({
        text: 'Hello silent turn',
        voice: 'en-US-AriaNeural',
        wsUrl: wsUrl(port),
        timeoutMs: 5000,
      }),
      (error) => {
        assert.ok(error instanceof EdgeTtsError);
        assert.equal(error.code, 'EDGE_NO_AUDIO');
        return true;
      },
    );
    assert.equal(fake.state.upgradeCount, 1);
  } finally {
    await fake.close();
  }
});

test('synthesizeEdgeSpeech rejects multi-byte text above 4096 escaped bytes before connecting', async () => {
  const fake = createFakeEdgeServer('normal');
  const port = await fake.listen();
  try {
    await assert.rejects(
      synthesizeEdgeSpeech({
        text: '你'.repeat(1400),
        voice: 'en-US-AriaNeural',
        wsUrl: wsUrl(port),
        timeoutMs: 2000,
      }),
      (error) => {
        assert.ok(error instanceof EdgeTtsError);
        assert.equal(error.code, 'EDGE_TEXT_TOO_LONG');
        return true;
      },
    );
    assert.equal(fake.state.upgradeCount, 0);
  } finally {
    await fake.close();
  }
});

test('Sec-MS-GEC v2 token matches upstream edge-tts 7.4.3 reference vectors', () => {
  assert.equal(
    generateSecMsGec(1700000000),
    '2CD23A2CA0B2595A-F3C846C370E05F9CC83ACC5F995C5F5D87A4D0F14CE8936A0F902E64099E38A2',
  );
  assert.equal(
    generateSecMsGec(1766840000.5),
    'CC6E8CEBA63057C9-15784E63D44C8084D0B88B743F2EDB8AFD8A93FC7ADDC39D054B4DF45A4DFAFB',
  );
  assert.equal(
    generateSecMsGec(1798282345),
    'BA76EE2EF9B82862-BB4FA16ADB10389AC55BEC6BB2BD0DC8042DDC27CC04C0D262B76270C5CE1AB8',
  );
});

test('synthesizeEdgeSpeech rejects WAV/PCM/OGG formats before opening a socket', async () => {
  const fake = createFakeEdgeServer('normal');
  const port = await fake.listen();
  try {
    for (const format of ['wav', 'pcm', 'opus', 'aac', 'flac']) {
      await assert.rejects(
        synthesizeEdgeSpeech({
          text: 'Hello world',
          voice: 'en-US-AriaNeural',
          format,
          wsUrl: wsUrl(port),
          timeoutMs: 2000,
        }),
        (error) => {
          assert.ok(error instanceof EdgeTtsError);
          assert.equal(error.code, 'EDGE_UNSUPPORTED_FORMAT');
          assert.match(error.message, /only supports response_format: mp3, webm/);
          return true;
        },
      );
    }
    assert.equal(fake.state.upgradeCount, 0);
  } finally {
    await fake.close();
  }
});

test('synthesizeEdgeSpeech requests WebM/Opus for response_format webm', async () => {
  const fake = createFakeEdgeServer('normal');
  const port = await fake.listen();
  try {
    const result = await synthesizeEdgeSpeech({
      text: 'Hello world',
      voice: 'en-US-AriaNeural',
      format: 'webm',
      wsUrl: wsUrl(port),
      timeoutMs: 5000,
    });
    assert.equal(result.contentType, 'audio/webm');
    assert.deepEqual(result.audio, AUDIO_BYTES);
    const configFrame = fake.state.frames.find((frame) =>
      frame.includes('Path:speech.config'),
    );
    assert.ok(configFrame);
    assert.ok(configFrame.includes('"outputFormat":"webm-24khz-16bit-mono-opus"'));
    await waitFor(() => fake.state.closeFrames >= 1);
  } finally {
    await fake.close();
  }
});