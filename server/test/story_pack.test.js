import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Builds a ZIP archive with stored (uncompressed) entries — enough to feed the
 * importer without pulling in an archive dependency.
 */
function buildZip(files) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBuf = Buffer.from(name, 'utf8');
    const data = Buffer.isBuffer(content) ? content : Buffer.from(String(content), 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, data);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(Buffer.concat([cen, nameBuf]));
    offset += 30 + nameBuf.length + data.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(files).length, 8);
  eocd.writeUInt16LE(Object.keys(files).length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, eocd]);
}

const MANIFEST = {
  format: 'linguapulse-story-pack',
  version: 1,
  generatedAt: '2027-01-02T00:00:00.000Z',
  books: [
    {
      id: 'pack-book-1',
      title: 'A Very Tall Man',
      titleZh: '一个很高的人',
      level: 'A2',
      topic: 'Fables',
      coverEmoji: '📖',
      coverImage: 'images/pack-book-1/cover.webp',
      summary: '打包测试',
      source: 'Unit Test · CC-BY',
      license: 'CC-BY',
      attribution: { author: 'Tester', illustrator: 'Tester', license: 'CC-BY' },
      sortOrder: 800,
      sentences: [
        { text: 'His hoe was too short.', translation: '他的锄头太短了。', image: 'images/pack-book-1/01.webp' },
        { text: 'His hoe was too short.', translation: '重复句应被跳过。' },
        { text: 'He looked for a longer one.', translation: '他找了一把更长的。' },
      ],
    },
  ],
};

test('story pack: parses a picture-book pack, de-duplicates sentences and maps images', async () => {
  const { parseStoryPack, summarizeStoryPack } = await import('../src/story_pack.js');
  const zip = buildZip({
    'pack.json': JSON.stringify(MANIFEST),
    'images/pack-book-1/cover.webp': Buffer.from('cover-bytes'),
    'images/pack-book-1/01.webp': Buffer.from('page-1-bytes'),
  });

  const pack = parseStoryPack(zip);
  assert.equal(pack.books.length, 1);
  assert.deepEqual(pack.errors, []);

  const book = pack.books[0];
  assert.equal(book.id, 'pack-book-1');
  assert.equal(book.title, 'A Very Tall Man');
  assert.equal(book.level, 'A2');
  assert.equal(book.coverImage, '/assets/stories/pack-book-1/cover.webp');
  assert.equal(book.sentences.length, 2, '重复句子按内容去重');
  assert.equal(book.sentences[0].image, '/assets/stories/pack-book-1/01.webp');
  assert.equal(book.sentences[1].image, '', '没有图片的句子保持无图');
  assert.equal(book.sentences[1].text, 'He looked for a longer one.');
  assert.equal(pack.warnings.length, 1, '重复句子给出提示');
  assert.equal(pack.images.length, 2, '封面与插图都写入了目标路径');
  assert.ok(pack.images[0].data.length > 0, '图片内容随解析结果返回');

  const summary = summarizeStoryPack(pack);
  assert.equal(summary.books, 1);
  assert.equal(summary.sentences, 2);
  assert.equal(summary.images, 2);
});

test('story pack: rejects malformed manifests and unsafe archives', async () => {
  const { parseStoryPack } = await import('../src/story_pack.js');

  assert.throws(() => parseStoryPack(buildZip({ 'other.json': '{}' })), /pack\.json/);
  assert.throws(() => parseStoryPack(buildZip({ 'pack.json': '{}' })), /format/);
  assert.throws(
    () => parseStoryPack(buildZip({ 'pack.json': JSON.stringify({ format: 'linguapulse-story-pack', version: 99, books: [] }) })),
    /版本|books/,
  );
  // A single broken book must not kill the batch: the problem is collected.
  const badId = parseStoryPack(
    buildZip({
      'pack.json': JSON.stringify({
        format: 'linguapulse-story-pack',
        version: 1,
        books: [{ id: 'Bad Id', title: 'x', sentences: [{ text: 'y' }] }],
      }),
    }),
  );
  assert.equal(badId.books.length, 0);
  assert.match(badId.errors.join(' '), /id/);

  const duplicated = parseStoryPack(
    buildZip({
      'pack.json': JSON.stringify({
        format: 'linguapulse-story-pack',
        version: 1,
        books: [
          { id: 'dup-1', title: 'x', sentences: [{ text: 'y' }] },
          { id: 'dup-1', title: 'z', sentences: [{ text: 'y' }] },
        ],
      }),
    }),
  );
  assert.equal(duplicated.books.length, 1);
  assert.match(duplicated.errors.join(' '), /重复/);

  // A path that tries to escape the target directory is refused.
  const { readZipEntries } = await import('../src/zip_reader.js');
  assert.throws(() => readZipEntries(buildZip({ '../evil.txt': 'x' })), /不允许上跳|相对路径/);
});
