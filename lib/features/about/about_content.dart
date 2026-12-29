/// Static metadata describing the LinguaPulse project, the author and the
/// other software built by the same author.
///
/// The bundled copy keeps the about page meaningful offline; the live copy
/// (author projects, donation note and WeChat QR code) is refreshed from the
/// cloud endpoint `GET /api/about` by [AboutService].
library;

/// A titled paragraph used by the principles and architecture sections.
class AboutPoint {
  const AboutPoint({required this.title, required this.detail});

  final String title;
  final String detail;
}

/// A module path with its responsibility.
class AboutModule {
  const AboutModule({required this.path, required this.detail});

  final String path;
  final String detail;
}

/// A quality gate command with the guarantee it provides.
class AboutGate {
  const AboutGate({required this.gate, required this.detail});

  final String gate;
  final String detail;
}

/// A third-party component with its licence.
class AboutThirdParty {
  const AboutThirdParty({required this.name, required this.detail});

  final String name;
  final String detail;
}

/// A labelled link (repository, site, other project).
class AboutLink {
  const AboutLink({required this.label, required this.url});

  final String label;
  final String url;
}

/// Other software by the same author.
class AboutProject {
  const AboutProject({
    required this.title,
    required this.url,
    required this.summary,
  });

  final String title;
  final String url;
  final String summary;
}

/// Donation block: whether the QR code is published plus the contact copy.
class AboutDonation {
  const AboutDonation({
    required this.enabled,
    required this.wechatId,
    required this.note,
    required this.qrUrl,
    this.goalCents = 0,
    this.goalNote = '服务器与维护费用',
  });

  final bool enabled;
  final String wechatId;
  final String note;
  final String qrUrl;

  /// Server cost goal in integer cents (0 = no goal configured).
  final int goalCents;

  /// What the goal pays for, shown next to the progress bar.
  final String goalNote;

  static const AboutDonation fallback = AboutDonation(
    enabled: false,
    wechatId: '',
    note: '扫码支持小额捐助，用于服务器、离线语音模型与带宽成本；金额随意。',
    qrUrl: '',
  );

  /// Parses the `donation` block returned by `GET /api/about`.
  factory AboutDonation.fromJson(Map<String, dynamic>? json) {
    if (json == null) return fallback;
    return AboutDonation(
      enabled: json['enabled'] == true,
      wechatId: '${json['wechatId'] ?? ''}'.trim(),
      note: '${json['note'] ?? fallback.note}'.trim(),
      qrUrl: '${json['qrUrl'] ?? ''}'.trim(),
      goalCents: _nonNegativeInt(json['goalCents']),
      goalNote: _goalNote(json['goalNote']),
    );
  }

  static int _nonNegativeInt(Object? value) {
    final parsed = int.tryParse('${value ?? ''}');
    return parsed != null && parsed > 0 ? parsed : 0;
  }

  static String _goalNote(Object? value) {
    final note = '${value ?? ''}'.trim();
    return note.isEmpty ? '服务器与维护费用' : note;
  }
}

/// Live donation goal progress fetched from `GET /api/donations/summary`.
class AboutDonationSummary {
  const AboutDonationSummary({
    required this.raisedCents,
    required this.supporters,
  });

  /// Confirmed donations in integer cents.
  final int raisedCents;

  /// Number of confirmed supporters.
  final int supporters;

  static const AboutDonationSummary empty = AboutDonationSummary(
    raisedCents: 0,
    supporters: 0,
  );

  /// Parses the summary payload; missing or malformed fields fall back to 0.
  factory AboutDonationSummary.fromJson(Map<String, dynamic>? json) {
    if (json == null) return empty;
    int read(Object? value) {
      final parsed = int.tryParse('${value ?? ''}');
      return parsed != null && parsed > 0 ? parsed : 0;
    }

    return AboutDonationSummary(
      raisedCents: read(json['raisedCents']),
      supporters: read(json['supporters']),
    );
  }
}

/// The complete about-page payload.
class AboutContent {
  const AboutContent({
    required this.projectName,
    required this.tagline,
    required this.summary,
    required this.version,
    required this.repository,
    required this.siteUrl,
    required this.principles,
    required this.architecture,
    required this.dataFlow,
    required this.modules,
    required this.stack,
    required this.quality,
    required this.thirdParty,
    required this.authorName,
    required this.authorDisplayName,
    required this.organization,
    required this.email,
    required this.authorLinks,
    required this.projects,
    required this.donation,
    this.donationSummary,
  });

  final String projectName;
  final String tagline;
  final String summary;
  final String version;
  final String repository;
  final String siteUrl;
  final List<AboutPoint> principles;
  final List<AboutPoint> architecture;
  final List<AboutPoint> dataFlow;
  final List<AboutModule> modules;
  final List<String> stack;
  final List<AboutGate> quality;
  final List<AboutThirdParty> thirdParty;
  final String authorName;
  final String authorDisplayName;
  final String organization;
  final String email;
  final List<AboutLink> authorLinks;
  final List<AboutProject> projects;
  final AboutDonation donation;

  /// Live goal progress from `GET /api/donations/summary`; null when offline.
  final AboutDonationSummary? donationSummary;

  /// Bundled copy used before the cloud payload arrives (and when offline).
  static const AboutContent fallback = AboutContent(
    projectName: 'LinguaPulse',
    tagline: '端云一体的英语精听与口音评估平台',
    summary:
        '输入（精听听写）→ 输出（音素级口音评测）闭环，以 14 天时间衰减 + 难度校准 + 样本置信度门控的算法给出严谨 CEFR 能力档案。',
    version: '1.0.0',
    repository: 'https://github.com/fogyisland/linguapulse',
    siteUrl: 'https://english.docsop.com',
    principles: [
      AboutPoint(
        title: '云端是唯一权威',
        detail:
            '课程库、训练记录、进度与 CEFR 评估全部由云端持有并派生；客户端只做缓存与乐观反馈，上报后由云端返回权威值覆盖本地。',
      ),
      AboutPoint(
        title: '零成本优先',
        detail:
            '免费用户全程本地评分；云端 Azure 评测仅对付费层级在配置完整时启用，失败自动回退本地评分并标记回退原因。',
      ),
      AboutPoint(
        title: '离线可用',
        detail:
            '端侧 sherpa-onnx Moonshine 识别、Kokoro 离线朗读模型与云端 Edge-TTS / Piper 合成互为回退，离线 ASR / TTS 模型与词表数据都可从服务器下载，断网也能继续学习。',
      ),
      AboutPoint(
        title: '质量门禁',
        detail:
            '每次改动都要通过 flutter analyze / flutter test、Node 单元与集成套件、MySQL 套件与门户页面冒烟检查，脚本内置在部署打包流程里。',
      ),
    ],
    architecture: [
      AboutPoint(
        title: 'Flutter 多端客户端',
        detail:
            'lib/ 下按 core / features / 主题组件分层，三套入口：main_android_mobile.dart（Material 3 底部导航）、main_desktop_tablet.dart（PC + 平板）、main_ios_mobile.dart（Cupertino）。',
      ),
      AboutPoint(
        title: 'Node 云端服务',
        detail:
            'server/src/ 原生 Node ESM 实现，Express 风格路由；JSON 与 MySQL 双存储引擎共用 getSiteSettings / saveSiteSettings 等契约，schema_migrations.js 负责 v1→v8 幂等迁移。',
      ),
      AboutPoint(
        title: 'Web 门户',
        detail:
            'server/src/web_ui/ 下的原生 HTML/CSS/JS 拼装成单页应用，13 个独立工作区路由；样式与脚本外置为内容哈希静态资源，支持 br/gzip 与 ETag/304。',
      ),
      AboutPoint(
        title: '内容与数据',
        detail:
            'server/data/wordlists 提供初中 / 高中词表（BSD-3-Clause 词源），server/seeds/<version>/ 是可版本化的内容种子包，server/assets/ 存放绘本插图与离线 ASR 模型。',
      ),
    ],
    dataFlow: [
      AboutPoint(
        title: '上行（客户端 → 云端）',
        detail:
            '听写 / 评测记录（含本地日历日）、不可派生的计数型进度、自建句子与端云配置，900ms 防抖自动上传。',
      ),
      AboutPoint(
        title: '下行（云端 → 客户端）',
        detail:
            'GET /api/users/me/state 返回 { level, progress, attempts, lessons, syncedAt }，客户端据此覆盖本地镜像与云端 CEFR。',
      ),
      AboutPoint(
        title: '权威结算',
        detail:
            '云端重放完整尝试日志派生 XP、连击、每日任务、复习队列与最佳成绩；客户端上报的 totalXp / streakDays 不被信任。',
      ),
    ],
    modules: [
      AboutModule(
        path: 'lib/core/',
        detail: '模型、进度规则、云端同步与配置仓储、Edge 语音引擎、主题与通用组件',
      ),
      AboutModule(
        path: 'lib/features/',
        detail: '首页、绘本馆、精听听写、口音评测、设置与关于页等业务特性',
      ),
      AboutModule(
        path: 'server/src/progress_engine.js',
        detail: '由尝试日志反推权威进度',
      ),
      AboutModule(
        path: 'server/src/evaluator.js',
        detail: 'CEFR 严谨评估（时间衰减 + 难度校准 + 置信度门控）',
      ),
      AboutModule(
        path: 'server/src/speaking_scorer.js',
        detail: '音素级发音评分与逐词拆解',
      ),
      AboutModule(
        path: 'server/src/speech_assessment.js',
        detail: '分层口语评测：本地评分 / Azure 短音频 REST + 本地回退',
      ),
      AboutModule(
        path: 'server/src/word_lists.js',
        detail: '初高中词表读取与检索',
      ),
      AboutModule(
        path: 'server/src/client_releases.js',
        detail: '客户端安装包上传、校验与下载',
      ),
      AboutModule(
        path: 'server/src/web_page.js',
        detail: '门户 HTML 拼装与内容哈希静态资源',
      ),
      AboutModule(
        path: 'scripts/copy-to-up.py',
        detail: '质量门禁 + 部署包生成（Up/server 与 Up/server.rar）',
      ),
    ],
    stack: [
      'Flutter 3.50 / Dart 3.14（material_ui / cupertino_ui）',
      'Node.js >= 22（原生 ESM，无 Web 框架）',
      'MySQL 5.7+ / JSON 双存储引擎',
      'sherpa-onnx 2.0.4（端侧 Moonshine ASR + Kokoro TTS）',
      'just_audio 0.10.6（客户端播放）',
      'Edge-TTS 7.4.3 + Piper 1.9.2（服务端合成）',
      'Azure Speech 短音频 REST（可选的付费层级评测）',
    ],
    quality: [
      AboutGate(
        gate: 'flutter analyze lib test --no-pub',
        detail: '静态检查 0 issue',
      ),
      AboutGate(
        gate: 'flutter test --no-pub',
        detail: '单元测试与 390×844 真机尺寸 UI 冒烟',
      ),
      AboutGate(
        gate: 'npm test（server）',
        detail: 'Node 单元 + 端到端集成套件',
      ),
      AboutGate(
        gate: 'npm run test:mysql',
        detail: 'MySQL 建表、导入、在线校对与迁移幂等',
      ),
      AboutGate(
        gate: 'smoke_webpage.mjs · check_nav_and_forms.mjs',
        detail: '门户路由、导航与表单结构冒烟',
      ),
    ],
    thirdParty: [
      AboutThirdParty(
        name: 'KyleBing/english-vocabulary',
        detail: '初中 / 高中词表词源，BSD-3-Clause',
      ),
      AboutThirdParty(
        name: 'sherpa-onnx（csukuangfj/sherpa-onnx-moonshine-tiny-en-int8）',
        detail: '端侧离线 ASR 模型，MIT',
      ),
      AboutThirdParty(
        name: 'sherpa-onnx（csukuangfj/kokoro-int8-multi-lang-v1_1 英文子集）',
        detail: '端侧离线朗读模型（Kokoro · Apache-2.0）',
      ),
      AboutThirdParty(
        name: 'skywind3000/ECDICT',
        detail: '英汉词典数据参考，MIT',
      ),
      AboutThirdParty(
        name: 'RVC-Boss/edge-tts · OHF-Voice/piper1-gpl',
        detail: '语音合成上游，MIT / GPL-3.0',
      ),
    ],
    authorName: 'fogyisland',
    authorDisplayName: 'LinguaPulse 项目作者',
    organization: 'Docosop',
    email: '10853913@qq.com',
    authorLinks: [
      AboutLink(
        label: 'GitHub 仓库',
        url: 'https://github.com/fogyisland/linguapulse',
      ),
      AboutLink(
        label: '项目站点',
        url: 'https://english.docsop.com',
      ),
    ],
    projects: [
      AboutProject(
        title: '如果你觉得这个很好，帮助我们 Star 下',
        url: 'https://github.com/fogyisland/linguapulse',
        summary:
            '欢迎前往 GitHub 为 LinguaPulse 点亮 Star，你的支持是我们持续维护与完善开源英语学习平台的最大动力。',
      ),
    ],
    donation: AboutDonation.fallback,
  );

  /// Returns a copy carrying the live donation goal progress.
  ///
  /// The summary arrives from a second endpoint (`GET
  /// /api/donations/summary`) and stays best-effort: a failure keeps the
  /// bundled/about payload intact with `donationSummary` untouched.
  AboutContent withDonationSummary(AboutDonationSummary? donationSummary) {
    return AboutContent(
      projectName: projectName,
      tagline: tagline,
      summary: summary,
      version: version,
      repository: repository,
      siteUrl: siteUrl,
      principles: principles,
      architecture: architecture,
      dataFlow: dataFlow,
      modules: modules,
      stack: stack,
      quality: quality,
      thirdParty: thirdParty,
      authorName: authorName,
      authorDisplayName: authorDisplayName,
      organization: organization,
      email: email,
      authorLinks: authorLinks,
      projects: projects,
      donation: donation,
      donationSummary: donationSummary,
    );
  }

  /// Merges the live cloud payload into the bundled copy.
  ///
  /// Only the fields the cloud owns are replaced (author projects, donation
  /// block); the structural documentation stays bundled so the page keeps
  /// working offline.
  factory AboutContent.fromCloud(Map<String, dynamic> json) {
    const base = AboutContent.fallback;
    final author = json['author'];
    final project = json['project'];
    final donation = json['donation'];
    return AboutContent(
      projectName: _text(project, 'name', base.projectName),
      tagline: _text(project, 'tagline', base.tagline),
      summary: _text(project, 'summary', base.summary),
      version: _text(project, 'version', base.version),
      repository: _text(project, 'repository', base.repository),
      siteUrl: _text(project, 'siteUrl', base.siteUrl),
      principles: base.principles,
      architecture: base.architecture,
      dataFlow: base.dataFlow,
      modules: base.modules,
      stack: base.stack,
      quality: base.quality,
      thirdParty: base.thirdParty,
      authorName: _text(author, 'name', base.authorName),
      authorDisplayName: _text(author, 'displayName', base.authorDisplayName),
      organization: _text(author, 'organization', base.organization),
      email: _text(author, 'email', base.email),
      authorLinks: base.authorLinks,
      projects: _projects(author) ?? base.projects,
      donation: AboutDonation.fromJson(
        donation is Map<String, dynamic> ? donation : null,
      ),
    );
  }

  static String _text(Object? holder, String key, String fallback) {
    if (holder is! Map<String, dynamic>) return fallback;
    final value = '${holder[key] ?? ''}'.trim();
    return value.isEmpty ? fallback : value;
  }

  static List<AboutProject>? _projects(Object? author) {
    if (author is! Map<String, dynamic>) return null;
    final raw = author['projects'];
    if (raw is! List) return null;
    final items = raw
        .whereType<Map<String, dynamic>>()
        .map(
          (item) => AboutProject(
            title: '${item['title'] ?? ''}'.trim(),
            url: '${item['url'] ?? ''}'.trim(),
            summary: '${item['summary'] ?? ''}'.trim(),
          ),
        )
        .where((item) => item.title.isNotEmpty && item.url.isNotEmpty)
        .toList();
    return items.isEmpty ? null : items;
  }
}
