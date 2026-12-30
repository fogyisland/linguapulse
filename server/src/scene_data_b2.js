/**
 * Scene-based English learning content — CEFR B2 (work & study).
 * Twenty scenes with register control (formal vs semi-formal), hedging and
 * negotiation language, plus longer system turns.
 */

export const B2_SCENES = [
  {
    id: 'b2-job-interview',
    level: 'B2',
    category: '职场',
    title: 'Job Interview',
    titleZh: '工作面试',
    minutes: 8,
    intro: {
      en: 'You are interviewing for a junior data analyst role at a tech company. The hiring manager closes your CV and leans forward.',
      zh: '你在一家科技公司面试初级数据分析师。招聘经理合上你的简历，身体前倾。',
    },
    roles: {
      system: { name: 'Hiring Manager', nameZh: '招聘经理' },
      user: { name: 'Candidate', nameZh: '候选人' },
    },
    tips: [
      '回答弱点题公式：真实弱点 + 补救行动 + 已见进步，切忌说"我太追求完美"。',
      '用 STAR 结构讲经历：Situation 情境 → Task 任务 → Action 行动 → Result 结果。',
    ],
    keyPhrases: [
      { en: 'I led a team of three on a dashboard migration.', zh: '我带领三人小组完成仪表盘迁移。' },
      { en: 'That is an area I have been actively improving.', zh: '这正是我一直在努力提升的方向。' },
      { en: 'I would welcome the chance to contribute to…', zh: '我很乐意有机会为……贡献力量' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for coming in. To start off, could you walk me through your background and what draws you to this role?',
          zh: '感谢面试。先请你介绍一下背景，以及为什么对这个职位感兴趣？',
        },
        choices: [
          { en: 'Of course. I have two years in analytics, mostly dashboards, and I am drawn to your data-driven culture.', zh: '好的。我有两年分析经验，主要做仪表盘，贵司的数据驱动文化很吸引我。', quality: 'best', feedback: '经验概括 + 与公司挂钩（drawn to your culture），开场满分。' },
          { en: 'I work two years analytics and I like your company.', zh: '我做了两年分析，喜欢你们公司。', quality: 'ok', feedback: '达意；drawn to this role 比 like 更正式。' },
          { en: 'My background is long story — I do many things.', zh: '我的背景说来话长——我做过很多事（无效）。', quality: 'weak', feedback: '开场要聚焦：I have two years in analytics, mostly…' },
        ],
        speechTip: 'drawn to 读 /drɔːn-tə/；analytics 重音在 an-a-LY-tics。',
      },
      {
        system: {
          en: 'Interesting. Tell me about a project you are genuinely proud of — and quantify the impact if you can.',
          zh: '有意思。讲一个你真心自豪的项目，最好能量化影响。',
        },
        choices: [
          { en: 'I led a dashboard migration for the sales team; reporting time dropped from two days to three hours.', zh: '我主导销售团队仪表盘迁移，报表时间从两天缩短到 3 小时。', quality: 'best', feedback: '动词 led + 量化结果（from X to Y），STAR 的 A 和 R 都齐了。' },
          { en: 'I made dashboards better and faster for sales team.', zh: '我把销售仪表盘做得更好更快。', quality: 'ok', feedback: '方向对；补上具体数字更有说服力。' },
          { en: 'Project is very good, everyone say thank you me.', zh: '项目很好大家都感谢我（空泛）。', quality: 'weak', feedback: '用数据说话：reporting time dropped from X to Y.' },
        ],
        speechTip: 'migration 读 /mai-GREI-shən/；dropped from…to… 语调自然下落。',
      },
      {
        system: {
          en: 'Impressive. Now, the harder one: what would you say is your greatest weakness?',
          zh: '不错。来个难一点的：你最大的弱点是什么？',
        },
        choices: [
          { en: 'Public speaking used to stall me, so I joined a speaking club — presentations now feel manageable.', zh: '公开演讲曾让我卡壳，所以我加入了演讲俱乐部——现在演示已经应付自如。', quality: 'best', feedback: '弱点 + 行动 + 已见进步，弱点题满分公式。' },
          { en: 'My weakness is speaking. I practice it now.', zh: '弱点是演讲，我现在练习。', quality: 'ok', feedback: '结构有了；用 used to + now 对比更显进步。' },
          { en: 'I have no weakness, I am perfect worker.', zh: '我没有弱点，我是完美员工（避答）。', quality: 'weak', feedback: '回避弱点会显得缺乏自省；坦诚 + 行动才是加分项。' },
        ],
        speechTip: 'used to 连读 /juːs-tə/；manageable 重音在 MA-na-gea-ble 的 MA。',
      },
      {
        system: {
          en: 'Fair answer. How do you handle conflicting priorities when two managers need reports on the same day?',
          zh: '合理。如果两位经理同一天都要报表，你怎么处理优先级冲突？',
        },
        choices: [
          { en: 'I would assess deadlines, flag the clash early, and propose a sequence both can agree on.', zh: '我会评估截止时间、尽早提示冲突，并提出双方都认可的顺序。', quality: 'best', feedback: 'flag early + propose a sequence——职场沟通的黄金动作。' },
          { en: 'I talk to them and decide which is first.', zh: '我跟他们聊然后决定先后。', quality: 'ok', feedback: '方向对；flag the clash early 是关键动作词。' },
          { en: 'I do first manager who come me first.', zh: '先来找我的先做（被动）。', quality: 'weak', feedback: '主动管理优先级，而不是被动排队。' },
        ],
        speechTip: 'priorities 读 /prai-PO-ri-tiz/；clash 短促有力。',
      },
      {
        system: {
          en: 'Good approach. Where do you see yourself in three years?',
          zh: '好方法。三年后你希望自己是什么状态？',
        },
        choices: [
          { en: 'Owning the reporting pipeline end to end, and mentoring one junior — growth here fits that.', zh: '端到端负责报表管道，并带一名新人——贵司的成长路径正契合这一点。', quality: 'best', feedback: '具体目标 + 与公司路径挂钩（fits that），避免空喊口号。' },
          { en: 'In three years I want to be senior analyst.', zh: '三年后我想成为高级分析师。', quality: 'ok', feedback: '目标明确；说明为什么在本公司能实现更佳。' },
          { en: 'Future I do not know, maybe boss maybe no.', zh: '未来不知道，也许当老板也许不当（无效）。', quality: 'weak', feedback: '给出具体方向：Owning X and mentoring Y.' },
        ],
        speechTip: 'pipeline 读 /PAIP-lain/；mentoring 重音在 MEN。',
      },
      {
        system: {
          en: 'That aligns well with our growth plan. One last thing — do you have any questions for us?',
          zh: '这与我们的发展规划很契合。最后一个问题——你有什么想问我们的吗？',
        },
        choices: [
          { en: 'Yes — what does success look like for this role in the first ninety days?', zh: '有——这个岗位前 90 天的成功标准是什么？', quality: 'best', feedback: '问 onboarding 目标，显示认真考虑入职后落地，面试官最爱。' },
          { en: 'What is the team like?', zh: '团队是什么样的？', quality: 'ok', feedback: '安全牌；问 90 天目标更能体现主动性。' },
          { en: 'No question, I am ready work.', zh: '没有问题，我准备好工作了（错失机会）。', quality: 'weak', feedback: '不提问显得兴趣不足，至少准备一个问题。' },
        ],
        speechTip: 'ninety days 连读 /NAIN-ti-deiz/；look like 语调上扬。',
      },
      {
        system: {
          en: 'A question I enjoy hearing! You will shadow a senior analyst for the first sprint. We will be in touch by Friday.',
          zh: '这个问题我很乐意听到！第一个冲刺你会跟随一位资深分析师。周五前我们会答复你。',
        },
        choices: [
          { en: 'That sounds great — I look forward to hearing from you. Thank you for your time.', zh: '太好了，期待您的消息。感谢您抽出时间。', quality: 'best', feedback: 'I look forward to hearing from you——面试收尾金句。' },
          { en: 'OK, I wait Friday. Thank you.', zh: '好，我等周五。谢谢。', quality: 'ok', feedback: '自然；look forward to 更正式。' },
          { en: 'You call me fast please I need job.', zh: '你快点打电话我需要工作（失分）。', quality: 'weak', feedback: '收尾保持专业，不催促：I look forward to hearing from you.' },
        ],
        speechTip: 'look forward to 后接 -ing：hearing。',
      },
    ],
    completion: {
      en: 'STAR story delivered, weakness owned, smart question asked — that is how you close an interview.',
      zh: 'STAR 故事、坦诚弱点、聪明提问——教科书式的面试收尾。',
    },
  },
  {
    id: 'b2-conference-call',
    level: 'B2',
    category: '职场',
    title: 'Conference Call Check-in',
    titleZh: '电话会议沟通',
    minutes: 7,
    intro: {
      en: 'A cross-timezone sync with the Berlin team. You dial in two minutes early, but there is a technical hiccup.',
      zh: '与柏林团队的跨时区同步会。你提前两分钟拨入，但设备出了点状况。',
    },
    roles: {
      system: { name: 'Project Lead', nameZh: '项目负责人' },
      user: { name: 'Engineer', nameZh: '工程师' },
    },
    tips: [
      '线上会议高频句：Sorry, you are breaking up a little / Could you go back one slide?',
      '接话 politely：Sorry to jump in, but… / Just to build on that…',
    ],
    keyPhrases: [
      { en: 'Sorry, your audio is breaking up — could you repeat that?', zh: '抱歉，你的声音断断续续，能重复一下吗？' },
      { en: 'Just to build on that point…', zh: '接着这一点补充一下……' },
      { en: 'Let me share my screen.', zh: '我来共享屏幕。' },
    ],
    turns: [
      {
        system: {
          en: 'Morning, all. We have Li on the line — Li, your mic seems to be crackling. Can you hear us okay?',
          zh: '各位早上好。李在线上——李，你的麦克风有杂音。你能听清我们吗？',
        },
        choices: [
          { en: 'I can hear you fine, but let me switch headsets — one second.', zh: '我能听清你们，但我换个耳机，稍等一秒。', quality: 'best', feedback: '确认对方 + 主动解决设备问题，线上会议素养满分。' },
          { en: 'Yes I hear you. Mic is bad, sorry.', zh: '能听到。麦克风不好，抱歉。', quality: 'ok', feedback: '达意；加 one second while I switch headsets 更利落。' },
          { en: 'You hear me? I hear you maybe you break.', zh: '你听得到我？我听你也许你断（混乱）。', quality: 'weak', feedback: '先确认自己这端：I can hear you fine.' },
        ],
        speechTip: 'crackling 读 /KRA-kliŋ/；one second 连读 /wʌn-SE-kənd/。',
      },
      {
        system: {
          en: 'Better now — all clear. Alright, sprint status: the API gateway is done; Li, where are we on the auth flow?',
          zh: '现在清楚了。好，冲刺状态：API 网关已完成；李，鉴权流程到哪了？',
        },
        choices: [
          { en: 'Auth flow is eighty percent done — code review is booked for tomorrow morning.', zh: '鉴权流程完成 80%，代码评审约在明早。', quality: 'best', feedback: '进度百分比 + 下一步动作，汇报黄金结构。' },
          { en: 'Almost finish. Tomorrow review.', zh: '快完了。明天评审。', quality: 'ok', feedback: '关键信息在；eighty percent done 更量化。' },
          { en: 'Auth is doing by me I do tomorrow.', zh: '鉴权我在做明天做（混乱）。', quality: 'weak', feedback: '报进度 + 下一步：eighty percent done, review booked for…' },
        ],
        speechTip: 'eighty percent 连读 /EI-ti-pə-SENT/；booked for tomorrow 弱读 for。',
      },
      {
        system: {
          en: 'Good. One concern from Berlin: the token expiry window differs from our spec. Can you walk us through it?',
          zh: '好。柏林有个疑问：令牌过期窗口与我们的规范不一致。能讲一下吗？',
        },
        choices: [
          { en: 'Happy to. Let me share my screen and go through the expiry logic slide by slide.', zh: '没问题。我共享屏幕，逐页过一遍过期逻辑。', quality: 'best', feedback: 'Happy to + share screen + 逐页讲解，应对质疑的标准动作。' },
          { en: 'I explain. Wait, I open slide.', zh: '我解释。等等我开幻灯片。', quality: 'ok', feedback: '可以；Let me share my screen 是标准句。' },
          { en: 'Why you doubt my auth flow is correct?', zh: '你为什么质疑我的鉴权是对的？（防御）。', quality: 'weak', feedback: '面对疑问用 Happy to walk you through it，不防御。' },
        ],
        speechTip: 'Happy to 连读 /HÆ-pi-tə/；slide by slide 平行结构重音交替。',
      },
      {
        system: {
          en: 'Thanks, that clarifies it — our spec was outdated, not your implementation. Just to build on that, shall we log a ticket to update the spec?',
          zh: '明白了——是我们的规范过时了，不是你的实现有问题。补充一下，要不要开个工单更新规范？',
        },
        choices: [
          { en: 'Agreed. I can file the ticket today and link both documents.', zh: '同意。我今天开工单并把两份文档都挂上链接。', quality: 'best', feedback: 'Agreed + 具体行动 + link documents，推动落地。' },
          { en: 'Yes, I do ticket.', zh: '好，我开工单。', quality: 'ok', feedback: '简短；file the ticket + today 更明确。' },
          { en: 'Ticket is your job not mine I think.', zh: '工单是你的活不是我的（推诿）。', quality: 'weak', feedback: '跨团队合作主动承担：I can file it today.' },
        ],
        speechTip: 'file the ticket 连读 /fail-ðə-TI-kit/。',
      },
      {
        system: {
          en: 'Perfect. Last item: demo for stakeholders on Thursday. Any risks I should flag to management?',
          zh: '好。最后一项：周四给利益相关方演示。有什么需要我向管理层提示的风险吗？',
        },
        choices: [
          { en: 'One minor risk: the test dataset is small, so numbers may shift. Nothing blocking.', zh: '一个小风险：测试数据集偏小，数字可能有出入，但都不阻塞。', quality: 'best', feedback: '主动报风险 + 严重度分级（minor / nothing blocking），管理视角满分。' },
          { en: 'Maybe small risk in data, but okay.', zh: '数据可能有点小风险，但还行。', quality: 'ok', feedback: '方向对；Nothing blocking 是关键判断词。' },
          { en: 'No risk no problem all perfect sure.', zh: '没风险没问题全完美确定（不真实）。', quality: 'weak', feedback: '真实项目总有风险，主动汇报更显可信。' },
        ],
        speechTip: 'dataset 重音在 DA-ta-set；blocking 读 /BLO-kiŋ/。',
      },
      {
        system: {
          en: 'Great summary. That is time, everyone. Li, thanks for walking us through the auth flow so clearly.',
          zh: '总结到位。时间到了各位。李，感谢你把鉴权流程讲得如此清楚。',
        },
        choices: [
          { en: 'My pleasure — I will send the recap and ticket link after this call.', zh: '应该的——会后我把要点和工单链接发出来。', quality: 'best', feedback: 'recap + 跟进动作，会议闭环收尾。' },
          { en: 'Thanks, bye everyone.', zh: '谢谢，大家再见。', quality: 'ok', feedback: '自然；承诺 recap 更显靠谱。' },
          { en: 'OK call finish I go eat lunch now.', zh: '好会议结束我去吃午饭（跑题）。', quality: 'weak', feedback: '收尾承诺下一步：I will send the recap after this call.' },
        ],
        speechTip: 'My pleasure 连读 /mai-PLE-zhər/；recap 读 /RI-kæp/。',
      },
    ],
    completion: {
      en: 'Mic fixed, status reported, risk flagged, recap promised — remote collaboration in English, mastered.',
      zh: '设备搞定、进度汇报、风险上报、纪要跟进——远程协作英语全部拿下。',
    },
  },
  {
    id: 'b2-apartment-viewing',
    level: 'B2',
    category: '生活',
    title: 'Apartment Viewing',
    titleZh: '租房看房',
    minutes: 7,
    intro: {
      en: 'You view a furnished one-bedroom flat. The letting agent unlocks the door and gestures for you to walk in first.',
      zh: '你看一套带家具的一居室。中介开门后示意你先进。',
    },
    roles: {
      system: { name: 'Letting Agent', nameZh: '中介' },
      user: { name: 'Prospective Tenant', nameZh: '准租客' },
    },
    tips: [
      '看房必问三件套：bills included?（含账单吗）/ deposit how much?（押金多少）/ notice period?（退租通知期）。',
      '谈判开场：Would you consider…?（您是否可以考虑……）比降价请求委婉。',
    ],
    keyPhrases: [
      { en: 'Are the utility bills included in the rent?', zh: '水电杂费包含在租金里吗？' },
      { en: 'Would you consider a six-month break clause?', zh: '您能考虑加六个月的退租条款吗？' },
      { en: 'What is the notice period?', zh: '退租提前通知期是多久？' },
    ],
    turns: [
      {
        system: {
          en: 'Afternoon! Lovely to meet you. Third floor, lift access, and as you can see — plenty of natural light.',
          zh: '下午好！很高兴见到你。三层，有电梯，如你所见——采光非常好。',
        },
        choices: [
          { en: 'The light is great indeed. Are the utility bills included in the rent?', zh: '采光确实好。水电杂费含在租金里吗？', quality: 'best', feedback: '先具体夸赞再抛关键问题，看房节奏满分。' },
          { en: 'Nice flat. Bills included?', zh: '不错。含账单吗？', quality: 'ok', feedback: '问到位；utility bills 是完整说法。' },
          { en: 'Light is coming I ask money bill pay who.', zh: '光进来了我问钱账单谁付（混乱）。', quality: 'weak', feedback: '标准问法：Are the utility bills included?' },
        ],
        speechTip: 'utility 读 /ju-TI-li-ti/；rent 短促收尾。',
      },
      {
        system: {
          en: 'Good question — water is included; electricity and broadband are on you, roughly sixty pounds a month.',
          zh: '好问题——水费包含；电费和宽带自理，每月大约 60 镑。',
        },
        choices: [
          { en: 'That is manageable. How much is the deposit, and is it protected in a scheme?', zh: '可以接受。押金多少？会存入监管计划吗？', quality: 'best', feedback: '问押金 + 是否受监管（protected in a scheme），老租客水准。' },
          { en: 'OK. How many deposit?', zh: '好。押金多少？', quality: 'ok', feedback: 'How much is the deposit? 才是对的问法。' },
          { en: 'Sixty pound is big money I no like.', zh: '60镑大钱我不喜欢（情绪化）。', quality: 'weak', feedback: '聚焦事实问询：deposit 多少、如何保护。' },
        ],
        speechTip: 'deposit 读 /di-PO-zit/；scheme 读 /skiːm/，ch 发 /k/。',
      },
      {
        system: {
          en: 'One month deposit, held in the government protection scheme as standard. Twelve-month contract with a six-month break clause.',
          zh: '一个月押金，按规定存入政府监管计划。12 个月合同，带 6 个月退租条款。',
        },
        choices: [
          { en: 'A six-month break clause is reassuring. What is the notice period after that?', zh: '有 6 个月退租条款就安心了。之后的提前通知期是多久？', quality: 'best', feedback: '确认条款 + 追问 notice period，合同细节全覆盖。' },
          { en: 'Good. Notice period is what?', zh: '好。通知期是什么？', quality: 'ok', feedback: 'What is the notice period? 语序更顺。' },
          { en: 'Break clause meaning I go home when?', zh: '退租条款意思是我什么时候能走？（问法生硬）。', quality: 'weak', feedback: '说：What is the notice period after the break clause?' },
        ],
        speechTip: 'reassuring 读 /riː-ə-SHU-ə-riŋ/；clause 读 /klɔːz/，s 发 /z/。',
      },
      {
        system: {
          en: 'Two months written notice. Now, I should mention there has been interest already — two viewings booked this week.',
          zh: '提前两个月书面通知。对了，已经有人感兴趣——本周约了两批看房。',
        },
        choices: [
          { en: 'I see. If we sign this week, would you consider taking five pounds off the monthly rent?', zh: '明白。如果本周签约，月租能否少 5 镑？', quality: 'best', feedback: '给出交换条件（本周签）再提请求，谈判得体。' },
          { en: 'Then I decide fast. Can rent be cheaper?', zh: '那我快点决定。租金能便宜吗？', quality: 'ok', feedback: '方向对；用 Would you consider…? 更委婉。' },
          { en: 'You say two people to scare me is not fair.', zh: '你说两个人是吓我不公平（对抗）。', quality: 'weak', feedback: '面对话术保持礼貌谈判：Would you consider…?' },
        ],
        speechTip: 'would you consider 连读 /wud-ju-kən-SI-dər/。',
      },
      {
        system: {
          en: 'Honest answer: the landlord is firm on five hundred, but he would cover the agency fee — usually two hundred pounds.',
          zh: '坦白说：房主坚持 500 镑租金，但愿意承担中介费——通常是 200 镑。',
        },
        choices: [
          { en: 'Covering the agency fee works for me — that is real savings. Shall we hold the flat for 48 hours?', zh: '免中介费对我来说是实在的优惠。能为我保留 48 小时吗？', quality: 'best', feedback: '接受替代方案 + 量化价值 + 提出锁定请求，谈判收官漂亮。' },
          { en: 'OK, fee covered is fine. I take it.', zh: '好，免中介费可以。我租了。', quality: 'ok', feedback: '爽快；加 Shall we hold it for 48 hours? 更稳。' },
          { en: 'No no I want rent cheaper or I go other house now.', zh: '不不必须便宜否则我现在走（威胁）。', quality: 'weak', feedback: '威胁式谈判易谈崩；接受替代方案更聪明。' },
        ],
        speechTip: 'agency fee 连读 /EI-jən-si-fiː/；savings 重音在 SAV。',
      },
      {
        system: {
          en: '48 hours it is — I will email you the tenancy agreement to review tonight. Welcome to the neighbourhood, almost!',
          zh: '就 48 小时——今晚我把租约发给你审阅。提前欢迎你成为邻居！',
        },
        choices: [
          { en: 'Perfect. I will read it carefully and reply tomorrow morning. Thanks for your flexibility!', zh: '好，我会仔细阅读明早回复。感谢你的灵活配合！', quality: 'best', feedback: '承诺审阅时间 + 致谢 flexibility（灵活让步），专业收尾。' },
          { en: 'Great, I check the paper tonight. Thanks.', zh: '好，我今晚看文件。谢谢。', quality: 'ok', feedback: '达意；tenancy agreement 是准确用词。' },
          { en: 'Paper contract I sign now fast fast.', zh: '合同我现在就签快快（冲动）。', quality: 'weak', feedback: '合同要仔细审：I will read it carefully first.' },
        ],
        speechTip: 'tenancy 读 /TE-nən-si/；flexibility 重音在 fle-XI-bi-li-ty 的 XI。',
      },
    ],
    completion: {
      en: 'Bills clarified, deposit protected, fee waived — you negotiated the flat like a seasoned renter.',
      zh: '账单明确、押金受保、中介费免除——你像老手一样谈下了这套公寓。',
    },
  },
  {
    id: 'b2-bank-account',
    level: 'B2',
    category: '生活',
    title: 'Opening a Bank Account',
    titleZh: '银行开户',
    minutes: 7,
    intro: {
      en: 'You have just started a job abroad and need a current account. The bank clerk waves you over to desk four.',
      zh: '你刚在国外入职，需要开一个活期账户。银行柜员示意你到 4 号窗口。',
    },
    roles: {
      system: { name: 'Bank Clerk', nameZh: '银行柜员' },
      user: { name: 'Customer', nameZh: '客户' },
    },
    tips: [
      '开户核心三证：passport 护照、proof of address 地址证明、employment contract 或 offer letter 雇佣证明。',
      '问清 monthly fee 月费 / overdraft 透支额度 / international transfer fee 国际汇款手续费。',
    ],
    keyPhrases: [
      { en: 'I would like to open a current account.', zh: '我想开一个活期账户。' },
      { en: 'What documents do I need to provide?', zh: '我需要提供哪些文件？' },
      { en: 'Are there fees for international transfers?', zh: '国际汇款有手续费吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning. How can we help you at desk four today?',
          zh: '早上好。4 号窗口有什么可以帮您？',
        },
        choices: [
          { en: 'Morning. I have just started a job here and would like to open a current account.', zh: '早上好。我刚在这边入职，想开一个活期账户。', quality: 'best', feedback: '说明背景 + 明确需求（current account），开场标准。' },
          { en: 'Hello. I want bank account new.', zh: '你好。我要新银行账户。', quality: 'ok', feedback: '达意；current account 是准确术语。' },
          { en: 'I need money card you give fast please.', zh: '我要银行卡快点给我（生硬）。', quality: 'weak', feedback: '先说明开户需求，流程才能顺畅。' },
        ],
        speechTip: 'current account 连读 /KU-rənt-ə-kaunt/。',
      },
      {
        system: {
          en: 'Certainly. For a standard current account you will need your passport, proof of address, and your employment contract.',
          zh: '好的。标准活期账户需要护照、地址证明和雇佣合同。',
        },
        choices: [
          { en: 'I have all three with me. Does the proof of address need to be a recent bill?', zh: '三样都带了。地址证明必须是近期账单吗？', quality: 'best', feedback: '材料齐备 + 追问具体要求（recent），专业。' },
          { en: 'I bring passport and one paper of home.', zh: '我带了护照和一张家里的纸。', quality: 'ok', feedback: '材料可能不够；proof of address 需是正式文件。' },
          { en: 'Document I no bring today you take photo me?', zh: '文件没带我拍照给你？（不对路）。', quality: 'weak', feedback: '开户必须原件：passport + proof of address + contract。' },
        ],
        speechTip: 'proof of address 连读 /pruː-və-və-DRES/。',
      },
      {
        system: {
          en: 'Within the last three months, yes — a utility bill or tenancy agreement works. Now, this account has a 6 pound monthly fee unless you keep 1,000 pounds in.',
          zh: '三个月内的，水电账单或租约都可以。此账户月费 6 镑，除非账户里保持 1000 镑余额。',
        },
        choices: [
          { en: 'So if I keep a 1,000 pound balance, the fee is waived — is that permanent?', zh: '保持 1000 镑余额就免月费——这是长期政策吗？', quality: 'best', feedback: '复述规则 + 追问长期性（permanent），防止后续变卦。' },
          { en: 'I understand, 1000 no fee.', zh: '懂了，1000 就没费。', quality: 'ok', feedback: '抓住了；确认 waived 是否 permanent 更稳。' },
          { en: 'Fee is not good I angry a little.', zh: '手续费不好我有点生气（情绪化）。', quality: 'weak', feedback: '聚焦规则：So the fee is waived if…?' },
        ],
        speechTip: 'waived 读 /weivd/；permanent 重音在 PUR-mə-nənt。',
      },
      {
        system: {
          en: 'It is the current policy — reviewable annually. Shall we proceed with the identity check now?',
          zh: '这是现行政策——每年复审。现在开始身份核验吗？',
        },
        choices: [
          { en: 'Yes, let us get started. I also want to ask about international transfers later.', zh: '开始吧。稍后我还想问国际汇款的事。', quality: 'best', feedback: '推进流程 + 预告下一个议题，效率满分。' },
          { en: 'OK start. Later I ask transfer.', zh: '好开始。稍后问转账。', quality: 'ok', feedback: '自然；I also want to ask about… 更完整。' },
          { en: 'Check me now I stand here long time tired.', zh: '现在查我站很久累了（情绪化）。', quality: 'weak', feedback: '配合流程：Yes, let us get started.' },
        ],
        speechTip: 'identity check 连读 /ai-DEN-ti-ti-tʃek/。',
      },
      {
        system: {
          en: 'Identity verified — all good. About transfers: standard SWIFT costs 15 pounds; the app-based option is free up to 2,000 a month.',
          zh: '身份核验通过。关于汇款：标准 SWIFT 每笔 15 镑；App 渠道每月 2000 镑内免手续费。',
        },
        choices: [
          { en: 'The app option suits me — my salary is under 2,000 for now. How long does it take to arrive?', zh: 'App 渠道适合我——目前工资在 2000 内。到账要多久？', quality: 'best', feedback: '选方案 + 给理由 + 追问到账时间，决策完整。' },
          { en: 'I take app way. Time arrive?', zh: '我选App。到账时间？', quality: 'ok', feedback: '选择明确；How long does it take to arrive? 更顺。' },
          { en: 'Fifteen pound is robbery I refuse.', zh: '15镑是抢钱我拒绝（对抗）。', quality: 'weak', feedback: '比较两个方案选合适的，而非情绪化拒绝。' },
        ],
        speechTip: 'SWIFT 读 /swift/；arrive 重音且拖长 /ə-RAIV/。',
      },
      {
        system: {
          en: 'Usually one working day within Europe, up to three worldwide. Your card and PIN will arrive separately within a week.',
          zh: '欧洲境内通常 1 个工作日，全球 3 天内。银行卡和密码将在一周内分开寄达。',
        },
        choices: [
          { en: 'Separately — got it, that is safer anyway. Thank you for walking me through everything.', zh: '分开寄——明白，这样更安全。谢谢你的详细讲解。', quality: 'best', feedback: 'got it + 理解原因（safer）+ 致谢，收尾从容。' },
          { en: 'OK two letter. Thanks a lot.', zh: '好两封信。多谢。', quality: 'ok', feedback: '达意；separately 是关键词，记住它。' },
          { en: 'Two mail slow I want card today now.', zh: '两封邮件慢我要今天卡（无理）。', quality: 'weak', feedback: '银行寄卡周期固定，回应理解即可：Got it.' },
        ],
        speechTip: 'separately 读 /SE-pə-ret-li/；PIN 四字母逐个读 /piː-ai-en/。',
      },
    ],
    completion: {
      en: 'Documents ready, fee policy decoded, transfer route chosen — your banking life abroad has officially started.',
      zh: '材料齐备、费用规则吃透、汇款渠道选定——海外银行生活正式开始。',
    },
  },
  {
    id: 'b2-thesis-supervisor',
    level: 'B2',
    category: '学术',
    title: 'Meeting Your Thesis Supervisor',
    titleZh: '与导师讨论论文',
    minutes: 7,
    intro: {
      en: 'Office hours with your thesis supervisor. You bring your literature review draft and a list of worries.',
      zh: '导师答疑时间。你带着文献综述初稿和一肚子问题来了。',
    },
    roles: {
      system: { name: 'Professor Hartley', nameZh: '哈特利教授' },
      user: { name: 'Masters Student', nameZh: '硕士生' },
    },
    tips: [
      '学术讨论礼貌插入：Could I push back on that a little?（能稍微反驳一下吗）',
      '不确定时用 hedging：It seems that… / The data suggest… 而不是说死。',
    ],
    keyPhrases: [
      { en: 'Could I push back on that a little?', zh: '这一点我能稍作反驳吗？' },
      { en: 'The literature suggests a different pattern.', zh: '文献呈现出另一种模式。' },
      { en: 'Would you recommend narrowing the scope?', zh: '您建议缩小范围吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Come in, come in. I have read your literature review — solid coverage, but the research question is hiding behind it.',
          zh: '请进请进。文献综述我看了——覆盖面扎实，但研究问题被埋在后面了。',
        },
        choices: [
          { en: 'I suspected as much. Would you recommend moving the research question to the opening paragraph?', zh: '我也怀疑这点。您建议把研究问题移到开篇吗？', quality: 'best', feedback: '回应 + 具体改法提问（moving to the opening），学术沟通利落。' },
          { en: 'OK I move question to front.', zh: '好我把问题移到前面。', quality: 'ok', feedback: '行动对；先确认方案（Would you recommend…?）更规范。' },
          { en: 'Why you say my question is hiding? I write clear.', zh: '你为什么说我的问题被埋？我写得很清楚（防御）。', quality: 'weak', feedback: '对导师反馈先确认再讨论，不要防御。' },
        ],
        speechTip: 'suspected 读 /sə-SPEK-tid/；opening paragraph 连读 /OU-pə-niŋ-PÆ-rə-grəf/。',
      },
      {
        system: {
          en: 'Exactly — a reader should find it within the first two sentences. What is your working question now, in one sentence?',
          zh: '正是——读者要能在开头两句内找到它。你目前的工作问题是什么？一句话说。',
        },
        choices: [
          { en: 'How does remote work affect early-career collaboration in tech firms?', zh: '远程办公如何影响科技公司的早期职业协作？', quality: 'best', feedback: '一句话讲清变量与对象，研究问题表述合格。' },
          { en: 'My question is remote work and collaboration, many aspects.', zh: '我的问题是远程办公与协作，很多方面。', quality: 'ok', feedback: '范围太大；限定 population（tech firms）+ 变量。' },
          { en: 'Question is very big, all about work future.', zh: '问题很大，关于工作的未来全部（空泛）。', quality: 'weak', feedback: '一句话限定：How does X affect Y in Z?' },
        ],
        speechTip: 'early-career 连读 /UR-li-KÆ-riə/；variables 语调平缓清晰。',
      },
      {
        system: {
          en: 'Better, but "tech firms" is still broad. Do you intend to survey employees, or interview them?',
          zh: '好些了，但“科技公司”仍太宽。你打算发问卷还是做访谈？',
        },
        choices: [
          { en: 'A mixed approach: a survey across three mid-sized firms, then interviews with twelve employees.', zh: '混合方法：先对三家中型公司发问卷，再访谈 12 名员工。', quality: 'best', feedback: '方法 + 样本规模，量化具体，方法论合格。' },
          { en: 'Survey maybe and interview maybe both.', zh: '也许问卷也许访谈都要。', quality: 'ok', feedback: '两者都行但要给规模：three firms, twelve interviews.' },
          { en: 'I do all method, more data more good.', zh: '我用所有方法，数据越多越好（错误观念）。', quality: 'weak', feedback: '方法要与问题匹配，不求多而求精。' },
        ],
        speechTip: 'survey 读 /SUR-vei/（名词）；mid-sized 连读 /mid-saizd/。',
      },
      {
        system: {
          en: 'Twelve interviews is workable for a masters. One caution: your survey instrument borrows heavily from Chen 2021 — is that attribution clear?',
          zh: '12 个访谈对硕士论文可行。提醒一点：你的问卷大量借用陈 2021——标注清楚了吗？',
        },
        choices: [
          { en: 'It is cited in footnotes, but I should restructure it and attribute the core scale properly in the text.', zh: '脚注里有引用，但我应该重组结构，并在正文里正式标注核心量表来源。', quality: 'best', feedback: '承认不足 + 提出规范改法（attribute properly），学术诚信意识满分。' },
          { en: 'I cite Chen in footnote, is that not enough?', zh: '脚注引用了陈，还不够吗？', quality: 'ok', feedback: '脚注可以，但核心量表要在正文明确标注。' },
          { en: 'Borrow is normal in survey, everyone do.', zh: '问卷借用很正常大家都这样（错误观念）。', quality: 'weak', feedback: '借用可以，标注必须到位，否则是学术诚信问题。' },
        ],
        speechTip: 'attribution 读 /æ-tri-BIU-shən/；cite 读 /sait/ 与 site 同音。',
      },
      {
        system: {
          en: 'Glad you see it that way. Now, about your timeline — defence is in June, and it is already March. Are you on track?',
          zh: '很高兴你这么想。关于时间线——6 月答辩，现在已是 3 月。进度跟得上吗？',
        },
        choices: [
          { en: 'Data collection ends in April, analysis in May — tight, but I have buffer weeks built in.', zh: '4 月完成数据收集，5 月分析——紧凑，但我预留了缓冲周。', quality: 'best', feedback: '时间线 + buffer（缓冲）概念，项目管理意识好。' },
          { en: 'I think finish in May, no problem.', zh: '我想 5 月完成，没问题。', quality: 'ok', feedback: '乐观；说出具体 buffer 计划更可信。' },
          { en: 'Time is enough always I work fast fast.', zh: '时间总够我干活很快（盲目乐观）。', quality: 'weak', feedback: '给节点 + 缓冲：April collection, May analysis, buffer built in.' },
        ],
        speechTip: 'buffer 读 /BU-fər/；tight 短促收尾。',
      },
      {
        system: {
          en: 'Good. One last thing: your writing is clear, but watch hedging — several claims are stated as facts. Which ones would you soften?',
          zh: '好。最后一点：行文清晰，但注意限定表述——好几个论断写成了事实。你会软化哪些？',
        },
        choices: [
          { en: 'The productivity claim in section two — I would add "the data suggest" and a confidence caveat.', zh: '第二部分的生产力论断——我会加上“数据表明”和可信度说明。', quality: 'best', feedback: '定位具体 + hedging 工具（the data suggest + caveat），学术表达成熟。' },
          { en: 'Maybe I change some words to softer.', zh: '也许我把一些词改软。', quality: 'ok', feedback: '方向对；指出具体论断 + 用 the data suggest。' },
          { en: 'Fact is fact I no change true thing.', zh: '事实就是事实不改真东西（误解）。', quality: 'weak', feedback: '有限证据需 hedging：The data suggest…' },
        ],
        speechTip: 'caveat 读 /KE-vi-æt/；suggest 尾音轻 /s/。',
      },
    ],
    completion: {
      en: 'Question sharpened, methods sized, attribution fixed, timeline buffered — your thesis is on a healthy track.',
      zh: '问题聚焦、方法定模、引用合规、时间留缓冲——论文进度健康。',
    },
  },
  {
    id: 'b2-performance-review',
    level: 'B2',
    category: '职场',
    title: 'Quarterly Performance Review',
    titleZh: '季度绩效面谈',
    minutes: 7,
    intro: {
      en: 'It is your first quarterly review at the company. Your manager has booked a 30-minute one-on-one.',
      zh: '这是你入职后的第一次季度绩效面谈，主管预约了 30 分钟的一对一。',
    },
    roles: {
      system: { name: 'Manager', nameZh: '部门经理' },
      user: { name: 'Employee', nameZh: '员工' },
    },
    tips: [
      '自评用数据说话："I shipped two features that cut load time by 30%."',
      '谈短板要带改进计划："X is my gap; my plan is Y."',
      '争取资源要具体："A senior reviewer would help me deliver Y."',
    ],
    keyPhrases: [
      { en: 'In Q3 I delivered X, which improved Y.', zh: '三季度我交付了 X，改进了 Y。' },
      { en: 'My gap is delegation — my plan is to fix it with...', zh: '我的短板是授权，我的改进计划是……' },
      { en: 'What would "exceeds expectations" look like next quarter?', zh: '下季度"超出预期"的标准是什么？' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for making time. Let\'s start with the wins — what are you proudest of this quarter?',
          zh: '谢谢抽时间。先聊亮点——这个季度你最自豪的是什么？',
        },
        choices: [
          {
            en: 'Shipping the search redesign on time — search usage is up 22% and related support tickets dropped by half.',
            zh: '搜索改版按时上线——使用量涨了 22%，相关工单少了一半。',
            quality: 'best',
            feedback: '成果+两个量化指标，一分钟立住"高绩效"人设。',
          },
          {
            en: 'I worked very hard on many things this quarter.',
            zh: '这季度我在很多事情上都非常努力。',
            quality: 'ok',
            feedback: '态度分满分、事实分零分；评审要的是可验证的成果。',
          },
          {
            en: 'Honestly? Keeping my head down and surviving the reorg.',
            zh: '说实话？低头干活，在组织调整里活下来。',
            quality: 'weak',
            feedback: '自嘲式开场会让评审失去锚点，把你的贡献也一并抹掉。',
          },
        ],
        speechTip: 'redesign 读 /ˌriː-dɪ-ˈzaɪn/；22% 读 "twenty-two percent"。',
      },
      {
        system: {
          en: 'Strong numbers. Where do you feel you fell short?',
          zh: '数字漂亮。你觉得自己哪里没做到位？',
        },
        choices: [
          {
            en: 'I underestimated the migration — it slipped two weeks. I\'ve since started buffer-planning every estimate.',
            zh: '我低估了迁移的难度——延误了两周。之后我开始给每个估算留缓冲。',
            quality: 'best',
            feedback: '认领+具体改进动作，这是面试级的短板答案。',
          },
          {
            en: 'Nothing major comes to mind, really.',
            zh: '真想不起来什么大的问题。',
            quality: 'ok',
            feedback: '完全想不起短板显得缺乏自省；准备一个"真短板+改进"更可信。',
          },
          {
            en: 'The timeline was unrealistic. Not my fault.',
            zh: '时间表本来就不现实。不是我的错。',
            quality: 'weak',
            feedback: '甩锅损害信任；即便有客观因素，先讲自己的可控部分。',
          },
        ],
        speechTip: 'migration 读 /maɪ-ˈɡreɪ-ʃən/；buffer-planning 连读 /ˈbʌ-fə-ˈplæ-nɪŋ/。',
      },
      {
        system: {
          en: 'Good awareness. What support would help you next quarter?',
          zh: '自省到位。下季度什么支持对你最有用？',
        },
        choices: [
          {
            en: 'A senior reviewer for the migration, and a short course on distributed systems — both directly feed the roadmap.',
            zh: '给迁移配一位资深评审，再加一门分布式系统短课——两项都直接服务路线图。',
            quality: 'best',
            feedback: '资源请求具体且能说清如何转化为产出，批准率最高。',
          },
          {
            en: 'Maybe some training, if possible.',
            zh: '如果可以的话，也许来点培训。',
            quality: 'ok',
            feedback: '方向对但太模糊；"什么培训、解决什么问题"要说清。',
          },
          {
            en: 'A promotion. That would fix everything.',
            zh: '升职。升了职一切问题都解决。',
            quality: 'weak',
            feedback: '把晋升当资源要求是错位；晋升是产出结果，不是输入条件。',
          },
        ],
        speechTip: 'distributed 读 /dɪ-ˈstrɪ-bju-tɪd/；roadmap 读 /ˈrəʊd-mæp/。',
      },
      {
        system: {
          en: 'Noted. Let\'s set goals — what does success look like for you in Q4?',
          zh: '记下了。定一下目标——四季度对你来说什么叫成功？',
        },
        choices: [
          {
            en: 'Migration done with zero critical incidents, and the search ranking experiment shipped to 20% of users.',
            zh: '迁移完成且零重大事故，搜索排序实验推送到 20% 用户。',
            quality: 'best',
            feedback: '两条目标都带可验收标准，主管可以直接写进 OKR。',
          },
          {
            en: 'Finish the migration, hopefully.',
            zh: '完成迁移吧，希望如此。',
            quality: 'ok',
            feedback: '目标单一且靠"希望"；"hopefully" 在目标设定里是减分词。',
          },
          {
            en: 'Whatever you decide. You\'re the boss.',
            zh: '您定就行。您是老板。',
            quality: 'weak',
            feedback: '放弃目标设定等于放弃绩效话语权；目标要自己先有草稿。',
          },
        ],
        speechTip: 'critical incidents 连读 /ˈkrɪ-tɪ-kəl-ˈɪn-sɪ-dənts/；experiment 读 /ɪk-ˈsper-ɪ-mənt/。',
      },
      {
        system: {
          en: 'Concrete — I like it. For "exceeds expectations", I\'d add mentoring one junior.',
          zh: '很具体，我喜欢。要够"超出预期"，我建议加上带一位新人。',
        },
        choices: [
          {
            en: 'Deal — I\'ll pair with the new hire on onboarding docs. Shall we review progress monthly?',
            zh: '成交——我带新人熟悉入职文档。我们每月核对一次进展？',
            quality: 'best',
            feedback: '当场接下目标并加设检查节奏，把口头共识变成管理机制。',
          },
          {
            en: 'OK, I can mentor someone.',
            zh: '行，我可以带带人。',
            quality: 'ok',
            feedback: '接受了但没定对象与节奏；"带谁、怎么带、多久复盘"要落地。',
          },
          {
            en: 'Mentoring? I don\'t have time for that.',
            zh: '带人？我没时间。',
            quality: 'weak',
            feedback: '当着主管拒绝发展目标，等于亲手把"超出预期"降级。',
          },
        ],
        speechTip: 'mentoring 读 /ˈmen-tə-rɪŋ/；new hire 连读 /njuː-ˈhaɪə/。',
      },
      {
        system: {
          en: 'Monthly it is. Overall a solid "meets", trending up. Well done.',
          zh: '那就每月一次。总体"符合预期"，趋势向上。干得不错。',
        },
        choices: [
          {
            en: 'Thank you — I\'ll send the Q4 goals summary in writing today so we\'re aligned.',
            zh: '谢谢——我今天就把四季度目标书面发给您，确保我们理解一致。',
            quality: 'best',
            feedback: '书面确认是绩效面谈的点睛之笔，避免三个月后记忆偏差。',
          },
          {
            en: 'Thanks. See you next month.',
            zh: '谢谢。下个月见。',
            quality: 'ok',
            feedback: '礼貌收尾；少了书面确认这一步，共识容易走样。',
          },
          {
            en: 'Only "meets"? After all that?',
            zh: '才"符合预期"？就这？',
            quality: 'weak',
            feedback: '评级是结果不是谈判对象；当场不满只会显得情绪化。',
          },
        ],
        speechTip: 'trending up 连读 /ˈtren-dɪŋ-ʌp/；aligned 读 /əˈlaɪnd/。',
      },
    ],
    completion: {
      en: 'Wins quantified, gaps owned, resources requested, goals locked — that\'s how a review becomes a career lever.',
      zh: '成果量化、短板认领、资源申请、目标锁定——绩效面谈就该谈成职业杠杆。',
    },
  },
  {
    id: 'b2-client-complaint',
    level: 'B2',
    category: '职场',
    title: 'Client Complaint Call',
    titleZh: '客户投诉电话处理',
    minutes: 7,
    intro: {
      en: 'A key client calls: their order is five days late and their product launch depends on it. You are the account manager.',
      zh: '核心客户来电：订单晚了五天，而他们的发布会全靠这批货。你是客户经理。',
    },
    roles: {
      system: { name: 'Client', nameZh: '客户' },
      user: { name: 'Account Manager', nameZh: '客户经理' },
    },
    tips: [
      '先共情再解释："You\'re right to flag this — let me walk you through it."',
      '补偿要当场给出且已授权："I\'ve authorized a 10% credit on this order."',
      '防再犯要讲机制，不讲态度："We\'ve added a daily confirmation checkpoint."',
    ],
    keyPhrases: [
      { en: 'You\'re right to raise this — let me walk you through what happened.', zh: '您提出这个问题完全合理，我来说明情况。' },
      { en: 'We can expedite the shipment to arrive by Friday.', zh: '我们可以把货加急到周五送达。' },
      { en: 'Here\'s what we\'ll change so this doesn\'t happen again.', zh: '我们会这样调整，确保不再发生。' },
    ],
    turns: [
      {
        system: {
          en: 'I\'ll be direct — our order is five days late and our launch is next Monday. What\'s going on?',
          zh: '我直说了——订单晚了五天，我们下周一就发布会。到底怎么回事？',
        },
        choices: [
          {
            en: 'You\'re right to flag this, and I\'m sorry for the silence. Let me give you the status first, then the fix.',
            zh: '您提醒得对，之前的沉默我道歉。我先说现状，再讲补救方案。',
            quality: 'best',
            feedback: '认账+道歉+议程设置，三步把失控的电话拉回掌控。',
          },
          {
            en: 'There was a shipping delay. Very sorry about that.',
            zh: '发货出了延误。非常抱歉。',
            quality: 'ok',
            feedback: '道歉到位但没有议程；客户接下来还是会追问细节。',
          },
          {
            en: 'The port is busy. Supply chains are hard these days, you know?',
            zh: '港口忙。现在供应链都难，您懂的？',
            quality: 'weak',
            feedback: '用宏观理由开脱最激怒客户；先认自己的账再说环境。',
          },
        ],
        speechTip: 'expedite 读 /ˈek-spə-daɪt/；flag this 连读 /flæɡ-ðɪs/。',
      },
      {
        system: {
          en: 'Fine. So where exactly is my order?',
          zh: '行。那我的货现在到底在哪？',
        },
        choices: [
          {
            en: 'It cleared our warehouse Tuesday and is at the regional hub. I can expedite delivery to Friday morning.',
            zh: '周二已出我们仓库，现在在区域枢纽。我可以加急到周五上午送达。',
            quality: 'best',
            feedback: '位置准确+补救动作带时间点，客户焦虑直接减半。',
          },
          {
            en: 'I think it is at a warehouse somewhere. I will check.',
            zh: '我记得在某个仓库。我去查一下。',
            quality: 'ok',
            feedback: '"某个仓库+我去查"会让客户觉得你并不掌控他的订单。',
          },
          {
            en: 'Somewhere between here and there. These things take time.',
            zh: '在这和那之间吧。这种事就是慢。',
            quality: 'weak',
            feedback: '模糊位置+消极态度，是客服语录反面教材第一页。',
          },
        ],
        speechTip: 'regional hub 连读 /ˈriː-dʒə-nəl-hʌb/；warehouse 读 /ˈweə-haʊs/。',
      },
      {
        system: {
          en: 'Friday morning works, barely. What do I get for the trouble?',
          zh: '周五上午勉强赶上。这次麻烦你们打算怎么补？',
        },
        choices: [
          {
            en: 'I\'ve authorized a 10% credit on this order, plus free shipping on your next two.',
            zh: '我已批准本单 10% 的退款额度，外加接下来两单免运费。',
            quality: 'best',
            feedback: '已授权的补偿当场给出，最止损也最有诚意；"authorized" 是关键词。',
          },
          {
            en: 'Maybe... a discount? I will ask my manager.',
            zh: '也许……给个折扣？我问问经理。',
            quality: 'ok',
            feedback: '把补偿挂起等审批，客户会觉得自己不重要；提前备好授权额度。',
          },
          {
            en: 'We don\'t do compensation for weather delays.',
            zh: '天气原因造成的延误我们不做补偿。',
            quality: 'weak',
            feedback: '本单延误是内部流程问题，搬出免责条款等于火上浇油。',
          },
        ],
        speechTip: 'authorized 读 /ˈɔː-θə-raɪzd/；credit 在此指退款额度，读 /ˈkre-dɪt/。',
      },
      {
        system: {
          en: 'Better. But why did it happen — I need to trust this won\'t repeat.',
          zh: '好些了。但为什么会发生——我要相信它不会再犯。',
        },
        choices: [
          {
            en: 'Root cause: our logistics provider switched systems last week and two pickups were missed. We\'ve since added a daily confirmation with them.',
            zh: '根因是物流商上周切换系统导致两次揽收漏单。我们已经加了每日确认机制。',
            quality: 'best',
            feedback: '根因+已落地的机制，把"信任"建立在流程而非道歉上。',
          },
          {
            en: 'We had some internal problems. We will improve.',
            zh: '内部出了些问题。我们会改进。',
            quality: 'ok',
            feedback: '方向对但全是模糊词；"root cause + mechanism" 才能重建信任。',
          },
          {
            en: 'Honestly, it\'s the courier\'s fault, not ours.',
            zh: '说实话，是快递公司的错，不是我们的。',
            quality: 'weak',
            feedback: '甩锅供应商在客户眼里等于甩锅给你自己；供应商也是你的责任范围。',
          },
        ],
        speechTip: 'root cause 连读 /ˈruːt-kɔːz/；pickups 读 /ˈpɪk-ʌps/。',
      },
      {
        system: {
          en: 'And if Friday slips again?',
          zh: '那如果周五又延误了呢？',
        },
        choices: [
          {
            en: 'If it slips, I\'ll call you Thursday noon with a backup: air freight on us, arrival Saturday guaranteed.',
            zh: '如果又延误，周四中午我会带着备用方案打电话：我们承担空运费，保证周六到。',
            quality: 'best',
            feedback: '给出明确触发条件和成本已定的 Plan B，重建信任最有效的一招。',
          },
          {
            en: 'It will not slip. I promise.',
            zh: '不会再延误。我保证。',
            quality: 'ok',
            feedback: '空头保证撑不住追问；客户要的是"万一"，不是"一定"。',
          },
          {
            en: 'Let\'s hope for the best.',
            zh: '祈祷顺利吧。',
            quality: 'weak',
            feedback: '"听天由命"是客服禁语；Plan B 才是职业化的标志。',
          },
        ],
        speechTip: 'air freight 读 /eə-freɪt/；guaranteed 读 /ˌɡær-ən-ˈtiːd/。',
      },
      {
        system: {
          en: 'Air freight on us — okay, that\'s a fair safety net. Send me the plan in writing.',
          zh: '空运你们承担——好，这个安全网公道。书面方案发我。',
        },
        choices: [
          {
            en: 'Done — you\'ll have a written timeline and the credit memo within the hour. Thank you for bearing with us.',
            zh: '没问题——一小时内书面时间线和退款单都会到您邮箱。感谢您的耐心。',
            quality: 'best',
            feedback: '承诺兑现时限+感谢收尾，把危机电话谈成信任升级的机会。',
          },
          {
            en: 'OK, I will email you later.',
            zh: '好，我稍后发邮件。',
            quality: 'ok',
            feedback: '承诺了但没有时限；"within the hour" 这种边界让承诺可信。',
          },
          {
            en: 'In writing? We usually just do calls...',
            zh: '还要书面？我们一般都打电话……',
            quality: 'weak',
            feedback: '抗拒书面确认会让客户怀疑你反悔；白纸黑字才是职业操守。',
          },
        ],
        speechTip: 'credit memo 读 /ˈkre-dɪt-ˈme-məʊ/；bearing with 连读 /ˈbeə-rɪŋ-wɪð/。',
      },
    ],
    completion: {
      en: 'De-escalated with facts, compensated with authority, prevented with process — the account is saved.',
      zh: '用事实降温、用授权补偿、用流程防再犯——客户稳稳保住了。',
    },
  },
  {
    id: 'b2-conference-networking',
    level: 'B2',
    category: '学术',
    title: 'Networking at a Research Conference',
    titleZh: '学术会议交流合作',
    minutes: 7,
    intro: {
      en: 'You are a postdoc at a machine-learning conference. Coffee break — the author of a paper you admired is standing by the poster wall.',
      zh: '你是机器学习会议上的博士后。茶歇时间，你 admire 的一篇论文的作者正站在海报墙旁。',
    },
    roles: {
      system: { name: 'Dr. Okafor', nameZh: 'Okafor 博士' },
      user: { name: 'Postdoc', nameZh: '博士后' },
    },
    tips: [
      '学术搭讪从对方的论文切入："Your take on X was refreshing — especially Y."',
      '一句话介绍研究：问题+方法。"We tackle A using B."',
      '合作意向要具体："Would you be open to sharing the dataset for a replication study?"',
    ],
    keyPhrases: [
      { en: 'Your approach to sparse attention was really clever.', zh: '你们对稀疏注意力的处理非常巧妙。' },
      { en: 'We tackle the same problem from the data side.', zh: '我们从数据角度攻同一个问题。' },
      { en: 'Would you be open to a small collaboration?', zh: '你愿意做个小型合作吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Quite a crowd at your poster earlier — congratulations!',
          zh: '刚才你的海报前人不少——祝贺！',
        },
        choices: [
          {
            en: 'Thank you! Actually, I\'ve been meaning to meet you — your sparse-attention trick in Tuesday\'s talk was elegant.',
            zh: '谢谢！其实我正想认识您——周二报告里那个稀疏注意力技巧非常漂亮。',
            quality: 'best',
            feedback: '把赞美给对方并落到具体细节，是打开学术社交最优雅的钥匙。',
          },
          {
            en: 'Thanks. I know your paper also.',
            zh: '谢谢。我也知道您的论文。',
            quality: 'ok',
            feedback: '礼貌合格但"也知道"太平淡；点出具体哪部分打动了你，对话立刻升温。',
          },
          {
            en: 'Yes, my poster is very popular. Everyone loves it.',
            zh: '是的，我的海报非常受欢迎。大家都爱它。',
            quality: 'weak',
            feedback: '自夸开场会把对话聊死；把聚光灯先给对方才能打开话匣。',
          },
        ],
        speechTip: 'sparse 读 /spɑːs/；elegant 读 /ˈe-lɪ-ɡənt/。',
      },
      {
        system: {
          en: 'Ha, kind of you — it took three failed attempts to get right. What\'s your angle on attention?',
          zh: '哈，谢谢——那个技巧试错三次才成功。你从什么角度研究注意力？',
        },
        choices: [
          {
            en: 'We attack it from the data side: curriculum sampling to make dense attention affordable at 128k context.',
            zh: '我们从数据侧切入：用课程采样让稠密注意力在 128k 上下文下算得起。',
            quality: 'best',
            feedback: '角度+方法+关键数字，三句话立住研究人设，专业对话顺畅展开。',
          },
          {
            en: 'We study attention too. Different method.',
            zh: '我们也研究注意力。方法不同。',
            quality: 'ok',
            feedback: '信息量为零；"different" 之后的那句话才是对方真正想听的。',
          },
          {
            en: 'Our model is bigger than yours, naturally.',
            zh: '我们的模型自然比你们的大。',
            quality: 'weak',
            feedback: '学术交流不是军备竞赛攀比；用方法与洞察对话，不用体量。',
          },
        ],
        speechTip: 'curriculum 读 /kə-ˈrɪ-kyə-ləm/；128k 读 "one twenty-eight k"。',
      },
      {
        system: {
          en: 'Curriculum sampling — interesting. Does it hold up on out-of-domain data?',
          zh: '课程采样——有意思。在域外数据上依然成立吗？',
        },
        choices: [
          {
            en: 'It holds on two of three benchmarks; the biomedical set is our weak spot, likely tokenizer artifacts.',
            zh: '三个基准里两个成立；生物医学集是我们的弱项，疑似 tokenizer 的伪影问题。',
            quality: 'best',
            feedback: '主动亮出失败案例并给出归因假设，诚实+专业是最高级的自信。',
          },
          {
            en: 'Mostly yes, I think so.',
            zh: '基本成立吧，我觉得。',
            quality: 'ok',
            feedback: '"基本成立"经不起追问；具体到哪个基准、什么原因才立得住。',
          },
          {
            en: 'It works on everything. No weaknesses.',
            zh: '什么数据都行。没有弱点。',
            quality: 'weak',
            feedback: '"零弱点"的宣告在同行面前等于零可信度；弱点才是讨论的入口。',
          },
        ],
        speechTip: 'benchmarks 读 /ˈbentʃ-mɑːks/；artifacts 读 /ˈɑː-tɪ-fækts/。',
      },
      {
        system: {
          en: 'Honest and specific — refreshing. Our biomedical corpus might help; we released it last month.',
          zh: '诚实又具体——难得。我们的生物医学语料库也许用得上，上个月刚开源。',
        },
        choices: [
          {
            en: 'That would be a huge leg up. Would you be open to a replication study together — your corpus, our sampler?',
            zh: '那将是巨大的助力。您愿意合作一个复现研究吗——您的语料，我们的采样器？',
            quality: 'best',
            feedback: '当场提出具体到分工的合作提案，把善意转化为机会。',
          },
          {
            en: 'Oh, nice. Maybe useful for us.',
            zh: '哦，不错。也许对我们有用。',
            quality: 'ok',
            feedback: '把对方的善意晾在一边是最贵的社交失误；当场回应并提案。',
          },
          {
            en: 'Send me the link. I will look sometime.',
            zh: '把链接发我。我有空看看。',
            quality: 'weak',
            feedback: '"有空看看"等于终结对话；机会只留给当场有动作的人。',
          },
        ],
        speechTip: 'replication 读 /ˌre-plɪ-ˈkeɪ-ʃən/；corpus 读 /ˈkɔː-pəs/。',
      },
      {
        system: {
          en: 'In principle, yes — I\'d want a short proposal first. Are you on the usual channels?',
          zh: '原则上可以——不过我想先看个简短提案。常用渠道能联系到你吗？',
        },
        choices: [
          {
            en: 'I\'ll email you a one-pager this week — methods, timeline, and authorship split up front.',
            zh: '本周我把一页纸提案发您——方法、时间线、署名分配都写在开头。',
            quality: 'best',
            feedback: '响应快+结构全+主动谈署名，学术合作的信任三件套一步配齐。',
          },
          {
            en: 'Sure, find me online.',
            zh: '行，网上找我。',
            quality: 'ok',
            feedback: '把推进责任丢给对方；提案是你欠的第一步，不是对方。',
          },
          {
            en: 'Proposal? We can just start coding tonight!',
            zh: '提案？我们今晚就能开写代码！',
            quality: 'weak',
            feedback: '热情有余结构不足；没有书面框架的合作往往无疾而终。',
          },
        ],
        speechTip: 'one-pager 读 /wʌn-ˈpeɪ-dʒə/；authorship 读 /ˈɔː-θə-ʃɪp/。',
      },
      {
        system: {
          en: 'A person after my own heart. Here\'s my card — mention the poster chat in the subject line.',
          zh: '和我想法一致的人。这是我的名片——邮件主题里提一下海报聊天。',
        },
        choices: [
          {
            en: 'Will do. It was a genuine pleasure, Dr. Okafor — see you at the banquet.',
            zh: '一定。非常荣幸，Okafor 博士——晚宴见。',
            quality: 'best',
            feedback: '答应细节+真诚致谢+接住场景钩子，关系在告别时又进一层。',
          },
          {
            en: 'Thank you. See you around.',
            zh: '谢谢。回头见。',
            quality: 'ok',
            feedback: '礼貌收尾；接住"晚宴"这个再会钩子能让联系更自然。',
          },
          {
            en: 'Card? Just follow me on every platform.',
            zh: '名片？各平台都关注我就行。',
            quality: 'weak',
            feedback: '学术圈的有效渠道是邮件不是社交平台；尊重对方的联系方式偏好。',
          },
        ],
        speechTip: 'subject line 连读 /ˈsʌb-dʒɪkt-laɪn/；banquet 读 /ˈbæŋ-kwɪt/。',
      },
    ],
    completion: {
      en: 'Praise given, research pitched, collaboration seeded — networking is a sport, and you just scored.',
      zh: '赞美到位、研究讲清、合作播种——学术社交是一场运动，而你刚刚得分。',
    },
  },
  {
    id: 'b2-insurance-claim',
    level: 'B2',
    category: '生活',
    title: 'Home Insurance Claim Call',
    titleZh: '家庭保险理赔电话',
    minutes: 7,
    intro: {
      en: 'A burst pipe flooded part of your flat last night. You are calling your home insurance company to start a claim.',
      zh: '昨晚水管爆裂淹了公寓一角，你正在给家庭保险公司打电话报案理赔。',
    },
    roles: {
      system: { name: 'Claims Agent', nameZh: '理赔专员' },
      user: { name: 'Policyholder', nameZh: '投保人' },
    },
    tips: [
      '报案先给保单号和时间线："Policy 88123, incident last night around 9 pm."',
      '问清自付额："What\'s my excess for water damage?"（水损的自付额是多少？）',
      '受损物保留到查勘完成，所有费用留发票。',
    ],
    keyPhrases: [
      { en: 'I\'d like to file a claim for water damage.', zh: '我要申报一起水损理赔。' },
      { en: 'What\'s my excess on this type of claim?', zh: '这类理赔我的自付额是多少？' },
      { en: 'Could I get the claim number, please?', zh: '请给我案件号好吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Claims department, this is Sarah. How can I help?',
          zh: '理赔部，我是 Sarah。有什么能帮您？',
        },
        choices: [
          {
            en: 'Hi Sarah. I\'d like to file a claim — a pipe burst last night and water damaged the hallway and one sofa.',
            zh: '你好 Sarah。我要报一起理赔——昨晚水管爆裂，淹了走廊和一张沙发。',
            quality: 'best',
            feedback: '诉求+事件+受损范围一次报齐，报案效率满分。',
          },
          {
            en: 'Water problem in my flat. I claim insurance.',
            zh: '我家进水了。我报保险。',
            quality: 'ok',
            feedback: '大意对但太粗；时间、受损物都是必填项，一次说全省两轮。',
          },
          {
            en: 'Something broke. Send someone to pay me.',
            zh: '东西坏了。派人给我赔钱。',
            quality: 'weak',
            feedback: '理赔需要事实与证据；命令式开场让专员无从立案。',
          },
        ],
        speechTip: 'file a claim 连读 /faɪ-lə-kleɪm/；pipe burst 连读 /paɪp-bɜːst/。',
      },
      {
        system: {
          en: 'I\'m sorry to hear that. Can I take your policy number and the date of the incident?',
          zh: '很遗憾听到这个。能给我保单号和事发日期吗？',
        },
        choices: [
          {
            en: 'Policy 88123 under Li Wen. The burst was yesterday around 9 pm; I shut the mains by 9:20.',
            zh: '保单 88123，投保人李文。昨晚 9 点左右爆管，9:20 就关了总阀。',
            quality: 'best',
            feedback: '保单+投保人+时间线+止损动作，专业到让专员眼前一亮。',
          },
          {
            en: 'Number is... wait, I find it. One moment.',
            zh: '保单号是……等等，我找找。稍等。',
            quality: 'ok',
            feedback: '找号可以理解；提前把保单和事发时间写在纸上会更从容。',
          },
          {
            en: 'I don\'t know numbers. You find me in the system.',
            zh: '我不知道号码。你系统里找我吧。',
            quality: 'weak',
            feedback: '连保单号都不提供会拖慢整个流程；报案前把材料摆在手边。',
          },
        ],
        speechTip: 'policy number 连读 /ˈpɒ-lɪ-si-ˈnʌm-bə/；mains（总阀）读 /meɪnz/。',
      },
      {
        system: {
          en: 'Found it. Water damage is covered; your excess is 150 pounds. Have you taken photos?',
          zh: '查到了。水损在保障范围内；自付额 150 镑。拍照了吗？',
        },
        choices: [
          {
            en: 'Yes — 24 photos plus a short video of the source pipe, all timestamped last night.',
            zh: '拍了——24 张照片加上源管短视频，全都带昨晚时间戳。',
            quality: 'best',
            feedback: '证据量+证据质量（时间戳）双达标，理赔一路绿灯。',
          },
          {
            en: 'Some photos on my phone, I think.',
            zh: '手机里好像有几张照片。',
            quality: 'ok',
            feedback: '"好像有"在理赔里是危险词；整理好证据清单再打电话。',
          },
          {
            en: 'Photos? I already threw everything out.',
            zh: '照片？我把东西都扔了。',
            quality: 'weak',
            feedback: '丢掉受损物等于丢掉证据；理赔现场要保留到查勘完成。',
          },
        ],
        speechTip: 'timestamped 读 /ˈtaɪm-stæmpt/；excess（自付额）读 /ɪk-ˈses/。',
      },
      {
        system: {
          en: 'Excellent documentation. An assessor can visit Thursday 10 am — does that work?',
          zh: '证据非常完善。查勘员周四上午 10 点上门——方便吗？',
        },
        choices: [
          {
            en: 'Thursday 10 am works. Should I keep the damaged items until then?',
            zh: '周四 10 点可以。受损物品在那之前要保留吗？',
            quality: 'best',
            feedback: '确认时间并主动确认证据保管要求，流程意识一流。',
          },
          {
            en: 'Thursday OK, I think.',
            zh: '周四吧，应该行。',
            quality: 'ok',
            feedback: '确认了时间但没问保管要求；扔早了会自担损失。',
          },
          {
            en: 'Come today! I am very busy Thursday!',
            zh: '今天就来！周四我很忙！',
            quality: 'weak',
            feedback: '查勘排期是调度问题不是态度问题；硬要求加急通常办不到。',
          },
        ],
        speechTip: 'assessor 读 /ə-ˈse-sə/；damaged items 连读 /ˈdæ-mɪ-dʒd-ˈaɪ-təmz/。',
      },
      {
        system: {
          en: 'Yes, please keep everything for the assessor. Emergency plumbing repair is reimbursable up to 200 pounds.',
          zh: '是的，查勘前请保留所有物品。紧急水管维修费可报销，上限 200 镑。',
        },
        choices: [
          {
            en: 'Noted — I\'ll send the plumber\'s invoice with the claim number as reference.',
            zh: '记下了——我会把水管工发票附上案件号一起发过去。',
            quality: 'best',
            feedback: '报销规则+凭证规范一并落实，理赔零返工。',
          },
          {
            en: 'OK, invoice later.',
            zh: '好，发票晚点给。',
            quality: 'ok',
            feedback: '口头答应不如当场说清"怎么给、什么时候给"。',
          },
          {
            en: 'I fix myself already. No receipt, cash deal.',
            zh: '我自己已经修好了。没发票，现金交易。',
            quality: 'weak',
            feedback: '无票据的现金交易无法核销；务必走正规渠道并索取发票。',
          },
        ],
        speechTip: 'reimbursable 读 /ˌriː-ɪm-ˈbɜː-sə-bəl/；invoice 读 /ˈɪn-vɔɪs/。',
      },
      {
        system: {
          en: 'Perfect. Your claim number is CLM-40219 — keep it for all correspondence.',
          zh: '完美。您的案件号是 CLM-40219——所有往来都请引用它。',
        },
        choices: [
          {
            en: 'CLM-40219, saved and screenshotted. Thanks for making this painless, Sarah.',
            zh: 'CLM-40219，记下并截图了。谢谢你把这事办得这么顺畅，Sarah。',
            quality: 'best',
            feedback: '复述案件号+致谢，把一次灾难理赔变成一次愉快服务体验。',
          },
          {
            en: 'Got it. Thank you.',
            zh: '记住了。谢谢。',
            quality: 'ok',
            feedback: '收下案件号；截图存档这个动作更保险。',
          },
          {
            en: 'CLM-what? Spell it. Never mind, I call again later.',
            zh: 'CLM 什么？拼一下。算了，我之后再打吧。',
            quality: 'weak',
            feedback: '放弃记录案件号等于放弃理赔；听不清就请对方拼写或重发邮件。',
          },
        ],
        speechTip: 'claim number 连读 /kleɪm-ˈnʌm-bə/；correspondence 读 /ˌkɒ-rɪ-ˈspɒn-dəns/。',
      },
    ],
    completion: {
      en: 'Claim filed, evidence timestamped, assessor booked — disaster managed like a project.',
      zh: '报案立案、证据带时间戳、查勘排期——把灾难处理成了一个项目。',
    },
  },
  {
    id: 'b2-project-update',
    level: 'B2',
    category: '职场',
    title: 'Project Update to the Director',
    titleZh: '项目进度汇报',
    minutes: 7,
    intro: {
      en: 'Monthly steering meeting: you are the project lead reporting the ERP migration status to the director. One vendor milestone is slipping.',
      zh: '月度指导委员会：你是项目负责人，向总监汇报 ERP 迁移进展。其中一个供应商里程碑正在延误。',
    },
    roles: {
      system: { name: 'Director', nameZh: '总监' },
      user: { name: 'Project Lead', nameZh: '项目负责人' },
    },
    tips: [
      '汇报结构：进度 → 风险 → 对策 → 需要的决策。',
      '风险要量化："Vendor slip is two weeks; critical path impact is nine days."',
      '带方案要决策："Option A costs X, Option B delays Y — I recommend A."',
    ],
    keyPhrases: [
      { en: 'Overall we\'re 80% complete, on budget.', zh: '总体完成 80%，预算内。' },
      { en: 'The vendor milestone has slipped two weeks.', zh: '供应商里程碑已延误两周。' },
      { en: 'I recommend Option A; I need your sign-off today.', zh: '我建议方案 A，今天需要您拍板。' },
    ],
    turns: [
      {
        system: {
          en: 'Right, the migration. Give me the two-minute version.',
          zh: '好，迁移项目。给我两分钟版本。',
        },
        choices: [
          {
            en: '80% complete, on budget, data migration done for two of three modules — but the vendor\'s interface milestone slipped two weeks.',
            zh: '完成 80%、预算内，三个模块里两个的数据迁移已完成——但供应商的接口里程碑延误了两周。',
            quality: 'best',
            feedback: '进度、成本、亮点、风险四要素两句话讲完，结构化汇报的范本。',
          },
          {
            en: 'Mostly good. Some problems with vendor, small delays.',
            zh: '基本都好。供应商有点问题，小的延误。',
            quality: 'ok',
            feedback: '定性有余定量不足；"两周"和"80%"这类数字才是汇报的硬通货。',
          },
          {
            en: 'It\'s complicated. Lots of moving parts. Hard to say.',
            zh: '很复杂。牵一发动全身。不好说。',
            quality: 'weak',
            feedback: '"说不清"是汇报大忌；领导要的是结构化摘要，不是免责声明。',
          },
        ],
        speechTip: 'migration 读 /maɪ-ˈɡreɪ-ʃən/；milestone 读 /ˈmaɪl-stəʊn/。',
      },
      {
        system: {
          en: 'Two weeks — how does that hit the go-live?',
          zh: '两周——对上线日期影响多大？',
        },
        choices: [
          {
            en: 'Critical path impact is nine days. If we absorb it internally, go-live holds; if not, we slip a week.',
            zh: '关键路径影响 9 天。内部消化则上线不变；消化不了就顺延一周。',
            quality: 'best',
            feedback: '量化影响+给出分支情景，总监要的决策信息一次给足。',
          },
          {
            en: 'Maybe one week late. We will see.',
            zh: '也许晚一周。到时候看。',
            quality: 'ok',
            feedback: '"到时候看"是把决策推回给领导；先给出情景分析再谈结论。',
          },
          {
            en: 'It will be fine. Don\'t worry about it.',
            zh: '没问题的。您别担心。',
            quality: 'weak',
            feedback: '空洞的安抚最让人不安；风险要靠数字和预案管理，不靠嘴。',
          },
        ],
        speechTip: 'critical path 连读 /ˈkrɪ-tɪ-kəl-pɑːθ/；go-live 读 /ˈɡəʊ-laɪv/。',
      },
      {
        system: {
          en: 'Absorb how, exactly?',
          zh: '"内部消化"具体指什么？',
        },
        choices: [
          {
            en: 'Pull two contractors from the analytics team for three weeks — 30k internal cost, no new hiring.',
            zh: '从数据分析组借调两名外包三周——内部成本 3 万，不新增招聘。',
            quality: 'best',
            feedback: '方案带资源来源、期限、成本三要素，直接可批。',
          },
          {
            en: 'Add some people. I handle it.',
            zh: '加些人。我来搞定。',
            quality: 'ok',
            feedback: '"我来搞定"很豪迈但不可审计；成本和期限才是决策依据。',
          },
          {
            en: 'The team will work weekends for free.',
            zh: '让团队免费周末加班。',
            quality: 'weak',
            feedback: '"免费加班"不可持续也有合规风险；方案要有成本和期限。',
          },
        ],
        speechTip: 'contractors 读 /kən-ˈtræk-təz/；analytics 读 /æ-nə-ˈle-tɪks/。',
      },
      {
        system: {
          en: '30k is real money. What happens if we do nothing?',
          zh: '3 万不是小钱。如果我们什么都不做呢？',
        },
        choices: [
          {
            en: 'Go-live moves to the 28th, which collides with the year-end freeze — realistically a January launch.',
            zh: '上线会挪到 28 号，撞上年底冻结期——实际上就是一月上线。',
            quality: 'best',
            feedback: '把"什么都不做"的成本具体化到日期与连锁后果，比较基础立刻建立。',
          },
          {
            en: 'Then we delay, I guess.',
            zh: '那就延期呗，我猜。',
            quality: 'ok',
            feedback: '结论对但推理缺位；把延误的连锁后果说出来才有说服力。',
          },
          {
            en: 'Nothing! The vendor will magically catch up.',
            zh: '没事！供应商会神奇地赶上来。',
            quality: 'weak',
            feedback: '把项目押在"魔法"上是管理失职；备选情景必须摆上台面。',
          },
        ],
        speechTip: 'collides with 读 /kə-ˈlaɪdz-wɪð/；freeze（冻结期）读 /friːz/。',
      },
      {
        system: {
          en: 'So it\'s 30k now or a six-week slip. Your recommendation?',
          zh: '所以要么现在花 3 万，要么延六周。你的建议是？',
        },
        choices: [
          {
            en: 'The contractors — the January window also eats our training time, so the true cost of "nothing" is higher than 30k.',
            zh: '借调外包——一月上线的窗口还会吃掉培训时间，"什么都不做"的真实成本高于 3 万。',
            quality: 'best',
            feedback: '用隐性成本支撑建议，把决策从价格比较升维成价值比较。',
          },
          {
            en: 'Contractors, probably better.',
            zh: '外包吧，可能更好。',
            quality: 'ok',
            feedback: '建议正确但论证薄弱；加一句"为什么"立刻提升说服力。',
          },
          {
            en: 'Whichever is cheaper on paper.',
            zh: '纸面上哪个便宜选哪个。',
            quality: 'weak',
            feedback: '纸面便宜常常是最贵的选项；项目决策要看总成本。',
          },
        ],
        speechTip: 'recommendation 读 /ˌre-kə-men-ˈdeɪ-ʃən/；true cost 连读 /truː-kɒst/。',
      },
      {
        system: {
          en: 'Convince me the contractors land in three weeks.',
          zh: '说服我外包三周内能交付。',
        },
        choices: [
          {
            en: 'Fixed scope, a demo every Friday, and I personally review their first pull request on day one.',
            zh: '范围锁定、每周五演示，第一天我就亲自评审他们的第一个提交。',
            quality: 'best',
            feedback: '用机制回答信心问题：范围、节奏、亲力亲为三重保障。',
          },
          {
            en: 'I will supervise them closely.',
            zh: '我会严密监督他们。',
            quality: 'ok',
            feedback: '态度有了但没有机制；"每周演示+首日评审"才是可验证的承诺。',
          },
          {
            en: 'Trust me. It will work out.',
            zh: '相信我。会有办法的。',
            quality: 'weak',
            feedback: '"相信我"不是交付计划；把保障机制说成可检查的动作。',
          },
        ],
        speechTip: 'pull request 读 /pʊl-rɪ-ˈwest/；fixed scope 连读 /fɪkst-skəʊp/。',
      },
    ],
    completion: {
      en: 'Status in two minutes, risk quantified, option costed, decision won — steering meetings fear you now.',
      zh: '两分钟讲清、风险量化、方案带价、决策拿到——指导委员会开始怕你了。',
    },
  },
  {
    id: 'b2-supplier-negotiation',
    level: 'B2',
    category: '职场',
    title: 'Annual Contract Renewal Negotiation',
    titleZh: '供应商年度合同续签谈判',
    minutes: 8,
    intro: {
      en: 'Annual renewal season: the supplier\'s account manager wants 8% up. You are the procurement lead with a renewal strategy.',
      zh: '年度续约季：供应商客户经理提出涨价 8%。你是手握续约策略的采购负责人。',
    },
    roles: {
      system: { name: 'Supplier Rep', nameZh: '供应商代表' },
      user: { name: 'Procurement Lead', nameZh: '采购负责人' },
    },
    tips: [
      '涨价先拆构成：\"Walk me through the cost breakdown behind the 8%.\"',
      '用结构换价格：更长合同期+更大用量 = 价格冻结。',
      '口头共识必须落到附件：SLA、评审节奏、调价公式。',
    ],
    keyPhrases: [
      { en: 'Before we discuss the number, walk me through the cost breakdown.', zh: '讨论数字之前，先给我讲讲成本构成。' },
      { en: 'A three-year term with a 20% volume increase, in exchange for a price freeze.', zh: '三年合同期加 20% 用量增长，换取价格冻结。' },
      { en: 'I need the delivery SLA and the review cadence in the annex.', zh: '我需要把交货 SLA 和评审节奏写进附件。' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for making time. Let me be upfront: with logistics and materials costs up, we\'re proposing an 8% increase from April.',
          zh: '感谢抽时间。我直说：物流和原材料成本上涨，我们提议四月起涨价 8%。',
        },
        choices: [
          {
            en: 'I hear the pressure — before we discuss the number, could you walk me through the cost breakdown behind the 8%?',
            zh: '压力我理解——在讨论数字之前，能先讲讲这 8% 背后的成本构成吗？',
            quality: 'best',
            feedback: '不拒绝对手命题，先要证据；拆解构成是所有谈判的第一块多米诺。',
          },
          {
            en: 'Eight percent is a lot. Why so high?',
            zh: '8% 太多了。为什么这么高？',
            quality: 'ok',
            feedback: '方向对但只是质疑；\"拆开看\"才能找到谈判的支点。',
          },
          {
            en: 'If you raise it, we switch suppliers. Simple as that.',
            zh: '你们敢涨，我们就换供应商。就这么简单。',
            quality: 'weak',
            feedback: '开局就掀桌等于放弃谈判筹码；更换供应商本身也有切换成本。',
          },
        ],
        speechTip: 'upfront 读 /ʌp-ˈfrʌnt/；breakdown 读 /ˈbreɪk-daʊn/。',
      },
      {
        system: {
          en: 'Fair ask. Five points is raw materials, two is freight, one is the new packaging spec you requested.',
          zh: '要求合理。5 个点是原材料，2 个点是运费，1 个点是你们要求的新包装规格。',
        },
        choices: [
          {
            en: 'The packaging spec was our ask — we\'ll absorb that point. Freight we can tackle together with consolidated shipping. Materials is the only real conversation.',
            zh: '包装规格是我们提的需求——那 1 个点我们消化。运费可以用拼装运输一起压。材料才是唯一真正要谈的。',
            quality: 'best',
            feedback: '逐项认领+给出解法，把 8% 的命题拆成了可以逐个击破的子问题。',
          },
          {
            en: 'OK, that explains it. So the 8% stands?',
            zh: '好吧，说得通了。所以 8% 就这么定了？',
            quality: 'ok',
            feedback: '解释被听懂了但没被利用；构成拆解的目的是找还价空间。',
          },
          {
            en: 'All suppliers inflate these breakdowns. Numbers first, stories later.',
            zh: '所有供应商都会夸大这些构成。先给数字，别讲故事。',
            quality: 'weak',
            feedback: '对方已经给了数字，你还在重复开场白；不信任就不该坐到这张桌子前。',
          },
        ],
        speechTip: 'consolidated 读 /kən-ˈsɒ-lɪ-deɪ-tɪd/；absorb 读 /əb-ˈzɔːb/。',
      },
      {
        system: {
          en: 'So your counter is on materials — go ahead.',
          zh: '所以你的还价集中在材料——请讲。',
        },
        choices: [
          {
            en: 'Here\'s our structure: three-year term, volume up 20% from Q3 — in exchange, price freeze in year one, capped at 3% after.',
            zh: '我们的结构是：三年合同期，三季度起用量增长 20%——作为交换，第一年价格冻结，之后涨幅封顶 3%。',
            quality: 'best',
            feedback: '给对方确定性（长约+增量）换取己方确定性（冻结+封顶），结构化还价的范本。',
          },
          {
            en: 'Could you do better than 8%? Any discount possible?',
            zh: '能比 8% 好一点吗？有折扣空间吗？',
            quality: 'ok',
            feedback: '讨价还价没错但没有结构；对方只能象征性让 1 个点。',
          },
          {
            en: 'Fine, 8% it is. Let\'s move on to delivery dates.',
            zh: '行吧，就 8%。我们谈交货日期吧。',
            quality: 'weak',
            feedback: '第一轮就让步透支了全部筹码；后面每一轮你都只能看着对方脸色。',
          },
        ],
        speechTip: 'counter 读 /ˈkaʊn-tə/；capped at 连读 /kæpt-æt/。',
      },
      {
        system: {
          en: 'That structure needs my director\'s sign-off. What I can offer today is 5%.',
          zh: '这个结构需要我们总监批准。今天我能给到的是 5%。',
        },
        choices: [
          {
            en: 'Five percent on a one-year extension isn\'t the trade we discussed. What if we improve your cash flow — 14-day payment terms for a further two points?',
            zh: '只延一年合同换 5% 不是我们谈的那笔交易。换个思路：我们把付款周期缩到 14 天，换你再让 2 个点？',
            quality: 'best',
            feedback: '识别对方真正在乎的东西（现金流）并把它变成货币，谈判升维。',
          },
          {
            en: 'Let\'s meet in the middle at five, then.',
            zh: '那就折中取五吧。',
            quality: 'ok',
            feedback: '接受了 5% 却丢掉了三年长约的结构价值；折扣没有换来任何承诺。',
          },
          {
            en: 'Your director needs to learn respect! Get them on the phone now!',
            zh: '你们总监得学学什么叫尊重！现在就给我打电话！',
            quality: 'weak',
            feedback: '越级施压只会让对方更强硬；谈判对手说\"需要审批\"时，检验的是你的结构是否有吸引力。',
          },
        ],
        speechTip: 'sign-off 读 /ˈsaɪn-ɒf/；cash flow 连读 /kæʃ-fləʊ/。',
      },
      {
        system: {
          en: '14-day terms are attractive... I can take 4% with the volume commitment and quarterly reviews.',
          zh: '14 天账期很有吸引力……接受用量承诺加季度评审的话，我可以批 4%。',
        },
        choices: [
          {
            en: 'Four percent works if it\'s in writing: volume commitment, quarterly cost review, and the delivery SLA we discussed — all in the annex.',
            zh: '4% 可以，前提是落在纸面上：用量承诺、季度成本评审、还有我们谈过的交货 SLA——全部写进附件。',
            quality: 'best',
            feedback: '接受前把所有口头共识钉进附件，谈判成果才真正属于你。',
          },
          {
            en: 'OK, 4%. Send me the contract sometime.',
            zh: '好，4%。合同有空发我。',
            quality: 'ok',
            feedback: '成交了但口头协议会蒸发；\"sometime\" 是合同管理的大敌。',
          },
          {
            en: 'Shake on it — no paper needed between friends.',
            zh: '握个手吧——朋友之间不需要白纸黑字。',
            quality: 'weak',
            feedback: '供应商的人事变动会带走一切\"友情\"；商业协议只认文本。',
          },
        ],
        speechTip: 'annex（附件）读 /ˈæ-neks/；cadence 读 /ˈkeɪ-dəns/。',
      },
      {
        system: {
          en: 'Draft by Friday, legal the week after. Good session — firm but fair.',
          zh: '周五出草案，下周法务过。谈得不错——强硬但公道。',
        },
        choices: [
          {
            en: 'Agreed. I\'ll send the consolidated shipping data tomorrow so legal has the full picture. Same time next quarter for the first review?',
            zh: '成交。明天我把拼装运输的数据发过去，让法务看到全貌。首次评审就定下季度同一时间？',
            quality: 'best',
            feedback: '主动供给法务所需材料+锁定首次评审时间，执行节奏在谈笑间定死。',
          },
          {
            en: 'Thanks. See you next quarter.',
            zh: '谢谢。下季度见。',
            quality: 'ok',
            feedback: '礼貌收尾；评审的具体时间和数据安排没定，执行会松。',
          },
          {
            en: 'Next time I\'ll squeeze harder — don\'t get comfortable.',
            zh: '下次我会压得更狠——别太舒服了。',
            quality: 'weak',
            feedback: '把对手变成假想敌，下一轮谈判对方一定带着更硬的报价来。',
          },
        ],
        speechTip: 'draft 读 /drɑːft/；squeeze 读 /skwiːz/。',
      },
    ],
    completion: {
      en: 'Breakdown dissected, structure traded for price, SLA pinned on paper — a renewal both sides can defend internally.',
      zh: '成本拆解、结构换价、SLA 落纸——一份双方都能对内交代的续约。',
    },
  },
  {
    id: 'b2-grad-school-interview',
    level: 'B2',
    category: '学术',
    title: 'Graduate Admission Interview',
    titleZh: '研究生录取面试',
    minutes: 8,
    intro: {
      en: 'Final-round interview for the computational linguistics MSc. The professor on the panel skips your CV and starts with questions.',
      zh: '计算语言学硕士的终面。面试教授跳过你的简历，直接开问。',
    },
    roles: {
      system: { name: 'Professor Hale', nameZh: 'Hale 教授' },
      user: { name: 'Applicant', nameZh: '申请者' },
    },
    tips: [
      '研究兴趣要落到具体问题：\"Why does X happen under Y conditions?\"',
      '匹配度是关键：引用对方实验室的具体成果说明\"为什么是这里\"。',
      '被挑战时先承认再给方法，防御姿态是面试大忌。',
    ],
    keyPhrases: [
      { en: 'My research question is X — specifically why it happens under Y.', zh: '我的研究问题是 X——具体来说，为什么它在 Y 条件下发生。' },
      { en: 'Your 2024 paper changed how I think about this problem.', zh: '您 2024 年的论文改变了我对这个问题的思考。' },
      { en: 'Fair point — my plan to address it is...', zh: '说得对——我的应对方案是……' },
    ],
    turns: [
      {
        system: {
          en: 'Let\'s skip the CV — tell me the research question you actually lose sleep over.',
          zh: '简历就不看了——说一个让你真正睡不着觉的研究问题。',
        },
        choices: [
          {
            en: 'Why do small-language models drift on low-resource dialects — is it tokenizer coverage or training-data frequency? I suspect we can separate the two with controlled corpora.',
            zh: '为什么小语种模型在低资源方言上会漂移——是分词器覆盖率还是训练数据频率的问题？我怀疑用受控语料可以把两者分离开。',
            quality: 'best',
            feedback: '问题具体+变量明确+方法可执行，一分钟立住研究人设。',
          },
          {
            en: 'I\'m interested in low-resource languages generally.',
            zh: '我对低资源语言领域普遍感兴趣。',
            quality: 'ok',
            feedback: '领域没错但停留在领域；\"问题\"与\"领域\"的差别就是录取与备选的差别。',
          },
          {
            en: 'Everything in NLP fascinates me. It\'s all so exciting.',
            zh: 'NLP 里的一切都让我着迷。全都太令人兴奋了。',
            quality: 'weak',
            feedback: '什么都着迷等于什么都不着迷；教授想找的是聚焦的脑子。',
          },
        ],
        speechTip: 'tokenizer 读 /ˈtəʊ-kə-naɪ-zə/；corpora 读 /ˈkɔː-pərə/。',
      },
      {
        system: {
          en: 'Ambitious. Why this lab specifically?',
          zh: '有野心。为什么偏偏是我们实验室？',
        },
        choices: [
          {
            en: 'Your 2024 paper on frequency-scaled evaluation changed how I think about benchmarks — and the lab\'s corpus infrastructure is exactly what my controlled-study design needs.',
            zh: '您 2024 年那篇频率缩放评估的论文改变了我对基准测试的理解——而且实验室的语料基础设施正是我的受控研究设计所需要的。',
            quality: 'best',
            feedback: '引用具体论文+落到设施匹配，\"为什么是这里\"答得无可挑剔。',
          },
          {
            en: 'Your program is highly ranked, and the city is lovely.',
            zh: '你们项目排名很高，城市也很漂亮。',
            quality: 'ok',
            feedback: '真话但谁都能说；没有一条理由是只属于这个实验室的。',
          },
          {
            en: 'I applied to eight programs; you replied first.',
            zh: '我申请了八个项目，你们回复最快。',
            quality: 'weak',
            feedback: '诚实过头等于没有动机；面试要的不是日程效率，是学术吸引。',
          },
        ],
        speechTip: 'benchmarks 读 /ˈbentʃ-mɑːks/；infrastructure 读 /ˈɪn-frə-strʌk-tʃə/。',
      },
      {
        system: {
          en: 'Your proposal tests on forty speakers per dialect. Reviewers will ask about statistical power. Defend it.',
          zh: '你的提案每个方言只测 40 个发音人。审稿人会质疑统计效力。为它辩护。',
        },
        choices: [
          {
            en: 'Fair hit. Forty is thin for generalization — I\'d run a pilot, publish the power analysis, and extend with community-sourced recordings flagged as validation-only.',
            zh: '说得对。40 人对泛化来说太薄——我会先跑试点、发表效力分析，再用社区采集的录音扩展，并明确标注为仅验证用途。',
            quality: 'best',
            feedback: '承认+补救三步走，样本质疑被转化为严谨性的证明。',
          },
          {
            en: 'I could collect more speakers, I suppose.',
            zh: '我大概可以多采集一些发音人。',
            quality: 'ok',
            feedback: '补救意识有了但没方案；\"更多\"是多少、怎么算效力，才是教授想听的。',
          },
          {
            en: 'Forty is plenty. Quality over quantity.',
            zh: '40 个足够了。质量比数量重要。',
            quality: 'weak',
            feedback: '嘴硬对抗统计常识，等于当场演示自己经不起审稿。',
          },
        ],
        speechTip: 'statistical power 读 /stə-ˈtɪs-tɪ-kəl-ˈpaʊə/；generalization 读 /ˌde-nə-rə-laɪ-ˈzeɪ-ʃən/。',
      },
      {
        system: {
          en: 'Funding — are you expecting the TA stipend, and could you cover intro statistics?',
          zh: '资助方面——你预期拿助教津贴吧？你能教统计导论吗？',
        },
        choices: [
          {
            en: 'Yes to the stipend as the base plan; I\'ve tutored stats for two years and would genuinely enjoy the intro course. My living costs are covered beyond that.',
            zh: '津贴作为基本盘，是的；我教过两年统计辅导，真心喜欢导论课。除此之外的生活开支我已有安排。',
            quality: 'best',
            feedback: '资助计划清楚+胜任课程有据+经济自立有安排，成熟申请者的标准答案。',
          },
          {
            en: 'Whatever funding is available.',
            zh: '有什么资助就接受什么。',
            quality: 'ok',
            feedback: '灵活但没有规划；教授想知道你能否安稳度过两年。',
          },
          {
            en: 'Money doesn\'t matter to me. Knowledge is the real salary.',
            zh: '钱对我无所谓。知识才是真正的薪水。',
            quality: 'weak',
            feedback: '清高救不了房租；回避资助问题只会让教授担心你的可持续性。',
          },
        ],
        speechTip: 'stipend 读 /ˈstaɪ-pend/；intro statistics 读 /ˈɪn-trəʊ-stə-ˈtɪs-tɪks/。',
      },
      {
        system: {
          en: 'Your questions? Make them count.',
          zh: '你有什么问题？让它们值钱。',
        },
        choices: [
          {
            en: 'Two: how do you prefer students to surface problems — weekly one-on-ones or issues in a shared doc? And what\'s the lab\'s norm on first-authorship order?',
            zh: '两个：您更希望学生怎么暴露问题——每周一对一，还是共享文档里的 issue？另外实验室对一作排序的惯例是什么？',
            quality: 'best',
            feedback: '问工作方式+问署名规则，既专业又直指研究生涯的核心关切。',
          },
          {
            en: 'No questions, I\'m flexible.',
            zh: '没有问题，我很灵活。',
            quality: 'ok',
            feedback: '\"没意见\"在面试里是减分项；提问恰恰是展示思考深度的免费机会。',
          },
          {
            en: 'How many weeks of holiday do students get?',
            zh: '学生每年有几周假期？',
            quality: 'weak',
            feedback: '假期不是不能问，但作为唯一的问题出现，动机立刻被重新解读。',
          },
        ],
        speechTip: 'first-authorship 读 /fɜːst-ˈɔː-θə-ʃɪp/；norm 读 /nɔːm/。',
      },
      {
        system: {
          en: 'Good answers. You\'ll hear by March 15.',
          zh: '回答得不错。3 月 15 日前出结果。',
        },
        choices: [
          {
            en: 'Thank you — if anything in my proposal needs sharpening before then, I\'m happy to send a revised version. Looking forward to it.',
            zh: '谢谢——如果在那之前我的提案有需要打磨的地方，我乐意发修订版。期待结果。',
            quality: 'best',
            feedback: '主动提出可修订+得体收尾，把面试延伸成持续展示。',
          },
          {
            en: 'Thank you, professor.',
            zh: '谢谢教授。',
            quality: 'ok',
            feedback: '礼貌合格；补一句\"提案可修订\"能再加深一层印象。',
          },
          {
            en: 'Please remember me! I\'ll email every week until then!',
            zh: '请记住我！在那之前我每周都会发邮件！',
            quality: 'weak',
            feedback: '热情用错了地方；频繁催促只会把\"备选\"变成\"拒绝\"。',
          },
        ],
        speechTip: 'revised version 读 /rɪ-ˈvaɪzd-ˈvɜː-ʃən/；proposal 读 /prə-ˈpəʊ-zəl/。',
      },
    ],
    completion: {
      en: 'Question sharp, fit proven, weakness defended with method, funding asked like an adult — that\'s an admit-shaped interview.',
      zh: '问题锐利、匹配度证明、短板有方法兜底、资助问题像个成年人——这就是录取形状的面试。',
    },
  },
  {
    id: 'b2-product-demo',
    level: 'B2',
    category: '职场',
    title: 'Live Product Demo to a Client',
    titleZh: '客户现场产品演示',
    minutes: 8,
    intro: {
      en: 'You are the sales engineer demoing your analytics platform. The client has seen four demos this month and is not easily impressed.',
      zh: '你是售前工程师，要演示数据分析平台。客户这个月已经看了四场演示，不容易被打动。',
    },
    roles: {
      system: { name: 'Client Lead', nameZh: '客户方负责人' },
      user: { name: 'Sales Engineer', nameZh: '售前工程师' },
    },
    tips: [
      '演示结构先行：场景→验证→答疑，别按功能清单念。',
      '现场出错是常态：稳住叙事，给跟进承诺，别慌。',
      '客户质疑能力边界时，给数字+给试点，不给\"无限\"。',
    ],
    keyPhrases: [
      { en: 'Rather than features, let\'s walk through three moments from your actual week.', zh: '与其讲功能，不如走一遍你们真实工作里的三个场景。' },
      { en: 'Tested to two hundred thousand rows on reference hardware — but let\'s validate with your data volume.', zh: '参考硬件上实测 20 万行——但要用你们的真实数据量验证。' },
      { en: 'A two-week pilot with three success metrics agreed in writing.', zh: '两周试点，三个成功指标书面约定。' },
    ],
    turns: [
      {
        system: {
          en: 'We\'ve seen four demos this month. Two minutes on why yours isn\'t another spreadsheet with a logo.',
          zh: '这个月我们看了四场演示。给我两分钟，说说为什么你不是又一个\"带 Logo 的电子表格\"。',
        },
        choices: [
          {
            en: 'Rather than features, let\'s walk through three moments from your actual week: month-end consolidation, the audit trail your auditors keep asking for, and forecast approval on mobile. The demo runs on your sample file — questions at the end.',
            zh: '与其讲功能，不如走一遍你们真实工作里的三个场景：月底并表、审计师总在要的审计轨迹、手机上的预测审批。演示用你们的样例文件跑——最后统一答疑。',
            quality: 'best',
            feedback: '用客户的日程反推议程+当场立规矩（后答疑），开场就把演示从\"功能秀\"升为\"方案验证\"。',
          },
          {
            en: 'We have dashboards, automation, integrations — lots of features.',
            zh: '我们有仪表盘、自动化、集成——功能很多。',
            quality: 'ok',
            feedback: '功能罗列正是\"电子表格加 Logo\"的样子；场景化才能区分价值。',
          },
          {
            en: 'Spreadsheets are outdated. Everyone serious has moved on.',
            zh: '电子表格早就过时了。正经公司都换了。',
            quality: 'weak',
            feedback: '贬低客户现有工具等于贬低客户的判断；先尊重现状再谈升级。',
          },
        ],
        speechTip: 'consolidation 读 /kən-ˌsɒ-lɪ-ˈdeɪ-ʃən/；audit trail 连读 /ˈɔː-dɪt-treɪl/。',
      },
      {
        system: {
          en: 'Fine. Start with consolidation then... your consolidation report just timed out.',
          zh: '行。那就从并表开始……你的并表报告刚刚超时了。',
        },
        choices: [
          {
            en: 'It did — thanks for the patience. Switching to the staging dataset while it reloads; I\'ll come back to that report with our engineer and send you the trace afterwards.',
            zh: '确实超时了——感谢耐心。加载期间我先切到预发数据集；之后我会和工程师一起回到这个报告，并把错误日志发给您。',
            quality: 'best',
            feedback: '承认故障+绕行方案+跟进承诺，事故反而变成危机处理的展示窗。',
          },
          {
            en: 'Sorry! One second, restarting it...',
            zh: '抱歉！稍等，我重启一下……',
            quality: 'ok',
            feedback: '处理了但叙事断了；客户要看到你对意外的掌控，不只是对按钮的操作。',
          },
          {
            en: 'Your sample file is too large — that\'s why.',
            zh: '你们的样例文件太大——所以才超时。',
            quality: 'weak',
            feedback: '第一反应甩锅客户数据，等于当场宣告产品扛不住真实规模。',
          },
        ],
        speechTip: 'staging dataset 读 /ˈsteɪ-dʒɪŋ-ˈdeɪ-tə-set/；trace 读 /treɪs/。',
      },
      {
        system: {
          en: 'Recovery was smooth, I\'ll grant you. Can it handle fifty thousand rows without crawling?',
          zh: '恢复得算利索，这点我认。五万行数据不会慢成蜗牛吧？',
        },
        choices: [
          {
            en: 'Tested to two hundred thousand with sub-second filtering on our reference hardware — but your data shape matters more than ours, so let\'s validate with a two-week pilot on real volume.',
            zh: '参考硬件上实测 20 万行、亚秒级筛选——但你们的数据形态比我们的参考值更重要，所以用真实数据量做两周试点来验证。',
            quality: 'best',
            feedback: '给数字+主动指出其局限+给验证路径，诚实本身就是最强的说服。',
          },
          {
            en: 'Yes, probably. It should be fine.',
            zh: '可以，大概没问题。',
            quality: 'ok',
            feedback: '\"大概\"是演示用语里的禁词；客户拿这句转头就去对比竞品。',
          },
          {
            en: 'It handles infinite rows. Hardware is cheap.',
            zh: '它能处理无限行。硬件很便宜。',
            quality: 'weak',
            feedback: '“无限”这个词在工程师听来就是“没测过”；夸张承诺只会招来更狠的压力测试。',
          },
        ],
        speechTip: 'sub-second 读 /sʌb-ˈse-kənd/；reference hardware 连读 /ˈre-fər-əns-ˈhɑː-dweə/。',
      },
      {
        system: {
          en: 'Noted. The competitor quoted thirty percent less, by the way. Convince my CFO.',
          zh: '记下了。顺便说一句，竞品报价便宜 30%。说服我们的 CFO。',
        },
        choices: [
          {
            en: 'Let\'s compare total cost instead: our onboarding is three days against their typical six weeks, and the audit module alone saves your team about twenty hours a month. I\'ll send the calculation model so your CFO can adjust the inputs.',
            zh: '不如比总成本：我们的上线周期 3 天，他们通常 6 周；光审计模块每月就为团队省约 20 小时。我会把测算模型发给您，让贵方 CFO 自己调参数。',
            quality: 'best',
            feedback: '把价格战升维成总成本战+让 CFO 亲手验证，说服力来自可复核性。',
          },
          {
            en: 'We\'re better quality, that\'s worth paying for.',
            zh: '我们质量更好，这值得多花钱。',
            quality: 'ok',
            feedback: '立场对但论证空；CFO 要的是可计算的价值，不是形容词。',
          },
          {
            en: 'I can do thirty percent off today only!',
            zh: '今天打折 30% 仅限今日！',
            quality: 'weak',
            feedback: '价格一崩，价值叙事全崩；折扣 panic 恰恰证明你的 30% 溢价是虚的。',
          },
        ],
        speechTip: 'total cost of ownership 读 /ˈtəʊ-təl-kɒst-əv-əʊ-nə-ʃɪp/；inputs 读 /ˈɪn-pʊts/。',
      },
      {
        system: {
          en: 'The CFO reads models all day, so that might work. Security team will ask about SSO and data residency.',
          zh: 'CFO 整天看模型，这招或许有用。安全团队会问 SSO 和数据驻留。',
        },
        choices: [
          {
            en: 'SSO with your identity provider, EU data residency, and role-based access with audit logs — I\'ll attach the security whitepaper and offer a thirty-minute session with our security lead.',
            zh: '支持接入你们的身份提供方做 SSO、欧盟数据驻留、带审计日志的分级权限——我会附上安全白皮书，并安排 30 分钟与安全负责人的专场。',
            quality: 'best',
            feedback: '逐项对应客户安全关切+主动安排专家对接，采购流程提前铺轨。',
          },
          {
            en: 'It\'s very secure, don\'t worry.',
            zh: '非常安全，不用担心。',
            quality: 'ok',
            feedback: '安慰不是合规证据；安全团队要的是文档和专人对口。',
          },
          {
            en: 'Who would want to hack a spreadsheet tool?',
            zh: '谁会想黑一个电子表格工具啊？',
            quality: 'weak',
            feedback: '安全问题没有\"小到不值一问\"；轻慢态度会直接写进采购否决报告。',
          },
        ],
        speechTip: 'residency 读 /ˈre-zɪ-dən-si/；identity provider 连读 /aɪ-ˈden-tə-ti-prə-ˈvaɪ-də/。',
      },
      {
        system: {
          en: 'Reasonable. So what\'s your proposed next step?',
          zh: '合理。那么你提议的下一步是什么？',
        },
        choices: [
          {
            en: 'A two-week pilot on your real data, with three success metrics we agree in writing today — consolidation time, audit export, and forecast turnaround. If we miss them, no hard feelings.',
            zh: '用你们的真实数据做两周试点，今天书面敲定三个成功指标——并表耗时、审计导出、预测周转。达不到指标，好聚好散。',
            quality: 'best',
            feedback: '低承诺门槛+可验证指标+退路条款，签约阻力被结构性拆除。',
          },
          {
            en: 'I\'ll follow up next week.',
            zh: '我下周再跟进。',
            quality: 'ok',
            feedback: '把节奏让给对方等于让给竞品；当场定义试点才是推进。',
          },
          {
            en: 'Just sign now and I\'ll throw in free training.',
            zh: '现在就签，我再送免费培训。',
            quality: 'weak',
            feedback: '催签+送赠品是把 B2B 交易做成大排档；客户会被吓得先去做尽调。',
          },
        ],
        speechTip: 'turnaround 读 /ˈtɜː-nə-raʊnd/；pilot 读 /ˈpaɪ-lət/。',
      },
    ],
    completion: {
      en: 'Demo rescued, claims honest, value reframed, pilot with metrics — enterprise trust is built one verifiable sentence at a time.',
      zh: '演示翻车救回、承诺句句可验、价值升维、试点带指标——企业信任，是一句一句可验证的话垒起来的。',
    },
  },
  {
    id: 'b2-parking-scratch',
    level: 'B2',
    category: '生活',
    title: 'Settling a Parking Lot Scratch',
    titleZh: '停车场剐蹭处理',
    minutes: 7,
    intro: {
      en: 'You return to your car in the Riverside lot and find a fresh scratch on the rear bumper — with a phone number on the windshield.',
      zh: '回到河边停车场的车上，你发现后保险杠多了一道新划痕——雨刷下压着一张写有电话的纸条。',
    },
    roles: {
      system: { name: 'Other Driver', nameZh: '对方车主' },
      user: { name: 'Car Owner', nameZh: '车主' },
    },
    tips: [
      '电话先讲事实再讲诉求：\"A vertical scratch, twenty centimetres — shall we meet and sort it properly?\"',
      '证据链要全：双方车损照片、车牌、驾照、保险信息。',
      '私了也必须留纸：书面确认+收据，缺一不可。',
    ],
    keyPhrases: [
      { en: 'No rush, no anger — I\'d like to sort it properly.', zh: '不急也不气——我想把这事妥善解决。' },
      { en: 'Let\'s exchange licence and insurance details, and photograph both cars.', zh: '我们交换驾照和保险信息，把两辆车都拍下来。' },
      { en: 'I\'d like a written summary and a receipt once it\'s settled.', zh: '了结之后我想要一份书面确认和收据。' },
    ],
    turns: [
      {
        system: {
          en: 'Hello? You left a message about a scratch?',
          zh: '喂？你留言说剐蹭的事？',
        },
        choices: [
          {
            en: 'Yes — our cars touched in the Riverside lot this morning, rear bumper of my car. No rush, no anger; I\'d like to sort it properly. Are you free to meet there now?',
            zh: '是的——今天早上在河边停车场两车碰了一下，伤在我车后杠。不急也不气；我想把这事妥善解决。你现在能过来碰个面吗？',
            quality: 'best',
            feedback: '事实（地点、部位）+情绪管理声明+行动邀约，一句话定下理性基调。',
          },
          {
            en: 'You scratched my car. Come and see it.',
            zh: '你刮了我的车。过来看。',
            quality: 'ok',
            feedback: '信息太薄；对方可能在想\"哪辆车、什么时候、多严重\"——这些本该一次说清。',
          },
          {
            en: 'I have your number now! You\'ll pay for everything!',
            zh: '我现在有你的电话了！你什么都要赔！',
            quality: 'weak',
            feedback: '开场威胁只会让对方 lawyered-up（开始留证据防你）；理性才是索赔最大的杠杆。',
          },
        ],
        speechTip: 'rear bumper 连读 /ˈrɪə-ˈbʌm-pə/；sort it properly 连读 /sɔː-tɪt-ˈprɒ-pə-li/。',
      },
      {
        system: {
          en: 'I\'m so sorry — I misjudged reversing in that narrow corner. What does it look like?',
          zh: '实在抱歉——在窄角倒车时我判断失误了。伤成什么样？',
        },
        choices: [
          {
            en: 'A vertical scratch about twenty centimetres, paint scuffed, probably no dent. Photos and insurance exchange first, then we decide how to settle.',
            zh: '一道约 20 厘米的竖向划痕，漆面擦伤，应该没凹。先拍照、换保险信息，然后我们再决定怎么解决。',
            quality: 'best',
            feedback: '先描述损伤+定流程再谈钱，顺序对了就不会被带偏。',
          },
          {
            en: 'Just a scratch, no big deal. Cash is fine.',
            zh: '就一道划痕，没什么大不了。给现金就行。',
            quality: 'ok',
            feedback: '大度但跳过了取证；\"没大不了\"常常在报价后变成\"其实挺大\"。',
          },
          {
            en: 'You\'re paying a full respray of the whole car!',
            zh: '你得赔我全车重新喷漆！',
            quality: 'weak',
            feedback: '狮子大开口会把小事故谈崩；损失要与损伤匹配，否则对方直接走保险程序。',
          },
        ],
        speechTip: 'misjudged 读 /ˌmɪs-dʒʌ-ˈdʒɪd/；respray 读 /ˌriː-ˈspreɪ/。',
      },
      {
        system: {
          en: 'Agreed — sensible approach. I\'ve taken photos of my side too.',
          zh: '同意——这思路靠谱。我这边的照片也拍了。',
        },
        choices: [
          {
            en: 'Good — I\'ve got wide shots of both cars\' positions plus close-ups of the scratch and plates. Licence and insurance exchanged. A witness from the coffee queue saw it; I have her contact.',
            zh: '好——我拍了两车位置的全景照，划痕和车牌的特写也有。驾照和保险已互换。咖啡店排队的一位目击者看到了经过，我有她的联系方式。',
            quality: 'best',
            feedback: '证据四件套（位置、损伤、车牌、证人）齐备，任何后续争议都有据可依。',
          },
          {
            en: 'Photos taken, I think. Here\'s my licence.',
            zh: '照片拍了，应该拍了。这是我的驾照。',
            quality: 'ok',
            feedback: '交换了证件但照片不确定；\"应该拍了\"在事后举证时一文不值。',
          },
          {
            en: 'Photos? We don\'t need photos — we\'re both honest people.',
            zh: '拍照？不用拍——我们都是诚实的人。',
            quality: 'weak',
            feedback: '诚信不能替代证据；一旦记忆开始打架，照片就是唯一的裁判。',
          },
        ],
        speechTip: 'close-ups 读 /ˈkləʊs-ʌps/；witness 读 /ˈwɪt-nəs/。',
      },
      {
        system: {
          en: 'The body shop will quote around 320. Could we settle directly? A claim would push my premium up.',
          zh: '修理厂报价大概 320 镑。我们能直接私了吗？走保险我保费会涨。',
        },
        choices: [
          {
            en: 'Direct settlement works for me at that figure — with a written summary: incident details, the quote, and that this settles all claims. Receipt after payment.',
            zh: '这个数可以私了——但要一份书面确认：事故经过、报价金额，以及\"此事一次性了结\"的表述。付款后给收据。',
            quality: 'best',
            feedback: '答应私了但锁死文本三要素，对方省了保费，你保住了追索边界。',
          },
          {
            en: 'Whatever is easier, honestly.',
            zh: '怎么方便怎么来，说实话我无所谓。',
            quality: 'ok',
            feedback: '灵活但没有条款；私了没有书面确认，等于给将来留了一扇吵架的门。',
          },
          {
            en: 'Insurance only! Take the premium hit!',
            zh: '必须走保险！让你保费涨去！',
            quality: 'weak',
            feedback: '对方愿意付钱解决问题，坚持走流程反而拖慢自己的修车进度；惩罚欲不是谈判目标。',
          },
        ],
        speechTip: 'body shop 连读 /ˈbɒ-di-ʃɒp/；premium（保费）读 /ˈpriː-mi-əm/。',
      },
      {
        system: {
          en: 'Fair. Can I pay you tomorrow?',
          zh: '公道。我明天付给你行吗？',
        },
        choices: [
          {
            en: 'Tomorrow is fine — and to keep it clean, send half now as confirmation and the rest with the written summary. I\'ll book the repair once it lands.',
            zh: '明天可以——为了让流程干净，现在先转一半作为确认，另一半连同书面确认一起给。到账我就订修理。',
            quality: 'best',
            feedback: '分期确认+到账触发下一步，把口头\"明天\"变成有约束力的节奏。',
          },
          {
            en: 'Sure, tomorrow.',
            zh: '行，明天。',
            quality: 'ok',
            feedback: '接受了口头承诺；没有定金锚点，\"明天\"有变成\"下周\"的惯性。',
          },
          {
            en: 'Whenever. I trust you completely.',
            zh: '什么时候都行。我完全相信你。',
            quality: 'weak',
            feedback: '信任很美，但完全无约束的债务（哪怕是善意债务）拖垮关系最快。',
          },
        ],
        speechTip: 'confirmation 读 /ˌkɒn-fə-ˈmeɪ-ʃən/；book the repair 读 /bʊk-ðə-rɪ-ˈpeə/。',
      },
      {
        system: {
          en: 'Payment sent with the summary — 320 as agreed. Sorry again for the bother.',
          zh: '款和确认函都发了——按约定 320 镑。再次抱歉给你添麻烦。',
        },
        choices: [
          {
            en: 'Received — summary matches what we agreed. Booking the repair for Monday; thanks for handling this like an adult.',
            zh: '收到了——确认函和我们谈的一致。修理约在周一；谢谢你像个成年人一样处理这件事。',
            quality: 'best',
            feedback: '核对文本+推进日程+正面肯定对方，事故以体面收场。',
          },
          {
            en: 'Got it, thanks.',
            zh: '收到了，谢谢。',
            quality: 'ok',
            feedback: '收讫但没核对金额与条款；30 秒的核对能省掉可能的扯皮。',
          },
          {
            en: 'Got your money. Don\'t contact me again.',
            zh: '钱收到了。别再联系我。',
            quality: 'weak',
            feedback: '钱货两清也不必放狠话；对方留下了纸条和诚意，礼貌是你给自己的名片。',
          },
        ],
        speechTip: 'matches what we agreed 连读 /ˈmæ-tʃɪz-wɒt-wiː-ə-ˈɡriːd/；like an adult 读 /laɪk-ən-ˈæ-dʌlt/。',
      },
    ],
    completion: {
      en: 'Calm voice, full evidence, fair figure, paper trail — a scratch settled without a scar.',
      zh: '语气冷静、证据齐全、金额公道、文本留痕——一道划痕，解决得不见新伤。',
    },
  },
  {
    id: 'b2-podcast-interview',
    level: 'B2',
    category: '媒体',
    title: 'Guesting on a Freelance Podcast',
    titleZh: '自由职业播客访谈',
    minutes: 7,
    intro: {
      en: 'You are the guest on The Freelance File, a podcast about independent work. The topic: translators and AI tools.',
      zh: '你做客 The Freelance File——一档关于独立职业的播客。本期主题：译者与 AI 工具。',
    },
    roles: {
      system: { name: 'Podcast Host', nameZh: '播客主播' },
      user: { name: 'Guest', nameZh: '嘉宾' },
    },
    tips: [
      '自我介绍控制在 20 秒：名字+一句话定位+一个反差细节。',
      '被问尖锐问题时给\"层次\"而非\"口号\"：任务变了，判断没变。',
      '结尾给听众可带走的三步，而不是一条广告。',
    ],
    keyPhrases: [
      { en: 'In twenty seconds: who I am, what I do, and one thing you don\'t expect.', zh: '20 秒版本：我是谁、做什么、加一件你想不到的事。' },
      { en: 'It replaces tasks, not judgment.', zh: '它替代的是任务，不是判断力。' },
      { en: 'Three steps to start: learn failure modes, build a glossary, charge for review separately.', zh: '入门三步：摸清失败模式、建术语表、把审校单独计价。' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome to The Freelance File! Give our listeners the twenty-second version of who you are.',
          zh: '欢迎来到 The Freelance File！给听众一个 20 秒版本的自我介绍吧。',
        },
        choices: [
          {
            en: 'I\'m Chen Wei — I run a four-thousand-member community where freelance translators learn to work with AI tools instead of competing against them. And I still translate novels myself, badly but happily.',
            zh: '我是陈薇——我运营一个四千人的社区，教自由译者与 AI 工具协作而不是和它竞争。我自己也还在翻译小说，译得不好但乐在其中。',
            quality: 'best',
            feedback: '身份+规模+反差细节（译得不好但快乐），20 秒立住真实立体的形象。',
          },
          {
            en: 'I\'m Chen Wei, translator and community founder.',
            zh: '我是陈薇，译者和社区创始人。',
            quality: 'ok',
            feedback: '信息准确但零记忆点；加一个\"反差\"细节才能被听众记住。',
          },
          {
            en: 'Well, it\'s a long story — I\'ve been in this industry for many years, as you know...',
            zh: '这个说来话长——我在这行很多年了，您也知道……',
            quality: 'weak',
            feedback: '播客最忌\"说来话长\"；长答案请留给主持人追问，而不是自我介绍。',
          },
        ],
        speechTip: 'freelance 读 /ˈfriː-lɑːns/；competing against 连读 /kəm-ˈpiː-tɪŋ-ə-ˈɡenst/。',
      },
      {
        system: {
          en: 'You say \"work with AI, not against it\". When did that click for you?',
          zh: '你说\"与 AI 协作，而不是对抗\"。这个转变是什么时候发生的？',
        },
        choices: [
          {
            en: '2023 — a client sent a machine-translated draft and asked me to fix the rhythm instead of translating from scratch. My first reaction was anger; my second was noticing I finished in half the time.',
            zh: '2023 年——客户发来一篇机翻稿，让我润节奏而不是从头翻译。我的第一反应是愤怒；第二反应是发现自己只用了一半时间。',
            quality: 'best',
            feedback: '具体事件+真实情绪转折+量化结果，故事的三要素一个不缺。',
          },
          {
            en: 'A few years ago, things changed.',
            zh: '几年前吧，情况变了。',
            quality: 'ok',
            feedback: '有转折没有故事；没有细节的经历听众左耳进右耳出。',
          },
          {
            en: 'Honestly, I don\'t remember the details.',
            zh: '说实话，细节我记不得了。',
            quality: 'weak',
            feedback: '主持人在递话筒，你却还了回去；访谈里\"不记得\"等于退出对话。',
          },
        ],
        speechTip: 'machine-translated 连读 /mə-ˈʃiːn-trænz-ˈleɪ-tɪd/；from scratch 读 /frəm-skrætʃ/。',
      },
      {
        system: {
          en: 'The spicy question, then: does AI replace translators?',
          zh: '那么来个辣问题：AI 会取代译者吗？',
        },
        choices: [
          {
            en: 'It replaces tasks, not judgment. The sentence-level work is commoditized; what clients now pay for is consistency across a two-hundred-page document — and the courage to tell them their joke doesn\'t work in English.',
            zh: '它替代的是任务，不是判断力。句子层面的工作已经商品化；客户现在付费的是两百页文档里的一致性——以及敢于告诉他们\"这个笑话英文里不成立\"的勇气。',
            quality: 'best',
            feedback: '先给框架再给两个具体支点（一致性、敢说不），辣问题被回答得有层次。',
          },
          {
            en: 'No, never. Human translation is irreplaceable.',
            zh: '不会，永远不会。人工翻译无可替代。',
            quality: 'ok',
            feedback: '立场坚定但没有论证；口号在尖锐问题面前只会显得回避。',
          },
          {
            en: 'How dare you ask me that on my own interview!',
            zh: '你竟敢在我自己的访谈里问这个！',
            quality: 'weak',
            feedback: '辣问题恰恰是播客的高光时刻；炸毛只会让这段被剪成标题。',
          },
        ],
        speechTip: 'commoditized 读 /kə-ˈmɒ-də-taɪzd/；consistency 读 /kən-ˈsɪs-tən-si/。',
      },
      {
        system: {
          en: 'Well argued. A listener question — where should a new translator even start with AI?',
          zh: '论证漂亮。听众提问——新手译者想上手 AI，该从哪开始？',
        },
        choices: [
          {
            en: 'Three steps: pick one tool and learn its failure modes, build a small glossary for your niche, and always charge for the review pass separately — that\'s where your skill is visible.',
            zh: '三步：选定一个工具并摸清它的失败模式；为你的细分领域建一个小术语表；审校环节永远单独计价——你的功力正是在那里可见。',
            quality: 'best',
            feedback: '三步可执行+点明为什么（技能可见性），听众当场就能照做。',
          },
          {
            en: 'Just practice a lot, I guess.',
            zh: '多练吧，我想。',
            quality: 'ok',
            feedback: '正确但无信息增量；\"怎么练\"才是听众想知道的。',
          },
          {
            en: 'Buy my course — everything is in there, link below.',
            zh: '买我的课——都在里面，链接在下方。',
            quality: 'weak',
            feedback: '把提问时间变成广告时间，主持人下次不会再来；先给足价值再谈产品。',
          },
        ],
        speechTip: 'failure modes 读 /ˈfeɪl-jə-məʊdz/；niche 读 /niːʃ/ 或 /nɪtʃ/。',
      },
      {
        system: {
          en: 'Practical and generous. Before we wrap — anything I didn\'t ask that you want to say?',
          zh: '实操又慷慨。收尾之前——有什么我没问到的、你想说的吗？',
        },
        choices: [
          {
            en: 'One thing: the translators thriving now aren\'t the fastest typists — they\'re the best editors of imperfect text. That\'s a learnable skill, whatever the tool of the month is.',
            zh: '一句话：如今过得好的译者不是打字最快的——而是把不完美文本编辑得最好的人。无论本月流行什么工具，这都是可习得的技能。',
            quality: 'best',
            feedback: '金句收尾+指向可习得的能力，留下的是观点而不是营销。',
          },
          {
            en: 'No, I think we covered it.',
            zh: '没有了，我觉得都聊到了。',
            quality: 'ok',
            feedback: '安全但浪费了一次免费的重点强调机会。',
          },
          {
            en: 'Let me list our sponsors — three minutes should do it.',
            zh: '让我念一遍赞助商——三分钟应该够。',
            quality: 'weak',
            feedback: '自留广告位是最伤播出节奏的行为；听众的耐心比任何赞助都贵。',
          },
        ],
        speechTip: 'thriving 读 /ˈθraɪ-vɪŋ/；imperfect text 连读 /ɪm-ˈpɜː-fɪkt-tekst/。',
      },
      {
        system: {
          en: 'Beautiful closing. Where can people find you?',
          zh: '收尾漂亮。大家在哪里能找到你？',
        },
        choices: [
          {
            en: 'The community is at translate-with-dot-ai — and I\'ll write a companion post to this episode with the three steps spelled out. Thanks for having me, Dana — you ask the questions guests dread and listeners need.',
            zh: '社区在 translate-with 点 ai——我会为这期节目写一篇配套文章，把三步展开讲。谢谢邀请，Dana——你问的是嘉宾最怕、听众最需要的问题。',
            quality: 'best',
            feedback: '渠道清晰+配套价值+点名致谢并夸到点子上，嘉宾收官满分。',
          },
          {
            en: 'Online — just search my name. Thanks.',
            zh: '网上——搜我名字就行。谢谢。',
            quality: 'ok',
            feedback: '渠道给了但模糊；\"搜名字\"的转化率远低于一个明确的落点。',
          },
          {
            en: 'Forget the show link — DM me on five platforms.',
            zh: '别管节目链接——五个平台都私信我。',
            quality: 'weak',
            feedback: '绕开节目自建入口，既稀释了转化也冷落了主持人；尊重载体才有下期。',
          },
        ],
        speechTip: 'companion post 连读 /kəm-ˈpæ-ni-ən-pəʊst/；dread 读 /dred/。',
      },
    ],
    completion: {
      en: 'Twenty-second intro, one honest story, nuance over slogans, a gift for the audience — textbook guesting.',
      zh: '20 秒自我介绍、一个诚实的故事、层次胜过口号、留给听众的礼物——教科书级的做客。',
    },
  },
  {
    id: 'b2-hiring-interview',
    level: 'B2',
    category: '职场',
    title: 'Interviewing a Candidate',
    titleZh: '面试候选人（面试官视角）',
    minutes: 9,
    intro: {
      en: 'You are the hiring manager this time. A shortlisted candidate for the operations analyst role sits down across from you, and you have forty minutes to find out what a CV cannot tell you.',
      zh: '这次你是招聘经理。运营分析师岗位的入围候选人坐在你对面，你有四十分钟去弄清简历上没写的东西。',
    },
    roles: {
      system: { name: 'Candidate', nameZh: '候选人' },
      user: { name: 'Hiring Manager', nameZh: '招聘经理' },
    },
    tips: [
      '行为问题贴岗位：不说"讲讲你自己"，而说"讲讲你处理过最乱的一份数据"。',
      '追问比套路更见真章：STAR 讲完接着问 "What would you do differently?"',
      '留下好体验：候选人之后也是客户、同行与口碑。',
    ],
    keyPhrases: [
      { en: 'Walk me through how you handled…', zh: '请讲讲你是如何处理……的。' },
      { en: 'What would you do differently next time?', zh: '下次你会怎么做？' },
      { en: 'Take your time — I would rather hear the real story.', zh: '慢慢想——我更想听真实的故事。' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for making it in. I am the hiring manager for the operations analyst role — shall we start with the project on your CV you are proudest of?',
          zh: '感谢到场。我是运营分析师岗位的招聘经理——我们从简历上你最自豪的项目开始，好吗？',
        },
        choices: [
          {
            en: 'Before we start — thank you for the clear schedule email this morning; it made planning easy. And yes, let us begin with the project.',
            zh: '开始之前——谢谢您今早发的清晰流程邮件，安排起来很省心。好，我们就从项目聊起。',
            quality: 'best',
            feedback: '面试官开场先给一句具体的善意确认，全场氛围立刻不同；这也是你在评估对方公司。',
          },
          {
            en: 'Sure. Which project do you mean?',
            zh: '好的。您指哪个项目？',
            quality: 'ok',
            feedback: '没错但被动；简历是你发的，主动挑一个讲更能控场。',
          },
          {
            en: 'Actually, can we skip to salary? That is my main question.',
            zh: '其实，能直接谈薪资吗？那是我最关心的。',
            quality: 'weak',
            feedback: '第一分钟跳到薪资，考察环节全跳过；钱的问题留到对方提起或最后一问。',
          },
        ],
        speechTip: 'shortlisted 读 /ˈʃɔːt-lɪ-stɪd/；hiring manager 连读 /ˈhaɪə-rɪŋ-ˈmæ-nɪ-dʒə/。',
      },
      {
        system: {
          en: 'Good to hear. The candidate before you claimed she automated a weekly report, but could not explain how it failed once. Tell me about a time your automation — or any process you built — broke.',
          zh: '很好。你上一位候选人声称自动化了一份周报，却说不出它坏过一次的经历。讲讲你的自动化——或你建的任何流程——出过故障的时候。',
        },
        choices: [
          {
            en: 'It broke on a public holiday: the data source changed its format and nobody noticed for two runs. I added a schema check and a human review step after that.',
            zh: '它在公共假日坏了：数据源改了格式，两轮都没人发现。之后我加了格式校验和一道人工复核。',
            quality: 'best',
            feedback: '故障场景具体+归因清楚+补救落地，这是面试官最想听到的那种诚实。',
          },
          {
            en: 'It never broke. I test everything carefully.',
            zh: '从没坏过。我一切都仔细测试。',
            quality: 'ok',
            feedback: '听起来完美反而可疑；讲一次真实的故障和修复，可信度高得多。',
          },
          {
            en: 'That question is unfair. Failures are private.',
            zh: '这个问题不公平。失败是隐私。',
            quality: 'weak',
            feedback: '面试官问失败不是揭短，是在测复盘能力；拒答等于放弃展示成长。',
          },
        ],
        speechTip: 'schema 读 /ˈskiː-mə/；run（一轮执行）读 /rʌn/。',
      },
      {
        system: {
          en: 'That is a solid recovery story. Next: two managers demand the same dataset, each insists theirs is urgent, and you are out of office tomorrow. What do you do?',
          zh: '复盘讲得扎实。下一个问题：两位经理要同一份数据，都说自己的急，而你明天休假。你怎么办？',
        },
        choices: [
          {
            en: 'I would ask what decision each report feeds — urgency usually hides there. If it truly clashes, I flag it to both and propose the sequence, then hand over access so nobody is blocked while I am away.',
            zh: '我会先问每份报表支撑什么决策——紧急通常藏在决策里。真冲突的话，向两位挑明并给出顺序，再交接好权限，我休假期间没人被卡住。',
            quality: 'best',
            feedback: '用决策倒推优先级+透明沟通+休假交接，运营岗的核心素养一题答全。',
          },
          {
            en: 'I would finish both quickly before my day off.',
            zh: '我会在休假前赶紧把两份都做完。',
            quality: 'ok',
            feedback: '勤劳没错；但"问清决策"比"硬赶工"更能判断真假紧急。',
          },
          {
            en: 'I would tell them to sort it out themselves.',
            zh: '我会让他们自己去解决。',
            quality: 'weak',
            feedback: '把冲突原样上抛不叫管理优先级；提出方案的人才是团队需要的人。',
          },
        ],
        speechTip: 'out of office 连读 /aʊt-əv-ˈɒ-fɪs/；hand over 连读 /hænd-ˈəʊ-və/。',
      },
      {
        system: {
          en: 'Well structured. We do use a light version of that. Now the reverse question — you are interviewing us too. What do you want to know about this team that a job ad would never say?',
          zh: '结构很好。我们实际用的就是简化版。现在反过来——你也在面试我们。关于这个团队，有什么是招聘启事永远不会写、但你想知道的？',
        },
        choices: [
          {
            en: 'When the last three reports slipped their deadline, what was actually the reason — scope, data quality, or approvals?',
            zh: '最近三次报表延期，真实原因是什么——范围变了、数据质量、还是审批卡壳？',
            quality: 'best',
            feedback: '用具体事实开口而不是泛泛问文化，答案里的信息量大三倍。',
          },
          {
            en: 'Is the team nice? I hope no conflicts.',
            zh: '团队和睦吗？希望没有冲突。',
            quality: 'ok',
            feedback: '礼貌但空泛；和睦与否不如问"延期了怎么处理"来得实在。',
          },
          {
            en: 'Nothing. The salary already convinced me.',
            zh: '没有了。薪水已经说服我了。',
            quality: 'weak',
            feedback: '零提问=零调研；对面的团队值不值得去，信息要自己挖。',
          },
        ],
        speechTip: 'approvals 读 /ə-ˈpruː-vəlz/；slipped 读 /slɪpt/。',
      },
      {
        system: {
          en: 'Fair question — approvals, twice out of three. Last one: imagine your first month here. What would you actually do in week one?',
          zh: '问得公道——三次里两次是审批。最后一题：想象你入职后的第一个月，第一周你会做什么？',
        },
        choices: [
          {
            en: 'Week one I would map the current reports before touching anything, sit with each stakeholder for twenty minutes, and only then propose changes — with a written summary of what I found.',
            zh: '第一周先摸清现有报表、不动任何东西，和每位相关人聊二十分钟，然后才提改动——附一份书面调研纪要。',
            quality: 'best',
            feedback: '先诊断后开方+书面输出，新人第一周最难得的就是这种克制。',
          },
          {
            en: 'I would improve the dashboards immediately — I saw several issues already.',
            zh: '我会立刻改进仪表盘——我已经看到几个问题了。',
            quality: 'ok',
            feedback: '热情可贵；但没摸清背景就动手，很容易修错方向。',
          },
          {
            en: 'Week one? I would wait for instructions.',
            zh: '第一周？我会等指示。',
            quality: 'weak',
            feedback: '被动等待把启动成本转嫁给团队；新人价值恰恰在前两周的主动性。',
          },
        ],
        speechTip: 'stakeholder 读 /ˈsteɪk-həʊl-də/；diagnose 读 /ˈdaɪ-əɡ-nəʊz/。',
      },
      {
        system: {
          en: 'That is exactly the discipline we hire for. We will be in touch by Thursday — and if you have questions later, my email is in the scheduling signature.',
          zh: '这正是我们招聘时看重的克制。周四前会给你答复——之后有问题，我的邮箱在约面邮件的签名里。',
        },
        choices: [
          {
            en: 'Thank you — and the recovery-story question was my favourite; it tells me what this team values.',
            zh: '谢谢——故障复盘那题我最喜欢，它让我知道这个团队看重什么。',
            quality: 'best',
            feedback: '面试收尾时回赠一个具体观察，双向评估的好例子。',
          },
          {
            en: 'Thank you. I look forward to hearing from you.',
            zh: '谢谢。期待您的消息。',
            quality: 'ok',
            feedback: '标准得体；加一句对面试本身的观察会更出彩。',
          },
          {
            en: 'Thursday? That is slow. Other companies answer in a day.',
            zh: '周四？太慢了。别的公司一天就回复。',
            quality: 'weak',
            feedback: '拿别家压招聘流程没有赢家；真正的比较优势谈 offer 时再说。',
          },
        ],
        speechTip: 'discipline 读 /ˈdɪ-sə-plɪn/；signature 读 /ˈsɪɡ-nə-tʃə/。',
      },
    ],
    completion: {
      en: 'Probes sharpened, follow-ups asked, candidate respected — you interviewed the way you would want to be interviewed.',
      zh: '问题见骨、追问到位、待人以礼——你用自己希望被面的方式完成了这场面试。',
    },
  },
  {
    id: 'b2-proposal-defense',
    level: 'B2',
    category: '学术',
    title: 'Thesis Proposal Defense',
    titleZh: '学术开题答辩',
    minutes: 9,
    intro: {
      en: 'Your master\'s thesis proposal goes before the department panel this afternoon: research questions, methods, and a timeline you have rehearsed all week.',
      zh: '你的硕士开题报告今天下午上会：研究问题、研究方法，以及你排练了一整周的时间表。',
    },
    roles: {
      system: { name: 'Panel Chair', nameZh: '答辩组主席' },
      user: { name: 'Graduate Student', nameZh: '研究生' },
    },
    tips: [
      '范围守门：超出研究问题的问题，答 "That sits outside the scope of this study, but…"',
      '方法质疑三步走：承认局限 → 给出替代 → 引用依据。',
      '时间表留缓冲：委员会最爱问的就是"如果延期怎么办"。',
    ],
    keyPhrases: [
      { en: 'My research question is deliberately narrow.', zh: '我的研究问题刻意收窄了范围。' },
      { en: 'That is a known limitation; here is how I mitigate it.', zh: '这是已知的局限，这是我的缓解方案。' },
      { en: 'The timeline includes a six-week buffer before submission.', zh: '时间表在提交前留了六周缓冲。' },
    ],
    turns: [
      {
        system: {
          en: 'Good afternoon. You have ten minutes to present, then questions. Please begin with why this question matters.',
          zh: '下午好。你有十分钟陈述时间，之后提问。请从"这个问题为什么重要"讲起。',
        },
        choices: [
          {
            en: 'Thank you. I will show the gap in three steps: what we know, what we assume without evidence, and what decision waits on that missing evidence.',
            zh: '谢谢。我分三步呈现这个空白：已知什么、哪些是没有证据的假设、哪个决策正等着这块缺失的证据。',
            quality: 'best',
            feedback: '研究意义的讲法落到"等着用的决策"上，委员会立刻知道这不是为写而写。',
          },
          {
            en: 'This topic is very interesting and important to many people.',
            zh: '这个话题很有趣，对很多人都很重要。',
            quality: 'ok',
            feedback: '方向对但空泛；"谁在等这个答案"才是重要性的证据。',
          },
          {
            en: 'My supervisor told me to study this.',
            zh: '我导师让我研究这个。',
            quality: 'weak',
            feedback: '把选题动机外包给导师，等于宣告自己没有研究自主性。',
          },
        ],
        speechTip: 'panel 读 /ˈpæ-nəl/；evidence 读 /ˈe-vɪ-dəns/。',
      },
      {
        system: {
          en: 'Nicely framed. Now the hard part: your sample is forty students from one university. How does that justify any general claim?',
          zh: '框架不错。难点来了：样本是一所大学的 40 名学生。凭什么支撑任何普遍性结论？',
        },
        choices: [
          {
            en: 'It does not — and I will not make general claims. This is a mechanism study: I test whether the pattern exists at all, and scaling comes later.',
            zh: '确实不能——所以我也不做普遍性结论。这是一项机制研究：先验证该模式是否存在，放大放到后续。',
            quality: 'best',
            feedback: '直面质疑+主动降级主张（claim 的范围收缩），比硬撑普遍性高明得多。',
          },
          {
            en: 'Forty is enough if the results are strong.',
            zh: '只要结果显著，40 个就够了。',
            quality: 'ok',
            feedback: '有点天真；先承认边界再谈机制，答辩姿态更稳。',
          },
          {
            en: 'I will add more universities if you require.',
            zh: '您要求的话我就再加几所学校。',
            quality: 'weak',
            feedback: '当场让步到无法执行的方案；答辩是论证，不是看脸色加码。',
          },
        ],
        speechTip: 'mechanism 读 /ˈmek-ə-nɪ-zəm/；generalise 读 /ˈdʒen-rə-laɪz/。',
      },
      {
        system: {
          en: 'Honest scoping — rare and welcome. Your second method, the classroom observations, could contaminate the survey results. How do you separate them?',
          zh: '坦率的范围界定，少见且可取。你的第二种方法——课堂观察——可能污染问卷结果。如何隔离？',
        },
        choices: [
          {
            en: 'Sequence, not overlap: observations run first and inform the survey wording, but observation notes stay blind to the survey analysts.',
            zh: '先后不并行：先观察、再据此打磨问卷措辞，观察记录对问卷分析者全程不可见。',
            quality: 'best',
            feedback: '用顺序设计+信息隔离两道闸解决污染问题，方法论功底一问见真章。',
          },
          {
            en: 'I will ask students to answer honestly.',
            zh: '我会请学生如实作答。',
            quality: 'ok',
            feedback: '愿望不是方法；污染是设计问题，要用设计手段解决。',
          },
          {
            en: 'Contamination? That is too technical to worry about.',
            zh: '污染？太技术了，不必操心。',
            quality: 'weak',
            feedback: '答辩场上说"不必操心"等于举手告诉委员会你还没读懂自己的设计。',
          },
        ],
        speechTip: 'contaminate 读 /kən-ˈtæ-mɪ-neɪt/；blind（盲态）读 /blaɪnd/。',
      },
      {
        system: {
          en: 'The design holds together. Timeline, then: the defence is in June — what happens if your recruitment of participants stalls?',
          zh: '设计立得住。时间表：答辩在六月——如果受试者招募卡住了怎么办？',
        },
        choices: [
          {
            en: 'The plan has two levers: a second recruitment channel in week five, and a pre-agreed fallback to seventy percent sample size, which still powers the core test.',
            zh: '方案里有两个抓手：第五周启用第二招募渠道，以及预先约定的降档——样本量降到七成仍能支撑核心检验。',
            quality: 'best',
            feedback: '预案具体到周次和数字，委员会最想听的"Plan B"就是这个样子。',
          },
          {
            en: 'I will work harder to recruit faster.',
            zh: '我会更努力、更快招募。',
            quality: 'ok',
            feedback: '态度好但不是方案；风险应对要落在具体动作上。',
          },
          {
            en: 'It will not stall. My topic attracts students easily.',
            zh: '不会卡。我的课题对学生很有吸引力。',
            quality: 'weak',
            feedback: '把乐观当预案；评审眼中，没有降档方案的时间表就是裸奔。',
          },
        ],
        speechTip: 'recruitment 读 /rɪ-ˈkruːt-mənt/；fallback 读 /ˈfɔːl-bæk/。',
      },
      {
        system: {
          en: 'One last probe: whose work does this build on, and where do you disagree with them?',
          zh: '最后一问：这项研究建立在谁的工作之上？你在哪里与他们意见相左？',
        },
        choices: [
          {
            en: 'It builds on Chen\'s 2023 framework — I follow her structure but question her assumption that motivation is stable across a semester; my design measures it monthly.',
            zh: '建立在陈 2023 年的框架之上——结构上沿用，但我质疑她"动机整学期恒定"的假设；我的设计按月测量。',
            quality: 'best',
            feedback: '点名道姓+继承什么+质疑什么+设计上如何体现，文献对话的满分答法。',
          },
          {
            en: 'I agree with most researchers in this field.',
            zh: '我同意这个领域大部分学者的观点。',
            quality: 'ok',
            feedback: '安全但无立场；说清"同意谁、质疑哪一点"才叫文献综述。',
          },
          {
            en: 'I disagree with whoever is wrong. The data will show.',
            zh: '谁错我不同意谁。数据会说话。',
            quality: 'weak',
            feedback: '听起来潇洒，实际是没读过几篇文献的信号；具体名字才是学识的证据。',
          },
        ],
        speechTip: 'framework 读 /ˈfreɪm-wɜːk/；assumption 读 /ə-ˈsʌmp-ʃən/。',
      },
      {
        system: {
          en: 'Solid defence on all three fronts. The panel votes today — expect the written outcome by email tomorrow afternoon.',
          zh: '三条战线防守得都扎实。委员会今天表决——明天下午会邮件通知书面结果。',
        },
        choices: [
          {
            en: 'Thank you all — and the sample-size challenge particularly helped; I will sharpen that passage before the ethics submission.',
            zh: '谢谢各位——样本量那问尤其有帮助，伦理申请前我会把那段论证再打磨一遍。',
            quality: 'best',
            feedback: '致谢+把批评转化为下一步动作，答辩礼仪的最高分收法。',
          },
          {
            en: 'Thank you. I look forward to the result.',
            zh: '谢谢。期待结果。',
            quality: 'ok',
            feedback: '得体；点一个具体收获会显得吸收力更强。',
          },
          {
            en: 'So did I pass? Just tell me now.',
            zh: '那我过了吗？现在就告诉我呗。',
            quality: 'weak',
            feedback: '表决流程不因催促改变；追问结果只会显得沉不住气。',
          },
        ],
        speechTip: 'ethics submission 连读 /ˈe-θɪks-səb-ˈmɪ-ʃən/；outcome 读 /ˈaʊt-kʌm/。',
      },
    ],
    completion: {
      en: 'Scope owned, contamination controlled, fallback priced, literature engaged — the panel saw a researcher, not a student.',
      zh: '范围认领、污染隔离、降档定价、文献对话——委员会看到的是一位研究者，不只是学生。',
    },
  },
  {
    id: 'b2-recall-meeting',
    level: 'B2',
    category: '职场',
    title: 'Product Recall Decision',
    titleZh: '产品召回决策会',
    minutes: 8,
    intro: {
      en: 'Batch testing found a fault in one of your company\'s kettle models — rare overheating, two minor burns reported. The decision meeting starts in ten minutes.',
      zh: '批次抽检发现公司一款电水壶存在缺陷——偶发过热，已有两起轻度烫伤。决策会十分钟后开始。',
    },
    roles: {
      system: { name: 'Quality Director', nameZh: '质量总监' },
      user: { name: 'Product Manager', nameZh: '产品经理' },
    },
    tips: [
      '召回决策三分法：安全风险多大 × 发生概率 × 不行动的代价。',
      '口径先行：对外说法要一个版本，避免官网与客服各说各话。',
      '成本之外先算信任：召回贵，事故更贵。',
    ],
    keyPhrases: [
      { en: 'Safety first — we recall before the regulator makes us.', zh: '安全第一——我们在监管介入之前主动召回。' },
      { en: 'One message, all channels, same wording.', zh: '一个口径，全渠道，同一措辞。' },
      { en: 'What is the cost of doing nothing?', zh: '不作为的代价是什么？' },
    ],
    turns: [
      {
        system: {
          en: 'Let us start with the facts: failure rate is 0.3 percent, clustered in batch 447, two minor burns so far. What is your recommendation as product owner?',
          zh: '先讲事实：故障率 0.3%，集中在 447 批次，目前已两起轻度烫伤。作为产品负责人，你的建议是？',
        },
        choices: [
          {
            en: 'Voluntary recall of batch 447 today — the failure is clustered, so scope is manageable, and two burns mean the clock is already running.',
            zh: '今天就对 447 批次发起自愿召回——故障集中在该批次，范围可控，而两起烫伤意味着倒计时已经开始。',
            quality: 'best',
            feedback: '数据驱动+范围界定+紧迫感三合一，决策会需要的就是这种开场。',
          },
          {
            en: 'Maybe a software update can fix the overheating.',
            zh: '也许软件更新能修复过热。',
            quality: 'ok',
            feedback: '电水壶过热是硬件风险，软件修不了；先弄清故障机理再谈方案。',
          },
          {
            en: 'Two burns out of thousands is statistically nothing.',
            zh: '几千台里两起烫伤，统计上不算什么。',
            quality: 'weak',
            feedback: '对受害者来说每次都是百分之百；这句话在会议室里说出口，录音会陪你很久。',
          },
        ],
        speechTip: 'voluntary recall 连读 /ˈvɒ-lən-tri-ˈri-kɔːl/；clustered 读 /ˈklʌ-stəd/。',
      },
      {
        system: {
          en: 'Agreed on direction. Finance wants a number: full recall of 12,000 units costs us £180,000. A quiet replacement programme costs £40,000. Your view?',
          zh: '方向同意。财务要数字：全量召回 12000 台成本 18 万镑。安静换新计划只要 4 万镑。你怎么看？',
        },
        choices: [
          {
            en: 'The £40k plan is a recall that pretends it is not one — if it leaks, we pay £180k plus a cover-up story. I would do the honest version.',
            zh: '4 万镑方案就是一个不肯承认自己的召回——一旦曝光，我们付 18 万镑还要加一条"隐瞒"的剧情。我选诚实版本。',
            quality: 'best',
            feedback: '一眼看穿"安静换新"的暴露风险，把诚信当资产算进账，这是决策层视角。',
          },
          {
            en: 'The cheaper option saves money for improvements elsewhere.',
            zh: '便宜方案省下的钱能投到别处改进。',
            quality: 'ok',
            feedback: '算的是小账；省 14 万镑换来"被曝光"的尾部风险，期望值不划算。',
          },
          {
            en: 'Cost is not my department. Just pick one.',
            zh: '成本不归我管。随便选一个。',
            quality: 'weak',
            feedback: '产品负责人恰恰是决策责任人；弃权不是中立，是失职。',
          },
        ],
        speechTip: 'cover-up 连读 /ˈkʌ-və-rʌp/；expectation 读 /ˌek-spek-ˈteɪ-ʃən/。',
      },
      {
        system: {
          en: 'Recall it is. Next battle: the wording. Legal wants "voluntary precaution", marketing wants "quality promise". Who writes the customer notice?',
          zh: '就召回。下一仗是措辞。法务要写"自愿预防措施"，市场要写"品质承诺"。客户告知函谁来写？',
        },
        choices: [
          {
            en: 'One draft, three reviewers, one voice: plain English first — what happened, what we are doing, what the customer should do today.',
            zh: '一份草稿、三方审阅、一个声音：先用平实英文讲清——发生了什么、我们在做什么、客户今天该做什么。',
            quality: 'best',
            feedback: '召回文案的三段式黄金结构，全渠道一个版本，没人能挑出缝。',
          },
          {
            en: 'Legal can write it. They know the rules.',
            zh: '让法务写。他们懂规则。',
            quality: 'ok',
            feedback: '法务写得合规，但客户读不懂合规语言；产品负责人把一把关。',
          },
          {
            en: 'Marketing first. We must protect the brand.',
            zh: '市场先写。必须保护品牌。',
            quality: 'weak',
            feedback: '召回文案的第一读者是拿着热水壶的用户，不是品牌部；顺序错了全盘皆错。',
          },
        ],
        speechTip: 'precaution 读 /prɪ-ˈkɔː-ʃən/；notice（告知函）读 /ˈnəʊ-tɪs/。',
      },
      {
        system: {
          en: 'Drafting settled. One more hazard: social media. A video of the failure is circulating with 60,000 views. Do we respond publicly?',
          zh: '文案定了。还有一个雷：社交媒体。一段故障视频正在传播，6 万播放。要公开回应吗？',
        },
        choices: [
          {
            en: 'Yes — a short video from our engineering lead today: what we found, what we recalled, and a direct link to the batch checker. Facts beat speculation.',
            zh: '要——今天就让工程负责人出一段短视频：查到了什么、召回了什么，附批次查询直链。用事实压缩猜测的空间。',
            quality: 'best',
            feedback: '官方技术口径+可操作的查询工具，舆情回应的标准打法。',
          },
          {
            en: 'We stay silent and let it blow over.',
            zh: '我们保持沉默，等风头过去。',
            quality: 'ok',
            feedback: '沉默期猜测会长满评论区；召回已官宣，回应没有成本只有收益。',
          },
          {
            en: 'Have legal send the poster a cease-and-desist letter.',
            zh: '让法务给发帖人发律师函。',
            quality: 'weak',
            feedback: '对传播事实的顾客发律师函，60 万播放都打不住；回应事实，别对付人。',
          },
        ],
        speechTip: 'speculation 读 /ˌspek-ju-ˈleɪ-ʃən/；cease-and-desist 读 /siːs-ənd-di-ˈsɪst/。',
      },
      {
        system: {
          en: 'Last item: the regulator. Do we notify them before or after the public announcement?',
          zh: '最后一项：监管机构。公告发布之前还是之后通报？',
        },
        choices: [
          {
            en: 'Before — a heads-up call tonight, written notice by morning. Regulators forgive speed, not surprises.',
            zh: '之前——今晚先电话预警，明早交书面通报。监管能原谅快，不能原谅惊吓。',
            quality: 'best',
            feedback: '先通报后公告，把监管从旁观者变成程序上的盟友，一句"快而非惊"点题。',
          },
          {
            en: 'Same time — post the announcement and file the report together.',
            zh: '同时——公告和报告一起发。',
            quality: 'ok',
            feedback: '不算违规，但失去了让监管提前背书的机会窗口。',
          },
          {
            en: 'After — why invite scrutiny we can avoid?',
            zh: '之后——何必主动引来审查？',
            quality: 'weak',
            feedback: '强制通报产品责任事故，"晚一点"本身就会被记录在案；主动权交出去就再也拿不回来。',
          },
        ],
        speechTip: 'regulator 读 /ˈre-gju-leɪ-tə/；scrutiny 读 /ˈskruː-tɪ-ni/。',
      },
      {
        system: {
          en: 'Decision logged: recall, honest notice, video response, early regulator contact. Meeting adjourned — good work under pressure.',
          zh: '决议记录：召回、诚实告知、视频回应、提前通报监管。散会——高压之下干得漂亮。',
        },
        choices: [
          {
            en: 'Thank you — I will circulate the decision log within the hour and set up the daily 9am checkpoint.',
            zh: '谢谢——一小时内下发决议纪要，并设立每天早上 9 点的进度检查会。',
            quality: 'best',
            feedback: '会议落地的两件套：纪要+跟踪节奏，决策这才真正开始执行。',
          },
          {
            en: 'Thanks, everyone. I will handle the rest.',
            zh: '谢谢大家。剩下我来处理。',
            quality: 'ok',
            feedback: '担当可嘉；"我来处理"没有节奏，别人无法配合。',
          },
          {
            en: 'Finally. That took two hours for one kettle.',
            zh: '总算完了。一个水壶开了两小时会。',
            quality: 'weak',
            feedback: '两小时决定 12 万台在售产品的安全与品牌，这是全场最值钱的两小时。',
          },
        ],
        speechTip: 'adjourned 读 /ə-ˈdʒɜːnd/；checkpoint 读 /ˈtʃek-pɔɪnt/。',
      },
    ],
    completion: {
      en: 'Scope defined, honesty priced, one voice drafted, regulator briefed — a bad batch handled the way trust is built.',
      zh: '范围划清、诚实计价、口径归一、监管知会——一个坏批次，按建立信任的方式处理。',
    },
  },
  {
    id: 'b2-cross-team-ask',
    level: 'B2',
    category: '职场',
    title: 'Borrowing a Data Engineer',
    titleZh: '跨部门借调数据工程师',
    minutes: 7,
    intro: {
      en: 'Your launch is blocked on a data pipeline only the analytics team can build. Their lead has no reason to say yes — your job is to give her three.',
      zh: '你的上线被一条只有分析团队能建的数据管道卡住。对方主管没有任何理由答应——你的任务是给她三个理由。',
    },
    roles: {
      system: { name: 'Analytics Lead', nameZh: '分析团队主管' },
      user: { name: 'Product Manager', nameZh: '产品经理' },
    },
    tips: [
      '借人先借理由：对方团队的 KPI 里找交叉点。',
      '给出退出机制：明确到何时、做什么、如何归还，请求才显得可控。',
    ],
    keyPhrases: [
      { en: 'What would make this feasible for your team?', zh: '怎样才行——对你们的团队才算可行？' },
      { en: 'Two days, timeboxed, with a handover session.', zh: '两天，严格限时，配一次交接会。' },
      { en: 'The output feeds your migration too — one build, two users.', zh: '产出同时供你们的迁移使用——一次建设，两方受益。' },
    ],
    turns: [
      {
        system: {
          en: 'I know why you are here — you want Priya for your launch pipeline. Straight answer: my team is at 110 percent until the reporting migration lands.',
          zh: '我知道你来干什么——想借 Priya 给上线管道。直说吧：报表迁移落地前，我的团队已经排到 110%。',
        },
        choices: [
          {
            en: 'I will not pretend the migration is small — but the pipeline I need is a strict subset of what it produces. Two days, and the output feeds both projects.',
            zh: '我不会假装迁移是小活——但我要的管道正是它产出的一个严格子集。借两天，产出同时供两个项目用。',
            quality: 'best',
            feedback: '先承认对方负担的真实性，再给出"一次建设两方受益"的结构性理由，借调从索取变成了共赢。',
          },
          {
            en: 'It is only two days. Surely you can spare that.',
            zh: '就两天而已。你总匀得出来吧。',
            quality: 'ok',
            feedback: '"而已"这个词否定了对方的排期压力；先接住 110% 这个信息再谈请求。',
          },
          {
            en: 'My launch matters more than your migration. I will escalate if needed.',
            zh: '我的上线比你的迁移重要。不行我就升级上抛。',
            quality: 'weak',
            feedback: '把优先级对话变成权力对话，赢一次 battles 输掉长期盟友；跨部门协作没有上级裁决救场。',
          },
        ],
        speechTip: 'subset 读 /ˈsʌb-set/；escalate 读 /ˈes-kə-leɪt/。',
      },
      {
        system: {
          en: 'Even two days means delaying Priya\'s migration task. What is your real deadline — and what actually happens if it slips?',
          zh: '就算两天，Priya 的迁移任务也得往后挪。你的真实期限是什么——错过到底会发生什么？',
        },
        choices: [
          {
            en: 'Launch is the 20th; miss it and we lose the launch-week slot our marketing booked, roughly £60k of paid media. That is the real cost, not a manufactured one.',
            zh: '上线是 20 号；错过就丢掉市场部订好的上线周档期，约 6 万镑投放打水漂。这是真实代价，不是编出来的紧迫。',
            quality: 'best',
            feedback: '期限+具体后果+自证非人造紧迫，对方才有判断依据；空洞的"很急"只配得到空洞的"再说"。',
          },
          {
            en: 'Very urgent. The CEO is asking about it.',
            zh: '非常紧急。CEO 在问这件事。',
            quality: 'ok',
            feedback: '拿高层压人最多换来勉强的口头答应；说清业务后果更能服人。',
          },
          {
            en: 'There is no deadline. Software is never done.',
            zh: '没有期限。软件永远做不完。',
            quality: 'weak',
            feedback: '无期限等于无优先级，对方无法排期；没有约束的请求天然排在队尾。',
          },
        ],
        speechTip: 'timebox 读 /ˈtaɪm-bɒks/；manufactured 读 /ˌmæn-ju-ˈfæk-tʃəd/。',
      },
      {
        system: {
          en: 'Suppose I lend her. Scope, precisely — what does Priya build, and who owns it after launch?',
          zh: '假设我把人借给你。范围要精确——Priya 到底建什么，上线之后归谁维护？',
        },
        choices: [
          {
            en: 'One ingestion script with a written spec, my team owns maintenance after launch, and she runs a one-hour handover so nothing lives only in her head.',
            zh: '一个带书面规格说明的接入脚本，上线后由我的团队维护，她做一小时交接确保知识不锁在她脑子里。',
            quality: 'best',
            feedback: '范围+归属+交接三件套一次答清，借调风险直接归零——这是对方敢答应的全部原因。',
          },
          {
            en: 'A script. Small thing. We will figure out ownership later.',
            zh: '一个脚本。小事。归属以后再说。',
            quality: 'ok',
            feedback: '"以后再说"正是对方团队积压维护债的来源；当场把归属说死才显得靠谱。',
          },
          {
            en: 'She builds whatever the launch needs. Details are technical.',
            zh: '上线需要什么她建什么。细节太技术了。',
            quality: 'weak',
            feedback: '开放式借人等于开放式负债；"太技术了"恰恰是最需要提前谈清的部分。',
          },
        ],
        speechTip: 'ingestion 读 /ɪn-ˈdʒes-tʃən/；handover 读 /ˈhænd-əʊ-və/。',
      },
      {
        system: {
          en: 'And the question you have not answered: what does analytics get from this?',
          zh: '还有你没回答的问题：分析团队能得到什么？',
        },
        choices: [
          {
            en: 'Three things: the pipeline output is the exact dataset your migration phase two needs, Priya gets the credit in Thursday\'s review, and I take one ticket off your backlog as a swap.',
            zh: '三样东西：管道产出正是你们迁移第二阶段要用的数据集，周四例会上给 Priya 记功，另外我从你们积压里认领一张票作为交换。',
            quality: 'best',
            feedback: '业务互补+署名认可+劳动力对等交换，三层回报把"帮忙"变成了"投资"。',
          },
          {
            en: 'Good karma. People remember helpful teams.',
            zh: '善有善报。大家会记住乐于助人的团队。',
            quality: 'ok',
            feedback: '愿景正确但无法排期；把回报落到可验证的三件事上，答应起来才有底气。',
          },
          {
            en: 'Nothing concrete. But refusing looks bad for your team.',
            zh: '没有具体回报。但拒绝的话你们团队名声不好看。',
            quality: 'weak',
            feedback: '从请求滑向威胁，是最快的友谊终结方式；跨部门名声靠积累，不靠讹诈。',
          },
        ],
        speechTip: 'backlog 读 /ˈbæk-lɒg/；swap 读 /swɒp/。',
      },
      {
        system: {
          en: 'My experience says "small scripts" grow. How do we stop this becoming a second project you never quite finish?',
          zh: '我的经验是"小脚本"会长大。怎么防止它变成一个你永远做不完的第二项目？',
        },
        choices: [
          {
            en: 'Timebox stands: two days hard stop. Anything beyond the written spec goes to a joint triage — if it is urgent it trades against my backlog publicly, never silently against Priya\'s nights.',
            zh: '限时不变：两天硬顶。规格之外的任何需求走联合分诊——真紧急就拿我方积压公开对换，绝不让 Priya 悄悄加班消化。',
            quality: 'best',
            feedback: '范围蠕变是借调的头号杀手；用"公开对换"机制守住边界，还顺手保护了被借的人。',
          },
          {
            en: 'I promise we will keep it small.',
            zh: '我保证会控制在小范围。',
            quality: 'ok',
            feedback: '承诺是软的；对方要的是机制，不是人品担保。',
          },
          {
            en: 'If Priya is fast, extra requests will not matter.',
            zh: 'Priya 手快的话，多点需求也无所谓。',
            quality: 'weak',
            feedback: '把计划建立在"人快"上等于没有计划；范围要靠机制控，不靠个人速度撑。',
          },
        ],
        speechTip: 'triage 读 /ˈtri-ɑːʒ/；scope creep 读 /ˈskəʊp-kriːp/。',
      },
      {
        system: {
          en: 'Alright. Priya is yours Tuesday and Wednesday — if the spec hits my inbox Monday noon and the swap ticket is named today.',
          zh: '成交。周二周三 Priya 归你——前提是规格说明周一中午前进我收件箱，交换的票今天点好名。',
        },
        choices: [
          {
            en: 'Spec by Monday noon, swap ticket is "the segmentation refresh" — and I will add a fifteen-minute kickoff Monday so Priya starts warm, not cold.',
            zh: '规格周一中午前到，交换票就定"分层刷新"——周一我再加一场十五分钟启动会，让 Priya 带着上下文开工，而不是冷启动。',
            quality: 'best',
            feedback: '条款当场全数确认+对被借人再叠一层善意，借调以专业和尊重双双收口。',
          },
          {
            en: 'Deal. I will send the spec.',
            zh: '成交。规格我这就发。',
            quality: 'ok',
            feedback: '成交干净；启动会这层小安排能让借来的一天顶一天半。',
          },
          {
            en: 'Monday noon is tight. I will send when it is ready.',
            zh: '周一中午太赶了。我好了再发。',
            quality: 'weak',
            feedback: '首条条款就软化，后面每一条都会跟着软；谈定的期限要么接受要么当场重谈。',
          },
        ],
        speechTip: 'kickoff 读 /ˈkɪk-ɒf/；cold start 读 /ˈkəʊld-stɑːt/。',
      },
    ],
    completion: {
      en: 'Scope fixed, value mutual, creep fenced, human respected — the engineer was borrowed, but the relationship was built.',
      zh: '范围锁定、价值互换、蠕变设栏、尊重到位——借走的是工程师，攒下的是关系。',
    },
  },
  {
    id: 'b2-renewal-upsell',
    level: 'B2',
    category: '职场',
    title: 'Renewal with an Upsell',
    titleZh: '客户续约连带增购',
    minutes: 8,
    intro: {
      en: 'The client\'s contract renews in three weeks, and you want more than a signature: the analytics add-on has been sitting in their quotes all year. Their procurement manager books the call.',
      zh: '客户合同三周后续约，但你要的不只是一个签名：分析模块在报价单里躺了一年。客户的采购经理主动约了这通电话。',
    },
    roles: {
      system: { name: 'Procurement Manager', nameZh: '采购经理' },
      user: { name: 'Account Manager', nameZh: '客户经理' },
    },
    tips: [
      '续约谈判先承认问题再谈指标：Q3 响应慢就摆出 Q4 的修复数据。',
      'Upsell 挂在已证明的价值上：免费试点 + 明确成功标准，不搞捆绑压销。',
      '涨价必给对冲：多年期锁价或增补服务时长，让涨价有台阶。',
    ],
    keyPhrases: [
      { en: 'Let us look at what the usage data says about this year first.', zh: '我们先看看今年实际使用数据怎么说。' },
      { en: 'The pilot pays for itself if the success metric holds.', zh: '只要成功指标达标，试点就物有所值。' },
      { en: 'I can hold this year\'s rate if we sign the two-year term.', zh: '签两年期的话，我可以锁定今年价格。' },
    ],
    turns: [
      {
        system: {
          en: 'Renewal is on my desk. Full honesty: your support response times slipped badly in Q3, and my operations team noticed. Convince me this renewal is not a punishment.',
          zh: '续约单就在我桌上。说实话：你们 Q3 的支持响应慢得离谱，我的运营团队都注意到了。说服我——续约不该是一种惩罚。',
        },
        choices: [
          {
            en: 'Q3 was our worst quarter and the numbers agree with you: median response hit 14 hours. Since October it is back to 3, and I will put both figures in the renewal memo — unedited.',
            zh: 'Q3 是我们最差的季度，数字站在你这边：中位响应一度 14 小时。十月起已回到 3 小时，两处数字我都会原样写进续约备忘。',
            quality: 'best',
            feedback: '用对方的坏数据开场而不遮掩，再用修复数据收口——信任是这样挣回来的。',
          },
          {
            en: 'Q3 was difficult for everyone. This quarter is better, I promise.',
            zh: 'Q3 大家都难。这个季度好多了，我保证。',
            quality: 'ok',
            feedback: '有承诺没数据；采购经理桌上放着工单记录，泛泛保证比不说话还弱。',
          },
          {
            en: 'Support delays were your team\'s fault — the tickets were unclear.',
            zh: '支持慢是你们团队的问题——工单描述不清。',
            quality: 'weak',
            feedback: '续约谈判第一句就甩锅，等于确认这段关系不值得维护；先接住问题，责任分析以后再谈。',
          },
        ],
        speechTip: 'median 读 /ˈmiː-di-ən/；memo 读 /ˈme-məʊ/。',
      },
      {
        system: {
          en: 'Better. Now the elephant: your competitor quoted us twenty percent less for similar scope. Match it or explain why not.',
          zh: '好一点了。现在说那个躲不开的问题：竞品报价比你们低 20%。要么跟价，要么给我一个不跟的理由。',
        },
        choices: [
          {
            en: 'Their quote is for seat licenses only. Your team used 40,000 automation runs this year — that alone replaced two temp hires. Price per outcome, not per seat, and we are cheaper.',
            zh: '他们的报价只含席位授权。你们团队今年跑了 4 万次自动化——单这一项就顶了两名临时工。按产出算单价，我们更便宜。',
            quality: 'best',
            feedback: '不跟价、改算口径：用客户自己的用量数据把比较单位从席位换成产出，这是续约谈判的教科书动作。',
          },
          {
            en: 'They are cheaper but we have better quality.',
            zh: '他们是便宜，但我们质量更好。',
            quality: 'ok',
            feedback: '方向对但没有证据；用客户自己的使用数据说话，质量才有价格。',
          },
          {
            en: 'I can do twenty percent. Please do not leave us.',
            zh: '我可以给 20%。请别离开我们。',
            quality: 'weak',
            feedback: '没有数据的让价是最贵的让步：对手拿走毛利，客户记住的是"原来还能再砍"。',
          },
        ],
        speechTip: 'seat license 连读 /ˈsiːt-ˈlaɪ-səns/；outcome 读 /ˈaʊt-kʌm/。',
      },
      {
        system: {
          en: 'Assume I believe the value story. The analytics add-on you keep emailing about — make your case, but know that bundling tricks will end this call.',
          zh: '假设价值故事我信了。你邮件里提了一年的分析模块——陈述理由吧，但先说好：玩捆绑把戏这通电话就到此为止。',
        },
        choices: [
          {
            en: 'No bundle — a 30-day pilot on your own data, one success metric you pick, zero cost. If it misses, I never mention the module again.',
            zh: '不捆绑——用你们自己的数据做 30 天试点，成功指标由你定，费用为零。不达标，这个模块我永远不再提。',
            quality: 'best',
            feedback: '把 upsell 拆成低风险的验证环节：客户定指标、自己数据、零成本——拒绝的理由被逐一拆除。',
          },
          {
            en: 'It has great features: dashboards, forecasts, alerts. Very popular.',
            zh: '它功能很棒：仪表盘、预测、告警。非常流行。',
            quality: 'ok',
            feedback: '功能清单说服不了采购经理；"用你的数据验证"比任何特性列表都硬。',
          },
          {
            en: 'Take the bundle now and I will waive the setup fee.',
            zh: '现在打包买，我免掉实施费。',
            quality: 'weak',
            feedback: '对方刚说完"捆绑就挂电话"，第一句还是捆绑——这不再是销售，是把好局亲手推下桌。',
          },
        ],
        speechTip: 'pilot 读 /ˈpaɪ-lət/；bundle 读 /ˈbʌn-dəl/。',
      },
      {
        system: {
          en: 'A pilot I control — fine. But your list price rose eight percent this year. Explain that before anything signs.',
          zh: '试点由我控制——可以。但你们的牌价今年涨了 8%。签字之前先把这解释清楚。',
        },
        choices: [
          {
            en: 'Fair. Two levers: sign the two-year term and hold this year\'s rate, or stay one year at plus-eight with forty extra support hours included. You pick the trade.',
            zh: '合理。两个抓手：签两年期锁定今年价格；或一年期接受 8% 上浮、但附赠 40 小时支持时长。交换条件你挑。',
            quality: 'best',
            feedback: '涨价给对冲、给选择权，把"解释成本"变成"设计交换"——采购最吃这一套。',
          },
          {
            en: 'Inflation. Every vendor raised prices this year.',
            zh: '通货膨胀。今年每家供应商都涨价了。',
            quality: 'ok',
            feedback: '事实正确但姿态躺平；对冲选项才是对"涨价"二字负责的回答。',
          },
          {
            en: 'Eight percent is modest. Do not negotiate everything.',
            zh: '8% 很克制了。不是什么都要谈。',
            quality: 'weak',
            feedback: '谈判桌上"不要谈"三个字的价值是负的；客户要的从来不是便宜，是被认真对待。',
          },
        ],
        speechTip: 'list price 连读 /ˈlɪst-praɪs/；lever 读 /ˈliː-və/。',
      },
      {
        system: {
          en: 'My CFO wants a one-pager by Friday. What exactly goes in it?',
          zh: '我的 CFO 周五要一页纸摘要。里面到底放什么？',
        },
        choices: [
          {
            en: 'Four lines: renewal price with the rate lock, pilot terms and your chosen metric, the forty support hours if you take the one-year option, and the exit clause in plain words.',
            zh: '四行：锁价后的续约价、试点条款与你选定的指标、一年期附赠的 40 小时支持、以及用大白话写清的退出条款。',
            quality: 'best',
            feedback: '替客户把 CFO 视角的结构先搭好——价格、验证、对冲、退出，一页纸自带决策所需的一切。',
          },
          {
            en: 'I will email our full documentation today.',
            zh: '我今天把我们的全套文档发给您。',
            quality: 'ok',
            feedback: '全套文档是让 CFO 做减法的负担；替对方提炼出决策骨架才是加分动作。',
          },
          {
            en: 'The CFO does not need details. Renewals are routine.',
            zh: 'CFO 不需要细节。续约都是例行的。',
            quality: 'weak',
            feedback: '替别人宣布"不需要细节"，是采购眼里最危险的信号；这次续约偏偏带着涨价和新增项。',
          },
        ],
        speechTip: 'one-pager 连读 /ˈwʌn-ˈpeɪ-dʒə/；exit clause 连读 /ˈe-gzɪt-klɔːz/。',
      },
      {
        system: {
          en: 'Draft received — clean, honest, no tricks. Send the order form and we sign next Tuesday. The pilot starts the day after.',
          zh: '草稿收到——干净、诚实、没把戏。发订单吧，我们下周二签字，试点次日开始。',
        },
        choices: [
          {
            en: 'Order form today, kickoff Wednesday ten o\'clock — and thank you for a negotiation where both of us could say the real numbers out loud.',
            zh: '订单今天发，启动会周三十点——谢谢你参与了一场我们都能把真实数字说出口的谈判。',
            quality: 'best',
            feedback: '确认交付+点出谈判的气质，续约收官的姿态决定明年续约的起点。',
          },
          {
            en: 'Great. Sending it now. See you next week.',
            zh: '好。现在就发。下周见。',
            quality: 'ok',
            feedback: '利落；试点启动时间当场定死，避免签完字进入失联期。',
          },
          {
            en: 'Since you are signing anyway — can we revisit the analytics price upward?',
            zh: '反正都要签了——分析模块的价格能往上再谈谈吗？',
            quality: 'weak',
            feedback: '握手之后再掏一次刀，前面所有诚实的铺垫瞬间清零；成交即止是谈判的基本卫生。',
          },
        ],
        speechTip: 'order form 连读 /ˈɔː-də-fɔːm/；kickoff 读 /ˈkɪk-ɒf/。',
      },
    ],
    completion: {
      en: 'Bad quarter owned, price reframed, pilot earned, rise hedged — the renewal signed, and so did the trust.',
      zh: '差季度认领、比价口径重构、试点赢得、涨价对冲——签下的不只是续约，还有信任。',
    },
  },

  {
    id: 'b2-delay-apology',
    level: 'B2',
    category: '职场',
    minutes: 8,
    title: 'Owning the Slip',
    titleZh: '项目延期致歉与重排期',
    intro: {
      en: 'The data-migration phase has slipped three weeks. You must tell the client\'s project lead before she hears it from her own team, and walk out with a rebuilt timeline.',
      zh: '数据迁移阶段延期三周。你必须抢在她从自己团队听到消息之前亲口告知，并带着重建的时间表离开。',
    },
    roles: {
      system: { name: 'Client Project Lead', nameZh: '客户项目负责人' },
      user: { name: 'Delivery Manager', nameZh: '交付经理' },
    },
    tips: [
      '坏消息第一句就说，别铺垫太久',
      '新时间表要给里程碑而非模糊的"更快"',
      '补救方案与责任边界同步讲清',
    ],
    keyPhrases: [
      { en: 'I\'m telling you before you hear it elsewhere.', zh: '我先告诉你，免得你从别处听到。' },
      { en: 'The revised milestone is the 15th, not the 24th.', zh: '修订后的里程碑是 15 号，不是 24 号。' },
      { en: 'Here is what changes on our side so it doesn\'t slip again.', zh: '为防再次延期，我方这样调整。' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning. Your message said "a scheduling topic" — that phrasing makes me nervous. What\'s the actual news?',
          zh: '早上好。你的消息写的是"一个排期话题"——这个措辞让我紧张。到底是什么消息？',
        },
        choices: [
          {
            en: 'It\'s a three-week slip in the data migration. I wanted you to hear it from me first, not from your team\'s stand-up.',
            zh: '数据迁移延期三周。我想让你先从我这听到，而不是在你们团队站会上听说。',
            quality: 'best',
            feedback: '坏消息开门见山+主动送达，信任损耗降到最低。',
          },
          {
            en: 'There is a delay, about three weeks, on migration.',
            zh: '有个延期，大概三周，在迁移上。',
            quality: 'ok',
            feedback: '信息给了，但"大概"会让人追问半天到底准不准。',
          },
          {
            en: 'It\'s not really a big problem, just a small change.',
            zh: '不是什么大问题，只是个小调整。',
            quality: 'weak',
            feedback: '三周延期叫小调整，等对方自己发现只会更愤怒。',
          },
        ],
        speechTip: 'slip 读 /slɪp/；stand-up 在这里指站会，读 /ˈstænd-ʌp/。',
      },
      {
        system: {
          en: 'Three weeks is material — our launch plan is built on your dates. What exactly slipped?',
          zh: '三周很要紧——我们的上线计划全压在你的日期上。具体是哪一环延期了？',
        },
        choices: [
          {
            en: 'Two things: legacy data cleaning took longer, and our migration partner lost a week to staff changes. Testing, to be clear, is on track.',
            zh: '两件事：历史数据清理耗时超预期，迁移外包伙伴因人员变动丢了一周。测试环节明确还在正轨上。',
            quality: 'best',
            feedback: '拆分原因+主动圈定未受影响的部分，恐慌范围立刻收窄。',
          },
          {
            en: 'Data cleaning took more time than planned.',
            zh: '数据清理比计划耗时。',
            quality: 'ok',
            feedback: '只说一个原因，另一个诱因迟早被挖出来，不如现在一起讲。',
          },
          {
            en: 'Everything is a bit late.',
            zh: '一切都有点晚。',
            quality: 'weak',
            feedback: '笼统归因等于全线告警，对方会把所有环节重审一遍。',
          },
        ],
        speechTip: 'legacy data 读 /ˈle-gə-si-ˈdeɪ-tə/；on track 连读 /ɒn-træk/。',
      },
      {
        system: {
          en: 'And the revised picture? I need dates I can put in front of my board.',
          zh: '修订后的全景呢？我需要能拿到董事会面前的日期。',
        },
        choices: [
          {
            en: 'UAT starts the 15th, two weeks of testing, go-live the 29th. I\'ll send a one-pager with dependencies by noon so you can forward it as-is.',
            zh: '验收测试 15 号启动，测试两周，29 号上线。中午前我把带依赖关系的一页纸发你，可以直接转发。',
            quality: 'best',
            feedback: '里程碑+可转发的书面材料，对方对董事会有了交代。',
          },
          {
            en: 'About two more weeks for testing, then we go live.',
            zh: '大概再两周测试，然后上线。',
            quality: 'ok',
            feedback: '方向对，但没有具体日期和交付物，董事会材料没法写。',
          },
          {
            en: 'We will try to be fast.',
            zh: '我们会尽量快。',
            quality: 'weak',
            feedback: '"尽量"不是日期，听者只能自行脑补最坏情况。',
          },
        ],
        speechTip: 'UAT 读 /juː-eɪ-ˈtiː/；go-live 读 /ˈgəʊ-laɪv/；dependencies 读 /dɪ-ˈpen-dən-siz/。',
      },
      {
        system: {
          en: 'If the 29th also slips, I have no buffer left. What changes on your side so this holds?',
          zh: '如果 29 号再延期，我就没有任何缓冲了。你方做什么调整来保证这次不落空？',
        },
        choices: [
          {
            en: 'Three changes: a second migration engineer, a daily 15-minute checkpoint with your data lead, and a rollback plan we rehearse this Friday.',
            zh: '三项调整：加派一名迁移工程师，与你们数据负责人每日 15 分钟检查点，以及本周五彩排回滚方案。',
            quality: 'best',
            feedback: '资源+沟通+兜底三层防滑，把"再来一次延期"的概率压下去。',
          },
          {
            en: 'We\'ll add more people to watch the schedule.',
            zh: '我们会加人盯进度。',
            quality: 'ok',
            feedback: '加人不等于防滑，缺检查机制和兜底方案。',
          },
          {
            en: 'Trust us, it will hold.',
            zh: '相信我们，会守住的。',
            quality: 'weak',
            feedback: '已延期一次后要求对方盲信，只会加速失控感。',
          },
        ],
        speechTip: 'checkpoint 读 /ˈtʃek-pɔɪnt/；rollback 读 /ˈrəʊl-bæk/；rehearse 读 /rɪ-ˈhɜːs/。',
      },
      {
        system: {
          en: 'A rollback rehearsal is new — walk me through what it covers.',
          zh: '回滚彩排是新东西——具体演练哪些内容？',
        },
        choices: [
          {
            en: 'Friday we simulate failure at hour two: how we revert, what data we protect, who calls whom. You\'ll get the checklist afterwards as evidence.',
            zh: '周五模拟第二小时故障：如何回滚、保护哪些数据、谁给谁打电话。事后把检查清单发给你留档。',
            quality: 'best',
            feedback: '演练内容+证据交付，把口头承诺变成可核验的动作。',
          },
          {
            en: 'We test the backup and restore it.',
            zh: '我们测一下备份和恢复。',
            quality: 'ok',
            feedback: '只测恢复不演练流程分工，真出事时照样乱。',
          },
          {
            en: 'It\'s a technical thing, don\'t worry.',
            zh: '技术上的事，别担心。',
            quality: 'weak',
            feedback: '把对方排除在外，只会换来更深的干预和更密的例会。',
          },
        ],
        speechTip: 'simulate 读 /ˈsɪm-ju-leɪt/；revert 读 /rɪ-ˈvɜːt/。',
      },
      {
        system: {
          en: 'Fine. I\'ll hold my board call on Thursday with your dates. One last thing — does this affect the invoice schedule?',
          zh: '行。周四的董事会汇报我用你的日期。最后一件事——这影响付款排期吗？',
        },
        choices: [
          {
            en: 'The milestone payment moves with the new go-live, and I\'ll absorb the extra engineer cost — it\'s our slip, not yours.',
            zh: '里程碑付款随新上线日顺延，多出的工程师成本我们承担——是我们延期，不是你们的问题。',
            quality: 'best',
            feedback: '付款联动+责任自认，商业上漂亮，对方都没法继续施压。',
          },
          {
            en: 'The invoice dates can move with the new timeline.',
            zh: '付款日期可以跟新时间表走。',
            quality: 'ok',
            feedback: '付款安排对了，但成本责任没表态，等于留了个尾巴。',
          },
          {
            en: 'Invoices are not my area.',
            zh: '发票不归我管。',
            quality: 'weak',
            feedback: '对方问的是延期对商务的影响，这不是推给财务的问题。',
          },
        ],
        speechTip: 'milestone payment 连读 /ˈmaɪl-stəʊn-ˈpeɪ-mənt/；absorb 读 /əb-ˈzɔːb/。',
      },
    ],
    completion: {
      en: 'Bad news delivered first, dates rebuilt, rollback rehearsed, costs owned — the slip becomes a story about reliability instead.',
      zh: '坏消息抢先送达、日期重建、回滚彩排、成本自担——这次延期反倒成了可靠性的注脚。',
    },
  },
  {
    id: 'b2-recruiter-call',
    level: 'B2',
    category: '职场',
    minutes: 7,
    title: 'The Lunchtime Headhunter Call',
    titleZh: '猎头初次电话',
    intro: {
      en: 'A headhunter cold-calls during your lunch break with a director-level role at a competitor. You\'re not actively looking — but good information is never wasted.',
      zh: '猎头午休时间来电，推荐竞对的一个总监级岗位。你没有在看机会——但好情报永远不浪费。',
    },
    roles: {
      system: { name: 'Headhunter', nameZh: '猎头顾问' },
      user: { name: 'Candidate', nameZh: '候选人' },
    },
    tips: [
      '先听岗位画像再谈自己，信息价值最大化',
      '薪酬期望报区间并说明依据',
      '不接也要留下好印象与回访节奏',
    ],
    keyPhrases: [
      { en: 'Before we go further, can you share the role\'s scope?', zh: '继续之前，能先说说岗位职责范围吗？' },
      { en: 'My target range is 160 to 180 base, depending on the package.', zh: '我的目标区间是基本薪资 16 到 18 万，看整体方案。' },
      { en: 'I\'m not active, but I\'m always open to the right role.', zh: '我没有在看机会，但对合适的岗位永远开放。' },
    ],
    turns: [
      {
        system: {
          en: 'Hi, this is Dana from Meridian Search — we place data platform leaders. Do you have ten minutes?',
          zh: '你好，我是 Meridian 猎头的 Dana——我们专注数据平台负责人职位。有十分钟吗？',
        },
        choices: [
          {
            en: 'Ten minutes works. Before I say anything about myself, tell me about the role and the search brief.',
            zh: '十分钟可以。在介绍我自己之前，先说说岗位和这个搜寻的委托要求。',
            quality: 'best',
            feedback: '反客为主先要岗位画像，判断机会质量后再决定投入多少。',
          },
          {
            en: 'Sure, ten minutes is fine.',
            zh: '好，十分钟没问题。',
            quality: 'ok',
            feedback: '可以，但全程被动听完，午休时间换来的情报有限。',
          },
          {
            en: 'Who? How did you get my number?',
            zh: '谁？你怎么拿到我电话的？',
            quality: 'weak',
            feedback: '质问开场就把桥烧了；想核实来源可以礼貌问"从哪个渠道了解到我的"。',
          },
        ],
        speechTip: 'search brief 读 /sɜːtʃ-briːf/；cold-call 读 /ˌkəʊld-ˈkɔːl/。',
      },
      {
        system: {
          en: 'Fair. Director of Data Platform at Northgate Retail — build the team, own the roadmap, report to the CTO. Why should I keep you in mind?',
          zh: '合理。Northgate 零售的数据平台总监——搭团队、掌路线图、汇报 CTO。凭什么我要记住你？',
        },
        choices: [
          {
            en: 'I run a 12-person platform team, and we cut warehouse spend 30% last year while doubling query volume. That\'s the same job at a different scale.',
            zh: '我带 12 人的平台团队，去年仓库成本降了 30%，查询量翻倍。这就是换个规模的同一份工作。',
            quality: 'best',
            feedback: '规模+两个量化战绩+岗位对位，猎头直接把你标成 A 级候选。',
          },
          {
            en: 'I have been a manager for five years, working on data.',
            zh: '我做了五年数据管理。',
            quality: 'ok',
            feedback: '真实但平淡，没有数字的履历在猎头库里滑不出水面。',
          },
          {
            en: 'I\'m very good with data.',
            zh: '我数据玩得很好。',
            quality: 'weak',
            feedback: '自评式表达没有信息量，猎头要的是可验证的战绩。',
          },
        ],
        speechTip: 'warehouse spend 连读 /ˈweə-haʊs-spend/；CTO 读 /ˌsiː-tiː-ˈəʊ/。',
      },
      {
        system: {
          en: 'Strong numbers. What would make you move — you sound settled?',
          zh: '数字不错。什么会让你动心——你听起来挺安稳的？',
        },
        choices: [
          {
            en: 'Honestly, I\'m not active. But if the brief includes owning budget and a seat at the architecture table, I\'ll always take that meeting.',
            zh: '实话实说，我没在看机会。但如果委托包含预算权和架构决策席位，这样的会我永远愿意谈。',
            quality: 'best',
            feedback: '姿态清晰：不活跃但列出启动条件，猎头知道下一步该怎么推。',
          },
          {
            en: 'Money would be the main factor for me.',
            zh: '钱是主要因素。',
            quality: 'ok',
            feedback: '直白没错，但把动机说成只有钱，往后谈判就被定价锚住了。',
          },
          {
            en: 'Maybe... I don\'t know... it depends.',
            zh: '也许……不知道……看情况。',
            quality: 'weak',
            feedback: '全是模糊词，猎头只能把你归入"培养池"而不是"本周送简历"。',
          },
        ],
        speechTip: 'architecture table 读 /ˈɑː-kɪ-tek-tʃə-ˈteɪ-bl/。',
      },
      {
        system: {
          en: 'Let\'s talk numbers so I don\'t waste your time. What\'s your target?',
          zh: '我们谈谈数字，免得浪费你时间。你的目标是多少？',
        },
        choices: [
          {
            en: 'Base 160 to 180, depending on bonus structure and equity — and I\'ll share current comp if we get to a real shortlist.',
            zh: '基本薪资 16 到 18 万，看奖金结构和股权——进入正式名单后我再报现薪。',
            quality: 'best',
            feedback: '报区间+条件+保留现薪，既给了锚又没把底牌翻开。',
          },
          {
            en: 'Around 170, I think.',
            zh: '大概 17 万吧。',
            quality: 'ok',
            feedback: '一个点不如一个区间，谈判空间自己先压没了。',
          },
          {
            en: 'Just give me whatever is highest.',
            zh: '给我最高的就行。',
            quality: 'weak',
            feedback: '没有锚点的报价通常按预算下限试探你，这句等于弃权。',
          },
        ],
        speechTip: 'comp 是 compensation 的缩写，读 /kɒmp/；shortlist 读 /ˈʃɔːt-lɪst/。',
      },
      {
        system: {
          en: 'Noted. Next step is a 30-minute call with the CTO. What\'s your availability this week?',
          zh: '记下了。下一步是与 CTO 的 30 分钟通话。你这周什么时间方便？',
        },
        choices: [
          {
            en: 'Thursday afternoon, and I\'d like the job spec and org chart before the call — I prepare better with context.',
            zh: '周四下午。通话前我想拿到岗位说明和组织架构图——有背景我准备得更准。',
            quality: 'best',
            feedback: '给时间+要材料，把面试准备做在前面的候选人猎头最愿意推。',
          },
          {
            en: 'Any time on Thursday.',
            zh: '周四任何时间。',
            quality: 'ok',
            feedback: '太好说话反而显得没忙过，锁定一个具体时段更专业。',
          },
          {
            en: 'I\'m very busy this week.',
            zh: '我这周很忙。',
            quality: 'weak',
            feedback: '忙是常态，猎头等不起模糊的"以后"，机会就凉了。',
          },
        ],
        speechTip: 'job spec 读 /dʒɒb-spek/；org chart 连读 /ˈɔːg-kɑːt/。',
      },
      {
        system: {
          en: 'I\'ll send both today. One last thing — is there anyone else I should be looking at in your network?',
          zh: '两个材料今天发你。最后一问——你的人脉里还有谁值得我看一看？',
        },
        choices: [
          {
            en: 'I\'ll think about it and include names in my Thursday follow-up — let\'s first see how I land with the CTO.',
            zh: '我想一下，周四跟进时附上名字——先看我这边和 CTO 谈得怎么样。',
            quality: 'best',
            feedback: '不拒绝也不急于卖人情，把推荐与自己的流程绑定，节奏在你手里。',
          },
          {
            en: 'I can introduce one or two people.',
            zh: '我可以介绍一两个人。',
            quality: 'ok',
            feedback: '乐于分享是好事，但先确立自己的优先级更稳。',
          },
          {
            en: 'No, I don\'t help poaching.',
            zh: '不，我不帮忙挖人。',
            quality: 'weak',
            feedback: '把行业常规当敌意，这通电话的门就彻底关上了。',
          },
        ],
        speechTip: 'follow-up 读 /ˈfɒ-ləʊ-ʌp/；poaching 读 /ˈpəʊ-tʃɪŋ/。',
      },
    ],
    completion: {
      en: 'Brief first, numbers scoped, CTO call set with materials in hand — one lunch break, one real option on the table.',
      zh: '先拿委托画像、薪酬框定区间、CTO 通话连同材料一步到位——一顿午休，换回一个真实选项。',
    },
  },
  {
    id: 'b2-office-move',
    level: 'B2',
    category: '职场',
    minutes: 8,
    title: 'Moving Floors Without Breaking the Demo',
    titleZh: '办公室搬迁协调会',
    intro: {
      en: 'The company moves floors in six weeks. Facilities has drafted the plan; you represent product, whose demo lab and test devices make the move hardest.',
      zh: '公司六周内搬楼层。行政已出草案；你代表产品部——演示实验室和测试设备让你们的搬迁最难。',
    },
    roles: {
      system: { name: 'Facilities Lead', nameZh: '行政负责人' },
      user: { name: 'Product Director', nameZh: '产品总监' },
    },
    tips: [
      '先问清硬约束（网络割接时间）再谈安排',
      '用清单代替形容词提诉求',
      '每个风险配一个责任人和日期',
    ],
    keyPhrases: [
      { en: 'What\'s the hard deadline we cannot move?', zh: '我们绝对不能动的硬期限是什么？' },
      { en: 'Product needs two uninterrupted days for the lab.', zh: '产品部需要两个不间断工作日搬实验室。' },
      { en: 'Who owns that risk, and by when?', zh: '这个风险谁负责，何时关闭？' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for making time. The move is planned for the last weekend of next month — two days, whole company. Where does product stand?',
          zh: '感谢抽时间。搬迁定在下个月最后一个周末——两天，全公司一起。产品部什么情况？',
        },
        choices: [
          {
            en: 'Before I answer — what are the hard constraints? Network cutover windows and lift bookings will decide whether our lab plan even fits.',
            zh: '回答之前先确认——硬约束是什么？网络割接时间窗和货梯预订，直接决定我们实验室的方案成不成立。',
            quality: 'best',
            feedback: '先锁定不可移动的硬约束再谈方案，避免整场会围绕一个不成立的假设。',
          },
          {
            en: 'Product has a lot of equipment, that\'s our main issue.',
            zh: '产品部设备多，这是主要问题。',
            quality: 'ok',
            feedback: '说了困难没问约束，方案可能建在错的工期假设上。',
          },
          {
            en: 'We\'ll manage somehow.',
            zh: '我们总能想办法。',
            quality: 'weak',
            feedback: '听着配合，实则把所有风险都留到搬前一周爆发。',
          },
        ],
        speechTip: 'cutover 读 /ˈkʌt-əʊ-və/；constraints 读 /kən-ˈstreɪnts/。',
      },
      {
        system: {
          en: 'Cutover is Saturday 6 a.m. to Sunday noon. Lifts are booked for both days. Now tell me about the lab.',
          zh: '割接是周六早六点到周日中午。货梯两天都已预订。现在说说你们实验室。',
        },
        choices: [
          {
            en: 'The lab has 40 test devices and a demo rig wired to our stage environment. We need two uninterrupted days and the same IP range, or demos break for a week.',
            zh: '实验室有 40 台测试设备和一台接入预演环境的演示机。我们需要两个不间断工作日和同一 IP 段，否则演示会断一周。',
            quality: 'best',
            feedback: '数量+特殊依赖+后果，行政立刻知道这不是普通工位搬迁。',
          },
          {
            en: 'We have many devices and some servers.',
            zh: '我们有很多设备和一些服务器。',
            quality: 'ok',
            feedback: '"很多"无法排期，给出数字和依赖才有方案。',
          },
          {
            en: 'It should be fine, we\'re flexible.',
            zh: '应该没事，我们很灵活。',
            quality: 'weak',
            feedback: '实验室恰恰是全公司最不灵活的部分，这句会让行政把你们排进普通批次。',
          },
        ],
        speechTip: 'demo rig 读 /ˈde-məʊ-rɪg/；IP range 读 /ˌaɪ-ˈpiː-reɪndʒ/。',
      },
      {
        system: {
          en: 'Same IP range means the network team extends the VLAN before cutover. Two uninterrupted days — which ones?',
          zh: '同一 IP 段意味着网络组要在割接前扩展 VLAN。两个不间断工作日——选哪两天？',
        },
        choices: [
          {
            en: 'Thursday and Friday before the move weekend, so we\'re the first ones over and can verify demos before anyone else arrives.',
            zh: '搬迁周末前的周四、周五，让我们第一批过去，赶在其他人到场前把演示全部验证完。',
            quality: 'best',
            feedback: '自荐打头阵+验证目标，把最复杂的部门变成排期的样板。',
          },
          {
            en: 'Any two days before the weekend.',
            zh: '周末前随便哪两天。',
            quality: 'ok',
            feedback: '"随便"给了行政排期自由，却可能排在网络还没就绪的日子。',
          },
          {
            en: 'During the weekend with everyone.',
            zh: '跟大家一起在周末搬。',
            quality: 'weak',
            feedback: '实验室混进大部队，割接冲突和货梯排队会让两天变成四天。',
          },
        ],
        speechTip: 'VLAN 读 /v-læn/；verify 读 /ˈve-rɪ-faɪ/。',
      },
      {
        system: {
          en: 'First batch it is. Devices themselves — packed by whom?',
          zh: '就定第一批。设备本身——谁来打包？',
        },
        choices: [
          {
            en: 'We\'ll do our own packing with the movers handling crates — our people know which cable belongs to which rig. Labels follow your template.',
            zh: '设备我们自己打包、搬运公司只管箱笼——哪根线接哪台机只有我们的人清楚。标签按你们的模板来。',
            quality: 'best',
            feedback: '分工按专长切：专业线缆自己管，重活给搬家公司，标签仍守行政标准。',
          },
          {
            en: 'The movers can pack everything.',
            zh: '让搬运公司打包所有东西。',
            quality: 'ok',
            feedback: '通用打包最容易出的就是"哪根线是哪台"事故，实验室要自己上。',
          },
          {
            en: 'We\'ll figure it out on the day.',
            zh: '当天再看着办。',
            quality: 'weak',
            feedback: '40 台设备当天现场发挥，掉一根线就够演示瘫一周。',
          },
        ],
        speechTip: 'crate 读 /kreɪt/；template 读 /ˈtem-pleɪt/。',
      },
      {
        system: {
          en: 'One risk I see — the VLAN extension needs approval from the vendor. If it slips past Friday, your plan collapses.',
          zh: '我看到一个风险——VLAN 扩展需要厂商审批。如果拖过周五，你们的方案就塌了。',
        },
        choices: [
          {
            en: 'Then let\'s set a checkpoint: vendor confirmation by next Wednesday, and if it\'s red, I escalate to the CTO the same day with a plan B of keeping the lab running on the old floor for a week.',
            zh: '那就设检查点：下周三前拿到厂商确认；如果红了，我当天升级给 CTO，预案是实验室在旧楼层多跑一周。',
            quality: 'best',
            feedback: '风险+检查点+升级路径+预案 B，行政拿到的是完整的风险闭环。',
          },
          {
            en: 'I hope the vendor confirms in time.',
            zh: '希望厂商及时确认。',
            quality: 'ok',
            feedback: '"希望"不是管理，检查点和预案才是。',
          },
          {
            en: 'That won\'t happen, they\'re reliable.',
            zh: '不会发生的，他们很靠谱。',
            quality: 'weak',
            feedback: '六周的搬迁计划不能建立在供应商"应该靠谱"上。',
          },
        ],
        speechTip: 'escalate 读 /ˈes-kə-leɪt/；checkpoint 读 /ˈtʃek-pɔɪnt/。',
      },
      {
        system: {
          en: 'Agreed on all points. I\'ll circulate the updated plan this afternoon — anything else product needs from us?',
          zh: '全部同意。更新版计划今天下午发出——产品部还有什么需要我们做的？',
        },
        choices: [
          {
            en: 'One thing: a printed floor plan with sockets and network ports for our new lab corner, so we can pre-plan the rig layout.',
            zh: '一件事：给我们新实验角带插座和网络口的打印版平面图，演示台的布置好提前画。',
            quality: 'best',
            feedback: '收尾再要一份具体交付物，散会后不用反复来回问。',
          },
          {
            en: 'Nothing else for now, thank you.',
            zh: '暂时没有了，谢谢。',
            quality: 'ok',
            feedback: '干净收尾，平面图这类小事回来邮件问也行。',
          },
          {
            en: 'Everything is fine, I guess.',
            zh: '都挺好的吧，我猜。',
            quality: 'weak',
            feedback: '猜测式收尾，等你发现缺插座图时，布置已经排到搬前两天。',
          },
        ],
        speechTip: 'circulate 读 /ˈsɜː-kju-leɪt/；sockets 读 /ˈsɒ-kɪts/。',
      },
    ],
    completion: {
      en: 'Constraints first, two days claimed, packing split by expertise, vendor risk checkpointed — product moves first and demos never blink.',
      zh: '先问约束、两天先占、打包按专长分工、厂商风险设卡——产品部第一批搬迁，演示全程零中断。',
    },
  },
  {
    id: 'b2-intern-review',
    level: 'B2',
    category: '职场',
    minutes: 7,
    title: 'The Conversion Conversation',
    titleZh: '实习生转正面谈',
    intro: {
      en: 'Your intern\'s six-month term ends Friday. She\'s strong technically but avoids speaking up in reviews. Today you deliver the verdict and the offer path.',
      zh: '你的实习生六个月任期周五到期。她技术扎实但评审会上不敢发言。今天你要给出结论和转正路径。',
    },
    roles: {
      system: { name: 'Intern', nameZh: '实习生' },
      user: { name: 'Engineering Manager', nameZh: '工程经理' },
    },
    tips: [
      '事实先行，评价置后',
      '改进点配一个可练习的场景',
      '转正条件写成可勾选清单',
    ],
    keyPhrases: [
      { en: 'Your code quality is genuinely strong.', zh: '你的代码质量是真扎实。' },
      { en: 'The gap is visibility, not ability.', zh: '差距在可见度，不在能力。' },
      { en: 'Here\'s what the offer depends on.', zh: '转正取决于这几条。' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for sitting down. How do you feel the six months have gone?',
          zh: '谢谢你来坐下来聊。你觉得这六个月过得怎么样？',
        },
        choices: [
          {
            en: 'Busy and mostly good — I shipped the export service, though I feel I\'ve been quieter in meetings than I should be. I\'d like your read on both.',
            zh: '忙碌且大体顺利——我上线了导出服务，但觉得自己在会上太沉默了。这两点都想听你的看法。',
            quality: 'best',
            feedback: '自评先亮成果再主动点出短板，让反馈对话从对齐而非辩护开始。',
          },
          {
            en: 'I think it went well. I finished my tasks.',
            zh: '我觉得挺顺利，任务都完成了。',
            quality: 'ok',
            feedback: '完成任务只是及格线，自我评估里少了对自己短板的觉察。',
          },
          {
            en: 'I don\'t know... you tell me.',
            zh: '我不知道……你说吧。',
            quality: 'weak',
            feedback: '把评价全推给对方，看起来既不自信也没参与感。',
          },
        ],
        speechTip: 'shipped 读 /ʃɪpt/；read 在这里作名词"看法"，读 /riːd/。',
      },
      {
        system: {
          en: 'Then let\'s start with what\'s real: your export service has had zero regressions since launch, and two teams reused your schema design.',
          zh: '那就先说事实：你的导出服务上线以来零回归，两个团队复用了你的表结构设计。',
        },
        choices: [
          {
            en: 'Thank you — that means a lot, especially the schema reuse. That one came from a review suggestion I almost didn\'t make.',
            zh: '谢谢——尤其表结构被复用这点，对我意义重大。那本来是我在评审里差点没说出口的建议。',
            quality: 'best',
            feedback: '接受称赞并关联到自己差点放弃的行为，正好引出可见度议题。',
          },
          {
            en: 'Thank you very much.',
            zh: '非常感谢。',
            quality: 'ok',
            feedback: '礼貌，但错过把话题引到自己成长点上的机会。',
          },
          {
            en: 'It was just normal work.',
            zh: '只是正常工作而已。',
            quality: 'weak',
            feedback: '过度自谦会把对方准备好的肯定挡回去，后面的谈话就只剩批评了。',
          },
        ],
        speechTip: 'regressions 读 /rɪ-ˈgre-ʃənz/；schema 读 /ˈskiː-mə/。',
      },
      {
        system: {
          en: 'The gap I see is elsewhere: in design reviews you rarely push back, even when your instinct is right. Why do you hold back?',
          zh: '我看到的差距在别处：设计评审里你很少提出异议，哪怕直觉是对的。为什么不多说？',
        },
        choices: [
          {
            en: 'Honestly, I assume the seniors have context I don\'t. But the config-change bug last month was caught exactly because I finally spoke up — so I know it works.',
            zh: '说实话，我默认资深同事掌握我不掌握的背景。但上个月那个配置变更 bug，恰恰因为我终于开口才被拦下——所以我知道开口有用。',
            quality: 'best',
            feedback: '说出真实顾虑+用亲身战例证明开口有效，自我认知完整且可迁移。',
          },
          {
            en: 'I feel nervous speaking in front of seniors.',
            zh: '在资深同事面前发言我会紧张。',
            quality: 'ok',
            feedback: '诚实但停在情绪层面，没触及"内容是否有价值"这个实质。',
          },
          {
            en: 'I have no opinion on those designs.',
            zh: '那些设计我没意见。',
            quality: 'weak',
            feedback: '没意见和不敢说是两回事，这句会让对方在心里直接下调评级。',
          },
        ],
        speechTip: 'push back 读 /pʊʃ-bæk/；config 读 /kən-ˈfɪg/。',
      },
      {
        system: {
          en: 'Your instincts are the asset we want to keep. The offer path: convert to junior engineer, conditional on one thing — you lead two design reviews before your start date.',
          zh: '你的判断力正是我们想留下的。转正路径：转初级工程师，条件只有一个——入职前主持两次设计评审。',
        },
        choices: [
          {
            en: 'Two reviews as the leader, not a presenter — I\'ll take them. Can I pick the topics, ideally ones I flagged in the backlog?',
            zh: '是主持而不只是汇报——我接。选题我能挑吗，最好是我之前在待办里标记过的？',
            quality: 'best',
            feedback: '确认条件边界+争取选题自主权，把挑战变成可控的成长计划。',
          },
          {
            en: 'That sounds scary, but OK.',
            zh: '听着可怕，但行吧。',
            quality: 'ok',
            feedback: '接受了，"可怕"的注脚却说明还没想清楚怎么准备。',
          },
          {
            en: 'Can I just keep presenting slides?',
            zh: '我能不能只做幻灯片汇报？',
            quality: 'weak',
            feedback: '想绕开主持职责，等于把转正的核心条件退回去。',
          },
        ],
        speechTip: 'convert 读 /kən-ˈvɜːt/；backlog 读 /ˈbæk-lɒg/。',
      },
      {
        system: {
          en: 'Pick whatever you\'ll defend passionately. Support-wise, I\'ll do a dry run with you the day before each review.',
          zh: '选你有强烈观点的就行。支持方面，每次评审前一天我陪你做一次预演。',
        },
        choices: [
          {
            en: 'A dry run helps. I\'d also like written feedback after each one, so I can track the gap between my plan and my delivery.',
            zh: '预演有帮助。每次之后我还想要书面反馈，这样能看到计划与实际表达之间的差距。',
            quality: 'best',
            feedback: '主动追加书面反馈机制，把两次评审变成可测量的成长闭环。',
          },
          {
            en: 'OK, a dry run is good.',
            zh: '好，预演不错。',
            quality: 'ok',
            feedback: '接受了支持措施，没主动要后续反馈，成长全靠对方安排。',
          },
          {
            en: 'You\'ll be there anyway, right?',
            zh: '反正你都会在场，对吧？',
            quality: 'weak',
            feedback: '把依赖当成计划，评审一旦没人在场就原形毕露。',
          },
        ],
        speechTip: 'dry run 读 /draɪ-rʌn/；delivery 读 /dɪ-ˈlɪ-və-ri/。',
      },
      {
        system: {
          en: 'Deal. I\'ll send the offer letter with the review condition written in — see you Friday.',
          zh: '成交。Offer 里会写明评审条件——周五见。',
        },
        choices: [
          {
            en: 'Thank you. Two reviews on the calendar before Friday — challenge accepted. See you at the dry run!',
            zh: '谢谢。周五前两次评审排上日程——接受挑战。预演见！',
            quality: 'best',
            feedback: '复述条件+时间点，谈完立刻进入执行状态，这场面谈堪称模板。',
          },
          {
            en: 'Sounds good, thank you.',
            zh: '好的，谢谢。',
            quality: 'ok',
            feedback: '顺利收尾，缺一句对条件的复述确认。',
          },
          {
            en: 'Friday... is the last day, right?',
            zh: '周五……是最后一天，对吧？',
            quality: 'weak',
            feedback: '条件都谈完了还在确认日期，说明整场谈话的心思没在成长上。',
          },
        ],
        speechTip: 'offer letter 读 /ˈɒ-fə-ˈle-tə/；challenge accepted 读 /ˈtʃæ-ləndʒ-ək-ˈseptɪd/。',
      },
    ],
    completion: {
      en: 'Praise grounded in facts, gap named without blame, offer tied to two reviews — the quiet engineer just found her voice, on paper.',
      zh: '称赞落在事实、差距点得不带指责、offer 挂上两次评审——那个安静的工程师，在纸面上找到了自己的声音。',
    },
  },
  {
    id: 'b2-tradeshow-client',
    level: 'B2',
    category: '职场',
    minutes: 7,
    title: 'Fifteen Minutes That Matter',
    titleZh: '展会接待重点客户',
    intro: {
      en: 'Day two of a retail expo. A buyer who controls shelf space for a mid-size chain stops at your booth — the account you\'ve chased for a year.',
      zh: '零售展第二天。一位掌控中型连锁货架资源的采购负责人在你展位停下——这是你追了一年的客户。',
    },
    roles: {
      system: { name: 'Buyer', nameZh: '采购负责人' },
      user: { name: 'Sales Lead', nameZh: '销售负责人' },
    },
    tips: [
      '先问对方的采购压力，再讲你的方案',
      '数据先行：铺货率、复购率、周转天数',
      '展会收尾落在一个具体后续动作',
    ],
    keyPhrases: [
      { en: 'What\'s driving your category review this quarter?', zh: '这个季度驱动你们品类评审的是什么？' },
      { en: 'Our repeat-purchase rate is 38% after 90 days.', zh: '我们的 90 天复购率是 38%。' },
      { en: 'Can I hold two SKUs for a pilot in two of your stores?', zh: '能否在贵方两家门店为两个 SKU 留一个试点位？' },
    ],
    turns: [
      {
        system: {
          en: 'Your booth caught my eye — the packaging stands out. Who am I talking to?',
          zh: '你们的展位吸引了我——包装很出挑。你是？',
        },
        choices: [
          {
            en: 'I\'m the sales lead here. Before I pitch, help me understand — what\'s driving your category review this quarter, traffic or margin?',
            zh: '我是这里的销售负责人。推介之前先请教——这个季度驱动你们品类评审的是客流量还是毛利？',
            quality: 'best',
            feedback: '不急着讲自己，先问对方的采购压力，整场对话跟着他的议题走。',
          },
          {
            en: 'I\'m the sales lead. We sell organic snacks.',
            zh: '我是销售负责人。我们做有机零食。',
            quality: 'ok',
            feedback: '自我介绍没错，但没有一句跟对方的采购议题挂钩。',
          },
          {
            en: 'We are the best snacks here!',
            zh: '我们是这里最好的零食！',
            quality: 'weak',
            feedback: '展会上的"最好"每天都有人喊十遍，买家只会继续走。',
          },
        ],
        speechTip: 'category review 读 /ˈkæ-tə-gə-ri-rɪ-ˈvjuː/；margin 读 /ˈmɑː-dʒɪn/。',
      },
      {
        system: {
          en: 'Both, honestly, but margin first — our snack category is squeezed. What makes your line different?',
          zh: '都有，但毛利优先——我们的零食品类被压得很紧。你们的产品线凭什么不同？',
        },
        choices: [
          {
            en: 'Two things: our COGS supports a 45% margin at your shelf price, and 90-day repeat purchase runs at 38% — the product earns the space back.',
            zh: '两点：我们的成本结构在你们的货架价下能撑 45% 毛利，90 天复购率 38%——产品自己会把位置赚回来。',
            quality: 'best',
            feedback: '毛利+复购两个数字直击品类评审的两条主线。',
          },
          {
            en: 'Our ingredients are all organic and clean label.',
            zh: '我们的原料全有机、配料表干净。',
            quality: 'ok',
            feedback: '卖点是真实的，但和对方的毛利压力没有连线。',
          },
          {
            en: 'Different? Everything is different.',
            zh: '不同？哪里都不同。',
            quality: 'weak',
            feedback: '泛泛的差异化等于没有差异化，买家的问题等于白问。',
          },
        ],
        speechTip: 'COGS 读 /kɒgz/；shelf price 连读 /ʃelf-praɪs/。',
      },
      {
        system: {
          en: 'Repeat purchase of 38% — audited, or your own tracking?',
          zh: '38% 的复购率——经过审计，还是你们自己的统计？',
        },
        choices: [
          {
            en: 'Our own panel data, methodology available — and I\'ll happily walk you through it, because a number you can\'t interrogate is just marketing.',
            zh: '我们自己的面板数据，方法论可提供——随时给你讲透，因为经不起追问的数字只是营销。',
            quality: 'best',
            feedback: '主动交出方法论，数据的可信度比数字本身更打动采购。',
          },
          {
            en: 'It\'s from our own tracking, more or less accurate.',
            zh: '是我们自己统计的，差不多准确。',
            quality: 'ok',
            feedback: '"差不多"三个字直接给数据打了折。',
          },
          {
            en: 'It is real, I promise.',
            zh: '是真的，我保证。',
            quality: 'weak',
            feedback: '口头保证在采购眼里等于零，他们要的是口径和方法。',
          },
        ],
        speechTip: 'panel data 读 /ˈpæ-nl-ˈdeɪ-tə/；interrogate 读 /ɪn-ˈte-rə-ɡeɪt/。',
      },
      {
        system: {
          en: 'Fair. Shelf space is my constraint — I have two open facings for Q3. What\'s your ask?',
          zh: '公平。货架是我的约束——三季度有两个空位。你的请求是什么？',
        },
        choices: [
          {
            en: 'Two SKUs, two stores, one region — a 90-day pilot with weekly sell-through data shared to your dashboard. If it clears 30% of target, we talk expansion.',
            zh: '两个 SKU、两家店、一个区域——90 天试点，周度动销数据直接推送到你们的看板。达标 30% 我们谈扩量。',
            quality: 'best',
            feedback: '小切口+数据共享+明确达标线，试点的每一步都在对方的风险模型里。',
          },
          {
            en: 'We\'d like shelf space in as many stores as possible.',
            zh: '我们希望尽可能多的门店铺货。',
            quality: 'ok',
            feedback: '一步要全渠道，采购只能礼貌拒绝——铺货请求要有阶梯。',
          },
          {
            en: 'Whatever you can give us.',
            zh: '你能给多少算多少。',
            quality: 'weak',
            feedback: '没有具体请求的谈判，主动权全在对方手里。',
          },
        ],
        speechTip: 'facings 读 /ˈfeɪ-sɪŋz/；sell-through 读 /ˈsel-θruː/。',
      },
      {
        system: {
          en: 'A pilot with shared dashboards — that\'s a reasonable first step. Timeline?',
          zh: '带共享看板的试点——合理的第一步。时间表呢？',
        },
        choices: [
          {
            en: 'Samples to you next week, plan sign-off within two, pilot on shelf the first week of Q3. I\'ll hold the calendar lightly so it moves at your pace.',
            zh: '样品下周到你手上，两周内签方案，Q3 第一周上架。日程我留有余量，按你们的节奏推进。',
            quality: 'best',
            feedback: '三段式时间表+明确"跟着你的节奏"，既专业又不施压。',
          },
          {
            en: 'As soon as possible, I hope.',
            zh: '希望越快越好。',
            quality: 'ok',
            feedback: '"越快越好"没有里程碑，采购无法放进他的计划表。',
          },
          {
            en: 'When you have time.',
            zh: '等你有时间再说。',
            quality: 'weak',
            feedback: '把时间完全让渡出去，这个 pilot 三个月内都不会发生。',
          },
        ],
        speechTip: 'sign-off 读 /ˈsaɪn-ɒf/；pilot 读 /ˈpaɪ-lət/。',
      },
      {
        system: {
          en: 'Send the pilot plan and the panel methodology — I\'ll review before month-end. Enjoy the rest of the expo.',
          zh: '把试点方案和面板方法论发来——月底前我会看完。展会愉快。',
        },
        choices: [
          {
            en: 'Will do, and I\'ll name the two stores I\'d suggest in the same deck. Thank you for the time — see you at month-end review.',
            zh: '好的，同一份方案里我会附上建议的两家门店。感谢您的时间——月底评审见。',
            quality: 'best',
            feedback: '承诺里自带下一步与截止点，展会 15 分钟换来一条明确的跟进线。',
          },
          {
            en: 'Sure, I\'ll email everything tomorrow.',
            zh: '好，明天把材料都发您。',
            quality: 'ok',
            feedback: '及时跟进的承诺有了，缺一个双方对齐的时间锚点。',
          },
          {
            en: 'OK, nice meeting you.',
            zh: '好，很高兴认识你。',
            quality: 'weak',
            feedback: '没有承诺的告别，展会上 90% 的名片都是这么消失的。',
          },
        ],
        speechTip: 'deck 在这里指方案文档，读 /dek/；month-end 连读 /mʌnθ-end/。',
      },
    ],
    completion: {
      en: 'Their pressure first, your numbers audited, a scoped pilot on the table — one year of chasing compressed into fifteen clean minutes.',
      zh: '先问对方压力、数据经得起追问、试点框定清晰——一年的追逐压缩成干净的十五分钟。',
    },
  },
];
