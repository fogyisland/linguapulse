/**
 * Architecture schema migration registry.
 *
 * `SCHEMA_VERSION` is the architecture version bundled with this server
 * release. Every MySQL schema change must append a migration below (with the
 * next integer version) and handle it in `MysqlStore.applySchemaMigration()`.
 * Existing installations record applied versions in the `schema_migrations`
 * table, and administrators can inspect pending migrations and trigger an
 * idempotent upgrade from the web console.
 */

export const SCHEMA_MIGRATIONS = Object.freeze([
  Object.freeze({
    version: 1,
    id: 'core_tables',
    title: '核心数据表',
    description:
      '幂等创建 users、attempts、user_progress、user_settings、custom_lessons、site_settings、stories、story_sentences、content_seed_state、admin_audit_logs 与 schema_migrations 表。',
  }),
  Object.freeze({
    version: 2,
    id: 'users_token_expiry',
    title: '会话过期时间',
    description: '为 users 表补充 token_expires_at 字段，支持登录令牌过期校验。',
  }),
  Object.freeze({
    version: 3,
    id: 'users_status_and_audit',
    title: '账号状态与审计日志',
    description:
      '为 users 表补充 status 字段，并确保 admin_audit_logs 审计表存在。',
  }),
  Object.freeze({
    version: 4,
    id: 'content_seed_versioning',
    title: '内容库版本字段',
    description:
      '为 content_seed_state 表补充 content_version 与 content_fingerprint 字段。',
  }),
  Object.freeze({
    version: 5,
    id: 'auth_logs',
    title: '登录与注册日志',
    description:
      '创建 auth_logs 表，记录登录成功/失败与注册事件（用户名、IP、User-Agent、时间）。',
  }),
  Object.freeze({
    version: 6,
    id: 'announcements',
    title: '站点公告动态',
    description:
      '创建 announcements 表，支持后台发布、置顶与门户公告展示。',
  }),
  Object.freeze({
    version: 7,
    id: 'learning_events',
    title: '学习行为事件追踪',
    description:
      '创建 learning_events 表，记录绘本阅读、读完绘本、词汇拼写等非评测学习行为，支撑个人学习档案与后台数据追踪。',
  }),
  Object.freeze({
    version: 8,
    id: 'users_plan',
    title: '用户套餐等级',
    description:
      '为 users 表补充 plan 字段（free/pro），用于区分免费与付费用户并路由本地/云端口语评测。',
  }),
  Object.freeze({
    version: 9,
    id: 'donations',
    title: '捐赠记录',
    description:
      '创建 donations 表，记录门户捐赠申请（金额、昵称、留言）与管理员确认状态，支撑捐赠目标进度与爱心榜单。',
  }),
  Object.freeze({
    version: 10,
    id: 'user_wordbooks',
    title: '生词本云同步',
    description:
      '创建 user_wordbooks 表，按用户存储门户听写生词本的云端副本（JSON 载荷），登录设备间按词合并：错误次数取大、最近时间取新、已掌握状态取任一端。',
  }),
  Object.freeze({
    version: 11,
    id: 'users_preferred_voices',
    title: '个人朗读音色偏好',
    description:
      '为 users 表补充 preferred_voice、preferred_reading_voice、preferred_dialogue_voice、preferred_chinese_voice 字段，与 JSON 存储保持一致。',
  }),
  Object.freeze({
    version: 12,
    id: 'word_list_extensions',
    title: '后台词表与词组扩展',
    description:
      '创建 custom_word_lists 与 word_list_overrides 表：管理员在后台新建词表、给已有单词补充词组/例句/音标时写入，读取时与内置词表合并去重，无需重新部署。',
  }),
]);

/** Latest architecture version understood by this server release. */
export const SCHEMA_VERSION =
  SCHEMA_MIGRATIONS[SCHEMA_MIGRATIONS.length - 1].version;

/** Returns defensive copies of every bundled migration definition. */
export function listSchemaMigrations() {
  return SCHEMA_MIGRATIONS.map((migration) => ({ ...migration }));
}