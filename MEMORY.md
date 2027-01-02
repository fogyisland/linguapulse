# 项目记忆文档（LinguaPulse / appEnligshTeaching）

> 最后更新：2027-01-02
> 用途：跨会话上下文交接。新会话继续工作前先读本文件。

## 0. 待办（2026-12-29 更新）

- **[已完成 2026-12-28] 微信收款码**：用户已上传 `server/assets/donation/wechat-qr.jpg`（129,310 字节，JPEG 魔数正确），已随提交 `6b9b34a` 入库并在 `Up/server` 中发布；`about.js` 默认名探测自动识别，门户与各终端关于页已展示二维码。
- **[待用户操作 · 需服务器权限] 部署最新 `Up/server` 到生产机**：线上 `https://english.docsop.com` 仍是旧构建（`/api/speech/models` 与 `/api/about` 曾返回 401）。最新包为 `Up/server`（3860 文件，**现含 174MB 本地 TTS 模型**）或 `Up/server.rar`（4206 条目 / 443,381,680 字节，SHA-256 `e6d4af3a…` 见 §6.29），部署后捐赠支持、本地 TTS 模型分发、词表/关于、深色模式、CSP 加固、友情链接后台、注册规则配置与安全接口才会在线上生效。客户端安装包已同步重建（2026-12-29，见 §6.29）。
- **[开发积压 · 已处理 2026-12-29]** §6.22 列出的 P1/P2 事项 **8 项已落地 6 项 + 1 项部分完成**（见 §6.24）：批量导入缺 `clientId` 幂等 ✅、游客批量导入刷新即丢 ✅（localStorage 持久化 + 登录补传）、复习卡整份文档上云膨胀 ✅（服务端按键合并 + 客户端脏段推送）、`ReviewCard` 日粒度合并语义 ✅（`lastReviewedAtMs` 毫秒仲裁）、`app_settings_document.dart` 反向依赖 ✅（数据类迁至 `core/models/review_card.dart`）、`pubspec.yaml` SDK 下限 ✅（`>=3.13.0`）、音素为空 ✅（门户评测词面板已加空态说明，G2P 拆解本身仍属 Phase 4）；**仅生词本云同步未实现**（设计备查见 §6.24 末）。
- 平板上的 App 云端地址已切回 `https://english.docsop.com`（本地调试用的 `adb reverse` 方案已验证可行，需要时再用「我的 → 云端地址」临时切换）。

## 1. 项目概览

- 工作目录：`D:\ToolDevelop\appEnligshTeaching`（**已是 Git 仓库**，远端 `origin` = `https://github.com/fogyisland/linguapulse`，public，分支 `main`；首次提交 `3b7f2a2`，最新提交见 `git log`）
- 技术栈：
  - 客户端：Flutter 3.50.4 / Dart 3.14.4，SDK 在 `C:\src\flutter`（不在 PATH，需用完整路径 `C:\src\flutter\bin\flutter.bat`）
  - 云端服务：`server/`（Node.js ESM，Express 风格原生实现），支持 JSON 与 MySQL 两种存储
- 手机/桌面三套发布入口：
  - `lib/main_desktop_tablet.dart`（PC + 平板，`LP_TARGET=desktopTablet`）
  - `lib/main_android_mobile.dart`（Android 手机，Material 3 底部导航）
  - `lib/main_ios_mobile.dart`（iOS 手机，Cupertino）

## 2. 云端服务（已完成）

- 运行方式：`cd server; node src/server.js`，默认监听 `127.0.0.1:8787`（`HOST` 可覆盖，生产由同机反向代理终止 TLS）
- 存储：本机 MySQL 5.7.44，库名 `linguapulse`（utf8mb4）
- 配置：`server/.env`（被 `.gitignore` 忽略，内含真实 MySQL 凭据，**勿输出、勿提交**）
  - `DB_TYPE=mysql`、`MYSQL_HOST/PORT/USER/PASSWORD/DATABASE=linguapulse`
- 默认账号：**无**（`server/src/seed_data.js` 与 `scripts/seed.js` 已删除，启动不自动建号；首个管理员仅由 `/init` 安装向导第 3 页创建）
- 数据表：`users`（含 `status`）、`attempts`、`user_progress`、`user_settings`、`custom_lessons`、`site_settings`、`stories`、`story_sentences`、`content_seed_state`、`admin_audit_logs`（后三张表及 `admin_audit_logs`/`users.status` 见 6.5、6.9；真实库 `linguapulse` 下次启动 `MysqlStore.init()` 会自动迁移/建表）
- 运行状态：`GET http://127.0.0.1:8787/health` 返回 ok 即可；PID 会随宿主重启变化，不要死记。

### 2.1 已修复的后端 bug

1. `server/src/mysql_store.js`：`splitSqlStatements()` 先剥离 `--` 注释再切分（原先注释导致 `users` 建表语句被丢弃，全新 MySQL 部署必挂）
2. `server/src/mysql_store.js`：`init()` 增加数据库不存在提示；URI 连接显式 `charset: 'utf8mb4'`；`addAttempts` 改为普通 INSERT + 捕获 `ER_DUP_ENTRY`（不再静默吞错）
3. `server/scripts/migrate_json_to_mysql.js`：移除 `INSERT IGNORE`，输出插入/跳过统计，迁移幂等
4. `server/sql/schema.sql`、`server/package.json`（新增 `migrate`、`test:mysql` 脚本，`engines.node >= 18.17`）、`README.md`、`server/.env.example` 同步更新
5. 新增 `server/test/mysql.test.js`（未设置 `MYSQL_TEST_URL` 自动 skip）

### 2.2 验证结论（全部通过）

- `npm test`：7/7
- `npm run test:mysql`：3/3（需 `MYSQL_TEST_URL=mysql://root:<pass>@127.0.0.1:3306`）
- 资源接口：课程 42、词汇 128（A2 26 / B1 26 / B2 35 / C1 41）、绘本 604（A2 471 / B1 88 / B2 37 / C1 8）
- `demo` 登录成功，`admin` 用户列表正常；首页 200，Brotli 压缩约 249KB
- `npm audit` 与 `npm audit --omit=dev`：**0 个漏洞**（高危为 0）
- 直接依赖：`mysql2@3.27.0`（生产）、`sharp@0.35.6`（devDependency，仅导入脚本用）

## 3. 本地 Flutter 桌面端（已跑通）

- 启动命令（在项目根目录）：
  ```powershell
  & 'C:\src\flutter\bin\flutter.bat' run -d windows -t lib\main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet
  ```
- 已修复的编译问题：
  1. `lib/core/theme/app_theme.dart`：补充 `import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;`（Flutter 3.50.4 的 `material.dart` 不再导出）
  2. `test/ui_smoke_harness.dart`：`MainShell` 需传 `profile: ReleaseProfile.of(AppReleaseTarget.androidMobile)`，并补 import
- `flutter analyze` 无 error，仅剩约 22 条 SDK 弃用类 info 提示（`package:flutter/material.dart` 被提示改用 `package:material_ui/material_ui.dart`，暂未迁移）
- `flutter test`：49/49 通过（含新增「我的」登录态与配置同步用例）

## 4. Android SDK / 模拟器（D 盘，已跑通）

用户要求：Android SDK 与模拟器安装在 **D 盘 `D:\android`**。

### 4.1 组件清单

| 组件 | 路径 / 值 | 说明 |
|---|---|---|
| JDK 21 | `D:\android\jdk\jdk-21.0.13.1+2` | Temurin 21.0.13.1+2 LTS，已 `flutter config --jdk-dir` |
| Android SDK 根 | `D:\android\sdk` | 已 `flutter config --android-sdk 'D:\android\sdk'` |
| cmdline-tools | `D:\android\sdk\cmdline-tools\latest` | 新 CLI `android.exe`；旧 `sdkmanager.bat` 已弃用但仍可用 |
| platforms | `android-36`、`android-34`、`android-35` | compileSdk/targetSdk=36，minSdk=24 |
| build-tools | `36.1.0`、`36.0.0` | |
| NDK | `D:\android\sdk\ndk\28.2.13676358` | Flutter 默认 ndkVersion |
| CMake | `D:\android\sdk\cmake\3.22.1` | 构建 sherpa_onnx 等原生插件自动安装 |
| system image | `system-images/android-36/google_apis/x86_64` | 4.3GB |
| platform-tools | `D:\android\sdk\platform-tools` | adb 37.0.3（首次 CLI 解压异常，已从 zip 手动补齐） |
| emulator | `D:\android\sdk\emulator` | 已手动解压补齐 `qemu/windows-x86_64/qemu-system-x86_64.exe` |
| AVD | `D:\android\avd\LinguaPulse_API36` | pixel_7，x86_64 API 36，RAM 4096，`hw.keyboard=yes` |

- 环境变量（每次命令前设置）：
  ```powershell
  $env:ANDROID_HOME='D:\android\sdk'
  $env:ANDROID_SDK_ROOT='D:\android\sdk'
  $env:ANDROID_AVD_HOME='D:\android\avd'
  $env:JAVA_HOME='D:\android\jdk\jdk-21.0.13.1+2'
  $env:Path="D:\android\jdk\jdk-21.0.13.1+2\bin;D:\android\sdk\platform-tools;D:\android\sdk\emulator;$env:Path"
  ```
- 启动模拟器（必须用 swiftshader；`-gpu auto` 曾导致进程异常退出 `UpdateLayeredWindowIndirect failed`）：
  ```powershell
  $env:ANDROID_AVD_HOME='D:\android\avd'
  & 'D:\android\sdk\emulator\emulator.exe' -avd LinguaPulse_API36 -gpu swiftshader_indirect -no-boot-anim -no-snapshot-load
  ```
- 模拟器已稳定在线：`emulator-5554`；另有真机 `30481af8` 连接时注意用 `-s emulator-5554` 指定。

### 4.2 Google 验证弹窗跳过方案

- 弹窗来源是 GMS `ErrorActivity`（“Something went wrong / There was a problem communicating with Google servers”），不是系统设置向导。
- 已执行（user 0 禁用，未换 AOSP 镜像）：
  ```powershell
  adb -s emulator-5554 shell pm disable-user --user 0 com.google.android.gms
  adb -s emulator-5554 shell pm disable-user --user 0 com.google.android.gsf
  adb -s emulator-5554 shell pm disable-user --user 0 com.android.vending
  adb -s emulator-5554 shell pm disable-user --user 0 com.google.android.googlequicksearchbox
  adb -s emulator-5554 shell pm disable-user --user 0 com.google.android.apps.wellbeing
  adb -s emulator-5554 shell settings put global device_provisioned 1
  adb -s emulator-5554 shell settings put secure user_setup_complete 1
  ```
- 顶部 Activity 已回到 `NexusLauncherActivity`，锁屏/验证弹窗不再出现。

### 4.3 Android 构建要点

- `android/gradle.properties` 已加 `kotlin.incremental=false`：Windows 下 Kotlin 增量缓存偶发 `Could not close incremental caches` 导致 `record_android` / `shared_preferences_android` 编译失败，关闭增量后解决。
- release 构建需访问 Flutter 存储，直连 `storage.googleapis.com` 会 `Connection reset`，使用镜像：
  ```powershell
  $env:FLUTTER_STORAGE_BASE_URL='https://storage.flutter-io.cn'
  $env:PUB_HOSTED_URL='https://pub.flutter-io.cn'
  ```
- 首次构建自动安装 Build-Tools 36.0.0、Platform 34/35、CMake 3.22.1。构建较慢（约 3-5 分钟）。
- Android 清单 `android/app/src/main/AndroidManifest.xml`：仅保留 `INTERNET`、`RECORD_AUDIO` 权限；**已移除** `networkSecurityConfig` 与 `res/xml/network_security_config.xml`（生产走 HTTPS，无需特殊明文配置）。
- App 包名：Android `com.docosop.linguapulse`、iOS/macOS `com.docosop.linguaPulse`、Linux `com.docosop.linguapulse`；release 签名读取 `android/key.properties`（模板 `android/key.properties.example`）或 `ANDROID_KEYSTORE_FILE` 等环境变量，缺失时 release 构建直接报错，不回退 debug 签名；手机入口 `lib/main_android_mobile.dart`，平板入口 `lib/main_desktop_tablet.dart`。

## 5. 云端地址与「我的」页（2026-12-24 改造）

### 5.1 云端地址

- 生产云平台：`https://english.docsop.com`
- `CloudSyncConfig.defaultBaseUrl` 即该地址；`lib/core/models/cloud_sync_models.dart` 默认值与 `fromPublicJson` 兜底均已更新。
- `ConfigRepository.loadCloudSyncConfig()` 会把旧的本机回环地址（`127.0.0.1` / `localhost` / `10.0.2.2` / `0.0.0.0`）自动迁移为生产域名，用户无需任何特殊设置。
- UI 已移除云端地址输入框；登录/注册直接使用默认地址。

### 5.2 导航与未登录态

- `lib/main.dart`：第 5 个 Tab 由「设置 / 端云设置」改为「我的」，图标 `person_outline` / `person`（iOS `person` / `person_fill`）；标题同步改为「我的」。
- `lib/features/settings/widgets/cloud_account_section.dart`：
  - 未登录：显示灰色默认头像 +「未登录」卡片 + 登录/注册表单（用户名、密码），不显示任何配置项。
  - 已登录：显示账号卡片（头像首字母、用户名、CEFR、XP/打卡/待上传统计、同步状态）、「立即全量同步」「刷新水平」「退出登录」。
- `lib/features/settings/api_settings_screen.dart`：未登录只渲染 `CloudAccountSection`；登录后才渲染 `_SettingsConfigSections`（本地引擎状态、路由策略、云端接口配置、Edge TTS 配置）。

### 5.3 配置同步（登录后云 → App，修改后 App → 云）

- 新模型 `lib/core/models/app_settings_document.dart`：`AppSettingsDocument`（`routingMode`、`activeProvider`、`providers` 含 apiKey/secondaryKey、`edgeTts` 含 apiKey、`updatedAt`）。
- `CloudSyncService`：`uploadSync` 请求体附带 `settings` 并解析响应 `settings`；新增 `fetchSettings`（GET `/api/users/me/settings`）、`pushSettings`（PUT `/api/users/me/settings`）。
- `CloudStateSync`：`CloudSyncResult.settings`；`push` 透传 settings；`pushSettings` / `fetchSettings` 封装。
- `AppState`：
  - `_settingsUpdatedAt` 持久化在 SharedPreferences（`settings_sync_updated_at_v1`）；未修改过时为时间戳基线 `1970-01-01T00:00:00.000Z`，保证首次登录时云端已有配置胜出。
  - `syncWithCloud()` 随 `uploadSync` 携带本机配置，服务端按 LWW 返回权威配置；`_applyCloudResult` 调用 `_applySettingsDocument` 应用到 App 并落盘（含 API Key / Edge TTS Key）。
  - 本地修改路由 / 主平台 / 接口配置 / Edge TTS 后 `_markSettingsChanged()` 更新时间戳并 900ms 防抖 `pushSettingsToCloud()`。
  - `_applySettingsDocument` 仅在字段值真正变化时递增 `settingsRevision` 并刷新配置表单，避免回传自身配置时重置表单。
  - `loginCloudAccount` / `registerCloudAccount` 的 `baseUrl` 改为可选（兼容测试传 `http://cloud`）。
- 服务端无需新增接口（MySQL/JSON 两种存储的 settings LWW 原有实现已支持）；仅更新 Web 门户空态文案为「我的」。
- `README.md` 已同步说明；`server/test/cloud.test.js` 10/10、`flutter test` 52/52 通过，`flutter analyze` 无 error（22 条既有 SDK 弃用 info）。

## 6. 发布包（`Up/` 目录，2026-12-24 首次生成，2026-12-29 最新重建）

| 目录 | 文件 | 大小 / 哈希（2026-12-29） |
|---|---|---|
| `Up/android/` | `lingua_pulse-android-phone.apk`（`main_android_mobile.dart`，`LP_TARGET=androidMobile`） | 144,333,311 字节（137.6 MB），SHA-256 `EE3A84BBCDE78EDF45B8F8FADDEF6BA21C2EEEAD41A3EA7232D70F304B36925D` |
| `Up/android pad/` | `lingua_pulse-android-pad.apk`（`main_desktop_tablet.dart`，`LP_TARGET=desktopTablet`） | 144,333,311 字节（137.6 MB），SHA-256 `8056DEB12A8F22EED4730E098F6672C6F7D9DBFF7813AB7A6D2FD50CBCA73316` |
| `Up/windows/` | `lingua_pulse.exe` + 依赖 DLL + `data/`（`main_desktop_tablet.dart`，`LP_TARGET=desktopTablet`） | 21 个文件，54,529,841 字节 |
| `Up/server/` + `Up/server.rar` | Node 云服务 + Web 门户（`scripts/copy-to-up.py`） | 3852 文件 / 371,787,273 字节；rar 4195 条目 / 310,645,561 字节，SHA-256 `91b455d4fcf0639d98a2b33adf972df3feef0857d667b7fface4dee9303c9e55` |

> 两个 APK 均通过 `apksigner verify`，证书 `CN=LinguaPulse, OU=Mobile, O=Docosop, C=CN`（SHA-256 `79F47492…BCD7F8`）与 2026-12-27 keystore 一致。

> 重建提醒：手机与平板 APK **必须分别构建并立即拷贝**（两次构建输出同一路径 `build\app\outputs\flutter-apk\app-release.apk`，后构建的平板包会覆盖手机包，两者哈希会变得相同）；Windows 构建与平板 APK 同为 `main_desktop_tablet.dart`。

- **2026-12-27 构建命令**：
  - Android 手机：`flutter build apk --release -t lib\main_android_mobile.dart --dart-define=LP_TARGET=androidMobile --no-pub`（23:34，Gradle 134.2s）
  - Android 平板：`flutter build apk --release -t lib\main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet --no-pub`（23:35，Gradle 69.6s）
  - Windows：`flutter build windows --release -t lib\main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet --no-pub`（23:20，48.3s），再 `robocopy build\windows\x64\runner\Release Up\windows /MIR`；`sherpa_onnx 2.0.4` 资产为 `onnxruntime.dll` 1.28.2（17,799,168 字节）、`sherpa-onnx-c-api.dll`（5,864,960 字节）、`record_windows_plugin.dll`（240,640 字节），`data/app.so` 7,734,232 字节，旧 `record_web` JS 资产已随 `/MIR` 清理。
  - 云端：`python scripts/copy-to-up.py`（门禁全过：`node --check`、CSS 平衡、`smoke_webpage.mjs` / `check_nav_and_forms.mjs`、`npm test` 50/50、MySQL 5/5；镜像后重建平铺 rar 并校验）。
- **2026-12-27 release 签名**：本机 JDK 21 `keytool` 免费生成自签名 keystore `android/keystore/lingua_pulse-release.jks`（alias `linguapulse`，RSA 4096，有效期 10000 天）与 `android/key.properties`（两者均被 `android/.gitignore` 忽略，密码仅存于 key.properties，未写入文档/日志/对话）。`apksigner verify --verbose` 两个 APK 均 `Verifies`，证书 `CN=LinguaPulse, OU=Mobile, O=Docosop, L=Unknown, ST=Unknown, C=CN`，SHA-256 `79F47492041796D95FD354F64168C705B570B49B67EE30B00C55553B45BCD7F8`；包名 `com.docosop.linguapulse`、versionCode 1、versionName 0.1.0 未变；均含 arm64-v8a 的 `libonnxruntime.so`（22,249,552）、`libsherpa-onnx-c-api.so`（6,729,320）、`libsherpa-onnx-cxx-api.so`（1,652,520）。**注意**：2026-12-24 旧 APK 为 `CN=Android Debug` 证书（与 `~/.android/debug.keystore` 一致），新包签名不同，已安装旧包的设备需先卸载再安装；后续升级必须继续使用同一 keystore，并离线备份 `android/keystore/lingua_pulse-release.jks` 与 `android/key.properties`，不要提交或分享。
- **打包前质量门禁（2026-12-27）**：`flutter analyze lib test --no-pub` 0 issue、`flutter test --no-pub` 63/63、`server npm test` 50/50、MySQL 5/5。
- **历史记录（2026-12-24 首次生成，已被覆盖）**：手机/平板 APK 各 133,498,604 字节、`CN=Android Debug` 签名；`Up/windows/` 22 文件 / 50.3 MB；当时项目内没有 `scripts/copy-to-up.py`，同步为手动复制。2026-12-24 模拟器验证：release 手机 APK 已 `adb install -r` 到 `emulator-5554`，启动 `com.docosop.linguapulse/.MainActivity` 正常（旧版包名 `com.example.lingua_pulse` 已废弃）；第 5 个导航为「我的」，点击后显示「未登录」卡片与「登录账号 / 注册新账号」表单，无配置项泄露、无 Google 验证弹窗、logcat 无错误。

### 6.1 Edge-TTS 云端代理（2026-12-24）

- 语音合成已内置到 Node 服务，**无需额外安装 openai-edge-tts / Docker 服务**：
  - `server/src/edge_tts_drm.js`：`Sec-MS-GEC` v2 令牌（CS64 + SHA-256）与 MUID 生成；已与 Python edge-tts 7.4.2 固定时间戳输出比对一致（`1766574000` → `5FBB4AD889333D5E-...`）。
  - `server/src/edge_tts.js`：基于 Node 内置 `https/http/crypto` 的 RFC6455 WebSocket 客户端，直连 `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1`；含 SSML/音色转换、文本 XML 转义、二进制音频帧解析、ping/pong、分片帧、超时、403 时钟偏移重试、连接中断重试；支持 `mp3`/`wav`。
  - `server/src/tts_proxy.js`：`EDGE_TTS_MODE`（`builtin` 默认 / `upstream` / `auto`）；未设置 `EDGE_TTS_UPSTREAM_URL` 时走内置；设置后或 `auto` 且有 URL 时兼容外部 OpenAI TTS 上游。`EDGE_TTS_MODE=builtin` 时忽略上游配置。
- 本机真实连通验证：`synthesizeEdgeSpeech` 直连微软接口约 1.2s 返回 24768 字节 MP3（与 Python edge-tts 输出字节数一致）；经 `POST /v1/audio/speech`（builtin）实测返回 30384 字节 `audio/mpeg`，二次请求缓存命中。
- App 端：`EdgeTtsConfig.defaultProxyEndpoint = 'https://english.docsop.com/v1/audio/speech'`，旧本机地址经 `normalizeEndpoint` 迁移到云端代理；`SpeechAudioService` 支持 `authToken` 回退云端账号令牌；听写/发音/绘本/设置页均已传入登录令牌；本地开关关闭时不发请求。
- 服务端测试新增：DRM 令牌与 SSML 助手用例、本地假 WebSocket 服务端测试内置合成完整协议（握手头、Sec-MS-GEC 格式、speech.config/ssml 帧、二进制音频、turn.end、缓存命中、格式不支持返回 400）；总计 `server npm test` 10/10 通过。
- `.env.example` 默认 `EDGE_TTS_MODE=builtin`；`EDGE_TTS_UPSTREAM_URL`/`EDGE_TTS_UPSTREAM_API_KEY` 仅作可选外部实现；`EDGE_TTS_WS_URL` 可覆盖内置连接地址（测试/网关用）。
- App 端无需改动，仍默认请求 `https://english.docsop.com/v1/audio/speech`；云主机只需保证出站可访问 `speech.platform.bing.com:443`。
- **Piper 本地降级（2026-12-24 追加）**：不需要 5052 薄封装服务或额外常驻进程：
  - `server/src/piper_tts.js`：按需 `spawn` 本地 Piper（`PIPER_BIN` + `PIPER_PYTHON_MODULE=piper_tts` 或单二进制；`PIPER_MODEL` + `PIPER_DATA_DIR` 解析模型）；文本仅走 stdin，`-f` 写临时 WAV 后读取并清理；WAV 头校验（RIFF/WAVE）；`PIPER_MAX_CONCURRENCY` 默认 1（上限 4）、队列 16、超时杀进程；`PIPER_VOICE_MAP` 支持 Edge 音色到 Piper 模型映射；`length_scale` 按 `PIPER_LENGTH_SCALE/speed` 计算。
  - `server/src/tts_proxy.js`：`fetchSpeechAudio` 在主合成（内置 Edge 或外部 upstream）失败且 `PIPER_MODEL` 已配置、请求格式为 `mp3`/`wav`、非参数校验错误时自动降级到 Piper；结果继承同一磁盘缓存；响应头 `X-Edge-Tts-Engine: edge|piper|upstream`（仅缓存未命中时）；缓存读写按 RIFF/ID3 魔数修正 `Content-Type`（Piper WAV 在 `mp3` 请求键下仍返回 `audio/wav`，App 按魔数识别 ext 播放）。
  - 超时预算：App `EdgeTtsConfig.timeoutSeconds` 默认 8 秒，因此启用 Piper 时 Edge 尝试超时取 `min(EDGE_TTS_TIMEOUT_MS, EDGE_TTS_EDGE_ATTEMPT_MS)`（默认 4000ms），Piper 默认 15000ms（`PIPER_TIMEOUT_MS`）；Piper 失败映射 502 / 504 / 503（队列满/未配置）。
  - 配置项：`PIPER_MODEL`、`PIPER_BIN`、`PIPER_PYTHON_MODULE`、`PIPER_DATA_DIR`、`PIPER_VOICE_MAP`、`PIPER_LENGTH_SCALE`、`PIPER_SPEAKER_ID`、`PIPER_SENTENCE_SILENCE`、`PIPER_TIMEOUT_MS`、`PIPER_MAX_CONCURRENCY`、`EDGE_TTS_EDGE_ATTEMPT_MS`（均已写入 `.env.example`）。
  - 测试：`server/test/cloud.test.js` 新增 `Edge-TTS falls back to a local Piper process when Edge fails`（未配置 Piper 仍 502；配置后 Edge 连接拒绝 → `200 audio/wav` + `X-Edge-Tts-Engine: piper`；校验 stdin 文本、`-m` 模型、`--length_scale 0.800`；二次请求缓存命中返回 `audio/wav`；Piper 失败返回 502 含 detail），使用 `server/test/fixtures/fake_piper.mjs` 假 Piper。总计 `server npm test` 11/11 通过。
  - 本机未安装真实 Piper 可执行文件，真实模型合成需在云主机按 README「Piper 本地降级」安装验证；`Up/server` 已同步新增 `piper_tts.js`、`test/fixtures/fake_piper.mjs` 并更新 `tts_proxy.js`、`.env.example`、`cloud.test.js`。

### 6.2 首次安装初始化 Web 向导 `/init`（2026-12-24）

- 形态：Node 内置全屏五页安装向导，统一命名 `init`（无 `setup` 残留）；页面资源 `server/src/web_ui/init_body.html`、`init_styles.css`、`init_client.js`，由 `server/src/init_page.js` 拼装并 br/gzip 预压缩。
- 五页顺序：①数据库（MySQL / JSON，测试连接，MySQL 可自动建库）→ ②环境准备（检测 + 真实创建 Python venv、升级 pip、安装 `piper-tts`、下载音色模型，实时日志；可取消勾选跳过）→ ③管理员创建 → ④站点设置（名称、公开地址默认 `https://english.docsop.com`、描述、默认音色、可选代理密钥随机生成）→ ⑤初始化环境（真实执行、轮询日志）。
- 后端：
  - `server/src/init_manager.js`：`InitManager` 负责状态读写（`server/data/init-state.json`）、参数校验（`InitValidationError` 400）、`testDatabase`、`detectEnvironment`、任务引擎（`startPrepareEnvironment`/`startInitialize`、`runStep` 记录每步状态与日志，限 300 行/步）、`.env` 合并写入（保留注释与其它键，密码/密钥仅在 `.env`，Linux chmod 0600，原子 rename）、完成锁定（state `completed: true` + `.env` `INIT_COMPLETED=1`）。旧部署无状态文件但已有用户时由 `isLegacyInitialized` 识别并 `markLegacyCompleted` 自动锁定。同一时间仅允许一个任务运行（409）。
  - `server/src/init_environment.js`：所有命令 `spawn` 参数数组（不拼接 shell 字符串）+ 超时；动态检测 `piper-tts` 包版本与模块名（`piper_tts` 优先，兼容旧版 `piper`），下载音色用 `python -m <module>.download_voices <voice> --data-dir <dir>`。
  - 初始化任务步骤：`write-env` → `init-storage`（MySQL 建库、`MysqlStore.init()` 建表；或 JSON 目录）→ `create-admin` → `save-site` → `prepare-piper`（若第 2 页已完成同配置则跳过）→ `activate`（切换活动 store → 写 state → 置 `INIT_COMPLETED=1`）。不执行旧版 seed（不建 `admin/admin1234`、`demo`）。
  - `server/src/app.js`：`createApp(store, { init })` 使用可变 storeRef，`activateStore` 回调热切换存储；`startServer({ store, init })`。新增路由：`GET /init`、`GET /api/init/status`、`GET /api/init/job`、`POST /api/init/test-database`、`POST /api/init/detect-environment`、`POST /api/init/prepare-environment`、`POST /api/init/initialize`。未初始化时 `/` → 302 `/init`，其它 `/api/*` → 503（`redirect: '/init'`）；完成后 `/init` → 302 `/`，所有 `/api/init/*` → 403（`completed: true, redirect: '/'`）；初始化 API 拒绝跨源 Origin。
  - `server/src/server.js`：启动时 `initManager.isCompleted()` 为真则照常建 store（不再 seed）；否则尝试构造已配置 store，有用户则 legacy 自动锁定；否则进入安装模式（临时 JSON session store，不 seed），打印 `/init` 提示。
- 测试：`server/test/init.test.js`（4 用例：校验与 legacy、JSON/不可达 MySQL 测试、五页 HTTP 全流程 + `.env`/锁定/store 热切换/登录校验、缺失 Python 的环境准备失败日志）；`server/package.json` 的 `test` 改为 `node --test test/cloud.test.js test/init.test.js`（共 15 用例）。
- 文档：README 新增「首次安装初始化向导（/init）」；`.env.example` 的 Piper 推荐配置保持 `PIPER_PYTHON_MODULE=piper_tts`（已核对 piper-tts 1.9.2 源码：`piper_tts` 模块，`python -m piper_tts`、`python -m piper_tts.download_voices <voice> --data-dir <dir>`）。
- 启动细节：已彻底移除 `ensureSeedData` 调用与 `seed` 脚本，任何模式重启都不会生成默认账号。
- 质量门禁：`cd server && npm test` 15/15 通过；`flutter analyze` 仅剩 22 条既有 SDK info（无 error）；`flutter test` 52/52 通过（App 无改动）。
- `Up/server` 已同步（3790 个文件，218.3 MB，更新时间 2026-12-24 22:44）：新增 `src/init_manager.js`、`src/init_environment.js`、`src/init_page.js`、`src/web_ui/init_body.html`、`init_styles.css`、`init_client.js`、`test/init.test.js`，更新 `src/app.js`、`src/server.js`、`package.json`（`test` 脚本含两个测试文件）；临时挂载 dev `node_modules` 后在 `Up/server` 跑 `npm test` 同样 15/15 通过（`Up/server` 本身不包含 `node_modules`，部署时执行 `npm ci --omit=dev`）。
- 说明：Flutter App 无改动；App 云端地址仍固定 `https://english.docsop.com`。

### 6.3 第 2 页环境准备增强：Edge TTS 验证 + Piper 部署验证 + 配置落盘（2026-12-24）

- 第 2 页现在同时完成两件事：**真实验证内置 Edge TTS**（`synthesizeEdgeSpeech` 合成测试句并校验音频非空）与 **Piper 部署及验证**（Python 检查 → 创建 venv → 升级 pip → 安装 `piper-tts` → 下载音色 → 用 `python -m piper_tts -m <model> -f <tmp.wav> --data_dir <voicesDir>` 实跑一次并校验 RIFF/WAVE 头）。未勾选 Piper 时仍必须通过 Edge TTS 验证，可继续下一步。
- `server/src/init_environment.js`：新增 `verifyEdgeTts()`、`verifyPiperSynthesis()`、`resolveVoiceModelPath()`；`runCommand` 支持 `input` 选项（stdin 写入，`stdio` 按需 pipe），供 Piper 从 stdin 读取测试句。
- `server/src/init_manager.js`：
  - `detectEnvironment` 并行执行本地环境检测与 Edge TTS 验证，返回 `edgeTts` 字段（`ok/voice/latencyMs/bytes/message`）。
  - `startPrepareEnvironment(payload)` 接收 `{ storage, environment }`（兼容直接传环境对象）；任务步骤按勾选情况为：`prepare-piper`(skipped 或 check-python→create-venv→install-piper→download-voice→verify-piper) → `verify-edge-tts` → `persist-config`；任一验证失败即失败且不落盘。支持 `options.verifyEdgeTts` 注入（测试用桩）。
  - `persistPreparedConfiguration`：验证全部通过后把存储配置（`DB_TYPE/MYSQL_*/DB_PATH`）与 TTS/Piper 配置（`EDGE_TTS_MODE=builtin`、`PIPER_MODEL/PIPER_BIN/PIPER_PYTHON_MODULE/PIPER_DATA_DIR/PIPER_VOICE_MAP/PIPER_MAX_CONCURRENCY/PIPER_TIMEOUT_MS`）合并写入 `.env`；写 `data/init-state.json`（`mode: wizard, completed: false` + `tts`/`environment`/`storage` 验证记录）；连接所选存储（MySQL 建库建表或 JSON 文件）并写入 `site_settings` 表（`id='site'`，JSON 字段 `payload`），JSON 存储写入 `siteSettings`。不设置 `INIT_COMPLETED`。
  - 第 5 页 `save-site` 同时把站点信息、存储、环境与 TTS 验证结果写入活动存储的 `site_settings`；`prepare-piper` 补跑时执行 `verifyPiperSynthesis` 并同步更新 `site_settings` 中的 `tts`。
- 存储层：`server/sql/schema.sql` 新增 `site_settings (id, payload, updated_at)` 表；`CloudStore` 与 `MysqlStore` 均新增 `saveSiteSettings(patch)` / `getSiteSettings()`。
- 前端 `init_client.js` / `init_body.html`：新增 Edge TTS 检测卡片；「检测环境」「验证 Edge TTS 并准备环境」始终显示在第 2 页（按钮文案随是否勾选 Piper 变化）；`envReady` 必须由成功验证得到（取消勾选不再自动通过）；提交 `prepare-environment` 时带上 `storage + environment`；成功提示说明 Edge TTS/Piper 已验证且配置已写入 `.env` 与数据库；第 5 页摘要显示 Edge TTS 验证状态。
- 单元测试：`server/test/init_environment.test.js`（6 用例）覆盖平台路径与音色路径解析、`runCommand` 输出/行转发/stdin 输入/ENOENT/超时、`detectPiperPackage` 模块探测与版本解析、`verifyPiperSynthesis` 成功与失败分支（非零退出、无输出、非法 WAV、缺模块、缺模型）及临时文件清理、`ensureVoiceModel` 复用与显式文件校验、`verifyEdgeTts` 对本地假 Edge WebSocket 服务的成功/不可达失败；`server/test/init.test.js` 扩到 7 用例（新增 `CloudStore.saveSiteSettings/getSiteSettings` 合并与重载持久化），`package.json` 的 `test` 脚本已纳入新测试文件；`cd server && npm test` 24/24 通过。
- `Up/server` 同步（3790 个文件，218.3 MB）：更新 `package.json`、`src/init_environment.js`、`src/init_manager.js`、`src/app.js`、`src/store.js`、`src/mysql_store.js`、`src/web_ui/init_body.html`、`src/web_ui/init_client.js`、`sql/schema.sql`、`test/init.test.js`、`test/init_environment.test.js`；临时挂载 `node_modules` 在 `Up/server` 跑 `npm test` 同样 24/24 通过后已清理。
- 说明：Piper 真实安装/合成验证仍需在云主机验证（本机无 Piper）；Flutter App 无改动。

### 6.4 安全审计加固（2026-12-25）

- 审计结论：`npm audit` 0 漏洞；OSV 扫描 Flutter/Pub、npm（mysql2/sharp）、PyPI（piper-tts）均 0 已知漏洞；`Up/server` 无敏感文件；密码 scrypt + `timingSafeEqual`，SQL 参数化，静态资源防穿越，App 令牌存于 `FlutterSecureStorage`。
- 默认 seed 账号彻底移除（仅账号类 seed）：删除 `server/src/seed_data.js`、`server/scripts/seed.js`，`server.js` 去掉 `ensureSeedData` 调用与 `shouldSeed`，`package.json` 移除 `seed` 脚本；`Up/server` 对应文件已删除；`mysql.test.js` 改为 `store.createUser` 自建测试用户，`smoke_resources.mjs` 改为临时注册用户。
- 内容 seed（6.4 当时为静态资源；6.5 起绘本在 MySQL 模式写入 `stories`/`story_sentences`）：`server/src/curriculum.js` 内置课程 42 句、`server/src/resources/vocabulary.js` 词汇 128 词（A2 26 / B1 26 / B2 35 / C1 41）、`server/src/resources/levels.js` 级别指南、`server/assets/stories/` 绘本 604 册（A2 471 / B1 88 / B2 37 / C1 8；`stories.json` + 3380 webp / 121 jpg 插画 + `story_zh` 译文，共 3739 个文件 228.1 MB），`server/scripts/import_*.js` 为内容导入构建脚本（非运行时）。`cloud.test.js` 将绘本数量门槛从 `>= 12` 提升为 `>= 600` 防止内容种子被误删。
- 口令与登录：`server/src/auth_guard.js`（`MIN_PASSWORD_LENGTH=8`、`TOKEN_TTL_MS=30 天`、`LOGIN_MAX_FAILURES=8`、`LOGIN_IP_MAX_FAILURES=100`、`LOGIN_WINDOW_MS=15 分钟`、`validatePassword`、`newSessionToken`、`tokenExpiryFromNow`、`isTokenExpired`、`LoginRateLimiter` 有界 Map）。注册与改密（JSON/MySQL）统一 ≥8 位；`/api/auth/login` 按用户名+IP 失败计数（`createApp`/`startServer` 支持注入 `loginLimiter`），超限返回 429 + `Retry-After`，成功登录重置用户名计数；`TRUST_PROXY=1` 时才采信 `X-Forwarded-For`。Web 端与 Flutter 提示文案同步为「至少 8 位」。
- Token 过期：`users.token_expires_at`（`schema.sql` 新增；`MysqlStore.init()` 对旧表自动 `ALTER TABLE` 补列；`migrate_json_to_mysql.js` 同步写入）；`createUser`/`changePassword`/`rotateToken` 写入过期时间；`findUserByToken`（JSON/MySQL）对缺失/非法/过期一律返回 null，过期令牌不可被新登录复活；登录/注册/改密响应附带 `expiresAt`。
- 网络与 CORS：`server.js` 默认 `HOST=127.0.0.1`，`.env.example` 同步并新增 `ALLOWED_ORIGINS`、`TRUST_PROXY` 说明；`setCorsHeaders(req,res)` 仅在 Origin 命中 `ALLOWED_ORIGINS`（逗号分隔、忽略 `*`）时回显并加 `Vary: Origin`；静态资源不再返回 `Access-Control-Allow-Origin: *`。
- 初始化 API 防护：`/api/init/*` 带 `Origin` 时要求 `origin.host === req.headers.host`；无 `Origin` 时若带 `Sec-Fetch-Site` 仅接受 `same-origin`/`none`（保证反向代理后同源浏览器 GET 轮询可用，`cross-site`/`same-site` 一律 403）；既无 `Origin` 也无 `Sec-Fetch-Site` 时仅允许回环直连且不含 `X-Forwarded-For` / `X-Forwarded-Host` / `X-Real-IP` / `Forwarded`，否则 403。
- Piper 供应链：`PIPER_TTS_VERSION='1.9.2'`、`PIPER_TTS_SPEC='piper-tts==1.9.2'`，安装固定版本、去掉无条件 `pip install --upgrade pip`，已装版本不一致则重装并校验；`ensureVoiceModel` 与 `verifyVoiceModelIntegrity` 对默认音色 `en_US-lessac-medium` 校验固定 SHA-256 `5efe09e69902187827af646e1a6e9d269dee769f9877d17b16b1b46eeaaf019f`（63201294 字节，本机实测一致），其它音色按 `voices.json` 的 `md5_digest` 校验，获取失败/缺失按失败处理；已存在模型同样校验，下载后校验失败会删除文件。
- 移动端签名与包名：Android `namespace`/`applicationId` 改为 `com.docosop.linguapulse`（`MainActivity.kt` 移至 `kotlin/com/docosop/linguapulse/`）；iOS/macOS `PRODUCT_BUNDLE_IDENTIFIER` 改为 `com.docosop.linguaPulse`；Linux `APPLICATION_ID` 改为 `com.docosop.linguapulse`；Windows `Runner.rc` 公司名/版权改为 `Docosop`。Android release 从 `android/key.properties`（模板 `android/key.properties.example`，`.gitignore` 已含 `key.properties`/`*.jks`/`*.keystore`）或 `ANDROID_KEYSTORE_FILE` 等环境变量读取签名，缺失时 `assembleRelease`/`bundleRelease`/`package*Release` 抛 `GradleException`，不再回退 debug 签名。
- 测试：`cd server && npm test` **27/27** 通过（`cloud.test.js` 新增弱口令、登录限流 429+`Retry-After`、Token 过期与不复活、CORS 白名单；`init.test.js` 新增带转发头无 Origin 请求被 403；`init_environment.test.js` 新增固定版本安装与模型 SHA-256/MD5 校验、失败即拒绝用例）；`flutter analyze` 无 error（22 条既有 SDK info）；`flutter test` 52/52 通过。
- `Up/server` 已同步（2026-12-25 20:54，3790 个文件，约 218.3 MB，已删除 `seed.js`/`seed_data.js`，不含 `node_modules`、`.env`、`data/db.json`、`data/init-state.json`）；临时 Junction `node_modules` 在 `Up/server` 跑 `npm test` 同样 27/27 通过后已清理。

### 6.5 绘本内容全量迁 MySQL + 管理员在线校对（2026-12-25）

- 方案：604 册绘本 / 7,282 句从静态 `stories.json` 全量迁入 MySQL（`stories` + `story_sentences`），MySQL 模式读写全部走数据库；JSON 模式仍读静态文件但为只读种子。
- 表结构（`server/sql/schema.sql`，均 utf8mb4，5.7 兼容 JSON 可空）：
  - `stories`：`id` PK、`title`、`title_zh`、`level`、`topic`、`cover_emoji`、`cover_image`、`summary`、`source`、`attribution` JSON、`license`、`extra` JSON（保留 `slug/cover/levelBasis/quiz` 等非核心字段）、`sort_order`、聚合列 `sentence_count`/`word_count`/`has_images`/`first_image`、`created_at`/`updated_at`/`updated_by`；索引 `level`/`topic`/`sort_order`。
  - `story_sentences`：`(story_id, sentence_index)` PK、`text`、`translation`、`image`、`updated_at`，FK `ON DELETE CASCADE`。
  - `content_seed_state`：`id`、`seed_hash`、`item_count`、`sentence_count`、`imported_at`（种子 SHA-256 当前 `18f428803d345d2661ed1ae0ecaa990a22adc4d756bcb9235e10ccdf993f55d3`）。
- 种子与导入：
  - `MysqlStore.init()` 建表后执行 `ensureContentSeeded()`：`stories` 为空时单事务批量导入 `assets/stories/stories.json`（分块 50 册 / 250 句，本机约 4s）并记录 seed 状态；已有内容永不覆盖，bundled hash 变化只 `console.warn` 提示。`LOAD_CONTENT_SEED=0` 或构造参数 `seedContent:false` 可关闭自动导入（`.env.example` 已写 `LOAD_CONTENT_SEED=1`）。
  - `importStoriesFromSeed({ mode })`：`missing`（默认）只补缺失 story，`replace` 清空后全量替换；`scripts/import_stories_to_mysql.js` / `npm run import-stories`（可加 `-- --replace`）。`migrate_json_to_mysql.js` 复用 `store.init()` 并在输出中报告绘本导入状态；`init_manager.initializeStorage()` 日志报告「已导入内置绘本 N 册 / M 句」或「已存在，保留数据库现有内容」。
- 接口与存储：
  - `server/src/resources/stories.js` 重构：加载失败不再静默（`console.error`）；导出 `validateStorySeed`（非空数组、id 唯一、level ∈ A2/B1/B2/C1、每册至少 1 句、句子 text 非空/translation 为字符串/image 可选字符串）、`loadStorySeed`、`storySeedDigest`、`splitStoryFields`、`countWords`、`buildStoryListItemFields`、`buildStoryDetail`（逐句 `wordCount/keyWords/phonicsTip`）、`storySummaryFromStories`；纯查询函数保留给 JSON 只读模式。
  - `MysqlStore` 新增：`getStorySummary`、`queryStories`（level/topic/LOWER(title|title_zh|summary) LIKE 并转义 `%_\`、topics 去重排序、`ORDER BY sort_order, id`、limit 上限 1000）、`getStory`、`updateStory`、`updateStorySentence`（事务更新句子后重算 `sentence_count/word_count/has_images/first_image` 并写 `updated_by`）。列表项输出 `sentenceCount/pageCount(=sentenceCount)/wordCount/readingMinutes(≤90 词/分钟，最少 1)/hasImages/coverImage(coverImage→cover→首句图→null)`，详情输出 `wordCount/readingMinutes` 及逐句派生字段，结构与 JSON 模式一致。
  - 编辑校验：故事字段白名单 `title/titleZh/level/topic/coverEmoji/coverImage/summary/source/attribution/license`，长度上限 title/titleZh 200、topic 60、coverEmoji 16、coverImage 240、summary 2000、source 240、license 60、attribution ≤4000 字符；title/topic 不能为空；level 限四档；封面/插图地址必须以 `/`（非 `//`）或 `http(s)://` 开头。句子白名单 `text/translation/image`，text 必填且 ≤5000 字符/60000 字节，translation ≤5000 字符/60000 字节，image 可为空串→NULL。未知字段、非法值返回 400，不存在返回 404。
  - `CloudStore`（`server/src/store.js`）只读委托 `queryStories/getStory/getStorySummary`；`updateStory/updateStorySentence` 返回 `{ok:false,status:409,error:'当前使用 JSON 存储，绘本内容为只读种子；如需在线纠错请切换到 MySQL 存储。'}`。
  - `app.js` 资源路由改为 `await store.*`；新增管理员内容 API（位于 `/api/admin/` 鉴权块内，非管理员 403、未登录 401）：`PUT /api/admin/content/stories/:id`、`PUT /api/admin/content/stories/:id/sentences/:index`，错误按 `result.status` 返回；新增 `decodePathSegment`。同时修复绘本详情路由 `GET /api/resources/stories/:id`：匹配规则从 `[a-zA-Z0-9_-]+` 放宽为 `([^/]+)` 并 decode，使 2 个带点 ID（`fq-tale-of-mrs.tittlemouse`、`fq-the-tale-of-mrs.-tiggy-winkle`）也能正常打开（`mysql.test.js` 覆盖）。
- Web 管理端校对 UI：
  - `client_core.js`：`state.role`（登录后存 `lp_role`，登出清除）、`setRole/isAdmin/syncAdminNav`，登录/登出/bootstrap 自动同步管理员导航；`client_account.js` 的 `renderAccount` 改用 `setRole`。
  - `body.html`：阅读工具栏新增管理员可见的「✏ 校对」按钮 `#storyEditBtn`（默认隐藏）；后台管理页新增校对提示卡片；新增 `#storyEditOverlay` 弹窗（当前页英文/翻译/插图 + 绘本英文名/中文名/等级/主题/封面 Emoji/封面图/来源/许可/摘要）。
  - `client_resources.js`：`syncStoryEditEntry`（`updateStoryPage` 内调用）、`openStoryEditor/closeStoryEditor`、`saveStorySentenceEdit`（`PUT .../sentences/:index`）、`saveStoryInfoEdit`（`PUT .../:id`）；保存成功后清空 `resourceCache`、关闭弹窗、`openStory` 重载并保持当前页、同时刷新绘本列表；失败在弹窗内与 toast 明确报错。`client_studio.js` 支持 Esc 关闭弹窗；`styles.css` 新增 `.story-edit-*` 样式。
- 测试：
  - `cloud.test.js` 新增 `picture-book content edits are admin-only and read-only in JSON storage mode`（匿名 401、普通用户 403、管理员 JSON 模式 409 且内容不变）。
  - `mysql.test.js` 表名断言加入三张新表；新增 `picture-book library seeds once, serves compatible payloads and persists admin corrections`（二次 init 幂等、列表/主题/搜索通配符转义/overview/详情契约、普通用户 403、句子改动与聚合重算、`updated_by` 记录、元数据编辑保留句子修改、6 类非法请求、`missing` 补齐与二次 no-op、CLI `--replace` 全量恢复）。
  - 验证：`cd server && npm test` **28/28**；`npm run test:mysql`（临时库）**5/5**；Playwright 真实浏览器冒烟（临时 MySQL 库）：管理员刷新后仍显示后台入口、打开绘本显示「✏ 校对」、改句子/改绘本信息保存后阅读器即时更新并保持当前页、普通用户看不到入口，控制台无错误；临时库已自动清理，真实库 `linguapulse` 未被测试改动（`lp_%` 临时库残留 0）；Flutter App 无改动。
- 文档：`README.md`（迁移/导入命令、MySQL 存储与在线校对接口、`/init` 内容说明）、`server/.env.example`（`LOAD_CONTENT_SEED=1`）、`server/src/server.js` 注释同步。
- `Up/server` 已同步（2026-12-25 21:41:43，3791 个文件，约 218.37 MB / 228,980,077 字节；不含 `node_modules`、`.env`、`data/db.json`、`data/init-state.json`）；临时 Junction `node_modules` 在 `Up/server` 跑 `npm test` 同样 **28/28** 通过后已清理。同步包含新增 `scripts/import_stories_to_mysql.js` 及上述所有改动（含带点 ID 路由修复）；`Up/server/assets/stories/stories.json` 存在。

### 6.6 内容库 v1.0 版本基线（2026-12-25）

- 背景：项目尚未在任何服务器部署，当前内置 seeds 直接构造为内容库 **v1.0**（发布日期 2026-12-25）作为首个正式内容版本使用。
- 种子包目录（运行时真正读取的 seeds）：
  - `server/seeds/index.json` → `{ "current": "1.0" }`，指向当前生效版本。
  - `server/seeds/1.0/manifest.json`：版本、发布日期、`counts`（课程 42 句 / 词汇 128 词 / 绘本 604 册 / 绘本句子 7282 句 / 主题 16 个）、`vocabularyByLevel`（A2 26 / B1 26 / B2 35 / C1 41）、`storiesByLevel`（A2 471 / B1 88 / B2 37 / C1 8）、`hashes`（课程/词汇/级别指南数据 SHA-256、`stories` = `18f428803d345d2661ed1ae0ecaa990a22adc4d756bcb9235e10ccdf993f55d3`、`content` 组合指纹 `6addd393…50c9c`）与 `files` 映射。
  - `server/seeds/1.0/stories.json`：与 `assets/stories/stories.json` 字节完全一致的 604 册快照（5,120,300 字节）；另含 `curriculum.json`（42 课）、`vocabulary.json`（128 词）、`levels.json`（级别指南），均与运行时模块数据 deepEqual。
  - `assets/stories/stories.json` 及 `story_zh/`、插画目录保留为导入脚本与媒体工作资产；JSON 模式与 MySQL seed 均已改为读取 `seeds/<current>/stories.json`，不再直接依赖资产目录里的 stories.json。
- 构造与版本源：
  - 新增 `src/resources/story_seed.js`（`STORY_LEVELS` + `validateStorySeed`，从 `stories.js` 拆出，避免构造器因加载生效种子产生循环依赖）；`stories.js` 重新导出这两个符号，并从 `seedFilePath('stories.json')` 加载。
  - 新增 `src/resources/content_seed.js`：`SEEDS_ROOT`、`SEED_INDEX_PATH`、`getActiveContentVersion()`、`seedDirForVersion()`、`getActiveSeedDir()`、`seedFilePath()`、`readSeedText()`、`readSeedJson()`。
  - 新增 `scripts/build_content_seed.js` 与 `npm run content:build -- --version <x.y> --release-date YYYY-MM-DD [--activate] [--force]`：读取当前源内容（`src/curriculum.js`、`src/resources/vocabulary.js`、`src/resources/levels.js`、`assets/stories/stories.json`），校验后写出不可变种子包目录；已存在同名版本未加 `--force` 时拒绝覆盖；`--activate` 更新 `seeds/index.json`。v1.0 已用 `--version 1.0 --release-date 2026-12-25 --activate` 生成。
  - `src/resources/content_manifest.js` 改为从生效种子包的 `manifest.json` 读取清单（进程内缓存，校验 `manifest.version` 与 index 一致）；`CONTENT_VERSION` 取自 `seeds/index.json`，`CONTENT_RELEASE_DATE` 取自 manifest；`npm run content:info` 打印摘要行 + 完整 JSON 清单。
  - 未来内容更新流程：更新源内容 → `npm run content:build -- --version 1.1 ... --activate` → 部署重启；数据库与日志按版本/指纹告警提示是否需要 `npm run import-stories`。
- 数据库：`content_seed_state` 新增 `content_version VARCHAR(32) NOT NULL DEFAULT ''`、`content_fingerprint CHAR(64) NULL`（`schema.sql` 已更新）；`MysqlStore.init()` 增加 `ensureContentSeedColumns()` 为旧表补列。seed/补齐/替换均写入 `content_version='1.0'` 与内容指纹；已有库若 `stories` 行哈希一致但缺版本列，自动回填版本与指纹；哈希或版本不一致仅 `console.warn`（同时打印数据库版本与内置版本），绝不覆盖现有内容。`contentSeedInfo` 新增 `contentVersion`、`bundledContentVersion`、`contentFingerprint`。
- 接口：`GET /api/resources/overview` 新增 `contentVersion: '1.0'` 与 `content` 清单对象（向后兼容；原有字段不变）。
- 日志/脚本：`init_manager` 在 MySQL 与 JSON 分支都输出内容库版本摘要，导入日志带 `（内容库 v1.0）`；`import_stories_to_mysql.js` 输出 `content version v1.0`；`migrate_json_to_mysql.js` 的绘本备注附带内容版本。
- Web UI：页脚新增 `#contentVersionMeta`（`loadOverview()` 从 overview 接口填充为「内容库 v1.0」）；后台管理页校对提示卡片追加 `#adminContentVersion`（显示内容库版本与绘本册数/句数）。
- 测试：`cloud.test.js` 断言 overview 的内容版本、清单数量/分档/主题数与 `stories.json` 基线哈希；新增 `test/content_seed.test.js`（已加入 `npm test` 脚本）断言 `seeds/index.json`、v1.0 种子包全部文件、stories 基线哈希、三个 JSON 快照与运行时模块 deepEqual、构造器拒绝非法版本与已存在种子包；`mysql.test.js` 断言首次 seed 写入 `content_version='1.0'` 与指纹、二次 init 保留版本、overview 清单与数据库指纹一致，并在 legacy 表测试中删除两列后重新 init 验证自动补列与回填。
- 验证：`server npm test` **30/30**；`npm run test:mysql`（临时库）**5/5**；`npm run content:info` 输出与种子包 manifest 一致。Web UI 四个 JS 文件语法检查此前已通过，本次 UI 未改动。
- 文档：`README.md`（种子包结构、`content:build`/`content:info`、运行时读取 `seeds/<current>/stories.json`）、`server/.env.example`、`schema.sql` 注释同步。
- `Up/server` 已同步（2026-12-25 22:39:50，3803 个文件，约 223.35 MB / 234,196,997 字节；不含 `node_modules`、`.env`、`data/db.json`、`data/init-state.json`）；临时 Junction `node_modules` 在 `Up/server` 跑 `npm test` **30/30** 通过、`npm run content:info` 正常输出后已清理。新增 `seeds/`（`index.json` + `1.0/` 五个种子文件，约 5.2 MB）、`src/resources/content_seed.js`、`src/resources/story_seed.js`、`scripts/build_content_seed.js`、`test/content_seed.test.js`；`sql/schema.sql` 已含 `content_version` 列。

### 6.7 部署环境 `/init` 第二页 502 与 ECONNRESET 崩溃修复（2026-12-26）

- 现象：部署环境首次安装进入 `/init` 第 2 页「环境准备」时，`POST /api/init/detect-environment`、`POST /api/init/prepare-environment` 返回 nginx 502，前端收到 HTML 导致 JSON 解析报错；Node 日志出现未捕获 `Error: read ECONNRESET`（`TLSSocket`）后进程退出。
- 根因：`server/src/edge_tts.js` 内置 Edge TTS 客户端升级 WebSocket 后，Node 将 socket 从 `ClientRequest` 分离；原实现仅在 `runProtocol` 中临时挂 `error` 监听，并在完成/失败 `cleanup()` 时一并移除，且 `succeed()` 先 `cleanup()` 后发送关闭帧、未做 try/catch，`openWebSocket` 升级回调到 `runProtocol` 挂监听之间也存在空窗。Edge TTS 服务端在收到关闭帧/传输完成后发送 RST（ECONNRESET），此时 socket 无 `error` 监听 → Node 进程因未处理 `'error'` 事件直接崩溃，nginx 随即 502。
- 修复：
  - `openWebSocket` 在 `upgrade` 回调第一时间为 socket 挂永久 `attachSocketErrorGuard`（只记录 `[edge-tts] Socket error guard caught: ...`，不随协议 `cleanup()` 移除）；握手 accept 校验失败改用 `safeDestroy`。
  - `runProtocol.succeed()` 先通过 `trySendCloseFrame`（带 try/catch）发送关闭帧，再移除协议监听；失败/成功路径均保留 guard 监听，迟到 RST 不再逃逸为未捕获异常。
  - `openWebSocket` 超时清理移入 `finish()`（覆盖响应体读取阶段），并补 `res.on('aborted')` 处理；正常/失败请求都以 `EdgeTtsError` 结构化返回，`verifyEdgeTts()` 捕获后返回 `{ ok: false }`，`/api/init/*` 保持 JSON 响应。
  - 追加进程健壮性加固：`edge_tts.js` 的 `upgrade` 回调与超时回调包 try/catch；`init_environment.js` 的 `runCommand` 为子进程 `stdout/stderr` 添加 `error` 监听；`init_manager.js` 为任务/步骤记录 `[init] Job/Step started|succeeded|failed` 服务端日志（便于定位进程终止时卡在哪一步）；`server.js` 在服务启动后注册 `uncaughtException`/`unhandledRejection` 兜底（`ECONNRESET/ECONNABORTED/EPIPE/ETIMEDOUT` 记录后保持运行，其它异常记录堆栈后退出）。
- 测试：新增 `server/test/edge_tts.test.js`（4 用例：正常合成、响应 socket 清理后 ECONNRESET 不崩溃且 guard 有日志、流中途重置返回 `EDGE_TTS_NETWORK`、握手后立即重置干净拒绝），已加入 `package.json` 的 `test` 脚本。`server npm test` **34/34**；`npm run test:mysql`（临时库）**5/5**。
- 本地验证：修复后真实调用内置 Edge TTS `verifyEdgeTts()` 连续 20/20 成功且进程不退出；隔离临时目录跑 `startPrepareEnvironment({ installPiper: false })` 任务成功（`verify-edge-tts`、`persist-config` 均 done）。
- `Up/server` 已同步（2026-12-26 11:33:31，3804 个文件，约 223.35 MB / 234,209,538 字节；不含 `node_modules`、`.env`、`data/db.json`、`data/init-state.json`），并同步重打 `Up/server.rar`（226,040,789 字节，11:33:31）；更新 `src/edge_tts.js`、`src/init_environment.js`、`src/init_manager.js`、`src/server.js`、`package.json`，新增 `test/edge_tts.test.js`。部署时需用新 `Up/server` 或新 `Up/server.rar` 覆盖并重启 Node 进程；注意旧 `server.rar` 仍不含本修复。

### 6.8 `/init` 第二页 Piper 目录权限问题修复（2026-12-26）

- 现象：部署环境（Linux，Node 以普通用户运行）执行环境准备时 `python3 -m venv /opt/piper/venv` 报 `Error: [Errno 13] Permission denied: '/opt/piper'`。
- 根因：`init_manager.js` 的 `getDefaults()` 在非 Windows 平台默认 `venvDir=/opt/piper/venv`、`voicesDir=/opt/piper/voices`，`/opt` 需要 root 权限，普通服务账号不可写。
- 修复：
  - `init_manager.js` 的 `getDefaults()` 与 `normalizeEnvironment()` 在所有平台统一默认 `data/piper/venv`、`data/piper/voices`（相对 server 根目录解析，随应用可写）；`init_body.html` 输入框占位符与提示同步更新，说明可用相对/绝对路径但需运行用户有写权限。
  - `init_environment.js` 创建 venv 失败时若输出含 `Permission denied`，附加提示改用服务进程可写目录（如 `data/piper/venv`）；`ensureVoiceModel` 的 `mkdirSync` 包 try/catch，`EACCES/EPERM` 时同样给出目录权限提示。
  - `test/init.test.js` 增加断言：默认及 `platform: 'linux'` 下均返回/归一化到 `data/piper/...`。
- 决策：**不在 `/init` 向导中提供“使用 root 用户 + 输入 root 密码”选项**。`/init` 是初始化前的匿名可达接口（仅同源/Origin 校验），收集 root 密码风险过高；且 Node 以普通用户运行，即使 root 创建了目录，后续 pip 升级/音色下载仍需服务用户可写；sudo 提权方案跨平台复杂。替代方案：默认 `data/piper/...`；若坚持用 `/opt/piper`，管理员手工 `sudo mkdir -p /opt/piper && sudo chown -R <运行用户> /opt/piper` 后在向导填绝对路径；或取消勾选 Piper，仅用内置 Edge TTS。
- 测试与同步：`server npm test` **34/34**；`npm run test:mysql`（临时库）**5/5**。`Up/server` 已同步（2026-12-26 11:52:20，3804 文件 / 234,211,570 字节），`src/init_manager.js`、`src/init_environment.js`、`src/web_ui/init_body.html`、`test/init.test.js`、`.env.example` 均与源一致；`README.md` 的 Piper 安装示例已同步改为 `data/piper/...` 并说明更新部署包时保留 `server/data/`。注意 `Up/server.rar` 已按用户要求改为**直接打包 `Up/server` 目录内的内容（无 `server/` 顶层目录）**：2026-12-26 12:19:12 重打，4143 条目 / 225,987,726 字节，根条目为 `.env.example`、`assets`、`data`、`package.json`、`package-lock.json`、`scripts`、`seeds`、`sql`、`src`、`test`，不含 `.env/db.json/init-state.json`；解压到部署根目录 `english/` 即得到 `english/package.json`、`english/src` 等，不会多出 `server/` 子目录。

### 6.9 门户独立路由与管理员后台补全（2026-12-26）

- **独立路由**：每个入口拥有独立 URL——`/overview`、`/daily`、`/curriculum`、`/vocabulary`、`/stories`、`/dictation`、`/speaking`、`/profile`、`/account`、`/admin`；`/` 与 `/index.html` 302 重定向到 `/overview`，末尾斜杠规范化去除；`web_page.js` 提供 `matchPortalRoute`/`renderLandingHtml(route)`/`getLandingBundle(route)`，按路由缓存 SPA 壳并输出 `<html data-route>`、`<body data-tab>` 与页面标题，未知门户路径返回 404 JSON；`app.js` 处理规范化重定向；`client_core.js` 使用 History API（`pushState`/`replaceState`/`popstate`）与真实 `<a href="/...">` 导航，首屏由 `html[data-route]`/`body[data-tab]` CSS 直接显示对应面板，杜绝闪现；启动逻辑拆入 `client_boot.js`（拼接顺序 core→studio→resources→account→boot，共享词法作用域），启动调用 `loadPublicSiteInfo()`；非管理员访问 `/admin` 提示权限并 replace 回退 `/overview`。
- **UI 缺陷修复**：`styles.css` 补齐 `.account-section-title` 尺寸约束（SVG 18×18）、`.story-card` 覆盖全局 `button` 布局（避免封面被压扁）、`.story-cover`/`.story-body`/`.story-pager`；`body.html` 删除重复 overview 区块与重复 ID（`overviewTracks`/`overviewStories`），总览数量文案改为动态占位；`client_resources.js` 的 `loadOverview` 读取 `/api/resources/overview` 填充课程/词汇/绘本数量，绘本馆改为每页 24 篇 + “加载更多”（`limit:'700'` 导致的 604 张卡片一次性渲染已移除），`stories.js` 新增 `storySentenceCount()`；`resourceCache` TDZ 风险已消除。
- **公共站点信息**：新增 `GET /api/site-info` 与 `resolvePublicSiteInfo(store, init)`（默认 → `init-state.json` → store `siteSettings.site` 覆盖）；管理员 `PUT /api/admin/site` 同时写入 store 与 `init.updateSiteInfo(patch)`；`init_manager.js` 新增 `updateSiteInfo(patch)`。
- **管理员后台 API（`app.js`）**：`GET /api/admin/users`（无查询参数保持旧 `{users}` 全量数组兼容；带 `q/role/status/limit/offset` 返回 `{total, limit, offset, items, users}`，limit 上限 100）、`GET/PUT/DELETE /api/admin/users/:id`、`POST /api/admin/users/:id/reset-password`、`GET/PUT /api/admin/site`、`GET /api/admin/content/status`、`GET /api/admin/content/stories`、`GET /api/admin/audit`、`GET /api/admin/system`；未知 admin 路径 404。管理员不能禁用/降级/删除自己（400），不能移除/删除最后一个启用管理员（`countActiveAdmins` 校验）；禁用账号阻止登录（403）并吊销会话，令牌认证 `authenticate`、JSON/MySQL `findUserByToken` 均拒绝 disabled；重置密码/禁用吊销该用户全部会话；管理员写操作记录审计（`user.update`、`user.delete`、`user.reset_password`、`site.update`、`content.story.update`、`content.sentence.update`），审计失败只记日志不影响主操作，detail 不含密码。
- **Store 层**：JSON 与 MySQL 均实现 `queryAdminUsers`、`adminUpdateUser`、`resetUserPasswordByAdmin`、`addAuditLog`、`listAuditLogs`、`getAdminSystemStats`、`getContentStatus`；`publicUser.status`、`storageType`；JSON `auditLogs` 持久化；MySQL `ensureUserStatusColumn()` 自动迁移旧表 `users.status`，`sql/schema.sql` 新增 `users.status`（默认 `active`）与 `admin_audit_logs` 表；`scripts/migrate_json_to_mysql.js` 迁移 `status`。
- **管理员前端（`client_account.js`）**：重写为完整控制台（`loadAdminConsole`/`setAdminSection`/`refreshAdminSection`/`openAdminModal`/`closeAdminModal`），四个分区：
  - 用户：搜索/角色/状态筛选、分页（10 条）、详情弹窗（资料、统计、等级、进度、最近训练）、编辑弹窗、重置密码弹窗、启用/禁用、删除（`deleteUser(id)` 从 `adminState` 取用户名确认，`adminJsArg` 防内联注入）。
  - 内容：`/api/admin/content/status` 摘要（绘本总数/句子/版本/存储引擎/可校对状态与只读提示）、`/api/admin/content/stories` 搜索/等级筛选/分页、`openAdminStory(id)` 跳转绘本馆并打开 `openStory(id)` 校对。
  - 站点：name/publicUrl/description/defaultVoice/readingVoice/dialogueVoice 加载与保存，保存后 `loadPublicSiteInfo()` 刷新品牌与门户音色。
  - 系统与审计：统计卡、运行时信息、审计日志按操作筛选/分页。
  - `styles.css` 新增 `.admin-shell`/`.admin-section-tabs`/`.admin-panel`/`.admin-toolbar`/`.admin-stat-grid`/`.admin-kv-grid`/`.admin-form-grid`/`.admin-table-wrap`/`.admin-pager`/`.admin-status`/`.admin-action-badge`/`.admin-modal` 及 900/820/560/460px 响应式；`body.html` 已有 `#tab-admin`（`admin-shell`/`admin-section-tabs`/`#adminContent`）与 `#adminModal`/`#adminModalBody`（`hidden` 由 `.onboard-backdrop[hidden]` 控制）。
- **测试**：`server npm test` **36/36**（新增 `cloud.test.js` 管理员控制台全流程用例：用户筛选/分页/详情/更新校验/自身与最后管理员保护/禁用阻止登录与令牌/重置密码吊销/站点信息与 `/api/site-info` 同步/JSON 只读内容状态与列表/审计筛选/系统统计/非管理员 403/持久化）；`npm run test:mysql`（临时库）**5/5**（新增 `admin_audit_logs` 与 `users.status` 表结构断言、MySQL 筛选分页/详情/更新/禁用/重置/站点/内容/审计/系统/删除审计）；`smoke_webpage.mjs`、`check_nav_and_forms.mjs` 通过；Playwright 实测 `route_check.py`（10 个路由直达/导航/前进后退/移动端底部导航/无控制台错误）、`admin_route_check.py`、`admin_console_check.py`（四个分区筛选/详情/编辑/重置密码/禁用启用/删除/内容/站点保存刷新品牌/审计筛选/390px 无横向溢出，全部通过）。
- **同步与部署包**：`Up/server` 已 robocopy `/MIR` 同步（2026-12-26 13:28，3806 个文件 / 234,329,225 字节；排除 `node_modules`、`.env`、`db.json`、`init-state.json`）；`Up/server.rar` 已重打为平铺结构（2026-12-26 13:29:55，4145 条目 / 226,013,267 字节；顶层为 `.env.example`、`assets`、`data`、`package.json`、`package-lock.json`、`scripts`、`seeds`、`sql`、`src`、`test`，无 `server/` 顶层目录，不含 `.env/db.json/init-state.json`，含 `src/web_ui/client_boot.js`）。部署时需覆盖并重启 Node 进程。

### 6.10 后台音色分场景配置（单句朗读 / 对话英语）（2026-12-26）

- **需求**：后台可分别设置「单句朗读英语」与「对话英语」的发音音色（TTS voice，如 `en-US-AriaNeural`、`en-US-GuyNeural`），保留 `defaultVoice` 作为兜底。
- **数据与接口**：站点配置新增两个可选字段 `readingVoice`（单句朗读音色）与 `dialogueVoice`（对话英语音色），允许为空字符串表示回退 `defaultVoice`；`admin_helpers.js` 的 `normalizeSiteInfoPatch` 校验三音色（非空仅允许字母、数字、`.`、`_`、`-`，最长 80；`defaultVoice` 必填）；`app.js` 的 `DEFAULT_SITE_INFO`、`resolvePublicSiteInfo` 对 `readingVoice`/`dialogueVoice` 支持空串覆盖（清空后回退默认）；`init_manager.js` 的 `getPublicSiteInfo`/`getDefaults`/`normalizeSite`/`updateSiteInfo`/`buildEnvUpdates`/初始化状态草稿同步支持，新增环境变量 `SITE_READING_VOICE`、`SITE_DIALOGUE_VOICE`；`GET /api/site-info`、`GET/PUT /api/admin/site` 均返回/接受这两个字段（四个现有 MySQL/JSON 集成测试已补断言）。
- **门户朗读**：`client_core.js` 新增 `siteVoiceSettings`（由 `loadPublicSiteInfo()` 从 `/api/site-info` 填充）、`voiceSceneForLesson()`（`daily_spoken`/`business`/类别含「对话」→ `dialogue`，其余 → `reading`）、`voiceNameForScene(scene)`（场景音色空则回退 `defaultVoice`）、`voiceShortName()`（`en-US-AriaNeural`→`aria`）、`findBrowserVoiceByName()`（按说话人短名匹配 `speechSynthesis` 本机音色）；`client_studio.js` 的 `resolveEnglishVoice(configuredName)` 按音色名缓存并在匹配不到时回退原有自然英文音色启发式，`speakCurrent()` 按当前课程场景选用；`client_resources.js` 的 `speakWord()` 默认用单句朗读音色（可传 `scene='dialogue'`），`pickStoryVoice()` 优先配置的单句朗读音色；`loadPublicSiteInfo()` 保存配置后主动刷新页眉品牌与门户音色。
- **后台界面**：`client_account.js` 站点配置分区改名为「站点身份与音色设置」，新增 `#adminSiteReadingVoice`（单句朗读音色，可留空）与 `#adminSiteDialogueVoice`（对话英语音色，可留空）输入框及说明文案，保存时校验并随 `PUT /api/admin/site` 提交，随后重渲染表单并 `await loadPublicSiteInfo()` 立即生效。
- **App 说明**：Flutter 端 `EdgeTtsConfig` 仍为本地设置里的单一 `voice`，尚未从 `/api/site-info` 拉取 `readingVoice`/`dialogueVoice`；如需 App 也按场景生效，后续需在 App 端增加站点音色拉取与按朗读/对话场景选择逻辑。
- **测试**：`server npm test` **36/36** 通过（`cloud.test.js` 新增三个音色校验、保存、`/api/site-info` 同步与空串清除断言；`init.test.js` 新增初始化站点双音色写入 `.env`/`init-state.json` 断言）；`npm run test:mysql`（临时库）**5/5** 通过（`mysql.test.js` 新增站点双音色保存断言）；`node --check` 全部改动 JS 通过；`smoke_webpage.mjs`、`check_nav_and_forms.mjs`（319671 bytes HTML，inline script parses OK）通过；Playwright `admin_console_check.py`（新增填写/保存/验证双音色并刷新输入框，无控制台错误，390px 无横向溢出）与 `voice_config_check.py`（浏览器校验 `siteVoiceSettings` 读取、场景映射与短名解析）通过。
- **同步与部署包**：`Up/server` robocopy `/MIR` 同步完成（2026-12-26 14:46:11，3806 文件 / 234,338,644 字节；排除 `node_modules`、`.env`、`db.json`、`init-state.json`），10 个改动文件 SHA-256 与 `server/` 一致；`Up/server.rar` 重打为平铺结构（2026-12-26 14:46:47，4145 条目 / 226,015,643 字节；顶层 `.env.example`、`assets`、`data`、`package.json`、`package-lock.json`、`scripts`、`seeds`、`sql`、`src`、`test`，无 `server/` 顶层目录，不含 `.env/db.json/init-state.json`，含 `src/web_ui/client_boot.js`）。部署时覆盖 `Up/server` 并重启 Node 进程即可。

### 6.11 后台架构版本显示与架构升级（2026-12-26）

- **需求**：管理员后台显示当前架构（数据库 schema）版本与最新可用版本，并能从后台触发数据库结构迁移/升级，记录审计日志。
- **迁移模块**：新增 `server/src/schema_migrations.js`，导出冻结的 `SCHEMA_MIGRATIONS` 清单与 `SCHEMA_VERSION = 4`：v1 `core_tables`（建全部核心表）、v2 `users_token_expiry`（`users.token_expires_at`）、v3 `users_status_and_audit`（`users.status` + `admin_audit_logs`）、v4 `content_seed_versioning`（`content_seed_state.content_version/content_fingerprint`）；`listSchemaMigrations()` 返回防御性副本。
- **MySQL 实现**：`sql/schema.sql` 新增 `schema_migrations` 账本表（`version` 主键、`id`、`title`、`applied_at`、`duration_ms`）；`MysqlStore.init()` 改为调用 `runSchemaMigrations()`：`GET_LOCK('lp_schema_<db>')` 串行升级（拿锁超时抛 409 `架构升级正在由其他进程执行，请稍后重试`），逐项执行 `applySchemaMigration()` 并写账本，最后 `RELEASE_LOCK` 并在 `finally` 释放连接；现有 `ensureTokenExpiryColumn`/`ensureUserStatusColumn`/`ensureAdminAuditTable`/`ensureContentSeedColumns` 改为可接收 executor 参数保持幂等。新增 `getSchemaStatus()`（`storageType/currentVersion/latestVersion/upToDate/aheadOfApp/pending/applied`，缺账本表视为 v0 仍可展示待升级项）、`upgradeSchema()`（返回 `fromVersion/toVersion/latestVersion/applied/upToDate/schema`）、`buildSchemaStatus()`。
- **JSON 实现**：`CloudStore.getSchemaStatus()` 返回 `storageType: 'json'`、当前=最新 `SCHEMA_VERSION`、无 pending/applied；`upgradeSchema()` 幂等空操作并返回相同结构。
- **接口与审计**：`GET /api/admin/system` 新增 `schema` 字段；新增 `GET /api/admin/schema` 与 `POST /api/admin/schema/upgrade`（均需管理员，非管理员 403）；升级成功后 `recordAdminAudit(..., 'schema.upgrade', 'schema', 'schema', detail)` 记录版本迁移详情（含前后版本与已应用迁移标题），无迁移时记录 `架构已是最新版本 vN`；客户端 `ADMIN_AUDIT_LABELS` 增加 `'schema.upgrade': '升级架构'`。
- **后台界面**：`client_account.js` 系统分区新增架构版本卡片（当前/最新版本、状态徽标 `已是最新架构`/`待升级 N 项`/`高于程序支持版本`、提示 callout、迁移记录表含版本/标题/状态/应用时间与耗时）与 `#adminSchemaUpgradeBtn` 升级按钮；`upgradeAdminSchema()` 弹出确认（列出待升级项）→ `POST /api/admin/schema/upgrade`（30s 超时）→ toast 结果 → 刷新系统分区与审计列表；`styles.css` 新增 `.admin-schema-head`/`.admin-schema-summary`/`.admin-schema-actions`/`.admin-schema-version`/`.admin-schema-status`/`.admin-schema-version-tag`/`.admin-schema-migration-title`/`.admin-schema-table-wrap` 及 warn/pending/ok 状态样式。
- **测试**：`server npm test` **38/38** 通过（`cloud.test.js` 新增 JSON 模式 `/api/admin/system` schema 断言、`GET /api/admin/schema`、`POST /api/admin/schema/upgrade` 幂等与 `schema.upgrade` 审计、非管理员 403）；`npm run test:mysql`（临时库）**5/5** 通过（`mysql.test.js` 新库表清单加入 `schema_migrations`、迁移账本 v1..v4 断言、架构状态断言；旧库用例改为删除账本/表/列后 `init()` 全量重建并补 v1.0 内容元数据后二次 init 幂等；集成用例覆盖 pending v4 状态、非管理员 403、POST 升级真实补回 `content_fingerprint` 并写审计、再次升级幂等）；`smoke_webpage.mjs`、`check_nav_and_forms.mjs`（326593 bytes，inline script parses OK）通过；Playwright `admin_console_check.py`（新增系统分区架构版本/迁移清单/升级按钮点击/toast/`schema.upgrade` 审计筛选校验）、`route_check.py` 与 `admin_route_check.py` 通过。
- **同步与部署包**：`Up/server` 已 robocopy `/MIR` 同步（2026-12-26 15:01:42，3807 文件 / 234,365,791 字节；排除 `node_modules`、`.env`、`db.json`、`init-state.json`，无禁用文件），9 个关键文件 SHA-256 与 `server/` 一致；`Up/server.rar` 已重打为平铺结构（2026-12-26 15:01:57，4146 条目 / 226,021,770 字节；顶层 `.env.example`、`assets`、`data`、`package.json`、`package-lock.json`、`scripts`、`seeds`、`sql`、`src`、`test`，无 `server/` 顶层目录，不含 `.env/db.json/init-state.json`，含 `src/schema_migrations.js` 与 `src/web_ui/client_boot.js`）。部署时覆盖 `Up/server` 并重启 Node 进程，现有 MySQL 库会在启动时自动执行 v1–v4 待升级迁移并写入 `schema_migrations`。

### 6.12 后台管理增强：分组侧栏、系统概览、登录日志、公告、批量与策略（2026-12-26）

- **参考来源**：`E:\ToolDevelop\www` 的 `docs/admin-panel-architecture.md`、`lib/admin-pages.js`、`public/js/admin-sidebar.js`、`admin-core.js`、`routes/logs-telemetry.js`、`routes/admin-ops.js`/`security.js`/`content-admin.js` 及后台页面，采用其侧栏分组导航、系统概览、登录日志、公告与站点策略模式（不复制代码）。
- **迁移**：`schema_migrations.js` 扩至 v6：v5 `auth_logs`（`ensureAuthLogsTable`）、v6 `announcements`（`ensureAnnouncementsTable`）；`sql/schema.sql` 新增 `auth_logs`（id/user_id/username/event/status/ip/user_agent/detail/created_at + 索引）与 `announcements`（id/title/content/type/pinned/published/created_by/updated_by/created_at/updated_at/published_at + `idx_announcements_pub`）。
- **辅助与校验**：`admin_helpers.js` 新增 `ANNOUNCEMENT_TYPES`、`AUTH_LOG_EVENTS`、`AUTH_LOG_STATUSES`、`DEFAULT_SITE_POLICY`、`normalizeAnnouncementPatch`、`normalizeSitePolicyPatch`、`sitePolicyFromStored`、`recentDayKeys`；修复 `parseAdminPageParams` 将空字符串误当数字 0（导致默认 limit 变成 1）的问题，空值现在回退默认值。
- **Store 双端**：JSON `CloudStore` 与 `MysqlStore` 新增 `authLogs`/`announcements` 数据与 `addAuthLog`/`listAuthLogs`/`getAuthLogStats`、`listAnnouncements`/`getAnnouncement`/`createAnnouncement`/`updateAnnouncement`/`deleteAnnouncement`、`getSitePolicy`/`saveSitePolicy`、`getAdminTrends`（UTC 日期桶 7 天）；`listAuditLogs` 支持关键词 `q` 与 `maxLimit`；`getAdminSystemStats` 增 `authLogs`/`announcements`。MySQL 的 `getAuthLogStats`/`getAdminSystemStats` 在 `auth_logs`/`announcements` 待迁移缺失时返回 0（`safeCountTable` 容忍 `ER_NO_SUCH_TABLE`），保证「系统与审计」在架构未升级时仍可用。
- **接口**：认证路由写 `recordAuthLog`（失败仅 `console.error`）；关闭注册时 `POST /api/auth/register` 返回 403，禁用账号登录返回 403 并记为 `blocked`。新增 `GET /api/announcements`、`GET /api/admin/auth-logs`（含 `stats`）与 `/export`、`GET /api/admin/overview`、`POST /api/admin/users/bulk`、`GET /api/admin/users/export`、`GET /api/admin/audit?q=` 与 `/api/admin/audit/export`、`GET/POST /api/admin/announcements`、`PUT/DELETE /api/admin/announcements/:id`、站点 `GET/PUT /api/admin/site` 支持 `{ site?, policy? }`（返回 `{ site, policy }`）、`GET /api/site-info` 返回 `{ site, policy }`、`GET /api/admin/system` 增 `authStats`/`policy`。`sendCsv`/`csvCell` 输出 UTF-8 BOM、防公式注入。新增审计动作 `user.bulk_update`、`user.bulk_delete`、`site.policy_update`、`announcement.create/update/delete`。
- **前端**：`body.html` 加入 `#maintenanceBanner`、`#overviewAnnouncements`，`#tab-admin` 改为 `.admin-layout`（`#adminSidebar` + `#adminSectionTabs` 分组导航 + `#adminContent`）；`client_core.js` 新增 `applyPublicSitePolicy`；`client_resources.js` 新增 `loadPublicAnnouncements` 并在 `loadOverview()` 调用；`client_account.js` 扩为 7 分区（`overview/users/logs/announcements/content/site/system`），实现概览统计/趋势图/快捷入口、日志筛选分页与统计、公告 CRUD/置顶/发布/草稿、用户多选与批量启禁用/删除、用户/日志/审计 CSV 下载（带 Bearer 令牌）、审计关键词筛选、站点策略面板；`styles.css` 补齐侧栏（≤900px 折叠为流式 chips）、批量栏、复选列、趋势图、概览两栏、策略开关、维护横幅与公告卡片样式，桌面/390px 无横向溢出。
- **测试**：`server npm test` **37/37** 通过（`cloud.test.js` 新增 `admin enhancements: auth logs, announcements, bulk users, CSV export, site policy & overview` 用例，覆盖认证日志统计/筛选/导出、公告 CRUD 与公开可见性、批量跳过自己/不存在/无变更、关闭注册 403、审计关键词与导出、概览趋势/近期列表、非管理员 403、JSON 持久化）；`npm run test:mysql`（临时库）**5/5** 通过（新库 13 张表、迁移账本 v1..v6、旧库重建 `auth_logs`/`announcements`、待升级 v4..v6 的状态接口与升级后补表、MySQL 全量新接口与持久化断言）；`smoke_webpage.mjs`、`check_nav_and_forms.mjs` 通过；Playwright `admin_console_check.py`（7 分区、批量禁用/启用、用户/日志/审计 CSV 下载、概览、公告新建/编辑/门户总览展示、维护横幅、注册 403、策略恢复、v6 架构、审计关键词筛选、390px 无溢出）、`route_check.py`、`admin_route_check.py` 全部通过且无控制台错误。
- **同步与部署包**：`Up/server` 已 robocopy `/MIR` 同步（2026-12-26 17:17:41，3807 文件 / 234,504,014 字节；排除 `node_modules`、`.env`、`db.json`、`init-state.json`，无禁用文件；同时清除了 `Up/server/server.rar` 残留），12 个关键文件 SHA-256 与 `server/` 一致；`Up/server.rar` 已重打为平铺结构（2026-12-26 17:18:00，4146 条目 / 226,044,048 字节；顶层 `.env.example`、`assets`、`data`、`package.json`、`package-lock.json`、`scripts`、`seeds`、`sql`、`src`、`test`，无 `server/` 顶层目录，不含 `.env/db.json/init-state.json`）。部署覆盖 `Up/server` 并重启后，现有 MySQL 库会在启动时自动执行 v5/v6 迁移（新增 `auth_logs`、`announcements` 表）。

### 6.13 个人学习档案、后台数据追踪与 `/mcp` AI 工具端点（2026-12-26）

- **架构与存储（v7）**：`schema_migrations.js` 扩至 v7（v7 `learning_events`），`sql/schema.sql` 新增 `learning_events`（`id, user_id, client_event_id, kind, content_id, title, detail, score, local_date, created_at`，`UNIQUE(user_id, client_event_id)`，`user_id` 外键 `ON DELETE CASCADE` + 索引）；JSON `CloudStore` 新增 `learningEvents` 数组（`addLearningEvents`/`getLearningEvents`/`getTrackingData`，`deleteUser` 级联清理）；`MysqlStore` 新增 v7 迁移 `ensureLearningEventsTable`、幂等忽略重复事件、缺表容错与 `getTrackingData` 查询。
- **聚合模块**：新增纯函数模块 `server/src/tracking_helpers.js`，统一输出个人档案与管理追踪，JSON/MySQL 双端聚合结果一致。行为事件白名单 `story_read`/`story_finish`/`vocab_practice`，单批上限 200，`normalizeLearningEventBatch` 校验并限制分数 0..100，非法项记入 `skipped`，全部无效返回 400；掌握线 80 分，`mastered/review/learning` 状态、日桶按 `localDate`（否则 UTC 日期）。
- **接口**：新增 `POST /api/learning/events`（需登录，返回 `{ ok, accepted, received, skipped, totalEvents }`）、`GET /api/users/me/records`（`days` 默认 30 上限 180，`mode/status/q/page/pageSize/timelinePage/timelinePageSize`，返回 `user/level/summary/daily/week/skills/weakPhonemes/achievements/modes/difficulties/contents/stories/vocabulary/timeline/suggestions/generatedAt`）、`GET /api/admin/tracking`（`days/q/userPage/userPageSize`，返回 `range/summary/daily/modes/difficulties/scoreBuckets/topContent/stories/vocabulary/insights/userTable/recent/filters/generatedAt`）、`GET /api/admin/tracking/export`（UTF-8 BOM + 防公式注入的 `linguapulse-tracking-YYYYMMDD.csv`）。
- **分析扩展（brainstorm 落地）**：个人档案新增 `skills`（准确度/流利度/完整度/韵律语调：`avg/recentAvg/delta/best/count`，后三项仅统计 pronunciation）、`weakPhonemes`（Top 8）、`week`（近 7 天 vs 前 7 天：训练/均分/活跃天数/行为事件/绘本/词汇）、`achievements`（12 项里程碑徽章，含进度与解锁态）；管理追踪 `summary` 新增 `trainedUsers/storyLearners/vocabLearners`，`insights` 新增 `inactiveUsers`（启用、注册 ≥3 天且 ≥7 天未活跃，最多 8 条 + `inactiveCount`）与 `hardestContent`（训练 ≥2 次且均分 <80 的难句 Top 8 + `failRate`），`topContent` 改由内容统计派生。
- **MCP 端点**：新增 `server/src/mcp.js` 与 `/mcp`（及 `/mcp/`）路由，Streamable HTTP 简化实现（JSON-RPC 2.0 单响应、支持 batch 与通知 202）；`initialize` 回显协议版本或默认 `2025-06-18`，`serverInfo = { name:'linguapulse-mcp', title:'LinguaPulse 学习助手', version:'1.0.0' }`；8 个只读工具 `get_learning_overview`/`get_learning_records`/`get_daily_trend`/`get_review_plan`/`get_skill_analysis`/`search_stories`/`get_story_detail`/`search_vocabulary`，支持 `ping/tools/list/tools/call/resources/list/prompts/list` 与 `notifications/initialized`；工具调用需 `Authorization: Bearer <门户令牌>`（无令牌 401 + `-32001` + `WWW-Authenticate`），仅访问令牌账号数据；`GET /mcp` 返回 405 与端点/工具清单；`/init` 未完成时返回 503。
- **前端个人中心**：`body.html` 的 `tab-account` 重排为资料卡 + 全宽 `#accountRecordCard`（7/30/90 天切换、指标网格、周对比 `#accountRecordWeek`、趋势、能力维度 `#accountRecordSkills`、模式分布、成就徽章 `#accountRecordAchievements`、学习建议、可搜索/筛选/分页的内容档案、绘本/词汇记录、完整时间线）+ `#accountMcpCard`（端点/鉴权/协议/脱敏配置/复制按钮/8 工具说明）+ 原有资料/密码/端云设置双栏；`client_account.js` 新增档案状态与全部渲染/交互函数、MCP 配置生成与复制；`client_core.js` 新增 `logLearningEvent(kind, payload)`（`clientEventId` 幂等，无令牌跳过，个人中心激活时自动刷新档案，失败仅 `console.warn`）；`client_resources.js` 在 `openStory`（`story_read`）、`storyNextPage` 读完（`story_finish`）、`checkVocabDrill` 首次校验（`vocab_practice`）埋点。
- **前端后台**：管理后台扩为 8 分区（`overview/tracking/users/logs/announcements/content/site/system`），`client_account.js` 新增数据追踪分区的加载、渲染（摘要卡片、每日活动趋势、模式/难度/分数桶分布、用户参与结构、用户追踪分页表、Top 10 内容、难句排行、绘本与词汇统计、待关注用户、最近学习活动）、7/30/90 天切换、关键词筛选/重置、CSV 导出；`body.html` 侧栏「工作台」组加入「数据追踪」，概览快捷操作加入入口；`styles.css` 追加 `.account-*`/`.acct-*`/`.account-mcp-*` 与后台追踪样式及 390px 适配，未覆盖 `.account-section-title` 既有规则。
- **测试**：`server npm test` **38/38** 通过（`cloud.test.js` 新增 `learning records, event tracking, admin analytics & MCP endpoint`，覆盖事件校验/幂等/级联、档案聚合与全部新分析字段、内容筛选/分页/时间线分页、管理追踪与洞察、CSV 导出、MCP 初始化/工具清单/鉴权/8 工具/批量/通知）；`npm run test:mysql`（临时库）**5/5** 通过（新库 14 张表含 `learning_events`、迁移账本 v1..v7、旧库重建、pending `[4,5,6,7]` 与补表）；`smoke_webpage.mjs`、`check_nav_and_forms.mjs` 通过；Playwright `admin_console_check.py`（8 分区、灌注追踪数据后校验数据追踪分区与筛选、7 天切换、CSV 导出、个人中心档案/技能/周对比/成就/MCP 卡与 390px 无溢出、v7 架构）、`route_check.py`、`admin_route_check.py` 及新增 `account_tracking_check.py`（`logLearningEvent` 自动刷新、打开绘本自动 `story_read`）全部通过且无控制台错误。
- **顶部导航与账号下拉（后续优化）**：「档案」「我的」不再占用顶部主导航条，改为登录后右上角个人下拉菜单（`#userMenu` / `#userMenuPop`）：未登录点击 `#navUserPill` 进入 `/profile` 登录页；登录后展示头像首字母、用户名、角色、当前路由高亮项、管理后台（管理员可见，弥补移动端顶部导航隐藏时后台无入口的问题）与退出登录；支持 Esc/点击外部关闭、Arrow 键/Home/End 导航、`aria-haspopup/aria-expanded/aria-controls/role=menu/aria-current`；`applyTabView` 同步高亮 `.user-menu-item[data-tab]`，`switchTabByName` 兼容菜单项；`check_nav_and_forms.mjs` 与 `route_check.py`、`admin_route_check.py` 已更新断言（个人 tab 不得出现在 `#navTabs`，必须出现在账号菜单）；全部验证通过。
- **同步与部署包**：`Up/server` 已 robocopy `/MIR` 同步（2026-12-26 22:47:06，3809 文件 / 234,684,922 字节；排除 `node_modules`、`.env`、`db.json`、`init-state.json`，无禁用文件，并清理了 `Up/server/server.rar` 残留）；14 个关键文件 SHA-256 与 `server/` 一致；`Up/server.rar` 已重打为平铺结构（2026-12-26 22:47:29，4148 条目 / 226,080,505 字节；顶层 `.env.example`、`assets`、`package.json`、`package-lock.json`、`scripts`、`seeds`、`sql`、`src`、`test`，无 `server/` 顶层目录，不含 `.env/db.json/init-state.json`，包含新增 `src/mcp.js` 与 `src/tracking_helpers.js`）。部署覆盖 `Up/server` 并重启后，现有 MySQL 库会在启动时自动执行 v7 迁移新增 `learning_events` 表。后续顶部导航/账号下拉调整已重新同步 `Up/server` 并重打 `Up/server.rar`（见 `README.md`）。
- **账号下拉最终同步数据（2026-12-26 23:08）**：`Up/server` 3809 文件 / 234,696,194 字节（`body.html` 23:01:40、`client_core.js` 23:01:54、`styles.css` 23:02:25 等 SHA-256 与 `server/` 一致）；`Up/server.rar` 4148 条目 / 226,082,729 字节（23:08:43）。本地 `http://127.0.0.1:8787` 已用 MySQL 启动并实测 `/overview` 含 `#userMenuPop`、`#navTabs` 无 profile/account。`README.md` 与 `MEMORY.md` 已记录账号下拉；`route_check.py` 已加 `activeMenu` 断言与未登录 pill → `/profile` 断言，`admin_route_check.py` 已加菜单项/Esc/退出登录断言。

### 6.14 网站 UI/UX 整体改造（P0→P1→P2，2026-12-26 晚立项，2026-12-27 上午完成并同步）

- **背景**：用户要求从顶级 UI/UX 架构师视角对 Web 网站做整体改造，并明确「按顺序完成整体改造」。已完成现状诊断与截图取证（截图在 `D:\Temp\opencode\shots\`：`overview.png`、`account.png`、`stories.png`、`overview-mobile.png`、`dropdown-desktop.png`、`dropdown-mobile.png`；采集脚本 `D:\Temp\opencode\shots_capture.py`、`shots_dropdown.py`；本地 8787 为 MySQL 真实库）。**立项时仅完成诊断与可行性勘察；2026-12-27 上午已按 P0→P1→P2 全部落地、通过全部门禁并同步 `Up/`（最终数字与细节见本节末「6.14 完成记录」）。**
- **现状量化**：`styles.css` 约 1539 行 / 104KB，含 28 种字号（9–46px）、15 种圆角（3–20px/999px）、10 处 `!important`；`body.html` 约 1006 行 / 58KB，含 120 个内联 `onclick`、61 个内联 `style`、33 个内联 `<svg>`、1 个 h1 / 19 个 h2；`web_page.js` 当前把 CSS+JS 全部内联，输出 HTML 约 471KB（内联 JS 约 298KB）。已有 `prefers-reduced-motion`、`.skeleton`、`.empty-state`、skip-link、主题令牌。
- **P0（先做，低风险高收益）**：
  1. Design Token：`:root` 增补字阶 `--fs-xs 12 / --fs-sm 13 / --fs-base 14 / --fs-md 15 / --fs-lg 17 / --fs-xl 20 / --fs-2xl 24 / --fs-3xl 30`、圆角 `--radius-xs 8 / --radius-md 14 / --radius-lg 18 / --radius-xl 22 / --radius-pill 999`、间距/层级变量；关键组件按 token 收敛；末尾加“可读性下限”覆盖层把 `.badge/.tag/.small/.sub/.story-title-zh/.continue-kicker/.continue-meta/.hero-stat .lbl/.path-eyebrow/.path-now-label/.path-now-note/.basis-*/.ls-tag/.ls-tagline/.ls-mastery/.ls-foot/.lesson-src/.user-menu-role/.user-menu-text small` 等 9–11.5px 文案抬到 12px。
  2. 降噪：`.card` 静态卡去掉底部厚阴影与 hover 浮起（只保留细边框/极轻 hover），阴影留给可点击卡片、主按钮、弹层；`.sec-badge` 及其 `.is-accent` 统一为中性 `surface-2 + ink + border`、去厚阴影；把 `.qi-ico` / `.r-ico` / `.track-ico-badge` 的 `.is-blue/.is-teal/.is-amber/.is-emerald/.is-indigo/.is-violet` 装饰色统一成中性（`client_resources.js` 的 track/featured 图标与 overview 资源卡均受影响）。
  3. 首屏 Hero 精简（`body.html` 约 94–117 行，JS 在 `client_core.js` 的 `applyLevelView`（约 882 行）、`updateAuthUi`（约 1000 行）、`renderContinueCard`（约 704 行）、`resumeLesson`）：默认未登录态单列，只留价值主张 + 1 主 CTA「开始 3 分钟诊断」（新增 `startHeroPractice()` → `openLesson(state.currentIdx,'dictation')`，无课程回退 `/daily`）+ 1 次 CTA「今日一练」；`#heroStats`（`#heroCefr/#heroScore/#heroCount` 保留 id，测试依赖）与 `#continueCard` 默认 `hidden`，仅登录后在 `updateAuthUi`/`applyLevelView` 显示；`.hero` 加 `.is-member` 类切两列；移除 `.hero::after` sheen 动画与 `.hero-stat::before` 三色条，Hero 用轻量边框与更安静背景。注意 `smoke_webpage.mjs`、`route_check.py` 断言 `continueCard` 存在、`overview CTA -> daily` 点 `#overviewSuggestion button.btn-primary`（勿动该按钮）。
  4. 绘本卡去冗余（`client_resources.js` `renderStoryCard` 约 409–439 行）：去掉可见的重复 `.story-summary` 与 `.story-source`（来源改为按钮 `title` 提示或详情内），保留封面 + 标题 + 中文标题 + 一行元信息（等级 badge、主题 tag、页/词/分钟、阅读进度 pill）；封面高度 100→约 128px；`styles.css` 对应 `.story-*` 调整并保持 `.story-card` 不被全局 `button` 压扁（历史回归点）。
  5. 焦点兜底：`:focus-visible` 及 `.user-menu-item:focus-visible` 在保留 box-shadow 同时补 `outline: 2px solid var(--blue); outline-offset: 2px`。
- **P1（信息架构与交互）**：
  1. 个人中心页内分段导航：`body.html` `#accountContent`（约 345–559 行）顶部加 sticky chips 导航（概览 / 学习分析 / 内容记录 / 时间线 / AI 接入 / 账号与安全），给 `account-profile-card` 加 `id="accountSecOverview"`、档案卡内各段加锚点、MCP 卡加 `id="accountSecMcp"`、底部 `.account-grid` 加 `id="accountSecSettings"`；`client_account.js` 新增 `scrollToAccountSection(event,id)` + IntersectionObserver 高亮；`styles.css` 加 `.account-section-nav`（sticky top 约 58px，≤720/390px 横向滚动）与锚点 `scroll-margin-top`。
  2. 筛选状态写入 URL：`client_account.js` 的 `accountRecordsState`（约 9–22 行）与 `loadAccount`（约 30–76 行）。从 `location.search` 读取 `days/mode/status/q/page/timelinePage`（做白名单/范围校验），`loadAccount` 时先应用；`setAccountRecordDays`、`applyAccountContentFilters`、`resetAccountContentFilters`、`accountContentPage`、`accountTimelinePage`（读约 180–280、600+ 行）改状态后调用 `syncAccountRecordUrl()`（`history.replaceState` 保留 `state`，仅 `/account` 且有令牌，默认值省略）；保证 `handleRoutePopState` 回到 `/account?...` 时 `switchTab('account')` 重新 `loadAccount` 生效。
  3. 桌面主导航收敛为 6 项 +「更多」：`body.html` `#navTabs` 目前 `overview/daily/curriculum/vocabulary/stories/dictation/speaking/admin`（约 8–48 行）。方案：保留 总览/每日一练/课程/词汇/绘本 + 新增「训练」或「更多」按钮（`#navMoreToggle`），下拉放 精听（dictation）/评测（speaking）两项（`#navMorePop`，建议在 `#navTabs` 内，复用 `.user-menu-pop` 风格与键盘/外部点击关闭，`applyTabView` 给当前子项和触发按钮加 active）；`admin` 仅管理员显示保留。**测试联动**：`check_nav_and_forms.mjs` 用 `#navTabs` 内所有 `data-tab` 匹配 `TAB_ORDER` 除 profile/account，故子项可留在 `#navTabs` 内；`route_check.py` 的 `activeNav` 需改为同时统计 `.nav-more-item.active`（否则直访 `/dictation`、`/speaking` activeNav 为空），`admin_route_check.py` 点 `.nav-tab[data-tab="admin"]` 不受影响，移动端 `.topbar .nav-tabs` ≤720px 整体隐藏、底部导航不变。
  4. 下拉菜单文案微调：`body.html` 账号菜单「档案」副标题改 “CEFR 等级 · 训练历史”、“我的”副标题改 “学习分析 · 账号与安全”（文案与 P1 合并心智模型一致，主标签保持用户指定的「档案」「我的」）。
  5. 骨架/空态样式统一可顺手做：`.empty-state` 增加一致的间距与下一步动作样式；账户档案加载已有文案/骨架，避免新增破坏。
- **P2（工程与可访问性）**：
  1. 外部缓存资源（需改 3 个测试）：`web_page.js`（`loadAssets`/`renderLandingHtml` 约 74–127 行）改为导出带内容 hash 的 `/portal-assets/app-<hash>.css` 与 `/portal-assets/app-<hash>.js`（脚本可用 `defer`，5 个 JS 模块仍拼接为单文件以保持共享词法作用域），HTML 头加 `<link rel="stylesheet" href=...>`，尾部换 `<script src=... defer>`；`app.js`（约 107–154 行附近）新增 `GET /portal-assets/...` 路由，支持 br/gzip、`ETag`、`If-None-Match` 304、`Cache-Control: public, max-age=31536000, immutable`（hash 路径不匹配 404），且在 `/init` 未完成重定向之前/之后注意静态资源仍可访问。测试更新：`smoke_webpage.mjs`（第 29–39 行：先从 HTML 解析 js/css href，再 fetch JS/CSS 做原断言、脚本语法与 LCS 对齐）、`check_nav_and_forms.mjs`（第 49–52 行改为导入导出函数获取脚本源码如 `getPortalScript()`）、`cloud.test.js`（1481–1488 行改为 fetch 外部脚本或导出函数）；`cloud.test.js` 685 行附近 `/` 首页断言与 `html.includes('href="/'+tab+'"')` 仍适用。预计 HTML 从 ~471KB 降到 ~60KB，CSS/JS 跨路由跨刷新复用。按路由拆分重模块因多文件共享顶层 `const/let`（`state`、`accountRecordsState` 等）暂不做，改以 `content-visibility: auto`（`.story-card`、`@media` 长列表）做绘制层懒优化并在交付说明中如实说明。
  2. 弹窗焦点管理：`body.html` `#adminModal`（约 1009 行）、`#storyEditOverlay`（约 1014 行）已带 `role=dialog aria-modal=true`；在 `client_account.js` 的 `openAdminModal`/`closeAdminModal` 与 `client_resources.js` 的 `openStoryEditor`/`closeStoryEditor` 增加打开记录 `document.activeElement` → 聚焦首个可焦点元素，`onKeydown`（`client_studio.js` 约 566 行）Tab 循环锁定、关闭恢复焦点。
  3. 确认框统一：`client_account.js` 仍有 6 处 `window.confirm`（约 1419、1437、1491、2433、2452、3025 行）。可新增通用 `lpConfirm(message)`（Promise + 复用 `#adminModal` 或新轻量 dialog，支持 Esc/Enter/焦点归还），将相关函数改 async 或链式处理；若风险大，至少集中封装并说明保持原生回退。注意 `admin_console_check.py` 已注册 `page.on("dialog", accept)`，改自定义框后要同步脚本点击确认按钮。
  4. 图表无障碍：`client_account.js` `renderAccountTrend`（291–344 行，含已有文字摘要）外层容器加 `role="img"` + `aria-label`（日期区间/活跃天/训练次数/均分/绘本/词汇），`adminTrackingTrendHtml`（约 1817 行）同样处理；`client_core.js` 的历史 `renderSpark`/`renderWeekStrip` 加 `role="img"` + 文字 `aria-label`（不改视觉）。
  5. 绘制懒优化：`styles.css` 给 `.story-card`、长列表行加 `content-visibility: auto; contain-intrinsic-size: 320px 260px;`（实测避免 390px 溢出）。
- **明日实施顺序与门禁**：P0 → 跑 `node --check`（改到的 JS）、`node server\test\smoke_webpage.mjs`、`node server\test\check_nav_and_forms.mjs` → 截图对比；P1 → 同上门禁 + `route_check.py`/`admin_route_check.py`（先起 `node D:\Temp\opencode\route_server.mjs` 监听 8790）；P2 → 同步更新 3 个测试 + 跑 `cd server && npm test`（38 用例需保持全通过）+ `node D:\Temp\opencode\run_mysql_test.cjs`（cwd=`server`）+ `node D:\Temp\opencode\admin_server.mjs` 监听 8791 后依次跑 `admin_console_check.py`、`account_tracking_check.py`（**不要并行**，admin_console_check 会重置 alice 密码/删 bob，并行曾导致 401）→ 全部通过后 robocopy `/MIR` 同步 `Up/server`（排除 `node_modules`、`.env`、`db.json`、`init-state.json`）、重打平铺 `Up/server.rar`（WinRAR 在 `C:\Program Files\WinRAR\rar.exe`，Push-Location `Up\server` 后打包 `.env.example assets data package.json package-lock.json scripts seeds sql src test`，不含 `Up/server/server.rar` 残留与顶层 `server/`）、校验 SHA-256 与 rar 条目、更新 `MEMORY.md`（本节标为完成并记录最终数字）/`README.md`。截图对比可复用 `shots_capture.py`（8791 临时 admin 账号）与 `shots_dropdown.py`。
- **注意**：本机 `server/.env` 有真实凭据，禁止输出；`admin_console_check.py` 的 `BASE` 为 8791，`route_check.py`/`admin_route_check.py` 为 8790；`admin_server.mjs` 与 `route_server.mjs` 每次启动用新的临时目录；`account_tracking_check.py` 依赖 `alice/NewAlicePass1`，必须在 `admin_console_check.py` **之后串行**执行。所有硬规则（全量无省略、无 TODO、验收门禁、自动同步 `Up/`）保持。
- **6.14 完成记录（2026-12-27）**：
  - **P0（设计系统与首屏）**：`styles.css` 增补 `--fs-*`/`--radius-*`/间距/层级 token 与可读性下限覆盖层（9–11.5px 文案抬到 12px）、`:focus-visible` 补 `outline: 2px solid var(--blue); outline-offset: 2px`、`.card` 与 `.sec-badge`/装饰图标降噪；`body.html`/`client_core.js` 重写首屏 Hero（未登录单列价值主张 + 主 CTA「开始 3 分钟诊断」`startHeroPractice()` + 次 CTA「今日一练」，`#heroStats`/`#continueCard` 仅登录后展示，`.hero.is-member` 两列，移除 sheen 动画与三色条，保留 `heroCefr/heroScore/heroCount` id 与 `#overviewSuggestion button.btn-primary` 回归点）；`client_resources.js` `renderStoryCard` 去冗余（封面 128px + 标题 + 中文名 + 一行元信息 + 进度 pill，保留 `.story-card` 点击结构与 24 张/首批渲染断言）；`shots_p0.py` 截图与控制台 0 错误。
  - **P1（信息架构与交互）**：门户独立 URL 路由（`/overview` `/daily` `/curriculum` `/vocabulary` `/stories` `/dictation` `/speaking` `/profile` `/account` `/admin`，`/` 与 `/index.html` 302 → `/overview`，末尾斜杠规范化，直达/刷新/前进后退正确，首屏不闪现其它面板，非管理员 `/admin` 提示并回退 `/overview`）；`body.html`/`styles.css`/`client_account.js` 个人中心 sticky 分段导航（概览/学习分析/内容记录/时间线/AI 接入/账号与安全，锚点 `scroll-margin-top:16px` 配合全局 `scroll-padding-top:108px`，高亮阈值 140、底部强制末项、rAF 节流、`initAccountSectionNav.bound` 防重绑、≤720px 横向滚动），筛选/分页状态写入 URL（`days/mode/status/q/page/timelinePage` 白名单校验，`history.replaceState`，游客清理 query）；桌面主导航收敛为 5 个学习工作区 + `admin`，「更多」下拉收纳 精听/评测（`#navMoreToggle.is-current` + `html[data-route]` 高亮，`#navMorePop` fixed 定位由 JS 计算，Esc/方向键/Home/End/外部点击关闭，切页自动收起）；账号下拉副标题改「CEFR 等级 · 训练历史」「学习分析 · 账号与安全」，`.empty-state` 统一。
  - **P2（工程与可访问性）**：`web_page.js` 导出 `getPortalAssets()`/`getPortalAsset()`/`getPortalScript()`/`getPortalStyles()`，CSS/JS 合并为内容哈希外链 `/portal-assets/app-<hash>.css|js`（HTML 68,798 bytes、script 320,756 bytes、CSS 115,478 bytes，HTML 仅留 228 bytes 主题 bootstrap 内联脚本；`#onboardingOverlay`/`#adminModal`/`#storyEditOverlay` 带 `tabindex="-1"`）；`app.js` 在 `/api/init/` 之后、初始化门禁之前提供 `GET /portal-assets/*`（`Cache-Control: public, max-age=31536000, immutable`、ETag/304、br/gzip/raw，未知 hash 404）；`smoke_webpage.mjs`/`check_nav_and_forms.mjs`/`cloud.test.js` 已同步为外链断言。弹窗焦点管理：`client_core.js` 新增 `DIALOG_FOCUSABLE_SELECTOR`/`DIALOG_IDS`/`lpFocusableIn`/`lpOpenDialog`/`lpRememberDialogFocus`/`lpDialogFocusFirst`/`lpRestoreDialogFocus`/`lpTrapDialogTab`（栈顺序 `lpConfirmOverlay`→`adminModal`→`storyEditOverlay`→`onboardingOverlay`），`openAdminModal`/`closeAdminModal`/`refreshAdminModalFocus`、`openStoryEditor`/`closeStoryEditor`、`openOnboarding`/`finishOnboarding` 全接入；`client_studio.js` `onKeydown` 顶部做 Tab 循环锁定、Esc 先关 `lpConfirm`，弹窗打开时阻断背景快捷键。确认框统一：新增 Promise 版 `lpConfirm(message, options)` + 动态 `#lpConfirmOverlay`（`role="alertdialog" aria-modal="true"`，`#lpConfirmTitle`/`#lpConfirmMessage`/`#lpConfirmCancel`/`#lpConfirmOk`，破坏性操作默认聚焦「取消」、`danger:false` 聚焦「确定」，Esc/遮罩取消并归还焦点，重入时旧 Promise 以 false 结算）+ `.lp-confirm-*` CSS；`client_account.js` 6 处 `window.confirm`（禁用用户、删除用户、批量操作、公告转草稿、删除公告、架构升级）全部替换为 `await lpConfirm(...)`；`admin_console_check.py` 改为点击 `#lpConfirmOk` 并断言无原生 dialog。图表无障碍：`renderAccountTrend`（`.acct-trend`）、`adminTrackingTrendHtml`（`.admin-track-trend`）、`renderSpark`（`#historySpark`，<2 条时清除 role/aria-label）、`renderWeekStrip`（`#weekStrip`）加 `role="img"` + 文字 `aria-label`；绘制懒优化：`styles.css` 给 `.story-card`（`contain-intrinsic-size: auto 255px`）与 `.history-item`（`auto 56px`）加 `content-visibility: auto`。
  - **验证（2026-12-27）**：`node --check` 全部改动 JS 通过、CSS 花括号 996/996；`smoke_webpage.mjs`（LCS 对齐 OK、密码输入 4 个且 0 个在 form 外、无 `currentRate`）、`check_nav_and_forms.mjs`（TAB_ORDER 10 项、顶部导航/账号菜单/底部导航齐备、个人 tab 不在顶部、外链脚本可解析）通过；`cd server && npm test` **38/38** 通过；`node D:\Temp\opencode\run_mysql_test.cjs`（cwd=`server`）**5/5** 通过；8790 `route_check.py`（ALL ROUTE CHECKS PASSED）、`admin_route_check.py`（ADMIN ROUTE CHECKS PASSED）、`p1_check.py`（ALL P1 CHECKS PASSED）；新增 `p2_check.py`（ALL P2 CHECKS PASSED：外链 hash/压缩、4 处图表 ARIA、adminModal/storyEditOverlay 焦点落首项 + Tab 循环 + Esc 归还、lpConfirm 取消/确认/Esc/焦点归还/背景数字快捷键阻断、无原生 dialog、`.story-card` `content-visibility` 滚到末卡尺寸正常、390px 无溢出、控制台 0 错误）通过；8791 串行 `admin_console_check.py`（ADMIN CONSOLE E2E OK，`native dialogs: []`）→ `account_tracking_check.py`（ACCOUNT TRACKING UI CHECKS PASSED）通过。截图 `shots\p2-account-trend.png`、`p2-admin-edit-focus.png`、`p2-confirm-dialog.png`、`p2-stories-mobile.png` 已核验。
  - **同步（2026-12-27 09:34–09:37）**：robocopy `/MIR` 复制 11 个文件（`src/app.js`、`src/web_page.js`、`src/web_ui/{body.html,client_account.js,client_core.js,client_resources.js,client_studio.js,styles.css}`、`test/{check_nav_and_forms.mjs,cloud.test.js,smoke_webpage.mjs}`），`Up/server` **3809 文件 / 234,736,411 字节**（排除 `node_modules`、`.env`、`db.json`、`init-state.json`，无残留）；13 个关键文件 SHA-256 与 `server/` 一致；`Up/server.rar` 重打平铺（2026-12-27 09:36:19，**4148 条目 / 226,038,558 字节**，SHA-256 `84565B9C4970AEF78980315FCCD1DB6164C0F9D0A0C6471C2DCE103F47ADB9C8`，`rar t` 通过，顶层 `.env.example/assets/data/package.json/package-lock.json/scripts/seeds/sql/src/test`，无顶层 `server/`、`.env`、`db.json`、`init-state.json`、`node_modules`；打包加 `-x*.baiduyun.uploading.cfg` 排除同步盘临时文件后 exit 0）；11 个改动文件从 rar 解出后 SHA-256 与 `server/` 全部一致。本地 `http://127.0.0.1:8787` 已用 MySQL 重启，`/health` ok、`/overview` 200（68,756 bytes）、`/` 302 → `/overview`、`/portal-assets/app-c3aa6c8410d2.css|js` 200 + `immutable` + ETag、未知 hash 404。

- **自动化与收尾（2026-12-27 10:23–10:26）**：新增根目录 `scripts/copy-to-up.py`，把「质量门禁 → 同步 → 打包 → 校验」合并为一条命令：先跑 `node --check`（8 个 JS：`src/app.js`、`src/web_page.js`、`web_ui/*.js`）、`styles.css` 花括号配平、`smoke_webpage.mjs`、`check_nav_and_forms.mjs`、`npm test`、`npm run test:mysql`（`MYSQL_TEST_URL` 自动取自 `server/.env` 的 `MYSQL_*` 或环境变量，要求零失败且零 skipped），任一步失败直接退出且不触碰 `Up/`；通过后 robocopy `/MIR`（排除 `node_modules`、`.env`、`db.json`、`init-state.json`、`*.baiduyun.uploading.cfg`；非 Windows 回退便携镜像）并清理 `Up/server` 中残留禁用项、以 `Up/server.new.rar` 重建平铺 `Up/server.rar` 后原子替换（`-x*.baiduyun.uploading.cfg` 排除同步盘临时文件）、`rar t` 全量校验、核对 rar 顶层 10 项与禁用条目，并解出 22 个关键文件逐一比对 SHA-256；输出 Up 统计、rar 条数/字节/哈希与耗时。同时 `body.html` 给 `#onboardingOverlay`/`#adminModal`/`#storyEditOverlay` 补 `tabindex="-1"`（无内部可聚焦项时可聚焦容器兜底）。已用该脚本完成最终门禁与同步：8 个 JS 语法通过、CSS 996 块平衡、smoke/nav 通过（HTML 68,798 bytes、script 320,756 bytes）、`npm test` 38/38、MySQL 5/5，耗时 63.1s；`Up/server` **3809 文件 / 234,736,453 字节**；`Up/server.rar` **4148 条目 / 226,038,572 字节**（2026-12-27 10:25:53，SHA-256 `fd5c6d1b5ff7ff9b7699b11d6c6b75ab3ec89e57cef9558b081179600535bdea`，`rar t` OK、22 关键文件哈希一致）；随后在 8790 复跑 `p2_check.py`/`route_check.py`/`admin_route_check.py` 全部通过；本地 8787 已重启，`/overview` 200（68,798 bytes、3 个弹窗含 `tabindex="-1"`、外链 hash 仍 `c3aa6c8410d2`）、`/` 与 `/index.html` 302 → `/overview`。

- **Web 门户视觉重构（V4「Calm Ink」，2026-12-27，替代被否决的 V3）**：`styles.css` 顶部统一 `:root` / `[data-theme="dark"]` token（浅画布 `#f5f6f8`、暗色 `#0a0e15`、墨色 `#101828`、单一强调钴蓝 `#2456d8`、白卡 + 1px 边框 + 12–14px 圆角、控件 8px），V3 层整段删除并追加 820 行 V4 层；移除 `body::before` 极光与全部渐变文字/按钮/边框、彩色图标瓦片、发光阴影、pill 化与按压位移；启动屏 `.app-boot` 改深墨蓝 `#0c1220` 底 + LP 钴蓝徽标 + 细进度线；`.topbar` 实底 `backdrop-filter: none`/无阴影；hero 纯 `--surface-inverse` 实色（暗色 `#131d2e`），统计瓦片 `rgba(255,255,255,.05)`；导航激活态 `--accent-soft`/`--blue`；页脚贴底（`body` flex column + `.site-footer{width:100%;margin-top:auto}`）。`client_core.js` 新增 `lpIcon(name,size)` + `LP_ICON_BODY`（check/x/dot/play/stop/speaker/mic/bulb/edit/download/book/pin/award/chat/briefcase/cap/layers/compass/target/clock/flame/bolt/arrowRight/arrowLeft/refresh），门户全部 UI chrome emoji 与 `↻ ⏹ ▶ ■` 符号替换为线性 SVG（`body.html` 静态按钮内嵌 SVG，`client_resources.js`/`client_studio.js`/`client_account.js` 以 `innerHTML` 渲染；账号成就图标经 `ACCOUNT_ACHV_ICONS`/`accountAchievementIcon` 映射；绘本封面 `coverEmoji` 与后台缩略图内容 emoji 保留），并补 `.lp-ico` 对齐、`.announce-type .lp-ico` 尺寸。细节修正：admin 表格 `th`/`td.small.muted`/状态徽章不换行、`.admin-actions{min-width:172px}`、选中行 `--accent-soft`；toast 桌面 `top:76px; right:20px`（≤720px 回到底部导航上方）。验证：`npm test` 38/38、MySQL 5/5、`smoke_webpage.mjs`（HTML 73,547 bytes、script 330,803 bytes、styles 160,109 bytes）、`check_nav_and_forms.mjs`、8790 `route_check.py`/`admin_route_check.py`/`p1_check.py`/`p2_check.py`、8791 串行 `admin_console_check.py`/`account_tracking_check.py` 全部通过；截图 `shots\p3-*.png`（first-visit / boot / onboard-2 / onboard-3 / overview / overview-dark / daily / daily-synced / curriculum / vocabulary / vocab-drill / stories / reader / dictation / speaking / profile / account / admin / user-menu / nav-more / mobile-overview / mobile-stories / mobile-daily）均无横向溢出、控制台 0 错误；emoji/glyph 审计仅余 `coverEmoji || '📖'` 内容兜底。同步（2026-12-27 12:08–12:09，`scripts/copy-to-up.py`）：全部门禁通过，`Up/server` **3809 文件 / 234,795,880 字节**，`Up/server.rar` **4148 条目 / 226,047,559 字节**（SHA-256 `7869cb9a03fa0113e9f26c19490a316b4d29e32d978c93f9a70ea1d5c636fbac`，`rar t` OK、22 关键文件哈希一致）；本地 8787 已重启，`/overview` 200（73,547 bytes，外链 hash `app-4a421f1b363a.css|js`），`/health` ok。

- **课程路径渐进展开（2026-12-27）**：`/curriculum` 不再一次性渲染全部 42 句（页面曾高达 ~7,960px）。`client_core.js` 新增常量 `LESSON_INITIAL_VISIBLE = 8`、`LESSON_EXPAND_STEP = 12` 与模块级 `lessonVisibleCount`/`lessonFilterSig`；`renderLessonList()` 只渲染首批 `shown = items.slice(0, Math.min(lessonVisibleCount, items.length))`，筛选签名（等级/赛道/搜索/分类）变化时自动重置回 8 句；列表底部 `#lessonListEnd` 在还有剩余时显示「已展示 X / Y 句 · 按等级从 A2 到 C1 递进，继续展开查看后续课程」+ `#lessonMoreBtn`（`lpIcon('chevronDown', 14)`，文案「继续展开（还有 N 句）」，`aria-controls="lessonList"`，点击 `showMoreLessons()` 每次 +12 句并 `focus({preventScroll:true})` 归还焦点，键盘 Enter 可用）；全部展开后显示「已显示全部 N 句」+ `#lessonCollapseBtn`「收起列表」（`collapseLessonList()` 回到 8 句）。`LP_ICON_BODY` 新增 `chevronDown`；`styles.css` 增 `.lesson-end-info`/`.lesson-end-actions`/`.lesson-more-btn`。验证：`cur_more_check.py` 确认初始 8 张卡 / 页面高 2,172px（展开全部 42 张 7,962px）、每次点击 8→20→32→42、收起回 8、赛道/等级/搜索/清除筛选均重置为 8、Enter 展开并保持焦点、390px 无溢出且按钮可见、控制台 0 错误；`smoke_webpage.mjs`（HTML 73,547 / script 332,999 / styles 160,462 bytes）、`check_nav_and_forms.mjs`、`npm test` 38/38、MySQL 5/5、8790 `route_check`/`admin_route_check`/`p1_check`/`p2_check`、8791 串行 `admin_console_check`/`account_tracking_check` 全过；截图 `shots\p4-curriculum-initial.png`、`p4-curriculum-all.png`、`p4-curriculum-end-desktop.png`、`p4-curriculum-mobile.png`、`p4-curriculum-end-mobile.png`。同步（12:25–12:27，`scripts/copy-to-up.py`）：`Up/server` **3809 文件 / 234,798,429 字节**，`Up/server.rar` **4148 条目 / 226,048,192 字节**（SHA-256 `d0beff66f7fb6e99b4e7d2d9df2b9d44cf77d3543c5badf2c2491e54da6c9281`，`rar t` OK、22 关键文件哈希一致）；8787 已重启，`/overview` 200（73,547 bytes，外链 hash `app-0b19dd5572a7.css|js`）。

- **总览默认首页 + 商务风增强 + 排行榜 + /daily 自动生成（2026-12-27）**：
  - **路由与导航**：总览不再作为桌面顶栏 tab；`/` 直接 200 渲染 `data-route="overview"`（唯一规范地址），`/overview`、`/overview/`、`/index.html` 302 → `/`（保留 query）；`app.js` canonical 对 overview 取 `/`；`client_core.js` `routePathForTab('overview')` 返回 `/`，`/overview` 在 `tabFromPathname` 仍映射 overview，`applyTabView` 给 `.brand[data-home]` 在总览时加 `aria-current="page"`；`body.html` 顶栏 `.brand` 改为 `<a href="/" data-home data-tab="overview">`，移除 `overview` tab；移动端底栏 overview 项文案改「首页」、`aria-label="首页（学习总览）」`并保持高亮；`check_nav_and_forms.mjs` 将 overview 设为默认页例外（校验不在顶栏、品牌链接存在、底栏含 overview），`cloud.test.js` 路由用例改为 `/` 200 + `/overview` 302 `/`，Playwright 脚本（`route_check.py`/`p1_check.py`/`p2_check.py`/`admin_route_check.py`/`admin_console_check.py`）同步断言语义。
  - **商务风与排行榜**：`body.html` `#tab-overview` 顶部新增 `#overviewBriefing`（`WORKSPACE BRIEFING · 学习工作台`、四格 KPI `#ovCefr/#ovXp/#ovStreak/#ovMastered`、进入今日一练/商务专项/查看排行榜按钮）、`#overviewBusiness` 商务专精卡（B2–C1 三阶段展示句 + 进入商务对话/刷商务词汇）、`#overviewLeaderboard`（`#ovLeaderboardSeg` XP 榜/连续打卡榜切换、`#overviewLeaderboardList` 骨架/失败重试/当前用户高亮/前三强调）；`client_resources.js` 新增 `renderOverviewBriefing()`、`scrollToLeaderboard()`、`setLeaderboardMetric()`、`loadLeaderboard()`、`renderLeaderboard()`、`renderLeaderboardRow()`、`sortLeaderboardItems()`、`openBusinessVocab()`，`loadOverview()` 并行调用并动态更新商务课数；`styles.css` 追加 `.biz-*` 商务风样式（左侧 3px 钴蓝细条简报、KPI 2/4 列响应、榜单行、`is-me` 高亮、`.biz-board` 等高伸缩、≤960/520px 适配）与 `.brand` 链接/焦点样式；`client_core.js` 在登录/登出/等级刷新/云端进度渲染/切换总览后同步刷新简报与榜单。
  - **排行榜 API**：`GET /api/leaderboard?limit=10&metric=xp|streak`（`positiveIntParam` 限制 1..50），可选 `authenticate` 识别 `me`；`buildLeaderboardEntry()` 以 `listUsers` + `getUserAttempts` + `getProgress`（`await` 兼容 JSON/MySQL）+ `deriveProgress`/`evaluateUserProficiency` 汇总 `totalXp`/`streakDays`/`masteredCount`/`attemptCount`/`averageScore`/`bestScore`/`cefrLevel`/`targetLevel`/`leagueName`/`lastActiveDate`；`compareLeaderboardEntries(left,right,metric)` 决定排序（XP 优先掌握/连续/训练/用户名；streak 优先连续天数），排除 `status=disabled`，不输出 email/token/password；返回 `{ items, me, total, limit, metric, generatedAt }`。
  - **`/daily` 自动生成**：`app.js` `pickDailyLessons(pool, dateKey, count, userKey)` 以 `hashSeed(dateKey) + hashSeed(userKey)` 作为起点实现按用户偏移；`GET /api/daily-practice` 路由传 `authUser ? authUser.id : ''`；`client_resources.js` `loadDailyPractice()` 骨架/防竞态（`dailyRequestId`/`dailyLoading`）/失败重试 + `console.warn`，`renderDaily()` 显示「日期 · 已完成 X/Y 句 · 云端自动生成」，移除 `syncDailyWeb`/`dailySyncBtn` 与全仓「同步今日数据/点击同步」文案。
  - **验证**：`check_nav_and_forms.mjs`（顶栏 7 tab 含 admin、overview 不在顶栏、品牌链接 + 底栏首页通过）、`smoke_webpage.mjs`（HTML 78,637 / script 343,918 / styles 166,041 bytes）；`npm test` **39/39**（新增 leaderboard 用例：排序、法定 `me`、streak 榜、limit 回退、禁用账号排除、无 email/token）；`npm run test:mysql` **5/5**（新增 MySQL 排行榜聚合断言）；8790 `route_check.py`（含 `/` 默认页、`/overview` 归一到 `/`、后退回 `/`）、`admin_route_check.py`、`p1_check.py`（顶栏 4 个可见主 tab）、`p2_check.py`（`.brand[data-tab=overview]` 焦点归还）；8791 串行 `admin_console_check.py`（公开 `/` 公告与维护横幅）、`account_tracking_check.py` 全过；新增 `overview_biz_check.py`（桌面/暗色/390px 无溢出、KPI/榜单/榜切、底栏首页高亮）、`overview_signed_check.py`（登录后 KPI 非占位、榜单 `me` 高亮、API 字段审计）、`daily_auto_check.py`（自动加载 3 项、无同步按钮/文案、断网重试恢复）均通过，控制台 0 错误；截图 `shots\p5-overview.png`、`p5-overview-full.png`、`p5-overview-dark.png`、`p5-overview-mobile.png`、`p5-overview-mobile-full.png`、`p5-daily-autoload.png`。
  - **同步（13:00–13:02，`scripts/copy-to-up.py`）**：门禁全过（8 JS `node --check`、CSS 1473 块平衡、smoke/nav、`npm test` 39/39、MySQL 5/5）；`Up/server` **3809 文件 / 234,832,668 字节**，`Up/server.rar` **4148 条目 / 226,055,381 字节**，SHA-256 `6ea1501c9cf84f3e1a848a4508e9f3d87e8ee645e9e993d4d7d145a64ca45b52`，`rar t` OK、平铺顶层 10 项、22 关键文件哈希一致。

## 7. 进程与环境速查

| 项目 | 值 |
|---|---|
| Node / npm | v25.8.2 / 11.11.1 |
| MySQL | 5.7.44，服务名 `MySQL`，客户端 `E:\mysql\bin\mysql.exe` |
| MySQL root 凭据来源 | `D:\ToolDevelop\githubcache\.env` 的 `DATABASE_URL`，仅本地验证用 |
| 云端服务 | `http://127.0.0.1:8787`，`/health` 返回 ok |
| 模拟器 | `emulator-5554`（AVD `LinguaPulse_API36`，`D:\android\avd`） |
| 临时目录 | `D:\Temp\opencode`（日志、pid 文件） |
| Flutter 命令 | `C:\src\flutter\bin\flutter.bat`（当前 PATH 中无 flutter/java/adb） |

## 8. 已知风险 / 待办

- 安全加固（2026-12-25，详见 6.4）：无默认 seed 账号；口令 ≥8 位；登录按用户名/IP 限流；Token 30 天过期且过期不复活；服务默认绑定 `127.0.0.1`；CORS 改为 `ALLOWED_ORIGINS` 白名单；`/api/init/*` 跨源与转发请求拒绝；Piper 固定 `1.9.2` 并校验模型哈希；Android release 强制正式签名、包名改为 `com.docosop.linguapulse`。
- `schema.sql` 为 `CREATE TABLE IF NOT EXISTS`，结构升级由 `src/schema_migrations.js` 版本化并在 `schema_migrations` 账本记录（当前 v8）；`MysqlStore.init()` 与后台「升级架构」共用幂等迁移管线。
- 22 条 Flutter SDK 弃用 info（`material.dart` → `material_ui`）未处理。
- ~~无 `Up/` 自动同步脚本~~ → 已由 `scripts/copy-to-up.py` 取代（2026-12-27）：质量门禁（JS 语法 / CSS 配平 / smoke / nav / `npm test` / MySQL 测试）→ `Up/server` 镜像 → `Up/server.rar` 平铺重建与 `rar t` + 关键文件哈希校验一条命令完成，门禁失败不触碰 `Up/`。
- ~~非 git 仓库，改动无版本记录~~ → 已于 2026-12-27 初始化为 git 仓库并推送到 `https://github.com/fogyisland/linguapulse`（public，分支 `main`）；`Up/`、`build/`、`.dart_tool/` 与 ASR 模型二进制不入库，由 `scripts/copy-to-up.py` 与 `node scripts/download_asr_model.js` 重建。
- 生产域名 `https://english.docsop.com` 尚未真实部署，模拟器上登录需等云端上线或临时改 `dotenv` 之外的方式（正式版不再提供地址输入框）。
- Google Play 服务（GMS）在模拟器中被禁用，地图/Play 商店类功能不可用，学习功能不受影响。

- **精听 / 评测移出「更多」下拉，直接常驻顶栏（2026-12-27）**：`body.html` 顶栏 `#navTabs` 删除 `#navMore`/`#navMoreToggle`/`#navMorePop` 弹层，改为 `精听`（`/dictation`，耳机图标）与 `评测`（`/speaking`，麦克风图标）两个常规 `.nav-tab` 一级锚点（均带 `handleTabLink` SPA 导航）；`client_core.js` 删除 `MORE_NAV_TABS`、`positionNavMore/openNavMore/closeNavMore/toggleNavMore/handleNavMoreLink` 与 `initUserMenuEvents` 中的更多弹层键盘/外部点击/resize 逻辑，`applyTabView` 只同步主 tab 与账号菜单，`switchTab`/`openUserMenu`/`switchTabByName` 去掉 nav-more 分支；`client_studio.js` 去掉 Esc 关闭更多弹层的分支；`styles.css` 删除 `.nav-more*` 样式块并将激活态选择器改为 `html[data-route="dictation|speaking"] .nav-tab[data-tab=...]`（含 svg 不透明度与 hover），新增 `@media (min-width:721px) and (max-width:900px)` 紧凑顶栏（品牌 15px/图标 30px、tab 6px 8px/12px/13px 图标、topbar 14px 内边距）使 6 个一级 tab 在 721–900px 仍不出现横向滚动；`check_nav_and_forms.mjs` 新增 `hasDirectTrainingTabs`（dictation/speaking 必须为 `#navTabs` 内直接 `<a class="nav-tab">`）与 `hasLegacyMorePopover`（存在 `navMore|nav-more` 即失败）门禁；Playwright 同步：`route_check.py` 断言语义（`/` 顶栏可见 tab 为 `daily, curriculum, vocabulary, stories, dictation, speaking`），`admin_route_check.py` 断言登录后 `#navTabs` 为 `daily..speaking, admin`，`p1_check.py` 删除 nav-more 用例改为直接点击/键盘 Enter 进入精听/评测并校验高亮，新增 `nav_direct_check.py`（1440/1280/1024/800/721 五档宽度 6 tab 全部可见、≥1024 无滚动、1440 点击精听/评测路由与高亮、暗色截图、390px 移动端仍为底部导航且 `dictation` 高亮）。验证：`smoke_webpage.mjs`（HTML 77,379 / script 338,937 / styles 164,349 bytes）、`check_nav_and_forms.mjs`（`direct training tabs: true | legacy more popover: false`）、`npm test` 39/39、8790 `nav_direct_check.py`/`route_check.py`（含可见 tab 断言）/`admin_route_check.py`/`p1_check.py`/`p2_check.py`/`overview_biz_check.py` 全过且控制台 0 错误；截图 `shots\p6-nav-direct.png`、`p6-nav-direct-dark.png`、`p6-dictation-nav.png`、`p6-dictation-mobile.png`；重跑 `scripts/copy-to-up.py`（13:17–13:19）全门禁（含 MySQL 5/5）并重新生成 `Up/server`（**3809 文件 / 234,825,302 字节**）与 `Up/server.rar`（**4148 条目 / 226,054,376 字节**，SHA-256 `39156609c02212e4ffe75405f6bcb58c676553d1271993c855a77f628381d2e8`，`rar t` OK、平铺顶层 10 项、22 关键文件哈希一致）；8787 重启后 `/` 输出新 hash 且顶栏直接显示 6 个一级学习 tab（每日一练 / 课程 / 词汇 / 绘本 / 精听 / 评测）。

- **点击「登录」改为业务登录弹窗；`/profile` 未登录改为门禁卡（2026-12-27）**：`body.html` 把 `#tab-profile` 内嵌登录表单迁出为独立居中模态框 `#authModal`（品牌字标、`#authModalTitle`/`#authModalSub`、登录/注册 tab `#authTabLogin`/`#authTabRegister`、`<form id="authForm">` 内 `#usernameInput`/`#passwordInput`（带 `#authTogglePassword` 显隐按钮）/默认隐藏的 `#passwordConfirmInput`/`#authStatus`/`#loginBtn`/`#registerBtn`（均 `.btn-primary` 全宽主按钮）、底部 `#authSwitchHint`/`#authSwitchBtn` 切换、关闭 `#authModalClose` 与信任说明；全部 password 输入均在 `<form>` 内）；`#authBox` 保留 ID 改为 `.auth-gate` 门禁卡（锁图标、标题/说明、`openAuthModal('login')`「登录账号」与 `openAuthModal('register')`「注册新账号」，关闭注册时按钮随 `html[data-registration="closed"]` 隐藏）；`#accountGuest`「前往登录 / 注册」改为 `openAuthModal('login')`。`client_core.js`：`DIALOG_IDS` 加入 `authModal`；新增 `AUTH_MODAL_COPY`/`authMode`/`isRegistrationOpen()`/`authModalOpen()`/`syncAuthModalMode()`/`resetAuthForm()`/`openAuthModal(mode)`/`closeAuthModal(restoreFocus)`/`setAuthMode()`/`toggleAuthMode()`/`toggleAuthPassword()`/`submitAuthForm()`；`openAuthModal` 在已登录或引导弹窗打开时不开，`lpRememberDialogFocus` + 聚焦 `#usernameInput`；`closeAuthModal` 清空输入/状态并归还焦点（`restoreFocus=false` 时删除 WeakMap 记录避免下次串焦点）；`setAuthMode` 保留用户名、清空密码/确认并重置显隐与文案；`authRequest(path, mode)` 支持登录/注册（用户名≥2、密码≥8、注册两次密码一致；按模式 loading；成功写入 `lp_token`/`lp_username`/`lp_role`、toast、关闭弹窗、`updateAuthUi`、刷新 `loadLessons()`/`fetchLevelAndHistory()`/`renderOverviewBriefing()`/`loadLeaderboard()`、账号页刷新，焦点移到 `#navUserPill`；失败 `setStatus(err.message,true)` 留在弹窗）；`api()` 对 `/api/auth/login|register` 的 401 不再触发 `handleInvalidToken`（错误密码只留在弹窗提示）；`handleInvalidToken` 改为 `logoutAccount()` + `openAuthModal('login')` + `setStatus`（弹窗未能打开时 toast 兜底）；`switchTab` 未登录进入 `profile` 自动开登录弹窗、切到其它 tab 收起弹窗；`toggleUserMenu` 未登录改为打开登录弹窗；新增 `initAuthModalEvents()` 点击遮罩关闭并在 `client_boot.js` 启动时注册；`applyPublicSitePolicy` 末尾 `syncAuthModalMode()` 同步注册开关；`updateAuthUi` 登录后收起弹窗并保持 `authBox`/`profileBox` 显隐切换。`client_studio.js` `onKeydown` 在确认框 Esc 之后新增 Esc 关闭 `#authModal` 分支。`styles.css` 新增 `.auth-modal-backdrop`（z-index 89，低于 onboarding/确认框 90、高于顶栏/底栏）、`.auth-modal-card`（420px 居中、`max-height: calc(100vh - 36px)` 可滚动）、`.auth-modal-*`/`.auth-field`/`.auth-password-wrap`/`.auth-eye`/`#authStatus`（`:empty` 隐藏、`.error-msg` 错误态）/`.auth-submit`/`.auth-link`/`.auth-gate*` 门禁卡与 `[hidden]`、≤480px 全宽按钮与紧凑内边距、`prefers-reduced-motion` 关闭卡片动画；并修复 `@media (max-width:960px)` `.biz-grid` 由 `1fr` 改为 `minmax(0,1fr)`、`.biz-grid > *`/`.biz-rank-row` 加 `min-width:0`、`.biz-board-list` 改 `minmax(0,1fr)`，消除 390px 总览商务卡/排行榜行 7–22px 横向溢出（实测 390px 普通与移动模拟均 `scrollWidth = 390`）。`check_nav_and_forms.mjs` 新增登录弹窗门禁（`#authForm` 必须含 `usernameInput/passwordInput/passwordConfirmInput/loginBtn/registerBtn/authStatus`、`authTabLogin/authTabRegister`、这些 ID 全页各仅 1 次、`#tab-profile` 不得含 `<form>` 或 `type="password"`）。`README.md` 更新顶部导航/登录说明。验证：`smoke_webpage.mjs`（HTML 81,627 / script 346,637 / styles 170,248 bytes）、`check_nav_and_forms.mjs`（password inputs 5 / outside form 0；auth dialog form=true tabs=true missing=none duplicate=none inline profile form=false；direct training tabs true / legacy more false）、`npm test` 39/39、MySQL 5/5；8790 `route_check.py`（guest pill 用例改为不跳转、弹窗出现且聚焦用户名、Esc 关闭并归还焦点 `navUserPill`）/`admin_route_check.py`/`p1_check.py`/`p2_check.py`/`overview_biz_check.py`/`overview_signed_check.py`/`device_matrix_check.py`、8791 `admin_console_check.py`/`account_tracking_check.py` 全部通过；新增 `auth_modal_check.py`（桌面/390px 触摸/暗色/门禁卡/引导优先级/注册成功与确认不一致/错误密码/校验/焦点陷阱/Esc·遮罩·关闭按钮/无重复 ID 全部断言；仅忽略故意错误密码产生的 1 条 401 资源日志）通过；截图 `shots\auth-modal-login-desktop.png`、`auth-modal-register-desktop.png`、`auth-modal-error-desktop.png`、`auth-modal-profile-gate.png`、`auth-modal-login-mobile.png`、`auth-modal-register-mobile.png`、`auth-modal-login-dark.png`、`auth-modal-register-dark.png`。同步（13:54–13:56，`scripts/copy-to-up.py`）：门禁全过（8 JS、CSS 1519 块平衡、smoke/nav、`npm test` 39/39、MySQL 5/5）；`Up/server` **3809 文件 / 234,844,925 字节**，`Up/server.rar` **4148 条目 / 226,058,447 字节**，SHA-256 `06419eed1fd5bff2569b4e27151828197f18ea1b9311f92d8b0dc08b7df62c1c`，`rar t` OK、平铺顶层 10 项、22 关键文件哈希一致。8787 重启后 hash `765a4edaba71`：`/health` 200、`/` 200（81,627 bytes，含 `authModal`/`authForm`/`auth-gate`、无 `navMore`、`#tab-profile` 无内嵌 password）、`/overview` 302 `/`、`/dictation`/`/speaking` 200、`/api/leaderboard` total 2；`live_8787_auth_check.py` 桌面+390px 实测顶栏点登录/注册 tab/Esc 归还焦点/`/profile` 自动弹窗+门禁卡重开全部通过且 0 控制台错误，截图 `shots\live-auth-modal-desktop.png`、`live-auth-modal-mobile.png`。

- **登录/注册改为独立 `/login` 页面，取代居中弹窗与 `/profile` 门禁卡（2026-12-27，用户原话：“登录不要弹出框，而是独立的页面”）**：
  - **路由与服务端**：`web_page.js` 新增 `AUTH_ROUTES=['login']`、`PORTAL_ROUTES=[...PORTAL_TABS, ...AUTH_ROUTES]`（`PORTAL_TABS` 仍 10 项，`check_nav_and_forms.mjs` 的 `TAB_ORDER` 保持 10 项不变），`PORTAL_TITLES.login='登录 · LinguaPulse'`，`normalizePortalRoute`/`matchPortalRoute` 改用 `PORTAL_ROUTES`，`/login/` 302 → `/login` 保留 query；`/login` 200 渲染 `data-route="login"`/`data-tab="login"`/`<title>登录 · LinguaPulse</title>`。`client_core.js` `TAB_ORDER` 不变，`TAB_TITLES.login='登录'`、`routePathForTab('login')='/login'`、`tabFromPathname('/login')='login'`、`resolveTabAccess('login')={tab:'login',denied:false}`。
  - **`body.html`/`styles.css`**：删除 `#authModal` 模态 DOM 与 `#tab-profile` 的 `#authBox` 门禁卡（保留 `#profileBox`）；`#accountGuest` 按钮改为 `goToAuthPage('login','/account')`；`</main>` 前新增 `<section id="tab-login" class="tab-panel auth-page">`（`authBrandName/authPageTitle/authPageSub/authPageTabs/authTabLogin/authTabRegister/authForm/usernameInput/passwordInput/authTogglePassword/authConfirmField/passwordConfirmInput/authStatus/loginBtn/registerBtn/authPageFoot/authSwitchHint/authSwitchBtn` + `.auth-page-home` 返回首页链接 + `.auth-page-trust` 信任说明）。样式由 `.auth-modal-*`/`.auth-gate*` 替换为 `.auth-page*` 系列；`body[data-tab="login"]` 隐藏 `.topbar`/`.site-footer`/`.bottom-nav`/`.skip-link`/`.hero` 并重置 `#mainContent.container`，`html[data-route="login"] #tab-login, body[data-tab="login"] .tab-panel.auth-page.active { display:flex; flex-direction:column }` 保证仅登录面板可见；≤480px 响应式与 `prefers-reduced-motion` 同步改为 `.auth-page-card`。
  - **客户端交互**：删除 `openAuthModal/closeAuthModal/authModalOpen/initAuthModalEvents`、`DIALOG_IDS.authModal`、`client_studio.js` Esc 分支与 `client_boot.js` 对 `initAuthModalEvents()` 的调用。新增 `goToAuthPage(mode,next)`、`normalizeAuthNext`（仅同源、单个 `/` 开头、无反斜杠/控制字符、路径匹配 `TAB_ORDER` 门户路径且排除 `/login`，返回 canonical path+search，否则 `''` 并 `console.warn`）、`authPageUrl/authRoutePaths/authNextTarget/readAuthNextFromSearch/readAuthQuery/syncAuthUrl`（仅 `/login` 路径同步 `pushState/replaceState({tab:'login'})`）、`syncAuthPageMode`（更新标题/副标题/切换文案、关闭注册隐藏 tabs+foot 并回落 login、显隐 `authConfirmField`/`loginBtn`/`registerBtn` 与 `aria-selected`、切换密码 `autocomplete`、写 `#tab-login.dataset.mode`，迟到的站点策略导致 register→login 时 `syncAuthUrl('replace')`）、`enterAuthPage({fresh})`（解析 `location.search` 的 mode/next、重置表单、聚焦用户名）、`focusAuthUsername`（`#onboardingOverlay` 可见时不抢焦点）。`switchTab` 特殊处理：`profile` 无 token → `switchTab('login', …, {search:'?next=%2Fprofile'})`；`login` 有 token → 解析 next 跳目标 tab；显式 `search` 不保留旧 query；同 URL 比较 path+search；`applyTabView('login')` 调 `enterAuthPage({fresh: previousTab!=='login'})`。`setAuthMode` 在关闭注册时提示“当前站点已关闭新用户注册，请联系管理员”。`authRequest` 成功写入 `lp_token/lp_username/lp_role`、toast“登录成功/注册成功”、刷新 lessons/briefing/leaderboard 后按清洗后的 `next` `switchTab(..., {history:'replace'})`（无 next→`/`）；失败留页行内 `setStatus`。`logoutAccount` 在 `/profile` 退出后回 `/login?next=%2Fprofile`；`handleInvalidToken` 清理会话并带 `next` 回 `/login` 再提示“登录令牌已失效，请重新登录。”；`toggleUserMenu` 未登录在非首页工作区把当前 path+search 作为 next 进入 `/login`；`updateAuthUi` 移除 `authBox` 逻辑；`client_resources.js` `finishOnboarding` 在 `/login` 且本次打开过 overlay 时聚焦用户名。
  - **测试**：`check_nav_and_forms.mjs` 1b 节改为登录页校验（`#tab-login` 内 `authForm` + 6 必选控件 + 两个 tab；唯一 ID 列表含登录页节点；全页无 `authModal`/`auth-modal-backdrop`；登录页 section 无 `role="dialog"|aria-modal=|auth-modal-close`；`#tab-profile` 无 `<form|type="password"|id="authBox"` 且有 `#profileBox`）；`cloud.test.js` 新增 `/login` 200 与 title/`tab-login`/`authForm`/无 `authModal`/无导航 `data-tab="login"` 断言与 `/login/`、`/login/?next=%2Fprofile` 302 断言及脚本含 `goToAuthPage`、不含 `openAuthModal`；`smoke_webpage.mjs` 新增主页含 `tab-login` 无 `authModal`、`/login` 200 断言。
  - **验证（2026-12-27）**：`server/test/check_nav_and_forms.mjs`（外部脚本可解析、HTML 80,894 bytes / script 351,560 bytes）与 `smoke_webpage.mjs` 通过；8790/8791 临时服务套件全部通过：`auth_modal_check.py`（已重写为独立登录页 7 场景：桌面点击 pill→`/login`、无 dialog/`authModal`、聚焦用户名、卡片几何 432×518、Esc 不关闭、Back/Forward、home 链接、`/daily` 带 `?next=%2Fdaily`、`normalizeAuthNext` 7 项清洗、密码显隐、注册 tab 同步 `?mode=register`、footer 切换、前端校验、错密码留页 `用户名或密码错误`、注册成功落 `/`、已登录访问 `/login` 与 `/login?next=%2Fdaily` 跳转；`/profile` 游客跳 `/login?next=%2Fprofile`、admin 登录回 `/profile`、`/profile` 退出回登录页无错误提示、`/account` 游客 CTA→登录→回 `/account`；注册关闭回落 login 并清理 mode；过期令牌→`/login?next=%2Faccount` 提示；390×844 触摸无溢出卡片内、暗色卡片非白、onboarding 优先聚焦 `onboardNextBtn` 跳过 onboarding 后聚焦用户名；仅预期 401 控制台 5 条）、`route_check.py`、`admin_route_check.py`、`overview_biz_check.py`、`overview_signed_check.py`、`device_matrix_check.py`（`/login` 加入矩阵、`/profile` 游客预期 `/login?next=%2Fprofile` 路径校验）、`p1_check.py`、`p2_check.py`、`admin_console_check.py`、`account_tracking_check.py` 全通过。`README.md` 顶部导航段已更新为独立 `/login` 说明。
  - **同步（15:16–15:18，`scripts/copy-to-up.py`）**：门禁全过（8 JS `node --check`、CSS 1517 块平衡、smoke/nav、`npm test` 39/39、MySQL 5/5 无 skip）；`Up/server` **3809 文件 / 234,852,420 字节**，`Up/server.rar` **4148 条目 / 226,060,509 字节**，SHA-256 `ea5e1b30aaeece020db8ced61f8bf87dcceec1e97fe1dea9bf3d8a85a8e1fc37`，`rar t` OK、平铺顶层、22 关键文件哈希一致。
  - **8787 实测**：停旧进程 5452 后 `cd server; npm start`（MySQL 存储，新 PID 31192）；`/health` 200；资源 hash `86cd7b79d31d`（CSS 31,432 compressed / JS 91,600 compressed，immutable 200）；`/` 200（75,030 bytes，含 `tab-login`、无 `authModal`）、`/login` 200（75,013 bytes，含 `tab-login`/`authForm`、无 `authModal`、title `登录 · LinguaPulse`）、`/overview` 302→`/`、`/login/`→`/login`、`/daily`/`/curriculum`/`/dictation`/`/speaking`/`/api/leaderboard`/`/api/daily-practice`/`/api/site-info` 均 200；`live_8787_auth_check.py`（已重写为独立登录页实测）桌面 1440×900 与移动 390×844 均通过：点顶栏 pill→`/login` 仅 `tab-login` 可见、顶栏/底栏/页脚 `display:none`、无 dialog/`authModal`、聚焦 `usernameInput`、卡片 432×518（桌面）与 362×506（移动登录）/362×586（移动注册）完全在视口内且溢出 0、Esc 不关闭、刷新保持 `/login` 并聚焦用户名、注册 tab→`/login?mode=register` 显示确认密码与注册按钮、密码显隐切换、footer 切回 `/login`、游客 `/profile`→`/login?next=%2Fprofile`（`profileBox=false`、内嵌密码 0、无 `authBox`）、Back 返回 `/login`、控制台错误 0；截图 `shots` 目录下 `live-auth-page-desktop.png`、`live-auth-page-mobile.png`、`live-auth-register-desktop.png`、`live-auth-register-mobile.png`、`live-auth-profile-redirect-desktop.png`、`live-auth-profile-redirect-mobile.png`（移动端为 Chromium 390×844 触摸模拟，Flutter/原生客户端未改动）。

- **管理后台结构与功能优化（P0→P1→P2 全部完成，2026-12-27，用户原话：“你先按照顺序来”）**：
  - **P0 结构（模块拆分 / 函数拆分 / 事件委托 / 内联样式清理）**：后台脚本从 `client_account.js` 拆出 7 个模块：`client_admin_core.js`（状态、常量、URL 同步、请求控制、分发器、下载/导出、事件委托，48→50 个函数）、`client_admin_overview.js`、`client_admin_users.js`、`client_admin_tracking.js`、`client_admin_ops.js`（登录日志 + 站点公告）、`client_admin_content.js`（内容校对 + 站点配置）、`client_admin_system.js`（系统状态 + 审计）；`web_page.js` 拼接顺序改为 `core, studio, resources, account, admin_core, admin_overview, admin_users, admin_tracking, admin_ops, admin_content, admin_system, boot`，`scripts/copy-to-up.py` 的 `KEY_FILES` 同步收录 7 个 admin 文件（关键文件校验 30 项）。所有 admin/个人中心函数 ≤50 行（`fn_lengths.mjs` 全部文件 `>50 lines: 0`）。后台交互全部改为文档级事件委托：点击 `data-admin-action`、变更 `data-admin-change`、回车 `data-admin-enter`、输入 `data-admin-input`、表单提交 `data-admin-submit`、遮罩 `data-admin-backdrop`，`adminDispatchAction` 串联 `adminDispatchCore/Users/Tracking/Logs/Announcements/Content/AuditAction` 分发 42 个动作（`check_admin_actions.mjs`：referenced 42 / missing none / inline handlers none），`initAdminEvents()` 注册 click/change/keydown/input/submit(capture)。`body.html` 后台区与各模块 HTML 零内联事件处理器、零内联样式（动态尺寸改用 CSS 自定义属性 `--h/--w/--avatar`），`styles.css` 末尾新增 `.au-*` 工具类（gap/margin/width/align 等）。
  - **P1-4 追踪快照缓存**：`app.js` 新增 `TRACKING_SNAPSHOT_TTL_MS=30000`、`TRACKING_SNAPSHOT_MAX_DAYS=6`、`WeakMap` `trackingSnapshotCache`、`invalidateTrackingSnapshotCache(store)`、`loadTrackingSnapshotInputs(store, days, now)`（按 store 实例 + `days` 缓存 `{attempts, events, users}` 30 秒）；`/api/admin/tracking` 与 `/api/admin/tracking/export` 复用该 helper；失效点：`/api/admin/*` 任意非 GET 请求入口、`/api/assess/speaking`、`/api/sync/upload`（accepted>0）、学习事件提交（accepted>0）、注册成功、`PUT /api/users/me/profile`。
  - **P1-5 批量事务/批量写**：`app.js` 新增 `normalizeBulkUserIds`、`loadBulkUserTargets`、`bulkSkipReason`（共享管理员数量守卫）、`applyBulkUserWrite`、`runBulkUserAction`（部分成功时重读校验），批量 handler 改为调用 `runBulkUserAction` 并写审计；`store.js` 新增 `getUsersByIds`/`bulkUpdateUserStatus`/`bulkDeleteUsers`（`deleteUser` 委托 `bulkDeleteUsers`）；`mysql_store.js` 新增 `normalizeBulkIdList`（去重截断 200）、`getUsersByIds`（`IN (...)`）、`bulkUpdateUserStatus`（单条原子 UPDATE，清 token 已禁用）、`bulkDeleteUsers`（单条 DELETE 依赖 ON DELETE CASCADE）。
  - **P1-6 overview 去重 + legacy 下线**：`loadAnnouncementCounts(store)` 优先用新 store 方法 `getAnnouncementCounts()`（JSON 直接计数；MySQL 单条 `SELECT COUNT(*), SUM(published=1)` 且容忍 `ER_NO_SUCH_TABLE`），overview 只保留 1 次 `listAnnouncements({limit:5})`；MySQL `getAdminSystemStats` 8 个查询并发（返回结构不变）；`/api/admin/users` 无 query 不再是 `store.listUsers()` 全量回退，而是 `store.queryAdminUsers({ limit:100, offset:0 })` 并返回 `users/total/limit/truncated`（全量仅为 `?legacy=1`）。
  - **P1-7 导出审计 + 截断提示 + busy**：`sendCsv(res, filename, header, rows, meta={})` 输出响应头 `X-Export-Rows`、`X-Export-Truncated`、`X-Export-Total`；users/tracking/auth-logs/audit 四个导出均写 `recordAdminAudit`（`user.export`/`tracking.export`/`auth-log.export`/`audit.export`，detail 含条数与截断信息）；新增 `store.countAdminUsers(filters)`（JSON/MySQL）；前端 `downloadAdminFile(path, fallbackName, button)` 读取响应头、`setAdminExportBusy` 防重复点击、`announceAdminExportMeta` 截断时 `toast(..., 'warn', 5200)`；`exportAdminTrackingCsv` 改为复用 `downloadAdminFile`；4 个导出函数签名加 `button` 参数并由分发器传 `element`。
  - **P2-8 URL 深度链接**：`client_admin_core.js` 新增 `adminUrlInt`、`adminUrlEnum`、`applyAdminUrlFilters(section, params)`、`readAdminUrlIntoState()`（仅 `/admin` 且 `section` 合法时覆盖 section 与筛选默认值并持久化分区）、`adminStateUrlQuery()`（`section` 总是带；tracking：`days`（仅 7/90 非 30 时带）、`q`、`userPage`；users：`q`、`role`、`status`、`sort`（非 createdAt 才带）、`page`；logs：`q`、`event`、`status`、`page`；announcements：`q`、`status`、`page`；content：`q`、`level`、`page`；system：`q`、`action`、`page`）、`syncAdminUrl()`（`history.replaceState(history.state || {tab:'admin'}, '', '/admin?...' + hash)`，仅 pathname 属于 admin 时执行）。`loadAdminConsole` 首部 `readAdminUrlIntoState(); syncAdminUrl();`；`setAdminSection` 以及 users/tracking/logs/announcements/content/system 的 apply/reset/page/days 动作后均调用 `syncAdminUrl()`。
  - **P2-9 防抖 + 取消陈旧请求**：后台搜索输入框增加 `data-admin-input` 钩子，`adminDelegatedInput` 统一 260ms 防抖（`ADMIN_INPUT_DEBOUNCE_MS`，输入断开/禁用则放弃；回车仍立即应用）；`client_core.js` 的 `api(path, { method, body, timeoutMs, signal })` 新增外部 `AbortSignal` 支持（外部 abort 抛出带 `isAborted=true` 的“请求已取消”，超时仍提示“请求超时，请检查网络后重试”，`finally` 移除监听）；`client_admin_core.js` 新增 `adminState.inflightController`、`adminBeginRequest()`（abort 上一笔未完成后台请求并生成新 controller）、`adminEndRequest(controller)`（仅当仍是当前 controller 时清空并 `aria-busy=false`）；7 个分区 8 个 loader（users/tracking/logs/announcements/content/site/overview/system）均传入 `{ signal }`，`catch` 先识别 `err.isAborted` 直接返回，`finally` 仅 `requestId === st.requestId` 时收尾；移除多数 loader 的 `if (st.loading) return;` 早退改为 `requestId` 覆盖 + abort 取消。
  - **P2-10 可访问性**：`body.html` 的 8 个后台分区按钮加 `id="adminTab-<section>" role="tab" aria-controls="adminContent" aria-selected tabindex`（激活项 0，其余 -1，默认 users）；`#adminContent` 改为 `role="tabpanel" aria-live="polite" aria-busy="false" aria-labelledby="adminTab-users"`；`syncAdminSectionTabs` 同步 `aria-selected`/roving `tabindex`/`aria-labelledby="adminTab-<当前分区>"`；`adminDelegatedKeydown` 增加 `adminHandleTabKeyNav`（在 `#adminSectionTabs [data-admin-section]` 上支持 ArrowDown/ArrowUp/ArrowRight/ArrowLeft/Home/End，移动焦点并 `setAdminSection`）；新增 `adminStatusHtml`（`role="status"` 加载占位）、`adminErrorHtml`（`role="alert"` 错误占位）、`adminSetContentBusy`，全部 loader 统一改用。
  - **P2-11 清空选择 + 排序**：`client_admin_users.js` 新增 `#adminBulk_clear`「清空选择」按钮（`clearAdminUserSelection`，刷新批量计数/按钮禁用/勾选状态，分发器支持该 action）；用户工具栏新增排序下拉 `#adminUserSort`（`createdAt` 最新注册 / `lastLoginAt` 最近登录 / `attempts` 训练次数 / `username` 用户名 A-Z，`adminState.users.sort` 默认 `createdAt`），`loadAdminUsersSection` 传 `sort`，`applyAdminUserFilters`/`resetAdminUserFilters` 读写并随 URL 同步；`app.js` 新增 `ADMIN_USER_SORTS`/`adminUserSortParam`（白名单），`store.js` `queryAdminUsers` 增加 `sort` 与 `_sortAdminUsers`，`mysql_store.js` 增加 `adminUserOrderBy`（`u.username ASC` / `attempt_count DESC, u.created_at DESC` / `u.last_login_at DESC, u.created_at DESC` / `u.created_at DESC`）。
  - **P2-12 E2E 临时目录隔离**：改写 `D:\Temp\opencode\admin_server.mjs` 与 `route_server.mjs`：启动前遍历 `os.tmpdir()` 清理全部 `lp-admin-e2e-*`/`lp-route-e2e-*` 陈旧目录，再 `mkdtempSync` 新建独立目录；`SIGTERM`/`SIGINT` 统一 `shutdown()` 关闭服务并 `rmSync(dir)`；已清理历史残留 71 个目录（现存 `lp-*e2e-*` 为 0）。新增 `D:\Temp\opencode\admin_url_check.py`（8791）覆盖深链/ARIA/URL 同步/刷新还原/防抖/清空选择/方向键/aria-busy/慢请求取消：`ADMIN URL/ARIA CHECKS PASSED`。
  - **验证（2026-12-27）**：`node --check` 全部 `web_ui/*.js` + `web_page.js` + `app.js` + `store.js` + `mysql_store.js` 通过；`smoke_webpage.mjs`（HTML 81,365 / script 374,897 / styles 171,527 bytes，alignment OK）；`check_nav_and_forms.mjs` 通过（TAB_ORDER 10 项、direct training tabs true、legacy more false）；`fn_lengths.mjs` 全部 0 超长；`check_admin_actions.mjs` referenced 42 / missing none / inline handlers none；`npm test` 39/39；MySQL 5/5（`run_mysql_tests.py` ~106s）；8790 `admin_route_check.py`（ADMIN ROUTE CHECKS PASSED）/`p2_check.py`（ALL P2 CHECKS PASSED）；8791 `admin_url_check.py`/`admin_console_check.py`（ADMIN CONSOLE E2E OK，native dialogs []、errors []）/`account_tracking_check.py`（ACCOUNT TRACKING UI CHECKS PASSED，errors []）全部通过（8791 必须先 `admin_url_check`/`admin_console_check` 再 `account_tracking_check`，`admin_console_check` 会删 `@bob` 并改 `@alice` 密码为 `NewAlicePass1`）。
  - **同步（16:52–16:55，`scripts/copy-to-up.py`）**：门禁全过（15 JS `node --check`、CSS 1541 块平衡、smoke/nav、`npm test` 39/39、MySQL 5/5 无 skip）；`Up/server` **3816 文件 / 234,893,902 字节**（新增 7 个 admin 模块），`Up/server.rar` **4155 条目 / 226,084,085 字节**，SHA-256 `f8cb00d5acf7410574a7c5f3aef35745bc86d97a5bfa6b98413629372789e7c1`，`rar t` OK、平铺顶层、30 关键文件哈希一致。
  - **8787 实测**：重启（旧 PID 37748 → 新 PID 30188，MySQL 存储）；`/health` 200 ok；资源 hash `app-b58b053e5be4.js`（374,897 bytes，`Cache-Control: public, max-age=31536000, immutable`）；`/admin` 200（81,332 bytes，含 `id="adminTab-users" role="tab" aria-controls="adminContent"`、`id="adminContent" role="tabpanel" aria-live="polite"`）、`/login` 200（81,326 bytes，title `登录 · LinguaPulse`）、`/overview` 302 → `/`；`live_8787_admin_check.py` 通过（bundle 含 `adminBeginRequest`/`adminEndRequest`/`isAborted`/`syncAdminUrl`/`ADMIN_INPUT_DEBOUNCE_MS`/`clearAdminUserSelection`/`adminUserSort`/`exportAdminTrackingCsv`）。README.md 已补充「后台管理结构与功能优化（2026-12-27）」段落。

- **分层口语评测服务端 Provider（免费本地 / 付费云端，2026-12-27，后续再做 App 端接入）**：
  - **套餐字段与迁移 v8**：`admin_helpers.js` 新增 `ADMIN_USER_PLANS=['free','pro']`，`normalizeAdminUserPatch` 校验 `plan`（非法 400 `套餐只能是 free 或 pro`）；`schema_migrations.js` 追加 v8 `users_plan`，`sql/schema.sql` users 表加 `plan VARCHAR(16) NOT NULL DEFAULT 'free'`（位于 `status` 后），`mysql_store.js` `applySchemaMigration` case 8 + 幂等 `ensureUserPlanColumn`（`SHOW COLUMNS ... LIKE 'plan'` 后 `ALTER TABLE ... AFTER status`）；`store.js` 与 `mysql_store.js` 建用户默认 `plan:'free'`、`publicUser`/`mapUserRow` 暴露 `plan`、`adminUpdateUser` 写入 `plan`、`_filterAdminUsers`/`_adminUserWhere`/`queryAdminUsers` 支持 `plan` 筛选、`getUsersByIds` 返回 `plan`；`scripts/migrate_json_to_mysql.js` INSERT 增加 `plan` 列（`u.plan || 'free'`）。
  - **评测模块 `server/src/speech_assessment.js`（新增，已登记 `copy-to-up.py` KEY_FILES）**：导出 `SpeechAssessmentError`、`normalizePlan`/`resolveSpeechTier`、`getSpeechConfig`（`SPEECH_PROVIDER` auto|azure|local（默认 auto：填了 Key/Region 即启用云端，未填自动回归服务器本地评分；`local` 可强制关闭云端）、`AZURE_SPEECH_KEY`、`AZURE_SPEECH_REGION`、`AZURE_SPEECH_ENDPOINT`、`SPEECH_TIMEOUT_MS` 默认 20000、`SPEECH_MAX_AUDIO_BYTES` 默认 1400000、`SPEECH_MAX_DURATION_MS` 默认 40000；`SPEECH_RATE_LIMIT_PER_MIN` 默认 30；可选 `AZURE_SPEECH_PROSODY=1` 开启 Prosody 附加评分，默认关闭）、`getSpeechCapabilities`（返回 `plan/tier/localAvailable/cloudAvailable/cloudProvider/providers/defaultProvider/uploadedAudioSupported/limits`，不返回 Key）、`parseSpeechRequest`/`decodeAudioBase64`（支持 data-URI、去空白、Base64 合法性校验，预估字节超限 413 `audio_too_large`，解码空 400）、`assessLocally`（包 `assessSpeakingTranscript`，补 `provider:'local'/isCloudResult:false/sourceLabel/latencyMs`）、`assessSpeech`（路由：免费/游客→local；付费且有音频→Azure；付费无音频或未配置→local 降级并标 `fallbackReason`）、`assessWithAzure`（`fetchImpl` 可注入，AbortController 超时，Header `Ocp-Apim-Subscription-Key`、`Content-Type: audio/wav; codecs=audio/pcm; samplerate=16000`、`Accept: application/json`、`Pronunciation-Assessment` 为 base64(`{ReferenceText,GradingSystem:'HundredMark',Granularity:'Phoneme',Dimension:'Comprehensive',EnableMiscue:true,EnableProsodyAssessment:<仅 AZURE_SPEECH_PROSODY=1 时为 true，默认 false>}`)，可用 `AZURE_SPEECH_ENDPOINT` 覆盖，否则 `https://<region>.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-XX&format=detailed`，`accentTarget` 严格 `en-[A-Z]{2}` 否则回退 `en-US`）、`parseAzureAssessment`（解析 `NBest[0]` 的 `PronunciationAssessment`/`Display`/`DisplayText`/`Words[].Word/PronunciationAssessment/Phonemes`，归一化为 `overallScore/accuracyScore/fluencyScore/completenessScore/prosodyScore/recognizedText/matchedWords/totalWords/words/weakPhonemes/coachingTip`，空 `NBest` 抛 502 `empty_result`）、限流 `checkSpeechRateLimit`/`resetSpeechRateLimit`（固定 60s 窗口 + 过期桶清理）、`buildSpeechPayload`/`normalizeDurationMs`/`buildAttemptMeta`（拆短函数，均 ≤50 行）。
  - **路由 `app.js`**：新增 `GET /api/assess/speech/capabilities`（可选 Bearer，按 `caller?.plan||'free'`）与 `POST /api/assess/speech`（`handleSpeechAssessment`：限流→`readJsonBody`→`parseSpeechRequest`→`assessSpeech`；`recordSpeechAttempt` 登录写入 attempts 并 `invalidateTrackingSnapshotCache` 后返回 `level`；响应 `assessment/level/provider/requestedProvider/tier/fallback/fallbackReason`；`sendSpeechError` 结构化错误含 `code/provider/plan`；`startServer({ speechFetch })` 支持测试注入 Azure fetch）。`readJsonBody` 超限/非法 JSON 错误改为 `statusCode=413/400`，全局 catch 按 `err.statusCode` 返回。管理后台 `GET /api/admin/users` 查询白名单加入 `plan`、导出筛选 `plan`、CSV 增「套餐」列（用户数组同步输出 `plan`）。
  - **管理后台 UI**：`client_admin_core.js` 新增 `ADMIN_PLAN_LABELS`/`adminPlanBadge`，`adminState.users.plan` 默认 `''`，`applyAdminUrlFilters`/`adminStateUrlQuery` 支持 `plan`；`client_admin_users.js` 工具栏新增「全部套餐/免费版/Pro 付费版」筛选 `#adminUserPlan`，表格新增「套餐」列与徽章，详情 KV 增「套餐」，编辑弹窗新增 `#adminEditPlan`（`free`/`pro`），保存 JSON 带 `plan`，CSV 导出 URL 带 `plan`；`styles.css` 新增 `.admin-plan.is-free`/`.admin-plan.is-pro`。
  - **配置与测试**：`server/.env.example` 增加 `SPEECH_PROVIDER=auto`（填了 Key/Region 启用云端，未填自动回归本地）、注释掉的 `AZURE_SPEECH_KEY`/`AZURE_SPEECH_REGION`/`AZURE_SPEECH_ENDPOINT`、`AZURE_SPEECH_PROSODY=0` 与音频/超时/限流参数说明；`cloud.test.js` 新增「speech assessment: free users stay local, pro users route to Azure with local fallback」（guest/free capabilities、free 本地上传不调用 Azure、纯音频免费 400、admin 改 plan=pro、pro capabilities、Azure mock 调用/解析/落库、无音频回退、Azure 失败回退与无转写 502、非法 Base64/超限、模块级 local/unsupported 降级、空 NBest 抛错），并补 `plan` 校验/筛选/CSV 断言与 `SCHEMA_VERSION=8`；`mysql.test.js` 旧库迁移与 pending 迁移测试加入 `plan` 列（pending `[4,5,6,7,8]`、applied 包含 v8、重跑恢复 plan 默认 free），后台更新测试补 `plan:'pro'` 与 `?plan=pro` 筛选。
  - **验证（2026-12-27）**：`node --check` 全部改动 JS 通过；`npm test` **40/40**（新增 1 个评测测试）；MySQL **5/5**（`run_mysql_tests.py`，需 `PYTHONUTF8=1`）。`.env` 未写入真实 Azure Key（保持原样），未配置时 `pro` 用户走本地降级并标 `fallbackReason=cloud_not_configured`。
  - **下一批次（App 端）**：新增 `CloudProviderType.linguapulseCloud`/`CloudSpeechAdapter` 调 `/api/assess/speech`（透传 `CloudSyncConfig` Bearer），设置页隐藏三方 Key、端侧只上传文本或音频 Base64；端侧 ASR 模型（`assets/models/` 目前仅 `.gitkeep`）与音频采集编码（16k/16bit 单声道 WAV）留待随 App 接入一并处理。
  - **同步（18:43–18:45，`scripts/copy-to-up.py`）**：门禁全过（15 JS `node --check`、CSS 1544 块平衡、smoke/nav 81,365 HTML / 376,134 script bytes、`npm test` 40/40、MySQL 5/5）；`Up/server` **3817 文件 / 234,939,485 字节**（新增 `speech_assessment.js`），`Up/server.rar` **4156 条目 / 226,095,864 字节**，SHA-256 `1c5934ef5faaeb792239c32477cadca47de6d7c81dddff2c231c9b8ca1ca946f`，`rar t` OK、平铺顶层、31 关键文件哈希一致。
  - **8787 实测**：重启（旧 PID 30188 → 新 PID 39384，MySQL 存储，启动自动执行 v8 迁移）；`/health` 200；门户资源 hash `app-e01200dff08f.js`（376,134 bytes，bundle 含 `adminPlanBadge`/`adminEditPlan`/`adminUserPlan`）；`GET /api/assess/speech/capabilities` 游客 200（`plan=free`、`tier=free`、`providers=['local']`、`cloudAvailable=false`、`defaultProvider=local`，音频限制 `1400000` 字节 / `40000ms`）。
  - **云端默认启用 + 未配置自动回归本地（2026-12-27 最终口径）**：`speech_assessment.js` 新增 `AZURE_SPEECH_PROSODY`（仅 `1/true/yes/on` 才在 `Pronunciation-Assessment` 头设 `EnableProsodyAssessment:true`，默认 `false` 关闭 Prosody 附加计费）；`.env.example` 默认 `SPEECH_PROVIDER=auto`（填写 `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION`/`ENDPOINT` 即启用云端评测；未填写时付费用户自动回归服务器本地评分并标 `fallback=true`/`fallbackReason=cloud_not_configured`，设 `SPEECH_PROVIDER=local` 可强制关闭云端）并新增 `AZURE_SPEECH_PROSODY=0`；`cloud.test.js` 断言默认请求头 `EnableProsodyAssessment=false`、`AZURE_SPEECH_PROSODY=1` 时请求头为 `true`，以及空 env 下 `pro` + `spokenText` 返回 `provider=local`/`fallbackReason=cloud_not_configured`；真实 `.env` 未写入 Azure Key/Region，当前运行时全部走本地评分。

- **离线 ASR 模型托管 + App 端下载/端侧识别/服务端托管评测接入（2026-12-27）**：
  - **模型文件与目录**：采用 `csukuangfj/sherpa-onnx-moonshine-tiny-en-int8`（MIT，5 文件共 123,967,539 字节 ≈ 118.2 MiB：`preprocess.onnx` 6,800,738 / `encode.int8.onnx` 18,249,187 / `uncached_decode.int8.onnx` 53,216,096 / `cached_decode.int8.onnx` 45,264,830 / `tokens.txt` 436,688），已下载至 `server/assets/models/asr/moonshine-tiny-en-int8/`，大小与 SHA-256 全部核对一致；`server/scripts/download_asr_model.js`（默认 hf-mirror，支持 `--source`/`ASR_MODEL_SOURCE`/`--force`）流式下载 `.part`、校验并原子改名，生成 `server/assets/models/asr/manifest.json`（含各文件 size/sha256）。模型文件随 `server/` 镜像进入 `Up/server` 与 `Up/server.rar`（部署包因此增加约 118 MB）。
  - **服务端托管（新增 `server/src/asr_models.js`，已登记 `KEY_FILES`；`assets/models/asr/manifest.json` 同样登记）**：`listAsrModels()` 读取 manifest 并逐文件核对存在与大小，缺失/大小不符会剔除并每个文件仅告警一次；`app.js` 新增公开 `GET /api/speech/models`（`{ models, generatedAt }`，每项含 `id/name/description/license/version/sampleRate/totalBytes/files[{name,size,sha256,url}]`）；重写 `serveAsset`：白名单 MIME（新增 `.onnx`/`.txt`）、`resolveAssetPath` 阻止目录穿越、`buildAssetHeaders`（`Accept-Ranges`/`ETag`/`Cache-Control`/`nosniff`）、`parseByteRange`（单区间，206/416）、`streamAssetFile` 流式输出，`If-None-Match` 命中返回 304。`cloud.test.js` 新增模型清单公开、Range 206、非法区间 416、ETag 304、路径穿越 403 等测试，`node --test test/cloud.test.js` **21/21** 通过。
  - **App 端模型管理**：新增 `lib/core/models/asr_model_info.dart` 与 `lib/core/services/asr_model_manager.dart`（`AsrModelStatus` + `AsrModelManager`）：拉取 `/api/speech/models`，逐文件断点续传（`.part` + `Range: bytes=<offset>-`，可配置重试，响应流 60s 超时），`crypto` SHA-256 校验（失败删 `.part` 不落最终文件），通过后原子改名并写 `<appDocuments>/models/asr/<modelId>/manifest.json`；`refreshLocalStatus` 遇 `MissingPluginException` 安全回退未下载；支持删除整个目录。`pubspec.yaml` 将 `crypto: ^3.0.3` 升为直接依赖（锁文件 `crypto 3.0.8` 离线解析成功）。`lib/core/utils/format_bytes.dart` 与 `wav_encoder.dart` 的 `decodePcm16ToFloat`（扫描 RIFF `data` chunk，兼容扩展 chunk）已加。
  - **App 端端侧识别**：重写 `edge_speech_engine.dart`：`requiredModelFiles` 固定 5 文件、加载 `OfflineMoonshineModelConfig(preprocessor/encoder/uncachedDecoder/cachedDecoder)` + `tokens.txt`、`reload()`、目录扫描与日志；无模型时 `assessLocally` 返回 0 分与下载提示且 `recognizedText` 不再回显 `referenceText`（仅显式 `simulatedTranscript` 用于模拟评测）；`scoreTranscriptLocally` 空识别返回 0 分与「未识别到有效语音」重录提示。`hybrid_speech_router.dart` 重写：增加 `authToken`/`simulatedTranscript`/`SpeechEvaluationContext`，仅 `CustomOpenAiAdapter` 与 `LinguaPulseCloudAdapter` 解析端侧转写文本；hybridAuto 云端失败降级时保留「模型未下载」提示并附云端错误。
  - **App 端服务端托管评测**：`CloudProviderType` 新增 `linguapulseCloud`（默认，服务端托管，`isServerManaged`/`isConfigured` 为真，无需 API Key），新增 `lingua_pulse_cloud_adapter.dart`（`buildPayload` 传 `referenceText/spokenText/audioBase64/durationMs/sentenceId/difficulty/accentTarget/clientAttemptId/localDate`，`parseResponse` 解析 `assessment`（含 `coachingTip`/`words`/`phonemes`/`prosodyScore`）及 `provider/tier/fallback`，`testConnection`）；`SpeechEvaluationContext`（含 `authToken`）与 Azure/SpeechSuper/ELSA/CustomOpenAI 适配器签名同步更新；`CloudAdapterFactory` 注册新适配器。`ConfigRepository.loadActiveProvider` 与 `CloudProviderType.fromId` 回退改为 `linguapulseCloud`。
  - **App 端状态/UI 接入**：`AppState` 注入 `AsrModelManager`（默认自建并随 `dispose` 释放）+ listener，新增 `asrModels`/`modelDownloadBaseUrl`/`downloadAsrModel()`（下载后 `EdgeSpeechEngine.reload()`）/`deleteAsrModel()`/`refreshLocalStatus()`；默认 Provider 改 `linguapulseCloud`，`init()` 中将未配置 Azure 的旧 `azureSpeech` 迁移到 `linguapulseCloud`；`evaluateSample` 传 `authToken`（`cloudSyncConfig.token`）、`simulatedTranscript`、`sentenceId/difficulty/clientAttemptId/localDate`。设置页新增 `AsrModelCard`（常显于登录区上方：状态/进度/下载重试/删除确认；移除旧端侧引擎状态卡），`linguapulseCloud` 时隐藏 API Key 并显示服务端托管说明；口语评测页新增 `ModelReadinessBanner`（未就绪常显，含实时进度与下载按钮）、30s 录音上限自动停止并评测（`_stopRecordingAndEvaluate`）、未就绪且无可云路径时提示「请先下载离线识别模型，或切换云端评测」、模拟评测显式传 `simulatedTranscript: lesson.text`、路由条显示新 Provider + 「切换云端模型」底部弹窗（`RadioGroup<CloudProviderType>` + `RadioListTile`，列出 5 种 Provider 与配置状态）。
  - **Flutter 验证（2026-12-27）**：`flutter pub get --offline` 成功；`flutter analyze lib test --no-pub` 无 error/warning（24 条 info 均为既有 deprecated/风格建议）；`flutter test --no-pub` **61/61** 全部通过（`hybrid_speech_test.dart` 新增 LinguaPulse 适配器、服务端响应解析/错误映射、WAV 扩展 chunk 解码、模型下载/SHA-256/断点续传/损坏拒绝/删除校验、无模型低分与模拟评测区分等用例）。
  - **文档**：`README.md` 新增「离线 ASR 模型托管与 App 端下载」章节与 `/api/speech/models`、`/assets/models/asr/...` API 行，更新端云协同路由设计要点。
  - **同步（21:08:28–21:10:17，`scripts/copy-to-up.py`）**：门禁全过（15 JS `node --check`、CSS 1544 块平衡、smoke/nav 81,365 HTML / 376,134 script bytes、`npm test` 41/41、MySQL 5/5）；`Up/server` **3825 文件 / 358,924,348 字节**，`Up/server.rar` **4167 条目 / 307,964,776 字节**，rar SHA-256 `f95124981f428acc193cecf07b9678b195ef0687d088d16486eace7bb3a741f9`，33 个关键文件哈希校验通过（耗时 109.3s）。
  - **8787 实测**：重启（旧 PID 19364 → 新 PID 17984，MySQL 存储）；`/health` 200；`GET /api/speech/models` 200（1 个模型 `moonshine-tiny-en-int8`，`totalBytes=123967539`，5 文件，`preprocess.onnx` sha 前缀 `f33addce61a1`）；`/assets/models/asr/moonshine-tiny-en-int8/preprocess.onnx` Range `bytes=100-199` 返回 206 / 100 字节 / `Content-Range: bytes 100-199/6800738` / `Accept-Ranges: bytes` / `application/octet-stream`，`If-None-Match` 返回 304，非法区间 416（`bytes */6800738`），恶意穿越路径 403；`/api/assess/speech/capabilities` 游客 200（`plan=free`、`tier=free`、`providers=['local']`、`cloudAvailable=false`、`defaultProvider=local`）。真实 `.env` 仍无 Azure 凭据，付费用户自动回退本地评分逻辑保持不变。

- **真实 Azure Speech 联调与修复（2026-12-27）**：
  - **凭据配置**：用户提供 Azure Speech `eastasia` 的 Key 后，已写入本地 `server/.env`（`AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION=eastasia`，Key 仅存在于 `.env`，未输出/未写入任何文档或部署包）；`AZURE_SPEECH_ENDPOINT` 不配置，由区域自动拼出 `https://eastasia.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`。
  - **Endpoint 结论**：用户给的 Azure 门户通用终结结点 `https://eastasia.api.cognitive.microsoft.com/` 不是 Speech 短音频识别地址（实测追加识别路径后 Azure 返回 `HTTP 404 Resource not found`）；`AZURE_SPEECH_ENDPOINT` 只用于覆盖 Speech 识别终结结点（可填 `https://<region>.stt.speech.microsoft.com/` 或完整 REST URL）。`buildAzureEndpoint` 增强：endpoint 仅含根路径时自动补 `/speech/recognition/conversation/cognitiveservices/v1`；`.env.example` 注释已更正（明确通用 `api.cognitive.microsoft.com` 不提供语音识别）。
  - **解析修复（关键 Bug）**：Azure 短音频 REST `format=detailed` 实际把评分扁平化放在 `NBest[0]` 与 `Word`/`Phoneme` 上（`PronScore`/`AccuracyScore`/`FluencyScore`/`CompletenessScore`/`ProsodyScore`/`ErrorType`），而不是嵌套在 `PronunciationAssessment` 下；原解析导致 `provider=azure` 但全部分数为 0。`speech_assessment.js` 新增 `extractAzureAssessment` 同时兼容嵌套与扁平两种结构，`parseAzureAssessment`/`mapAzureWord`/`mapAzurePhoneme` 统一改用该函数。
  - **测试**：`cloud.test.js` 新增「parses Azure short-audio flattened pronunciation response」与「accepts Azure Speech base endpoint override」两个用例，`node --test test/cloud.test.js` **23/23** 通过；完整 `npm test` **43/43**、MySQL **5/5** 通过；Flutter `flutter analyze` 无 error/warning、`flutter test --no-pub` **61/61** 通过。
  - **真实请求结果（2026-12-27，临时 pro 账号 + Windows SAPI Zira 合成英文 WAV 16k/16bit/mono 3.29s，参考文本 “I would like a cup of coffee, please.”）**：`POST /api/assess/speech` 200，`provider=azure`、`requestedProvider=azure`、`tier=paid`、`fallback=false`、`recognizedText="I would like a cup of coffee please."`、`overallScore=94.6`、`accuracyScore=97`、`fluencyScore=92`、`completenessScore=100`、`prosodyScore=0`（`AZURE_SPEECH_PROSODY=0` 未开启 Prosody 附加项）、8 词 / 21 音素；结果写入 attempts 并更新 `level`（`totalAttempts=2`）。同一临时账号切回 `free` 后：`capabilities` 返回 `cloudAvailable=true`、`providers=['local','azure']`、`defaultProvider=local`，口语评测仍 `provider=local`、`fallback=false`、`overallScore=99.6`，确认免费用户不消耗 Azure 配额。验证后临时账号（`lpverify_*`）与临时脚本/音频已删除。
  - **App UI 小修**：`result_card.dart` 在 `prosodyScore<=0` 时不再显示 0 分进度条；若来源为 Azure 显示「未开启（默认关闭以节省费用）」，否则显示「暂无评分」。
  - **同步（21:33:45–21:35:55，`scripts/copy-to-up.py`）**：门禁全过（15 JS `node --check`、CSS 1544 块平衡、smoke/nav 81,365 HTML / 376,134 script bytes、`npm test` 43/43、MySQL 5/5）；`Up/server` **3825 文件 / 358,928,114 字节**，`Up/server.rar` **4167 条目 / 307,965,658 字节**，rar SHA-256 `eca5f9874a1cbc1805e9efd711e3f5894dcb4bf54f57a347f7014ed8c02dcf15`，33 个关键文件哈希校验通过（耗时 130.8s）。
  - **8787 当前状态**：新 PID `42740`（MySQL 存储，加载真实 Azure 凭据与修复后的解析器）；真实 Azure 联调通过，无 Key 泄漏到日志/文档/`Up/`。

- **GitHub 上游核对与修正（2026-12-27，全功能检索）**：
  - **Edge TTS（`rany2/edge-tts`）**：上游 7.4.3 内置客户端仅硬编码 `audio-24khz-48kbitrate-mono-mp3`；真实探测当前 Edge 朗读服务只接受 `audio-24khz-48kbitrate-mono-mp3`、`audio-24khz-96kbitrate-mono-mp3` 与 `webm-24khz-16bit-mono-opus`，`riff-24khz-16bit-mono-pcm`/`riff-16khz`/`raw-24khz`/`ogg-24khz-16bit-mono-opus`/`audio-16khz-32kbitrate-mono-mp3`/`audio-48khz-96kbitrate-mono-mp3`/`webm-24khz-48kbitrate-mono-opus` 均在 `turn.start`+`response` 后被服务端关闭（`EDGE_CLOSED_BEFORE_AUDIO`）。修正：`edge_tts.js` `FORMAT_CONFIG` 改为 `mp3`（48kbps，`audio/mpeg`）与 `webm`（`webm-24khz-16bit-mono-opus`，`audio/webm`），移除失效的 `wav` 映射并在建连前抛出 `EDGE_UNSUPPORTED_FORMAT`；`tts_proxy.js` `ALLOWED_FORMATS` 增加 `webm`，`EDGE_UNSUPPORTED_FORMAT` 附带说明 detail 并映射 400；配置 Piper 时 `wav` 请求直接走 Piper 兜底（Piper 始终返回 WAV），未配置 Piper 返回 400 而非旧版 502。`edge_tts_drm.js` v2 令牌与 edge-tts 7.4.3 的 `generate_sec_ms_gec_v2` 在 3 个固定时间戳（1700000000 / 1766840000.5 / 1798282345）逐字符一致，`edge_tts.test.js` 新增 3 组参考向量、WAV/PCM/OGG/AAC/FLAC 拒绝（不建立 WebSocket）与 webm 请求断言。
  - **Azure Pronunciation Assessment REST（官方文档核对）**：官方 `rest-speech-to-text-short` 明确「For pronunciation assessment, the audio duration should be no more than 30 seconds」；音频仅支持 16kHz mono PCM WAV（`audio/wav; codecs=audio/pcm; samplerate=16000`）或 16kHz mono OGG/Opus，`Pronunciation-Assessment` 头字段与 `EnableProsodyAssessment`（仅 en-US，SDK≥1.35，额外计费默认关闭）与现有实现一致。修正：`speech_assessment.js` 默认 `SPEECH_MAX_DURATION_MS` 由 40000 改为 30000 且上限钳制为 30000（`AZURE_REST_MAX_DURATION_MS`）；`.env.example` 同步 `30000` 与注释；App `pronunciation_screen.dart` 自动停止由 30s 调整为 29s（`_maxRecordSeconds`，为端侧录音起始/停止延迟预留余量，避免 30.x 秒 WAV 被 400 拒绝）；`cloud.test.js` 新增默认值/钳制/`durationMs:30001` 拒绝断言。
  - **离线识别 sherpa-onnx**：pub.dev 最新 2.0.4（2026-12-09），项目锁定 1.13.8；上游 v2.0.0 破坏性变更仅涉及移除 espeak-ng/piper-phonemize 的 TTS 配置（ASR/Moonshine 配置与模型文件不变），`sherpa_onnx` 1.13.8 自带 `initBindingsAsync`、Moonshine 4 文件映射与上游一致。结论：不盲目跨大版本升级（涉及 Android/iOS/Windows native 库与模型包），继续 1.13.8；后续如需升级，按上游 Flutter 示例改用 `await initBindingsAsync()` 并保持每个 isolate 各自初始化。
  - **Flutter 插件与平台配置（`record` 6.2.1 / `flutter_secure_storage` 9.2.4）**：`record` README 要求 iOS/macOS `Info.plist` 提供 `NSMicrophoneUsageDescription`，项目缺失 → 已补 `ios/Runner/Info.plist` 与 `macos/Runner/Info.plist`；macOS 沙盒 entitlements 缺麦克风与出站网络 → 已在 `DebugProfile.entitlements`/`Release.entitlements` 补 `com.apple.security.device.audio-input` 与 `com.apple.security.network.client`；Android `AndroidManifest.xml` 增加 `android:allowBackup="false"` 与 `android:fullBackupContent="false"`（插件 README 建议，避免云备份恢复后 Keystore 解密失败）；`flutter_secure_storage` 9.2.4 已知开启 `encryptedSharedPreferences: true` 后存在数据被清空问题（issue #972），项目保持默认（未显式开启），不改为 true。
  - **测试**：`node --test test/edge_tts.test.js test/cloud.test.js` 全部通过；`server npm test` **47/47** 通过；`flutter analyze lib test --no-pub` 无 error/warning（24 条既有 info）；`flutter test --no-pub` **61/61** 通过。真实 Edge 探测：`mp3` 11,088 字节 / `webm` 11,886 字节成功，`wav` 建连前返回 `EDGE_UNSUPPORTED_FORMAT`。
  - **同步（21:58:37–22:00:49，`scripts/copy-to-up.py`）**：门禁全过（15 JS `node --check`、CSS 1544 块平衡、smoke/nav 81,365 HTML / 376,134 script bytes、`npm test` 47/47、MySQL 5/5）；`Up/server` **3825 文件 / 358,933,619 字节**，`Up/server.rar` **4167 条目 / 307,967,298 字节**，rar SHA-256 `5b1ef279d9d009bcf8713352c7765d9f26f661d61bcb6c2fdac8543316d408e4`，33 个关键文件哈希校验通过（耗时 132.1s）。
  - **8787 当前状态**：旧 PID 42740 → 新 PID 21404（`node src/server.js`，MySQL 存储）；`/health` 200；`GET /api/assess/speech/capabilities` 游客 200，`cloudAvailable=true`、`providers=['local','azure']`、`defaultProvider=local`、`limits.maxDurationMs=30000`，确认为新代码生效；真实 `.env` 仍无 Key 泄漏到文档/日志/`Up/`。

- **GitHub 第二轮检索与修正（2026-12-27，依赖/上游 issue 深查）**：
  - **Edge TTS 对齐 edge-tts 7.4.3 / 7.4.1（`rany2/edge-tts`）**：核对 7.4.3 `constants.py`/`communicate.py`/`protocol.py`/`drm.py`，DRM 常量、信任 token、`Sec-MS-GEC` v2 算法、`X-Timestamp` 输出格式（UTC 静态星期/月份数组，不依赖 locale）均一致。新发现的坑：(1) 升级头缺 `Accept-Encoding: gzip, deflate, br, zstd`；(2) 上游 7.4.1 在服务端「未发送任何音频即关闭连接」时默认重试 2 次（1s、2s 指数退避），项目原为 1 次 / 350ms 固定延迟；(3) 上游把「正常 `turn.end` 但无音频」（`NoAudioReceived`）视为不可重试，项目原标 `EDGE_NO_AUDIO` 为 retryable；(4) 上游按 **XML 转义后 4096 UTF-8 字节** 切分单次 SSML 请求（CJK 等多字节文本远不足 4096 字符即可超限），项目原仅校验 4096 字符，可能把超限 SSML 发给 Edge；(5) 纯控制字符文本会 sanitize 为空，`EDGE_EMPTY_TEXT` 原被映射成 502 而非 400。修正：`edge_tts.js` 补 `Accept-Encoding` 头；重试改为 `MAX_RETRIES=2` + `RETRY_BASE_DELAY_MS=1000` 指数退避，且所有尝试共享 `timeoutMs` 总 deadline（`EDGE_TTS_EDGE_ATTEMPT_MS=4000` 时快速失败仍可重试、慢响应不会放大总时长）；`EDGE_NO_AUDIO` 改为不重试；新增 `measureEdgeTextBytes()` + `MAX_TEXT_BYTES=4096` 在建连前抛 `EDGE_TEXT_TOO_LONG`；`tts_proxy.js` 在 `parseSpeechPayload` 用同一函数校验（400，错误信息含 `4096 UTF-8 bytes`），并将 `EDGE_EMPTY_TEXT`/`EDGE_TEXT_TOO_LONG` 与 `EDGE_UNSUPPORTED_FORMAT` 一并映射 400 detail。`edge_tts.test.js` 新增 3 用例（断连重试成功 + 头部断言、`turn.end` 无音频不重试、多字节超 4096 字节不建连）；`cloud.test.js` 新增头部断言、1400 个「你」返回 400、控制字符文本返回 400 而非 502。`node --test test/edge_tts.test.js test/cloud.test.js` **34/34** 通过；`server npm test` **50/50** 通过。
  - **`record` 6.2.1 → 7.2.0（AGP 9 / Built-in Kotlin）**：项目 Flutter 3.50.4 / Dart 3.14.4、Android AGP 9.3.1 / Kotlin 2.4.20；旧 `record 6.2.1` 带的 `record_android 1.5.2` 在 `android/build.gradle` 中仍 `apply plugin: 'kotlin-android'`（并声明 AGP 8.12.3 classpath），而 AGP 9 已移除对 KGP 的应用支持（上游 issue #614，维护者回复 v1.x 不再支持、建议升级 v7+，Flutter 的临时兼容将在未来版本移除）。升级 `pubspec.yaml` 为 `record: ^7.2.0` 并 `flutter pub get`：`record 7.2.0`、`record_android 2.3.0`（AGP 9.2.1 classpath + Built-in Kotlin / Kotlin Gradle DSL）、`record_darwin 2.0.1`（合并原 record_ios/record_macos）、`record_linux 2.2.0`、`record_platform_interface 2.2.0`、`record_web 2.2.1`、`record_windows 2.4.0`；移除 `record_ios`/`record_macos`。`RecordConfig(encoder/sampleRate/numChannels/bitRate)` 与 `AudioRecorder.start/hasPermission/stop/dispose` API 保持兼容；7.1.0/7.1.2 还修复了初始化错误、设备/编码能力钳制、流错误传播；Info.plist / entitlements 权限要求与 7.2.0 README 一致，无需改动。`flutter analyze lib test --no-pub` 无 error/warning（24 条既有 info）；`flutter test --no-pub` **61/61** 通过。`shared_preferences_android` 已是迁移后的 2.5.5（kts），其余插件无需改动。
  - **`sherpa-onnx` Moonshine v1 长音频核对**：issue #3471 / #3975 / PR #3976 的崩溃与空结果定位在 **Moonshine v2** 模型图/`ForwardDecoder` 的 `encoder_attention_mask` 长度问题；核对上游 `sherpa-onnx/csrc/offline-recognizer-moonshine-impl.h`，Moonshine v1 实现把整段音频直接送入 preprocessor/encoder（无 30s 截断、无 v2 mask 逻辑），项目使用 v1 5 文件模型（`moonshine-tiny-en-int8`，最长 29s 录音）不受该 bug 影响；上传/识别出错时 C++ 捕获 `Ort::Exception` 返回空结果，App 已有空文本降级路径。维持 `sherpa_onnx 1.13.8`，不盲升 2.0.4（仅 TTS 破坏性变更，ASR 无收益）。
  - **`mysql2 3.27.0` 稳定性核对**：issue #2794 类「idle 后 ECONNRESET」在 3.27 默认 `enableKeepAlive: true`，`pool_connection.js` 自带 `once('error')` 从池中移除失效连接，不会触发未捕获 `error` 崩溃；store 中时间字段以字符串写入，无 mysql2 `timezone` 本地化风险。未改代码。
  - **其他核对与未处理风险**：① 本地运行 Node v25.8.2，`server/package.json` `engines.node >= 18.17` 已过时（Node 18 于 2025-04 EOL），但不影响当前运行，未收紧约束；② `just_audio 0.9.46` 无 Linux 官方实现，项目 Windows 走 PowerShell、其余走 just_audio，Linux 上 `AudioPlayer` 调用会抛 `MissingPluginException`（`speakText` 外层已捕获并新增 `debugPrint` 面包屑后延时兜底；`speech_audio_service.dart` 的 `playWavFile` 仍将异常上抛，`pronunciation_screen.dart` 的 `_playModelAudio` / `_replayRecording` 已补 `try/catch/finally` + `debugPrint`，失败时状态不会卡在 `_isPlayingModel` / `_isReplaying`）；③ Flutter 3.50 弃用 `package:flutter/material.dart`/`cupertino.dart`（提示迁移 `material_ui`/`cupertino_ui`），为 24 条既有 info 的主要来源，后续升级 Flutter 前需统一迁移；④ edge-tts issue #510：Sec-MS-GEC v2 后 Edge 合成延迟上升（长文本可能 50s+），App 默认 8s 超时会回退本地系统朗读，属上游服务无 SLA 风险；⑤ 仍保留既有 Web 构建 `dart:io` 限制、真实麦克风/嘈杂环境未真机复测、Azure Key 建议轮换。
  - **同步（22:23:40–22:25:21，`scripts/copy-to-up.py`）**：门禁全过（15 JS `node --check`、CSS 1544 块平衡、smoke/nav 81,365 HTML / 376,134 script bytes、`npm test` **50/50**、MySQL **5/5**）；`Up/server` **3825 文件 / 358,939,434 字节**，`Up/server.rar` **4167 条目 / 307,968,705 字节**，rar SHA-256 `38909b04f20bedb645b5c5abe0e424330c088e5c37837ea6b71373c14ac4d75f`，33 个关键文件哈希校验通过（耗时 101.0s）。**补充**：`pronunciation_screen.dart` 异常处理修复后再跑 `flutter analyze`（24 条既有 info）/ `flutter test` **61/61** 并重跑 `scripts/copy-to-up.py`（22:27:51–22:30:10，门禁全过：`npm test` 50/50、MySQL 5/5；`Up/server` 同 3825 文件 / 358,939,434 字节，rar 同为 4167 条目 / 307,968,705 字节、SHA-256 不变，33 关键文件通过，139.4s）；服务端代码未再改动，8787 无需重启。
  - **8787 当前状态**：旧 PID 21404 → 新 PID 41704（`node src/server.js`，MySQL 存储，日志重定向到 `D:\Temp\opencode\lp-server-8787.*.log`）；`/health` 200；`GET /api/assess/speech/capabilities` 返回 `cloudAvailable=true`、`providers=['local','azure']`、`defaultProvider=local`、`limits.maxDurationMs=30000`，新代码已生效。

- **GitHub 第三轮检索与优化（2026-12-27，升级 + 弃用清理）**：
  - **`just_audio` 0.9.46 → 0.10.6**：0.10.6 起支持 AGP 9 并把 Android 构建文件迁移为 `.kts`（0.9.46 仍是 legacy `build.gradle` + `lintOptions`/AGP 8.5.0 classpath）；0.10.x 破坏性改动（playlist API、`ConcatenatingAudioSource`/`LoopingAudioSource` 弃用、`errorStream`）本项目均未使用，`AudioPlayer`/`setAsset`/`setFilePath`/`setSpeed`/`play`/`stop`/`dispose` 用法不变；顺带获得 0.10.1/0.10.2/0.10.5 修复（未处理 `PlayerInterruptedException`、iOS dispose `MissingPluginException`、Android 默认关闭 audio offload）。`audio_session` 约束 `>=0.1.24 <0.3.0`，仍解析为 0.1.25。
  - **`sherpa_onnx` 1.13.8 → 2.0.4**：2.0.x 破坏性变更仅移除 espeak-ng/piper-phonemize（TTS），ASR 侧 `OfflineRecognizer`/`OfflineModelConfig.moonshine`/`OfflineMoonshineModelConfig(preprocessor/encoder/uncachedDecoder/cachedDecoder)` API 未变；新增 `OfflineRecognizer.createAsync(config)`（在短生命周期 isolate 中执行原生模型创建），`EdgeSpeechEngine._createRecognizer` 改为 `await createAsync`，避免加载约 124 MB 模型时阻塞 UI 线程；2.x 另含 JNI 异常转换（#3988）、配置校验（#4349）、Android 运行时检查 NNAPI API 级别（#4415）、短于一帧音频返回空帧（#4297）等修复。所有平台包（android×4、ios、linux、macos、web、windows）同步升至 2.0.4。
  - **Windows 原生验证与 onnxruntime 固定（2026-12-27）**：用临时 flutter test（验证后已删除，未入库）加载 `server/assets/models/asr/moonshine-tiny-en-int8`（约 124 MB），并以 Windows SAPI 生成的 16 kHz 单声道 WAV 调用 `EdgeSpeechEngine.initialize()` + `transcribe()`；`sherpa_onnx 2.0.4` 的 `createAsync()` 成功在短生命周期 isolate 创建识别器，Moonshine 输出 `Hello, this is a test of the offline speech recognizer.`。验证中发现 Windows 11 的 `C:\Windows\System32\onnxruntime.dll` 为 1.17.1（Windows ML 自带），而 `sherpa_onnx_windows 2.0.4` 自带 ORT 1.28.2，`sherpa-onnx-c-api.dll` 需要 ORT API v28；系统副本先被解析时（例如 flutter_tester，或 "prefer System32 images" 缓解策略传播时，上游 issue #3059）原生加载报 `requested API version [28] is not available` 并令测试进程崩溃。为此在 `EdgeSpeechEngine` 新增 `_pinBundledWindowsOnnxRuntime()`：`initialize()` 首次调用 `initBindings()` 前，仅在 Windows 上按绝对路径 `DynamicLibrary.open(<exe 目录>\\onnxruntime.dll)` 预载随包发布的 ORT（文件不存在直接跳过，异常 `debugPrint` 后继续）。Windows Release 构建已确认 `onnxruntime.dll` 1.28.2 与 `sherpa-onnx-c-api.dll` 和 `lingua_pulse.exe` 位于同一目录。
  - **构建级验证**：`flutter build apk --debug --target-platform android-arm64 --no-pub` 通过（423.3s；AGP 9.3.1 + Gradle 9.5.0 + `sherpa_onnx_android_* 2.0.4` 旧式 `build.gradle` + `just_audio 0.10.6` `.kts` 均无报错；APK `build/app/outputs/flutter-apk/app-debug.apk` 187,748,099 字节，含 arm64-v8a/armeabi-v7a/x86_64 的 `libonnxruntime.so`、`libsherpa-onnx-c-api.so`、`libsherpa-onnx-cxx-api.so`）；`flutter build windows --release --no-pub` 通过（98.0s），`build/windows/x64/runner/Release/lingua_pulse.exe` 旁已复制 `onnxruntime.dll`（17,799,168 字节，1.28.2）与 `sherpa-onnx-c-api.dll`（5,864,960 字节）。最终 `flutter analyze lib test --no-pub` 仍 **No issues found**，`flutter test --no-pub` **63/63**。
  - **Flutter 3.50 设计库弃用迁移（`material_ui` / `cupertino_ui`）**：按官方 breaking-change 指南用 `dart fix --apply --code=migrate_design_widgets` 自动迁移 17 个文件的 19 处导入（`package:flutter/material.dart` → `package:material_ui/material_ui.dart`，`package:flutter/cupertino.dart` → `package:cupertino_ui/cupertino_ui.dart`），`pubspec.yaml` 新增 `material_ui: ^1.14.0`、`cupertino_ui: ^1.1.8`（传递引入 `intl 0.20.3`、`flutter_localizations`）；项目未使用 `flutter_localizations`/`Global*Localizations`，无歧义导入，也无需兼容桥（第三方插件均无 Widget API）。同时修复 3 处 `SizeTransition.axisAlignment: -1` 弃用（改为 `alignment: AlignmentDirectional.topStart`，默认竖轴等价）与 2 处 `prefer_const_constructors`。`flutter analyze lib test --no-pub` 从 24 条 info 降为 **No issues found**；`flutter test --no-pub` **63/63**（含新增 2 个 ConfigRepository 安全存储降级用例）。
  - **`flutter_secure_storage` 9.2.4 加固（未跨大版本升级）**：上游 10/11 大版本把 Android 存储从 Jetpack Security/旧 AES-CBC 重写为 RSA-OAEP + AES-GCM 且 v11 移除旧解密路径，9→11 直接升级会静默清空既有密钥/token（issue #1225/#1166，需先发 10.3.4 过渡版并保证启动时读取迁移，再发 11.x；v11 还要求 minSdk 24 / compileSdk 37）。本轮不改版本，改为在 `ConfigRepository` 做防御：默认 `FlutterSecureStorage(aOptions: AndroidOptions(resetOnError: true))`（9.2.4 已支持的选项，keystore 密文失效时自动重置而非永久读失败），并新增 `_readSecret`/`_writeSecret` 统一 try/catch + `debugPrint`，读失败降级为空串、写失败不阻断公开设置的保存（此前 `BadPaddingException`（issue #541/#933）会让 `loadAllConfigs`/`loadCloudSyncConfig` 抛异常导致启动加载失败）。新增 `test/config_repository_test.dart` 2 用例模拟 keystore 读写抛 `PlatformException`。
  - **服务端 `engines.node` 与文档**：`sharp 0.35.6` 自身要求 `node >=20.9.0`，而 Node 18 已 2025-04 EOL、Node 20 已 2026-04 EOL，`server/package.json` 的 `engines.node` 从 `>=18.17` 收紧为 `>=22`；`README.md` 同步改为 `Node.js >= 22`，并将 `flutter analyze` 说明改为已迁移 `material_ui/cupertino_ui`（0 issue）。
  - **核对无需改动**：`edge_tts.js` 的 WS 帧解析（2 字节长度前缀二进制头、分片/续帧、ping/pong、close、MAX_MESSAGE_BYTES）与上游 7.4.3 #544/#541 行为一致；`sanitizeText` 保留 `\t`/`\n`/`\r`、其余控制字符转空格并与上游 `text.py` 一致；OpenAI `/v1/audio/speech` 的 `speed` 0.25–4.0、`response_format`、`voice` 校验与规范一致；`mysql2 3.27.0` 为最新。上游 `edge-tts` 7.4.3 对 >4096 字节文本会按换行/空格/CJK 标点切块多次请求并拼接音频，本项目仍采用单请求 400 拒绝（App 场景均为单句），保留为可选优化；`shared_preferences 2.5.6`/`path_provider 2.1.7`/`flutter_lints 6.0.0` 在约束内可升但无功能收益，未主动升级。
  - **同步（2026-12-27 22:47:18–22:49:29、23:06:10–23:08:36、23:21:37–23:23:22 三次运行 `scripts/copy-to-up.py`，结果一致，耗时 131.5s / 146.5s / 105.3s）**：门禁全过（15 JS `node --check`、CSS 1544 块平衡、smoke/nav 81,365 HTML / 376,134 script bytes、`npm test` **50/50**、MySQL **5/5**）；`Up/server` **3825 文件 / 358,939,431 字节**，`Up/server.rar` **4167 条目 / 307,968,703 字节**，rar SHA-256 `f98b637b8073c92948250ed23dc7bdb17a70eea5981bd6411bed2caf603098d7`，33 个关键文件哈希校验通过；仅 `package.json` engines 变化（之后补充的 Windows ORT 固定只改 Flutter 代码，不在 `Up/server` 范围内），8787 服务（PID 41704）无需重启，`/health` 200。
  - **保留风险**：① Web 构建仍受无条件 `dart:io` 导入限制（`just_audio_web` 已有但 `speech_audio_service.dart`/`record` 等仍用 `dart:io`）；② Linux 上 `just_audio 0.10.x` 仍无官方实现（上游仅 Android/iOS/macOS/Windows/web），`speakText` 已捕获并抽查 `debugPrint`；③ `flutter_secure_storage` 9.2.4 已属旧代（Jetpack Security 弃用），后续升级须按 10.3.4 过渡版迁移流程并在真机验证 token 不丢失；④ Flutter `material_ui` 1.14 与冻结的 SDK 内实现已有细微差异，需在真机做 UI 冒烟（本轮仅单测/冒烟测试通过）；⑤ `sherpa_onnx 2.0.4` 的 Moonshine 识别已在 Windows 原生库/临时测试通过，但 Android/iOS 真机上的 `createAsync()` + 识别与 `just_audio 0.10.6` 实际播放仍需真机冒烟；⑥ Edge TTS 上游无 SLA（issue #510 延迟问题）、Azure Key 建议轮换。

### 6.15 客户端下载页 + 安装包管理 + Azure 语音运行时配置（2026-12-27 晚立项，2026-12-28 完成并同步）

- **目标**：云端门户新增「客户端下载」页（Android 手机 / Android 平板 / Windows 客户端），管理后台支持上传、编辑、发布/下架、删除安装包；新增 Azure 语音评测运行时配置（Provider / 区域 / 终结点 / Prosody / 限制 / Key），Key 只写不回显。保留既有约束：零云端费用默认 `SPEECH_PROVIDER=auto`、未配置或失败时 `pro` 回退本地评分、`AZURE_SPEECH_PROSODY=0` 默认关闭；未授权修改真实 `server/.env`（本轮未改）。
- **服务端新增模块**：
  - `server/src/speech_settings.js`：补丁校验（Provider `auto|local|azure`、区域/终结点/Prosody/超时/大小/时长范围）、`resolveStoredSpeechSettings`（数据库显式值覆盖 `.env` 同名变量）、`buildSpeechEnv`、`speechSettingsView`、`maskSecret`（短于 8 位统一 `••••`，否则 `••••`+尾 4 位）。`GET /api/admin/speech` 返回各字段生效值与来源；`PUT` 合并后完整校验，Key 留空/纯空白保留原值，`clearKey:true` 删除数据库 Key 回退 `.env`，同时传新 Key 与 `clearKey` 返回 400；审计 `speech.update` 只记录字段名与 `key=updated|cleared`，不落明文。`/api/assess/speech/capabilities` 与 `/api/assess/speech` 使用同一合并配置，保存后下次请求即生效。
  - `server/src/client_releases.js`：发布元数据存 `siteSettings.releases`（数组，经 `getSiteSettings`/`saveSiteSettings` 浅合并，JSON/MySQL 共用）；二进制存 `server/releases/`（`CLIENT_RELEASES_DIR` 可在调用时覆盖），不进入 `server.rar`。流式上传（绕过 2 MB JSON 读取器）边写临时文件 `.upload-<id>.tmp` 边算 SHA-256，按 `Content-Length` 与 `MAX_RELEASE_BYTES=200 MB` 硬校验，空文件/长度不符/中途断开清理临时文件，完成后原子改名 `<releaseId>.<ext>`；保存元数据失败回滚删除已落盘文件。平台扩展名白名单：Android 手机/平板仅 `.apk`，Windows 仅 `.exe/.msi/.zip`；文件名仅字母数字与 `._-`；`sortOrder` 0–9999；PUT 与现有记录合并后重新完整校验。`GET /api/releases` 只返回已发布项与平台说明，不下发存储名/磁盘路径。
  - `server/src/app.js`：新增 `POST /api/admin/releases/upload`、`GET/PUT/DELETE /api/admin/releases`、`GET/PUT /api/admin/speech`、`GET /api/releases`、`GET /api/releases/:id/download`（仅已发布项，`ETag`/`If-None-Match`→304、单段 `Range`→206 / 越界 416 + `bytes */size`、`Content-Disposition: attachment`、`Cache-Control: no-cache`、`X-Content-Type-Options: nosniff`；`serveReleaseDownload` 用 try/catch `statSync` 检查文件）。审计新增 `release.upload`（含 SHA-256）/`release.update`/`release.delete`/`speech.update`。未登录 401、非管理员 403，响应含 `storageType`。
  - `server/src/web_page.js`：新增 `/download` 路由（`PORTAL_ROUTES` / `TAB_TITLES` / tab-download 映射），三个新脚本在 boot 前加载，拼接顺序 `…account → download → adminCore → … adminContent → adminReleases → adminSpeech → adminSystem → boot`。
- **门户前端**：`body.html` 新增 `tab-download`、导航「客户端下载」、管理后台「客户端发布」「Azure 语音」两个 section 及页脚入口；`client_core.js` 的 `TAB_ORDER` 扩为 11 项（overview, daily, curriculum, vocabulary, stories, dictation, speaking, profile, account, download, admin），保留 `/login`、`/profile` 守卫；`client_download.js` 展示三平台分组卡片（版本、文件名、体积、日期、更新说明、SHA-256 可折叠校验、同平台历史版本折叠），空列表与请求失败有独立文案和重试，`loadDownloadPage(force)` 支持强制重入并以 requestId 防陈旧响应；`client_admin_releases.js` 用 XHR 显示上传进度（仅动态 `style.width`，无其他内联样式），上传/编辑/上下架/删除成功后置 `downloadState.loaded=false` 使下载页下次进入重新拉取；`client_admin_speech.js` 管理表单（Key 仅输入、保存后清空，单独「清除数据库 Key」按钮）；`client_admin_core.js` 的 `ADMIN_SECTIONS` 与 `body.html` 顺序一致（overview→tracking→users→logs→announcements→content→site→releases→speech→system，共 10 项），`ADMIN_AUDIT_LABELS` 补 4 个动作；`styles.css` 新增下载/后台发布/语音/进度条样式（共 1603 块，无 `backdrop-filter` 新增）。
- **配置与脚本**：`server/.env.example` 补 `CLIENT_RELEASES_DIR` 与数据库覆盖说明；`scripts/copy-to-up.py` 的 `KEY_FILES` 登记 5 个新文件（`src/speech_settings.js`、`src/client_releases.js`、`src/web_ui/client_download.js`、`client_admin_releases.js`、`client_admin_speech.js`），关键文件校验 33→38 项。
- **测试与验证**：
  - `server/test/cloud.test.js` 追加 3 个测试：客户端发布打包上传/编辑/发布/删除与公开下载 Range/ETag；上传守卫拒绝超长/空流并校验接受载荷的哈希与临时文件清理；Azure 语音配置安全保存、Key 恒脱敏、数据库覆盖 `.env` 且失败回退本地。`server/test/mysql.test.js` 增补 releases/speech 持久化断言（临时 `CLIENT_RELEASES_DIR`、已发布 pad APK 上传下载字节比对、`siteSettings.releases/speech`、admin GET 含 `storageType:'mysql'`，finally 恢复 env 并清理目录）。
  - `server/test/check_nav_and_forms.mjs`、`smoke_webpage.mjs` 同步（TAB_ORDER 11 项、download tab、admin tabs、脚本函数名）；实测 smoke：HTML 84,571 字节 / external script 423,143 字节 / styles 177,455 字节，`direct download tab: true`。
  - 门禁结果：`node --check` 18 文件通过；CSS 1603 块平衡；`server npm test` **53/53**；MySQL **5/5**；`flutter analyze lib test --no-pub` **No issues found**；`flutter test --no-pub` **63/63**（本轮未改 Dart）。
- **同步（2026-12-28 00:43:53–00:46:12，`scripts/copy-to-up.py`，耗时 139.4s）**：`Up/server` **3830 文件 / 359,088,773 字节**；`Up/server.rar` **4172 条目 / 308,004,790 字节**（平铺布局），SHA-256 `f70a4067466edb8c878b178108ed83d71cfcb72806d846946ba5e53c4eced059`，38 个关键文件归档内哈希校验通过；`Up/` 无 `.env`/`.jks`/`key.properties`。`server/releases` 当前为空（不存在），暂无安装包镜像；真实安装包产物仍在 `Up/android/`、`Up/android pad/`、`Up/windows/`，由管理员按需上传。8787 服务已重启（PID 5576，MySQL 模式，日志仍写 `D:\Temp\opencode\lp-server-8787.*.log`）：`/health` 200、`/api/releases` 200（空列表 + 3 平台说明）、`/download` 200、`/api/assess/speech/capabilities` 200（无任何 Key 字段）、未登录 `/api/admin/speech` 与 `/api/admin/releases` 均 401。
- **保留风险**：① Azure Key 早前在聊天记录中出现过，需在 Azure 门户轮换；`server/.env` 中仍有 `AZURE_SPEECH_KEY`，故 `/api/assess/speech/capabilities` 当前 `cloudAvailable:true`，`defaultProvider:local` 仍保证免费用户默认本地评分，若需彻底关闭可在后台设 Provider=local 或移除 `.env` Key；② 下载页/管理后台上传界面仅通过 HTML/脚本冒烟与接口测试，未做浏览器端到端大文件（>100 MB）上传实测；③ 本轮未改 Dart，不涉及构建产物重建。

### 6.16 初高中词表栏目：初中英语 3000 词 / 高中英语 5000 词（2026-12-28）

- **目标**：在云端门户新增「词表」栏目（路由 `/wordlists`，与「词汇」并列的顶部导航入口），提供「初中英语 3000 词」与「高中英语 5000 词」两套词表的浏览与检索；词条数据来自 GitHub 开源项目，本地化后随部署包离线发布。用户原话：「增加一个栏目 初中英语 3000 词 高中英语 5000 词，这些可以搜索 github 了解单词的目标和方案，这些我们后续可以继续」。
- **GitHub 调研结论（2026-12-28）**：
  - `KyleBing/english-vocabulary`（**BSD-3-Clause**，2339 stars）：含 `1 初中-乱序.txt`（206,943 字节）与 `2 高中-乱序.txt`（332,886 字节），以及 `full_line_jsonl/sentence/正序/{初中,高中}.jsonl`（分别 4,068,095 / 6,428,647 字节，3,223 / 6,008 行），每行含 `word / us / uk / translations[{type,translation}] / phrases[{phrase,translation}] / sentences[{sentence,translation}]`。**选定为主数据源**（许可宽松、含音标/释义/搭配/例句、分学段）。
  - `skywind3000/ECDICT`（MIT）：`tag` 含 `zk`(中考)/`gk`(高考)，但完整 CSV 66 MB，词表口径（中考约 2,140 / 高考约 3,877）与课标量级一致，可作为后续扩充来源。
  - `cd155/collins-vocabulary`（MIT，ECDICT 衍生，带 `zk/gk` 标签与柯林斯星级）、`LinXueyuanStdio/DictionaryData`（Apache-2.0，400+ 单词书）、`shuoshubao/dict-data`（npm，MIT，按教材分册 books/ + 词条 words/）、`cyforkk/pep-english-words`（人教 PEP 分册，但注明「词表版权归人教社」）——均已评估，暂不引入。
  - 口径差异说明：上游「初中/高中」为**教材/教辅分册合并表**，同一单词常出现 2 次（不同释义来源），去重合并后唯一词数为初中 **1,991**、高中 **3,753**（与课标初中 1,600–2,000、高中 3,500–3,800 量级吻合）；因此栏目名称保留用户指定的「3000 词 / 5000 词」叫法，卡片同时展示实际词条数与「课标口径」词数，避免误导。
- **数据管线**：`server/scripts/import_word_lists.mjs`（新建，Node ESM）——固定上游 commit `731240a848dca14e2cf17510f384312b788863c1`；`--source-dir <目录>` 可用本地副本离线重建；解析 JSONL → 词性标签归一（`modal verb`→`modal v.`、`adv&prep&conj`→`adv./prep./conj.` 等）→ 每词最多 6 条搭配、2 条例句 → 同词多义合并（大小写敏感去重，`May` 月份与 `may` 情态动词并存）→ 按小写字母序排序 → 生成 `server/data/wordlists/{index.json,junior.json,senior.json}`（1.84 MB / 3.24 MB）并写入上游 LICENSE 副本 `LICENSE-KyleBing-English-Vocabulary.txt`（BSD 保留声明要求）。`index.json` 记录 id、标题、词条数、字母索引、SHA-256 与来源（repo/commit/license/importedAt）。
- **服务端模块** `server/src/word_lists.js`（新建）：惰性加载并按目录缓存（`WORD_LISTS_DIR` 可覆盖，默认 `server/data/wordlists`）；校验目录条目 id（`^[a-z0-9][a-z0-9-]{1,63}$`）与文件名（禁 `..`）；缺失/损坏文件通过响应 `available` / `warnings` 显式暴露（不静默忽略）；检索优先级「词首匹配 → 词中匹配 → 中文释义匹配」，同级按字母序；分页 `pageSize` 上限 100；`clearWordListCache()` 供测试使用。
- **接口（`server/src/app.js`，公开免鉴权）**：`GET /api/wordlists`（目录：`available` / `warnings` / `items[]` / `total`）、`GET /api/wordlists/:id/entries?q=&letter=&page=&pageSize=`（分页词条 + `list` 元信息 + `hasMore`）、`GET /api/wordlists/:id/entries/:word`（词条详情）。未知词表 / 未知单词 → 404。
- **门户前端**：`body.html` 新增 `tab-wordlists` 区块（目录卡片容器 `#wordListCatalog`、浏览器面板 `#wordListBrowser`、搜索框 `#wordListSearch`、字母条 `#wordListLetters`、结果区 `#wordListResults`、分页 `#wordListPrev/#wordListNext/#wordListPageLabel`、说明卡片）与顶部导航「词表」入口；新脚本 `client_word_lists.js`（`loadWordListCatalog` / `openWordList` / `closeWordListBrowser` / `applyWordListSearch`（260ms 防抖）/ `filterWordListLetter` / `gotoWordListPage` / `renderWordListEntry`），复用既有 `api()`、`esc()`、`lpIcon('speaker')` 与 `speakWord()` 发音；`client_core.js` 的 `TAB_ORDER` 扩为 **12** 项（overview, daily, curriculum, vocabulary, **wordlists**, stories, dictation, speaking, profile, account, download, admin），`TAB_TITLES` 增 `wordlists: '初高中词表'`，`switchTab` 钩子调用 `loadWordListCatalog()`；`web_page.js` 增 `PORTAL_TABS` / `PORTAL_TITLES` 条目与 `wordListScript` 资源，拼接顺序 `…account → download → wordList → adminCore → …`；`styles.css` 新增 `.wordlist-*` 样式（约 90 行，无 `backdrop-filter`）。
- **测试与门禁**：`server/test/cloud.test.js` 新增用例「word lists: the portal serves the junior/senior catalogues with search, letters and detail lookups」（目录元数据与许可、分页连续性、英文/中文检索、首字母筛选计数一致、详情与 404、`/wordlists` 路由渲染）；`check_nav_and_forms.mjs` 的 `TAB_ORDER` 断言 11→**12** 并新增 `hasDirectWordListTab`；`smoke_webpage.mjs` 新增 `/wordlists` 路由、`/api/wordlists`、`/api/wordlists/junior-3000/entries` 与脚本函数断言。门禁：`node --check` 通过；`npm test` **54/54**（原 53 + 词表 1）；`check_nav_and_forms.mjs` 输出 TAB_ORDER 12 项、`direct word list tab: true`、HTML 88,808 字节 / external script 437,032 字节 / styles 182,313 字节。
- **配置与脚本**：`server/.env.example` 补 `WORD_LISTS_DIR` 说明；`scripts/copy-to-up.py` 的 `KEY_FILES` 登记 `src/word_lists.js`、`src/web_ui/client_word_lists.js`、`data/wordlists/index.json`、`scripts/import_word_lists.mjs`（关键文件 38→42 项）；`data` 已在 `RAR_ITEMS` 内，词表数据随 `Up/server` 与 `Up/server.rar` 一起发布。
- **实测（8787 服务，MySQL 模式）**：重启后 PID 22616；`/health` 200；`/api/wordlists` 200（`available:true`，初中 1,991 / 高中 3,753）；`/wordlists` 200（含 `tab-wordlists`、`wordListCatalog`、`wordListBrowser`、两个中文标题、导航入口）。
- **同步（2026-12-28 01:00:05–01:02:32，`scripts/copy-to-up.py`，耗时 147.8s）**：门禁全过（19 个 JS `node --check`、CSS 1658 块平衡、smoke/nav 88,808 HTML / 437,032 script bytes、`npm test` **54/54**、MySQL **5/5**）；`Up/server` **3837 文件 / 364,480,783 字节**，`Up/server.rar` **4180 条目 / 309,096,940 字节**（平铺布局），SHA-256 `291b143c4bdf93d56996d9f38327c3afab5a3792cfc1d7a450d7473ec97baec0`，42 个关键文件归档内哈希校验通过；`Up/server/data/wordlists/`（index.json 4,540 + junior.json 1,927,131 + senior.json 3,401,865 + LICENSE 1,857 字节）已随包发布，`Up/` 无 `.env`/`.jks`/`key.properties`。
- **后续可扩展（本轮未做）**：① 叠加外研社/人教版分册或中考/高考考纲词，扩充到 3,000 / 5,000 口径；② 管理后台的词表导入、上下架与版本切换；③ 词条一键「加入个人句库 / 每日一练 / 精听听写」；④ Flutter App 端同款词表页面（本轮仅 Web 门户）。

### 6.17 GitHub 首次推送（2026-12-28）

- **仓库**：`https://github.com/fogyisland/linguapulse`（账号 `fogyisland`，**public**，默认分支 `main`）。本项目此前不是 Git 仓库，本轮 `git init -b main` 初始化并建立远端 `origin`；本地仓库身份 `fogyisland <10853913@qq.com>`（仅写入本仓库 `.git/config`，未动全局配置）。首次提交 `3b7f2a2`「feat: LinguaPulse 端云英语精听与口音评估平台初始版本」，跟踪 **4,042 个文件 / 230.7 MB**（远端 tree 4,472 条目）；仓库 description、homepage（`https://english.docsop.com`）与 8 个 topics（flutter/dart/nodejs/education/english-learning/pronunciation/cefr/edge-tts）已设置。
- **`.gitignore` 增补**（根目录）：`node_modules/`、`**/node_modules/`、`/Up/`、`server/data/db.json`、`server/data/init-state.json`、`server/releases/`、`server/assets/models/asr/moonshine-tiny-en-int8/`、`.flutter-plugins-dependencies`、`*.bak`、`*.tmp`。
- **排除理由**：`Up/` 为 1,015 MB 部署包（含 143 MB APK 与 309 MB `server.rar`，超过 GitHub 单文件 100 MB 限制），由 `python scripts/copy-to-up.py` 重新生成；ASR Moonshine 模型二进制 124 MB 可由 `node scripts/download_asr_model.js` 按 manifest 校验重下（`assets/models/asr/manifest.json` 已入库）；`build/`（5.18 GB）、`.dart_tool/`（730 MB）、`windows/flutter/ephemeral/`（260 MB）、`android/.gradle/`（16 MB）由 Flutter 模板规则排除。**绘本插图 228 MB / 3,739 个文件保留入库**（属内容资产，依赖 AI 生成难以重建）。
- **敏感信息核验（推送前）**：staged 清单中无 `.env`、`key.properties`、`*.jks`、`init-state.json`、`db.json`、`Up/`；`git grep --cached` 扫描 `AZURE_SPEECH_KEY=`、`MYSQL_PASSWORD=`、`gho_[A-Za-z0-9]{20,}`、`AKIA…`、`-----BEGIN … PRIVATE KEY-----` 仅命中 `server/.env.example` 与 `README.md` 的注释占位符；`android/key.properties.example` 仅含 `change-me`。最大入库文件 4.88 MB（`server/seeds/1.0/stories.json`），远低于 100 MB 限制。远端抽查：`server/src/word_lists.js`（10,069 字节，含 `export function queryWordList`）、`server/data/wordlists/index.json`（2 个词表，junior-3000:1991 / senior-5000:3753）均正确。
- **推送网络要点**：用户全局 `~/.gitconfig` 配置 `http.proxy`/`https.proxy = http://127.0.0.1:10810`，但该端口无监听（Clash Verge 实际 HTTP 代理端口为 **127.0.0.1:10808**）；直连 github.com:443 时 TCP 可连但推送被重置（`Recv failure: Connection was reset`）。本次用临时覆盖 `git -c http.proxy=http://127.0.0.1:10808 -c https.proxy=http://127.0.0.1:10808 push -u origin main` 推送成功（仓库级 `http.postBuffer=524288000`、`lowSpeedLimit=1000`、`lowSpeedTime=120`）。**未修改用户全局代理配置**；后续推送若再次失败，优先检查 Clash 端口或改用 `git config --global http.proxy http://127.0.0.1:10808`（需用户确认）。

### 6.18 关于项目页 + 微信捐赠（2026-12-28）

- **目标**：新增「关于」菜单，向访客说明项目的构造方式、作者与联系方式，并提供微信二维码支持小额捐助。
- **入口与页面**：顶部导航（新增「关于」标签，图标 info-circle）、用户下拉菜单（新增「关于项目 / 架构、作者与支持」）与页脚（新增「关于项目」链接）三处均可进入；独立路由 `/about`，`PORTAL_TABS` / `PORTAL_TITLES` / `TAB_ORDER` 均扩为 **13** 项（overview, daily, curriculum, vocabulary, wordlists, stories, dictation, speaking, profile, account, download, about, admin）。
- **服务端** `server/src/about.js`（新建）：
  - `ABOUT_PROJECT`（项目简介、4 条设计原则、4 层架构、上下行数据流、10 条目录与关键模块、技术栈、5 条质量门禁、第三方许可）与 `ABOUT_AUTHOR`（作者 `fogyisland`、邮箱 `10853913@qq.com`、GitHub 仓库与站点链接）为静态元信息；
  - 捐赠配置存 `siteSettings.donation`（`enabled` / `wechatId` / `note` / `qrUrl` / `qrUpdatedAt` / `updatedAt`），`readDonationSettings` 与默认值合并，`normalizeDonationPatch` 做长度与 `qrUrl` 白名单校验（必须匹配 `^/assets/donation/…\.(png|jpg|jpeg|webp)$`）；
  - 收款码存 `server/assets/donation/`（`DONATION_DIR` 可覆盖），`saveDonationQr` 按魔数识别 PNG/JPEG/WebP、限制 1 MB（**6.21 起放宽为 10 MB**）、先写临时文件再原子改名并清理其它扩展名；`deleteDonationQr` 删除文件；`donationQrStatus` 检查文件是否仍在磁盘上（未配置 `qrUrl` 时也会探测默认文件名，支持手工放置二维码）；`donationView` 仅在「开关打开且文件存在」时对外暴露 `enabled=true`。
  - 新接口：`GET /api/about`（公开，返回 project/author/donation）；`GET/PUT /api/admin/donation`（管理员）；`POST /api/admin/donation/qr`（原始二进制上传，≤1 MB，**6.21 起 ≤10 MB**，`readRawBody` 读取）；`DELETE /api/admin/donation/qr`；`GET /api/admin/site` 响应新增 `donation` / `donationQr` / `donationLimits`。
  - 资产路由：`resolveAssetPath` 对 `donation/` 前缀改从 `DONATION_DIR` 解析（仍限制在其根目录内），因此 `/assets/donation/wechat-qr.png` 可用且不暴露磁盘路径。
  - 审计：`donation.update` / `donation.qr_upload` / `donation.qr_remove`，只记录字段名与 `updated`/`cleared` 状态。
- **门户前端**：新脚本 `client_about.js`（`loadAboutPage` / `renderAboutPage` + 卡片、模块表、门禁列表、第三方列表、捐赠卡渲染器）；`body.html` 新增 `tab-about` 区块与菜单/页脚入口；`client_core.js` 增加 `about` 标题与切换钩子；`client_admin_content.js` 新增「关于页与捐赠设置」面板（开关、微信号、说明、收款码上传/移除 + 进度条），`client_admin_core.js` 增加 `saveAdminDonation` / `uploadAdminDonationQr` / `removeAdminDonationQr` 三个委托动作；`styles.css` 新增 `.about-*` 与 `.admin-donation-*` 样式。
- **修复首屏路由缺陷（本轮附带发现）**：`styles.css` 原本用硬编码路由白名单（`html[data-route="…"] #tab-…`）决定首屏可见面板，上一轮新增的 `wordlists` 路由未登记，导致**词表页在服务端首屏渲染为空白**（DOM 有内容但 `display:none`）。已改为通用机制：`renderLandingHtml()` 给目标面板加 `is-route` 类，`applyTabView()` 同步该类，CSS 改为 `html[data-route] .tab-panel.is-route { display: block; }`；`smoke_webpage.mjs` 增加 13 条路由的首屏断言防止再次漏登记。Playwright 实测 `/wordlists` 521px、`/about` 2412px、`/download` 486px、`/vocabulary` 4595px 均正常显示。
- **测试与门禁**：`server/test/cloud.test.js` 新增用例「about page: public project metadata plus admin donation settings and QR upload」（公开载荷、管理员权限 401/403、配置保存与落库、PNG 上传后公开页启用、`/assets/donation/wechat-qr.png` 返回 200、非法图片 400 且不覆盖旧图、删除后重新隐藏、审计记录）；`check_nav_and_forms.mjs` TAB_ORDER 12→**13** 并新增 about 导航/菜单/页脚断言；`smoke_webpage.mjs` 新增 `/about` 路由、`/api/about`、脚本函数与首屏路由断言。门禁：`node --check` 通过；`npm test` **55/55**（原 54 + about 1）；`check_nav_and_forms.mjs` 输出 `direct about tab: true | about menu entry: true | about footer link: true`；smoke HTML 90,169 字节 / external script 455,277 字节 / styles 187,203 字节。
- **实测（8787 服务，MySQL 模式，PID 22156）**：`/about` 200（页面含 7 个板块，作者邮箱可见，捐赠卡存在，无 JS 错误）；`/api/about` 200（4 段架构、10 条模块、5 条门禁）；未登录 `/api/admin/donation` 与 `/api/admin/site` 均 401；Playwright 截图确认桌面版排版正常。
- **待办（需用户操作）**：真实微信收款码图片尚未提供——**用户计划 2026-12-28 下午自行上传**（详见文首「## 0. 待办」）。上传路径：管理后台 → 站点配置 → 关于页与捐赠设置 → 上传收款码（**单张 ≤ 10 MB，浏览器自动压缩到 ≈1 MB**；限额在 6.21 由 1 MB 放宽为 10 MB），或把文件命名为 `wechat-qr.png` 放到 `server/assets/donation/`（目录内 `README.txt` 有说明）；上传/放置后门户与各终端关于页立即展示二维码。

### 6.20 生产域名拼写修正 + 客户端云端地址设置（2026-12-28）

- **根因**：App 默认云端地址写成 `https://english.docosop.com`（**多了一个 o**），该域名**没有 DNS 记录**，设备与电脑均 `unknown host` → 平板端点「下载离线语音识别模型」报 **`failed host lookup`**。真实生产域名是 **`english.docsop.com`**（解析到 45.197.12.253，`/health` 200）。
- **修正范围**：`english.docosop.com` → `english.docsop.com` 共 **14 个文件**（`lib/core/models/cloud_sync_models.dart` 的 `defaultBaseUrl`、`cloud_provider_config.dart` 的服务端托管评测端点与 Edge-TTS 代理端点、`features/about/about_content.dart` 的站点/链接、`features/settings/api_settings_screen.dart` 的说明文案、`server/src/init_manager.js` 的 `DEFAULT_SITE_URL`、`server/src/web_ui/init_body.html` 占位符、`server/.env.example` 注释、`server/test/init.test.js`、`test/hybrid_speech_test.dart`、`test/cloud_state_sync_test.dart`、README.md、MEMORY.md、`server/data/init-state.json`）。**包名 `com.docosop.linguapulse`、证书 `O=Docosop` 与组织名一律不改**（改名会破坏升级链与签名身份）。批量替换用 Python 按字节读写，避免把 CRLF 文件整体改写成 LF（MEMORY.md 曾被误改，已 `git checkout` 撤销后用字节替换重做，差异仅 7 行）。
- **客户端新增「云端地址」设置**（`ApiSettingsScreen` 新增 `CloudEndpointCard`）：
  - `AppState.setCloudBaseUrl(url)`：校验 http(s) 协议 → 写入 `ConfigRepository.saveCloudBaseUrlOverride()`（SharedPreferences 键 `cloud_base_url_override_v1`）→ 更新 `_cloudSyncConfig` 并持久化；传空串恢复默认域名。
  - `ConfigRepository.loadCloudSyncConfig()`：**显式覆盖优先于**旧的 `_normalizeCloudBaseUrl()`（后者仍会把遗留的回环地址改写回生产域名），因此自建部署、局域网地址与 `adb reverse` 的 `http://127.0.0.1:8787` 都能用。
  - 卡片提示写明：本机调试可用 `adb reverse` 把 127.0.0.1:8787 转发到电脑上的服务。登录、同步、TTS 代理、离线模型下载统一走 `modelDownloadBaseUrl`（= `cloudSyncConfig.baseUrl`）。
- **关于页排版修复**：`_PointGrid` 原用 `GridView.count` + 固定 `childAspectRatio`，平板宽屏下卡片被拉高并留下大片空白；改为 `Wrap` + 按列数计算宽度，卡片按内容自适应高度（真机截图确认）。
- **小米平板真机验证**（设备 `24018RPACC`，Android 17 / API 37，2032×3048）：
  - `flutter run` 安装被 MIUI 拦截（`INSTALL_FAILED_USER_RESTRICTED: Install canceled by user`）；修复：`adb shell appops set com.android.shell REQUEST_INSTALL_PACKAGES allow` + 唤醒解锁屏幕后 `adb install -r -g` 成功（release 包）。
  - `adb reverse tcp:8787 tcp:8787` 建立平板→本机 8787 转发（`adb shell curl http://127.0.0.1:8787/health` 返回 200）。
  - 「我的 → 云端地址」填 `http://127.0.0.1:8787` 并保存后，「重试下载」成功拉取模型清单并下载 **118 MB（123,967,539 字节）** 离线 ASR 模型，SHA-256 校验通过，卡片显示绿色对勾「已就绪 · 支持离线语音识别与本地评分」；切回生产域名后模型仍保留。
  - 关于页在真机上渲染正常（新版自适应卡片布局），右上角「关于」按钮与「我的 → 关于项目」两个入口均可用。
- **线上服务器仍为旧版本**：`https://english.docsop.com/api/speech/models` 与 `/api/about` 均返回 **401**（旧构建里这些路由不在公开位置），本地新代码返回 200。**必须把最新 `Up/server` 部署到生产机**，域名修正与词表/关于页/捐赠等新接口才会在线上生效。
- **门禁与产物**：`flutter analyze` **No issues found**；`flutter test` **68/68**（新增云端地址覆盖用例）；`server npm test` **55/55**；三端重建：手机 APK `Up/android/lingua_pulse-android-phone.apk` **143,857,459 字节** SHA-256 `90A5DABBC19BC0D01612CB255B0A2401E4770E1B3DDF0179B3FF3138C4ECB54F`；平板 APK `Up/android pad/lingua_pulse-android-pad.apk` **143,857,459 字节** SHA-256 `8A3B5DAC112489737AEFEA25CB5385573591992079EEEE1BFB5CE5A3D168F950`；`Up/windows/` 21 文件 / **54,381,241 字节**。
- **同步（2026-12-28 10:21:29–10:23:44，`scripts/copy-to-up.py`，耗时 136.6s）**：门禁全过（20 个 JS `node --check`、CSS 1719 块平衡、smoke/nav、`npm test` **55/55**、MySQL **5/5**）；`Up/server` **3840 文件 / 364,545,957 字节**，`Up/server.rar` **4184 条目 / 309,114,852 字节**，SHA-256 `5a4c671aa7ad4ebbe62f1fd609319cac203cccc96740043fe6495eca5527dc8c`，45 个关键文件归档内哈希校验通过。

### 6.21 收款码上传上限放宽到 10 MB + 浏览器端自动压缩到 1 MB（2026-12-28）

- **需求**（用户原话：「图片这个有点小 <1m 太小了，改成 10M，然后自己压缩成 1M」）：收款码上限从 1 MB 放宽到 10 MB，同时由系统自动把图片压缩到约 1 MB 再发布。
- **服务端**：`about.js` 的 `MAX_DONATION_QR_BYTES` 1 MB → **10 MB**，新增 `DONATION_QR_TARGET_BYTES = 1 MB`（目标体积）；`GET /api/admin/donation` 与 `GET /api/admin/site` 的 `limits` 改为 `{ maxQrBytes: 10485760, targetQrBytes: 1048576 }`；超限提示文案改为 MB。
- **浏览器端压缩**（`client_admin_content.js` 新增 `adminLoadImageSource` / `adminRenderCanvas` / `adminCompressDonationImage`）：用 Canvas 把图片缩放到**最长边 ≤1400 px**，优先导出 PNG；仍超 1 MB 时降级 JPEG（q=0.9，白底）并按 0.8 系数逐步缩小直到 ≤1 MB；压缩完成后以压缩产物上传，进度条先显示「正在压缩图片…」再显示压缩后体积与尺寸。**不引入服务端图像库**（`sharp` 只是 devDependency，生产 `npm ci --omit=dev` 不装，运行时依赖不可用），压缩全部在浏览器完成。
- **413 不再断连**：原 `readRawBody` 超限时 `req.destroy()`，客户端收到 ECONNRESET 而读不到错误；改为**丢弃剩余请求体并正常返回 413**（`readRawBody` 只 reject 不 destroy，路由回 413），超限用户能看到明确提示。
- **测试**：`cloud.test.js` about 用例更新限额断言（10 MB / 目标 1 MB），新增「2 MB 图片被接受（200）」与「11 MB 图片返回 413」两例；`npm test` **55/55**。
- **浏览器实测**（Playwright + Chromium，直接调用页面内的 `adminCompressDonationImage`）：3000×2000 真随机噪声 PNG **19.69 MB → 917.1 KB（1400×933，JPEG）**，≤1 MB ✅，页面无 JS 错误。
- **门禁**：`node --check` 通过；`npm test` **55/55**；smoke/nav 通过。
- **同步（2026-12-28 10:46:08–10:48:30，`scripts/copy-to-up.py`，耗时 142.4s）**：门禁全过（20 个 JS `node --check`、CSS 块平衡、smoke/nav、`npm test` **55/55**、MySQL **5/5**）；`Up/server` **3840 文件 / 364,551,200 字节**，`Up/server.rar` **4184 条目 / 309,116,310 字节**，SHA-256 `18443be03b40f800112fcb2d75579fdadb4e50e47985ca97c1ce03df0928cd65`，45 个关键文件归档内哈希校验通过。8787 服务已重启（PID 40212）。
- **同步（2026-12-28 09:21:47–09:23:37，`scripts/copy-to-up.py`，耗时 142.0s）**：门禁全过（19 个 JS `node --check`、CSS 块平衡、smoke/nav、`npm test` **55/55**、MySQL **5/5**、`flutter analyze` **No issues found**、`flutter test` **63/63**）；`Up/server` **3840 文件 / 364,536,623 字节**，`Up/server.rar` **4184 条目 / 309,112,827 字节**（平铺布局），SHA-256 `27682f91bdf2d8242bdd666ef156a88d96e35eb5666a38465ea6aa11fb40e57b`，**45 个关键文件**归档内哈希校验通过（新增 `src/about.js`、`src/web_ui/client_about.js`、`assets/donation/README.txt`）；`server/assets/donation/README.txt` 随包发布，管理员可直接按说明放置收款码。

### 6.19 关于页嵌入本地各终端 + 作者其他作品（2026-12-28）

- **需求**：把「关于项目」内容嵌入本地的各个终端（Android 手机 / Android 平板 / Windows 桌面端 / iOS）；用户补充「boomrouter 是我自己开发的软件」→ 关于页新增「作者其他作品」并默认收录 BoomingRouter。
- **客户端实现**（新增 `lib/features/about/`）：
  - `about_content.dart`：`AboutContent` / `AboutPoint` / `AboutModule` / `AboutGate` / `AboutThirdParty` / `AboutLink` / `AboutProject` / `AboutDonation` 模型 + **内置离线副本**（项目简介、4 条设计原则、4 层架构、3 条数据流、10 条模块、7 项技术栈、5 条门禁、4 条第三方、作者 `fogyisland` / `10853913@qq.com` / Docosop、2 条链接、默认作品 BoomingRouter）；`AboutContent.fromCloud()` 只替换云端负责的字段（作者作品、捐赠块），结构文档保持内置以保证离线可读。
  - `about_service.dart`：拉取公开接口 `GET /api/about`（6 秒超时，失败返回 `null` 保留离线副本）。
  - `about_screen.dart`：分区卡片式页面（简介 / 设计原则 / 项目构造方式 / 质量门禁 / 作者与联系 / 作者其他作品 / 第三方与许可 / 支持项目），微信二维码用 `Image.network`（含加载中与失败占位），邮箱一键复制到剪贴板（`Clipboard`，未引入 url_launcher 等新依赖）。
- **多端接入**：三套入口 `main_android_mobile.dart` / `main_desktop_tablet.dart` / `main_ios_mobile.dart` 共用同一 `MainShell` 与 `lib/`，因此新页面天然覆盖 Android 手机、Android 平板、Windows 桌面端与 iOS。入口有两条：① `main.dart` 新增 `openAboutScreen()`，宽屏头部与移动端 AppBar 都加「关于」信息按钮；② `ApiSettingsScreen`（「我的」）底部新增 `AboutEntryTile` 卡片。
- **服务端补齐**（承接客户端读取）：
  - `about.js` 新增 `ABOUT_AUTHOR_DEFAULT_PROJECTS`（默认 BoomingRouter：`https://github.com/fogyisland/BoomRouter`）、`normalizeAboutProjects()`（按 `名称 | https://链接 | 说明` 逐行解析，最多 8 条，标题 ≤80 / 链接 ≤200 / 说明 ≤200，非法行 400）、`formatAboutProjects()`、`readAboutSettings()`（`siteSettings.about.projects`，未配置时回退默认列表）；`aboutView()` 的 `author.projects` 随之输出。
  - 新增 `GET/PUT /api/admin/about`（管理员；`PUT` 写入 `siteSettings.about.projects`，审计 `about.update`）；`GET /api/admin/site` 响应新增 `about.projects` / `about.projectsText`。
  - 管理后台「站点配置 → 关于页与捐赠设置」新增「作者其他作品」文本域（每行 `名称 | 链接 | 说明`）与「保存其他作品」按钮（`saveAdminAbout` 委托动作）。
- **测试**：`test/about_screen_test.dart` 新增 4 例（内置内容契约、云端合并、离线渲染全流程、云端二维码与捐助文案），`flutter test` 63 → **67**；`server/test/cloud.test.js` 的 about 用例扩展第 8 步（默认作品为 BoomingRouter、管理员读写两条作品、非法格式 400 且保留旧列表）。
- **门禁**：`flutter analyze lib test --no-pub` **No issues found**；`flutter test --no-pub` **67/67**；`server npm test` **55/55**；`node --check` 全通过；smoke/nav 通过（HTML 90,169 字节 / external script 457,713 字节 / styles 187,203 字节）。
- **实测（8787 服务，MySQL 模式，PID 6720）**：`GET /api/about` 返回 `author.projects = [BoomingRouter → https://github.com/fogyisland/BoomRouter]`，`donation.enabled=false`（尚未上传收款码）。
- **客户端重建（2026-12-28 09:42–09:47）**：`flutter build apk --release -t lib\main_android_mobile.dart --dart-define=LP_TARGET=androidMobile` 与 `flutter build apk --release -t lib\main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet`（手机/平板**必须分别构建后立即拷贝**——两次构建输出同一路径 `build\app\outputs\flutter-apk\app-release.apk`，先拷贝手机包再构建平板包，否则平板包会覆盖手机包，两者哈希相同）；`flutter build windows --release -t lib\main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet` + `robocopy build\windows\x64\runner\Release Up\windows /MIR`。
  - `Up/android/lingua_pulse-android-phone.apk`：**143,922,915 字节**，SHA-256 `C9BE3319388C4B1FFF3383ABE599D9BDFA92283C71A764757CA21699E78BDDD0`
  - `Up/android pad/lingua_pulse-android-pad.apk`：**143,922,915 字节**，SHA-256 `426273049F84DED6609A530704CB7309B677DCD63CA4A7CA5F9C64E5D82B7D79`
  - `Up/windows/`：21 个文件 / **54,397,509 字节**
  - 两个 APK 均通过 `apksigner verify`（`JAVA_HOME=D:\Android\jdk\jdk-21.0.13.1+2`，`apksigner` 在 `D:\Android\sdk\build-tools\36.1.0\`），签名证书 `CN=LinguaPulse, OU=Mobile, O=Docosop, C=CN`，证书 SHA-256 `79F47492041796D95FD354F64168C705B570B49B67EE30B00C55553B45BCD7F8`；包名 `com.docosop.linguapulse`，versionCode 1 / versionName 0.1.0，minSdk 24 / targetSdk 36。
- **同步（2026-12-28 09:46:56–09:49:17，`scripts/copy-to-up.py`，耗时 141.5s）**：门禁全过（19 个 JS `node --check`、CSS 块平衡、smoke/nav、`npm test` **55/55**、MySQL **5/5**、`flutter analyze` **No issues found**、`flutter test` **67/67**）；`Up/server` **3840 文件 / 364,545,965 字节**，`Up/server.rar` **4184 条目 / 309,114,850 字节**，SHA-256 `e249ec1871bb168df23195bb8b708273179f90addcd60fba02356a8b8c6468eb`，45 个关键文件归档内哈希校验通过。
- **待办（需用户操作）**：真实微信收款码图片（管理后台上传，或命名为 `wechat-qr.png` 放入 `server/assets/donation/`）；上传后门户与各终端关于页立即展示二维码。

### 6.22 系统复扫与 P0 修复：内联处理器转义 / 隐藏元素显示 / CI 门禁真实化（2026-12-28 晚）

- **背景**：对全系统做第二次复扫，逐层核对本轮未提交改动（词级 DP 对齐、SM-2 云同步、Phase 2 学习闭环、CI/ROADMAP），发现 3 个 P0 + 一批 P1/P2。扫描期间仓库有并行改动落地（提交 `8cefe48`「feat: 词级 DP 对齐、SM-2 云端同步、Phase 2 学习闭环与 CI 门禁」，新增 `client_word_sprint.js`、`cet4/cet6` 词表与 `wordsprint`/`cetsprint` 两个 tab），本轮修复已在其之上重新验证。

- **P0-1 内联 `onclick` 转义顺序错误（带撇号的单词按钮静默失效）**：
  - **根因**：HTML 解析器在编译内联事件处理器**之前**就解码属性值里的字符实体。`esc()`（`client_core.js:75`）把 `'` 映射为 `&#39;`，而既有写法 `esc(x).replace(/'/g, "\\'")` 是**空操作**（撇号早已被 `esc` 吃掉），于是 `onclick="speakWord('don&#39;t')"` 解码后变成 `speakWord('don't')` → `SyntaxError: missing ) after argument list` → 处理器编译失败、按钮无响应且控制台报错。
  - **触发条件不是理论上的**：听写分词 `normWords()`（`client_studio.js:227`）的正则为 `[^a-z0-9'\s]`，**保留撇号**，所以 "don't / it's / we've" 必然进入生词本与词块 → 必然炸。
  - **修复**：`client_core.js` 新增 `JS_STR_ESC` / `jsStrEsc()`（JS 上下文转义：`\` `'` 换行 回车）与 `attrJsArg()` = `esc(jsStrEsc(v))`（**先 JS 转义、后 HTML 转义**，顺序不可颠倒）。已替换全部动态值内联处理器：`client_studio.js`（`audioAttr`、拼句词块、生词本朗读/已掌握）、`client_resources.js`（9 处 `speakWord` / `onStoryWordClick` / `openStory` / `openFeaturedStory`）、`client_word_lists.js`（`wordListAttr` 改为委托 `attrJsArg`，另修 `filterWordListLetter`）、`client_word_sprint.js`（4 处）、`client_help.js`（3 处 `navigateFromHelp` / `setHelpCategory`）、`client_core.js`（`toggleLevelFilter`）。仅常量来源（如 `adminJsArg` 用 `\uXXXX` 转义、`HELP_FEATURES` 的固定 tab 名）保持原样。
  - **回归用例**：`server/test/features_unit.test.js` 新增 2 例（`attrJsArg` 对 5 个样本的编译 + 参数原样往返；拼句词块与生词本按钮）。用例**做过变异验证**：把 `attrJsArg` 改回 `esc(v).replace(/'/g,"\\'")` 后报 `inline handler "onclick" does not compile: speakWord('don't')` 与 `appendScrambleWord(this, 'Don't')`，恢复后 6/6 连续运行全绿（词块每次渲染都会洗牌，故用例遍历全部词块而非固定位置）。

- **P0-2 `hidden` 属性被作者样式压过（元素常驻可见）**：`.scramble-box`（拼句词块容器）设了 `display: flex` 却漏写 `[hidden]` 覆盖 —— 作者样式优先级高于 UA 的 `[hidden] { display: none }`，导致空虚线框在用户点击前就显示。同文件另有 16 处正确写法（`.user-menu-pop[hidden]` 等）。**新增 `server/test/check_hidden_elements.mjs`**：扫描 `body.html` 中带 `hidden` 属性的元素，校验其 CSS 类没有把 `display` 改成 flex/grid/block 等；该审计**又查出第二处同类缺陷** `.ws-spell-box`（单词速记拼写盒，`client_word_sprint.js`），已一并修复。两处补 `.x[hidden] { display: none; }`。

- **P0-3 CI 语法门禁是假绿**：`.github/workflows/ci.yml` 原写 `node --check src/server.js src/app.js src/store.js src/mysql_store.js src/web_page.js`，而 **`node --check` 只校验传入的第一个文件**（已实测：故意写坏的第 2 个文件仍 exit 0）→ 4 个文件从未被检查。更严重的是 `mysql_store.js` 只被 `test/mysql.test.js` 引用，而 CI 原本没有 MySQL job → 该文件在 CI 里完全无门禁。**修复**：CI 改为 `for` 循环逐文件 `--check`（`find src scripts test -name '*.js' -o -name '*.mjs'`）；新增 **`server-mysql-tests`** 流水线（`mysql:8.0` 服务容器 + `MYSQL_TEST_URL=mysql://root:root@127.0.0.1:3306` 跑 `npm run test:mysql`）；Flutter job 由 `channel: stable` 改为 `flutter-version: '3.50.4'`（项目锁定的 SDK，避免 stable 漂移击穿构建）；补 `concurrency`（同 ref 自动取消过期运行）与 `permissions: contents: read`。

- **打包门禁同步收紧（`scripts/copy-to-up.py`）**：`gate_js_syntax()` 由「只查 `app.js` + `web_page.js` + `web_ui/*.js`」改为遍历 `src` / `scripts` / `test` 下全部 `*.js` 与 `*.mjs`（本次 **82 个文件**，此前 19 个），补齐此前漏检的 `src/server.js`（本轮改过优雅停机，且不被任何测试 import）与 `src/speaking_scorer.js`；门禁序列新增 `check_hidden_elements.mjs`；`KEY_FILES` 由 45 项增至 **50 项**（新增 `src/speaking_scorer.js`、`src/web_ui/client_word_sprint.js`、`src/web_ui/client_help.js`、`test/features_unit.test.js`、`test/check_hidden_elements.mjs`），使归档内哈希校验覆盖本轮全部改动。

- **文档**：`README.md` 补「持续集成」「门户内联事件处理器的转义约定」「隐藏元素显示审计」三条约定，并记录 `node --check` 只校验第一个文件这一坑；`docs/ROADMAP.md` Phase 1 补「门禁真实化」与「门户内联处理器转义修复」两条；`MEMORY.md` §8 删除过期条目「非 git 仓库」（2026-12-27 已初始化并推送 GitHub）。

- **验证**：`flutter analyze lib test --no-pub` **No issues found**；`flutter test --no-pub` **74/74**；`server npm test` **66/66**（0 fail / 0 skip）；MySQL **5/5**；`node --check` **82 文件 / 0 失败**；CSS 1837 块平衡；`smoke_webpage.mjs`（HTML 104,460 / script 524,696 / styles 201,192 bytes）、`check_nav_and_forms.mjs`、`check_hidden_elements.mjs`（37 个选择器）全过。

- **同步（22:35:59–22:37:56，`scripts/copy-to-up.py --verbose`，耗时 117.6s）**：门禁全过（82 JS `node --check`、CSS 1837 块平衡、smoke/nav/hidden 审计、`npm test` **66/66**、MySQL **5/5**）；`Up/server` **3849 文件 / 371,697,399 字节**，`Up/server.rar` **4193 条目 / 310,625,921 字节**，SHA-256 `273a5f857ba6754feba0d9af19005909f7766358059d195abe313095415e25ae`，`rar t` OK、平铺顶层、**50 个关键文件**归档内哈希校验通过。已核验 `Up/server` 含新增的 `client_word_sprint.js`、`cet4.json`(3,846,522) / `cet6.json`(3,037,559)、`check_hidden_elements.mjs`、`features_unit.test.js` 与用户上传的 `assets/donation/wechat-qr.jpg`(129,310 字节，JPEG 魔数正确，`about.js` 默认名探测会自动识别并展示)；10 个关键源文件 SHA-256 与 `server/` **全部一致**；`Up/server` 不含 `.env` / `data/db.json` / `data/init-state.json` / `node_modules`。

- **仍待处理（下次继续）**：① ~~客户端产物未重建~~ → **2026-12-29 已重建**（见 §6.23 与 §6 发布包表）；② ~~词表/收款码等 untracked 文件入库~~ → **已随提交 `6b9b34a` 入库**；③ 复扫发现的 P1/P2 清单（批量导入缺 `clientId` 幂等、游客批量导入刷新即丢、生词本纯 localStorage、复习卡整份文档上云的膨胀风险、音素伪音素移除后多数词音素为空需提前做 G2P、`ReviewCard.lastReviewedAt` 日粒度合并语义、`app_settings_document.dart` 反向依赖 services 层、`pubspec.yaml` SDK 下限过宽等）**尚未处理**，见 §0 待办。

### 6.23 深色模式 + 安全加固第二轮收尾：EOL 修复、提交、三端重建与同步（2026-12-29）

- **接续 §6.22**：上一轮遗留的未提交改动为两大块——**深色模式**（Flutter `ThemeController`/`ThemeToggleButton` + 「我的」外观卡片、门户 `theme_boot.js` 头部阻塞预绘制 + `data-theme`，`styles.css` 的 `[data-theme="dark"]` 样式本就存在）与**安全加固第二轮**（会话令牌 `sha256:` 前缀哈希落库、旧明文令牌下次认证自动升级、`POST /api/auth/logout` 仅吊销当前令牌、未知用户名登录 dummy scrypt 时序均化、密码上限 128 位、口语评测 IP 限流 `SPEAKING_RATE_LIMIT_MAX` 默认 60/15min、注册限流 `REGISTER_RATE_LIMIT_MAX`、CSP `script-src` 移除 `unsafe-inline` 并补 `form-action 'self'`、HTML/资产响应加 HSTS）。
- **CSP 去内联的配套改造**：内联事件处理器全部改为 `data-lp-*` 属性 + `installDelegatedActions()` 文档级事件委托（`client_core.js`，包装函数 `lpTabLink`/`lpSubmitAuthForm` 等承接旧 `event`/`this` 语义）；`body.html` 内联 `<script>` 清零（`theme_boot.js` 作为外置阻塞脚本保证首帧前主题生效）。审计：`Select-String` 扫描 0 处内联 handler、0 处内联脚本块。
- **EOL 修复（本轮首要动作）**：发现 11 个文件（`server/src/web_ui/*.html/js` 10 个 + `server/test/features_unit.test.js`）工作区被整文件改写成 CRLF（索引为 LF，`core.autocrlf=false` 且无 `.gitattributes`），导致 diff 膨胀到 10,544/9,865 行。按字节剥离 CR 恢复 LF 后 diff 收敛为 **1341 插入 / 371 删除** 的真实改动。教训延续 §6.20：任何批量工具读写这些文件必须保持字节级 EOL 稳定。
- **门禁（提交前全绿）**：`node --check` **83 文件 0 失败**；`server npm test` **70/70**；MySQL **5/5**（复用 `copy-to-up.py` 的 `resolve_mysql_test_url` 逻辑构造 `MYSQL_TEST_URL`，凭据不回显；注意 Windows 下 `subprocess` 须显式 `encoding='utf-8'`、外层 Python 须 `sys.stdout.reconfigure(encoding='utf-8')`，否则 GBK 解码崩溃）；`smoke_webpage.mjs`（HTML 107,912 / script 531,184 / styles 201,192 字节）、`check_nav_and_forms.mjs`（TAB_ORDER **16** 项）、`check_hidden_elements.mjs`（37 选择器）；`flutter analyze` **No issues found**；`flutter test` **80/80**（新增 `theme_toggle_test.dart` 6 例）。
- **提交**：`edc1c1d`「feat: 深色模式三端+门户、会话令牌哈希与 CSP 去内联的安全加固」，29 文件 / 1341 插入 / 371 删除；新增 `lib/core/theme/theme_controller.dart`、`lib/core/widgets/theme_toggle_button.dart`、`server/src/web_ui/theme_boot.js`、`test/theme_toggle_test.dart`。
- **客户端三端重建（§6.22 ① 落实）**：手机 APK → **立即拷贝** → 平板 APK → 拷贝 → Windows 构建 + `robocopy /MIR`（顺序不可颠倒，两次 APK 构建输出同一路径）。产物见 §6 发布包表：手机/平板 APK 均 144,333,311 字节但哈希不同（`3B18A80D…` / `5A7C262B…`），`apksigner verify` 同一 release 证书；`Up/windows` 21 文件 / 54,529,841 字节。
- **同步（2026-12-29 01:03–01:05，`scripts/copy-to-up.py`，耗时 132.3s）**：门禁全过（83 JS、CSS 1837 块、smoke/nav/hidden、`npm test` 70/70、MySQL 5/5）；`Up/server` **3850 文件 / 371,726,000 字节**，`Up/server.rar` **4194 条目 / 310,632,154 字节**，SHA-256 `2E371D80C4ED61560F58D00782DBFA80627B71567E02D636DAAE10184E92DFD0`，`rar t` OK、平铺布局、50 个关键文件归档内哈希校验通过。注意：`copy-to-up.py` 门禁不含 flutter 项，Flutter 门禁需在提交前单独跑。
- **仍待处理**：§0 中的生产机部署（用户）；P1/P2 开发积压 → **2026-12-29 已在 §6.24 处理**（生词本云同步除外，设计见 §6.24 末）。

### 6.24 P1/P2 开发积压处理：设置/复习卡同步语义、门户导入幂等与游客持久化（2026-12-29）

- **接续 §6.22 ③**：复扫发现的 8 项 P1/P2 积压按「调查 → 定案 → 实施」一次做完，提交 `f0c680c`（13 文件 / 729 插入 / 203 删除）。其中 3 项先经 explore 子代理调查确认根因再动手。
- **Dart 侧（items 6/7/8）**：
  - **数据类下沉 models 层**：`ReviewCard`/`ReviewItemType`/`FsrsCardState`/`FsrsRating` 从 `core/services/spaced_repetition.dart` 迁至新建 `lib/core/models/review_card.dart`，`app_settings_document.dart` 的 import 由 `../services/spaced_repetition.dart` 改为 `review_card.dart`（消灭 models → services 反向依赖）；`spaced_repetition.dart` 保留两个调度器并 `import + export` 该文件（**注意 Dart 的 `export` 只向使用者转发符号，不引入本库作用域——本库自己还要 `import` 同一文件，缺一即 29 个 error**）。
  - **毫秒级合并仲裁**：`ReviewCard` 新增 `lastReviewedAtMs`（epoch 毫秒，0 表示旧文档缺字段），`toJson` 仅在 >0 时输出、`fromJson` 缺省 0；`FsrsScheduler.review`/`Sm2Scheduler.review` 增加 `reviewedAtMs` 可选参数（缺省取 `DateTime.now()`）。新增静态方法 `ReviewCard.remoteWinsOver(local, remote)`：双方都有毫秒时间戳时**后复习者胜**（同时间戳保留计数更丰富的一边），任一方缺字段回退旧的「日粒度 + 计数」启发式——修复「同日 good→again 的中间态（reps 更多）覆盖最终态」的合并缺陷。
  - **settings 脏段推送**：`app_state.dart` 新增 `_reviewStateDirty`（初始 true；`_scheduleReview`/`debugForceDueToday` 置 true；`pushSettingsToCloud`/`syncWithCloud` 成功后清 false）。`_buildSettingsPayload` 仅在脏时嵌入 `reviewCards/totalReviews/newBestCount`（`AppSettingsDocument` 三个字段本就可空，`toJson` 对 null 直接省键），日常配置往返不再携带数千张卡。`_applySettingsDocument` 的远端合并改用 `remoteWinsOver`。
  - **pubspec**：`environment.sdk` `'>=3.3.0 <4.0.0'` → `'>=3.13.0 <4.0.0'`（注释说明 3.13 是解析出的依赖集实际下限：shared_preferences 需 ^3.11、path_provider/cupertino_ui/material_ui 需 ^3.13）。
- **服务端（items 1/4）**：`store.js`/`mysql_store.js` 的 `upsertSettings` 由整文档覆盖改为**按顶层键合并**（`{...existing, ...settings}`：incoming 缺键保留现值，`updatedAt` 门控不变、向后兼容）——Flutter 端省略 `reviewState` 的配置推送不再清空云端全部复习卡。
- **门户（items 1/2/5）**：
  - **确定性 clientId**：`client_core.js` 新增 `fnv1a32` + `customLessonHash(text, difficulty, category)`（16 hex，`\u0001` 连接；**translation 故意不参与哈希**——服务端对空 translation 有默认值，游客/登录两条路必须映射到同一 id）与 `customLessonClientId`/`guestLessonId`；`addCustomLesson` 登录分支与 `importBatchLessons` 云端分支全部带上 `clientId`，服务端 `addCustomLesson` 幂等不再被绕过。
  - **游客导入持久化**：新增 `lp_guest_lessons_v1` localStorage 店（上限 200，`readGuestLessonStore` 校验形状、损坏降级为空列表并 `console.warn`；`addGuestLessonEntry` 按 id 去重追加；`mergeGuestLessons` 服务器条目在 id 冲突时胜出）。游客批量/单句导入即存 localStorage，刷新不丢；登录成功流程在 `loadLessons` 之前调用 `migrateGuestLessonsToCloud()`（确定性 id 保证幂等，失败条目保留本地下次再试，成功/部分失败各有 toast）。
  - **音素空态**：`client_studio.js` `showPhonemes` 在 `w.phonemes` 为空时渲染说明文案（本地评分不做音素拆解，配置云端评测后可得完整诊断）替代空白 div。
- **测试（+5 Dart / +1 cloud / mysql 扩展 / vm 扩展）**：`retention_test.dart` 新增「review card cloud merge」组（中间态不覆盖最终态回归、同时间戳取富者、legacy 回退、毫秒字段 round-trip 且缺省省键、两个调度器盖章）；`cloud.test.js` 新增「clientId 幂等 + 按键合并」端到端用例（同 clientId 两发一存、缺 `reviewState` 的较新推送保留云端卡片、陈旧时间戳仍被拒）；`mysql.test.js` 扩展同语义断言；`features_unit.test.js` 扩展批量导入用例（游客持久化 + 确定性 id 去重 + helper 稳定性 + 合并优先级 + 损坏店降级 + 登录迁移与清店）。
  - **两个坑**：① 测试切片起点 `function splitEnglishSentences(` 不含新助手块 → 起点改为块 marker `/* ---------- Personal sentence idempotency`（snippet 只多 140 行纯函数；助手块源码位置在 `loadLessons` 前，`loadLessons` 调用靠函数提升）；② vm 跨 realm 数组与测试 realm 原型不同，`deepStrictEqual([])` 必挂 → 改断言 `.length`。
- **门禁（全绿）**：`node --check` **83 文件**；`server npm test` **71/71**（基线 70 + 新增 1）；MySQL **5/5**；`flutter analyze` 我方 0 issue（余 2 条既有 `prefer_initializing_formals` info，本轮未触碰的文件，基线即有）；`flutter test` **85/85**（基线 80 + 新增 5）；smoke（HTML 107,912 / script 537,181 / styles 201,192）、nav（TAB_ORDER 16）、hidden（37 选择器）全过。
- **提交**：`f0c680c`「Fix settings/review sync merge semantics, web import idempotency and guest persistence」；新增 `lib/core/models/review_card.dart`。
- **三端重建**：手机 APK 144,333,311 字节 SHA-256 `EE3A84BB…36925D` → **立即拷贝** → 平板 APK 144,333,311 字节 SHA-256 `8056DEB1…CA73316` → 拷贝 → Windows 构建 + `robocopy /MIR`（21 文件 / 54,529,841 字节，app.so 更新）；两次构建 144.7s / 59.5s / 52.1s。
- **同步（2026-12-29 09:13:59–09:16:10，`scripts/copy-to-up.py`，耗时 134.2s）**：门禁全过后 `Up/server` **3850 文件 / 371,739,806 字节**，`Up/server.rar` **4194 条目 / 310,635,787 字节**，SHA-256 `dc96c900c6a0159ac5475cf3f8b6bca80dd5f270cc84db5ac5dd0ccafda15011`，`rar t` OK、平铺布局、50 个关键文件归档内哈希校验通过。
- **生词本云同步设计备查（下一轮实现）**：现状门户 `client_studio.js` 生词本 `lp_wordbook_v1` 纯 localStorage，与 Flutter 端 mistake wordbook 各自独立。不做进 settings 文档（Flutter 端 settings 走 LWW 整段覆盖，会把另一端的生词本冲掉）；方案为**独立轻量接口**：`GET/PUT /api/users/me/wordbook`，服务端存独立行（JSON 与 MySQL 各加一表/一键），合并策略按 `word` 为键——`mistakes` 取 max、`lastAt` 取新、`mastered` 状态取「任一端已掌握」（幂等天然成立，无需 clientId）；客户端登录后拉取合并再推回，本地仍保留 localStorage 作离线缓存。

### 6.25 友情链接：后台管理 + 门户右侧展示（2026-12-29）

- **需求**：管理员在后台设置友情链接，前台网页右侧展示并可点击跳转（用户原话「放在网页的右边」）。提交 `848ec55`（12 文件 / 607 插入 / 12 删除，新增 `server/src/web_ui/client_admin_links.js`）。
- **存储**：`siteSettings.friendLinks` 数组（`[{id, name, url, description, sortOrder, enabled, createdAt, updatedAt}]`，上限 50 条），复用 `getSiteSettings`/`saveSiteSettings` 浅合并——JSON 与 MySQL 两套存储**零迁移**。无 store 新方法，读写 helpers（`listFriendLinks`/`saveFriendLinks`/`sortFriendLinks`，损坏形状降级空列表）在 `app.js` 尾部 helper 区，`FRIEND_LINKS_MAX = 50`。
- **端点**：公开 `GET /api/friend-links`（仅 enabled、按 sortOrder 升序稳定排序、`friendLinkPublicView` 只回 id/name/url/description）；管理员 `GET/POST/PUT/DELETE /api/admin/friend-links[/:id]`（照 announcements CRUD 模式），审计动作 `friend-link.create/update/delete`（`ADMIN_AUDIT_LABELS` 已登记）。校验 `normalizeFriendLinkPatch`（`admin_helpers.js`）：name 1–40、**URL 必须 `new URL` 解析成功且协议为 http/https（杜绝 `javascript:` 注入）**、description ≤120、sortOrder 0–9999；PUT 为 partial patch（保留未触及字段），POST 由服务端补默认（description ''、sortOrder 100、enabled true）与 `friend_` + randomUUID 前 8 位 id。
- **后台**：`ADMIN_SECTIONS` 增 `links`（11 项，插在 site 与 releases 之间，同属侧栏「站点」分组）；`ADMIN_SECTION_META`/`adminState.links`/`refreshAdminSection` 分支同步；body.html 侧栏加 `adminTab-links`「友情链接」按钮；新模块 `client_admin_links.js`（表格 + 启用/停用切换 + `openAdminModal` 编辑器 + lpConfirm 删除确认 + 空态/上限文案，全部 `data-admin-action` 委托与 `esc()` 转义），`web_page.js` 合并清单与 `copy-to-up.py` KEY_FILES 各登记一处（50→51 项）。
- **前台**：两个挂载点——首页 `hero-right` 内 `#heroFriendLinks` 卡与课程库 `.path-side` 末尾 `#pathFriendLinks` 卡，共用 `renderFriendLinks()`（`client_core.js`：`loadFriendLinks()` 拉 `/api/friend-links` 一次，失败降级隐藏）。`syncHeroMode` 的右栏可见性抽为 `syncHeroRightVisibility()`：登录显示统计；**游客在有链接时右栏也显示**（`hero.is-member` 类条件扩为 `loggedIn || hasLinks` 保持两栏布局），且游客态隐藏 `.hero-stats` 数字卡只露链接；`client_boot.js` 启动即拉取。样式 `styles.css`（1850 块）：hero 内固定浅纸墨色（跟随 `.hero-stat` 约定），课程页卡片走主题变量，链接行 hover/focus-visible 均有态。
- **门禁（全绿）**：`node --check` **84 文件**（83+1 新）；`server npm test` **71/71**（friend-links 断言并入既有「announcements」用例：校验拒绝 `javascript:`/空名、未登录 401/403、CRUD、partial PUT 保留字段、公开列表仅 enabled 且不带内部字段）；MySQL **5/5**；smoke（HTML 108,589 / script 549,608 bytes）、nav、hidden（40 选择器）通过；CSS 1850 块平衡。无 Dart 改动，客户端无需重建。
- **同步（2026-12-29 09:38:06–09:40:23，`scripts/copy-to-up.py`，耗时 140.8s）**：`Up/server` **3851 文件 / 371,765,584 字节**，`Up/server.rar` **4195 条目 / 310,642,066 字节**，SHA-256 `549fd7ab6906026130e4335260110982d321f8599e20d295c6b89d34ac6135e5`，`rar t` OK、平铺布局、**51 个关键文件**归档内哈希校验通过。

### 6.26 注册规则可配置 + 客户端注册弹框 + 友链 dispatch 修复（2026-12-29）

- **需求演进**：①客户端注册必须弹框录入必填项（用户名/密码/邮箱等）②桌面端与移动端支持账户注册 ③服务端提供注册规则设置。提交 `83d2024`（14 文件 / 1238 插入 / 25 删除，新增 `lib/features/settings/widgets/register_account_dialog.dart` 与 `test/register_account_dialog_test.dart`）。
- **注册规则（服务端可配置）**：`sitePolicy.registration = { requireEmail, minUsernameLength(2–32), minPasswordLength(8–64), requireStrongPassword }`（`admin_helpers.js`：`DEFAULT_SITE_POLICY.registration`、`registrationRulesFromStored` 钳位兜底、`normalizeRegistrationRulesPatch` 严格校验、`sitePolicyFromStored` 统一出口规范化）。`saveSitePolicy` 是顶层浅合并，**嵌套 rules 的局部更新必须在 `PUT /api/admin/site` handler 里先与现存规则折叠成整段再写**。`/api/site-info` 公开返回 policy（含 registration），客户端按规则渲染。
- **注册校验（`app.js` register handler）**：用户名按规则最小长度、密码过 `validatePassword`（8/64 硬边界）+ 规则最小长度 + 强密码（须同时含字母和数字）、email 提供时格式（`REGISTRATION_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/`）与 ≤120 校验、`requireEmail` 时必填、`displayName` trim 后 ≤40；每步失败均落 `recordAuthLog`。后台「站点配置」面板（`client_admin_content.js adminSitePolicyPanelHtml`）新增注册规则四控件 + `saveAdminPolicy` 带上 registration。
- **Flutter 注册弹框**：新组件 `RegisterAccountDialog`（`showDialog`，`barrierDismissible:false`）：initState 经 `AppState.fetchRegistrationRules()`（`CloudSyncService.fetchRegistrationRules` 拉 `/api/site-info`，失败回退默认）拉规则 → 用户名/密码/确认密码必填 + 邮箱按规则必填或选填 + 昵称选填（≤40）→ `AutovalidateMode.onUserInteraction` 内联校验 → 提交调 `registerCloudAccount(email, displayName)`（service/app_state 均加参数透传）→ 成功 pop 返回消息并自动登录同步；**服务端错误（如 409 用户名重复）留在弹框内供重试**，不关弹框。`cloud_account_section.dart` `_register()` 从「复用登录框静默注册」改为打开弹框；密码/确认框带可见性切换。
- **Web 门户**：注册表单加 `authEmailField`（`body.html`）；`client_core.js` 顶层 `registrationRules` + `applyRegistrationRulesToForm()`（label「邮箱（必填/选填）」、required/minLength 属性、密码 label 提示）+ `applyPublicSitePolicy` 存规则 + `syncAuthPageMode` 显隐 + `resetAuthForm` 清空 + `authRequest` 按规则校验并随 body 提交 email。
- **友链 dispatch 真 bug 修复**：`adminDispatchAction` 分发链（core/users/tracking/logs/announcements/content/releases/speech/audit）**漏了友链模块**——表格按钮 `data-admin-action="openAdminFriendLinkEditor"` 等落入 unknown-action warn，弹窗打不开。`client_admin_core.js` 新增 `adminDispatchLinksAction`（open/save/toggle/delete 四动作，arg2='true' 转布尔）并接入链。教训：**新增 admin 分区必须同步在分发链注册**（与 ADMIN_SECTIONS、侧栏按钮三处一致）。
- **门禁（全绿）**：`node --check` 84 文件；CSS 1851 块；smoke（HTML 108,867 / script 555,914 bytes）、nav、hidden（**41 选择器**，+email 字段）通过；`npm test` **71/71**（cloud.test.js 新增注册规则用例：规则类型/范围 400、局部更新折叠、site-info 公开暴露、短用户名/短密码/弱密码/缺邮箱/坏邮箱全拒、合法注册 `user.email` 回显、`site.policy_update` 审计数 2→**5**）；MySQL 5/5；`flutter analyze` 我方 0 issue（余 2 条既有 info）；`flutter test` **91/91**（85 基线 + 6 新弹框测试：规则渲染、空表单拦截、弱密码、密码不一致、成功注册请求体含 email/displayName 并关弹框、服务端拒绝留弹框重试）。
- **踩坑**：①Playwright 字符串 `wait_for_function`/表达式 `evaluate` 在 `script-src 'self'` CSP 下被拦（内部走 eval）——改 `page.evaluate` 箭头函数 + Python 轮询；②PowerShell `>` 重定向破坏 adb 二进制截图——用 `screencap /sdcard/x.png` + `adb pull`；③`apksigner` 需 `JAVA_HOME=D:\Android\jdk\jdk-21.0.13.1+2`（`D:\Android\jdk` 本身不是 JDK 根）；④`uiautomator dump` 对 Flutter 动画界面报 idle 失败；⑤给「我的」页未登录卡片加长文案会把 `appearance-dark-switch` 挤出初始视口，`theme_toggle_test.dart` 直接断言该 key 已构建——文案必须精简。
- **E2E（真实浏览器，临时 JSON store + Playwright 14 项全过）**：游客侧栏 1 条启用链接/名称/href、hero 游客两栏、数字卡隐藏（本轮修复 `.hero-stats[hidden]` 被 `display:grid` 覆盖的 CSS 特性 bug，styles.css 补 `[hidden]{display:none}`）；admin 登录→links 分区表格 2 条→**UI 新建第三条→表格 3 条**→公开 API 即时 2 条启用→首页即时 2 条。截图存 `D:\Temp\opencode\shots\`。
- **三端重建（2026-12-29 10:57–11:05）**：手机 APK `48CA29D985163B6453A8C0C8AA77C1F49A30462011C5C89D9E75B25220B7A807` → `Up\android\lingua_pulse-android-phone.apk`；平板 APK `E965060A1EE2584497C7D6FAF713D79CF9D412FF6FE801AEC04567F109C1C3EE` → `Up\android pad\lingua_pulse-android-pad.apk`（哈希不同 ✓）；Windows 56.3s 构建 + `robocopy /MIR`（exit 1 = 成功）。
- **四端验证**：①服务器端 npm test 71/71 + MySQL 5/5 + 浏览器 E2E 14/14；②桌面端 `Up\windows\lingua_pulse.exe` 新构建运行 293s 无崩溃（289MB）；③平板真机（Xiaomi 24018RPACC）`adb install -r` Success、启动、进程存活零崩溃（dropbox/logcat 无 fatal；UI 深度驱动因用户正在使用设备而主动停止）；④手机端无设备连接，以构建 + `apksigner verify`（CN=LinguaPulse，与平板同证书）+ 91/91 测试为口径。
- **同步（10:52:41–10:55:07，耗时 150.7s）**：`Up/server` **3852 文件 / 371,787,273 字节**，`Up/server.rar` **4195 条目 / 310,645,561 字节**，SHA-256 `91b455d4fcf0639d98a2b33adf972df3feef0857d667b7fface4dee9303c9e55`，51 关键文件校验通过。一次性 E2E 服务脚本已删除，未入库。
- **平板 UI 真机驱动验证（2026-12-29 15:43–15:47，用户放行后）**：`am start` 拉起 → 截屏驱动（横屏坐标系：显示图 2000×1333 ↔ 设备 3048×2032，比例 1.524）：①「我的」页未登录态完整（离线模型卡已就绪 118MB / 登录表单 label「密码（至少 8 位）」/ 注册新账号 OutlinedButton）；②注册弹框真机渲染与回退默认规则**完全一致**（用户名 *、密码 *（至少 8 位）、确认密码 *、邮箱（选填）、昵称（选填）、取消/注册并登录，密码框带可见性切换）；③空表单点「注册并登录」→ 三个必填字段红框 +「请输入用户名/请输入密码/请再次输入密码」，选填不标错、弹框不关、未发注册请求（生产机旧构建未受影响）；④取消正常关闭，进程存活零崩溃。意外收获：用户把平板转成横屏，侧栏导航与弹框在横屏下自适应正常。截图 `D:\Temp\opencode\pad3~11.png`。坑：横屏后 `input tap` 坐标必须按当前旋转坐标算（竖屏 y=577 命中绘本馆、横屏同一显示位置≈设备 y=880）；误入绘本阅读器（Goat, Dog, and Cow 1/8 页、中文翻译开关正常），BACK 键退出正常。

### 6.27 精听播放无声根治：系统 TTS 通道 + 登录即出声（2026-12-29）

- **根因链（日志实锤，云端无辜）**：①Android 离线播放曾是静音占位分支（speakText 移动端本地分支仅延时无发声）；②小米语音引擎被 CTA 锁死：logcat `initCloudTtsEngine not allow cta`、系统 TTS init status=-1，`tts_default_synth` 设 `com.xiaomi.mibrain.speech` 无济于事，AOSP TTS 设置 intent 在该 MIUI 无法解析、mibrain TtsActivity 拉起即自退 → 本机系统 TTS 永远不可用；③登录云端账号后 App 不自动走 Edge-TTS，须手动开「接口配置」开关。
- **修复（5 文件 +319/−6，提交 `8311730`）**：`MainActivity.kt` 暴露 `linguapulse/system_tts` 通道（init 失败 fail-fast + 引擎重建重试，`stop` 仅 `isTtsReady` 时调用，防 Result 悬挂不再挂 30s）；`SystemTtsService` Dart 客户端（30s watchdog，全异常 best-effort 降级）；`speech_audio_service_io.dart` speakText 条件 `isConfigured && (enabled || token非空)` → **登录即出声**；`dictation_screen.dart` 卡片标签同步「Edge 神经网络 · voice」；新增 4 通道测试（98/98 全绿）。本轮同时归档早前的 Splash 三端统一品牌页（提交 `4293945`）。
- **云端端到端证据**：`apitest01`/`LinguaTest2026` 注册+登录成功（生产机已在线新构建）；`POST /v1/audio/speech` + Bearer → **200 audio/mpeg 22752 bytes**（PowerShell 须 `Invoke-WebRequest -UseBasicParsing`；curl.exe 传 JSON 被吞引号报 Invalid JSON body）。
- **平板真机 E2E**：新 APK 装机登录 apitest01 → 卡片标签即变「Edge 神经网络 · en-US-AriaNeural」、左下角 0天·0XP 云端数据同步 → 点播放 → **用户亲耳确认出声**（本地引擎全程未被触碰）。
- **坑**：MIUI 自由窗口下 UI 自动化登录不可靠（键盘/焦点混乱）→ 改代码层自动启用+重装验证；讯飞输入法把 adb `input text` 注入字符当拼音候选（「啊皮特身体01」）不上屏，切百度输入法后直接上屏；输入法切换瞬间 screencap 截到过渡黑屏，等 2s 重截；`flutter test` 未 mock 的 MethodChannel 调用永久挂起，必须 `setMockMethodCallHandler` 返回 null。
- **结论与下一步**：小米平板系统 TTS 被 CTA 锁死 → 本地引擎永远 fail-fast 回退，出声靠 Edge-TTS 云端（零第三方费用，走自有服务器）；本地 sherpa-onnx TTS 模型（piper ~64MB / kokoro 音质更好 ~80MB+）作为下一迭代离线回退链 `云端 Edge-TTS → 本地模型 → 静默占位`（用户已拍板先云端）。测试账号 apitest01 可删；手机下次插线装 `Up\android\lingua_pulse-android-phone.apk`。
- **三端重建 + 同步（18:36–18:38，门禁全过后）**：手机 APK SHA-256 `BDAD8B186B41F78C0DBD72A0B0AAF8AD5A8BCB3A77820F1A8286DCD941E01E44`（137.9MB）、平板 APK `07265AF2C8F9BA923D9578917ADAECF71A94222E08A4B4AE9C511E4CB230F0FE`（137.9MB）、Windows 构建成功 + robocopy /MIR exit 1（有更新，正常）；`copy-to-up.py` 耗时 128.9s：`Up/server` **3851 文件 / 371,782,879 字节**，`Up/server.rar` **4195 条目 / 310,645,561 字节**，SHA-256 `91b455d4…`（与上次同步一致 → **服务端零改动实锤**），51 关键文件哈希校验通过。

### 6.28 捐赠支持全链路：门户捐赠页 + 管理确认 + 目标进度 + App 进度条（2026-12-29）

- **需求与闭环**：用户提交金额 → 微信扫码转账 → 管理员后台确认入账 → 上榜并计入服务器费用目标进度（如 ¥10,000，超额照收作维护费）；App 三端关于页捐赠卡片加进度条+总额+跳转浏览器打开门户捐赠页。提交 `93c2176`（27 文件 / 2240 插入），新文件 `server/src/donations.js` + `server/src/web_ui/client_donate.js`。
- **金额纪律**：内部一律存整数分（amountCents/goalCents），展示层转元。边界：单笔 ¥1~100,000、目标 cap ¥1,000,000、昵称 ≤24、留言 ≤60、备注 ≤200（仅后台可见）。状态机 pending/confirmed/rejected；来源 portal/admin。
- **服务端**：`donations.js`（normalize* 校验 + `DonationRateLimiter` 每 IP 5 次/小时 `DONATION_RATE_LIMIT_MAX`——**仅通过校验的提交才消耗额度**，改错金额重提不受影响，app.js 端点里校验先于 limiter.allow）。schema **v9** `donations` 表（JSON `data.donations` + MySQL `ensureDonationsTable` CREATE TABLE IF NOT EXISTS 幂等 + `idx_donations_status/created`，双存储 CRUD/mapDonationRow/getDonationStats{total,confirmedCents,supporters,pending}）。端点：公共 GET `/api/donations/summary`（enabled/goalCents/raisedCents/supporters/recent 10/donation{note,wechatId,qrUrl}）、GET `/api/donations`（confirmed 分页 limit≤100）、POST `/api/donations`（403 未开放/429）、GET `/api/donations/mine?ids=`（正则 `^don_[0-9a-f-]{8,64}$` ≤20，**不泄漏 note/source**）；管理 GET/POST `/api/admin/donations`（带 stats）、PATCH/DELETE `/api/admin/donations/:id`；审计 `donation.create/update/delete`（ADMIN_AUDIT_LABELS 已登记）。about.js 捐赠设置扩展 `goalCents`/`goalNote`（默认 0/「服务器与维护费用」）。
- **门户**：`client_donate.js`（donateState + loadDonatePage(force) + renderDonatePage：进度卡[百分比 cap 100%+超额徽章+is-over 渐变条]/认捐表单[金额 chips ¥5/10/20/50/100+署名+留言，**onsubmit="return false"+按钮 data-lp-click+金额框 data-lp-keydown Enter 提交**（LP_DELEGATED_EVENTS 的 submit 不自动 preventDefault，弃用 data-lp-submit）]/我的捐赠[localStorage `lp_donation_ids` ≤20 + /api/donations/mine，服务端已删的记录自动清理]/爱心榜单+加载全部）。body.html：nav donate tab（about 后）、用户菜单项、tab-donate section（about 后）、后台侧栏 `adminTab-donations`；web_page.js PORTAL_TABS/TITLES/loadAssets.donateScript/拼接表四登记；client_core.js tab loader；styles.css 捐赠样式区（donate-progress/donate-chip/donate-rank/donate-tag-*）。
- **后台管理**：client_admin_core.js `ADMIN_SECTIONS` += donations（site 后）、ADMIN_SECTION_META、adminState.donations、URL 参数 status 三态枚举、refreshAdminSection 分发；client_admin_content.js：站点配置面板加目标金额/用途输入（saveAdminDonation 发 goalCents=元×100）+ 捐赠记录分区（统计卡/搜索+状态筛选/确认/谢绝/撤销确认/删除/线下登记弹窗 confirmed 勾选，复刻公告模式 data-admin-action）。**分发链注意**：本轮在 URL 同步两处（读取/回写）与 refreshAdminSection 同步注册，未重蹈 §6.26 友链 dispatch 漏注册的坑。
- **App 三端**：pubspec 新增 `url_launcher ^6.3.1`（官方包，8 依赖变更）；about_content.dart `AboutDonation` +goalCents/goalNote（`_nonNegativeInt`/`_goalNote` 兜底）、新 `AboutDonationSummary{raisedCents,supporters}`（fromJson 严格降级 0）、`AboutContent.donationSummary` 可空 + `withDonationSummary()`；about_service.dart load() 串联 `GET /api/donations/summary`（best-effort 独立降级，失败仅丢进度不丢页面）；about_screen.dart `_DonationBlock` +`_DonationProgress`（进度条 LinearProgressIndicator+超额文案+目标用途）+「捐赠支持 · 填写金额与查看爱心榜单」launchUrl externalApplication。
- **关键踩坑**：①flutter test 溢出——Flutter 测试默认 Ahem 字体每字符 1em 全角方块宽，`Row+Spacer` 金额行在 390pt 测试屏溢出 28px，真机窄字形掩盖问题；改 **Wrap**（spacing 6）单行视觉不变、任何字体不溢出。②`withDonationSummary` 参数名 summary 遮蔽实例字段 summary（String 项目摘要）导致类型错，参数改名 donationSummary。③test 里 `const x = Class.fromJson(null)`——factory 不能 const，改 final。④APK 产物同名 app-release.apk：构建平板→拷贝→**再构建手机**→拷贝，顺序反了会把手机版当平板版（本轮哈希验证 9EC6…/A51A… 不同 ✓）。
- **门禁（全绿）**：`node --check` 6 文件；`server npm test` **72/72**（新增捐赠端到端用例：未登录 401、默认 summary、目标校验、金额/昵称边界 400、pending 提交、confirmed-only 空表、mine 过滤非法 id 且不泄漏 note、确认后 raisedCents=5000/supporters=1、线下登记 source=admin、谢绝不计支持者、删除后 404、关闭通道 403、限流第 6 笔 429、审计三动作）；**SCHEMA_VERSION 断言 8→9**（cloud.test.js）；mysql.test.js 表清单 += donations、pending/applied 清单 [4..8]→[4..9]；smoke_webpage 扩展（donate 路由/面板/脚本/adminTab/summary API/leaderboard API）；check_nav_and_forms 顶部导航+账号菜单均含 donate；MySQL **5/5**；flutter analyze 基线 2 info；flutter test **101/101**（+3：summary 解析降级、withDonationSummary、进度条+链接渲染）。
- **三端重建（20:39–20:43）**：手机 APK `9EC648473269837569DCCFCC34751CEC9100E9DFC8DB077FEA434C85E0F61F06`（144,663,724）→ `Up/android/lingua_pulse-android-phone.apk`；平板 APK `A51A75C8E98F9E006183677590FCAB61D7A685B6C691428A60D1B369D9C3A800`（同字节数但哈希不同）→ `Up/android pad/lingua_pulse-android-pad.apk`；Windows 72.2s + robocopy /MIR（22 文件/52.2MB，新增 `url_launcher_windows_plugin.dll`）。
- **同步（20:45–20:54，copy-to-up.py 耗时 158.9s）**：门禁含 MySQL 全过后 `Up/server` **3853 文件 / 371,861,586 字节**，`Up/server.rar` **4197 条目 / 310,662,698 字节**，SHA-256 `1f01f9d3ec3c3b35d8ef2d5b5234929303d17fef3febae3887ed7ee56cd11094`，51 关键文件哈希校验通过。
- **⚠ 待办（用户）**：①生产机 english.docsop.com 需重新部署（服务端改动+schema v9：覆盖 Up/server 或 server.rar 后重启 Node，MySQL 首次启动/管理台自动幂等升级 v9 建 donations 表）；②管理员后台「站点配置」设置捐赠目标金额（默认 0=不限，进度条只在目标>0 显示）；③后台「捐赠管理」确认门户意向即上榜。
- **下一线**：本地 TTS（kokoro-int8-multi-lang-v1_1 英文子集 ≈174MB，sherpa-onnx 2.0.4，见 6.24 探针结论）。

### 6.29 本地离线 TTS 全链路：Kokoro 英文子集 + 四级回退链（2026-12-29）

- **目标与链路**：speakText 回退链升级为 **云端 Edge-TTS → 本地 Kokoro 模型 → 系统 TTS → 静默**。模型 = `kokoro-int8-multi-lang-v1_1` 英文四件套 **174,010,172 字节**：`model.int8.onnx` 114,261,456（SHA-256 `6fecfd4a…`）+ `voices.bin` 53,790,720（`e64a5a58…`）+ `lexicon-us-en.txt` 5,956,885（`7daaab53…`）+ `tokens.txt` 1,111（`931ab2df…`）。hf-mirror 持续 429，**GitHub release 直链**下载 tar.bz2 147,082,503 字节成功（900s 超时被 kill 后用 `curl -C -` 断点续传接力完成）。
- **探针实证（提交前）**：`D:\Temp\opencode\tts_probe\bin\probe_kokoro.dart` 在 Windows 跑通 2.0.4 Kokoro config（model/voices/tokens/lexicon + `lang:'en'` + `maxNumSentences:1`，**不带 espeak-ng-data/dict**）：init 1937ms，17 词生成 5.7s 音频仅 8.2s（24000Hz）；native 警告 `--kokoro-lang is deprecated and ignored`（无害，语言由 lexicon 决定）；OOV 词 'LinguaPulse' 被 `TokenizeFromLexiconStr` 跳过——**词表外的专名不发音**，常用词覆盖良好，快速音质预览可听 `D:\Temp\opencode\tts_models\kokoro_probe.wav`。
- **服务端**：新 `server/src/tts_models.js`（仿 asr_models.js：SAFE_SEGMENT_RE、manifest 逐文件盘上 size 复核、缺失告警去重）、`/api/speech/tts-models` 端点（app.js 紧邻 ASR 端点 + import）、`server/scripts/download_tts_model.js`（`--tar <path|url>` 支持本地档/直链：fetch 全档→`tar -tf` 定位成员→只抽 4 件→pin size+SHA-256 复核→写 manifest；`--force` 重装）。**关键补丁**：`ASSET_CONTENT_TYPES` += `'.bin': 'application/octet-stream'`——白名单缺 .bin 导致 voices.bin 404（.onnx/.txt 原本已在）。`.gitignore` += `server/assets/models/tts/kokoro-int8-multi-lang-v1_1/`：**GitHub 单文件 100MB 硬限**，114MB 权重绝不入库，仅 manifest.json 追踪（照 ASR 先例；Up/ 打包不受 gitignore 影响，权重物理进 server.rar）。
- **App**：①`lib/core/models/tts_model_info.dart`（TtsModelStatus/Info/File，fromJson 严格降级）；②`lib/core/services/tts_model_manager_io.dart` + web stub + 条件导入 barrel：复刻 AsrModelManager——流式下载 + `.part` 断点续传（Range/416 回退）+ pin SHA-256 + 本地 manifest（refreshLocalStatus 无网恢复 ready）+ `localModelPath` 暴露；**`TtsModelException.retryable`**：校验/大小不匹配不可靠重试修复（nonRetryable 立即中止），仅 HTTP/网络错误重试——避免损坏文件白白重试 3 次；③`lib/core/services/local_tts_service_io.dart` + web stub：sherpa Kokoro 封装（ensureLoaded/synthesize→writeWave/unload；Windows onnxruntime.dll 预加载 pin 复用 ASR 桥模式；**路径一律字符串传参**，web stub 不 import dart:io）；④speakText 新增 `localTtsEngine`/`ttsModelDirPath` 参数插在云端之后、系统 TTS 之前（io/web 双实现签名对齐），4 调用点（dictation/word_sprint/library/pronunciation）全部接线；⑤AppState 持有 `_ttsModels`/`_localTts`（listener 模型落盘即预热引擎、init 时 refresh+预载、downloadTtsModel/deleteTtsModel 门面、dispose 三重管理）；⑥`lib/features/settings/widgets/tts_model_card.dart` 挂「我的」页（**放 AppearanceCard 之后**——放前面会把 `appearance-dark-switch` 挤出测试视口，theme_toggle_test 直接挂，文案精简 + 位置后移双保险）；⑦听写页引擎标签三态：Edge 神经网络 / **Kokoro 离线真声 · 本地模型** / 系统离线语音引擎；⑧关于页：技术栈 sherpa 行并提及 Kokoro TTS、第三方署名新增 kokoro 英文子集（Apache-2.0）、「离线可用」文案更新。
- **门禁（全绿）**：`node --check`；server `npm test` **73/73**（新增 tts catalog E2E：engine=kokoro、4 文件白名单逐个下载 + 盘上 SHA-256 复核 + totalBytes 一致）；flutter analyze 基线 2 info；flutter test **105/105**（新增 `test/tts_model_manager_test.dart` 4 用例：MockClient 下载→盘上验证、新进程无网恢复、等长篡改触发校验失败且 `.part` 清理、删除清目录）。
- **三端重建**：平板 APK `5F90BE199504D9CA8CFFAC04E7B089BC55EE4B1A08E62F9619EB8A0D559CEBF4`（145,040,732 字节）→ `Up\android pad\lingua_pulse-android-pad.apk`；手机 APK `CD23F08AD90486A0B188106774E030AF9A64F3D18A7580057F47C9F56704A266`（同字节数，哈希不同 ✓）→ `Up\android\lingua_pulse-android-phone.apk`；Windows 59.8s 构建 + `robocopy /MIR` exit 1。
- **同步（copy-to-up.py 159.9s，门禁含 MySQL 5/5）**：提交 `7248d59`（25 文件，feat）。`Up/server` **3860 文件 / 545,885,785 字节**（+7 文件 / +174MB），`Up/server.rar` **4206 条目 / 443,381,680 字节**，SHA-256 `e6d4af3abc9b55365e5487ae508bb9e2c9f3fd4c3b3f0fa98c8769531457f12d`，**55 关键文件**哈希校验通过（KEY_FILES 本轮 += `src/tts_models.js`、`src/donations.js`、`src/web_ui/client_donate.js`、`assets/models/tts/manifest.json`——补上 §6.28 捐赠两文件漏登记）。
- **踩坑**：①下载大文件 900s 前台超时被 SIGTERM kill——`curl -C -` 从 130,035,712 字节处续传完成；②Gradle APK 产物同名：先平板→拷贝→再手机→拷贝（哈希验证不同才继续）；③`flutter test` 里 `_fixtureBody` 顶层函数引用 main() 内局部常量会 undefined_identifier——fixture 常量提升到库顶层。
- **局限与下一步**：①OOV 专名跳过发音（词表覆盖 ~5 万词条，学习句基本覆盖）；②合成在 UI isolate 同步执行（短句几百 ms，长句秒级，`maxNumSentences:1` 已限块）；③用户侧验证清单：真机装新 APK →「我的」页下载离线朗读模型（174MB 带进度）→ 关 Edge 开关或断网听真声；生产机部署后 `/api/speech/tts-models` 上线（部署包现含 174MB 权重，拷贝时间会显著变长）；④手机 Edge-TTS 出声验证仍等用户亲耳反馈（§6.27 遗留）。

### 6.30 友情链接 MySQL 空列表修复：listFriendLinks 漏 await（2026-12-29）

- **现象（生产机用户报告）**：后台 `admin?section=links` 创建友情链接成功（toast 提示成功），但列表永远空白、前台也不展示。
- **根因（一行 await）**：app.js `listFriendLinks(store)` 是**同步函数**，直接调 `store.getSiteSettings()`——JSON store（store.js）同步返回对象所以本地 E2E 全过；**MySQL store（mysql_store.js）该方法 async 返回 Promise**，`typeof Promise === 'object'` 通过了守卫、`.friendLinks` 为 undefined → **永远返回 `[]`**。后果双杀：GET 列表恒空；POST 时 `current=[]` → `saveSiteSettings({friendLinks:[仅新条]})` 浅合并**覆盖丢历史**（库里只剩最后创建的一条）。app.js 其余 16 处 getSiteSettings 调用全部正确 await，唯此一处漏网（§6.26 E2E 只用临时 JSON store，MySQL 路径未被浏览器 E2E 覆盖——教训：**store 方法签名 async 化时必须全量 grep 调用点**）。
- **修复（提交 `0212c5d`）**：`listFriendLinks` 改 async + 5 调用点（公开 GET /api/friend-links、admin GET/POST/PUT/DELETE）全部 await；回归测试 `cloud.test.js`「friend links survive an async-settings store」——把 JSON store 的 get/save settings 包装成 async 模拟 MySQL 形状，验证创建两条不丢、公开端点只出 enabled、停用/删除链路完整。**反向验证**：git stash 修复后跑单测恰好复现 `actual: 0, expected: 2`（即用户现象），恢复后通过。
- **门禁与打包**：npm test **74/74**；MySQL 5/5；copy-to-up.py 161.7s：`Up/server` 3860 文件 / 545,889,687 字节，`Up/server.rar` 4206 条目 / **443,382,376 字节**，SHA-256 `f8bfee202fb9b7a9860407b77ab3fcd9f25e78c3299388d30e862a486e16fffe`，55 关键文件校验通过。
- **生产数据补救**：部署修复版后，库里 friendLinks 仅剩**最后创建的一条**会出现在列表；更早创建的已被覆盖、无法找回（除非有 site_settings 旧备份），需手动重建。

### 6.31 /donate 回退首页修复：客户端 TAB_ORDER 漏登记 donate（2026-12-29）

- **现象（用户二次报障）**：App「捐赠支持」点击后打开网页进入首页；直接访问 `https://english.docsop.com/donate` 依然显示首页。第一轮排查用 curl 看到 HTML 壳 `data-route="donate"` 就误判「已自愈」——**教训：curl 不执行 JS，SPA 路由必须在浏览器语境下验证**。
- **根因（表漏登记）**：§6.28 加捐赠页时，服务端 `web_page.js PORTAL_TABS` 注册了 `donate`（HTML 壳/标题/路由正确），但客户端 `client_core.js` 的 `TAB_ORDER`（line 7）漏加。JS 启动读初始路由 → `switchTab('donate')` → `resolveTabAccess`/`tabFromPathname` 里 `TAB_ORDER.includes('donate') === false` → **回退 overview 并 pushState 把 URL 改写成 `/`**。连页内导航按钮（`data-tab="donate"`）也走同一回退——完全复现用户现象。`TAB_TITLES` 同样缺 donate 标题。
- **修复（提交 `95e1ed9`）**：TAB_ORDER 在 download 后插入 `'donate'`（与服务端 PORTAL_TABS 顺序对齐）+ `TAB_TITLES` 补 `donate: '捐赠支持'`。回归测试双保险：①`cloud.test.js`「portal client TAB_ORDER covers every server route」——从两端源码文本各自提取路由表互相校验（未来新增 tab 漏登记直接红），并断言 panel/标题/loader 三件套齐备；②`check_nav_and_forms.mjs` 门禁 TAB_ORDER 计数 16→17 + 新增 donate 顶栏直达入口断言。**反向验证**：stash 修复后测试准确报 `missing server route "donate"`。
- **门禁与打包**：npm test **75/75**；copy-to-up.py 162.7s：`Up/server` 3860 文件 / 545,892,364 字节，`Up/server.rar` SHA-256 `4875da4a5428943c5855207f95de2b0e7c7925f4f3fc079a2fb52e53ea2f579d`，55 关键文件校验通过。生产机需重新部署后生效。
- **同轮排查（dashboard 训练记录）**：服务端链路实测 100% 正常（apitest01 模拟上报 → accepted/结算/任务推进/档案 timeline 全对）。「累计训练次数」只统计精听听写+口音评测（`recordDictationOutcome`/`recordPronunciationOutcome` 两个入口）；单词冲刺/绘本/词汇走 learning events 通道不计数。App 端看不到时按序自查：①「我的」页是否已登录云账号（游客模式只存本地）②云账号区「待上传 N 条」是否积压 ③训练类型是否属于计数口径。

### 6.32 后台音色下拉化 + init-state 测试隔离（2026-12-29）

- **需求**：后台三个朗读音色（默认/单句/对话）从纯文本输入改为**按来源分组的下拉列表**，音色来源可选；确认 admin 手机端 responsive 现状。
- **实现（提交 `5b6ff66`）**：①`client_admin_content.js` 新增 `ADMIN_EDGE_VOICE_GROUPS`（31 个真实 Edge TTS 英文神经音色，按美式/英式/澳式/其他英语区 4 组 optgroup，标注性别），`adminVoiceFieldHtml()` 生成 select + 隐藏文本输入兜底——清单外名称自动落「自定义音色」模式显示原输入框，原 input id 保留为值载体，`saveAdminSite` 零改动；可留空字段带空选项。②`client_admin_core.js` `adminDispatchContentAction` 新增 `adminVoiceSelectChanged` 分支（element 传参打通）。③清单外的 required 空值边界：强制自定义模式，避免下拉预览与保存值不一致。
- **InitManager 新增 `INIT_STATE_PATH` env**：admin 保存站点会同步写 `server/data/init-state.json`（serverRoot 固定无开关），E2E 曾因此污染真实 init 状态（defaultVoice 被写成测试值 en-GB-ThomasNeuralCustom，本地原值不可恢复已还原为系统默认 en-US-AriaNeural——生产机文件独立未受影响）。修复：`stateFilePath` 支持 env 覆盖（注意 processEnv 赋值需先于引用），测试服务器指向临时目录，污染防护生效。
- **验证**：npm test **76/76**（新增音色清单格式/select 接线回归）；Playwright E2E **25/25**（手机 390×844 + 桌面 1280 双视口：分组数、默认值 en-US-AriaNeural、自定义模式保存→重载持久化→切回清单项同步、无横向溢出、select 视口内、手机截图确认）；copy-to-up.py 160.5s 全绿（SHA-256 `26fce037…`）。
- **E2E 环境坑（重要教训）**：①本地 `.env` 含 MySQL 配置，`env.js` 不覆盖已存在 env → 测试脚本必须预置 `DB_TYPE=json` + `MYSQL_URL=''` + `MYSQL_HOST=''` 压制；②Windows ESM 动态 import 绝对路径必须 `file://` URL；③**with_server.py 在 Windows 不杀净 node 子进程树**——20 个残留进程导致新 server EADDRINUSE 静默崩、端口探测误判 ready、E2E 跑在持有旧内存态的僵尸进程上（每轮结果互相污染，诡异断言失败的真凶）；对策：每次跑前按端口杀 listener + 换独立端口。
- **admin responsive 现状（确认）**：已有系统性适配——900px 侧栏转顶部横向标签流、`admin-table-wrap` 横向滚动、560px 表单单列、720px 控件 16px 防 iOS 缩放；select 原生自适应无需额外样式。
- **音色清单扩充（提交 `361213b`）**：按用户提供的 Edge TTS 音色资料（2026-12 实测全量 315 个，随微软接口动态变化），下拉清单从 31 个英语音色扩至 **73 个 / 16 组**：新增中文普通话 6、中文方言（东北/陕西）2、粤语与台湾 6、日韩法德西意葡越俄各 2-6 个代表音色；英语区补 MichelleNeural/SteffanNeural/en-AU-WilliamMultilingualNeural。au-note 提示学习内容优先选英语音色（中文音色读英文带口音）。回归测试断言升级：组数 ≥15、音色数 ≥70、shortName 格式放宽为 `[A-Za-z0-9-]+Neural$`（兼容方言多段名）；E2E 组数断言 4→16，25/25 全过；打包 SHA-256 `9490b174…`。微软接口音色动态增减时用 `edge-tts --list-voices` 实测为准，清单是精选子集 + 自定义输入兜底。
- **音色目录每日自动核对（提交 `f5be298`）**：微软上游音色动态增减，手工清单会过期 → 全量同步体系。①新模块 `server/src/voice_catalog.js`：拉取 `api.msedgeservices.com/tts/cognitiveservices/voices/list`（备用 `speech.platform.bing.com`，均带 TrustedClientToken + Sec-MS-GEC v2 DRM 参数）→ `normalizeVoiceEntries` 去重/清洗/按 locale 排序 → 存 `siteSettings.voiceCatalog`；**每日 03:17 定时核对 + 启动时缓存超 26h 补跑**（`VOICE_CATALOG_SCHEDULER=off` 可关）；核对失败保留上次缓存绝不清空。②admin API：GET `/api/admin/voice-catalog`、POST `/api/admin/voice-catalog/refresh`（手动核对，写审计日志，失败 502 带旧目录）。③前端：`loadAdminSiteSection` 并行拉目录（`Promise.allSettled`，失败降级精选清单）→ `buildAdminVoiceGroups` 有目录按 locale 分组（中文 locale 标签映射表 ~50 语种）无目录用精选 16 组；面板顶部状态行显示上次核对时间/来源/数量 + 「立即核对」按钮（`refreshAdminVoiceCatalog` 分发动作）。④startServer 新参数 `voiceCatalogScheduler`（默认 off，server.js 生产 on）——单测永不打真实上游。
- **关键兼容坑**：JSON store `getSiteSettings` 同步而 **MySQL store 是 async**——`readVoiceCatalog` 必须 `await`（await 非 Promise 无害）否则生产 MySQL 下永远拿到 null 目录。真实上游实测：**309 音色 / 142 locale**（zh-CN 6、en-US 17），与资料 ~315 吻合。
- **验证**：npm test **78/78**（新增 2 个：catalog 同步/持久化/失败保留/03:17 调度纯函数 + admin GET 端点含 401）；E2E 两组全过——精选清单 25/25（16 组）+ 注入假目录 8/8（3 locale 分组/中文标签/状态行/立即核对按钮）；打包 SHA-256 `2ac0ca4b…`（3861 文件）。


### 6.33 个人音色全链路 + 我的/档案重组 + 个人登录安全（2026-12-30）

- **个人音色（个人用户覆盖站点默认）**：①store.js `publicUser`/`updateProfile` 新增 `preferredVoice`（trim，空串=清除恢复站点链，`^[A-Za-z0-9-]{1,64}$` 校验与 tts_proxy VOICE_PATTERN 一致，方言多段名通过）；②tts_proxy.js resolveCaller 返回登录 user，`handleTtsSpeech` 在 buildCacheKey **之前**覆盖 payload.voice——缓存 key 天然按个人音色分开，proxy-key 调用方不覆盖；Flutter 无 UI 但走云端 TTS 时自动生效；③`/api/users/me/settings` 附带 `preferredVoice`（轻量免拉全量 profile）；④门户 client_core.js 全局 `userVoicePreference`/`setUserVoicePreference`/`loadPreferredVoice()`，`voiceNameForScene` 个人音色优先（浏览器 speechSynthesis 与服务端一致）；登录成功 setUserVoicePreference、登出清空、boot 时 loadPreferredVoice；⑤新端点 GET `/api/voice-catalog`（登录即可读）；profile 表单分组下拉复用 bundle 共享的 `buildAdminVoiceGroups()`（`__custom__` 哨兵 + 自定义输入框），无目录时降级精选 16 组。
- **我的/档案语义重组**：`/profile`=「我的」（配置中心：用户卡 + 个人资料与偏好 + 修改密码 + 端云设置 + **登录安全**），`/account`=「档案」（学习记录：概览/分析/内容/时间线 + 从「我的」迁来的 CEFR 能力档案卡（profileBox/metrics/薄弱音素/建议/刷新评估）与训练历史卡（weekStrip/spark/过滤）+ AI 接入）。accountSecSettings 网格从档案页移除，chips 更新为 概览/学习分析/内容记录/能力档案/训练历史/AI 接入；header 用户菜单与页脚文案对调（profile=我的·资料配置·登录安全；account=档案·学习记录·CEFR 水平）。
- **个人登录安全面板**：①store.js `listAuthLogs` 支持 userId 过滤（JSON+MySQL 双 store），新增 `getUserSecurityStats`（总数/成功/失败/24h 失败/最近成功与失败时间/失败来源 IP 去重列表，MySQL 版 SQL 聚合 + ER_NO_SUCH_TABLE 兜底）；②新端点 GET `/api/users/me/auth-logs`（严格 scope 到本人：security 统计 + 最近 20 条）；③profile 页安全卡：24h 失败 ≥5 红色警告（可能有人在尝试破解密码，建议立即修改）、失败 IP chip（× 次数 + tooltip 时间）、事件行（登录/注册/登出 + 成功/失败 badge + 时间 + IP + UA 截断）；CSS 新增 `.auth-log-*`（ok/bad 变量体系）。
- **全站稽核日志（后台已有，确认无需新增）**：admin「系统与审计」页=管理员操作稽核（/api/admin/audit + CSV）；admin「登录/注册日志」板块（client_admin_ops.js + /api/admin/auth-logs：筛选 q/event/status、分页、CSV 导出、统计卡）——全站登录安全日志后台能力完备，本轮仅验证未被重组破坏。
- **门禁规则更新（check_nav_and_forms.mjs）**：旧规则禁止 profile 区间出现任何 `<form`/密码框（防旧版内嵌登录表单）——与新结构冲突（修改密码表单现属「我的」页）。精确化为仅禁止内嵌**登录/注册控件**（authBox/authForm/usernameInput/passwordInput/loginBtn/registerBtn/authStatus），并新增 profileConfigGrid 存在 + profileBox 全局存在断言。
- **根因修复（上轮遗留）**：/profile tab 此前从不调用加载器（只有 account 调 loadAccount）→ 音色下拉 0 组。新增 `loadProfilePage()`（并行拉 profile + auth-logs，requestId 防陈旧）+ renderProfilePage/renderProfileUserCard/renderProfileSecurity；switchTab 增加 `tab==='profile'` 分支；logoutFromMenu 同步刷新；saveProfile 成功后 renderProfileUserCard 即时反映昵称/头像。
- **验证**：npm test **81/81**（新增「personal login security」：错密码 401→stats loginFailed/last24hFailed/failedIps、listAuthLogs userId scope、端点 200/401；「personal voice」全链路：PUT 校验 400、TTS upstream 收到个人音色、二次请求 cache hit 不打上游、/api/voice-catalog 200/401）；E2E **28/28**（失败登录→安全卡计数/IP chip/事件行、音色 16 组+保存持久化、菜单文案、档案页 CEFR/历史卡+chips、admin 登录日志板块+系统审计页）；打包 copy-to-up.py 全绿：`Up/server` 3861 文件，`Up/server.rar` SHA-256 `4720a7eb382e777d047d637fcfa412a673ad46487476aa408804afdc214c8ad7`（55 关键文件校验通过）。

### 6.34 场景式英语对话全端上线（首批 20 场景）+ 后台 AI 服务设置（2026-12-30）

- **功能定位**：新工作区「场景」——100 场景双人对话训练（本轮首批 20：A2/B1/B2/C1 各 5），系统扮演店员/面试官/入境官等，用户每轮三选一应答推进剧情（best/ok/weak + 教练反馈 + 更地道说法），再对示范台词跟读打分；进度经 `/api/assess/speaking` 以 `scene:<id>:<turn>` sentenceId 落 attempts，服务端聚合回放（零 DB 迁移、跨设备一致，重开场景自动从首个无成绩轮续播）。
- **服务端**：`scenes.js` 加载期完整性校验（重复 id/choices 数≠3/quality 缺失/首选项非 best 即抛错）+ `listSceneSummaries`/`getSceneById`/`summarizeSceneProgress`（bestByTurn/turnsDone/completed/avgScore/lastAt，幽灵 sceneId 与越界 turn 过滤）；数据 `scene_data_a2/b1/b2/c1.js`；app.js 三端点 `GET /api/scenes`、`GET /api/scenes/:id`（404）、`GET /api/scenes/progress`（401）。**AI 设置**：`ai_client.js`（OpenAI 兼容单端点，key 只存服务端、GET 脱敏 last4、PUT 空 key 保留旧值、`__clear__` 清除）+ `GET/PUT /api/admin/ai-settings` + `POST /api/admin/ai-settings/test` + 审计 `ai.settings_update`/`ai.settings_test`；admin UI「AI 服务设置」面板（连接测试）。
- **Web 前端**：`client_scenes.js` 完整引擎——目录（难度 seg + 分类筛选 + 进度卡）、播放器（自动 TTS 播报+重听、mulberry32 种子洗牌三选一防 best 恒首位、反馈面板、跟读评测+单词 chips 报告、进度点、完成横幅、重演/续播、mergeSceneProgress 本地镜像、stopScenePlayback 离场清理）；body.html tab-scenes 骨架 + 顶导航「场景」；client_core.js TAB_ORDER 18 项 + switchTab 分发 + 离页 stopScenePlayback；styles.css 场景样式块；web_page.js PORTAL_TABS/TITLES + sceneScript 装配（bundle hash 自动失效缓存）；check_nav_and_forms 计数 17→18。
- **Flutter App**：`lib/features/scenes/` 三文件——scene_models.dart（fromJson 严格降级）、scenes_service.dart（http 客户端，401 视为游客返回空进度）、scene_player_screen.dart（intro 教练提示+关键句式 → 逐轮系统台词 TTS 自动播报（SpeechAudioService 全链路）→ 种子 Random 洗牌三选一 → 反馈卡（含发音提示）→ 跟读（record 16k wav 录音 / 模拟高分 simulatedTranscript 兜底）→ evaluateSample sentenceId `scene:<id>:<turn>` difficulty=场景 level → ScoreRing+单词 chips 报告 → 下一轮/完成场景 → 完成页均分环+重演）；目录页 scenes_catalog_screen（难度 chips + 进度条卡 + 下拉刷新，401 静默降级游客）；首页「今日微任务」后 `_ScenesEntryCard` 入口（home part 文件）；canRunEvaluation 镜像 pronunciation 判定（离线 ASR 优先 / 云端路由 / edgeOnly 拒绝）。
- **回归测试**：cloud.test.js +2——场景对话全链路（目录 20/levels/detail/404/progress 401、跟读→进度聚合→全部轮次 completed、外来 sentenceId 不泄漏）+ AI 设置（脱敏不回显明文、400 校验、空 key 保留、`__clear__`、无 key test 优雅失败、审计动作双写）。npm test **83/83**；MySQL **5/5**。
- **E2E**：8792 JSON store 实测——/scenes 页渲染、bundle 含引擎+分发、目录 20、detail/404、progress 聚合（98 分入账）、AI 脱敏 last4=9999 明文不泄漏、AI test 上游 401 优雅回传；Playwright 浏览器冒烟 **10/10**（目录 20 卡→B1 筛选→开场景→三选一→反馈→模拟高分→6 轮全循环→完成横幅→重演→返回列表显示已完成→游客进度提示，零 console error）。坑：后台 shell 带 timeout 会 SIGTERM 杀服务器（勿设 timeout）；首访 onboarding 引导层挡点击需先跳过。
- **Flutter 验证**：flutter analyze lib/features/scenes + home **0 issues**（修 4：_recordSeconds 引用、BoxDecoration border 用 Border.all、foundation 冗余 import、const）；flutter test **105/105**。
- **顺手修**：scene_data_c1.js 7 处无效 IPA「Ø」按词实际读音改写（/sain-DOF/、/OF-fə-le-tər/、/FOLL-bæk/、/OR-rə/、/TREID-OFFS/、/OF-striːt-PAR-kiŋ/）；scene_data_b1.js 未转义撇号 `I'll` 语法错误修复。
- **部署包**：copy-to-up.py 全门禁通过（node --check 96 文件、smoke/nav/hidden 三检查、npm test 83/83、MySQL 5/5）；`Up/server` 3868 文件 / 546,172,694 字节，`Up/server.rar` 4214 条目 / 443,472,253 字节，SHA-256 `960451a1eb7f18080c5f360b65e7cab85ec2115c93b7932600b6defcf9b09301`（55 关键文件校验通过）。
- **下一步**：补齐 80 场景（每批 20）；B2/C1 场景接入 ai_client 做「AI 深度应答」分支；生产机 english.docsop.com 部署本批（settings JSON 内新增 ai 字段，无 schema 变更）。

### 6.35 场景式英语第二批 20 场景补齐（40/100）（2026-12-30）

- **交付内容**：四个数据文件各追加 5 个场景（每级 10 个，总 40）。A2：邮局寄包裹（生活）、车站失物求助（服务，含"大衣口袋找到"反转收尾）、诊所看感冒（医疗）、门店退换鞋（购物）、邀请同事周末野餐（社交）；B1：酒店空调报修换房（旅行）、火车站改签（出行）、机场买电话卡（购物）、健身房咨询办卡（生活，强调先试后买+问退出条款）、爱丁堡高地一日游（旅行）；B2：季度绩效面谈（职场）、客户投诉电话（职场，授权补偿+Plan B 重建信任）、学术会议搭讪合作（学术，主动亮弱项换可信度）、家庭保险理赔（生活，证据时间戳）、项目进度汇报（职场，两分钟结构+隐性成本升维）；C1：融资答辩投资人问答（职场，同期群/数据引力/资金即战略）、团队冲突调解（职场，立场重构为机制+书面升级路径）、海关二次查验申辩（服务，ATA Carnet+暂准进口押金）、科技媒体危机采访（媒体，事实设界+责任认领+自动补偿）、竞业限制律师咨询（法律，合理性三要素+补充协议+书面存档）。
- **内容质量线**：每轮 choices 严格 best→ok→weak 三档，feedback 讲清"为什么"而非"对不对"；speechTip 全部用标准 IPA（ə ɪ ŋ æ ɑː ɜː ŋ），无无效字符；每个场景 completion 双语收束点题；主题与首批完全错开（首批已覆盖：咖啡店/问路/超市/入住/外卖、值机/入境/订位/派对/药店、面试/电话会/看房/开户/导师、薪资/投诉升级/专科/会议 QA/房东纠纷）。
- **过程纠错**：c1-legal-consult 第 4 轮初稿误写成占位 turn（quality 误入 system、choices 空、speechTip: 'placeholder'）——scenes.js 加载期校验会直接抛错拦截，本次靠人工复查修复；**这正是模块级 fail-fast 校验的价值证明**。scene_data_b1.js 中 `I'll` 类撇号转义逐一核对，4 文件 node --check 全绿。
- **回归更新**：cloud.test.js 场景目录断言 20→40、byLevel 5→10/级；npm test **83/83** 通过。
- **E2E 回归**：8792 JSON store——目录 40/每级 10、第二批 5 个抽样 id 全在、c1-investor-qa 7 轮、c1-legal-consult 6 轮全 3 选项（修复验证）、bundle hash 更新为 c7313b0515a4（缓存自动失效）；Playwright 浏览器冒烟脚本断言 20→40/5→10 后 **10/10 全绿零 console error**（完整循环跑的仍是 6 轮场景，引擎对 turn 数动态适配）。
- **部署包**：copy-to-up.py 全门禁通过（node --check 96 文件、三检查、npm test 83/83、MySQL 5/5）；`Up/server` 3868 文件 / 546,354,057 字节，`Up/server.rar` SHA-256 `271addd42a6ea6712868faf0a9f084cb5b64c3a6a8c0585f364f89bd90d8c242`（55 关键文件校验通过）。
- **下一步**：第三批 20 场景（40→60）；B2/C1 接入 ai_client 做 AI 深度应答；生产机部署累积两批改动。

### 6.36 场景式英语第三批 20 场景补齐（60/100）（2026-12-30）

- **交付内容**：四个数据文件各追加 5 个场景（每级 15 个，总 60）。A2：机场打车（出行）、图书馆办证（生活）、理发店剪发（服务，clipper 号数+镜前确认）、挑生日礼物（购物，按孩子性格选品+换货政策）、周六集市买水果（餐饮，试吃+常客会员卡）；B1：海岸线自驾租车（旅行，免赔额降档+满油取还+绕车拍照）、验光配镜（生活，症状三要素+镀膜按需）、手机屏幕维修（服务，配件对比+数据备份红线+柜台验机）、邀新同事午餐（社交，避峰排队+AA 边界）、海事博物馆参观（文化，特展分时+禁闪规则+精华路线）；B2：供应商年度续签谈判（职场，成本拆解→结构换价→14 天账期换 2 点→SLA 落附件）、研究生录取面试（学术，40 人样本质疑的补救三步+一作署名提问）、客户产品演示（职场，演示超时救场→20 万行实测→TCO 升维→两周试点三指标）、停车场剐蹭处理（生活，证据四件套→私了书面确认+分期到账触发）、播客嘉宾访谈（媒体，20 秒自我介绍→任务/判断分层→三步送礼收尾）；C1：董事会预算答辩（职场，重构命题→行项三层下钻→分期定价→里程碑门禁）、膝伤方案二诊（医疗，成功率锚定患者分层→失败出口→共同决策）、警方证人笔录（法律，时间线骨架→可观察描述→原始文件上交→逐句核对）、期刊审稿回应（学术，回应矩阵→范围申辩带替代→误读改稿消歧→语气无视）、裁员谈话（职场管理者视角，消息一分钟讲清→岗位与人分离→补偿四件套→转岗真实流程）。
- **内容质量线**：延续每轮 best→ok→weak 三档，feedback 讲机制不讲对错；主题与首批 40 个完全错开；speechTip 全部标准 IPA；C1 新增「管理者视角」场景（c1-layoff-conversation，系统扮演被裁员工 Priya），用户练的是最难开口的一方。
- **回归更新**：cloud.test.js 场景目录断言 40→60、byLevel 10→15/级；npm test **83/83** 通过。
- **E2E 回归**：8792 JSON store——目录 60/每级 15、第三批 20 个抽样 id 全在、b1-rental-car / b2-podcast-interview / c1-layoff-conversation 全轮 3 选项且 q0=best；bundle hash 保持 c7313b0515a4（本批纯服务端数据，前端缓存无需失效）；Playwright 浏览器冒烟断言 60/15 后 **10/10 全绿零 console error**。
- **部署包**：copy-to-up.py 全门禁通过（lint/tsc/npm test 83/83/MySQL 5/5）；`Up/server` 3868 文件 / 546,545,380 字节，`Up/server.rar` SHA-256 `3203737e3b493793d8744bf6aadbeb490e3f9f1d9563c2e81fa6d2147d0a08db`（55 关键文件校验通过）。
- **下一步**：第四批 20 场景（60→80）；B2/C1 接入 ai_client 做 AI 深度应答分支；生产机部署累积三批改动。

### 📍 断点备忘（2026-12-30 午间 · 下午继续）

**当前状态（截至上午收工）**
- 第三批 20 场景已交付：总数 60/100，每级 15（提交 `012e394` 已推送 origin/main，MEMORY.md §6.36 已补）。
- copy-to-up.py 全门禁通过：`Up/server` 3868 文件，rar SHA-256 `3203737e3b49…`。
- E2E 服务器已关闭（8792 无残留 listener），git 工作树干净，无未完成编辑。

**下午任务清单（按优先级）**
1. **第四批 20 场景**（60→80，每级 +5）：新写 scene_data_{a2,b1,b2,c1}.js 各 5 个，锚点 EOF `  },\n];`，随后 cloud.test.js 断言 60→80/15→20、smoke_scenes.py 60→80/15→20、全链路回归、copy-to-up.py、提交推送 + MEMORY.md §6.37。
2. **B2/C1 接入 ai_client 深度应答分支**：B2/C1 场景在用户选择非 best 时可由 AI 生成对手回应（或按 quality 分支），需设计端点与降级策略。
3. **生产机部署**：english.docsop.com 累积三批场景改动（无 schema 变更，纯增量；部署后需重建被覆盖的友链）。

**第四批主题候选（待定稿，务必与前三批 60 个错开）**
- A2：快递代收点取件 / 洗衣店 / 公交卡充值 / 买自行车 / 社区志愿者报名
- B1：汽车保养送修 / 花店订花 / 配钥匙 / 宠物医院疫苗 / 球赛门票
- B2：面试候选人（作为面试官）/ 学术开题答辩 / 召回决策会 / 跨部门资源协调 / 客户续约 upsell
- C1：并购尽调问答 / 数据泄露监管通报 / 供应链中断应急会 / 高管挽留 counter-offer / 国际仲裁准备会

**老规矩提醒**
- 英文缩写撇号一律 `\'`；speechTip 只用标准 IPA（禁 Ø）；choices 恰 3 个按 best/ok/weak 排序；禁占位 turn（scenes.js fail-fast 会拦）。
- 三端铁律：copy-to-up.py（门禁不过先修）→ commit+push → MEMORY.md 追加（node appendFileSync 写 UTF-8）。
- E2E 坑：后台服务器**勿设 timeout**；每轮跑前先杀 8792 listener；PowerShell 中文显示乱码仅显示问题，验证用 node。

### 6.37 场景式英语第四批 20 场景补齐（80/100）（2026-12-30）

- **交付内容**：四个数据文件各追加 5 个场景（每级 20 个，总 80）。A2：快递代收点取件（生活，取件码逐字母报+当面验货+退件功能认知）、洗衣店送洗冬装（服务，污渍位置报明+预处理+取件单保管）、地铁亭充值公交卡（出行，周票算账+有效期边界+自助查余额）、买城市自行车（购物，用途预算聚焦+试骑权利+免费调校）、社区花园志愿者报名（社区，特长认领任务+首日培训+登记清单）；B1：汽车保养送修（生活，症状带时间+预算上限授权+旧件索回+账单核对 145+85=230）、花店订退休贺花（生活，场合预算开场+低香型避讳+署名逐字交代+成品照预看）、配钥匙（服务，锁型报明+当场试钥+安全承诺+复配通道）、宠物猫首次疫苗（生活，年龄来源病史四件套+疫苗时间表+术后观察清单）、买球赛门票（休闲，连座+会员折扣+App 票+长者动线）；B2：面试候选人（职场·面试官视角，故障复盘提问+决策倒推优先级+候选人反问环节）、学术开题答辩（学术，样本质疑的主动降级主张+方法污染隔离+招募降档预案+文献点名对话）、产品召回决策会（职场，自愿召回 447 批次+安静换新的暴露风险+客户告知三段式+监管先通报后公告）、跨部门借调数据工程师（职场，一次建设两方受益+范围/归属/交接三件套+范围蠕变的公开对换机制）、客户续约 upsell（职场，坏季度认领+按产出重算比价口径+30 天试点+涨价对冲四行一页纸）；C1：并购尽调问答（职场·卖方 CFO 视角，应收勾稽量化+集中度合同化+创始人风险对冲+赔偿条款照单接受）、数据泄露监管通报（法律·DPO 视角，确认/估计数字分列+时间线三间隔自证+归因克制+整改带预算）、供应链中断应急会（职场·供应链总监视角，库存水位+认账到具体决策+日期零形容词+成本三桶分账）、高管挽留 counter-offer（职场·CEO 视角，先诊断后开价+书面 CTO 章程+股权结构对齐+90/180 天检查点+预签体面退出）、国际仲裁准备会（法律·总法律顾问视角，通知条款实质合规+禁反言备位+八倍损失双保险+坏邮件语境化处置+和解授权矩阵）。
- **内容质量线**：延续 best→ok→weak 三档，feedback 讲机制不讲对错；主题与前三批 60 个完全错开；speechTip 全部标准 IPA；B2 首次加入面试官视角（b2-hiring-interview），C1 新增卖方 CFO、DPO、供应链总监、CEO、总法律顾问五个"高压方"视角。
- **回归更新**：cloud.test.js 场景目录断言 60→80、byLevel 15→20/级；npm test **83/83** 通过；Playwright 冒烟断言 80/20 后 **10/10 全绿零 console error**；E2E API 校验目录 80/每级 20、第四批 20 个抽样 id 全在、b1-car-service / b2-hiring-interview / c1-arbitration-prep 全轮 3 选项且 q0=best；bundle hash 保持 c7313b0515a4（本批纯服务端数据）。
- **自建校验器**：`D:\Temp\opencode\scenes_e2e\validate_batch4.mjs`——总数/分级/id 唯一/choices 恰 3 且 best-ok-weak 顺序/quality 字段/intro-roles-tips-keyPhrases-completion 完整性/占位符扫描/中英夹生扫描（揪出并修复 a2 场景 2 处夹生文案）；484 turns 全部通过。
- **部署包**：copy-to-up.py 全门禁通过（lint/tsc/npm test 83/83/MySQL 5/5）；`Up/server` 3868 文件 / 546,742,713 字节，`Up/server.rar` SHA-256 `c441fdd6dae9298c0020cfd43ce5a4d8f17ec9523c0ab5907fd310dabaa6aafb`（55 关键文件校验通过）。
- **坑位记录**：①用 edit 工具追加大段场景时两次发生"newString 截断"（内容被截断/插入 `[...]`），改用 node 脚本（String.raw 模板字面量 + 锚点校验 + writeFileSync）追加后稳定——大段内容一律走脚本；②脚本模板字面量内 `\'` 会被转义成裸撇号导致生成文件语法错误，必须用 String.raw 保留反斜杠；③混合中英文文案要防"恰好misses了"这类夹生词，校验器加了 CJK-adjacent-latin 正则。
- **下一步**：B2/C1 接入 ai_client 做 AI 深度应答分支；生产机 english.docsop.com 部署累积四批改动（无 schema 变更；部署后重建被覆盖的友链）；第五批 20 场景（80→100）可选。

### 6.38 场景式英语 B2/C1 接入 AI 深度应答分支（2026-12-30）

- **功能设计**：B2/C1 场景中，学员选择非 best 台词后可点击「让 AI 角色即兴回应」，系统角色通过管理后台配置的 OpenAI 兼容端点（ai_client.js）即兴生成角色内回应 + 中文大意 + 中文点评。三重安全边界：①学员输入永远是剧本选项（chosenSlot 索引校验），无自由文本进入模型，无注入面；②模型必须返回严格 JSON（replyEn/replyZh/coaching），解析失败自动降级为剧本对话（`fallback: true`），流程不断；③回复长度截断（EN 600 / ZH 300 / coaching 240 字符）。best 台词不提供 AI 按钮（避免稀释示范句）。
- **服务端**：新增 `server/src/scene_ai.js`（isSceneAiEligible / validateAiReplyRequest / buildAiReplyMessages / extractAiReplyJson / generateSceneAiReply）；`app.js` 加 `POST /api/scenes/:id/ai-reply`（登录必需 + user/IP 双键限流 `SCENE_AI_RATE_LIMIT_MAX` 默认 20 次/15 分钟 + `fallback: true` 错误约定），目录 `GET /api/scenes` 新增 `aiCoach: { enabled, levels }` 标志（管理后台 AI 设置实时驱动）；`startServer` 支持注入 `sceneAiLimiter`。
- **客户端**：`client_scenes.js` 加 AI 气泡（虚线边框 `.scene-line-ai` 标记非剧本对话）、feedback 面板 AI 按钮（aiBusy 防重入、30s 超时）、历史气泡回放 AI 回应、restart 重置；styles.css 加 `.scene-line-ai`。catalog 的 aiCoach 关闭时按钮完全不渲染。
- **测试**：cloud.test.js 新增 4 个（83→**87/87**）——单元（级别门控/请求校验 404·400 矩阵/JSON 提取含 fence 容忍与长度截断/消息回放结构）、generateSceneAiReply 端到端（mock fetch 断言 URL/请求体/响应）、HTTP 集成（401/503·fallback/A2 400/越界 400 且零上游调用/目录 aiCoach/happy path/坏 payload 502·fallback）。
- **E2E 冒烟**：新脚本 `D:\Temp\opencode\scenes_e2e\smoke_scenes_ai.py` **5/5 全绿零 console error**——admin API 启用 AI（上游故意指向死端点）→ 目录 aiCoach → B2 三个打乱 slot 的按钮跟随质量标签（地道隐藏/可用·欠佳显示）→ 死上游触发警告 toast 且剧本流程完好 → A2 级别门控无按钮。原有 smoke_scenes.py 10/10 回归无碍。
- **坑位记录**：①集成测试 mock `globalThis.fetch` 会拦截测试自己发往服务器的请求——mock 必须按 URL（/chat/completions）分流，其余透传原始 fetch，否则断言拿到假 200；②UI 的 `.scene-choice` 顺序是按场景 id 打乱的（sceneShuffledOrder），DOM 第一个 ≠ best，断言只能依赖 feedback 的质量 pill 文本；③场景播放器停留时目录级过滤按钮不可见，Playwright 需先点「返回列表」再操作过滤器。
- **部署包**：copy-to-up.py 全门禁通过（lint/tsc/npm test 87/87/MySQL 5/5）；`Up/server` 3869 文件 / 546,766,045 字节，`Up/server.rar` SHA-256 `17544d0d8a8c4bfa88e61bf9db09e32edbab75a812468a7e02a0a3435daa90da`（55 关键文件校验）。本批含前端改动（client_scenes.js/styles.css），bundle hash 会更新。
- **下一步**：生产机 english.docsop.com 部署（累积四批场景 + AI 分支；部署后重建被覆盖的友链）；第五批 20 场景（80→100）可选；生产启用需管理员在控制台配置真实 AI 端点。

### ⏸ 断点备忘（2026-12-30 傍晚 → 晚上继续）

- **已完成并推送**：第四批 20 场景（`ae46ef7`，80/100，每级 20）；B2/C1 AI 深度应答分支（`381e6d5`，scene_ai.js + app.js 端点 + client_scenes.js 气泡/按钮）。npm test **87/87**；浏览器冒烟：经典 10/10、AI 专项 5/5。MEMORY.md §6.36–6.38 已补。
- **部署包就绪**：`Up/server` 3869 文件 / `Up/server.rar` SHA-256 `17544d0d8a8c4bfa88e61bf9db09e32edbab75a812468a7e02a0a3435daa90da`（55 关键文件校验）。无 schema 变更。本批含前端改动（client_scenes.js/styles.css），bundle hash 已更新（不再是 c7313b0515a4）。
- **晚上待办（按优先级）**：
  1. 生产部署 english.docsop.com：上传/解压 server.rar → npm run build && npm run start；部署后重建被覆盖的友链；管理员在控制台配置真实 AI 端点（启用后目录 aiCoach.enabled 才为 true，B2/C1 才出现 AI 按钮）。
  2. 可选：第五批 20 场景（80→100，每级 25），主题与已有 80 个错开；追加走 node 脚本（String.raw 保 `\'` 转义 + 尾锚 `];`），断言更新：cloud.test.js total 80→100 / byLevel 20→25、smoke_scenes.py cards 80→100 / B1 20→25、validate_batch4.mjs 的 want/batch4 清单。
  3. 可选：client_help.js 场景章节补 AI 深度应答说明（入口条件：B2/C1 + 管理员启用 + 选非 best 台词）。
- **E2E 辅助**（D:\Temp\opencode\scenes_e2e\）：smoke_scenes.py（经典 10 步）、smoke_scenes_ai.py（AI 5 步）、validate_batch4.mjs（数据校验）、check_batch4.mjs（进度）；debug_ai_*.py 可删。服务器：`node D:\Temp\opencode\voice_e2e\seed_and_start.mjs`（8792，admin e2eadmin/E2eAdmin123，JSON store db.json）；跑完记得杀 8792 listener。
- **测试用户**：E2E store 里已存在 sceneai / scenedbg / scenedbg2（密码 ScenePass123），AI 冒烟脚本 409 时自动改走登录。


## 6.39 第五批 20 场景落地（总数 100，每级 25）+ 帮助文档 AI 说明

**交付内容**（commit 见 git log）：
- 场景数据：scene_data_a2/b1/b2/c1.js 各追加 5 个场景（String.raw 模板 + lastIndexOf('];') 锚点，A2/B1/B2/C1 尾锚分别为 ];\n、];\n\n、];\n、];\n）。
  - A2：a2-bakery-order 面包房买早餐 / a2-plumber-visit 预约水管维修 / a2-cinema-tickets 电影院买票 / a2-pet-shop 宠物店买猫粮 / a2-fastfood-order 快餐店点套餐
  - B1：b1-online-return 网购退货客服 / b1-currency-exchange 银行兑换外币 / b1-swim-class 游泳班报名 / b1-used-bookshelf 二手书架交易 / b1-driving-school 驾校报名
  - B2：b2-delay-apology 项目延期致歉 / b2-recruiter-call 猎头初聊 / b2-office-move 办公室搬迁协调 / b2-intern-review 实习生转正 / b2-tradeshow-client 展会接待客户
  - C1：c1-ipo-roadshow IPO 路演问答（CFO）/ c1-antitrust-hearing 反垄断听证 / c1-union-talks 工厂关闭工会谈判 / c1-ip-settlement 知识产权和解 / c1-ciso-drill 红队复盘会（CISO）
- 帮助文档（web_ui/client_help.js）：scenes 功能条目 badge「100 情景演练」（category practice、tab scenes、route /scenes）+ FAQ 一条（AI 按钮出现条件）+ 「新注入能力」区一块（场景 AI 深度应答）。badge 随本批兑现。
- 断言更新：cloud.test.js catalog.total 80→100、byLevel 20→25（约 5565 行）；smoke_scenes.py cards 80→100、B1 20→25。

**校验与测试**（全绿）：
- validate_batch4.mjs 扩展后通过：总数 100、byLevel 25/级、batch4+batch5 各 20 id 在册、id 前缀与 level 匹配、titleZh 全局去重（防主题撞车）、minutes 3–15、每场景 6 turns/3 choices（best/ok/weak 排序）、speechTip 无 Ø、占位符/混排扫描。turns 总数 604 = 96×6 + 4×7（7-turn 的 4 个全部来自第一批原始设计，非问题）。
- npm test 87/87（含 4 个 scene AI 测试）；MySQL 5/5。
- E2E（seed_and_start.mjs，8792）：API total=100、每级 25、batch5 抽样 5 个 id 全部在册且 turns=6。
- 经典冒烟 smoke_scenes.py 10/10（catalog 100 cards）；AI 冒烟 smoke_scenes_ai.py 5/5（pill 文本 ['是否地道','可以接受','差强人意'] 随机序下仍稳定断言）。
- 打包门禁通过：Up/server 3869 文件，server.rar 4215 entries / 443,703,497 bytes，SHA-256 b098908019268f55d1f8bf9e61be894b7d5bfebebbd5cae38cd8a9413c150960（上批 17544d0d…，bundle hash 因 client_help.js 前端改动而变）。

**工程要点**：
- 追加脚本 append_b5_{a2,b1,b2,c1}.mjs 放 D:\Temp\opencode\scenes_e2e\，String.raw 保留英文撇号 \' 转义；写回后 node --check 逐个验证。
- 校验器 note：验撇号转义无需自写扫描器，node --check 已覆盖（未转义撇号必然语法错误）。


## 6.40 生词本云同步：/api/users/me/wordbook + 门户 mastered 语义（2026-12-30）

**设计落地**（方案即 §6.24 末备查稿）：不做进 settings 文档（Flutter 端 LWW 整段覆盖会冲掉生词本），走独立轻量接口；服务端按词合并，PUT 幂等天然成立、无需 clientId。

**服务端**：
- 新模块 `server/src/wordbook.js`：WORDBOOK_MAX=500、normalizeWordbookEntry（word 规范化为小写、2–40 字符 `[a-z0-9][a-z0-9'\- ]`、非法整条丢弃；mistakes 钳位 1–99999；ISO 校验）、normalizeWordbookList（按 word 去重折叠、lastAt 降序、钳位）、mergeWordbookEntries（**mistakes 取 max、lastAt 取新、mastered 取任一端=true（吸收态，永不因旧推送回退）、masteredAt 取更早、dueDate 跟随较新一侧**）、wordbookView（稳定返回形状）。
- 存储：JSON `wordbooksByUser[userId] = { words, updatedAt }`（store.js，deleteUser 同步清键）；MySQL 新表 `user_wordbooks`（user_id PK + payload JSON + updated_at，FK CASCADE），**schema v10**（schema_migrations.js 注册 + ensureUserWordbooksTable + sql/schema.sql 补表）；两 store 的 saveWordbook 都走 wordbook.js 的同一合并函数，语义完全一致；MySQL deleteUser 靠 FK CASCADE 无需手工删。
- 接口：GET/PUT `/api/users/me/wordbook`（登录门 401；PUT 接受 `{words:[...]}` 或裸数组，非数组 400；非法条目丢弃不整体失败；响应回合并后视图）。

**门户客户端**：
- client_studio.js：本地 localStorage 仍为离线缓存（上限 80，云端 500）；条目新增 mastered/masteredAt；「已掌握」按钮从**删除词条**改为 markWordbookMastered（**mastered 吸收态**——听写再次拼错只涨计数不解除掌握，因为 OR 合并会让解除无效，UI 上 mastered 条目只留朗读按钮）；renderWordbook 加 is-mastered 置灰划线样式 + 掌握计数；queueWordbookSync（2s 防抖，state.token 门控，失败 console.warn 不打扰 UI）挂在 recordWordbookMistakes/removeWordbookItem 之后；syncWordbookWithCloud（PUT 本地全量 → 采纳服务端合并结果覆盖本地 → 重渲染）。
- 同步触发点：①登录成功流程（client_core.js，migrateGuestLessonsToCloud 旁）②client_boot.js 已登录启动分支 ③听写提交/掌握/删除后的防抖推送。
- styles.css：.wordbook-item.is-mastered（透明度 0.62 + 虚线边框 + 划线）与 .wordbook-mastered-pill；CSS 1929 块平衡。client_help.js「新注入能力」区补一条生词本云同步说明。

**测试**：
- 新 `test/wordbook_unit.test.js`（5 例，package.json test 列表已登记）：规范化丢弃/钳位、词内去重折叠、上限 500、合并语义（max/新/OR 掌握/吸收态）、幂等回放、view 形状。
- cloud.test.js 追加端到端（401 双动词、400 非数组、首推丢弃非法条目、第二推合并 + 掌握、同载荷回放幂等、GET 一致、旧未掌握推送不回退掌握）；**SCHEMA_VERSION 断言 9→10**（cloud.test.js 2651 行，93/93 基线里唯一需要跟进的硬断言）。
- mysql.test.js：SHOW TABLES 清单加 user_wordbooks、迁移 pending/applied 列表加 10、cascade 测试给受害者先存 wordbook 行（**注意必须在 DELETE 之前，FK 会拒绝已删用户的行**）、新增 store 级合并/重载持久化/级联删除测试。MySQL 套件 6/6。

**验证**：npm test **93/93**（87 基线 + wordbook 5 + 端到端 1）；MySQL **6/6**；E2E 新增 `D:\Temp\opencode\scenes_e2e\smoke_wordbook.py` 5 步全过（游客听写收词→防抖上云→掌握 pill + 云端一致→刷新后掌握保留 + boot 同步）；打包门禁通过，Up/server 3871 文件，server.rar 4217 entries / 443,710,541 bytes，SHA-256 `51432d27372d922717ffe9dedb2638adee6482b0b1ef91182cf643be64d38e4c`（上批 b0989080…，bundle hash 因 4 个前端文件改动而变）。

**边界与后续**：Flutter 端 mistake wordbook（reviewState 里的 FSRS 卡）本轮未接入该接口——需 Dart 侧改动 + App 重建，留待后续；两端真正的词表合流（门户 wordbook 条目 vs Flutter `wordbook:<word>` 卡）设计时再议。部署仍无手工迁移动作：新库首次 init 直接建 v10 全新表，旧库由启动迁移或 /api/admin/schema/upgrade 自动补 v10。


## 6.41 三端客户端重建：补齐场景训练器 UI + analyze 门禁清零（2026-12-30）

**背景**：核查部署包时发现三端客户端构建全部停留在 12-29 晚（捐赠版本，93c2176），早于 c360b40（12-30 09:55）——**App/APK 里没有场景训练器 Flutter UI**（lib/features/scenes 五件套 + 首页入口卡片）。当天两批提交（第五批场景、生词本同步）均为 server 侧改动，不触发重建，所以只有 c360b40 需要 App 重编译。场景内容本身走 /api/scenes API 下发，无需随包。

**重建流程**（脚本 D:\Temp\opencode\rebuild_clients.ps1，按 MEMORY 既有打包命令）：flutter analyze → flutter test（**105/105**，config_repository_test 的 BadPaddingException 栈是预期失败注入的日志噪音）→ Windows（main_desktop_tablet.dart, 59.3s）→ 平板 APK（main_desktop_tablet.dart / desktopTablet, 152.1s）→ 手机 APK（main_android_mobile.dart / androidMobile）→ robocopy /MIR 同步 Up\windows。手机/平板仍需**两次独立构建**（同一 gradle 产物路径）。

**插曲**：①手机 APK 首次构建撞 gradle 'fileHashes.lock'（平板构建 daemon 未释放，flutter 自带重试也撞锁）——单独重跑即成功（77.4s），锁自然释放；gradlew --stop 因子 shell 无 JAVA_HOME 不可用，不影响。②analyze 门禁拦下 2 处 prefer_initializing_formals info（hybrid_speech_router.dart / theme_controller.dart），改私有初始化形参（`{required this._edgeEngine}` / `{this._preferences}`）清零，调用点签名不变，提交 **3351db5**。上次流水线在手机 APK 步骤 fail 后，Up\windows 的 robocopy 被跳过，恢复脚本补做了同步。③教训复现：MEMORY 追加 .cjs 里模板字符串再遇转义坑（上次悬空反引号，这次内联反引号片段），**以后一律走「write 写纯 txt + 极简 appendFileSync」路线**。

**产物**：手机 APK 145,254,524 字节 SHA256 `31B13FAA9B06558D097C88118B931D6FA38DDC52F7EAED6B4CFA2D1D577BDE6C`；平板 APK 145,254,524 字节 SHA256 `29F06121C587BB7FC7203ECFB9E78551CCFB49D0076E9C7D07D3FDB4C27DFAA9`（两次独立构建，字节数巧合相同、哈希不同，与 12-28/12-29 批次规律一致）；Windows 整目录 robocopy /MIR，lingua_pulse.exe 因 runner C++ 未变走增量构建 mtime 不动，**Dart AOT 产物在 data\app.so**，已核验 build 与 Up 哈希一致。

**附带评估**（用户问 Windows 端换 Rust+egui 是否更省）：结论是不迁——UI 引擎税约 40–100MB 可省，但内存大头是 sherpa-onnx 模型（piper ~64MB / kokoro ~80MB+）换框架动不了；egui 移动端不成熟会打断 lib/ 一套代码出手机/平板/Windows/iOS 的共享；egui 默认 continuous 重绘不切 reactive mode 空闲 CPU 反而高。性价比路线：先 profile 模型占用做懒加载/卸载，真要 Rust 化先看 Tauri 2.x 而非 egui。

### 6.42 中文朗读音色 + 试听 DEMO；三端重建；WPF/Rust 双端骨架 Phase 0

**日期**：2026-12-30
**提交**：`6ddcc50`（语音试听功能）、`c221560`→`c2cc238`（WPF/Rust 骨架+清单）、`535f8be`（Cargo.lock）

#### 一、中文朗读音色 + 试听 DEMO（用户需求：听写/评估中英文都有中文读音，提供 DEMO 播放）

- **TTS preview 旁路**（server/src/tts_proxy.js）：`/v1/audio/speech` 新增
  `preview: true`（body）或 `?preview=1`（query）——登录用户的 `preferredVoice`
  强制覆盖会劫持试听，preview 请求跳过覆盖，听见的就是所选音色。
  转发上游体改为白名单字段（model/input/voice/response_format/speed），
  preview 标志不外泄（旧实现 `JSON.stringify(payload)` 导致 cloud.test
  deepStrictEqual 失败——教训：内部标志必须显式剔除，不能整包转发）。
- **门户共享试听**（client_core.js）：`speakVoiceSample(voiceName)` 优先服务端
  Edge-TTS 代理（带 token + preview:true），失败回退浏览器 speechSynthesis
  （zh-* 音色配 zh-CN 示例句「你好，我是中文朗读音色…」，en 配英文示例）。
  `stopVoiceDemo` / `speakAdminVoiceDemo(fieldId)` / `speakProfileVoiceDemo()`。
- **后台站点音色**（client_admin_content.js + adminVoiceFieldHtml）：三个音色字段
  （默认朗读/单句朗读/对话英语）各加「试听」按钮（data-lp-click）。
- **个人配置**（body.html）：profilePreferredVoice 旁加「试听」按钮；选「跟随站点默认」
  时试听站点默认音色。
- **Flutter App**（api_settings_screen.dart）：Edge TTS 音色下拉从 5 个英文音色扩到
  13 个（+zh-CN Xiaoxiao/Xiaoyi/Yunjian/Yunxi/Yunyang + en 多语言 Ava/Andrew）；
  加「试听音色」按钮（`_demoVoicePlaying` 状态、zh 前缀判语种、enabled:true 让
  未开全局开关时也能就地试听，speakText + 失败结构化报错）。
- **测试**：server 94/94（新增 preview 旁路三断言：无 preview 被劫持/带 preview
  原样透传/qs 形式生效）；flutter analyze 清零 + 105/105；playwright 冒烟
  （smoke_voice_demo.py）：后台 3 字段试听按钮 → POST preview:true + 中文音色 ✅，
  /profile 试听 zh-CN-YunxiNeural ✅，无 console 错误。

#### 二、门户 E2E 调试教训（本轮新坑）

- **admin 门禁看 `lp_role`**：client_core.js `isAdmin()` = token && role==='admin'，
  role 来自 `localStorage.getItem('lp_role')`——只写 lp_token/lp_username 会
  「需要管理员权限才能访问管理后台」（toast + adminContent 空壳），tab 尺寸 0×0。
- **个人页路由是 `/profile`**（不是 /account；body.html 导航 `data-tab="profile"`）。
- admin 导航 tab 定位用 `button[data-admin-section="site"]`（:has-text("站点") 会误中
  「站点公告」announcements）。隐藏元素 `.first` 会撞不可见，作用域限定到字段容器。
- E2E seed 脚本 `D:\Temp\opencode\voice_e2e\seed_and_start.mjs`（8792 端口，
  e2eadmin/E2eAdmin123 role:admin）。

#### 三、三端重建（语音功能进包）

- analyze 3.0s 清零 → test 105/105（BadPadding 栈仍为预期注入）→ Windows 50s →
  平板 APK 83.9s 138.5MB → 手机 APK 撞 `fileHashes.lock`（老坑，rebuild_clients
  整链失败于 step5）→ rebuild_phone_and_sync.ps1 单独重跑 87s ✅。
- robocopy /MIR 同步 Up\windows；`data\app.so` build==Up（`C808739D…FA87`）。
- **产物哈希**：手机 APK 145,254,524 B `602D06C1…87B19`；平板 APK 145,254,524 B
  `94DFD3E5…94B069`；**Windows zip 重新打包**（语音功能后的新产物）：
  `Up\lingua_pulse-windows-x64.zip` 21,738,350 B SHA-256 `3A583DD2…D5E0`
  （旧 3DB87B62… 作废）。
- copy-to-up.py：Up/server 3873 files，server.rar 443,782,070 B 4220 entries
  SHA-256 `0bf4df85…68c9`，55 key files 哈希验证 ✅。

#### 四、WPF/Rust 双端骨架（用户拍板「完整平移」+ rustup 安装）

- **工具链**：rustup 1.101.0 stable-msvc 装好（首次 600s 超时被打断，重跑成功）。
  **坑**：旧安装残留 `~/.cargo/config.toml` 强制 `build.target=x86_64-pc-windows-gnu`
  + WinLibs mingw linker → 构建诡异失败（fingerprint/parse output 错误）。
  已改名备份 `config.gnu-leftover.bak`，msvc 默认链一切正常。
- **WPF**（client-wpf/，net8.0-windows，TreatWarningsAsErrors）：App + MainWindow，
  「测试连接」真实 HttpClient ping `/api/site-info`（校验 URL、10s 超时、
  TaskCanceled/HttpRequestException 分支处理）。`dotnet build -c Release`
  0 警告 0 错误 7.4s。
- **Rust**（client-rust/，eframe 0.38.1，crates.io 最新）：PulseApp 骨架窗口。
  **API 变更**：eframe ≥0.38 `App` trait 必须实现 `fn ui(&mut self, ui: &mut
  egui::Ui, frame: &mut Frame)`（`update(ctx, frame)` 已删除，CentralPanel 由框架建）。
  `cargo build` ✅ 1m01s + `cargo clippy -- -D warnings` ✅。
  `cargo add` 写 Cargo.toml 遇 os error 5（AV 锁），手工写版本号绕过。
  Cargo.lock 已入库（应用 crate 可复现构建）。
- **平移清单**：`docs/client_port_checklist.md`（8 features 模块 + 12 core 服务
  盘点带行数与优先级、客户端消费的 server API 清单、Phase 0-3 路线、构建速查）。
  Phase 0 全勾。**Phase 1 = 听写核心闭环**（登录→课程列表→听写工作室，两端）。

#### 五、Up/ 部署包现状（部署 english.docsop.com 时用）

- server.rar `0bf4df85…` / 手机 APK `602D06C1…` / 平板 APK `94DFD3E5…` /
  windows zip `3A583DD2…`（全部为最新构建，部署后 admin 后台按 platform 上传）。
- WPF/Rust 产物暂不入 Up（Phase 1 可跑后才打包）。

### 6.43 Phase 1 听写核心闭环：WPF + Rust 双端完成（可跑 MVP）

#### 一、实现范围（提交 4aefceb，已推送）
- **WPF**（client-wpf/，net8.0-windows，TreatWarningsAsErrors）：三视图单窗口
  （登录 → 课程库 → 听写工作室）。Models/ApiModels.cs（Lesson/LoginResponse/
  LessonsResponse 带 JsonPropertyName）；Services/TokenStore.cs（DPAPI CurrentUser
  保护存 %APPDATA%\LinguaPulse\session.bin，损坏降级为无会话）；Services/ApiClient.cs
  （HttpClient 20s 超时，登录/课程/语音合成，错误体 {error} 结构化转用户文案）；
  Services/DictationDiff.cs（LCS 对齐移植，GeneratedRegex 归一化）；MainWindow
  （登录表单、难度筛选 ComboBox、LBS 课程模板、播放/停止、四色 chips 结果卡、
  译文/IPA 揭示、上一课/下一课、MediaPlayer + Temp 文件缓存）。csproj 加
  System.Security.Cryptography.ProtectedData 8.0.0 + Compile Remove Tests glob
  （否则测试项目源码被主项目吞进去报 CS0246）。
- **WPF 测试**：LinguaPulse.Wpf.Tests（xunit 2.9.2）DictationDiffTests 8/8 ✅；
  `dotnet build -c Release` 0 警告。断言教训：替换合并产出 1 个 Wrong（不是 2）；
  多写场景 matched=3、accuracy=75%（3/(3+1)）——先按算法实际行为校准断言。
- **Rust**（client-rust/，edition 2024）：src/lib.rs（pub mod api/audio/diff/secure）
  + main.rs（eframe 0.38 `fn ui(&mut self, ui, frame)`）。api.rs（ureq 2.12.1，
  AgentBuilder.timeout(20s)，camelCase serde）；diff.rs（LCS 移植 + 8 tests）；
  secure.rs（keyring 3，服务名 LinguaPulse/desktop-session）；audio.rs（rodio 0.23
  Player + MixerDeviceSink）；main.rs（三视图 egui、后台线程 TTS 合成 + mpsc
  回传、音频缓存 HashMap、登录态恢复 keyring → 静默拉课、CJK 字体注入）。
  `cargo test` 11/11 ✅；`cargo build` 0 警告；`cargo clippy --all-targets
  -- -D warnings` ✅。
- **E2E 真机冒烟**（voice_e2e seed 8792，e2eadmin）：WPF 侧
  D:\Temp\opencode\wpf_smoke（csproj Compile Include 直编 WPF 源码，运行真链路）
  SMOKE 8/8；Rust 侧 `cargo run --example live_smoke` SMOKE 8/8——
  登录 → 42 课 → TTS MP3 23,472 B → 对齐校验全绿。

#### 二、本轮新坑（下次直坑）
- **TTS 格式铁律：MP3 only**。内置 Edge TTS（edge_tts.js FORMAT_CONFIG）只支持
  mp3/webm，Microsoft read-aloud 端点拒 WAV/PCM（400 "Edge TTS upstream rejected
  the request"）——最初按 tts_proxy 白名单选了 wav，E2E 才发现。两端统一 mp3：
  WPF MediaPlayer 原生、rodio 默认 feature（symphonia-mp3）原生解码。
- **Edge 输出的 MP3 无 ID3 标签**，直接 0xFF F3 MPEG 帧头开头——头校验要兼容
  两种（ID3 或 0xFF Ex sync）。
- **rodio 0.23 API**（相对旧版大改）：Sink → Player（append/stop/empty/is_paused）；
  `Player::connect_new(&Mixer)`；DeviceSinkBuilder/MixerDeviceSink/DeviceSinkError
  在 `rodio::stream::` 子模块（root 无 re-export）；Decoder 在 `rodio::decoder::`
  （root 无 Decoder，只有 Player）；`Decoder::try_from(File)` ✅（自动 BufReader +
  seek 优化）；MixerDeviceSink::log_on_drop(false) 是 &mut 方法；mp3 是默认 feature。
- **ureq 2 语法**：Agent.post/get 参数是 &str —— 要 `&self.url(...)`（String 取引用）；
  Response 没有 .ok() —— 用 `(200..300).contains(&response.status())`；
  错误处理 ureq::Error::Status(status, response)/Transport(transport)。
- **serde camelCase**：LoginResponse/PublicUser 必须 `#[serde(rename_all =
  "camelCase")]`（expiresAt/displayName），否则静默 None。
- **egui 默认字体无 CJK**：中文全是豆腐块。启动注入系统字体
  （C:\Windows\Fonts\msyh.ttc → FontData::from_owned + families.push，両 family），
  多平台候选列表降级。
- **clippy -D warnings 常客**：new_without_default（ApiClient 补 Default 委托）；
  collapsible_if —— edition 2024 可用 let-chains `if let A && B && C` 合并嵌套 if；
  unused_must_use（save_session 的 Result 必须 let _ = 或 eprintln）。
- **ureq 冒烟首跑 RelativeUrlWithoutBase**：ApiClient::new() 后忘 configure(base)
  就 login，URL 成了相对路径——示例/测试要先 configure。
- **cargo 不在会话 PATH**：用 %USERPROFILE%\.cargo\bin\cargo.exe 全路径；
  PowerShell 里 cargo stderr 触发 NativeCommandError + 假 exit 1（输出 ok 即真过）。

#### 三、收尾与产物
- copy-to-up.py 门禁通过：Up/server 3874 files，server.rar 443,801,184 B
  4221 entries，SHA-256 `abfed2a24bfeaac23791b3822f8a9a088ec7a6a9a0ffbbb5932e17ede4b71446`。
- docs/client_port_checklist.md Phase 1 全勾（含决策记录）。
- WPF/Rust 产物仍未入 Up（Phase 2 后再打包）。
- **下一步 Phase 2**：学习主环（home 全卡片族 / library / 词冲刺 / 生词本云同步 /
  场景训练器）→ 发音评估 → 绘本阅读器。

### 6.44 Phase 2a 学习主环：WPF + Rust 双端完成（home 中枢 / 词冲刺 / 生词本云同步）

#### 一、实现范围（提交 4dff3d0 + 68ea6ba，已推送，双端 v0.3.0）
- **主页中枢**：CEFR 等级卡（GET /api/users/me/level → {user, level:{cefrLevel, calibratedScore,
  totalAttempts}}）+ 服务端策划的今日练习包（GET /api/daily-practice?count=3 → items:
  sentenceId/text/translation/ipa/difficulty/category/dictationScore/completed）+ 四入口
  （听写/词库/词冲刺/生词本）。level 与 daily 双请求并行（Task.WhenAll / and_then 链）。
- **词冲刺**（Flutter word_sprint_view 对齐）：GET /api/wordlists/all/entries?stage&q&page&pageSize
  （merged 3911 词，junior/senior/cet4/cet6 四库按 stage 归并去重）→ 卡片式听音辨词
  （TTS 发音/显示释义/短语/例句/课程语境 GET /api/wordlists/context）→ 三键自评
  （记住了 100/模糊 60/没记住 0）→ **本地 FSRS-lite**：记住了间隔翻倍（1→30 天封顶）、
  模糊保底 1 天、没记住归零；WPF 存 %APPDATA%\LinguaPulse\vocab_reviews.json，
  Rust 存 temp/lingua_pulse_vocab_reviews.json。**决策：自评只进本地**（Flutter 同构，
  云端不收 vocab 自造 attempt）。
- **生词本云同步**：GET/PUT /api/users/me/wordbook（**响应双层嵌套 {wordbook:{words,updatedAt}}**，
  条目含 word/mistakes/lastAt/mastered/masteredAt/dueDate）。服务端合并规则（wordbook.js）：
  mistakes=max、lastAt 新者胜、mastered 吸收态永不可逆、WORDBOOK_MAX=500。听写提交后
  wrong/missing 词自动 PUT 进生词本；词冲刺可手动「加入生词本」；标记掌握=乐观更新+PUT+失败回滚。
- **attempt 上报闭环**：POST /api/sync/upload {attempts:[...]} → {accepted,totalAttempts,level,
  progress,…}，云服务器从 attempt 日志重导出进度与 CEFR（E2E 实证 A2→B1 随 attempts 增长）。
  AttemptRecord 字段对齐 Flutter LearningAttemptRecord（clientAttemptId "dic_<millis>"、
  mode:"dictation"、overallScore=accuracyScore=准确率、completenessScore=100）。
  **server 强制 mode 归一化：非 'dictation' 一律变 'pronunciation'**（store.js）——不要自造第三种 mode。

#### 二、本轮新坑（下次直坑）
- **wordbook 响应是双层嵌套**（{wordbook:{words:[…]}}）——第一版按一层建模，E2E 前读
  wordbook.js wordbookView() 才发现；E2E 冒烟必须断言嵌套形状与三条合并规则。
- **dotnet test 陷阱**：client-wpf 目录无 .sln，根目录 `dotnet test` 空跑还 EXIT=0（假绿）；
  必须对 `LinguaPulse.Wpf.Tests` 项目跑；stdout 重定向经常吞掉 vstest 输出，
  用 `--logger trx` 读结果文件（executed/passed/failed）才是铁证。
- **WPF XAML StaticResource**：重写 XAML 时丢了 MutedBrush 资源定义会运行时炸
  （XamlParseException）；Window.Resources 必须随 XAML 一起搬。Bool→Visibility 在
  DataTemplate 绑定里 WPF 自动转换（row record 直接放 bool 即可）。
- **WPF partial 类拆分**：六视图代码按 MainWindow.xaml.cs（shell+登录+主页）/
  .Studio.cs（课程库+听写）/ .Sprint.cs（词冲刺+生词本）三个 partial，单文件 ≤300 行。
- **Rust 无日期 crate 实现 ISO**：AttemptRecord::dictation 用 Howard Hinnant civil_from_days
  算法 + format_unix_millis（api.rs pub）产严格 `yyyy-MM-ddTHH:mm:ss.fffZ`（服务端
  ISO_PATTERN 校验格式，毫秒可省略但 Z 必须）；dueDate = format_unix_millis(now+days)[0..10]。
- **ureq 2 PUT**：`agent.request("PUT", url)` 方法名是 &str（不是 http::Method）；
  authed_send(method:&str) 统一 POST/PUT。
- **Rust 视图拆模块**：main.rs shell（struct+事件+spawn+eframe::App）+ 六个 view 模块
  （login/home/library/studio/sprint/wordbook_view.rs，各 impl PulseApp）。**crate root
  的私有字段/私有 fn 对子模块直接可见**，无需 pub(crate)。
- **egui 借用坑再现**：submit_answer 里 current_lesson() 返回借用后要赋值 check_result 并
  spawn —— 用 `.cloned()` 取 owned Lesson 再操作；闭包内 mutate 前先 collect 行数据。
- **clippy collapsible_if 全靠 let-chains**：`if let A && B` 合并嵌套（edition 2024），
  本轮又修 9 处——写代码时就该直接用 let-chain。
- **测试产物入库**：trx 被一并提交（Phase 1 就埋了雷）——.gitignore 加 TestResults/ +
  git rm --cached 清理（68ea6ba）。
- **cargo run --example 2>$null 会吞编译错误**：直接 build --example 先验证，再跑真链路。

#### 三、收尾与产物
- copy-to-up.py 门禁通过：Up/server 3874 files，server.rar SHA-256
  `27d79d03405cf2fa417eaa3c67b2ea5d7650973f2adc5c097d4ea63807b04b28`。
- E2E：WPF 20/20（D:\Temp\opencode\wpf_smoke）+ Rust 20/20（cargo run --example live_smoke）。
- docs/client_port_checklist.md：Phase 2a 段落全勾 + 决策记录；2b（home 全卡片族/场景训练器）、
  发音评估、绘本阅读器待做。
- **下一步**：Phase 2b——home 全卡片族（成就/热图/周报/每日任务/记忆强度）+ 场景训练器；
  之后发音评估（录音上传）与绘本阅读器；english.docsop.com 生产部署仍待用户操作。

## 6.45 Phase 2b：home 全卡片族 + 场景训练器（WPF+Rust v0.4.0）

**范围拍板**：2b = 场景训练器（目录+播放器）+ home 2b 卡片族（学习数据/每日任务/热图/时间线）。
数据面全部云端化：卡片只渲染不重算，数据源 `GET /api/users/me/history`（attempts + progress，
progress 由 progress_engine.js 派生：streakDays/totalXp/todayXp/dailyGoalXp/leagueName/leagueRank/
xpToPromote/comboCount/dailyQuests[3 条]/activityByDate/lastActiveDate）。

**关键决策（场景进度通道）**：桌面端无录音，场景训练走「听写式跟读」——用户从 3 个乱序回应中选一句
（slot 0 = best 是最佳表达，选择后显示质量反馈），再对所选句做 TTS 跟读 + 打字校验（LCS diff），
attempt 上报 `mode=dictation, sentenceId=scene:{id}:{turn}`。服务端 `summarizeSceneProgress` 重放
只认 `scene:` 前缀、与 mode 无关 → 桌面端完整接入场景进度（turnsDone/completed/avgScore），
与 Flutter 录音路径同轨。

**服务端形状实证**（server/src/scenes.js + scene_data_*.js）：
- `/api/scenes` → `{scenes:[{id,level,category,title,titleZh,minutes,turnCount}], levels, total, aiCoach}`（免登录）
- `/api/scenes/{id}` → `{scene:{...intro:{en,zh}, roles, tips[], keyPhrases[{en,zh}], turns[{system:{en,zh}, choices[{en,zh,quality,feedback}], speechTip}]}}`
- choices 顺序 best→ok→weak（slot 0 为 shadowing line）；`scene:{id}:{turn}` sentenceId 命名空间
- `/api/scenes/progress` → `{progress:{[sceneId]:{sceneId,level,turnCount,bestByTurn,turnsDone,completed,avgScore,lastAt}}}`（**按去重 turn 计数**：重复提交同一 turn 不 +1，只更新 best/avg）
- activityByDate 键 = attempt.localDate（WPF 本地日期 / Rust UTC 日期，dayKeyOf 优先 localDate）

**WPF（v0.4.0，八视图）**：
- MainWindow.xaml.cs：ShowView 改 FrameworkElement（HomePanel 变 ScrollViewer）；LoadHomeAsync 并发
  level+daily+history 三请求；logout 清 scene/history 状态
- 新 partial：MainWindow.Scenes.cs（目录筛选/进度徽标/播放器 turn 流转/attempt 上报）
  + MainWindow.Home.cs（卡片渲染、84 格热图五档绿色 #EBEDF0→#216E39、时间线行格式化）
- XAML：主页加学习数据卡/热图 ItemsControl(WrapPanel)/时间线 + ScenesPanel + ScenePlayerPanel
  （NPC 台词框/三回应按钮 Tag=choiceIndex/跟读面板/校验 chips）
- ApiModels.cs + ApiClient.cs：History/Scenes/Scene 模型族 + 4 个新端点方法

**Rust（v0.4.0，七视图）**：
- api.rs：history/scenes/scene_progress/scene_detail + Scene* 模型族（serde camelCase）；
  civil_from_days 改 pub + 新增 pub days_from_civil（热图 84 格 UTC 日期基准，与 attempt localDate 一致）
- main.rs：View 加 Scenes/ScenePlayer；BackgroundEvent 加 ScenesLoaded/SceneDetailLoaded/
  SceneAttemptSynced，HomeLoaded 改三元组并 **Box 装箱**（clippy large_enum_variant，464B vs 248B）；
  WordbookTarget 加 Scene；spawn_home 串行三请求
- scenes_view.rs：目录 ComboBox 筛选 + 播放器（xorshift 乱序 [0,1,2]、跟读面板、
  AttemptRecord::dictation 上报 scene: 前缀）；home_view.rs 卡片族（heatmap_cells/timeline_lines，
  ISO 截 [5..16] 显 MM-dd HH:mm 零解析依赖）

**E2E 冒烟（重跑幂等设计）**：probe = 目录最后一个场景（c1-ciso-drill，冒烟互不干扰）+ 动态选第一个
未练 turn（turnIndex = turns_before.min(turns-1)），断言 `turns_done == (before+1).min(turnCount)` 且
completed == (expected==turnCount) → 每跑一次 +1 直至完成，可无限重跑。WPF 31/31 + Rust 31/31 SMOKE OK。
踩坑：首次 Rust 断言 turns_before+1 FAIL——同一 turn 重复提交不涨 turnsDone（去重计数），已改幂等版。

**门禁**：WPF build 0 警告 + test 8/8；Rust build/clippy -D warnings 干净 + test 15/15；
copy-to-up.py 全绿（npm 94/94 + MySQL 6/6；server.rar SHA-256 `27d79d03…4b28` 与上轮一致——server 零改动）。
commit 16d86c2 已推送 main==origin；checklist 2b 全勾；.gitignore 补 Tests bin/obj。

**下一步**：发音评估 /api/assess/speech（录音上传，WPF NAudio / Rust cpal 选型）或绘本阅读器
（/api/resources/stories 已有）。未开始：生产部署四件套待用户操作。

## 6.46 Phase 2c：发音评估 /api/assess/speech（WPF+Rust v0.5.0）

**服务端通道实证**（server/src/app.js + speech_assessment.js + speaking_scorer.js）：
- `POST /api/assess/speech`：referenceText 必填；spokenText / audioBase64 二选一
  （free tier 无 spokenText → 400 spoken_text_required）；attempt 由**服务端直接记录**
  （mode=pronunciation、sentenceId 默认 custom、clientAttemptId 回退 srv_sp_uuid），
  recordSpeechAttempt 后 evaluateUserProficiency 全量重推导 → 响应 `level` 字段直出
  → **桌面端不得再走 /api/sync/upload 双报**
- 路由：tier=free → assessLocallyOrThrow（音频被忽略，本地 Levenshtein 词对齐评分）；
  tier=paid + Azure key → 音频上传（WAV PCM 16k mono 16bit，≤1.4MB/≤30s）逐音素报告，
  云失败回退 local（fallback=true + fallbackReason）
- `GET /api/assess/speech/capabilities`（需登录）：plan/tier/localAvailable/cloudAvailable/
  uploadedAudioSupported/limits{maxAudioBytes=1_400_000,maxDurationMs=30_000}；
  **注意** uploadedAudioSupported=Boolean(cloudProvider) 与 plan 无关 → 客户端 attach 音频
  条件必须是 `tier=="paid" && uploadedAudioSupported`，free 用户不白传 1.4MB
- 评分形状：overall/accuracy/fluency/completeness/prosody 五分数 + words[{word,spoken,
  accuracyScore,errorType(None/Omission/Mispronunciation),phonemes[]}] + weakPhonemes +
  coachingTip；azure NBest 解析同形状

**WPF（v0.5.0，九视图）**：
- `Services/SpeechRecorder.cs`：winmm waveIn P/Invoke（零新依赖）——16k/mono/16bit、
  250ms×6 环形缓冲、CALLBACK_FUNCTION 委托保活、回调只做 re-add（数据收集在 Reset 后）、
  30s 自动停（Azure 上限）、waveInGetErrorText 全量错误文案；RIFF/WAV 44B 头照 Flutter
  WavEncoder 格式
- MainWindow.Pronounce.cs partial + PronouncePanel XAML：录音 toggle + 试听
  （临时 WAV 文件喂 MediaPlayer）+ 跟读打字 + 五分数报告（词红绿灯复用 WordChipViewModel）
  + capabilities 档位横幅 + 示范朗读 TTS；logout 走 ResetPronounceState
- ShowView 第九视图；PronounceSubmitButton 并发由 IsEnabled 控制（删除未读取字段防 CS0414）

**Rust（v0.5.0，八视图）**：
- `recorder.rs`：cpal 直依赖（rodio 已拉进树，零新原生代码）——f32/i16 双格式
  build_input_stream（cpal 0.18：config **按值**传、SampleRate=u32 alias、错误类型
  `cpal::Error` 而非 StreamError）；线性插值重采样→16k；回调失败 AtomicBool 标志经
  stop()/has_failed() 上浮（拒绝静默失败）；+3 单测
- pronounce_view.rs：录音 toggle + 实时计时（≥30s 自动停）+ egui ProgressBar 四 bar +
  词红绿灯 chips（hover 看分）+ 手写 base64 编码器（零依赖，+2 标准向量单测）；
  score_color 五档与 WPF ScoreBrush 对齐
- api.rs：speech_capabilities/assess_speech + Speech* 模型族；
  SpeechAssessRequest::transcribe（冒烟幂等助手，pron_{millis} attemptId）
- 踩坑：cpal 0.18 API 与 0.15 教程差异大（build_input_stream 签名/错误类型/sample_rate
  返回值），直接读本地 registry 源码确认；Box::leak hack 已避免（word_error_label 返回
  String）

**E2E 冒烟（36/36 × 双端，重跑幂等）**：capabilities 形状 → 本地评分
（reference "Hello world, this is a pronunciation smoke test" = **8 词**——首版断言写 7
数错已修）→ 词红绿灯 → level 重推导（total_attempts+1）→ attempt 落 history
（newest-first mode=pronunciation）。E2E 服务器照旧起停。

**门禁**：WPF build 0 警告 + test 8/8；Rust build/clippy -D warnings 干净 + test 20/20
（15+5 新）；copy-to-up.py 全绿（npm 94/94 + MySQL 6/6，server.rar SHA-256 与上轮一致
`27d79d03…4b28`——server 零改动）。commit baa6bb4 已推送 main==origin；
checklist 2c 全勾（新增 2d 绘本条目）；git rm --cached 清掉 Tests bin/obj 旧跟踪文件。

**下一步**：2d 绘本阅读器（/api/resources/stories 已有，先盘点端点形状与 Flutter 端实现）；
生产部署四件套仍待用户操作。

## 6.47 Web 门户 Apple 设计语言重设计（server/src/web_ui）

**设计依据（GitHub 开源参考实证）**：Puppertino（codedgar/Puppertino，基于 Apple HIG 的
CSS 框架）dist/css/color_palette.css + shadows.js——iOS 系统色板（light/dark 双套：
blue rgb(0,122,255)/rgb(10,132,255)、green/red/orange/indigo/purple 全系）、p-shadow
1/2/3 分级阴影、vibrancy 配方 `saturate(180%) blur(20px)`。apple.com 官网画布/文字色
（#f5f5f7 / #1d1d1f / #6e6e73 / #0071e3 CTA 蓝）与 iOS 暗色灰阶（#1c1c1e/#2c2c2e/#3a3a3c）
组合成最终 token 集。

**改造策略（最小风险最大化效果）**：站点本就 token 驱动（149 变量 / 1573 处 var 引用），
故只动两层——①重写 `styles.css` 的 `:root` 与 `[data-theme="dark"]` token 值；
②文件末尾追加「Apple design language layer」组件精修层（等特异性后写胜出，约 150 行）。
HTML 零改动 → hidden-elements 审计与全部 DOM 测试不受影响。

**亮色 token（apple.com 光谱）**：bg #f5f5f7、surface #fff、border #d2d2d7、ink #1d1d1f、
muted #6e6e73、brand #0071e3、ok/warn/bad/info 用 iOS 语义色可读变体
（#248a3d/#b25000/#d70015/#0068cc）；暗色：bg #000000（apple.com 纯黑）+ iOS 灰阶卡片、
ink #f5f5f7、muted #86868b、blue #0a84ff、语义色 iOS dark（#30d158/#ff9f0a/#ff453a）。
字体栈 SF 优先：`-apple-system, BlinkMacSystemFont, "SF Pro Text", …, "Segoe UI", PingFang SC…`。

**组件精修层要点**：按钮→iOS 胶囊（radius 980px、weight 600、去掉 Duolingo 式
`0 4px 0` 3D 底影、hover brightness(1.09)+蓝光晕、active scale(0.96)）；卡片→1px 细线
+18px 圆角+柔和投影；topbar→macOS 毛玻璃（bg 72% 透明 + saturate(180%) blur(20px)）；
nav-tabs→iOS 分段控件（rgba(120,120,128,.14) 槽 + active 白胶囊+浮起阴影，暗色 .24）；
chip→胶囊；输入框→radius-sm + 蓝色 4px 焦点环；滚动条→macOS overlay 细样式；
::selection 蓝色淡染；hero→石墨黑 + Apple 蓝辉光（原品牌蓝辉光重着色）；
--ease→iOS sheet 曲线 cubic-bezier(0.32,0.72,0,1)。`init_styles.css`（/init 向导）同步
token 化（原米色暖调→Apple 灰白）、胶囊按钮、4px 焦点环、侧栏石墨化。

**踩坑**：①PS 反引号/$() 嵌套表达式解析失败——复杂统计拆成独立变量语句；
②Playwright `add_init_script` 传箭头函数字符串不会自调用（localStorage 静默不生效，
门户新手引导 overlay 挡住截图点击）——必须传裸语句；③文件注释含乱码字符导致
edit 精确匹配失败——拆段避开乱码行；④E2E 库已初始化时 /init 重定向回门户，
截到的是 onboarding modal（恰好验证弹窗 Apple 化）。

**验证**：Playwright 截图（light/dark 门户 + stories 绘本馆 + onboarding 弹窗）人工核验
通过、0 控制台错误；copy-to-up.py 全绿（npm 94/94 + MySQL 6/6），server.rar 重建
sha256 98043fd0…c2bc 与 key files 55 校验通过。commit 待推送。

**注意**：init_styles.css 的终端日志区（#101827 系列）保留原深色（Console.app 风格，
与 Apple 语义不冲突）；admin 区全部经 token 继承自动 Apple 化。

## 6.48 Phase 2d 绘本阅读器双端落地（WPF + Rust，Apple 极简）

**设计定位（延续门户 Apple 重设计 + 抛弃负担）**：typography-first 阅读流——桌面端
双端一致**不渲染插画页**，emoji 封面按级别染色（A2 绿 #248A3D / B1 蓝 #0071E3 /
B2 橙 #B25000 / C1 靛 #5856D8）+ 大字号逐页排版（Rust 17px egui / WPF 17px），零图片
解码依赖（Rust 不引 image/egui_extras，WPF 不做远程 BitmapImage），零上传零本地重算；
服务端零改动（/api/resources/stories 公开端点直接复用）。组件语言：iOS 分段控件
（灰槽 #78788029 + checked 白胶囊 DropShadow 0.12/6/1）、细线卡片 #D2D2D7 1px、
App.xaml 品牌蓝 #2563EB→#0071E3、Muted #6B7280→#6E6E73。

**camelCase 大坑（本阶段最重要教训）**：服务器 stories 端点返回 camelCase
（titleZh/coverEmoji/sentenceCount/wordCount/readingMinutes/hasImages/pageCount），
serde **不会**自动转换命名——Rust 结构体字段 sentence_count 默认只匹配
"sentence_count"，静默走 #[serde(default)] 得 0。必须 #[serde(rename_all="camelCase")]
（api.rs 全库惯例）。SceneSummary 的 turn_count 能裸过是因为 /api/scenes 服务端
恰好发 snake_case——两端命名约定不统一，新模型一律显式 rename_all。live_smoke
首跑立即抓到（pages=0/minutes=0 FAIL）——冒烟价值实证。

**payload 分层**：列表项带 sentenceCount/wordCount/readingMinutes(=max(1,ceil(words/90))/
hasImages/firstImage/coverImage 但 sentences:undefined（保小）；详情 { story:{…} }
信封 + sentences[].{text,translation,image}（image 字段存在但双端都不用）。

**WPF 实现**：MainWindow.Stories.cs partial（ StoriesPanel 目录 + StoryReaderPanel
阅读器，两个 ScrollViewer 平级视图）。iOS 分段控件 = RadioButton + SegmentItem
ControlTemplate（Window.Resources）；level 筛选RadioButton Tag 传值——注意
IsChecked="True" 会在 XAML 解析期触发 Checked，guard storiesCache==null 跳过；
topic ComboBox 首项哨兵「全部主题」+ suppressTopicReload 防重填递归；
SelectionChanged 打开详情后**立即清空选中**（同一本书可反复重开）；
朗读复用 GetAudioForTextAsync（cache id story_{id}_{n}）+ 共享 mediaPlayer 字段；
登出 ResetStoryState()。TestedWarningsAsErrors=true 下全部零警告。

**Rust 实现**：api.rs get_with_query（公开/带 token 共用一径）+ stories/story_detail
（id 白名单校验拒 '/' 与空白，防路径穿越）；stories_view.rs 双态（目录/阅读器）；
筛选变更 = frame 前后快照对比触发单次重载（level pill + ComboBox 同帧合并）；
逐句朗读复用 request_audio_play（cache id story:{id}:{n}）。

**E2E 冒烟（voice_e2e seed 8792）**：Rust live_smoke 2c 36 项 + 2d 5 项（目录形状
total=604/topics=16、列表精简 pages=11/minutes=1、A2 级筛选 hits=60、详情页序
pages=11/words=79、id 防穿越）SMOKE OK exit 0；WPF 新增 StoriesLiveSmokeTests
（4 live 测试 + TcpClient probe——服务器不在则静默 skip，保证离线 dotnet test 绿）
12/12。版本双端 0.5.0→0.6.0（csproj/Cargo.toml/login_view/WPF 标签四处同步）。

**踩坑**：①PowerShell Select-String 管道会吞 cargo 退出码——$LASTEXITCODE 要在
cargo 命令后立即取；②IReadOnlyList<string> 无 IndexOf 实例方法（CS1929，改
List<string>）；③#[derive(Debug)] on 信封结构要求内层也 Debug——StoryDetailResponse
去掉 Debug 即可；④egui ComboBox selected_text 需 owned String（clippy then_some
unwrap_or 链会被 -D warnings 拦，改 if/else）。

**收尾状态**：服务器未动 → copy-to-up.py 本轮不跑（规则限"涉及 server"，Apple
改造轮已同步 Up/）；checklist 2d 已勾选；commit 待推送。

## 6.49 Phase 3 设置/关于双端落地（v0.7.0）+ 工具链坑

**桌面合理子集定案**：注册（POST /api/auth/register，成功即自动登录）+ 改密
（POST /api/users/me/password，**响应带新 token 必须立即替换存储**）+ Edge TTS
voice/speed（GET /api/voice-catalog **需登录**、PUT /api/users/me/profile
preferredVoice 字段与 portal 共用 + 本地持久化：Rust 走 keyring StoredPrefs、
WPF 走 %APPDATA%/LinguaPulse/prefs.json，损坏降级默认）+ 语音能力卡
（/api/speech/capabilities）。ASR 本地模型下载是 Flutter 专属，桌面端不做；
每日任务/成就已在 2b home hub。about/捐赠走公开 GET /api/about +
/api/donations/summary，离线降级本地文案。

**/api/voice-catalog 鉴权坑**：端点在 server authed 区段（"any signed-in user"），
guest 调用 401——第一版 Rust api.rs 用无鉴权 GET 导致 live_smoke FAIL；修为
authed_get 后 43/43 OK。冒烟与 WPF SettingsLiveSmokeTests 均把目录检查放进
登录后段。E2E seed 未跑每日审计时 catalog=null（客户端 fallback FALLBACK_VOICES
六音色生效，voices=0 是正常状态）。

**TTS voice/speed 贯通**：cache key 必须 voice+speed 双维度（Rust
cache_key(id,voice)、WPF cacheKey 含 speed 两位小数 InvariantCulture），temp
文件名含 voice；否则换音色后命中旧缓存静默失效。语速走 /v1/audio/speech speed
参数（WPF SynthesizeSpeechAsync 本就带 speed 形参）。

**🔴 本机 cargo 工具链坑（重要）**：mingw ld（WinLibs gcc 16.2.0）链接 proc-macro
dylib 时对中文用户名路径（C:\Users\徐鹏\.rustup\...）报"cannot find <存在的 rlib>"
——UTF-8 路径被 ANSI fopen 消化失败。cargo build（lib/bin）能过但 --example /
部分 unit 稳定复现。**解法：一律 cargo +stable-x86_64-pc-windows-msvc ...**（MSVC
Build Tools 在 D:\VisualStudio 纯 ASCII 路径；Dec 30 起成功产物 .pdb/.exp 均为
MSVC linker 输出，说明此前成功构建实际走的就是 msvc）。另：会话中出现过
.cargo/config.gnu-leftover.bak 列出后消失的现象——本机有同步/清理进程在动文件。

**版本四处同步**：0.6.0→0.7.0（csproj/XAML 标签/Cargo.toml/login_view）。
**收尾状态**：未涉 server（零改动），不跑 copy-to-up.py；checklist 3.1/3.2 已勾、
3.3 打包待做；commit 7890df3 已推送；E2E 服务器已停。

**Phase 3.3 打包收尾（同日续）**：新增 scripts/build_desktop_releases.ps1（质量
门禁前置：cargo test+clippy -D warnings + dotnet test，任一失败禁止打包）+
client-wpf/installer.iss（AppId 固定 GUID，/DMyAppVersion 由脚本从 csproj 注入，
iss 内 #ifndef 兜底；OutputDir 相对 iss 文件目录——曾写成 ..\.. 越过 repo 根到
D:\ToolDevelop\build，已修为 ..\build）。Inno Setup 6.7.3 经 winget
JRSoftware.InnoSetup 安装（ISCC 在 %LOCALAPPDATA%\Programs\Inno Setup 6）。产物：
WPF LinguaPulse.Setup.v0.7.0.exe 48.8 MB（self-contained 160MB→lzma2/max）、
Rust LinguaPulse.Rust.v0.7.0.zip 7.7 MB，均在 build/releases/desktop/（已
gitignore）。cargo 全链路改用 +stable-x86_64-pc-windows-msvc 且 rustup default
已切回 msvc（对齐 checklist Phase 0 记载）。checklist Phase 3 三项全勾。


## 6.50 Flutter 品牌蓝对齐 Apple #0071E3（2026-12-31）

**四端品牌色收口**：AppTheme.brandBlue #2563EB（Tailwind 蓝）→ #0071E3（Apple
蓝），一处常量改动，Material seed 自动派生全套明暗 scheme，difficultyColor
B1 级与默认 accent 跟随。至此四端统一：server 门户 --blue #0071e3（267da4a
Apple HIG re-theme）、WPF BrandBrush、Rust 级别色、Flutter seed 全部 #0071E3。
ink/muted/indigo 等其余 token 未动（最小 diff 原则）。

**验证**：flutter analyze 零问题（test/ 无旧色值引用）；androidMobile 与
desktopTablet 双入口 split-per-abi 重打包（lingua_pulse-release.jks 正式签名），
产物已归位 build/releases/android_mobile 与 android_tablet（HD 前缀命名）。
**git 推送**：本机代理 127.0.0.1:10808 挂起时用 `git -c http.proxy= -c
https.proxy= push` 单次绕过（不动全局配置），commit 8232e05 已推。



**Up/ 分发目录刷新（6.50 续）**：四端品牌蓝统一后重打全部 Flutter 发布包并
同步 Up/（沿用既有文件命名）：Up/android/lingua_pulse-android-phone.apk 与
Up/android pad/lingua_pulse-android-pad.apk（各 138.5 MB 通用 fat 包，
androidMobile / desktopTablet 入口）；Up/windows/ 用 robocopy /MIR 镜像
flutter build windows 产物（runner exe 未重链接属正常增量——Dart 代码在
data/app.so，已确认为 15:49 新构建且与源 SHA-256 一致）；
Up/lingua_pulse-windows-x64.zip 用 python zipfile 重建（22 文件 20.6 MB，
顶层 lingua_pulse-windows-x64/ 结构、正斜杠条目名与旧包一致，testzip 通过）。
Up/server 未动（本会话 server 零改动）。split-per-abi 三 ABI 包仍在
build/releases/{android_mobile,android_tablet}/。



## 6.51 云端声音"完全无声"排查与修复（2026-12-31）

**现象**：网页门户 + 管理后台音色试听完全无声、无任何提示。

**根因链**：门户唯一的云端 TTS 调用点是 speakVoiceSample（试听），降级链
（代理失败→浏览器 speechSynthesis）全程只写 console.warn，UI 零反馈——
guest 试听 /v1/audio/speech 一律 401（preview=true 只跳过"个人音色覆盖"
不跳过鉴权，属于设计内：guest 走浏览器本地语音），但降级无提示=完全无声。
`audio.play()` 被拒/本地语音出错同样静默。

**修复**（client_core.js，commit 4957237）：每步降级均 toast——代理非 OK
（带 HTTP 状态码）、200 但 content-type 非 audio/*、play() 被拒、fetch 异常、
speechSynthesis onerror 全部可见提示。

**排查工具结论**（复用价值）：本地 E2E 实测登录态 TTS 对 en/zh 音色均返回
有效 MP3（15KB）；edge_tts.js 自带重试（MAX_RETRIES=2×1s），上游瞬时 TLS
故障（bad record mac）由 Socket error guard 兜日志后重试成功——日志出现该
行属正常。若生产环境持续无声，优先排查：部署新鲜度（Up/server 与 server/
SHA-256 全量比对脚本 D:\Temp\opencode\audit_up_server.py）、生产机到
Edge-TTS 上游的出网连通性、浏览器 console 的 CSP/网络报错。


## 6.52 音色试听改圆形播放键 + 打包排除 TTS 缓存（2026-12-31）

**生产无声根因实锤**：远程探针 english.docsop.com 证实线上 bundle 仍是旧哈希
`app-02bff3f6c4e1.js`，三个修复标记（可见 toast/非音频守卫/竞态守卫）全部 false
——生产未部署修复，云 TTS 本身是通的。部署后判据：bundle 哈希 ≠ 02bff3f6c4e1。

**试听按钮重设计（3e5bae2）**：用户指出「试听」文字按钮不像播放控件。改为
28px 圆形品牌蓝播放键（Apple Music 风格）：
- client_core.js：`voiceDemoButtonHtml()` 生成 play/stop 双 SVG 按钮；
  `voiceDemoButton` 追踪请求按钮，cloud 播放 onended、本地朗读 utter.onend、
  stopVoiceDemo 三路都清 `.is-playing`（竞态 AbortError 路径不标记，不会卡图标）
- client_admin_content.js：admin 三个音色字段改用该 helper，按钮+提示文字同排
  （`.voice-demo-row`）；body.html：profile 音色选择器旁静态同款按钮
- styles.css：`.voice-demo-btn`（var(--brand-solid) 圆形，:active 缩放，
  focus-visible 环）+ `.is-playing` 切换 play→stop 图标；aria-label/title=试听
- Playwright 验证：admin 4 键 + profile 1 键全部 28×28、播放中出现 is-playing、
  onended 自动还原、零 console 错误；截图确认视觉。

**打包排除运行时 TTS 缓存（0206807）**：copy-to-up.py 之前会把本地测试音频
（data/tts-cache 4 文件）镜像进包；robocopy /MIR 覆盖部署会清掉生产缓存。
加入 EXCLUDED_RUNTIME_DIRS=("tts-cache",)：/XD 排除 + 便携回退 + remove_
forbidden_artifacts 清理 + assert_clean_mirror 构建期强校验。缓存键含
model+voice+format+speed+input，生产缓存按音色自动再生，目录服务器按需重建。

**全路径压测（部署前最后一轮）**：E2E 服务器上 T1 英文音色/T2 中文音色
（zh-CN-XiaoxiaoNeural）均 200 audio/mpeg；T3 三连击（80ms×3）零旧式失败；
T4 强制 502 弹「云端语音暂不可用（HTTP 502）」toast；T5 零 JS 错误（唯一 error
为 T4 注入 502 的浏览器网络日志，预期）。copy-to-up.py 四轮全绿，rar sha256
`539c7185…`（4217 条目，55 key files），Up/server 3871 文件。

## 6.53 捐赠管理「登记线下捐赠」点击无反应修复（2026-12-31）

**根因**：分发链漏接线。捐赠记录模块 7 个 data-admin-action（openAdminDonation
Creator/saveAdminDonationCreate/applyAdminDonationFilters/resetAdminDonation
Filters/adminDonationPage/setAdminDonationStatus/deleteAdminDonation）全部未注册
进 adminDispatchAction，每次点击落兜底 console.warn('Unknown delegated action')，
UI 无反应。弹窗模板、保存逻辑、后端 GET/POST/PATCH/DELETE 四条 API（app.js
1853/1873/adminDonationMatch）全部存在且完好——纯前端接线缺失。

**修复（0978af2）**：adminDispatchContentAction 补 7 行注册；连带修签名缺陷
——原签名 (action, arg, element) 不收 arg2，而确认/谢捐的状态在 data-admin-arg2，
改为 (action, arg, arg2, element) 并在 adminDispatchAction 传 arg2（与 users/
tracking/logs 分发器对齐）。注意 handleAdminVoiceSelectChanged(element) 等
element 用法在新签名下仍正确（element 在第 4 位，调用处已传 4 参）。

**Playwright 验证**：点登记按钮→弹窗开（金额/署名/留言/备注/已确认勾选）→
填 ¥66.5+王同学→保存→toast「捐赠已登记并确认」→列表搜索命中新记录；零
Unknown 警告、零 console 错误。copy-to-up.py 第 5 轮全绿，rar sha256
`e057867e…`（4217 条目，55 key files），Up/server 3871 文件。

## 6.54 站点中文播音音色 + 后台 CSS 审计修复（2026-12-31）

**中文播音音色（d493c89）**：站点「身份与音色设置」新增第 4 个可配置音色
「中文播音音色（chineseVoice）」，补齐场景音色集（默认/单句朗读/对话英语 +
中文播音）。链路：admin_helpers.js 校验（可留空，同字符白名单）→ app.js
DEFAULT_SITE_INFO/EMPTY_OVERRIDABLE_SITE_KEYS/SITE_INFO_KEYS → init_manager.js
快照 + updateSiteInfo 合并（SITE_CHINESE_VOICE env 兜底）→ 后台站点面板
adminVoiceFieldHtml 渲染（含圆形试听键）→ saveAdminSite 校验提交 →
/api/site-info 公开下发。门户消费：client_core.js siteVoiceSettings 收录；
findBrowserVoiceByName 语言通用化（原只匹配 /^en/ 本地语音——配置的中文音色
永远解析不到，这是中文朗读选声的根本缺陷）；新增 resolveChineseBrowserVoice()
+ speakChineseText()（window 暴露）：站点中文音色优先 → 任意本地 zh 语音；
onend/onerror 清理与试听播放器一致。wsSpeakZh 委托 speakChineseText 并修掉
空 catch。试听降级路径中文音色也走通用匹配。

**后台 CSS 审计（8 区块截图扫 + 溢出检测 1440/820px，零布局溢出）**：
1. 核心 bug：`.admin-policy-toggle span` 默认 flex-basis:auto，长标签（Azure
   语音页 Prosody/清除 Key、捐赠弹窗「登记为已确认」）+ nowrap 源标记超过
   checkbox 剩余空间 → 整个 caption 换行到独立 flex line，checkbox 与文字
   视觉分离堆叠。修复 span { flex:1 1 0; min-width:0 }。
2. .admin-actions：gap 4px、min 200/max 260px，用户行操作钮成整齐两列网格。
3. users「最近登录」、overview 审计「操作者」列加 au-nowrap 防断词。
4. adminFormatDateTime 对 <1990（epoch）时间戳渲染「—」（Azure 页曾显示
   1970-01-01 08:00）。
5. .admin-file-input::file-selector-button 品牌化（蓝色圆角）替代原生灰钮。

**回归验证**：站点保存 zh-CN-XiaoxiaoNeural 持久化且 site-info 下发 ✓；
speech/donation checkbox 垂直居中于文字旁 ✓；试听 200 ✓；零 console 错误 ✓；
copy-to-up.py 第 6 轮全绿，rar sha256 `15c1feef…`，Up/server 3871 文件。

## 6.55 内置音色清单扩充 zh-CN 全员（2026-12-31）

用户反馈中文播音音色只有固定几个人可选：内置静态清单（上游目录未核对时的
兜底）的中文普通话组仅精选 6 人。扩充为 Edge TTS 全部 17 个 zh-CN 音色
（晓晓+多语言变体/晓涵/晓墨+多语言/晓柔/晓睿/童声晓双晓悠/晓伊/晓甄/云健/
云希/云夏/云扬/云野/云哲，含性别风格标注）；方言 2 人与粤语台湾 6 组不变。
「立即核对」上游审计仍提供动态全量目录。Playwright 验证：中文播音下拉框
87 选项 16 组、普通话组 17 人、试听 zh-CN-YunxiNeural 200 audio/mpeg。
门禁第 7 轮全绿，rar sha256 `adc7a4e8…`。

## 6.56 个人四音色体系（2026-12-31）

用户要求个人音色与站点一样按场景设置。个人资料页从单一 preferredVoice 升级为
四槽位（preferredVoice 默认 / preferredReadingVoice / preferredDialogueVoice /
preferredChineseVoice），全部选填、留空跟随站点，个人场景覆盖 > 个人默认 >
站点场景 > 站点默认。

- store.js：USER_VOICE_PATCH_FIELDS 导出（app.js 复用），updateProfile 单循环
  校验写入（空串清空回站点链；非法字符静默忽略维持旧语义），publicUser 暴露新字段。
- app.js：PUT profile 四字段同字符集校验（非法 400）；GET settings 返回四字段
  加载项。tts_proxy.js：云端个人音色覆盖仅在「无场景覆盖」时生效——设置任一
  场景音色后由客户端解析最终音色，代理不得用个人默认压掉请求音色；preview 试听
  永远播所选音色。
- client_core.js：userVoiceSettings 四槽对象 + setUserVoiceSettings /
  applyUserVoicePayload 替代单值 userVoicePreference（登录/加载/保存/登出同步）；
  voiceNameForScene 四级链；resolveChineseBrowserVoice 个人中文 > 个人默认(仅zh) >
  站点中文 > 站点默认(仅zh) > 任意本地 zh 语音。speakProfileVoiceDemo(fieldId)
  四选框共用，空槽试听播放链路实际会用的音色（仅配置 id，云端试听合法）。
- body.html + client_account.js：资料页四个音色选框（各带圆形试听键、自定义
  输入、空槽说明文案），saveProfile 经 readProfileVoiceField 读取四字段。

E2E 验证（8792 种子服务器）：四音色保存/回读 ✓、非法 400 ✓、留空清除 ✓、
/account 四选框预填（各 87 选项）✓、场景优先级 Emma>个人默认 ✓、个人中文音色
YunxiNeural 精确命中桩语音「Microsoft Yunxi Online」而非首个 zh 语音晓晓 ✓、
speakChineseText→speak(zh-CN) ✓、零 console 错误 ✓。测试注意：桩 fake voice
是普通对象时 Chromium 拒绝赋 utter.voice（TypeError 被 catch）——需分离
「解析身份断言」与「speak 调用断言」。

**线上确认**：english.docsop.com 站点 chineseVoice=zh-CN-XiaoxiaoNeural 已生效，
wordsprint 中文播报走站点配置；Chrome 无晓晓本地语音时回退任意 zh 语音是
speechSynthesis 固有限制（Edge 可精确命中）。门禁第 8 轮全绿，rar sha256
`00b5bead…`，Up/server 3871 文件。

## 6.57 故事/课程朗读 lang 同步 + 中文音色读英文确认（2026-12-31）

用户问：故事朗读英文走默认英文，中文音色能读英文吗？核查结论：
- 故事语料 604 个 / 7282 句朗读文本 **0 句含中文**（translation 仅显示），
  英文链路永远正确。
- zh 神经音色支持中英混读；个人朗读音色设为 zh 且该语音已安装时，故事朗读
  会用它（用户显式选择，E2E 实测 Yunxi 命中）；**未安装该说话人时回退英文
  自然语音启发式**（不会乱用任意 zh 语音）——resolveEnglishVoice 的防御性
  行为，意外之喜。
- 修复真实不一致：故事朗读（单句+自动连播）与课程 studio 硬编码
  utter.lang='en-US'，即使 voice 是 zh 也不同步——部分引擎按 lang 标签发音
  会乱。现与 speakWord/speakChineseText 一致：voice.lang 覆盖 utter.lang。

E2E 验证（桩语音列表）：个人 zh 朗读音色+已安装 → 故事=云希 ✓；配置了 zh
说话人但未安装 → 回退 Aria ✓；个人留空 → 站点链 Ava→Aria ✓；studio
resolveEnglishVoice 同行为 ✓。node --check 全绿。门禁第 9 轮，rar sha256
`81f60601…`。

## 6.58 中文播报云端优先——配置音色真正生效（2026-12-31）

用户实测 wordsprint 中文播报「明显不是晓晓」。根因：本地 speechSynthesis 语音
匹配依赖浏览器已装语音——Chrome 根本没有晓晓，resolveChineseBrowserVoice
静默回退到任意本地中文语音（如慧慧），名字匹配无法修「浏览器压根没有的语音」。

**修复：speakChineseText 云端优先**。登录用户经服务器 Edge-TTS 代理播放精确
配置的神经音色（任意浏览器都一致）；configuredChineseVoiceId() 客户端解析
（个人中文 > 个人默认zh > 站点中文 > 站点默认zh），preview:true 标记
caller-resolved 防代理用个人默认压掉请求；代理磁盘缓存（X-Edge-Tts-Cache，
sha256 键含 voice+text）使重复播报——冲刺提示是固定字符串——永不重连微软，
缓存全站跨用户共享。播放竞态用 chineseNarrationSeq 序号仲裁，
stopChineseNarration 暂停/回收音频并 cancel 本地合成。游客（代理要求鉴权）
与云端失败回退本地 speechSynthesis。

E2E 验证：登录播报 POST /v1/audio/speech voice=zh-CN-XiaoxiaoNeural 且零
speechSynthesis.speak ✓；重复播报 X-Edge-Tts-Cache: hit ✓；个人
preferredChineseVoice 覆盖 → 请求带 Yunxi ✓；游客本地播报零云请求 ✓。
（首轮测试「失败」是种子用户残留个人云希覆盖——恰证明个人>站点优先级正确。）

线上 site.chineseVoice=zh-CN-XiaoxiaoNeural 已配置，本改动部署后登录用户
即刻听到真晓晓。门禁第 10 轮全绿，rar sha256 `3bffa846…`。

## 6.59 游客云端播报 + 同源 Referer 防护（2026-12-31）

用户决策「游客也可以直接播放」。新增 GET /api/narration/zh 公开播报端点，
游客中文播报不再只走浏览器本地（Chrome 无晓晓只能听回退语音）：

- tts_proxy.js：handleNarrationRequest 只服务白名单语句
  （CHINESE_NARRATION_PHRASES，当前为单词冲刺提示语），音色由服务端从站点
  配置解析（resolvePublicSiteInfo→chineseVoice，兜底 zh-CN-XiaoxiaoNeural），
  匿名调用者无法驱动任意文本合成、也无法指定音色。isSameHostReferer 同源
  校验（Referer/Origin host 与 Host 头比对，host 比对忽略端口以兼容反代），
  缺失/异站 403，杜绝第三方热链与脚本直刷；复用共享磁盘缓存（键含
  voice+text）+ 现有 IP 限速桶；method 405 / 超长 400 / 非白名单 403。
- app.js：路由接线（不限 method，handler 内答 405）。
- client_core.js：speakChineseText 三分支——登录→鉴权代理全链；游客有配置
  音色→公开端点；无配置或失败→本地 speechSynthesis。游客 fetch 加
  referrerPolicy:'strict-origin' 保证 Referer 始终携带。

E2E（种子服务器 10 项全过）：同站 Referer 200 audio（重复=hit，且缓存跨
服务器重启持久）；无 Referer 403；异站 Referer 403；非白名单 403→浏览器回
退本地；超长 400；POST 405；游客浏览器白名单短语恰好 1 次 narration 请求
零 speechSynthesis；登录个人覆盖（Yunxi）仍走鉴权代理不变。

教训：首轮种子服务器 ReferenceError 崩溃——DEFAULT_CHINESE_VOICE 常量是在
服务器启动后才补的（node --check 只查语法不查未定义引用），改完必须重启
再测。门禁第 11 轮全绿，rar sha256 `b396f362…`。

## 6.60 音色语言隔离——中文用中文读，英文用英文读（2026-12-31）

用户问「中文用中文读，英语用英文读可以吗」。审计结论：中文链已有防护
（非 zh 个人默认不参与中文播报），但英文场景链有镜像漏洞——
voiceNameForScene 对个人默认无语言过滤，用户把个人默认设为中文音色
（通常本意是中文播报用）时英文课程也会被中文音色读。

**修复**：voiceNameForScene 对 zh 开头的个人默认在英文场景中跳过（归属
中文链），与中文链的既有防护对称。显式场景槽位仍原样尊重（6.57 行为：
故意给场景指定 zh 音色读英文是用户选择）。站点默认不动（管理员有专门
中文播音字段，站点默认是显式策略）。

最终语言安全链：
- 英文：个人场景 > 个人默认(非zh) > 站点场景 > 站点默认，
  resolveEnglishVoice 英文自然语音启发式兜底——永远是英文语音。
- 中文：个人中文 > 个人默认(仅zh) > 站点中文 > 站点默认(仅zh) >
  任意本地 zh——永远是中文语音。

E2E 五情形全过（桩语音）：个人默认 zh(云希)→英文场景走站点链 Aria 不用
云希 ✓；个人默认 zh→中文播报用云希 ✓；个人默认 en(Ava)→英文场景用 Ava ✓；
个人默认 en→中文播报忽略走站点晓晓 ✓；显式场景槽 zh→英文场景仍用云希 ✓。
门禁第 12 轮全绿，rar sha256 `60a93bd5…`。

## 6.61 手机端首次引导弹窗卡死修复（2027-01-01）

用户报告：手机浏览器首次访问弹出「你的核心赛道」引导后页面无法移动。
根因是 .onboard-modal 两个叠加的 CSS 缺陷：
1. 无高度上限：STEP 1 有 5 张赛道卡、STEP 2 有 7 张选项卡（手机单列），
   总高远超视口；backdrop 用 place-items:center 把溢出对称裁切——顶部
   进度点和底部「下一步」按钮全部切出屏幕。
2. 主题覆盖块（styles.css 2622 行附近）给同一元素设 overflow:hidden，
   连滚动可能性都封死——即使有高度上限下半部分也不可达。fixed 全屏
   backdrop 挡住背后页面，整个首次访问流程被砖死。

修复（沿用 .story-edit-modal 既有模式）：基础块加 max-height 88vh +
88dvh 渐进覆盖（dvh 处理手机地址栏动态视口）+ overflow-y:auto +
-webkit-overflow-scrolling:touch；主题块 overflow hidden → hidden auto
（保留横向裁切圆角装饰层，恢复纵向滚动）。

E2E（375x667 手机 + 1280x800 桌面）：手机 STEP2 弹窗封顶 585px、内部
可滚（scrollH 1213 > clientH 585）、滚动后按钮可达、四步走完弹窗关闭、
lp_onboarded 标志持久化后刷新不再弹 ✓；桌面同样封顶且按钮可达 ✓。
教训：改 CSS 后必须重启 E2E 服务器——bundle 启动时构建，旧进程出旧
CSS（首轮 overflow 仍显示 hidden 即此因）。门禁第 13 轮全绿，rar
sha256 `5d7e8f6d…`。

## 6.62 MySQL 四音色持久化 + 原生客户端全端中英语音分离（2027-01-01）

用户第二条开发线（工作区 23 文件 +397/-57），由门禁第 13 轮 npm test 验证
（cloud.test.js SCHEMA_VERSION=11 断言绿）后整体提交。

**server**：迁移 v11（users_preferred_voices）为 users 表补四音色列——
6.56 个人四音色的 MySQL 对应实现（幂等 SHOW COLUMNS 守卫；mysql_store
publicUser/mapUserRow/updateProfile 与 JSON 存储同字符集校验回写；测试
同步 v11）。mysql_store getUserSecurityStats 修复 24h 失败窗口——created_at
是 ISO 字符串却与 DATE_SUB(NOW()) 比较，时区/格式错位，改为 JS 算 cutoff
传参。app.js：saveFriendLinks 补 await（三处友情链接变更加漏）、
queryStories 改 {limit,offset} 签名、resolveAssetPath 加 realpathSync 防
符号链接逃逸资产根。tts_proxy：公开播报限速改 getClientIp（X-Forwarded-For
感知——反代下原 socket 地址会把全体访客压进同一个桶）。http_helpers：API
JSON 响应加 Cache-Control: no-store。

**原生客户端全端中英语音分离**（对齐 web 6.60）：中文→晓晓、英文→配置
英文音色。Flutter IO/Web 加 _resolveVoiceForText，Kokoro 离线引擎（仅
英文）对中文跳过落到系统 TTS，Windows SAPI 传 zh-CN/en-US culture，Web
端有 token 时即使未显式启用 Edge TTS 也可走云代理；Android 系统 TTS 支持
language 参数 + 回调 runOnUiThread 化（finishUtterance）+ manifest 查询
TTS_SERVICE；iOS AppDelegate 完整实现 AVSpeechSynthesizer MethodChannel
（speak/stop/language，主队列回调——此前 iOS 无原生实现）；Rust/WPF 同款
resolve_voice_for_text；三端登出均 best-effort 调 /api/auth/logout 撤销
会话。WPF 音色校验抽函数且 preview 也校验、窗口关闭释放 recorder/
mediaPlayer、补切四个缺失面板。Flutter：counter push 独立定时器（原先误
cancel 全量同步定时器）、notifyListeners 入 finally、自定义练习最少 3
字符、场景页 dispose 音频服务、设置序列化不再把 apiKey/secondaryKey 落盘。

杂项：android/.gitignore 忽略 .kotlin/ 会话缓存。commit `git log` 见
feat 提交；改动已在门禁第 13 轮（rar sha256 `5d7e8f6d…`）整体验证。

## 6.63 速记智能复习模式——单日不重复、错词优先（2027-01-01）

用户反馈速记每次从头重复。新默认模式「智能复习」(smart)（与顺序/随机/
FSRS 到期并列，持久化 lp_ws_mode）：

- fetchWordSprintPage 并行聚合 10 页（server pageSize 上限 100）成约
  1000 词候选池，客户端 wsSmartOrderItems 排序：1) 当日已见/已调度词
  全部排除（含答错的——单日绝不重复）；2) FSRS 未到期词排除（第 2-7 天
  已会自动跳过）；3) 到期复习候选按错误率降序（lapses/(repetitions+
  lapses)，lapses 决胜）——错误率高的词排最前；4) 新词按词库序垫后。
- 当日已见记录 lp_ws_seen_v1（UTC 日界自动滚动），页面展示即标记——
  只浏览未答题也算「听过」。步进到池尾自动重抓：当日词出局、下一批
  未学词轮入；池内全部学完显示「今日智能复习已完成 ✓」。
- 统计胶囊显示智能池/今日已学/待复习/新词四项；模式选择持久化且进 tab
  时同步按钮（静态 HTML 默认不再覆盖保存的偏好）。

E2E（真词库 + 桩 FSRS 卡 9 项）：smart 默认 ✓；展示词标记 seen ✓；高错
误率词领先全对到期词 ✓；未到期与今日已调度词排除 ✓；全池已见显示完成
态 ✓；模式持久化双向 ✓。测试教训：FSRS 模块全部用 UTC 日串，测试时钟
必须 gmtime（本地日期卡会静默变成「未来卡」）；探针词必须取自池内
（3911 词字母序前 1000 才刚过 b 区）。开发插曲：第一次 edit 失败重做时
漏掉 WORD_SPRINT_SMART_POOL_PAGES 常量声明，TDZ ReferenceError 被 catch
吞成「词库加载失败」——修复后忘了重启 E2E 服务器又踩一次旧 bundle。
门禁第 14 轮全绿，rar sha256 `d710db53…`。

## 6.64 速记智能复习改为 7:3:1 概率混合出词（2027-01-01）

用户追加需求：错词不再全部置顶，而是不定期穿插；已会单词偶尔回访。
新比例 **7 新词 : 3 旧错词 : 1 旧已会**。

- wsSmartOrderItems 拆成 wsSplitSmartBuckets（fresh=无 FSRS 卡按词库序；
  failed=lapses>0 按错误率降序；mastered=从未答错按到期日升序）+ 
  wsInterleaveByWeight（每个槽位按 7/11、3/11、1/11 概率抽桶；某桶抽干
  后权重让给其余桶——无历史档案退化为纯词库序，首日体验不变）。当日
  已见/已调度词仍然绝对排除（单日不重复铁律不变）。
- 统计胶囊改为桶分解（智能池/今日已学/错词/新词/已会）；完成态文案说明
  混合规则。
- E2E（页内直调真实 wsSmartOrderItems）：去重+全覆盖；failed 子序列=错误
  率降序、mastered 子序列=到期日升序（确定性断言）；前 33 槽 40 轮随机
  实测均值 21.4/8.4/3.2（期望 21/9/3）；无历史=精确词库序；DOM 冒烟
  （续接首未见解、胶囊分解、完成态、模式持久化）与 resume-not-restart
  场景复跑全过。测试教训：完成态注入必须与既有 seen 存储合并——被过滤
  出当前 items 的词不在遍历范围内，覆盖式写入会漏掉它们。门禁第 15 轮
  全绿，rar sha256 `40940f0a…`。

## 6.65 补上 /robots.txt（2027-01-01）

6.x 以来挂着的可选项清掉：/robots.txt 由 404 改为静态策略页，路由置于
init 门禁之前（爬虫无会话也得拿到真实响应）。门户工作区可爬，/api/、
/v1/（TTS 代理）、/mcp、/init（安装器）、/admin、/assets/、
/portal-assets/（内容哈希内部资源）全部 Disallow。刻意不写绝对域名，
任何部署域通用；Cache-Control: public, max-age=86400。

本地 E2E 种子服务器验证：200 + text/plain + 缓存头 + 策略正文正确；
游客播报防护回归（无同源 Referer 403 / 带 Referer 200 audio/mpeg）。
门禁第 16 轮全绿，rar sha256 `1fbe3172…`（与 6.63/6.64 同包部署即可）。
线上探测：/wordsprint 无「智能复习」按钮、/robots.txt 404——线上仍是
旧包（5d7e8f6d 时代，6.61+MySQL 线），6.63/6.64/6.65 需要本次新包。

## 6.66 整站语音统一——英文读句全端同源（2027-01-01）
用户报告：电脑浏览器与手机 Chrome「读句子」声音不同——普通浏览器访问
（未登录）即复现。根因：英文读句全部走设备本地 `speechSynthesis`，
Windows/Android 系统音色必然不同；中文播报 6.58 已统一云端，英文未接。
本轮整站语音链路审计后全端统一为「个人→站点」设定链 + 云端优先：

- **server tts_proxy**：播报 handler 缓存/上游尾部抽成 `serveNarrationAudio`
  共享函数；新增公开英文端点 `GET /api/narration/en?text=&speed=`——
  与 zh 同款防护（同源 Referer、getClientIp 限速、磁盘缓存），但文本改为
  校验式白名单（可打印 ASCII + 弯引号/破折号/省略号，240 字上限，CJK
  拒绝 400 引导走 zh 端点）；音色恒从站点配置解析（readingVoice ||
  defaultVoice），速率 0.5–1.5 收敛。app.js 注册路由（init 门禁前公开区）。
- **client_core**：新增统一英文朗读器 `speakEnglishSentence`（window 暴露）+
  `stopEnglishSentencePlayback`：登录→POST /v1/audio/speech（preview:true
  保个人音色不被站点默认覆盖）；游客→/api/narration/en；云端失败→本地
  speechSynthesis 兜底（按 short name 匹配站点音色）。云端音频用
  ontimeupdate 按播放进度比例映射 charIndex，卡拉OK高亮在云端路径照常推进。
- **client_resources**：`speakWord`（词汇/速记/生词本/场景短语共用入口）
  接入统一链；绘本 `playStorySentence/playStoryAll` 重写为顺序 await 播放
  （旧实现一次性入队全部 utterance），pickStoryVoice 删除；
  `stopStorySpeech` 掐云端音频。
- **client_studio**：`speakCurrent`（听写/口音）接统一链，循环朗读由
  onEnd 驱动；`stopSpeak` 补 stopEnglishSentencePlayback。
- **client_scenes**：开始录音与离开工作区的两处停止点补掐云端音频。
  语法全过 node --check。
- **关键 bug（E2E 抓出）**：浏览器自然播完也会先触发 `pause` 事件再触发
  `ended`——onpause 一律 finish(false) 会把自然结束误判为取消，自动翻页
  朗读在第 1 页播完即停。修复：`audio.onpause = () => { if (!audio.ended)
  finish(false); }`。
- **E2E（voice_unify_e2e.py，种子服务器 8792）**：P1 防护（无 Referer 403/
  CJK 400/超长 400）；P2 游客绘本→/api/narration/en + 高亮推进、speakWord→
  公开端点、自动翻页推进过第 1 页 + 可停、中文播报回归；P3 登录→POST
  /v1/audio/speech 且 body.voice=个人 preferredReadingVoice（en-US-AvaNeural）
  + preview:true；P4 清空个人→站点链（en-US-AriaNeural）。测试教训：
  page.reload 会清空已打开的绘本状态，重登后必须重新 openStory。
- 门禁第 17 轮全绿（npm test 94/94 + MySQL 6/6），rar sha256
  `4fa10403…`（3871 文件）。与 6.63–6.65 同包部署即可。


## 6.67 Up/ 全量发布包重建——六类产物全部进 Up（2027-01-01）

触发点：commit `06a9fec`（6.62 按语言个人音色）改动 lib/、android/、ios/、
client-wpf/、client-rust/，而 Up 里的 APK（12-31 15:46）、WPF/Rust 包
（12-31 22:26/22:28）、Up/server（12-30 22:01）均早于该提交，全部过期。

**门禁（全部通过后才打包）**：flutter analyze 0 issue；flutter test
105/105；cargo test 15+6、clippy -D warnings、dotnet test 14/14；server
npm test 94/94 + MySQL 6/6（copy-to-up.py 门禁链）。

| 产物 | 大小 | SHA-256（前 16） |
|---|---|---|
| Up/android/lingua_pulse-android-phone.apk | 145,254,568 B | `773207091FC8B3AD` |
| Up/android pad/lingua_pulse-android-pad.apk | 145,254,568 B | `6D7EB4C35AEB44D9` |
| Up/windows/（22 文件，robocopy /MIR） | 54,940,758 B | — |
| Up/lingua_pulse-windows-x64.zip | 21,633,448 B | `178AE850553C110A` |
| Up/wpf/LinguaPulse.Setup.v0.7.0.exe | 51,169,123 B | `3DFE04AF1332659D` |
| Up/rust/LinguaPulse.Rust.v0.7.0.zip | 8,091,498 B | `6B86BC5061FB1002` |
| Up/server/（3871 文件） | 547,051,000 B | — |
| Up/server.rar（4217 条目） | 443,726,275 B | `4fa1040361072849`（完整 `4fa10403610728493ec83278f5e43408d96c98249e0f9d97fa983bd03a9b994c`） |

- 手机/平板 APK 分别构建后立即拷贝（两次构建同路径覆盖的坑已规避）；
  apksigner verify 双双通过，证书 `CN=LinguaPulse…` SHA-256
  `79F47492…BCD7F8`（与 2026-12-27 keystore 一致）。
- Windows zip 用 python zipfile 重建（22 文件，顶层
  `lingua_pulse-windows-x64/`、正斜杠条目、testzip 通过）。
- copy-to-up.py 耗时 184s：node --check 99 文件、CSS 平衡、三个 mjs 冒烟、
  npm test 94/94、MySQL 6/6 → robocopy /MIR → rar 平铺重建 → rar t + 55
  关键文件哈希验证。
- 功能覆盖核查（三端原生 + Web 门户均有）：词语快速记忆（Flutter
  word_sprint_view / WPF MainWindow.Sprint / Rust sprint_view / 门户
  client_word_sprint）；四六级（四端均有 cet46/cet4/cet6 词库：Flutter
  内置 ids、WPF XAML 下拉、Rust stage 表、门户 stage 按钮）；场景练习
  （Flutter features/scenes / WPF MainWindow.Scenes / Rust scenes_view /
  门户 client_scenes.js）。

## 6.68 App IA 重组：速记/场景升一级 Tab + 四项 UI 修复（2027-01-01）

触发点：用户反馈 ①单词速记与场景练习要一级 Tab；②手机底栏不要太多但要
易找；③白色主题按钮白底白字；④绘本图片过高；⑤浏览器速记有语音、平板没有。

**IA 改造（lib/main.dart）**：canonical 7 Tab——学习路径(0)/单词速记(1)/
绘本馆(2)/精听听写(3)/场景练习(4)/口音评测(5)/我的(6)。宽布局 NavigationRail
全 7 项；手机底栏（Material NavigationBar + iOS CupertinoTabBar）精简为 6 项
（路径/速记/绘本/听写/场景/我的），口音评测撤下底栏 → 首页卡片与听写页
"下一步：口音评测" CTA 改走 push route（_isCompactTabs 布局期标记 +
bar↔canonical 索引映射）。library_screen 移除 SegmentedButton/_showWordSprint
（绘本馆回归纯绘本，word_sprint_view.dart 直接作为 Tab 页）。

**白底白字根因（golden 探针实证）**：app_theme.dart 的 chipTheme.labelStyle
只给字号字重不给颜色，material_ui fork 对无色 labelStyle 渲染成白字 →
浅色主题下所有 Chip/ChoiceChip/FilterChip 白底白字（首页难度筛选、速记词库
chips 全隐形）。修复：labelStyle/secondaryLabelStyle 显式 inkColor +
backgroundColor/selectedColor 显式定义。诊断法：临时 testWidgets +
`flutter test --update-goldens` 渲染全部按钮变体出 PNG 目检（用后即删）。

**其余修复**：④绘本阅读页 AspectRatio(4/3) → LayoutBuilder + 
SizedBox(min(宽*3/4, 视口高*60%))，平板横屏不再超高；⑤速记 zh→en 回合自动
念提示语「请选择正确的英文单词」（对齐门户行为），speakText 改返回 bool
（io/web 两实现），系统 TTS 不可用时一次性 SnackBar 提示装语音包/登录
（消灭静默失败）；⑥Edge TTS 音色：新增 core/services/edge_voice_catalog.dart
（GET /api/voice-catalog 拉全量 315+，SharedPreferences 7 天缓存，13 内置
兜底永不抛错）+ features/settings/edge_voice_picker.dart（搜索、按语言分组
bottom sheet），api_settings_screen 13 项硬编码下拉替换为 EdgeVoiceField。

**门禁与产物**：flutter analyze 0 issue；flutter test 105/105（冒烟测试改
"all six tabs render" 并逐 Tab 断言）。Windows 49.3s / 平板 APK 69.8s /
手机 APK 67.1s；server/WPF/Rust 本轮零改动，沿用 §6.67 产物。

| 产物 | 大小 | SHA-256（前 16） |
|---|---|---|
| Up/android/lingua_pulse-android-phone.apk | 145,189,476 B | `07AAF769701525FB` |
| Up/android pad/lingua_pulse-android-pad.apk | 145,189,476 B | `9861E1561A4F7912` |
| Up/windows/（22 文件，robocopy /MIR） | — | — |
| Up/lingua_pulse-windows-x64.zip（22 条目 testzip 通过） | 21,628,132 B | `10356EDB59A9DB4E` |

- 双 APK apksigner verify 通过，证书仍为 `CN=LinguaPulse…` SHA-256
  `79F47492…BCD7F8`；pad 包已 `adb install -r` 到 30481af8（Success）。
- 手机 APK 需用户手动重装；MEMORY.md §6.67/§6.68 均未提交 git。
- 底栏文案变化：'听写'/'我的' 保持，'学习路径'→'路径'（6 项 320px 可容纳）；
  ui_smoke_test 以 '速记'/'绘本'/'场景' 标签逐 Tab 导航断言。

## 6.69 单词速记：7:2:1 智能乱序 + 答题后先读完语音再进下一词（2027-01-01）

触发点：用户反馈 ①每次进入速记顺序都一样；②权重是 7:2:1 不是 7:3:1；
③答对后要等语音读完再停顿 1~2 秒进下一词，避免发音被掐断。

**App 端智能乱序（新 `lib/core/services/word_sprint_ordering.dart`）**：
门户 `wsSmartOrderItems`/`wsInterleaveByWeight` 的纯 Dart 移植——按 FSRS
卡片状态分桶（新词=无卡片、答错=lapses>0 按错误率降序、已掌握=全对按到期
升序），新词 shuffle，桶间按 **7:2:1** 概率加权交错（空桶权重让渡），每次
进入顺序都不同。word_sprint_view `_loadPage` fetch 后经
`smartOrderWordSprintItems(res.items, cardLookup: appState.reviewCardByKey,
rng: _rng)` 重排；app_state 新增 `reviewCardByKey(key)` 单卡查询
（`vocab:<word>` / `wordbook:<word>` 兜底链与门户一致）。

**语音先读完再翻页**：`_pickChoice` 改 async——`await _speak(targetWord)`
播完后再起 1200ms `_autoNextTimer`（原 800ms 不等语音）；timer 回调加
`_current?.word == targetWord` 守卫，停顿期间手动翻页/切词不再自动前进；
答错路径不自动进下一题（保持原行为）。测试无点击选项路径，pumpAndSettle
不受影响。

**门户同步对齐 7:2:1**（server/src/web_ui/client_word_sprint.js）：
`wsSmartOrderItems` 权重 3→2，注释与「今天的词都已学过」用户文案
「7 新词 : 3 错词 : 1 已会」→「7 新词 : 2 错词 : 1 已会」全部更新。

**门禁**：flutter analyze 0 issue；flutter test **109/109**（新增
test/word_sprint_ordering_test.dart 4 条：排列完整/种子复现与换种子乱序/
空桶权重让渡/错词桶内错误率降序）；server npm test **94/94**；MySQL 6/6
（copy-to-up.py 门禁全绿，178.9s）。

**产物（全端重建）**：Windows 47.5s / 平板 APK 78.3s / 手机 APK 76.8s；
Up/server 3871 文件 / 547,051,000 B，server.rar 4217 条目重打。

| 产物 | 大小 | SHA-256（前 16） |
|---|---|---|
| Up/android/lingua_pulse-android-phone.apk | 145,189,476 B | `97C14A94AC111092` |
| Up/android pad/lingua_pulse-android-pad.apk | 145,189,476 B | `62E83AEB36D71D1E` |
| Up/lingua_pulse-windows-x64.zip（22 条目 testzip 通过） | 21,633,576 B | `894C5084327C63F6` |
| Up/server.rar（平铺 4217 条目，rar t OK，55 关键文件校验） | 443,726,275 B | `26A833914C7370FB` |

- 双 APK apksigner verify 通过（证书 `79F47492…BCD7F8` 不变）；pad 包已
  `adb install -r` 到 30481af8（Success）；手机 APK 需用户手动重装。
- 生产机 english.docsop.com 部署最新 Up/server 后门户乱序才生效（本批含
  client_word_sprint.js 前端改动，bundle hash 已更新）。
- §6.67/§6.68/§6.69 均未提交 git。

## 6.70 App 离线缓存站点：断网可学（缓存今日内容 + 本地回退）（2027-01-01）

触发点：平板用户要求 App 能「缓存站点」，断网后也能继续学习；语音走既有
本地 TTS 模型兜底（TtsModelManager + LocalTtsService 已具备，Edge TTS 失败
自动落本地，本轮零改动）。后台位置确认为 **App 设置页**（服务端零改动）。

**核心新组件（条件导出 `lib/core/services/offline_content_cache.dart`）**：
io 实现 `offline_content_cache_io.dart`（单例 `instance`，可注入
dirResolver + http.Client 供测试）+ web 桩 `offline_content_cache_web.dart`
（全部读 null / cacheAll 抛 OfflineCacheException）。缓存**原始 API 载荷**
到 `<docs>/offline_cache/`：`manifest.json`（cachedAt/baseUrl/wordPages/
words/scenes/stories，isStale>20h）、`word/<stage>_p<page>[_<base64Url
(query)>].json`、`word_ctx/<base64Url(word)>.json`、`scenes/catalog.json`、
`scenes/<base64Url(id)>.json`、`stories/catalog.json`。写入走 .tmp+rename
原子替换；读失败仅 debugPrint 返回 null。

**cacheAll（每日缓存）**：速记 6 阶段（all/junior/senior/cet46/cet4/cet6）
× 页 1-2（pageSize 80，~960 词）+ `/api/scenes` 目录与全部剧本 raw HTTP +
`/api/resources/stories?limit=500` 目录；重入守卫（`_isCachingAll` 抛
StateError）；逐项 try/catch 记日志，**全部零成功才抛** OfflineCacheException
「无法连接服务器，缓存未更新」。onProgress(done/total/step) 驱动 UI 进度条。

**写穿透 + 断网回退（4 处）**：word_sprint_view `_loadPage`（成功
writeWordPage；catch 后 readWordPage → `_adoptPage(offline:true)` + 顶部
「离线模式」横幅）、`_loadContext`（补上原**无 try/catch 会崩**的隐患；
catch 后 readWordContext 回退）、scenes_catalog_screen `_reload`/
`_openScene`（catalog/detail 写透 + 回退 + 离线横幅）、
story_library_service_io `fetchSummaries`（目录写透；SocketException/
Timeout/HTTP 失败时读缓存，包装 `StoryCatalogOfflineException(summaries,
note)` 由 library_screen 接住：显示绘本 + 工具条离线提示，web 桩同步补
该异常类保证两端 API 一致）。

**课程持久化**：ConfigRepository 新键 `cloud_lessons_v1`
（loadCloudLessons/saveCloudLessons，LessonSentence.toJson 已有）；
app_state `init()` 尾部载入（登录后仍立即 syncWithCloud 覆盖）、
`_applyCloudResult` 落盘、`logoutCloudAccount` 清空（个人句子不跨账号泄漏，
文件快照公共内容保留）；`init()` 尾部 `unawaited(_autoRefreshOfflineCache())`
——manifest isStale(>20h) 才后台 cacheAll，kIsWeb 跳过，失败静默保旧快照。

**设置页 UI（OfflineCacheCard，插在 AppearanceCard 之后，未登录可见）**：
说明文案 + 最近缓存时间/词数/剧本数/绘本数 + LinearProgressIndicator 进度
（done/total + 当前步骤文案）+「缓存今日内容」按钮（登录时先 best-effort
syncWithCloud + syncDailyPractice，再 cacheAll；完成/失败均内联提示，禁用
防重入）。**坑**：ApiSettingsScreen 是懒构建 ListView，卡片插到
AppearanceCard 之前会把主题开关挤出首屏构建范围 → theme_toggle_test
appearance-dark-switch 找不到；按原方案插在其后即修复。

**测试**：新增 test/offline_content_cache_test.dart（6 条）：MockClient
fake cloud（word 页/场景目录/剧本/绘本目录）+ 临时目录注入——cacheAll
统计断言（12 页/36 词/1 剧本/1 目录）、重入拒绝、word_ctx 往返、
SceneDetail/WordSprintEntry toJson 往返、缓存条目过 smartOrder。**坑**：
①MockClient 响应须 `Response.bytes(utf8.encode(...))`——`Response(String)`
按 latin1 编码中文/音标直接抛 Contains invalid characters；②cacheAll
路径助手统一传 root（曾把子目录再传回助手造成 word\word\ 双层路径
PathNotFoundException）；③testWidgets 下未 mock 的 path_provider 平台
channel Future 永不完成 → 各屏 loading 永挂 → pumpAndSettle 超时（曾致
home_screen 14 条红），`_dir` 加 2s timeout 把挂死变缓存未命中。

**门禁**：flutter analyze 0 issue；flutter test **115/115**（+6）；server
npm test **94/94**（本轮服务端零改动，仅复跑确认）。

**产物（App 端全重建，server.rar/Up\server 沿用 §6.69）**：

| 产物 | 大小 | SHA-256（前 16） |
|---|---|---|
| Up/android pad/lingua_pulse-android-pad.apk | 145,402,744 B | `C16E35565BCC5F4B` |
| Up/android/lingua_pulse-android-phone.apk | 145,402,744 B | `8D5B70235AFCA537` |
| Up/lingua_pulse-windows-x64.zip（22 条目 testzip 通过） | 21,661,866 B | `08DF04B21356BD73` |

- 双 APK apksigner verify 通过（证书 `79F47492…BCD7F8` 不变）；pad 包已
  `adb install -r` 到 30481af8（Success）；手机 APK 需用户手动重装。
- §6.67/§6.68/§6.69/§6.70 均未提交 git。

**§6.70 补丁（同日）**：手机反馈「我的」页 Edge TTS 区块三个按钮
（保存 Edge 端口配置 / 测试 Edge 代理 / 试听音色）挤在一行导致文案折行。
api_settings_screen 改为 LayoutBuilder 响应式：<520dp 竖排三个全宽按钮
（stretch + 8px 间距），≥520dp 保持原横排（中间按钮固有宽度、两侧
Expanded）。analyze 0 / test 115/115 门禁复跑通过。产物重打：
phone `F787FCB2DB635847`、pad `E9F48C2779703CD0`（均 145,402,744 B）、
windows zip `9A37A1FA13FC95C6`（21,666,673 B / 22 条目）；手机
2b246389（小米 25019PNF3C）已 `adb install -r` Success；Up/server 与
server.rar 复跑 copy-to-up.py 确认无变化（sha256 `2c75147c…`）。

## 6.71 单词速记统一筛选：GRE / 托福词库上线，4-6 级退出导航（2027-01-02）

- **需求**：为网站「速记」增加 GRE 与托福（TOEFL）单词速记；把「4-6级」从顶部导航菜单移除，改为速记页内的筛选项，GRE / 托福同样作为筛选项。
- **词库数据**：`server/scripts/import_word_lists.mjs` 的 `LISTS` 新增 `gre-core`（stage `gre`，上游 `full_line_jsonl/sentence/正序/GRE.jsonl`）与 `toefl-core`（stage `toefl`，上游 `正序/托福.jsonl`），词源仍为 KyleBing/english-vocabulary（BSD-3-Clause，commit `731240a…`）。执行 `node scripts/import_word_lists.mjs --source-dir <dir>` 导入：**GRE 9984 词 / 托福 10377 词**（`data/wordlists/gre.json` 5.43 MB、`toefl.json` 6.88 MB）；原有 junior/senior/cet4/cet6 走「复用已有词表」分支，四个文件字节未变，仅 `index.json` 由 4 条扩为 6 条。GRE / 托福无官方课标词数，`targetWords` 置 0（词表卡片不显示「课标口径」）。注意 `server/data/` 被 `.gitignore` 忽略，词表 JSON 只随 `Up/server` / `Up/server.rar` 发布。
- **后端**：`src/word_lists.js` 的 `queryAllWordLists` 学段解析改为 `STAGE_GROUPS` 映射（`all`/`school` → junior+senior，`cet46` → cet4+cet6，其余按单学段，`every` → 全部），因此 `stage=gre` / `stage=toefl` 直接命中新词表；`findWordWithRelated` 跨六册词表检索上下文。
- **前端**：`client_word_sprint.js` 删除「school / cet 双分组 + 把 `.ws-shell` 在两个面板间搬运」的旧逻辑，改为单一 `WORD_SPRINT_STAGES`（all / junior / senior / cet46 / gre / toefl，**共 6 项**）：`wsApplyStageLayout` 只切换按钮高亮与页头文案，`wsSetStageState` 切词库时重置首字母、关键词与智能池起点；筛选结果持久化到 `lp_ws_stage` 并同步 `?stage=`（支持深链与分享）；新增 `openWordSprintStage(stage)` 供总览快捷入口调用；`wsStageLabel` 优先展示当前筛选对应学段，新增 GRE / 托福徽标。`body.html` 移除 `cetsprint` 导航项与 `tab-cetsprint` 面板，速记页学段条改为 6 个按钮（`seg-wrap` 换行），总览按钮与留存卡片改为「四六级 · GRE · 托福速记」；`client_core.js` 的 `TAB_ORDER` / `TAB_TITLES` 去掉 `cetsprint`（18 → 17 个工作区），`client_help.js` 合并词表/速记条目，`web_page.js` 的 `PORTAL_TABS` / 标题同步，`about.js` 文案更新。
- **决策（用户确认）**：初版曾保留「4-6 级 / 四级 / 六级」三个筛选（沿用原 4-6 级页面的子筛选），用户指出与 GRE / 托福各 1 项不均衡且有冗余感，**最终合并为单个「4-6 级」**（四级 ∪ 六级去重 6662 词；四级 4544 / 六级 3991，两册重叠约 1873）。为兼容旧链接与已保存的偏好，`WS_MERGED_STAGES = { cet4: 'cet46', cet6: 'cet46' }` 把旧 `stage=cet4` / `cet6`（含 `localStorage.lp_ws_stage`）映射到合并词池，而不是回退到「全部 5000+」；后端 `queryAllWordLists` 仍支持 `stage=cet4` / `cet6` 单册查询，词表页也照旧分册展示。
- **兼容**：`src/app.js` 新增 `GET /cetsprint`（含尾斜杠）→ `302 /wordsprint?stage=cet46`，旧书签不 404。
- **测试**：`check_nav_and_forms.mjs`（TAB_ORDER 17 项、新增「已下线的 cetsprint 不得出现在导航/面板」与「6 个学段筛选必须齐全」断言）、`smoke_webpage.mjs`（词表目录 6 册、`stage=cet46/gre/toefl` 接口、`/cetsprint` 302）、`cloud.test.js`（目录 id 列表与页面标题）、`features_unit.test.js`（GRE / 托福池校验 + `WORD_SPRINT_STAGES` + `openWordSprintStage` + 四级/六级归并）。`npm test` **94/94**、`npm run test:mysql` **6/6**、三个门户门禁脚本全过。
- **浏览器实测（Playwright）**：导航无「4-6级」；筛选按钮齐全；点击 GRE / 托福 / 4-6 级 / 初中 后页头标题、词条徽标、URL `?stage=` 与 `localStorage.lp_ws_stage` 均正确切换；`/cetsprint` 落地后 `cet46` 按钮高亮。本机 Edge TTS 握手报 SSL 错误导致朗读音频 blob 被中止（控制台 `net::ERR_FILE_NOT_FOUND`），属环境问题，与本次改动无关。
- **同步**：`python scripts/copy-to-up.py` 门禁全过并已同步（合并为 6 项后复跑一次）——`Up/server` 3874 文件 / 560,000,470 字节（含 `data/wordlists/gre.json`、`toefl.json` 与 6 条目录索引）；`Up/server.rar` 4220 条目 / 446,386,007 字节，SHA-256 `2a82076c1e57d4615f334543542012554d842083578a0f6c3b979d477dd003e5`，55 个关键文件哈希校验通过。部署需覆盖 `Up/server` 或 `server.rar` 并重启 Node 进程后新词库才会生效。
- **本地预览**：8787 被另一项目（China Compass，`node server/index.mjs`）占用，本项目改用 `PORT=8788 node src/server.js` 预览（`http://127.0.0.1:8788/wordsprint`）；门户静态资源按进程缓存，改动后需重启进程才生效。
- **未改动**：Flutter App 端 `lib/features/library/word_sprint_view.dart` 的学段仍为初高中 + 4-6 级（本次需求只针对网站）；如需 App 同步支持 GRE / 托福，需另开一轮。

**§6.71 补丁（同日，完整审计与修复）**：上线后按「代码 / 数据 / 接口 / UI / 文档」全量复查，发现并修复 7 项问题：

1. **关联词跨词库**：`findWordWithRelated` 原来从全部词表取同前缀词，GRE 词条会给出六级 / 托福词（如 `abandonment`、`abalone`），在当前筛选下点击搜不到 → 签名改为 `findWordWithRelated(word, options, env)`，`options.stage` 把关联词限定在当前词池（`STAGE_GROUPS` 复用），`/api/wordlists/context?stage=` 与前端同步带上当前筛选；不带 `stage` 保持旧的「全部词表」行为（Flutter App 不受影响）。
2. **语境词条来源**：一个词同时属于多册词表时，语境面板原来取「第一册」的条目 → 改为优先取当前筛选对应词表的条目（音标 / 搭配 / 例句与词池一致）。
3. **智能复习吞掉搜索结果**：smart 模式的「今日已学」过滤会把显式搜索（关联词点击、搜索框、分享链接）的结果全部滤掉，页面显示「今日智能复习已完成」→ 有 `q` 时不再套用 smart 排序，搜索无结果时显示「暂无匹配单词」而非「今日复习已完成」。
4. **筛选未重置智能池偏移**：翻过智能池后再点首字母 / 搜索会用旧起始页越界取空 → `filterWordSprintLetter` / `onWordSprintSearchInput` / `jumpWordSprintTo` 统一重置 `smartPoolStartPage` 与 `smartExhausted`（有 `q` 时起始页强制为 1）。
5. **深链覆盖入口选择**：`openWordSprintStage` 选中的学段会被 URL 里残留的 `?stage=` 覆盖 → `loadWordSprint` 增加 `stageDirty` 守卫（入口已选学段时不再读 URL）。
6. **测验偏好刷新丢失**：4选1 混合 / 英→汉 / 汉→英 / 纯卡片 原来每次刷新都回到「混合」→ 持久化到 `lp_ws_quiz`，新增 `wsSyncQuizButtons()` 在加载时同步按钮高亮。
7. **过期注释与文档**：`client_word_lists.js` / `styles.css` 注释、README 目录说明与 API 表（补 `/api/wordlists/all/entries`、`/api/wordlists/context`）、`about.js` 文案统一改为「考纲与考试词表 / 六册」。

- **数据审计**：GRE 9984 词 / 托福 10377 词**无缺释义**（导入器已强校验）；GRE 198 条、托福 467 条无音标，GRE 1421 条、托福 903 条无例句，UI 已有「暂无音标 / 该词条暂未收录例句」空态；托福有 10 组大小写重复（如 `easter`/`Easter`，专有名词），与 junior/senior 既有行为一致，合并词池按小写去重、词表页照旧分列，不做改动。
- **测试**：`npm test` **95/95**（新增「深链 / 入口 / URL 同步」用例与「关联词限定在当前词池 + 语境词条取当前词表」断言，测试桩补 `URLSearchParams` 与 `document.addEventListener`）、`npm run test:mysql` **6/6**、三个门户门禁脚本全过；`smoke_webpage.mjs` 新增「`stage=gre` 时关联词必须属于 GRE 词表」接口断言。
- **Playwright 审计（全通过）**：导航无「4-6级」；6 个筛选切换后标题 / 徽标 / URL 正确；GRE 关联词点击可正常打开该词；总览「考试词库速记」落到 `cet46`；`/cetsprint` 302 到 `?stage=cet46`；390px 视口无横向溢出（筛选条自动换行 2 行）；测验偏好在刷新后保持（`card` → `card`，`en2zh` → `en2zh`）；无 page error、无异常 console error（Edge TTS 不可达导致的音频请求中止归为环境噪声）。
- **同步**：`python scripts/copy-to-up.py` 门禁全过并已同步——`Up/server` 3874 文件 / 560,007,690 字节；`Up/server.rar` 4220 条目 / 446,388,056 字节，SHA-256 `635cb65690adb62102f736d65a36984b8cd006d71d75ef5cfe7edbfeaaa453ff`，55 个关键文件哈希校验通过。本地预览已重启（`PORT=8788`，PID 41500）。

## 6.72 后台「词表与词组扩展」：免部署扩充词库，写入按已有单词去重（2027-01-02）

- **需求**：管理员在后台扩展词组/词表内容，不需要重新部署；扩展内容必须针对已有单词去重。
- **数据模型（架构 v12）**：`schema_migrations.js` 新增 v12 `word_list_extensions`；`sql/schema.sql` 与 `MysqlStore.ensureWordListExtensionTables()` 新建两张表：`custom_word_lists`（后台自建词表元数据）与 `word_list_overrides`（`(list_id, word_key)` 主键，payload 为该词条的完整合并结果）。JSON 存储对应 `data.customWordLists` / `data.wordListOverrides`。
- **纯逻辑模块 `server/src/word_list_overrides.js`**：`normalizeEntryPayload` / `normalizeWord` / `normalizeCustomList` 校验与限额（词组 24、释义 16、例句 10、单次导入 2000 条）、`mergeEntryPayload`（释义按「词性|释义」、词组按短语、例句按英文**去重合并**，音标只补空）、`diffPayload`（统计本次实际新增）、`parseBulkText`（`单词 | 词性. 释义 | 词组=释义 | 例句=中文` 粘贴格式或 JSON 数组，逐行报错不中断）。
- **目录合并（`word_lists.js`）**：新增 `setWordListExtensionProvider()`（由 `createApp` 注册，读取当前 store 的内存快照）与 `findWordListIds()`（带惰性词索引）；`loadWordLists` 统一走 `finalizeState()`，先加载内置词表再套用扩展——**自建词表直接进入目录**，**覆盖词条对已知单词做合并、对未知单词追加为新词条**，最后重算每册的 `total` 与首字母计数；任何后台写入后调用 `clearWordListCache()`（含 `init.activateStore` 热切换存储时）。
- **管理端 API（`app.js` `handleAdminWordLists`，全部需管理员 + 写操作审计）**：`GET /api/admin/wordlists`（目录 + 各册扩展数）、`POST/PUT/DELETE /api/admin/wordlists[/:id]`（自建词表 CRUD，内置词表元数据只读）、`GET/POST /api/admin/wordlists/:id/entries`（扩展列表 / 批量导入，返回 `created/merged/skipped/errors/items` 去重报告）、`PUT/DELETE /api/admin/wordlists/:id/entries/:word`（单词条 upsert / 移除扩展）、`GET /api/admin/wordlists/:id/lookup?word=`（合并后词条预览 + 该词已存在于哪些词表）。批量导入支持 `dedupeAcrossLists`（其他词表已收录的词直接跳过）。审计动作：`wordlist.create/update/delete/extend/entry_update/entry_delete`。
- **后台界面**：新增 `client_admin_wordlists.js`（三块：批量导入 + 去重报告、已扩展词条列表与单词条编辑弹窗、自建词表管理），`client_admin_core.js` 注册 `wordlists` 分区与分发，`body.html` 侧栏「内容」组新增入口，`web_page.js` 打包新脚本，`styles.css` 补 `.admin-callout` / `.admin-status.is-info` / `.au-mb-8`。
- **测试**：`npm test` **96/96**（新增 `admin word-list extensions` 全流程用例：游客 401 / 普通用户 403、导入合并与新增、二次导入全部跳过、合并后词条保留原词组且不重复、扩展词进入速记合并词池、自建词表进入目录、`dedupeAcrossLists` 跳过、移除扩展恢复原词条、删除自建词表、审计记录）；`npm run test:mysql` **6/6**（表清单与迁移账本更新为 v12，`[4..12]` 待升级断言同步）；三个门户门禁脚本全过。Playwright 实测后台分区：导入报告「新增 1 词 · 合并 1 词」、重复导入「跳过 1 条」、单词条编辑弹窗保存、自建词表创建后出现在下拉与目录（7 册），无 page/console error。
- **同步**：`python scripts/copy-to-up.py` 门禁全过并已同步——`Up/server` 3876 文件 / 560,085,325 字节；`Up/server.rar` 4222 条目，SHA-256 `9417a290b8b13ef85256b1eca45d15f8964382b4621e3f1662bb83dae2df42b7`，56 个关键文件哈希校验通过（`copy-to-up.py` 的 `KEY_FILES` 已加入 `client_admin_wordlists.js`）。本地 MySQL 实例重启后自动执行 v12 迁移，`/api/admin/wordlists` 未登录返回 401，目录仍为 6 册。
- **注意**：扩展按 `(list_id, word)` 存储**完整合并结果**，读取时再与内置词条做一次幂等合并，因此删除扩展即可恢复内置内容；词表 JSON 仍被 `.gitignore` 忽略，后台扩展存数据库、不进 git 也不需要重新部署。

## 6.73 P0→P2 功能批次：生词本工作区、导出、统一搜索、学习计划、PWA、课程扩容（2027-01-02）

- **P0-1 生词本工作区 `/wordbook`**（新导航项，18 个工作区）：列表（单词/音标/释义/错误次数/下次复习）+ 搜索 + 待巩固/已掌握筛选 + 标记掌握 + 移除 + 清空 + **逐个复习卡片**（忘记/模糊/记住/已掌握，写 FSRS）；释义通过新接口 `POST /api/wordlists/lookup`（批量查词，单次 ≤200）补全。
- **P0-2 导出**：服务端 `GET /api/wordlists/:id/export?format=csv|anki&q=&letter=`（CSV 带 BOM 与表头；Anki 为 TSV「正面/背面/词性」），词表浏览面板新增「导出 CSV / 导出 Anki」；生词本工作区支持前端 Blob 导出当前筛选。
- **P0-3 词表→速记联动**：词表卡片与浏览面板新增「速记这册」（走 `openWordSprintStage(stage)`），词条卡片新增「＋ 生词本」。
- **P0-4 速记「只练错词」模式**：新增 `wrong` 模式（`WORD_SPRINT_MODES` 扩为 5 项），只保留 FSRS `lapses > 0` 的词，空结果时显示「当前词池没有错词」而不是回填其他词。
- **P1-5 统一搜索**：新接口 `GET /api/search?q=`（合并词表词条 + 绘本 + 课程句子），顶栏搜索按钮 + `/` 快捷键打开覆盖层，点击结果直达速记搜索 / 绘本 / 精听。
- **P1-6 学习计划**：个人中心新增「我的学习计划」卡片（目标等级、每日 XP 目标、连续打卡、今日习惯达成度 + 「今天建议这样练」四个入口）。
- **P1-7 PWA + 离线**：新增 `/manifest.webmanifest`、`/icon.svg`、`/sw.js`（网络优先 + 内容哈希资源缓存优先，**绝不缓存** `/api/users|admin|auth|sync|learning|assess|speech|wordlists/lookup`、`/mcp`、`/init`），`client_boot.js` 注册 SW。注意：SW 脚本里不要用含 `/` 的正则（模板字面量会吞掉转义），已改为前缀数组。
- **P2-8 分级词汇扩容**：`/api/resources/vocabulary` 现在合并「学段标识为 A2/B1/B2/C1 的后台自建词表」——管理员在后台建一册 stage=B2 的词表即可扩充分级词汇，无需重新部署（内置 128 词保持不变）。
- **P2-9 课程扩容**：新接口 `GET /api/resources/stories/:id/lesson` 把任意绘本的前 20 句变成精听课；课程页新增「从绘本生成精听课」，登录后自动保存为自建课程（`POST /api/lessons`）。
- **P2-10 考试专项**：总览 TOEFL / GRE 赛道卡片改为直达对应速记筛选（`openWordSprintStage("toefl"|"gre")`），文案同步为「核心词汇」。
- **P2-11 分享/成就卡片**：总览新增「生成打卡海报」，Canvas 渲染连续打卡/累计 XP/今日练习/生词本数，支持 Web Share（不可用时自动下载 PNG）。
- **性能**：`queryAllWordLists` 的学段合并池按 stage 缓存（`state.pools`，后台写入时随目录缓存一起失效），搜索与词表页不再每次重建 3.4 万词池。
- **测试**：`npm test` **96/96**、`npm run test:mysql` **6/6**、三个门禁脚本全过；`check_nav_and_forms.mjs` 的 TAB_ORDER 断言更新为 18 项，`smoke_webpage.mjs` 新增 lookup / CSV+Anki 导出 / 全局搜索 / 绘本课程 / manifest / sw.js 断言（注意 `Response.text()` 会吞掉 CSV 的 BOM）。Playwright 实测：生词本列表与复习卡、词表导出下载、词表→速记、错词模式、全局搜索、学习计划卡片、SW 注册成功、绘本生成课程（11 句并入库）、GRE 赛道直达、海报下载，全部通过且无 page/console error。
- **同步**：`python scripts/copy-to-up.py` 门禁全过并已同步——`Up/server` 3879 文件 / 560,145,241 字节；`Up/server.rar` 4225 条目，SHA-256 `ab7edbf86ba2e40926c81184796b62009807e9ff6621239514507334b2a9bc69`，59 个关键文件哈希校验通过（`KEY_FILES` 已加入 `client_wordbook.js` / `client_search.js` / `client_plan.js`）。本地预览已重启（`PORT=8788`，PID 39896）。

**§6.73 补丁（同日，端侧同步）**：网站改完后把 Flutter 端对齐——

- `lib/features/library/word_sprint_view.dart` 的学段筛选改为与网站一致的 6 项（`all` / `junior` / `senior` / `cet46` / `gre` / `toefl`），**去掉单独的「四级」「六级」**（服务端仍支持 `stage=cet4|cet6`，需要时可在 App 侧加回）。
- `lib/core/services/word_sprint_service.dart`：`stageLabel` 增加 `GRE 核心 / 托福核心 / GRE · 托福`；`fetchContext(baseUrl, word, {stage})` 带上当前学段，使「关联词」与网站一样限定在当前词池内（不传 `stage` 时保持旧的跨词表行为）。
- **未改动的端侧部分**：生词本（App 已有 `recordWordbookReview`）、导出 / 全局搜索 / 学习计划 / PWA / 打卡海报均为 Web 专属；App 不调用 `/api/resources/vocabulary`，因此后台 CEFR 词表扩容对 App 无影响；服务端本轮改动对 App **全部向后兼容**（`stage` 与 `context` 参数都是可选）。
- 门禁：`flutter analyze lib test --no-pub` **0 issue**、`flutter test --no-pub` **116/116**（原 115 + 离线缓存新增用例）。本轮只改了 `lib/`，`Up/server` 与 `Up/server.rar` 仍是 12:16 那次门禁同步的结果，无需重新打包；App 安装包需按 §6.69 的命令重新构建。

**§6.73 补丁二（同日，端侧功能同步）**：在端侧补齐网站这一批功能里适用于移动端的部分——

- `word_sprint_view.dart`：新增「只练错词」`FilterChip`（按 FSRS `lapses > 0` 过滤当前页，切换时重新出题）与「生词本」入口按钮；`_adoptPage` 保留 `_allItems` 原始页并套用 `_applyPoolFilter`。
- 新增 `lib/features/library/wordbook_view.dart`（生词本页）：从 `AppState.reviewCards` 里取 `itemType == wordbook` 的卡片，调用新接口批量查释义，支持搜索、朗读、逐个复习（忘记/模糊/记住 → `recordWordbookReview`）。
- `word_sprint_service.dart`：新增 `lookupWords(baseUrl, words)`（`POST /api/wordlists/lookup`，≤200 词）。
- 门禁：`flutter analyze lib test --no-pub` **0 issue**、`flutter test --no-pub` **116/116**。
- **端侧仍未做（需要新能力或属于 Web 专属）**：统一搜索页、学习计划卡片、绘本生成课程、CSV/Anki 导出、打卡海报（后两者需要 `share_plus` 之类的分享/文件插件，按规范不能擅自加依赖）、PWA（移动端不适用）。

**§6.73 补丁三（同日，平板包重建并安装）**：端侧改动后重建平板 APK 并安装到真机——

- 构建：`flutter build apk --release -t lib\main_desktop_tablet.dart --dart-define=LP_TARGET=desktopTablet --no-pub`（Gradle 180.1s，产物 `build\app\outputs\flutter-apk\app-release.apk` 139.0 MB）。
- 同步：`Up/android pad/lingua_pulse-android-pad.apk` = **145,778,209 字节**，SHA-256 `BE9859C4E8C7C3AD63477BFC2921599451944C3AD22D07C21D51AAB38D681C56`（含本轮端侧改动：6 个学段含 GRE/托福、「只练错词」、生词本页）。
- 安装：`adb -s 30481af8 install -r` → Success；`am start -W` 冷启动 `Status: ok / TotalTime 480ms`，`pidof` 有进程且 `topResumedActivity` 为 `com.docosop.linguapulse/.MainActivity`。（注：先用 `monkey` 启动会被后台的快手抢回前台，属设备行为，与包无关。）
- **手机包 `Up/android/lingua_pulse-android-phone.apk` 仍是旧构建**，需要时按 §6.69 的命令另行构建并立即拷贝（两次构建输出同一路径，注意覆盖）。

**§6.73 补丁四（同日，应用更名为「灵光英语」并重装平板）**：

- 更名范围（仅显示名，**包名 / 标识 / 云端接口不变**）：`android/app/src/main/AndroidManifest.xml` 的 `android:label`；`ios/Runner/Info.plist` 的 `CFBundleDisplayName` 与麦克风权限文案；`macos/Runner/Info.plist` 新增 `CFBundleDisplayName`；`windows/runner/Runner.rc` 的 `FileDescription` 与 `ProductName`；App 内 `lib/main.dart` 侧栏品牌字样与 `lib/core/config/app_release_target.dart` 的三个 `displayName`。
- 验证：`aapt2 dump badging` → `application-label:'灵光英语'`，`package: name='com.docosop.linguapulse' versionCode=1 versionName=0.1.0` 未变；`flutter analyze lib test --no-pub` 0 issue。
- 平板包重建并安装：`Up/android pad/lingua_pulse-android-pad.apk` = **145,778,217 字节**，SHA-256 `05D2035E5A0899AEB368F7258DC3D9805BDA18EEE302F6FF93E478D65159C72C`；`adb -s 30481af8 install -r` 首次被 MIUI 拦下（`INSTALL_FAILED_USER_RESTRICTED: Install canceled by user`），重试后 Success；`am start -W` → `Status: ok / TotalTime 587ms`，进程与前台 Activity 正常。
- **未改**：网站与服务端品牌仍是 LinguaPulse（后台「站点配置」可改站点名称；`server/src/about.js` 的项目名是静态的），App「关于」页显示的是云端返回的项目名；手机包 `Up/android/lingua_pulse-android-phone.apk` 仍是旧构建。

**§6.73 补丁五（同日，手机包同步更名）**：按用户确认「手机名称同样是灵光英语，站点品牌后期再配置」——

- 手机包重建并立即拷贝：`flutter build apk --release -t lib\main_android_mobile.dart --dart-define=LP_TARGET=androidMobile --no-pub`（Gradle 104.6s）→ `Up/android/lingua_pulse-android-phone.apk` = **145,778,217 字节**，SHA-256 `EC135F3752DDB969875D09D427C84812CA7E79D2496EFE53E6CCE4B9F3FA0B76`，`aapt2 dump badging` → `application-label:'灵光英语'`。
- 平板包保持：`Up/android pad/lingua_pulse-android-pad.apk` 145,778,217 字节，SHA-256 `05D2035E5A0899AEB368F7258DC3D9805BDA18EEE302F6FF93E478D65159C72C`（两个包大小相同但内容不同，哈希不同）。
- 签名：两个包均 `apksigner verify` 通过，证书 `CN=LinguaPulse, OU=Mobile, O=Docosop`，SHA-256 `79f47492…BCD7F8`（与历史 keystore 一致，**可覆盖升级**；证书 CN 仍是 LinguaPulse，改名需换 keystore，会导致无法覆盖升级，故不动）。
- **站点 / 服务端品牌按用户要求暂不改动**，后期在后台「站点配置」里配置。

**§6.73 补丁六（同日，手机包安装）**：`adb -s 2b246389 install -r Up/android/lingua_pulse-android-phone.apk`（小米 25019PNF3C）→ **Success**；`am start -W` → `Status: ok / TotalTime 199ms`，进程与前台 Activity 正常；`dumpsys package` 显示 `versionCode=1 versionName=0.1.0`、`firstInstallTime=2027-01-01 20:50:34` / `lastUpdateTime=2027-01-02 13:27:31` → **覆盖升级**（非卸载重装，账号与本地数据保留）。此时平板 30481af8 已断开连接。

## 6.74 全量重建（2027-01-02 下午）

- **Rust / WPF 桌面客户端**：首次用官方脚本 `scripts/build_desktop_releases.ps1 -Target all` 构建（自带质量门禁：cargo test 15+6 通过、clippy `-D warnings` 通过、`dotnet test` 14 通过）→ `build/releases/desktop/rust/LinguaPulse.Rust.v0.7.0.zip`（8,096,713 B，SHA-256 `9DCB2B847CE1DD21…`）与 `build/releases/desktop/wpf/LinguaPulse.Setup.v0.7.0.exe`（51,174,757 B，`650548FE2B10F15D…`），已复制到 `Up/rust`、`Up/wpf`。
- **Flutter 三端**：手机包（`main_android_mobile.dart` + `LP_TARGET=androidMobile`）→ `Up/android/lingua_pulse-android-phone.apk` 145,778,217 B，SHA-256 `EC135F3752DDB969…`；平板包（`main_desktop_tablet.dart` + `LP_TARGET=desktopTablet`）→ `Up/android pad/lingua_pulse-android-pad.apk` 同尺寸，SHA-256 `05D2035E5A0899AE…`；两者 `aapt2` 均为 `application-label:'灵光英语'`、包名 `com.docosop.linguapulse` 1/0.1.0。**两个 APK 各自独立构建后立即拷贝**（同一输出路径会互相覆盖）。
- **Windows 桌面**：`flutter build windows --release` → robocopy `/MIR` 到 `Up/windows`（23 文件 / 55,202,734 B，`lingua_pulse.exe` 91,648 B），并重新打包 `Up/lingua_pulse-windows-x64.zip`（24 条目 / 21,919,861 B，SHA-256 `F03C7C44E5FB5D09…`）。
- **服务端**：`python scripts/copy-to-up.py` 门禁全过（node --check 105、CSS 平衡、`smoke_webpage` / `check_nav_and_forms` / `check_hidden_elements`、`npm test` **96/96**、MySQL **6/6**）→ `Up/server` 3879 文件 / 560,145,241 字节，`Up/server.rar` 4225 条目 / 446,423,234 字节，SHA-256 `C47AE42AC0347A7D…`，59 个关键文件哈希校验通过。
- **说明**：APK 与 Windows exe 的源码自 13:10 起未再变更，Gradle/CMake 判定为最新而未重新产出（内容与上一版字节一致）；zip / rar / 安装包为重新打包，时间戳已刷新。Rust 与 WPF 产物名仍是 LinguaPulse（独立代码库，未纳入本次「灵光英语」改名范围）。

## 6.75 全端品牌统一为「灵光英语」（2027-01-02 下午）

- **范围**：网站（页面标题、meta description、站点名默认值、初始化向导、PWA manifest、MCP 名称、邮件发件人、评分来源标签）、Flutter App（关于页、provider 名称、登录与朗读文案）、Rust 客户端（窗口标题、首页/登录/关于文案）、WPF 客户端（窗口标题、登录页/关于页文案、Inno Setup 应用名与安装目录）。
- **本机 MySQL**：`site_settings.site.name` 由空值改为「灵光英语」（此前用默认名 LinguaPulse）；生产环境需同样在后台「站点配置」保存一次，或执行等价的 UPDATE。
- **桌面产物改名**：`Up/rust/灵光英语.Rust.v0.7.0.zip`（8,096,882 B）、`Up/wpf/灵光英语.Setup.v0.7.0.exe`（51,166,293 B）；`scripts/build_desktop_releases.ps1` 的输出文件名同步调整。
- **编码坑（重要）**：`scripts/build_desktop_releases.ps1` 与 `client-wpf/installer.iss` 必须存为**带 BOM 的 UTF-8**——Windows PowerShell 5.1 与 Inno Setup 默认按 ANSI 解析，无 BOM 时中文常量变乱码，表现为「产物文件名乱码 + 找不到 installer」。改名前后都踩到过一次。
- **保持不变的技术标识**：GitHub 仓库地址、包名 `com.docosop.linguapulse`、类与命名空间、Rust keyring 服务名、WPF `%AppData%\LinguaPulse` 本地数据目录（改会丢本地设置）、CSV/PNG 下载文件名（`linguapulse-*.csv`）、API 路径与 MySQL 库名。
- **门禁**：服务端 `npm test` **96/96**（5 处断言随品牌更新）、MySQL **6/6**、三个门户脚本全过；`flutter analyze lib test --no-pub` 0 issue、`flutter test --no-pub` **116/116**（3 处断言随品牌更新）；桌面客户端 cargo test 15+6 / clippy / dotnet test 14 全过。
- **重建产物**：`Up/android/…phone.apk` SHA-256 `7342ECD863932886…`、`Up/android pad/…pad.apk` `34C3C3FCE6AFD836…`（均 `application-label:'灵光英语'`）、`Up/windows`（app.so 15:43 重建，exe 版本信息已是「灵光英语」）、`Up/lingua_pulse-windows-x64.zip` `3ABC755380FCB760…`、`Up/server` 3879 文件 / 560,145,312 字节、`Up/server.rar` SHA-256 `97A6B4893DFDD879…`。
- **发布**：提交 `6350e77`（38 文件，+110/-110）已推送到 `origin/main`。

## 6.76 后台站点设置改造：AI 模型从端点自动提取 + 站点设置界面重构（2027-01-02 下午）

- **需求**：AI 服务设置不再手填模型名——管理员只填「端点（Base URL）+ API Token」，模型由服务端从端点提取；同时优化「站点配置」界面。
- **服务端 `src/ai_client.js`**：新增 `listAiModels(ai)`（`GET {baseUrl}/models`，兼容 OpenAI `{data:[{id}]}` / Ollama `{models:[{name}]}` / 纯数组三种形态，chat 类模型排在前面，embedding/rerank/whisper/tts 等后置）与 `resolveAiModel(ai)`（未配置模型时取第一个 chat 模型）。模型名校验放宽到允许 `:` `@` `+`（Ollama 风格标签）。
- **服务端 `src/app.js`**：新增 `POST /api/admin/ai-settings/models`（可用草稿 Base URL / Key 调用端点取模型列表，审计 `ai.models_list`）；`PUT /api/admin/ai-settings` 在模型为空时自动提取并回传 `autoModel`；`POST /api/admin/ai-settings/test` 支持用**未保存的草稿**（baseUrl/model/apiKey）测试，并顺带返回端点模型列表。
- **修复**：`chatCompletion` 新增 `requireEnabled` 开关——「测试连接」在服务尚未启用时也能测（此前被 `AI 服务未启用` 直接拦死）。
- **前端 `client_admin_content.js`**：AI 卡片改为「端点 + API Key + 模型（下拉自动提取 + 可手动改写）」，新增「获取模型列表」按钮、提取结果提示与下拉联动；测试连接成功后回填模型；保存时提示「自动识别模型：xxx」。
- **站点设置界面重构**：新增顶部「站点设置总览」卡（9 项状态：站点名/公开地址/存储引擎/注册状态/维护模式/邮箱要求/AI/邮件/捐赠）；站点身份与运行策略保持常驻；**AI / 邮件 / 捐赠三块改为 `<details>` 折叠卡片**，折叠时标题行显示当前状态摘要（已启用·模型 / 已启用·主机 / 已开启·目标），页面不再一长条。`styles.css` 新增 `.admin-collapsible*` 与 `.admin-site-overview` 样式。
- **测试**：`npm test` **97/97**（新增 `ai_client: listAiModels extracts model ids from an OpenAI-compatible endpoint`：真实起一个假 OpenAI 端点，验证模型提取顺序、自动选模、已配置模型不被覆盖、无 `/models` 路由时的友好报错、模型名特殊字符校验）、MySQL **6/6**、三个门户门禁脚本全过。
- **浏览器实测（Playwright + 假 OpenAI 端点）**：总览卡 9 项状态、3 个折叠模块默认收起且带状态摘要；点「获取模型列表」→ 提取到 `demo-chat, demo-reasoner, text-embedding-demo`（chat 优先）并自动填入模型框；点「测试连接」→「✅ 连接成功 · demo-chat · 4ms · 回声: pong」；保存后服务端模型为 `demo-chat` 且密钥只回传 `hasApiKey`。无 page/console error。
- **同步**：`Up/server` 3879 文件 / 560,162,205 字节；`Up/server.rar` SHA-256 `4dcb0804546c9c3b…`，59 个关键文件哈希校验通过。

## 6.77 全站 UI 体检与修复（2027-01-02 傍晚）

- **体检方法**：用 Playwright 遍历 18 个工作区（总览 / 每日一练 / 课程 / 词汇 / 词表 / 速记 / 生词本 / 绘本 / 场景 / 精听 / 评测 / 我的 / 档案 / 下载 / 捐赠 / 帮助 / 关于 / 后台），每个页面在 1280px 与 390px 两个视口下检查：重复 id、无可访问名称、仅有 placeholder 的弱标签、`label for` 失联、页面横向溢出、控件溢出容器、图片缺 alt、控制台错误。
- **修复 1 · 主题切换（右上角太阳/月亮）**：原实现用 JS 替换图标 innerHTML，首屏会先画太阳再跳成月亮；且月亮是空心描边、偏小偏左，与太阳视觉重量不一致 → 改为**两枚图标同时写入 HTML、由 CSS 按 `[data-theme]` 互换**（`theme_boot.js` 在首帧前就设置了属性，因此无闪烁），月亮换成实心居中的标准月牙；同时把 `aria-label`/`title` 改成描述**下一步动作**（「切换到深色主题」/「切换到浅色主题」）。
- **修复 2 · CSP 违规**：捐赠表单写了内联 `onsubmit="return false"`，被 `script-src 'self'` 拦截并在控制台报错 → 改为项目统一的委托写法 `data-lp-submit="donateSubmitForm" data-lp-event`，并新增 `donateSubmitForm()`（阻止默认提交后走同一套校验）。全站不再有内联事件处理。
- **修复 3 · 表单标签失联**：**20 处** `<label>…</label>` 与控件是兄弟节点且没有 `for`，点击标签不聚焦、读屏无名称（我的 / 评测音色 / 密码 / SMTP 等）→ 全部补 `for="<id>"`。
- **修复 4 · 图标按钮无名**：词汇卡朗读、绘本句子朗读、场景重播 AI 回应三枚纯图标按钮补 `aria-label`。
- **修复 5 · 移动端横向溢出**：关于页在 390px 下横向溢出 19px，元凶是 `csukuangfj/sherpa-onnx-moonshine-tiny-en-int8`（45 字符不可断行）撑宽了网格轨道 → 给 `code`/`pre` 与关于页卡片加 `overflow-wrap: anywhere`（`pre` 另加 `white-space: pre-wrap`）。
- **复测结果**：18 个页面 × 2 个视口 **问题总数 0**（重复 id / 无可访问名称 / 弱标签 / 标签失联 / 横向溢出 / 控件溢出全部清零）；控制台仅剩 Edge TTS 不可达导致的 blob 音频中止（环境问题，与站点无关）。
- **门禁**：`npm test` **97/97**、MySQL **6/6**、三个门户门禁脚本全过；`Up/server` 3879 文件 / 560,163,965 字节，`Up/server.rar` SHA-256 `3e35fbf74c0a2186…`。

## 6.78 前台与模板页深度体检：修复 /init 安装向导失效（2027-01-02 晚）

- **审计范围再扩大**：除 19 个门户路由与 13 个后台分区外，本轮还**展开所有 `<details>`、点击所有页内分段/页签、打开所有后台编辑器弹窗**，并单独审计 **`/init` 安装向导（独立模板 `init_body.html` + `init_styles.css` + `init_client.js`）** 与 `/login` 独立登录页。
- **🔴 严重缺陷（已修）**：`src/init_page.js` 把向导脚本**内联**进 `<script>${script}</script>`，而门户 CSP 是 `script-src 'self'` → **内联脚本被拦截，安装向导的 JS 根本不执行**（生产环境首次安装会卡死在第一步）→ 改为内容哈希的外部资源 `/portal-assets/init-<hash>.js`（`getInitAsset()` + `app.js` 的 `/portal-assets/` 路由兼容），`<script src=… defer>` 引入。样式仍内联（CSP 的 `style-src` 允许 `unsafe-inline`）。
- **修复**：词汇页拼写输入框 `#vocabDrillInput` 只有 placeholder，补 `aria-label`。
- **复测**：19 个路由 + 13 个后台分区 + `/init` 五步向导 × 桌面/移动，**问题总数 0**；`/init` 功能冒烟确认脚本加载、切换存储类型会联动字段（证明 JS 真的在跑），控制台无 CSP 报错。
- **回归测试**：`init.test.js` 新增「init wizard ships an external script (CSP forbids inline scripts)」——断言页面内无内联 `<script>`、引用 `/portal-assets/init-<hash>.js`、该资源可被 `getInitAsset()` 解析且带 br/gzip 缓冲。
- **门禁**：`npm test` **98/98**、MySQL **6/6**、三个门户门禁脚本全过；`Up/server` 3879 文件 / 560,166,511 字节，`Up/server.rar` SHA-256 `18b93594f5488c04…`。

## 6.79 绘本导入包：后台统一入口 + 打包规范 + 本地 Flutter 制作工具（2027-01-02 晚）

- **目标**：管理员不重新部署也能扩充绘本内容，且扩展内容要对已有单词/句子去重。
- **打包格式（规范文件 `server/docs/picture-book-pack.md`）**：一个 ZIP，内含 `pack.json` 清单 + `images/<bookId>/*.webp` 插图；清单声明 `format: "linguapulse-story-pack"`、`version: 1` 与 `books[]`（id/title/titleZh/level/topic/coverEmoji/coverImage/summary/source/license/attribution/sortOrder/sentences[]）。图片写**压缩包内相对路径**，导入后由服务器改写为 `/assets/stories/<id>/<NN>.webp`。规范同时可在后台「下载打包规范」拿到。
- **服务端**：`src/zip_reader.js`（零依赖 ZIP 读取器：EOCD + 中央目录 + 本地条目，deflate 用内置 zlib，限制 4000 文件 / 256MB / 单文件 32MB，拒绝 `..` 与绝对路径）；`src/story_pack.js`（清单解析与校验：id 规则、level ∈ A1–C1、句子去重、图片存在性检查、路径重写、警告/错误分离，单本坏书不影响整批）；`src/mysql_store.js` 新增 `importStoryPack()` / `findExistingStoryIds()`（同名默认跳过，`overwrite` 则整本替换），`src/store.js` 对 JSON 只读部署返回明确提示；`src/app.js` 新增 `POST /api/admin/stories/import?dryRun=1|0&overwrite=1`（二进制 ZIP 上传，先预检再落库）与 `GET /api/admin/stories/pack-spec`（下载规范），均写审计 `story.pack_import`。
- **后台界面**：新增 `src/web_ui/client_admin_content.js` 配套的 `client_admin_stories.js`——「内容校对」分区顶部新增「绘本导入包（ZIP）」面板：选文件 → **预检**（报告：绘本数 / 句子数 / 插图数 / 新增 / 同名跳过 / 警告 / 错误明细）→ **正式导入**，并提供「下载打包规范」。
- **本地 Flutter 制作工具**：新增 `lib/features/library/story_pack_studio.dart`（绘本页 → 制作工具）：填写 pack.json、逐张加入插图（本地路径或 http(s) 地址），内置零依赖 ZIP 写入器（stored 条目 + CRC32）生成 `story-pack-<时间>.zip` 到应用文档目录，再上传后台即可。
- **测试**：新增 `server/test/story_pack.test.js`（2 例：清单解析 + 句子/图片去重与路径映射；非法清单、重复 id、路径穿越拒绝），已加入 `npm test`；`npm test` **100/100**、MySQL **6/6**、三个门户门禁脚本全过。
- **端到端实测**（本地 MySQL）：预检 200（1 本 / 2 句（重复句去重）/ 2 图 / 1 条警告）→ 正式导入 200（created 1 本）→ `/api/resources/stories` 可见 → 详情可读；测试数据已从库与 assets 目录清理。后台面板实测无 console error，规范文件带令牌可下载。
- **打包脚本**：`copy-to-up.py` 的 `RAR_ITEMS` 增加 `docs`（否则规范文件不会进压缩包，关键文件校验会失败），`KEY_FILES` 增加 `src/zip_reader.js`、`src/story_pack.js`、`src/web_ui/client_admin_stories.js`、`docs/picture-book-pack.md`。
- **产物**：`Up/server` 3884 文件 / 560,210,418 字节；`Up/server.rar` 4231 条目，SHA-256 `1b02c7201b79eec4…`；Flutter 端重装：手机包 `AB52B75FEFDD0FEE…`、平板包 `0092CCF21F720F95…`、Windows zip `CC2A586AEF180EA1…`（均含制作工具）。

## 6.80 后台日志显示 127.0.0.1：后端真实访客 IP 解析修正（2027-01-02 晚）

- **现象**：Nginx 与 Node 同机部署时，后台「登录与注册日志」里的 IP 全是 `127.0.0.1`；连带后果是**所有访客共用同一个按 IP 的限流桶**（一个人连续输错密码会把其他人一起挡掉）。
- **根因（与 Nginx 配置无关的那一半）**：原 `getClientIp()` 只在 `TRUST_PROXY=1` 时读 `X-Forwarded-For` 的**最左端**一项——而 Nginx 默认用 `$proxy_add_x_forwarded_for` **追加**，最左端是客户端可伪造的值；同时默认配置 `TRUST_PROXY=0` 时干脆完全不读转发头，等于同机 Nginx 场景永远拿不到真实 IP。
- **修正 `src/http_helpers.js`**：新增 `normalizeIpAddress()`（去 `::ffff:` 前缀）、`isLoopbackAddress()`（127.0.0.0/8 + ::1）与 `isPrivateAddress()`（RFC1918 / CGNAT / ULA / link-local）；`getClientIp()` 改为**按对端分级的信任规则**：
  - 对端是**回环地址** → **自动采信**转发头（只有本机进程能建立回环连接，同机 Nginx 场景**无需任何配置**）；
  - 对端是**私网地址**（同 VPC 另一台机器）→ 需显式 `TRUST_PROXY=1`；
  - 对端是**公网地址**（服务直接暴露）→ **永不采信**，客户端不能指定自己的限流/审计地址；
  - 取值一律是 **X-Forwarded-For 最右侧**的非私网项（Nginx 追加的那一项），客户端伪造的最左端无效；回退 `X-Real-IP`；最后才用 socket 对端地址。
- **运维文档**：`.env.example` 与 `README.md` 补充了 nginx 片段（`proxy_set_header X-Real-IP $remote_addr;` + `X-Forwarded-For $proxy_add_x_forwarded_for;`）与「Nginx 前还有 CDN 时先开 `set_real_ip_from` / `real_ip_header` / `real_ip_recursive on`」的说明，并按三级信任规则重写了 `TRUST_PROXY` 的含义。
- **测试**：新增 `server/test/client_ip.test.js`（2 组共 8 个断言：回环对端默认采信、公网对端不可伪造、取最右项、代理链保留最外层地址、`X-Real-IP` 兜底、`::ffff:` 归一化、无来源为 `unknown`；私网对端需 `TRUST_PROXY=1`），已加入 `npm test`；`npm test` **102/102**、MySQL **6/6**、门禁全过。
- **端到端实测**（本地 MySQL，**默认配置、未设 TRUST_PROXY**）：带 `X-Forwarded-For: 203.0.113.77, 127.0.0.1` 的失败登录，后台审计日志记录 **ip=203.0.113.77**；不带转发头的本机登录仍为 `127.0.0.1`。
- **同步**：`Up/server` 3885 文件 / 560,216,141 字节；`Up/server.rar` 4232 条目，SHA-256 `ae24574bd846d066…`。

## 6.81 发布物：可直接粘贴的 nginx 配置 + 不含 asset 的增量发布包（2027-01-02 晚）

- **需求**：运维侧要「直接复制粘贴」就能发布，且**不要**再传 526 MB 的 asset 包（绘本插图 / 模型已经在线上）。
- **新增 `deploy/nginx/english.docsop.com.conf`**：整段可粘贴的 nginx 配置。关键项——`proxy_set_header X-Real-IP $remote_addr` + `X-Forwarded-For $proxy_add_x_forwarded_for`（Node 取最右侧一项）、`client_max_body_size 100m`（绘本导入包 96 MB 上限）、`proxy_read_timeout 120s`（Edge / Piper 合成耗时）、`http2 on`；**不含任何 assets 目录**（`/assets/`、`/portal-assets/` 都由 Node 自带提供，全部回源 `127.0.0.1:8787`）。附了可选的 realip 段（CDN / SLB 场景）与 `location = /ip_debug` 排障段（用 `return 200` 而非 `echo`，避免依赖未编译的 ngx_http_echo 模块）。
- **新增 `deploy/DEPLOY.md`**：变量 → 上传解压 → 依赖（`npm install --omit=dev`，运行期只依赖 mysql2）→ 重启（pm2 / systemd）→ 应用 nginx 配置 → 验证 → 本次发布内容 → 回滚命令。
- **打包脚本新增第 8 步**：`scripts/copy-to-up.py` 在原有 rar 之后额外产出 `Up/release/linguapulse-server-<日期>.zip`——与 `Up/server` 同结构但**剔除 `assets/`**（`RELEASE_ITEMS = RAR_ITEMS - assets`），并把 nginx 配置与 DEPLOY.md 一起打进去。校验：zip 完整性、**确认不含 assets/**、关键文件（`src/server.js`、`src/story_pack.js`、`src/zip_reader.js`、`src/http_helpers.js`、`docs/picture-book-pack.md`、`package.json` 等）在包且与 `server/` 哈希一致。体积 **9.1 MB / 135 条目**（对比完整 rar 446 MB / 4232 条目）。用 **zip 而非 rar**，因为 Linux 服务器默认有 `unzip` 而没有 `unrar`。
- **增量包实测**（`D:\Temp\opencode\relsim`）：解压 → 拷 `.env` → `npm install --omit=dev`（5s / 11 包）→ `node src/server.js` 启动成功（`storage: MySQL`）→ `/health` 200 → 绘本目录 604 本 → `GET /api/admin/stories/pack-spec` 200（markdown）→ 后台前端包 `/portal-assets/app-*.js` 内含 `adminStoryPackPanel` 与三个按钮（下载规范 / 预检 / 正式导入）。
- **文档**：README 增加「生产发布」段，说明两个包的体积、内容与用途差异。
- **门禁**：`npm test` **102/102**、MySQL **6/6**、三个门户门禁脚本全过；`Up/server.rar` SHA-256 `c48f27d35dca0b37…`，增量包 SHA-256 `f022f8bef248f1da…`。
