import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import { BUILTIN_LESSONS } from './curriculum.js';
import { evaluateUserProficiency } from './evaluator.js';
import { deriveProgress } from './progress_engine.js';
import { assessSpeakingTranscript } from './speaking_scorer.js';
import {
  parseStoryPack,
  summarizeStoryPack,
} from './story_pack.js';
import {
  listAiModels,
  maskAiSettings,
  normalizeAiSettingsPatch,
  readAiSettings,
  resolveAiModel,
  testAiConnection,
} from './ai_client.js';
import {
  maskEmailSettings,
  normalizeEmailSettingsPatch,
  readEmailSettings,
  testEmailConnection,
} from './email_client.js';
import {
  getSceneById,
  listSceneSummaries,
  SCENE_LEVELS,
  summarizeSceneProgress,
} from './scenes.js';
import {
  generateSceneAiReply,
  SCENE_AI_LEVELS,
  validateAiReplyRequest,
} from './scene_ai.js';
import {
  assessSpeech,
  checkSpeechRateLimit,
  getSpeechCapabilities,
  getSpeechConfig,
  parseSpeechRequest,
} from './speech_assessment.js';
import {
  handleTtsSpeech,
  handleNarrationRequest,
  handleEnglishNarrationRequest,
} from './tts_proxy.js';
import { listAsrModels } from './asr_models.js';
import { listTtsModels } from './tts_models.js';
import { readVoiceCatalog, refreshVoiceCatalog, startVoiceCatalogScheduler } from './voice_catalog.js';
import {
  buildSpeechEnv,
  normalizeSpeechSettingsPatch,
  speechSettingsView,
} from './speech_settings.js';
import {
  MAX_RELEASE_BYTES,
  RELEASE_PLATFORM_HINTS,
  RELEASE_PLATFORM_LABELS,
  RELEASE_PLATFORMS,
  adminReleaseView,
  commitReleaseFile,
  createReleaseId,
  findStoredRelease,
  listStoredReleases,
  normalizeReleaseMeta,
  publicReleaseView,
  receiveReleaseUpload,
  releaseContentType,
  releaseStorageDir,
  removeStoredReleaseFile,
  resolveStoredReleasePath,
  saveStoredReleases,
  sortReleases,
} from './client_releases.js';
import {
  validatePassword,
  isTokenExpired,
  dummyPasswordCheck,
  LoginRateLimiter,
  LOGIN_MAX_FAILURES,
  LOGIN_IP_MAX_FAILURES,
} from './auth_guard.js';
import {
  clearWordListCache,
  collectWordListEntries,
  findWordListIds,
  findWordWithRelated,
  getWordList,
  getWordListEntry,
  lookupWords,
  queryAllWordLists,
  queryWordList,
  setWordListExtensionProvider,
  wordListCatalog,
} from './word_lists.js';
import {
  WordListOverrideError,
  diffPayload,
  mergeEntryPayload,
  normalizeCustomList,
  normalizeEntryPayload,
  normalizeWord,
  parseBulkText,
  wordKey,
} from './word_list_overrides.js';
import {
  DONATION_QR_TARGET_BYTES,
  MAX_DONATION_QR_BYTES,
  aboutView,
  deleteDonationQr,
  donationDir,
  donationQrStatus,
  formatAboutProjects,
  normalizeAboutProjects,
  normalizeDonationPatch,
  readAboutSettings,
  readDonationSettings,
  saveDonationQr,
} from './about.js';
import {
  DonationRateLimiter,
  donationAdminView,
  donationPublicView,
  normalizeDonationAdminCreate,
  normalizeDonationAdminPatch,
  normalizeDonationSubmit,
} from './donations.js';
import { getLandingBundle, getPortalAsset, matchPortalRoute } from './web_page.js';
import { USER_VOICE_PATCH_FIELDS } from './store.js';
import { getInitAsset, getInitBundle } from './init_page.js';
import { getContentManifest } from './resources/content_manifest.js';
import { wordbookView } from './wordbook.js';
import {
  queryVocabulary,
  vocabularySummary,
} from './resources/vocabulary.js';
import { levelGuide } from './resources/levels.js';
import {
  normalizeAdminUserPatch,
  normalizeSiteInfoPatch,
  normalizeSitePolicyPatch,
  normalizeAnnouncementPatch,
  normalizeFriendLinkPatch,
  friendLinkPublicView,
  parseAdminPageParams,
  DEFAULT_SITE_POLICY,
} from './admin_helpers.js';
import {
  buildUserRecords,
  buildAdminTracking,
  normalizeLearningEventBatch,
  normalizeTrackingDays,
  trackingRangeSinceIso,
} from './tracking_helpers.js';
import { handleMcpHttp } from './mcp.js';
import {
  getClientIp,
  setCorsHeaders,
  sendJson,
  sendCsv,
  positiveIntParam,
  readJsonBody,
  readRawBody,
  decodePathSegment,
} from './http_helpers.js';

/** robots.txt for crawlers: the portal workspaces are public content, while
 *  the API surface, the TTS proxy, the installer, the admin console and the
 *  internal hashed assets stay out of search indexes. The file is static and
 *  intentionally free of absolute URLs so it works on any deployment domain. */
const ROBOTS_TXT = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  'Disallow: /v1/',
  'Disallow: /mcp',
  'Disallow: /init',
  'Disallow: /admin',
  'Disallow: /assets/',
  'Disallow: /portal-assets/',
  '',
].join('\n');
/**
 * Creates the HTTP request handler for LinguaPulse Cloud Platform.
 */

/** Web App Manifest served at /manifest.webmanifest. */
const PWA_MANIFEST = JSON.stringify(
  {
    name: '灵光英语',
    short_name: '灵光英语',
    description: '分级精听听写、音素级发音评测与 CEFR 能力档案',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#2563eb',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  },
  null,
  2,
);

/** App icon served at /icon.svg (same mark as the favicon). */
const PWA_ICON_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
  "<rect width='64' height='64' rx='14' fill='#2563eb'/>" +
  "<path d='M20 40V24h6a5 5 0 0 1 0 10h-6m6 0l7 6' stroke='#fff' stroke-width='4' fill='none' " +
  "stroke-linecap='round' stroke-linejoin='round'/></svg>";

/**
 * Offline service worker.
 *
 * Network-first for pages and public read-only APIs (so a deploy is picked up
 * immediately while online), cache-first only for the content-hashed assets.
 * Private endpoints (auth, user data, admin, sync) are never cached.
 */
const PWA_SERVICE_WORKER = `
const CACHE = 'lp-portal-v1';
const NEVER_CACHE = [
  '/api/users', '/api/admin', '/api/auth', '/api/sync', '/api/learning',
  '/api/assess', '/api/speech', '/api/wordlists/lookup', '/mcp', '/init',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(['/', '/manifest.webmanifest', '/icon.svg']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE.some((prefix) => url.pathname.startsWith(prefix))) return;

  // Content-hashed assets never change: serve them from the cache first.
  if (url.pathname.startsWith('/portal-assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })),
    );
    return;
  }

  // Everything else: network first, cache fallback for offline reading.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('/'))),
  );
});
`;

export function createApp(initialStore, options = {}) {
  const init = options.init || null;
  const loginLimiter = options.loginLimiter || new LoginRateLimiter();
  const registerIpMax = Number(process.env.REGISTER_RATE_LIMIT_MAX || 30);
  const registerLimiter =
    options.registerLimiter ||
    new LoginRateLimiter({
      maxFailures: registerIpMax,
      ipMaxFailures: registerIpMax,
      windowMs: 15 * 60 * 1000,
    });
  const speakingIpMax = Number(process.env.SPEAKING_RATE_LIMIT_MAX || 60);
  const speakingLimiter =
    options.speakingLimiter ||
    new LoginRateLimiter({
      maxFailures: speakingIpMax,
      ipMaxFailures: speakingIpMax,
      windowMs: 15 * 60 * 1000,
    });
  // AI deep-response calls cost upstream tokens: stricter budget than speech.
  const sceneAiMax = Number(process.env.SCENE_AI_RATE_LIMIT_MAX || 20);
  const sceneAiLimiter =
    options.sceneAiLimiter ||
    new LoginRateLimiter({
      maxFailures: sceneAiMax,
      ipMaxFailures: sceneAiMax,
      windowMs: 15 * 60 * 1000,
    });
  const donationSubmitMax = Number(process.env.DONATION_RATE_LIMIT_MAX || 5);
  const donationLimiter =
    options.donationLimiter ||
    new DonationRateLimiter(donationSubmitMax, 60 * 60 * 1000);
  const storeRef = { current: initialStore };
  // The word-list catalogue merges admin extensions synchronously, so the
  // provider resolves them from the active store's in-memory snapshot.
  setWordListExtensionProvider(() => {
    const store = storeRef.current;
    if (!store || typeof store.getCachedWordListExtensions !== 'function') {
      return { customLists: [], overrides: [] };
    }
    return store.getCachedWordListExtensions();
  });
  if (init) {
    init.activateStore = async (activeStore) => {
      storeRef.current = activeStore;
      clearWordListCache();
    };
  }

  return async (req, res) => {
    setCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', 'http://localhost');
    const pathName = url.pathname;
    const store = storeRef.current;

    try {
      if (pathName === '/init' || pathName === '/init/') {
        return serveInitPage(req, res, init);
      }

      if (pathName.startsWith('/api/init/')) {
        return await handleInitApi(req, res, pathName, init);
      }

      // Content-hashed portal assets (CSS + client JS). Served before the init
      // gate so an already-loaded portal page keeps working even if the site
      // later reports an unfinished initialization.
      if (req.method === 'GET' && pathName.startsWith('/portal-assets/')) {
        const asset = getPortalAsset(pathName) || getInitAsset(pathName);
        if (!asset) return sendJson(res, 404, { error: 'Asset not found' });
        return sendPortalAsset(req, res, asset);
      }

      // robots.txt is served before the init gate as well: crawlers request
      // it before any session exists and must never be bounced to /init.
      // PWA assets: manifest, icon and the offline service worker. They are
      // public and static, so they are answered before the init gate.
      if (req.method === 'GET' && pathName === '/manifest.webmanifest') {
        const raw = Buffer.from(PWA_MANIFEST, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'application/manifest+json; charset=utf-8',
          'Content-Length': raw.length,
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(raw);
        return;
      }
      if (req.method === 'GET' && pathName === '/icon.svg') {
        const raw = Buffer.from(PWA_ICON_SVG, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Length': raw.length,
          'Cache-Control': 'public, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(raw);
        return;
      }
      if (req.method === 'GET' && pathName === '/sw.js') {
        const raw = Buffer.from(PWA_SERVICE_WORKER, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Content-Length': raw.length,
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(raw);
        return;
      }

      if (req.method === 'GET' && pathName === '/robots.txt') {
        res.writeHead(200, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400',
        });
        res.end(ROBOTS_TXT);
        return;
      }

      // MCP (Model Context Protocol) endpoint for AI tools. Authentication
      // uses the same Bearer token as the portal; tool calls require it.
      if (pathName === '/mcp' || pathName === '/mcp/') {
        if (init && !init.isCompleted()) {
          return sendJson(res, 503, {
            error: '站点尚未完成初始化',
            initUrl: '/init',
            redirect: '/init',
          });
        }
        return await handleMcpHttp(req, res, { store, authenticate, url });
      }

      if (init && !init.isCompleted()) {
        if (req.method === 'GET' && matchPortalRoute(pathName)) {
          res.writeHead(302, { Location: '/init', 'Cache-Control': 'no-store' });
          res.end();
          return;
        }
        if (pathName.startsWith('/api/')) {
          return sendJson(res, 503, {
            error: '站点尚未完成初始化',
            initUrl: '/init',
            redirect: '/init',
          });
        }
      }

      // Legacy route: 大学 4-6 级速记 used to be its own workspace; it now lives
      // in the 单词速记 stage filter, so old links and bookmarks land on that
      // filter instead of 404.
      if (req.method === 'GET' && (pathName === '/cetsprint' || pathName === '/cetsprint/')) {
        res.writeHead(302, {
          Location: '/wordsprint?stage=cet46',
          'Cache-Control': 'no-store',
        });
        res.end();
        return;
      }

      // Every portal workspace has its own URL (/daily, /curriculum, …), and
      // the overview workspace is simply the default page at `/`. `/overview`,
      // `/index.html` and trailing slashes redirect to the canonical URL while
      // preserving the query string.
      if (req.method === 'GET') {
        const portalTab = matchPortalRoute(pathName);
        if (portalTab) {
          const canonical = portalTab === 'overview' ? '/' : '/' + portalTab;
          if (pathName !== canonical) {
            res.writeHead(302, {
              Location: canonical + url.search,
              'Cache-Control': 'no-store',
            });
            res.end();
            return;
          }
          return sendHtmlBundle(req, res, getLandingBundle(portalTab));
        }
      }

      if (req.method === 'GET' && pathName === '/health') {
        return sendJson(res, 200, {
          ok: true,
          service: 'lingua-pulse-cloud',
          version: '1.0.0',
          timestamp: new Date().toISOString(),
        });
      }

      // Edge-TTS cloud proxy (OpenAI-compatible). The App calls this route
      // only when Edge TTS is enabled in its local settings; the server
      // forwards to the self-hosted openai-edge-tts upstream.
      if (pathName === '/v1/audio/speech') {
        return handleTtsSpeech(req, res, { store, url });
      }

      // Public Chinese narration for signed-out visitors: whitelisted portal
      // phrases only, voice from the site configuration, same disk cache.
      // (Method mismatches are answered 405 inside the handler.)
      if (pathName === '/api/narration/zh') {
        return handleNarrationRequest(req, res, {
          url,
          resolveNarrationVoice: async () =>
            (await resolvePublicSiteInfo(store, init)).chineseVoice,
        });
      }

      // Public English sentence narration (story reading) for signed-out
      // visitors: arbitrary short English text, site reading voice resolved
      // server-side, same-host guard + rate limit + disk cache as /zh.
      if (pathName === '/api/narration/en') {
        return handleEnglishNarrationRequest(req, res, {
          url,
          resolveNarrationVoice: async () => {
            const site = await resolvePublicSiteInfo(store, init);
            return site.readingVoice || site.defaultVoice;
          },
        });
      }

      if (req.method === 'GET' && pathName === '/v1/models') {
        return sendJson(res, 200, {
          object: 'list',
          data: [
            { id: 'tts-1', object: 'model', owned_by: 'lingua-pulse-edge-tts' },
          ],
        });
      }

      // Static assets (generated picture-book illustrations, audio, etc.)
      if (req.method === 'GET' && pathName.startsWith('/assets/')) {
        return serveAsset(req, res, pathName);
      }

      // Public site identity edited by the installer or the admin console.
      if (req.method === 'GET' && pathName === '/api/site-info') {
        return sendJson(res, 200, {
          site: await resolvePublicSiteInfo(store, init),
          policy: await resolveSitePolicy(store),
        });
      }

      // Public announcements (published only, pinned first).
      if (req.method === 'GET' && pathName === '/api/announcements') {
        const limit = Math.min(
          50,
          Math.max(1, Number(url.searchParams.get('limit')) || 10),
        );
        const result = await store.listAnnouncements({
          publishedOnly: true,
          limit,
          offset: 0,
        });
        return sendJson(res, 200, {
          items: result.items,
          total: result.total,
          generatedAt: new Date().toISOString(),
        });
      }

      // Public friend links (enabled only, sorted by sortOrder asc). These
      // are rendered by the portal sidebar; disabled entries stay private.
      if (req.method === 'GET' && pathName === '/api/friend-links') {
        const enabled = sortFriendLinks(await listFriendLinks(store)).filter(
          (link) => link.enabled,
        );
        return sendJson(res, 200, {
          items: enabled.map(friendLinkPublicView),
          total: enabled.length,
          generatedAt: new Date().toISOString(),
        });
      }

      // Public donation summary: goal progress + latest confirmed records.
      // Used by the portal donate workspace and the client about pages.
      if (req.method === 'GET' && pathName === '/api/donations/summary') {
        const settings = (await store.getSiteSettings()) || {};
        const donation = readDonationSettings(settings);
        const qr = donationQrStatus(donation);
        const stats = await store.getDonationStats();
        const recent = await store.listDonations({
          confirmedOnly: true,
          limit: 10,
          offset: 0,
        });
        return sendJson(res, 200, {
          enabled: donation.enabled && qr.available,
          goalCents: donation.goalCents,
          goalNote: donation.goalNote,
          raisedCents: stats.confirmedCents,
          supporters: stats.supporters,
          recent: recent.items.map(donationPublicView),
          donation: {
            note: donation.note,
            wechatId: donation.wechatId,
            qrUrl: qr.available ? qr.url : '',
          },
          generatedAt: new Date().toISOString(),
        });
      }

      // Public confirmed donation leaderboard (paginated).
      if (req.method === 'GET' && pathName === '/api/donations') {
        const limit = Math.min(
          100,
          Math.max(1, Number(url.searchParams.get('limit')) || 20),
        );
        const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
        const result = await store.listDonations({
          confirmedOnly: true,
          limit,
          offset,
        });
        return sendJson(res, 200, {
          items: result.items.map(donationPublicView),
          total: result.total,
          limit: result.limit,
          offset: result.offset,
          generatedAt: new Date().toISOString(),
        });
      }

      // Public pledge submission: creates a pending record that an
      // administrator confirms after the WeChat transfer arrives.
      if (req.method === 'POST' && pathName === '/api/donations') {
        const settings = (await store.getSiteSettings()) || {};
        const donation = readDonationSettings(settings);
        const qr = donationQrStatus(donation);
        if (!donation.enabled || !qr.available) {
          return sendJson(res, 403, { error: '当前未开放捐助通道' });
        }
        const body = await readJsonBody(req);
        const normalized = normalizeDonationSubmit(body);
        if (!normalized.ok) {
          return sendJson(res, 400, { error: normalized.error });
        }
        // Only submissions that pass validation consume rate-limit quota, so
        // a typo in the amount never locks a legitimate supporter out.
        const ip = getClientIp(req) || 'unknown';
        if (!donationLimiter.allow(ip)) {
          return sendJson(res, 429, { error: '提交过于频繁，请稍后再试' });
        }
        const record = await store.createDonation({
          ...normalized.donation,
          status: 'pending',
          source: 'portal',
        });
        return sendJson(res, 201, {
          ok: true,
          donation: donationPublicView(record),
        });
      }

      // Public status tracker for pledges submitted on this device: the
      // portal stores record ids in localStorage and polls their status.
      if (req.method === 'GET' && pathName === '/api/donations/mine') {
        const rawIds = String(url.searchParams.get('ids') || '');
        const ids = rawIds
          .split(',')
          .map((id) => id.trim())
          .filter((id) => /^don_[0-9a-f-]{8,64}$/i.test(id))
          .slice(0, 20);
        const items = [];
        for (const id of ids) {
          const record = await store.getDonation(id);
          if (record) items.push(donationPublicView(record));
        }
        return sendJson(res, 200, { items, generatedAt: new Date().toISOString() });
      }

      // Public download catalogue: only published client releases are listed,
      // and download URLs resolve by id (binary storage paths stay private).
      if (req.method === 'GET' && pathName === '/api/releases') {
        const all = await listStoredReleases(store);
        const items = sortReleases(all.filter((item) => item.published)).map(
          publicReleaseView,
        );
        return sendJson(res, 200, {
          items,
          total: items.length,
          platforms: RELEASE_PLATFORMS.map((id) => ({
            id,
            label: RELEASE_PLATFORM_LABELS[id],
            hint: RELEASE_PLATFORM_HINTS[id],
          })),
          generatedAt: new Date().toISOString(),
        });
      }

      const publicReleaseDownloadMatch = pathName.match(
        /^\/api\/releases\/([^/]+)\/download$/,
      );
      if (req.method === 'GET' && publicReleaseDownloadMatch) {
        const releaseId = decodePathSegment(publicReleaseDownloadMatch[1]);
        const release = await findStoredRelease(store, releaseId);
        if (!release || !release.published) {
          return sendJson(res, 404, { error: '安装包不存在或尚未发布' });
        }
        return serveReleaseDownload(req, res, release);
      }

      // Public word-list catalogue (初中英语 3000 词 / 高中英语 5000 词).
      // The catalogue only exposes curated metadata; entries are served by id.
      if (req.method === 'GET' && pathName === '/api/wordlists') {
        const catalog = wordListCatalog();
        if (!catalog.available) {
          console.warn('[wordlists] 词表数据不可用:', catalog.warnings.join(' | '));
        }
        return sendJson(res, 200, {
          available: catalog.available,
          warnings: catalog.warnings,
          items: catalog.lists,
          total: catalog.lists.length,
          generatedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/wordlists/all/entries') {
        const result = queryAllWordLists({
          stage: url.searchParams.get('stage') || 'all',
          q: url.searchParams.get('q') || '',
          letter: url.searchParams.get('letter') || '',
          page: Number(url.searchParams.get('page')) || 1,
          pageSize: Number(url.searchParams.get('pageSize')) || 40,
        });
        if (!result) return sendJson(res, 503, { error: '词表数据不可用' });
        return sendJson(res, 200, result);
      }

      if (req.method === 'GET' && pathName === '/api/wordlists/context') {
        const word = String(url.searchParams.get('word') || '').trim();
        if (!word) return sendJson(res, 400, { error: '缺少 word 参数' });
        const { entry, relatedWords } = findWordWithRelated(word, {
          stage: url.searchParams.get('stage') || '',
        });
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const wordRe = new RegExp(`\\b${escaped}\\b`, 'i');

        const sentences = BUILTIN_LESSONS
          .filter((l) => wordRe.test(String(l.text || '')))
          .slice(0, 6)
          .map((l) => ({
            id: l.id,
            text: l.text,
            translation: l.translation || '',
            difficulty: l.difficulty || 'B1',
            category: l.category || '课程',
          }));

        const storyQuery = await store.queryStories({ q: word, limit: 12, offset: 0 });
        const storyList = Array.isArray(storyQuery && storyQuery.items) ? storyQuery.items : [];
        const articles = [];
        for (const summary of storyList) {
          const story = await store.getStory(summary.id);
          if (!story) continue;
          const sents = Array.isArray(story.sentences) ? story.sentences : [];
          const matchIdx = sents.findIndex((s) => wordRe.test(String(s.en || s.text || '')));
          if (matchIdx < 0) continue;
          const prev = matchIdx > 0 ? sents[matchIdx - 1] : null;
          const cur = sents[matchIdx];
          const next = matchIdx + 1 < sents.length ? sents[matchIdx + 1] : null;
          articles.push({
            storyId: story.id,
            title: story.title || story.titleZh || story.id,
            titleZh: story.titleZh || '',
            difficulty: story.difficulty || 'B1',
            category: story.category || '故事',
            excerptEn: [prev, cur, next]
              .filter(Boolean)
              .map((s) => s.en || s.text || '')
              .join(' '),
            matchEn: cur.en || cur.text || '',
            matchZh: cur.zh || cur.translation || '',
          });
          if (articles.length >= 4) break;
        }

        return sendJson(res, 200, {
          word,
          entry,
          sentences,
          articles,
          relatedWords,
        });
      }

      // Batch entry lookup for the wordbook workspace and the global search.
      if (req.method === 'POST' && pathName === '/api/wordlists/lookup') {
        const body = await readJsonBody(req);
        const words = Array.isArray(body.words) ? body.words.slice(0, 200) : [];
        if (!words.length) return sendJson(res, 400, { error: '缺少 words 数组' });
        return sendJson(res, 200, { items: lookupWords(words) });
      }

      // CSV / Anki export of one list, using the same filters as the browser.
      const wordListExportMatch = pathName.match(/^\/api\/wordlists\/([^/]+)\/export$/);
      if (req.method === 'GET' && wordListExportMatch) {
        const listId = decodePathSegment(wordListExportMatch[1]);
        const format = url.searchParams.get('format') === 'anki' ? 'anki' : 'csv';
        const result = collectWordListEntries(listId, {
          q: url.searchParams.get('q') || '',
          letter: url.searchParams.get('letter') || '',
          limit: Number(url.searchParams.get('limit')) || 20000,
        });
        if (!result) return sendJson(res, 404, { error: '词表不存在' });
        const safeName = String(result.list.id).replace(/[^a-z0-9-]/gi, '-');
        if (format === 'anki') {
          const rows = result.items.map((entry) =>
            [
              entry.word + (entry.phonetic ? ' /' + entry.phonetic + '/' : ''),
              [
                ...entry.translations.map((item) => (item.pos ? item.pos + ' ' : '') + item.mean),
                ...entry.phrases.map((item) => item.phrase + ' — ' + item.mean),
                ...entry.examples.map((item) => (item.zh ? item.en + '（' + item.zh + '）' : item.en)),
              ].join('\n'),
              entry.translations.map((item) => item.pos).filter(Boolean).join('/'),
            ].join('\t'),
          );
          const raw = Buffer.from(rows.join('\r\n'), 'utf8');
          res.writeHead(200, {
            'Content-Type': 'text/tab-separated-values; charset=utf-8',
            'Content-Disposition': `attachment; filename="${safeName}-anki.tsv"`,
            'Content-Length': raw.length,
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'X-Export-Rows': String(result.items.length),
            'X-Export-Truncated': result.truncated ? '1' : '0',
            'X-Export-Total': String(result.total),
          });
          res.end(raw);
          return;
        }
        const rows = result.items.map((entry) => [
          entry.word,
          entry.phonetic || '',
          entry.translations.map((item) => (item.pos ? item.pos + ' ' : '') + item.mean).join('；'),
          entry.phrases.map((item) => item.phrase + ' = ' + item.mean).join('；'),
          entry.examples.map((item) => item.en).join(' / '),
          entry.examples.map((item) => item.zh).filter(Boolean).join(' / '),
        ]);
        return sendCsv(
          res,
          `${safeName}.csv`,
          ['单词', '音标', '释义', '词组', '例句', '例句翻译'],
          rows,
          { total: result.total, truncated: result.truncated },
        );
      }

      // Cross-content search for the global search box (words / stories / lessons).
      if (req.method === 'GET' && pathName === '/api/search') {
        const q = String(url.searchParams.get('q') || '').trim();
        if (!q) return sendJson(res, 400, { error: '缺少 q 参数' });
        const words = queryAllWordLists({ stage: 'every', q, page: 1, pageSize: 8 });
        const stories = await store.queryStories({ q, limit: 6, offset: 0 });
        const needle = q.toLowerCase();
        const lessons = BUILTIN_LESSONS.filter(
          (lesson) =>
            String(lesson.text || '').toLowerCase().includes(needle) ||
            String(lesson.translation || '').includes(q),
        )
          .slice(0, 6)
          .map((lesson) => ({
            id: lesson.id,
            text: lesson.text,
            translation: lesson.translation || '',
            difficulty: lesson.difficulty || 'B1',
            category: lesson.category || '',
          }));
        return sendJson(res, 200, {
          q,
          words: words ? words.items : [],
          wordTotal: words ? words.total : 0,
          stories: Array.isArray(stories && stories.items) ? stories.items : [],
          storyTotal: Number(stories && stories.total) || 0,
          lessons,
        });
      }

      const wordListEntriesMatch = pathName.match(/^\/api\/wordlists\/([^/]+)\/entries$/);
      if (req.method === 'GET' && wordListEntriesMatch) {
        const listId = decodePathSegment(wordListEntriesMatch[1]);
        const result = queryWordList(listId, {
          q: url.searchParams.get('q') || '',
          letter: url.searchParams.get('letter') || '',
          page: Number(url.searchParams.get('page')) || 1,
          pageSize: Number(url.searchParams.get('pageSize')) || 40,
        });
        if (!result) return sendJson(res, 404, { error: '词表不存在' });
        return sendJson(res, 200, result);
      }

      const wordListEntryMatch = pathName.match(/^\/api\/wordlists\/([^/]+)\/entries\/([^/]+)$/);
      if (req.method === 'GET' && wordListEntryMatch) {
        const listId = decodePathSegment(wordListEntryMatch[1]);
        const word = decodePathSegment(wordListEntryMatch[2]);
        const entry = getWordListEntry(listId, word);
        if (!entry) return sendJson(res, 404, { error: '单词不存在' });
        return sendJson(res, 200, { entry });
      }

      // Public "about project" payload: how the system is built, who maintains
      // it and the (optional) donation block.
      if (req.method === 'GET' && pathName === '/api/about') {
        const settings = await store.getSiteSettings();
        return sendJson(res, 200, aboutView(settings || {}));
      }

      if (req.method === 'GET' && pathName === '/api/resources/overview') {
        const content = getContentManifest();
        return sendJson(res, 200, {
          curriculum: BUILTIN_LESSONS.length,
          vocabulary: vocabularySummary(),
          stories: await store.getStorySummary(),
          contentVersion: content.version,
          content,
          generatedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/resources/vocabulary') {
        const level = url.searchParams.get('level') || '';
        const track = url.searchParams.get('track') || '';
        const q = url.searchParams.get('q') || '';
        const limit = Number(url.searchParams.get('limit')) || 40;
        const offset = Number(url.searchParams.get('offset')) || 0;
        const bundled = queryVocabulary({ level, track, q, limit: 10000, offset: 0 });
        const merged = [...bundled.items, ...customCefrVocabulary({ level, track, q })];
        return sendJson(res, 200, {
          total: merged.length,
          offset,
          limit,
          items: merged.slice(offset, offset + limit),
        });
      }

      if (req.method === 'GET' && pathName === '/api/resources/stories') {
        const result = await store.queryStories({
          level: url.searchParams.get('level') || '',
          topic: url.searchParams.get('topic') || '',
          q: url.searchParams.get('q') || '',
          limit: Number(url.searchParams.get('limit')) || 20,
          offset: Number(url.searchParams.get('offset')) || 0,
        });
        return sendJson(res, 200, result);
      }

      const storyMatch = pathName.match(/^\/api\/resources\/stories\/([^/]+)$/);
      if (req.method === 'GET' && storyMatch) {
        const story = await store.getStory(decodePathSegment(storyMatch[1]));
        if (!story) return sendJson(res, 404, { error: 'Story not found' });
        return sendJson(res, 200, { story });
      }

      // Turns one picture book into a dictation lesson pack (course expansion).
      const storyLessonMatch = pathName.match(/^\/api\/resources\/stories\/([^/]+)\/lesson$/);
      if (req.method === 'GET' && storyLessonMatch) {
        const story = await store.getStory(decodePathSegment(storyLessonMatch[1]));
        if (!story) return sendJson(res, 404, { error: 'Story not found' });
        const sentences = Array.isArray(story.sentences) ? story.sentences : [];
        const items = sentences
          .slice(0, 20)
          .map((sentence, index) => ({
            id: `${story.id}#${index}`,
            text: String(sentence.en || sentence.text || '').trim(),
            translation: String(sentence.zh || sentence.translation || '').trim(),
            ipa: '',
            cues: [],
            difficulty: story.difficulty || 'B1',
            category: '绘本 · ' + (story.title || story.id),
            track: 'story',
          }))
          .filter((item) => item.text);
        return sendJson(res, 200, {
          storyId: story.id,
          title: story.title || story.id,
          items,
        });
      }

      // Public learning leaderboard: ranks active learners by the progress
      // derived from their cloud attempt log. Guests may view the board; a
      // signed-in caller additionally receives their own entry as `me`.
      if (req.method === 'GET' && pathName === '/api/leaderboard') {
        const limit = positiveIntParam(url, 'limit', 10, 1, 50);
        const metric = url.searchParams.get('metric') === 'streak' ? 'streak' : 'xp';
        const boardUser = await authenticate(req, store);
        const ranked = await getCachedLeaderboardEntries(store, metric);
        const meId = boardUser ? boardUser.id : '';
        const mine = meId ? ranked.find((entry) => entry.id === meId) || null : null;
        const items = ranked.slice(0, limit).map((entry) => ({
          ...entry,
          isMe: entry.id === meId,
        }));
        return sendJson(res, 200, {
          items,
          me: mine ? { ...mine, isMe: true } : null,
          total: ranked.length,
          limit,
          metric,
          generatedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/daily-practice') {
        const authUser = await authenticate(req, store);
        const dateKey =
          (url.searchParams.get('date') || '').trim() ||
          new Date().toISOString().slice(0, 10);
        const count = Math.min(
          10,
          Math.max(1, Number(url.searchParams.get('count')) || 3),
        );
        const custom = authUser ? await store.getCustomLessons(authUser.id) : [];
        const pool = [...BUILTIN_LESSONS, ...custom];
        // The cloud generates the daily pack for each learner automatically:
        // the user id offsets the rotation so every account gets its own set,
        // while the same account keeps the same pack all day across devices.
        const picked = pickDailyLessons(pool, dateKey, count, authUser ? authUser.id : '');

        const attempts = authUser ? await store.getUserAttempts(authUser.id) : [];
        const items = picked.map((lesson) => {
          const todayAttempts = attempts.filter(
            (a) =>
              a.sentenceId === lesson.id &&
              dayKeyOfAttempt(a) === dateKey,
          );
          const dictation = bestScore(todayAttempts, 'dictation');
          const speaking = bestScore(todayAttempts, 'pronunciation');
          const best = Math.max(dictation, speaking);
          return {
            sentenceId: lesson.id,
            text: lesson.text,
            translation: lesson.translation,
            ipa: lesson.ipa || '',
            difficulty: lesson.difficulty,
            category: lesson.category,
            cues: lesson.cues || [],
            dictationScore: dictation,
            speakingScore: speaking,
            attemptsToday: todayAttempts.length,
            completed: best >= 80,
          };
        });

        return sendJson(res, 200, {
          date: dateKey,
          count: items.length,
          completedCount: items.filter((i) => i.completed).length,
          items,
          syncedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/lessons') {
        const authUser = await authenticate(req, store);
        const diffFilter = (url.searchParams.get('difficulty') || '')
          .trim()
          .toUpperCase();
        const custom = authUser ? await store.getCustomLessons(authUser.id) : [];
        const all = [...BUILTIN_LESSONS, ...custom];
        const filtered = diffFilter
          ? all.filter((l) => l.difficulty === diffFilter)
          : all;
        return sendJson(res, 200, {
          lessons: filtered,
          total: filtered.length,
          levels: levelGuide(),
        });
      }

      // ---------------- Scene-based dialogue training ----------------
      // Static content registry. Progress replays the pronunciation attempts
      // recorded through /api/assess/speaking with sentenceId "scene:<id>:<turn>".
      if (req.method === 'GET' && pathName === '/api/scenes') {
        const scenes = listSceneSummaries();
        let aiCoach = { enabled: false, levels: SCENE_AI_LEVELS };
        try {
          const ai = await readAiSettings(store);
          aiCoach = { enabled: ai.enabled === true, levels: SCENE_AI_LEVELS };
        } catch (error) {
          console.error('[scenes] failed to read AI settings for catalog:', error?.message || error);
        }
        return sendJson(res, 200, { scenes, levels: SCENE_LEVELS, total: scenes.length, aiCoach });
      }
      if (req.method === 'GET' && pathName === '/api/scenes/progress') {
        const authUser = await authenticate(req, store);
        if (!authUser) {
          return sendJson(res, 401, { error: '请先登录后查看场景进度' });
        }
        const attempts = await store.getUserAttempts(authUser.id);
        return sendJson(res, 200, { progress: summarizeSceneProgress(attempts) });
      }
      if (req.method === 'GET' && pathName.startsWith('/api/scenes/')) {
        const sceneId = decodeURIComponent(pathName.slice('/api/scenes/'.length).split('?')[0]);
        const scene = getSceneById(sceneId);
        if (!scene) {
          return sendJson(res, 404, { error: '场景不存在或尚未上线' });
        }
        return sendJson(res, 200, { scene });
      }

      // AI deep-response branch (B2/C1 only): the system role improvises an
      // in-character reply to the learner's chosen line. Login required, both
      // user- and IP-keyed rate limits, and every failure returns
      // `fallback: true` so the client silently keeps the scripted dialogue.
      if (req.method === 'POST' && /^\/api\/scenes\/[a-z0-9-]+\/ai-reply$/.test(pathName)) {
        const authUser = await authenticate(req, store);
        if (!authUser) {
          return sendJson(res, 401, { error: '请先登录后再使用 AI 深度应答' });
        }
        const sceneAiLimitEntries = [
          { key: `scene_ai_user:${authUser.id}`, max: sceneAiLimiter.maxFailures || sceneAiMax },
          { key: `scene_ai_ip:${getClientIp(req)}`, max: sceneAiLimiter.ipMaxFailures || sceneAiMax },
        ];
        const sceneAiLimit = sceneAiLimiter.check(sceneAiLimitEntries);
        if (!sceneAiLimit.allowed) {
          res.setHeader('Retry-After', String(sceneAiLimit.retryAfterSeconds));
          return sendJson(res, 429, {
            error: `AI 深度应答请求过于频繁，请 ${sceneAiLimit.retryAfterSeconds} 秒后再试`,
            retryAfterSeconds: sceneAiLimit.retryAfterSeconds,
            fallback: true,
          });
        }
        sceneAiLimiter.recordFailure(sceneAiLimitEntries);
        const sceneAiBody = await readJsonBody(req);
        const sceneAiId = pathName.slice('/api/scenes/'.length, -'/ai-reply'.length);
        const verdict = validateAiReplyRequest({
          sceneId: sceneAiId,
          turnIndex: sceneAiBody?.turnIndex,
          chosenSlot: sceneAiBody?.chosenSlot,
        });
        if (!verdict.ok) {
          return sendJson(res, verdict.status, { error: verdict.error });
        }
        const aiSettings = await readAiSettings(store);
        if (!aiSettings.enabled) {
          return sendJson(res, 503, {
            error: 'AI 深度应答未启用（管理员可在控制台开启 AI 服务）',
            fallback: true,
          });
        }
        try {
          const reply = await generateSceneAiReply({
            ai: aiSettings,
            scene: verdict.scene,
            turnIndex: verdict.turnIndex,
            choice: verdict.choice,
          });
          return sendJson(res, 200, { ok: true, reply });
        } catch (error) {
          console.error('[scenes] AI deep reply failed:', error?.message || error);
          return sendJson(res, 502, {
            error: 'AI 深度应答失败：' + (error?.message || '未知错误'),
            fallback: true,
          });
        }
      }

      if (req.method === 'POST' && pathName === '/api/assess/speaking') {
        const speakingIpKey = `speak_ip:${getClientIp(req)}`;
        const speakingLimit = speakingLimiter.check([
          { key: speakingIpKey, max: speakingLimiter.ipMaxFailures || speakingIpMax },
        ]);
        if (!speakingLimit.allowed) {
          res.setHeader('Retry-After', String(speakingLimit.retryAfterSeconds));
          return sendJson(res, 429, {
            error: `口语评测请求过于频繁，请 ${speakingLimit.retryAfterSeconds} 秒后再试`,
            retryAfterSeconds: speakingLimit.retryAfterSeconds,
          });
        }
        speakingLimiter.recordFailure([
          { key: speakingIpKey, max: speakingLimiter.ipMaxFailures || speakingIpMax },
        ]);
        const body = await readJsonBody(req);
        const referenceText = String(body.referenceText || '').trim();
        const spokenText = String(body.spokenText || '').trim();
        if (!referenceText) {
          return sendJson(res, 400, { error: 'referenceText 不能为空' });
        }
        if (referenceText.length > 2000) {
          return sendJson(res, 400, { error: 'referenceText 长度不能超过 2000 字符' });
        }
        if (spokenText.length > 4000) {
          return sendJson(res, 400, { error: 'spokenText 长度不能超过 4000 字符' });
        }
        const sentenceId = String(body.sentenceId || 'custom').slice(0, 120);
        const assessment = assessSpeakingTranscript({
          referenceText,
          spokenText,
          durationMs: Number(body.durationMs ?? 2400),
        });

        const authUser = await authenticate(req, store);
        let level = null;
        if (authUser) {
          await store.addAttempts(authUser.id, [
            {
              clientAttemptId:
                body.clientAttemptId || `web_spk_${crypto.randomUUID()}`,
              sentenceId,
              mode: 'pronunciation',
              difficulty: String(body.difficulty || 'B1').toUpperCase(),
              overallScore: assessment.overallScore,
              accuracyScore: assessment.accuracyScore,
              fluencyScore: assessment.fluencyScore,
              completenessScore: assessment.completenessScore,
              prosodyScore: assessment.prosodyScore,
              weakPhonemes: assessment.weakPhonemes,
              recognizedText: spokenText,
              referenceText,
              localDate: body.localDate,
              createdAt: new Date().toISOString(),
            },
          ]);
          invalidateTrackingSnapshotCache(store);
          level = evaluateUserProficiency(await store.getUserAttempts(authUser.id));
        }

        return sendJson(res, 200, {
          assessment,
          level,
        });
      }

      // Tiered speech assessment: free accounts stay on local transcript
      // scoring; paid accounts can use the server-side cloud provider.
      // Downloadable offline ASR model catalog for the mobile app.
      if (req.method === 'GET' && pathName === '/api/speech/models') {
        return sendJson(res, 200, {
          models: listAsrModels(),
          generatedAt: new Date().toISOString(),
        });
      }

      // Downloadable offline TTS (Kokoro) model catalog for the mobile app.
      if (req.method === 'GET' && pathName === '/api/speech/tts-models') {
        return sendJson(res, 200, {
          models: listTtsModels(),
          generatedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/assess/speech/capabilities') {
        const caller = await authenticate(req, store);
        const settings = (await store.getSiteSettings()) || {};
        const speechEnv = buildSpeechEnv(settings.speech);
        return sendJson(
          res,
          200,
          getSpeechCapabilities({
            plan: caller?.plan || 'free',
            env: speechEnv,
          }),
        );
      }

      if (req.method === 'POST' && pathName === '/api/assess/speech') {
        return await handleSpeechAssessment(req, res, {
          store,
          speechFetch: options.speechFetch || null,
        });
      }

      if (req.method === 'POST' && pathName === '/api/auth/register') {
        const registerIpKey = `reg_ip:${getClientIp(req)}`;
        const registerLimit = registerLimiter.check([
          {
            key: registerIpKey,
            max: registerLimiter.ipMaxFailures || 30,
          },
        ]);
        if (!registerLimit.allowed) {
          res.setHeader('Retry-After', String(registerLimit.retryAfterSeconds));
          await recordAuthLog(store, req, {
            username: '',
            event: 'register',
            status: 'blocked',
            detail: '注册请求过于频繁',
          });
          return sendJson(res, 429, {
            error: `注册请求过于频繁，请 ${registerLimit.retryAfterSeconds} 秒后再试`,
          });
        }
        registerLimiter.recordFailure([{ key: registerIpKey, max: registerLimiter.ipMaxFailures || 30 }]);
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        const policy = await resolveSitePolicy(store);
        if (!policy.allowRegistration) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'blocked',
            detail: '站点已关闭新用户注册',
          });
          return sendJson(res, 403, {
            error: '当前站点已关闭新用户注册，请联系管理员',
          });
        }
        // Registration rules are admin-configurable via the site policy.
        const rules = policy.registration;
        const passwordPolicy = validatePassword(password);
        if (username.length < rules.minUsernameLength) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'failed',
            detail: `用户名至少 ${rules.minUsernameLength} 位`,
          });
          return sendJson(res, 400, {
            error: `用户名至少 ${rules.minUsernameLength} 位`,
          });
        }
        if (!passwordPolicy.ok) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'failed',
            detail: passwordPolicy.error,
          });
          return sendJson(res, 400, { error: passwordPolicy.error });
        }
        if (password.length < rules.minPasswordLength) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'failed',
            detail: `密码至少 ${rules.minPasswordLength} 位`,
          });
          return sendJson(res, 400, {
            error: `密码至少 ${rules.minPasswordLength} 位`,
          });
        }
        if (
          rules.requireStrongPassword &&
          (!/[A-Za-z]/.test(password) || !/\d/.test(password))
        ) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'failed',
            detail: '密码必须同时包含字母和数字',
          });
          return sendJson(res, 400, { error: '密码必须同时包含字母和数字' });
        }
        if (await store.findUserByUsername(username)) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'failed',
            detail: '该用户名已注册',
          });
          return sendJson(res, 409, { error: '该用户名已注册' });
        }

        // Email is optional by default; sites that require it reject empty
        // values, and any provided address is format- and length-checked.
        const email = typeof body.email === 'string' ? body.email.trim() : '';
        if (email) {
          if (email.length > 120) {
            await recordAuthLog(store, req, {
              username,
              event: 'register',
              status: 'failed',
              detail: '邮箱最多 120 个字符',
            });
            return sendJson(res, 400, { error: '邮箱最多 120 个字符' });
          }
          if (!REGISTRATION_EMAIL_PATTERN.test(email)) {
            await recordAuthLog(store, req, {
              username,
              event: 'register',
              status: 'failed',
              detail: '邮箱格式不正确',
            });
            return sendJson(res, 400, { error: '邮箱格式不正确' });
          }
        }
        if (rules.requireEmail && !email) {
          await recordAuthLog(store, req, {
            username,
            event: 'register',
            status: 'failed',
            detail: '本站要求注册时填写邮箱',
          });
          return sendJson(res, 400, { error: '请填写邮箱后再完成注册' });
        }
        const displayName =
          typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 40) : '';

        const user = await store.createUser({
          username,
          password,
          displayName,
          email,
        });
        await recordAuthLog(store, req, {
          userId: user.id,
          username,
          event: 'register',
          status: 'success',
          detail: '注册成功',
        });
        invalidateTrackingSnapshotCache(store);
        const level = evaluateUserProficiency([]);
        return sendJson(res, 201, {
          token: user.token,
          expiresAt: user.tokenExpiresAt || null,
          user: store.publicUser(user),
          level,
        });
      }

      if (req.method === 'POST' && pathName === '/api/auth/login') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        const userKey = `user:${username.toLowerCase()}`;
        const ipKey = `ip:${getClientIp(req)}`;
        const entries = [
          { key: userKey, max: loginLimiter.maxFailures || LOGIN_MAX_FAILURES },
          { key: ipKey, max: loginLimiter.ipMaxFailures || LOGIN_IP_MAX_FAILURES },
        ];
        const limit = loginLimiter.check(entries);
        if (!limit.allowed) {
          res.setHeader('Retry-After', String(limit.retryAfterSeconds));
          await recordAuthLog(store, req, {
            username,
            event: 'login',
            status: 'blocked',
            detail: `登录尝试过于频繁（${limit.retryAfterSeconds}s）`,
          });
          return sendJson(res, 429, {
            error: `登录尝试过于频繁，请 ${limit.retryAfterSeconds} 秒后再试`,
            retryAfterSeconds: limit.retryAfterSeconds,
          });
        }
        const user = await store.findUserByUsername(username);
        // Unknown usernames still pay for one scrypt derivation so response
        // timing does not reveal whether an account exists.
        const passwordOk = user
          ? store.verifyPassword(user, password)
          : dummyPasswordCheck(password);
        if (!user || !passwordOk) {
          loginLimiter.recordFailure(entries);
          await recordAuthLog(store, req, {
            userId: user?.id || null,
            username,
            event: 'login',
            status: 'failed',
            detail: '用户名或密码错误',
          });
          return sendJson(res, 401, { error: '用户名或密码错误' });
        }
        if ((user.status || 'active') === 'disabled') {
          await recordAuthLog(store, req, {
            userId: user.id,
            username: user.username,
            event: 'login',
            status: 'blocked',
            detail: '账号已被管理员禁用',
          });
          return sendJson(res, 403, { error: '账号已被管理员禁用，请联系管理员' });
        }

        loginLimiter.reset(userKey);
        const token = await store.rotateToken(user.id);
        await store.updateLastLogin(user.id);
        await recordAuthLog(store, req, {
          userId: user.id,
          username: user.username,
          event: 'login',
          status: 'success',
          detail: '登录成功',
        });
        const refreshed = (await store.findUserById(user.id)) || user;
        const attempts = await store.getUserAttempts(user.id);
        const level = evaluateUserProficiency(attempts);
        return sendJson(res, 200, {
          token,
          expiresAt: refreshed.tokenExpiresAt || null,
          user: store.publicUser(user),
          level,
          progress: await store.getProgress(user.id),
        });
      }

      // Unknown non-API paths are plain 404s instead of auth errors.
      if (!pathName.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Not found' });
      }

      // Authenticated routes
      const authUser = await authenticate(req, store);
      if (!authUser) {
        return sendJson(res, 401, { error: '未登录或登录令牌无效' });
      }

      // Explicit sign-out: revoke only the presented token so other devices
      // stay signed in. A copied token stops working immediately.
      if (req.method === 'POST' && pathName === '/api/auth/logout') {
        const header = String(req.headers.authorization || '');
        const presented = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
        if (presented && typeof store.revokeToken === 'function') {
          await store.revokeToken(authUser.id, presented);
        }
        await recordAuthLog(store, req, {
          userId: authUser.id,
          username: authUser.username,
          event: 'logout',
          status: 'success',
          detail: '退出登录，已吊销当前令牌',
        });
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === 'POST' && pathName === '/api/sync/upload') {
        const body = await readJsonBody(req);
        const attempts = Array.isArray(body.attempts) ? body.attempts : [];
        const accepted = await store.addAttempts(authUser.id, attempts);
        if (accepted > 0) invalidateTrackingSnapshotCache(store);
        if (body.settings) {
          await store.upsertSettings(authUser.id, body.settings, body.settings.updatedAt);
        }
        // The cloud re-derives the authoritative progress from the full
        // attempt log; clients only report non-derivable counters.
        const progress = await store.saveProgress(
          authUser.id,
          deriveProgress(await store.getUserAttempts(authUser.id), {
            economic: body.progress || {},
          }),
        );
        const allAttempts = await store.getUserAttempts(authUser.id);
        const level = evaluateUserProficiency(allAttempts);
        return sendJson(res, 200, {
          accepted,
          totalAttempts: allAttempts.length,
          level,
          progress,
          settings: await store.getSettings(authUser.id),
          syncedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'POST' && pathName === '/api/learning/events') {
        const body = await readJsonBody(req);
        const rawEvents = Array.isArray(body)
          ? body
          : Array.isArray(body?.events)
            ? body.events
            : body?.event
              ? [body.event]
              : [body];
        const normalized = normalizeLearningEventBatch(rawEvents);
        if (!normalized.ok) {
          return sendJson(res, 400, { error: normalized.error });
        }
        const accepted = await store.addLearningEvents(authUser.id, normalized.events);
        if (accepted > 0) invalidateTrackingSnapshotCache(store);
        const events = await store.getLearningEvents(authUser.id);
        return sendJson(res, 200, {
          ok: true,
          accepted,
          received: normalized.events.length,
          skipped: normalized.skipped,
          totalEvents: events.length,
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/profile') {
        const attempts = await store.getUserAttempts(authUser.id);
        const lastAttempt = attempts.length
          ? attempts[attempts.length - 1]
          : null;
        return sendJson(res, 200, {
          user: store.publicUser(authUser),
          level: evaluateUserProficiency(attempts),
          progress: await store.getProgress(authUser.id),
          settings: await store.getSettings(authUser.id),
          stats: {
            totalAttempts: attempts.length,
            customLessons: (await store.getCustomLessons(authUser.id)).length,
            lastActiveAt: lastAttempt?.createdAt || null,
            activeDays: new Set(attempts.map(dayKeyOfAttempt).filter(Boolean)).size,
          },
        });
      }

      if (req.method === 'PUT' && pathName === '/api/users/me/profile') {
        const body = await readJsonBody(req);
        // Personal voice overrides (default + per-scene): empty clears an
        // override (follow the site chain); otherwise the same charset the
        // TTS proxy enforces must hold so an invalid name can never poison
        // synthesis or the audio cache key.
        for (const field of USER_VOICE_PATCH_FIELDS) {
          if (body[field] !== undefined) {
            const voice = String(body[field] || '').trim();
            if (voice !== '' && !/^[A-Za-z0-9-]{1,64}$/.test(voice)) {
              return sendJson(res, 400, { error: '音色名称格式不正确（仅限字母、数字与连字符）' });
            }
            body[field] = voice;
          }
        }
        const updated = await store.updateProfile(authUser.id, body);
        if (updated) invalidateTrackingSnapshotCache(store);
        return sendJson(res, 200, { user: updated });
      }

      if (req.method === 'POST' && pathName === '/api/users/me/password') {
        const body = await readJsonBody(req);
        const result = await store.changePassword(
          authUser.id,
          String(body.currentPassword || ''),
          String(body.newPassword || ''),
        );
        if (!result.ok) return sendJson(res, 400, { error: result.error });
        return sendJson(res, 200, {
          ok: true,
          token: result.token,
          expiresAt: result.expiresAt || null,
          message: '密码已更新，请使用新令牌继续访问。',
        });
      }

      // ---------------- Admin console ----------------
      if (pathName === '/api/admin' || pathName.startsWith('/api/admin/')) {
        if (authUser.role !== 'admin') {
          return sendJson(res, 403, { error: '需要管理员权限' });
        }
        // Any admin write (status change, delete, content edit …) can alter the
        // tracking snapshot; drop it before the mutation runs.
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          invalidateTrackingSnapshotCache(store);
        }

        // Word-list extensions: custom lists + 词组/词条扩展（写入时对已有单词去重）.
        if (pathName === '/api/admin/wordlists' || pathName.startsWith('/api/admin/wordlists/')) {
          return await handleAdminWordLists(req, res, { store, authUser, url, pathName });
        }

        // Users: unfiltered legacy call returns every user (capped at one
        // admin page); filtered calls also return `users` (current page) for
        // backwards compatibility.
        if (req.method === 'GET' && pathName === '/api/admin/users') {
          const hasQuery = ['q', 'role', 'status', 'plan', 'limit', 'offset'].some((key) =>
            url.searchParams.has(key),
          );
          if (!hasQuery) {
            const legacy = await store.queryAdminUsers({ limit: 100, offset: 0 });
            return sendJson(res, 200, {
              users: legacy.items,
              total: legacy.total,
              limit: legacy.limit,
              truncated: legacy.total > legacy.items.length,
            });
          }
          const { limit, offset } = parseAdminPageParams(url, {
            defaultLimit: 20,
            maxLimit: 100,
          });
          const result = await store.queryAdminUsers({
            q: url.searchParams.get('q') || '',
            role: url.searchParams.get('role') || '',
            status: url.searchParams.get('status') || '',
            plan: url.searchParams.get('plan') || '',
            sort: adminUserSortParam(url),
            limit,
            offset,
          });
          return sendJson(res, 200, { ...result, users: result.items });
        }

        // Bulk user actions (enable / disable / delete selected users).
        if (req.method === 'POST' && pathName === '/api/admin/users/bulk') {
          const body = await readJsonBody(req);
          const action = String(body.action || '').trim().toLowerCase();
          if (!['enable', 'disable', 'delete'].includes(action)) {
            return sendJson(res, 400, { error: '批量操作类型无效' });
          }
          const ids = normalizeBulkUserIds(body.ids);
          if (ids.length === 0) {
            return sendJson(res, 400, { error: '请选择至少一个用户' });
          }
          const outcome = await runBulkUserAction(store, authUser, action, ids);
          const verb = action === 'enable' ? '启用' : action === 'disable' ? '禁用' : '删除';
          if (outcome.changed > 0) {
            await recordAdminAudit(
              store,
              authUser,
              action === 'delete' ? 'user.bulk_delete' : 'user.bulk_update',
              'user',
              'bulk',
              `批量${verb} ${outcome.changed} 个用户` +
                (outcome.affectedNames.length ? '：' + outcome.affectedNames.join('、') : ''),
            );
          }
          return sendJson(res, 200, {
            ok: true,
            action,
            requested: ids.length,
            changed: outcome.changed,
            skipped: outcome.skipped,
            message:
              `已${verb} ${outcome.changed} 个用户` +
              (outcome.skipped.length ? `，跳过 ${outcome.skipped.length} 个` : ''),
          });
        }

        // CSV export of users matching the current filters.
        if (req.method === 'GET' && pathName === '/api/admin/users/export') {
          const filters = {
            q: url.searchParams.get('q') || '',
            role: url.searchParams.get('role') || '',
            status: url.searchParams.get('status') || '',
            plan: url.searchParams.get('plan') || '',
          };
          const items = await store.listAdminUsers(filters);
          const total = typeof store.countAdminUsers === 'function'
            ? await store.countAdminUsers(filters)
            : items.length;
          const truncated = total > items.length;
          await recordAdminAudit(
            store,
            authUser,
            'user.export',
            'user',
            'csv',
            `导出用户 CSV ${items.length} 条` + (truncated ? `（共 ${total} 条，已截断）` : ''),
          );
          const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          return sendCsv(
            res,
            `linguapulse-users-${stamp}.csv`,
            [
              'ID',
              '用户名',
              '昵称',
              '邮箱',
              '角色',
              '状态',
              '套餐',
              '目标等级',
              '每日XP目标',
              '注册时间',
              '最近登录',
              '训练次数',
              '自建句库',
              '最近活跃',
            ],
            items.map((user) => [
              user.id,
              user.username,
              user.displayName,
              user.email,
              user.role || 'user',
              user.status || 'active',
              user.plan || 'free',
              user.targetLevel || '',
              user.dailyGoalXp ?? '',
              user.createdAt || '',
              user.lastLoginAt || '',
              user.attempts ?? 0,
              user.customLessons ?? 0,
              user.lastActiveAt || '',
            ]),
            { truncated, total },
          );
        }

        const adminResetPasswordMatch = pathName.match(
          /^\/api\/admin\/users\/([^/]+)\/reset-password$/,
        );
        if (adminResetPasswordMatch && req.method === 'POST') {
          const targetId = decodePathSegment(adminResetPasswordMatch[1]);
          const target = await store.findUserById(targetId);
          if (!target) {
            return sendJson(res, 404, { error: '用户不存在' });
          }
          const body = await readJsonBody(req);
          const result = await store.resetUserPasswordByAdmin(
            targetId,
            String(body.newPassword || ''),
          );
          if (!result.ok) {
            return sendJson(res, 400, { error: result.error });
          }
          await recordAdminAudit(
            store,
            authUser,
            'user.reset_password',
            'user',
            targetId,
            `@${target.username}`,
          );
          return sendJson(res, 200, {
            ok: true,
            message: '密码已重置，该用户的登录状态已全部失效。',
          });
        }

        const adminUserMatch = pathName.match(/^\/api\/admin\/users\/([^/]+)$/);
        if (adminUserMatch && req.method === 'GET') {
          const targetId = decodePathSegment(adminUserMatch[1]);
          const detail = await buildAdminUserDetail(store, targetId);
          if (!detail) {
            return sendJson(res, 404, { error: '用户不存在' });
          }
          return sendJson(res, 200, detail);
        }
        if (adminUserMatch && req.method === 'PUT') {
          const targetId = decodePathSegment(adminUserMatch[1]);
          const target = await store.findUserById(targetId);
          if (!target) {
            return sendJson(res, 404, { error: '用户不存在' });
          }
          const body = await readJsonBody(req);
          const normalized = normalizeAdminUserPatch(body);
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const patch = normalized.patch;
          const targetRole = target.role || 'user';
          const targetStatus = target.status || 'active';
          const nextRole = patch.role !== undefined ? patch.role : targetRole;
          const nextStatus =
            patch.status !== undefined ? patch.status : targetStatus;
          if (targetId === authUser.id) {
            if (nextStatus === 'disabled') {
              return sendJson(res, 400, {
                error: '不能禁用当前登录的管理员账号',
              });
            }
            if (nextRole !== 'admin') {
              return sendJson(res, 400, {
                error: '不能降级当前登录的管理员账号',
              });
            }
          }
          const isLosingActiveAdmin =
            targetRole === 'admin' &&
            targetStatus === 'active' &&
            (nextRole !== 'admin' || nextStatus === 'disabled');
          if (isLosingActiveAdmin) {
            const activeAdmins = await countActiveAdmins(store);
            if (activeAdmins <= 1) {
              return sendJson(res, 400, {
                error: '不能移除最后一个启用的管理员账号',
              });
            }
          }
          const updated = await store.adminUpdateUser(targetId, patch);
          await recordAdminAudit(
            store,
            authUser,
            'user.update',
            'user',
            targetId,
            describeUserPatch(patch),
          );
          return sendJson(res, 200, { user: updated });
        }
        if (adminUserMatch && req.method === 'DELETE') {
          const targetId = decodePathSegment(adminUserMatch[1]);
          if (targetId === authUser.id) {
            return sendJson(res, 400, {
              error: '不能删除当前登录的管理员账号',
            });
          }
          const target = await store.findUserById(targetId);
          if (!target) {
            return sendJson(res, 404, { error: '用户不存在' });
          }
          if (
            (target.role || 'user') === 'admin' &&
            (target.status || 'active') === 'active'
          ) {
            const activeAdmins = await countActiveAdmins(store);
            if (activeAdmins <= 1) {
              return sendJson(res, 400, {
                error: '不能删除最后一个启用的管理员账号',
              });
            }
          }
          const removed = await store.deleteUser(targetId);
          if (removed) {
            await recordAdminAudit(
              store,
              authUser,
              'user.delete',
              'user',
              targetId,
              `@${target.username}`,
            );
          }
          return sendJson(res, removed ? 200 : 404, { ok: removed });
        }

        // ---------------- Admin: site configuration ----------------
        if (pathName === '/api/admin/site') {
          if (req.method === 'GET') {
            const settings = await store.getSiteSettings();
            const donation = readDonationSettings(settings);
            return sendJson(res, 200, {
              site: await resolvePublicSiteInfo(store, init),
              policy: await resolveSitePolicy(store),
              donation,
              donationQr: donationQrStatus(donation),
              donationLimits: {
                maxQrBytes: MAX_DONATION_QR_BYTES,
                targetQrBytes: DONATION_QR_TARGET_BYTES,
              },
              about: {
                projects: readAboutSettings(settings).projects,
                projectsText: formatAboutProjects(readAboutSettings(settings).projects),
              },
              storageType: store.storageType || 'json',
              updatedAt: settings?.updatedAt || null,
            });
          }
          if (req.method === 'PUT') {
            const body = await readJsonBody(req);
            const bodyObj = body && typeof body === 'object' ? body : {};
            const hasPolicy = bodyObj.policy !== undefined;
            const rawSite = bodyObj.site !== undefined
              ? bodyObj.site
              : (hasPolicy ? null : bodyObj);
            let sitePatch = null;
            let policyPatch = null;
            if (
              rawSite &&
              typeof rawSite === 'object' &&
              Object.keys(rawSite).length > 0
            ) {
              const normalizedSite = normalizeSiteInfoPatch(rawSite);
              if (!normalizedSite.ok) {
                return sendJson(res, 400, { error: normalizedSite.error });
              }
              sitePatch = normalizedSite.site;
            }
            if (hasPolicy) {
              const normalizedPolicy = normalizeSitePolicyPatch(bodyObj.policy);
              if (!normalizedPolicy.ok) {
                return sendJson(res, 400, { error: normalizedPolicy.error });
              }
              policyPatch = normalizedPolicy.policy;
            }
            if (policyPatch && policyPatch.registration) {
              // saveSitePolicy shallow-merges top-level keys, so the nested
              // rules object must be folded into the current rules here to
              // keep unspecified fields from the partial update intact.
              const currentPolicy = await resolveSitePolicy(store);
              policyPatch = {
                ...policyPatch,
                registration: {
                  ...currentPolicy.registration,
                  ...policyPatch.registration,
                },
              };
            }
            if (!sitePatch && !policyPatch) {
              return sendJson(res, 400, { error: '没有可更新的站点配置' });
            }
            if (sitePatch) {
              const existing = (await store.getSiteSettings()) || {};
              const currentSite =
                existing.site && typeof existing.site === 'object'
                  ? existing.site
                  : {};
              await store.saveSiteSettings({
                site: { ...currentSite, ...sitePatch },
              });
              if (init && typeof init.updateSiteInfo === 'function') {
                try {
                  init.updateSiteInfo(sitePatch);
                } catch (error) {
                  console.error(
                    '[admin] Failed to persist site info in init state:',
                    error?.message || error,
                  );
                }
              }
              await recordAdminAudit(
                store,
                authUser,
                'site.update',
                'site',
                'site',
                Object.keys(sitePatch).join(', '),
              );
            }
            if (policyPatch) {
              await store.saveSitePolicy(policyPatch);
              await recordAdminAudit(
                store,
                authUser,
                'site.policy_update',
                'site',
                'policy',
                Object.entries(policyPatch)
                  .map(([key, value]) => `${key}=${value}`)
                  .join('; '),
              );
            }
            return sendJson(res, 200, {
              ok: true,
              site: await resolvePublicSiteInfo(store, init),
              policy: await resolveSitePolicy(store),
            });
          }
        }

        // ---------------- Admin: picture-book pack import ----------------
        // Administrators upload a ZIP pack (pack.json + illustrations); the
        // dry run reports what would change before anything is written.
        if (req.method === 'GET' && pathName === '/api/admin/stories/pack-spec') {
          const specPath = path.resolve(__dirname, '..', 'docs', 'picture-book-pack.md');
          if (!fs.existsSync(specPath)) {
            return sendJson(res, 404, { error: '打包规范文件缺失' });
          }
          const raw = fs.readFileSync(specPath);
          res.writeHead(200, {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Content-Disposition': 'attachment; filename="picture-book-pack.md"',
            'Content-Length': raw.length,
            'Cache-Control': 'no-cache',
            'X-Content-Type-Options': 'nosniff',
          });
          res.end(raw);
          return;
        }
        if (req.method === 'POST' && pathName === '/api/admin/stories/import') {
          return await handleAdminStoryPackImport(req, res, { store, authUser, url });
        }

        // ---------------- Admin: AI service settings ----------------
        // The plaintext API key never leaves the server: GET returns a masked
        // view, PUT keeps the stored key unless a new one (or __clear__)
        // arrives, and every mutation lands in the audit trail.
        if (pathName === '/api/admin/ai-settings') {
          if (req.method === 'GET') {
            const masked = maskAiSettings(await readAiSettings(store));
            return sendJson(res, 200, { ai: masked });
          }
          if (req.method === 'PUT') {
            const body = await readJsonBody(req);
            const current = await readAiSettings(store);
            const normalized = normalizeAiSettingsPatch(body, current);
            if (!normalized.ok) {
              return sendJson(res, 400, { error: normalized.error });
            }
            // The administrator only provides endpoint + token: when no model
            // name is given, the model is extracted from the endpoint itself.
            let autoModel = '';
            if (!normalized.ai.model && normalized.ai.baseUrl && normalized.ai.apiKey) {
              const resolved = await resolveAiModel(normalized.ai).catch(() => null);
              if (resolved && resolved.model) {
                normalized.ai.model = resolved.model;
                autoModel = resolved.model;
              }
            }
            await store.saveSiteSettings({ ai: normalized.ai });
            await recordAdminAudit(
              store,
              authUser,
              'ai.settings_update',
              'ai',
              'settings',
              `enabled=${normalized.ai.enabled} baseUrl=${normalized.ai.baseUrl || '-'} model=${normalized.ai.model || '-'} keyChanged=${body?.apiKey ? 'yes' : 'no'}${autoModel ? ' autoModel=' + autoModel : ''}`,
            );
            return sendJson(res, 200, {
              ok: true,
              ai: maskAiSettings(normalized.ai),
              autoModel,
            });
          }
        }
        // Lists the models the configured endpoint exposes so the console can
        // offer them for selection instead of asking the admin to guess.
        if (req.method === 'POST' && pathName === '/api/admin/ai-settings/models') {
          const body = await readJsonBody(req);
          const current = await readAiSettings(store);
          const draft = {
            baseUrl: String(body?.baseUrl ?? current.baseUrl ?? '').trim().replace(/\/+$/, ''),
            apiKey:
              typeof body?.apiKey === 'string' && body.apiKey.trim() !== ''
                ? body.apiKey.trim()
                : current.apiKey || '',
          };
          try {
            const models = await listAiModels(draft);
            await recordAdminAudit(
              store,
              authUser,
              'ai.models_list',
              'ai',
              'settings',
              `ok baseUrl=${draft.baseUrl || '-'} models=${models.length}`,
            );
            return sendJson(res, 200, { ok: true, models });
          } catch (error) {
            await recordAdminAudit(
              store,
              authUser,
              'ai.models_list',
              'ai',
              'settings',
              `failed: ${String(error?.message || error).slice(0, 180)}`,
            );
            return sendJson(res, 400, {
              ok: false,
              error: error?.message || '读取模型列表失败',
            });
          }
        }
        if (req.method === 'POST' && pathName === '/api/admin/ai-settings/test') {
          const body = await readJsonBody(req);
          const stored = await readAiSettings(store);
          // A draft (unsaved) endpoint / key / model may be tested as well.
          const draft = {
            ...stored,
            baseUrl: String(body?.baseUrl ?? stored.baseUrl ?? '').trim().replace(/\/+$/, ''),
            model: String(body?.model ?? stored.model ?? '').trim(),
            apiKey:
              typeof body?.apiKey === 'string' && body.apiKey.trim() !== ''
                ? body.apiKey.trim()
                : stored.apiKey || '',
          };
          try {
            const result = await testAiConnection(draft);
            await recordAdminAudit(store, authUser, 'ai.settings_test', 'ai', 'settings', `ok latency=${result.latencyMs}ms model=${result.model}`);
            return sendJson(res, 200, { ok: true, ...result });
          } catch (error) {
            await recordAdminAudit(store, authUser, 'ai.settings_test', 'ai', 'settings', `failed: ${String(error?.message || error).slice(0, 180)}`);
            return sendJson(res, 400, { ok: false, error: error?.message || 'AI 连接测试失败' });
          }
        }

        // ---------------- Admin: SMTP email settings ----------------
        if (pathName === '/api/admin/email-settings') {
          if (req.method === 'GET') {
            const masked = maskEmailSettings(await readEmailSettings(store));
            return sendJson(res, 200, { email: masked });
          }
          if (req.method === 'PUT') {
            const body = await readJsonBody(req);
            const current = await readEmailSettings(store);
            const normalized = normalizeEmailSettingsPatch(body, current);
            if (!normalized.ok) {
              return sendJson(res, 400, { error: normalized.error });
            }
            await store.saveSiteSettings({ email: normalized.email });
            await recordAdminAudit(
              store,
              authUser,
              'email.settings_update',
              'email',
              'settings',
              `enabled=${normalized.email.enabled} host=${normalized.email.host || '-'}:${normalized.email.port} secure=${normalized.email.secure} passwordChanged=${body?.password ? 'yes' : 'no'}`,
            );
            return sendJson(res, 200, { ok: true, email: maskEmailSettings(normalized.email) });
          }
        }
        if (req.method === 'POST' && pathName === '/api/admin/email-settings/test') {
          const body = await readJsonBody(req);
          const email = await readEmailSettings(store);
          try {
            const result = await testEmailConnection(email, body?.to);
            await recordAdminAudit(store, authUser, 'email.settings_test', 'email', 'settings', `ok to=${result.to} latency=${result.latencyMs}ms`);
            return sendJson(res, 200, { ok: true, ...result });
          } catch (error) {
            await recordAdminAudit(store, authUser, 'email.settings_test', 'email', 'settings', `failed: ${String(error?.message || error).slice(0, 180)}`);
            return sendJson(res, 400, { ok: false, error: error?.message || '邮件发送测试失败' });
          }
        }

        // ---------------- Admin: Edge TTS voice catalog ----------------
        // The catalogue is synced daily by the scheduler; this endpoint lets
        // the admin console read it and trigger a manual audit.
        if (req.method === 'GET' && pathName === '/api/admin/voice-catalog') {
          return sendJson(res, 200, { catalog: await readVoiceCatalog(store) });
        }
        if (req.method === 'POST' && pathName === '/api/admin/voice-catalog/refresh') {
          try {
            const doc = await refreshVoiceCatalog(store, { source: 'manual' });
            await recordAdminAudit(
              store,
              authUser,
              'voice-catalog.refresh',
              'voice-catalog',
              'site',
              `手动核对 Edge TTS 音色目录：${doc.count} 个音色`,
            );
            return sendJson(res, 200, {
              ok: true,
              fetchedAt: doc.fetchedAt,
              count: doc.count,
              catalog: await readVoiceCatalog(store),
            });
          } catch (error) {
            console.warn('[voice-catalog] manual refresh failed:', error?.message || error);
            return sendJson(res, 502, {
              error: '音色目录刷新失败：' + (error?.message || error),
              catalog: await readVoiceCatalog(store),
            });
          }
        }

        // ---------------- Admin: about page settings ----------------
        if (pathName === '/api/admin/about') {
          if (req.method === 'GET') {
            const settings = (await store.getSiteSettings()) || {};
            const about = readAboutSettings(settings);
            return sendJson(res, 200, {
              about: {
                projects: about.projects,
                projectsText: formatAboutProjects(about.projects),
              },
              storageType: store.storageType || 'json',
            });
          }
          if (req.method === 'PUT') {
            const body = await readJsonBody(req);
            const raw = body && typeof body === 'object' ? body.about ?? body : {};
            const patch = raw && typeof raw === 'object' ? raw.projects ?? '' : '';
            const normalized = normalizeAboutProjects(patch);
            if (!normalized.ok) return sendJson(res, 400, { error: normalized.error });
            const existing = (await store.getSiteSettings()) || {};
            const current = existing.about && typeof existing.about === 'object' ? existing.about : {};
            await store.saveSiteSettings({
              about: {
                ...current,
                projects: normalized.projects,
                updatedAt: new Date().toISOString(),
              },
            });
            await recordAdminAudit(
              store,
              authUser,
              'about.update',
              'about',
              'projects',
              `${normalized.projects.length} 条`,
            );
            return sendJson(res, 200, {
              ok: true,
              about: {
                projects: normalized.projects,
                projectsText: formatAboutProjects(normalized.projects),
              },
            });
          }
        }

        // ---------------- Admin: donation block (about page) ----------------
        if (pathName === '/api/admin/donation') {
          if (req.method === 'GET') {
            const settings = (await store.getSiteSettings()) || {};
            const donation = readDonationSettings(settings);
            return sendJson(res, 200, {
              donation,
              qr: donationQrStatus(donation),
              limits: {
                maxQrBytes: MAX_DONATION_QR_BYTES,
                targetQrBytes: DONATION_QR_TARGET_BYTES,
              },
              storageType: store.storageType || 'json',
            });
          }
          if (req.method === 'PUT') {
            const body = await readJsonBody(req);
            const patch = body && typeof body === 'object' ? body.donation ?? body : {};
            const normalized = normalizeDonationPatch(patch);
            if (!normalized.ok) return sendJson(res, 400, { error: normalized.error });
            const existing = (await store.getSiteSettings()) || {};
            const current = readDonationSettings(existing);
            const next = {
              ...current,
              ...normalized.donation,
              updatedAt: new Date().toISOString(),
            };
            await store.saveSiteSettings({ donation: next });
            await recordAdminAudit(
              store,
              authUser,
              'donation.update',
              'donation',
              'donation',
              Object.entries(normalized.donation)
                .map(([key, value]) => `${key}=${value === '' ? 'cleared' : 'updated'}`)
                .join('; '),
            );
            return sendJson(res, 200, { ok: true, donation: next });
          }
        }

        // Upload the WeChat donation QR code (raw image body, ≤1 MB).
        if (req.method === 'POST' && pathName === '/api/admin/donation/qr') {
          let buffer;
          try {
            buffer = await readRawBody(req, MAX_DONATION_QR_BYTES);
          } catch (error) {
            const status = Number(error?.statusCode) || 400;
            return sendJson(res, status, { error: error?.message || '收款码上传失败' });
          }
          const stored = saveDonationQr(buffer);
          if (!stored.ok) return sendJson(res, 400, { error: stored.error });
          const existing = (await store.getSiteSettings()) || {};
          const current = readDonationSettings(existing);
          const next = {
            ...current,
            qrUrl: stored.url,
            qrUpdatedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await store.saveSiteSettings({ donation: next });
          await recordAdminAudit(
            store,
            authUser,
            'donation.qr_upload',
            'donation',
            'qr',
            `${stored.fileName}, ${stored.bytes} bytes`,
          );
          return sendJson(res, 200, { ok: true, donation: next, qr: donationQrStatus(next) });
        }

        // Remove the stored donation QR code image.
        if (req.method === 'DELETE' && pathName === '/api/admin/donation/qr') {
          const removed = deleteDonationQr();
          const existing = (await store.getSiteSettings()) || {};
          const current = readDonationSettings(existing);
          const next = {
            ...current,
            qrUrl: '',
            qrUpdatedAt: '',
            updatedAt: new Date().toISOString(),
          };
          await store.saveSiteSettings({ donation: next });
          await recordAdminAudit(
            store,
            authUser,
            'donation.qr_remove',
            'donation',
            'qr',
            removed.removed ? 'removed' : 'noop',
          );
          return sendJson(res, 200, { ok: true, donation: next });
        }

        // ---------------- Admin: donation records ----------------
        if (req.method === 'GET' && pathName === '/api/admin/donations') {
          const { limit, offset } = parseAdminPageParams(url, {
            defaultLimit: 20,
            maxLimit: 100,
          });
          const status = String(url.searchParams.get('status') || '').trim().toLowerCase();
          const allowedStatus = ['pending', 'confirmed', 'rejected'];
          const result = await store.listDonations({
            q: url.searchParams.get('q') || '',
            status: allowedStatus.includes(status) ? status : '',
            limit,
            offset,
          });
          const stats = await store.getDonationStats();
          return sendJson(res, 200, {
            ...result,
            items: result.items.map(donationAdminView),
            stats,
          });
        }
        if (req.method === 'POST' && pathName === '/api/admin/donations') {
          const body = await readJsonBody(req);
          const normalized = normalizeDonationAdminCreate(body);
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const record = await store.createDonation(
            {
              ...normalized.donation,
              status: normalized.donation.confirmed ? 'confirmed' : 'pending',
              source: 'admin',
            },
            authUser.id,
          );
          await recordAdminAudit(
            store,
            authUser,
            'donation.create',
            'donation',
            record.id,
            `${record.amountCents} cents, ${record.status}`,
          );
          return sendJson(res, 201, { ok: true, donation: donationAdminView(record) });
        }
        const adminDonationMatch = pathName.match(/^\/api\/admin\/donations\/([^/]+)$/);
        if (req.method === 'PATCH' && adminDonationMatch) {
          const id = decodePathSegment(adminDonationMatch[1]);
          const body = await readJsonBody(req);
          const normalized = normalizeDonationAdminPatch(body);
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const record = await store.updateDonation(id, normalized.patch, authUser.id);
          if (!record) {
            return sendJson(res, 404, { error: '捐赠记录不存在' });
          }
          await recordAdminAudit(
            store,
            authUser,
            'donation.update',
            'donation',
            record.id,
            `status=${record.status}`,
          );
          return sendJson(res, 200, { ok: true, donation: donationAdminView(record) });
        }
        if (req.method === 'DELETE' && adminDonationMatch) {
          const id = decodePathSegment(adminDonationMatch[1]);
          const removed = await store.deleteDonation(id);
          if (!removed) {
            return sendJson(res, 404, { error: '捐赠记录不存在' });
          }
          await recordAdminAudit(
            store,
            authUser,
            'donation.delete',
            'donation',
            id,
            'removed',
          );
          return sendJson(res, 200, { ok: true });
        }

        // ---------------- Admin: speech assessment runtime settings ----------------
        if (pathName === '/api/admin/speech') {
          if (req.method === 'GET') {
            const settings = (await store.getSiteSettings()) || {};
            return sendJson(res, 200, {
              speech: speechSettingsView(settings.speech),
              storageType: store.storageType || 'json',
            });
          }
          if (req.method === 'PUT') {
            const body = await readJsonBody(req);
            const rawPatch =
              body && typeof body === 'object' && body.speech !== undefined
                ? body.speech
                : body;
            const normalized = normalizeSpeechSettingsPatch(rawPatch);
            if (!normalized.ok) {
              return sendJson(res, 400, { error: normalized.error });
            }
            const settings = (await store.getSiteSettings()) || {};
            const existing =
              settings.speech &&
              typeof settings.speech === 'object' &&
              !Array.isArray(settings.speech)
                ? { ...settings.speech }
                : {};
            const patch = normalized.patch;
            const changedFields = [];
            for (const field of [
              'provider',
              'region',
              'endpoint',
              'prosody',
              'timeoutMs',
              'maxAudioBytes',
              'maxDurationMs',
            ]) {
              if (Object.prototype.hasOwnProperty.call(patch, field)) {
                existing[field] = patch[field];
                changedFields.push(field);
              }
            }
            if (patch.clearKey) {
              delete existing.key;
              changedFields.push('clearKey');
            } else if (Object.prototype.hasOwnProperty.call(patch, 'key')) {
              existing.key = patch.key;
              changedFields.push('key');
            }
            if (changedFields.length === 0) {
              return sendJson(res, 400, { error: '没有可更新的语音配置字段' });
            }
            existing.updatedAt = new Date().toISOString();
            await store.saveSiteSettings({ speech: existing });
            const auditDetail = changedFields
              .map((field) => {
                if (field === 'key') return 'key=updated';
                if (field === 'clearKey') return 'key=cleared';
                return field;
              })
              .join(', ');
            await recordAdminAudit(
              store,
              authUser,
              'speech.update',
              'speech',
              'speech',
              auditDetail,
            );
            return sendJson(res, 200, {
              ok: true,
              speech: speechSettingsView(existing),
            });
          }
        }

        // ---------------- Admin: client releases ----------------
        if (req.method === 'GET' && pathName === '/api/admin/releases') {
          const items = sortReleases(await listStoredReleases(store)).map(
            adminReleaseView,
          );
          return sendJson(res, 200, {
            items,
            total: items.length,
            platforms: RELEASE_PLATFORMS.map((id) => ({
              id,
              label: RELEASE_PLATFORM_LABELS[id],
              hint: RELEASE_PLATFORM_HINTS[id],
            })),
            limits: { maxBytes: MAX_RELEASE_BYTES },
            storageType: store.storageType || 'json',
          });
        }

        if (req.method === 'POST' && pathName === '/api/admin/releases/upload') {
          const meta = normalizeReleaseMeta({
            platform: url.searchParams.get('platform') ?? '',
            version: url.searchParams.get('version') ?? '',
            title: url.searchParams.get('title') ?? '',
            filename: url.searchParams.get('filename') ?? '',
            notes: url.searchParams.get('notes') ?? '',
            published: url.searchParams.get('published') ?? undefined,
            sortOrder: url.searchParams.get('sortOrder') ?? undefined,
          });
          if (!meta.ok) {
            return sendJson(res, 400, { error: meta.error });
          }
          const id = createReleaseId();
          const dir = releaseStorageDir(process.env);
          const tempPath = path.resolve(dir, `.upload-${id}.tmp`);
          let upload;
          try {
            upload = await receiveReleaseUpload(req, tempPath, {
              maxBytes: MAX_RELEASE_BYTES,
            });
          } catch (error) {
            const statusCode = Number(error?.statusCode) || 500;
            if (statusCode >= 500) {
              console.error('[releases] Upload failed:', error?.message || error);
            }
            return sendJson(res, statusCode, {
              error: error?.message || '安装包上传失败',
            });
          }
          let committed;
          try {
            committed = commitReleaseFile(
              tempPath,
              id,
              meta.value.filename,
              process.env,
            );
          } catch (error) {
            console.error('[releases] Commit failed:', error?.message || error);
            try {
              fs.rmSync(tempPath, { force: true });
            } catch (cleanupError) {
              console.error(
                '[releases] Failed to clean temp file:',
                cleanupError?.message || cleanupError,
              );
            }
            const statusCode = Number(error?.statusCode) || 500;
            return sendJson(res, statusCode, {
              error: error?.message || '保存安装包文件失败',
            });
          }
          const now = new Date().toISOString();
          const record = {
            id,
            ...meta.value,
            storedName: committed.storedName,
            size: upload.size,
            sha256: upload.sha256,
            publishedAt: meta.value.published ? now : null,
            createdAt: now,
            updatedAt: now,
          };
          try {
            const existing = await listStoredReleases(store);
            await saveStoredReleases(store, [record, ...existing]);
          } catch (error) {
            console.error('[releases] Failed to save metadata:', error?.message || error);
            try {
              fs.rmSync(committed.resolvedPath, { force: true });
            } catch (cleanupError) {
              console.error(
                '[releases] Failed to remove orphaned file:',
                cleanupError?.message || cleanupError,
              );
            }
            return sendJson(res, 500, { error: '保存发布记录失败，请重试' });
          }
          await recordAdminAudit(
            store,
            authUser,
            'release.upload',
            'release',
            id,
            `${meta.value.platform} ${meta.value.version} ${meta.value.filename} ` +
              `(${upload.size} bytes, sha256 ${upload.sha256})`,
          );
          return sendJson(res, 201, {
            ok: true,
            release: adminReleaseView(record),
          });
        }

        const adminReleaseMatch = pathName.match(
          /^\/api\/admin\/releases\/([^/]+)$/,
        );
        if (adminReleaseMatch && req.method === 'PUT') {
          const releaseId = decodePathSegment(adminReleaseMatch[1]);
          const items = await listStoredReleases(store);
          const index = items.findIndex((item) => item.id === releaseId);
          if (index < 0) {
            return sendJson(res, 404, { error: '发布记录不存在' });
          }
          const current = items[index];
          const body = await readJsonBody(req);
          const rawPatch =
            body && typeof body === 'object' && body.release !== undefined
              ? body.release
              : body;
          const normalized = normalizeReleaseMeta(rawPatch, { partial: true });
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const merged = { ...current, ...normalized.value };
          const recheck = normalizeReleaseMeta(
            {
              platform: merged.platform,
              version: merged.version,
              title: merged.title,
              filename: merged.filename,
              notes: merged.notes,
              published: merged.published,
              sortOrder: merged.sortOrder,
            },
            { partial: false },
          );
          if (!recheck.ok) {
            return sendJson(res, 400, { error: recheck.error });
          }
          const next = { ...merged, ...recheck.value };
          if (!current.published && next.published) {
            next.publishedAt = new Date().toISOString();
          } else if (current.published && !next.published) {
            next.publishedAt = null;
          }
          next.updatedAt = new Date().toISOString();
          items[index] = next;
          await saveStoredReleases(store, items);
          await recordAdminAudit(
            store,
            authUser,
            'release.update',
            'release',
            releaseId,
            `${next.platform} ${next.version} ` +
              `fields=${Object.keys(normalized.value).join(',')} published=${next.published}`,
          );
          return sendJson(res, 200, {
            ok: true,
            release: adminReleaseView(next),
          });
        }

        if (adminReleaseMatch && req.method === 'DELETE') {
          const releaseId = decodePathSegment(adminReleaseMatch[1]);
          const items = await listStoredReleases(store);
          const target = items.find((item) => item.id === releaseId);
          if (!target) {
            return sendJson(res, 404, { error: '发布记录不存在' });
          }
          await saveStoredReleases(
            store,
            items.filter((item) => item.id !== releaseId),
          );
          removeStoredReleaseFile(target, process.env);
          await recordAdminAudit(
            store,
            authUser,
            'release.delete',
            'release',
            releaseId,
            `${target.platform} ${target.version} ${target.filename}`,
          );
          return sendJson(res, 200, { ok: true, id: releaseId });
        }

        // ---------------- Admin: authentication logs ----------------
        if (req.method === 'GET' && pathName === '/api/admin/auth-logs') {
          const { limit, offset } = parseAdminPageParams(url, {
            defaultLimit: 20,
            maxLimit: 100,
          });
          const result = await store.listAuthLogs({
            q: url.searchParams.get('q') || '',
            event: url.searchParams.get('event') || '',
            status: url.searchParams.get('status') || '',
            limit,
            offset,
          });
          return sendJson(res, 200, {
            ...result,
            stats: await store.getAuthLogStats(),
          });
        }
        if (req.method === 'GET' && pathName === '/api/admin/auth-logs/export') {
          const result = await store.listAuthLogs({
            q: url.searchParams.get('q') || '',
            event: url.searchParams.get('event') || '',
            status: url.searchParams.get('status') || '',
            limit: 5000,
            offset: 0,
            maxLimit: 5000,
          });
          const exportTotal = Number(result.total) || result.items.length;
          const truncated = exportTotal > result.items.length;
          await recordAdminAudit(
            store,
            authUser,
            'auth-log.export',
            'auth_log',
            'csv',
            `导出登录日志 CSV ${result.items.length} 条` + (truncated ? `（共 ${exportTotal} 条，已截断）` : ''),
          );
          const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          return sendCsv(
            res,
            `linguapulse-auth-logs-${stamp}.csv`,
            ['ID', '时间', '事件', '状态', '用户名', '用户ID', 'IP', 'User-Agent', '详情'],
            result.items.map((log) => [
              log.id,
              log.createdAt || '',
              log.event || '',
              log.status || '',
              log.username || '',
              log.userId || '',
              log.ip || '',
              log.userAgent || '',
              log.detail || '',
            ]),
            { truncated, total: exportTotal },
          );
        }

        // ---------------- Admin: site announcements ----------------
        if (req.method === 'GET' && pathName === '/api/admin/announcements') {
          const { limit, offset } = parseAdminPageParams(url, {
            defaultLimit: 20,
            maxLimit: 100,
          });
          const result = await store.listAnnouncements({
            q: url.searchParams.get('q') || '',
            status: url.searchParams.get('status') || '',
            limit,
            offset,
          });
          return sendJson(res, 200, result);
        }
        if (req.method === 'POST' && pathName === '/api/admin/announcements') {
          const body = await readJsonBody(req);
          const normalized = normalizeAnnouncementPatch(body, { partial: false });
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const announcement = await store.createAnnouncement(
            normalized.announcement,
            authUser.id,
          );
          await recordAdminAudit(
            store,
            authUser,
            'announcement.create',
            'announcement',
            announcement.id,
            announcement.title,
          );
          return sendJson(res, 201, { ok: true, announcement });
        }
        const adminAnnouncementMatch = pathName.match(
          /^\/api\/admin\/announcements\/([^/]+)$/,
        );
        if (adminAnnouncementMatch && req.method === 'PUT') {
          const announcementId = decodePathSegment(adminAnnouncementMatch[1]);
          const existing = await store.getAnnouncement(announcementId);
          if (!existing) {
            return sendJson(res, 404, { error: '公告不存在' });
          }
          const body = await readJsonBody(req);
          const normalized = normalizeAnnouncementPatch(body, { partial: true });
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const announcement = await store.updateAnnouncement(
            announcementId,
            normalized.announcement,
            authUser.id,
          );
          if (!announcement) {
            return sendJson(res, 404, { error: '公告不存在' });
          }
          await recordAdminAudit(
            store,
            authUser,
            'announcement.update',
            'announcement',
            announcementId,
            ('更新公告：' + existing.title).slice(0, 200),
          );
          return sendJson(res, 200, { ok: true, announcement });
        }
        if (adminAnnouncementMatch && req.method === 'DELETE') {
          const announcementId = decodePathSegment(adminAnnouncementMatch[1]);
          const existing = await store.getAnnouncement(announcementId);
          if (!existing) {
            return sendJson(res, 404, { error: '公告不存在' });
          }
          const removed = await store.deleteAnnouncement(announcementId);
          if (!removed) {
            return sendJson(res, 404, { error: '公告不存在' });
          }
          await recordAdminAudit(
            store,
            authUser,
            'announcement.delete',
            'announcement',
            announcementId,
            ('删除公告：' + existing.title).slice(0, 200),
          );
          return sendJson(res, 200, { ok: true });
        }

        // ---------------- Admin: friend links ----------------
        if (req.method === 'GET' && pathName === '/api/admin/friend-links') {
          const items = sortFriendLinks(await listFriendLinks(store));
          return sendJson(res, 200, { items, total: items.length });
        }
        if (req.method === 'POST' && pathName === '/api/admin/friend-links') {
          const body = await readJsonBody(req);
          const normalized = normalizeFriendLinkPatch(body, { partial: false });
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const current = await listFriendLinks(store);
          if (current.length >= FRIEND_LINKS_MAX) {
            return sendJson(res, 400, {
              error: `友情链接最多 ${FRIEND_LINKS_MAX} 条，请先删除不再使用的链接`,
            });
          }
          const link = {
            id: `friend_${crypto.randomUUID().slice(0, 8)}`,
            name: normalized.link.name,
            url: normalized.link.url,
            description: normalized.link.description ?? '',
            sortOrder: normalized.link.sortOrder ?? 100,
            enabled: normalized.link.enabled ?? true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await saveFriendLinks(store, [...current, link]);
          await recordAdminAudit(
            store,
            authUser,
            'friend-link.create',
            'friend-link',
            link.id,
            '新建友情链接：' + link.name,
          );
          return sendJson(res, 201, { ok: true, link });
        }
        const friendLinkMatch = pathName.match(/^\/api\/admin\/friend-links\/([^/]+)$/);
        if (friendLinkMatch && req.method === 'PUT') {
          const linkId = decodePathSegment(friendLinkMatch[1]);
          const current = await listFriendLinks(store);
          const index = current.findIndex((item) => item.id === linkId);
          if (index < 0) {
            return sendJson(res, 404, { error: '友情链接不存在' });
          }
          const body = await readJsonBody(req);
          const normalized = normalizeFriendLinkPatch(body, { partial: true });
          if (!normalized.ok) {
            return sendJson(res, 400, { error: normalized.error });
          }
          const updated = {
            ...current[index],
            ...normalized.link,
            updatedAt: new Date().toISOString(),
          };
          const next = current.slice();
          next[index] = updated;
          await saveFriendLinks(store, next);
          await recordAdminAudit(
            store,
            authUser,
            'friend-link.update',
            'friend-link',
            linkId,
            '更新友情链接：' + updated.name,
          );
          return sendJson(res, 200, { ok: true, link: updated });
        }
        if (friendLinkMatch && req.method === 'DELETE') {
          const linkId = decodePathSegment(friendLinkMatch[1]);
          const current = await listFriendLinks(store);
          const existing = current.find((item) => item.id === linkId);
          if (!existing) {
            return sendJson(res, 404, { error: '友情链接不存在' });
          }
          await saveFriendLinks(
            store,
            current.filter((item) => item.id !== linkId),
          );
          await recordAdminAudit(
            store,
            authUser,
            'friend-link.delete',
            'friend-link',
            linkId,
            '删除友情链接：' + existing.name,
          );
          return sendJson(res, 200, { ok: true });
        }

        // ---------------- Admin: dashboard overview ----------------
        if (req.method === 'GET' && pathName === '/api/admin/overview') {
          const [
            stats,
            trends,
            authStats,
            recentUsersResult,
            recentAuditResult,
            recentAuthResult,
            recentAnnouncementsResult,
            announcementCounts,
            schema,
            policy,
          ] = await Promise.all([
            store.getAdminSystemStats(),
            store.getAdminTrends({ days: 7 }),
            store.getAuthLogStats(),
            store.queryAdminUsers({ limit: 5, offset: 0 }),
            store.listAuditLogs({ limit: 6, offset: 0 }),
            store.listAuthLogs({ limit: 6, offset: 0 }),
            store.listAnnouncements({ limit: 5, offset: 0 }),
            loadAnnouncementCounts(store),
            store.getSchemaStatus(),
            resolveSitePolicy(store),
          ]);
          return sendJson(res, 200, {
            stats,
            trends,
            authStats,
            announcements: {
              total: announcementCounts.total,
              published: announcementCounts.published,
            },
            recentUsers: recentUsersResult.items,
            recentAudit: recentAuditResult.items,
            recentAuth: recentAuthResult.items,
            recentAnnouncements: recentAnnouncementsResult.items,
            schema,
            policy,
            generatedAt: new Date().toISOString(),
          });
        }

        // ---------------- Admin: detailed learning data tracking ----------------
        if (req.method === 'GET' && pathName === '/api/admin/tracking') {
          const now = new Date();
          const days = normalizeTrackingDays(url.searchParams.get('days'), {
            fallback: 30,
            max: 180,
          });
          const snapshot = await loadTrackingSnapshotInputs(store, days, now);
          const tracking = buildAdminTracking({
            attempts: snapshot.attempts,
            events: snapshot.events,
            users: snapshot.users,
            now,
            days,
            q: (url.searchParams.get('q') || '').trim().slice(0, 80),
            userPage: positiveIntParam(url, 'userPage', 1, 1, 10000),
            userPageSize: positiveIntParam(url, 'userPageSize', 10, 1, 100),
          });
          return sendJson(res, 200, tracking);
        }

        if (req.method === 'GET' && pathName === '/api/admin/tracking/export') {
          const now = new Date();
          const days = normalizeTrackingDays(url.searchParams.get('days'), {
            fallback: 30,
            max: 180,
          });
          const snapshot = await loadTrackingSnapshotInputs(store, days, now);
          const tracking = buildAdminTracking({
            attempts: snapshot.attempts,
            events: snapshot.events,
            users: snapshot.users,
            now,
            days,
            q: (url.searchParams.get('q') || '').trim().slice(0, 80),
            userPage: 1,
            userPageSize: 5000,
          });
          const exportRows = tracking.userTable.items;
          const exportTotal = Number(tracking.userTable.total) || exportRows.length;
          const truncated = exportTotal > exportRows.length;
          await recordAdminAudit(
            store,
            authUser,
            'tracking.export',
            'tracking',
            'csv',
            `导出追踪 CSV ${exportRows.length} 条` + (truncated ? `（共 ${exportTotal} 条，已截断）` : ''),
          );
          const stamp = now.toISOString().slice(0, 10).replace(/-/g, '');
          return sendCsv(
            res,
            `linguapulse-tracking-${stamp}.csv`,
            [
              '用户ID',
              '用户名',
              '昵称',
              '角色',
              '状态',
              '目标等级',
              '注册时间',
              '最近登录',
              `范围(${days}天)训练次数`,
              '听写次数',
              '口语次数',
              '平均分',
              '最高分',
              '活跃天数',
              '当前连续天数',
              '绘本阅读',
              '读完绘本',
              '词汇练习',
              '最近活跃',
            ],
            exportRows.map((row) => [
              row.id,
              row.username,
              row.displayName,
              row.role,
              row.status,
              row.targetLevel,
              row.createdAt,
              row.lastLoginAt || '',
              row.attempts,
              row.dictation,
              row.pronunciation,
              row.avgScore,
              row.bestScore,
              row.activeDays,
              row.currentStreak,
              row.storyReads,
              row.storyFinishes,
              row.vocabPractices,
              row.lastActiveAt || '',
            ]),
            { truncated, total: exportTotal },
          );
        }

        // ---------------- Admin: content status & list ----------------
        if (
          req.method === 'GET' &&
          pathName === '/api/admin/content/status'
        ) {
          const status = await store.getContentStatus();
          return sendJson(res, 200, {
            ...status,
            contentVersion: getContentManifest().version,
          });
        }
        if (
          req.method === 'GET' &&
          pathName === '/api/admin/content/stories'
        ) {
          const { limit, offset } = parseAdminPageParams(url, {
            defaultLimit: 12,
            maxLimit: 100,
          });
          const status = await store.getContentStatus();
          const result = await store.queryStories({
            level: url.searchParams.get('level') || '',
            topic: url.searchParams.get('topic') || '',
            q: url.searchParams.get('q') || '',
            limit,
            offset,
          });
          return sendJson(res, 200, {
            ...result,
            editable: status.editable,
            storageType: status.storageType,
            reason: status.reason,
            seedInfo: status.seedInfo,
            contentVersion: getContentManifest().version,
          });
        }

        // ---------------- Admin: architecture schema status & upgrade ----------------
        if (req.method === 'GET' && pathName === '/api/admin/schema') {
          return sendJson(res, 200, {
            schema: await store.getSchemaStatus(),
          });
        }
        if (req.method === 'POST' && pathName === '/api/admin/schema/upgrade') {
          const result = await store.upgradeSchema();
          const applied = Array.isArray(result.applied) ? result.applied : [];
          const detail = applied.length
            ? `架构从 v${result.fromVersion} 升级到 v${result.toVersion}：` +
              applied.map((m) => `v${m.version} ${m.title}`).join('、')
            : `架构已是最新版本 v${result.toVersion}`;
          await recordAdminAudit(
            store,
            authUser,
            'schema.upgrade',
            'schema',
            'schema',
            detail,
          );
          const schema = await store.getSchemaStatus();
          return sendJson(res, 200, {
            ok: true,
            fromVersion: result.fromVersion,
            toVersion: result.toVersion,
            latestVersion: result.latestVersion,
            applied,
            upToDate: schema.upToDate,
            schema,
            message: applied.length
              ? `架构已升级到 v${schema.currentVersion}`
              : `架构已是最新版本 v${schema.currentVersion}`,
          });
        }

        // ---------------- Admin: audit & system status ----------------
        if (req.method === 'GET' && pathName === '/api/admin/audit') {
          const { limit, offset } = parseAdminPageParams(url, {
            defaultLimit: 20,
            maxLimit: 100,
          });
          const result = await store.listAuditLogs({
            limit,
            offset,
            action: url.searchParams.get('action') || '',
            q: url.searchParams.get('q') || '',
          });
          return sendJson(res, 200, result);
        }
        if (req.method === 'GET' && pathName === '/api/admin/audit/export') {
          const result = await store.listAuditLogs({
            action: url.searchParams.get('action') || '',
            q: url.searchParams.get('q') || '',
            limit: 5000,
            offset: 0,
            maxLimit: 5000,
          });
          const exportTotal = Number(result.total) || result.items.length;
          const truncated = exportTotal > result.items.length;
          await recordAdminAudit(
            store,
            authUser,
            'audit.export',
            'audit',
            'csv',
            `导出审计日志 CSV ${result.items.length} 条` + (truncated ? `（共 ${exportTotal} 条，已截断）` : ''),
          );
          const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          return sendCsv(
            res,
            `linguapulse-audit-${stamp}.csv`,
            ['ID', '时间', '操作者用户名', '操作者昵称', '操作', '对象类型', '对象ID', '详情'],
            result.items.map((log) => [
              log.id,
              log.createdAt || '',
              log.actorUsername || '',
              log.actorName || '',
              log.action || '',
              log.targetType || '',
              log.targetId || '',
              log.detail || '',
            ]),
            { truncated, total: exportTotal },
          );
        }
        if (req.method === 'GET' && pathName === '/api/admin/system') {
          const stats = await store.getAdminSystemStats();
          const content = await store.getContentStatus();
          const site = await resolvePublicSiteInfo(store, init);
          const schema = await store.getSchemaStatus();
          const policy = await resolveSitePolicy(store);
          const authStats = await store.getAuthLogStats();
          return sendJson(res, 200, {
            stats,
            authStats,
            storage: { type: store.storageType || 'json' },
            schema,
            content: {
              ...content,
              contentVersion: getContentManifest().version,
            },
            site,
            policy,
            runtime: {
              node: process.version,
              platform: process.platform,
              uptimeSeconds: Math.round(process.uptime()),
              now: new Date().toISOString(),
            },
          });
        }

        // ---------------- Admin: picture-book content corrections ----------------
        const adminStoryMatch = pathName.match(
          /^\/api\/admin\/content\/stories\/([^/]+)$/,
        );
        if (adminStoryMatch && req.method === 'PUT') {
          const body = await readJsonBody(req);
          const storyId = decodePathSegment(adminStoryMatch[1]);
          const result = await store.updateStory(storyId, body, authUser.id);
          if (!result.ok) {
            return sendJson(res, result.status || 400, { error: result.error });
          }
          await recordAdminAudit(
            store,
            authUser,
            'content.story.update',
            'story',
            storyId,
            '更新绘本信息',
          );
          return sendJson(res, 200, { ok: true, story: result.story });
        }

        const adminSentenceMatch = pathName.match(
          /^\/api\/admin\/content\/stories\/([^/]+)\/sentences\/(\d+)$/,
        );
        if (adminSentenceMatch && req.method === 'PUT') {
          const body = await readJsonBody(req);
          const storyId = decodePathSegment(adminSentenceMatch[1]);
          const sentenceIndex = Number(adminSentenceMatch[2]);
          const result = await store.updateStorySentence(
            storyId,
            sentenceIndex,
            body,
            authUser.id,
          );
          if (!result.ok) {
            return sendJson(res, result.status || 400, { error: result.error });
          }
          await recordAdminAudit(
            store,
            authUser,
            'content.sentence.update',
            'story',
            storyId,
            `第 ${sentenceIndex + 1} 句`,
          );
          return sendJson(res, 200, {
            ok: true,
            story: result.story,
            sentenceIndex: result.sentenceIndex,
          });
        }

        return sendJson(res, 404, { error: '未知的管理接口' });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/state') {
        const attempts = await store.getUserAttempts(authUser.id);
        return sendJson(res, 200, {
          level: evaluateUserProficiency(attempts),
          progress: await store.getProgress(authUser.id),
          attempts: attempts.slice(-100).reverse(),
          lessons: await store.getCustomLessons(authUser.id),
          settings: await store.getSettings(authUser.id),
          syncedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/settings') {
        return sendJson(res, 200, {
          settings: await store.getSettings(authUser.id),
          // Cheap add-on so the portal can apply the personal TTS voices right
          // after boot without pulling the whole profile document.
          preferredVoice: authUser.preferredVoice || '',
          preferredReadingVoice: authUser.preferredReadingVoice || '',
          preferredDialogueVoice: authUser.preferredDialogueVoice || '',
          preferredChineseVoice: authUser.preferredChineseVoice || '',
        });
      }

      // ---------------- Voice catalogue (any signed-in user) ----------------
      // The profile page renders the same grouped list the admin console
      // uses; the catalog may be null before the first daily audit, in which
      // case the client falls back to its bundled curated groups.
      if (req.method === 'GET' && pathName === '/api/voice-catalog') {
        return sendJson(res, 200, { catalog: await readVoiceCatalog(store) });
      }

      // ---------------- User: own login-security overview ----------------
      // Strictly scoped to the caller: failed login attempts, the IPs they
      // came from and a 24h brute-force signal for the profile page.
      if (req.method === 'GET' && pathName === '/api/users/me/auth-logs') {
        const stats =
          typeof store.getUserSecurityStats === 'function'
            ? await store.getUserSecurityStats(authUser.id)
            : null;
        const list = await store.listAuthLogs({ userId: authUser.id, limit: 20, offset: 0 });
        return sendJson(res, 200, {
          security: stats,
          items: list.items,
          total: list.total,
        });
      }

      if (req.method === 'PUT' && pathName === '/api/users/me/settings') {
        const body = await readJsonBody(req);
        const settings = body.settings ?? body;
        if (!settings || typeof settings !== 'object') {
          return sendJson(res, 400, { error: 'settings 不能为空' });
        }
        const saved = await store.upsertSettings(
          authUser.id,
          settings,
          settings.updatedAt,
        );
        return sendJson(res, 200, {
          settings: saved,
          syncedAt: new Date().toISOString(),
        });
      }

      // ---------------- User: mistake wordbook sync ----------------
      // The portal dictation wordbook keeps its cloud copy here. PUT merges
      // the incoming list into the stored one server-side (see wordbook.js)
      // so devices converge without last-write-wins clobbering.
      if (req.method === 'GET' && pathName === '/api/users/me/wordbook') {
        return sendJson(res, 200, {
          wordbook: wordbookView(await store.getWordbook(authUser.id)),
        });
      }

      if (req.method === 'PUT' && pathName === '/api/users/me/wordbook') {
        const body = await readJsonBody(req);
        const incoming = Array.isArray(body) ? body : body.words;
        if (!Array.isArray(incoming)) {
          return sendJson(res, 400, { error: 'words 必须是数组' });
        }
        const merged = await store.saveWordbook(authUser.id, incoming);
        return sendJson(res, 200, {
          wordbook: wordbookView(merged),
          syncedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/progress') {
        return sendJson(res, 200, {
          progress: await store.getProgress(authUser.id),
        });
      }

      if (req.method === 'PUT' && pathName === '/api/users/me/progress') {
        const body = await readJsonBody(req);
        const economic = body.progress ?? body;
        if (!economic || typeof economic !== 'object') {
          return sendJson(res, 400, { error: 'progress 不能为空' });
        }
        // Re-derive so a counter change (hint token, chest claim) never
        // invalidates the training state derived from attempts.
        const saved = await store.saveProgress(
          authUser.id,
          deriveProgress(await store.getUserAttempts(authUser.id), { economic }),
        );
        return sendJson(res, 200, {
          progress: saved,
          syncedAt: new Date().toISOString(),
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/lessons') {
        return sendJson(res, 200, {
          lessons: await store.getCustomLessons(authUser.id),
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/level') {
        const attempts = await store.getUserAttempts(authUser.id);
        const level = evaluateUserProficiency(attempts);
        return sendJson(res, 200, {
          user: { id: authUser.id, username: authUser.username },
          level,
          progress: await store.getProgress(authUser.id),
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/history') {
        const attempts = await store.getUserAttempts(authUser.id);
        return sendJson(res, 200, {
          user: { id: authUser.id, username: authUser.username },
          attempts: attempts.slice(-50).reverse(),
          progress: await store.getProgress(authUser.id),
        });
      }

      if (req.method === 'GET' && pathName === '/api/users/me/records') {
        const now = new Date();
        const attempts = await store.getUserAttempts(authUser.id);
        const events =
          typeof store.getLearningEvents === 'function'
            ? await store.getLearningEvents(authUser.id)
            : [];
        const level = evaluateUserProficiency(attempts);
        const mode = ['dictation', 'pronunciation'].includes(url.searchParams.get('mode') || '')
          ? String(url.searchParams.get('mode'))
          : '';
        const status = ['mastered', 'review', 'learning'].includes(url.searchParams.get('status') || '')
          ? String(url.searchParams.get('status'))
          : '';
        const records = buildUserRecords({
          attempts,
          events,
          user: store.publicUser(authUser),
          level,
          now,
          days: normalizeTrackingDays(url.searchParams.get('days'), { fallback: 30, max: 180 }),
          mode,
          status,
          q: (url.searchParams.get('q') || '').trim().slice(0, 80),
          page: positiveIntParam(url, 'page', 1, 1, 10000),
          pageSize: positiveIntParam(url, 'pageSize', 10, 1, 50),
          timelinePage: positiveIntParam(url, 'timelinePage', 1, 1, 10000),
          timelinePageSize: positiveIntParam(url, 'timelinePageSize', 10, 1, 50),
        });
        return sendJson(res, 200, records);
      }

      if (req.method === 'POST' && pathName === '/api/lessons') {
        const body = await readJsonBody(req);
        const text = String(body.text || '').trim();
        if (text.length < 3) {
          return sendJson(res, 400, { error: '英文句子至少需要 3 个字符' });
        }
        const created = await store.addCustomLesson(authUser.id, body);
        return sendJson(res, 201, { lesson: created });
      }
      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const statusCode =
        Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600
          ? err.statusCode
          : 500;
      if (statusCode >= 500) {
        console.error('[app] Unhandled request error:', err?.message || err);
      }
      return sendJson(res, statusCode, {
        error: err?.message || 'Internal server error',
      });
    }
  };
}

export function startServer({
  store,
  port = 8787,
  host = '127.0.0.1',
  init = null,
  loginLimiter = null,
  registerLimiter = null,
  speakingLimiter = null,
  sceneAiLimiter = null,
  speechFetch = null,
  // Off by default so unit/integration tests never hit the upstream voice
  // endpoint; server.js turns it on for real deployments.
  voiceCatalogScheduler = 'off',
}) {
  const server = http.createServer(
    createApp(store, {
      init,
      loginLimiter,
      registerLimiter,
      speakingLimiter,
      sceneAiLimiter,
      speechFetch,
    }),
  );
  if (voiceCatalogScheduler === 'on') {
    try {
      startVoiceCatalogScheduler(store);
    } catch (error) {
      console.warn('[voice-catalog] scheduler failed to start:', error?.message || error);
    }
  }
  return new Promise((resolve) => {
    server.listen(port, host, () => resolve(server));
  });
}

function sendHtmlBundle(req, res, bundle) {
  const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=31536000',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
    'Vary': 'Accept-Encoding',
    'ETag': bundle.etag,
    'Cache-Control': 'no-cache',
  };
  if (req.headers['if-none-match'] === bundle.etag) {
    res.writeHead(304, securityHeaders);
    res.end();
    return;
  }
  const accept = String(req.headers['accept-encoding'] || '');
  if (accept.includes('br')) {
    res.writeHead(200, {
      ...securityHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Encoding': 'br',
      'Content-Length': bundle.br.length,
    });
    res.end(bundle.br);
    return;
  }
  if (accept.includes('gzip')) {
    res.writeHead(200, {
      ...securityHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Encoding': 'gzip',
      'Content-Length': bundle.gzip.length,
    });
    res.end(bundle.gzip);
    return;
  }
  res.writeHead(200, {
    ...securityHeaders,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': bundle.raw.length,
  });
  res.end(bundle.raw);
}

/**
 * Serves content-hashed portal assets. The filename embeds the content hash,
 * so responses are immutable for a year; ETag/304 and Brotli/Gzip revalidation
 * still work for clients that re-request a URL.
 */
function sendPortalAsset(req, res, asset) {
  const headers = {
    'Content-Type': asset.contentType,
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=31536000',
    'Vary': 'Accept-Encoding',
    'ETag': asset.bundle.etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
  };
  if (req.headers['if-none-match'] === asset.bundle.etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }
  const accept = String(req.headers['accept-encoding'] || '');
  if (accept.includes('br')) {
    res.writeHead(200, {
      ...headers,
      'Content-Encoding': 'br',
      'Content-Length': asset.bundle.br.length,
    });
    res.end(asset.bundle.br);
    return;
  }
  if (accept.includes('gzip')) {
    res.writeHead(200, {
      ...headers,
      'Content-Encoding': 'gzip',
      'Content-Length': asset.bundle.gzip.length,
    });
    res.end(asset.bundle.gzip);
    return;
  }
  res.writeHead(200, {
    ...headers,
    'Content-Length': asset.bundle.raw.length,
  });
  res.end(asset.bundle.raw);
}

function serveInitPage(req, res, init) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  if (!init) {
    return sendJson(res, 404, { error: 'Not found' });
  }
  if (init.isCompleted()) {
    res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }
  return sendHtmlBundle(req, res, getInitBundle());
}

function isLoopbackAddress(address) {
  const value = String(address || '').toLowerCase();
  return (
    value === '127.0.0.1' ||
    value === '::1' ||
    value === '::ffff:127.0.0.1'
  );
}

/**
 * Guards the installer API against cross-site requests and proxied remote
 * callers without an Origin header. Same-origin browser requests always carry
 * an Origin header whose host must match the Host header, or a
 * Sec-Fetch-Site value of `same-origin`/`none` (covers same-origin GETs behind
 * a reverse proxy, which browsers send without Origin). Header-less callers
 * are only trusted when they connect directly over loopback (local curl/tests).
 */
function isSameOriginRequest(req) {
  const host = String(req.headers.host || '');
  if (!host) return false;
  const origin = req.headers.origin;
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch (error) {
      console.error('[init] Invalid Origin header:', error?.message || error);
      return false;
    }
  }
  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (fetchSite) {
    return fetchSite === 'same-origin' || fetchSite === 'none';
  }
  const hasForwardingHeader = Boolean(
    req.headers['x-forwarded-for'] ||
      req.headers['x-forwarded-host'] ||
      req.headers['x-real-ip'] ||
      req.headers.forwarded,
  );
  if (hasForwardingHeader) return false;
  return isLoopbackAddress(req.socket?.remoteAddress);
}

async function handleInitApi(req, res, pathName, init) {
  if (!init) {
    return sendJson(res, 404, { error: 'Not found' });
  }
  if (!isSameOriginRequest(req)) {
    return sendJson(res, 403, { error: 'Forbidden origin' });
  }
  if (req.method === 'POST') {
    const setupToken = String(init.processEnv?.INIT_SETUP_TOKEN || '').trim();
    const allowRemote = String(init.processEnv?.INIT_ALLOW_REMOTE || '').trim() === '1';
    const hasProxy = Boolean(
      req.headers['x-forwarded-for'] ||
        req.headers['x-forwarded-host'] ||
        req.headers['x-real-ip'] ||
        req.headers.forwarded,
    );
    const isDirectLoopback = !hasProxy && isLoopbackAddress(req.socket?.remoteAddress);
    if (setupToken) {
      const provided = String(
        req.headers['x-init-token'] ||
          String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''),
      ).trim();
      if (provided !== setupToken) {
        return sendJson(res, 403, { error: '缺少或无效的初始化令牌（INIT_SETUP_TOKEN）' });
      }
    } else if (!isDirectLoopback && !allowRemote) {
      return sendJson(res, 403, {
        error: '为防止未授权初始化，请通过本机回环地址访问或配置 INIT_SETUP_TOKEN',
      });
    }
  }
  if (init.isCompleted()) {
    return sendJson(res, 403, {
      error: '站点已完成初始化，安装向导已锁定',
      completed: true,
      redirect: '/',
    });
  }

  if (req.method === 'GET' && pathName === '/api/init/status') {
    return sendJson(res, 200, init.getStatus());
  }

  if (req.method === 'GET' && pathName === '/api/init/job') {
    return sendJson(res, 200, init.getJob());
  }

  if (req.method === 'POST' && pathName === '/api/init/test-database') {
    const body = await readJsonBody(req);
    const result = await init.testDatabase(body.storage ?? body.database ?? body);
    return sendJson(res, 200, result);
  }

  if (req.method === 'POST' && pathName === '/api/init/detect-environment') {
    const body = await readJsonBody(req);
    const result = await init.detectEnvironment(body.environment ?? body);
    return sendJson(res, 200, result);
  }

  if (req.method === 'POST' && pathName === '/api/init/prepare-environment') {
    const body = await readJsonBody(req);
    const result = init.startPrepareEnvironment(body);
    if (result.error) {
      return sendJson(res, result.statusCode || 400, { error: result.error });
    }
    return sendJson(res, 200, result);
  }

  if (req.method === 'POST' && pathName === '/api/init/initialize') {
    const body = await readJsonBody(req);
    const result = init.startInitialize(body);
    if (result.error) {
      return sendJson(res, result.statusCode || 400, { error: result.error });
    }
    return sendJson(res, 200, result);
  }

  return sendJson(res, 404, { error: 'Not found' });
}

const ASSET_CONTENT_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.onnx': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Serves files under `server/assets/` (illustrations, audio, ONNX models).
 * Only whitelisted types are exposed, the resolved path must stay inside the
 * assets directory, and large files support single-range HTTP downloads.
 */
function serveAsset(req, res, pathName) {
  const target = resolveAssetPath(pathName);
  if (target.forbidden) return sendJson(res, 403, { error: 'Forbidden' });
  if (target.invalid) return sendJson(res, 400, { error: 'Invalid asset path' });
  const resolved = target.resolved;
  const contentType = ASSET_CONTENT_TYPES[path.extname(resolved).toLowerCase()];
  const stat = fs.existsSync(resolved) ? fs.statSync(resolved) : null;
  if (!contentType || !stat || !stat.isFile()) {
    return sendJson(res, 404, { error: 'Asset not found' });
  }
  const headers = buildAssetHeaders(stat, contentType);
  if (req.headers['if-none-match'] === headers.ETag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }
  const range = parseByteRange(req.headers.range, stat.size);
  if (range === 'invalid') {
    res.writeHead(416, { ...headers, 'Content-Range': `bytes */${stat.size}` });
    res.end();
    return;
  }
  if (range) {
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
      'Content-Length': range.end - range.start + 1,
    });
    streamAssetFile(res, resolved, { start: range.start, end: range.end });
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  streamAssetFile(res, resolved);
}

/** Resolves a public asset URL, rejecting traversal outside `assets/`. */
function resolveAssetPath(pathName) {
  const assetsRoot = path.resolve(__dirname, '../assets');
  let relative;
  try {
    relative = decodeURIComponent(pathName.replace(/^\/assets\//, ''));
  } catch (error) {
    console.error('[assets] Invalid path encoding:', error?.message || error);
    return { invalid: true, resolved: '' };
  }
  // The donation QR code lives in its own configurable directory (DONATION_DIR)
  // but is still published under /assets/donation/.
  if (relative.startsWith('donation/')) {
    const donationRoot = donationDir();
    const resolved = path.resolve(donationRoot, relative.slice('donation/'.length));
    if (!resolved.startsWith(donationRoot + path.sep)) {
      return { forbidden: true, resolved: '' };
    }
    try {
      const realRoot = fs.realpathSync(donationRoot);
      const realTarget = fs.realpathSync(resolved);
      if (!realTarget.startsWith(realRoot + path.sep) && realTarget !== realRoot) {
        return { forbidden: true, resolved: '' };
      }
    } catch {
      // File may not exist yet; caller handles ENOENT.
    }
    return { resolved };
  }
  const resolved = path.resolve(assetsRoot, relative);
  if (!resolved.startsWith(assetsRoot + path.sep) && resolved !== assetsRoot) {
    return { forbidden: true, resolved: '' };
  }
  try {
    const realRoot = fs.realpathSync(assetsRoot);
    const realTarget = fs.realpathSync(resolved);
    if (!realTarget.startsWith(realRoot + path.sep) && realTarget !== realRoot) {
      return { forbidden: true, resolved: '' };
    }
  } catch {
    // File may not exist yet; caller handles ENOENT.
  }
  return { resolved };
}

/** Builds cache and content headers shared by full and partial responses. */
function buildAssetHeaders(stat, contentType) {
  const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  return {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    'Accept-Ranges': 'bytes',
    'ETag': etag,
    'X-Content-Type-Options': 'nosniff',
  };
}

/** Parses a single `bytes=start-end` range, returning null or 'invalid'. */
function parseByteRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!match) return 'invalid';
  const [, rawStart, rawEnd] = match;
  if (rawStart === '' && rawEnd === '') return 'invalid';
  const suffix = rawStart === '' ? Number(rawEnd) : NaN;
  if (rawStart === '' && (!Number.isFinite(suffix) || suffix <= 0)) {
    return 'invalid';
  }
  const start = rawStart === '' ? Math.max(0, size - suffix) : Number(rawStart);
  const end = rawEnd === '' || rawStart === '' ? size - 1 : Number(rawEnd);
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start >= size ||
    end < start
  ) {
    return 'invalid';
  }
  return { start, end: Math.min(end, size - 1) };
}

/** Pipes an asset file into the response, logging and aborting on errors. */
function streamAssetFile(res, resolved, options = {}) {
  const stream = fs.createReadStream(resolved, options);
  stream.on('error', (error) => {
    console.error('[assets] Stream failed:', error?.message || error);
    res.destroy(error);
  });
  stream.pipe(res);
}

/**
 * Serves a published client release by id. Supports ETag/304 and a single
 * byte range (resumable mobile downloads) and always sends the display
 * filename as an attachment without ever exposing the storage path.
 */
function serveReleaseDownload(req, res, release) {
  const target = resolveStoredReleasePath(release, process.env);
  let stat = null;
  if (target) {
    try {
      stat = fs.statSync(target.resolved);
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        console.error('[releases] Failed to stat release file:', error?.message || error);
      }
      stat = null;
    }
  }
  if (!target || !stat || !stat.isFile()) {
    return sendJson(res, 404, { error: '安装包文件不存在' });
  }
  const safeName = /^[A-Za-z0-9._-]+$/.test(String(release.filename || ''))
    ? release.filename
    : 'linguapulse-release.bin';
  const headers = {
    'Content-Type': releaseContentType(safeName),
    'Content-Disposition': `attachment; filename="${safeName}"`,
    'Cache-Control': 'no-cache',
    'Accept-Ranges': 'bytes',
    ETag: `"rel-${String(release.sha256 || '').slice(0, 16)}-${stat.size.toString(16)}"`,
    'X-Content-Type-Options': 'nosniff',
  };
  if (req.headers['if-none-match'] === headers.ETag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }
  const range = parseByteRange(req.headers.range, stat.size);
  if (range === 'invalid') {
    res.writeHead(416, { ...headers, 'Content-Range': `bytes */${stat.size}` });
    res.end();
    return;
  }
  if (range) {
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`,
      'Content-Length': range.end - range.start + 1,
    });
    streamAssetFile(res, target.resolved, { start: range.start, end: range.end });
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  streamAssetFile(res, target.resolved);
}

async function authenticate(req, store) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const user = await store.findUserByToken(token);
  if (!user) return null;
  if (isTokenExpired(user.tokenExpiresAt)) return null;
  if ((user.status || 'active') === 'disabled') return null;
  return user;
}

const DEFAULT_SITE_INFO = {
  name: '灵光英语',
  publicUrl: '',
  description: '',
  defaultVoice: 'en-US-AriaNeural',
  readingVoice: '',
  dialogueVoice: '',
  chineseVoice: '',
};

// Empty strings are meaningful for these fields (they clear the override and
// fall back to the default), so they must win over init-state defaults.
const EMPTY_OVERRIDABLE_SITE_KEYS = new Set([
  'publicUrl',
  'description',
  'readingVoice',
  'dialogueVoice',
  'chineseVoice',
]);

const SITE_INFO_KEYS = [
  'name',
  'publicUrl',
  'description',
  'defaultVoice',
  'readingVoice',
  'dialogueVoice',
  'chineseVoice',
];

/**
 * Resolves the public site identity from the installer state merged with the
 * database `site` section written by the admin console. Missing values fall
 * back to the historical LinguaPulse defaults.
 */
async function resolvePublicSiteInfo(store, init) {
  const info = { ...DEFAULT_SITE_INFO, initialized: true };
  if (init && typeof init.getPublicSiteInfo === 'function') {
    try {
      const fromInit = init.getPublicSiteInfo();
      if (fromInit && typeof fromInit === 'object') {
        for (const key of SITE_INFO_KEYS) {
          if (typeof fromInit[key] === 'string') info[key] = fromInit[key];
        }
        if (typeof fromInit.initialized === 'boolean') {
          info.initialized = fromInit.initialized;
        }
      }
    } catch (error) {
      console.error(
        '[site] Failed to read site info from init state:',
        error?.message || error,
      );
    }
  }
  if (store && typeof store.getSiteSettings === 'function') {
    try {
      const settings = await store.getSiteSettings();
      const site =
        settings && settings.site && typeof settings.site === 'object'
          ? settings.site
          : {};
      for (const key of SITE_INFO_KEYS) {
        if (typeof site[key] === 'string') {
          const value = site[key].trim();
          if (value || EMPTY_OVERRIDABLE_SITE_KEYS.has(key)) {
            info[key] = value;
          }
        }
      }
    } catch (error) {
      console.error(
        '[site] Failed to read site info from store:',
        error?.message || error,
      );
    }
  }
  return info;
}

/** Resolves operational site policy (registration / maintenance). */
async function resolveSitePolicy(store) {
  const fallback = { ...DEFAULT_SITE_POLICY };
  if (store && typeof store.getSitePolicy === 'function') {
    try {
      const policy = await store.getSitePolicy();
      if (policy && typeof policy === 'object') {
        return { ...fallback, ...policy };
      }
    } catch (error) {
      console.error(
        '[site] Failed to read site policy from store:',
        error?.message || error,
      );
    }
  }
  return fallback;
}

/** Counts enabled administrators so the last one can never be locked out. */
async function countActiveAdmins(store) {
  const result = await store.queryAdminUsers({
    role: 'admin',
    status: 'active',
    limit: 1,
    offset: 0,
  });
  return Number(result.total) || 0;
}

/** Normalizes the `sort` query parameter of the admin user list. */
const ADMIN_USER_SORTS = Object.freeze(['createdAt', 'lastLoginAt', 'attempts', 'username']);

function adminUserSortParam(url) {
  const raw = String(url.searchParams.get('sort') || '').trim();
  return ADMIN_USER_SORTS.includes(raw) ? raw : 'createdAt';
}

/** Normalizes and caps the id list of a bulk user action. */
function normalizeBulkUserIds(rawIds) {
  const list = Array.isArray(rawIds) ? rawIds : [];
  const unique = [];
  const seen = new Set();
  for (const raw of list) {
    const id = String(raw || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
    if (unique.length >= 200) break;
  }
  return unique;
}

/** Loads lightweight targets for a bulk action (single query on MySQL). */
async function loadBulkUserTargets(store, ids) {
  const map = new Map();
  if (typeof store.getUsersByIds === 'function') {
    const rows = await store.getUsersByIds(ids);
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || !row.id) continue;
      map.set(row.id, {
        id: row.id,
        username: row.username || '',
        role: row.role || 'user',
        status: row.status || 'active',
      });
    }
    return map;
  }
  for (const id of ids) {
    const target = await store.findUserById(id);
    if (!target) continue;
    map.set(id, {
      id,
      username: target.username || '',
      role: target.role || 'user',
      status: target.status || 'active',
    });
  }
  return map;
}

/** Returns the skip reason for one bulk target, sharing the admin-count guard. */
function bulkSkipReason(action, target, state, authUser) {
  if (!target) return '用户不存在';
  if (action === 'delete') {
    if (target.id === authUser.id) return '不能删除当前登录的管理员账号';
    if (target.role === 'admin' && target.status === 'active') {
      if (state.activeAdmins <= 1) return '不能删除最后一个启用的管理员账号';
      state.activeAdmins -= 1;
    }
    return '';
  }
  const nextStatus = action === 'enable' ? 'active' : 'disabled';
  if (target.status === nextStatus) return '状态无需变更';
  if (target.id === authUser.id && nextStatus === 'disabled') {
    return '不能禁用当前登录的管理员账号';
  }
  if (nextStatus === 'disabled' && target.role === 'admin' && target.status === 'active') {
    if (state.activeAdmins <= 1) return '不能禁用最后一个启用的管理员账号';
    state.activeAdmins -= 1;
  }
  return '';
}

/** Executes the eligible bulk write with store batching and legacy fallbacks. */
async function applyBulkUserWrite(store, action, eligibleIds) {
  if (action === 'delete') {
    if (typeof store.bulkDeleteUsers === 'function') return store.bulkDeleteUsers(eligibleIds);
    let removed = 0;
    for (const id of eligibleIds) if (await store.deleteUser(id)) removed += 1;
    return removed;
  }
  const nextStatus = action === 'enable' ? 'active' : 'disabled';
  if (typeof store.bulkUpdateUserStatus === 'function') {
    return store.bulkUpdateUserStatus(eligibleIds, nextStatus);
  }
  let updated = 0;
  for (const id of eligibleIds) {
    if (await store.adminUpdateUser(id, { status: nextStatus })) updated += 1;
  }
  return updated;
}

/** Applies one bulk action to a list of ids and reports per-id skips. */
async function runBulkUserAction(store, authUser, action, ids) {
  const targets = await loadBulkUserTargets(store, ids);
  const touchesActiveAdmin = [...targets.values()].some((target) =>
    target.role === 'admin' &&
    target.status === 'active' &&
    target.id !== authUser.id &&
    (action === 'delete' || action === 'disable'));
  const state = {
    activeAdmins: touchesActiveAdmin ? await countActiveAdmins(store) : 0,
  };
  const skipped = [];
  const eligible = [];
  for (const id of ids) {
    const target = targets.get(id) || null;
    const reason = bulkSkipReason(action, target, state, authUser);
    if (reason) {
      skipped.push({ id, reason });
      continue;
    }
    eligible.push(target);
  }
  const eligibleIds = eligible.map((target) => target.id);
  if (eligibleIds.length === 0) return { changed: 0, affectedNames: [], skipped };
  const affected = await applyBulkUserWrite(store, action, eligibleIds);
  if (affected === eligibleIds.length) {
    return {
      changed: affected,
      affectedNames: eligible.map((target) => '@' + target.username),
      skipped,
    };
  }
  // Partial success: re-read the eligible ids to report what actually persisted.
  const after = await loadBulkUserTargets(store, eligibleIds);
  const expectedStatus = action === 'enable' ? 'active' : 'disabled';
  const changedNames = [];
  for (const target of eligible) {
    const current = after.get(target.id);
    const persisted = action === 'delete'
      ? !current
      : Boolean(current) && current.status === expectedStatus;
    if (persisted) changedNames.push('@' + target.username);
    else skipped.push({ id: target.id, reason: action === 'delete' ? '删除失败' : '更新失败' });
  }
  return { changed: changedNames.length, affectedNames: changedNames, skipped };
}

/** Builds the admin user detail payload from existing store primitives. */
async function buildAdminUserDetail(store, userId) {
  const user = await store.findUserById(userId);
  if (!user) return null;
  const attempts = await store.getUserAttempts(userId);
  const progress = await store.getProgress(userId);
  const lessons = await store.getCustomLessons(userId);
  const settings = await store.getSettings(userId);
  const lastAttempt = attempts.length ? attempts[attempts.length - 1] : null;
  return {
    user: store.publicUser(user),
    level: evaluateUserProficiency(attempts),
    progress,
    stats: {
      totalAttempts: attempts.length,
      customLessons: lessons.length,
      lastActiveAt: lastAttempt?.createdAt || null,
      activeDays: new Set(attempts.map(dayKeyOfAttempt).filter(Boolean)).size,
      hasSettings: Boolean(settings),
      settingsUpdatedAt: settings?.updatedAt || null,
      routingMode: settings?.routingMode || '',
      activeProvider: settings?.activeProvider || '',
    },
    attempts: attempts
      .slice(-20)
      .reverse()
      .map((attempt) => ({
        id: attempt.id,
        sentenceId: attempt.sentenceId,
        mode: attempt.mode,
        difficulty: attempt.difficulty,
        overallScore: attempt.overallScore,
        accuracyScore: attempt.accuracyScore,
        localDate: attempt.localDate || '',
        createdAt: attempt.createdAt || '',
      })),
  };
}

/**
 * Handles `POST /api/assess/speech`: authenticates the caller, enforces the
 * per-caller rate limit, validates the payload, routes free/paid plans to the
 * proper provider, optionally records an attempt and returns the assessment.
 */
async function handleSpeechAssessment(req, res, { store, speechFetch = null }) {
  const authUser = await authenticate(req, store);
  const rate = checkSpeechRateLimit(speechCallerBucketKey(req, authUser));
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return sendJson(res, 429, {
      error: '评测请求过于频繁，请稍后再试',
      retryAfterSeconds: rate.retryAfterSeconds,
    });
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    console.error('[speech] Failed to parse request body:', error?.message || error);
    const statusCode = Number(error?.statusCode) || 400;
    return sendJson(res, statusCode, { error: error?.message || '请求体无效' });
  }
  const settings = (await store.getSiteSettings()) || {};
  const speechEnv = buildSpeechEnv(settings.speech);
  const parsed = parseSpeechRequest(body, getSpeechConfig(speechEnv));
  if (!parsed.ok) {
    return sendJson(res, 400, {
      error: parsed.error,
      code: parsed.code || 'invalid_request',
    });
  }
  const plan = authUser?.plan || 'free';
  let outcome;
  try {
    outcome = await assessSpeech({
      ...parsed.value,
      plan,
      env: speechEnv,
      fetchImpl: speechFetch || fetch,
    });
  } catch (error) {
    console.error('[speech] Assessment request failed:', error?.message || error);
    return sendSpeechError(res, error, plan);
  }
  const level = authUser
    ? await recordSpeechAttempt(store, authUser, parsed.value, outcome)
    : null;
  return sendJson(res, 200, buildSpeechResponse(outcome, level));
}

/** Sends a structured speech assessment error without leaking internals. */
function sendSpeechError(res, error, plan) {
  const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : 500;
  return sendJson(res, statusCode, {
    error: error?.message || '口语评测失败',
    code: error?.code || 'speech_failed',
    provider: error?.provider || '',
    plan,
  });
}

/** Builds the public response payload for a completed speech assessment. */
function buildSpeechResponse(outcome, level) {
  return {
    assessment: outcome.assessment,
    level,
    provider: outcome.provider,
    requestedProvider: outcome.requestedProvider || '',
    tier: outcome.tier,
    fallback: Boolean(outcome.fallback),
    fallbackReason: outcome.fallbackReason || '',
  };
}

/** Appends one speech assessment result to the user's attempt log. */
async function recordSpeechAttempt(store, user, payload, outcome) {
  const assessment = outcome.assessment || {};
  const clientAttemptId =
    payload.clientAttemptId || `srv_sp_${crypto.randomUUID()}`;
  const recognizedText = String(
    assessment.recognizedText || payload.spokenText || '',
  ).trim();
  await store.addAttempts(user.id, [
    {
      clientAttemptId,
      sentenceId: payload.sentenceId || 'custom',
      mode: 'pronunciation',
      difficulty: payload.difficulty || 'B1',
      overallScore: assessment.overallScore,
      accuracyScore: assessment.accuracyScore,
      fluencyScore: assessment.fluencyScore,
      completenessScore: assessment.completenessScore,
      prosodyScore: assessment.prosodyScore,
      weakPhonemes: Array.isArray(assessment.weakPhonemes)
        ? assessment.weakPhonemes
        : [],
      recognizedText,
      referenceText: payload.referenceText,
      localDate: payload.localDate || undefined,
      createdAt: new Date().toISOString(),
    },
  ]);
  invalidateTrackingSnapshotCache(store);
  return evaluateUserProficiency(await store.getUserAttempts(user.id));
}

/**
 * Admin picture-book pack import.
 *
 * Dry run (default): parses and validates the archive and reports what would
 * change. With `dryRun=0` the illustrations are written to
 * `server/assets/stories/<id>/` and the books are inserted (existing ids are
 * skipped unless `overwrite=1`).
 */
async function handleAdminStoryPackImport(req, res, { store, authUser, url }) {
  const raw = await readRawBody(req, 96 * 1024 * 1024);
  if (!raw || !raw.length) {
    return sendJson(res, 400, { error: '请选择要上传的 ZIP 压缩包' });
  }
  const dryRun = url.searchParams.get('dryRun') !== '0';
  const overwrite = url.searchParams.get('overwrite') === '1';

  let pack;
  try {
    pack = parseStoryPack(raw);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { error: err.message });
  }

  const existing = await store.findExistingStoryIds(pack.books.map((book) => book.id));
  const fresh = pack.books.filter((book) => !existing.has(book.id));
  const duplicates = pack.books
    .filter((book) => existing.has(book.id))
    .map((book) => book.id);
  const summary = summarizeStoryPack(pack);
  const report = {
    books: pack.books.length,
    sentences: summary.sentences,
    images: summary.images,
    newBooks: fresh.map((book) => book.id),
    duplicateBooks: duplicates,
    warnings: pack.warnings,
    errors: pack.errors,
  };

  if (dryRun) {
    await recordAdminAudit(
      store,
      authUser,
      'story.pack_import',
      'story',
      'pack',
      `预检 ${report.books} 本 / ${report.sentences} 句 / 图片 ${report.images} / 新增 ${report.newBooks.length} / 重复 ${report.duplicateBooks.length}`,
    );
    return sendJson(res, 200, { ok: true, dryRun: true, ...report });
  }

  const storiesDir = path.resolve(__dirname, '..', 'assets', 'stories');
  const written = [];
  for (const image of pack.images) {
    if (!image.data || !image.data.length) continue;
    const relative = String(image.targetPath).replace(/^\/assets\/stories\//, '');
    if (!relative || relative.includes('..')) continue;
    const target = path.join(storiesDir, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, image.data);
    written.push(image.targetPath);
  }

  const outcome = await store.importStoryPack(pack.books, authUser ? authUser.id : null, {
    overwrite,
  });
  if (!outcome || outcome.ok === false) {
    return sendJson(res, (outcome && outcome.status) || 400, {
      error: (outcome && outcome.error) || '导入失败',
    });
  }
  await recordAdminAudit(
    store,
    authUser,
    'story.pack_import',
    'story',
    'pack',
    `导入 ${report.books} 本 / ${report.sentences} 句 / 图片 ${written.length}：新增 ${outcome.created.length} 本、覆盖 ${outcome.overwritten.length} 本、跳过 ${outcome.skipped.length} 本`,
  );
  return sendJson(res, 200, {
    ok: true,
    dryRun: false,
    ...report,
    imagesWritten: written.length,
    imported: {
      created: outcome.created,
      overwritten: outcome.overwritten,
      skipped: outcome.skipped,
    },
  });
}

/** Builds the rate limit bucket key for the authenticated or guest caller. */
function speechCallerBucketKey(req, authUser) {
  if (authUser?.id) return `speech:user:${authUser.id}`;
  return `speech:ip:${getClientIp(req)}`;
}

/**
 * Admin word lists whose stage is a CEFR band (A2 / B1 / B2 / C1) extend the
 * bundled graded vocabulary, so the 分级词汇 page can grow without a redeploy.
 */
function customCefrVocabulary({ level = '', track = '', q = '' } = {}) {
  const needle = String(q || '').trim().toLowerCase();
  const upper = String(level || '').trim().toUpperCase();
  const trackFilter = String(track || '').trim().toLowerCase();
  if (trackFilter && trackFilter !== 'custom') return [];
  const items = [];
  for (const meta of wordListCatalog().lists) {
    const band = String(meta.stage || '').toUpperCase();
    if (!['A2', 'B1', 'B2', 'C1'].includes(band)) continue;
    if (upper && band !== upper) continue;
    const list = getWordList(meta.id);
    if (!list) continue;
    for (const entry of list.entries) {
      if (
        needle &&
        !entry.search.includes(needle) &&
        !entry.translations.some((item) => item.mean.toLowerCase().includes(needle))
      ) {
        continue;
      }
      const first = entry.translations[0] || { pos: '', mean: '' };
      const example = entry.examples[0] || { en: '', zh: '' };
      items.push({
        id: `voc_custom_${entry.search}`,
        word: entry.word,
        ipa: entry.phonetic ? `/${entry.phonetic}/` : '',
        pos: first.pos || '',
        meaning: first.mean || '',
        example: example.en || '',
        translation: example.zh || '',
        tags: ['custom'],
        track: 'custom',
        level: band,
      });
    }
  }
  return items;
}

/** Effective payload of a catalogue entry (what the merge operates on). */
function wordListEntryPayload(entry) {
  if (!entry) return {};
  return {
    phonetic: entry.phonetic || '',
    phoneticUk: entry.phoneticUk || '',
    phoneticUs: entry.phoneticUs || '',
    translations: Array.isArray(entry.translations) ? entry.translations : [],
    phrases: Array.isArray(entry.phrases) ? entry.phrases : [],
    examples: Array.isArray(entry.examples) ? entry.examples : [],
  };
}

/**
 * Admin console API for word-list extensions.
 *
 *   GET    /api/admin/wordlists                      catalogue + extension counters
 *   POST   /api/admin/wordlists                      create an admin-owned list
 *   PUT    /api/admin/wordlists/:id                  update its metadata
 *   DELETE /api/admin/wordlists/:id                  delete it and its entries
 *   GET    /api/admin/wordlists/:id/entries          list the stored overrides
 *   POST   /api/admin/wordlists/:id/entries          bulk import (paste / JSON)
 *   PUT    /api/admin/wordlists/:id/entries/:word    upsert one entry
 *   DELETE /api/admin/wordlists/:id/entries/:word    drop the override
 *   GET    /api/admin/wordlists/:id/lookup?word=     preview the merged entry
 *
 * Every write de-duplicates against the word that already exists in the target
 * list: translations / phrases / examples are unioned by content and phonetics
 * only fill empty fields, so nothing is ever duplicated or overwritten.
 */
async function handleAdminWordLists(req, res, { store, authUser, url, pathName }) {
  const method = req.method;
  const rest = pathName.slice('/api/admin/wordlists'.length) || '/';
  const actor = authUser ? authUser.username : '';

  try {
    const catalog = wordListCatalog();
    const customLists = await store.listCustomWordLists();
    const customIds = new Set(customLists.map((item) => item.id));
    const catalogIds = new Set(catalog.lists.map((item) => item.id));

    if (method === 'GET' && rest === '/') {
      const overrides = await store.listWordListOverrides({ limit: 1000, offset: 0 });
      const perList = new Map();
      for (const item of overrides.items) {
        perList.set(item.listId, (perList.get(item.listId) || 0) + 1);
      }
      return sendJson(res, 200, {
        lists: catalog.lists.map((item) => ({
          id: item.id,
          title: item.title,
          subtitle: item.subtitle,
          stage: item.stage,
          stageLabel: item.stageLabel,
          total: item.total,
          bundled: !customIds.has(item.id),
          overrides: perList.get(item.id) || 0,
        })),
        customTotal: customIds.size,
        overrideTotal: overrides.total,
      });
    }

    if (method === 'POST' && rest === '/') {
      const body = await readJsonBody(req);
      const meta = normalizeCustomList(body);
      if (catalogIds.has(meta.id)) {
        return sendJson(res, 409, { error: `词表 id 已存在：${meta.id}` });
      }
      const saved = await store.saveCustomWordList(meta, actor);
      clearWordListCache();
      await recordAdminAudit(store, authUser, 'wordlist.create', 'wordlist', meta.id, `新建词表「${meta.title}」`);
      return sendJson(res, 201, { ok: true, list: saved });
    }

    const listMatch = /^\/([^/]+)$/.exec(rest);
    if (listMatch) {
      const listId = decodePathSegment(listMatch[1]);
      if (method === 'PUT') {
        if (!customIds.has(listId)) {
          return sendJson(res, 409, { error: '内置词表的元数据不可修改（仍可对其词条做扩展）' });
        }
        const body = await readJsonBody(req);
        const meta = normalizeCustomList({ ...body, id: listId });
        const saved = await store.saveCustomWordList(meta, actor);
        clearWordListCache();
        await recordAdminAudit(store, authUser, 'wordlist.update', 'wordlist', listId, `更新词表「${meta.title}」`);
        return sendJson(res, 200, { ok: true, list: saved });
      }
      if (method === 'DELETE') {
        if (!customIds.has(listId)) {
          return sendJson(res, 409, { error: '内置词表不可删除' });
        }
        const result = await store.deleteCustomWordList(listId);
        clearWordListCache();
        await recordAdminAudit(
          store,
          authUser,
          'wordlist.delete',
          'wordlist',
          listId,
          `删除词表 ${listId}（含 ${result.removedOverrides} 条扩展词条）`,
        );
        return sendJson(res, 200, { ok: true, ...result });
      }
    }

    const entriesMatch = /^\/([^/]+)\/entries$/.exec(rest);
    if (entriesMatch) {
      const listId = decodePathSegment(entriesMatch[1]);
      if (!catalogIds.has(listId)) return sendJson(res, 404, { error: '词表不存在' });

      if (method === 'GET') {
        const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('pageSize')) || 50));
        const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
        const result = await store.listWordListOverrides({
          listId,
          q: url.searchParams.get('q') || '',
          limit,
          offset: (page - 1) * limit,
        });
        return sendJson(res, 200, { listId, page, pageSize: limit, ...result });
      }

      if (method === 'POST') {
        const body = await readJsonBody(req, 4 * 1024 * 1024);
        const list = getWordList(listId);
        if (!list) return sendJson(res, 404, { error: '词表不存在' });

        let parsed;
        if (typeof body.text === 'string') {
          parsed = parseBulkText(body.text);
        } else if (Array.isArray(body.entries)) {
          const entries = [];
          const errors = [];
          body.entries.forEach((item, index) => {
            try {
              entries.push({
                word: normalizeWord(item && item.word),
                payload: normalizeEntryPayload(item),
                line: index + 1,
              });
            } catch (err) {
              errors.push({ line: index + 1, message: err.message });
            }
          });
          parsed = { entries, errors };
        } else {
          return sendJson(res, 400, { error: '请提供 text（粘贴内容）或 entries（JSON 数组）' });
        }

        const dedupeAcrossLists = Boolean(body.dedupeAcrossLists);
        const working = new Map();
        const report = {
          received: parsed.entries.length,
          created: 0,
          merged: 0,
          skipped: 0,
          errors: parsed.errors,
          items: [],
        };

        for (const item of parsed.entries) {
          const key = wordKey(item.word);
          const inLists = findWordListIds(item.word);
          const others = inLists.filter((id) => id !== listId);

          if (!inLists.includes(listId) && dedupeAcrossLists && others.length > 0) {
            report.skipped += 1;
            report.items.push({
              word: item.word,
              line: item.line,
              status: 'skipped',
              reason: '其他词表已收录该词',
              existingIn: others,
            });
            continue;
          }

          let before = working.get(key);
          if (!before) {
            const current = list.entries.find((entry) => entry.search === key) || null;
            before = wordListEntryPayload(current);
            working.set(key, before);
          }

          const next = mergeEntryPayload(before, item.payload);
          const added = diffPayload(before, next);
          const filledPhonetics =
            (next.phonetic && !before.phonetic) ||
            (next.phoneticUk && !before.phoneticUk) ||
            (next.phoneticUs && !before.phoneticUs);

          if (!added.translations && !added.phrases && !added.examples && !filledPhonetics) {
            report.skipped += 1;
            report.items.push({
              word: item.word,
              line: item.line,
              status: 'skipped',
              reason: '内容已存在（去重）',
              existingIn: others,
            });
            continue;
          }

          await store.saveWordListOverride(listId, item.word, next, actor);
          working.set(key, next);
          const created = !inLists.includes(listId);
          if (created) report.created += 1;
          else report.merged += 1;
          report.items.push({
            word: item.word,
            line: item.line,
            status: created ? 'created' : 'merged',
            added,
            existingIn: others,
          });
        }

        clearWordListCache();
        if (report.created || report.merged) {
          await recordAdminAudit(
            store,
            authUser,
            'wordlist.extend',
            'wordlist',
            listId,
            `扩展词表 ${listId}：新增 ${report.created} 词、合并 ${report.merged} 词、跳过 ${report.skipped} 条`,
          );
        }
        return sendJson(res, 200, { ok: true, listId, ...report });
      }
    }

    const entryMatch = /^\/([^/]+)\/entries\/([^/]+)$/.exec(rest);
    if (entryMatch) {
      const listId = decodePathSegment(entryMatch[1]);
      const wordParam = decodePathSegment(entryMatch[2]);
      if (!catalogIds.has(listId)) return sendJson(res, 404, { error: '词表不存在' });

      if (method === 'PUT') {
        const body = await readJsonBody(req);
        const list = getWordList(listId);
        const key = wordKey(wordParam);
        const current = list ? list.entries.find((entry) => entry.search === key) : null;
        const before = wordListEntryPayload(current);
        const incoming = normalizeEntryPayload(body.entry || body);
        const next = body.mode === 'replace' ? incoming : mergeEntryPayload(before, incoming);
        const added = diffPayload(before, next);
        const saved = await store.saveWordListOverride(listId, current ? current.word : wordParam, next, actor);
        clearWordListCache();
        await recordAdminAudit(
          store,
          authUser,
          'wordlist.entry_update',
          'wordlist',
          `${listId}:${key}`,
          `更新词条 ${wordParam}（新增 释义 ${added.translations} / 词组 ${added.phrases} / 例句 ${added.examples}）`,
        );
        return sendJson(res, 200, { ok: true, listId, word: saved.entry.word, added, entry: saved.entry });
      }

      if (method === 'DELETE') {
        const removed = await store.deleteWordListOverride(listId, wordKey(wordParam));
        if (!removed) return sendJson(res, 404, { error: '该词条没有后台扩展记录' });
        clearWordListCache();
        await recordAdminAudit(
          store,
          authUser,
          'wordlist.entry_delete',
          'wordlist',
          `${listId}:${wordKey(wordParam)}`,
          `移除词条扩展 ${wordParam}`,
        );
        return sendJson(res, 200, { ok: true, listId, word: wordParam });
      }
    }

    const lookupMatch = /^\/([^/]+)\/lookup$/.exec(rest);
    if (lookupMatch && method === 'GET') {
      const listId = decodePathSegment(lookupMatch[1]);
      const word = String(url.searchParams.get('word') || '').trim();
      if (!word) return sendJson(res, 400, { error: '缺少 word 参数' });
      const list = getWordList(listId);
      if (!list) return sendJson(res, 404, { error: '词表不存在' });
      const key = wordKey(word);
      const entry = list.entries.find((item) => item.search === key) || null;
      const override = await store.getWordListOverride(listId, key);
      return sendJson(res, 200, {
        listId,
        word,
        entry,
        hasOverride: Boolean(override),
        override,
        existingIn: findWordListIds(word),
      });
    }

    return sendJson(res, 404, { error: '未知的词表管理接口' });
  } catch (err) {
    if (err instanceof WordListOverrideError) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
    console.error('[admin/wordlists] 处理失败:', err && err.message ? err.message : err);
    return sendJson(res, 500, { error: '词表扩展处理失败' });
  }
}

/** Writes an administrator action into the audit trail without failing the request. */
async function recordAdminAudit(store, actor, action, targetType, targetId, detail) {
  if (!actor || typeof store.addAuditLog !== 'function') return;
  try {
    await store.addAuditLog({
      actorId: actor.id,
      actorUsername: actor.username,
      actorName: actor.displayName || actor.username || '',
      action,
      targetType,
      targetId,
      detail,
    });
  } catch (error) {
    console.error(
      '[admin] Failed to write audit log:',
      error?.message || error,
    );
  }
}

/** Writes an authentication event without ever failing the request itself. */
async function recordAuthLog(
  store,
  req,
  {
    userId = null,
    username = '',
    event = 'login',
    status = 'success',
    detail = '',
  } = {},
) {
  if (!store || typeof store.addAuthLog !== 'function') return;
  try {
    await store.addAuthLog({
      userId,
      username,
      event,
      status,
      ip: getClientIp(req),
      userAgent: String(req?.headers?.['user-agent'] || ''),
      detail,
    });
  } catch (error) {
    console.error(
      '[auth] Failed to write authentication log:',
      error?.message || error,
    );
  }
}

/* ---------------- Friend links (stored in siteSettings.friendLinks) ---------------- */

const FRIEND_LINKS_MAX = 50;

/** Pragmatic email shape check: one @, a dot in the domain, no whitespace. */
const REGISTRATION_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Reads the stored friend links. Corrupted or missing shapes degrade to an
 * empty list so a bad siteSettings document can never break the portal.
 * Async because the MySQL store reads site settings from the database —
 * a missing await here silently turned every read into an empty list.
 */
async function listFriendLinks(store) {
  let raw = null;
  try {
    const settings = await store.getSiteSettings();
    raw = settings && typeof settings === 'object' ? settings.friendLinks : null;
  } catch (err) {
    console.warn('读取友情链接失败:', err && err.message ? err.message : err);
    raw = null;
  }
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (link) =>
      link &&
      typeof link === 'object' &&
      typeof link.id === 'string' &&
      typeof link.url === 'string' &&
      typeof link.name === 'string',
  );
}

/** Persists the friend-link list inside site settings (shallow-merged). */
function saveFriendLinks(store, items) {
  return store.saveSiteSettings({ friendLinks: items });
}

/** Stable sort by sortOrder ascending; ties keep insertion order. */
function sortFriendLinks(items) {
  return items
    .map((link, index) => ({ link, index }))
    .sort(
      (a, b) =>
        (Number(a.link.sortOrder) || 0) - (Number(b.link.sortOrder) || 0) ||
        a.index - b.index,
    )
    .map((entry) => entry.link);
}

/** Counts all + published announcements with one store helper when available. */async function loadAnnouncementCounts(store) {
  if (typeof store.getAnnouncementCounts === 'function') {
    const counts = await store.getAnnouncementCounts();
    return {
      total: Number(counts?.total) || 0,
      published: Number(counts?.published) || 0,
    };
  }
  const [all, published] = await Promise.all([
    store.listAnnouncements({ limit: 1, offset: 0 }),
    store.listAnnouncements({ limit: 1, offset: 0, publishedOnly: true }),
  ]);
  return { total: Number(all?.total) || 0, published: Number(published?.total) || 0 };
}

/**
 * Short-lived admin tracking snapshot cache.
 *
 * The tracking dashboard and its CSV export aggregate raw attempts, learning
 * events and users in memory. Snapshots are cached per store instance for
 * TRACKING_SNAPSHOT_TTL_MS so a refresh or export shortly after a page load
 * does not re-read the whole range; every write path that can change the
 * snapshot calls invalidateTrackingSnapshotCache().
 */
const TRACKING_SNAPSHOT_TTL_MS = 30 * 1000;
const TRACKING_SNAPSHOT_MAX_DAYS = 6;
const trackingSnapshotCache = new WeakMap();
const leaderboardCache = new WeakMap();

function invalidateTrackingSnapshotCache(store) {
  if (store && typeof store === 'object') {
    trackingSnapshotCache.delete(store);
    leaderboardCache.delete(store);
  }
}

async function getCachedLeaderboardEntries(store, metric) {
  const canCache = Boolean(store) && typeof store === 'object';
  let perStore = canCache ? leaderboardCache.get(store) : null;
  const cached = perStore ? perStore.get(metric) : null;
  if (
    cached &&
    cached.expiresAt > Date.now() &&
    cached.seq === store._mutationSeq
  ) {
    return cached.ranked;
  }
  const users = await store.listUsers();
  const ranked = [];
  for (const user of users) {
    if (!user || (user.status || 'active') === 'disabled') continue;
    const attempts = await store.getUserAttempts(user.id);
    const progress = await store.getProgress(user.id);
    ranked.push(buildLeaderboardEntry(user, attempts, progress));
  }
  ranked.sort((left, right) => compareLeaderboardEntries(left, right, metric));
  ranked.forEach((entry, index) => {
    entry.rank = index + 1;
  });
  if (canCache) {
    if (!perStore) {
      perStore = new Map();
      leaderboardCache.set(store, perStore);
    }
    perStore.set(metric, {
      ranked,
      seq: store._mutationSeq,
      expiresAt: Date.now() + TRACKING_SNAPSHOT_TTL_MS,
    });
  }
  return ranked;
}

async function loadTrackingSnapshotInputs(store, days, now) {
  const canCache = Boolean(store) && typeof store === 'object';
  let perStore = canCache ? trackingSnapshotCache.get(store) : null;
  const cached = perStore ? perStore.get(days) : null;
  if (cached && cached.expiresAt > Date.now()) return cached;
  const since = trackingRangeSinceIso(days, now);
  const [snapshot, users] = await Promise.all([
    typeof store.getTrackingData === 'function'
      ? store.getTrackingData({ since })
      : Promise.resolve(null),
    typeof store.listUsers === 'function'
      ? store.listUsers()
      : Promise.resolve([]),
  ]);
  const entry = {
    expiresAt: Date.now() + TRACKING_SNAPSHOT_TTL_MS,
    attempts: Array.isArray(snapshot?.attempts) ? snapshot.attempts : [],
    events: Array.isArray(snapshot?.events) ? snapshot.events : [],
    users: Array.isArray(users) ? users : [],
  };
  if (canCache) {
    if (!perStore) {
      perStore = new Map();
      trackingSnapshotCache.set(store, perStore);
    }
    const nowMs = Date.now();
    for (const [key, value] of perStore) {
      if (value.expiresAt <= nowMs) perStore.delete(key);
    }
    while (perStore.size >= TRACKING_SNAPSHOT_MAX_DAYS) {
      const oldestKey = perStore.keys().next().value;
      perStore.delete(oldestKey);
    }
    perStore.set(days, entry);
  }
  return entry;
}

/** Renders a short, password-free description of an admin user patch. */
function describeUserPatch(patch) {
  return Object.entries(patch || {})
    .map(([key, value]) => `${key}=${value}`)
    .join('; ');
}

/** Builds one public leaderboard row from a user's cloud attempts + progress. */
function buildLeaderboardEntry(user, attempts, progress) {
  const list = Array.isArray(attempts) ? attempts : [];
  const derived = deriveProgress(list);
  const saved = progress && typeof progress === 'object' ? progress : {};
  const savedXp = Number(saved.totalXp);
  const savedStreak = Number(saved.streakDays);
  const hasSavedXp = progress !== null && progress !== undefined && Number.isFinite(savedXp) && savedXp >= 0;
  const hasSavedStreak = progress !== null && progress !== undefined && Number.isFinite(savedStreak) && savedStreak >= 0;
  const savedMastered = Array.isArray(saved.completedSentenceIds) ? saved.completedSentenceIds.length : null;
  // The cloud derives progress from attempts; saved snapshots only matter for
  // legacy users whose progress was written without an attempt log.
  const totalXp = list.length === 0 && hasSavedXp ? savedXp : derived.totalXp;
  const streakDays = list.length === 0 && hasSavedStreak ? savedStreak : derived.streakDays;
  const masteredCount =
    list.length === 0 && savedMastered !== null ? savedMastered : derived.completedSentenceIds.length;
  const scores = list
    .map((attempt) => Number(attempt.overallScore ?? attempt.accuracyScore ?? 0))
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => Math.max(0, Math.min(100, value)));
  const averageScore = scores.length
    ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
    : 0;
  const bestScore = scores.length ? Math.round(Math.max(...scores)) : 0;
  const cefrLevel = list.length ? evaluateUserProficiency(list).cefrLevel || '' : '';
  const lastAttempt = list.length ? list[list.length - 1] : null;
  return {
    id: String(user.id),
    username: String(user.username || ''),
    displayName: String(user.displayName || user.username || '学习者'),
    avatarColor: String(user.avatarColor || '#2456d8'),
    targetLevel: String(user.targetLevel || 'B1'),
    cefrLevel,
    leagueName: String(saved.leagueName || derived.leagueName || ''),
    totalXp: Math.max(0, Math.round(totalXp)),
    streakDays: Math.max(0, Math.round(streakDays)),
    masteredCount: Math.max(0, Math.round(masteredCount)),
    attemptCount: list.length,
    averageScore,
    bestScore,
    lastActiveDate: lastAttempt
      ? dayKeyOfAttempt(lastAttempt) || null
      : String(saved.lastActiveDate || '') || null,
    rank: 0,
  };
}

/** Leaderboard ordering: XP or streak first, then mastery, activity, name. */
function compareLeaderboardEntries(left, right, metric = 'xp') {
  if (metric === 'streak') {
    return (
      right.streakDays - left.streakDays ||
      right.totalXp - left.totalXp ||
      right.masteredCount - left.masteredCount ||
      right.attemptCount - left.attemptCount ||
      String(left.username).localeCompare(String(right.username))
    );
  }
  return (
    right.totalXp - left.totalXp ||
    right.masteredCount - left.masteredCount ||
    right.streakDays - left.streakDays ||
    right.attemptCount - left.attemptCount ||
    String(left.username).localeCompare(String(right.username))
  );
}

/**
 * Deterministic per-learner daily selection: the date drives the rotation step
 * and the learner key adds a personal offset, so every account gets its own
 * sentences on the same day while a learner's pack stays identical across
 * devices (and different days always rotate).
 */
function pickDailyLessons(pool, dateKey, count, userKey = '') {
  if (pool.length === 0) return [];
  const start = (hashSeed(dateKey) + hashSeed(String(userKey))) % pool.length;
  const picked = [];
  for (let i = 0; i < pool.length && picked.length < count; i++) {
    picked.push(pool[(start + i) % pool.length]);
  }
  return picked;
}

function hashSeed(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function bestScore(attempts, mode) {
  const scores = attempts
    .filter((a) => a.mode === mode)
    .map((a) => Number(a.overallScore) || 0);
  return scores.length ? Math.max(...scores) : 0;
}

function dayKeyOfAttempt(attempt) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(attempt.localDate || ''))) {
    return String(attempt.localDate);
  }
  const parsed = Date.parse(attempt.createdAt || '');
  return Number.isFinite(parsed)
    ? new Date(parsed).toISOString().slice(0, 10)
    : '';
}
