# LinguaPulse 产品与架构演进路线图（Roadmap）

> 结合系统架构演进与开源英语学习项目（Earthworm、Qwerty-Learner、DictaLearn、Enjoy、Glosso Studio、ts-fsrs）的优秀实践，制定以下四阶段路线图。

---

## Phase 1：基础可靠性与科学评测（已完成）
- **端云编译统一**：隔离 `dart:io` / `dart:ffi`，打通 Flutter Web 与桌面/移动端多目标构建。
- **数据与安全加固**：JSON 存储损坏自动备份、`POST /api/auth/register` IP 限流、HTML CSP 响应头、`SIGTERM`/`SIGINT` 优雅停机。
- **词级 DP 对齐**：服务端（`speaking_scorer.js`）与端侧（`edge_speech_engine.dart`）统一采用 Needleman-Wunsch 词级动态规划对齐，消除漏词/插词导致的整句错位扣分，并移除拼写字母伪音素误导。
- **SM-2 持久化与云端同步**：客户端 `ReviewCard` 持久化至本地并通过 `/api/users/me/settings` 双向同步。
- **自动化门禁与全功能导航**：新增 `.github/workflows/ci.yml` 与 `/help` 全功能帮助导航页。
- **门禁真实化（2026-12-28 修复）**：`node --check` 只校验第一个文件，CI 与打包脚本改为逐文件调用；新增 MySQL 集成流水线与 `check_hidden_elements.mjs` 隐藏元素显示审计；Flutter SDK 固定为 3.50.4，不再跟随 `stable` 漂移。
- **门户内联处理器转义修复**：HTML 解析器会先解码属性值里的实体，`esc()` 产生的 `&#39;` 会还原成裸撇号并击穿 JS 字符串字面量（`speakWord('don't')` 语法错误，按钮静默失效）。新增 `attrJsArg()`（先 JS 转义、后 HTML 转义）并替换全部动态值内联处理器，带回归用例。

---

## Phase 2：高留存学习闭环与语料导入（已注入）
- **短文自动切句批量导入**（参考 *DictaLearn*）：支持在「课程路径」粘贴英文短文/段落，自动按句切分并批量导入个人句库。
- **拼句提示过渡模式**（参考 *Earthworm*）：在「精听听写」提供打乱词块点击拼句模式，降低初学者盲听长难句的门槛。
- **错词自动沉淀生词本**（参考 *Qwerty-Learner*）：听写拼错或漏听的单词自动写入本地生词本，支持一键朗读与拼写复习。

---

## Phase 3：现代记忆算法与理解力评估（规划中）
- **FSRS 记忆调度升级**（参考 *ts-fsrs*）：用 FSRS 算法替代传统 SM-2，统一调度「句子 + 生词本单词 + 词汇馆词条」，在同等记忆保持率下减少 20%–30% 重复复习量。
- **双波形可视化对比**（参考 *Enjoy*）：在「口音评测」并排渲染标准原声波形与用户录音波形，直观定位重音、停顿与语速差异。
- **理解力与语境题型**：在绘本与课程中增加听力/阅读理解选择题、完形填空与错词强制重拼（防止错误肌肉记忆）。
- **认证与扩展性升级**：Web 端迁移至 `HttpOnly` Cookie + Refresh Token 吊销机制；支持 Redis 限流与 TTS 缓存外置。

---

## Phase 4：端侧真实音素与自由输出（远期规划）
- **端侧 G2P + 音素识别**（参考 *Glosso Studio / Mimora*）：引入轻量 CMUdict / G2P 规则与端侧音素模型，在离线状态下提供真实 IPA 音素级诊断。
- **AI 情景对话与自由口语**：基于 `/mcp` 与 LLM 接入角色扮演对话、看图说话及语法纠错，补齐 CEFR 自由输出维度。
