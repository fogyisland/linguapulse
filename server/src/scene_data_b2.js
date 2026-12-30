/**
 * Scene-based English learning content — CEFR B2 (work & study).
 * Ten scenes with register control (formal vs semi-formal), hedging and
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
];
