/**
 * Scene-based English learning content — CEFR C1 (high-stakes negotiation).
 * Ten scenes: salary negotiation, complaint escalation, specialist
 * consultation, academic Q&A, landlord dispute, investor Q&A, team
 * mediation, customs inspection, media crisis interview and non-compete
 * legal consult. Long turns, register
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
];
