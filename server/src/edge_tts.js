/**
 * Built-in Microsoft Edge TTS client.
 *
 * Speaks the Edge read-aloud WebSocket protocol directly from Node using only
 * built-in modules (https/http + crypto). This lets the cloud service
 * synthesize lesson audio without deploying or proxying to a separate
 * openai-edge-tts container. If Microsoft changes or blocks the endpoint, an
 * external upstream can still be enabled via EDGE_TTS_MODE=upstream.
 */
import crypto from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import {
  CHROMIUM_FULL_VERSION,
  SEC_MS_GEC_VERSION,
  TRUSTED_CLIENT_TOKEN,
  generateMuid,
  generateSecMsGec,
} from './edge_tts_drm.js';

const DEFAULT_WS_URL =
  'wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1';
const DEFAULT_TIMEOUT_MS = 30000;
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_MESSAGE_BYTES = 8 * 1024 * 1024;
const MAX_ERROR_BODY_CHARS = 300;
// Upstream edge-tts 7.4.1+ retries twice with exponential backoff (1s, 2s)
// when the service closes the WebSocket before sending any audio, and caps a
// single SSML text chunk at 4096 UTF-8 bytes after XML escaping.
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 1000;
const MAX_TEXT_BYTES = 4096;

const CHROMIUM_MAJOR_VERSION = CHROMIUM_FULL_VERSION.split('.')[0];
const USER_AGENT =
  `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ` +
  `(KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 ` +
  `Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`;

/**
 * Output formats the Microsoft Edge read-aloud endpoint actually accepts.
 *
 * Verified against the live service (2026-12-27): RIFF/PCM
 * (`riff-24khz-16bit-mono-pcm`), raw PCM, OGG/Opus, 16 kHz MP3 and 24 kHz
 * 96 kbps MP3 are all rejected (the service sends `turn.start` + `response`
 * and then closes the socket). Only the 24 kHz 48 kbps MP3 and WebM/Opus
 * formats below produce audio, matching the single hard-coded MP3 format used
 * by the upstream `rany2/edge-tts` client.
 */
const FORMAT_CONFIG = new Map([
  [
    'mp3',
    {
      outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
      contentType: 'audio/mpeg',
    },
  ],
  [
    'webm',
    {
      outputFormat: 'webm-24khz-16bit-mono-opus',
      contentType: 'audio/webm',
    },
  ],
]);

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

class EdgeTtsError extends Error {
  constructor(message, { code = 'EDGE_TTS_ERROR', statusCode, serverDate, retryable = false } = {}) {
    super(message);
    this.name = 'EdgeTtsError';
    this.code = code;
    this.statusCode = statusCode;
    this.serverDate = serverDate;
    this.retryable = retryable;
  }
}

/**
 * Synthesizes speech through Microsoft Edge's online read-aloud service.
 *
 * @param {{ text: string, voice: string, speed?: number, format?: string, timeoutMs?: number, wsUrl?: string }} options
 * @returns {Promise<{ audio: Buffer, contentType: string }>}
 */
export async function synthesizeEdgeSpeech({
  text,
  voice,
  speed = 1.0,
  format = 'mp3',
  timeoutMs = DEFAULT_TIMEOUT_MS,
  wsUrl = process.env.EDGE_TTS_WS_URL || DEFAULT_WS_URL,
}) {
  const formatConfig = FORMAT_CONFIG.get(String(format).toLowerCase());
  if (!formatConfig) {
    throw new EdgeTtsError(
      `Built-in Edge TTS only supports response_format: ${[...FORMAT_CONFIG.keys()].join(', ')} ` +
        `(requested: ${format}); Microsoft Edge read-aloud rejects WAV/PCM/OGG audio, ` +
        'configure Piper to serve WAV requests',
      { code: 'EDGE_UNSUPPORTED_FORMAT' },
    );
  }

  const sanitizedText = sanitizeText(text);
  if (!sanitizedText) {
    throw new EdgeTtsError('Text is empty after removing unsupported characters', {
      code: 'EDGE_EMPTY_TEXT',
    });
  }
  if (measureEdgeTextBytes(sanitizedText) > MAX_TEXT_BYTES) {
    throw new EdgeTtsError(
      `Text is too long for a single Edge TTS request (at most ${MAX_TEXT_BYTES} ` +
        'UTF-8 bytes after XML escaping)',
      { code: 'EDGE_TEXT_TOO_LONG' },
    );
  }

  const wsEndpoint = resolveWsEndpoint(wsUrl);
  const totalTimeoutMs = Math.max(3000, Number(timeoutMs) || DEFAULT_TIMEOUT_MS);
  const deadline = Date.now() + totalTimeoutMs;
  const options = {
    text: sanitizedText,
    voice,
    speed,
    outputFormat: formatConfig.outputFormat,
  };

  let lastError = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) break;
    try {
      return await synthesizeOnce(
        wsEndpoint,
        { ...options, timeoutMs: remainingMs },
        formatConfig.contentType,
      );
    } catch (error) {
      lastError = error;
      if (attempt >= MAX_RETRIES || !error.retryable) throw error;
      const backoffMs = RETRY_BASE_DELAY_MS * 2 ** attempt;
      // Never start a retry that would exceed the caller's timeout budget.
      if (Date.now() + backoffMs >= deadline) throw error;
      await delay(backoffMs);
    }
  }
  throw (
    lastError ||
    new EdgeTtsError('Edge TTS request timed out before audio completed', {
      code: 'EDGE_TTS_TIMEOUT',
    })
  );
}

/**
 * Measures the SSML text payload in UTF-8 bytes the same way upstream
 * edge-tts does before splitting: incompatible characters are replaced and
 * XML entities are escaped first.
 *
 * @param {string} text
 * @returns {number}
 */
export function measureEdgeTextBytes(text) {
  return Buffer.byteLength(escapeXml(sanitizeText(text)), 'utf8');
}

export { MAX_TEXT_BYTES };

function resolveWsEndpoint(wsUrl) {
  let parsed;
  try {
    parsed = new URL(wsUrl);
  } catch {
    throw new EdgeTtsError(`Invalid EDGE_TTS_WS_URL: ${wsUrl}`, {
      code: 'EDGE_INVALID_CONFIG',
    });
  }
  if (parsed.protocol !== 'wss:' && parsed.protocol !== 'ws:') {
    throw new EdgeTtsError(`Unsupported Edge TTS WebSocket protocol: ${parsed.protocol}`, {
      code: 'EDGE_INVALID_CONFIG',
    });
  }
  return parsed;
}

async function synthesizeOnce(wsEndpoint, options, contentType) {
  const connection = await connectWithSkewRetry(wsEndpoint, options.timeoutMs);
  try {
    return await runProtocol(connection, options, contentType);
  } catch (error) {
    safeDestroy(connection.socket);
    throw error;
  }
}

async function connectWithSkewRetry(wsEndpoint, timeoutMs) {
  let skewSeconds = 0;
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const url = buildConnectionUrl(wsEndpoint, skewSeconds);
    try {
      return await openWebSocket(url, timeoutMs);
    } catch (error) {
      lastError = error;
      if (attempt === 0 && error.statusCode === 403 && error.serverDate) {
        const serverMs = Date.parse(error.serverDate);
        if (Number.isFinite(serverMs)) {
          skewSeconds = serverMs / 1000 - Date.now() / 1000;
          continue;
        }
      }
      throw error;
    }
  }
  throw lastError;
}

function buildConnectionUrl(wsEndpoint, skewSeconds) {
  const url = new URL(wsEndpoint.toString());
  url.searchParams.set('TrustedClientToken', TRUSTED_CLIENT_TOKEN);
  url.searchParams.set('ConnectionId', crypto.randomUUID().replaceAll('-', ''));
  url.searchParams.set(
    'Sec-MS-GEC',
    generateSecMsGec(Date.now() / 1000 + skewSeconds),
  );
  url.searchParams.set('Sec-MS-GEC-Version', SEC_MS_GEC_VERSION);
  return url;
}

function openWebSocket(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const isSecure = url.protocol === 'wss:';
    const transport = isSecure ? https : http;
    const key = crypto.randomBytes(16).toString('base64');
    const expectedAccept = crypto
      .createHash('sha1')
      .update(`${key}${WS_GUID}`, 'ascii')
      .digest('base64');

    let isSettled = false;
    const finish = (error, value) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
    };

    const req = transport.request({
      protocol: isSecure ? 'https:' : 'http:',
      hostname: url.hostname,
      port: url.port || (isSecure ? 443 : 80),
      path: `${url.pathname}${url.search}`,
      method: 'GET',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': key,
        'Sec-WebSocket-Version': '13',
        Pragma: 'no-cache',
        'Cache-Control': 'no-cache',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'User-Agent': USER_AGENT,
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: `muid=${generateMuid()};`,
      },
    });

    const timer = setTimeout(() => {
      try {
        req.destroy(
          new EdgeTtsError('Edge TTS WebSocket handshake timed out', {
            code: 'EDGE_TTS_TIMEOUT',
          }),
        );
      } catch (error) {
        finish(
          new EdgeTtsError(
            `Edge TTS WebSocket timeout cleanup failed: ${error?.message || error}`,
            { code: 'EDGE_TTS_TIMEOUT' },
          ),
        );
      }
    }, timeoutMs);

    req.on('upgrade', (res, socket, head) => {
      clearTimeout(timer);
      // Node detaches the socket from the ClientRequest once it upgrades, so
      // no http module error listener remains. Keep a permanent guard attached
      // so a late ECONNRESET (e.g. after our protocol listeners are cleaned up)
      // can never crash the process with an unhandled 'error' event.
      attachSocketErrorGuard(socket);
      try {
        const accept = String(res.headers['sec-websocket-accept'] || '');
        if (accept !== expectedAccept) {
          safeDestroy(socket);
          finish(
            new EdgeTtsError('Edge TTS WebSocket handshake failed', {
              code: 'EDGE_TTS_HANDSHAKE',
            }),
          );
          return;
        }
        socket.setNoDelay(true);
        socket.setTimeout(0);
        finish(null, { socket, head });
      } catch (error) {
        safeDestroy(socket);
        finish(
          new EdgeTtsError(
            `Edge TTS WebSocket setup failed: ${error?.message || error}`,
            { code: 'EDGE_TTS_HANDSHAKE' },
          ),
        );
      }
    });

    req.on('response', (res) => {
      const chunks = [];
      let size = 0;
      res.on('data', (chunk) => {
        if (size >= MAX_ERROR_BODY_CHARS) return;
        chunks.push(chunk);
        size += chunk.length;
      });
      res.on('end', () => {
        const detail = Buffer.concat(chunks)
          .toString('utf8')
          .slice(0, MAX_ERROR_BODY_CHARS);
        finish(
          new EdgeTtsError(
            `Edge TTS upstream returned HTTP ${res.statusCode}${detail ? `: ${detail}` : ''}`,
            {
              code: 'EDGE_TTS_HTTP_ERROR',
              statusCode: res.statusCode,
              serverDate: res.headers.date,
            },
          ),
        );
      });
      res.on('aborted', () => {
        finish(
          new EdgeTtsError('Edge TTS upstream response was aborted', {
            code: 'EDGE_TTS_NETWORK',
            statusCode: res.statusCode,
          }),
        );
      });
      res.on('error', (error) => {
        finish(
          new EdgeTtsError(`Edge TTS upstream response failed: ${error.message}`, {
            code: 'EDGE_TTS_HTTP_ERROR',
            statusCode: res.statusCode,
          }),
        );
      });
    });

    req.on('error', (error) => {
      clearTimeout(timer);
      finish(
        error instanceof EdgeTtsError
          ? error
          : new EdgeTtsError(`Edge TTS connection failed: ${error.message}`, {
              code: 'EDGE_TTS_NETWORK',
            }),
      );
    });

    req.end();
  });
}

function runProtocol({ socket, head }, options, contentType) {
  return new Promise((resolve, reject) => {
    let buffer = head && head.length ? Buffer.from(head) : Buffer.alloc(0);
    let isSettled = false;
    let isTurnEnded = false;
    let fragmentOpcode = null;
    let fragmentChunks = [];
    let fragmentBytes = 0;
    const audioChunks = [];
    const receivedPaths = [];

    const timer = setTimeout(() => {
      fail(
        new EdgeTtsError('Edge TTS request timed out before audio completed', {
          code: 'EDGE_TTS_TIMEOUT',
        }),
      );
    }, options.timeoutMs);

    const cleanup = () => {
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.removeListener('close', onClose);
      socket.removeListener('error', onError);
      socket.removeListener('end', onClose);
    };

    const succeed = (audio) => {
      if (isSettled) return;
      isSettled = true;
      // Send the close frame before detaching protocol listeners; a dead
      // socket must never throw out of the event handler.
      trySendCloseFrame(socket, 1000);
      cleanup();
      resolve({ audio, contentType });
      setTimeout(() => safeDestroy(socket), 50);
    };

    const fail = (error) => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      safeDestroy(socket);
      reject(error);
    };

    const onError = (error) => {
      fail(
        new EdgeTtsError(`Edge TTS socket error: ${error.message}`, {
          code: 'EDGE_TTS_NETWORK',
        }),
      );
    };

    const onClose = () => {
      if (isSettled) return;
      if (isTurnEnded) {
        if (audioChunks.length > 0) {
          succeed(Buffer.concat(audioChunks));
          return;
        }
      }
      const hasAudio = audioChunks.length > 0;
      fail(
        new EdgeTtsError(
          hasAudio
            ? 'Edge TTS connection closed before the audio stream completed'
            : `Edge TTS connection closed before audio was received (paths: ${
                receivedPaths.join(', ') || 'none'
              })`,
          {
            code: hasAudio ? 'EDGE_AUDIO_INCOMPLETE' : 'EDGE_CLOSED_BEFORE_AUDIO',
            retryable: !hasAudio,
          },
        ),
      );
    };

    const handleTextMessage = (message) => {
      const { headers } = parseHeaderBlock(message.toString('utf8'));
      const path = headers.Path || '';
      if (path) receivedPaths.push(path);
      if (path === 'turn.end') {
        isTurnEnded = true;
        if (audioChunks.length > 0) {
          succeed(Buffer.concat(audioChunks));
        } else {
          fail(
            new EdgeTtsError('Edge TTS finished without sending any audio', {
              code: 'EDGE_NO_AUDIO',
            }),
          );
        }
      }
    };

    const handleBinaryMessage = (message) => {
      if (message.length < 2) {
        fail(
          new EdgeTtsError('Edge TTS binary message is missing the header length', {
            code: 'EDGE_PROTOCOL_ERROR',
          }),
        );
        return;
      }
      const headerLength = message.readUInt16BE(0);
      if (headerLength + 2 > message.length) {
        fail(
          new EdgeTtsError('Edge TTS binary message header is out of range', {
            code: 'EDGE_PROTOCOL_ERROR',
          }),
        );
        return;
      }
      const { headers } = parseHeaderBlock(
        message.subarray(2, 2 + headerLength).toString('utf8'),
      );
      if (headers.Path !== 'audio') return;
      const messageContentType = headers['Content-Type'] || '';
      if (messageContentType && !messageContentType.startsWith('audio/')) {
        fail(
          new EdgeTtsError(
            `Edge TTS returned unexpected audio type: ${messageContentType}`,
            { code: 'EDGE_PROTOCOL_ERROR' },
          ),
        );
        return;
      }
      const payload = message.subarray(2 + headerLength);
      if (payload.length > 0) audioChunks.push(payload);
    };

    const handleMessage = (opcode, payload) => {
      if (opcode === 0x1) handleTextMessage(payload);
      else if (opcode === 0x2) handleBinaryMessage(payload);
    };

    const handleFrame = (fin, opcode, payload) => {
      if (isSettled) return;

      if (opcode === 0x8) {
        onClose();
        return;
      }
      if (opcode === 0x9) {
        sendFrame(socket, 0xa, payload);
        return;
      }
      if (opcode === 0xa) return;

      if (opcode === 0x1 || opcode === 0x2) {
        if (fragmentOpcode !== null) {
          fail(
            new EdgeTtsError('Edge TTS sent a new data frame before finishing the previous one', {
              code: 'EDGE_PROTOCOL_ERROR',
            }),
          );
          return;
        }
        if (fin) {
          handleMessage(opcode, payload);
          return;
        }
        fragmentOpcode = opcode;
        fragmentChunks = [payload];
        fragmentBytes = payload.length;
        return;
      }

      if (opcode === 0x0) {
        if (fragmentOpcode === null) {
          fail(
            new EdgeTtsError('Edge TTS sent an unexpected continuation frame', {
              code: 'EDGE_PROTOCOL_ERROR',
            }),
          );
          return;
        }
        fragmentBytes += payload.length;
        if (fragmentBytes > MAX_MESSAGE_BYTES) {
          fail(
            new EdgeTtsError('Edge TTS message is too large', {
              code: 'EDGE_PROTOCOL_ERROR',
            }),
          );
          return;
        }
        fragmentChunks.push(payload);
        if (!fin) return;
        const message = Buffer.concat(fragmentChunks);
        const messageOpcode = fragmentOpcode;
        fragmentOpcode = null;
        fragmentChunks = [];
        fragmentBytes = 0;
        handleMessage(messageOpcode, message);
        return;
      }

      fail(
        new EdgeTtsError(`Edge TTS sent an unsupported frame (opcode ${opcode})`, {
          code: 'EDGE_PROTOCOL_ERROR',
        }),
      );
    };

    const onData = (chunk) => {
      if (isSettled) return;
      buffer = buffer.length ? Buffer.concat([buffer, chunk]) : chunk;
      try {
        while (!isSettled) {
          if (buffer.length < 2) return;
          const first = buffer[0];
          const second = buffer[1];
          const fin = (first & 0x80) !== 0;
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
            const bigLength = buffer.readBigUInt64BE(2);
            if (bigLength > BigInt(MAX_MESSAGE_BYTES)) {
              fail(
                new EdgeTtsError('Edge TTS frame is too large', {
                  code: 'EDGE_PROTOCOL_ERROR',
                }),
              );
              return;
            }
            length = Number(bigLength);
            offset = 10;
          }

          let maskKey = null;
          if (isMasked) {
            if (buffer.length < offset + 4) return;
            maskKey = buffer.subarray(offset, offset + 4);
            offset += 4;
          }
          if (buffer.length < offset + length) return;

          let payload = buffer.subarray(offset, offset + length);
          if (isMasked) payload = unmask(payload, maskKey);
          buffer = buffer.subarray(offset + length);
          handleFrame(fin, opcode, payload);
        }
      } catch (error) {
        fail(
          error instanceof EdgeTtsError
            ? error
            : new EdgeTtsError(`Edge TTS frame parsing failed: ${error.message}`, {
                code: 'EDGE_PROTOCOL_ERROR',
              }),
        );
      }
    };

    socket.on('data', onData);
    socket.on('close', onClose);
    socket.on('end', onClose);
    socket.on('error', onError);

    if (buffer.length > 0) onData(Buffer.alloc(0));
    if (isSettled) return;

    const timestamp = formatEdgeTimestamp();
    const requestId = crypto.randomUUID().replaceAll('-', '');
    const configMessage =
      `X-Timestamp:${timestamp}\r\n` +
      'Content-Type:application/json; charset=utf-8\r\n' +
      'Path:speech.config\r\n\r\n' +
      '{"context":{"synthesis":{"audio":{"metadataoptions":' +
      '{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},' +
      `"outputFormat":"${options.outputFormat}"` +
      '}}}}\r\n';
    const ssml = buildSsml(options.text, options.voice, options.speed);
    const ssmlMessage =
      `X-RequestId:${requestId}\r\n` +
      'Content-Type:application/ssml+xml\r\n' +
      `X-Timestamp:${timestamp}Z\r\n` +
      'Path:ssml\r\n\r\n' +
      ssml;

    try {
      sendFrame(socket, 0x1, Buffer.from(configMessage, 'utf8'));
      sendFrame(socket, 0x1, Buffer.from(ssmlMessage, 'utf8'));
    } catch (error) {
      fail(
        new EdgeTtsError(`Edge TTS send failed: ${error.message}`, {
          code: 'EDGE_TTS_NETWORK',
        }),
      );
    }
  });
}

function sendFrame(socket, opcode, payload) {
  if (socket.destroyed || !socket.writable) {
    throw new EdgeTtsError('Edge TTS socket is not writable', {
      code: 'EDGE_TTS_NETWORK',
    });
  }
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const length = data.length;
  let header;
  if (length < 126) {
    header = Buffer.alloc(6);
    header[1] = 0x80 | length;
  } else if (length < 65536) {
    header = Buffer.alloc(8);
    header[1] = 0x80 | 126;
    header.writeUInt16BE(length, 2);
  } else {
    header = Buffer.alloc(14);
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(length), 2);
  }
  header[0] = 0x80 | opcode;
  const maskKey = crypto.randomBytes(4);
  maskKey.copy(header, header.length - 4);
  const masked = Buffer.allocUnsafe(length);
  for (let index = 0; index < length; index += 1) {
    masked[index] = data[index] ^ maskKey[index & 3];
  }
  socket.write(Buffer.concat([header, masked]));
}

function unmask(payload, maskKey) {
  const result = Buffer.allocUnsafe(payload.length);
  for (let index = 0; index < payload.length; index += 1) {
    result[index] = payload[index] ^ maskKey[index & 3];
  }
  return result;
}

function closePayload(code) {
  const payload = Buffer.alloc(2);
  payload.writeUInt16BE(code, 0);
  return payload;
}

function trySendCloseFrame(socket, code) {
  try {
    sendFrame(socket, 0x8, closePayload(code));
  } catch (error) {
    console.error(
      '[edge-tts] Failed to send WebSocket close frame:',
      error?.message || error,
    );
  }
}

function attachSocketErrorGuard(socket) {
  const onSocketError = (error) => {
    console.error(
      '[edge-tts] Socket error guard caught:',
      error?.message || error,
    );
  };
  socket.on('error', onSocketError);
  return onSocketError;
}

function safeDestroy(socket) {
  try {
    if (socket && !socket.destroyed) socket.destroy();
  } catch (error) {
    console.error('[edge-tts] Failed to close socket:', error?.message || error);
  }
}

function parseHeaderBlock(raw) {
  const headerEnd = raw.indexOf('\r\n\r\n');
  const headerPart = headerEnd >= 0 ? raw.slice(0, headerEnd) : raw;
  const body = headerEnd >= 0 ? raw.slice(headerEnd + 4) : '';
  const headers = {};
  for (const line of headerPart.split('\r\n')) {
    const separator = line.indexOf(':');
    if (separator <= 0) continue;
    headers[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }
  return { headers, body };
}

function sanitizeText(text) {
  return String(text ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/[\uD800-\uDFFF]/g, (char, offset, source) => {
      const code = char.charCodeAt(0);
      const isHigh = code >= 0xd800 && code <= 0xdbff;
      const nextCode = offset + 1 < source.length ? source.charCodeAt(offset + 1) : 0;
      if (isHigh && nextCode >= 0xdc00 && nextCode <= 0xdfff) return char;
      const isLow = code >= 0xdc00 && code <= 0xdfff;
      const prevCode = offset > 0 ? source.charCodeAt(offset - 1) : 0;
      if (isLow && prevCode >= 0xd800 && prevCode <= 0xdbff) return char;
      return ' ';
    })
    .trim();
}

function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Converts a short voice name (e.g. `en-US-AriaNeural`) to the voice name
 * syntax expected inside Edge TTS SSML.
 *
 * @param {string} voice
 * @returns {string}
 */
export function formatVoiceName(voice) {
  const match = /^([a-z]{2,}(?:-[A-Z][a-z]{3})?)-([A-Z]{2,})-(.+Neural)$/.exec(
    String(voice),
  );
  if (!match) return voice;
  let region = match[2];
  let name = match[3];
  const dash = name.indexOf('-');
  if (dash !== -1) {
    region = `${region}-${name.slice(0, dash)}`;
    name = name.slice(dash + 1);
  }
  return `Microsoft Server Speech Text to Speech Voice (${match[1]}-${region}, ${name})`;
}

function localeFromVoice(voice) {
  const match = /^([a-z]{2,}(?:-[A-Z][a-z]{3})?)-([A-Z]{2,})-/.exec(String(voice));
  return match ? `${match[1]}-${match[2]}` : 'en-US';
}

/**
 * Builds the SSML request body for Edge TTS.
 *
 * @param {string} text
 * @param {string} voice
 * @param {number} [speed]
 * @returns {string}
 */
export function buildSsml(text, voice, speed = 1.0) {
  const ratePercent = Math.round((speed - 1) * 100);
  const rate = `${ratePercent >= 0 ? '+' : '-'}${Math.abs(ratePercent)}%`;
  const locale = localeFromVoice(voice);
  return (
    "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' " +
    `xml:lang='${locale}'>` +
    `<voice name='${formatVoiceName(voice)}'>` +
    `<prosody pitch='+0Hz' rate='${rate}' volume='+0%'>` +
    `${escapeXml(sanitizeText(text))}` +
    '</prosody></voice></speak>'
  );
}

function formatEdgeTimestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `${DAYS[date.getUTCDay()]} ${MONTHS[date.getUTCMonth()]} ` +
    `${pad(date.getUTCDate())} ${date.getUTCFullYear()} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} ` +
    'GMT+0000 (Coordinated Universal Time)'
  );
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export { EdgeTtsError };
