import './env.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CloudStore } from './store.js';
import { MysqlStore } from './mysql_store.js';
import { InitManager } from './init_manager.js';
import { startServer } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 8787);
// Bind to loopback by default: TLS is expected to be terminated by a reverse
// proxy on the same host. Set HOST=0.0.0.0 explicitly only for direct exposure.
const host = process.env.HOST || '127.0.0.1';

const initManager = new InitManager({ serverRoot });

async function createConfiguredStore() {
  const useMysql =
    process.env.DB_TYPE === 'mysql' ||
    Boolean(process.env.MYSQL_URL || process.env.MYSQL_HOST);
  if (useMysql) {
    const store = new MysqlStore(
      process.env.MYSQL_URL || {
        host: process.env.MYSQL_HOST || '127.0.0.1',
        port: process.env.MYSQL_PORT || 3306,
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || 'linguapulse',
      },
    );
    await store.init();
    return { store, label: 'MySQL' };
  }
  const dbPath =
    process.env.DB_PATH || path.resolve(__dirname, '../data/db.json');
  return { store: new CloudStore(dbPath), label: `JSON (${dbPath})` };
}

let store;
let initSessionFile = null;

if (initManager.isCompleted()) {
  const configured = await createConfiguredStore();
  store = configured.store;
  console.log(`LinguaPulse storage: ${configured.label}`);
  // Accounts are never seeded automatically: the only built-in administrator
  // is the one created by the /init wizard (or an existing legacy account).
  // Content seeds: curriculum lessons, graded vocabulary and level guides are
  // static modules under src/; picture books live in assets/stories/ and are
  // imported into MySQL (`stories` / `story_sentences`) by MysqlStore.init()
  // when the database has no stories yet (JSON mode reads the file directly).
} else {
  let configured = null;
  try {
    configured = await createConfiguredStore();
  } catch (error) {
    console.warn(
      `LinguaPulse: configured storage is not ready yet (${error?.message || error}); starting installer only.`,
    );
  }

  if (configured && (await initManager.isLegacyInitialized(configured.store))) {
    initManager.markLegacyCompleted();
    store = configured.store;
    console.log(`LinguaPulse storage: ${configured.label}`);
    console.log('LinguaPulse: existing installation detected, /init is locked.');
  } else {
    if (configured?.store?.close) {
      await configured.store.close().catch((error) => {
        console.error(
          '[server] Failed to close unused store:',
          error?.message || error,
        );
      });
    }
    initSessionFile = path.join(
      os.tmpdir(),
      `linguapulse-init-session-${process.pid}.json`,
    );
    store = new CloudStore(initSessionFile);
    process.on('exit', () => {
      try {
        if (initSessionFile && fs.existsSync(initSessionFile)) {
          fs.rmSync(initSessionFile, { force: true });
        }
      } catch (error) {
        console.error(
          '[server] Failed to remove init session file:',
          error?.message || error,
        );
      }
    });
    console.log(
      `LinguaPulse: first run detected. Open http://localhost:${port}/init in a browser to initialize the site.`,
    );
  }
}

// The daily voice-catalog audit is a deployment-only feature: startServer
// defaults it to 'off' so tests never hit the upstream endpoint. It can still
// be silenced per-process with VOICE_CATALOG_SCHEDULER=off (isolated servers).
const server = await startServer({
  store,
  port,
  host,
  init: initManager,
  voiceCatalogScheduler: 'on',
});
console.log(`LinguaPulse Cloud listening on http://localhost:${port}`);

let shuttingDown = false;
async function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] Received ${signal}, draining connections...`);
  const forceTimer = setTimeout(() => {
    console.error('[server] Graceful shutdown timed out; forcing exit.');
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  try {
    await new Promise((resolve) => server.close(resolve));
    if (store && typeof store.close === 'function') {
      await store.close();
    }
    clearTimeout(forceTimer);
    console.log('[server] Shutdown complete.');
    process.exit(0);
  } catch (error) {
    console.error('[server] Error during shutdown:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));

// Last-resort guard for post-startup runtime errors. Unhandled socket resets
// (e.g. an outbound TLS peer sending RST) must not take the whole site down;
// unexpected errors are logged with a stack before exiting so supervisors can
// restart the process.
const TRANSIENT_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ECONNABORTED',
  'EPIPE',
  'ETIMEDOUT',
]);
process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (error) => {
  console.error('[server] Uncaught exception:', error);
  if (error && TRANSIENT_NETWORK_CODES.has(error.code)) {
    console.error(
      '[server] Transient network error ignored; server keeps running.',
    );
    return;
  }
  process.exit(1);
});
