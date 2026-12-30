/**
 * Scene-based English learning content — CEFR C1 (high-stakes negotiation).
 * Twenty scenes: salary negotiation, complaint escalation, specialist
 * consultation, academic Q&A, landlord dispute, investor Q&A, team
 * mediation, customs inspection, media crisis interview, non-compete
 * consult, board budget defense, second opinion, police statement,
 * journal rebuttal, layoff conversation, M&A diligence, breach
 * disclosure, supply crisis, executive retention and arbitration prep.
 * Long turns, register
 * control, hedging and diplomatic pushback.
 */

export const C1_SCENES = [
  {
    id: 'c1-salary-negotiation',
    level: 'C1',
    category: '职场',
    title: 'Salary Negotiation',
    titleZh: '薪资谈判',
    minutes: 8,
    intro: {
      en: 'Offer on the table: senior analyst, but the base figure feels low for the market. You have market data printed and ready.',
      zh: 'offer 已给出：高级分析师，但底薪低于市场行情。你已备好打印好的市场数据。',
    },
    roles: {
      system: { name: 'HR Director', nameZh: '人力资源总监' },
      user: { name: 'Candidate', nameZh: '候选人' },
    },
    tips: [
      '谈判公式：先肯定（I am genuinely excited…）→ 用数据开口（market benchmarks show…）→ 提出具体数 → 留弹性空间。',
      '不说 I want more money；说 I was hoping we could align the base closer to the market band.',
    ],
    keyPhrases: [
      { en: 'I am genuinely excited about the role.', zh: '我由衷看好这个岗位。' },
      { en: 'Market benchmarks for this band range from 68 to 78.', zh: '这个职级的市场区间在 6.8 万到 7.8 万之间。' },
      { en: 'Is there flexibility on the base?', zh: '底薪上还有弹性空间吗？' },
    ],
    turns: [
      {
        system: {
          en: 'We are delighted to offer you the senior analyst role — base salary of 64,000, plus the standard benefits package.',
          zh: '我们很高兴向您提供高级分析师职位——底薪 6.4 万，外加标准福利。',
        },
        choices: [
          { en: 'Thank you — I am genuinely excited about this role. I would like to discuss the base, if I may.', zh: '谢谢——我由衷看好这个岗位。想冒昧讨论一下底薪。', quality: 'best', feedback: '先亮态度再入正题（if I may），谈判开局标准姿势。' },
          { en: 'Thanks a lot. But 64 is too low, I want 75.', zh: '多谢。但 6.4 万太低，我要 7.5 万。', quality: 'ok', feedback: '直接但生硬；先表达 excited 再用数据谈。' },
          { en: 'You give small money I am sad.', zh: '你给小钱我伤心（情绪化）。', quality: 'weak', feedback: '谈判靠数据不靠情绪：I would like to discuss the base.' },
        ],
        speechTip: 'genuinely 读 /DEN-yu-in-li/；if I may 收尾轻缓表客气。',
      },
      {
        system: {
          en: 'Of course — negotiations are expected at this level. What did you have in mind?',
          zh: '当然——这个级别的谈判在预期之内。你的想法是？',
        },
        choices: [
          { en: 'Market benchmarks for this band range from 68 to 78; given my certification and track record, I was hoping for 74.', zh: '该职级市场区间 6.8 万–7.8 万；鉴于我的认证与业绩，期望 7.4 万。', quality: 'best', feedback: '区间数据 + 两个筹码 + 具体数（74 而非顶格 78，留让步空间），教科书谈判。' },
          { en: 'Market is 68 to 78 so please give me more.', zh: '市场 6.8 到 7.8 所以请多给。', quality: 'ok', feedback: '有数据了；报出具体目标数而非"more"。' },
          { en: 'I want 80 because I am best analyst city.', zh: '我要 8 万因为我是全市最佳分析师（吹嘘）。', quality: 'weak', feedback: '超出区间太多且无证据；先给 market band。' },
        ],
        speechTip: 'benchmarks 重音在 BENCH；track record 连读 /TRÆ-kre-kərd/。',
      },
      {
        system: {
          en: 'I hear you. 74 stretches beyond what I can sign off on my own — the band ceiling for this grade is 72 without director sign-off.',
          zh: '我听到了。7.4 万超出我个人可签批的额度——这个职级无总监签批的上限是 7.2 万。',
        },
        choices: [
          { en: 'Understood — would 72 with a six-month performance review and a formal raise path work?', zh: '明白——那 7.2 万加六个月绩效评审和正式调薪通道，可以吗？', quality: 'best', feedback: '接受约束 + 换取评审与调薪承诺，让步有交换，高手过招。' },
          { en: 'OK, 72 is fine for me.', zh: '好吧，7.2 万也行。', quality: 'ok', feedback: '接受可以，但错失了交换 review 的机会。' },
          { en: 'No, 74 or I walk away today.', zh: '不行，7.4 万否则今天走人（威胁）。', quality: 'weak', feedback: '最后通牒在首轮谈判是高危动作；找可交换项。' },
        ],
        speechTip: 'sign off 连读 /sain-DOF/；ceiling 读 /SI-liŋ/。',
      },
      {
        system: {
          en: 'That structure I can defend internally. If the review lands well, we would adjust to market band mid-point — realistically 75 to 76 within a year.',
          zh: '这个结构我在内部说得通。若评审通过，可调至区间中位——一年内实际到 7.5 万–7.6 万。',
        },
        choices: [
          { en: 'That works — could we put the review criteria in the offer letter so expectations are explicit?', zh: '可以——评审标准能否写进 offer，让预期白纸黑字？', quality: 'best', feedback: '把口头承诺落纸（explicit），防事后扯皮，职场老练度拉满。' },
          { en: 'Good. I trust you, no paper needed.', zh: '好，我信你，不用写。', quality: 'ok', feedback: '善意可以，但书面确认是保护自己。' },
          { en: 'You promise me 76 I want it now today.', zh: '你答应 7.6 我现在就要（不现实）。', quality: 'weak', feedback: '涨薪以评审为前提，谈成书面标准才是正解。' },
        ],
        speechTip: 'explicit 重音在 ex-PLIC-it；offer letter 连读 /OF-fə-le-tər/。',
      },
      {
        system: {
          en: 'Agreed — I will add a review clause with the criteria we discussed. One more thing: we would like you to start on the 3rd; any conflicts?',
          zh: '同意——我会把评审条款按我们讨论的写进去。另外：希望你 3 号入职，有冲突吗？',
        },
        choices: [
          { en: 'The 3rd works, though I would need two days for handover at my current job — starting on the 5th would be smoother.', zh: '3 号可行，但我现职需要两天交接，5 号入职更稳妥。', quality: 'best', feedback: '接受 + 给理由的小调整请求，既合作又负责。' },
          { en: '3rd is OK no problem.', zh: '3 号没问题。', quality: 'ok', feedback: '爽快；有交接需求要提前说，避免仓促。' },
          { en: 'I start whenever you say boss.', zh: '你说哪天就哪天老板（无主见）。', quality: 'weak', feedback: '有实际需求（交接）要礼貌提出，对方通常接受。' },
        ],
        speechTip: 'handover 重音在 HAND-o-ver；smoother 收 /smuː-ðər/。',
      },
      {
        system: {
          en: 'The 5th is perfectly fine. So: 72 base, review clause, start on the 5th — shall I send the revised offer today?',
          zh: '5 号完全没问题。那么：底薪 7.2 万、评审条款、5 号入职——今天就把修订 offer 发给你？',
        },
        choices: [
          { en: 'Please do. Thank you for being so constructive — I look forward to signing.', zh: '好的。感谢你的建设性态度——期待签约。', quality: 'best', feedback: 'constructive 点出对方配合，收尾专业又有温度。' },
          { en: 'Yes, send it. Thanks a lot.', zh: '好，发吧。多谢。', quality: 'ok', feedback: '自然；constructive 一词更显成熟。' },
          { en: 'Send fast I sign immediately no read.', zh: '快发我马上签不看（草率）。', quality: 'weak', feedback: 'offer 要审阅后再签：I will review it carefully.' },
        ],
        speechTip: 'constructive 读 /kən-STRUK-tiv/；signing 读 /SAI-niŋ/。',
      },
    ],
    completion: {
      en: 'Excitement shown, data deployed, constraint traded for a review clause — you just negotiated like a pro.',
      zh: '态度到位、数据开路、约束换条款——一场教科书式的薪资谈判。',
    },
  },
  {
    id: 'c1-complaint-escalation',
    level: 'C1',
    category: '服务',
    title: 'Escalating a Customer Complaint',
    titleZh: '投诉升级处理',
    minutes: 8,
    intro: {
      en: 'A wrong sofa was delivered twice. The first-line agent could not help. You are now speaking with the duty manager.',
      zh: '沙发送错两次，一线客服解决不了。你现在与值班经理通话。',
    },
    roles: {
      system: { name: 'Duty Manager', nameZh: '值班经理' },
      user: { name: 'Customer', nameZh: '客户' },
    },
    tips: [
      '升级投诉五连：事实（two failed deliveries）→ 影响（a week without furniture）→ 已尝试（I have been passed around）→ 诉求（specific remedy）→ 期限。',
      '愤怒可以有，但句句带证据：I have the order confirmations here.',
    ],
    keyPhrases: [
      { en: 'I have been passed between three agents already.', zh: '我已经被三个客服来回踢了。' },
      { en: 'I would like a firm resolution date, in writing.', zh: '我要一个明确的解决日期，书面确认。' },
      { en: 'If this cannot be resolved today, I will escalate further.', zh: '如果今天解决不了，我会进一步升级。' },
    ],
    turns: [
      {
        system: {
          en: 'Good evening, this is the duty manager speaking. I understand there has been an issue with your sofa delivery?',
          zh: '晚上好，我是值班经理。听说您的沙发配送出了问题？',
        },
        choices: [
          { en: 'Yes — two failed deliveries, the wrong model both times, and I have the order confirmations to show for it.', zh: '是的——两次送错型号，订单确认邮件都在。', quality: 'best', feedback: '事实 + 次数 + 证据在手，投诉立住的铁三角。' },
          { en: 'Yes, sofa is wrong two time, I am very angry.', zh: '对，沙发错两次，我很生气。', quality: 'ok', feedback: '情绪真实；补上证据表述（confirmations）更有力。' },
          { en: 'You company bad, sofa bad, everything bad.', zh: '你们公司差沙发差全都差（宣泄）。', quality: 'weak', feedback: '宣泄无助于解决；列事实与证据。' },
        ],
        speechTip: 'confirmations 读 /kon-fə-MEI-shənz/；failed delivery 语调下压表不满。',
      },
      {
        system: {
          en: 'That is unacceptable on our side. Before I fix it, walk me through what happened with the first two attempts.',
          zh: '这确实不可接受。处理之前，请把前两次的情况讲一下。',
        },
        choices: [
          { en: 'First attempt: wrong colour, returned same day. Second: right colour, torn box, refused at the door. A week without furniture since.', zh: '第一次颜色错当天退回；第二次颜色对但箱子破损，拒收。至今没家具一周了。', quality: 'best', feedback: '两次经过 + 时间损失（a week without furniture），影响量化到位。' },
          { en: 'First wrong colour, second broken box. Long time no sofa.', zh: '第一次错色第二次破箱。很久没沙发。', quality: 'ok', feedback: '关键点齐；加 a week without furniture 更有分量。' },
          { en: 'Driver always mistake driver bad people.', zh: '司机总是错司机坏人（人身指责）。', quality: 'weak', feedback: '指责个人无益；陈述事件与影响。' },
        ],
        speechTip: 'torn 读 /tɔːrn/；refused at the door 语速放缓强调。',
      },
      {
        system: {
          en: 'I see the picture clearly, and frankly you have been patient. What outcome would you consider fair?',
          zh: '情况清楚了，说实话您已经很耐心了。您认为怎样的结果算合理？',
        },
        choices: [
          { en: 'The correct sofa delivered this weekend, delivery fee refunded, and a written confirmation of all three by tomorrow noon.', zh: '正确沙发本周末送达、运费退还、三项都以书面在明午前确认。', quality: 'best', feedback: '诉求具体（三件）+ 书面 + 期限，升级谈判的标准答案。' },
          { en: 'I want correct sofa fast and maybe money back.', zh: '我要对的沙发快点也许退钱。', quality: 'ok', feedback: '方向对；明确 refund 什么 + 书面确认。' },
          { en: 'I want you fire the driver and give all free.', zh: '我要你开除司机全部免费（过度诉求）。', quality: 'weak', feedback: '诉求要合理可行，聚焦自身损失补偿。' },
        ],
        speechTip: 'refunded 读 /ri-FUN-did/；by tomorrow noon 语调干净利落。',
      },
      {
        system: {
          en: 'I can authorise the weekend delivery and the refund. Written confirmation usually takes 48 hours — is that acceptable?',
          zh: '周末配送与退款我可以批。书面确认通常要 48 小时——可以接受吗？',
        },
        choices: [
          { en: '48 hours defeats the purpose — if the sofa arrives Saturday, I need confirmation before it ships, or there is nothing binding.', zh: '48 小时失去意义——沙发周六到，确认必须先于发货，否则没有任何约束力。', quality: 'best', feedback: '点出逻辑漏洞（binding 约束力），协商条件不松口。' },
          { en: '48 hours is slow but OK.', zh: '48 小时慢但可以。', quality: 'ok', feedback: '妥协过早；坚持书面确认先于发货。' },
          { en: 'You do paper fast or I go to TV station.', zh: '纸快点弄否则我找电视台（威胁过度）。', quality: 'weak', feedback: '讲逻辑不讲威胁：confirmation must precede delivery.' },
        ],
        speechTip: 'defeats the purpose 连读 /di-FITS-ðə-PUR-pəs/；binding 读 /BAIN-diŋ/。',
      },
      {
        system: {
          en: 'Fair point. I will have the confirmation email sent tonight with the delivery window and refund reference inside.',
          zh: '有道理。今晚就把确认邮件发出，含配送时间窗和退款参考号。',
        },
        choices: [
          { en: 'Appreciated. And if Saturday slips, what is the fallback — full refund with collection of the wrong units?', zh: '谢谢。若周六违约怎么办——全额退款并取回错发沙发？', quality: 'best', feedback: '提前锁定 fallback（兜底方案），把主动权握在手里。' },
          { en: 'OK. I wait Saturday now.', zh: '好，我等周六。', quality: 'ok', feedback: '可以；再问一句 fallback 更保险。' },
          { en: 'If late I come your office shout.', zh: '迟到我去你办公室喊（无理）。', quality: 'weak', feedback: '谈兜底方案，不要人身威胁。' },
        ],
        speechTip: 'fallback 读 /FOLL-bæk/；units 读 /JU-nits/。',
      },
      {
        system: {
          en: 'The fallback is a full refund, we collect the wrong units at our cost, and a 20 percent goodwill voucher.',
          zh: '兜底方案：全额退款、我们自费取回错发沙发、另赠 8 折礼券。',
        },
        choices: [
          { en: 'That is a fair package. Please include it in tonight s email so everything is documented.', zh: '这个方案合理。请写进今晚邮件，全部留档。', quality: 'best', feedback: '接受 + 一切落纸（documented），完美闭环。' },
          { en: 'Good deal, I agree.', zh: '好，成交。', quality: 'ok', feedback: '成交了；补充 so it is documented 更完整。' },
          { en: 'Voucher small I want money more.', zh: '礼券小我要更多钱（贪心）。', quality: 'weak', feedback: '合理方案该收就收，见好就收是谈判素养。' },
        ],
        speechTip: 'documented 读 /DO-kyə-men-tid/；goodwill 读 /gu-DWIL/。',
      },
    ],
    completion: {
      en: 'Facts laid out, remedy defined in writing, fallback locked — escalation handled with surgical calm.',
      zh: '事实陈述、书面诉求、兜底锁定——一场冷静精准的投诉升级。',
    },
  },
  {
    id: 'c1-specialist-consultation',
    level: 'C1',
    category: '医疗',
    title: 'Specialist Consultation',
    titleZh: '专科问诊',
    minutes: 7,
    intro: {
      en: 'Referred by your GP for persistent migraines, you sit across a consultant reviewing your file.',
      zh: '因持续性偏头痛由全科转诊，你坐在专科医生对面，医生正在翻你的档案。',
    },
    roles: {
      system: { name: 'Consultant', nameZh: '专科医生' },
      user: { name: 'Patient', nameZh: '患者' },
    },
    tips: [
      '描述症状用梯度词：occasional（偶尔）→ frequent（频繁）→ persistent（持续）→ debilitating（丧失能力的）。',
      '听不懂医学术语直接问：Could you put that in plain terms?（能说通俗点吗）',
    ],
    keyPhrases: [
      { en: 'The episodes have become more frequent over the past month.', zh: '过去一个月发作越来越频繁。' },
      { en: 'Could you put that in plain terms?', zh: '能说得通俗一点吗？' },
      { en: 'What are my options, realistically speaking?', zh: '说实话，我有哪些选择？' },
    ],
    turns: [
      {
        system: {
          en: 'Your GP notes recurring migraines, four episodes a week now. Walk me through a typical episode.',
          zh: '全科病历记录复发性偏头痛，现在每周四次。描述一下典型的一次发作。',
        },
        choices: [
          { en: 'It starts behind the right eye, builds over an hour, and light makes it unbearable — I have to lie in the dark.', zh: '从右眼后方开始，一小时内加重，见光难忍——只能躺进暗房。', quality: 'best', feedback: '位置 + 进程 + 触发 + 行为影响，症状学描述满分。' },
          { en: 'Pain in head right side, light is bad.', zh: '头右边疼，光不好。', quality: 'ok', feedback: '要点在；builds over an hour 这样的进程描述要补。' },
          { en: 'Migraine very strong pain all head always.', zh: '偏头痛很痛全头总是（模糊）。', quality: 'weak', feedback: '按 位置/进程/诱因/影响 四要素描述。' },
        ],
        speechTip: 'unbearable 重音在 un-BEAR-a-ble；episode 读 /E-pi-soud/。',
      },
      {
        system: {
          en: 'Photophobia with unilateral onset — textbook presentation. Any nausea, and do the episodes cluster around anything?',
          zh: '畏光加单侧起病——典型表现。有恶心吗？发作和什么诱因聚集相关？',
        },
        choices: [
          { en: 'Mild nausea, yes. They cluster after poor sleep and long screen sessions — deadlines are a trigger, I suspect.', zh: '轻度恶心。多在睡眠差和长时间用屏后——我怀疑 deadline 是诱因。', quality: 'best', feedback: '确认 + 自主怀疑（I suspect），患者参与度高。' },
          { en: 'Nausea little. Happen after I no sleep well.', zh: '恶心一点。在没睡好后发生。', quality: 'ok', feedback: '达意；cluster around triggers 是关键表述。' },
          { en: 'You doctor tell me why I have this sick.', zh: '医生你告诉我为什么得病（推责）。', quality: 'weak', feedback: '主动提供诱因线索，帮助医生定位。' },
        ],
        speechTip: 'photophobia 读 /fou-tə-FOU-bi-ə/；cluster 读 /KLA-stər/。',
      },
      {
        system: {
          en: 'Consistent with migraine without aura. Before we discuss treatment, I want to rule out the rare nasties — I am ordering an MRI.',
          zh: '符合无先兆偏头痛。谈治疗之前排除罕见严重病因——我开一个 MRI。',
        },
        choices: [
          { en: 'Understood — better to exclude than assume. Is there any preparation I need for the scan?', zh: '理解——宁可排除不可假设。扫描前需要什么准备吗？', quality: 'best', feedback: '认同逻辑（exclude than assume）+ 主动问流程，成熟的医患沟通。' },
          { en: 'OK MRI. What I do before?', zh: '好MRI。之前做什么？', quality: 'ok', feedback: '实用；加 better to exclude than assume 更显素养。' },
          { en: 'MRI is expensive you sure I need?', zh: 'MRI 贵你确定需要吗？（质疑合理但生硬）。', quality: 'weak', feedback: '可以问理由：Could you explain why the MRI is necessary?' },
        ],
        speechTip: 'aura 读 /OR-rə/；exclude 读 /ɪk-SKLUUD/。',
      },
      {
        system: {
          en: 'No preparation, twenty minutes in the scanner. Now, treatment: we start with a preventive — a low-dose beta blocker.',
          zh: '无需准备，扫描 20 分钟。治疗：先用预防性药物——低剂量 β 受体阻滞剂。',
        },
        choices: [
          { en: 'Could you put that in plain terms — what does a beta blocker actually do for migraines?', zh: '能通俗讲讲吗——β 阻滞剂对偏头痛到底起什么作用？', quality: 'best', feedback: '听不懂就要求 plain terms，患者知情权的标准动作。' },
          { en: 'OK I take medicine daily.', zh: '好我每天吃药。', quality: 'ok', feedback: '别急着接受；先弄懂药物原理。' },
          { en: 'Beta blocker sound scary I refuse.', zh: 'β阻滞剂听起来吓人我拒绝（误解）。', quality: 'weak', feedback: '先了解再决定：Could you put that in plain terms?' },
        ],
        speechTip: 'in plain terms 连读 /in-PLEIN-tərmz/；actually 重音在 AK。',
      },
      {
        system: {
          en: 'It steadies blood vessel behaviour in the brain, reducing episode frequency. Side effects: fatigue, cold hands, vivid dreams. Acceptable trade-offs?',
          zh: '它稳定脑部血管活动，减少发作频率。副作用：疲倦、手冷、多梦。可以接受吗？',
        },
        choices: [
          { en: 'If frequency drops meaningfully, yes — but I cycle to work, so cold hands matter. Any alternative with fewer vascular effects?', zh: '若频率明显下降可以——但我骑车上班，手冷影响大。有血管副作用更小的替代药吗？', quality: 'best', feedback: '接受前提 + 结合生活方式提疑（cycle to work）+ 要替代方案，知情决策范本。' },
          { en: 'OK I accept all side effect.', zh: '好我接受所有副作用。', quality: 'ok', feedback: '接受太快；结合自身情况评估 trade-off。' },
          { en: 'Medicine poison I no put in body.', zh: '药是毒我不吃（极端）。', quality: 'weak', feedback: '与医生共同决策，而不是一刀切拒绝。' },
        ],
        speechTip: 'vascular 读 /VÆ-skyə-lər/；trade-offs 连读 /TREID-OFFS/。',
      },
      {
        system: {
          en: 'A fair question — we could try topiramate instead, though it has cognitive fog for some. MRI first, medication second, review in eight weeks.',
          zh: '问得好——可以换托吡酯，但部分人会脑雾。先 MRI，再用药，八周后复诊。',
        },
        choices: [
          { en: 'Eight weeks, MRI first — that sequence makes sense. I will keep a headache diary in the meantime.', zh: '八周、先 MRI——这个顺序合理。期间我会记头痛日记。', quality: 'best', feedback: '复述顺序 + 主动提出 headache diary（头痛日记），复诊数据自备。' },
          { en: 'OK, I come back eight week.', zh: '好，八周后来。', quality: 'ok', feedback: '达意；headache diary 是加分动作。' },
          { en: 'Long time wait I want quick fix now.', zh: '等太久我要立刻解决（不现实）。', quality: 'weak', feedback: '遵循诊疗顺序，配合数据收集。' },
        ],
        speechTip: 'sequence 读 /SI-kwəns/；diary 读 /DAI-ə-ri/。',
      },
    ],
    completion: {
      en: 'Symptoms mapped, imaging justified, treatment queried and diary planned — you advocated for your health like an expert.',
      zh: '症状清晰、影像合理、药物问明、日记备好——为自己健康发声，专业级。',
    },
  },
  {
    id: 'c1-conference-qa',
    level: 'C1',
    category: '学术',
    title: 'Conference Q&A',
    titleZh: '学术会议问答',
    minutes: 7,
    intro: {
      en: 'You have just presented your model at an international conference. The chair opens the floor and a pointed question comes immediately.',
      zh: '你刚在国际会议上汇报完模型。主持人开放提问，第一个问题就很尖锐。',
    },
    roles: {
      system: { name: 'Session Chair', nameZh: ' session 主持人' },
      user: { name: 'Presenter', nameZh: '汇报人' },
    },
    tips: [
      '接尖锐提问公式：认可（That is a fair challenge）→ 界限（within the scope of…）→ 证据或承认局限 → 邀会后深聊。',
      '被指出硬伤时坦承：That is a limitation I should have flagged.',
    ],
    keyPhrases: [
      { en: 'That is a fair challenge.', zh: '这个质疑很在点子上。' },
      { en: 'Within the scope of this study, however…', zh: '不过在本研究范围内……' },
      { en: 'That is a limitation I should have flagged.', zh: '这是本应指出的局限。' },
    ],
    turns: [
      {
        system: {
          en: 'Thank you, Li Wei. The floor is open. Professor Okafor, I believe you had the first question?',
          zh: '谢谢李伟。开放提问。奥卡福教授，第一个问题是您的？',
        },
        choices: [
          { en: 'Thank you for the opportunity — I am happy to take questions.', zh: '感谢给我机会——很乐意接受提问。', quality: 'best', feedback: '致谢主持 + 开放姿态，Q&A 开场礼仪。' },
          { en: 'OK question come I answer.', zh: '好提问来我答。', quality: 'ok', feedback: '生硬；加 Thank you for the opportunity 更得体。' },
          { en: 'I wait long time why question slow.', zh: '我等很久为何提问慢（抱怨）。', quality: 'weak', feedback: 'Q&A 开场保持感谢与开放。' },
        ],
        speechTip: 'The floor is open 语调沉稳；opportunity 重音在 o-por-TU-ni-ty。',
      },
      {
        system: {
          en: 'Your model shows a 14 percent lift, but your ablation table omits the attention head pruning — without it, the lift could be an artefact. Respond?',
          zh: '你的模型提升 14%，但消融表漏了注意力头剪枝——没有它，提升可能是伪像。请回应？',
        },
        choices: [
          { en: 'That is a fair challenge. Within our setup, pruning was fixed across runs — but I concede the table alone does not show that.', zh: '质疑很合理。我们的设定中剪枝在各轮固定——但我承认仅凭表格确实看不出来。', quality: 'best', feedback: '认可 + 界定设定 + 承认呈现缺陷，有理有节的标准回应。' },
          { en: 'No, pruning is fine, my result is correct.', zh: '不，剪枝没问题结果正确（防御）。', quality: 'ok', feedback: '硬顶不是回应；先认可再说明设定。' },
          { en: 'You read table wrong, look again please.', zh: '你看错表了请再看（对抗）。', quality: 'weak', feedback: '先假设对方读到了问题：That is a fair challenge.' },
        ],
        speechTip: 'ablation 读 /ə-BLEI-shən/；artefact 读 /AR-ti-fækt/。',
      },
      {
        system: {
          en: 'Conceded, but the concern stands until shown. What evidence can you offer that the lift is not an artefact?',
          zh: '认可你的态度，但疑虑仍在。你有什么证据表明提升不是伪像？',
        },
        choices: [
          { en: 'Three seeds with confidence intervals — the lift persists at 13.2 to 14.6. I should have put that on the slide rather than in the appendix.', zh: '三个随机种子加置信区间——提升稳定在 13.2%–14.6%。我本该放在正文而不是附录。', quality: 'best', feedback: '证据具体（seeds + CI 区间）+ 自我检讨呈现方式，学术功力尽显。' },
          { en: 'I run three times and result is same.', zh: '我跑了三次结果一样。', quality: 'ok', feedback: '有复现意识；报出区间数字更有力。' },
          { en: 'Trust me the number is real.', zh: '相信我数字是真的（无效论证）。', quality: 'weak', feedback: 'Q&A 靠证据不靠口头保证。' },
        ],
        speechTip: 'confidence interval 连读 /KON-fi-dən-sin-tə-vəl/；appendix 重音在 ə-PEN-diks。',
      },
      {
        system: {
          en: 'Better. Now the broader question: does this lift transfer beyond news-domain text, or is it domain-bound?',
          zh: '好多了。更宏观的问题：这个提升能否迁移到新闻领域之外的文本，还是绑定于该领域？',
        },
        choices: [
          { en: 'Honest answer: we only tested news text — early results on legal corpora are promising but preliminary.', zh: '诚实回答：我们只测了新闻文本——法律语料的早期结果有希望但属初步。', quality: 'best', feedback: '明示边界 + promising but preliminary 的分寸感，审慎且自信。' },
          { en: 'Yes it transfer to all domain I think.', zh: '能迁移所有领域我想（过度声称）。', quality: 'ok', feedback: '未验证的泛化声称危险；说 promising but preliminary。' },
          { en: 'Domain is domain, no transfer no study.', zh: '领域就是领域不迁移不研究（混乱）。', quality: 'weak', feedback: '诚实划定适用范围：we only tested news text.' },
        ],
        speechTip: 'corpora 复数读 /KOR-pə-rə/；preliminary 重音在 pre-LIM-i-na-ry。',
      },
      {
        system: {
          en: 'Last one from the back: any ethical considerations regarding the synthetic data your pipeline generates?',
          zh: '后排最后一个问题：关于流水线生成的合成数据，有哪些伦理考量？',
        },
        choices: [
          { en: 'Two: provenance logging is built in, and we bias-audit outputs quarterly — the audit protocol is in the supplementary material.', zh: '两点：内置来源日志，并每季度做偏置审计——审计协议在补充材料里。', quality: 'best', feedback: '两条具体措施 + 指向材料出处，伦理问题回答得滴水不漏。' },
          { en: 'Data is synthetic so no ethics problem.', zh: '数据是合成的所以没伦理问题（天真）。', quality: 'ok', feedback: '合成数据同样需要 provenance 与 bias 审计。' },
          { en: 'Ethics is other team job not mine.', zh: '伦理是别的组的活不是我（推诿）。', quality: 'weak', feedback: '汇报人对整个 pipeline 的伦理问题负责。' },
        ],
        speechTip: 'provenance 读 /PRO-və-nəns/；quarterly 重音在 QUAR。',
      },
      {
        system: {
          en: 'Strong answers all round. That brings us to the end — please join me in thanking Li Wei.',
          zh: '回答都很扎实。环节到此——请大家再次感谢李伟。',
        },
        choices: [
          { en: 'Thank you all — I will be by the poster board for the next hour if anyone wants to dig deeper.', zh: '谢谢大家——接下来一小时我在海报板旁，欢迎深入交流。', quality: 'best', feedback: '致谢 + 发出深度交流邀请（dig deeper），收尾热情专业。' },
          { en: 'Thanks everyone, good session.', zh: '谢谢大家，很好的环节。', quality: 'ok', feedback: '自然；加 poster board 邀请更主动。' },
          { en: 'OK finish I go coffee now.', zh: '好结束我去咖啡（跑题）。', quality: 'weak', feedback: '收尾致谢并开放交流，别急着走。' },
        ],
        speechTip: 'dig deeper 连读 /di-GDI-pər/；poster board 重音在前。',
      },
    ],
    completion: {
      en: 'Challenge acknowledged, evidence tabled, limits declared — a Q&A performance to remember.',
      zh: '质疑接稳、证据亮出、边界坦承——一场令人印象深刻的 Q&A。',
    },
  },
  {
    id: 'c1-landlord-dispute',
    level: 'C1',
    category: '生活',
    title: 'Negotiating with a Landlord',
    titleZh: '房东租金纠纷谈判',
    minutes: 7,
    intro: {
      en: 'The landlord wants a 12 percent rent increase citing "market conditions", but the boiler has been broken for a month. You have photos, texts, and the tenancy agreement.',
      zh: '房东以“市场行情”为由要涨租 12%，但锅炉坏了一个月。你手握照片、短信和租约。',
    },
    roles: {
      system: { name: 'Landlord', nameZh: '房东' },
      user: { name: 'Tenant', nameZh: '租客' },
    },
    tips: [
      '法律筹码客观陈述：Under section 11 of the tenancy act, repairs are the landlord s responsibility.',
      '把涨价与履约绑定：I am happy to discuss rent once the boiler issue is resolved.',
    ],
    keyPhrases: [
      { en: 'Repairs are a statutory obligation under the tenancy.', zh: '维修是租约下的法定义务。' },
      { en: 'I am happy to discuss rent once the boiler is fixed.', zh: '锅炉修好后我很乐意谈租金。' },
      { en: 'I would like that in writing, please.', zh: '请把这个书面确认。' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for coming. Straight to it: the lease renews in six weeks, and the new rate will be 1,450 — up from 1,295.',
          zh: '谢谢你来。开门见山：租约六周后续签，新租金 1450，从 1295 涨上来。',
        },
        choices: [
          { en: 'I have noted the figure. Before we discuss it, there is the matter of the boiler — it has been out for a month.', zh: '数字我记下了。谈它之前，先说锅炉——已经坏了一个月。', quality: 'best', feedback: '不接招先立事实（boiler a month），谈判议题排序高手。' },
          { en: '1450 is too much, I cannot pay.', zh: '1450 太多我付不起。', quality: 'ok', feedback: '表达立场了；先处理维修义务再谈租价更有筹码。' },
          { en: 'You always want money money greedy.', zh: '你总想要钱钱贪婪（人身攻击）。', quality: 'weak', feedback: '对事不对人：先谈法定维修义务。' },
        ],
        speechTip: 'figure 读 /FI-gər/；out for a month 语调平稳有力。',
      },
      {
        system: {
          en: 'The boiler is scheduled for Friday. But market rents in this area have risen sharply — that is why the increase.',
          zh: '锅炉约在周五修。但这一带市场租金涨得厉害——所以才提价。',
        },
        choices: [
          { en: 'Repairs are a statutory obligation under the tenancy, not a favour — it has been a month of cold showers.', zh: '维修是租约下的法定义务，不是恩惠——我已经洗了一个月冷水澡。', quality: 'best', feedback: '法条定性（statutory obligation）+ 事实影响，法律筹码亮明。' },
          { en: 'Friday is too late, boiler law says fast.', zh: '周五太晚锅炉法说要快。', quality: 'ok', feedback: '方向对；statutory obligation 是准确用词。' },
          { en: 'I hate you landlord you fix now.', zh: '恨你房东你马上修（对抗）。', quality: 'weak', feedback: '以义务为据施压，而非情绪对抗。' },
        ],
        speechTip: 'statutory 读 /STÆ-chu-tə-ri/；obligation 重音在 o-bli-GEI-shən。',
      },
      {
        system: {
          en: 'Fine, fine — I will move the plumber to tomorrow morning. Now, about the 1,450…',
          zh: '行行行——我让水暖工明早来。现在说 1450 的事……',
        },
        choices: [
          { en: 'Once the boiler is fixed and documented, I am open to discussing a reasonable increase — 4 percent would be in line with the index.', zh: '锅炉修好并留证后，我乐意谈合理涨幅——按指数 4% 合理。', quality: 'best', feedback: '履约换谈判（once fixed and documented）+ 给出可谈数字（4%），有礼有节。' },
          { en: 'OK fix first then we talk rent.', zh: '好先修再谈租。', quality: 'ok', feedback: '顺序对；报出具体幅度（4%）更有锚点。' },
          { en: 'No increase zero increase forever.', zh: '不涨永远不涨（僵化）。', quality: 'weak', feedback: '全盘拒绝不现实；给合理锚点再谈。' },
        ],
        speechTip: 'documented 读 /DO-kyə-men-tid/；in line with 连读 /in-LAIN-wi-ðə/。',
      },
      {
        system: {
          en: 'Four percent will not cover my costs. I have three other tenants accepting 1,400 on smaller flats, for context.',
          zh: '4% 覆盖不了成本。供参考：其他三个小户型租客接受了 1400。',
        },
        choices: [
          { en: 'Comparable, perhaps — but mine is the largest unit and the only one with off-street parking. 1,347 with parking included reflects that.', zh: '或许可比——但我这套最大且唯一带路边外停车位。1347 含车位才反映价值。', quality: 'best', feedback: '拆解对比逻辑（面积+车位）+ 反锚（1347），谈判结构清晰。' },
          { en: 'Other flat is small, mine is big, so I pay not more.', zh: '别的房小我的大所以我不能多付。', quality: 'ok', feedback: '逻辑对；用数字反锚（1,347 with parking）更有力。' },
          { en: 'Other tenant stupid accept 1400.', zh: '别的租客蠢接受1400（失礼）。', quality: 'weak', feedback: '比案例要讲差异点，不贬低他人。' },
        ],
        speechTip: 'comparable 读 /KOM-pə-rə-bl/；off-street parking 连读 /OF-striːt-PAR-kiŋ/。',
      },
      {
        system: {
          en: 'You drive a hard bargain. 1,380 with parking included, and I will fit that new boiler filter you asked about.',
          zh: '你真能砍。1380 含车位，外加装你要的新锅炉滤芯。',
        },
        choices: [
          { en: '1,370 and I will sign the twelve-month renewal today — I think that speed is worth something to you.', zh: '1370，我今天签 12 个月续约——这份效率对您有价值。', quality: 'best', feedback: '微小让步 + 抛出签约速度换 10 镑，把谈判筹码用尽，教科书级。' },
          { en: 'OK 1380 deal, I sign.', zh: '好1380成交我签。', quality: 'ok', feedback: '成交顺利；再压一格（sign today for 1,370）是老练之举。' },
          { en: 'Give 1300 or I go tribunal.', zh: '给1300否则我上仲裁庭（威胁过早）。', quality: 'weak', feedback: '临近成交时威胁适得其反；用快速签约作交换。' },
        ],
        speechTip: 'bargain 读 /BAR-gən/；worth something to you 语调强调 worth。',
      },
      {
        system: {
          en: 'Done — 1,370, parking in, renewal today. I will draft the addendum; anything else before we sign?',
          zh: '成交——1370 含车位今天续签。我起草补充协议；签字前还有别的吗？',
        },
        choices: [
          { en: 'Two things in the addendum: the boiler service record attached, and the parking space listed by number.', zh: '补充协议两点：附锅炉维保记录、车位按编号列明。', quality: 'best', feedback: '落纸两处细节（维保记录+车位编号），防止口头变卦，闭环严密。' },
          { en: 'No, that is all. Where I sign?', zh: '没了。在哪签？', quality: 'ok', feedback: '可以；把口头承诺写进 addendum 更稳妥。' },
          { en: 'Add fast paper I trust you no read.', zh: '快加纸我信你不看（草率）。', quality: 'weak', feedback: '签字前必须逐条审阅。' },
        ],
        speechTip: 'addendum 读 /ə-DEN-dəm/；service record 连读 /SER-vis-re-kərd/。',
      },
    ],
    completion: {
      en: 'Statutory duty enforced, comparables dismantled, renewal traded for the last tenner — negotiation mastery achieved.',
      zh: '法定义务立住、可比案例拆解、续约速度换最后 10 镑——谈判大师课结业。',
    },
  },
  {
    id: 'c1-investor-qa',
    level: 'C1',
    category: '职场',
    title: 'Investor Q&A After the Pitch',
    titleZh: '融资答辩投资人问答',
    minutes: 8,
    intro: {
      en: 'Demo day: you have four minutes pitched, and now it is open Q&A with the lead partner of the fund.',
      zh: '路演日：四分钟 pitch 讲完，现在进入基金主管合伙人的开放问答。',
    },
    roles: {
      system: { name: 'Partner', nameZh: '投资合伙人' },
      user: { name: 'Founder', nameZh: '创始人' },
    },
    tips: [
      '被质疑先承认再转折："Fair concern — here\'s what the data shows."',
      '数字要能下钻："Churn is 3.2% monthly, down from 6% after onboarding revamp."',
      '收尾要行动："Happy to send the cohort model after this session."',
    ],
    keyPhrases: [
      { en: 'Fair concern — here\'s what the data shows.', zh: '这个担忧合理——数据是这样反映的。' },
      { en: 'Our moat compounds with every workflow we absorb.', zh: '每多吸收一个工作流，我们的壁垒就更厚一层。' },
      { en: 'I\'d love to walk you through the cohort model in detail.', zh: '我很乐意给您详细讲讲同期群模型。' },
    ],
    turns: [
      {
        system: {
          en: 'Nice deck. But 40% quarter-on-quarter growth from a tiny base is noise, not signal. Convince me.',
          zh: 'Deck 不错。但小基数上的环比 40% 增长是噪声不是信号。说服我。',
        },
        choices: [
          {
            en: 'Fair — the absolute number is small. What matters is the shape: growth held above 35% after our first ten design partners, which is where most tools plateau.',
            zh: '公允——绝对值确实小。关键在形态：头十个设计伙伴之后增速仍稳在 35% 以上，而多数工具在那个节点就平台化了。',
            quality: 'best',
            feedback: '承认对方前提+把论点从量级切换到形态+行业参照，三层反驳滴水不漏。',
          },
          {
            en: 'I understand, but we will grow much faster next year, trust me.',
            zh: '我理解，但明年我们会快得多，相信我。',
            quality: 'ok',
            feedback: '空口增长预测在尽调面前一文不值；用留存形态和历史锚点说话。',
          },
          {
            en: 'You\'re wrong — our growth is amazing. Everybody says so.',
            zh: '您错了——我们的增长非常惊人。大家都这么说。',
            quality: 'weak',
            feedback: '顶撞投资人+"大家都说"是最弱证据；被质疑是答辩的常态，不是冒犯。',
          },
        ],
        speechTip: 'plateau 读 /ˈplæ-təʊ/；quarter-on-quarter 连读 /ˈkwɔː-tər-ɒn-ˈkwɔː-tə/。',
      },
      {
        system: {
          en: 'And your churn?',
          zh: '流失率呢？',
        },
        choices: [
          {
            en: '3.2% monthly, down from 6% after we rebuilt onboarding. Logo retention is 96% annually — the two diverge because seats expand inside accounts.',
            zh: '月流失 3.2%，改版 onboarding 后从 6% 降下来的。年度客户留存 96%——两者分化是因为账户内席位在扩张。',
            quality: 'best',
            feedback: '两个口径的数字+分化的机制解释，一句话展示数据素养。',
          },
          {
            en: 'Churn is fine. Low. Very low.',
            zh: '流失率挺好。低。非常低。',
            quality: 'ok',
            feedback: '"非常低"撑不住一个追问；精确数字是创始人的信用货币。',
          },
          {
            en: 'Churn? We don\'t really track that yet.',
            zh: '流失率？我们还没怎么追踪。',
            quality: 'weak',
            feedback: '不追踪留存是对 SaaS 尽调的红牌；没有数据就没有故事。',
          },
        ],
        speechTip: 'churn 读 /tʃɜːn/；retention 读 /rɪ-ˈten-ʃən/。',
      },
      {
        system: {
          en: 'Seat expansion is a nice story. What stops your customer building this in-house?',
          zh: '席位扩张是个好故事。什么能拦住客户自研这套东西？',
        },
        choices: [
          {
            en: 'Nothing stops them — which is why 11 of our 40 accounts migrated from homegrown tools. The switching cost runs the other way once we hold the workflow graph.',
            zh: '拦不住——所以 40 个客户里有 11 个正是从自研迁移过来的。一旦工作流图谱在我们手里，切换成本就朝反方向起作用。',
            quality: 'best',
            feedback: '大方承认自研可行，再用迁移数据和数据引力反转论点，降维打击。',
          },
          {
            en: 'In-house builds usually fail. Everyone knows that.',
            zh: '自研通常都会失败。大家都知道。',
            quality: 'ok',
            feedback: '断言没有数据支撑；你的客户构成本身就是最好的反例库。',
          },
          {
            en: 'Our tech is simply too advanced to copy.',
            zh: '我们的技术太先进，抄不了。',
            quality: 'weak',
            feedback: '技术傲慢是尽调重灾区；护城河讲机制，不讲修仙。',
          },
        ],
        speechTip: 'homegrown 读 /ˈhəʊm-ɡrəʊnd/；workflow graph 连读 /ˈwɜːk-fləʊ-ɡrɑːf/。',
      },
      {
        system: {
          en: 'Competitors with deeper pockets — the usual suspects. Why you?',
          zh: '那 pockets 更深的对手呢——老几位。凭什么是你？',
        },
        choices: [
          {
            en: 'They integrate vertically; we own the horizontal workflow layer where their tools merely coexist. Every workflow we absorb compounds the moat — it\'s data gravity, not features.',
            zh: '他们做纵向集成；我们占的是横向工作流层——他们的工具在那只能共存。每吸收一个工作流壁垒都在复利——这是数据引力，不是功能堆叠。',
            quality: 'best',
            feedback: '结构性定位+复利机制，一句话讲清"为什么是大公司做不了的生意"。',
          },
          {
            en: 'We are faster and cheaper than them.',
            zh: '我们比他们快、比他们便宜。',
            quality: 'ok',
            feedback: '快与便宜是最易被复制的优势；护城河要讲结构性原因。',
          },
          {
            en: 'No real competitors, honestly. The market is empty.',
            zh: '说实话没有真正的竞争对手。市场是空的。',
            quality: 'weak',
            feedback: '宣称"没有竞争"等于宣称"没有市场验证"；合伙人会立刻质疑判断力。',
          },
        ],
        speechTip: 'horizontally 读 /ˌhɒrɪ-ˈzɒn-tə-li/；data gravity 连读 /ˈdeɪ-tə-ˈɡræ-və-ti/。',
      },
      {
        system: {
          en: 'Let\'s talk money. Use of the 5 million?',
          zh: '谈谈钱。500 万怎么花？',
        },
        choices: [
          {
            en: '60% engineering to double the integration surface, 25% enterprise sales with two vertical specialists, 15% compliance for SOC 2 and HIPAA tracks that unlock healthcare.',
            zh: '60% 工程投入让集成面翻倍，25% 企业销售配两名垂直行业专家，15% 合规跑 SOC 2 和 HIPAA 认证打开医疗市场。',
            quality: 'best',
            feedback: '每个比例都对应一个可验证的里程碑，资金分配即战略表达。',
          },
          {
            en: 'Mostly on product and marketing. Standard split.',
            zh: '主要花在产品和市场。标准配比。',
            quality: 'ok',
            feedback: '"标准配比"没有信息量；投资人想看到你的钱怎么变成里程碑。',
          },
          {
            en: 'That depends. We\'ll decide as opportunities appear.',
            zh: '看情况。机会出现时再决定。',
            quality: 'weak',
            feedback: '资金无规划等于战略无骨架；机会主义的用法是尽调红旗。',
          },
        ],
        speechTip: 'compliance 读 /kəm-ˈplaɪ-əns/；HIPAA 读 /ˈhɪ-pə/ 或逐字母。',
      },
      {
        system: {
          en: 'And the milestone that makes you fundable next round?',
          zh: '下一轮让你能融资的里程碑是什么？',
        },
        choices: [
          {
            en: '2 million ARR with net revenue retention above 120% in eighteen months — the cohort math to get there is in the appendix.',
            zh: '18 个月内做到 200 万 ARR 且净收入留存超 120%——达成路径的同期群测算在附录。',
            quality: 'best',
            feedback: '可验证指标+时间边界+测算可查，融资里程碑的标准答案。',
          },
          {
            en: 'ARR will be big. Very big. I promise.',
            zh: 'ARR 会很大。非常大。我保证。',
            quality: 'ok',
            feedback: '形容词不是里程碑；数字+时间+可核查路径三者缺一不可。',
          },
          {
            en: 'Next round? We focus on now, not future rounds.',
            zh: '下一轮？我们专注当下，不想未来。',
            quality: 'weak',
            feedback: '不想下一轮的创始人融不到下一轮；里程碑思维是融资基本功。',
          },
        ],
        speechTip: 'ARR 逐字母读；net revenue retention 读 /net-ˈre-və-njuː-rɪ-ˈten-ʃən/。',
      },
      {
        system: {
          en: 'The appendix answer is the right answer. Send the cohort model — I\'ll bring it to Monday\'s partner meeting.',
          zh: '"在附录里"是正确的答案。把同期群模型发我——周一合伙人会我带上。',
        },
        choices: [
          {
            en: 'You\'ll have it within the hour, live version included — I can walk your team through it any day this week.',
            zh: '一小时内送达，附可交互版本——本周任何一天我都可以给您的团队现场讲一遍。',
            quality: 'best',
            feedback: '响应速度+主动提供演示，把"发材料"升级成"再进一次门"。',
          },
          {
            en: 'Sure, I email you later.',
            zh: '好，我晚点发您邮件。',
            quality: 'ok',
            feedback: '答应到位但没热度；给出时限和演示邀约才算乘胜追击。',
          },
          {
            en: 'Partner meeting? Can I come and present myself? Please?',
            zh: '合伙人会？我能自己去讲吗？求您了？',
            quality: 'weak',
            feedback: '恳求式追问显得失格；让材料说话，机会自然会来。',
          },
        ],
        speechTip: 'appendix 读 /ə-ˈpen-dɪks/；partner meeting 连读 /ˈpɑːt-nə-ˈmiː-tɪŋ/。',
      },
    ],
    completion: {
      en: 'Traction defended with cohorts, moat argued with structure, funds allocated with intent — term sheet territory.',
      zh: '用同期群守增长、用结构讲壁垒、有意图地分配资金——已进入条款书射程。',
    },
  },
  {
    id: 'c1-team-mediation',
    level: 'C1',
    category: '职场',
    title: 'Mediating a Team Conflict',
    titleZh: '团队冲突调解',
    minutes: 8,
    intro: {
      en: 'Two engineers have been clashing over deadlines and credit. As their manager you are mediating a one-on-one with Maya, the more vocal one.',
      zh: '两位工程师因为排期与功劳归属持续冲突。作为经理，你正和嗓门更大的 Maya 一对一调解。',
    },
    roles: {
      system: { name: 'Manager', nameZh: '工程经理' },
      user: { name: 'Maya', nameZh: '成员 Maya' },
    },
    tips: [
      '先处理情绪再处理事情："Before we fix the process, help me understand the frustration."',
      '把指责转成诉求："You want X — let\'s design a mechanism for it."',
      '共识落到机制：谁、何时、以什么标准，缺一不可。',
    ],
    keyPhrases: [
      { en: 'Before we fix the process, help me understand the frustration.', zh: '在改流程之前，先帮我理解你的不满。' },
      { en: 'What I hear is that you need earlier visibility.', zh: '我听到的是你需要更早的知情权。' },
      { en: 'Let\'s turn that into a mechanism we can both hold.', zh: '我们把它变成双方都能遵守的机制。' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for coming. I\'ll be candid: the design-review blow-up on Tuesday can\'t keep happening. Walk me through your view.',
          zh: '谢谢你过来。我直说：周二评审会上的爆发不能再继续了。讲讲你的视角。',
        },
        choices: [
          {
            en: 'Honestly, it\'s not one fight — it\'s three sprints of the same pattern: I flag risks early, nothing moves until Leo\'s sign-off, and then his name is on the fix.',
            zh: '说实话，这不是一次争吵——是三个冲刺里同一个模式：我提前标记风险，但没到 Leo 签字什么都不会动，最后功劳却记在他名下。',
            quality: 'best',
            feedback: '用"模式"而非"事件"陈述冲突，具体可核查又聚焦系统性问题。',
          },
          {
            en: 'Tuesday was Leo\'s fault. He always blocks me. That\'s all.',
            zh: '周二是 Leo 的错。他总是挡我。就这样。',
            quality: 'ok',
            feedback: '情绪真实但全是归罪；"怎么挡、挡了什么"才是调解需要的材料。',
          },
          {
            en: 'Whatever. We\'re professionals. It\'s fine now.',
            zh: '随便吧。我们都是职业人。现在没事了。',
            quality: 'weak',
            feedback: '表面和事佬式回避让冲突转入地下；被请来谈话就该说真话。',
          },
        ],
        speechTip: 'sign-off 读 /ˈsaɪn-ɒf/；sprint 读 /sprɪnt/。',
      },
      {
        system: {
          en: 'Say more about "nothing moves" — where does it actually stall?',
          zh: '展开讲讲"什么都不会动"——具体卡在哪个环节？',
        },
        choices: [
          {
            en: 'Design docs sit unread for days, then Leo rewrites the API in review instead of aligning upfront. I lose the week, then get called "too slow" in standup.',
            zh: '设计文档躺好几天没人看，然后 Leo 不做前置对齐，直接在评审里重写 API。我损失一周，还在站会上被说"太慢"。',
            quality: 'best',
            feedback: '冲突落到可核查的具体环节（文档搁置、评审改 API），调解立刻有抓手。',
          },
          {
            en: 'Reviews are slow. Everyone knows.',
            zh: '评审很慢。大家都知道。',
            quality: 'ok',
            feedback: '模糊的抱怨无法定位流程断点；时间线和动作才能。',
          },
          {
            en: 'He ignores me on purpose. Ask him why he hates me.',
            zh: '他故意无视我。你去问他为什么讨厌我。',
            quality: 'weak',
            feedback: '动机猜测让调解无从下手；描述行为而非读心。',
          },
        ],
        speechTip: 'upfront 读 /ʌp-ˈfrʌnt/；standup 读 /ˈstæn-dʌp/。',
      },
      {
        system: {
          en: 'I can see how that reads as credit-stealing. What would "fixed" look like to you?',
          zh: '我能理解这为什么像在抢功劳。对你来说"解决"长什么样？',
        },
        choices: [
          {
            en: 'Two things: API contracts agreed in a 30-minute session before implementation, and review comments framed as questions first — not unilateral rewrites.',
            zh: '两件事：实现前用 30 分钟会议敲定 API 契约；评审意见先以提问形式给出——而不是单方面重写。',
            quality: 'best',
            feedback: '把不满翻译成两条可执行的机制诉求，谈判从情绪升级为工程。',
          },
          {
            en: 'He should just be nicer in reviews.',
            zh: '他在评审里态度好点就行。',
            quality: 'ok',
            feedback: '"态度好点"无法执行；把语气问题转成格式约定（问题先行）才落地。',
          },
          {
            en: 'Simple: Leo apologizes in front of the team.',
            zh: '简单：Leo 当着全队道歉。',
            quality: 'weak',
            feedback: '索要公开道歉是把调解变成审判；机制修复优于情绪赔偿。',
          },
        ],
        speechTip: 'unilateral 读 /ˌjuː-nɪ-ˈlæ-tə-rəl/；contracts 读 /ˈkɒn-trækts/。',
      },
      {
        system: {
          en: 'Both are actionable. Leo\'s counter is that your docs arrive after he\'s committed sprints.',
          zh: '两条都可执行。Leo 的反驳是你的文档总是赶在他排完冲刺之后才到。',
        },
        choices: [
          {
            en: 'That\'s fair for the last sprint — I shipped the doc late. I\'ll hold a Tuesday checkpoint; if a doc slips, I\'ll flag it in planning, not in review.',
            zh: '上个冲刺确实如此——文档是我发晚了。我会设周二检查点；文档延误时我在规划会上标记，而不是拖到评审里爆发。',
            quality: 'best',
            feedback: '承认自己的可改进点会瞬间降低对方防御，同时给出自我约束机制。',
          },
          {
            en: 'OK, I can admit some delay on my side.',
            zh: '行，我可以承认我这边有些延误。',
            quality: 'ok',
            feedback: '承认有了但没有配套动作；"承认+机制"才是完整闭环。',
          },
          {
            en: 'That\'s his excuse. Don\'t fall for it.',
            zh: '那是他的借口。别被他骗了。',
            quality: 'weak',
            feedback: '否认一切只会加深对抗；经理正在寻找双方共同持有的责任。',
          },
        ],
        speechTip: 'checkpoint 读 /ˈtʃek-pɔɪnt/；committed 读 /kə-ˈmɪ-tɪd/。',
      },
      {
        system: {
          en: 'That\'s the spirit. Proposal: Tuesday contract sessions, question-first reviews, and a shared RFC log so attribution is visible. Can you hold that?',
          zh: '这才是解决问题的姿态。提议：周二契约会、提问式评审、共享 RFC 日志让贡献可见。你能遵守吗？',
        },
        choices: [
          {
            en: 'I can hold all three — and I\'d add one: if we deadlock for 48 hours, it escalates to you with a written summary, not a standup showdown.',
            zh: '三条都能遵守——我再补一条：僵持超过 48 小时就升级给你，附书面摘要，而不是站会对峙。',
            quality: 'best',
            feedback: '接受机制再补一条升级路径，把协议升级成带冗余的工程制度。',
          },
          {
            en: 'Sounds fine to me.',
            zh: '听起来没问题。',
            quality: 'ok',
            feedback: '接受但无加固；补充边界情况的处理方式才见成熟度。',
          },
          {
            en: 'Only if Leo agrees to everything I wrote. Then yes.',
            zh: '除非 Leo 全盘接受我的方案。那才行。',
            quality: 'weak',
            feedback: '全有全无的立场是谈判破裂配方；机制谈判求交集不求投降。',
          },
        ],
        speechTip: 'RFC 逐字母读；deadlock 读 /ˈded-lɒk/。',
      },
      {
        system: {
          en: 'Escalation with a paper trail — agreed. I\'ll bring Leo in tomorrow and set the same bar for him.',
          zh: '带书面记录的升级路径——同意。明天我找 Leo 谈，对他设同样的标准。',
        },
        choices: [
          {
            en: 'Thanks for not making this a "who\'s right" meeting. That\'s why I\'m still hopeful about this team.',
            zh: '谢谢您没把这次谈话变成"谁对谁错"。这也是我对这个团队仍有信心的原因。',
            quality: 'best',
            feedback: '点出经理处理方式的得体并表达信任，调解以关系升级收尾。',
          },
          {
            en: 'OK, I\'m in.',
            zh: '好，我加入。',
            quality: 'ok',
            feedback: '简洁表态；补一句对流程的认可会更暖。',
          },
          {
            en: 'Fine. But I\'m watching him.',
            zh: '行。但我会盯着他。',
            quality: 'weak',
            feedback: '监督式收尾把和解稀释成停火；信任机制交给流程，不靠盯梢。',
          },
        ],
        speechTip: 'paper trail 连读 /ˈpeɪ-pə-treɪl/；hopeful 读 /ˈhəʊp-fəl/。',
      },
    ],
    completion: {
      en: 'Emotions heard, positions reframed into mechanisms, escalation designed — that\'s mediation, not refereeing.',
      zh: '先接情绪、立场重构为机制、升级路径设计好——这是调解，不是当裁判。',
    },
  },
  {
    id: 'c1-customs-audit',
    level: 'C1',
    category: '服务',
    title: 'Secondary Customs Inspection',
    titleZh: '海关二次查验申辩',
    minutes: 7,
    intro: {
      en: 'At the border, customs has pulled you into secondary inspection: the professional camera gear in your bags exceeds the duty-free allowance.',
      zh: '在边境，海关把你带入二次查验：包里的专业摄影器材超出了免税额度。',
    },
    roles: {
      system: { name: 'Customs Officer', nameZh: '海关关员' },
      user: { name: 'Traveler', nameZh: '旅客' },
    },
    tips: [
      '配合但知情："I\'m happy to cooperate — may I ask under which provision?"',
      '主张权利用证据：ATA Carnet 单证册、发票、保修记录。',
      '记录关键信息：关员工号、查验地点、扣留单编号。',
    ],
    keyPhrases: [
      { en: 'I\'m happy to cooperate — could you clarify the concern?', zh: '我很配合——能否说明一下关注点？' },
      { en: 'This equipment is on a temporary importation, documented by an ATA Carnet.', zh: '这些设备是暂准进口，有 ATA 单证册。' },
      { en: 'May I note your badge number for the record?', zh: '请问可以记录您的工号吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Sir, step this way please. Your bags exceed the declared value limit. Anything to declare?',
          zh: '先生，请往这边走。您的行李超过申报价值上限。有需要申报的吗？',
        },
        choices: [
          {
            en: 'I declared the camera body and lenses on my form — they\'re professional equipment travelling on an ATA Carnet.',
            zh: '相机机身和镜头我在申报单上都申报了——它们是持 ATA 单证册暂准进口的专业设备。',
            quality: 'best',
            feedback: '亮出申报记录+专业资质文件，查验从"可疑"转向"例行"。',
          },
          {
            en: 'I have cameras. They are expensive, yes. But normal.',
            zh: '我有相机。是挺贵的。但很正常。',
            quality: 'ok',
            feedback: '承认了但没有出示文件；"normal" 在海关语境里没有效力。',
          },
          {
            en: 'Nothing to declare. Why are you stopping me? Am I suspicious?',
            zh: '没什么可申报的。为什么拦我？我很可疑吗？',
            quality: 'weak',
            feedback: '对抗式开场必然延长查验；配合+出示文件才是最快的通行证。',
          },
        ],
        speechTip: 'Carnet 读 /ˈkɑː-neɪ/；provision 读 /prə-ˈvɪ-zən/。',
      },
      {
        system: {
          en: 'An ATA Carnet — let\'s see it... this covers the body and two lenses, but the tripod head isn\'t listed.',
          zh: 'ATA 单证册——我看一下……覆盖机身和两只镜头，但云台没列在上面。',
        },
        choices: [
          {
            en: 'You\'re right, the head was bought after I issued the carnet — here\'s the purchase receipt, dated last month.',
            zh: '您说得对，云台是办单证册之后买的——这是购买发票，上个月的日期。',
            quality: 'best',
            feedback: '承认疏漏+出示带日期的证据，比争辩"系统错了"高效十倍。',
          },
          {
            en: 'The tripod head... I forgot it. Sorry. It is new.',
            zh: '云台……我忘了写。抱歉。它是新的。',
            quality: 'ok',
            feedback: '坦白正确但缺证据；"新买的"要有发票佐证才能算申报路径。',
          },
          {
            en: 'The list is wrong. I\'m sure I listed it. Your system missed it.',
            zh: '清单错了。我确定我列了。是你们系统漏了。',
            quality: 'weak',
            feedback: '指控官方系统出错而没有凭证，只会把例行查验升级成重点审查。',
          },
        ],
        speechTip: 'tripod head 连读 /ˈtraɪ-pəd-hed/；issued 读 /ˈɪ-ʃuːd/。',
      },
      {
        system: {
          en: 'New equipment over the allowance attracts duty — roughly 8% on 900 euros.',
          zh: '超出免税额的新设备需要缴税——约 900 欧元的 8%。',
        },
        choices: [
          {
            en: 'Understood. Does the 8% apply at resale value or purchase price — and is there a temporary admission option for it?',
            zh: '明白。8% 按二手价值还是购买价计——另外它有暂准进口选项吗？',
            quality: 'best',
            feedback: '先确认计税基准再追问替代路径，两个问题把规则边界摸清。',
          },
          {
            en: '8%... on what price exactly?',
            zh: '8%……按什么价？',
            quality: 'ok',
            feedback: '问对了一半；暂准进口才是省钱的关键出口，别忘了问。',
          },
          {
            en: '900 euros? That camera head costs 200! You\'re overcharging!',
            zh: '900 欧？那云台才 200！你们乱收费！',
            quality: 'weak',
            feedback: '计税基数包含整批器材而非单件；先弄清口径再谈金额。',
          },
        ],
        speechTip: 'duty（关税）读 /ˈdjuː-ti/；admission 读 /əd-ˈmɪ-ʃən/。',
      },
      {
        system: {
          en: 'Purchase price with the receipt; and yes — a temporary admission form lets you post a deposit, refundable on export.',
          zh: '凭发票按购买价计；而且——有暂准进口表格，可以交押金，出境时退还。',
        },
        choices: [
          {
            en: 'The deposit route suits me, since the head returns with me in three weeks. What documents do you need?',
            zh: '押金路径适合我，云台三周后随我出境。需要什么材料？',
            quality: 'best',
            feedback: '选定路径并说明匹配理由（三周后复出口），再要清单——办理流程一气呵成。',
          },
          {
            en: 'OK, deposit. What do I do?',
            zh: '好，押金。我怎么做？',
            quality: 'ok',
            feedback: '方向正确；说明自己符合条件的原因能让流程更顺。',
          },
          {
            en: 'Deposit? Sounds like a scam. I want a lawyer.',
            zh: '押金？听着像骗局。我要找律师。',
            quality: 'weak',
            feedback: '把法定程序当骗局是无知的表现；暂准进口是全球通行制度。',
          },
        ],
        speechTip: 'deposit 读 /dɪ-ˈpɒ-zɪt/；refundable 读 /rɪ-ˈfʌn-də-bəl/。',
      },
      {
        system: {
          en: 'Passport, the receipt, and form C-288 — I\'ll walk you through it. Ten minutes.',
          zh: '护照、发票、C-288 表格——我带你填。十分钟。',
        },
        choices: [
          {
            en: 'Thank you. For my records — may I note your badge number and the reference on the deposit receipt?',
            zh: '谢谢。留档需要——我可以记下您的工号和押金收据编号吗？',
            quality: 'best',
            feedback: '礼貌留档是专业旅行的自我保护，理性且不冒犯。',
          },
          {
            en: 'Badge number? Why do I need it? OK fine.',
            zh: '工号？我要那干嘛？好吧。',
            quality: 'ok',
            feedback: '记录了但不明白意义；出境退押金时这些编号是唯一凭证。',
          },
          {
            en: 'I record everything! You are on camera! Everyone will know!',
            zh: '我全都记下来！你被拍下来了！所有人都会知道！',
            quality: 'weak',
            feedback: '威胁式维权只会升级对抗；理性记录信息才是有效自我保护。',
          },
        ],
        speechTip: 'badge number 连读 /ˈbæ-dʒ-ˈnʌm-bə/；reference 读 /ˈre-fə-rəns/。',
      },
      {
        system: {
          en: 'Badge 214, reference TA-8841. All set — the deposit refunds automatically at exit.',
          zh: '工号 214，编号 TA-8841。办好了——押金在出境时自动退还。',
        },
        choices: [
          {
            en: 'Badge 214, TA-8841 — noted. Thanks for making the options clear, officer.',
            zh: '工号 214、TA-8841——记下了。谢谢您把选项讲清楚，关员先生。',
            quality: 'best',
            feedback: '复述双编号+致谢，这次查验以专业与体面双双收尾。',
          },
          {
            en: 'OK. Thank you. Bye.',
            zh: '好。谢谢。再见。',
            quality: 'ok',
            feedback: '合格收尾；复述编号避免出境时对不上号。',
          },
          {
            en: 'Finally. Twenty minutes of my life gone. I will write a complaint.',
            zh: '总算完了。浪费我 20 分钟生命。我要投诉。',
            quality: 'weak',
            feedback: '依法查验是关员的职责；投诉权当然有，但在这场面里既失礼又无据。',
          },
        ],
        speechTip: 'TA-8841 逐字母+数字读；exit 读 /ˈek-zɪt/。',
      },
    ],
    completion: {
      en: 'Declared, evidenced, temp-imported, deposit logged — you crossed the line between traveler and professional.',
      zh: '申报、举证、暂准进口、押金留档——你已经从旅客进化成了专业人士。',
    },
  },
  {
    id: 'c1-media-interview',
    level: 'C1',
    category: '媒体',
    title: 'Crisis Interview with a Tech Journalist',
    titleZh: '科技媒体危机采访',
    minutes: 8,
    intro: {
      en: 'Your platform had a nine-hour outage affecting payment processing. A tech journalist is interviewing you — and she has internal emails suggesting you knew about the flaw earlier.',
      zh: '你的平台发生了影响支付处理的九小时宕机。科技记者正在采访你——而且她手上有内部邮件，显示你们早知道这个隐患。',
    },
    roles: {
      system: { name: 'Journalist', nameZh: '记者' },
      user: { name: 'Spokesperson', nameZh: '公关负责人' },
    },
    tips: [
      '承认事实范围，拒绝事实猜测："What I can confirm is X; what I can\'t is Y."',
      '绝不甩锅供应商或团队——那会变成第二则新闻。',
      '每个回答带回补救动作："Here\'s what changes tomorrow."',
    ],
    keyPhrases: [
      { en: 'Here\'s what I can confirm, and what I can\'t yet.', zh: '这是我能确认的，以及还不能确认的。' },
      { en: 'The responsibility sits with us — full stop.', zh: '责任在我们——就这么简单。' },
      { en: 'What changes tomorrow is X, with a public post-mortem by Friday.', zh: '明天起改变的是 X，周五前发布公开复盘。' },
    ],
    turns: [
      {
        system: {
          en: 'Nine hours offline, two million transactions stuck. Was this a failure of infrastructure or of judgment?',
          zh: '九小时宕机，两百万笔交易卡住。这是基础设施的失败，还是判断的失败？',
        },
        choices: [
          {
            en: 'Both questions matter, so let\'s separate them: the trigger was a routine certificate rotation; the nine-hour tail was our judgment call on rollback sequencing.',
            zh: '两个问题都很重要，所以分开回答：触发点是例行证书轮换；九小时的长尾是我们对回滚顺序的判断失误。',
            quality: 'best',
            feedback: '把二选一的问题拆解成两层事实，控制叙事框架，坦诚而专业。',
          },
          {
            en: 'It was a technical problem. Very complex. Hard to explain.',
            zh: '这是技术问题。非常复杂。很难解释。',
            quality: 'ok',
            feedback: '"很难解释"在采访里等于"我不想解释"；分层叙述并不难。',
          },
          {
            en: 'Neither — the media is exaggerating as usual.',
            zh: '都不是——媒体照例在夸大。',
            quality: 'weak',
            feedback: '指责记者是最快的头版升级；两百万笔卡住的交易不是夸大。',
          },
        ],
        speechTip: 'rollback 读 /ˈrəʊl-bæk/；rotation 读 /rəʊ-ˈteɪ-ʃən/。',
      },
      {
        system: {
          en: 'Internal emails suggest engineering flagged the certificate risk six months ago. Did leadership ignore it?',
          zh: '内部邮件显示工程团队六个月前就标记了证书风险。管理层是否无视了它？',
        },
        choices: [
          {
            en: 'What I can confirm: the risk was logged in March with a quarterly review tag. What I can\'t yet confirm is why remediation didn\'t reach the top of the queue — the post-mortem will answer that on the record.',
            zh: '我能确认的是：该风险 3 月已记录并标记了季度评审。还不能确认的是为何修复没有排到队首——周五的公开复盘会正式回答这个问题。',
            quality: 'best',
            feedback: '承认可证实的事实+拒绝跳跃结论+给出有据可查的答案时点，危机应答的教科书。',
          },
          {
            en: 'I cannot talk about internal emails at this time.',
            zh: '此时我无法谈论内部邮件。',
            quality: 'ok',
            feedback: '合规但零信息；至少确认邮件所述事实是否存在，避免"回避"印象。',
          },
          {
            en: 'Those emails are stolen and off the record. Delete that question.',
            zh: '那些邮件是被窃取的，不能引用。删掉这个问题。',
            quality: 'weak',
            feedback: '"删问题"本身会成为头条；对既成事实恼怒只会加深嫌疑。',
          },
        ],
        speechTip: 'remediation 读 /ˌre-mɪ-di-ˈeɪ-ʃən/；post-mortem 读 /ˌpəʊst-ˈmɔː-təm/。',
      },
      {
        system: {
          en: 'So no one is accountable until Friday?',
          zh: '所以在周五之前没有人需要负责？',
        },
        choices: [
          {
            en: 'Accountability starts now — the responsibility sits with us, full stop. Friday is when we publish the mechanics, not the blame.',
            zh: '问责现在就开始——责任在我们，就这么简单。周五公布的是机制，不是替罪羊。',
            quality: 'best',
            feedback: '把"问责"与"归因"分开，态度鲜明又不泄露未完成的调查。',
          },
          {
            en: 'We take responsibility. The report comes Friday.',
            zh: '我们承担责任。报告周五出。',
            quality: 'ok',
            feedback: '立场正确但单薄；"full stop" 式的斩钉截铁能拦住追问。',
          },
          {
            en: 'Our vendor bears most of the responsibility here.',
            zh: '我们的供应商承担大部分责任。',
            quality: 'weak',
            feedback: '甩锅供应商等于制造第二则新闻；服务链也是你的责任链。',
          },
        ],
        speechTip: 'accountability 读 /ə-ˌkaʊn-tə-ˈbɪ-lə-ti/；full stop 连读 /fʊl-stɒp/。',
      },
      {
        system: {
          en: 'Merchants lost sales during peak hours. Any compensation?',
          zh: '商户在高峰时段损失了销售额。有补偿吗？',
        },
        choices: [
          {
            en: 'From today, affected merchants get automatic fee credits — no claim forms — plus a goodwill payout tiered by downtime logged in their dashboards.',
            zh: '从今天起，受影响商户自动获得手续费抵扣——无需申请表——外加按后台停机时长分级的慰问金。',
            quality: 'best',
            feedback: '补偿机制具体到"免申请+分级"，可执行可传播，安抚力拉满。',
          },
          {
            en: 'We will compensate affected users somehow.',
            zh: '我们会以某种方式补偿受影响的用户。',
            quality: 'ok',
            feedback: '"某种方式"没有新闻价值也没有安抚力；机制具体才是诚意。',
          },
          {
            en: 'Contracts clearly exclude indirect losses. Our terms protect us.',
            zh: '合同明确排除间接损失。条款保护我们。',
            quality: 'weak',
            feedback: '用合同条款挡受害用户是公关自杀；法律赢了，市场输了。',
          },
        ],
        speechTip: 'goodwill payout 连读 /ˌɡʊd-wɪl-ˈpeɪ-aʊt/；tiered 读 /tɪəd/。',
      },
      {
        system: {
          en: 'Convince me the same outage can\'t recur next quarter.',
          zh: '说服我同样的宕机不会在下季度重演。',
        },
        choices: [
          {
            en: 'Three changes shipped this week: dual-certificate rotation, a monthly automated rollback drill, and a customer-visible status page with incident timelines.',
            zh: '本周已上线三项改变：双证书轮换、每月自动回滚演练、带事故时间线的客户可见状态页。',
            quality: 'best',
            feedback: '三项具体措施各对应复发的一个环节，"已上线"比"计划"可信十倍。',
          },
          {
            en: 'We improved many things. It will be safe.',
            zh: '我们改进了很多东西。会很安全的。',
            quality: 'ok',
            feedback: '模糊改进清单没有说服力；数一数二数三，每条带机制名。',
          },
          {
            en: 'It can\'t recur. Nine hours was a one-in-a-million event.',
            zh: '不会复发。九小时是百万分之一的事件。',
            quality: 'weak',
            feedback: '向记者保证"绝不再犯"是最危险的承诺；概率语言救不了你。',
          },
        ],
        speechTip: 'dual 读 /ˈdjuː-əl/；drill 读 /drɪl/。',
      },
      {
        system: {
          en: 'Last one: what do you say to the merchant who lost their biggest sales day?',
          zh: '最后一个问题：你对那位失去全年最大销售日的商户说什么？',
        },
        choices: [
          {
            en: 'That we cost them trust, not just revenue — credits fix the invoice, but the Friday post-mortem and my direct line are how we start earning it back.',
            zh: '我们让他们失去的不只是收入，还有信任——抵扣修的是账单，周五的公开复盘和我的直线电话才是赢回信任的开始。',
            quality: 'best',
            feedback: '承认情感损失+区分金钱与信任的修复路径，人性与机制并存，采访完美收官。',
          },
          {
            en: 'We apologize to all affected merchants.',
            zh: '我们向所有受影响的商户道歉。',
            quality: 'ok',
            feedback: '道歉合格但模板化；具体到"信任如何修复"才有记忆点。',
          },
          {
            en: 'They should read our status page next time before panicking.',
            zh: '下次慌张之前先看我们的状态页。',
            quality: 'weak',
            feedback: '责怪受害者是危机公关的头号禁忌；这句话明天就会变成标题。',
          },
        ],
        speechTip: 'earning it back 连读 /ˈɜː-nɪŋ-ɪt-bæk/；direct line 连读 /də-ˈrekt-laɪn/。',
      },
    ],
    completion: {
      en: 'Facts fenced, blame owned, remedy concrete, recurrence answered — a hard interview, survived with credibility.',
      zh: '事实设界、责任认领、补救具体、复发有答——最难采访，以信誉生还。',
    },
  },
  {
    id: 'c1-legal-consult',
    level: 'C1',
    category: '法律',
    title: 'Solicitor Consult on a Non-Compete',
    titleZh: '律师咨询竞业限制条款',
    minutes: 8,
    intro: {
      en: 'You are leaving your current employer for a competitor. Before resigning, you bring your employment contract to a solicitor — clause 14 is a non-compete.',
      zh: '你打算从现雇主跳槽到竞争对手。辞职之前，你带着劳动合同去见律师——第 14 条是竞业限制。',
    },
    roles: {
      system: { name: 'Solicitor', nameZh: '律师' },
      user: { name: 'Client', nameZh: '委托人' },
    },
    tips: [
      '咨询目标先行："My goal is X — is clause 14 enforceable against it?"',
      '合理性三要素：限制的范围、地域、期限。',
      '留下书面意见："Could I get your view in writing for the file?"',
    ],
    keyPhrases: [
      { en: 'Is clause 14 enforceable against my move?', zh: '第 14 条对我的跳槽有执行力吗？' },
      { en: 'The restraint must be reasonable in scope, geography and duration.', zh: '限制条款须在范围、地域与期限上都合理。' },
      { en: 'I\'d like your preliminary view in writing.', zh: '我想要你的初步意见以书面形式给我。' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning. Before we start — what outcome are you hoping for?',
          zh: '早上好。开始之前——你希望达成什么结果？',
        },
        choices: [
          {
            en: 'I\'m joining a competitor in eight weeks. My goal is a clean start without breaching clause 14 — or negotiating it down first.',
            zh: '我八周后加入一家竞争对手。目标是干净利落地开始，不违反第 14 条——或者先把条款谈窄。',
            quality: 'best',
            feedback: '目标+时间线+两条路径，律师立刻能定咨询策略。',
          },
          {
            en: 'I want to know if I can ignore clause 14 and resign now.',
            zh: '我想知道能不能无视第 14 条，现在就辞职。',
            quality: 'ok',
            feedback: '"无视条款"的目标会把咨询引向风险评估；合法合规的路径设计更专业。',
          },
          {
            en: 'My employer is evil. Help me fight them in court.',
            zh: '我老板是恶魔。帮我上法庭打他们。',
            quality: 'weak',
            feedback: '情绪目标不是法律目标；律师需要的是可执行的诉求。',
          },
        ],
        speechTip: 'non-compete 读 /ˌnɒn-kəm-ˈpiːt/；breaching 读 /ˈbriː-tʃɪŋ/。',
      },
      {
        system: {
          en: 'Sensible framing. Let\'s read clause 14... twelve months, nationwide, "any business in financial software". Broad. What was your role?',
          zh: '目标设定很清醒。我们看第 14 条……12 个月、全国范围、"任何金融软件业务"。很宽。你的职位是什么？',
        },
        choices: [
          {
            en: 'Product lead for two products — but I\'d be taking a partnerships role, not product, and a different segment: payment infrastructure.',
            zh: '两款产品的产品负责人——但新职位是商务合作，不是产品，而且细分领域不同：支付基础设施。',
            quality: 'best',
            feedback: '主动给出职位差异与细分差异，这两点正是限制条款合理性的攻击面。',
          },
          {
            en: 'I was a product person. Now different job, similar field.',
            zh: '我原来是做产品的。新工作不同，领域类似。',
            quality: 'ok',
            feedback: '"类似"太含糊；竞业分析恰恰要精确到职能与细分市场。',
          },
          {
            en: 'Clause? I never read it. Just standard stuff, right?',
            zh: '条款？我从没读过。就是标准的东西吧？',
            quality: 'weak',
            feedback: '没读过就签字是把自己的职业生涯交给运气；签前必读。',
          },
        ],
        speechTip: 'nationwide 读 /ˈneɪ-ʃən-waɪd/；segment 读 /ˈseɡ-mənt/。',
      },
      {
        system: {
          en: 'That distinction matters. English courts test reasonableness: scope, geography, duration. "Any financial software, nationwide, 12 months" looks vulnerable on all three.',
          zh: '这个区分很关键。英国法院测试合理性：范围、地域、期限。"任何金融软件、全国、12 个月"三条都站不住。',
        },
        choices: [
          {
            en: 'So the role-based carve-out and segment shift are my strongest arguments — is that something their counsel would settle on?',
            zh: '所以按职能划出的豁免和细分转换是我最强的论点——对方律师会接受就此和解吗？',
            quality: 'best',
            feedback: '把法律分析转化为谈判筹码并询问和解可行性，正确的商业思维。',
          },
          {
            en: 'So it is not enforceable at all? I can go anywhere?',
            zh: '所以完全无效？我哪儿都能去？',
            quality: 'ok',
            feedback: '把"可能无效"当成"必然无效"最危险；法院会个案判断。',
          },
          {
            en: 'Great — so it\'s void. I\'ll tell HR they\'re wrong.',
            zh: '太好了——所以它无效。我去告诉 HR 他们错了。',
            quality: 'weak',
            feedback: '单方面宣布条款无效并挑衅雇主，等于先开战；谈判筹码要留在谈判桌上。',
          },
        ],
        speechTip: 'reasonableness 读 /ˈriː-zə-nə-bəl-nəs/；carve-out 读 /ˈkɑːv-aʊt/。',
      },
      {
        system: {
          en: 'Settle, possibly — but expect them to open with a threat letter. Your counter is a proposed side letter narrowing clause 14 to product roles, 6 months, financial software only.',
          zh: '有可能和解——但预期他们会先发威胁函。你的反制是提议一份补充协议，把第 14 条收窄为：产品职能、6 个月、仅限金融软件。',
        },
        choices: [
          {
            en: 'And if they refuse to narrow it and threaten an injunction anyway?',
            zh: '如果他们拒绝收窄条款，还威胁申请禁令呢？',
            quality: 'best',
            feedback: '追问升级路径而非假设顺利，律师可以提前部署预案。',
          },
          {
            en: 'And if they say no?',
            zh: '如果他们说不行呢？',
            quality: 'ok',
            feedback: '问到了升级场景；具体到"禁令威胁"会让预案更聚焦。',
          },
          {
            en: 'Then I\'ll just start work anyway. What can they do?',
            zh: '那我就照常开工。他们能把我怎么样？',
            quality: 'weak',
            feedback: '无视禁令威胁可能直接败诉并赔偿；法律风险要用法律手段管理。',
          },
        ],
        speechTip: 'side letter 连读 /saɪd-ˈle-tə/；injunction 读 /ɪn-ˈdʒʌŋk-ʃən/。',
      },
      {
        system: {
          en: 'Then we assess injunction risk honestly: their likelihood of success, your exposure, and whether interim relief would be granted. You\'d want litigation insurance in place either way.',
          zh: '然后我们诚实评估禁令风险：他们的胜诉概率、你的暴露程度，以及中间禁令会不会被批准。无论如何你都该配置诉讼保险。',
        },
        choices: [
          {
            en: 'Understood — and I should preserve evidence of my recruitment timeline to show good faith, correct?',
            zh: '明白——我还应该保留招聘过程的时间线证据以示善意，对吗？',
            quality: 'best',
            feedback: '主动想到"善意证据链"，把法律策略前置到行为层面，是最高级的委托人。',
          },
          {
            en: 'Insurance? More costs... but OK.',
            zh: '保险？更多开销……但好吧。',
            quality: 'ok',
            feedback: '接受了建议但有抵触；诉讼保险正是为这种风险设计的。',
          },
          {
            en: 'Injunctions are just scare tactics. Nobody enforces them.',
            zh: '禁令不过是恐吓手段。没人真的执行。',
            quality: 'weak',
            feedback: '禁令是真实存在的法律武器，轻视它可能一夜之间失去新工作。',
          },
        ],
        speechTip: 'injunction 读 /ɪn-ˈdʒʌŋk-ʃən/；interim relief 读 /ˈɪn-tə-rɪm-rɪ-ˈliːf/。',
      },
      {
        system: {
          en: 'Exactly — a documented, cooperative exit is your best shield. I\'ll draft the side-letter proposal today.',
          zh: '完全正确——有记录的、合作式的离职是你最好的盾牌。我今天起草补充协议提案。',
        },
        choices: [
          {
            en: 'Perfect. One last thing — may I get your preliminary view in writing for my file? It disciplines everyone\'s memory later.',
            zh: '完美。最后一件事——我能拿到您的书面初步意见存档吗？它会约束所有人日后的记忆。',
            quality: 'best',
            feedback: '要书面意见既保护自己也约束记忆偏差，是成熟委托人的标志。',
          },
          {
            en: 'Sure, email me the summary.',
            zh: '好，邮件发我摘要。',
            quality: 'ok',
            feedback: '要了书面但没有说明用途；"for my file" 让请求更显专业。',
          },
          {
            en: 'Writing? Verbal is fine. Lawyers love billable letters, don\'t they?',
            zh: '书面？口头就行。律师不是最爱计费函件吗？',
            quality: 'weak',
            feedback: '省小钱吃大亏；书面意见正是律师费里最值钱的部分。',
          },
        ],
        speechTip: 'preliminary 读 /prɪ-ˈlɪ-mɪ-nə-ri/；disciplines 读 /ˈdɪ-sə-plɪnz/。',
      },
    ],
    completion: {
      en: 'Clause decoded, leverage mapped, exit scripted with paper — you resign like counsel, not like a defendant.',
      zh: '条款解码、筹码盘点、书面护航的离职剧本——你以律师思维辞职，而非被告姿态。',
    },
  },
  {
    id: 'c1-board-budget',
    level: 'C1',
    category: '职场',
    title: 'Defending a Budget at the Board',
    titleZh: '董事会预算答辩',
    minutes: 9,
    intro: {
      en: 'Board day: you are defending a 2.4 million technology budget. The CFO has read every line and has questions.',
      zh: '董事会日：你要为一份 240 万的技术预算答辩。CFO 逐行看完了预算，问题不少。',
    },
    roles: {
      system: { name: 'CFO', nameZh: '首席财务官' },
      user: { name: 'Technology VP', nameZh: '技术副总裁' },
    },
    tips: [
      '重新定义命题：不是\"重写\"而是\"退役两套高维护系统\"——换框架再谈钱。',
      '大额行项要能三层下钻：人数×范围×单价。',
      '接受有条件的批准，但条件必须绑定里程碑而非人数。',
    ],
    keyPhrases: [
      { en: 'The payback lands at month 22, with three sensitivity cases in the appendix.', zh: '回本在第 22 个月，附录里有三个敏感性情景。' },
      { en: 'Phasing is honest — so let\'s price it properly.', zh: '分期是诚实的——那我们就把代价算清楚。' },
      { en: 'Gates must tie to delivery milestones, not headcount targets.', zh: '里程碑门禁必须绑定交付节点，而不是人头指标。' },
    ],
    turns: [
      {
        system: {
          en: 'Two point four million for a platform rewrite, in a year we\'re asking every team to tighten belts. Give me the payback case.',
          zh: '240 万做平台重写，还是在让所有团队勒紧裤腰带的年份。给我回本论证。',
        },
        choices: [
          {
            en: 'It isn\'t a rewrite — it\'s retiring the two systems that cost us 380k a year in maintenance and cap every launch at two releases a month. Payback lands at month 22; the model and its three sensitivity cases are in appendix B.',
            zh: '这不是重写——这是退役两套每年吃掉 38 万维护费、还把每月发布压到两次的系统。回本在第 22 个月；模型和三个敏感性情景都在附录 B。',
            quality: 'best',
            feedback: '重构命题+量化痛点+给出可复核模型，第一步就把辩论拉到自己定义的战场。',
          },
          {
            en: 'The team believes it will pay back within two years.',
            zh: '团队相信两年内能回本。',
            quality: 'ok',
            feedback: '转述信念而不是论证；CFO 想看的是模型，不是团队的乐观。',
          },
          {
            en: 'If we don\'t modernize, we\'ll fall behind. This is table stakes.',
            zh: '不现代化就会落后。这是入场券。',
            quality: 'weak',
            feedback: '恐吓式论证对 CFO 无效；\"落后\"无法入账，38 万维护费可以。',
          },
        ],
        speechTip: 'payback 读 /ˈpeɪ-bæk/；sensitivity cases 连读 /ˌsen-sə-tɪ-ˈvɪ-ti-ˈkeɪ-sɪz/。',
      },
      {
        system: {
          en: 'Appendix B noted. Line item four: 900k in migration contractors. That number alone is a department.',
          zh: '附录 B 记下了。第四行项：90 万的外包迁移费。光这个数就顶一个部门。',
        },
        choices: [
          {
            en: 'Three pods, twelve people, eleven months — blended rate 135 an hour, which is 40 below market for mainframe-to-cloud skills. Build-versus-buy says hiring full-time costs more for a peak we don\'t need permanently.',
            zh: '三个小组、12 人、11 个月——混合时薪 135 镑，比大型机转云技能的市场价低 40 镑。自建与外购的分析显示：为暂时性峰值招全职反而更贵。',
            quality: 'best',
            feedback: '行项三层下钻（人数×范围×单价）+基准比较，质疑被数字就地化解。',
          },
          {
            en: 'It\'s what the vendor quoted us.',
            zh: '这是供应商报的价。',
            quality: 'ok',
            feedback: '转报价不等于论证；\"为什么是这个结构\"才是 CFO 在问的。',
          },
          {
            en: 'Finance doesn\'t see the technical complexity here.',
            zh: '财务看不到这里面的技术复杂度。',
            quality: 'weak',
            feedback: '把专业壁垒当挡箭牌是最快的失信方式；你被请来就是为把技术翻译成财务语言。',
          },
        ],
        speechTip: 'blended rate 连读 /ˈblen-dɪd-ˈreɪt/；versus 读 /ˈvɜː-səs/。',
      },
      {
        system: {
          en: 'Conceded. The chair asks whether this could be phased — 1.6 now, the rest conditional on gate two.',
          zh: '这点我认。董事长问能不能分期——现在批 160 万，其余视第二道门禁而定。',
        },
        choices: [
          {
            en: 'Phasing is honest, so let\'s price it: phase one saves 800k now but costs six months of dual-running — 90k — plus a second cutover weekend. I\'d phase the CRM module, not the core ledger.',
            zh: '分期是诚实的方案，那就把代价算出来：一期省 80 万现款，但要多跑六个月双系统——9 万——外加第二次割接周末。我建议分的是 CRM 模块，不是核心账务。',
            quality: 'best',
            feedback: '接受分期框架但给出精确代价+划定分期边界，让步的同时守住了核心资产。',
          },
          {
            en: 'We can phase everything if that\'s what it takes.',
            zh: '只要能成，什么都分期。',
            quality: 'ok',
            feedback: '全盘接受分期等于自付 9 万双跑成本；分期也要有边界，核心账务最不该切。',
          },
          {
            en: 'Phasing will doom the project. All or nothing.',
            zh: '分期会毁掉这个项目。要么全批要么不批。',
            quality: 'weak',
            feedback: '全有全无是谈判破裂配方；董事会有权分期，你的职责是把代价摆上台面。',
          },
        ],
        speechTip: 'dual-running 读 /ˈdjuː-əl-ˈrʌ-nɪŋ/；cutover 读 /ˈkʌ-təʊ-və/。',
      },
      {
        system: {
          en: 'Priced like a professional. One more risk: your plan has a single point of failure — Maya\'s team holds the ledger knowledge.',
          zh: '算得像个专业人士。再一个风险：你的计划有单点故障——Maya 的团队握着账务系统的知识。',
        },
        choices: [
          {
            en: 'True, and it\'s addressed: mandatory pairing rotations from month one, the knowledge base is a deliverable not a side effect, and retention packages for the two architects are already costed in line item seven.',
            zh: '属实，而且已有对策：第一个月起强制结对轮换；知识库是交付物而不是副产品；两位架构师的保留方案已计入第七行项。',
            quality: 'best',
            feedback: '承认风险+三条对策各有出处（机制、交付物、预算行），单点质疑被结构性收编。',
          },
          {
            en: 'We\'ll manage that risk as it comes.',
            zh: '那个风险到时候再说。',
            quality: 'ok',
            feedback: '\"到时候再说\"在董事会等于\"没想过\"；风险要提前定价。',
          },
          {
            en: 'Maya won\'t leave. She loves this company.',
            zh: 'Maya 不会走的。她热爱这家公司。',
            quality: 'weak',
            feedback: '用感情替代保留机制，是预算答辩里最贵的一厢情愿。',
          },
        ],
        speechTip: 'pairing rotations 读 /ˈpeə-rɪŋ-rəʊ-ˈteɪ-ʃənz/；side effect 连读 /ˈsaɪ-dɪ-ˌfekt/。',
      },
      {
        system: {
          en: 'Then here\'s my counter: 1.8 million now, quarterly gates, 600k conditional on gate two.',
          zh: '那么我的还价是：现在批 180 万，按季度设门禁，60 万与第二道门禁挂钩。',
        },
        choices: [
          {
            en: 'Acceptable, with one correction: gates must tie to the delivery milestones in the plan, not headcount targets — otherwise we\'re incentivizing ourselves to miss dates. Milestone-based gates, and I\'ll own reporting them.',
            zh: '可以接受，但要改一点：门禁必须绑定计划里的交付里程碑，而不是人头指标——否则我们就是在激励自己误期。按里程碑设门禁，汇报由我负责。',
            quality: 'best',
            feedback: '接受框架+修正错误激励+主动承担汇报责任，谈判赢在结构而非嗓门。',
          },
          {
            en: '1.8 million is fine. Whatever structure you prefer.',
            zh: '180 万可以。什么结构您说了算。',
            quality: 'ok',
            feedback: '金额守住了但把结构让了出去；人头门禁会反过来惩罚你的团队。',
          },
          {
            en: 'Conditional funding is an insult. Withdraw the offer.',
            zh: '附条件的拨款是侮辱。收回你的提议。',
            quality: 'weak',
            feedback: '把正常治理当成羞辱，说明你把预算当成了特权；条件批准才是董事会的常态。',
          },
        ],
        speechTip: 'milestones 读 /ˈmaɪl-stəʊnz/；incentivizing 读 /ɪn-ˈsen-tɪ-vaɪ-zɪŋ/。',
      },
      {
        system: {
          en: 'Milestone gates it is. I\'ll note my support — provisional — in the board pack.',
          zh: '那就按里程碑设门禁。我会在董事会材料里记下我的支持——暂时性的。',
        },
        choices: [
          {
            en: 'Provisional support with public gates is all a plan deserves. I\'ll circulate the revised figure and the gate definitions by Thursday noon.',
            zh: '带上公开门禁的暂时支持，本来就是一个计划应得的全部。周四中午前我会把修订金额和门禁定义发给各位。',
            quality: 'best',
            feedback: '把\"暂时\"接得漂亮+给出材料时限，答辩以专业与风度双双收官。',
          },
          {
            en: 'Thank you. See you at the board.',
            zh: '谢谢。董事会见。',
            quality: 'ok',
            feedback: '礼貌收尾；材料时限和门禁定义没落地，会后的执行容易漂移。',
          },
          {
            en: 'Finally. I knew you\'d see it my way eventually.',
            zh: '总算。我就知道你早晚会同意我的。',
            quality: 'weak',
            feedback: '胜利宣言抹掉对方的贡献；CFO 的条件恰恰是这份预算能过关的原因。',
          },
        ],
        speechTip: 'provisional 读 /prə-ˈvɪ-zə-nəl/；circulate 读 /ˈsɜː-kju-leɪt/。',
      },
    ],
    completion: {
      en: 'Payback quantified, line items decomposed, phasing priced, gates owned — technical money earning board trust.',
      zh: '回本量化、行项下钻、分期定价、门禁认领——让技术的钱赢得董事会的信任。',
    },
  },
  {
    id: 'c1-medical-second-opinion',
    level: 'C1',
    category: '医疗',
    title: 'Second Opinion on a Knee Injury',
    titleZh: '膝伤治疗方案二诊',
    minutes: 8,
    intro: {
      en: 'Your GP recommended surgery for a knee tear. Before deciding, you book a second opinion with a sports-medicine consultant.',
      zh: '家庭医生建议你对膝部撕裂做手术。做决定之前，你约了一位运动医学专家寻求第二意见。',
    },
    roles: {
      system: { name: 'Consultant', nameZh: '会诊专家' },
      user: { name: 'Patient', nameZh: '患者' },
    },
    tips: [
      '请求二诊的姿态：\"I\'m not doubting Dr. Hale — I\'d rather compare two informed views.\"',
      '问成功率先问\"在哪个患者分层里\"：年龄与运动水平都会改变数字。',
      '决策用共同决策框架：陈述你的优先级，再请医生给建议。',
    ],
    keyPhrases: [
      { en: 'I\'d rather compare two informed views than regret one.', zh: '我宁可比较两个有据的观点，也不想事后追悔。' },
      { en: 'What are the success rates for each in patients my age, at my activity level?', zh: '在我这个年龄和运动水平下，两条路径的成功率各是多少？' },
      { en: 'Given my priorities, what\'s your recommendation?', zh: '考虑到我的优先级，您的建议是？' },
    ],
    turns: [
      {
        system: {
          en: 'Your GP records show a partial meniscus tear. Before we start — why a second opinion?',
          zh: '家庭医生的记录显示半月板部分撕裂。开始之前——为什么要寻求第二意见？',
        },
        choices: [
          {
            en: 'Because it\'s a fork in the road — surgery or not — and I want to understand the trade-offs properly. I\'m not doubting Dr. Hale; I\'d rather compare two informed views than regret one.',
            zh: '因为这是个岔路口——做不做手术——我想真正弄清两种选择的代价。我不是怀疑 Hale 医生；我宁可比较两个有据的观点，也不想事后追悔。',
            quality: 'best',
            feedback: '动机清楚+姿态尊重，第二意见被定义为\"补充\"而非\"挑战\"，专家更愿意给全信息。',
          },
          {
            en: 'The first doctor didn\'t explain much.',
            zh: '第一个医生没解释多少。',
            quality: 'ok',
            feedback: '抱怨前任医生会引导会诊走向对立；说清自己想要理解什么更有效。',
          },
          {
            en: 'I read online that the first hospital has bad reviews.',
            zh: '我在网上看到第一家医院评价很差。',
            quality: 'weak',
            feedback: '用网络评论开场，专家的注意力会转向纠正偏见而不是你的膝盖。',
          },
        ],
        speechTip: 'meniscus 读 /mə-ˈnɪs-kəs/；trade-offs 读 /ˈtreɪd-ɒfs/。',
      },
      {
        system: {
          en: 'Reasonable, and common. The MRI shows a grade-two tear in the medial meniscus, stable knee. Two defensible paths exist.',
          zh: '合理，也很常见。MRI 显示内侧半月板二级撕裂，膝关节稳定。存在两条都有依据的路径。',
        },
        choices: [
          {
            en: 'Before you name them — what are the success rates for each in patients my age, at my activity level? I run half-marathons, if that matters.',
            zh: '在您说出它们之前——在我这个年龄、我的运动水平下，两条路径的成功率各是多少？我跑半马，不知道这是否相关。',
            quality: 'best',
            feedback: '先把\"成功率\"锚定到自己的分层，避免拿到对别人有意义的数字。',
          },
          {
            en: 'OK, what are the options?',
            zh: '好，有哪些选项？',
            quality: 'ok',
            feedback: '顺序反了；先声明自己的活动水平，数字才有参照系。',
          },
          {
            en: 'Just tell me which one and I\'ll do it.',
            zh: '您直接说选哪个，我就照做。',
            quality: 'weak',
            feedback: '全盘交出决策权不是信任是偷懒；共同决策要求你先陈述自己的约束与偏好。',
          },
        ],
        speechTip: 'medial 读 /ˈmiː-di-əl/；half-marathon 读 /ˌhɑːf-ˈmæ-rə-θən/。',
      },
      {
        system: {
          en: 'It matters greatly. Option A: arthroscopic repair — 85% return-to-sport at my centre, twelve weeks to running. Option B: structured physio — 60% return-to-sport, no surgical risk.',
          zh: '非常相关。方案 A：关节镜修复——我们中心 85% 恢复运动，12 周恢复跑步。方案 B：结构化物理治疗——60% 恢复运动，无手术风险。',
        },
        choices: [
          {
            en: 'And the failure path for each — what happens if the physio route stalls at month three, and what\'s the re-tear rate after repair?',
            zh: '那两条路径的失败出口呢——如果理疗到第三个月停滞会怎样？修复之后的再撕裂率是多少？',
            quality: 'best',
            feedback: '追问\"失败之后怎么办\"，把两个选项从平行比较升级为完整决策树。',
          },
          {
            en: 'Sixty percent sounds low. I\'ll take surgery.',
            zh: '60% 听起来太低了。我选手术。',
            quality: 'ok',
            feedback: '被单一数字驱动了决策；手术风险与失败出口还没进账。',
          },
          {
            en: 'I read on a forum that surgery is a scam.',
            zh: '我在论坛上看到说手术是骗局。',
            quality: 'weak',
            feedback: '论坛观点与临床证据不在一个证据层级；带着它来问诊只会消耗会诊时间。',
          },
        ],
        speechTip: 'arthroscopic 读 /ˌɑː-θrə-ˈskɒ-pɪk/；re-tear 读 /ˈriː-teə/。',
      },
      {
        system: {
          en: 'Repair re-tear is under 8% in your bracket; if physio fails, surgery remains available — and outcomes are slightly better after conditioning.',
          zh: '在您的分层里，修复后再撕裂率低于 8%；如果理疗失败，手术仍然可选——而且经过体能储备后预后会略好。',
        },
        choices: [
          {
            en: 'So B isn\'t a dead end — it may actually improve my odds if A comes later. What personal factors would shift these numbers — weight, workload, the marathon in October?',
            zh: '所以 B 不是死路——如果之后转向 A，它反而可能改善我的胜算。哪些个人因素会改变这些数字——体重、工作强度、十月的马拉松？',
            quality: 'best',
            feedback: '正确解读了条件概率+主动请医生评估自己的变量，把通用数字变成个人化预测。',
          },
          {
            en: 'I see. The numbers are clear.',
            zh: '明白了。数字很清楚。',
            quality: 'ok',
            feedback: '理解了表面数字；\"哪些变量会改变它\"才是二诊最值钱的问题。',
          },
          {
            en: 'Your numbers contradict what I read. Which of you is wrong?',
            zh: '您的数字和我读到的矛盾。你们谁错了？',
            quality: 'weak',
            feedback: '网络数字没有分层和随访口径；要求专家驳斥传言不如请他解释适用条件。',
          },
        ],
        speechTip: 'conditioning 读 /kən-ˈdɪ-ʃə-nɪŋ/；odds 读 /ɒdz/。',
      },
      {
        system: {
          en: 'October matters: conditioning through autumn, surgery in winter if needed — nothing is lost. What outcome do you actually care about?',
          zh: '十月很关键：秋天储备体能，冬天有需要再手术——什么都不会损失。你真正在乎的结果是什么？',
        },
        choices: [
          {
            en: 'Honest answer: running that October half feels vanity-driven now; a knee that lets me coach my daughter\'s team for the next twenty years is the real goal. Given that, what\'s your recommendation?',
            zh: '诚实地说：跑十月那场半马现在看更多是虚荣；能让我未来二十年继续带女儿球队训练的膝盖才是真正的目标。基于这个，您的建议是？',
            quality: 'best',
            feedback: '陈述真实优先级+把决策权交回专家——共同决策的正确打开方式。',
          },
          {
            en: 'I mainly want to be active again.',
            zh: '我主要是想恢复活动能力。',
            quality: 'ok',
            feedback: '方向对但没有具体到可权衡的程度；\"二十年 vs 十月\"这样的真实排序才是专家需要的输入。',
          },
          {
            en: 'I want both, perfectly, immediately.',
            zh: '我两个都要，完美地，立刻。',
            quality: 'weak',
            feedback: '不存在同时满足的选项；拒绝排序等于拒绝医学为你做最大优化。',
          },
        ],
        speechTip: 'vanity-driven 读 /ˈvæ-nɪ-ti-ˌdrɪ-vən/；recommendation 读 /ˌre-kə-men-ˈdeɪ-ʃən/。',
      },
      {
        system: {
          en: 'Then we agree more than you\'d think: eight weeks of physio with a defined checkpoint scan, surgery only if we plateau. I\'ll write to Dr. Hale tonight.',
          zh: '那我们的共识比你想象的多：理疗八周，设明确的复查扫描节点，只有停滞才转向手术。今晚我就写信给 Hale 医生。',
        },
        choices: [
          {
            en: 'A checkpoint scan with defined criteria — that\'s the structure I hoped for. Thank you for treating this as a decision we make together.',
            zh: '带明确标准的复查节点——这正是我希望的结构。谢谢您把这当成我们共同做的决定。',
            quality: 'best',
            feedback: '点出方案的关键机制+肯定共同决策的诊疗关系，二诊以信任收尾。',
          },
          {
            en: 'Sounds good, doctor.',
            zh: '听起来不错，医生。',
            quality: 'ok',
            feedback: '接受了方案；把\"复查节点+标准\"复述一遍，依从性会更好。',
          },
          {
            en: 'Fine — but if physio hurts, I\'m suing both of you.',
            zh: '行——但如果理疗疼起来，你们两个我都告。',
            quality: 'weak',
            feedback: '诉讼威胁是医患关系的自杀按钮；不舒服恰恰是要及时反馈的信号，不是开战的理由。',
          },
        ],
        speechTip: 'checkpoint scan 读 /ˈtʃek-pɔɪnt-skæn/；plateau 读 /ˈplæ-təʊ/。',
      },
    ],
    completion: {
      en: 'Second opinion framed with respect, options weighed with numbers, priorities stated — shared decision-making, done properly.',
      zh: '二诊姿态得体、选项用数字权衡、优先级明确陈述——共同决策，就该这么做。',
    },
  },
  {
    id: 'c1-police-statement',
    level: 'C1',
    category: '法律',
    title: 'Giving a Witness Statement',
    titleZh: '警方证人笔录',
    minutes: 7,
    intro: {
      en: 'Yesterday you witnessed a bike theft outside the station. This morning you are at the police station to give a formal statement.',
      zh: '昨天你在车站外目睹了一起自行车盗窃。今天上午你到警局做正式笔录。',
    },
    roles: {
      system: { name: 'Police Officer', nameZh: '警官' },
      user: { name: 'Witness', nameZh: '目击者' },
    },
    tips: [
      '陈述按时间线：\"noticed → watched → filmed → called\"，结论留在最后。',
      '描述人只说可观察事实：身高对照参照物、衣着、步态；不猜身份。',
      '原始证据优于转发件：交出未剪辑原件，说明时间戳。',
    ],
    keyPhrases: [
      { en: 'I have it as a sequence: noticed, watched, filmed, called.', zh: '经过是这样的顺序：发现、观察、拍摄、报警。' },
      { en: 'About my height against the fence — roughly 175 centimetres.', zh: '和围栏对比跟我差不多高——大约 175 公分。' },
      { en: 'I\'ll hand over the original file with its timestamp, unedited.', zh: '我会交出带时间戳、未剪辑的原始文件。' },
    ],
    turns: [
      {
        system: {
          en: 'Thanks for coming in. Walk me through yesterday, from the moment you first noticed something.',
          zh: '谢谢你来。从头讲讲昨天——从你最早注意到异常的那一刻开始。',
        },
        choices: [
          {
            en: 'Just after four, I was locking my bike at the station racks when a man in a grey hoodie cut the lock on the red bike two spots left of mine. I have it as a sequence: noticed, watched, filmed, called.',
            zh: '四点刚过，我正在车站车架锁车，一个穿灰色连帽衫的人剪断了我左边第二个车位那辆红车的锁。经过是这样一个顺序：发现、观察、拍摄、报警。',
            quality: 'best',
            feedback: '时间锚点+位置关系+行为顺序，笔录的开头就是全案的时间骨架。',
          },
          {
            en: 'Yesterday afternoon. Someone stole a bike. It was shocking.',
            zh: '昨天下午。有人偷了自行车。挺吓人的。',
            quality: 'ok',
            feedback: '事实没错但全是结论；警官需要的是可定位的时间与空间细节。',
          },
          {
            en: 'Honestly? Amateurs, all of them. This happens daily — you need better security.',
            zh: '说实话？都是些菜鸟。这种事天天发生——你们需要加强安保。',
            quality: 'weak',
            feedback: '给警方上管理课无助于破案；笔录的价值在你看到的，不在你想的。',
          },
        ],
        speechTip: 'hoodie 读 /ˈhʊ-di/；sequence 读 /ˈsiː-kwəns/。',
      },
      {
        system: {
          en: 'Good structure. Describe the man — only what you actually observed.',
          zh: '结构很好。描述那个人——只说你确实观察到的。',
        },
        choices: [
          {
            en: 'About my height against the fence, so roughly 175 centimetres; dark grey hoodie, black backpack, and a distinctive limp on the left leg. I didn\'t see his face — he kept his back to me.',
            zh: '和围栏对比跟我差不多高，大约 175 公分；深灰连帽衫、黑色双肩包，左腿有明显跛行。我没看到他的脸——他一直背对着我。',
            quality: 'best',
            feedback: '参照物身高+可观察特征+主动申明盲区，这份描述警方可以直接使用。',
          },
          {
            en: 'Medium height, dark clothes, I think young.',
            zh: '中等身材，深色衣服，我觉得挺年轻。',
            quality: 'ok',
            feedback: '\"我觉得\"是笔录里的噪音；没有参照物的\"中等\"没有任何标定价值。',
          },
          {
            en: 'Definitely one of those delivery riders — you can tell by the type.',
            zh: '肯定是那种外卖骑手——看类型就知道。',
            quality: 'weak',
            feedback: '以职业身份定罪既不可靠也不公平；目击证词只认观察，不认刻板印象。',
          },
        ],
        speechTip: 'limp 读 /lɪmp/；distinctive 读 /dɪ-ˈstɪŋk-tɪv/。',
      },
      {
        system: {
          en: 'Noted, including the blind spots. The bike itself — anything memorable?',
          zh: '记下了，包括你没看到的部位。那辆自行车本身——有什么记得住的细节？',
        },
        choices: [
          {
            en: 'Red frame, a child seat on the back, and faded unicorn decals on the mudguard — the owner mentioned it\'s her daughter\'s. The cut lock was a budget cable type, not a D-lock.',
            zh: '红车架、车尾有儿童座椅、挡泥板上有褪色的独角兽贴纸——车主说那是她女儿的。被剪的锁是廉价钢丝锁，不是 D 型锁。',
            quality: 'best',
            feedback: '物品细节具体到贴纸级别+锁具信息，寻回与防范建议两头都能用上。',
          },
          {
            en: 'A red bike with a seat on the back.',
            zh: '一辆红车，后座有座椅。',
            quality: 'ok',
            feedback: '两个特征有帮助；再多一个独占性细节（贴纸、铃铛）辨认效率翻倍。',
          },
          {
            en: 'Just a bike. I can invent more details if it helps?',
            zh: '就一辆自行车。需要的话我可以再编一些细节？',
            quality: 'weak',
            feedback: '伪造证词是伪证罪；帮助办案的方式只有如实陈述。',
          },
        ],
        speechTip: 'decals 读 /ˈdiː-kəlz/；mudguard 读 /ˈmʌd-ɡɑːd/。',
      },
      {
        system: {
          en: 'Useful detail. You mentioned filming — how is that stored?',
          zh: '细节有用。你提到拍了视频——现在存在哪里？',
        },
        choices: [
          {
            en: 'A twenty-second clip on my phone, unedited with the original timestamp. I\'ll transfer the original file now rather than a re-shared copy — and I haven\'t posted it anywhere.',
            zh: '手机上一段 20 秒视频，未剪辑、带原始时间戳。我现在交原始文件而不是转发副本——而且我没有发布到任何平台。',
            quality: 'best',
            feedback: '原件+时间戳+未传播三项申明，证据的可采性一次到位。',
          },
          {
            en: 'It\'s on my phone somewhere. I can send it.',
            zh: '在我手机上某个地方。我可以发过来。',
            quality: 'ok',
            feedback: '愿意配合很好；但\"某个地方\"的副本可能被压缩或裁剪，原始文件才是证据。',
          },
          {
            en: 'I posted it to the neighbourhood group first — it went viral, actually.',
            zh: '我先发到了社区群里——其实还挺火的。',
            quality: 'weak',
            feedback: '先传播后取证，嫌疑人看到即毁证据；传播还可能招来诽谤风险。',
          },
        ],
        speechTip: 'timestamp 读 /ˈtaɪm-stæmp/；unedited 读 /ʌ-ˈne-dɪ-tɪd/。',
      },
      {
        system: {
          en: 'Original files are gold. We\'ll show you CCTV stills within the week — while memory is fresh.',
          zh: '原始文件是金子。一周内我们会请你来辨认监控截图——趁记忆还新鲜。',
        },
        choices: [
          {
            en: 'Good — my recall of small details will decay fast. If the stills can be viewed before Friday, I\'d appreciate it; after that I can only vouch for what\'s on the clip.',
            zh: '好——我对细节的记忆会衰减得很快。如果能在周五前安排辨认，非常感谢；之后我只能为视频内容作证了。',
            quality: 'best',
            feedback: '主动给出自己证词的\"保质期\"，帮警方排优先级，这是成熟的证人。',
          },
          {
            en: 'Whenever suits you.',
            zh: '您什么时候方便都行。',
            quality: 'ok',
            feedback: '配合度高但没有时限意识；记忆衰减是证人要自己管理的风险。',
          },
          {
            en: 'Please don\'t make me come again — I\'m busy.',
            zh: '请别让我再跑了——我很忙。',
            quality: 'weak',
            feedback: '辨认环节是案件的关键一环；推掉它等于削弱你昨天作证的全部价值。',
          },
        ],
        speechTip: 'CCTV stills 读 /ˌsiː-siː-tiː-ˈvɪ-ˈstɪlz/；decay 读 /dɪ-ˈkeɪ/。',
      },
      {
        system: {
          en: 'Understood. Read this back before signing — check the times and the wording.',
          zh: '明白。签字前把笔录读一遍——核对时间和措辞。',
        },
        choices: [
          {
            en: 'Reading... one correction: I locked my bike at three fifty-two, not four — the sequence itself is right otherwise. Corrected and signed.',
            zh: '读了……有一处更正：我锁车是三点五十二，不是四点——顺序本身都对。已更正并签字。',
            quality: 'best',
            feedback: '逐句核对+修正时间误差，这份笔录在法庭上经得起盘问。',
          },
          {
            en: 'Looks fine, signing.',
            zh: '看着没问题，签了。',
            quality: 'ok',
            feedback: '粗读签字有风险；时间这类硬细节值得逐条核对。',
          },
          {
            en: 'You wrote it, it must be right.',
            zh: '你们写的，肯定没错。',
            quality: 'weak',
            feedback: '笔录是你的陈述不是警官的作文；不核对就签字，错处由你承担。',
          },
        ],
        speechTip: 'wording 读 /ˈwɜː-dɪŋ/；corrected and signed 连读 /kə-ˈrek-tɪd-ənd-saɪnd/。',
      },
    ],
    completion: {
      en: 'Sequence before conclusions, observable before inference, originals surrendered, statement read back — the witness every case wishes for.',
      zh: '顺序先于结论、观察先于推断、原件如数上交、笔录逐字核对——每个案件都想要的证人。',
    },
  },
  {
    id: 'c1-journal-review',
    level: 'C1',
    category: '学术',
    title: 'Responding to Harsh Reviewers',
    titleZh: '回应苛刻审稿意见',
    minutes: 8,
    intro: {
      en: 'Major revision on your paper. Reviewer 2 demands a new experiment; Reviewer 3 misread your methods. You are drafting the response with the editor.',
      zh: '论文收到大修意见。审稿人 2 要求补实验；审稿人 3 误读了你的方法。你正与编辑商讨回复策略。',
    },
    roles: {
      system: { name: 'Editor', nameZh: '期刊编辑' },
      user: { name: 'Corresponding Author', nameZh: '通讯作者' },
    },
    tips: [
      '意见先分类：修订、有据反驳、范围申辩——逐一映射，不整体回应。',
      '被误读时指向原文+改稿消歧，绝不讽刺。',
      '超范围的要求给替代方案，而不是全盘照做或硬拒。',
    ],
    keyPhrases: [
      { en: 'Every comment mapped to a revision, a rebuttal with evidence, or a scope argument.', zh: '每条意见都映射到：修订、有据反驳，或范围申辩。' },
      { en: 'They likely missed it — we\'ll relocate that description to the main text.', zh: '他们很可能漏看了——我们会把那段描述移到正文。' },
      { en: 'We\'ll answer the substance and ignore the tone.', zh: '我们回应实质内容，无视语气。' },
    ],
    turns: [
      {
        system: {
          en: 'The decision letter is out: major revision. Reviewer 2 wants a cross-lingual experiment; Reviewer 3 disputes your sampling. How do you want to run the response?',
          zh: '决定信已出：大修。审稿人 2 要求跨语言实验；审稿人 3 质疑你的抽样。回复策略你想怎么组织？',
        },
        choices: [
          {
            en: 'A response matrix: every comment mapped to either a revision, a rebuttal with evidence, or a scope argument. And first, may I push back on the cross-lingual experiment as scope expansion — with an alternative offer?',
            zh: '做一张回应矩阵：每条意见映射到修订、有据反驳或范围申辩三者之一。另外，能否先把跨语言实验作为\"范围扩张\"来申辩——我会附上替代方案？',
            quality: 'best',
            feedback: '先建结构再谈内容+预告最有争议的一条，回复策略在第一分钟就成形。',
          },
          {
            en: 'We will do whatever the reviewers ask.',
            zh: '审稿人提什么我们就做什么。',
            quality: 'ok',
            feedback: '全盘照做安全但危险：超范围的实验会把论文拖进三个月泥潭，还稀释原命题。',
          },
          {
            en: 'Reviewer 2 is a troll. Everyone in my field says so.',
            zh: '审稿人 2 就是个喷子。我领域里的人都这么说。',
            quality: 'weak',
            feedback: '给人贴标签解决不了任何一条意见；编辑要看到你对内容的处置方案。',
          },
        ],
        speechTip: 'matrix 读 /ˈmeɪ-trɪks/；rebuttal 读 /rɪ-ˈbʌ-təl/。',
      },
      {
        system: {
          en: 'A matrix is the right instrument. Make the scope case, then.',
          zh: '矩阵是对的工具。那就先陈述范围申辩吧。',
        },
        choices: [
          {
            en: 'Cross-lingual transfer is a different research question requiring a different theoretical frame; our claims are explicitly within-language. But we can add a transfer subset of our existing corpus as an exploratory appendix — honest signal, no overreach.',
            zh: '跨语言迁移是另一个研究问题，需要不同的理论框架；我们的声明明确限定在单语内。但我们可以在附录加入现有语料的一个迁移子集作为探索性分析——诚实的信号，不做过度解读。',
            quality: 'best',
            feedback: '范围申辩有理论依据+主动提供探索性附录，拒绝的同时给了台阶。',
          },
          {
            en: 'It\'s too much work for this journal\'s timeline.',
            zh: '以这本期刊的时间表来说，工作量太大了。',
            quality: 'ok',
            feedback: '理由成立但站在自己方便的角度；范围申辩要站在科学边界上说话。',
          },
          {
            en: 'The reviewers are out of line. Refuse it flatly.',
            zh: '审稿人越界了。直接拒绝。',
            quality: 'weak',
            feedback: '硬拒会让编辑站到审稿人一边；\"拒绝+替代\"才是可接受的组合。',
          },
        ],
        speechTip: 'theoretical frame 读 /ˌθɪ-ə-ˈre-tɪ-kəl-freɪm/；overreach 读 /ˌəʊ-və-ˈriːtʃ/。',
      },
      {
        system: {
          en: 'Elegant compromise. Now Reviewer 3: they claim you didn\'t control for speaker age. Table 3 says otherwise.',
          zh: '漂亮的折中。再看审稿人 3：他们声称你没有控制说话人年龄。但你的表 3 明明控制了。',
        },
        choices: [
          {
            en: 'They likely missed it — it\'s in Table 3, footnote two, and the methods paragraph. We\'ll relocate the control description to the main text, add a pointer in the response, and thank them for surfacing the ambiguity.',
            zh: '他们很可能漏看了——它在表 3 脚注二和方法段落里。我们会把控制描述移到正文，在回复信中加指引，并感谢他们暴露了表述上的歧义。',
            quality: 'best',
            feedback: '指出原文+改稿消歧+把批评转化为改进，误读被处理成零火药。',
          },
          {
            en: 'We\'ll politely tell them to re-read the paper.',
            zh: '我们会礼貌地请他们重读论文。',
            quality: 'ok',
            feedback: '没错但剑拔弩张；\"礼貌让他们重读\"仍是对抗，\"改稿消歧\"才是和解。',
          },
          {
            en: 'If they can\'t read Table 3, why should we engage?',
            zh: '连表 3 都看不懂，凭什么要我们配合？',
            quality: 'weak',
            feedback: '嘲讽是审稿回复的核弹；一旦写进正式回复，编辑将很难再为你说话。',
          },
        ],
        speechTip: 'footnote 读 /ˈfʊt-nəʊt/；ambiguity 读 /ˌæm-bɪ-ˈɡjuː-ə-ti/。',
      },
      {
        system: {
          en: 'Handled with grace. The sampling criticism itself — one country only — is that valid?',
          zh: '处理得体。抽样批评本身——仅限一个国家——成立吗？',
        },
        choices: [
          {
            en: 'That one\'s valid and stays: we\'re adding it as a stated limitation, running the post-hoc regional analysis we already have, and framing the replication call explicitly. Pretending one-country data generalizes would be the real disservice.',
            zh: '这条成立并保留：我们把它列为明确局限，补跑已有的区域事后分析，并把复现呼吁写明。假装单国数据可以泛化才是真正的失职。',
            quality: 'best',
            feedback: '承认有效批评+三项补救，诚实边界比完美包装更能赢得审稿人尊重。',
          },
          {
            en: 'We\'ll mention it briefly somewhere.',
            zh: '我们会在某个地方简单提一下。',
            quality: 'ok',
            feedback: '提及不等于申明；局限要写到位，否则下一轮还会被打。',
          },
          {
            en: 'One country is the whole world, effectively.',
            zh: '一个国家实际上就是整个世界。',
            quality: 'weak',
            feedback: '违背常识的辩护只会降低全文的可信度；承认局限是学术成熟度。',
          },
        ],
        speechTip: 'post-hoc 读 /ˌpəʊst-ˈhɒk/；replication 读 /ˌre-plɪ-ˈkeɪ-ʃən/。',
      },
      {
        system: {
          en: 'Good. A practical note: Reviewer 2\'s tone is... blunt. Some authors would take offense.',
          zh: '很好。说个实际情况：审稿人 2 的语气……很冲。有些作者会动气。',
        },
        choices: [
          {
            en: 'Blunt is fine — we\'ll answer the substance and ignore the tone. If we respond to sarcasm with sarcasm, the next round gets worse for everyone, including our paper.',
            zh: '语气冲没关系——我们回应实质，无视语气。如果用讽刺回应讽刺，下一轮对所有人都会更糟，包括我们的论文。',
            quality: 'best',
            feedback: '把\"语气\"与\"内容\"分离是审稿回复的最高纪律；情绪不入正文。',
          },
          {
            en: 'We\'ll stay professional, of course.',
            zh: '我们当然会保持专业。',
            quality: 'ok',
            feedback: '表态正确；\"回应实质、无视语气\"这个具体纪律值得说出口，团队执行会更稳。',
          },
          {
            en: 'We\'ll ask you to replace the reviewer immediately.',
            zh: '我们会要求您立刻撤换这位审稿人。',
            quality: 'weak',
            feedback: '无正当理由申请撤换审稿人几乎不会成功，还会消耗编辑的信任。',
          },
        ],
        speechTip: 'sarcasm 读 /ˈsɑː-kæ-zəm/；substance 读 /ˈsʌb-stəns/。',
      },
      {
        system: {
          en: 'Then I\'ll expect the revision with the matrix, the appendix subset, and the relocated control description.',
          zh: '那么我期待收到的修订稿包含：回应矩阵、附录子集分析，以及移入正文的控制描述。',
        },
        choices: [
          {
            en: 'All three by the deadline, plus a cover letter that maps changes to page numbers — and my thanks for an editor who let us argue scope rather than just comply.',
            zh: '三项都在截止日前交齐，外加一封把修改对应到页码的说明信——也感谢您允许我们对范围提出申辩，而不是只让我们照办。',
            quality: 'best',
            feedback: '承诺清单+页码映射+对编辑程序的感谢，通讯作者的收官教科书。',
          },
          {
            en: 'We\'ll submit on time.',
            zh: '我们会按时提交。',
            quality: 'ok',
            feedback: '承诺有了但无映射；页码对应能让审稿人十分钟看完修改，善莫大焉。',
          },
          {
            en: 'Can we get an extension? We\'ll also add two co-authors who weren\'t involved.',
            zh: '能延期吗？我们还会加两位没参与过工作的共同作者。',
            quality: 'weak',
            feedback: '延期可以申请，挂名作者绝对不行；那是学术不端，不是补救。',
          },
        ],
        speechTip: 'cover letter 连读 /ˈkʌ-və-ˈle-tə/；comply 读 /kəm-ˈplaɪ/。',
      },
    ],
    completion: {
      en: 'Comments triaged, misreadings corrected with grace, scope defended with alternatives, tone ignored — the revision reviewers respect.',
      zh: '意见分诊、误读优雅纠正、范围用替代方案辩护、语气无视——让审稿人敬重的修订。',
    },
  },
  {
    id: 'c1-layoff-conversation',
    level: 'C1',
    category: '职场',
    title: 'Delivering a Redundancy Decision',
    titleZh: '管理者裁员谈话',
    minutes: 8,
    intro: {
      en: 'Vendor consolidation means Priya\'s onboarding role is being made redundant. You are her manager, and today is the hardest conversation of your quarter.',
      zh: '供应商整合意味着 Priya 的入职培训岗位将被裁撤。你是她的经理，今天是这个季度最艰难的谈话。',
    },
    roles: {
      system: { name: 'Priya', nameZh: '员工 Priya' },
      user: { name: 'Manager', nameZh: '经理' },
    },
    tips: [
      '坏消息第一分钟讲清，不用寒暄埋伏笔。',
      '裁员理由对\"岗位\"不对\"人\"：岗位消失≠绩效否定。',
      '补偿与支持给具体：期限、金额公式、书面推荐信。',
    ],
    keyPhrases: [
      { en: 'I have difficult news, and I want to give it to you straight.', zh: '有个艰难的消息，我想直接告诉你。' },
      { en: 'It\'s the role, not you — your reviews were strong.', zh: '是岗位没了，不是你不行——你的绩效评估一直很好。' },
      { en: 'Eight weeks\' notice, severance at 1.5 months per year of service, and a written reference today.', zh: '八周通知期、每年工龄 1.5 个月遣散费、今天就给书面推荐信。' },
    ],
    turns: [
      {
        system: {
          en: 'You asked to see me — is this about the roadmap?',
          zh: '您约我谈——是路线图的事吗？',
        },
        choices: [
          {
            en: 'I have difficult news, and I want to give it to you straight: your role is being made redundant as part of the vendor consolidation. I know that\'s a lot to hear in one sentence, so let\'s take this at your pace.',
            zh: '有个艰难的消息，我想直接告诉你：因为供应商整合，你的岗位将被裁撤。我知道一句话听到这些很沉重，我们按你的节奏来。',
            quality: 'best',
            feedback: '消息在第一句说清+预告节奏尊重，冗长的伏笔只会放大恐惧。',
          },
          {
            en: 'There have been some changes, and we\'re reviewing roles across the team...',
            zh: '最近有一些变化，我们正在评估整个团队的角色……',
            quality: 'ok',
            feedback: '铺垫式开场让人在迷雾中猜测最坏结果；坏消息越早清晰，痛苦越短。',
          },
          {
            en: 'Great news about the roadmap! Anyway, also some restructuring things...',
            zh: '路线图的消息很棒！对了，也有一些重组方面的事……',
            quality: 'weak',
            feedback: '好消息开路+坏消息夹带，是对当事人最大的不尊重；她想听的不是顺序，是尊重。',
          },
        ],
        speechTip: 'made redundant（被裁撤）读 /meɪd-rɪ-ˈdʌn-dənt/；at your pace 读 /æt-jə-ˈpeɪs/。',
      },
      {
        system: {
          en: 'Redundant? My role? I\'ve led onboarding for three years — why me?',
          zh: '裁撤？我的岗位？入职培训我做了三年——为什么是我？',
        },
        choices: [
          {
            en: 'It\'s the role, not you: we\'re moving onboarding to the vendor\'s platform, and that function disappears from our org chart. Your last three reviews were strong, and I\'ll say so in writing to anyone who asks.',
            zh: '是岗位没了，不是你不行：入职培训整体迁移到供应商平台，这个职能从我们的组织架构里消失了。你最近三次绩效都很好，任何来问我的人我都会书面这么说。',
            quality: 'best',
            feedback: '岗位与人分离+绩效背书，把\"为什么是我\"的回答从伤害降为解释。',
          },
          {
            en: 'The company is restructuring. It happens.',
            zh: '公司在重组。就这样。',
            quality: 'ok',
            feedback: '事实正确但没有触达她的真实恐惧——\"是不是我不够好\"；绩效背书才是解药。',
          },
          {
            en: 'Honestly, the vendor team is just faster than ours.',
            zh: '说实话，供应商团队就是比我们快。',
            quality: 'weak',
            feedback: '对比式回答把裁员变成了对她能力的判决；理由要对岗位，不能砸向个人。',
          },
        ],
        speechTip: 'org chart 连读 /ˈɔːɡ-tʃɑːt/；in writing 读 /ɪn-ˈraɪ-tɪŋ/。',
      },
      {
        system: {
          en: 'So what happens now — practically?',
          zh: '那么现在——实际会发生什么？',
        },
        choices: [
          {
            en: 'Practically: eight weeks\' notice, severance at 1.5 months per year of service, paid outplacement support, and I\'ll provide a written reference today if you want it. HR will send the letter this afternoon — nothing is verbal-only.',
            zh: '具体来说：八周通知期、每年工龄 1.5 个月遣散费、付费的职业转型支持，你若需要我今天就能给书面推荐信。HR 下午会发正式函——所有事项无一仅限口头。',
            quality: 'best',
            feedback: '期限、金额公式、支持项、书面化四件套齐全，混乱感被具体性杀死。',
          },
          {
            en: 'HR will email you the details.',
            zh: '细节 HR 会发邮件给你。',
            quality: 'ok',
            feedback: '转介没错但此刻她需要的是面对面的确定性；具体条款先说，邮件只是确认。',
          },
          {
            en: 'We\'ll figure the package out as we go.',
            zh: '补偿方案我们边走边看。',
            quality: 'weak',
            feedback: '边走边看对被裁者是持续的恐吓；数字不确定性会让她整夜无法入睡。',
          },
        ],
        speechTip: 'severance 读 /ˈse-vər-əns/；outplacement 读 /ˈaʊt-ˌplɑːs-mənt/。',
      },
      {
        system: {
          en: 'I trained that vendor team in March! I documented everything! And now—',
          zh: '三月份供应商团队是我培训的！文档全是我写的！结果现在——',
        },
        choices: [
          {
            en: 'You did, and I won\'t pretend that isn\'t bitter. That documentation is exactly why the transition can be smooth — and I want it recorded in the plan that the handover succeeded because of you.',
            zh: '你做了，而且我不会假装这不苦涩。正是那些文档让交接可以顺利——我要在计划里白纸黑字记上：交接成功是因为你。',
            quality: 'best',
            feedback: '承认讽刺性+不辩护+落实到书面记录，愤怒被看见而不是被驳回。',
          },
          {
            en: 'I understand this is frustrating.',
            zh: '我理解这很让人沮丧。',
            quality: 'ok',
            feedback: '共情有了但停在情绪层；\"记录进计划\"这个动作才是她真正需要的看见。',
          },
          {
            en: 'Let\'s keep the discussion professional, please.',
            zh: '请让讨论保持专业。',
            quality: 'weak',
            feedback: '用\"专业\"压制正当愤怒，等于二次伤害；情绪先被接住，事实才进得去。',
          },
        ],
        speechTip: 'bitter 读 /ˈbɪ-tə/；handover 读 /ˈhænd-ˌəʊ-və/。',
      },
      {
        system: {
          en: '...Is there anything internal? I\'d rather stay, honestly.',
          zh: '……内部有机会吗？说实话，我更想留下来。',
        },
        choices: [
          {
            en: 'There\'s a redeployment window of four weeks with two open roles touching support ops. I\'ll nominate you today; I can\'t promise the outcome, but I can promise a real process, not a formality.',
            zh: '有四周的内部转岗窗口，两个开放岗位都涉及支持运营。我今天就去提名你；结果我无法承诺，但我能承诺这是一个真实的流程，不是走过场。',
            quality: 'best',
            feedback: '窗口+具体岗位+今天的动作+诚实的边界，希望给了，操纵没给。',
          },
          {
            en: 'Maybe something will open up later.',
            zh: '以后也许会有机会。',
            quality: 'ok',
            feedback: '模糊的希望最残忍；\"以后\"没有窗口、没有岗位、没有动作。',
          },
          {
            en: 'I wouldn\'t get your hopes up.',
            zh: '我劝你别抱太大希望。',
            quality: 'weak',
            feedback: '提前宣判关闭了本可能真实的门；不承诺结果可以，预支绝望不行。',
          },
        ],
        speechTip: 'redeployment 读 /ˌriː-dep-lɔɪ-ˈmənt/；formality 读 /fɔː-ˈmæ-lə-ti/。',
      },
      {
        system: {
          en: '...Okay. Thank you for being direct, at least.',
          zh: '……好。至少谢谢你够直接。',
        },
        choices: [
          {
            en: 'You deserved directness. Same time tomorrow — bring any questions, and whether you stay or move on, your contribution here is documented and said out loud.',
            zh: '你值得被直接对待。明天同一时间——带上任何问题；无论你留下还是离开，你在这里的贡献都有记录，也会被大声说出来。',
            quality: 'best',
            feedback: '回应她的评价+锁定跟进时间+贡献被正式记录，谈话以尊严收束。',
          },
          {
            en: 'Take care, Priya.',
            zh: '保重，Priya。',
            quality: 'ok',
            feedback: '善意简短；缺了跟进安排与贡献背书，她今晚的问题无人可问。',
          },
          {
            en: 'Let\'s keep this between us for now.',
            zh: '这件事先在我们之间保密。',
            quality: 'weak',
            feedback: '保密要求把被裁者变成共谋者；谣言的真空只会由最坏的版本填满。',
          },
        ],
        speechTip: 'directness 读 /də-ˈrekt-nəs/；documented 读 /ˈdɒ-kju-men-tɪd/。',
      },
    ],
    completion: {
      en: 'News clear in the first minute, reasons kept about the role, package concrete, dignity intact — the hardest conversation done with a spine and a heart.',
      zh: '消息一分钟讲清、理由只对岗位、方案件件具体、尊严完好无损——最难谈话，有脊梁也有心肠。',
    },
  },
  {
    id: 'c1-ma-diligence',
    level: 'C1',
    category: '职场',
    title: 'M&A Diligence Q&A',
    titleZh: '并购尽调问答',
    minutes: 9,
    intro: {
      en: 'The acquirer\'s diligence lead has your data room open and your numbers under a microscope. You are the target company\'s CFO, and every answer will be quoted back at the negotiation table.',
      zh: '买方尽调负责人把你的数据室翻了个底朝天，盯着你的数字不放。你是被收购方的 CFO，你的每一句回答都会在谈判桌上被引用。',
    },
    roles: {
      system: { name: 'Diligence Lead', nameZh: '尽调负责人' },
      user: { name: 'CFO', nameZh: '首席财务官' },
    },
    tips: [
      '尽调三原则：先结论后依据；数字口径全程统一；不知道就说不确定，并附上确认时间。',
      '坏消息主动配缓解方案：风险 + 缓释 + 剩余敞口，一次讲完。',
      '不透露谈判底牌：所有回答以已披露口径为准，新数字走书面补充。',
    ],
    keyPhrases: [
      { en: 'The headline is X; the bridge is Y.', zh: '核心结论是 X；勾稽路径是 Y。' },
      { en: 'That sits outside the data room today — written follow-up by Friday.', zh: '这在今天的数据室之外——周五前书面补充。' },
      { en: 'We flag it, we mitigate it, and here is the residual exposure.', zh: '我们揭示它、缓解它，这是剩余敞口。' },
    ],
    turns: [
      {
        system: {
          en: 'Revenue grew thirty percent but operating cash conversion fell from 61 to 44 percent. Walk me through the bridge, and do not tell me growth costs cash.',
          zh: '收入增长 30%，但经营性现金转化率从 61% 掉到 44%。给我勾稽路径——别拿"增长要烧钱"打发我。',
        },
        choices: [
          {
            en: 'The bridge is receivables: we extended terms from 45 to 75 days for two anchor clients to lock three-year commitments. DSO moved from 52 to 78 days; the cash deferral is about 4.1 million against contracted revenue.',
            zh: '勾稽在应收账款：为锁定两家锚定客户的三年合约，账期从 45 天放宽到 75 天。DSO 从 52 天升到 78 天，对应约 410 万的现金递延，换的是合同收入。',
            quality: 'best',
            feedback: '结论先行+量化勾稽+给出交换逻辑，尽调问答里这种回答自带可信度。',
          },
          {
            en: 'Growth consumes cash. That is normal for our stage.',
            zh: '增长消耗现金。这在我们的阶段很正常。',
            quality: 'ok',
            feedback: '方向没错但等于没答；尽调要的是可核对的路径，不是安慰剂。',
          },
          {
            en: 'Cash conversion is an internal matter. The P&L speaks for itself.',
            zh: '现金转化是内部事务。利润表自己会说话。',
            quality: 'weak',
            feedback: '把现金问题挡在门外只会催生更深的怀疑；尽调阶段被发现的隐瞒，估值阶段会加倍偿还。',
          },
        ],
        speechTip: 'DSO 读 /diː-es-ˈəʊ/；bridge（勾稽路径）读 /brɪdʒ/。',
      },
      {
        system: {
          en: 'Two clients are forty-five percent of revenue. Contract terms, renewal dates, and change-of-control clauses — now.',
          zh: '两家客户占收入 45%。合同条款、续约日期、控制权变更条款——现在就要。',
        },
        choices: [
          {
            en: 'Contract summaries are in room three, tabbed. Headlines: both renew within twelve months, no termination on change of control, and concentration has dropped nine points since we built the mid-market channel.',
            zh: '合同摘要在三号室，已分页。要点：两家都在 12 个月内续约，无控制权变更终止条款，且自建中间市场渠道后集中度已降 9 个百分点。',
            quality: 'best',
            feedback: '数据室已备好+要点直读+趋势向好，把最尖锐的问题答成自己的展示窗口。',
          },
          {
            en: 'They are very loyal clients. I do not expect issues.',
            zh: '他们是非常忠诚的客户。我不预计会有问题。',
            quality: 'ok',
            feedback: '忠诚不是条款；尽调看合同原文，不看感情。',
          },
          {
            en: 'Client names are confidential even from us signing an NDA with you.',
            zh: '客户名单保密——即便我们已经和你们签了保密协议。',
            quality: 'weak',
            feedback: 'NDA 就是为此刻签的；用保密当挡箭牌，等于宣布这笔交易可以随时变卦。',
          },
        ],
        speechTip: 'change of control 连读 /tʃeɪndʒ-əv-kən-ˈtrəʊl/；tabbed 读 /tæbd/。',
      },
      {
        system: {
          en: 'Sales is founder-led. If he walks after closing, what is left — pipeline ownership, relationships, pricing authority?',
          zh: '销售全靠创始人本人。如果他交割后走人，还剩什么——管道归属、客户关系、定价权限？',
        },
        choices: [
          {
            en: 'Honest answer: pipeline lives in the CRM, not his head — we audited that in Q2. Relationships are the real exposure, which is why 20 percent of his equity vests over three years post-close.',
            zh: '诚实的回答：管道沉淀在 CRM 里而非他脑子里——Q2 我们审计过。真正的敞口是客户关系，所以他 20% 的股权在交割后分三年归属。',
            quality: 'best',
            feedback: '自曝敞口+已有对冲安排，卖方主动讲 key-person 风险反而最能建立信任。',
          },
          {
            en: 'He will never leave. This company is his life.',
            zh: '他绝不会走。这家公司是他的生命。',
            quality: 'ok',
            feedback: '情感真实但不是机制；买方要的是留住他的结构性安排，不是誓言。',
          },
          {
            en: 'Any employee can leave at any time. That is employment.',
            zh: '任何员工随时都可能离职。这就是雇佣关系。',
            quality: 'weak',
            feedback: '把尽调问题当成常识课；创始人依赖是被并购标的的第一大估值扣减项，不作答就是加倍计价。',
          },
        ],
        speechTip: 'vests 读 /vests/；key-person risk 连读 /ˈkiː-ˈpɜː-sn-ˈrɪsk/。',
      },
      {
        system: {
          en: 'Customer acquisition cost doubled last year while conversion held flat. Was that strategy or leakage?',
          zh: '去年获客成本翻倍而转化率持平。这是战略投入还是漏损？',
        },
        choices: [
          {
            en: 'Deliberate, and the cohorts show it: we entered the enterprise segment, where payback is 18 months against 11 in SMB. Blended CAC doubles before segment CAC tells the truth.',
            zh: '刻意为之，同群组数据可证：我们进入企业级客户段，回本期 18 个月，对照中小企业段的 11 个月。混合口径的 CAC 翻倍，分群口径才见真相。',
            quality: 'best',
            feedback: '用同群组拆解混合指标，主动把"坏数字"拆成"好结构"——这是财务素养的降维打击。',
          },
          {
            en: 'Marketing spent more. That explains the CAC.',
            zh: '市场花得多了。这解释了 CAC。',
            quality: 'ok',
            feedback: '重复了问题里的数字；解释要落到"花在哪、换回什么、多久回本"。',
          },
          {
            en: 'The market raised all prices. Nothing we control.',
            zh: '市场全线涨价。不归我们控制。',
            quality: 'weak',
            feedback: '把可控变量推给市场，等于承认没有经营杠杆的自觉；尽调负责人最擅长追问"那你们控制什么"。',
          },
        ],
        speechTip: 'cohort 读 /ˈkəʊ-hɔːt/；payback 读 /ˈpeɪ-bæk/。',
      },
      {
        system: {
          en: 'Last one before the RFI list: if a discrepancy surfaces post-signing, what protection are you prepared to offer?',
          zh: 'RFI 清单之前的最后一问：如果交割后冒出数字出入，你们准备提供什么保障？',
        },
        choices: [
          {
            en: 'Standard structure and we will not fight it: warranties scoped to the audited accounts, an indemnity capped at ten percent of EV, and a twelve-month escrow — we are comfortable standing behind our numbers.',
            zh: '标准结构，我们不还价：保证条款以经审计报表为限，赔偿上限为交易对价的 10%，托管期 12 个月——我们敢于为自己的数字背书。',
            quality: 'best',
            feedback: '主动接受市场标准条款且说得干脆，谈判筹码花在估值上而不是小钱上，这是老练卖方的取舍。',
          },
          {
            en: 'We are honest people. Discrepancies will not happen.',
            zh: '我们是诚实的人。不会有出入的。',
            quality: 'ok',
            feedback: '人品不是担保结构；买方的律师需要可以执行的条款，不是好印象。',
          },
          {
            en: 'Indemnities insult us. If you trust our diligence, none is needed.',
            zh: '赔偿条款是侮辱。如果你们信自己的尽调，就不需要。',
            quality: 'weak',
            feedback: '情绪化拒绝标准条款通常被解读为"有问题"；真正有底气的卖方谈的是上限和期限，不是是否存在。',
          },
        ],
        speechTip: 'indemnity 读 /ɪn-ˈdem-nɪ-ti/；escrow 读 /ˈes-krəʊ/。',
      },
      {
        system: {
          en: 'You will have the RFI list tonight — sixty items, some repeat what you just answered. Tolerable?',
          zh: 'RFI 清单今晚发出——60 项，有些会重复你刚回答的内容。可以接受吗？',
        },
        choices: [
          {
            en: 'Repetition is diligence working, not a slight. One named contact on our side, 24-hour turnaround on data-room requests, and we mark any item touching the audit as priority one.',
            zh: '重复恰恰说明尽调在起作用，不是冒犯。我方指定唯一接口人，数据室请求 24 小时内响应，涉及审计的条目一律标为最高优先级。',
            quality: 'best',
            feedback: '不接情绪+给流程承诺+主动排优先级，把体量压力转化成专业展示。',
          },
          {
            en: 'Sixty is a lot. We will do our best.',
            zh: '60 项不少。我们尽量。',
            quality: 'ok',
            feedback: '态度可以；"尽量"在交易语境里等于没有承诺，给个响应时限才叫安排。',
          },
          {
            en: 'We answered this in the meetings. Ask only what is missing.',
            zh: '会上都答过了。只问缺的。',
            quality: 'weak',
            feedback: '书面留痕是尽调的本能，口头回答从来不算数；对抗流程只会拉长整个交易。',
          },
        ],
        speechTip: 'RFI 读 /ɑːr-ef-ˈaɪ/；turnaround 读 /ˈtɜː-nə-raʊnd/。',
      },
    ],
    completion: {
      en: 'Bridges quantified, concentration tabbed, founder risk hedged, indemnity owned — diligence answered like a partner, not a suspect.',
      zh: '勾稽量化、集中度分页、创始人风险对冲、赔偿条款照单——尽调答得像伙伴，不像嫌疑人。',
    },
  },
  {
    id: 'c1-breach-disclosure',
    level: 'C1',
    category: '法律',
    title: 'Regulator Notification Call',
    titleZh: '数据泄露监管通报',
    minutes: 9,
    intro: {
      en: 'A credential-stuffing attack reached an encrypted subset of your customer database. As Data Protection Officer, you are now on the mandated notification call with the supervisory authority.',
      zh: '一起撞库攻击波及了客户数据库的加密子集。作为数据保护官，你正处在与监管机构的强制通报电话中。',
    },
    roles: {
      system: { name: 'Supervisory Officer', nameZh: '监管官员' },
      user: { name: 'Data Protection Officer', nameZh: '数据保护官' },
    },
    tips: [
      '通报四要素一次给全：范围、时间线、遏制措施、通知计划。',
      '不确定的数字说区间与确认时间，不说拍脑袋的整数。',
      '归因克制：机制可以说，责任认定留给取证结论。',
    ],
    keyPhrases: [
      { en: 'Here is what we know, what we do not, and when we will know it.', zh: '这是我们已知的、未知的，以及何时可知。' },
      { en: 'Containment is complete; forensics is ongoing.', zh: '遏制已完成；取证仍在进行。' },
      { en: 'I will not speculate on attribution before the timeline is verified.', zh: '时间线核实之前，我不会猜测归因。' },
    ],
    turns: [
      {
        system: {
          en: 'State the nature and scope of the incident, and distinguish clearly between confirmed and estimated figures.',
          zh: '陈述事件的性质与范围，并明确区分已确认数字与估计数字。',
        },
        choices: [
          {
            en: 'Confirmed: one encrypted subset, 12,000 contact records, accessed between Tuesday 02:00 and Wednesday 14:00. Estimated impact range is 9,000 to 15,000; forensic reconciliation completes by 18:00 today.',
            zh: '已确认：一个加密子集、12000 条联系记录，访问窗口周二 02:00 至周三 14:00。影响区间估计 9000 到 15000 条；取证对账今天 18:00 完成。',
            quality: 'best',
            feedback: '确认与估计分列+访问窗口精确+给出收敛时间，监管通报的开场黄金标准。',
          },
          {
            en: 'Some customer data was accessed. We are still counting.',
            zh: '部分客户数据被访问。我们还在清点。',
            quality: 'ok',
            feedback: '太模糊；监管要的是可执行的边界——哪怕给区间和确认时间也远胜于"还在数"。',
          },
          {
            en: 'The data was encrypted, so effectively nothing happened.',
            zh: '数据是加密的，所以实际上什么都没发生。',
            quality: 'weak',
            feedback: '访问本身就构成须通报事件；开场即淡化，会让整个通报被打上不可信的标签。',
          },
        ],
        speechTip: 'credential stuffing 连读 /krə-ˈden-ʃəl-ˈstʌ-fɪŋ/；reconciliation 读 /ˌrek-ən-sɪ-li-ˈeɪ-ʃən/。',
      },
      {
        system: {
          en: 'Walk me through the clock: detection time, verification time, and the moment you decided to notify. The gap between those is what I audit.',
          zh: '把时间线讲清：发现时间、核实时间、决定通报时间。这三者之间的间隔就是我要审的东西。',
        },
        choices: [
          {
            en: 'Detected Tuesday 09:40 by anomaly alert; verified Wednesday 14:00 after confirming the access was exfiltration, not scanning; notification decision at 16:00. The 28-hour verification gap was forensic certainty before we committed to numbers.',
            zh: '周二 09:40 异常告警发现；周三 14:00 确认访问属于数据外传而非扫描后核实完毕；16:00 决定通报。28 小时的核实间隔，是为了在承诺数字前先拿到取证确定性。',
            quality: 'best',
            feedback: '三个时间点+主动解释间隔的正当性，把监管最可能攻击的缝隙先自己填平。',
          },
          {
            en: 'We notified as soon as we knew. The timeline is in the report.',
            zh: '一知道就通报了。时间线在报告里。',
            quality: 'ok',
            feedback: '口头通报的意义就在当场说清时间线；"在报告里"等于放弃电话解释的主场优势。',
          },
          {
            en: 'The internal timeline is not something I can share at this stage.',
            zh: '内部时间线现阶段不便分享。',
            quality: 'weak',
            feedback: '时间线正是通报义务的核心内容；拒绝提供会被记录为不配合，且大概率被 subpoena。',
          },
        ],
        speechTip: 'exfiltration 读 /ˌeks-fɪl-ˈtreɪ-ʃən/；anomaly 读 /ə-ˈnɒ-mə-li/。',
      },
      {
        system: {
          en: 'Root cause, and be careful: your third-party widget has been named on social media already.',
          zh: '根因——谨慎作答：你们的第三方组件已经在社交媒体上被点名了。',
        },
        choices: [
          {
            en: 'Mechanism is confirmed: credentials harvested from a third-party breach replayed through our login widget. Attribution and liability sit with the forensics report; contractually, the vendor access review starts today.',
            zh: '机制已确认：第三方泄露的凭据经由我们的登录组件重放。归因与责任以取证报告为准；合同层面，对供应商的访问审查今天启动。',
            quality: 'best',
            feedback: '讲机制不抢归因+点出合同动作，既满足监管知情权又不给诉讼送弹药。',
          },
          {
            en: 'It is entirely the vendor\'s fault. Their widget leaked.',
            zh: '完全是供应商的错。他们的组件泄露了。',
            quality: 'ok',
            feedback: '责任切割是诉讼语言，不是通报语言；过早归因一旦取证翻车，监管记录里全是回旋镖。',
          },
          {
            en: 'We believe our own systems were secure. This is a supply-chain issue.',
            zh: '我们相信自身系统是安全的。这是供应链问题。',
            quality: 'weak',
            feedback: '在自己的通报电话上宣称自己无责，监管听到的不是专业，是推诿的前奏。',
          },
        ],
        speechTip: 'replayed 读 /ˈriː-pleɪd/；attribution 读 /ˌæ-trɪ-ˈbjuː-ʃən/。',
      },
      {
        system: {
          en: 'Individual notification plan — timeline, channels, and what you offer affected users.',
          zh: '个人通知计划——时间线、渠道，以及对受影响用户的补偿安排。',
        },
        choices: [
          {
            en: 'Direct emails within 72 hours of this call, a dedicated hotline from Friday, and complimentary credit monitoring for twelve months for the confirmed subset. Drafts are through legal review this morning.',
            zh: '本次通话后 72 小时内直发邮件，周五起开专线，已确认子集用户获 12 个月免费信用监控。草稿今晨已过法务审。',
            quality: 'best',
            feedback: '时间+渠道+补偿+法务状态，四件套齐整；监管要的就是这种可核验的执行计划。',
          },
          {
            en: 'We will email all customers as soon as possible.',
            zh: '我们会尽快邮件通知所有客户。',
            quality: 'ok',
            feedback: '方向对但全是软词；"尽快"和"72 小时"在监管眼里是两个物种。',
          },
          {
            en: 'Broad notification risks panic. We prefer targeted silence.',
            zh: '大范围通知会引发恐慌。我们倾向定向沉默。',
            quality: 'weak',
            feedback: '"定向沉默"在监管词典里叫隐瞒；通知义务的宽窄可以讨论，义务本身不可以。',
          },
        ],
        speechTip: 'credit monitoring 连读 /ˈkre-dɪt-ˈmɒ-nɪ-tə-rɪŋ/；hotline 读 /ˈhɒt-laɪn/。',
      },
      {
        system: {
          en: 'Beyond containment: what systemic remediation prevents the next vendor-originated path?',
          zh: '除了遏制之外：什么样的系统性整改能防住下一条经由供应商的路径？',
        },
        choices: [
          {
            en: 'Three funded lines: quarterly third-party access reviews with audit rights written into renewals, mandatory MFA on the widget endpoints, and an annual red-team exercise scoped to vendor integrations. Budget signed Monday.',
            zh: '三条已批预算的线：季度第三方访问审查并把审计权写入续约合同、组件端点强制多因素认证、每年一次以供应商集成为范围的红队演练。预算周一已签。',
            quality: 'best',
            feedback: '整改讲预算与合同抓手而非口号，"已签"两个字是整改计划里最响的部分。',
          },
          {
            en: 'We will review vendor security more carefully going forward.',
            zh: '今后会更仔细地审查供应商安全。',
            quality: 'ok',
            feedback: '愿望式整改无法回访核验；频率、范围、预算三项才是监管眼中的整改。',
          },
          {
            en: 'The vendor passed certification. Our process worked as designed.',
            zh: '供应商通过了认证。我们的流程按设计运转了。',
            quality: 'weak',
            feedback: '按设计运转的系统刚刚泄了密——这句话在通报里是自相矛盾；整改面前，设计也要受审。',
          },
        ],
        speechTip: 'MFA 读 /em-ef-ˈeɪ/；red team 连读 /ˈred-tiːm/。',
      },
      {
        system: {
          en: 'Written report due in ten working days — template is on the portal. Anything you need from us?',
          zh: '书面报告 10 个工作日内提交——模板在门户网站上。你们需要我们什么支持？',
        },
        choices: [
          {
            en: 'Two things: confirmation that the forensic vendor\'s interim findings are acceptable as annexes, and a named case officer for the 72-hour notification window questions.',
            zh: '两件事：确认取证方的中期结论可作为附件提交，以及指定一名案件专员对接 72 小时通知窗口内的问题。',
            quality: 'best',
            feedback: '反向向监管要资源与接口，既显专业又把后续沟通锚定在具体人身上。',
          },
          {
            en: 'No, we are fine. Thank you.',
            zh: '不需要，我们可以。谢谢。',
            quality: 'ok',
            feedback: '客气但浪费了一次对话机会；案件专员这种接口值得当场要。',
          },
          {
            en: 'Could the deadline be extended? Ten days is tight for a company of our size.',
            zh: '期限能延长吗？对我们这种规模的公司，10 天太紧了。',
            quality: 'weak',
            feedback: '法定时限在通报电话上开口就还价，第一印象即定性；困难要写在报告里，不要写在开场白里。',
          },
        ],
        speechTip: 'annex 读 /ˈæ-neks/；case officer 连读 /ˈkeɪs-ˈɒ-fɪ-sə/。',
      },
    ],
    completion: {
      en: 'Scope split, clock owned, attribution disciplined, remediation funded — the worst call of the year, handled like protocol.',
      zh: '范围分列、时间线自持、归因克制、整改带预算——全年最难的一通电话，打成了标准流程。',
    },
  },
  {
    id: 'c1-supply-crisis',
    level: 'C1',
    category: '职场',
    title: 'Supply Chain War Room',
    titleZh: '供应链中断应急会',
    minutes: 8,
    intro: {
      en: 'Fire at your sole supplier\'s plant stops all deliveries of the controller module. Channel stock lasts nine days. You chair the war room; the sales VP wants blood.',
      zh: '独家供应商工厂起火，控制模块全部断供。渠道库存只够九天。你主持应急会；销售副总裁来势汹汹。',
    },
    roles: {
      system: { name: 'Sales VP', nameZh: '销售副总裁' },
      user: { name: 'Supply Chain Director', nameZh: '供应链总监' },
    },
    tips: [
      '应急会先报水位再报方案：库存天数、恢复曲线、分层承诺。',
      '客户沟通主动制：带着具体新日期去，别等客户来问。',
      '成本三桶分账：加急费、违约敞口、收入滑移，各配置信度。',
    ],
    keyPhrases: [
      { en: 'Coverage is nine days; here is the recovery curve by week.', zh: '库存九天；这是按周恢复曲线。' },
      { en: 'We notify customers before they discover it themselves.', zh: '在客户自己发现之前，我们先通知。' },
      { en: 'Single-source was a decision; here is the structural fix.', zh: '单一供应是一个决策；这是结构性解法。' },
    ],
    turns: [
      {
        system: {
          en: 'My top three accounts are calling hourly. Cut to it: when do they get product?',
          zh: '我的前三号客户每小时都在打电话。直说：他们什么时候能拿到货？',
        },
        choices: [
          {
            en: 'Tiered answer: retail channel covers nine days untouched; B2B accounts go on allocation from day four; recovery curve reaches 80 percent supply by week five. I will give you customer-specific dates by end of day.',
            zh: '分层作答：零售渠道九天内不受影响；B2B 客户从第四天起按配给；恢复曲线第五周回到 80% 供给。下班前我给你按客户的具体日期。',
            quality: 'best',
            feedback: '水位、配给、恢复曲线三层递进+承诺交付时间，把咄咄逼人的开场接成了指挥权。',
          },
          {
            en: 'Soon. The team is working around the clock.',
            zh: '很快。团队在日夜赶工。',
            quality: 'ok',
            feedback: '努力值得尊重，但"很快"无法转述给客户；VP 需要的是日期和梯度。',
          },
          {
            en: 'Tell them nothing until we know more. Silence avoids panic.',
            zh: '在弄清之前什么都别告诉他们。沉默避免恐慌。',
            quality: 'weak',
            feedback: '客户的恐慌正来自信息真空；你不说，竞争对手会替你说。',
          },
        ],
        speechTip: 'allocation 读 /ˌæ-lə-ˈkeɪ-ʃən/；recovery curve 连读 /rɪ-ˈkʌ-və-ri-kɜːv/。',
      },
      {
        system: {
          en: 'One fire stopped our entire line. This is a sourcing failure, not bad luck. Own it.',
          zh: '一场火停了我们整条产线。这是采购架构的失败，不是运气差。认下来。',
        },
        choices: [
          {
            en: 'Owned: single-sourcing was my 2023 cost decision, documented with the savings. The fix started this morning — dual-source RFP issued, and an eight-week interim contract with their competitor, gated on sample validation.',
            zh: '我认：单一供应是我 2023 年的成本决策，节资金额有据可查。解法今早已启动——双源 RFP 已发出，与竞对的八周过渡合同谈定，以样品验证为放行门槛。',
            quality: 'best',
            feedback: '认账认到具体决策+当天的行动清单，危机里的问责环节到此为止、直奔复产。',
          },
          {
            en: 'Who could predict a fire? This was unforeseeable.',
            zh: '谁能预测火灾？这不可预见。',
            quality: 'ok',
            feedback: '火灾不可预测，但单一来源的风险完全可预测；这句话把讨论拖进无谓的责任辩论。',
          },
          {
            en: 'If sales had not pushed for the cost target, we would have dual sources.',
            zh: '要是销售没有强推成本目标，我们早就双源了。',
            quality: 'weak',
            feedback: '在应急会上反咬盟友，战时指挥权当场瓦解；责任可以复盘，但要在战后。',
          },
        ],
        speechTip: 'RFP 读 /ɑːr-ef-ˈpiː/；interim 读 /ˈɪn-tər-ɪm/。',
      },
      {
        system: {
          en: 'The alternative supplier — timeline, with dates, not adjectives.',
          zh: '替代供应商——要日期，不要形容词。',
        },
        choices: [
          {
            en: 'Samples arrive Thursday, validation completes day five, pilot batch ships day twelve, ramp to full volume across three weeks. Capacity is reserved with a penalty clause for late delivery.',
            zh: '样品周四到，第五天完成验证，第十二天小批出货，三周内爬坡到全量。产能已预订，附延迟交付的违约金条款。',
            quality: 'best',
            feedback: '每个节点有日期、整条链有兜底条款，形容词零出现——这正是"要日期不要形容词"的满分答卷。',
          },
          {
            en: 'Approximately two weeks, if validation goes smoothly.',
            zh: '大概两周，如果验证顺利的话。',
            quality: 'ok',
            feedback: '有数字但没节点；"如果顺利"是危机沟通里的禁词，要的是里程碑不是祈祷。',
          },
          {
            en: 'As soon as possible. Supply chains are unpredictable.',
            zh: '尽快。供应链就是不可预测的。',
            quality: 'weak',
            feedback: '"尽快"在应急会上等于零信息；不可预测的行业才更需要可预测的应对。',
          },
        ],
        speechTip: 'pilot batch 连读 /ˈpaɪ-lət-bɑːtʃ/；ramp 读 /ræmp/。',
      },
      {
        system: {
          en: 'Customer announcements: do we pre-announce the delay or wait for confirmed dates?',
          zh: '客户公告：我们提前宣布延期，还是等日期确认再说？',
        },
        choices: [
          {
            en: 'Pre-announce with ranges, not promises: new ship windows by account, a remedy for each tier, delivered personally by the account leads — template through legal by noon.',
            zh: '带区间提前宣布，不作单点承诺：按客户新发货窗口、每层配一项补救措施，由客户经理当面送达——法务中午前过完模板。',
            quality: 'best',
            feedback: '区间+补救+高层亲自递送+法务背书，主动披露的全部要件一次配齐。',
          },
          {
            en: 'Let us wait two days for firmer numbers.',
            zh: '等两天，数字更实一点再说。',
            quality: 'ok',
            feedback: '两天窗口期内客户会自行得出最坏结论；早一天通知，信用就少扣一天。',
          },
          {
            en: 'Customers read the news anyway. Why duplicate it?',
            zh: '客户反正会看到新闻。何必重复？',
            quality: 'weak',
            feedback: '新闻里没有补救措施和客户专属日期；官方通知的价值恰恰是新闻给不了的那部分。',
          },
        ],
        speechTip: 'ship window 连读 /ˈʃɪp-ˈwɪn-dəʊ/；remedy 读 /ˈre-mə-di/。',
      },
      {
        system: {
          en: 'The board meets tonight and wants a number. What does this crisis cost?',
          zh: '董事会今晚开会要数字。这次危机的代价是多少？',
        },
        choices: [
          {
            en: 'Three buckets, confidence-weighted: expedite and interim supply 1.2 million, high certainty; contractual penalties 300 to 600 thousand, medium; revenue slip 2 to 4 million, low until orders cancel or delay. Insurance claim opens tomorrow.',
            zh: '三桶分账、按置信度加权：加急与过渡采购 120 万，高确定；合同违约金 30 到 60 万，中；收入滑移 200 到 400 万，低置信——取决于订单取消或延后。保险索赔明早启动。',
            quality: 'best',
            feedback: '分桶+置信度+触发条件，董事会拿到的是风险全景而不是一个会被追问穿的单点数字。',
          },
          {
            en: 'Roughly two million. Give or take.',
            zh: '大概 200 万。上下浮动吧。',
            quality: 'ok',
            feedback: '单点数字经不起第一轮追问；分桶加置信度才能在会议室里存活。',
          },
          {
            en: 'Cost is not the point right now. Focus on recovery.',
            zh: '现在不是谈成本的时候。先聚焦恢复。',
            quality: 'weak',
            feedback: '拒绝给数等于把定价权交给别人猜；应急与算账从来是同一场会议的两条腿。',
          },
        ],
        speechTip: 'expedite 读 /ˈek-spi-daɪt/；confidence-weighted 连读 /ˈkɒn-fɪ-dəns-ˈweɪ-tɪd/。',
      },
      {
        system: {
          en: 'Fine. Daily 8:30 standup, one slide, no essays. What will that slide say?',
          zh: '行。每天 8:30 例会，一页片子，别写作文。这页片子放什么？',
        },
        choices: [
          {
            en: 'Three lines only: coverage days remaining, recovery percent against the curve, and at-risk accounts with owner initials. One dashboard, one source of truth, no side spreadsheets.',
            zh: '只放三行：剩余库存天数、对照恢复曲线的进度百分比、风险客户名单加负责人缩写。一个仪表盘、一个事实源，禁止私设表格。',
            quality: 'best',
            feedback: '把例会承诺直接设计成可交付物，并顺手消灭多版本数据的内耗——战时纪律的具体模样。',
          },
          {
            en: 'A status update. I will prepare something each morning.',
            zh: '状态更新。我每天早上准备一份。',
            quality: 'ok',
            feedback: '承诺有了但格式未定；一页三行的结构当场定死，例会才不会膨胀成汇报剧。',
          },
          {
            en: 'Daily slides are theater. You will get my weekly summary.',
            zh: '每天做片子是表演。你们会拿到我的周报。',
            quality: 'weak',
            feedback: '在危机节奏里坚持周报，等于让指挥链失明五天；格式可以简化，频率不能讨价。',
          },
        ],
        speechTip: 'standup 读 /ˈstænd-ʌp/；dashboard 读 /ˈdæʃ-bɔːd/。',
      },
    ],
    completion: {
      en: 'Water level reported, decision owned, dates promised, cost bucketed — the war room ran on facts, and facts travel fast.',
      zh: '水位先报、决策认领、日期承诺、成本分桶——应急会靠事实运转，而事实跑得最快。',
    },
  },
  {
    id: 'c1-exec-retention',
    level: 'C1',
    category: '职场',
    title: 'Executive Counter-Offer',
    titleZh: '高管挽留谈判',
    minutes: 9,
    intro: {
      en: 'Your CTO — the architect of everything the company runs on — has resigned. Tonight you have one meeting to build a counter-offer that is actually worth staying for.',
      zh: '你的 CTO——公司整套体系的总设计师——辞职了。今晚你有一次会议的机会，去构建一份真正值得留下的反报价。',
    },
    roles: {
      system: { name: 'CTO', nameZh: '首席技术官' },
      user: { name: 'CEO', nameZh: '首席执行官' },
    },
    tips: [
      '挽留先听再报价：先弄清对方的 offer 解决了什么我们没给的。',
      'Counter-offer 不止钱：范围、汇报线、股权、团队留任，四件可重组。',
      '给决策时限但保持尊重；无论去留，桥不能烧。',
    ],
    keyPhrases: [
      { en: 'Before I counter, tell me what the offer fixes.', zh: '在我反报价之前，告诉我那份 offer 解决了什么。' },
      { en: 'Let us agree on checkpoints, not promises.', zh: '我们约定检查点，而不是许诺。' },
      { en: 'Whatever you decide, this door does not close.', zh: '无论你怎么决定，这扇门不会关上。' },
    ],
    turns: [
      {
        system: {
          en: 'I have accepted an offer elsewhere. I wanted you to hear it from me before the board does.',
          zh: '我已经接受了另一家的 offer。我想让你在董事会之前从我这里听到。',
        },
        choices: [
          {
            en: 'Thank you for the heads-up — it says a lot about you. Before I counter anything, tell me what their offer fixes that we did not.',
            zh: '谢谢你提前告知——这很能说明你是什么人。在我给出任何反报价之前，先告诉我：他们的 offer 修复了我们没修好的什么。',
            quality: 'best',
            feedback: '先谢诚意、后问动机，把挽留从价格战拉回需求诊断；直接砸钱是挽留的下策。',
          },
          {
            en: 'Whatever they offered, I will beat it. Name the number.',
            zh: '不管他们给了什么，我都能盖过。报个数吧。',
            quality: 'ok',
            feedback: '溢价能买到时间，买不到留下来的理由；没诊断先开价，十有八九还是走。',
          },
          {
            en: 'After everything this company has given you?',
            zh: '这家公司给了你这么多，你就这样？',
            quality: 'weak',
            feedback: '愧疚留不住高管，只会加速关系的闭合；要让对方走的时候记得你的好，而不是你的怨。',
          },
        ],
        speechTip: 'counter 读 /ˈkaʊn-tə/；heads-up 连读 /ˈhedz-ʌp/。',
      },
      {
        system: {
          en: 'Honestly? Scope. Since the reorg I sign purchase orders and unblock VPN tickets. The title is Chief Technology Officer; the job is senior IT admin.',
          zh: '说实话？是职责范围。重组之后我签采购单、解 VPN 工单。头衔是首席技术官，干的活是高级 IT 管理。',
        },
        choices: [
          {
            en: 'That reorg was my call and it over-corrected — I own that. I propose a written CTO charter: strategy and platform ownership back to you, board seat on the tech council, and I take the ops tickets to a COO search.',
            zh: '那次重组是我拍板且矫枉过正——这个错我认。我提议一份书面 CTO 章程：战略与平台所有权归还给你，技术委员会设董事会席位，运营工单交给 COO 招聘流程。',
            quality: 'best',
            feedback: '承认具体的组织失误+书面章程落地职责+亲自接走烂摊子，挽留的诚意长这个样子。',
          },
          {
            en: 'We can adjust your scope. More strategy, less admin.',
            zh: '我们可以调整你的职责。多点战略，少点事务。',
            quality: 'ok',
            feedback: '方向对但停在口头；对方被书面章程坑过一次，这次要看到白纸黑字。',
          },
          {
            en: 'Every executive carries some admin. It is part of the job.',
            zh: '每个高管都有些事务性工作。这是工作的一部分。',
            quality: 'weak',
            feedback: '用普遍性抹平具体不满，等于告诉对方"留下也是这样"；这句话说出口，挽留即告结束。',
          },
        ],
        speechTip: 'charter 读 /ˈtʃɑː-tə/；over-corrected 连读 /ˌəʊ-və-kə-ˈrek-tɪd/。',
      },
      {
        system: {
          en: 'The offer includes equity at two times my current upside. That is not a rounding error.',
          zh: '对方的 offer 给了相当于我现在两倍的股权上行空间。这不是可以忽略的零头。',
        },
        choices: [
          {
            en: 'Then let us match structure, not just size: a refresh grant now, plus performance-vested options tied to the IPO milestones you helped define. Show me their vesting schedule and we price it line by line.',
            zh: '那我们对齐结构而不只是数字：现在补发一笔授予，再加与你亲手定义的 IPO 里程碑挂钩的绩效归属期权。把他们的归属时间表给我，我们逐行对价。',
            quality: 'best',
            feedback: '用结构对结构、逐行比价，既回应了数量差距又发挥了在位者的信息优势。',
          },
          {
            en: 'Equity is complicated. I will ask the board to review it.',
            zh: '股权的事很复杂。我会请董事会研究。',
            quality: 'ok',
            feedback: '把球踢给流程等于把人踢给对手；今晚的会议就是来定价的。',
          },
          {
            en: 'I promise you will be rich here too, somehow.',
            zh: '我保证你在这里也会富起来，总有办法。',
            quality: 'weak',
            feedback: '无数字无结构无机制的"保证"，在两倍上行空间面前连背景音都算不上。',
          },
        ],
        speechTip: 'refresh grant 连读 /rɪ-ˈfreʃ-ɡrɑːnt/；vesting 读 /ˈves-tɪŋ/。',
      },
      {
        system: {
          en: 'One more thing you should know: three of my senior engineers are interviewing too. If I go, they follow within a quarter.',
          zh: '还有件事你必须知道：我手下三名资深工程师也在面试。我若离开，他们一季之内会跟进。',
        },
        choices: [
          {
            en: 'Then the retention plan cannot be a secret HR exercise — you co-design it: career maps for the three, salary band review this quarter, and your name on the proposal. Their staying is your legacy either way.',
            zh: '那留人计划就不能是 HR 的秘密作业——由你共同设计：三人的职业地图、本季度的薪酬带宽复核、提案上署你的名。无论去留，留住他们都是你的遗产。',
            quality: 'best',
            feedback: '把留人从"挽留你"升级成"授权你"，既解团队危机又回应了职责诉求——一句两得。',
          },
          {
            en: 'HR will handle retention. Focus on your decision.',
            zh: '留人让 HR 处理。你专心做决定。',
            quality: 'ok',
            feedback: '把对方最关心的团队剥离出去单独处理，恰好错过了最能打动他的那部分。',
          },
          {
            en: 'Tell them interviewing elsewhere is disloyal.',
            zh: '告诉他们出去面试就是不忠诚。',
            quality: 'weak',
            feedback: '命令忠诚从来不产出忠诚；面试市场上的人，需要的是市场上的条件。',
          },
        ],
        speechTip: 'salary band 连读 /ˈsæ-lə-ri-bænd/；legacy 读 /ˈle-ɡə-si/。',
      },
      {
        system: {
          en: 'And if I stay, and in six months nothing has actually changed?',
          zh: '如果我留下了，六个月后一切照旧呢？',
        },
        choices: [
          {
            en: 'Then we pre-agree the evidence: checkpoints at 90 and 180 days, each with named deliverables — charter signed, COO hired, platform decisions chaired by you. Miss them, and we both accept a graceful exit.',
            zh: '那我们预先约定证据：90 天和 180 天两个检查点，各有具名交付物——章程签署、COO 到岗、平台决策由你主持。做不到，双方都接受体面分手。',
            quality: 'best',
            feedback: '把信任拆成可验收的里程碑+预签体面退出条款，这是唯一能承接"万一"的承诺结构。',
          },
          {
            en: 'It will change. You have my word.',
            zh: '会变的。我向你保证。',
            quality: 'ok',
            feedback: '保证填不了六个月的不确定；对方刚被组织变动辜负过一次，这次要的是机制。',
          },
          {
            en: 'Do not plan the exit before the entrance.',
            zh: '别还没进门就盘算退路。',
            quality: 'weak',
            feedback: '要求对方裸信你的改革，自己却不接受任何约束；谈判桌上这种不对称活不过今晚。',
          },
        ],
        speechTip: 'checkpoint 读 /ˈtʃek-pɔɪnt/；graceful exit 连读 /ˈɡreɪs-fəl-ˈe-gzɪt/。',
      },
      {
        system: {
          en: 'I need to give the other company an answer tomorrow.',
          zh: '我明天必须给对方公司答复。',
        },
        choices: [
          {
            en: 'You will have our written offer tonight, checkpoints included. Call me tomorrow morning before you answer them — and whoever you choose, this door stays open.',
            zh: '今晚你就能拿到我们的书面报价，检查点包含在内。明早答复他们之前先给我打个电话——无论你选谁，这扇门都开着。',
            quality: 'best',
            feedback: '时限尊重+书面落地+无论去留的开放收尾，挽留谈成这样，输了交易也赢了关系。',
          },
          {
            en: 'Take your time. We can talk again next week.',
            zh: '慢慢考虑。我们下周再谈。',
            quality: 'ok',
            feedback: '对方明天就要答复别人；"慢慢考虑"等于把决定权拱手让给时间表。',
          },
          {
            en: 'Answer now, or the offer evaporates tonight.',
            zh: '现在答复，否则 offer 今晚蒸发。',
            quality: 'weak',
            feedback: '通牒对已拿 offer 的人毫无杠杆；高压只会替对手完成最后的说服。',
          },
        ],
        speechTip: 'evaporate 读 /ɪ-ˈvæ-pə-reɪt/；ultimatum 读 /ˌʌl-tɪ-ˈmeɪ-təm/。',
      },
    ],
    completion: {
      en: 'Scope restored, equity structured, team empowered, checkpoints agreed — a counter-offer built to be kept, not just to be accepted.',
      zh: '职责归还、股权对齐、团队授权、检查点约定——这份反报价是用来兑现的，不只是用来被接受的。',
    },
  },
  {
    id: 'c1-arbitration-prep',
    level: 'C1',
    category: '法律',
    title: 'Arbitration Strategy Session',
    titleZh: '国际仲裁准备会',
    minutes: 9,
    intro: {
      en: 'Hearing in Singapore, eight weeks out. You are general counsel; the barrister across the table stress-tests every position you intend to take — starting with the one you least want to discuss.',
      zh: '距离新加坡开庭还有八周。你是总法律顾问；对面的出庭大律师对你准备采取的每个立场做压力测试——从你最不想谈的那个开始。',
    },
    roles: {
      system: { name: 'Barrister', nameZh: '出庭大律师' },
      user: { name: 'General Counsel', nameZh: '总法律顾问' },
    },
    tips: [
      '准备三条线并进：程序管辖、实体论点、证人风险。',
      '每个论点配文件锚点：条款号、邮件日期、会议纪要。',
      '对己方最弱处先做压力测试，别指望对方手软。',
    ],
    keyPhrases: [
      { en: 'Our primary position is X; the fallback is Y.', zh: '我方主位是 X；备位是 Y。' },
      { en: 'Every assertion needs a document anchor.', zh: '每一项主张都要有文件锚点。' },
      { en: 'Let us attack our weakest point first.', zh: '先攻击我们最弱的一点。' },
    ],
    turns: [
      {
        system: {
          en: 'Contract says notices go by courier to a named address — yours went by email to a person who had left. Do we even have a dispute properly before the tribunal?',
          zh: '合同约定通知以快递寄送至指定地址——你们却用电邮发给一个已离职的人。这个争议在程序上到底成立吗？',
        },
        choices: [
          {
            en: 'Primary position is substantial compliance: the email reached their in-house counsel who replied on the merits within days. Fallback is estoppel — they negotiated for six weeks without raising the defect. Clause 14 stays a footnote, not a fork in the road.',
            zh: '主位主张实质合规：邮件送达了对方法务，对方数日内就实体问题回了函。备位是禁反言——他们协商六周从未提出该瑕疵。第 14 条只是脚注，不是岔路口。',
            quality: 'best',
            feedback: '主备两线+各自的事实锚点+把风险降格的结论，程序问题就该这么答。',
          },
          {
            en: 'They obviously knew about the dispute. Everyone knew.',
            zh: '他们显然知道争议。所有人都知道。',
            quality: 'ok',
            feedback: '直觉正确但没有法律构造；仲裁员要的是可援引的规则和事实链。',
          },
          {
            en: 'The notice clause is a technicality. Focus on the real case.',
            zh: '通知条款只是技术细节。聚焦真正的案子。',
            quality: 'weak',
            feedback: '程序瑕疵可以整案驳回——它不是技术细节，是案子的地基；跳过它等于裸奔进庭。',
          },
        ],
        speechTip: 'estoppel 读 /e-ˈstɒ-pəl/；tribunal 读 /traɪ-ˈbjuː-nəl/。',
      },
      {
        system: {
          en: 'Your damages theory is lost profits at eight times the contract value. Where does that number come from, and how exposed are we on it?',
          zh: '你们的损失理论是利润损失，金额是合同价值的八倍。这个数字从哪来，我们在这一点上敞口多大？',
        },
        choices: [
          {
            en: 'From a production model, and yes, it is our soft underbelly. We anchor foreseeability in their own 2024 expansion memo, and hold a restitution claim as the fallback. I want you to attack it harder than they will.',
            zh: '来自产能模型——没错，这是我们最软的下腹。可预见性锚定在他们自己 2024 年的扩张备忘录上，备位是不当得利返还请求。我要你比对方更狠地攻击它。',
            quality: 'best',
            feedback: '自认薄弱处+双保险构造+主动要求内部红队演练，八倍的数字才扛得住庭上第一轮质证。',
          },
          {
            en: 'The number is what we deserve. Their breach was serious.',
            zh: '这个数字是我们应得的。他们违约很严重。',
            quality: 'ok',
            feedback: '道德判断撑不起估值模型；仲裁庭问的是方法，不是情绪。',
          },
          {
            en: 'Eight times is aggressive, but that is negotiation.',
            zh: '八倍是激进策略，但谈判嘛。',
            quality: 'weak',
            feedback: '把仲裁当报价拍卖是致命误解；虚高的数字会连带损伤可信的损失项。',
          },
        ],
        speechTip: 'restitution 读 /ˌres-tɪ-ˈtjuː-ʃən/；foreseeability 读 /fə-ˌsiː-zə-ˈbɪ-lə-ti/。',
      },
      {
        system: {
          en: 'Your star witness wrote, in writing, "the delay is on us". Opposite counsel will frame the whole case around that line. Strategy?',
          zh: '你的关键证人在书面里写过"延误责任在我们"。对方律师会把整案围绕这句话来构建。策略？',
        },
        choices: [
          {
            en: 'No hiding it — we contextualize: the full paragraph refers to a specific delayed shipment, later cured. He testifies second, after our project-management records establish the pattern. And he gets witness-trained, hard.',
            zh: '不藏——做语境化：完整段落指的是某批后来已补救的延误货。他第二个出庭，此前我们的项目管理记录先立起整体图景。另外他必须接受严格的证人训练。',
            quality: 'best',
            feedback: '不毁灭证据、语境还原、出场顺序设计、训练补强——坏邮件的标准处置四件套。',
          },
          {
            en: 'We simply do not produce that email chain.',
            zh: '我们干脆不提交那封邮件链。',
            quality: 'ok',
            feedback: '披露义务之外，对方早已备份了它；藏起来被发现的损失是十倍的诚信折价。',
          },
          {
            en: 'We adjust the email metadata before disclosure.',
            zh: '披露前我们调整一下邮件的元数据。',
            quality: 'weak',
            feedback: '篡改证据是仲裁里的核弹级自毁；这一句话足以把可赢的案子变成惩罚性裁决。',
          },
        ],
        speechTip: 'contextualize 读 /kən-ˈtek-stʃu-ə-laɪz/；cured（已补救）读 /kjʊəd/。',
      },
      {
        system: {
          en: 'Uncomfortable one: opposing counsel hired your former general counsel as their damages expert. Raise a challenge, or absorb it?',
          zh: '令人不适的一条：对方聘了你们前总法律顾问担任损失专家证人。提出异议，还是消化它？',
        },
        choices: [
          {
            en: 'Absorb, unless his engagement breaches the confidentiality undertaking he signed — I am checking tonight. A challenge we might lose burns credibility better spent on evidence.',
            zh: '消化，除非他的聘用违反了他签过的保密承诺——我今晚核实。一个可能输掉的异议烧掉的可信度，不如省下来给证据用。',
            quality: 'best',
            feedback: '异议的价值计算先于情绪反应，并把唯一可能成立的路径（保密义务）查到实锤再动手。',
          },
          {
            en: 'It is obviously unfair. We will file a complaint immediately.',
            zh: '这显然不公平。我们立刻提交异议。',
            quality: 'ok',
            feedback: '愤慨不构成程序基础；无依据的异议被驳回后，你的每个后续异议都会被打折扣。',
          },
          {
            en: 'Let us hire our own former GC as a counter-expert.',
            zh: '那我们也聘一位前总法律顾问做反制专家。',
            quality: 'weak',
            feedback: '镜像报复不是策略，是把这场仲裁变成同行复仇展；专家的价值在方法，不在出身。',
          },
        ],
        speechTip: 'undertaking 读 /ˌʌn-də-ˈteɪ-kɪŋ/；credibility 读 /ˌkre-də-ˈbɪ-lə-ti/。',
      },
      {
        system: {
          en: 'Would you like a settlement window before the hearing, or is winning the whole plan?',
          zh: '开庭前要不要一个和解窗口？还是说赢就是全部计划？',
        },
        choices: [
          {
            en: 'A window, yes — without-prejudice offer calibrated to our litigation risk, with a decision matrix pre-agreed with the board so the deadline does not outpace authority. Winning is plan A; settlement is plan A arriving earlier.',
            zh: '要窗口——不损害权利报价按我们的诉讼风险校准，并与董事会预先约定决策矩阵，免得时限跑赢授权。赢是 A 计划；和解是提前到达的 A 计划。',
            quality: 'best',
            feedback: '和解被包装成主策略的提速版，加上授权矩阵保住程序纪律——这就是成熟法务的姿势。',
          },
          {
            en: 'We are confident. We will win, so no settlement.',
            zh: '我们很有信心。会赢的，所以不和解。',
            quality: 'ok',
            feedback: '信心不是风控；八倍索赔 + 程序瑕疵两个变量，任何单独一项都可能翻转。',
          },
          {
            en: 'Settling means weakness. Never offer first.',
            zh: '和解就是示弱。永远别先出价。',
            quality: 'weak',
            feedback: '把和解污名化的公司常在裁决里拿到更差的数字；谈判窗口是风险管理工具，不是道德测试。',
          },
        ],
        speechTip: 'without-prejudice 连读 /wɪ-ˈðaʊt-ˈpre-dʒu-dɪs/；calibrate 读 /ˈkæ-lɪ-breɪt/。',
      },
      {
        system: {
          en: 'Then brief me by Friday: chronology, document map, witness matrix. What exactly will I receive?',
          zh: '那周五前给我：大事记、文件地图、证人矩阵。我具体会收到什么？',
        },
        choices: [
          {
            en: 'Three deliverables, each with an owner and date: a dated chronology linking every key fact to its exhibit, a document map weighted by evidential value, and a witness matrix scoring each witness on knowledge, risk, and availability.',
            zh: '三份交付物，各有负责人和日期：一份标注日期并把每个关键事实关联到证物编号的大事记；一份按证据价值加权的文件地图；一份按知情度、风险度、可用度给每位证人打分的矩阵。',
            quality: 'best',
            feedback: '交付物定义到字段级+责任到人+时间到日，准备会的收尾就该是这样可验收的。',
          },
          {
            en: 'I will send you our files on Friday.',
            zh: '我周五把我们的文件发给你。',
            quality: 'ok',
            feedback: '文件堆不是地图；大律师要的是消化过的结构，不是原材料。',
          },
          {
            en: 'Everything is in the data room. Explore freely.',
            zh: '所有东西都在数据室里。请随意查阅。',
            quality: 'weak',
            feedback: '让外部律师自费在数据室里淘金，时间账和代理账都会翻倍；组织信息是你作为客户的一半工作。',
          },
        ],
        speechTip: 'chronology 读 /krə-ˈnɒ-lə-dʒi/；exhibit 读 /ɪɡ-ˈzɪ-bɪt/。',
      },
    ],
    completion: {
      en: 'Jurisdiction defended twice over, damages hedged, the worst email defused, and the exit priced — eight weeks out, the case is already half-tried.',
      zh: '管辖双线设防、损失对冲到位、最坏的邮件已拆引信、退出已定价——距开庭八周，案子已经赢了一半。',
    },
  },

  {
    id: 'c1-ipo-roadshow',
    level: 'C1',
    category: '职场',
    minutes: 10,
    title: 'Pricing the Story',
    titleZh: 'IPO 路演分析师问答',
    intro: {
      en: 'Two weeks before pricing, you face a closed-door analyst session. Every question is a price signal; every dodge is a discount.',
      zh: '定价前两周，你面对一场闭门分析师问答。每个问题都是价格信号，每次闪躲都是折价。',
    },
    roles: {
      system: { name: 'Sell-side Analyst', nameZh: '卖方分析师' },
      user: { name: 'CFO', nameZh: '首席财务官' },
    },
    tips: [
      '每答必挂锚：数字+期间+口径',
      '不评论定价，把问题转回基本面',
      '对假设性情景给出框架而非承诺',
    ],
    keyPhrases: [
      { en: 'Let me frame the answer around the underlying fundamentals.', zh: '让我把答案落到基本面框架上。' },
      { en: 'That\'s a scenario we\'ve stress-tested; here\'s the sensitivity.', zh: '这个情景我们做过压力测试，敏感性如下。' },
      { en: 'Use of proceeds stays as filed: 60% capacity, 25% debt, 15% reserve.', zh: '募资用途与招股书一致：60% 产能、25% 还债、15% 备用。' },
    ],
    turns: [
      {
        system: {
          en: 'Let\'s start where the model struggles — your revenue growth decelerates from 40% to 18% over the forecast window. What\'s the durable rate in your own view?',
          zh: '从模型最难的地方开始——预测期内你们的营收增速从 40% 放缓到 18%。你们自己认为可持续的增速是多少？',
        },
        choices: [
          {
            en: 'We frame durability on contracted backlog, not trend lines: 78% of the \'27 revenue is under multi-year contracts, which puts the durable core near the low twenties with upside from renewals.',
            zh: '我们以在手合同而非趋势线定义可持续性：27 年营收的 78% 来自多年期合同，可持续核心增速接近 20% 出头，续约带来上行。',
            quality: 'best',
            feedback: '用合同结构支撑增速论断，把"减速叙事"改写成"确定性叙事"。',
          },
          {
            en: 'Growth will stabilize in the high teens to low twenties.',
            zh: '增速会稳定在 18% 到 20% 出头。',
            quality: 'ok',
            feedback: '区间合理但没有结构性依据，分析师只能自行折价。',
          },
          {
            en: 'We are confident growth will remain strong.',
            zh: '我们有信心增长保持强劲。',
            quality: 'weak',
            feedback: '信心不是数据，这句话在路演里等于自动降一档。',
          },
        ],
        speechTip: 'decelerate 读 /dɪ-ˈse-lə-reɪt/；backlog 读 /ˈbæk-lɒg/。',
      },
      {
        system: {
          en: 'On margins — you guide 24% operating at IPO, but every peer who scaled this fast diluted 600 basis points. Why are you different?',
          zh: '利润率方面——你们上市指引营业利润率 24%，但每个扩张这么快的同行都稀释了 600 个基点。凭什么你们不同？',
        },
        choices: [
          {
            en: 'Two structural differences: we own our fulfillment stack, which peers rent, and 62% of new bookings land on existing infrastructure — so incremental gross margin is 71%, not the mid-50s you see in the peer set.',
            zh: '两点结构性差异：履约体系自持而非租用，且 62% 的新增订单落在既有基础设施上——增量毛利率 71%，而不是同业中位 55% 左右。',
            quality: 'best',
            feedback: '拆出成本结构差异+增量口径，把"同业类比"直接拆桥。',
          },
          {
            en: 'We have better cost discipline than the peers you mention.',
            zh: '我们的成本纪律比您提到的同业更好。',
            quality: 'ok',
            feedback: '自评式回答没有口径，分析师会把同行曲线原样套在你身上。',
          },
          {
            en: 'Peer comparisons are never fully fair.',
            zh: '同业比较从来都不完全公平。',
            quality: 'weak',
            feedback: '否定比较框架却不给出自己的框架，等于让对手的模型说了算。',
          },
        ],
        speechTip: 'dilute 读 /daɪ-ˈluːt/；basis points 读 /ˈbeɪ-sɪs-pɔɪnts/。',
      },
      {
        system: {
          en: 'Use of proceeds shows 15% "general corporate purposes" — the vaguest bucket. What sits inside it?',
          zh: '募资用途里 15% 是"一般公司用途"——最模糊的一个桶。里面具体是什么？',
        },
        choices: [
          {
            en: 'Defined inside the bucket: regulatory capital buffers for two pending licenses and pre-funded land options for a third site. Both are in the drafters\' notes, and we\'ll attach a sub-schedule at pricing.',
            zh: '这个桶里是明确项：两份待批牌照的监管资本缓冲，以及第三处选址的预付土地期权。招股书起草附注里都有，定价时会附明细表。',
            quality: 'best',
            feedback: '把"模糊桶"拆成两个有出处的用途，还给了披露升级的时间点。',
          },
          {
            en: 'It covers general needs, like working capital.',
            zh: '涵盖一般性需求，比如运营资金。',
            quality: 'ok',
            feedback: '"一般性"正是分析师要攻击的词，回答完 bucket 反而显得更模糊。',
          },
          {
            en: 'We keep some flexibility, as every issuer does.',
            zh: '我们保留一些灵活性，每个发行人都这样。',
            quality: 'weak',
            feedback: '用惯例当挡箭牌，路演里惯例=没有答案。',
          },
        ],
        speechTip: 'proceeds 读 /ˈprəʊ-siːdz/；bucket 读 /ˈbʌ-kɪt/。',
      },
      {
        system: {
          en: 'Hypothetically — if the anchor pulls out during book-building, does pricing hold?',
          zh: '假设一下——如果锚定投资人在簿记建档期间退出，定价还能守住吗？',
        },
        choices: [
          {
            en: 'Hypotheticals aren\'t ours to comment on, but the framework is public: the deal sizes to 1.3x free float demand before we touch the band. That discipline doesn\'t depend on any single anchor.',
            zh: '假设情景不是我们评论的范围，但框架是公开的：需求达到自由流通盘 1.3 倍之前不动区间。这个纪律不依赖任何单一锚定投资人。',
            quality: 'best',
            feedback: '拒绝假设+转向公开框架，既守住合规线又给出机制答案。',
          },
          {
            en: 'We are confident in the order book.',
            zh: '我们对订单簿有信心。',
            quality: 'ok',
            feedback: '信心表态不能替代机制说明，追问他还会问。',
          },
          {
            en: 'The anchor will not pull out, we spoke yesterday.',
            zh: '锚定不会退出，我们昨天通过话。',
            quality: 'weak',
            feedback: '披露私下沟通在路演里是合规事故，分析师会当场记下来。',
          },
        ],
        speechTip: 'book-building 读 /bʊk-ˈbɪl-dɪŋ/；anchor investor 读 /ˈæŋ-kə-ɪn-ˈves-tə/。',
      },
      {
        system: {
          en: 'Lock-up is 180 days. Day 181, early holders sit on 40% paper gains. What stops a wave?',
          zh: '锁定期 180 天。第 181 天，早期股东账面浮盈 40%。靠什么防止抛售潮？',
        },
        choices: [
          {
            en: 'Three structural dampers: founders\' staged releases tied to milestones, a 12% employee pool vested quarterly, and we\'ve pre-registered a buyback mandate sized to cover two months of average volume.',
            zh: '三重结构缓冲：创始人分阶段解禁挂钩里程碑，12% 员工池按季度归属，另外我们已预登记回购授权，规模可覆盖两个月均量。',
            quality: 'best',
            feedback: '把"解禁恐慌"提前拆成三个机制，每个都带数字，这是 CFO 该有的答法。',
          },
          {
            en: 'Our fundamentals should support the price after lock-up.',
            zh: '解禁后基本面会支撑股价。',
            quality: 'ok',
            feedback: '基本面论点没错，但没有机制回答，分析师的模型里仍是抛压缺口。',
          },
          {
            en: 'Holders understand long-term value.',
            zh: '股东都理解长期价值。',
            quality: 'weak',
            feedback: '用愿景回答流动性问题，等于承认没有准备。',
          },
        ],
        speechTip: 'lock-up 读 /ˈlɒk-ʌp/；vested 读 /ˈves-tɪd/；mandate 读 /ˈmæn-deɪt/。',
      },
      {
        system: {
          en: 'Last one — at what price does this deal stop making sense to you?',
          zh: '最后一个问题——价格到多少，这笔交易对你来说就不再值得做？',
        },
        choices: [
          {
            en: 'We don\'t price the deal, the book does. Our job is a clean story and clean numbers; if the book disagrees, we have the scale to wait a quarter. Quality of register matters more than the last basis point.',
            zh: '定价是订单簿的事，不是我们的事。我们的职责是干净的故事和干净的数字；如果市场不认可，我们有体量等一个季度。股东名册的质量比最后一个基点重要。',
            quality: 'best',
            feedback: '拒绝接定价问题+给出"可以等"的底气，这是路演压轴最稳的收法。',
          },
          {
            en: 'We have a fair range in mind, obviously.',
            zh: '我们心里当然有一个合理区间。',
            quality: 'ok',
            feedback: '"当然有"三个字没有信息量，还显得防备。',
          },
          {
            en: 'Any price above zero makes sense.',
            zh: '只要高于零都合理。',
            quality: 'weak',
            feedback: '玩笑在定价问答里是折价信号，分析师会原句引用。',
          },
        ],
        speechTip: 'register 读 /ˈre-dʒɪ-stə/；basis point 读 /ˈbeɪ-sɪs-pɔɪnt/。',
      },
    ],
    completion: {
      en: 'Backlog framed, margins de-risked, proceeds decoded, lock-up dampers on the table — the story prices itself, not you.',
      zh: '合同支撑增速、利润率拆解风险、募资用途解码、解禁机制摆上台面——让市场为故事定价，而不是你。',
    },
  },
  {
    id: 'c1-antitrust-hearing',
    level: 'C1',
    category: '法律',
    minutes: 10,
    title: 'Twenty Minutes Before the Panel',
    titleZh: '反垄断听证准备',
    intro: {
      en: 'The competition authority alleges your bundling forecloses rivals. In three weeks you testify publicly. The counsel across the table runs you through the worst twenty minutes you\'ll face.',
      zh: '竞争监管指控你方搭售行为排挤竞争对手。三周后你将公开作证。对面的律师用你最难受的二十分钟做预演。',
    },
    roles: {
      system: { name: 'Hearing Counsel', nameZh: '听证律师' },
      user: { name: 'CEO', nameZh: '首席执行官' },
    },
    tips: [
      '市场界定是战场：先定义再辩护',
      '每个指控对应一个可引用的数据口径',
      '救济方案主动给，别等听证会逼出来',
    ],
    keyPhrases: [
      { en: 'The relevant market is narrower than alleged.', zh: '相关市场界定比指控的更窄。' },
      { en: 'Bundling is standard practice across the industry at these price points.', zh: '在该价位段，搭售是全行业通行做法。' },
      { en: 'We propose remedies that are verifiable, not promises.', zh: '我们提出的是可验证的救济，不是承诺。' },
    ],
    turns: [
      {
        system: {
          en: 'The allegation says you bundled the scheduler with the payment module and cut rivals off the API. Your opening line on the day?',
          zh: '指控称你方把排班产品与支付模块捆绑，并切断对手的 API 访问。听证当天的开场立场是什么？',
        },
        choices: [
          {
            en: 'Market definition first: the authority bundles "scheduling software" with "vertical workflow suites" — but procurement records show buyers evaluate us against standalone schedulers. Get the market right and half the foreclosure math collapses.',
            zh: '先打市场界定：监管把"排班软件"和"垂直工作流套件"归为一个市场——但采购记录显示买家是拿我们和独立排班产品对比的。市场界定对了，排挤计算就塌一半。',
            quality: 'best',
            feedback: '开场就抢市场界定主战场，用采购记录这种第三方证据说话。',
          },
          {
            en: 'We will deny the bundling allegations.',
            zh: '我们会否认搭售指控。',
            quality: 'ok',
            feedback: '否认是立场不是论点，听证席要的是可检验的框架。',
          },
          {
            en: 'We are friends to all competitors.',
            zh: '我们与所有竞争对手都是朋友。',
            quality: 'weak',
            feedback: '口号式开场在反垄断听证里是减分项，显得回避实质。',
          },
        ],
        speechTip: 'foreclosure 读 /fɔː-ˈkləʊ-ʒə/；allegation 读 /ˌæ-lɪ-ˈgeɪ-ʃən/。',
      },
      {
        system: {
          en: 'Procurement records are your friend, but the API cutoff is documented — three rivals lost access in one quarter. Explain the coincidence.',
          zh: '采购记录对你有利，但 API 断供有据可查——一个季度内三家对手失去访问权。解释一下这个"巧合"。',
        },
        choices: [
          {
            en: 'The quarter saw a security-architecture migration; access was suspended for every account failing the new OAuth audit, including two non-competing tenants. Rivals were reinstated within weeks — the timestamps are in our disclosure pack.',
            zh: '那个季度我们在做安全架构迁移，所有未通过新 OAuth 审计的账户都被暂停访问，包括两个不构成竞争的客户。对手数周内即恢复——时间戳在披露材料包里。',
            quality: 'best',
            feedback: '中性原因+覆盖面证据+恢复时间戳，把"定向排挤"改写成"无差别合规"。',
          },
          {
            en: 'There was a technical reason for the cutoffs.',
            zh: '断开有技术原因。',
            quality: 'ok',
            feedback: '方向对但没有可比对证据，律师会用"恰好都是对手"反击。',
          },
          {
            en: 'Rivals violated our terms.',
            zh: '是对手违反了我们的条款。',
            quality: 'weak',
            feedback: '指责对方违约需要逐条证据，空口陈述在听证里撑不住三分钟。',
          },
        ],
        speechTip: 'cutoff 读 /ˈkʌt-ɒf/；OAuth 读 /ˈəʊ-ɔːθ/；reinstated 读 /ˌriː-ɪn-ˈsteɪ-tɪd/。',
      },
      {
        system: {
          en: 'Bundling discounts — 20% off when the payment module is included. Economists call that exclusionary at your share.',
          zh: '搭售折扣——含支付模块立减 20%。经济学家认为以你们的市场份额这构成排挤。',
        },
        choices: [
          {
            en: 'At our share of the narrowly-defined market, the same discount structure is standard across three listed peers — and our own bundles are priced above the standalone sum in two tiers, which cuts against foreclosure logic.',
            zh: '在狭义界定的市场里，三家上市同行有同样的折扣结构——且我们有两档套餐定价高于单品之和，这本身就与排挤逻辑相悖。',
            quality: 'best',
            feedback: '行业对标+自家反例，把经济学专家的"排挤"模型变成需要修正的假设。',
          },
          {
            en: 'Our discounts are reasonable and common.',
            zh: '我们的折扣合理且常见。',
            quality: 'ok',
            feedback: '"常见"需要逐家列举，没有对标表就是一句话声明。',
          },
          {
            en: 'We can price however we like.',
            zh: '我们想怎么定价就怎么定价。',
            quality: 'weak',
            feedback: '定价自由在支配地位认定后是受约束的，这句会被引述成傲慢。',
          },
        ],
        speechTip: 'exclusionary 读 /ɪk-ˈskluː-ʒə-nə-ri/；peers 读 /pɪəz/。',
      },
      {
        system: {
          en: 'The panel will ask for remedies. What do you put on the table before they dictate one?',
          zh: '听证团会要求救济方案。在他们指定之前，你主动摆出什么？',
        },
        choices: [
          {
            en: 'A verifiable package: unbundled pricing published within 30 days, an API compatibility pledge with independent annual audit, and a complaints channel reporting to the authority quarterly.',
            zh: '可验证的一揽子方案：30 天内公布拆分定价，API 兼容承诺加独立年度审计，投诉渠道按季度向监管报告。',
            quality: 'best',
            feedback: '主动给出可验证救济，把听证从"审判"变成"接受整改"，主动权换了手。',
          },
          {
            en: 'We will cooperate with any remedy the authority designs.',
            zh: '我们会配合监管设计的任何救济。',
            quality: 'ok',
            feedback: '全盘配合显得没有主张，救济细节不谈清楚落地时会被加码。',
          },
          {
            en: 'Remedies are premature before findings.',
            zh: '在认定结论前谈救济为时过早。',
            quality: 'weak',
            feedback: '拒谈救济会被解读为不认错，听证席的处罚倾向只会加重。',
          },
        ],
        speechTip: 'remedy 读 /ˈre-mə-di/；pledge 读 /pledʒ/。',
      },
      {
        system: {
          en: 'Your CFO will testify on the discount economics. What\'s the single question he should hope nobody asks?',
          zh: '你的 CFO 要就折扣经济学作证。他最希望没人问的问题是哪个？',
        },
        choices: [
          {
            en: '"Why did bundle attach rates jump 12 points the same quarter sales targets changed?" — we\'ve rebuilt that quarter\'s incentive scheme and will disclose the correction proactively on day one.',
            zh: '「为什么销售指标调整的那个季度，套餐搭售率跳升了 12 个百分点？」——我们已经重构了该季度的激励方案，并在听证第一天主动披露修正。',
            quality: 'best',
            feedback: '自曝最痛问题+已完成的整改，把对方最好的武器变成你方诚意的展品。',
          },
          {
            en: 'He is prepared for questions on discount data.',
            zh: '他已准备好应对折扣数据的提问。',
            quality: 'ok',
            feedback: '泛泛的"准备好了"在预演里没有价值，要具体到最危险的题目。',
          },
          {
            en: 'Nobody should ask about internal targets.',
            zh: '没人应该问内部指标。',
            quality: 'weak',
            feedback: '"不该问"在听证会上是最常被问的问题，回避只会放大它。',
          },
        ],
        speechTip: 'attach rate 读 /ə-ˈtætʃ-reɪt/；incentive scheme 连读 /ɪn-ˈsen-tɪv-skiːm/。',
      },
      {
        system: {
          en: 'Last pass: if the panel opens with the three rivals\' lost emails — the ones asking you to "keep them out" — what do you do in the first sixty seconds?',
          zh: '最后一轮：如果听证团开场就亮出三家对手被拒的邮件——那些要求你"把他们挡在外面"的邮件——前六十秒你怎么应对？',
        },
        choices: [
          {
            en: 'Acknowledge the language, contextualize it: one manager\'s phrasing, overruled by the access policy we already showed. Then hand up the reinstatement timeline. Sixty seconds, no defensiveness, facts forward.',
            zh: '承认措辞、给出语境：一位经理的表述，已被我们已出示的访问政策否决。随后递上恢复时间线。六十秒内，不辩护，事实先行。',
            quality: 'best',
            feedback: '坏邮件的处置范式：承认-语境-文件，六十秒节奏控制是听证作证的硬功夫。',
          },
          {
            en: 'We would explain those emails were internal jokes.',
            zh: '我们会解释那些邮件是内部玩笑。',
            quality: 'ok',
            feedback: '"玩笑"解释在监管面前几乎必然翻车，语境化要靠文件不靠形容词。',
          },
          {
            en: 'We dispute the authenticity of those emails.',
            zh: '我们质疑那些邮件的真实性。',
            quality: 'weak',
            feedback: '除非真有笔迹级证据，否认 authenticity 会把小事变成信誉危机。',
          },
        ],
        speechTip: 'contextualize 读 /kən-ˈtek-stʃu-ə-laɪz/；overruled 读 /ˌəʊ-və-ˈruːld/。',
      },
    ],
    completion: {
      en: 'Market defined, cutoff explained, remedies volunteered, the worst emails defused in sixty seconds — the panel now hears a policy story, not a scandal.',
      zh: '市场界定抢先、断供解释闭环、救济主动奉上、最坏的邮件六十秒拆弹——听证团听到的是治理故事，不是丑闻。',
    },
  },
  {
    id: 'c1-union-talks',
    level: 'C1',
    category: '职场',
    minutes: 10,
    title: 'Three Hundred and Forty Jobs',
    titleZh: '工厂关闭工会谈判',
    intro: {
      en: 'The legacy plant closes in nine months; 340 jobs go. You face the union across the table with a severance package and a transfer plan — neither finished without their input.',
      zh: '老厂九个月内关闭，340 个岗位消失。你带着遣散方案和转岗计划坐到工会对面——而这两样没有他们的参与都定不下来。',
    },
    roles: {
      system: { name: 'Union Negotiator', nameZh: '工会谈判代表' },
      user: { name: 'Plant Director', nameZh: '工厂总监' },
    },
    tips: [
      '先谈程序共识，再谈数字',
      '补偿方案的每个数字配一个可比案例',
      '转岗承诺要具体到人、日期与地点',
    ],
    keyPhrases: [
      { en: 'Process first: we agree on the timetable before the numbers.', zh: '程序先行：数字之前先就时间表达成一致。' },
      { en: 'The package is 1.4 times the statutory floor, benchmarked against the Harbury closure.', zh: '方案是法定下限的 1.4 倍，对标 Harbury 关厂案例。' },
      { en: 'Every displaced worker gets a named option, not a waiting list.', zh: '每位受影响员工拿到的是指名道姓的去向选项，不是排队名单。' },
    ],
    turns: [
      {
        system: {
          en: 'We\'ve read the announcement — nine months, 340 jobs. Before numbers: what process are you proposing, and who at board level answers for it?',
          zh: '公告我们读了——九个月，340 个岗位。数字之前先问：你提议什么流程，董事会层面谁对此负责？',
        },
        choices: [
          {
            en: 'Three-stage process: consultation on criteria this month, individual mappings next, then severance talks — and I personally own the timeline, reporting to the COO fortnightly. You get the same calendar I give the board.',
            zh: '三阶段流程：本月谈标准、下月谈个人匹配、然后谈遣散——时间线由我个人负责，每两周向 COO 汇报。你拿到的日程表和我给董事会的一样。',
            quality: 'best',
            feedback: '程序先行+责任到人+信息对等，谈判的信任底盘就此铺好。',
          },
          {
            en: 'We will follow the standard consultation process.',
            zh: '我们会走标准协商流程。',
            quality: 'ok',
            feedback: '标准流程没错，但没给责任人和对等的信息节奏，工会只能靠追问推进。',
          },
          {
            en: 'The decision is made, we\'re here to inform you.',
            zh: '决定已做出，我们来是通知你们的。',
            quality: 'weak',
            feedback: '关厂决定可以既定，但安置方案必须协商——"通知"姿态会让谈判当场破裂。',
          },
        ],
        speechTip: 'severance 读 /ˈse-vər-əns/；fortnightly 读 /ˈfɔːt-naɪt-li/。',
      },
      {
        system: {
          en: 'Fine. First fight then: the selection criteria. You\'ve listed "skills matrix and attendance". Attendance punishes the sick — we\'ll contest it.',
          zh: '好。第一个交锋点：遴选标准。你们列了"技能矩阵和出勤"。出勤惩罚的是病人——我们会反对到底。',
        },
        choices: [
          {
            en: 'Then let\'s split the matrix: skills and transferability stay weighted, attendance comes out, and in its place we add voluntary early-retirement priority — that answers fairness better than attendance ever did.',
            zh: '那就拆矩阵：技能与可转岗性保留权重，考勤剔除，替换为自愿提前退休优先权——在公平性上这比考勤强得多。',
            quality: 'best',
            feedback: '当场让步一项+替换方案，谈判从攻防转向共建，矩阵也更容易过审。',
          },
          {
            en: 'Attendance is only a small weight, we can discuss it.',
            zh: '考勤只占很小的权重，可以商量。',
            quality: 'ok',
            feedback: '守住考勤就要为 5% 的权重消耗整个会期，置换成本更低。',
          },
          {
            en: 'The matrix is final, take it or leave it.',
            zh: '矩阵是定稿，要么接受要么拉倒。',
            quality: 'weak',
            feedback: '"接受或拉倒"在集体谈判里等于邀请罢工投票。',
          },
        ],
        speechTip: 'transferability 读 /ˌtræns-fɜː-tə-ˈbɪ-lə-ti/；contest 读 /kən-ˈtest/。',
      },
      {
        system: {
          en: 'Severance: your draft is 1.1 times statutory. Meridian paid 1.6 when they closed. Why is ours cheaper?',
          zh: '遣散费：你们的草案是法定下限的 1.1 倍。Meridian 关厂时给到 1.6。为什么我们的更便宜？',
        },
        choices: [
          {
            en: 'Meridian closed with a going-concern sale, so their number includes retention payments — apples to oranges. Our like-for-like benchmark is Harbury at 1.35, and I\'ll put us at 1.4 plus retraining budget outside the package.',
            zh: 'Meridian 是带持续经营出售的关厂，他们的数字含留任补贴——不可比。同口径对标是 Harbury 的 1.35 倍，我方给 1.4 倍，培训预算另列在方案之外。',
            quality: 'best',
            feedback: '拆穿不可比案例+给出同口径对标+额外预算，数字战从对方的主场拉回你的主场。',
          },
          {
            en: 'Our number is within the usual market range.',
            zh: '我们的数字在市场常规区间内。',
            quality: 'ok',
            feedback: '"常规区间"挡不住对方举出的具体案例，不如自己先把案例摆出来。',
          },
          {
            en: 'That\'s all the budget allows.',
            zh: '预算只允许这么多。',
            quality: 'weak',
            feedback: '预算是内部约束不是谈判依据，工会只会把它读成"公司选择不给"。',
          },
        ],
        speechTip: 'going-concern 读 /ˌgəʊ-ɪŋ-kən-ˈsɜːn/；benchmark 读 /ˈben(tʃ)-mɑːk/。',
      },
      {
        system: {
          en: 'And the 120 who don\'t take severance — your transfer plan promises options "where possible". That phrase is fog.',
          zh: '那 120 个不领遣散费的人——你们的转岗方案承诺"尽可能"提供选项。这个词是烟雾弹。',
        },
        choices: [
          {
            en: 'Agreed, we\'ll make it a named list: every transferable employee gets a specific role, site and start date by week six — twelve at the Riverside plant, thirty-one at the logistics hub, and the remainder into the contractor pool with a hiring guarantee.',
            zh: '同意，改成指名清单：每位可转岗员工在第六周前拿到具体岗位、地点和入职日期——12 人去 Riverside 厂、31 人去物流枢纽、其余进承包商池并有录用保证。',
            quality: 'best',
            feedback: '模糊承诺改成指名道姓的清单+分流量化，"where possible"的雾散了。',
          },
          {
            en: 'We will try to place as many as possible.',
            zh: '我们会尽量安置更多人。',
            quality: 'ok',
            feedback: '"尽量"是工会在关厂谈判里最警惕的词，这句等于没说。',
          },
          {
            en: 'The new plant will need people eventually.',
            zh: '新厂最终会需要人。',
            quality: 'weak',
            feedback: '"最终"无法安抚九月后失业的人，时间表必须落到周。',
          },
        ],
        speechTip: 'displaced 读 /dɪs-ˈpleɪst/；contractor pool 连读 /kən-ˈtræk-tə-puːl/。',
      },
      {
        system: {
          en: 'Retraining budget — who chooses the courses, and what happens to the money if fewer people use it?',
          zh: '培训预算——课程谁选？用不完的钱怎么处理？',
        },
        choices: [
          {
            en: 'Joint choice: you nominate providers, we fund the list, and unspent funds roll into a community fund for workers who skip retraining — every euro lands with this workforce either way.',
            zh: '联合决定：工会提名培训机构、我方出资，未用完的额度转入社区基金，惠及不参加培训的员工——每个欧元最终都落在这批工人身上。',
            quality: 'best',
            feedback: '控制权共享+结余回流设计，把最容易扯皮的预算条款变成互信资产。',
          },
          {
            en: 'We\'ll fund standard certification courses.',
            zh: '我们出资标准的认证课程。',
            quality: 'ok',
            feedback: '标准课程未必对路，控制权不谈清楚，钱花了效果还挨骂。',
          },
          {
            en: 'The budget is fixed, take the courses we offer.',
            zh: '预算是固定的，课程我们说了算。',
            quality: 'weak',
            feedback: '单方决定的培训预算，工会会把它当成又一项不信任证据。',
          },
        ],
        speechTip: 'nominate 读 /ˈnɒ-mɪ-neɪt/；unspent 读 /ʌn-ˈspent/。',
      },
      {
        system: {
          en: 'Last item: strike action if talks stall. Give me a reason to keep the members at the table.',
          zh: '最后一项：如果谈判停滞，会有罢工行动。给我一个让会员留在谈判桌前的理由。',
        },
        choices: [
          {
            en: 'A standing Friday call between you and me, minutes published to both sides the same day — plus my commitment: no media line from this plant without telling you first. Stalls get resolved faster when neither side lights fires.',
            zh: '你我每周五固定通话，纪要当天双向发布——再加一条承诺：本厂对媒体的任何表态都先知会你。任何一方不点火，僵局化解得都快。',
            quality: 'best',
            feedback: '常设沟通机制+媒体克制承诺，把罢工的火种提前收进制度里。',
          },
          {
            en: 'We\'re committed to a fair process, so no strikes.',
            zh: '我们承诺程序公平，所以不会有罢工。',
            quality: 'ok',
            feedback: '承诺没有机制支撑，工会执委会一样会提交罢工投票。',
          },
          {
            en: 'Strikes would hurt your members most.',
            zh: '罢工对你们的会员伤害最大。',
            quality: 'weak',
            feedback: '用威胁口吻谈罢工，等于把会议纪要写成停工通知。',
          },
        ],
        speechTip: 'standing call 读 /ˈstæn-dɪŋ-kɔːl/；stall 读 /stɔːl/。',
      },
    ],
    completion: {
      en: 'Process agreed, attendance traded away, severance benchmarked at 1.4, transfers named to the week — 340 people now have dates, not rumours.',
      zh: '流程达成、考勤换出、遣散对标 1.4 倍、转岗落到周——340 个人手里现在拿的是日期，不是传闻。',
    },
  },
  {
    id: 'c1-ip-settlement',
    level: 'C1',
    category: '法律',
    minutes: 9,
    title: 'Money or Madness',
    titleZh: '知识产权和解谈判',
    intro: {
      en: 'Mid-litigation settlement conference. Your patent case is going well, but a verdict risks invalidating your flagship claim. Today\'s session decides money or madness.',
      zh: '诉讼中期的和解会议。你的专利案子走势不错，但判决也可能让旗舰权利要求被无效。今天的会议决定拿钱还是冒险。',
    },
    roles: {
      system: { name: 'Opposing Counsel', nameZh: '对方律师' },
      user: { name: 'General Counsel', nameZh: '总法律顾问' },
    },
    tips: [
      '报价挂在最贵的一次开庭日上',
      '许可结构比一次买断更能落袋',
      '保密条款与支付节奏打包谈',
    ],
    keyPhrases: [
      { en: 'Litigation risk cuts both ways, and the trial date is expensive.', zh: '诉讼风险是双向的，开庭日很贵。' },
      { en: 'A running royalty beats a lump sum for both sides.', zh: '对双方而言，运行许可费优于一次性买断。' },
      { en: 'Confidentiality and payment schedule travel together.', zh: '保密条款与支付节奏打包走。' },
    ],
    turns: [
      {
        system: {
          en: 'Before positions — my client wants this over before the Markman hearing. What\'s your client\'s posture today?',
          zh: '谈立场之前——我的当事人想在 Markman 听证前了结此案。你的当事人今天是什么姿态？',
        },
        choices: [
          {
            en: 'Same direction, different math: we see claim strength clearly, you see verdict risk. Let\'s price both and see if the overlap funds a deal.',
            zh: '方向一致、算法不同：我们看得清权利要求强度，你们看得清判决风险。两边各自定价，看重叠区能否养出一笔交易。',
            quality: 'best',
            feedback: '双向风险框架开局，把会议定调成对价计算而非立场攻防。',
          },
          {
            en: 'We\'re open to settlement discussions.',
            zh: '我们对和解持开放态度。',
            quality: 'ok',
            feedback: '开放没错，但没有框架的开放会让对方先出锚。',
          },
          {
            en: 'We\'re winning; you should be worried.',
            zh: '我们在赢，该担心的是你们。',
            quality: 'weak',
            feedback: '优势姿态用错了场合——和解会上示强只会让对方也示强。',
          },
        ],
        speechTip: 'Markman hearing 读 /ˈmɑːk-mən-ˈhɪə-rɪŋ/；posture 读 /ˈpɒs-tʃə/。',
      },
      {
        system: {
          en: 'Your claim construction is solid, I\'ll grant it — but prior art against claim 7 is real. What\'s that worth to you?',
          zh: '你的权利要求解释站得住，我承认——但针对第 7 项的现有技术是真实存在的。这对你方意味着什么？',
        },
        choices: [
          {
            en: 'Claim 7 is the backup, not the flagship; claims 1 and 3 stand on different prior art. If we value the case on the surviving claims, my client\'s number starts at twelve million plus a running royalty.',
            zh: '第 7 项是备位不是旗舰；第 1、3 项靠的是另一路现有技术。按存续权利要求估值，我方起价一千二百万加运行许可费。',
            quality: 'best',
            feedback: '权利要求分层估值+首报价带结构，示强而不关死谈判门。',
          },
          {
            en: 'We believe all claims will survive.',
            zh: '我们相信全部权利要求都能存续。',
            quality: 'ok',
            feedback: '全胜叙事在和解会上没有谈判功能，等于拒绝定价。',
          },
          {
            en: 'Claim 7 doesn\'t matter to us.',
            zh: '第 7 项对我们无关紧要。',
            quality: 'weak',
            feedback: '亲手把对方唯一的筹码说成不值钱，只会让对方转而攻击你的旗舰项。',
          },
        ],
        speechTip: 'prior art 读 /ˈpraɪ-ə-ˈɑːt/；flagship 读 /ˈflæɡ-ʃɪp/。',
      },
      {
        system: {
          en: 'Twelve million plus royalty is a headline, not an offer. My client caps exposure at eight, structured.',
          zh: '一千二百万加许可费是标题，不是报价。我的当事人把敞口封顶在八百万，可以结构化。',
        },
        choices: [
          {
            en: 'Then structure it: eight upfront at signing, four at the appeal waiver, royalty capped at six million — total exposure lands near my number, total certainty lands near yours.',
            zh: '那就结构化：签约付八百万、放弃上诉再付四百万，许可费封顶六百万——我方的总额在，你们的确定性也在。',
            quality: 'best',
            feedback: '拆期+封顶桥接报价差，数字没动、结构动了，这正是和解的技术。',
          },
          {
            en: 'We could accept eight million.',
            zh: '我们可以接受八百万。',
            quality: 'ok',
            feedback: '比首报少四百万还一次性，等于把中间地带全让出去。',
          },
          {
            en: 'Eight is insulting, we\'ll see you at trial.',
            zh: '八百万是侮辱，法庭上见。',
            quality: 'weak',
            feedback: '谈判桌上掀桌的成本极高，法官也会问你们为什么没谈成。',
          },
        ],
        speechTip: 'upfront 读 /ˌʌp-ˈfrʌnt/；waiver 读 /ˈweɪ-və/。',
      },
      {
        system: {
          en: 'Structured works, but royalty needs an audit clause. My client won\'t fund open-ended compliance.',
          zh: '结构化可以，但许可费需要审计条款。我的当事人不会为无边的合规买单。',
        },
        choices: [
          {
            en: 'One audit per year, at your cost, with a 2% error threshold — below it, we refund; above it, you recover audit costs. That\'s standard in every license my client signs.',
            zh: '每年一次审计、费用你方承担、2% 误差阈值——低于阈值我们退款，高于阈值你方追回审计费。这是我方每份许可的标准条款。',
            quality: 'best',
            feedback: '把审计谈成有阈值的双向机制，双方都不背无限合规成本。',
          },
          {
            en: 'We can agree to audits.',
            zh: '我们可以接受审计。',
            quality: 'ok',
            feedback: '接受审计但没谈费用与阈值，条款落地时每一步都是摩擦。',
          },
          {
            en: 'No audits, our numbers are sacred.',
            zh: '不审计，我们的数字神圣不可侵犯。',
            quality: 'weak',
            feedback: '拒绝审计的许可方在市场上几乎签不出协议。',
          },
        ],
        speechTip: 'audit clause 读 /ˈɔː-dɪt-klɔːz/；threshold 读 /ˈθreʃ-həʊld/。',
      },
      {
        system: {
          en: 'Confidentiality and payment schedule then. My client wants silence; yours wants to announce.',
          zh: '那就谈保密与付款节奏。我的当事人要沉默；你们的要宣传。',
        },
        choices: [
          {
            en: 'Joint statement with agreed wording, then silence — your client keeps the market calm, mine keeps the investor story. Payment at 30-60-90 days against dismissal milestones.',
            zh: '联合声明用约定措辞，此后静默——你们的客户保市场安稳，我们的客户保投资人叙事。付款按 30-60-90 天挂钩撤诉节点。',
            quality: 'best',
            feedback: '冲突诉求用同一份声明两头满足，付款节奏绑定诉讼节点，两难拆成双赢。',
          },
          {
            en: 'We can discuss confidentiality terms.',
            zh: '保密条款可以谈。',
            quality: 'ok',
            feedback: '可谈但没有机制设计，这类条款最容易在最后关头翻车。',
          },
          {
            en: 'My client decides publicity alone.',
            zh: '宣传事宜我方客户自行决定。',
            quality: 'weak',
            feedback: '单方 publicity 权会直接终结和解，这是互信条款不是交易筹码。',
          },
        ],
        speechTip: 'dismissal 读 /dɪs-ˈmɪ-səl/；milestone 读 /ˈmaɪl-stəʊn/。',
      },
      {
        system: {
          en: 'We\'re close. Term sheet today, definitive in three weeks?',
          zh: '快谈拢了。今天出条款书，三周内签正式协议？',
        },
        choices: [
          {
            en: 'Term sheet today with the three pillars — amount structure, audit mechanism, publicity protocol — each initialled. Definitive in three weeks, with dismissal filings the day funds clear.',
            zh: '今天出条款书，三支柱——金额结构、审计机制、公开协议——逐项 initials。三周内签正式文本，款项到账当天提交撤诉文件。',
            quality: 'best',
            feedback: '三支柱+签署节奏+付款与撤诉联动，和解协议从意向落成机器。',
          },
          {
            en: 'A term sheet today sounds fine.',
            zh: '今天出条款书没问题。',
            quality: 'ok',
            feedback: '缺支柱清单的条款书，三周正式期会拖成三个月。',
          },
          {
            en: 'Let\'s keep talking next month.',
            zh: '下个月继续谈。',
            quality: 'weak',
            feedback: '节奏让渡给日历而不是里程碑，开庭日一近，筹码全换手。',
          },
        ],
        speechTip: 'initials 在此作动词，读 /ɪ-ˈnɪ-ʃəlz/；definitive 读 /dɪ-ˈfɪ-nə-tɪv/。',
      },
    ],
    completion: {
      en: 'Risks priced from both sides, structure bridged the gap, audits bounded, publicity shared — the flagship claim settles richer than it might have won.',
      zh: '双向定价风险、结构桥接分歧、审计划定边界、宣传共享——旗舰权利要求以比胜诉更稳的方式落袋。',
    },
  },
  {
    id: 'c1-ciso-drill',
    level: 'C1',
    category: '职场',
    minutes: 9,
    title: 'Nine Hours to Own',
    titleZh: '网络安全红队复盘会',
    intro: {
      en: 'The red team just exfiltrated a synthetic customer dataset in nine hours. The board tech committee wants the debrief today — what failed, what changes, what it costs.',
      zh: '红队九小时窃取了一份合成客户数据集。董事会技术委员会今天就要复盘——哪里失守、怎么改、花多少钱。',
    },
    roles: {
      system: { name: 'Board Tech Committee Member', nameZh: '董事会技术委员会成员' },
      user: { name: 'CISO', nameZh: '安全总监' },
    },
    tips: [
      '复盘先给时间线，再给定性',
      '每个失守点配一个已排期的修复动作',
      '预算申请用风险敞口折算，不用形容词',
    ],
    keyPhrases: [
      { en: 'Nine hours, three stages, two control failures.', zh: '九小时、三个阶段、两处控制失效。' },
      { en: 'Every finding has an owner and a date.', zh: '每项发现都有责任人和日期。' },
      { en: 'The spend buys down exposure, not headline risk.', zh: '这笔预算买的是敞口下降，不是头条风险。' },
    ],
    turns: [
      {
        system: {
          en: 'The headline says you lost in nine hours. Before narratives — walk me through the actual stages.',
          zh: '新闻标题说你们九小时沦陷。先别讲故事——把实际阶段给我走一遍。',
        },
        choices: [
          {
            en: 'Three stages: spearphish to a service account at hour one, lateral movement via a stale service mesh token at hour three, and staged exfiltration through a sanctioned backup channel at hour eight. Dwell time matters less than the two control failures between them.',
            zh: '三个阶段：第一小时对服务账号的鱼叉钓鱼，第三小时用过期的服务网格令牌横向移动，第八小时借合规备份通道分批外带。驻留时长不是重点，中间两处控制失效才是。',
            quality: 'best',
            feedback: '时间线+定性分离，把"九小时丢脸"改写成两个具体可修的控制点。',
          },
          {
            en: 'They phished an account and moved quickly through systems.',
            zh: '他们钓了一个账号，然后快速横向渗透。',
            quality: 'ok',
            feedback: '叙事有了但没有阶段切分，委员会无法定位该花钱的位置。',
          },
          {
            en: 'It was a sophisticated attack, hard to stop.',
            zh: '这是高级攻击，很难防。',
            quality: 'weak',
            feedback: '"高级持续威胁"是失守者最常用的遮羞布，委员会听一次扣一次分。',
          },
        ],
        speechTip: 'spearphish 读 /ˈspɪə-fɪʃ/；exfiltration 读 /ˌek-sfɪ-ˈltreɪ-ʃən/。',
      },
      {
        system: {
          en: 'Two control failures — name them and their owners.',
          zh: '两处控制失效——说出是哪两处，责任方是谁。',
        },
        choices: [
          {
            en: 'One: stale mesh tokens, owner platform engineering, fix is 24-hour token rotation already scheduled for the 14th. Two: backup channels lacked egress anomaly rules, owner infra security, rule deployment the 21st.',
            zh: '其一：过期网格令牌，责任方平台工程，24 小时轮换已排定 14 日上线；其二：备份通道缺出站异常规则，责任方基础设施安全，21 日部署。',
            quality: 'best',
            feedback: '每个失守点带责任人+具体日期，复盘从追责变成可跟踪的整改清单。',
          },
          {
            en: 'Both are security team problems, we own them.',
            zh: '都是安全团队的问题，我们负责。',
            quality: 'ok',
            feedback: '把整改全揽在安全团队身上，修复反而会慢——令牌轮换得平台工程动手。',
          },
          {
            en: 'Security is an evolving challenge, we do our best.',
            zh: '安全是不断演进的挑战，我们尽力而为。',
            quality: 'weak',
            feedback: '"尽力而为"在董事会语境等于没有控制体系，评级直接下调。',
          },
        ],
        speechTip: 'egress 读 /ˈiː-ɡres/；rotation 读 /rəʊ-ˈteɪ-ʃən/。',
      },
      {
        system: {
          en: 'The exfiltration used a sanctioned backup channel — that\'s embarrassing. Why wasn\'t it monitored?',
          zh: '外带数据用的是合规备份通道——这很尴尬。为什么没被监控？',
        },
        choices: [
          {
            en: 'Because it was "sanctioned": we trusted the allowlist too much and logged volume, not content patterns. The fix is behavioral baselining on that channel — deployed the 21st — plus quarterly allowlist re-attestation.',
            zh: '因为它"合规"：我们过度信任白名单，只记了流量没看行为模式。修复是该通道的行为基线——21 日上线——外加每季度白名单重认证。',
            quality: 'best',
            feedback: '直说机制盲区+行为基线修复，把尴尬转成一次具体的检测投资。',
          },
          {
            en: 'We will improve monitoring on that channel.',
            zh: '我们会加强该通道的监控。',
            quality: 'ok',
            feedback: '"加强"没有技术路径，委员会既无法评估也无法拨款。',
          },
          {
            en: 'The channel is required by the backup vendor.',
            zh: '那是备份厂商要求的通道。',
            quality: 'weak',
            feedback: '供应商要求不豁免监控责任，这句话在董事会里只会引出更多问题。',
          },
        ],
        speechTip: 'allowlist 读 /ˈaʊ-laɪ-lɪst/；baselining 读 /ˈbeɪs-laɪ-nɪŋ/。',
      },
      {
        system: {
          en: 'What did the red team get, and what would it have cost if it were real?',
          zh: '红队拿到了什么？如果数据是真的，损失会是多少？',
        },
        choices: [
          {
            en: 'A synthetic dataset of 50k records — no real customers touched, by design. If real, our actuarial exposure at that class of data is roughly 2.4 million including notification, credit monitoring and regulatory penalties.',
            zh: '一份 5 万条记录的合成数据——设计上就不涉及真实客户。若为真实数据，该级别数据的精算敞口约 240 万，含通知、信用监控与监管罚款。',
            quality: 'best',
            feedback: '先声明无真实伤害，再用精算数字给风险定价，预算申请的地基就有了。',
          },
          {
            en: 'Only synthetic data, so no real harm.',
            zh: '只是合成数据，没有真实损失。',
            quality: 'ok',
            feedback: '只答前半句，委员会没法把这次演练换算成预算。',
          },
          {
            en: 'The data was fake, so this is theoretical.',
            zh: '数据是假的，所以这是理论问题。',
            quality: 'weak',
            feedback: '"理论"一词会把整场演练的价值说没了，攻击者不会管数据真假。',
          },
        ],
        speechTip: 'synthetic 读 /sɪn-ˈθe-tɪk/；actuarial 读 /ˌæk-tʃu-ˈeə-ri-əl/。',
      },
      {
        system: {
          en: 'You\'ll ask for budget after this. What\'s the ask, in plain terms?',
          zh: '接下来你就要申请预算了。直白说，你要多少？',
        },
        choices: [
          {
            en: '380 thousand: 120 for the token rotation project, 160 for egress behavioral analytics, 100 for the quarterly red-team cadence. That buys the exposure down from 2.4 to under 400 thousand annualized.',
            zh: '38 万：12 万令牌轮换、16 万出站行为分析、10 万季度红队常态化。把年化敞口从 240 万压到 40 万以内。',
            quality: 'best',
            feedback: '三项预算各自对标一个失守点，并以敞口折算回报，委员会只需算一笔账。',
          },
          {
            en: 'We need more budget for security tooling.',
            zh: '我们需要更多安全工具预算。',
            quality: 'ok',
            feedback: '没有拆项和敞口折算的预算申请，委员会只会给出"研究研究"。',
          },
          {
            en: 'Security spending is hard to quantify.',
            zh: '安全支出难以量化。',
            quality: 'weak',
            feedback: '拒绝量化等于把定价权交给对方，下一次事件后的预算会以羞辱的方式到来。',
          },
        ],
        speechTip: 'cadence 读 /ˈkeɪ-dəns/；annualized 读 /ˈæn-ju-ə-laɪzd/。',
      },
      {
        system: {
          en: 'Last question — when do we invite the red team back?',
          zh: '最后一个问题——什么时候请红队再来？',
        },
        choices: [
          {
            en: 'Ninety days, scoped to the two fixes: token rotation under attack and backup channel detection. A re-test that proves the controls work is worth more to this committee than any report.',
            zh: '九十天后复测，范围锁定两个修复点：轮换机制的抗攻击表现与备份通道检测。一次证明控制有效的复测，比任何报告都有说服力。',
            quality: 'best',
            feedback: '复测范围与修复点绑定，把演练从"考试"变成"验收"。',
          },
          {
            en: 'We can schedule a follow-up test.',
            zh: '我们可以安排一次复测。',
            quality: 'ok',
            feedback: '复测没错，但不锁定范围和时间，等于给整改留了逃跑通道。',
          },
          {
            en: 'Once the fixes are done, maybe next year.',
            zh: '修复完成后，也许明年吧。',
            quality: 'weak',
            feedback: '"明年"在安全治理里等于无限期，委员会对 CISO 的信任就是这么耗尽的。',
          },
        ],
        speechTip: 'scoped 读 /skəʊpt/；re-test 读 /ˈriː-test/。',
      },
    ],
    completion: {
      en: 'Stages named, owners dated, exposure priced at 2.4, budget mapped to 380, re-test booked — the nine hours become a governance story.',
      zh: '阶段点名、责任到日、敞口定价 240 万、预算对齐 38 万、复测已约——九小时的沦陷变成一次治理叙事。',
    },
  },
];
