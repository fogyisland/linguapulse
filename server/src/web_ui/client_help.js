/* ==========================================================================
   LinguaPulse Cloud Portal — 帮助导航 (/help)

   Interactive feature directory and quick-start guide presenting every
   workspace, edge-cloud capability, and FAQ with one-click navigation.
   ========================================================================== */

const HELP_CATEGORIES = [
  { id: 'all', label: '全部功能' },
  { id: 'practice', label: '学习训练' },
  { id: 'resources', label: '资源内容' },
  { id: 'ai', label: '端云与 AI' },
  { id: 'account', label: '账号与后台' },
];

const HELP_QUICKSTART = [
  {
    step: '01',
    title: '设定目标并完成每日一练',
    desc: '在首页确认学习轨道，进入「每日一练」完成今日精选句包，点亮连续打卡与每日任务。',
    tab: 'daily',
    action: '前往每日一练',
  },
  {
    step: '02',
    title: '精听听写 + 口音跟读',
    desc: '用「精听」逐词拼写校对，再用「评测」录音获取端侧即时初筛或云端音素级诊断。',
    tab: 'dictation',
    action: '开始精听',
  },
  {
    step: '03',
    title: '词汇、词表与分级绘本拓展',
    desc: '结合「词汇」「初高中词表」「绘本」积累高频表达，移动端支持绘本一键离线同步。',
    tab: 'stories',
    action: '逛逛绘本馆',
  },
  {
    step: '04',
    title: '查看 CEFR 档案与多端同步',
    desc: '在「档案」与「个人中心」追踪薄弱项与学习趋势，并在「下载」获取桌面与移动端。',
    tab: 'profile',
    action: '查看档案',
  },
];

const HELP_FEATURES = [
  {
    id: 'overview',
    tab: 'overview',
    route: '/',
    category: 'practice',
    title: '学习总览',
    badge: '首页工作区',
    summary: '聚合今日学习任务、当前 CEFR 等级、连续打卡天数、XP 进度与全站排行榜入口。',
    highlights: ['今日计划 Hero', '推荐学习轨道', '排行榜与联赛'],
    keywords: '首页 总览 打卡 xp 排行榜 overview',
  },
  {
    id: 'daily',
    tab: 'daily',
    route: '/daily',
    category: 'practice',
    title: '每日一练',
    badge: '高频习惯',
    summary: '按日历与学习者账号确定性生成每日精选句包，跨设备保持一致，完成后自动计入打卡。',
    highlights: ['每日确定性句包', '跨端进度一致', '自动点亮连击'],
    keywords: '每日一练 打卡 任务 daily',
  },
  {
    id: 'curriculum',
    tab: 'curriculum',
    route: '/curriculum',
    category: 'practice',
    title: '课程路径',
    badge: 'A2 – C1 分级',
    summary: '按 CEFR 难度（A2/B1/B2/C1）、主题轨道与关键词筛选课程，支持添加个人自定义练习句。',
    highlights: ['难度与主题筛选', '自定义句子', '渐进式展开'],
    keywords: '课程 路径 分级 cefr 自定义句子 curriculum',
  },
  {
    id: 'dictation',
    tab: 'dictation',
    route: '/dictation',
    category: 'practice',
    title: '精听听写',
    badge: '听力精练',
    summary: '支持 Edge-TTS / 本地语音多倍速朗读，实时进行逐词 Diff 拼写比对并计算准确度与连击 XP。',
    highlights: ['0.7x–1.25x 倍速', '逐词 Diff 高亮', '错误回溯重听'],
    keywords: '精听 听写 diff 拼写 倍速 dictation',
  },
  {
    id: 'speaking',
    tab: 'speaking',
    route: '/speaking',
    category: 'ai',
    title: '口音评测',
    badge: '端云混合 AI',
    summary: '支持麦克风录音与回放，端侧优先初筛、云端自动降级/精评，输出准确度、流利度与音素建议。',
    highlights: ['录音波形与回放', '端侧 Moonshine ASR', 'Azure 音素精评'],
    keywords: '口语 口音 评测 录音 发音 音素 sherpa azure speaking',
  },
  {
    id: 'vocabulary',
    tab: 'vocabulary',
    route: '/vocabulary',
    category: 'resources',
    title: '分级词汇',
    badge: 'A2 – C1 词库',
    summary: '提供明确分级标注的核心词汇库，支持音标展示、语音朗读、例句搭配与拼写自测模式。',
    highlights: ['显式等级标签', '例句与发音', '拼写训练模式'],
    keywords: '词汇 单词 拼写 例句 vocabulary',
  },
  {
    id: 'wordlists',
    tab: 'wordlists',
    route: '/wordlists',
    category: 'resources',
    title: '初高中词表',
    badge: '考纲词表',
    summary: '内置初中、高中英语大纲词表目录，支持首字母 A–Z 快速索引、关键词搜索与词条朗读。',
    highlights: ['初中 / 高中分册', '首字母索引', '词条详情朗读'],
    keywords: '词表 初中 高中 考纲 字母索引 wordlists',
  },
  {
    id: 'wordsprint',
    tab: 'wordsprint',
    route: '/wordsprint',
    category: 'resources',
    badge: '5000+ 词',
    title: '单词速记',
    summary: '合并初中与高中 5000+ 考纲词汇为独立速记页，上方专注单词记忆与 FSRS 调度，下方联动例句、绘本文章段落与搭配。',
    highlights: ['5000+ 词库合一', 'FSRS 四档调度', '例句与文章联动'],
    keywords: '单词速记 快速记忆 5000词 初中 高中 FSRS 例句 文章 搭配 wordsprint',
  },
  {
    id: 'cetsprint',
    tab: 'cetsprint',
    route: '/cetsprint',
    category: 'resources',
    badge: '大学 4-6 级',
    title: '4-6级速记',
    summary: '大学英语四级、六级词汇独立速记页，支持 4 选 1 双向含义匹配、语音提示、FSRS 调度与例句/绘本文章联动。',
    highlights: ['CET-4 / CET-6 词库', '4选1 双向测验', '例句与文章联动'],
    keywords: '四级 六级 大学英语 CET4 CET6 单词速记 cetsprint',
  },
  {
    id: 'stories',
    tab: 'stories',
    route: '/stories',
    category: 'resources',
    title: '分级绘本',
    badge: '双语阅读',
    summary: '按 A1–B2 难度与主题浏览图文绘本，阅读器支持逐页翻阅、中英对照开关、整句朗读与影子跟读。',
    highlights: ['图文逐页阅读', '影子跟读模式', '移动端离线同步'],
    keywords: '绘本 阅读 故事 双语 影子跟读 stories',
  },
  {
    id: 'scenes',
    tab: 'scenes',
    route: '/scenes',
    category: 'practice',
    title: '场景式对话',
    badge: '100 情景演练',
    summary: 'A2–C1 四级 100 个生活与职场情景对话：系统角色演绎对方，你从三个台词中作答并跟读评分；B2/C1 场景在管理员启用 AI 服务后，可让角色即兴回应你的非最佳台词。',
    highlights: ['四级 100 场景', '三选一 + 跟读评分', 'AI 即兴回应（B2/C1）'],
    keywords: '场景 对话 情景 角色扮演 演练 跟读 ai 即兴回应 scenes',
  },
  {
    id: 'profile',
    tab: 'profile',
    route: '/profile',
    category: 'account',
    title: '学习档案',
    badge: 'CEFR 评估',
    summary: '云端按「听写 35% + 口语 65%」及高难度样本门槛计算权威 CEFR 等级，并保留完整训练历史。',
    highlights: ['权威 CEFR 评定', '训练记录检索', '薄弱句一键重练'],
    keywords: '档案 cefr 等级 历史记录 错题 profile',
  },
  {
    id: 'account',
    tab: 'account',
    route: '/account',
    category: 'account',
    title: '个人中心 & MCP',
    badge: '数据与接入',
    summary: '管理个人资料、头像配色、修改密码，查看多日趋势图表与内容档案，并生成 AI 工具（MCP）接入配置。',
    highlights: ['学习趋势可视化', '个人内容档案', 'MCP Token 一键复制'],
    keywords: '个人中心 账号 密码 趋势 图表 mcp token account',
  },
  {
    id: 'download',
    tab: 'download',
    route: '/download',
    category: 'ai',
    title: '客户端下载',
    badge: '多端协同',
    summary: '获取 Windows 桌面端、Android（分 ABI 安装包）与 iOS/Web 客户端，同一账号云端实时同步设置与进度。',
    highlights: ['Windows / Android', 'SHA-256 校验', '离线模型包下载'],
    keywords: '下载 客户端 windows android ios apk 离线模型 download',
  },
  {
    id: 'admin',
    tab: 'admin',
    route: '/admin',
    category: 'account',
    title: '管理后台',
    badge: '管理员专属',
    summary: '站点概览、用户筛选/禁用/批量操作、学习数据追踪与 CSV 导出、绘本在线纠错、安装包发布与语音/TTS 配置。',
    highlights: ['用户与公告管理', '数据追踪 CSV 导出', 'Edge-TTS / Azure 配置'],
    keywords: '后台 管理员 用户 审计 导出 公告 语音配置 admin',
    adminOnly: true,
  },
  {
    id: 'about',
    tab: 'about',
    route: '/about',
    category: 'account',
    title: '关于项目',
    badge: '架构与支持',
    summary: '展示系统架构、核心模块路径、质量门禁、第三方开源致谢，以及作者联系方式与小额赞赏支持。',
    highlights: ['端云架构说明', '模块与门禁清单', '赞赏与反馈渠道'],
    keywords: '关于 架构 模块 开源 捐赠 about',
  },
];

const HELP_TECH_PILLARS = [
  {
    title: '端侧离线识别与 SM-2 记忆',
    detail: '桌面与移动端集成 sherpa-onnx（Moonshine-tiny-en-int8），无网也能本地识别与评测；客户端内置 SM-2 间隔重复算法安排每日复习队列。',
  },
  {
    title: '云端 Edge-TTS + Piper 双语音兜底',
    detail: '服务端内置微软 Edge-TTS 协议合成与磁盘缓存，当上游连接异常或请求 WAV 格式时可自动降级到本地 Piper 进程。',
  },
  {
    title: '混合语音评测路由',
    detail: '端侧先给出毫秒级初筛；若启用云端混合且分数低于阈值或主动请求精评，自动升级到 Azure 短音频音素级评测（失败自动回退本地评分）。',
  },
  {
    title: 'JSON / MySQL 双存储与 MCP 接口',
    detail: '小型部署可零配置使用 JSON 存储（带损坏自动备份），生产环境支持 MySQL 8.x；同时开放 /mcp 端点供支持 MCP 的 AI 助手读取学习进度。',
  },
];

const HELP_FAQS = [
  {
    q: '浏览器里为什么不能直接加载本地离线语音模型？',
    a: '本地 sherpa-onnx 推理依赖原生动态库（FFI）与本地文件系统缓存，目前仅在 Windows / Android / iOS 客户端提供；Web 端请开启云端 Edge-TTS 与云端语音评测。',
  },
  {
    q: '怎么在本地或自建服务器上使用微信/浏览器打开或下载客户端？',
    a: '进入「客户端下载」（/download）即可下载管理员已发布的各平台安装包；若自建部署，可在管理后台 → 客户端发布中上传新版本。',
  },
  {
    q: '「管理后台」入口在哪里？为什么我看不到？',
    a: '只有角色为 admin 的管理员账号登录后，顶部导航栏与右上角个人菜单才会显示「后台 / 管理后台」（/admin）入口。',
  },
  {
    q: '如何把我的学习记录接入 AI 工具（MCP）？',
    a: '登录后前往「个人中心」（/account），在 MCP 接入卡片中即可复制带当前 Bearer Token 的 /mcp 配置 JSON。',
  },
  {
    q: '为什么我的场景对话里没有「让 AI 角色即兴回应」按钮？',
    a: 'AI 深度应答仅面向 B2/C1 场景，且需要管理员在后台「AI 服务设置」中启用 OpenAI 兼容端点；A2/B1 场景与未启用站点只提供剧本三选一。另外，选到地道（best）台词时也不会出现该按钮——它只在回答欠佳时提供针对性练习。',
  },
];

const helpState = {
  category: 'all',
  query: '',
};

function helpEsc(value) {
  return esc(String(value === undefined || value === null ? '' : value));
}

function filterHelpFeatures() {
  const q = helpState.query.trim().toLowerCase();
  const showAdmin = typeof isAdmin === 'function' ? isAdmin() : false;
  return HELP_FEATURES.filter((item) => {
    if (item.adminOnly && !showAdmin && helpState.category !== 'account' && !q) {
      // Keep visible in search/account or show with a subtle lock badge for clarity
    }
    if (helpState.category !== 'all' && item.category !== helpState.category) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.title,
      item.route,
      item.badge,
      item.summary,
      item.keywords,
      ...(item.highlights || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function navigateFromHelp(tab) {
  if (tab === 'admin' && typeof isAdmin === 'function' && !isAdmin()) {
    if (typeof showToast === 'function') {
      showToast('管理后台仅限管理员账号访问', 'warn');
    }
    return;
  }
  if (typeof switchTabByName === 'function') {
    switchTabByName(tab);
  }
}

function setHelpCategory(catId) {
  helpState.category = catId || 'all';
  renderHelpPage();
}

function onHelpSearchInput(value) {
  helpState.query = String(value || '');
  renderHelpGridOnly();
}

function renderHelpCardsHtml(items) {
  if (!items.length) {
    return '<div class="card help-empty">' +
      '<div class="empty-state">没有找到匹配的功能模块，试试清除关键词或切换分类。</div>' +
    '</div>';
  }
  const userIsAdmin = typeof isAdmin === 'function' ? isAdmin() : false;
  return '<div class="help-grid">' + items.map((item) => {
    const locked = Boolean(item.adminOnly && !userIsAdmin);
    const chips = (item.highlights || [])
      .map((h) => '<span class="help-tag">' + helpEsc(h) + '</span>')
      .join('');
    const actionBtn = locked
      ? '<span class="help-lock-hint">需管理员登录后访问</span>'
      : '<button type="button" class="btn-outline btn-sm" data-lp-click="navigateFromHelp" data-lp-args="' +
          lpJsonArgs([item.tab]) + '">前往功能 →</button>';
    return '<article class="card help-card">' +
      '<div class="help-card-top">' +
        '<div>' +
          '<span class="help-badge">' + helpEsc(item.badge) + '</span>' +
          '<h3>' + helpEsc(item.title) + '</h3>' +
        '</div>' +
        '<code class="help-route">' + helpEsc(item.route) + '</code>' +
      '</div>' +
      '<p class="help-card-desc">' + helpEsc(item.summary) + '</p>' +
      '<div class="help-tags">' + chips + '</div>' +
      '<div class="help-card-foot">' + actionBtn + '</div>' +
    '</article>';
  }).join('') + '</div>';
}

function renderHelpGridOnly() {
  const box = $id('helpFeatureGridWrap');
  const countEl = $id('helpMatchCount');
  if (!box) return;
  const items = filterHelpFeatures();
  if (countEl) {
    countEl.textContent = '共 ' + items.length + ' 项功能';
  }
  box.innerHTML = renderHelpCardsHtml(items);
}

function renderHelpPage() {
  const root = $id('helpBody');
  if (!root) return;
  const items = filterHelpFeatures();

  const catButtons = HELP_CATEGORIES.map((cat) => {
    const active = helpState.category === cat.id ? ' is-active' : '';
    return '<button type="button" class="help-cat-btn' + active + '" ' +
      'data-lp-click="setHelpCategory" data-lp-args="' + lpJsonArgs([cat.id]) + '">' +
      helpEsc(cat.label) + '</button>';
  }).join('');

  const quickstartHtml = HELP_QUICKSTART.map((step) =>
    '<article class="help-step-card">' +
      '<div class="help-step-num">' + helpEsc(step.step) + '</div>' +
      '<h4>' + helpEsc(step.title) + '</h4>' +
      '<p>' + helpEsc(step.desc) + '</p>' +
      '<button type="button" class="btn-ghost btn-sm" data-lp-click="navigateFromHelp" data-lp-args="' +
        lpJsonArgs([step.tab]) + '">' + helpEsc(step.action) + ' →</button>' +
    '</article>'
  ).join('');

  const techHtml = HELP_TECH_PILLARS.map((item) =>
    '<article class="help-tech-item">' +
      '<h4>' + helpEsc(item.title) + '</h4>' +
      '<p>' + helpEsc(item.detail) + '</p>' +
    '</article>'
  ).join('');

  const faqHtml = HELP_FAQS.map((item, idx) =>
    '<details class="help-faq-item"' + (idx === 0 ? ' open' : '') + '>' +
      '<summary>' + helpEsc(item.q) + '</summary>' +
      '<p>' + helpEsc(item.a) + '</p>' +
    '</details>'
  ).join('');

  root.innerHTML =
    '<div class="card help-hero">' +
      '<div class="help-hero-copy">' +
        '<span class="help-eyebrow">FEATURE DIRECTORY · 帮助与功能导航</span>' +
        '<h2>LinguaPulse 全功能网页导航</h2>' +
        '<p class="sub">集中呈现当前平台的所有学习工作区、资源馆、端云 AI 能力与管理入口。点击任意卡片即可直接跳转到对应网页模块。</p>' +
      '</div>' +
      '<div class="help-toolbar">' +
        '<div class="help-search-wrap">' +
          '<input type="search" id="helpSearchInput" class="input" ' +
            'placeholder="搜索功能、路由或关键词（如：听写、绘本、MCP、Azure、词表）…" ' +
            'value="' + helpEsc(helpState.query) + '" ' +
            'data-lp-input="lpHelpSearchInput" aria-label="搜索平台功能" />' +
        '</div>' +
        '<div class="help-cat-row" role="tablist" aria-label="功能分类筛选">' +
          catButtons +
        '</div>' +
        '<span class="small muted" id="helpMatchCount">共 ' + items.length + ' 项功能</span>' +
      '</div>' +
    '</div>' +

    '<section class="card help-section">' +
      '<div class="help-sec-head">' +
        '<h3>快速上手路径</h3>' +
        '<span class="small muted">4 步建立日常英语训练闭环</span>' +
      '</div>' +
      '<div class="help-quickstart">' + quickstartHtml + '</div>' +
    '</section>' +

    '<section class="help-section">' +
      '<div class="help-sec-head">' +
        '<h3>功能工作区地图</h3>' +
        '<span class="small muted">每个功能均有独立 URL，支持直接收藏或刷新</span>' +
      '</div>' +
      '<div id="helpFeatureGridWrap">' + renderHelpCardsHtml(items) + '</div>' +
    '</section>' +

    '<section class="card help-section">' +
      '<div class="help-sec-head">' +
        '<h3>端云协同与核心技术</h3>' +
        '<span class="small muted">本地即时响应 + 云端权威评测与同步</span>' +
      '</div>' +
      '<div class="help-tech-grid">' + techHtml + '</div>' +
    '</section>' +

    '<section class="card help-section">' +
      '<div class="help-sec-head">' +
        '<h3>新注入能力与演进路线</h3>' +
        '<span class="small muted">持续吸收开源社区最佳实践（docs/ROADMAP.md）</span>' +
      '</div>' +
      '<div class="help-tech-grid">' +
        '<article class="help-tech-item"><h4>短文自动切句导入</h4><p>在「课程路径」粘贴英文短文即可按句切分并批量导入个人句库（参考 DictaLearn）。</p></article>' +
        '<article class="help-tech-item"><h4>拼句词块 + 错词生词本</h4><p>在「精听听写」提供词块排序过渡模式，并将错词自动沉淀至生词本（参考 Earthworm / Qwerty-Learner）。</p></article>' +
        '<article class="help-tech-item"><h4>词级 DP 口语对齐</h4><p>端云口语评分均采用 Needleman-Wunsch 词级对齐，漏词或加词不再导致后续整句误判。</p></article>' +
        '<article class="help-tech-item"><h4>场景 AI 深度应答</h4><p>B2/C1 场景选择非最佳台词后，可让系统角色通过管理后台配置的 AI 端点即兴生成角色内回应与中文点评；学员输入仅为剧本选项，模型解析失败自动回退剧本对话。</p></article>' +
        '<article class="help-tech-item"><h4>生词本云同步</h4><p>听写生词本登录后自动上云：多设备按词合并（错误次数取多、最近时间取新、已掌握状态互通），「已掌握」不再删除词条而是打上标记，本地列表仍可离线使用。</p></article>' +
        '<article class="help-tech-item"><h4>后续规划（FSRS / 双波形）</h4><p>计划升级 FSRS 记忆调度、原声与录音双波形对比、理解力测验与端侧 G2P 音素诊断。</p></article>' +
      '</div>' +
    '</section>' +

    '<section class="card help-section">' +
      '<div class="help-sec-head">' +
        '<h3>常见问题（FAQ）</h3>' +
        '<span class="small muted">使用与部署高频疑问解答</span>' +
      '</div>' +
      '<div class="help-faq-list">' + faqHtml + '</div>' +
    '</section>';
}

function loadHelpPage() {
  renderHelpPage();
}
