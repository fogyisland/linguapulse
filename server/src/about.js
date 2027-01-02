/**
 * "关于项目" workspace: project/author metadata and the donation settings.
 *
 * The project description is static (it describes how the system is built and
 * who maintains it), while the donation block is administrator configurable and
 * persisted inside `siteSettings.donation` (JSON and MySQL share the same
 * `getSiteSettings` / `saveSiteSettings` contract).
 *
 * The WeChat QR code is an image file stored under `server/assets/donation/`
 * (override with `DONATION_DIR`) and served by the public `/assets/` route, so
 * it never exposes a filesystem path to the browser. Uploads are validated by
 * magic bytes (PNG / JPEG / WebP) and capped at MAX_DONATION_QR_BYTES.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { normalizeDonationGoalCents, normalizeDonationGoalNote } from './donations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const MAX_DONATION_QR_BYTES = 10 * 1024 * 1024;

/**
 * Target size the admin console compresses to before uploading.
 *
 * The upload endpoint accepts up to [MAX_DONATION_QR_BYTES]; the browser
 * downscales the picked image to at most this size so the published QR code
 * stays light while still being crisp on high-DPI screens.
 */
export const DONATION_QR_TARGET_BYTES = 1024 * 1024;

/** QR image formats accepted for the donation code. */
const QR_FORMATS = Object.freeze([
  { ext: 'png', contentType: 'image/png', test: (buf) => buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'jpg', contentType: 'image/jpeg', test: (buf) => buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff },
  { ext: 'webp', contentType: 'image/webp', test: (buf) => buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP' },
]);

const QR_URL_RE = /^\/assets\/donation\/[A-Za-z0-9._-]+\.(?:png|jpg|jpeg|webp)$/;

/** Project metadata shown on the about page. */
export const ABOUT_PROJECT = Object.freeze({
  name: 'LinguaPulse',
  tagline: '端云一体的英语精听与口音评估平台',
  summary: '输入（精听听写）→ 输出（音素级口音评测）闭环，以 14 天时间衰减 + 难度校准 + 样本置信度门控的算法给出严谨 CEFR 能力档案。',
  repository: 'https://github.com/fogyisland/linguapulse',
  siteUrl: 'https://english.docsop.com',
  version: '1.0.0',
  principles: Object.freeze([
    { title: '云端是唯一权威', detail: '课程库、训练记录、进度与 CEFR 评估全部由云端持有并派生；客户端只做缓存与乐观反馈，上报后由云端返回权威值覆盖本地。' },
    { title: '零成本优先', detail: '免费用户全程本地评分；云端 Azure 评测仅对付费层级在配置完整时启用，失败自动回退本地评分并标记回退原因。' },
    { title: '离线可用', detail: '端侧 sherpa-onnx Moonshine 识别、云端 Edge-TTS / Piper 合成、离线 ASR 模型与词表数据都随包发布，断网也能继续学习。' },
    { title: '质量门禁', detail: '每次改动都要通过 flutter analyze / flutter test、Node 单元与集成套件、MySQL 套件与门户页面冒烟检查，脚本内置在部署打包流程里。' },
  ]),
  architecture: Object.freeze([
    { title: 'Flutter 多端客户端', detail: 'lib/ 下按 core / features / 主题组件分层，三套入口：main_android_mobile.dart（Material 3 底部导航）、main_desktop_tablet.dart（PC + 平板）、main_ios_mobile.dart（Cupertino）。' },
    { title: 'Node 云端服务', detail: 'server/src/ 原生 Node ESM 实现，Express 风格路由；JSON 与 MySQL 双存储引擎共用 getSiteSettings / saveSiteSettings 等契约，schema_migrations.js 负责 v1→v8 幂等迁移。' },
    { title: 'Web 门户', detail: 'server/src/web_ui/ 下的原生 HTML/CSS/JS 拼装成单页应用，12 个独立工作区路由；样式与脚本外置为内容哈希静态资源，支持 br/gzip 与 ETag/304。' },
    { title: '内容与数据', detail: 'server/data/wordlists 提供初中 / 高中 / 四级 / 六级 / GRE / 托福六册词表（BSD-3-Clause 词源），server/seeds/<version>/ 是可版本化的内容种子包，server/assets/ 存放绘本插图与离线 ASR 模型。' },
  ]),
  dataFlow: Object.freeze([
    { direction: '上行（客户端 → 云端）', detail: '听写 / 评测记录（含本地日历日）、不可派生的计数型进度、自建句子与端云配置，900ms 防抖自动上传。' },
    { direction: '下行（云端 → 客户端）', detail: 'GET /api/users/me/state 返回 { level, progress, attempts, lessons, syncedAt }，客户端据此覆盖本地镜像与云端 CEFR。' },
    { direction: '权威结算', detail: '云端重放完整尝试日志派生 XP、连击、每日任务、复习队列与最佳成绩；客户端上报的 totalXp / streakDays 不被信任。' },
  ]),
  modules: Object.freeze([
    { path: 'lib/core/', detail: '模型、进度规则、云端同步与配置仓储、Edge 语音引擎、主题与通用组件' },
    { path: 'lib/features/', detail: '首页、精听听写、口音评测、设置四个业务特性' },
    { path: 'server/src/progress_engine.js', detail: '由尝试日志反推权威进度' },
    { path: 'server/src/evaluator.js', detail: 'CEFR 严谨评估（时间衰减 + 难度校准 + 置信度门控）' },
    { path: 'server/src/speaking_scorer.js', detail: '音素级发音评分与逐词拆解' },
    { path: 'server/src/speech_assessment.js', detail: '分层口语评测：本地评分 / Azure 短音频 REST + 本地回退' },
    { path: 'server/src/word_lists.js', detail: '考纲与考试词表读取、检索与学段合并' },
    { path: 'server/src/client_releases.js', detail: '客户端安装包上传、校验与下载' },
    { path: 'server/src/web_page.js', detail: '门户 HTML 拼装与内容哈希静态资源' },
    { path: 'scripts/copy-to-up.py', detail: '质量门禁 + 部署包生成（Up/server 与 Up/server.rar）' },
  ]),
  stack: Object.freeze([
    'Flutter 3.50 / Dart 3.14（material_ui / cupertino_ui）',
    'Node.js >= 22（原生 ESM，无 Web 框架）',
    'MySQL 5.7+ / JSON 双存储引擎',
    'sherpa-onnx 2.0.4（端侧 Moonshine ASR）',
    'just_audio 0.10.6（客户端播放）',
    'Edge-TTS 7.4.3 + Piper 1.9.2（服务端合成）',
    'Azure Speech 短音频 REST（可选的付费层级评测）',
  ]),
  quality: Object.freeze([
    { gate: 'flutter analyze lib test --no-pub', detail: '静态检查 0 issue' },
    { gate: 'flutter test --no-pub', detail: '单元测试与 390×844 真机尺寸 UI 冒烟' },
    { gate: 'npm test（server）', detail: 'Node 单元 + 端到端集成套件' },
    { gate: 'npm run test:mysql', detail: 'MySQL 建表、导入、在线校对与迁移幂等' },
    { gate: 'test/smoke_webpage.mjs · test/check_nav_and_forms.mjs', detail: '门户路由、导航与表单结构冒烟' },
  ]),
  thirdParty: Object.freeze([
    { name: 'KyleBing/english-vocabulary', detail: '初中 / 高中词表词源，BSD-3-Clause' },
    { name: 'sherpa-onnx（csukuangfj/sherpa-onnx-moonshine-tiny-en-int8）', detail: '端侧离线 ASR 模型，MIT' },
    { name: 'skywind3000/ECDICT', detail: '英汉词典数据参考，MIT' },
    { name: 'RVC-Boss/edge-tts · OHF-Voice/piper1-gpl', detail: '语音合成上游，MIT / GPL-3.0' },
  ]),
});

/** Author and contact metadata shown on the about page. */
export const ABOUT_AUTHOR = Object.freeze({
  name: 'fogyisland',
  displayName: 'LinguaPulse 项目作者',
  organization: 'Docosop',
  email: '10853913@qq.com',
  links: Object.freeze([
    { label: 'GitHub 仓库', url: 'https://github.com/fogyisland/linguapulse' },
    { label: '项目站点', url: 'https://english.docsop.com' },
  ]),
});

/**
 * Other software by the same author.
 *
 * The list is stored in `siteSettings.about.projects` so the administrator can
 * edit it from the console; these entries are the defaults used until then.
 */
export const ABOUT_AUTHOR_DEFAULT_PROJECTS = Object.freeze([
  {
    title: '如果你觉得这个很好，帮助我们 Star 下',
    url: 'https://github.com/fogyisland/linguapulse',
    summary: '欢迎前往 GitHub 为 LinguaPulse 点亮 Star，你的支持是我们持续维护与完善开源英语学习平台的最大动力。',
  },
]);

const PROJECT_LINE_RE = /^(.+?)\s*\|\s*(https?:\/\/\S+)\s*\|\s*(.*)$/;
const MAX_PROJECTS = 8;

/**
 * Parses the administrator textarea into structured project entries.
 *
 * Every line uses the format `名称 | https://链接 | 一句话说明`; blank lines
 * and malformed lines are ignored so a half-finished edit never breaks the
 * public page.
 *
 * @param {unknown} raw
 * @returns {{ ok: boolean, error?: string, projects?: object[] }}
 */
export function normalizeAboutProjects(raw) {
  const text = typeof raw === 'string'
    ? raw
    : (Array.isArray(raw) ? raw.map((item) => String(item || '')).join('\n') : '');
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > MAX_PROJECTS) {
    return { ok: false, error: `其他作品最多 ${MAX_PROJECTS} 条` };
  }
  const projects = [];
  for (const line of lines) {
    const match = PROJECT_LINE_RE.exec(line);
    if (!match) {
      return { ok: false, error: `格式应为「名称 | https://链接 | 说明」：${line.slice(0, 40)}` };
    }
    const title = match[1].trim();
    const url = match[2].trim();
    const summary = match[3].trim();
    if (!title || title.length > 80) return { ok: false, error: '作品名称需为 1–80 个字符' };
    if (url.length > 200) return { ok: false, error: '作品链接最多 200 个字符' };
    if (summary.length > 200) return { ok: false, error: '作品说明最多 200 个字符' };
    projects.push({ title, url, summary });
  }
  return { ok: true, projects };
}

/** Renders the project entries back into the textarea format. */
export function formatAboutProjects(projects) {
  return (Array.isArray(projects) ? projects : [])
    .map((item) => `${item.title} | ${item.url} | ${item.summary || ''}`)
    .join('\n');
}

/**
 * Reads the persisted about-page settings (other projects by the author).
 *
 * @param {object} siteSettings Raw `siteSettings` document.
 */
export function readAboutSettings(siteSettings) {
  const raw = siteSettings && siteSettings.about && Array.isArray(siteSettings.about.projects)
    ? siteSettings.about.projects
    : null;
  if (!raw) {
    return { projects: ABOUT_AUTHOR_DEFAULT_PROJECTS.map((item) => ({ ...item })) };
  }
  const projects = raw
    .map((item) => ({
      title: String(item && item.title ? item.title : '').trim(),
      url: String(item && item.url ? item.url : '').trim(),
      summary: String(item && item.summary ? item.summary : '').trim(),
    }))
    .filter((item) => item.title && /^https?:\/\//i.test(item.url));
  return { projects };
}

/** Resolves the directory that stores the donation QR code image. */
export function donationDir(env = process.env) {
  const override = String(env?.DONATION_DIR || '').trim();
  if (override) return path.resolve(override);
  return path.resolve(__dirname, '../assets/donation');
}

/** Default donation settings used when nothing was configured yet. */
export function defaultDonationSettings() {
  return {
    enabled: true,
    wechatId: '',
    note: '扫码支持小额捐助，用于服务器、离线语音模型与带宽成本；金额随意。',
    qrUrl: '',
    qrUpdatedAt: '',
    goalCents: 0,
    goalNote: '服务器与维护费用',
    updatedAt: '',
  };
}

/**
 * Reads the persisted donation settings and merges them with the defaults.
 *
 * @param {object} siteSettings Raw `siteSettings` document.
 */
export function readDonationSettings(siteSettings) {
  const base = defaultDonationSettings();
  const raw = siteSettings && typeof siteSettings.donation === 'object' && siteSettings.donation
    ? siteSettings.donation
    : {};
  const goalCents = Math.trunc(Number(raw.goalCents));
  return {
    enabled: raw.enabled === undefined ? base.enabled : Boolean(raw.enabled),
    wechatId: typeof raw.wechatId === 'string' ? raw.wechatId.slice(0, 60) : base.wechatId,
    note: typeof raw.note === 'string' ? raw.note.slice(0, 300) : base.note,
    qrUrl: QR_URL_RE.test(String(raw.qrUrl || '')) ? String(raw.qrUrl) : '',
    qrUpdatedAt: typeof raw.qrUpdatedAt === 'string' ? raw.qrUpdatedAt : '',
    goalCents: Number.isFinite(goalCents) && goalCents > 0
      ? Math.min(goalCents, 100_000_000)
      : 0,
    goalNote: typeof raw.goalNote === 'string' && raw.goalNote.trim()
      ? raw.goalNote.trim().slice(0, 60)
      : base.goalNote,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

/**
 * Validates an administrator donation patch.
 *
 * @param {unknown} patch
 * @returns {{ ok: boolean, error?: string, donation?: object }}
 */
export function normalizeDonationPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: '请求内容格式无效' };
  }
  const out = {};
  if (patch.enabled !== undefined) {
    out.enabled = Boolean(patch.enabled);
  }
  if (patch.wechatId !== undefined) {
    const wechatId = String(patch.wechatId ?? '').trim();
    if (wechatId.length > 60) return { ok: false, error: '微信号最多 60 个字符' };
    out.wechatId = wechatId;
  }
  if (patch.note !== undefined) {
    const note = String(patch.note ?? '').trim();
    if (note.length > 300) return { ok: false, error: '捐助说明最多 300 个字符' };
    out.note = note;
  }
  if (patch.qrUrl !== undefined) {
    const qrUrl = String(patch.qrUrl ?? '').trim();
    if (qrUrl && !QR_URL_RE.test(qrUrl)) {
      return { ok: false, error: '收款码地址必须是 /assets/donation/ 下的图片路径' };
    }
    out.qrUrl = qrUrl;
  }
  if (patch.goalCents !== undefined) {
    const goalResult = normalizeDonationGoalCents(patch.goalCents);
    if (!goalResult.ok) return goalResult;
    out.goalCents = goalResult.goalCents;
  }
  if (patch.goalNote !== undefined) {
    const goalNoteResult = normalizeDonationGoalNote(patch.goalNote);
    if (!goalNoteResult.ok) return goalNoteResult;
    out.goalNote = goalNoteResult.goalNote;
  }
  return { ok: true, donation: out };
}

/** Detects the image format of an uploaded QR code buffer. */
function detectQrFormat(buffer) {
  return QR_FORMATS.find((format) => format.test(buffer)) || null;
}

/**
 * Stores an uploaded donation QR code image.
 *
 * The file is written to a temporary name first and atomically renamed, and
 * stale images with a different extension are removed so the public URL stays
 * stable.
 *
 * @param {Buffer} buffer Raw image bytes.
 * @param {object} [env]
 * @returns {{ ok: boolean, error?: string, fileName?: string, url?: string, bytes?: number, contentType?: string }}
 */
export function saveDonationQr(buffer, env = process.env) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, error: '收款码文件为空' };
  }
  if (buffer.length > MAX_DONATION_QR_BYTES) {
    return {
      ok: false,
      error: `收款码图片不能超过 ${Math.floor(MAX_DONATION_QR_BYTES / (1024 * 1024))} MB`,
    };
  }
  const format = detectQrFormat(buffer);
  if (!format) {
    return { ok: false, error: '仅支持 PNG / JPEG / WebP 格式的收款码图片' };
  }
  const dir = donationDir(env);
  fs.mkdirSync(dir, { recursive: true });
  const fileName = `wechat-qr.${format.ext}`;
  const target = path.join(dir, fileName);
  const temp = path.join(dir, `.wechat-qr.${process.pid}.${Date.now()}.tmp`);
  try {
    fs.writeFileSync(temp, buffer);
    fs.renameSync(temp, target);
  } catch (err) {
    try { fs.rmSync(temp, { force: true }); } catch { /* the temp file may already be gone */ }
    console.error('[donation] Failed to store QR code:', err?.message || err);
    return { ok: false, error: '收款码保存失败，请稍后重试' };
  }
  for (const other of QR_FORMATS) {
    if (other.ext === format.ext) continue;
    const stale = path.join(dir, `wechat-qr.${other.ext}`);
    try {
      if (fs.existsSync(stale)) fs.rmSync(stale, { force: true });
    } catch (err) {
      console.warn('[donation] Failed to remove stale QR file:', err?.message || err);
    }
  }
  return {
    ok: true,
    fileName,
    url: `/assets/donation/${fileName}`,
    bytes: buffer.length,
    contentType: format.contentType,
  };
}

/**
 * Removes the stored donation QR code image.
 *
 * @param {object} [env]
 * @returns {{ ok: boolean, removed: boolean }}
 */
export function deleteDonationQr(env = process.env) {
  const dir = donationDir(env);
  let removed = false;
  for (const format of QR_FORMATS) {
    const target = path.join(dir, `wechat-qr.${format.ext}`);
    try {
      if (fs.existsSync(target)) {
        fs.rmSync(target, { force: true });
        removed = true;
      }
    } catch (err) {
      console.warn('[donation] Failed to remove QR file:', err?.message || err);
    }
  }
  return { ok: true, removed };
}

/**
 * Reports whether the configured QR code file is still present on disk.
 *
 * When no URL was stored yet, the default file names are probed so a QR code
 * that was placed into the donation directory by hand still shows up.
 *
 * @param {object} donation Merged donation settings.
 * @param {object} [env]
 */
export function donationQrStatus(donation, env = process.env) {
  const url = String(donation?.qrUrl || '');
  const dir = donationDir(env);
  if (!url) {
    for (const format of QR_FORMATS) {
      const candidate = path.join(dir, `wechat-qr.${format.ext}`);
      try {
        const stat = fs.statSync(candidate);
        if (stat.isFile()) {
          return { available: true, url: `/assets/donation/wechat-qr.${format.ext}`, bytes: stat.size };
        }
      } catch {
        /* the file does not exist: try the next format */
      }
    }
    return { available: false, url: '', bytes: 0 };
  }
  const fileName = url.replace('/assets/donation/', '');
  if (!/^[A-Za-z0-9._-]+$/.test(fileName)) return { available: false, url: '', bytes: 0 };
  const target = path.join(dir, fileName);
  try {
    const stat = fs.statSync(target);
    if (!stat.isFile()) return { available: false, url: '', bytes: 0 };
    return { available: true, url, bytes: stat.size };
  } catch {
    return { available: false, url: '', bytes: 0 };
  }
}

/** Public view of the donation block (what the about page renders). */
export function donationView(donation, env = process.env) {
  const merged = readDonationSettings({ donation });
  const qr = donationQrStatus(merged, env);
  return {
    enabled: merged.enabled && qr.available,
    configured: merged.enabled,
    wechatId: merged.wechatId,
    note: merged.note,
    qrUrl: qr.available ? qr.url : '',
    qrUpdatedAt: merged.qrUpdatedAt,
    goalCents: merged.goalCents,
    goalNote: merged.goalNote,
  };
}

/** Public view of the whole about payload. */
export function aboutView(siteSettings, env = process.env) {
  const settings = readAboutSettings(siteSettings || {});
  return {
    project: ABOUT_PROJECT,
    author: { ...ABOUT_AUTHOR, projects: settings.projects },
    donation: donationView(readDonationSettings(siteSettings || {}), env),
    generatedAt: new Date().toISOString(),
  };
}
