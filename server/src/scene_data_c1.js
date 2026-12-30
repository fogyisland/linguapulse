/**
 * Scene-based English learning content — CEFR C1 (high-stakes negotiation).
 * Five scenes: salary negotiation, complaint escalation, specialist
 * consultation, academic Q&A and landlord dispute. Long turns, register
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
];
