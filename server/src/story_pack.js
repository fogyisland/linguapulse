/**
 * Picture-book import packs.
 *
 * A pack is a ZIP archive that contains one manifest (`pack.json`) plus the
 * illustrations it references:
 *
 *   pack.json
 *   images/<book-id>/cover.webp
 *   images/<book-id>/01.webp
 *   images/<book-id>/02.webp
 *
 * The manifest lists the books, their sentences and the archive-relative image
 * paths. Importing merges the pack into the existing library: a book id that
 * already exists is skipped (or replaced with `overwrite`), and every phrase,
 * sentence and image is de-duplicated by content.
 *
 * The human-readable specification lives in `server/docs/picture-book-pack.md`
 * and is downloadable from the admin console.
 */
import { readZipEntries } from './zip_reader.js';

export const STORY_PACK_FORMAT = 'linguapulse-story-pack';
export const STORY_PACK_VERSION = 1;
export const STORY_PACK_MANIFEST = 'pack.json';
export const STORY_PACK_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const STORY_PACK_IMAGE_EXTENSIONS = ['webp', 'png', 'jpg', 'jpeg'];

export const STORY_PACK_LIMITS = Object.freeze({
  maxBooks: 500,
  maxSentences: 200,
  maxTextLength: 5000,
  maxTitleLength: 200,
  maxSummaryLength: 600,
  maxAttributionLength: 255,
});

/** Error carrying the HTTP status the API should answer with. */
export class StoryPackError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'StoryPackError';
    this.statusCode = status;
  }
}

function cleanText(value, max) {
  const text = String(value === undefined || value === null ? '' : value).trim();
  return text.length > max ? text.slice(0, max) : text;
}

function requireText(value, label, max) {
  const text = cleanText(value, max);
  if (!text) throw new StoryPackError(`${label}不能为空`);
  return text;
}

/** Maps an archive path to the public asset path of the imported story. */
function publicImagePath(bookId, packPath, index) {
  const extension = String(packPath).split('.').pop().toLowerCase();
  const safeExt = STORY_PACK_IMAGE_EXTENSIONS.includes(extension) ? extension : 'webp';
  const name = index === null ? `cover.${safeExt}` : `${String(index).padStart(2, '0')}.${safeExt}`;
  return `/assets/stories/${bookId}/${name}`;
}

/** Normalises one book entry of the manifest. */
function normalizeBook(raw, files, images, warnings) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new StoryPackError('books 中的每一项必须是对象');
  }
  const id = String(raw.id || '').trim();
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(id)) {
    throw new StoryPackError(`绘本 id「${id || '(空)'}」非法：只能用小写字母、数字、点、下划线和连字符`);
  }
  const title = requireText(raw.title, `绘本 ${id} 的标题`, STORY_PACK_LIMITS.maxTitleLength);
  const titleZh = cleanText(raw.titleZh, STORY_PACK_LIMITS.maxTitleLength);
  const level = String(raw.level || 'A2').trim().toUpperCase();
  if (!STORY_PACK_LEVELS.includes(level)) {
    throw new StoryPackError(`绘本 ${id} 的 level「${level}」无效，可选：${STORY_PACK_LEVELS.join(' / ')}`);
  }
  const rawSentences = Array.isArray(raw.sentences) ? raw.sentences : [];
  if (!rawSentences.length) throw new StoryPackError(`绘本 ${id} 至少需要一句正文`);
  if (rawSentences.length > STORY_PACK_LIMITS.maxSentences) {
    throw new StoryPackError(`绘本 ${id} 的句子超过 ${STORY_PACK_LIMITS.maxSentences} 句`);
  }

  const sentences = [];
  const seenText = new Set();
  rawSentences.forEach((item, index) => {
    const text = requireText(
      item && item.text,
      `绘本 ${id} 第 ${index + 1} 句的英文`,
      STORY_PACK_LIMITS.maxTextLength,
    );
    const key = text.toLowerCase();
    if (seenText.has(key)) {
      warnings.push(`绘本 ${id} 第 ${index + 1} 句与前文重复，已跳过：${text.slice(0, 24)}`);
      return;
    }
    seenText.add(key);
    const translation = cleanText(item && item.translation, STORY_PACK_LIMITS.maxTextLength);
    let image = '';
    const rawImage = String((item && item.image) || '').trim();
    if (rawImage) {
      if (!files.has(rawImage)) {
        warnings.push(`绘本 ${id} 第 ${index + 1} 句的插图 ${rawImage} 不在压缩包内，已按无图导入`);
      } else {
        image = publicImagePath(id, rawImage, index + 1);
        images.push({
          packPath: rawImage,
          targetPath: image,
          bookId: id,
          data: files.get(rawImage),
        });
      }
    }
    sentences.push({ text, translation, image });
  });
  if (!sentences.length) throw new StoryPackError(`绘本 ${id} 没有有效句子`);

  let coverImage = '';
  const rawCover = String(raw.coverImage || '').trim();
  if (rawCover) {
    if (!files.has(rawCover)) {
      warnings.push(`绘本 ${id} 的封面 ${rawCover} 不在压缩包内，已按无封面导入`);
    } else {
      coverImage = publicImagePath(id, rawCover, null);
      images.push({
        packPath: rawCover,
        targetPath: coverImage,
        bookId: id,
        data: files.get(rawCover),
      });
    }
  }

  const attribution = raw.attribution && typeof raw.attribution === 'object'
    ? {
        author: cleanText(raw.attribution.author, STORY_PACK_LIMITS.maxAttributionLength),
        illustrator: cleanText(raw.attribution.illustrator, STORY_PACK_LIMITS.maxAttributionLength),
        license: cleanText(raw.attribution.license, 64),
      }
    : null;

  return {
    id,
    title,
    titleZh,
    level,
    topic: cleanText(raw.topic, 60),
    coverEmoji: cleanText(raw.coverEmoji, 16),
    coverImage,
    summary: cleanText(raw.summary, STORY_PACK_LIMITS.maxSummaryLength) ||
      [title, titleZh].filter(Boolean).join(' · '),
    source: cleanText(raw.source, 255),
    attribution,
    license: cleanText(raw.license, 64) || (attribution ? attribution.license : ''),
    sortOrder: Math.max(0, Math.min(9999, Number(raw.sortOrder) || 0)),
    sentences,
  };
}

/**
 * Parses and validates a picture-book pack.
 *
 * @param {Buffer} buffer ZIP archive content
 * @returns {{ version: number, books: object[], images: object[], warnings: string[], errors: string[] }}
 */
export function parseStoryPack(buffer) {
  const files = readZipEntries(buffer);
  const manifestRaw = files.get(STORY_PACK_MANIFEST);
  if (!manifestRaw) {
    throw new StoryPackError('压缩包缺少 pack.json 清单文件');
  }
  let manifest;
  try {
    manifest = JSON.parse(manifestRaw.toString('utf8'));
  } catch (err) {
    throw new StoryPackError(`pack.json 不是合法 JSON：${err.message}`);
  }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new StoryPackError('pack.json 必须是 JSON 对象');
  }
  if (manifest.format !== STORY_PACK_FORMAT) {
    throw new StoryPackError(`format 必须是「${STORY_PACK_FORMAT}」`);
  }
  const version = Number(manifest.version) || 1;
  if (version > STORY_PACK_VERSION) {
    throw new StoryPackError(`不支持的打包版本 ${version}（当前支持 ${STORY_PACK_VERSION}）`);
  }
  const rawBooks = Array.isArray(manifest.books) ? manifest.books : [];
  if (!rawBooks.length) throw new StoryPackError('pack.json 里没有任何绘本（books）');
  if (rawBooks.length > STORY_PACK_LIMITS.maxBooks) {
    throw new StoryPackError(`单次最多导入 ${STORY_PACK_LIMITS.maxBooks} 本绘本`);
  }

  const books = [];
  const images = [];
  const warnings = [];
  const errors = [];
  const seenIds = new Set();
  for (const raw of rawBooks) {
    try {
      const book = normalizeBook(raw, files, images, warnings);
      if (seenIds.has(book.id)) {
        throw new StoryPackError(`压缩包内绘本 id 重复：${book.id}`);
      }
      seenIds.add(book.id);
      books.push(book);
    } catch (err) {
      errors.push(err.message);
    }
  }
  return { version, books, images, warnings, errors };
}

/** Counts of a parsed pack, used for the import report. */
export function summarizeStoryPack(pack) {
  const sentences = pack.books.reduce((sum, book) => sum + book.sentences.length, 0);
  return {
    books: pack.books.length,
    sentences,
    images: pack.images.length,
    warnings: pack.warnings.length,
    errors: pack.errors.length,
  };
}
