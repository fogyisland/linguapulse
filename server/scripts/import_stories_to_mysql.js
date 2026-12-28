/**
 * Imports the active bundled picture-book seed (`seeds/<version>/stories.json`)
 * into the configured MySQL database.
 *
 * Usage:
 *   node scripts/import_stories_to_mysql.js            # add stories missing from DB (default, safe)
 *   node scripts/import_stories_to_mysql.js --replace  # delete existing stories and re-import the bundled seed
 *
 * Configuration comes from `server/.env` (MYSQL_URL or MYSQL_HOST / MYSQL_PORT /
 * MYSQL_USER / MYSQL_PASSWORD / MYSQL_DATABASE), matching the server itself.
 */
import '../src/env.js';
import { MysqlStore } from '../src/mysql_store.js';

const replace = process.argv.includes('--replace');
const mode = replace ? 'replace' : 'missing';
const store = new MysqlStore(
  process.env.MYSQL_URL || {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'linguapulse',
  },
);

try {
  // `init()` creates the schema and performs the initial import on an empty
  // database; running the explicit import afterwards makes the mode explicit
  // and is idempotent when nothing is missing.
  await store.init();
  const result = await store.importStoriesFromSeed({ mode });
  console.log(
    `Stories import (${result.mode}, content version v${result.contentVersion}): ` +
    `inserted ${result.insertedStories} stories ` +
    `(${result.insertedSentences} sentences), skipped ${result.skippedStories} existing; ` +
    `database now has ${result.totalStories} stories / ${result.totalSentences} sentences.`,
  );
  if (result.mode === 'replace') {
    console.log('Existing story edits (if any) were replaced by the bundled seed.');
  }
} finally {
  await store.close().catch((error) => {
    console.error('[import-stories] Failed to close MySQL pool:', error?.message || error);
  });
}
