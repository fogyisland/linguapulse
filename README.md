# LinguaPulse · 端云英语精听与口音评估平台

端云一体的英语学习系统：**输入（精听听写）→ 输出（音素级口音评测）** 闭环，
并以 **14 天时间衰减 + 难度校准 + 样本置信度门控** 的算法给出严谨 CEFR 能力档案。

> **核心原则：云端是训练数据的唯一权威（Single Source of Truth）。**
> 课程库、训练记录、进度（XP / 连击 / 打卡 / 任务 / 已掌握句 / 复习队列 / 最佳成绩）
> 与 CEFR 评估全部由云端持有并派生；手机端只是云端的客户端——本地仅做缓存与乐观反馈，
> 操作上报后由云端返回权威值覆盖本地。

---

## 目录结构

```
lib/                          Flutter 手机端
  core/
    models/                    lesson_item · progress_rules · cloud_sync_models · cloud_provider_config
    services/                  app_state · cloud_state_sync · cloud_sync_service · config_repository · edge_speech_engine
    theme/                     app_theme（明暗双主题）
    widgets/                   score_ring · haptics
    utils/                     dictation_diff（LCS 逐词对齐）· wav_encoder
  features/
    home/                      学习路径首页（Hero / 继续学习 / 今日目标环 / 本周足迹 / 筛选）
    dictation/                 精听听写工作室（波形 · 实时批改 · 语速 · 提示卡）
    pronunciation/             口音评测工作室（录音键 · 分数环 · 逐词音素拆解）
    library/                   绘本馆（分级绘本 · 阅读器）
    about/                     关于项目页（构造方式 · 作者 · 其他作品 · 微信捐赠）
    settings/                  「我的」账号 + 端云配置同步

server/                       Node.js 云端平台
  src/
    app.js                     HTTP 路由与鉴权
    store.js                   JSON 持久化（用户 / 记录 / 进度 / 设置 / 句库）
    progress_engine.js         ★ 由尝试记录反推权威进度
    evaluator.js               CEFR 严谨评估（时间衰减 + 难度校准 + 置信度门控）
    speaking_scorer.js         音素级发音评分
    speech_settings.js         Azure 语音运行时配置（数据库覆盖 .env，Key 只写不回显）
    speech_assessment.js       分层口语评测（本地评分 / Azure 短音频 REST + 本地回退）
    client_releases.js         客户端安装包上传/校验/下载（siteSettings.releases + releases/）
    word_lists.js              考纲与考试词表读取/检索（data/wordlists/*.json）
    about.js                   关于项目元信息 + 微信捐赠配置与收款码存储
    tts_proxy.js               /v1/audio/speech 鉴权 + 限流 + 缓存 + Piper 降级
    edge_tts.js                内置 Edge TTS WebSocket 协议客户端
    edge_tts_drm.js            Sec-MS-GEC v2 令牌生成
    piper_tts.js               本地 Piper 进程适配器（Edge 失败时按需拉起）
    init_manager.js            首次安装向导状态、校验与初始化任务引擎
    init_environment.js        Python venv / piper-tts / 音色模型检测与安装
    init_page.js               /init 向导页面打包（web_ui/init_*）
    curriculum.js              A2–C1 内置课程库（含 IPA 与连读解析）
    web_ui/                    Web 门户与向导资源（styles.css / body.html / init_* 等）
  data/wordlists/              内置词表数据（index.json / junior / senior / cet4 / cet6 / gre / toefl + 上游许可副本）
  scripts/                     数据导入脚本（import_word_lists.mjs 重建词表等）
  test/                        node --test 用例 + 页面冒烟脚本
```

## 运行

```bash
# 云端（JSON 模式，默认 http://127.0.0.1:8787）
cd server && npm start

# 手机端
flutter run            # 或 flutter run -d chrome
```

> App 默认云端地址为 `https://english.docsop.com`（无需手动配置）；在「我的」登录后自动同步学习数据与端云配置，未登录时显示未登录状态。
> 自建部署或本机调试可在「我的 → 云端地址」改写服务地址（保存后登录、同步、TTS 代理、离线模型下载全部改用该地址）；本机调试可执行 `adb reverse tcp:8787 tcp:8787` 后填写 `http://127.0.0.1:8787`。地址不可解析时所有云端请求都会报 `failed host lookup`。

### 云端 MySQL 部署（生产模式）

要求：Node.js >= 22，MySQL 5.7.8+（推荐 8.0+，utf8mb4）。

```sql
-- 1. 先创建数据库（应用不会自动创建数据库；使用下方 /init 向导时可勾选自动创建）
CREATE DATABASE linguapulse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```bash
# 2. 安装生产依赖（sharp 仅导入脚本使用，可省略）
cd server
npm ci --omit=dev

# 3. 配置 server/.env（模板见 server/.env.example，不要把真实密码提交到仓库）
#    DB_TYPE=mysql
#    MYSQL_HOST=127.0.0.1
#    MYSQL_PORT=3306
#    MYSQL_USER=root
#    MYSQL_PASSWORD=<实际密码>
#    MYSQL_DATABASE=linguapulse

# 4. （可选）将旧 JSON 账号数据迁移到 MySQL，可重复执行且幂等
#    首次执行同时会把内置 604 册绘本自动导入 stories / story_sentences
npm run migrate

# 5. 启动（全新部署会进入 /init 安装向导；已配置存储且存在用户时直接启动并自动建表）
#    MySQL 空库会在建表后自动导入内置绘本；已有内容不会被覆盖
npm start

# 可选：手动补齐缺失绘本（默认）/ 用内置种子全量替换（会覆盖在线校对）
npm run import-stories
npm run import-stories -- --replace

# 可选：查看当前内置内容种子包清单（v1.0：课程 / 词汇 / 绘本数量与哈希）
npm run content:info

# 可选：从当前源内容重新构造新版本种子包（生成 server/seeds/<version>/，--activate 切换为当前版本）
npm run content:build -- --version 1.1 --release-date 2026-12-26 --activate
```

验证（`npm test` 覆盖 JSON 存储端到端与内容只读保护；`test:mysql` 覆盖建表、绘本自动导入、在线校对与迁移幂等）：

```bash
cd server && npm test          # JSON 存储端到端 + 进度引擎用例
MYSQL_TEST_URL="mysql://root:password@127.0.0.1:3306" npm run test:mysql  # MySQL 集成 + 迁移幂等性（自动创建并销毁临时库）
curl http://127.0.0.1:8787/health
flutter test                   # 客户端单元测试与 390×844 真机尺寸冒烟
flutter analyze                # 静态检查（已迁移 material_ui/cupertino_ui，当前 0 issue）
```

一键门禁并同步部署包（`scripts/copy-to-up.py`：先跑上述 Node/MySQL 门禁与 `smoke_webpage.mjs` / `check_nav_and_forms.mjs` / `check_hidden_elements.mjs`，任一步失败不会触碰 `Up/`；通过后镜像 `Up/server` 并以平铺结构重打、校验 `Up/server.rar`，输出文件数/字节数/rar 哈希）：

```bash
python scripts/copy-to-up.py
```

> **持续集成**：`.github/workflows/ci.yml` 在每次 push / PR 上跑三条流水线——① Node 门禁（逐文件 `node --check`、CSS 配平、门户冒烟、导航表单检查、隐藏元素显示审计、`npm test`）；② MySQL 集成门禁（`mysql:8.0` 服务容器 + `npm run test:mysql`）；③ Flutter 门禁（`flutter analyze` + `flutter test`，SDK 固定为项目使用的 3.50.4）。
> **注意**：`node --check` 只校验传入的**第一个**文件，批量写法会静默跳过其余文件——门禁脚本与 CI 都必须逐文件调用。
>
> **门户内联事件处理器的转义约定**：HTML 解析器会在编译内联处理器**之前**解码属性值里的字符实体，因此 `esc()` 产生的 `&#39;` 会还原成裸撇号并击穿 JS 字符串字面量。动态值嵌入 `onclick="fn('…')"` 时必须使用 `attrJsArg()`（`client_core.js`）：先做 JS 上下文转义（`jsStrEsc`），再做 HTML 属性转义（`esc`）。`server/test/features_unit.test.js` 有对应回归用例（同时验证处理器可编译且参数原样往返）。
>
> **隐藏元素显示审计**：`server/test/check_hidden_elements.mjs` 扫描 `body.html` 中带 `hidden` 属性的元素，校验其 CSS 类没有把 `display` 改成 `flex/grid/block` 等——作者样式会压过 UA 的 `[hidden] { display: none }`，漏写 `.x[hidden] { display: none; }` 会让元素常驻可见。

> 系统**不内置任何默认账号**（无 `admin/admin1234`、`demo/demo1234` 等种子数据），首个管理员只能通过 `/init` 安装向导第 3 页创建，或由站点管理员调用 `POST /api/users/me/...` 以外的注册接口后手动提权。
> 全新部署（无任何用户且无 `data/init-state.json`）直接使用 `/init` 安装向导配置数据库、管理员与站点设置，见下节。
> 口令至少 8 位；登录接口按用户名与来源 IP 做失败限流（返回 429 + `Retry-After`）；会话令牌 30 天过期。
> 服务默认监听 `127.0.0.1:8787`（由同机 nginx/Caddy 终止 TLS 后反向代理）；如需跨源浏览器访问，请在 `.env` 设置 `ALLOWED_ORIGINS` 白名单，不支持 `*`。
> `GET /` 门户 HTML 约 69 KB，样式与脚本外置为带内容哈希的 `/portal-assets/app-<hash>.css` 与 `/portal-assets/app-<hash>.js`（`Cache-Control: public, max-age=31536000, immutable`、`ETag`/304、br/gzip 压缩，仅保留约 0.2 KB 的主题 bootstrap 内联脚本）；`server/assets/` 约 218 MB（327 套绘本插画），部署时需完整同步。
> **内容种子包 v1.0**：当前内容（42 句课程、128 词分级词汇、级别指南、604 册 / 7282 句绘本）已固化为版本化种子包 `server/seeds/1.0/`，包含 `manifest.json`（版本、发布日期、数量、各级分布与 SHA-256 哈希）、`stories.json`（与原始资产字节一致的 604 册快照）、`curriculum.json`、`vocabulary.json`、`levels.json`；`server/seeds/index.json` 的 `current` 指向当前生效版本（`"1.0"`）。运行时（JSON 只读模式与 MySQL 导入）读取 `seeds/<current>/stories.json`，不再直接依赖 `assets/stories/stories.json`（后者保留为插图/中文译文与导入脚本的工作资产）。`src/resources/content_manifest.js` 从生效种子包的 `manifest.json` 读取清单；`npm run content:build -- --version <新版本> --release-date <日期> [--activate]` 可从当前源内容构造新的不可变种子包。MySQL 的 `content_seed_state` 记录 `content_version`、`content_fingerprint` 与绘本 `seed_hash`；已有数据库内容不会被覆盖，仅在版本或哈希不一致时输出告警。`GET /api/resources/overview` 新增 `contentVersion` 与 `content` 清单字段（向后兼容），Web 门户页脚与后台校对卡片显示当前内容库版本。
> **绘本内容存储**：MySQL 模式下 604 册绘本 / 7282 句保存在 `stories`、`story_sentences` 表（`content_seed_state` 记录内容版本、内容指纹与种子哈希）。空库首次启动或 `/init` 第 5 页初始化时自动导入一次，之后重启不会覆盖；`.env` 可设 `LOAD_CONTENT_SEED=0` 关闭自动导入。JSON 模式下直接读取生效种子包 `seeds/<current>/stories.json`，为只读种子。
> **管理员在线校对**：管理员在 Web「绘本馆」打开任意绘本，点击工具栏「✏ 校对」可修改当前页句子（英文/翻译/插图）或绘本信息（标题/等级/主题/封面/摘要/来源/许可），保存后立即写入 MySQL 并刷新阅读器。对应接口 `PUT /api/admin/content/stories/:id` 与 `PUT /api/admin/content/stories/:id/sentences/:index`（需管理员令牌；字段白名单与长度校验；JSON 模式返回 409 只读提示；录入 `updated_at` / `updated_by`）。
>
> **后台站点音色**：管理员后台「站点配置」可分别设置默认朗读音色、单句朗读音色与对话英语音色（后两项可留空回退默认）；`GET /api/site-info` 与 `PUT /api/admin/site` 支持 `readingVoice` / `dialogueVoice` 字段。门户朗读按场景选用：词汇、绘本、听写与跟读用单句朗读音色；日常口语、商务对话与含「对话」类别的课程用对话英语音色，浏览器按说话人短名匹配本机 `speechSynthesis` 音色，匹配不到时回退系统英文音色。Flutter App 仍使用本地 Edge TTS 设置中的单一 `voice`，暂未自动读取站点音色。
>
> **架构版本与升级**：`src/schema_migrations.js` 定义架构版本与迁移清单（当前 v8：v1 `core_tables`、v2 `users_token_expiry`、v3 `users_status_and_audit`、v4 `content_seed_versioning`、v5 `auth_logs`、v6 `announcements`、v7 `learning_events`、v8 `users_plan`）；MySQL 的 `schema_migrations` 表记录已应用版本，服务启动与后台升级都会在 `GET_LOCK` 保护下幂等执行待升级项。`GET /api/admin/system`（含 `schema` 字段）与 `GET /api/admin/schema` 返回当前版本、最新版本、待升级项与应用记录；`POST /api/admin/schema/upgrade` 触发幂等升级并写入 `schema.upgrade` 审计日志。Web 管理后台「系统与审计」分区显示架构版本卡片、迁移清单与「升级架构」按钮；JSON 存储无需迁移，接口返回最新版本且升级为空操作。新增表结构变更时在迁移清单追加下一版本并在 `MysqlStore.applySchemaMigration()` 中实现幂等迁移。
>
> **后台管理增强**：后台侧栏改为分组导航（概览、用户、内容、站点、系统，8 个分区：系统概览 / 数据追踪 / 用户管理 / 登录与注册日志 / 站点公告 / 内容校对 / 站点配置 / 系统与审计，默认仍为用户管理，分区与分组折叠状态写入 `localStorage`）。
> - **系统概览**：`GET /api/admin/overview` 聚合用户/管理员/训练/绘本/登录日志/公告/审计/架构版本统计、近 7 日注册·登录·失败·训练趋势（UTC 日期桶）与近期注册、登录日志、审计、公告列表；门户总览顶部展示快捷入口与趋势图。
> - **登录与注册日志**：新增 `auth_logs` 表（v5）与 `GET /api/admin/auth-logs`（支持 `q/event/status/limit/offset`，含 `stats` 统计）、`GET /api/admin/auth-logs/export`（CSV）；`POST /api/auth/login` 与 `POST /api/auth/register` 记录成功/失败/拦截事件（`recordAuthLog` 失败仅记录日志不影响主流程），禁用账号登录与关闭注册均记为 `blocked`。
> - **站点公告**：新增 `announcements` 表（v6）与 `GET/POST /api/admin/announcements`、`PUT/DELETE /api/admin/announcements/:id`、公开 `GET /api/announcements`（仅已发布、置顶优先）；公告支持类型（`info/tip/warn`）、置顶、发布/草稿切换与编辑删除，门户总览 `#overviewAnnouncements` 展示最新已发布公告。
> - **用户批量与导出**：`POST /api/admin/users/bulk`（`{ action: enable|disable|delete, ids }`，最多 200 个，保护当前管理员与最后一个启用管理员，返回 `requested/changed/skipped/message`，写 `user.bulk_update`/`user.bulk_delete` 审计）与 `GET /api/admin/users/export`（按当前筛选导出 CSV）；审计日志 `GET /api/admin/audit` 支持关键词 `q`，新增 `GET /api/admin/audit/export` 与 `announcement.*` 审计标签；CSV 均为 UTF-8 BOM 并对公式注入做转义。
> - **站点运行策略**：`DEFAULT_SITE_POLICY`（`allowRegistration/maintenanceMode/maintenanceMessage`）持久化于站点设置；`GET /api/site-info` 返回 `{ site, policy }`，`PUT /api/admin/site` 支持 `{ site?, policy? }` 或裸站点字段，策略变更写 `site.policy_update` 审计；关闭注册后 `POST /api/auth/register` 返回 403，开启维护模式后门户各页面顶部 `#maintenanceBanner` 展示维护公告（最多 200 字，留空使用默认文案）。
> - 后台 `client_account.js` 新增概览/日志/公告/数据追踪分区、用户多选与批量栏、CSV 下载、审计关键词筛选、站点策略面板与系统统计新卡片；`styles.css` 配套侧栏（≤900px 折叠为流式 chips）、趋势图、公告卡片与维护横幅样式。
> - **后台管理结构与功能优化（2026-12-27）**：
>   - **结构与事件委托（P0）**：管理后台脚本拆分为 7 个模块 `client_admin_core/overview/users/tracking/ops/content/system.js`（`web_page.js` 拼接顺序 core → studio → resources → account → admin_core → admin_overview → admin_users → admin_tracking → admin_ops → admin_content → admin_system → boot，`scripts/copy-to-up.py` 的 `KEY_FILES` 同步），所有函数 ≤50 行；后台交互统一为文档级事件委托（点击 `data-admin-action`、变更 `data-admin-change`、回车 `data-admin-enter`、输入 `data-admin-input`、提交 `data-admin-submit`、遮罩 `data-admin-backdrop`），由 `adminDispatchAction` 分发 42 个动作，后台区零内联事件处理器与内联样式（动态几何改用 CSS 自定义属性，新增 `.au-*` 工具类）。
>   - **性能与一致性（P1）**：`GET /api/admin/tracking` 与 `/export` 共享 30 秒追踪快照缓存（`WeakMap` 按 store 实例 + `days` 缓存 attempts/events/users，任意后台写请求、学习事件、口语评测、同步上传、注册与资料更新会失效缓存）；批量用户操作改为单次事务/单条 SQL（`getUsersByIds`、`bulkUpdateUserStatus`、`bulkDeleteUsers`，JSON 与 MySQL 存储同步，部分成功时重读校验）；`/api/admin/overview` 去重（`getAnnouncementCounts()` 替代重复列表扫描，MySQL `getAdminSystemStats` 并发 8 查询）；`GET /api/admin/users` 未带查询参数时改为分页 `queryAdminUsers({ limit: 100 })` 并返回 `users/total/limit/truncated`（不再全量回退）；用户列表支持 `sort=createdAt|lastLoginAt|attempts|username`（白名单，JSON/MySQL 一致）。四个导出接口（用户 / 追踪 / 登录日志 / 审计）统一由 `sendCsv` 输出 `X-Export-Rows`/`X-Export-Truncated`/`X-Export-Total` 响应头并写入导出审计（`user.export`/`tracking.export`/`auth-log.export`/`audit.export`），前端导出按钮防重复点击并在结果被截断时警示提示。
>   - **交互与可访问性（P2）**：后台分区、筛选与页码同步到 URL `/admin?section=…`（tracking：`days/q/userPage`；users：`q/role/status/sort/page`；logs：`q/event/status/page`；announcements：`q/status/page`；content：`q/level/page`；system：`q/action/page`），使用 `history.replaceState` 保持刷新/分享安全，直接访问深链即可还原状态；各后台搜索框 260ms 防抖自动筛选；每次分区请求通过 `AbortController`（`api(path, { signal })`）取消上一笔未完成请求并按 `requestId` 丢弃陈旧响应；`#adminSectionTabs` 按钮带 `role="tab"`/`aria-controls="adminContent"`/`aria-selected`/roving `tabindex`，支持方向键/Home/End 切换并激活分区；`#adminContent` 为 `role="tabpanel" aria-live="polite" aria-busy`，加载/错误占位带 `role="status"`/`role="alert"`；用户批量栏新增「清空选择」按钮与排序下拉；E2E 临时服务（`route_server.mjs`/`admin_server.mjs`）启动时清理并隔离 `lp-admin-e2e-*`/`lp-route-e2e-*` 临时目录，退出时释放。
>   - **验证（2026-12-27）**：`node --check` 全部 JS 通过；`smoke_webpage.mjs`（HTML 81,365 / script 374,897 / styles 171,527 bytes）、`check_nav_and_forms.mjs`、`npm test` 39/39、MySQL 测试 5/5；Playwright 8790 `admin_route_check.py`/`p2_check.py` 与 8791 `admin_url_check.py`（深链、URL 同步、刷新还原、防抖、清空选择、方向键切换、`aria-busy`、慢请求取消）/`admin_console_check.py`/`account_tracking_check.py` 全部通过且无控制台错误。
>
> **分层口语评测（免费本地 / 付费云端 Provider，2026-12-27）**：`users` 表新增 `plan` 字段（`free` / `pro`，默认 `free`，迁移 v8 `users_plan`），`publicUser`/后台用户列表/筛选/详情/编辑弹窗/CSV 同步展示与编辑；`admin_helpers.js` 提供 `ADMIN_USER_PLANS` 白名单校验（`plan` 非 `free|pro` 返回 400），`store.js`/`mysql_store.js` 的 `queryAdminUsers` 支持 `plan` 筛选，`/api/admin/users` 与导出接口解析 `plan` 查询参数。新增 `server/src/speech_assessment.js`：读取 `SPEECH_PROVIDER`（`azure|local|auto`）、`AZURE_SPEECH_KEY`、`AZURE_SPEECH_REGION`、`AZURE_SPEECH_ENDPOINT`、`SPEECH_TIMEOUT_MS`、`SPEECH_MAX_AUDIO_BYTES`、`SPEECH_MAX_DURATION_MS`、`SPEECH_RATE_LIMIT_PER_MIN`（仅从服务端 `.env` 读取，Key 不下发端侧）；`GET /api/assess/speech/capabilities` 返回调用者套餐、层级、可用 Provider、默认 Provider 与大小/时长限制（无 Key 泄漏）；`POST /api/assess/speech`（Bearer 可选，固定窗口按用户/ IP 限流 429 + `Retry-After`）校验 `referenceText`/`spokenText`/`audioBase64`（Base64 或 data-URI，体积上限 413）/`durationMs`/`accentTarget`（`en-XX`）/`clientAttemptId` 等字段。路由规则：游客与 `free` 用户始终走 `local`（复用 `assessSpeakingTranscript` 文本评分，零边际成本，需 `spokenText`，纯音频返回 400 `spoken_text_required`）；`pro` 用户在配置了 Azure 且携带音频时调用 Azure 语音评测 REST 接口（`Pronunciation-Assessment` 头 Base64 JSON，`GradingSystem=HundredMark`/`Granularity=Phoneme`，`EnableProsodyAssessment` 默认 `false`，需显式设置 `AZURE_SPEECH_PROSODY=1` 才开启（Azure 附加计费项），响应归一化为门户 `assessment` 结构：总分/准确度/流利度/完整度/韵律/逐词/音素/薄弱音素/建议），无音频或云端未配置/未知 Provider/请求失败时若带 `spokenText` 自动降级 `local` 并在响应标记 `provider`/`requestedProvider`/`tier`/`fallback`/`fallbackReason`，无 `spokenText` 可回退时返回明确 502；登录用户结果写入 `attempts`（`clientAttemptId` 幂等、刷新追踪快照缓存）并返回更新后的 `level`。管理后台用户管理新增「套餐」筛选、徽章列、详情 KV、编辑下拉与 CSV 列。`.env.example` 增加评测配置说明，默认 `SPEECH_PROVIDER=auto`（填写 `AZURE_SPEECH_KEY` 与 `AZURE_SPEECH_REGION` 后自动启用云端评测；未填写或云端失败时付费用户自动回归服务器本地评分并带 `fallback` 标记；设 `SPEECH_PROVIDER=local` 可强制关闭云端）且 `AZURE_SPEECH_PROSODY=0`（Prosody 附加计费默认关闭）；`scripts/copy-to-up.py` 的 `KEY_FILES` 收录 `src/speech_assessment.js`。暂未提供 `AZURE_SPEECH_KEY/REGION` 时付费用户自动降级本地评测并带 `fallbackReason=cloud_not_configured` 标记；App 端已接入 `/api/assess/speech`（默认 `LinguaPulseCloud` 服务端托管，见下文“离线 ASR 模型托管与 App 端下载”）。
>
> **个人学习档案与数据追踪**：新增 `learning_events` 表（v7）与 `POST /api/learning/events` 上报学习行为事件（`story_read` / `story_finish` / `vocab_practice`，单次最多 200 条，`clientEventId` 幂等，非法项记入 `skipped`）；`GET /api/users/me/records` 返回按句子聚合的内容档案、模式/难度/分数分布、近 N 天（默认 30、上限 180）趋势、能力维度（准确度 / 流利度 / 完整度 / 韵律语调）、薄弱音素、成就徽章（12 项进度）、近 7 天与前 7 天对比、绘本/词汇记录、完整时间线与可执行学习建议。聚合纯函数集中在 `server/src/tracking_helpers.js`，JSON 与 MySQL 存储输出一致。
> - **个人中心**：Web「个人中心」新增全宽学习档案与详细分析卡（天数切换 7/30/90、指标网格、周对比、趋势图、能力维度、模式分布、成就徽章墙、学习建议、可搜索/筛选/分页的内容档案、绘本与词汇记录、完整时间线）以及 MCP 接入卡（端点、鉴权、协议、可复制配置，令牌显示脱敏）；前端在打开绘本、读完绘本、词汇拼写校验时自动埋点并刷新档案。
> - **管理员数据追踪**：`GET /api/admin/tracking`（`days/q/userPage/userPageSize`）返回跨用户摘要（活跃用户、训练量、平均分、达标率、绘本/词汇参与人数等）、每日活动趋势、模式/难度/分数桶分布、高频训练内容 Top 10、难句排行（均分低于 80）、绘本与词汇统计、待关注用户（注册 ≥3 天且 ≥7 天未活跃）、用户追踪分页表与最近学习活动；`GET /api/admin/tracking/export` 导出 UTF-8 BOM 的 `linguapulse-tracking-YYYYMMDD.csv`（防公式注入）。
> - **MCP 端点**：`/mcp`（Streamable HTTP 简化实现，JSON-RPC 2.0 单响应/批量请求）面向 AI 客户端提供 8 个只读工具：`get_learning_overview`、`get_learning_records`、`get_daily_trend`、`get_review_plan`、`get_skill_analysis`、`search_stories`、`get_story_detail`、`search_vocabulary`；工具调用需 `Authorization: Bearer <门户登录令牌>`，仅能读取令牌对应账号的数据；`GET /mcp` 返回 405 与端点/工具描述，未完成 `/init` 初始化时返回 503。
> - **顶部导航与账号下拉**：主导航条直接展示全部学习工作区（每日一练 / 课程 / 词汇 / 绘本 / 精听 / 评测）与管理员可见的「后台」入口（精听、评测不再收纳进「更多」下拉）；「档案」「我的」「管理后台（移动端）」与「退出登录」收纳在右上角登录后的账号下拉菜单（头像 + 用户名，支持 Esc 关闭、方向键/Home/End 键盘导航、点击外部关闭，当前个人路由在菜单内高亮，移动端底部导航保留「我的」）。总览为默认首页（`/`），由品牌字标与移动端「首页」进入。登录与注册改为独立全屏页面 `/login`（不在原页面弹出模态框）：未登录点击右上角「登录」进入 `/login`（位于其它工作区时携带 `?next=<当前路径>`）；登录页隐藏顶栏/底栏/页脚，居中卡片提供登录/注册分段切换（`?mode=register` 同步）、用户名/密码竖向全宽字段、显示/隐藏密码、确认密码仅注册模式显示、行内错误提示、返回首页链接与信任说明；站点关闭注册时隐藏注册 tab 与页脚注册入口；支持直接访问、刷新与浏览器前进/后退，`/login/` 302 → `/login`，登录成功写入会话后按清洗后的 `next`（仅同源门户路由、排除 `/login`）返回目标工作区并刷新 hero/总览/排行榜/课程；已登录访问 `/login` 直接跳转目标页。`/profile` 未登录时跳转 `/login?next=%2Fprofile`（不在档案页内嵌表单或弹窗），`/account` 未登录面板按钮跳转 `/login?next=%2Faccount`，在 `/profile` 退出登录后同样回到 `/login?next=%2Fprofile`；令牌失效时清理会话并携带 `next` 回到登录页提示重新登录（`#tab-login` 为独立面板，旧 `#authModal` 与 `#authBox` 已移除）。
> - **UI/UX 整体改造（6.14）**：
>   - **设计系统与首屏（P0）**：`styles.css` 收敛字阶/圆角/间距/层级 token 并加可读性下限（9–11.5px 文案抬到 12px）；静态 `.card`、`.sec-badge` 与装饰图标降噪；`:focus-visible` 统一补 `outline`；Hero 精简为未登录单列价值主张 + 主 CTA「开始 3 分钟诊断」/ 次 CTA「今日一练」，登录后 `.hero.is-member` 两列显示等级统计与继续学习卡；绘本卡去冗余（128px 封面 + 标题 + 中文名 + 一行元信息 + 阅读进度）。
>   - **独立 URL 路由与信息架构（P1）**：`/overview`、`/daily`、`/curriculum`、`/vocabulary`、`/stories`、`/dictation`、`/speaking`、`/profile`、`/account`、`/admin` 均有独立地址（`/` 现为默认总览首页，`/overview` 302 → `/`；`/index.html` 302 → `/`，末尾斜杠规范化，直达/刷新/前进后退正确，首屏不闪现其它面板，非管理员访问 `/admin` 提示权限并回退 `/`）；桌面主导航直接展示全部学习工作区（每日一练 / 课程 / 词汇 / 绘本 / 精听 / 评测，精听与评测为一级可见 tab，无「更多」下拉），总览不单独列出、由品牌字标（首页链接）与移动端「首页」进入；个人中心新增 sticky 分段导航（概览 / 学习分析 / 内容记录 / 时间线 / AI 接入 / 账号与安全），筛选与分页状态同步到 URL（`days/mode/status/q/page/timelinePage`）。
>   - **工程与可访问性（P2）**：门户 CSS/JS 外置为内容哈希 `/portal-assets/app-<hash>.css|js`（`app.js` 在初始化门禁前提供，br/gzip、ETag/304、`immutable` 一年缓存，未知 hash 404）；`adminModal`/`storyEditOverlay`/`onboardingOverlay` 与新增通用确认框 `lpConfirm` 统一焦点管理（打开聚焦首项、Tab/Shift+Tab 循环、Esc 关闭并归还焦点、弹窗打开时屏蔽背景快捷键）；后台 6 处 `window.confirm` 全部替换为自定义 `lpConfirm`（破坏性操作默认聚焦「取消」）；账户趋势、历史 Sparkline、7 天足迹与后台追踪图加 `role="img"` + 文字 `aria-label`；`.story-card` 与 `.history-item` 使用 `content-visibility: auto` 做绘制层懒优化。
>   - **验证**：`npm test` 38/38、MySQL 测试 5/5、`smoke_webpage.mjs`、`check_nav_and_forms.mjs`、Playwright `route_check.py`/`admin_route_check.py`/`p1_check.py`/`p2_check.py`/`admin_console_check.py`/`account_tracking_check.py` 全部通过且无控制台错误。

### 首次安装初始化向导（`/init`）

首次部署（尚未生成 `data/init-state.json`，且配置的存储中没有用户）时，直接 `npm start` 后访问 `http://<服务器>:8787/` 会自动跳转到全屏五页安装向导 `/init`：

1. **数据库**：选择 MySQL 或 JSON，填写连接信息并点击「测试连接」；MySQL 可勾选「数据库不存在时自动创建」。测试通过后才能进入下一步。
2. **环境准备**：「检测环境」与「验证 Edge TTS 并准备环境」都会真实调用内置 Edge TTS 合成一段测试语音；勾选 Piper 时还会依次检查 Python、创建 venv、安装固定版本 `piper-tts==1.9.2`、下载音色模型并校验其完整性（默认音色校验固定 SHA-256 与文件大小，其它音色按官方 `voices.json` 的 MD5），再用 `python -m piper_tts` 实际合成一段 WAV 验证整条链路（实时显示日志；首次安装可能耗时数分钟，需要云主机可访问 `speech.platform.bing.com:443`、PyPI 与 HuggingFace）。取消勾选 Piper 时只验证 Edge TTS 并跳过 Python/Piper。**验证通过后立即将存储配置与 TTS/Piper 配置写入 `.env`，并写入所选数据库的 `site_settings` 表（JSON 存储写入 `siteSettings`）及 `init-state.json` 验证记录**；任一步失败都不会写入配置，也不会锁定向导。
3. **管理员创建**：设置首个管理员用户名、显示名、可选邮箱与密码（至少 8 位，两次确认）。
4. **站点设置**：站点名称、公开地址（默认 `https://english.docsop.com`）、描述、默认朗读音色与可选 Edge TTS 代理密钥（可随机生成）。
5. **初始化环境**：确认摘要后点击「开始初始化」，服务端真实依次执行并轮询显示各步骤状态与命令输出日志：

   `写入 .env` → `初始化存储与数据表` → `创建管理员账号` → `保存站点设置（写入 site_settings）` → `准备 Python 虚拟环境与 Piper` → `激活服务并完成初始化`。

完成后向导自动锁定并跳转 `/`：状态写入 `server/data/init-state.json`（`completed: true`），并在 `server/.env` 中写入 `INIT_COMPLETED=1` 作为双重锁定。之后 `GET /init` 返回 302 到首页，`/api/init/*` 统一返回 403（`completed: true, redirect: "/"`）。未初始化期间除 `/init`、`/api/init/*`、`/health` 外，`/` 重定向到 `/init`，其它 `/api/*` 返回 503。

- 写 `.env` 时保留文件中已有的其它配置与注释，仅覆盖向导管理的键；密码、代理密钥不会出现在状态文件或接口返回中。
- 初始化向导不会执行旧版种子数据（不创建 `admin / admin1234` 与 `demo` 账号）；`server/src/seed_data.js` 与 `scripts/seed.js` 已彻底移除，启动时不再自动建号。**移除的只是账号类 seed；内容 seed 全部保留**：内置课程库（`src/curriculum.js`，42 句）、分级词汇（`src/resources/vocabulary.js`，128 词）、级别指南（`src/resources/levels.js`）与 604 册绘本（`assets/stories/stories.json` + 插画/中文译文，共约 3739 个文件、218 MB）继续随服务提供（整体固化为种子包 `server/seeds/1.0/`）。MySQL 模式下第 5 页 `初始化存储与数据表` 会在空库自动导入绘本并写入 `content_seed_state`；JSON 模式直接读取生效种子包（只读）。
- 第 2 页安装 `piper-tts` 时固定版本 `1.9.2`（不再无条件升级 pip）；下载音色模型后校验完整性（默认音色 `en_US-lessac-medium` 校验固定 SHA-256 与文件大小，其它音色按 HuggingFace `voices.json` 的 MD5 校验，无法校验则拒绝使用）。
- 已存在用户的旧部署（无状态文件）启动时会自动识别为 legacy，写入锁定状态并照常启动，不会弹出向导。
- `/api/init/*` 拒绝跨源 `Origin`，无 `Origin` 时仅允许本机回环直连且不带转发头（`X-Forwarded-For` / `X-Real-IP` / `Forwarded`）；初始化任务同一时间只允许一个运行。
- 如在已有环境中重新进入向导，需要先备份数据，再删除 `server/data/init-state.json` 并移除 `.env` 中的 `INIT_COMPLETED=1`。

### 云端 Edge-TTS 语音合成（内置，无需额外服务）

App 默认仅在本地设置开启「启用 Edge TTS 云端朗读」时，向 `https://english.docsop.com/v1/audio/speech` 发请求；未开启或代理不可用时自动回退系统离线朗读。

语音合成已**内置在现有 Node 云服务中**（`server/src/edge_tts.js` + `edge_tts_drm.js`）：直接使用 Node 内置模块完成 Edge 朗读 WebSocket 协议、`Sec-MS-GEC` v2 令牌与 MP3 流解析，不再需要单独部署 Docker / `openai-edge-tts`。云端 Node 服务负责鉴权、限流、请求校验与磁盘缓存。

```bash
# 1. 在 server/.env 中确认配置（模板见 server/.env.example）
#    EDGE_TTS_MODE=builtin          # 默认；内置合成
#    EDGE_TTS_PROXY_API_KEY=<可选：给未登录客户端使用的代理密钥>
#    EDGE_TTS_TIMEOUT_MS=30000
#    EDGE_TTS_CACHE_DIR=data/tts-cache
#    EDGE_TTS_CACHE_MAX_MB=200
#    EDGE_TTS_RATE_LIMIT_PER_MIN=120

# 2. 启动或重启 Node 云端服务即可
cd server && npm start
```

- 鉴权：`Authorization: Bearer <云端账号令牌>`（App 登录后自动携带）或 `EDGE_TTS_PROXY_API_KEY`。
- 能力：`POST/GET /v1/audio/speech`（OpenAI 兼容，参数 `model/input/voice/response_format/speed`，输入 ≤4096 字符且 XML 转义后 UTF-8 ≤4096 字节（Edge 单请求上限，超出返回 400），内置模式支持 `mp3` 与 `webm`（Microsoft Edge 朗读接口已拒绝 WAV/PCM/OGG；`response_format=wav` 在未配置 Piper 时返回 400，配置 Piper 后由 Piper 返回 WAV））、`GET /v1/models`。
- 重试与协议对齐：内置客户端握手头与上游 `edge-tts` 7.4.3 一致（含 `Accept-Encoding: gzip, deflate, br, zstd`）；服务端在未收到任何音频即断连时按上游策略最多重试 2 次（1s、2s 指数退避），正常 `turn.end` 无音频不重试；重试等待与单次尝试共享 `EDGE_TTS_TIMEOUT_MS` / `EDGE_TTS_EDGE_ATTEMPT_MS` 总超时预算，不会无限拖长。
- Nginx 只需把 `https://english.docsop.com` 全站反代到 Node 服务 `127.0.0.1:8787`（`/v1/audio/speech` 已由 Node 路由处理）；建议为该 location 放宽 `client_max_body_size` 与 `proxy_read_timeout 60s`。
- **真实访客 IP（后台登录日志 / 按 IP 限流）**：Nginx 与 Node 同机时，Node 看到的 TCP 对端永远是 `127.0.0.1`，真实访客只存在于转发头里。服务端按下述规则采信转发头：
  - **对端是回环地址（`127.0.0.0/8` / `::1`）** → 自动采信。只有本机进程才能建立回环连接，因此同机 Nginx 的转发头天然可信，**不需要任何配置**。
  - **对端是私网地址（同一 VPC 的另一台机器）** → 需要 `server/.env` 里设 `TRUST_PROXY=1`。
  - **对端是公网地址（服务直接暴露）** → 永不采信，客户端不能指定自己的限流/审计地址。
  取值一律是 **X-Forwarded-For 最右侧**的一项（Nginx 用 `$proxy_add_x_forwarded_for` 追加的那一项），客户端伪造的最左侧值因此无效；没有 XFF 时回退 `X-Real-IP`。
  Nginx 侧只需保证把真实地址传下来：
  ```nginx
  location / {
      proxy_pass http://127.0.0.1:8787;
      proxy_set_header Host            $host;
      proxy_set_header X-Real-IP       $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
  ```
  若 Nginx 前面还有一层 CDN / 负载均衡，先在 Nginx 打开 `realip` 模块还原地址，再由它追加转发头：
  ```nginx
  set_real_ip_from <前置代理网段>;   # 例如 10.0.0.0/8
  real_ip_header  X-Forwarded-For;
  real_ip_recursive on;
  ```
  排障时可在 Nginx 临时加一个回显路径确认它收到/转发了什么：`echo "remote_addr: $remote_addr"; echo "xff: $http_x_forwarded_for";`
- **生产发布**：`deploy/DEPLOY.md` 是完整的发布步骤（上传 / 解压 / 依赖 / 重启 / nginx / 验证 / 回滚），`deploy/nginx/english.docsop.com.conf` 是**可直接粘贴**的 nginx 配置（静态资源由 Node 自带，不含任何 assets 目录）。
  打包脚本 `scripts/copy-to-up.py` 每次会同时产出两个包：
  | 产物 | 体积 | 内容 | 用途 |
  |---|---|---|---|---|
  | `Up/server.rar` | ≈446 MB | 完整服务端（含 526 MB 静态资源） | 全新安装 |
  | `Up/release/linguapulse-server-<日期>.zip` | ≈9 MB | **不含 asset**（代码 / 文档 / 词库 / 种子 / SQL） | 增量发布，覆盖式解压即可 |
- 云主机需能出站访问 `speech.platform.bing.com:443`（部署前可用 `curl -I https://speech.platform.bing.com` 验证）。微软接口非官方、无 SLA，若后续协议调整或网络不可达，可切换外部实现：
  - 直接内置 Piper 降级（推荐，无需 5052 等额外常驻服务）：安装 Piper 并配置 `PIPER_MODEL` 后，Edge 合成失败时由现有 Node 服务临时拉起 Piper 进程生成 WAV，结果写入同一磁盘缓存；见下节。
  - `EDGE_TTS_MODE=upstream` + `EDGE_TTS_UPSTREAM_URL=http://127.0.0.1:5050/v1/audio/speech` + `EDGE_TTS_UPSTREAM_API_KEY=<上游密钥>`，直接复用同一 `/v1/audio/speech` 路由。
  - 外部实现可选用 `openai-edge-tts`（仅绑定 `127.0.0.1:5050`，GPL-3.0 且定位个人使用，商用前需确认授权）或 Piper 等自托管 TTS。
- 可用 `EDGE_TTS_WS_URL` 覆盖内置客户端连接的 WebSocket 地址（默认 `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1`，主要用于测试或代理网关）。

### Piper 本地降级（可选，同进程拉起，无需 5052 服务）

在 4C8G 云主机上可直接安装 [Piper](https://github.com/OHF-Voice/piper1-gpl) 作为 Edge 失败时的后备合成器：Node 服务按需 `spawn` Piper 进程（文本走 stdin、输出临时 WAV 后立即清理），并发默认 1（`PIPER_MAX_CONCURRENCY`，上限 4），结果复用现有 `EDGE_TTS_CACHE_DIR` 缓存，因此闲置时只占磁盘/少量 RSS，仅合成瞬间占用约 150–300 MB/进程。**不需要监听 5052 端口或部署薄封装 HTTP 服务。**

```bash
# 1. 在云主机安装固定版本的 Piper 并下载英文音色
#    默认放在 server 目录下的 data/piper（普通部署用户即可写，无需 root）；
#    首次安装向导 /init 第 2 页会自动完成以下步骤，无需手工执行。
cd server
python3 -m venv data/piper/venv
data/piper/venv/bin/pip install piper-tts==1.9.2
data/piper/venv/bin/python -m piper_tts.download_voices en_US-lessac-medium --data-dir data/piper/voices
# 校验默认音色模型（SHA-256 与大小须与官方一致）
# en_US-lessac-medium.onnx: 63201294 字节
# sha256: 5efe09e69902187827af646e1a6e9d269dee769f9877d17b16b1b46eeaaf019f

# 2. 在 server/.env 中启用（模板见 server/.env.example；相对路径以 server 目录为基准）
#    PIPER_MODEL=en_US-lessac-medium
#    PIPER_BIN=data/piper/venv/bin/python
#    PIPER_PYTHON_MODULE=piper_tts
#    PIPER_DATA_DIR=data/piper/voices
#    PIPER_VOICE_MAP=en-US-AriaNeural=en_US-lessac-medium
#    PIPER_TIMEOUT_MS=15000
#    PIPER_MAX_CONCURRENCY=1
#    EDGE_TTS_EDGE_ATTEMPT_MS=4000

# 3. 重启 Node 服务；失败响应头 X-Edge-Tts-Engine: piper 表示已降级
cd server && npm start
```

- 安装位置：`/init` 向导默认使用 `server/data/piper/venv` 与 `server/data/piper/voices`；也可以在页面填任意运行用户可写的目录（绝对路径或相对 `server` 目录的路径）。更新部署包时请保留 `server/data/` 目录（至少不要删除 `data/piper`、`.env` 与数据库数据）。
- 权限提示：`/opt/piper` 等系统目录通常需要 root 权限；普通部署用户请使用默认的 `data/piper/...`，或由管理员提前创建目录并授权给运行 Node 的用户。

- 触发条件：内置 Edge 合成失败（超时、403、网络不可达、空音频等）且请求格式为 `mp3`/`wav`；查询参数校验失败（未知 `response_format`、空文本等）不会触发降级。内置 Edge 不支持 WAV/PCM，`response_format=wav` 在配置 Piper 时直接由 Piper 返回 WAV，未配置 Piper 时返回 400 并提示仅支持 `mp3`/`webm`。
- 超时预算：App 端 Edge TTS 默认超时为 8 秒，因此启用 Piper 时 Edge 总预算默认上限为 4 秒（`EDGE_TTS_EDGE_ATTEMPT_MS`，含 1s/2s 指数退避重试），随后 Piper 在 `PIPER_TIMEOUT_MS` 内完成；可在 App 设置中调大超时或降低语音模型规模（`low`/`medium`）以加快冷启动。
- 输出格式：Piper 始终输出 WAV（`Content-Type: audio/wav`），即使请求 `response_format=mp3`；App 会按 RIFF 头识别为 WAV 播放，缓存命中时同样返回 `audio/wav`。
- `PIPER_VOICE_MAP` 支持按 Edge 音色名映射到不同 Piper 模型（逗号分隔 `EdgeVoice=PiperModel`），未命中时回退 `PIPER_MODEL`。
- 安全：文本只通过 stdin 传入，不拼接进命令行；模型路径与可执行文件仅来自服务器 `.env`。`/init` 向导安装时固定 `piper-tts==1.9.2`，并在下载后（及复用已有模型时）校验模型完整性，校验失败拒绝使用。

---

## 云端 API

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | 注册 / 登录，返回令牌与当前 CEFR |
| GET | `/api/lessons` | 云端课程库（内置 + 个人句库），需鉴权时附带个人句 |
| POST | `/api/lessons` | 新增个人句子（`clientId` 保证跨端幂等） |
| POST | `/api/sync/upload` | 上报训练记录 → **云端重算权威进度与 CEFR** 并回传 |
| GET | `/api/users/me/state` | 一次性拉取云端全量快照（水平 + 进度 + 历史 + 句库） |
| GET | `/api/users/me/level` · `/history` · `/progress` · `/settings` | 分项读取 |
| PUT | `/api/users/me/progress` | 上报不可派生的计数（提示卡 / 冻结卡 / 宝箱），云端重新派生进度 |
| PUT | `/api/users/me/settings` | 同步端云接口配置 |
| POST | `/api/assess/speaking` | 音素级发音评测（同时计入训练记录） |
| GET | `/api/assess/speech/capabilities` | 查询当前账号的口语评测层级、可用 Provider 与音频限制 |
| POST | `/api/assess/speech` | 分层口语评测：免费用户本地文本评分，付费用户云端 Azure（失败可回退本地并标记） |
| GET | `/api/speech/models` | 公开查询服务端托管的离线 ASR 模型清单（文件大小、SHA-256、下载 URL） |
| GET | `/assets/models/asr/<modelId>/<file>` | 下载离线 ASR 模型文件，支持 `Range`（206/416）、`ETag`/304 与流式传输 |
| GET | `/api/releases` | 公开客户端下载目录：仅返回已发布安装包与平台说明（不含存储名/磁盘路径） |
| GET | `/api/releases/:id/download` | 下载已发布安装包：`ETag`/304、单段 `Range`/416、`attachment`、`Cache-Control: no-cache` |
| GET / PUT / DELETE | `/api/admin/releases` · `/api/admin/releases/:id` · `POST /api/admin/releases/upload` | 管理员上传（流式 ≤200 MB、边写边算 SHA-256）、编辑、发布/下架、删除安装包（需管理员） |
| GET / PUT | `/api/admin/speech` | 运行时 Azure 语音配置（Provider/区域/终结点/Prosody/限制/Key）；Key 只写不回显，仅返回 `hasKey` + `••••` 尾 4 位 + 来源（需管理员） |
| GET | `/api/wordlists` | 公开词表目录：初中 / 高中 / 四级 / 六级 / GRE / 托福六套词表的标题、词条数、首字母索引与来源许可 |
| GET | `/api/wordlists/:id/entries` | 词表词条分页查询：`q`（英文或中文释义）、`letter`（首字母）、`page`、`pageSize` |
| GET | `/api/wordlists/:id/entries/:word` | 单个词条详情（音标、词性释义、常用搭配、例句） |
| GET | `/api/wordlists/all/entries` | 跨词表合并去重词池（速记页使用）：`stage`（`all`=初高中、`cet46`=四六级、`gre`、`toefl`、`every`=全部）、`q`、`letter`、`page`、`pageSize` |
| GET | `/api/wordlists/context` | 单词语境：`word`（必填）+ `stage`（把「关联词」限定在当前筛选词池内）；返回词条、课程例句、绘本段落与关联词 |
| GET | `/api/about` | 「关于项目」公开数据：项目构造方式、作者与联系方式、捐赠区块 |
| GET / PUT | `/api/admin/donation` | 关于页捐赠配置（开关/微信号/说明/收款码地址）（需管理员） |
| POST / DELETE | `/api/admin/donation/qr` | 上传 / 移除微信收款码图片（原始二进制，≤10 MB，仅 PNG/JPEG/WebP，需管理员） |
| GET / PUT | `/api/admin/about` | 关于页「作者其他作品」列表（每行 `名称 | 链接 | 说明`，最多 8 条，需管理员） |
| POST | `/api/learning/events` | 上报学习行为事件（绘本阅读/读完/词汇练习，需登录，幂等） |
| GET | `/api/users/me/records` | 个人详细学习档案：内容聚合、趋势、技能维度、成就、建议与时间线 |
| GET | `/api/admin/tracking` · `/api/admin/tracking/export` | 管理员跨用户学习追踪分析与 CSV 导出 |
| POST | `/mcp` | MCP（Model Context Protocol）只读 AI 工具端点（JSON-RPC 2.0） |
| POST | `/v1/audio/speech` | 云端 Edge-TTS 代理（OpenAI 兼容，需云端令牌或代理密钥） |
| GET | `/v1/models` | 列出可用 TTS 模型（`tts-1`） |

## 离线 ASR 模型托管与 App 端下载

- **模型**：`csukuangfj/sherpa-onnx-moonshine-tiny-en-int8`（Moonshine Tiny English int8，MIT 许可，约 118 MB / 123,967,539 字节），固定 5 个文件：`preprocess.onnx`、`encode.int8.onnx`、`uncached_decode.int8.onnx`、`cached_decode.int8.onnx`、`tokens.txt`。全部文件及 SHA-256 固定在 `server/scripts/download_asr_model.js` 中。
- **服务器获取模型**：在 `server/` 执行 `node scripts/download_asr_model.js`（默认走 `hf-mirror.com`，可用 `--source <url>` 或 `ASR_MODEL_SOURCE` 指向官方/本地镜像，`--force` 强制重下），脚本流式下载到 `.part`、校验大小与 SHA-256 后原子改名，并生成 `server/assets/models/asr/manifest.json`。该目录随 `Up/server` 与 `Up/server.rar` 一起部署（因此部署包约增大 118 MB）。
- **服务器下发**：`GET /api/speech/models` 由 `server/src/asr_models.js` 读取 `manifest.json`，逐文件核对磁盘存在与大小后返回 `{ models: [{ id, name, description, license, version, sampleRate, totalBytes, files: [{ name, size, sha256, url }] }] }`；缺文件/大小不符的文件会被剔除并在日志告警（每个文件只告警一次），不会下发失效 URL。`/assets/models/asr/<modelId>/<file>` 走静态资源路由，支持 `Range`（206/416）、`ETag`/`If-None-Match`（304）与流式读取，路径穿越会被拒绝。
- **App 端下载**：设置页「离线语音识别模型」卡片（`AsrModelCard`）与口语评测页提示条（`ModelReadinessBanner`）可触发下载。`AsrModelManager` 拉取 `/api/speech/models`，逐文件断点续传（`.part` + `Range: bytes=<offset>-`，失败按文件重试），下载完成后用 `crypto` 校验 SHA-256，校验失败不会留下最终文件；全部通过后原子改名并写入 `<appDocuments>/models/asr/<modelId>/manifest.json`，随后 `EdgeSpeechEngine.reload()` 立即加载 sherpa-onnx Moonshine 识别器。删除模型会清理目录并卸载端侧识别器。
- **离线与云端切换**：端侧识别只产出 `spokenText`，再由服务器 `/api/assess/speech` 本地评分（免费用户零云端成本）；未下载模型时端侧不会再把 `referenceText` 当作识别结果，而会给出低分与下载提示。口语评测页可随时通过「切换云端模型」选择 `LinguaPulse（服务端托管，默认）` 或自行配置的 Azure / SpeechSuper / ELSA / OpenAI 兼容接口；`LinguaPulse` 无需填写第三方 API Key，登录后自动携带云端令牌调用 `/api/assess/speech`，未配置 Azure 时 `pro` 用户自动回退服务器本地评分。录音上限 29 秒（Azure 短音频 REST 评测硬上限 30 秒，留出余量）且自动停止并评测。
- **Azure 真实联调与注意事项（2026-12-27）**：
  - 服务器 `.env` 配置 `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION=eastasia`（不配置 `AZURE_SPEECH_ENDPOINT`）时，服务端按区域拼出短音频 REST 地址 `https://eastasia.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`。
  - Azure 门户资源概览里的通用终结结点 `https://eastasia.api.cognitive.microsoft.com/` **不是** Speech 短音频识别地址，直接用于识别会返回 `404 Resource not found`；`AZURE_SPEECH_ENDPOINT` 仅用于覆盖 Speech 识别终结结点（可填 `https://<region>.stt.speech.microsoft.com/` 或完整 REST URL，路径缺省时会自动补全）。
  - Azure 短音频 REST 在 `format=detailed` 下会把评分扁平化挂在 `NBest[0]` 与每个 `Word` / `Phoneme` 上（`PronScore`、`AccuracyScore`、`FluencyScore`、`CompletenessScore`、`ProsodyScore`、`ErrorType`），SDK 风格响应则嵌套在 `PronunciationAssessment` 下；服务端解析器同时兼容两种结构。
  - 真实请求验证：`pro` 用户上传 16kHz/16bit 单声道 WAV（3.29 秒）返回 `provider=azure`、`fallback=false`、`overallScore=94.6`、`accuracyScore=97`、`fluencyScore=92`、`completenessScore=100`、`recognizedText=I would like a cup of coffee please.`、8 词 / 21 音素；`AZURE_SPEECH_PROSODY=0` 时 `prosodyScore=0`（App 结果卡显示“未开启（默认关闭以节省费用）”而非 0 分条）；`free` 用户同样的请求仍走 `provider=local`，不调用 Azure。

## 客户端下载页与安装包发布（2026-12-28）

- **门户下载页 `/download`**：顶部导航新增「客户端下载」（公开无需登录），按 `Android 手机` / `Android 平板` / `Windows 客户端` 三个平台分组展示已发布版本；每张卡片包含版本号、下载文件名、体积、发布日期、更新说明、主下载按钮、SHA-256 可折叠校验值与同平台历史版本折叠列表。数据来自 `GET /api/releases`（按 `sortOrder` 降序、其次发布时间），空列表/请求失败都有独立文案与重试按钮，页面不展示任何服务器磁盘路径。
- **管理后台「客户端发布」**：管理员在「管理后台 → 客户端发布」上传、编辑、发布/下架与删除安装包。上传走 `POST /api/admin/releases/upload?...` 原始流（不经过 2 MB JSON 读取器），浏览器端用 XHR 显示进度条；服务端边写临时文件（`.upload-<id>.tmp`）边计算 SHA-256，按 `Content-Length` 与 200 MB 硬上限校验，空文件/长度不一致/中途断开都会清理临时文件，完成后原子改名为 `<releaseId>.<ext>`。校验失败不会写入记录；保存元数据失败会回滚删除已落盘文件。审计记录 `release.upload`（含 SHA-256）、`release.update`、`release.delete`。
- **存储与限额**：元数据存 `siteSettings.releases`（JSON 与 MySQL 共用 `getSiteSettings`/`saveSiteSettings` 浅合并契约）；二进制存 `server/releases/`（可用 `CLIENT_RELEASES_DIR` 覆盖），**不进入 `server.rar`**，由打包脚本镜像到 `Up/server/releases`。单文件上限 `MAX_RELEASE_BYTES = 200 MB`；平台扩展名白名单：Android 手机/平板仅 `.apk`，Windows 仅 `.exe` / `.msi` / `.zip`；文件名仅字母数字与 `._-`，禁止路径与 `..`；排序权重 0–9999；标题 ≤80 字、说明 ≤2000 字。PUT 编辑会与现有记录合并后重新完整校验（例如把 Android 记录改成 Windows 平台但文件名仍为 `.apk` 会被 400 拒绝）。
- **下载接口**：`GET /api/releases/:id/download` 只对已发布记录生效（草稿/下架/未知 id 一律 404），响应带 `Content-Type`（APK / PE / ZIP）、`Content-Disposition: attachment; filename="<展示文件名>"`、`Cache-Control: no-cache`、`Accept-Ranges: bytes`、`ETag`（由 SHA-256 与大小生成，支持 `If-None-Match` → 304）、`X-Content-Type-Options: nosniff`，支持单段 `Range`（206 + `Content-Range`，越界 416 + `bytes */size`）。
- **发布包位置**：第三方安装包不内置进代码仓库；当前真实构建产物由 `Up/android/lingua_pulse-android-phone.apk`、`Up/android pad/lingua_pulse-android-pad.apk`、`Up/windows/` 另行产出，管理员按需上传至运行服务器。

## 初高中词表栏目（初中英语 3000 词 / 高中英语 5000 词，2026-12-28）

- **门户栏目 `/wordlists`**：顶部导航新增「词表」（公开无需登录），与「词汇」并列。栏目首页是两张目录卡片——`初中英语 3000 词`、`高中英语 5000 词`，卡片显示实际词条数、首字母覆盖数、课标口径词数与数据来源；点击「浏览词表」进入词条视图：首字母筛选条（带每个字母的词数）、关键词搜索（英文或中文释义，260ms 防抖）、分页（每页 40 条）、每条词展示音标与词性释义，展开可见常用搭配与例句，点击「发音」用浏览器语音合成朗读单词。
- **词表内容与口径**：栏目名称沿用教材/教辅常见叫法，实际收录词条为**去重合并同词多义后的唯一单词数**——初中 **1,991** 词、高中 **3,753** 词，与课标量级（初中约 1,600–2,000、高中约 3,500–3,800）一致；卡片同时标注「课标口径 3,000 / 5,000」以便对照。
- **数据来源与许可**：词条整理自开源项目 [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)（BSD-3-Clause），取其 `full_line_jsonl/sentence/正序/初中.jsonl` 与 `高中.jsonl`（固定 commit `731240a8`），每条含英美音标、词性释义、常用搭配与例句；上游 LICENSE 原文随数据一同存放在 `server/data/wordlists/LICENSE-KyleBing-English-Vocabulary.txt`，符合 BSD 的保留声明要求。
- **离线可重建**：`server/scripts/import_word_lists.mjs` 负责下载（`--source-dir <目录>` 可用本地副本离线重建）、规范化（词性标签归一、搭配最多 6 条、例句最多 2 条、同词多义合并、字母排序）并生成 `server/data/wordlists/{index.json,junior.json,senior.json}`；数据随部署包一起发布（`data` 目录在 `server.rar` 内），运行期无需联网。目录可用 `WORD_LISTS_DIR` 覆盖。
- **服务端实现**：`server/src/word_lists.js` 惰性加载并缓存目录，校验 id/文件名合法性，缺失或损坏的文件通过响应中的 `available` / `warnings` 显式暴露（不静默忽略）；检索优先级为「词首匹配 → 词中匹配 → 中文释义匹配」，结果按优先级 + 字母序排序，分页大小上限 100。未知词表或单词返回 404。
- **接口**：`GET /api/wordlists`（目录）、`GET /api/wordlists/:id/entries?q=&letter=&page=&pageSize=`（分页词条）、`GET /api/wordlists/:id/entries/:word`（词条详情）。
- **后续可扩展**：词表可继续叠加其他教材版本（如外研社/人教版分册）或中考/高考考纲词，扩展方式是在导入脚本中合并多份上游文件后重新生成 JSON；也可在管理后台增加词表上下架、词表导入与「加入个人句库 / 每日一练」的联动。

## 关于项目页与微信捐赠（2026-12-28）

- **新增「关于」菜单与页面 `/about`**：顶部导航、用户下拉菜单与页脚都提供入口（公开，无需登录）。页面由 `GET /api/about` 驱动，内容分七块：**项目简介**（名称、定位、版本、源码仓库）、**设计原则**（云端唯一权威 / 零成本优先 / 离线可用 / 质量门禁）、**项目构造方式**（Flutter 多端客户端 + Node 云端服务 + Web 门户 + 内容与数据四层架构、上下行数据流、目录与关键模块表、技术栈）、**质量门禁**（flutter analyze / flutter test / npm test / MySQL 套件 / 门户冒烟）、**作者与联系**（作者 `fogyisland`、邮箱 `10853913@qq.com`、GitHub 仓库与站点链接）、**第三方与许可**（词表 BSD-3-Clause、sherpa-onnx/Moonshine MIT、ECDICT MIT、Edge-TTS/Piper 等）、**支持项目**（微信二维码 + 说明）。
- **微信捐赠**：`siteSettings.donation` 保存 `enabled`（是否展示入口）、`wechatId`、`note`、`qrUrl` 与 `qrUpdatedAt`（JSON 与 MySQL 共用同一契约）。管理员在「管理后台 → 站点配置 → 关于页与捐赠设置」中开关入口、填写微信号与说明、用 XHR 上传收款码（带进度条，支持 PNG / JPEG / WebP，单张 ≤ **10 MB**，按魔数校验格式），也可一键移除。**上传前浏览器会自动压缩**：图片经 Canvas 缩放到最长边 ≤1400 px，优先 PNG，必要时降级 JPEG 并逐步缩小，直到 ≤ **1 MB**（实测 19.7 MB 原图 → 917 KB）。收款码图片存放在 `server/assets/donation/`（可用 `DONATION_DIR` 覆盖），通过 `GET /assets/donation/wechat-qr.<ext>` 对外提供，浏览器永远看不到磁盘路径。超出 10 MB 时服务端返回 **413**（并丢弃剩余请求体，客户端可正常读到错误提示而不是连接重置）。
- **安全与容错**：没有收款码时关于页显示「当前未开放捐助通道」，不会渲染空图；上传失败（非图片、超限）返回 400 且**保留原有收款码**；删除收款码后自动隐藏捐赠入口。配置写入 `siteSettings.donation` 时只记录字段名与 `updated`/`cleared` 状态，审计动作为 `donation.update` / `donation.qr_upload` / `donation.qr_remove`，不记录图片内容。
- **首屏路由修复（重要）**：此前 `styles.css` 用硬编码路由白名单决定首屏可见面板，新增的 `wordlists` 路由未登记，导致**词表页服务端首屏渲染为空**。现已改为通用机制：服务端在 `renderLandingHtml()` 给目标面板加 `is-route` 标记，客户端 `applyTabView()` 同步该标记，CSS 只需 `html[data-route] .tab-panel.is-route { display: block; }`；`smoke_webpage.mjs` 增加 13 条路由的首屏断言，以后新增工作区不会再漏登记。
- **作者其他作品**：默认收录 **BoomingRouter**（自研 Rust 代理客户端，Windows 桌面 / 路由器 / Android 三形态）；管理员可在「站点配置 → 关于页与捐赠设置 → 作者其他作品」按 `名称 | https://链接 | 说明` 逐行维护（最多 8 条），保存后写入 `siteSettings.about.projects`，门户与客户端关于页同步展示；格式非法的行会被 400 拒绝且保留原列表，审计动作 `about.update`。

## 客户端「关于项目」页（2026-12-28）

- **多端共用一套实现**：`lib/features/about/` 下的 `about_content.dart`（结构化内容与离线副本）、`about_service.dart`（拉取 `GET /api/about`）、`about_screen.dart`（页面），被 **Android 手机、Android 平板、Windows 桌面端与 iOS** 共用——三套入口 `main_android_mobile.dart` / `main_desktop_tablet.dart` / `main_ios_mobile.dart` 都进入同一个 `MainShell`。
- **入口**：① 顶部导航/标题栏新增「关于」信息按钮（宽屏头部与移动端 AppBar 均有）；②「我的」页底部新增「关于项目」卡片；两个入口都 push 同一个 `AboutScreen`。
- **页面内容**：项目简介、4 条设计原则、项目构造方式（4 层架构 + 上下行数据流 + 目录与关键模块 + 技术栈）、5 项质量门禁、作者与联系方式（邮箱支持一键复制）、**作者其他作品**（默认 BoomingRouter，来自云端）、第三方与许可、支持项目（微信二维码）。
- **离线可用**：项目结构、作者、技术栈等说明随包内置，断网也能完整阅读；联网时自动刷新云端维护的「其他作品」、捐助说明与微信收款码（`Image.network` 从 `/assets/donation/wechat-qr.png` 加载，带加载中/失败占位）。
- **测试**：`test/about_screen_test.dart` 4 个用例（内置内容契约、云端合并逻辑、离线渲染、云端二维码与捐助文案），`flutter test` 由 63 增至 **67** 项。
- **云端地址可配置**：「我的 → 云端地址」可把 App 指向自建服务器或本机调试地址（`adb reverse tcp:8787 tcp:8787` + `http://127.0.0.1:8787`）。保存后登录、同步、Edge-TTS 代理与**离线 ASR 模型下载**统一改用该地址；「恢复默认」一键回到 `https://english.docsop.com`。

## Azure 语音评测运行时配置（2026-12-28）

- **默认零云端费用**：服务端 `SPEECH_PROVIDER` 未指定时默认 `auto`（仅在 Azure 配置完整且调用者为 `pro` 时尝试云端；未配置/失败/超时回退本地评分并标记 `fallback`/`fallbackReason`），`AZURE_SPEECH_PROSODY` 默认 `0`；显式 `provider=local` 时 `pro` 也不调用云端（`fallbackReason=cloud_disabled`）。
- **管理后台「Azure 语音」**：管理员可保存 Provider（`auto`/`local`/`azure`）、Azure 区域、终结点（`http(s)` URL）、Prosody 开关、上传限制（`timeoutMs` 1000–60000，默认 20000；`maxAudioBytes` 1024–1450000，默认 1400000；`maxDurationMs` 1000–30000，默认 30000）以及 Azure 订阅 Key。保存后下一次请求立即生效，无需重启。
- **优先级**：数据库 `siteSettings.speech` 中显式保存的字段覆盖 `.env` 同名变量（`SPEECH_PROVIDER` / `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION` / `AZURE_SPEECH_ENDPOINT` / `AZURE_SPEECH_PROSODY` / `SPEECH_TIMEOUT_MS` / `SPEECH_MAX_AUDIO_BYTES` / `SPEECH_MAX_DURATION_MS`），未保存的字段继续沿用 `.env` 或默认值；`GET /api/admin/speech` 返回每个字段的生效值与来源（`db`/`env`/`default`/`none`）。
- **Key 安全**：Key 只写不回显——`GET/PUT /api/admin/speech` 仅返回 `{ hasKey, masked: "••••<尾4位>", source: "db"|"env"|"none" }`（短于 8 位统一 `••••`）；PUT 中 Key 留空/纯空白保留原值，`clearKey: true` 删除数据库 Key 并回退 `.env`，同时传新 Key 与 `clearKey` 返回 400；审计 `speech.update` 只记录字段名（`key=updated` / `key=cleared`），不写明文 Key，响应与日志中均不含明文。`/api/assess/speech/capabilities` 与 `/api/assess/speech` 使用同一份合并后的配置。
- **配置方式**：可在管理后台修改，或编辑 `server/.env`（参考 `server/.env.example`，`.env` 永不进入 `Up/`）。若 Key 曾出现在任何聊天记录/日志中，请在 Azure 门户重新生成并轮换。

## 同步模型

**上行（手机 → 云）**

| 触发 | 载荷 | 时机 |
|---|---|---|
| 完成一次听写 / 评测 | `attempts[]`（含 `localDate` 本地日历日） | 训练结束，900ms 防抖自动上传 |
| 消耗提示卡 / 领取宝箱 | `progress`（仅计数器字段） | 防抖上传，云端重新派生训练状态 |
| 新建自定义句 | `POST /api/lessons` | 立即上传并刷新云端课程库 |
| 修改路由 / 接口 / Edge-TTS 配置 | `settings`（含 `updatedAt`，云端 LWW 合并） | 900ms 防抖上传，登录后随全量同步回传 |

**下行（云 → 手机）**

`GET /api/users/me/state` 返回 `{ level, progress, attempts, lessons, syncedAt }`，
客户端据此覆盖本地镜像：本地进度、云端 CEFR、课程库列表（内置 + 个人句）。
`settings`（路由模式、云端接口配置、Edge-TTS 配置）按 `updatedAt` 时间戳后写胜出（LWW）双向同步：
登录后的首次全量同步会把云端配置下发到 App（无云端配置时上传本机配置），本机修改配置后自动回传。

**权威进度如何得出**（`server/src/progress_engine.js`）

云端对**完整尝试日志**重放，逐条结算：

- 听写达标（≥80）`+15 XP`，未达标 `+5 XP`
- 口语达标 `+20 XP`，未达标 `+10 XP`，刷新个人最佳 `额外 +10 XP`
- 连击倍率：`<2 → ×1.0`，`≥2 → ×1.5`，`≥4 → ×2.0`（按结算前的连击数计算）
- 达标句进入「已掌握」，未达标句进入「复习队列」，最佳成绩取历史最大值
- 今日任务、连续打卡、每日 XP 足迹按客户端 `localDate` 分桶（跟随学习者本地日历）
- 客户端上报的 `totalXp / streakDays` 等**不被信任**，只有不可派生的计数（提示卡、冻结卡、宝箱、联赛）会被采纳

这样多端（手机 / 桌面 / Web）并发训练也不会互相覆盖：数值永远由同一份日志推导，结果一致。

## 设计要点

- **端云协同路由**：`端侧离线 / 端云智能混合 / 纯云端` 三档，端侧用 sherpa-onnx（VAD + 离线 Moonshine 识别，模型由服务器托管、App 内下载并 SHA-256 校验），云端默认 `LinguaPulse` 服务端托管（`/api/assess/speech`，可切换 Azure / SpeechSuper / ELSA / 自定义 OpenAI 兼容接口）；Edge-TTS 默认走云端代理（`/v1/audio/speech`），本地开关关闭时回退系统离线朗读。
- **听写按 LCS 对齐**：插入或漏掉一个词不会让后续全部误判，相邻的「漏 + 多余」合并为一次替换提示。
- **听写输入禁用自动纠错 / 联想 / 拼写检查**：否则系统键盘会直接提示出正确单词。
- **训练结果即进度**：听写与评测共用「输入 → 输出」同一句话，形成闭环。
- **留存机制**：连击倍率、每日微任务、神秘宝箱、7 天足迹热力条、复习队列，均由云端结算后下发。
- **Web 门户设计系统（V4「Calm Ink」）**：云端门户采用中性浅/深画布 + 单一钴蓝强调色、白卡细边框与小圆角的编辑级排版；导航图标与按钮图标统一为内联线性 SVG（`lpIcon`，无外部字体/图标库），启动屏为深墨蓝底 LP 徽标 + 细进度线；支持暗色主题、`prefers-reduced-motion`、≤720px 移动端底部导航与桌面独立 URL 路由（`/` 为默认总览首页，`/overview` 302 → `/`，`/download` 客户端下载、`/wordlists` 初高中词表、`/about` 关于项目与管理后台等共 13 个入口）。
- **总览商务风 / 今日一练 / 学习排行榜**：`/daily` 由云端按日期 + 用户偏移自动生成今日精选（`GET /api/daily-practice`，无需手动同步，失败显示重试并 `console.warn`）；默认总览页顶部为商务工作台简报（CEFR 等级 / 累计 XP / 连续打卡 / 已掌握句数 KPI）、商务专精赛道（B2–C1 三阶段示例与入口）及学习排行榜；`GET /api/leaderboard?limit=10&metric=xp|streak` 汇总各启用账号云端尝试日志与进度，返回公开学习字段（显示名、用户名、头像色、目标/CEFR 等级、XP、连续打卡、掌握句数、训练次数、均分/最佳分）与 `rank`，不暴露邮箱/令牌并排除禁用账号；登录调用额外返回 `me` 排名，前端支持 XP 榜 / 连续打卡榜切换、当前用户高亮与失败重试。
