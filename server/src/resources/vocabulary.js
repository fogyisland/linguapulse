/**
 * CEFR-graded vocabulary resource pack.
 *
 * Every entry carries the fields a learner needs in one place:
 * headword, IPA, part of speech, Chinese gloss, an example sentence and its
 * translation, plus topic tags for filtering.
 *
 * Levels follow the CEFR bands used across the app (A2 -> C1).
 */

export const VOCABULARY_LEVELS = ['A2', 'B1', 'B2', 'C1'];

const w = (word, ipa, pos, meaning, example, translation, tags) => ({
  word,
  ipa,
  pos,
  meaning,
  example,
  translation,
  tags,
});

/**
 * Entries are grouped by CEFR band and receive an explicit `level` field when
 * the flat list is assembled, so levels no longer depend on raw array indexes.
 */
const WORDS_BY_LEVEL = {
  // ---------------------------------------------------------------- A2
  A2: [
  w('breakfast', '/ˈbrekfəst/', 'n.', '早餐', 'I usually have breakfast at seven.', '我通常七点吃早餐。', ['daily', 'food']),
  w('weather', '/ˈweðər/', 'n.', '天气', 'The weather is lovely today.', '今天天气很好。', ['daily', 'nature']),
  w('library', '/ˈlaɪbreri/', 'n.', '图书馆', 'She studies in the library after class.', '她下课後在图书馆学习。', ['study', 'place']),
  w('ticket', '/ˈtɪkɪt/', 'n.', '票；车票', 'I bought a ticket to London.', '我买了一张去伦敦的票。', ['travel']),
  w('hungry', '/ˈhʌŋɡri/', 'adj.', '饥饿的', 'Are you hungry? Let’s eat.', '你饿吗？我们去吃点东西吧。', ['daily', 'feeling']),
  w('borrow', '/ˈbɒrəʊ/', 'v.', '借入', 'Can I borrow your pen for a moment?', '我能借你的笔用一下吗？', ['study', 'daily']),
  w('arrive', '/əˈraɪv/', 'v.', '到达', 'The train arrives at nine o’clock.', '火车九点到达。', ['travel']),
  w('cheap', '/tʃiːp/', 'adj.', '便宜的', 'This shop sells cheap and fresh fruit.', '这家店卖的水果又便宜又新鲜。', ['shopping']),
  w('busy', '/ˈbɪzi/', 'adj.', '忙碌的', 'He is very busy on Monday mornings.', '他周一上午特别忙。', ['work', 'daily']),
  w('message', '/ˈmesɪdʒ/', 'n.', '信息；留言', 'Please leave a message after the tone.', '请在提示音后留言。', ['communication']),
  w('neighbor', '/ˈneɪbər/', 'n.', '邻居', 'Our neighbor has a very friendly dog.', '我们的邻居养了一只很友善的狗。', ['daily', 'people']),
  w('holiday', '/ˈhɒlədeɪ/', 'n.', '假期', 'We are going to the beach for the holiday.', '我们打算去海边度假。', ['travel', 'leisure']),
  w('medicine', '/ˈmedɪsn/', 'n.', '药；医学', 'Take this medicine twice a day.', '这药每天吃两次。', ['health']),
  w('clothes', '/kləʊðz/', 'n.', '衣服', 'She washed her clothes on Sunday.', '她周日洗了衣服。', ['daily', 'shopping']),
  w('early', '/ˈɜːli/', 'adj./adv.', '早的；早地', 'I get up early to catch the bus.', '我早起去赶公交。', ['daily', 'time']),
  w('market', '/ˈmɑːkɪt/', 'n.', '市场', 'The market sells fresh vegetables every morning.', '这个市场每天早上卖新鲜蔬菜。', ['shopping', 'place']),
  w('delicious', '/dɪˈlɪʃəs/', 'adj.', '美味的', 'The soup smells delicious.', '这汤闻起来很香。', ['food']),
  w('repair', '/rɪˈpeə/', 'v.', '修理', 'He repaired my bike yesterday.', '他昨天帮我修好了自行车。', ['daily', 'work']),
  w('invite', '/ɪnˈvaɪt/', 'v.', '邀请', 'They invited us to their wedding.', '他们邀请我们参加婚礼。', ['social']),
  w('quiet', '/ˈkwaɪət/', 'adj.', '安静的', 'Please be quiet in the reading room.', '阅览室里请保持安静。', ['study', 'place']),

  ],
  // ---------------------------------------------------------------- B1
  B1: [
  w('schedule', '/ˈʃedjuːl/', 'n./v.', '日程；安排', 'The meeting is scheduled for Friday.', '会议安排在周五。', ['work', 'time']),
  w('deadline', '/ˈdedlaɪn/', 'n.', '截止日期', 'We must finish the report before the deadline.', '我们必须在截止日期前完成报告。', ['work']),
  w('responsible', '/rɪˈspɒnsəbl/', 'adj.', '负责的', 'She is responsible for the new project.', '她负责这个新项目。', ['work', 'character']),
  w('improve', '/ɪmˈpruːv/', 'v.', '提高；改善', 'Reading aloud improves your pronunciation.', '大声朗读能改善你的发音。', ['study']),
  w('suggest', '/səˈdʒest/', 'v.', '建议', 'I suggest taking a short break.', '我建议稍作休息。', ['communication']),
  w('opportunity', '/ˌɒpəˈtjuːnəti/', 'n.', '机会', 'This job is a great opportunity for me.', '这份工作对我来说是个很好的机会。', ['work']),
  w('environment', '/ɪnˈvaɪrənmənt/', 'n.', '环境', 'A quiet environment helps me concentrate.', '安静的环境有助于我集中注意力。', ['study', 'nature']),
  w('habit', '/ˈhæbɪt/', 'n.', '习惯', 'Listening every day is a useful habit.', '每天听英语是个很有用的习惯。', ['study', 'daily']),
  w('fluent', '/ˈfluːənt/', 'adj.', '流利的', 'She is fluent in three languages.', '她能流利地说三种语言。', ['study', 'skill']),
  w('confidence', '/ˈkɒnfɪdəns/', 'n.', '信心', 'Practice gives you confidence.', '练习能带来自信。', ['study', 'feeling']),
  w('efficient', '/ɪˈfɪʃnt/', 'adj.', '高效的', 'This method is more efficient.', '这个方法效率更高。', ['work', 'study']),
  w('colleague', '/ˈkɒliːɡ/', 'n.', '同事', 'My colleagues are very supportive.', '我的同事们都很支持我。', ['work', 'people']),
  w('attend', '/əˈtend/', 'v.', '出席；参加', 'He attended a language course last year.', '他去年参加了一门语言课程。', ['work', 'study']),
  w('budget', '/ˈbʌdʒɪt/', 'n.', '预算', 'We planned the trip on a small budget.', '我们用不多的预算安排了这次旅行。', ['work', 'travel']),
  w('complain', '/kəmˈpleɪn/', 'v.', '抱怨；投诉', 'Customers complained about the noise.', '顾客抱怨噪音太大。', ['communication', 'work']),
  w('deliver', '/dɪˈlɪvə/', 'v.', '递送；发表', 'The package was delivered this morning.', '包裹今天早上送到了。', ['work', 'daily']),
  w('encourage', '/ɪnˈkʌrɪdʒ/', 'v.', '鼓励', 'My teacher encourages me to speak more.', '老师鼓励我多开口说。', ['study', 'communication']),
  w('graduate', '/ˈɡrædʒuət/', 'n./v.', '毕业生；毕业', 'She graduated from university in June.', '她六月大学毕业。', ['study']),
  w('reliable', '/rɪˈlaɪəbl/', 'adj.', '可靠的', 'We need a reliable internet connection.', '我们需要稳定的网络连接。', ['work', 'character']),
  w('volunteer', '/ˌvɒlənˈtɪə/', 'n./v.', '志愿者；自愿做', 'He volunteers at the local library.', '他在当地图书馆做志愿者。', ['social', 'work']),

  ],
  // ---------------------------------------------------------------- B2
  B2: [
  w('ambiguous', '/æmˈbɪɡjuəs/', 'adj.', '含糊的；有歧义的', 'His answer was deliberately ambiguous.', '他的回答故意说得模棱两可。', ['academic', 'communication']),
  w('articulate', '/ɑːˈtɪkjuleɪt/', 'v./adj.', '清晰表达；善于表达的', 'She articulated her concerns clearly.', '她清楚地表达了自己的顾虑。', ['academic', 'communication']),
  w('compromise', '/ˈkɒmprəmaɪz/', 'n./v.', '妥协；折中', 'We reached a compromise after long talks.', '经过长时间商谈，我们达成了妥协。', ['work', 'negotiation']),
  w('controversial', '/ˌkɒntrəˈvɜːʃl/', 'adj.', '有争议的', 'The policy remains highly controversial.', '这项政策仍然很有争议。', ['academic', 'society']),
  w('deduce', '/dɪˈdjuːs/', 'v.', '推断；演绎', 'From her accent, I deduced she was Irish.', '从她的口音我推断她是爱尔兰人。', ['academic', 'thinking']),
  w('deteriorate', '/dɪˈtɪəriəreɪt/', 'v.', '恶化', 'His English deteriorated without practice.', '缺乏练习，他的英语退步了。', ['academic', 'change']),
  w('emphasis', '/ˈemfəsɪs/', 'n.', '强调；重音', 'Place the emphasis on the second syllable.', '重音放在第二个音节上。', ['academic', 'language']),
  w('feasible', '/ˈfiːzəbl/', 'adj.', '可行的', 'Is this plan financially feasible?', '这个计划在财务上可行吗？', ['work', 'thinking']),
  w('fluctuate', '/ˈflʌktʃueɪt/', 'v.', '波动', 'Prices fluctuate with the seasons.', '价格随季节波动。', ['academic', 'economy']),
  w('hierarchy', '/ˈhaɪərɑːki/', 'n.', '等级制度', 'The company has a flat hierarchy.', '这家公司层级很扁平。', ['work', 'society']),
  w('inevitable', '/ɪnˈevɪtəbl/', 'adj.', '不可避免的', 'Mistakes are an inevitable part of learning.', '错误是学习过程中不可避免的一部分。', ['academic', 'thinking']),
  w('meticulous', '/məˈtɪkjələs/', 'adj.', '一丝不苟的', 'She keeps meticulous notes.', '她的笔记做得一丝不苟。', ['academic', 'character']),
  w('nuance', '/ˈnjuːɑːns/', 'n.', '细微差别', 'The two words differ in nuance.', '这两个词在语义上有细微差别。', ['academic', 'language']),
  w('obsolete', '/ˈɒbsəliːt/', 'adj.', '过时的', 'That expression is now obsolete.', '那个表达方式现在已经过时了。', ['academic', 'change']),
  w('plausible', '/ˈplɔːzəbl/', 'adj.', '貌似合理的', 'His explanation sounds plausible.', '他的解释听起来说得通。', ['academic', 'thinking']),
  w('pragmatic', '/præɡˈmætɪk/', 'adj.', '务实的', 'We need a pragmatic approach.', '我们需要务实的做法。', ['work', 'thinking']),
  w('resilience', '/rɪˈzɪliəns/', 'n.', '韧性；适应力', 'Resilience helps you through setbacks.', '韧性能帮你渡过挫折。', ['academic', 'character']),
  w('scrutinize', '/ˈskruːtənaɪz/', 'v.', '仔细审查', 'Editors scrutinized every sentence.', '编辑们逐句仔细审查。', ['academic', 'work']),
  w('subtle', '/ˈsʌtl/', 'adj.', '微妙的；不易察觉的', 'There is a subtle difference in tone.', '语气上有细微差别。', ['academic', 'language']),
  w('versatile', '/ˈvɜːsətaɪl/', 'adj.', '多才多艺的；多用途的', 'This tool is extremely versatile.', '这个工具用途非常广泛。', ['work', 'character']),

  ],
  // ---------------------------------------------------------------- C1
  C1: [
  w('ephemeral', '/ɪˈfemərəl/', 'adj.', '转瞬即逝的', 'Fame can be ephemeral.', '名声可能转瞬即逝。', ['literary', 'abstract']),
  w('idiosyncratic', '/ˌɪdiəsɪŋˈkrætɪk/', 'adj.', '特立独行的；有个性的', 'His idiosyncratic style divided critics.', '他特立独行的风格让评论家意见不一。', ['literary', 'character']),
  w('juxtapose', '/ˈdʒʌkstəpəʊz/', 'v.', '并置；并列', 'The poem juxtaposes light and shadow.', '这首诗将光与影并置。', ['literary', 'academic']),
  w('magnanimous', '/mæɡˈnænɪməs/', 'adj.', '宽宏大量的', 'She was magnanimous in victory.', '她获胜后表现得宽宏大量。', ['literary', 'character']),
  w('nonchalant', '/ˈnɒnʃələnt/', 'adj.', '若无其事的；冷淡的', 'He gave a nonchalant shrug.', '他若无其事地耸了耸肩。', ['literary', 'attitude']),
  w('ostentatious', '/ˌɒstenˈteɪʃəs/', 'adj.', '炫耀的；浮夸的', 'The lobby was grand but not ostentatious.', '大厅气派却不浮夸。', ['literary', 'attitude']),
  w('paradigm', '/ˈpærədaɪm/', 'n.', '范式；典范', 'This discovery shifted the whole paradigm.', '这一发现改变了整个范式。', ['academic', 'abstract']),
  w('quintessential', '/ˌkwɪntɪˈsenʃl/', 'adj.', '典型的；精髓的', 'It is the quintessential English village.', '这是典型的英式村庄。', ['literary', 'abstract']),
  w('rhetoric', '/ˈretərɪk/', 'n.', '修辞；花言巧语', 'His speech was rich in rhetoric but thin on facts.', '他的演讲辞藻华丽却缺乏事实。', ['academic', 'communication']),
  w('scrupulous', '/ˈskruːpjələs/', 'adj.', '审慎正直的；严谨的', 'She is scrupulous about sources.', '她对资料来源极其严谨。', ['academic', 'character']),
  w('tenuous', '/ˈtenjuəs/', 'adj.', '牵强的；脆弱的', 'The argument rests on a tenuous link.', '这个论点建立在一个牵强的联系上。', ['academic', 'abstract']),
  w('ubiquitous', '/juːˈbɪkwɪtəs/', 'adj.', '无处不在的', 'Smartphones are ubiquitous today.', '如今智能手机无处不在。', ['academic', 'society']),
  w('vindicate', '/ˈvɪndɪkeɪt/', 'v.', '证明……正确；为……辩护', 'The results vindicated her approach.', '结果证明了她的方法是正确的。', ['academic', 'abstract']),
  w('whimsical', '/ˈwɪmzɪkl/', 'adj.', '异想天开的；古怪的', 'The story has a whimsical charm.', '这个故事有种异想天开的魅力。', ['literary', 'character']),
  w('zealous', '/ˈzeləs/', 'adj.', '热忱的；狂热的', 'He is a zealous advocate of reform.', '他是改革的热忱拥护者。', ['literary', 'attitude']),
  w('conundrum', '/kəˈnʌndrəm/', 'n.', '难题；谜题', 'The budget presents a real conundrum.', '预算真是个难题。', ['academic', 'abstract']),
  w('candid', '/ˈkændɪd/', 'adj.', '坦率的', 'She gave a candid assessment of the plan.', '她对这个计划作了坦率的评价。', ['communication', 'character']),
  w('diligent', '/ˈdɪlɪdʒənt/', 'adj.', '勤勉的', 'Diligent practice pays off.', '勤奋练习终有回报。', ['study', 'character']),
  w('elusive', '/iˈluːsɪv/', 'adj.', '难以捉摸的', 'A perfect accent remains elusive.', '完美的口音依然难以企及。', ['literary', 'abstract']),
  w('prudent', '/ˈpruːdnt/', 'adj.', '谨慎的；明智的', 'It is prudent to save a little each month.', '每月存一点钱是明智的。', ['academic', 'character']),
  ],
};

// Adult & Exam vocabulary expansion across the 4 specialized tracks.
const ADULT_TRACK_WORDS = {
  daily_spoken: [
    ['A2', 'reschedule', '/ˌriːˈskedʒuːl/', 'v.', '改期；重新安排', 'Can we reschedule our call to tomorrow afternoon?', '我们能把通话改到明天下午吗？', ['daily', 'daily_spoken']],
    ['A2', 'itinerary', '/aɪˈtɪnəreri/', 'n.', '行程表；旅行路线', 'I will email you our flight itinerary tonight.', '我今晚把航班行程单发给你。', ['travel', 'daily_spoken']],
    ['A2', 'receipt', '/rɪˈsiːt/', 'n.', '收据；小票', 'Could I have a receipt for my coffee, please?', '请问可以给我一张咖啡小票吗？', ['shopping', 'daily_spoken']],
    ['A2', 'commute', '/kəˈmjuːt/', 'v./n.', '通勤', 'My morning commute takes about thirty minutes.', '我早上通勤大约需要三十分钟。', ['daily', 'daily_spoken']],
    ['B1', 'hang out', '/hæŋ aʊt/', 'phr.', '闲逛；待在一起', 'Let us hang out at the cafe after work.', '下班后我们去咖啡馆坐坐吧。', ['social', 'daily_spoken']],
    ['B1', 'rain check', '/reɪn tʃek/', 'n.', '改天再约', 'Can I take a rain check on dinner tonight?', '今晚的晚饭我能改天再约吗？', ['social', 'daily_spoken']],
    ['B1', 'figure out', '/ˈfɪɡjər aʊt/', 'phr.', '弄明白；解决', 'We will figure out a way to get there on time.', '我们会想办法准时赶到的。', ['daily', 'daily_spoken']],
    ['B1', 'courtesy', '/ˈkɜːrtəsi/', 'n.', '礼貌；客气', 'Thank you for your patience and courtesy.', '感谢您的耐心与礼貌。', ['communication', 'daily_spoken']],
    ['A2', 'beverage', '/ˈbevərɪdʒ/', 'n.', '饮品；饮料', 'Would you like a cold beverage with your meal?', '用餐时需要配一杯冷饮吗？', ['food', 'daily_spoken']],
    ['B1', 'convenient', '/kənˈviːniənt/', 'adj.', '方便的', 'Is five o’clock convenient for you?', '五点钟对你来说方便吗？', ['daily', 'daily_spoken']],
    ['A2', 'refund', '/ˈriːfʌnd/', 'n./v.', '退款', 'I would like to request a refund for this ticket.', '我想申请退掉这张票。', ['shopping', 'daily_spoken']],
    ['B1', 'wrap up', '/ræp ʌp/', 'phr.', '收尾；结束', 'Let us wrap up here and grab some lunch.', '我们今天就到这里，去吃午饭吧。', ['daily', 'daily_spoken']],
  ],
  business: [
    ['B2', 'stakeholder', '/ˈsteɪkhoʊldər/', 'n.', '利益相关方', 'All key stakeholders approved the roadmap.', '所有核心利益相关方都批准了路线图。', ['work', 'business']],
    ['B2', 'deliverable', '/dɪˈlɪvərəbl/', 'n.', '可交付成果', 'We need to lock in next week’s deliverables.', '我们需要敲定下周的可交付成果。', ['work', 'business']],
    ['B2', 'leverage', '/ˈlevərɪdʒ/', 'v./n.', '充分利用；杠杆', 'We can leverage existing data to cut costs.', '我们可以利用现有数据来降低成本。', ['work', 'business']],
    ['B2', 'bandwidth', '/ˈbændwɪdθ/', 'n.', '精力；可用人力/带宽', 'Our team lacks the bandwidth for another project.', '我们团队目前没有精力再接新项目。', ['work', 'business']],
    ['B2', 'streamline', '/ˈstriːmlaɪn/', 'v.', '精简；优化流程', 'Automation helped streamline our approval flow.', '自动化帮助我们精简了审批流程。', ['work', 'business']],
    ['C1', 'mitigate', '/ˈmɪtɪɡeɪt/', 'v.', '缓解；减轻（风险）', 'Phased rollouts help mitigate operational risk.', '分阶段上线有助于降低运营风险。', ['work', 'business']],
    ['C1', 'escalate', '/ˈeskəleɪt/', 'v.', '升级（问题）；向上汇报', 'Please escalate blocking issues within two hours.', '阻塞性问题请在两小时内向上同步。', ['work', 'business']],
    ['B2', 'consensus', '/kənˈsensəs/', 'n.', '共识', 'We reached a consensus on the pricing tier.', '我们就定价梯度达成了共识。', ['negotiation', 'business']],
    ['C1', 'bottleneck', '/ˈbɑːtlnek/', 'n.', '瓶颈', 'Manual QA became our main release bottleneck.', '人工测试成了我们发布的主要瓶颈。', ['work', 'business']],
    ['B2', 'benchmark', '/ˈbentʃmɑːrk/', 'n./v.', '基准；对标', 'Let us benchmark our latency against competitors.', '我们来把延迟和竞品做一下对标。', ['work', 'business']],
    ['C1', 'reallocate', '/ˌriːˈæləkeɪt/', 'v.', '重新分配（资源）', 'Leadership decided to reallocate R&D budget.', '管理层决定重新调配研发预算。', ['economy', 'business']],
    ['B2', 'traction', '/ˈtrækʃn/', 'n.', '市场牵引力；进展势头', 'The enterprise tier is gaining strong traction.', '企业版正在获得强劲的增长势头。', ['work', 'business']],
  ],
  toefl: [
    ['B2', 'hypothesis', '/haɪˈpɑːθəsɪs/', 'n.', '假设；假说', 'The experiment confirmed our initial hypothesis.', '实验证实了我们最初的假说。', ['academic', 'toefl']],
    ['B2', 'photosynthesis', '/ˌfoʊtoʊˈsɪnθəsɪs/', 'n.', '光合作用', 'Plants convert sunlight via photosynthesis.', '植物通过光合作用转化阳光。', ['nature', 'academic', 'toefl']],
    ['B2', 'sediment', '/ˈsedɪmənt/', 'n.', '沉积物', 'Layers of sediment reveal ancient climate shifts.', '沉积层揭示了远古气候的变迁。', ['academic', 'toefl']],
    ['C1', 'symbiosis', '/ˌsɪmbaɪˈoʊsɪs/', 'n.', '共生关系', 'Coral and algae rely on a delicate symbiosis.', '珊瑚与藻类依赖精妙的共生关系。', ['nature', 'academic', 'toefl']],
    ['B2', 'predator', '/ˈpredətər/', 'n.', '捕食者', 'Camouflage helps prey evade nocturnal predators.', '伪装帮助猎物躲避夜间捕食者。', ['nature', 'toefl']],
    ['C1', 'subsidy', '/ˈsʌbsədi/', 'n.', '补贴；津贴', 'Government subsidies accelerated solar adoption.', '政府补贴加速了太阳能的普及。', ['economy', 'academic', 'toefl']],
    ['B2', 'curriculum', '/kəˈrɪkjələm/', 'n.', '课程体系', 'The university updated its core science curriculum.', '该大学更新了核心理科课程体系。', ['study', 'toefl']],
    ['C1', 'archaeology', '/ˌɑːrkiˈɑːlədʒi/', 'n.', '考古学', 'Marine archaeology uncovered sunken trade routes.', '水下考古发掘出了沉没的贸易航线。', ['academic', 'toefl']],
    ['B2', 'phenomenon', '/fəˈnɑːmɪnən/', 'n.', '现象', 'El Niño is a recurring oceanic phenomenon.', '厄尔尼诺是一种周期性海洋现象。', ['academic', 'toefl']],
    ['C1', 'irrigation', '/ˌɪrɪˈɡeɪʃn/', 'n.', '灌溉', 'Ancient irrigation sustained dense populations.', '古代灌溉系统养活了稠密的人口。', ['academic', 'toefl']],
    ['B2', 'advocate', '/ˈædvəkeɪt/', 'v./n.', '提倡；拥护者', 'The lecturer advocates stricter conservation laws.', '讲者主张出台更严格的保护法规。', ['academic', 'toefl']],
    ['C1', 'cognitive', '/ˈkɑːɡnətɪv/', 'adj.', '认知的', 'Sleep deprivation impairs cognitive flexibility.', '睡眠不足会损害认知灵活性。', ['academic', 'toefl']],
  ],
  gre: [
    ['C1', 'anomalous', '/əˈnɑːmələs/', 'adj.', '反常的；异常的', 'The sensor recorded an anomalous temperature spike.', '传感器记录到了一次反常的温度骤升。', ['academic', 'gre']],
    ['C1', 'corroborate', '/kəˈrɑːbəreɪt/', 'v.', '证实；佐证', 'New fossils corroborate the migration theory.', '新化石印证了这一迁徙理论。', ['academic', 'gre']],
    ['C1', 'belie', '/bɪˈlaɪ/', 'v.', '掩盖；与……不符', 'His calm voice belied his inner anxiety.', '他平静的声音掩饰了内心的焦虑。', ['literary', 'gre']],
    ['C1', 'exacerbate', '/ɪɡˈzæsərbeɪt/', 'v.', '使恶化；加剧', 'Delaying repairs will only exacerbate the leak.', '拖延维修只会让漏水更加严重。', ['academic', 'gre']],
    ['C1', 'sanguine', '/ˈsæŋɡwɪn/', 'adj.', '自信乐观的', 'Analysts remain sanguine about long-term growth.', '分析师对长期增长仍持乐观态度。', ['attitude', 'gre']],
    ['C1', 'disparate', '/ˈdɪspərət/', 'adj.', '迥然不同的', 'The study unifies three disparate data sources.', '这项研究整合了三个截然不同的数据源。', ['academic', 'gre']],
    ['C1', 'tenuous', '/ˈtenjuəs/', 'adj.', '站不住脚的；纤细的', 'The link between the two events is tenuous.', '这两个事件之间的联系十分牵强。', ['academic', 'gre']],
    ['C1', 'repudiate', '/rɪˈpjuːdieɪt/', 'v.', '批驳；断然拒绝', 'Later experiments repudiated the early claim.', '后来的实验推翻了早期的说法。', ['academic', 'gre']],
    ['C1', 'lucid', '/ˈluːsɪd/', 'adj.', '明晰易懂的；清醒的', 'She offered a lucid explanation of the theorem.', '她对这一定理作出了清晰透彻的解释。', ['communication', 'gre']],
    ['C1', 'stringent', '/ˈstrɪndʒənt/', 'adj.', '严苛的；严格的', 'The lab enforces stringent safety protocols.', '实验室执行极为严格的安全规程。', ['academic', 'gre']],
    ['C1', 'proliferate', '/prəˈlɪfəreɪt/', 'v.', '激增；迅速扩散', 'Remote collaboration tools began to proliferate.', '远程协作工具开始迅速普及。', ['change', 'gre']],
    ['C1', 'equivocal', '/ɪˈkwɪvəkl/', 'adj.', '模棱两可的', 'The committee gave an equivocal response.', '委员会给出了一个模棱两可的答复。', ['communication', 'gre']],
  ],
};

function inferWordTrack(item) {
  for (const t of ['gre', 'toefl', 'business', 'daily_spoken']) {
    if ((item.tags || []).includes(t)) return t;
  }
  if ((item.tags || []).includes('work') || (item.tags || []).includes('negotiation')) return 'business';
  if ((item.tags || []).includes('academic') || (item.tags || []).includes('literary')) {
    return item.level === 'C1' ? 'gre' : 'toefl';
  }
  return 'daily_spoken';
}

const BASE_VOCAB = VOCABULARY_LEVELS.flatMap((level) =>
  WORDS_BY_LEVEL[level].map((item) => ({ ...item, level, track: inferWordTrack(item) })),
);

const EXTRA_VOCAB = Object.entries(ADULT_TRACK_WORDS).flatMap(([track, rows]) =>
  rows.map(([level, word, ipa, pos, meaning, example, translation, tags]) => ({
    word, ipa, pos, meaning, example, translation, tags, level, track,
  })),
);

export const VOCABULARY = [...BASE_VOCAB, ...EXTRA_VOCAB];

export function queryVocabulary({ level, track, q, limit = 40, offset = 0 }) {
  const needle = String(q || '').trim().toLowerCase();
  const upper = String(level || '').trim().toUpperCase();
  const trackFilter = String(track || '').trim().toLowerCase();
  let items = VOCABULARY;
  if (upper) items = items.filter((item) => item.level === upper);
  if (trackFilter) items = items.filter((item) => item.track === trackFilter);
  if (needle) {
    items = items.filter(
      (item) =>
        item.word.toLowerCase().includes(needle) ||
        item.meaning.includes(needle) ||
        item.tags.some((t) => t.includes(needle)),
    );
  }
  const total = items.length;
  return {
    total,
    offset,
    limit,
    items: items.slice(offset, offset + limit).map((item) => ({
      id: `voc_${item.level.toLowerCase()}_${item.word.replace(/\s+/g, '_')}`,
      ...item,
    })),
  };
}

export function vocabularySummary() {
  const summary = { A2: 0, B1: 0, B2: 0, C1: 0 };
  for (const item of VOCABULARY) summary[item.level] += 1;
  return summary;
}
