/**
 * First-run web installer state, validation and execution engine.
 *
 * The wizard lives at `/init` with five pages: database, environment
 * preparation (Python venv + Piper), administrator account, site settings and
 * the final initialization page. All secrets are written to `server/.env`
 * (mode 0600 when supported) and are never persisted in the state file or
 * returned by the API.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { CloudStore } from './store.js';
import { MysqlStore } from './mysql_store.js';
import { contentVersionSummary } from './resources/content_manifest.js';
import {
  detectEnvironment as detectPiperEnvironment,
  ensurePiperInstalled,
  ensureVenv,
  ensureVoiceModel,
  getVenvPythonPath,
  runCommand,
  verifyEdgeTts,
  verifyPiperSynthesis,
} from './init_environment.js';

const DEFAULT_SITE_NAME = 'LinguaPulse';
const DEFAULT_SITE_URL = 'https://english.docsop.com';
const DEFAULT_SITE_DESCRIPTION = '端云英语精听与口音评估平台';
const DEFAULT_VOICE = 'en-US-AriaNeural';
const DEFAULT_PIPER_VOICE = 'en_US-lessac-medium';
const MAX_JOB_LOGS_PER_STEP = 300;
const MAX_LOG_CHARS = 400;
const MAX_STATE_BYTES = 1024 * 1024;

export class InitValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InitValidationError';
    this.statusCode = 400;
  }
}

export class InitManager {
  /**
   * @param {{ serverRoot?: string, envFilePath?: string, dataDir?: string, stateFilePath?: string, processEnv?: object, platform?: NodeJS.Platform }} [options]
   */
  constructor(options = {}) {
    this.serverRoot = path.resolve(
      options.serverRoot || path.resolve(import.meta.dirname, '..'),
    );
    this.envFilePath = options.envFilePath || path.join(this.serverRoot, '.env');
    this.dataDir = options.dataDir || path.join(this.serverRoot, 'data');
    this.processEnv = options.processEnv || process.env;
    // Deployment/testing override: relocate the init state file without
    // moving the whole server root (used by isolated test servers so a test
    // save never touches the real installation's init-state.json).
    this.stateFilePath =
      options.stateFilePath ||
      this.processEnv.INIT_STATE_PATH ||
      path.join(this.dataDir, 'init-state.json');
    this.platform = options.platform || process.platform;
    this.activateStore = null;
    this.verifyEdgeTts =
      typeof options.verifyEdgeTts === 'function'
        ? options.verifyEdgeTts
        : verifyEdgeTts;
    this.job = null;
    this.preparedEnvironmentKey = null;
    this.lastPreparation = null;
    this.detectedPiperModule = '';
  }

  readState() {
    try {
      if (!fs.existsSync(this.stateFilePath)) return null;
      const stat = fs.statSync(this.stateFilePath);
      if (!stat.isFile() || stat.size > MAX_STATE_BYTES) return null;
      const parsed = JSON.parse(fs.readFileSync(this.stateFilePath, 'utf8'));
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (error) {
      console.error(
        '[init] Failed to read init state:',
        error?.message || error,
      );
      return null;
    }
  }

  writeState(state) {
    fs.mkdirSync(path.dirname(this.stateFilePath), { recursive: true });
    const tmpPath = `${this.stateFilePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.stateFilePath);
  }

  isCompleted() {
    if (String(this.processEnv.INIT_COMPLETED || '') === '1') return true;
    return this.readState()?.completed === true;
  }

  /**
   * Existing installations (created before the installer existed) have no
   * state file but already contain users. They are treated as initialized so
   * upgrading never locks out a running site.
   */
  async isLegacyInitialized(store) {
    if (this.readState()) return false;
    if (String(this.processEnv.INIT_COMPLETED || '') === '1') return true;
    if (!store) return false;
    try {
      const users = await store.listUsers();
      return Array.isArray(users) && users.length > 0;
    } catch (error) {
      console.error(
        '[init] Legacy initialization probe failed:',
        error?.message || error,
      );
      return false;
    }
  }

  markLegacyCompleted() {
    const state = {
      completed: true,
      completedAt: new Date().toISOString(),
      mode: 'legacy',
      site: this.getPublicSiteInfo(),
    };
    this.writeState(state);
    return state;
  }

  getPublicSiteInfo() {
    const state = this.readState();
    const env = this.processEnv;
    const site = state?.site || {};
    return {
      name: site.name || env.SITE_NAME || DEFAULT_SITE_NAME,
      publicUrl: site.publicUrl || env.SITE_URL || DEFAULT_SITE_URL,
      description:
        site.description || env.SITE_DESCRIPTION || DEFAULT_SITE_DESCRIPTION,
      defaultVoice:
        site.defaultVoice || env.SITE_DEFAULT_VOICE || DEFAULT_VOICE,
      readingVoice: site.readingVoice ?? env.SITE_READING_VOICE ?? '',
      dialogueVoice: site.dialogueVoice ?? env.SITE_DIALOGUE_VOICE ?? '',
      chineseVoice: site.chineseVoice ?? env.SITE_CHINESE_VOICE ?? '',
      initialized: this.isCompleted(),
    };
  }

  /**
   * Merges administrator-edited site identity fields into init-state.json so
   * branding survives restarts and stays aligned with the database settings.
   */
  updateSiteInfo(patch = {}) {
    const existing = this.readState() || {};
    const currentSite =
      existing.site && typeof existing.site === 'object' ? existing.site : {};
    const nextSite = { ...currentSite };
    for (const key of [
      'name',
      'publicUrl',
      'description',
      'defaultVoice',
      'readingVoice',
      'dialogueVoice',
      'chineseVoice',
    ]) {
      if (patch && typeof patch[key] === 'string') nextSite[key] = patch[key];
    }
    this.writeState({
      ...existing,
      site: nextSite,
      updatedAt: new Date().toISOString(),
    });
    return this.getPublicSiteInfo();
  }

  getDefaults() {
    const env = this.processEnv;
    const isWindows = this.platform === 'win32';
    // Keep Piper assets under the application's own writable data directory
    // on every platform; hardcoded /opt paths need root access and break
    // non-root deployments.
    const defaultVenv = 'data/piper/venv';
    const defaultVoices = 'data/piper/voices';
    const explicitType = String(env.DB_TYPE || '').toLowerCase();
    const storageType = explicitType === 'json' ? 'json' : 'mysql';
    const voiceModel = env.PIPER_MODEL || DEFAULT_PIPER_VOICE;
    return {
      storage: {
        type: storageType,
        mysql: {
          host: env.MYSQL_HOST || '127.0.0.1',
          port: Number(env.MYSQL_PORT) || 3306,
          user: env.MYSQL_USER || 'root',
          database: env.MYSQL_DATABASE || 'linguapulse',
          createDatabase: true,
          hasPassword: Boolean(env.MYSQL_PASSWORD),
        },
        json: {
          dbPath: env.DB_PATH || 'data/db.json',
        },
      },
      environment: {
        installPiper: true,
        pythonBin: env.PYTHON_BIN || (isWindows ? 'python' : 'python3'),
        venvDir: env.PIPER_VENV_DIR || defaultVenv,
        voicesDir: env.PIPER_DATA_DIR || defaultVoices,
        voiceModel,
        voiceMap:
          env.PIPER_VOICE_MAP || `${DEFAULT_VOICE}=${voiceModel}`,
      },
      admin: {
        username: 'admin',
        displayName: '系统管理员',
        email: '',
      },
      site: {
        name: env.SITE_NAME || DEFAULT_SITE_NAME,
        publicUrl: env.SITE_URL || DEFAULT_SITE_URL,
        description: env.SITE_DESCRIPTION || DEFAULT_SITE_DESCRIPTION,
        defaultVoice: env.SITE_DEFAULT_VOICE || DEFAULT_VOICE,
        readingVoice: env.SITE_READING_VOICE || '',
        dialogueVoice: env.SITE_DIALOGUE_VOICE || '',
        proxyApiKey: '',
      },
      paths: {
        serverRoot: this.serverRoot,
        envFile: this.envFilePath,
        stateFile: this.stateFilePath,
      },
    };
  }

  getStatus() {
    return {
      completed: this.isCompleted(),
      locked: this.isCompleted(),
      platform: this.platform,
      nodeVersion: process.version,
      site: this.getPublicSiteInfo(),
      state: this.readState(),
      job: this.getJob(),
      defaults: this.getDefaults(),
    };
  }

  getJob() {
    if (!this.job) return null;
    return {
      id: this.job.id,
      type: this.job.type,
      status: this.job.status,
      startedAt: this.job.startedAt,
      finishedAt: this.job.finishedAt,
      error: this.job.error,
      redirect: this.job.redirect,
      steps: this.job.steps.map((step) => ({
        id: step.id,
        title: step.title,
        status: step.status,
        startedAt: step.startedAt,
        finishedAt: step.finishedAt,
        error: step.error,
        logs: step.logs.slice(),
      })),
    };
  }

  normalizeEnvironment(raw) {
    const env = raw && typeof raw === 'object' ? raw : {};
    const isWindows = this.platform === 'win32';
    const installPiper = env.installPiper !== false;
    const pythonBin = cleanText(
      env.pythonBin || (isWindows ? 'python' : 'python3'),
      'Python 可执行文件',
      1,
      260,
    );
    if (/[\x00-\x1f\x7f;|&`$><]/.test(pythonBin)) {
      throw new InitValidationError('Python 可执行文件路径包含非法字符');
    }
    // Relative paths resolve against the server root and stay normalized.
    // The defaults are writable application data paths, not /opt, so a
    // non-root service account can create the environment.
    const defaultVenv = 'data/piper/venv';
    const defaultVoices = 'data/piper/voices';
    const venvInput = cleanText(
      env.venvDir || defaultVenv,
      '虚拟环境目录',
      1,
      400,
    );
    const voicesInput = cleanText(
      env.voicesDir || defaultVoices,
      '音色目录',
      1,
      400,
    );
    if (/[\x00-\x1f\x7f]/.test(venvInput) || /[\x00-\x1f\x7f]/.test(voicesInput)) {
      throw new InitValidationError('目录路径包含非法字符');
    }
    if (
      (!path.isAbsolute(venvInput) && venvInput.split(/[\\/]/).includes('..')) ||
      (!path.isAbsolute(voicesInput) && voicesInput.split(/[\\/]/).includes('..'))
    ) {
      throw new InitValidationError('相对目录路径不允许包含 ..');
    }
    const venvDir = path.isAbsolute(venvInput)
      ? path.normalize(venvInput)
      : path.resolve(this.serverRoot, venvInput);
    const voicesDir = path.isAbsolute(voicesInput)
      ? path.normalize(voicesInput)
      : path.resolve(this.serverRoot, voicesInput);

    const voiceModel = cleanText(
      env.voiceModel || DEFAULT_PIPER_VOICE,
      'Piper 音色模型',
      1,
      160,
    );
    if (!/^[A-Za-z0-9_./-]{1,160}$/.test(voiceModel)) {
      throw new InitValidationError('Piper 音色模型名称包含非法字符');
    }
    const fallbackVoiceMap = `${DEFAULT_VOICE}=${
      voiceModel.endsWith('.onnx')
        ? path.basename(voiceModel, '.onnx')
        : voiceModel
    }`;
    const voiceMap = String(env.voiceMap ?? fallbackVoiceMap).trim();
    if (voiceMap.length > 500 || !/^[A-Za-z0-9_.=, -]*$/.test(voiceMap)) {
      throw new InitValidationError('Piper 音色映射格式不正确');
    }

    return {
      installPiper,
      pythonBin,
      venvDir,
      voicesDir,
      voiceModel,
      voiceMap,
    };
  }

  normalizeStorage(raw) {
    const storage = raw && typeof raw === 'object' ? raw : {};
    const type = String(storage.type || 'mysql').toLowerCase();
    if (type === 'mysql') {
      const host = cleanText(storage.host ?? '127.0.0.1', 'MySQL 主机', 1, 255);
      if (/[\s\x00-\x1f\x7f]/.test(host)) {
        throw new InitValidationError('MySQL 主机地址不能包含空白或控制字符');
      }
      const port = Number(storage.port ?? 3306);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new InitValidationError('MySQL 端口必须是 1-65535 的整数');
      }
      const user = cleanText(storage.user ?? 'root', 'MySQL 用户名', 1, 64);
      if (/[\x00-\x1f\x7f]/.test(user)) {
        throw new InitValidationError('MySQL 用户名包含非法字符');
      }
      const password = String(storage.password ?? '');
      if (password.length > 256 || /[\r\n\0]/.test(password)) {
        throw new InitValidationError('MySQL 密码过长或包含非法字符');
      }
      const database = String(storage.database ?? 'linguapulse').trim();
      if (!/^[A-Za-z0-9_]{1,64}$/.test(database)) {
        throw new InitValidationError(
          '数据库名称仅允许字母、数字、下划线，长度 1-64',
        );
      }
      return {
        type,
        host,
        port,
        user,
        password,
        database,
        createDatabase: storage.createDatabase !== false,
      };
    }
    if (type === 'json') {
      const rawPath = cleanText(
        storage.dbPath ?? 'data/db.json',
        'JSON 数据文件路径',
        1,
        400,
      );
      if (/[\x00-\x1f\x7f]/.test(rawPath)) {
        throw new InitValidationError('JSON 数据文件路径包含非法字符');
      }
      const dbPath = path.isAbsolute(rawPath)
        ? path.normalize(rawPath)
        : path.resolve(this.serverRoot, rawPath);
      return { type, dbPath };
    }
    throw new InitValidationError('存储类型只支持 mysql 或 json');
  }

  normalizeAdmin(raw) {
    const admin = raw && typeof raw === 'object' ? raw : {};
    const username = cleanText(admin.username, '管理员用户名', 2, 64);
    if (!/^[A-Za-z0-9_.-]+$/.test(username)) {
      throw new InitValidationError(
        '管理员用户名仅允许字母、数字、点、下划线和连字符',
      );
    }
    const password = String(admin.password ?? '');
    if (password.length < 8 || password.length > 128) {
      throw new InitValidationError('管理员密码长度需为 8-128 位');
    }
    if (/[\r\n\0]/.test(password)) {
      throw new InitValidationError('管理员密码包含非法字符');
    }
    if (
      admin.confirmPassword !== undefined &&
      String(admin.confirmPassword) !== password
    ) {
      throw new InitValidationError('两次输入的管理员密码不一致');
    }
    const displayName = admin.displayName
      ? cleanText(admin.displayName, '管理员显示名称', 1, 64)
      : username;
    const email = String(admin.email ?? '').trim();
    if (
      email &&
      (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      throw new InitValidationError('管理员邮箱格式不正确');
    }
    return { username, password, displayName, email };
  }

  normalizeSite(raw) {
    const site = raw && typeof raw === 'object' ? raw : {};
    const name = cleanText(site.name ?? DEFAULT_SITE_NAME, '站点名称', 1, 64);
    const publicUrl = String(
      site.publicUrl ?? DEFAULT_SITE_URL,
    ).trim();
    if (publicUrl) {
      let parsed;
      try {
        parsed = new URL(publicUrl);
      } catch {
        throw new InitValidationError('站点公开地址不是有效的 URL');
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new InitValidationError('站点公开地址仅支持 http 或 https');
      }
    }
    const description = cleanText(
      site.description ?? DEFAULT_SITE_DESCRIPTION,
      '站点描述',
      1,
      300,
    );
    const defaultVoice = cleanText(
      site.defaultVoice ?? DEFAULT_VOICE,
      '默认朗读音色',
      1,
      64,
    );
    if (!/^[A-Za-z0-9-]{1,64}$/.test(defaultVoice)) {
      throw new InitValidationError('默认朗读音色名称包含非法字符');
    }
    const readingVoice = String(site.readingVoice ?? '').trim();
    if (
      readingVoice &&
      (readingVoice.length > 80 || !/^[A-Za-z0-9._-]+$/.test(readingVoice))
    ) {
      throw new InitValidationError(
        '单句朗读音色需为 1-80 位字母、数字或 . _ -',
      );
    }
    const dialogueVoice = String(site.dialogueVoice ?? '').trim();
    if (
      dialogueVoice &&
      (dialogueVoice.length > 80 || !/^[A-Za-z0-9._-]+$/.test(dialogueVoice))
    ) {
      throw new InitValidationError(
        '对话英语音色需为 1-80 位字母、数字或 . _ -',
      );
    }
    const proxyApiKey = String(site.proxyApiKey ?? '').trim();
    if (proxyApiKey && !/^[A-Za-z0-9._~-]{8,128}$/.test(proxyApiKey)) {
      throw new InitValidationError(
        'Edge TTS 代理密钥需为 8-128 位字母、数字或 . _ ~ -',
      );
    }
    return {
      name,
      publicUrl,
      description,
      defaultVoice,
      readingVoice,
      dialogueVoice,
      proxyApiKey,
    };
  }

  normalizeInitializeConfig(raw) {
    const body = raw && typeof raw === 'object' ? raw : {};
    return {
      storage: this.normalizeStorage(body.storage ?? body.database),
      environment: this.normalizeEnvironment(body.environment),
      admin: this.normalizeAdmin(body.admin),
      site: this.normalizeSite(body.site),
    };
  }

  async detectEnvironment(raw) {
    const config = this.normalizeEnvironment(raw);
    const [environment, edgeTts] = await Promise.all([
      detectPiperEnvironment(config),
      this.verifyEdgeTts(),
    ]);
    return { ...environment, edgeTts };
  }

  async testDatabase(raw) {
    const storage = this.normalizeStorage(raw);
    if (storage.type === 'json') {
      const dir = path.dirname(storage.dbPath);
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.accessSync(dir, fs.constants.W_OK);
      } catch (error) {
        return {
          ok: false,
          type: 'json',
          error: `JSON 存储目录不可写：${error?.message || error}`,
        };
      }
      if (fs.existsSync(storage.dbPath)) {
        try {
          const rawJson = fs.readFileSync(storage.dbPath, 'utf8');
          if (rawJson.trim()) JSON.parse(rawJson);
        } catch (error) {
          return {
            ok: false,
            type: 'json',
            error: `现有 JSON 数据文件无法解析：${error?.message || error}`,
          };
        }
      }
      return {
        ok: true,
        type: 'json',
        path: storage.dbPath,
        message: 'JSON 存储目录可写，路径可用',
      };
    }

    let connection;
    try {
      connection = await withTimeout(
        mysql.createConnection({
          host: storage.host,
          port: storage.port,
          user: storage.user,
          password: storage.password,
          connectTimeout: 6000,
        }),
        10000,
        '连接 MySQL 超时',
      );
      const [versionRows] = await connection.query('SELECT VERSION() AS version');
      const [dbRows] = await connection.query(
        'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ? LIMIT 1',
        [storage.database],
      );
      const databaseExists = dbRows.length > 0;
      const version = versionRows[0]?.version || '';
      return {
        ok: true,
        type: 'mysql',
        version,
        databaseExists,
        message: databaseExists
          ? `连接成功（MySQL ${version}），数据库 ${storage.database} 已存在`
          : `连接成功（MySQL ${version}），数据库 ${storage.database} 尚不存在${
              storage.createDatabase ? '，初始化时将自动创建' : '，请先创建或勾选自动创建'
            }`,
      };
    } catch (error) {
      return {
        ok: false,
        type: 'mysql',
        error: formatMysqlError(error),
      };
    } finally {
      if (connection) {
        await connection.end().catch((error) => {
          console.error(
            '[init] Failed to close test MySQL connection:',
            error?.message || error,
          );
        });
      }
    }
  }

  startPrepareEnvironment(raw) {
    if (this.isCompleted()) {
      return { statusCode: 403, error: '站点已完成初始化，安装向导已锁定' };
    }
    const payload = raw && typeof raw === 'object' ? raw : {};
    const environmentRaw =
      payload.environment && typeof payload.environment === 'object'
        ? payload.environment
        : payload;
    let config;
    let storage = null;
    try {
      config = this.normalizeEnvironment(environmentRaw);
      if (payload.storage !== undefined && payload.storage !== null) {
        storage = this.normalizeStorage(payload.storage);
      }
    } catch (error) {
      return {
        statusCode: error.statusCode || 400,
        error: error?.message || '环境配置无效',
      };
    }
    if (this.job && this.job.status === 'running') {
      return { statusCode: 409, error: '已有初始化任务正在执行，请稍候' };
    }

    const started = this.startJob('prepare-env', async (job) => {
      let edgeTtsResult = null;
      let piperVerify = null;

      if (!config.installPiper) {
        await this.runStep(
          job,
          'prepare-piper',
          '准备 Python 虚拟环境与 Piper',
          async (log) => {
            log('未启用 Piper 本地降级，跳过 Python 虚拟环境与 Piper 部署');
            return 'skipped';
          },
        );
      } else {
        await this.runStep(
          job,
          'check-python',
          '检查 Python 解释器',
          async (log) => {
            const result = await runCommand(config.pythonBin, ['--version'], {
              timeoutMs: 8000,
              onLine: log,
            });
            if (result.code !== 0) {
              throw new Error(
                `无法运行 Python（${config.pythonBin}）：${summarizeOutput(result)}`,
              );
            }
            log(`Python 可用：${config.pythonBin}`);
          },
        );

        await this.runStep(
          job,
          'create-venv',
          '创建 Python 虚拟环境',
          async (log) => {
            await ensureVenv(config, log);
          },
        );

        await this.runStep(
          job,
          'install-piper',
          '安装 piper-tts',
          async (log) => {
            const result = await ensurePiperInstalled(config, log);
            if (result.module) this.detectedPiperModule = result.module;
          },
        );

        await this.runStep(
          job,
          'download-voice',
          '下载 Piper 音色模型',
          async (log) => {
            await ensureVoiceModel(config, log);
          },
        );

        await this.runStep(
          job,
          'verify-piper',
          '验证 Piper 本地语音合成',
          async (log) => {
            piperVerify = await verifyPiperSynthesis(config, log);
            if (piperVerify.module) this.detectedPiperModule = piperVerify.module;
          },
        );
      }

      await this.runStep(
        job,
        'verify-edge-tts',
        '验证内置 Edge TTS',
        async (log) => {
          log('正在调用内置 Edge TTS 合成测试语音…');
          const result = await this.verifyEdgeTts();
          if (!result || !result.ok) {
            throw new Error(
              (result && result.message) || 'Edge TTS 验证失败',
            );
          }
          edgeTtsResult = result;
          log(result.message || 'Edge TTS 验证通过');
        },
      );

      await this.runStep(
        job,
        'persist-config',
        '写入 .env 与数据库配置',
        async (log) => {
          const persisted = await this.persistPreparedConfiguration(
            { config, storage, edgeTtsResult, piperVerify },
            log,
          );
          this.lastPreparation = persisted;
          this.preparedEnvironmentKey = environmentKey(config);
        },
      );
    });
    return started;
  }

  /**
   * Persists the page-2 verification results and TTS/Piper settings into
   * `.env`, `data/init-state.json` and the configured database (`site_settings`).
   */
  async persistPreparedConfiguration(
    { config, storage, edgeTtsResult, piperVerify },
    log,
  ) {
    const now = new Date().toISOString();
    const envUpdates = this.buildTtsEnvUpdates({ environment: config });
    if (storage) {
      for (const [key, value] of buildStorageEnvUpdates(storage)) {
        envUpdates.set(key, value);
      }
    }
    upsertEnvFile(this.envFilePath, envUpdates);
    for (const [key, value] of envUpdates) {
      this.processEnv[key] = value;
    }
    log(`已写入配置文件：${this.envFilePath}`);
    for (const [key, value] of envUpdates) {
      const masked = key === 'MYSQL_PASSWORD';
      log(`${key}=${masked ? (value ? '********' : '') : value}`);
    }

    const piperInfo = config.installPiper
      ? {
          enabled: true,
          pythonBin: config.pythonBin,
          venvDir: config.venvDir,
          venvPython: getVenvPythonPath(config.venvDir, this.platform),
          voicesDir: config.voicesDir,
          voiceModel: config.voiceModel,
          voiceMap: config.voiceMap,
          module:
            this.detectedPiperModule || piperVerify?.module || 'piper_tts',
          version: piperVerify?.version || '',
          verified: Boolean(piperVerify?.ok),
          verifiedAt: piperVerify?.ok ? now : null,
          bytes: piperVerify?.bytes || 0,
        }
      : { enabled: false, verified: false };

    const tts = {
      edgeTts: {
        mode: 'builtin',
        verified: Boolean(edgeTtsResult?.ok),
        voice: edgeTtsResult?.voice || '',
        latencyMs: edgeTtsResult?.latencyMs || 0,
        bytes: edgeTtsResult?.bytes || 0,
        verifiedAt: edgeTtsResult?.ok ? now : null,
      },
      piper: piperInfo,
    };

    const existingState = this.readState() || {};
    this.writeState({
      ...existingState,
      completed: false,
      mode: 'wizard',
      ...(storage ? { storage: describeStorage(storage) } : {}),
      environment: {
        piper: {
          enabled: piperInfo.enabled,
          venvDir: config.venvDir,
          voicesDir: config.voicesDir,
          voiceModel: config.voiceModel,
          voiceMap: config.voiceMap,
        },
      },
      tts,
      verifiedAt: now,
      updatedAt: now,
    });
    log(`已写入初始化状态：${this.stateFilePath}`);

    let savedToDb = false;
    if (storage) {
      log(`正在写入 ${storage.type === 'mysql' ? 'MySQL' : 'JSON'} 数据库配置…`);
      const store = await this.initializeStorage(storage, log);
      try {
        await store.saveSiteSettings({
          storage: describeStorage(storage),
          environment: {
            piper: {
              enabled: piperInfo.enabled,
              pythonBin: config.pythonBin,
              venvDir: config.venvDir,
              voicesDir: config.voicesDir,
              voiceModel: config.voiceModel,
              voiceMap: config.voiceMap,
              module: piperInfo.module || '',
              version: piperInfo.version || '',
            },
          },
          tts,
          verifiedAt: now,
        });
        savedToDb = true;
        log('已写入数据库配置（site_settings）');
      } finally {
        if (storage.type === 'mysql' && typeof store.close === 'function') {
          await store.close().catch((error) => {
            console.error(
              '[init] Failed to close preparation MySQL pool:',
              error?.message || error,
            );
          });
        }
      }
    } else {
      log('未提供数据库配置，跳过写入数据库');
    }

    return {
      environmentKey: environmentKey(config),
      tts,
      storage: storage ? describeStorage(storage) : null,
      savedToDb,
      verifiedAt: now,
    };
  }

  startInitialize(raw) {
    if (this.isCompleted()) {
      return { statusCode: 403, error: '站点已完成初始化，安装向导已锁定' };
    }
    let config;
    try {
      config = this.normalizeInitializeConfig(raw);
    } catch (error) {
      return {
        statusCode: error.statusCode || 400,
        error: error?.message || '初始化参数无效',
      };
    }
    if (this.job && this.job.status === 'running') {
      return { statusCode: 409, error: '已有初始化任务正在执行，请稍候' };
    }

    const existingState = this.readState();
    const startedAt = new Date().toISOString();
    // Mark the wizard as in progress before touching the database so a crash
    // mid-way never triggers the legacy auto-complete path on restart.
    this.writeState({
      ...(existingState || {}),
      completed: false,
      mode: 'wizard',
      startedAt: existingState?.startedAt || startedAt,
      updatedAt: startedAt,
    });

    const started = this.startJob('initialize', async (job) => {
      const envUpdates = this.buildEnvUpdates(config);
      let activeStore = null;
      let stateDraft = null;

      await this.runStep(job, 'write-env', '写入环境配置 (.env)', async (log) => {
        upsertEnvFile(this.envFilePath, envUpdates);
        for (const [key, value] of envUpdates) {
          this.processEnv[key] = value;
        }
        log(`已更新配置文件：${this.envFilePath}`);
        for (const [key, value] of envUpdates) {
          const masked =
            key === 'MYSQL_PASSWORD' || key === 'EDGE_TTS_PROXY_API_KEY';
          log(`${key}=${masked ? (value ? '********' : '') : value}`);
        }
      });

      await this.runStep(job, 'init-storage', '初始化存储与数据表', async (log) => {
        activeStore = await this.initializeStorage(config.storage, log);
      });

      try {
      await this.runStep(job, 'create-admin', '创建管理员账号', async (log) => {
        const existing = await activeStore.findUserByUsername(
          config.admin.username,
        );
        if (existing) {
          if (existing.role !== 'admin') {
            throw new Error(
              `用户名 ${config.admin.username} 已被普通用户占用，请更换管理员用户名`,
            );
          }
          log(`管理员账号 ${config.admin.username} 已存在，保留现有密码`);
        } else {
          await activeStore.createUser({
            username: config.admin.username,
            password: config.admin.password,
            displayName: config.admin.displayName,
            email: config.admin.email,
            role: 'admin',
          });
          log(`已创建管理员账号：${config.admin.username}`);
        }
      });

      await this.runStep(job, 'save-site', '保存站点设置', async (log) => {
        const now = new Date().toISOString();
        stateDraft = {
          ...(this.readState() || {}),
          completed: false,
          mode: 'wizard',
          storage: describeStorage(config.storage),
          admin: {
            username: config.admin.username,
            displayName: config.admin.displayName,
            email: config.admin.email,
          },
          site: {
            name: config.site.name,
            publicUrl: config.site.publicUrl,
            description: config.site.description,
            defaultVoice: config.site.defaultVoice,
            readingVoice: config.site.readingVoice,
            dialogueVoice: config.site.dialogueVoice,
          },
          environment: {
            piper: {
              enabled: config.environment.installPiper,
              venvDir: config.environment.venvDir,
              voicesDir: config.environment.voicesDir,
              voiceModel: config.environment.voiceModel,
              voiceMap: config.environment.voiceMap,
            },
          },
          tts: this.lastPreparation?.tts || {
            edgeTts: { mode: 'builtin', verified: false },
            piper: { enabled: config.environment.installPiper, verified: false },
          },
          updatedAt: now,
        };
        this.writeState(stateDraft);
        if (activeStore && typeof activeStore.saveSiteSettings === 'function') {
          await activeStore.saveSiteSettings({
            storage: stateDraft.storage,
            site: {
              ...stateDraft.site,
              proxyApiKeyConfigured: Boolean(config.site.proxyApiKey),
            },
            environment: stateDraft.environment,
            tts: stateDraft.tts,
            updatedAt: now,
          });
          log('已写入数据库站点配置（site_settings）');
        }
        log(`站点名称：${config.site.name}`);
        log(`站点公开地址：${config.site.publicUrl || '（未设置）'}`);
        log(`默认朗读音色：${config.site.defaultVoice}`);
      });

      await this.runStep(job, 'prepare-piper', '准备 Python 虚拟环境与 Piper', async (log) => {
        if (!config.environment.installPiper) {
          log('未启用 Piper 本地降级，跳过 Python 环境安装');
          return 'skipped';
        }
        if (this.preparedEnvironmentKey === environmentKey(config.environment)) {
          log('环境准备阶段已完成，跳过重复安装');
          return 'skipped';
        }
        await ensureVenv(config.environment, log);
        const piperResult = await ensurePiperInstalled(config.environment, log);
        if (piperResult.module) {
          this.detectedPiperModule = piperResult.module;
          if (this.processEnv.PIPER_PYTHON_MODULE !== piperResult.module) {
            upsertEnvFile(
              this.envFilePath,
              new Map([['PIPER_PYTHON_MODULE', piperResult.module]]),
            );
            this.processEnv.PIPER_PYTHON_MODULE = piperResult.module;
            log(`已更新 PIPER_PYTHON_MODULE=${piperResult.module}`);
          }
        }
        await ensureVoiceModel(config.environment, log);
        const piperVerify = await verifyPiperSynthesis(
          config.environment,
          log,
        );
        if (piperVerify.module) this.detectedPiperModule = piperVerify.module;
        this.lastPreparation = {
          ...(this.lastPreparation || {}),
          tts: {
            ...(this.lastPreparation?.tts || {
              edgeTts: { mode: 'builtin', verified: false },
            }),
            piper: {
              enabled: true,
              pythonBin: config.environment.pythonBin,
              venvDir: config.environment.venvDir,
              venvPython: getVenvPythonPath(
                config.environment.venvDir,
                this.platform,
              ),
              voicesDir: config.environment.voicesDir,
              voiceModel: config.environment.voiceModel,
              voiceMap: config.environment.voiceMap,
              module: piperVerify.module || this.detectedPiperModule || '',
              version: piperVerify.version || '',
              verified: Boolean(piperVerify.ok),
              verifiedAt: new Date().toISOString(),
              bytes: piperVerify.bytes || 0,
            },
          },
        };
        this.preparedEnvironmentKey = environmentKey(config.environment);
        if (activeStore && typeof activeStore.saveSiteSettings === 'function') {
          await activeStore.saveSiteSettings({
            tts: this.lastPreparation.tts,
            updatedAt: new Date().toISOString(),
          });
          log('已更新数据库配置中的 Piper 验证结果');
        }
      });

      await this.runStep(job, 'activate', '激活服务并完成初始化', async (log) => {
        for (const [key, value] of envUpdates) {
          this.processEnv[key] = value;
        }
        if (typeof this.activateStore === 'function') {
          await this.activateStore(activeStore, config, stateDraft);
          log('服务已切换到新存储并开始处理请求');
        }
        upsertEnvFile(this.envFilePath, new Map([['INIT_COMPLETED', '1']]));
        const completedAt = new Date().toISOString();
        const finalState = {
          ...(stateDraft || {}),
          completed: true,
          completedAt,
          updatedAt: completedAt,
        };
        // Lock only after the active store has been swapped, so the first
        // request after the lock always hits the initialized data.
        this.writeState(finalState);
        this.processEnv.INIT_COMPLETED = '1';
        log('初始化完成，安装向导已锁定');
        job.redirect = '/';
      });
      } catch (error) {
        if (activeStore && typeof activeStore.close === 'function') {
          await activeStore.close().catch(() => {});
        }
        throw error;
      }
    });
    return started;
  }

  buildTtsEnvUpdates(config) {
    const updates = new Map();
    const { environment } = config;
    updates.set('EDGE_TTS_MODE', 'builtin');
    if (environment.installPiper) {
      const modelValue = environment.voiceModel.endsWith('.onnx')
        ? path.resolve(environment.voiceModel)
        : environment.voiceModel;
      updates.set('PIPER_MODEL', modelValue);
      updates.set(
        'PIPER_BIN',
        getVenvPythonPath(environment.venvDir, this.platform),
      );
      updates.set(
        'PIPER_PYTHON_MODULE',
        this.detectedPiperModule || 'piper_tts',
      );
      updates.set('PIPER_DATA_DIR', environment.voicesDir);
      updates.set('PIPER_VOICE_MAP', environment.voiceMap);
      updates.set(
        'PIPER_MAX_CONCURRENCY',
        this.processEnv.PIPER_MAX_CONCURRENCY || '1',
      );
      updates.set(
        'PIPER_TIMEOUT_MS',
        this.processEnv.PIPER_TIMEOUT_MS || '15000',
      );
    } else {
      updates.set('PIPER_MODEL', '');
      updates.set('PIPER_BIN', '');
      updates.set('PIPER_PYTHON_MODULE', '');
      updates.set('PIPER_DATA_DIR', '');
      updates.set('PIPER_VOICE_MAP', '');
    }
    return updates;
  }

  buildEnvUpdates(config) {
    const { storage, site } = config;
    const updates = buildStorageEnvUpdates(storage);
    updates.set('SITE_NAME', site.name);
    updates.set('SITE_URL', site.publicUrl);
    updates.set('SITE_DESCRIPTION', site.description);
    updates.set('SITE_DEFAULT_VOICE', site.defaultVoice);
    updates.set('SITE_READING_VOICE', site.readingVoice || '');
    updates.set('SITE_DIALOGUE_VOICE', site.dialogueVoice || '');
    updates.set('EDGE_TTS_PROXY_API_KEY', site.proxyApiKey);
    for (const [key, value] of this.buildTtsEnvUpdates(config)) {
      updates.set(key, value);
    }
    return updates;
  }

  async initializeStorage(storage, log) {
    if (storage.type === 'mysql') {
      if (storage.createDatabase) {
        let adminConnection;
        try {
          adminConnection = await withTimeout(
            mysql.createConnection({
              host: storage.host,
              port: storage.port,
              user: storage.user,
              password: storage.password,
              connectTimeout: 6000,
            }),
            10000,
            '连接 MySQL 超时',
          );
          const escapedDb = adminConnection.escapeId(storage.database);
          await adminConnection.query(
            `CREATE DATABASE IF NOT EXISTS ${escapedDb} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
          );
          log(`数据库 ${storage.database} 已就绪（不存在时已自动创建）`);
        } catch (error) {
          throw new Error(`创建/检查 MySQL 数据库失败：${formatMysqlError(error)}`);
        } finally {
          if (adminConnection) {
            await adminConnection.end().catch((error) => {
              console.error(
                '[init] Failed to close admin MySQL connection:',
                error?.message || error,
              );
            });
          }
        }
      }

      const store = new MysqlStore({
        host: storage.host,
        port: storage.port,
        user: storage.user,
        password: storage.password,
        database: storage.database,
      });
      try {
        await store.init();
        log(`已连接 MySQL ${storage.host}:${storage.port}/${storage.database}`);
        log('数据表结构检查完成');
        const seed = store.contentSeedInfo;
        if (seed?.seeded) {
          log(
            `已导入内置绘本 ${seed.stories} 册 / ${seed.sentences} 句` +
            `（内容库 v${seed.contentVersion || seed.bundledContentVersion}）`,
          );
        } else if (seed && seed.stories > 0) {
          log(
            `内置绘本已存在（${seed.stories} 册 / ${seed.sentences} 句，` +
            `内容库 v${seed.contentVersion || '未知'}），保留数据库现有内容`,
          );
        }
        log(contentVersionSummary());
        await store.listUsers();
        return store;
      } catch (error) {
        await store.close().catch((closeError) => {
          console.error(
            '[init] Failed to close MySQL pool:',
            closeError?.message || closeError,
          );
        });
        throw new Error(
          `初始化 MySQL 数据表失败：${formatMysqlError(error)}`,
        );
      }
    }

    fs.mkdirSync(path.dirname(storage.dbPath), { recursive: true });
    const store = new CloudStore(storage.dbPath);
    log(`JSON 存储已就绪：${storage.dbPath}`);
    log(contentVersionSummary());
    return store;
  }

  startJob(type, runner) {
    const job = {
      id: crypto.randomUUID(),
      type,
      status: 'running',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      error: null,
      redirect: null,
      steps: [],
    };
    this.job = job;
    console.log(`[init] Job ${type} started: ${job.id}`);
    Promise.resolve()
      .then(() => runner(job))
      .then(() => {
        if (job.status === 'running') job.status = 'succeeded';
        job.finishedAt = new Date().toISOString();
        console.log(`[init] Job ${type} succeeded: ${job.id}`);
      })
      .catch((error) => {
        console.error(
          `[init] Job ${type} failed:`,
          error?.message || error,
        );
        job.status = 'failed';
        job.error = error?.message || String(error);
        job.finishedAt = new Date().toISOString();
      });
    return { jobId: job.id };
  }

  async runStep(job, id, title, fn) {
    const step = {
      id,
      title,
      status: 'running',
      logs: [],
      startedAt: new Date().toISOString(),
      finishedAt: null,
      error: null,
    };
    job.steps.push(step);
    console.log(`[init] Step started: ${job.type}/${id} - ${title}`);
    const log = (line) => {
      const text = String(line ?? '').trim();
      if (!text) return;
      step.logs.push(text.slice(0, MAX_LOG_CHARS));
      if (step.logs.length > MAX_JOB_LOGS_PER_STEP) step.logs.shift();
    };
    try {
      const result = await fn(log, step);
      step.status = result === 'skipped' ? 'skipped' : 'done';
      step.finishedAt = new Date().toISOString();
      console.log(`[init] Step ${step.status}: ${job.type}/${id}`);
      return result;
    } catch (error) {
      step.status = 'failed';
      step.error = error?.message || String(error);
      step.finishedAt = new Date().toISOString();
      log(`错误：${step.error}`);
      console.error(`[init] Step failed: ${job.type}/${id}: ${step.error}`);
      throw error;
    }
  }
}

function cleanText(value, label, minLength, maxLength) {
  const text = String(value ?? '').trim();
  if (text.length < minLength || text.length > maxLength) {
    throw new InitValidationError(
      `${label}长度需为 ${minLength}-${maxLength} 个字符`,
    );
  }
  if (/[\x00-\x1f\x7f]/.test(text)) {
    throw new InitValidationError(`${label}包含非法控制字符`);
  }
  return text;
}

function describeStorage(storage) {
  if (storage.type === 'mysql') {
    return {
      type: 'mysql',
      host: storage.host,
      port: storage.port,
      user: storage.user,
      database: storage.database,
    };
  }
  return { type: 'json', dbPath: storage.dbPath };
}

function buildStorageEnvUpdates(storage) {
  const updates = new Map();
  updates.set('DB_TYPE', storage.type);
  if (storage.type === 'mysql') {
    updates.set('MYSQL_HOST', storage.host);
    updates.set('MYSQL_PORT', String(storage.port));
    updates.set('MYSQL_USER', storage.user);
    updates.set('MYSQL_PASSWORD', storage.password);
    updates.set('MYSQL_DATABASE', storage.database);
    updates.set('MYSQL_URL', '');
  } else {
    updates.set('DB_PATH', storage.dbPath);
    updates.set('MYSQL_URL', '');
    updates.set('MYSQL_HOST', '');
    updates.set('MYSQL_PORT', '');
    updates.set('MYSQL_USER', '');
    updates.set('MYSQL_PASSWORD', '');
    updates.set('MYSQL_DATABASE', '');
  }
  return updates;
}

function environmentKey(config) {
  return JSON.stringify([
    config.pythonBin,
    config.venvDir,
    config.voicesDir,
    config.voiceModel,
    config.voiceMap,
  ]);
}

function formatMysqlError(error) {
  const code = error?.code || '';
  if (code === 'ECONNREFUSED') return '无法连接 MySQL（连接被拒绝，请确认服务已启动和端口正确）';
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return '无法解析 MySQL 主机名';
  if (code === 'ETIMEDOUT' || code === 'PROTOCOL_SEQUENCE_TIMEOUT') return '连接 MySQL 超时';
  if (code === 'ER_ACCESS_DENIED_ERROR') return 'MySQL 用户名或密码错误，或该账号无权从当前主机登录';
  if (code === 'ER_DBACCESS_DENIED_ERROR') return 'MySQL 账号没有访问该数据库的权限';
  if (code === 'ER_BAD_DB_ERROR') return '数据库不存在，且当前账号无权创建';
  if (code === 'ER_SPECIFIC_ACCESS_DENIED_ERROR') return 'MySQL 账号权限不足（需要 CREATE DATABASE 等权限）';
  return `${error?.message || error}${code ? ` [${code}]` : ''}`;
}

function summarizeOutput(result) {
  if (result.timedOut) return '命令执行超时';
  if (result.error) return result.error.message;
  const text = `${result.stderr || ''}\n${result.stdout || ''}`.trim();
  if (!text) return `退出码 ${result.code}`;
  return text.split(/\r?\n/).slice(-4).join(' | ').slice(0, 400);
}

function withTimeout(promise, timeoutMs, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function formatEnvValue(value) {
  const text = String(value ?? '');
  if (text === '') return '';
  if (/^[A-Za-z0-9_./:@%+=,\-]+$/.test(text)) return text;
  const escaped = text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ');
  return `"${escaped}"`;
}

function upsertEnvFile(filePath, updates) {
  const exists = fs.existsSync(filePath);
  const original = exists ? fs.readFileSync(filePath, 'utf8') : '';
  const lines = original ? original.split(/\r?\n/) : [];
  const written = new Set();
  const output = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      output.push(line);
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      output.push(line);
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    if (updates.has(key)) {
      output.push(`${key}=${formatEnvValue(updates.get(key))}`);
      written.add(key);
    } else {
      output.push(line);
    }
  }

  const missing = [];
  for (const [key, value] of updates) {
    if (!written.has(key)) {
      missing.push(`${key}=${formatEnvValue(value)}`);
    }
  }
  if (missing.length > 0) {
    if (output.length > 0 && output[output.length - 1] !== '') output.push('');
    if (!exists) output.push('# LinguaPulse configuration generated by /init');
    output.push(...missing);
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, `${output.join('\n').replace(/\n+$/, '')}\n`, 'utf8');
  try {
    if (process.platform !== 'win32') fs.chmodSync(tmpPath, 0o600);
  } catch (error) {
    console.error('[init] Failed to chmod .env:', error?.message || error);
  }
  fs.renameSync(tmpPath, filePath);
}
