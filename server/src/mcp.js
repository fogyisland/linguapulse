/**
 * Minimal streamable-HTTP MCP (Model Context Protocol) endpoint mounted at
 * `/mcp`. It exposes read-only learning tools to authenticated AI clients
 * using the same Bearer session token as the portal (`Authorization: Bearer …`).
 *
 * The implementation intentionally speaks plain JSON-RPC 2.0 over HTTP POST
 * (single JSON responses, no SSE stream), which is enough for desktop AI
 * clients that support streamable HTTP MCP servers.
 */

import { evaluateUserProficiency } from './evaluator.js';
import { buildUserRecords, normalizeTrackingDays } from './tracking_helpers.js';
import { queryVocabulary } from './resources/vocabulary.js';

export const MCP_SERVER_INFO = Object.freeze({
  name: 'linguapulse-mcp',
  title: 'LinguaPulse 学习助手',
  version: '1.0.0',
});

const MCP_INSTRUCTIONS =
  'LinguaPulse 学习数据 MCP：在 Authorization 头中携带门户登录令牌 ' +
  '(Bearer <token>) 后，可读取当前用户的 CEFR 能力、学习档案、每日趋势、复习建议、' +
  '能力维度分析（技能得分、近 7 天对比、薄弱音素、成就徽章）、绘本与词汇资源。' +
  '所有工具均为只读，且只能访问令牌对应账号的个人数据。';

export const MCP_TOOLS = Object.freeze([
  {
    name: 'get_learning_overview',
    title: '学习总览',
    description:
      '获取当前用户的 CEFR 等级、进度摘要与学习档案关键指标（训练次数、平均分、连续打卡、已掌握内容数、绘本与词汇练习次数等）。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_learning_records',
    title: '学习档案',
    description:
      '获取完整学习档案：按内容聚合的训练记录、模式/难度分布、近 N 天趋势、绘本阅读与词汇练习记录、学习建议和时间线。',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'integer', minimum: 1, maximum: 180, description: '趋势统计天数，默认 30' },
        mode: { type: 'string', enum: ['', 'dictation', 'pronunciation'], description: '按训练模式筛选内容' },
        status: { type: 'string', enum: ['', 'mastered', 'review', 'learning'], description: '按掌握状态筛选内容' },
        q: { type: 'string', description: '按句子文本或 ID 搜索内容档案' },
        page: { type: 'integer', minimum: 1, description: '内容档案页码，默认 1' },
        pageSize: { type: 'integer', minimum: 1, maximum: 20, description: '每页条数，默认 10' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_daily_trend',
    title: '每日学习趋势',
    description: '获取当前用户最近 N 天每日训练量、平均分、绘本阅读与词汇练习趋势。',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'integer', minimum: 1, maximum: 180, description: '天数，默认 30' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_review_plan',
    title: '复习计划与建议',
    description: '获取基于薄弱句子、薄弱音素、超期未复习内容、目标等级差距生成的个人建议与待复习列表。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_skill_analysis',
    title: '能力维度分析',
    description: '获取准确度/流利度/完整度/韵律语调维度评分、近 7 天对比、薄弱音素与成就徽章进度。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'search_stories',
    title: '搜索绘本',
    description: '在分级英文绘本馆中按等级、主题或关键词搜索绘本。',
    inputSchema: {
      type: 'object',
      properties: {
        level: { type: 'string', description: 'CEFR 等级，如 A2/B1/B2/C1' },
        topic: { type: 'string', description: '主题关键词' },
        q: { type: 'string', description: '标题/摘要关键词' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: '返回数量，默认 8' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_story_detail',
    title: '绘本详情',
    description: '按绘本 ID 获取绘本信息与全部句子（含翻译、图片与理解自测题）。',
    inputSchema: {
      type: 'object',
      properties: {
        storyId: { type: 'string', description: '绘本 ID' },
      },
      required: ['storyId'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'search_vocabulary',
    title: '搜索分级词汇',
    description: '在 CEFR 分级词汇库中按等级、词库或关键词搜索词条（含音标、释义与例句）。',
    inputSchema: {
      type: 'object',
      properties: {
        level: { type: 'string', description: 'CEFR 等级（A2/B1/B2/C1）' },
        track: { type: 'string', description: '词库类型（daily/business/campus 等）' },
        q: { type: 'string', description: '英文单词、中文释义或例句关键词' },
        limit: { type: 'integer', minimum: 1, maximum: 30, description: '返回数量，默认 10' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
]);

function jsonError(id, code, message) {
  return {
    jsonrpc: '2.0',
    id: id === undefined ? null : id,
    error: { code, message },
  };
}

function toolSuccess(data) {
  const result =
    data && typeof data === 'object' && data.structuredContent !== undefined ? data : { structuredContent: data };
  const text = JSON.stringify(result.structuredContent ?? result, null, 2);
  return {
    content: [{ type: 'text', text }],
    structuredContent: result.structuredContent ?? result,
    isError: false,
  };
}

function toolFailure(message) {
  return { content: [{ type: 'text', text: message }], isError: true };
}

function positiveInt(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

async function loadUserArchive(store, authUser, options = {}) {
  const snapshot =
    typeof store.getTrackingData === 'function'
      ? await store.getTrackingData({ userId: authUser.id })
      : {
          attempts: await store.getUserAttempts(authUser.id),
          events:
            typeof store.getLearningEvents === 'function'
              ? await store.getLearningEvents(authUser.id)
              : [],
        };
  const attempts = snapshot.attempts || [];
  const events = snapshot.events || [];
  const level = evaluateUserProficiency(attempts);
  return {
    attempts,
    events,
    level,
    records: buildUserRecords({
      attempts,
      events,
      user: store.publicUser(authUser),
      level,
      now: new Date(),
      ...options,
    }),
  };
}

async function executeTool(name, args, { store, authUser }) {
  if (!MCP_TOOLS.some((tool) => tool.name === name)) {
    return { error: { code: -32602, message: `未知工具：${name}` } };
  }
  if (!authUser) {
    return {
      error: {
        code: -32001,
        message: '需要登录令牌：请在请求头携带 Authorization: Bearer <门户登录令牌>',
      },
    };
  }
  try {
    if (name === 'get_learning_overview') {
      const { records, level } = await loadUserArchive(store, authUser, { pageSize: 1, timelinePageSize: 1 });
      const progress = await store.getProgress(authUser.id);
      return {
        result: toolSuccess({
          user: store.publicUser(authUser),
          level,
          progress: progress
            ? {
                totalXp: progress.totalXp ?? 0,
                todayXp: progress.todayXp ?? 0,
                dailyGoalXp: progress.dailyGoalXp ?? 0,
                streakDays: progress.streakDays ?? 0,
                completedSentenceIds: Array.isArray(progress.completedSentenceIds)
                  ? progress.completedSentenceIds.length
                  : 0,
                reviewSentenceIds: Array.isArray(progress.reviewSentenceIds)
                  ? progress.reviewSentenceIds.length
                  : 0,
                updatedAt: progress.updatedAt || null,
              }
            : null,
          summary: records.summary,
          week: records.week,
          skills: records.skills,
          weakPhonemes: records.weakPhonemes,
          modes: records.modes,
          difficulties: records.difficulties,
          stories: records.stories.slice(0, 5),
          vocabulary: records.vocabulary.slice(0, 5),
          suggestions: records.suggestions.slice(0, 5),
          achievements: records.achievements.filter((item) => item.unlocked),
          generatedAt: records.generatedAt,
        }),
      };
    }
    if (name === 'get_learning_records') {
      const { records } = await loadUserArchive(store, authUser, {
        days: normalizeTrackingDays(args.days, { fallback: 30, max: 180 }),
        mode: args.mode || '',
        status: args.status || '',
        q: args.q || '',
        page: positiveInt(args.page, 1, 1, 10000),
        pageSize: positiveInt(args.pageSize, 10, 1, 20),
        timelinePage: 1,
        timelinePageSize: 10,
      });
      return { result: toolSuccess(records) };
    }
    if (name === 'get_daily_trend') {
      const days = normalizeTrackingDays(args.days, { fallback: 30, max: 180 });
      const { records } = await loadUserArchive(store, authUser, {
        days,
        pageSize: 1,
        timelinePageSize: 1,
      });
      return {
        result: toolSuccess({
          days,
          daily: records.daily,
          summary: records.summary,
        }),
      };
    }
    if (name === 'get_review_plan') {
      const { records } = await loadUserArchive(store, authUser, {
        pageSize: 50,
        timelinePageSize: 1,
      });
      return {
        result: toolSuccess({
          suggestions: records.suggestions,
          reviewContents: records.contents.items.filter((item) => item.status !== 'mastered'),
          summary: records.summary,
        }),
      };
    }
    if (name === 'get_skill_analysis') {
      const { records } = await loadUserArchive(store, authUser, {
        pageSize: 1,
        timelinePageSize: 1,
      });
      return {
        result: toolSuccess({
          summary: records.summary,
          week: records.week,
          skills: records.skills,
          weakPhonemes: records.weakPhonemes,
          achievements: records.achievements,
          generatedAt: records.generatedAt,
        }),
      };
    }
    if (name === 'search_stories') {
      const result = await store.queryStories({
        level: String(args.level || '').trim().toUpperCase(),
        topic: String(args.topic || '').trim(),
        q: String(args.q || '').trim(),
        limit: positiveInt(args.limit, 8, 1, 20),
        offset: 0,
      });
      return { result: toolSuccess(result) };
    }
    if (name === 'get_story_detail') {
      const storyId = String(args.storyId || '').trim();
      if (!storyId) return { result: toolFailure('storyId 不能为空') };
      const story = await store.getStory(storyId);
      if (!story) return { result: toolFailure('绘本不存在：' + storyId) };
      return { result: toolSuccess({ story }) };
    }
    if (name === 'search_vocabulary') {
      const result = queryVocabulary({
        level: String(args.level || '').trim().toUpperCase(),
        track: String(args.track || '').trim(),
        q: String(args.q || '').trim(),
        limit: positiveInt(args.limit, 10, 1, 30),
        offset: 0,
      });
      return { result: toolSuccess(result) };
    }
    return { error: { code: -32602, message: `未实现的工具：${name}` } };
  } catch (err) {
    return { result: toolFailure('工具执行失败：' + (err?.message || err)) };
  }
}

async function handleMessage(message, context) {
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0' ||
    typeof message.method !== 'string') {
    return { response: jsonError(message && typeof message === 'object' ? message.id : null, -32600, '无效的 JSON-RPC 请求') };
  }
  const isNotification = message.id === undefined || message.id === null;
  if (isNotification) {
    // Notifications (e.g. notifications/initialized) never produce a reply.
    return { response: null };
  }
  const { id, method, params } = message;
  if (method === 'initialize') {
    const requested = params && typeof params.protocolVersion === 'string' ? params.protocolVersion.trim() : '';
    return {
      response: {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: requested || '2025-06-18',
          capabilities: { tools: { listChanged: false } },
          serverInfo: MCP_SERVER_INFO,
          instructions: MCP_INSTRUCTIONS,
        },
      },
    };
  }
  if (method === 'notifications/initialized') {
    return { response: { jsonrpc: '2.0', id, result: {} } };
  }
  if (method === 'ping') {
    return { response: { jsonrpc: '2.0', id, result: {} } };
  }
  if (method === 'tools/list') {
    return { response: { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } } };
  }
  if (method === 'tools/call') {
    const name = params && typeof params.name === 'string' ? params.name : '';
    const args =
      params && params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? params.arguments
        : {};
    if (!name) {
      return { response: jsonError(id, -32602, 'tools/call 缺少工具名称') };
    }
    const outcome = await executeTool(name, args, context);
    if (outcome.error) {
      return {
        response: jsonError(id, outcome.error.code, outcome.error.message),
        authRequired: outcome.error.code === -32001,
      };
    }
    return { response: { jsonrpc: '2.0', id, result: outcome.result } };
  }
  if (method === 'resources/list') {
    return { response: { jsonrpc: '2.0', id, result: { resources: [] } } };
  }
  if (method === 'prompts/list') {
    return { response: { jsonrpc: '2.0', id, result: { prompts: [] } } };
  }
  return { response: jsonError(id, -32601, `不支持的方法：${method}`) };
}

function sendJson(res, status, body, headers = {}) {
  const raw = Buffer.from(JSON.stringify(body), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': raw.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(raw);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        chunks.length = 0;
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve(null);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * HTTP entry point for `/mcp`. Streamable HTTP transport expects POST bodies
 * containing JSON-RPC 2.0 messages; GET is rejected with a helpful descriptor.
 */
export async function handleMcpHttp(req, res, { store, authenticate, url }) {
  if (req.method === 'GET') {
    return sendJson(
      res,
      405,
      {
        ok: false,
        error: 'MCP 端点仅支持 POST JSON-RPC 2.0 请求（Streamable HTTP）。',
        endpoint: '/mcp',
        transport: 'streamable-http',
        authentication: 'Authorization: Bearer <LinguaPulse 登录令牌>',
        tools: MCP_TOOLS.map((tool) => tool.name),
      },
      { Allow: 'POST, OPTIONS' },
    );
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'POST, OPTIONS' });
  }
  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (err) {
    if (err && err.statusCode === 413) {
      return sendJson(res, 413, jsonError(null, -32600, '请求体超过 1 MB 上限'));
    }
    return sendJson(res, 400, jsonError(null, -32700, 'JSON 解析失败：' + (err?.message || err)));
  }
  if (payload === null || payload === undefined) {
    return sendJson(res, 400, jsonError(null, -32600, '请求体不能为空'));
  }
  const authUser = typeof authenticate === 'function' ? await authenticate(req, store) : null;
  const context = { store, authUser };
  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return sendJson(res, 400, jsonError(null, -32600, '批量请求不能为空'));
    }
    const outcomes = [];
    for (const item of payload) {
      outcomes.push(await handleMessage(item, context));
    }
    const responses = outcomes.map((item) => item.response).filter(Boolean);
    if (responses.length === 0) {
      res.writeHead(202, { 'Cache-Control': 'no-store' });
      res.end();
      return undefined;
    }
    return sendJson(res, 200, responses);
  }
  const outcome = await handleMessage(payload, context);
  if (!outcome.response) {
    res.writeHead(202, { 'Cache-Control': 'no-store' });
    res.end();
    return undefined;
  }
  if (outcome.authRequired) {
    return sendJson(res, 401, outcome.response, {
      'WWW-Authenticate': 'Bearer realm="linguapulse-mcp", error="invalid_token"',
    });
  }
  return sendJson(res, 200, outcome.response);
}