/**
 * Minimal ZIP reader for the picture-book import packs.
 *
 * The server ships without an archive dependency, so this module implements
 * just enough of the ZIP format: the end-of-central-directory record, the
 * central directory and the local file entries. Deflate (method 8) is
 * inflated with the built-in zlib, stored entries (method 0) are copied.
 *
 * Everything is guarded: entry count, uncompressed size, path traversal and
 * absolute paths are rejected before a caller ever sees the data.
 */
import zlib from 'node:zlib';

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

export const ZIP_LIMITS = Object.freeze({
  maxEntries: 4000,
  maxTotalBytes: 256 * 1024 * 1024,
  maxFileBytes: 32 * 1024 * 1024,
  maxPathLength: 240,
});

/** Thrown for malformed or unsafe archives. */
export class ZipError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ZipError';
    this.statusCode = 400;
  }
}

function findEndOfCentralDirectory(buffer) {
  const min = Math.max(0, buffer.length - 66_000);
  for (let offset = buffer.length - 22; offset >= min; offset -= 1) {
    if (buffer.readUInt32LE(offset) === EOCD_SIGNATURE) return offset;
  }
  throw new ZipError('不是有效的 ZIP 压缩包（未找到中央目录）');
}

/** Rejects absolute paths and `..` segments so an archive cannot escape the target directory. */
export function safeArchivePath(name) {
  const normalized = String(name || '').replace(/\\/g, '/').trim();
  if (!normalized) throw new ZipError('压缩包内存在空文件名');
  if (normalized.length > ZIP_LIMITS.maxPathLength) {
    throw new ZipError(`压缩包内路径过长：${normalized.slice(0, 40)}…`);
  }
  if (normalized.startsWith('/') || /^[a-z]:/i.test(normalized)) {
    throw new ZipError(`压缩包内路径必须是相对路径：${normalized}`);
  }
  const parts = normalized.split('/');
  if (parts.includes('..')) throw new ZipError(`压缩包内路径不允许上跳：${normalized}`);
  return parts.filter((part) => part && part !== '.').join('/');
}

/**
 * Reads every file entry of a ZIP archive.
 *
 * @param {Buffer} buffer
 * @returns {Map<string, Buffer>} path → uncompressed content
 */
export function readZipEntries(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new ZipError('压缩包内容为空');
  }
  const eocd = findEndOfCentralDirectory(buffer);
  const entryCount = buffer.readUInt16LE(eocd + 10);
  const directorySize = buffer.readUInt32LE(eocd + 12);
  const directoryOffset = buffer.readUInt32LE(eocd + 16);
  if (entryCount > ZIP_LIMITS.maxEntries) {
    throw new ZipError(`压缩包内文件过多（${entryCount} 个，上限 ${ZIP_LIMITS.maxEntries}）`);
  }
  if (directoryOffset + directorySize > buffer.length) {
    throw new ZipError('压缩包中央目录越界，文件可能已损坏');
  }

  const entries = new Map();
  let pointer = directoryOffset;
  let totalBytes = 0;

  for (let index = 0; index < entryCount; index += 1) {
    if (pointer + 46 > buffer.length) throw new ZipError('压缩包中央目录不完整');
    if (buffer.readUInt32LE(pointer) !== CENTRAL_SIGNATURE) {
      throw new ZipError('压缩包中央目录签名无效');
    }
    const method = buffer.readUInt16LE(pointer + 10);
    const compressedSize = buffer.readUInt32LE(pointer + 20);
    const uncompressedSize = buffer.readUInt32LE(pointer + 24);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    const localOffset = buffer.readUInt32LE(pointer + 42);
    const name = buffer.toString('utf8', pointer + 46, pointer + 46 + nameLength);
    pointer += 46 + nameLength + extraLength + commentLength;

    if (name.endsWith('/')) continue; // directory entry
    const path = safeArchivePath(name);
    if (entries.has(path)) throw new ZipError(`压缩包内存在重复文件：${path}`);
    if (uncompressedSize > ZIP_LIMITS.maxFileBytes) {
      throw new ZipError(`压缩包内文件过大：${path}`);
    }
    totalBytes += uncompressedSize;
    if (totalBytes > ZIP_LIMITS.maxTotalBytes) {
      throw new ZipError('压缩包解压后体积过大');
    }

    if (localOffset + 30 > buffer.length) throw new ZipError(`压缩包条目越界：${path}`);
    if (buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
      throw new ZipError(`压缩包本地条目签名无效：${path}`);
    }
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) throw new ZipError(`压缩包数据越界：${path}`);
    const raw = buffer.subarray(dataStart, dataEnd);

    let content;
    if (method === 0) content = Buffer.from(raw);
    else if (method === 8) {
      try {
        content = zlib.inflateRawSync(raw);
      } catch (err) {
        throw new ZipError(`压缩包条目解压失败：${path}（${err.message}）`);
      }
    } else {
      throw new ZipError(`压缩包使用了不支持的压缩方式：${path}`);
    }
    if (content.length > uncompressedSize && uncompressedSize > 0) {
      throw new ZipError(`压缩包条目大小异常：${path}`);
    }
    entries.set(path, content);
  }

  if (!entries.size) throw new ZipError('压缩包内没有任何文件');
  return entries;
}
