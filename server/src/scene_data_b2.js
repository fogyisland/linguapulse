/**
 * Scene-based English learning content — CEFR B2 (work & study).
 * Five scenes with register control (formal vs semi-formal), hedging and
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
];
