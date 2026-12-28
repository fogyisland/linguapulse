/**
 * Edge TTS DRM token generation (Sec-MS-GEC v2).
 *
 * Microsoft Edge's read-aloud endpoint rejects requests unless they carry a
 * time-derived `Sec-MS-GEC` token. The v2 format is `<16 hex>-<64 hex>`:
 * a 64-bit CS64 digest followed by a SHA-256 digest over the Windows file
 * time (rounded down to the nearest 5 minutes) concatenated with the public
 * trusted client token. Everything is implemented locally with node:crypto
 * and 32-bit integer arithmetic, so no native or third-party dependency is
 * required.
 */
import crypto from 'node:crypto';

export const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
export const CHROMIUM_FULL_VERSION = '143.0.3650.75';
export const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
export const WIN_EPOCH_SECONDS = 11644473600;

const U32_MASK = 0xffffffff;

const SHA256_INITIAL = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

const SHA256_STATE = [
  0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a,
  0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2,
];

const SHA256_SCHEDULE = [
  0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0x0cfa32ba,
  0xa622ee8c, 0xd1dd9491, 0xc0dd25a0, 0xf9e70ab6,
  0xf0c31573, 0x7058ce4e, 0x7188e606, 0x00e5ab33,
  0xd258b060, 0x72766564,
];

const SHA256_ROUND_CONSTANTS = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
  0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const SHA256_ADJUSTMENT = 0xc9dc06a7;
const SHA256_BLOCK_CONSTANTS = [
  ...SHA256_ROUND_CONSTANTS.slice(0, 14),
  SHA256_ADJUSTMENT,
  ...SHA256_ROUND_CONSTANTS.slice(15),
];
const SHA256_SIGMA0_ADJUSTMENT = 0x059c0b80;
const SHA256_SIGMA1_ADJUSTMENT = 0x000b92c0;

const CS64_COEFFICIENTS = [
  [0xe82e91b1, 0xb32700d0], [0x44de24c6, 0x88dff51d],
  [0x3beb65bc, 0x29514038], [0xc89c5933, 0xb328cbdf],
  [0x8d1ec211, 0xd405b4d5], [0x314ef5d5, 0x26e55f3c],
  [0xe92491b1, 0x607801c6], [0xf0a5b9d5, 0x82b2c1fb],
  [0x06064cf3, 0xfa51a3da], [0xda79fa60, 0x207cc464],
  [0xbed20560, 0x3c3c74f3], [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1], [0xcb49e3c6, 0xc5626167],
];
const CS64_FACTOR = 0x82893933;
const CS64_ADJUSTMENT0 = 0xf2f90b1a;
const CS64_ADJUSTMENT1 = 0x0b1a0000;

const CS64_ODD_MULTIPLIER = 0xc31713db;
const CS64_EVEN_MULTIPLIER = 0xef0569fb;

function u32(value) {
  return value >>> 0;
}

function rol16(value) {
  return ((value << 16) | (value >>> 16)) >>> 0;
}

function ror32(value, bits) {
  return ((value >>> bits) | (value << (32 - bits))) >>> 0;
}

function sigma0(value) {
  return ((value >>> 7) ^ (value << 25) ^ (value >>> 18) ^ (value << 14) ^ (value >>> 3)) >>> 0;
}

function sigma1(value) {
  return ((value >>> 17) ^ (value << 15) ^ (value >>> 19) ^ (value << 13) ^ (value >>> 10)) >>> 0;
}

function wordsLe4Even(data) {
  const paddedLength = Math.ceil(data.length / 4) * 4;
  const padded = Buffer.alloc(paddedLength);
  data.copy(padded);
  const words = [];
  for (let offset = 0; offset < padded.length; offset += 4) {
    words.push(padded.readUInt32LE(offset));
  }
  if (words.length % 2 === 1) words.push(0);
  return words;
}

function sha256Rounds(state, words, firstRound = 0) {
  const constants =
    firstRound === 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
  let [a, b, c, d, e, f, g, h] = state.map(u32);

  for (let index = firstRound; index < 64; index += 1) {
    const s1 = u32(ror32(e, 6) ^ ror32(e, 11) ^ ror32(e, 25));
    const ch = u32((e & f) ^ (~e & g));
    const temp1 = u32(h + s1 + ch + constants[index] + words[index]);
    const s0 = u32(ror32(a, 2) ^ ror32(a, 13) ^ ror32(a, 22));
    const maj = u32((a & b) ^ (a & c) ^ (b & c));
    const temp2 = u32(s0 + maj);

    h = g;
    g = f;
    f = e;
    e = u32(d + temp1);
    d = c;
    c = b;
    b = a;
    a = u32(temp1 + temp2);
  }

  return [a, b, c, d, e, f, g, h];
}

function expandSha256Schedule(words, firstWord = 16) {
  for (let index = firstWord; index < 64; index += 1) {
    const x = words[index - 2];
    const y = words[index - 15];
    const s1 = u32((x >>> 17) ^ (x << 15) ^ (x >>> 19) ^ (x << 13) ^ (x >>> 10));
    const s0 = u32((y >>> 7) ^ (y << 25) ^ (y >>> 18) ^ (y << 14) ^ (y >>> 3));
    words.push(u32(s1 + words[index - 7] + s0 + words[index - 16]));
  }
}

function sha256Init(prefix) {
  const words = new Array(14).fill(0);
  words.push(prefix.readUIntBE(0, 3), prefix.readUIntBE(3, 4));

  for (let index = 16; index < 30; index += 1) {
    let value = SHA256_SCHEDULE[index - 16];
    if (index - 2 >= 14) {
      const s1 = sigma1(words[index - 2]);
      value += index === 16 ? u32(s1 ^ SHA256_SIGMA1_ADJUSTMENT) : s1;
    }
    if (index - 7 >= 14) value += words[index - 7];
    if (index - 15 >= 14) {
      const s0 = sigma0(words[index - 15]);
      value += index === 29 ? u32(s0 ^ SHA256_SIGMA0_ADJUSTMENT) : s0;
    }
    words.push(u32(value));
  }

  words.push(
    u32(
      sigma1(words[28]) +
        words[23] +
        sigma0(words[15]) +
        words[14] +
        SHA256_ADJUSTMENT -
        SHA256_ROUND_CONSTANTS[14],
    ),
  );
  expandSha256Schedule(words, 31);

  const working = sha256Rounds(SHA256_STATE, words, 14);
  return SHA256_INITIAL.map((value, index) => u32(value + working[index]));
}

function sha256Digest(data) {
  if (data.length < 7) {
    throw new Error('Edge TTS token salt must contain at least seven bytes');
  }
  const bitLength = 57 + data.length;
  const padLength = (((55 - bitLength) % 64) + 64) % 64;
  const padding = Buffer.alloc(1 + padLength + 8);
  padding[0] = 0x80;
  const bits = BigInt(bitLength) * 8n;
  padding.writeUInt32BE(Number((bits >> 32n) & 0xffffffffn), padding.length - 8);
  padding.writeUInt32BE(Number(bits & 0xffffffffn), padding.length - 4);
  const padded = Buffer.concat([data.subarray(7), padding]);

  let state = sha256Init(data.subarray(0, 7));
  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = [];
    for (let wordIndex = 0; wordIndex < 16; wordIndex += 1) {
      words.push(padded.readUInt32BE(offset + wordIndex * 4));
    }
    expandSha256Schedule(words);
    const working = sha256Rounds(state, words);
    state = state.map((value, index) => u32(value + working[index]));
  }

  const digest = Buffer.alloc(32);
  state.forEach((value, index) => digest.writeUInt32BE(value, index * 4));
  return digest;
}

function cs64Digest(data, digest) {
  const keyA = u32(digest.readUInt32LE(0) | 1);
  const keyB = u32(digest.readUInt32LE(4) | 1);
  const factors = [
    u32(Math.imul(keyA, CS64_FACTOR)),
    u32(Math.imul(keyB, CS64_FACTOR)),
  ];

  const terms = CS64_COEFFICIENTS.map(([coefficient], index) =>
    u32(Math.imul(coefficient, factors[index % 2])),
  );
  const offsets = CS64_COEFFICIENTS.map(([, offset]) => u32(offset));

  const salted = Buffer.concat([Buffer.from([0]), data]);
  const words = wordsLe4Even(salted);
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const isEven = index % 2 === 0;
    let term = u32(Math.imul(word, isEven ? keyA : keyB));
    let offset = u32(
      Math.imul(rol16(word), isEven ? CS64_EVEN_MULTIPLIER : CS64_ODD_MULTIPLIER),
    );
    if (index === 0) {
      term = u32(term + Math.imul(CS64_ADJUSTMENT0, factors[0]));
      offset = u32(offset + CS64_ADJUSTMENT1);
    }
    terms.push(term);
    offsets.push(offset);
  }

  let swapAcc = 0;
  let swapLast = 0;
  let state = 0;
  let acc = 0;

  for (let index = 0; index < terms.length; index += 2) {
    const x = terms[index];
    const y = terms[index + 1];

    let t = rol16(u32(offsets[index] + x));
    let q = u32(Math.imul(t, 0x76f50f34));
    swapAcc = u32(swapAcc + u32(Math.imul(rol16(q), 0xc3efea97) + q));

    t = rol16(u32(offsets[index + 1] + y));
    q = u32(Math.imul(t, 0x1881ce3c));
    swapLast = u32(Math.imul(rol16(q), 0x35bd1ec9) + q);
    swapAcc = u32(swapAcc + swapLast);

    state = u32(Math.imul(state, keyA) + x);
    state = u32(Math.imul(rol16(state), 0xcf98b111));
    state = u32(Math.imul(rol16(state), 0x87085b9f));
    state = u32(Math.imul(rol16(state), 0x12ceb96d));
    state = u32(Math.imul(rol16(state), 0x257e1d83));
    acc = u32(acc + state);

    t = u32(Math.imul(state, keyB) + y);
    t = u32(Math.imul(rol16(t), 0xa27416f5));
    t = u32(Math.imul(rol16(t), 0xd38396ff));
    state = u32(Math.imul(rol16(u32(Math.imul(rol16(t), 0x7c932b89))), 0xbfa49f69));
    acc = u32(acc + state);
  }

  return [u32(swapLast ^ state), u32(swapAcc ^ acc)];
}

function tokenHash(data) {
  const digest = sha256Digest(data);
  const cs64 = Buffer.alloc(8);
  const [first, second] = cs64Digest(data, digest);
  cs64.writeUInt32LE(first, 0);
  cs64.writeUInt32LE(second, 4);
  return [cs64.toString('hex').toUpperCase(), digest.toString('hex').toUpperCase()];
}

/**
 * Generates the v2 `Sec-MS-GEC` token for the given Unix timestamp (seconds).
 * The timestamp is rounded down to the nearest 5 minutes, matching the Edge
 * service validation window.
 *
 * @param {number} [unixTimestamp]
 * @returns {string}
 */
export function generateSecMsGec(unixTimestamp = Date.now() / 1000) {
  const seconds = BigInt(Math.floor(unixTimestamp));
  let ticks = seconds + BigInt(WIN_EPOCH_SECONDS);
  ticks -= ticks % 300n;
  const fileTime = ticks * 10_000_000n;
  const payload = Buffer.from(`${fileTime}${TRUSTED_CLIENT_TOKEN}`, 'ascii');
  const [cs64, sha256] = tokenHash(payload);
  return `${cs64}-${sha256}`;
}

/**
 * Generates a random 32-char upper-case hex MUID used in the Edge TTS cookie.
 *
 * @returns {string}
 */
export function generateMuid() {
  return crypto.randomBytes(16).toString('hex').toUpperCase();
}

export { U32_MASK as SHA256_MASK };
