/**
 * Zero-dependency SMTP email client & admin settings helper.
 *
 * Supports implicit TLS (port 465), STARTTLS (port 587), and plaintext
 * relays (e.g. local MailHog/Postfix on port 25/1025) using Node's built-in
 * `net` and `tls` modules. Plaintext SMTP passwords stay on the server and are
 * masked in all admin GET responses.
 */

import net from 'node:net';
import tls from 'node:tls';

const DEFAULT_EMAIL_SETTINGS = Object.freeze({
  enabled: false,
  host: '',
  port: 465,
  secure: 'tls', // 'tls' | 'starttls' | 'none'
  username: '',
  password: '',
  fromName: 'LinguaPulse',
  fromAddress: '',
  updatedAt: null,
});

const EMAIL_PATTERN = /^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\]+$/;

function sanitizeHeaderValue(value) {
  return String(value || '').replace(/[\r\n\0]+/g, ' ').trim();
}

function normalizeEmailObject(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const portNum = Number(src.port);
  const secure =
    src.secure === 'starttls' || src.secure === 'none' || src.secure === 'tls'
      ? src.secure
      : src.secure === false
        ? 'none'
        : 'tls';
  return {
    enabled: Boolean(src.enabled),
    host: sanitizeHeaderValue(src.host || ''),
    port: Number.isInteger(portNum) && portNum >= 1 && portNum <= 65535 ? portNum : 465,
    secure,
    username: sanitizeHeaderValue(src.username || ''),
    password: String(src.password || ''),
    fromName: sanitizeHeaderValue(src.fromName || 'LinguaPulse') || 'LinguaPulse',
    fromAddress: sanitizeHeaderValue(src.fromAddress || ''),
    updatedAt: src.updatedAt ? String(src.updatedAt) : null,
  };
}

export async function readEmailSettings(store) {
  const site = (await store.getSiteSettings()) || {};
  return normalizeEmailObject(site.email || DEFAULT_EMAIL_SETTINGS);
}

export function maskEmailSettings(settings) {
  const norm = normalizeEmailObject(settings);
  const pass = norm.password;
  return {
    enabled: norm.enabled,
    host: norm.host,
    port: norm.port,
    secure: norm.secure,
    username: norm.username,
    hasPassword: Boolean(pass),
    passwordLast4: pass.length >= 4 ? pass.slice(-4) : pass ? '****' : '',
    fromName: norm.fromName,
    fromAddress: norm.fromAddress,
    updatedAt: norm.updatedAt,
  };
}

export function normalizeEmailSettingsPatch(body, current) {
  const base = normalizeEmailObject(current);
  const patch = body && typeof body === 'object' ? body : {};

  const enabled = patch.enabled !== undefined ? Boolean(patch.enabled) : base.enabled;
  const host = patch.host !== undefined ? sanitizeHeaderValue(patch.host) : base.host;
  if (host.length > 255 || /[\s/\\]/.test(host)) {
    return { ok: false, error: 'SMTP 主机格式不正确' };
  }

  let port = base.port;
  if (patch.port !== undefined && patch.port !== '') {
    const parsed = Number(patch.port);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      return { ok: false, error: 'SMTP 端口必须是 1-65535 的整数' };
    }
    port = parsed;
  }

  let secure = base.secure;
  if (patch.secure !== undefined) {
    const rawSec = String(patch.secure).toLowerCase().trim();
    if (!['tls', 'starttls', 'none'].includes(rawSec)) {
      return { ok: false, error: '加密方式仅支持 tls、starttls 或 none' };
    }
    secure = rawSec;
  }

  const username = patch.username !== undefined
    ? sanitizeHeaderValue(patch.username)
    : base.username;
  if (username.length > 160) {
    return { ok: false, error: 'SMTP 用户名过长（最多 160 字符）' };
  }

  let password = base.password;
  if (patch.password === '__clear__') {
    password = '';
  } else if (typeof patch.password === 'string' && patch.password.length > 0) {
    if (patch.password.length > 256 || /[\r\n\0]/.test(patch.password)) {
      return { ok: false, error: 'SMTP 密码包含非法字符或过长' };
    }
    password = patch.password;
  }

  const fromName = patch.fromName !== undefined
    ? sanitizeHeaderValue(patch.fromName)
    : base.fromName;
  if (fromName.length > 80) {
    return { ok: false, error: '发件人名称过长（最多 80 字符）' };
  }

  const fromAddress = patch.fromAddress !== undefined
    ? sanitizeHeaderValue(patch.fromAddress)
    : base.fromAddress;
  if (fromAddress && (!EMAIL_PATTERN.test(fromAddress) || fromAddress.length > 160)) {
    return { ok: false, error: '发件人邮箱格式不正确' };
  }

  if (enabled) {
    if (!host) return { ok: false, error: '启用邮件发送前请填写 SMTP 主机' };
    if (!fromAddress) return { ok: false, error: '启用邮件发送前请填写发件人邮箱' };
  }

  return {
    ok: true,
    email: {
      enabled,
      host,
      port,
      secure,
      username,
      password,
      fromName: fromName || 'LinguaPulse',
      fromAddress,
      updatedAt: new Date().toISOString(),
    },
  };
}

function encodeBase64(text) {
  return Buffer.from(String(text || ''), 'utf8').toString('base64');
}

function encodeMimeHeader(text) {
  const clean = sanitizeHeaderValue(text);
  if (/^[\x20-\x7E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, 'utf8').toString('base64')}?=`;
}

function dotStuff(text) {
  return String(text || '')
    .replace(/\r?\n/g, '\r\n')
    .replace(/^\./gm, '..');
}

/**
 * Minimal SMTP session over `net.Socket` / `tls.TLSSocket`.
 */
export async function sendMail({ settings, to, subject, text, timeoutMs = 15000 }) {
  const cfg = normalizeEmailObject(settings);
  if (!cfg.host) throw new Error('SMTP 主机未配置');
  if (!cfg.fromAddress || !EMAIL_PATTERN.test(cfg.fromAddress)) {
    throw new Error('发件人邮箱未配置或格式无效');
  }
  const recipient = sanitizeHeaderValue(to);
  if (!recipient || !EMAIL_PATTERN.test(recipient)) {
    throw new Error('收件人邮箱格式无效');
  }

  const startedAt = Date.now();
  let socket = await new Promise((resolve, reject) => {
    const onErr = (err) => reject(err);
    const conn =
      cfg.secure === 'tls'
        ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host }, () => {
            conn.removeListener('error', onErr);
            resolve(conn);
          })
        : net.connect({ host: cfg.host, port: cfg.port }, () => {
            conn.removeListener('error', onErr);
            resolve(conn);
          });
    conn.setTimeout(timeoutMs, () => {
      conn.destroy(new Error(`SMTP 连接超时 (${timeoutMs}ms)`));
    });
    conn.once('error', onErr);
  });

  const createLineReader = (sock) => {
    let buffer = '';
    const lines = [];
    let waiting = null;
    let closedErr = null;
    const onData = (chunk) => {
      buffer += chunk.toString('utf8');
      let idx;
      while ((idx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, idx).replace(/\r$/, '');
        buffer = buffer.slice(idx + 1);
        if (waiting) {
          const resolve = waiting.resolve;
          waiting = null;
          resolve(line);
        } else {
          lines.push(line);
        }
      }
    };
    const onError = (err) => {
      closedErr = err || new Error('SMTP 连接错误');
      if (waiting) {
        const reject = waiting.reject;
        waiting = null;
        reject(closedErr);
      }
    };
    const onClose = () => {
      closedErr = closedErr || new Error('SMTP 连接意外关闭');
      if (waiting) {
        const reject = waiting.reject;
        waiting = null;
        reject(closedErr);
      }
    };
    sock.on('data', onData);
    sock.on('error', onError);
    sock.on('close', onClose);
    return {
      detach() {
        sock.removeListener('data', onData);
        sock.removeListener('error', onError);
        sock.removeListener('close', onClose);
      },
      async readResponse() {
        const collected = [];
        while (true) {
          const line = await new Promise((resolve, reject) => {
            if (lines.length) return resolve(lines.shift());
            if (closedErr) return reject(closedErr);
            waiting = { resolve, reject };
          });
          collected.push(line);
          if (/^\d{3} /.test(line) || !/^\d{3}-/.test(line)) {
            const code = Number(line.slice(0, 3)) || 0;
            return { code, message: collected.join('\n') };
          }
        }
      },
    };
  };

  let reader = createLineReader(socket);
  const sendCmd = async (cmd, expectedCodes) => {
    socket.write(`${cmd}\r\n`);
    const resp = await reader.readResponse();
    if (!expectedCodes.includes(resp.code)) {
      throw new Error(`SMTP 错误 (${resp.code}): ${resp.message}`);
    }
    return resp;
  };

  try {
    const greeting = await reader.readResponse();
    if (greeting.code !== 220) {
      throw new Error(`SMTP 握手失败 (${greeting.code}): ${greeting.message}`);
    }
    const ehloHost = sanitizeHeaderValue(cfg.fromAddress.split('@')[1] || 'localhost');
    await sendCmd(`EHLO ${ehloHost}`, [250]);

    if (cfg.secure === 'starttls') {
      await sendCmd('STARTTLS', [220]);
      reader.detach();
      socket = await new Promise((resolve, reject) => {
        const upgraded = tls.connect(
          { socket, servername: cfg.host },
          () => resolve(upgraded),
        );
        upgraded.once('error', reject);
      });
      reader = createLineReader(socket);
      await sendCmd(`EHLO ${ehloHost}`, [250]);
    }

    if (cfg.username) {
      await sendCmd('AUTH LOGIN', [334]);
      await sendCmd(encodeBase64(cfg.username), [334]);
      await sendCmd(encodeBase64(cfg.password), [235]);
    }

    await sendCmd(`MAIL FROM:<${cfg.fromAddress}>`, [250]);
    await sendCmd(`RCPT TO:<${recipient}>`, [250, 251]);
    await sendCmd('DATA', [354]);

    const fromHeader = cfg.fromName
      ? `${encodeMimeHeader(cfg.fromName)} <${cfg.fromAddress}>`
      : `<${cfg.fromAddress}>`;
    const bodyLines = [
      `From: ${fromHeader}`,
      `To: <${recipient}>`,
      `Subject: ${encodeMimeHeader(subject)}`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      dotStuff(text),
      '.',
    ];
    socket.write(bodyLines.join('\r\n') + '\r\n');
    const dataResp = await reader.readResponse();
    if (dataResp.code !== 250) {
      throw new Error(`邮件发送被拒 (${dataResp.code}): ${dataResp.message}`);
    }
    await sendCmd('QUIT', [221]).catch(() => {});
    return {
      ok: true,
      to: recipient,
      latencyMs: Date.now() - startedAt,
    };
  } finally {
    reader.detach();
    socket.destroy();
  }
}

export async function testEmailConnection(settings, testTo) {
  const cfg = normalizeEmailObject(settings);
  const target = sanitizeHeaderValue(testTo || cfg.fromAddress);
  if (!target) {
    throw new Error('请填写测试收件邮箱或发件人邮箱');
  }
  return sendMail({
    settings: cfg,
    to: target,
    subject: 'LinguaPulse 邮件发送测试',
    text: `这是一封来自 LinguaPulse 云端系统配置的测试邮件。\n发送时间：${new Date().toISOString()}`,
  });
}
