# 客户端平移清单：Flutter → WPF / Rust

> 目标：Windows 桌面端双原生实现（WPF + Rust/egui），功能最终对齐 Flutter 版。
> 本文档是跨会话推进的总清单：每完成一项，勾选并注明 commit。

## 背景与决策

- 三端现状：Flutter 覆盖 Android 手机 / Android 平板 / Windows（`main_desktop_tablet.dart`）。
- 为什么新增双端：见 MEMORY §6.41 后的讨论——Rust 引擎税可省 40–100MB，但 egui 移动端不成熟，
  故 Flutter 保留移动端，桌面端由 WPF（生态成熟）与 Rust（内存/体积最优）并行试点。
- **共享逻辑下沉原则**：NW 听写对齐、FSRS 调度等算法已在 Flutter 端各写一份；
  三端并存时新客户端优先调用 server API，避免第三份实现。已下沉：无。候选下沉：
  `/api/daily-practice`（FSRS 队列）、`/api/scenes/:id/evaluate`（对齐打分）。

## Flutter 功能盘点（平移对象）

### features/（UI 层，8 模块）

| 模块 | 关键文件 | 行数 | 平移优先级 |
|---|---|---|---|
| splash | splash_screen.dart | 202 | P0（入口） |
| home | home_screen + 17 widgets（今日英雄/每日练习/成就/热图/周报…） | 2958 | P1 |
| dictation | dictation_screen + studio_player/result_card/transcript_card | 967 | **P0（核心）** |
| pronunciation | pronunciation_screen + studio/result/model_readiness | 1237 | P1 |
| library | library_screen(课程库) + word_sprint_view(词冲刺) | 1437 | P1 |
| scenes | scenes_catalog + scene_player（100 场景训练器） | 1704 | P2 |
| settings | api_settings + cloud_account/register/asr/tts cards | 1787 | P1 |
| about | about_screen + about_content | 1400 | P3 |

### core/services/（逻辑层，关键 12 项）

| 服务 | 行数 | 说明 | WPF/Rust 策略 |
|---|---|---|---|
| app_state.dart | 1105 | 全局状态机 | WPF: MVVM 状态服务；Rust: Arc<Mutex<AppState>> |
| config_repository.dart | 377 | 配置持久化 | 各端本地等价实现 |
| cloud_sync_service.dart | 327 | 云同步（登录/注册/上传/进度） | 直接复用同批 REST API |
| spaced_repetition.dart | 323 | **FSRS 调度** | 候选下沉 server；短期各端移植 |
| speech_audio_service_io | 328 | TTS 播放编排 | 服务端 Edge-TTS 代理 + 本地回退 |
| edge_speech_native_io | 135 | Edge 语音引擎原生桥 | 桌面端用服务端代理即可 |
| hybrid_speech_router | 166 | 本地/云路由 | 同上 |
| local_tts_service_io | 189 | 本地 sherpa TTS | Phase 后期（可选） |
| asr_model_manager_io | 393 | ASR 模型下载管理 | P2 |
| tts_model_manager_io | 419 | TTS 模型下载管理 | P2 |
| story_library_service_io | 337 | 绘本库 | P2（API 已有） |
| word_sprint_service | 186 | 词冲刺逻辑 | P2 |

### 客户端消费的 server API（已在 cloud_sync_service 等处验证）

```
POST /api/auth/register | /api/auth/login
GET  /api/site-info | /api/lessons | /api/scenes | /api/daily-practice
GET  /api/resources/stories
GET/PUT /api/users/me/settings | /api/users/me/state | /api/users/me/progress | /api/users/me/level
POST /api/sync/upload
POST /v1/audio/speech        （Edge-TTS 代理；preview=true 试听旁路）
POST /api/assess/speech      （发音评估）
```

## 阶段路线

### Phase 0 — 地基（本会话）

- [x] 工具链：dotnet SDK 8.0.418 ✅ / rustup 1.101.0 + cargo ✅
      （注意：旧安装残留 `~/.cargo/config.toml` 强制 gnu+mingw 已备份为
      `config.gnu-leftover.bak`，现用 msvc 默认工具链）
- [x] 平移清单文档（本文档）
- [x] `client-wpf/` 骨架：net8.0-windows 可编译窗口 + 服务器连通性检查（真实 HttpClient 逻辑）
      `dotnet build -c Release` 0 警告 0 错误（TreatWarningsAsErrors 开启）
- [x] `client-rust/` 骨架：eframe 0.38.1 窗口（App trait 用新版 `fn ui(&mut self, ui, frame)`，
      旧版 `update` 已改名）
      `cargo build` ✅ + `cargo clippy -- -D warnings` ✅
- [x] WPF/Rust 首次构建验证

### Phase 1 — 听写核心闭环（可跑 MVP）✅ 本会话完成

- [x] WPF：登录页（/api/auth/login，DPAPI 保护存 %APPDATA%\LinguaPulse\session.bin）→ 课程库
      （/api/lessons + 难度筛选）→ 听写工作室（播放/停止/输入 → LCS 对齐校验 → 四色 chips 结果卡
      + 译文/IPA 揭示、上一课/下一课）
      `dotnet build -c Release` 0 警告；`dotnet test` 8/8（DictationDiffTests）
- [x] Rust：同 scope egui 版（ureq 2 HTTP / rodio 0.23 播放 / keyring 3 存储；
      后台线程合成 TTS + mpsc 回传；CJK 字体注入 msyh.ttc）
      `cargo build` 0 警告；`cargo test` 11/11；`cargo clippy --all-targets -- -D warnings` ✅
- [x] 共用：两端的 API client + token 存储规范（WPF: DPAPI 保护；Rust: keyring crate）
- [x] E2E 真机冒烟（voice_e2e seed 8792）：WPF `D:\Temp\opencode\wpf_smoke`（SMOKE 8/8）+
      Rust `cargo run --example live_smoke`（SMOKE 8/8）——登录→42 课→TTS MP3→校验全链路
- [x] 关键决策：TTS 用 **MP3**（内置 Edge 路径只出 mp3/webm，Microsoft 端点拒 WAV/PCM；
      WPF MediaPlayer 与 rodio symphonia-mp3 均原生解码）；对齐算法 LCS 移植与 Dart 版
      逐行为一致（相邻 miss/extra 合并 substitution；accuracy = matched/(expected+extra)）

### Phase 2 — 学习主环

#### 2a · home 中枢 + 词冲刺 + 生词本云同步 ✅ 本会话完成

- [x] WPF（v0.3.0，六视图）：主页中枢（CEFR 等级卡 + 服务端策划的今日练习包 + 四入口）、
      词冲刺（词库筛选/搜索/换一批 40 词、TTS 发音、释义/短语/例句/语境揭示、三键自评 →
      本地 FSRS-lite 计划存 %APPDATA%\LinguaPulse\vocab_reviews.json）、生词本（浏览/标记掌握/
      刷新云端）；听写提交 → POST /api/sync/upload 上报 attempt + 错词/漏词自动 PUT 进生词本
      （代码拆 MainWindow.xaml.cs / .Studio.cs / .Sprint.cs 三个 partial，单文件 ≤300 行）
- [x] Rust（v0.3.0，五视图 egui）：同 scope——main.rs shell（状态/事件/spawn）+
      login/home/library/studio/sprint/wordbook 六个视图模块（每文件 ≤300 行）；
      api.rs 新增 level/daily_practice/word_entries/word_context/wordbook/put_wordbook/
      sync_upload + AttemptRecord::dictation（纯 std ISO 时间，Howard Hinnant civil 算法）
- [x] E2E 真机冒烟（voice_e2e seed 8792）：WPF 20/20 + Rust 20/20 ——
      wordbook 三条合并规则逐条验证（mistakes=max / lastAt=newer wins / mastered 吸收态）、
      嵌套响应形状（{wordbook:{words}}）、sync→level 闭环重导出（CEFR 随 attempts 增长）
- [x] 关键决策：词冲刺自评只进本地 FSRS-lite（Flutter 同构，云端只存生词本）；
      attempt mode 仅 dictation/pronunciation 两种（server 强制归一化，vocab 类不自造模式）

#### 2b · home 全卡片族 + 场景训练器 ✅ 本会话完成

- [x] WPF（v0.4.0，八视图）：主页新增学习数据卡（连续天数/总经验·今日 XP/联赛排名/连击）、
      每日任务（服务端派生 ✓ 标记）、12 周学习热图（GitHub 式五档绿色，云端 activityByDate）、
      最近学习时间线（mode/难度/得分/课文，全部来自 GET /api/users/me/history，零本地重推导）；
      场景训练器 = 目录（100 场景、难度筛选、云端进度徽标「✓ 已完成 · 均分」/「练习中 n/m」）
      + 对话播放器（NPC 双语台词 + TTS、三选一回应乱序呈现 best/ok/weak + 质量反馈、
      跟读打字强化 → LCS 校验 → attempt 上报 sentenceId `scene:{id}:{turn}`）
      （MainWindow 新增 .Scenes.cs / .Home.cs 两个 partial）
- [x] Rust（v0.4.0，七视图 egui）：同 scope——api.rs 新增 history/scenes/scene_progress/
      scene_detail + Scene* 模型族 + pub civil_from_days/days_from_civil；
      scenes_view.rs 目录+播放器（xorshift 乱序回应、跟读打字同通道上报）；home_view.rs 卡片族
      （84 格热图 hover 提示、任务行、时间线；UTC 日期基准与 attempt localDate 一致）
- [x] E2E 真机冒烟（voice_e2e seed 8792）：WPF 31/31 + Rust 31/31（重跑幂等）——
      场景目录/详情形状（best,ok,weak 有序）、进度重放 turnsDone 逐次 +1（probe 场景动态选
      未练 turn）、history 三任务派生/热图今日键/时间线 referenceText 全实证
- [x] 关键决策：场景训练走「听写式跟读」通道（mode=dictation + scene: sentenceId 前缀），
      服务端进度重放与 mode 无关 → 桌面端无需录音即可完整接入场景进度体系；
      热图/任务/连胜等卡片全部云端派生，客户端只渲染不重算

#### 2c · 发音评估（/api/assess/speech）✅ 本会话完成

- [x] WPF（v0.5.0，九视图）：发音评估面板——winmm waveIn 录音器
      （`Services/SpeechRecorder.cs` P/Invoke 零新依赖，16k/mono/16bit WAV、
      250ms×6 环形缓冲、30s 自动停止）；录音 + 跟读打字双通道提交
      （free 本地评分必需 spokenText，audioBase64 仅 paid+Azure 上传）；ELSA 式
      报告：总分 + 四 bar + 逐词红绿灯 + 弱音素 + coaching tip；示范朗读 TTS
      + 试听录音；capabilities 档位提示（MainWindow 新增 .Pronounce.cs partial）
- [x] Rust（v0.5.0，八视图）：cpal 直依赖（rodio 已在树，零新原生代码）——
      `recorder.rs`（f32/i16 双格式、线性重采样 48k→16k、WAV 44B 头、
      回调失败标志）+ pronounce_view.rs（录音 toggle、egui ProgressBar 四 bar、
      词红绿灯 chips、手写 base64 编码器）；api.rs 新增 speech_capabilities/
      assess_speech + Speech* 模型族（SpeechAssessRequest::transcribe 冒烟助手）
- [x] 服务端通道实证：POST /api/assess/speech 由服务端记 attempt
      （mode=pronunciation、sentenceId=custom）并重推导 CEFR level
      （total_attempts+1 实证）——桌面端不再走 /api/sync/upload 双报；
      free tier 音频被忽略 → 客户端仅在 tier=paid 时 attach 音频（省 1.4MB 流量）
- [x] E2E 冒烟：WPF 36/36 + Rust 36/36 SMOKE OK（重跑幂等）——capabilities
      形状、本地评分 8/8 词、词红绿灯、level 重推导、attempt 落 history
      （newest-first mode=pronunciation）
- [x] 单测：Rust +5（WAV 头/重采样/base64 标准向量/评分染色）→ 20/20

#### 2d · 绘本阅读器（/api/resources/stories 已有）✅ 本会话完成

- [x] WPF（v0.6.0，十视图）：绘本阅读馆（搜索 + iOS 分段控件难度筛选 + 主题下拉 +
      细线卡片目录）+ 阅读器（emoji 封面色块按级别染色、17px 大字号逐页排版、
      中文释义开关、逐句 🔊 TTS 朗读走 GetAudioForTextAsync 共享缓存）——
      Apple 极简 typography-first：无图片解码、零上传零本地重算
      （MainWindow 新增 .Stories.cs partial + SegmentItem 分段样式，App 品牌蓝改 #0071E3）
- [x] Rust（v0.6.0，九视图 egui）：同 scope——api.rs 新增 stories/story_detail +
      Story* 模型族（rename_all=camelCase）+ get_with_query；
      stories_view.rs 目录+阅读器（分段 pill、逐句朗读 request_audio_play）
- [x] E2E 冒烟（voice_e2e seed 8792）：Rust live_smoke +5 项（目录形状/列表精简/
      级别筛选/详情页序/id 防穿越）SMOKE OK；WPF xunit live smoke
      （StoriesLiveSmokeTests 4 项，服务器不在则自动 skip）12/12 通过
- [x] 设计决策：桌面端阅读器不渲染插画页（双端一致）——emoji 封面 + 纯排版阅读流，
      抛弃图片解码/缓存负担；服务端零改动（/api/resources/stories 公开端点直接复用）

### Phase 3 — 完整对齐

- [x] settings 全量（桌面合理子集，v0.7.0）：云账号注册（POST /api/auth/register，
      成功即自动登录）+ 修改密码（POST /api/users/me/password，令牌轮换即存）；
      Edge TTS 音色/语速（GET /api/voice-catalog 登录后 + PUT /api/users/me/profile
      preferredVoice 云端同步 + 本地持久化；语速 0.5–1.5× 走 /v1/audio/speech speed）；
      语音能力卡（/api/speech/capabilities）等价呈现服务端 ASR/TTS 档位——
      ASR 本地模型下载为 Flutter 专属，桌面端不做
- [x] about / 捐赠（GET /api/about + /api/donations/summary 公开端点，离线降级
      本地文案；每日任务/成就已在 Phase 2b home hub 覆盖）：双端 About 视图
      （项目/作者/支持项目/目标进度）
- [x] 打包（scripts/build_desktop_releases.ps1，质量门禁前置）：WPF→dotnet
      publish self-contained win-x64→Inno Setup installer.iss→
      LinguaPulse.Setup.v0.7.0.exe（48.8 MB，lzma2/max）；Rust→release 单
      exe→LinguaPulse.Rust.v0.7.0.zip（7.7 MB）；产物 build/releases/desktop/

## 构建命令（速查）

```powershell
# WPF
dotnet build client-wpf\LinguaPulse.Wpf.csproj -c Release

# Rust
cargo build --release --manifest-path client-rust\Cargo.toml

# Flutter 三端（参照 D:\Temp\opencode\rebuild_clients.ps1）
```

## 红线提醒

- 两端骨架均为**可编译的真实代码**，无 stub/TODO 占位。
- 每阶段完成：跑质量门禁（WPF: `dotnet build` 零警告目标；Rust: `cargo clippy -- -D warnings`）→
  `python scripts/copy-to-up.py`（如涉及 server）→ 提交推送 → 补 MEMORY。
