/**
 * Scene-based English learning content — CEFR B1 (travel & social).
 * Fifteen hand-curated scenes: longer turns, more register variety (polite requests,
 * small talk, complaints), same best/ok/weak choice pattern.
 */

export const B1_SCENES = [
  {
    id: 'b1-airport-check-in',
    level: 'B1',
    category: '旅行',
    title: 'Airport Check-in',
    titleZh: '机场值机',
    minutes: 7,
    intro: {
      en: 'You are flying to London for a study trip. At the check-in desk, the agent scans the queue and waves you forward.',
      zh: '你要飞往伦敦参加游学。值机柜台前，地勤扫了一眼队伍，示意你上前。',
    },
    roles: {
      system: { name: 'Check-in Agent', nameZh: '值机地勤' },
      user: { name: 'Passenger', nameZh: '乘客' },
    },
    tips: [
      '行李用语：checked baggage 托运行李，carry-on 手提行李，overweight 超重。',
      '座位偏好直接说：A window seat, please / An aisle seat, please。',
    ],
    keyPhrases: [
      { en: 'I am flying to London, departing at 14:20.', zh: '我飞伦敦，14:20 起飞。' },
      { en: 'Could I get an aisle seat, please?', zh: '可以给我一个靠过道的座位吗？' },
      { en: 'Is the flight on time?', zh: '航班准点吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good afternoon. May I see your passport and booking reference, please?',
          zh: '下午好。请出示您的护照和预订编号。',
        },
        choices: [
          { en: 'Afternoon! Here is my passport — the reference is BQ7K2L.', zh: '下午好，这是护照，预订号是 BQ7K2L。', quality: 'best', feedback: '递证件 + 直接报编号，高效标准。' },
          { en: 'Here passport. My code is BQ7K2L.', zh: '护照在这。我的码是 BQ7K2L。', quality: 'ok', feedback: '信息齐全；Here is my passport 更顺口。' },
          { en: 'You check my book I fly London.', zh: '你查我的预订我飞伦敦（直译）。', quality: 'weak', feedback: '说：Here is my passport, and the reference is…' },
        ],
        speechTip: 'reference 读 /RE-fər-əns/；字母 BQ 逐字母读 /biː-kjuː/。',
      },
      {
        system: {
          en: 'Thank you. Flying to London Heathrow, departing 14:20. Are you checking any bags today?',
          zh: '谢谢。飞伦敦希思罗，14:20 起飞。今天有托运行李吗？',
        },
        choices: [
          { en: 'Yes, one suitcase to check and one carry-on.', zh: '一件托运箱和一个手提袋。', quality: 'best', feedback: 'checked bag 与 carry-on 区分清楚，术语准确。' },
          { en: 'One big bag goes under, one with me.', zh: '一个大包托运，一个随身。', quality: 'ok', feedback: '意思对了；用 check it in / carry-on 更专业。' },
          { en: 'I give you bag you put plane.', zh: '我给你包你放飞机（生硬）。', quality: 'weak', feedback: '托运说：I would like to check in one suitcase.' },
        ],
        speechTip: 'suitcase 重音在 SUIT；carry-on 连读 /KE-ri-ɔn/。',
      },
      {
        system: {
          en: 'Sure, let us pop it on the scale… 22 kilos, just within your allowance. Any seat preference?',
          zh: '好，放秤上……22 公斤，刚好在限额内。对座位有偏好吗？',
        },
        choices: [
          { en: 'Could I get an aisle seat, please? Long flights make my knees stiff.', zh: '能给我靠过道的座位吗？长途飞行膝盖会僵。', quality: 'best', feedback: '请求 + 真实原因，地勤通常乐意帮忙。' },
          { en: 'Aisle seat, please.', zh: '过道座位，谢谢。', quality: 'ok', feedback: '标准简洁；补一句原因更有人情味。' },
          { en: 'Seat near window but also walking place.', zh: '靠窗但也要走的地方（矛盾）。', quality: 'weak', feedback: '二选一：window（靠窗）或 aisle（靠过道）。' },
        ],
        speechTip: 'aisle 的 s 不发音，读 /aɪl/，与 I\'ll 同音。',
      },
      {
        system: {
          en: 'No problem — 14C, aisle, near the front for a quick exit. Is this trip for business or leisure?',
          zh: '没问题——14C，过道，靠前方便快速下机。这次出行是商务还是旅游？',
        },
        choices: [
          { en: 'Leisure, actually — a two-week study trip, so a bit of both.', zh: '旅游，游学两周，算是两者兼有。', quality: 'best', feedback: 'a bit of both 表达"两者兼有"，小聊必备句。' },
          { en: 'I travel for study, two weeks.', zh: '我去学习，两周。', quality: 'ok', feedback: '清楚；加 a bit of both 更自然。' },
          { en: 'Study is my reason of the fly.', zh: '学习是我飞的理由（直译）。', quality: 'weak', feedback: '说明目的：It is a study trip.' },
        ],
        speechTip: 'leisure 读 /LE-zhər/，s 发 /ʒ/。',
      },
      {
        system: {
          en: 'Lovely. Here is your boarding pass — gate 24, boarding starts at 13:40. Is the flight on time, you ask? So far, yes.',
          zh: '好的。这是登机牌——24 号登机口，13:40 开始登机。您问准点吗？目前准点。',
        },
        choices: [
          { en: 'Great, gate 24 at 13:40. Where is security check from here?', zh: '好，13:40 在 24 号口。安检往哪走？', quality: 'best', feedback: '复述时间口 + 问下一站方向，机场动线满分。' },
          { en: 'OK. Where is security?', zh: '好。安检在哪？', quality: 'ok', feedback: '实用；复述 gate 和时间可避免走错。' },
          { en: 'I go where for the safe check thing?', zh: '我去哪做安全检查东西？（生硬）', quality: 'weak', feedback: '安检是 security check。说：Where is security check?' },
        ],
        speechTip: 'boarding pass 连读 /BOR-ding-pæs/；gate 读 /geit/。',
      },
      {
        system: {
          en: 'Straight ahead, then left after duty-free. Have a wonderful flight to London!',
          zh: '直走，过免税店后左转。祝您伦敦之行愉快！',
        },
        choices: [
          { en: 'Thank you so much — enjoy your shift!', zh: '非常感谢，班上顺利！', quality: 'best', feedback: '对工作人员祝 shift 顺利，暖心又地道。' },
          { en: 'Thanks a lot. Bye!', zh: '多谢，再见。', quality: 'ok', feedback: '自然；enjoy your shift 是加分项。' },
          { en: 'OK you too work hard bye.', zh: '好你也辛苦再见（直译）。', quality: 'weak', feedback: '地道说法：Thank you — enjoy your shift!' },
        ],
        speechTip: 'duty-free 连读 /DU-ti-friː/；shift 短促收 /ʃift/。',
      },
      {
        system: {
          en: 'Security is a breeze, gate 24 is right there, and 14C is waiting — London, here you come.',
          zh: '安检顺利，24 号口就在眼前，14C 座位等你——伦敦，你来了。',
        },
        choices: [
          { en: 'Boarding pass ready, coffee in hand. Trip officially started!', zh: '登机牌就绪，咖啡在手，旅程正式开始！', quality: 'best', feedback: 'officially started 表达仪式感，收尾漂亮。' },
          { en: 'All done. Now I wait for boarding.', zh: '都办好了，等登机。', quality: 'ok', feedback: '达意；Trip officially started! 更有气氛。' },
          { en: 'I am sit and wait the plane call me.', zh: '我坐着等飞机叫我（直译）。', quality: 'weak', feedback: '等登机说：Now I wait for boarding.' },
        ],
        speechTip: 'officially 五音节 /ə-FI-shə-li/，重音在 FI。',
      },
    ],
    completion: {
      en: 'Bag checked, aisle seat secured, gate confirmed — Heathrow, here you come!',
      zh: '行李托运、过道座到手、登机口确认——希思罗，出发！',
    },
  },
  {
    id: 'b1-passport-control',
    level: 'B1',
    category: '旅行',
    title: 'Passport Control',
    titleZh: '入境问答',
    minutes: 6,
    intro: {
      en: 'You land at Heathrow and join the queue at passport control. The officer studies your face and passport with practiced eyes.',
      zh: '你在希思罗落地，排进入境通道。入境官用老练的眼神打量你的脸和护照。',
    },
    roles: {
      system: { name: 'Border Officer', nameZh: '入境官' },
      user: { name: 'Visitor', nameZh: '访客' },
    },
    tips: [
      '入境回答要简短诚实：目的 + 时长 + 住处三件套。',
      '被怀疑时保持冷静，如实回答，可补充材料：Here are my return tickets.',
    ],
    keyPhrases: [
      { en: 'I am here for a two-week study trip.', zh: '我来参加为期两周的游学。' },
      { en: 'I will stay at a hostel in central London.', zh: '我住在伦敦市中心的青旅。' },
      { en: 'Here are my return tickets.', zh: '这是我的返程票。' },
    ],
    turns: [
      {
        system: {
          en: 'Next, please. Good afternoon. What is the purpose of your visit?',
          zh: '下一位。下午好。您此行的目的是什么？',
        },
        choices: [
          { en: 'Study — a two-week English course in London.', zh: '学习——伦敦为期两周的英语课程。', quality: 'best', feedback: '目的 + 时长一次讲清，入境官最爱简洁明确的回答。' },
          { en: 'I come to study English maybe two weeks.', zh: '我来学英语，大概两周。', quality: 'ok', feedback: '达意；maybe 改成 a…course of two weeks 更确定。' },
          { en: 'Many purpose — travel study and shop.', zh: '很多目的——旅游学习和购物（模糊）。', quality: 'weak', feedback: '入境回答要有重点：Study, for two weeks.' },
        ],
        speechTip: 'purpose 读 /PUR-pəs/；course 读 /kɔːrs/ 与"coarse"同音。',
      },
      {
        system: {
          en: 'And how long do you intend to stay?',
          zh: '您打算停留多久？',
        },
        choices: [
          { en: 'Exactly two weeks — I fly back on the 15th.', zh: '整整两周，15 号飞回。', quality: 'best', feedback: '给出具体返程日期，可信度直接拉满。' },
          { en: 'Two weeks only.', zh: '只待两周。', quality: 'ok', feedback: '简短；补上返程日期更稳妥。' },
          { en: 'Long time, maybe one month or more I think.', zh: '挺久，也许一个月或更久。', quality: 'weak', feedback: '签证两周就说两周，模糊回答会引起追问。' },
        ],
        speechTip: 'exactly 读 /ɪg-ZAKT-li/；on the 15th 读 /ən-ðə-fif-TEENθ/。',
      },
      {
        system: {
          en: 'Where will you be staying during your trip?',
          zh: '旅行期间住在哪里？',
        },
        choices: [
          { en: 'At the Blue Door Hostel in central London — I have the booking here.', zh: '伦敦市中心的蓝门青旅——预订信息在这里。', quality: 'best', feedback: '地名 + 主动出示预订，入境问答满分动作。' },
          { en: 'A hostel in London. I forgot the name, sorry.', zh: '伦敦的青旅。忘了名字，抱歉。', quality: 'ok', feedback: '诚恳但欠佳；把确认信打印或截图备好。' },
          { en: 'I sleep everywhere, hostel hotel friend house.', zh: '我到处睡，青旅酒店朋友家。', quality: 'weak', feedback: '入境官要明确地址：At…Hostel, with the booking here.' },
        ],
        speechTip: 'hostel 读 /HOS-təl/；central London 连读 /sen-trə-Lʌ-ndən/。',
      },
      {
        system: {
          en: 'Mm-hm. And who is paying for this trip?',
          zh: '嗯。此行的费用由谁承担？',
        },
        choices: [
          { en: 'I am — I saved up for it myself. Here are my bank statements.', zh: '我自己，攒了很久。这是我的银行流水。', quality: 'best', feedback: '自己承担 + 出示财力证明，最有说服力的组合。' },
          { en: 'My parents pay, I have a letter from them.', zh: '父母出资，我有他们的信。', quality: 'ok', feedback: '如实回答即可，资助信是加分材料。' },
          { en: 'Money no problem, I have many money.', zh: '钱没问题我有很多钱（表达不当）。', quality: 'weak', feedback: '回答出资人：I am paying for it myself.' },
        ],
        speechTip: 'saved up 连读 /seiv-dʌp/；statements 重音在 STATE。',
      },
      {
        system: {
          en: 'Very good. Do you have anything to declare — food, plants, large sums of cash?',
          zh: '很好。有需要申报的物品吗——食品、植物、大额现金？',
        },
        choices: [
          { en: 'Nothing to declare, just clothes and books.', zh: '没有需要申报的，只有衣物和书。', quality: 'best', feedback: 'Nothing to declare 是标准回答，补一句物品更具体。' },
          { en: 'No, I think no.', zh: '没有，应该没有。', quality: 'ok', feedback: '可以；确定地说 Nothing to declare 更稳。' },
          { en: 'Declare? What is declare I no have.', zh: '申报？什么是申报我没有（混乱）。', quality: 'weak', feedback: '记固定句：Nothing to declare.' },
        ],
        speechTip: 'declare 读 /di-KLEə/；nothing 的 /θ/ 要咬舌。',
      },
      {
        system: {
          en: 'All clear. Welcome to the UK — enjoy your studies, and mind the rain!',
          zh: '都清楚了。欢迎来到英国——学习愉快，注意防雨！',
        },
        choices: [
          { en: 'Thank you very much, officer. Have a good one!', zh: '非常感谢，官先生。祝您顺利！', quality: 'best', feedback: 'Have a good one 是对工作人员地道友好的道别。' },
          { en: 'Thanks! Bye!', zh: '谢谢！再见。', quality: 'ok', feedback: '自然；Have a good one 更显功夫。' },
          { en: 'OK UK I go rain no problem.', zh: '好英国我去下雨没问题（混乱）。', quality: 'weak', feedback: '收尾说：Thank you very much!' },
        ],
        speechTip: 'Have a good one 连读 /hə-və-gu-dwʌn/。',
      },
    ],
    completion: {
      en: 'Stamps in the passport, bags on the trolley — you talked your way into the UK in perfect English.',
      zh: '护照盖章、行李上推车——你用流利的英语顺利入境英国。',
    },
  },
  {
    id: 'b1-restaurant-reservation',
    level: 'B1',
    category: '餐饮',
    title: 'Restaurant Reservation & Complaint',
    titleZh: '餐厅订位与投诉',
    minutes: 7,
    intro: {
      en: 'You booked a table for two at a popular bistro. When you arrive, something is not quite right with your booking.',
      zh: '你在一家热门小酒馆订了双人桌。到店后发现预订出了点问题。',
    },
    roles: {
      system: { name: 'Head Waiter', nameZh: '领班' },
      user: { name: 'Guest', nameZh: '客人' },
    },
    tips: [
      '礼貌投诉三步：说明问题（There seems to be a mistake…）→ 提出期望（Could you…）→ 表示感谢。',
      '订位要素：日期、时间、人数、姓氏，一句话讲全。',
    ],
    keyPhrases: [
      { en: 'I would like to book a table for two at 7 pm.', zh: '我想订今晚 7 点的双人桌。' },
      { en: 'There seems to be a mistake with my booking.', zh: '我的预订似乎出了点问题。' },
      { en: 'Could you sort this out for me?', zh: '能帮我处理一下吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good evening! Welcome to Olive and Vine. Do you have a reservation?',
          zh: '晚上好！欢迎光临 Olive and Vine。请问有预订吗？',
        },
        choices: [
          { en: 'Yes, a table for two at 7 pm, under the name Chen.', zh: '有，7 点双人桌，姓氏陈。', quality: 'best', feedback: '时间、人数、姓名三要素齐全——订位标准句。' },
          { en: 'I book this afternoon for two people.', zh: '我今天下午订了两人的。', quality: 'ok', feedback: '信息对；报出 under the name + 时间更清楚。' },
          { en: 'Two person eat here now I book before.', zh: '两人现在吃饭之前订了（混乱）。', quality: 'weak', feedback: '标准句：A table for two at seven, under Chen.' },
        ],
        speechTip: 'reservation 读 /re-zə-VEI-shən/；under the name 连读 /ʌn-də-ðə-neim/。',
      },
      {
        system: {
          en: 'Let me see… hmm, I am afraid I can only find a booking for four at 7:30 under Chen.',
          zh: '我查一下……嗯，恐怕只查到陈女士/先生 7 点半的四人预订。',
        },
        choices: [
          { en: 'There seems to be a mistake — I booked for two at 7:00. Could you sort this out?', zh: '似乎弄错了——我订的是 7 点两位。能帮我处理一下吗？', quality: 'best', feedback: '礼貌投诉三件套：指出问题 + 事实 + 请求解决，教科书级。' },
          { en: 'That is wrong. My book is seven two people.', zh: '错了。我订的是七点两个人。', quality: 'ok', feedback: '指出错误了；加上 Could you sort this out? 更易解决。' },
          { en: 'You restaurant make mistake not me why.', zh: '你们餐厅弄错不是我为什么（质问）。', quality: 'weak', feedback: '抱怨要给对方台阶：There seems to be a mistake…' },
        ],
        speechTip: 'sort this out 连读 /sɔr-ðis-aut/；mistake 重音在 MIS。',
      },
      {
        system: {
          en: 'My apologies — the 7:00 slot for two is right here, my colleague entered it wrongly. Your table will be ready in five minutes.',
          zh: '非常抱歉——7 点双人桌就在这里，是同事录错了。您的桌子 5 分钟后就好。',
        },
        choices: [
          { en: 'No worries, these things happen. Five minutes is fine.', zh: '没关系，常有的事。五分钟没问题。', quality: 'best', feedback: 'These things happen 是宽容大气的万能回应。' },
          { en: 'OK, I can wait five minute.', zh: '好，我可以等五分钟。', quality: 'ok', feedback: '自然；No worries, these things happen 更显风度。' },
          { en: 'You must give me free food for error.', zh: '你们必须因为错误给我免费食物（过激）。', quality: 'weak', feedback: '小错宽容回应：No worries. Five minutes is fine.' },
        ],
        speechTip: 'these things happen 连读 /ðiːz-THING-zHæ-pən/。',
      },
      {
        system: {
          en: 'Wonderful. In the meantime, can I start you off with something to drink?',
          zh: '太好了。等待期间，要先来点什么喝的吗？',
        },
        choices: [
          { en: 'Two sparkling waters, please — we will order wine with dinner.', zh: '两杯气泡水，酒配餐时再点。', quality: 'best', feedback: '先水后酒的说辞很老练，节奏感满分。' },
          { en: 'Water, please. Two.', zh: '水，两杯。', quality: 'ok', feedback: '清楚；sparkling water（气泡水）或 still water（无气泡）要分清。' },
          { en: 'Give drink first I thirsty.', zh: '先给喝的我渴（生硬）。', quality: 'weak', feedback: '点饮料：Two sparkling waters, please.' },
        ],
        speechTip: 'sparkling 读 /SPAR-kliŋ/，g 不发音。',
      },
      {
        system: {
          en: 'Sparkling water for two, right away. Your table by the window is now ready — please follow me.',
          zh: '两杯气泡水马上来。靠窗的桌子好了——请跟我来。',
        },
        choices: [
          { en: 'Lovely, thank you. This window seat is perfect.', zh: '太好了，谢谢。这个窗边位完美。', quality: 'best', feedback: 'Lovely + 具体夸赞，英式餐厅氛围拉满。' },
          { en: 'Thanks. The seat is good.', zh: '谢谢，座位不错。', quality: 'ok', feedback: '达意；Lovely, thank you 更上口。' },
          { en: 'Window good I sit here now.', zh: '窗好我坐这现在（直译）。', quality: 'weak', feedback: '称赞座位：This seat is perfect.' },
        ],
        speechTip: 'perfect 读 /PUR-fikt/，ct 清晰收尾。',
      },
      {
        system: {
          en: 'Enjoy your evening at Olive and Vine — the roast lamb comes highly recommended tonight!',
          zh: '祝您今晚用餐愉快——今晚的烤羊排特别推荐！',
        },
        choices: [
          { en: 'Perfect, we will give it a try. Thanks for sorting out the booking!', zh: '好，我们试试。也谢谢你把预订处理好！', quality: 'best', feedback: 'give it a try + 感谢解决问题，闭环漂亮。' },
          { en: 'OK, lamb for us. Thank you.', zh: '好，我们点羊排。谢谢。', quality: 'ok', feedback: '自然；加 we will give it a try 更地道。' },
          { en: 'Lamb is good I eat two lamb.', zh: '羊排好我吃两份羊排（生硬）。', quality: 'weak', feedback: '接受推荐：We will give it a try.' },
        ],
        speechTip: 'recommended 读 /re-kə-MEN-did/，重音在 MEN。',
      },
    ],
    completion: {
      en: 'Mistake solved with a smile, window table secured, lamb on the way — complaint handled like a pro.',
      zh: '预订失误微笑化解、窗边位到手、烤羊排上路——投诉处理得像行家。',
    },
  },
  {
    id: 'b1-meeting-new-people',
    level: 'B1',
    category: '社交',
    title: 'Meeting New People at a Party',
    titleZh: '派对上结识新朋友',
    minutes: 6,
    intro: {
      en: 'Your roommate drags you to a housewarming party. You know nobody, and someone approaches with two cups of punch.',
      zh: '室友拉你去乔迁派对。你谁都不认识，这时有人端着两杯果饮向你走来。',
    },
    roles: {
      system: { name: 'Alex', nameZh: '亚历克斯' },
      user: { name: 'You', nameZh: '你' },
    },
    tips: [
      '小聊三板斧：自我介绍 → 问对方 → 找共同点。',
      '告别说 It was really nice talking to you，比单纯 bye 留下的印象好。',
    ],
    keyPhrases: [
      { en: 'Hi, I am Li Wei — I live with Sam next door.', zh: '你好，我是李伟，和隔壁的山姆合住。' },
      { en: 'How do you know the host?', zh: '你怎么认识主人的？' },
      { en: 'It was really nice talking to you.', zh: '跟你聊得很开心。' },
    ],
    turns: [
      {
        system: {
          en: 'Hey! Great party, right? I am Alex — I work with Sam. And you are…?',
          zh: '嗨！派对很棒吧？我是亚历克斯，和山姆是同事。你是……？',
        },
        choices: [
          { en: 'Hi Alex, I am Li Wei — I live with Sam next door.', zh: '嗨亚历克斯，我是李伟，和山姆隔壁合住。', quality: 'best', feedback: '名字 + 与主人关系，自我介绍信息刚好。' },
          { en: 'My name Li Wei, I friend Sam.', zh: '我叫李伟，山姆朋友。', quality: 'ok', feedback: '达意；I live with Sam next door 更具体。' },
          { en: 'You first say your family name please.', zh: '你先说你的姓（生硬）。', quality: 'weak', feedback: '对方已自我介绍，直接回介绍自己即可。' },
        ],
        speechTip: 'I am Li Wei 连读 /ai-əm-li-WEI/，名字重读。',
      },
      {
        system: {
          en: 'Li Wei, got it! So how are you finding the neighbourhood?',
          zh: '李伟，记住了！你觉得这个街区怎么样？',
        },
        choices: [
          { en: 'Really nice so far — the park nearby is my favourite spot.', zh: '目前感觉很好——附近的公园是我最爱去的地方。', quality: 'best', feedback: '评价 + 具体细节，让对话有得聊。' },
          { en: 'It is good, very quiet.', zh: '不错，很安静。', quality: 'ok', feedback: '简短；补一个具体去处（公园/咖啡馆）更易续聊。' },
          { en: 'Neighbourhood is a place I live in.', zh: '街区是我住的地方（废话）。', quality: 'weak', feedback: '回答感受：It is really nice so far.' },
        ],
        speechTip: 'favourite 读 /FEI-və-rit/；spot 收尾干脆。',
      },
      {
        system: {
          en: 'Oh, Riverside Park? I jog there most mornings! Do you run too?',
          zh: '哦，河滨公园？我大多数早晨在那跑步！你也跑吗？',
        },
        choices: [
          { en: 'Sometimes! We should go for a jog together some weekend.', zh: '偶尔跑！周末可以一起 jog 一次。', quality: 'best', feedback: '回应共同点 + 发出轻松邀约，社交高手。' },
          { en: 'Yes, I run sometimes.', zh: '嗯，我偶尔跑。', quality: 'ok', feedback: '可以；顺势发出邀约对话会更热络。' },
          { en: 'Run is sport I no do sport.', zh: '跑步是运动我不做运动（生硬）。', quality: 'weak', feedback: '礼貌回应：Not really, but I walk there a lot.' },
        ],
        speechTip: 'sometimes 读 /SUM-taimz/，h 不发音。',
      },
      {
        system: {
          en: 'Deal! Saturday at nine, coffee after? Now, if you will excuse me, I need to refill this punch bowl.',
          zh: '说定了！周六九点，跑完喝咖啡？失陪一下，我去续果饮。',
        },
        choices: [
          { en: 'Saturday nine sounds perfect. See you in a bit, Alex!', zh: '周六九点没问题，一会儿见，亚历克斯！', quality: 'best', feedback: '确认细节 + See you in a bit，地道收尾。' },
          { en: 'OK Saturday. See you.', zh: '好，周六。见。', quality: 'ok', feedback: '简短；See you in a bit 更自然。' },
          { en: 'I wait you Saturday punch drink go.', zh: '我等你周六果饮去（混乱）。', quality: 'weak', feedback: '确认邀约：Saturday at nine sounds perfect.' },
        ],
        speechTip: 'See you in a bit 连读 /siː-ju-wi-nə-bit/。',
      },
      {
        system: {
          en: 'Later, Alex waves from the kitchen. By the snack table, another guest smiles at you.',
          zh: '稍后，亚历克斯从厨房挥手。零食桌旁，另一位客人对你微笑。',
        },
        choices: [
          { en: 'Hi there! Lovely party — have you tried the lemon tart yet?', zh: '你好！派对很棒——尝过柠檬挞了吗？', quality: 'best', feedback: '用食物开启第二段对话，派对社交万能钥匙。' },
          { en: 'Hello. The food is nice.', zh: '你好。吃的不错。', quality: 'ok', feedback: '自然；用问句开启更容易聊起来。' },
          { en: 'You eat also? We same eat.', zh: '你也吃？我们同样吃（生硬）。', quality: 'weak', feedback: '开启话题：Have you tried the lemon tart yet?' },
        ],
        speechTip: 'Have you tried 连读 /hə-vju-traid/；yet 轻收。',
      },
      {
        system: {
          en: 'The evening flies by. Your roommate is ready to leave, and Alex gives you a thumbs-up from across the room.',
          zh: '夜晚过得飞快。室友准备离开，亚历克斯隔着人群对你竖起大拇指。',
        },
        choices: [
          { en: 'It was really nice talking to you, Alex! See you Saturday!', zh: '和你聊得很开心，亚历克斯！周六见！', quality: 'best', feedback: 'It was really nice talking to you——小聊告别金句。' },
          { en: 'Bye Alex, see you soon.', zh: '再见亚历克斯，回见。', quality: 'ok', feedback: '自然；加上 nice talking to you 印象更深。' },
          { en: 'I go now home you Saturday me run.', zh: '我现在回家你周六我跑（混乱）。', quality: 'weak', feedback: '告别金句：It was really nice talking to you!' },
        ],
        speechTip: 'It was really nice 三连读，语调放缓表真诚。',
      },
    ],
    completion: {
      en: 'Two new contacts, one jogging date, zero awkward silences — party socialising unlocked!',
      zh: '两个新朋友、一次约跑、零冷场——派对社交技能解锁！',
    },
  },
  {
    id: 'b1-pharmacy-visit',
    level: 'B1',
    category: '医疗',
    title: 'At the Pharmacy',
    titleZh: '药店买药',
    minutes: 6,
    intro: {
      en: 'You have had a sore throat and a runny nose for two days. You walk into a pharmacy to find something over the counter.',
      zh: '你嗓子疼、流鼻涕两天了，走进药店想买点非处方药。',
    },
    roles: {
      system: { name: 'Pharmacist', nameZh: '药剂师' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '描述症状三要素：部位（throat/head）+ 症状（sore/runny）+ 时长（for two days）。',
      '追问用药说明：How often should I take it? / Are there any side effects?',
    ],
    keyPhrases: [
      { en: 'I have had a sore throat for two days.', zh: '我嗓子疼两天了。' },
      { en: 'How often should I take this?', zh: '这个药多久吃一次？' },
      { en: 'Are there any side effects?', zh: '有副作用吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good afternoon. What seems to be the problem today?',
          zh: '下午好。今天哪里不舒服？',
        },
        choices: [
          { en: 'I have had a sore throat and a runny nose for two days.', zh: '嗓子疼流鼻涕两天了。', quality: 'best', feedback: '症状 + 时长，药剂师最需要的信息一次给全。' },
          { en: 'My throat is pain and nose water two day.', zh: '我喉咙痛鼻子水两天（直译）。', quality: 'ok', feedback: '意思到了；sore throat / runny nose 是固定说法。' },
          { en: 'I am sick give medicine strong.', zh: '我病了给猛药（表达不当）。', quality: 'weak', feedback: '先描述症状，让药剂师决定用药。' },
        ],
        speechTip: 'sore 读 /sɔːr/；runny 重音在 RUN。',
      },
      {
        system: {
          en: 'I see. Any fever or cough along with it?',
          zh: '明白了。有没有发烧或咳嗽？',
        },
        choices: [
          { en: 'A slight cough at night, but no fever.', zh: '夜里轻微咳嗽，但不发烧。', quality: 'best', feedback: '轻微 + 范围限定，描述症状很有分寸。' },
          { en: 'Small cough, no fever.', zh: '小咳嗽，没发烧。', quality: 'ok', feedback: '达意；a slight cough 更准确。' },
          { en: 'Cough big in night sleep no.', zh: '咳嗽大在夜里睡不着（混乱）。', quality: 'weak', feedback: '说：A slight cough at night, but no fever.' },
        ],
        speechTip: 'slight 读 /slait/；fever 重音在 FE。',
      },
      {
        system: {
          en: 'Understood. Are you currently taking any other medication, or allergic to anything?',
          zh: '了解。你现在在服其他药吗？对什么过敏吗？',
        },
        choices: [
          { en: 'No other medication, but I am allergic to penicillin.', zh: '没在服药，但我对青霉素过敏。', quality: 'best', feedback: '主动报告过敏史——用药安全关键信息。' },
          { en: 'No medicine now. Allergy… no.', zh: '现在没吃药。过敏……没有。', quality: 'ok', feedback: '若真有过敏一定要说：I am allergic to…' },
          { en: 'I eat many medicine all good all time.', zh: '我吃很多药一直都好（无效信息）。', quality: 'weak', feedback: '如实回答：I am not taking anything / I am allergic to…' },
        ],
        speechTip: 'allergic 读 /ə-LUR-jik/；penicillin 重音在 pe-ci-LILL-in 的 LILL。',
      },
      {
        system: {
          en: 'Thank you — penicillin noted. I recommend this throat spray and these lozenges. How often should you take it? Two sprays every four hours.',
          zh: '谢谢——青霉素过敏已记录。推荐这个咽喉喷雾和润喉糖。多久用一次？每 4 小时喷两下。',
        },
        choices: [
          { en: 'Two sprays every four hours, got it. Are there any side effects?', zh: '每 4 小时两喷，明白。有副作用吗？', quality: 'best', feedback: '复述用法 + 主动问副作用，安全用药示范。' },
          { en: 'Every four hour two time. Side effect?', zh: '四小时两次。副作用？', quality: 'ok', feedback: '关键点对；复述完整句更保险。' },
          { en: 'OK I spray mouth many time ok.', zh: '好我喷嘴很多次好（混乱）。', quality: 'weak', feedback: '确认用法：Two sprays every four hours, right?' },
        ],
        speechTip: 'sprays 读 /spreiz/；side effects 连读 /sai-dɪ-fekts/。',
      },
      {
        system: {
          en: 'Mild ones possible — drowsiness, so do not drive right after taking it. Anything else I can help with?',
          zh: '可能有轻微副作用——嗜睡，所以服药后不要开车。还需要什么？',
        },
        choices: [
          { en: 'That is good to know. Could I also get some vitamin C drops?', zh: '了解了。再拿一点维生素 C 含片可以吗？', quality: 'best', feedback: '确认信息 + 顺手补购，收尾高效。' },
          { en: 'OK no driving. Vitamin C, please.', zh: '好不开车。维生素C。', quality: 'ok', feedback: '都抓到了；That is good to know 更自然。' },
          { en: 'I no drive I walk car no have.', zh: '我不开车我走没车（跑题）。', quality: 'weak', feedback: '回应提醒：Got it, I will not drive.' },
        ],
        speechTip: 'drowsiness 读 /DROW-zi-nəs/；vitamin 英音 /VIT-ə-min/。',
      },
      {
        system: {
          en: 'Right away. That will be 8.60 — and remember, if the fever shows up, see a GP, not just the pharmacy.',
          zh: '马上来。一共 8.6 英镑——记住，如果发烧了要去看全科医生，不只是靠药店。',
        },
        choices: [
          { en: 'Understood, I will keep an eye on it. Thanks for the advice!', zh: '明白，我会留意的。谢谢建议！', quality: 'best', feedback: 'keep an eye on it 表达"留意"，收尾漂亮。' },
          { en: 'OK thank you doctor… pharmacist!', zh: '好谢谢医生……药剂师！', quality: 'ok', feedback: '自我纠正很真实；I will keep an eye on it 更好。' },
          { en: 'I no fever you go GP yourself.', zh: '我不发烧你去 GP 你自己（混乱）。', quality: 'weak', feedback: '回应建议：Understood, I will keep an eye on it.' },
        ],
        speechTip: 'keep an eye on it 连读 /kiː-pə-nai-ɔ-nit/。',
      },
    ],
    completion: {
      en: 'Symptoms described, allergy declared, dosage confirmed — you handled your health in English like a champ.',
      zh: '症状说清、过敏报备、用法确认——用英语打理健康，稳！',
    },
  },
  {
    id: 'b1-hotel-issue',
    level: 'B1',
    category: '旅行',
    title: 'Broken Air Conditioning at the Hotel',
    titleZh: '酒店空调报修换房',
    minutes: 7,
    intro: {
      en: 'It is 11 pm and the air conditioning in your room has stopped — the room feels like a sauna. You call the front desk.',
      zh: '晚上 11 点，房间空调停了——屋里热得像蒸笼。你拨通了前台电话。',
    },
    roles: {
      system: { name: 'Front Desk', nameZh: '前台' },
      user: { name: 'Guest', nameZh: '客人' },
    },
    tips: [
      '报修先报房号再描述问题："This is Room 1208. The AC isn\'t working."',
      '接受方案同时留退路："If it can\'t be fixed tonight, I\'d like to change rooms."',
      '换房要确认价格与权益不变："Is breakfast still included?"',
    ],
    keyPhrases: [
      { en: 'The air conditioning in my room isn\'t working.', zh: '我房间的空调坏了。' },
      { en: 'Could you move me to a similar room tonight?', zh: '今晚能给我换一间类似的房吗？' },
      { en: 'Would the new room be the same price?', zh: '新房间价格一样吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Front desk, good evening. How may I help you?',
          zh: '前台，晚上好。有什么可以帮您？',
        },
        choices: [
          {
            en: 'Good evening. This is Room 1208. The air conditioning stopped working about an hour ago.',
            zh: '晚上好。我是 1208 房。空调大约一小时前停了。',
            quality: 'best',
            feedback: '房号+问题+时间线一次报齐，前台可直接派单，无需来回追问。',
          },
          {
            en: 'Hello. My room is very hot. AC broken.',
            zh: '你好。房间很热。空调坏了。',
            quality: 'ok',
            feedback: '问题说清了但漏了房号；前台没有房号无法派维修单。',
          },
          {
            en: 'Your hotel is terrible! Fix everything now!',
            zh: '你们酒店太差了！立刻全部修好！',
            quality: 'weak',
            feedback: '发泄式投诉让前台忙着安抚情绪而不是派单；冷静描述才能最快解决。',
          },
        ],
        speechTip: 'air conditioning 连读 /ˈeə-kən-ˌdɪ-ʃə-nɪŋ/；stopped working 连读 /stɒpt-ˈwɜː-kɪŋ/。',
      },
      {
        system: {
          en: 'I\'m sorry about that, sir. I can send an engineer up right away.',
          zh: '非常抱歉，先生。我可以马上派工程师上去。',
        },
        choices: [
          {
            en: 'An engineer sounds good — but it\'s already eleven. If it can\'t be fixed tonight, I\'d like to change rooms.',
            zh: '派工程师可以——不过已经 11 点了，今晚修不好的话，我想换个房间。',
            quality: 'best',
            feedback: '先接受方案再预留退路，两头都顾到，处理效率最高。',
          },
          {
            en: 'OK, send engineer.',
            zh: '好，派工程师吧。',
            quality: 'ok',
            feedback: '配合度高但没有 Plan B；如果修不好，你还得再打一次电话。',
          },
          {
            en: 'No engineer. Just give me a new room now.',
            zh: '不要工程师。直接给我换房。',
            quality: 'weak',
            feedback: '拒绝检修直接换房，流程反而更慢；维修可能十分钟就能搞定。',
          },
        ],
        speechTip: 'engineer 读 /ˌen-dʒɪˈnɪə/，重音在 neer；fixed tonight 连读 /fɪkst-təˈnaɪt/。',
      },
      {
        system: {
          en: 'Of course. The engineer is on floor twelve now... he says the compressor needs a part we don\'t have tonight.',
          zh: '当然可以。工程师已经在 12 层了……他说压缩机缺一个今晚备件库里没有的零件。',
        },
        choices: [
          {
            en: 'In that case, could you move me to a similar room tonight?',
            zh: '那样的话，今晚能给我换一间类似的房吗？',
            quality: 'best',
            feedback: '顺着新信息切换方案，"in that case" 让过渡礼貌自然。',
          },
          {
            en: 'So... new room, yes?',
            zh: '所以……换房，是吧？',
            quality: 'ok',
            feedback: '方向对了，但"similar room"这个要求没提，可能被分到差一档的房。',
          },
          {
            en: 'I sleep in the hallway then!',
            zh: '那我睡走廊好了！',
            quality: 'weak',
            feedback: '赌气话解决不了任何事；明确说出你想要的具体解决方案。',
          },
        ],
        speechTip: 'compressor 读 /kəm-ˈpre-sə/；similar room 连读 /ˈsɪ-mə-lə-ruːm/。',
      },
      {
        system: {
          en: 'We have a twin room on floor ten available at the same rate. Would that be all right?',
          zh: '10 层有一间标准双床房，价格相同。您看可以吗？',
        },
        choices: [
          {
            en: 'A twin is fine for one night. Is breakfast still included?',
            zh: '双床房住一晚没问题。早餐还包含吗？',
            quality: 'best',
            feedback: '接受替代方案同时确认权益不变，成熟住客的标准操作。',
          },
          {
            en: 'OK, twin. Same price?',
            zh: '行，双床房。价格一样吗？',
            quality: 'ok',
            feedback: '确认了价格却漏了早餐等权益；价格不变不代表所有权益不变。',
          },
          {
            en: 'Twin? I want a suite! Free upgrade!',
            zh: '双床房？我要套房！免费升级！',
            quality: 'weak',
            feedback: '借故障强索升级会让前台为难，诉求要合理才走得通。',
          },
        ],
        speechTip: 'twin room 读 /twɪn-ruːm/；available 读 /əˈveɪ-lə-bəl/。',
      },
      {
        system: {
          en: 'Yes, breakfast is unchanged. I\'ll have a new key ready — it takes about ten minutes.',
          zh: '是的，早餐不变。我马上准备新房卡——大约十分钟。',
        },
        choices: [
          {
            en: 'Ten minutes works. Could housekeeping help move my luggage?',
            zh: '十分钟没问题。能叫客房部帮我把行李搬过去吗？',
            quality: 'best',
            feedback: '顺势提出合理请求，把换房的麻烦降到最低。',
          },
          {
            en: 'OK. Luggage... heavy.',
            zh: '好。行李……很重。',
            quality: 'ok',
            feedback: '暗示了需求但没有直接提出；"Could you help with..." 才是明确请求。',
          },
          {
            en: 'You carry the bags yourself!',
            zh: '你自己来搬行李！',
            quality: 'weak',
            feedback: '命令前台人员搬运不合规程；请 housekeeping 按流程安排才对。',
          },
        ],
        speechTip: 'housekeeping 读 /ˈhaʊs-ˌkiː-pɪŋ/，重音在 house；luggage 读 /ˈlʌ-ɡɪdʒ/。',
      },
      {
        system: {
          en: 'Certainly, someone will be right up. Again, our apologies for tonight.',
          zh: '当然，马上有人上去。再次为今晚的事致歉。',
        },
        choices: [
          {
            en: 'Thanks for sorting it out so quickly. Good night.',
            zh: '谢谢你们这么快就处理好了。晚安。',
            quality: 'best',
            feedback: '感谢对方的高效处置，冲突以双赢收场——投诉的最高境界。',
          },
          {
            en: 'OK, thank you.',
            zh: '好，谢谢。',
            quality: 'ok',
            feedback: '合格；点出 "sorting it out quickly" 让感谢更有分量。',
          },
          {
            en: 'You owe me breakfast for two!',
            zh: '你们欠我两份早餐！',
            quality: 'weak',
            feedback: '索赔过头把好处理变成新矛盾；合理的补偿酒店已主动给到。',
          },
        ],
        speechTip: 'sorting it out 连读 /ˈsɔː-tɪ-nɪt-aʊt/；apologies 读 /ə-ˈpɒ-lə-dʒiz/。',
      },
    ],
    completion: {
      en: 'Problem reported, fallback agreed, room swapped without a war — hospitality troubleshooting, mastered.',
      zh: '报修、留退路、零冲突换房——酒店问题处理课结业。',
    },
  },
  {
    id: 'b1-train-tickets',
    level: 'B1',
    category: '出行',
    title: 'Rebooking a Missed Train',
    titleZh: '火车站改签车票',
    minutes: 6,
    intro: {
      en: 'You missed the 9:30 train to Manchester because of traffic. You are at the ticket counter hoping to rebook.',
      zh: '因为堵车你错过了 9:30 去曼彻斯特的火车，正在售票窗口希望改签。',
    },
    roles: {
      system: { name: 'Ticket Clerk', nameZh: '售票员' },
      user: { name: 'Traveler', nameZh: '旅客' },
    },
    tips: [
      '改签开场："I\'d like to change my ticket to the next available train."',
      '改签费要先问："Is there a change fee?"（改签有手续费吗？）',
      '离开窗口前复述关键信息：车次、站台、座位。',
    ],
    keyPhrases: [
      { en: 'I\'d like to change my ticket to the next train.', zh: '我想把票改签到下一班。' },
      { en: 'Is there a change fee?', zh: '改签有手续费吗？' },
      { en: 'Which platform is it, and when does it arrive?', zh: '几号站台，几点到？' },
    ],
    turns: [
      {
        system: {
          en: 'Next, please! Good morning. Ticket or travel problem?',
          zh: '下一位！早上好。买票还是行程问题？',
        },
        choices: [
          {
            en: 'Morning. I missed the 9:30 to Manchester — could I change to the next available train?',
            zh: '早。我错过了 9:30 去曼彻斯特的车——能改到下一班吗？',
            quality: 'best',
            feedback: '车次+方向+诉求一次说全，售票员直接进入改签流程。',
          },
          {
            en: 'I miss train. Change ticket.',
            zh: '我错过车。改票。',
            quality: 'ok',
            feedback: '关键词有了，但"哪班车、去哪"都缺失，柜员还得反问两轮。',
          },
          {
            en: 'The train left without me! It\'s your fault!',
            zh: '火车把我甩下了！是你们的错！',
            quality: 'weak',
            feedback: '火车准点发车不是过错；指责开场只会拖慢自己的改签。',
          },
        ],
        speechTip: 'missed the 9:30 读 /mɪst-ðə-ˈnaɪn-θɜː-ti/；Manchester 读 /ˈmæn-tʃɪ-stə/。',
      },
      {
        system: {
          en: 'Happens to the best of us. The next one is 10:15, but only standard class is left.',
          zh: '谁都可能遇上。下一班 10:15，但只剩标准座了。',
        },
        choices: [
          {
            en: 'Standard is fine. Is there a change fee for missing it?',
            zh: '标准座可以。错过原班改签有手续费吗？',
            quality: 'best',
            feedback: '接受座位等级并立即确认费用，避免排到付钱才发现超预算。',
          },
          {
            en: 'OK standard. Fee?',
            zh: '好，标准座。手续费呢？',
            quality: 'ok',
            feedback: '两个问题都问了，只是省略句式；完整一点更从容。',
          },
          {
            en: 'First class only. I pay the same price.',
            zh: '只要一等座。我按原价付。',
            quality: 'weak',
            feedback: '一等座通常要补差价；"按原价"的期待不符合票价规则。',
          },
        ],
        speechTip: 'standard class 读 /ˈstæn-dəd-klɑːs/；change fee 连读 /tʃeɪndʒ-fiː/。',
      },
      {
        system: {
          en: 'For a missed advance ticket it\'s ten pounds, or free if you bought the flexible one. Which do you have?',
          zh: '特惠票改签收 10 镑，灵活票免费。您买的是哪种？',
        },
        choices: [
          {
            en: 'Mine is the flexible one — here, it\'s on my phone.',
            zh: '我的是灵活票——看，在手机上。',
            quality: 'best',
            feedback: '直接亮出票种和凭证，一句搞定资格确认。',
          },
          {
            en: 'I don\'t know. Check my phone for me?',
            zh: '我不知道。帮我看看手机？',
            quality: 'ok',
            feedback: '把票种确认推给柜员效率低；自己先看清票面再开口。',
          },
          {
            en: 'I refuse to pay anything extra.',
            zh: '我拒绝付任何额外费用。',
            quality: 'weak',
            feedback: '费用取决于票种而非意愿；先弄清规则再谈钱。',
          },
        ],
        speechTip: 'flexible 读 /ˈflek-sə-bəl/；advance ticket 读 /əd-ˈvɑːns-ˈtɪ-kɪt/。',
      },
      {
        system: {
          en: 'Flexible — perfect, no fee. Ten pounds saved. Window or aisle seat?',
          zh: '灵活票——完美，免手续费，省下 10 镑。靠窗还是靠过道？',
        },
        choices: [
          {
            en: 'A window seat facing forward, please — I get carsick on trains otherwise.',
            zh: '请给我朝前的靠窗座——不然我坐火车会晕。',
            quality: 'best',
            feedback: '给出偏好+原因，柜员更容易帮你匹配到合适座位。',
          },
          {
            en: 'Window.',
            zh: '靠窗。',
            quality: 'ok',
            feedback: '简洁有效；补充朝向偏好会更容易拿到满意的座位。',
          },
          {
            en: 'Any seat. Whatever.',
            zh: '随便。无所谓。',
            quality: 'weak',
            feedback: '"随便"听起来像不满；至少说清窗或过道。',
          },
        ],
        speechTip: 'aisle 的 s 不发音，读 /aɪl/，与 I\'ll 同音；facing forward 连读 /ˈfeɪ-sɪŋ-ˈfɔː-wəd/。',
      },
      {
        system: {
          en: 'Done: 10:15, platform 6, seat 42A, arriving 12:40. Anything else?',
          zh: '改好了：10:15 发车，6 号站台，42A 座，12:40 到达。还需要别的吗？',
        },
        choices: [
          {
            en: 'Platform six — and it arrives at 12:40. Got it. Thank you!',
            zh: '6 号站台——12:40 到。记住了，谢谢！',
            quality: 'best',
            feedback: '复述站台+到达时间两个最关键信息，防上错车防错过接驳。',
          },
          {
            en: 'Platform six... OK.',
            zh: '6 号站台……好。',
            quality: 'ok',
            feedback: '只确认了站台；到达时间对接站人很重要，一起复述更好。',
          },
          {
            en: 'You said... six? Four? Forget it.',
            zh: '你说的……是 6？4 算了。',
            quality: 'weak',
            feedback: '放弃确认是最危险的收尾；听不清就请对方再说一遍。',
          },
        ],
        speechTip: '42A 读 "forty-two A"；arriving 读 /əˈraɪ-vɪŋ/。',
      },
      {
        system: {
          en: 'Platform 6, boarding starts at 10:05. The coffee shop is right behind you!',
          zh: '6 号站台，10:05 开始检票。咖啡店就在你身后！',
        },
        choices: [
          {
            en: 'You\'re a star. Thank you very much!',
            zh: '你太棒了。非常感谢！',
            quality: 'best',
            feedback: '热情感谢+接住对方的小提示，把例行公事变成愉快互动。',
          },
          {
            en: 'Thanks a lot.',
            zh: '多谢。',
            quality: 'ok',
            feedback: '礼貌合格；回应对方的咖啡提示会更有人情味。',
          },
          {
            en: 'Finally! Took forever!',
            zh: '终于好了！慢死了！',
            quality: 'weak',
            feedback: '改签本就比买票流程长，抱怨收尾毁掉全程合作。',
          },
        ],
        speechTip: 'boarding 读 /ˈbɔː-dɪŋ/；You\'re a star 连读 /jɔːr-ə-stɑː/。',
      },
    ],
    completion: {
      en: 'Missed train, zero panic, fee waived, seat locked — travel setbacks handled like a pro.',
      zh: '错过车、零慌乱、免手续费、座位锁定——旅途意外从容化解。',
    },
  },
  {
    id: 'b1-sim-card',
    level: 'B1',
    category: '购物',
    title: 'Buying a Local SIM Card',
    titleZh: '购买本地电话卡',
    minutes: 6,
    intro: {
      en: 'You just landed and your phone has no data. At the airport telecom shop you want a local SIM for a two-week trip.',
      zh: '刚落地，手机没有流量。你在机场通信店想办一张用两周的本地电话卡。',
    },
    roles: {
      system: { name: 'Shop Assistant', nameZh: '店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '说清用量需求："Mostly maps and messaging — about 5 GB."（主要是地图和聊天。）',
      '办卡需要实名："Here\'s my passport."（这是我的护照。）',
      '问清有效期和充值方式再付款。',
    ],
    keyPhrases: [
      { en: 'I\'d like a local SIM card for two weeks.', zh: '我想办一张能用两周的本地电话卡。' },
      { en: 'How much data does it include?', zh: '包含多少流量？' },
      { en: 'Do I need to top it up later?', zh: '之后需要充值吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome! Local SIMs, travel passes — what do you need?',
          zh: '欢迎！本地卡、旅行套餐——您需要什么？',
        },
        choices: [
          {
            en: 'I\'d like a local SIM card. I\'m here for two weeks, mostly maps and messaging.',
            zh: '我想办张本地卡。待两周，主要是地图和聊天。',
            quality: 'best',
            feedback: '时长+用途一次说清，店员能直接推荐匹配套餐。',
          },
          {
            en: 'SIM card. Two weeks. Internet.',
            zh: '电话卡。两周。上网。',
            quality: 'ok',
            feedback: '关键词齐了但太碎；连成一句话信息量更足。',
          },
          {
            en: 'Cheapest! Fastest! Now!',
            zh: '最便宜！最快！现在！',
            quality: 'weak',
            feedback: '三个"最"互相矛盾还带催促；说清真实需求才能选对套餐。',
          },
        ],
        speechTip: 'messaging 读 /ˈme-sɪ-dʒɪŋ/；SIM 读 /sɪm/ 一个音节。',
      },
      {
        system: {
          en: 'Easy. Our traveller plan is 15 GB for 20 pounds, valid 30 days.',
          zh: '简单。我们的旅行套餐是 20 镑 15GB，有效期 30 天。',
        },
        choices: [
          {
            en: '15 GB is more than I need — is there anything smaller, around 5 GB?',
            zh: '15GB 我用不完——有小一点的套餐吗？5GB 左右的？',
            quality: 'best',
            feedback: '按真实用量反向询价，省钱又体现消费理性。',
          },
          {
            en: 'OK, 15 GB.',
            zh: '好，就 15GB。',
            quality: 'ok',
            feedback: '直接接受会多花钱；先想想自己的用量再点头。',
          },
          {
            en: '20 pounds? Expensive! Discount!',
            zh: '20 镑？太贵！打折！',
            quality: 'weak',
            feedback: '上来就砍价不如先问有没有更小的套餐；降价空间通常在套餐档位里。',
          },
        ],
        speechTip: 'valid 读 /ˈvæ-lɪd/；15 GB 读 "fifteen gigabytes" 或 "fifteen gigs"。',
      },
      {
        system: {
          en: 'We have a 6 GB plan for 12 pounds — same 30-day validity.',
          zh: '我们有 12 镑 6GB 的套餐——同样是 30 天有效期。',
        },
        choices: [
          {
            en: 'That\'s perfect. Do I need my passport to register it?',
            zh: '太合适了。办卡需要护照实名吗？',
            quality: 'best',
            feedback: '确认合适后立刻问实名要求，把办理流程一次问全。',
          },
          {
            en: 'Good. Passport need?',
            zh: '好。要护照吗？',
            quality: 'ok',
            feedback: '问到了点子上；完整问法是 "Do I need my passport to register?"',
          },
          {
            en: 'OK give me. No documents. Hurry.',
            zh: '行，给我。不要证件。快点。',
            quality: 'weak',
            feedback: '拒绝实名办不成卡还显得可疑；配合登记是法定要求。',
          },
        ],
        speechTip: 'register 读 /ˈre-dʒɪ-stə/；documents 重音在 do。',
      },
      {
        system: {
          en: 'Yes, registration is required — may I see your passport? It takes two minutes.',
          zh: '是的，需要实名——请出示护照。两分钟就好。',
        },
        choices: [
          {
            en: 'Sure, here you go. Should I keep the PIN slip somewhere safe?',
            zh: '给。这张密码条我需要妥善保管吗？',
            quality: 'best',
            feedback: '递证件同时问清新卡配套材料，防止弄丢补办麻烦。',
          },
          {
            en: 'Here is passport.',
            zh: '这是护照。',
            quality: 'ok',
            feedback: '配合到位；顺手问一句材料怎么保管就更周全。',
          },
          {
            en: 'Why so much paper? Skip it.',
            zh: '怎么这么多纸？跳过吧。',
            quality: 'weak',
            feedback: 'PIN 码条丢了无法自助管理号码；嫌麻烦也要收好关键凭证。',
          },
        ],
        speechTip: 'required 读 /rɪ-ˈkwaɪəd/；PIN slip 连读 /pɪn-slɪp/。',
      },
      {
        system: {
          en: 'Keep the slip — it has your new number on it. The SIM is active; just restart your phone.',
          zh: '密码条收好——上面有你的新号码。卡已激活，重启手机即可。',
        },
        choices: [
          {
            en: 'Restarting now... it works! Could you help me check the data setting?',
            zh: '重启中……有信号了！能帮我看下数据设置吗？',
            quality: 'best',
            feedback: '按说明操作+当场验证+追问设置，激活流程闭环完成。',
          },
          {
            en: 'Now what do I do?',
            zh: '现在我要做什么？',
            quality: 'ok',
            feedback: '先按店员说的重启再提问；没操作就问等于浪费一步。',
          },
          {
            en: 'It doesn\'t work. Bad card!',
            zh: '没用。烂卡！',
            quality: 'weak',
            feedback: '没重启就下结论太早；先按流程排查再定责。',
          },
        ],
        speechTip: 'restart 读 /riː-ˈstɑːt/；active 读 /ˈæk-tɪv/。',
      },
      {
        system: {
          en: 'You\'re on 5G already. Anything else — maybe a top-up for later?',
          zh: '已经连上 5G 了。还需要别的吗——要不要顺手充个值？',
        },
        choices: [
          {
            en: 'I\'m all set, thanks. If I run low, can I top up at any convenience store?',
            zh: '够了，谢谢。流量不够的话，任意便利店都能充值吗？',
            quality: 'best',
            feedback: '礼貌拒绝推销+问清后续充值渠道，一次咨询全部搞定。',
          },
          {
            en: 'No, thanks. Bye.',
            zh: '不用了，谢谢。拜拜。',
            quality: 'ok',
            feedback: '拒绝了推销但没问充值渠道；流量见底时你会需要这个信息。',
          },
          {
            en: 'No. Goodbye. Never come back.',
            zh: '不用。再见。再也不会来了。',
            quality: 'weak',
            feedback: '服务顺利还放狠话，莫名其妙；好体验值得好收尾。',
          },
        ],
        speechTip: 'top up 读 /tɒp-ʌp/；convenience store 读 /kən-ˈviː-ni-əns-stɔː/。',
      },
    ],
    completion: {
      en: 'Plan chosen by need, registered, activated, top-up savvy — connectivity secured for the whole trip!',
      zh: '按需选套餐、实名登记、激活成功、充值门儿清——整趟旅程网络无忧！',
    },
  },
  {
    id: 'b1-gym-tour',
    level: 'B1',
    category: '生活',
    title: 'Joining a Gym Near Your Flat',
    titleZh: '健身房咨询办卡',
    minutes: 7,
    intro: {
      en: 'You are thinking about joining the gym near your new flat. A membership advisor is showing you around.',
      zh: '你在考虑办新家附近健身房的卡，会籍顾问正带你参观。',
    },
    roles: {
      system: { name: 'Advisor', nameZh: '会籍顾问' },
      user: { name: 'Visitor', nameZh: '访客' },
    },
    tips: [
      '了解内容问 "What does the membership include?"（会籍包含什么？）',
      '合同细节别放过："What\'s the notice period for cancelling?"（取消要提前多久通知？）',
      '先试后买："Can I try a class first?"（能先体验一节课吗？）',
    ],
    keyPhrases: [
      { en: 'What does the monthly membership include?', zh: '月度会籍包含什么？' },
      { en: 'Can I try one class before deciding?', zh: '决定之前能先体验一节课吗？' },
      { en: 'What\'s the notice period if I cancel?', zh: '如果取消，需要提前多久通知？' },
    ],
    turns: [
      {
        system: {
          en: 'Hi, welcome to FitZone! First time here?',
          zh: '嗨，欢迎来到 FitZone！第一次来吗？',
        },
        choices: [
          {
            en: 'Yes — I just moved nearby. What does the monthly membership include?',
            zh: '对——我刚搬到附近。月度会籍都包含什么？',
            quality: 'best',
            feedback: '背景+核心问题一句话讲完，顾问可以按需介绍。',
          },
          {
            en: 'Yes. How much is membership?',
            zh: '第一次。会员多少钱？',
            quality: 'ok',
            feedback: '先问价格没错，但先问包含什么更容易判断值不值。',
          },
          {
            en: 'Just looking. Don\'t sell me things.',
            zh: '随便看看。别推销我。',
            quality: 'weak',
            feedback: '把顾问推开等于放弃免费咨询；有礼貌的提问就能拿到全部信息。',
          },
        ],
        speechTip: 'membership 读 /ˈmem-bə-ʃɪp/；include 读 /ɪn-ˈkluːd/。',
      },
      {
        system: {
          en: 'Good timing to ask! Monthly is 45 pounds: gym, pool, and two group classes a week.',
          zh: '问得正是时候！月费 45 镑：健身房、泳池，外加每周两节团体课。',
        },
        choices: [
          {
            en: 'Do classes need booking, or can I just show up?',
            zh: '团体课需要预约，还是直接去就行？',
            quality: 'best',
            feedback: '追问使用规则而不是只看价格，这是判断套餐实用性的关键。',
          },
          {
            en: 'OK. Classes how?',
            zh: '好。团体课怎么上？',
            quality: 'ok',
            feedback: '想问但没问清；"booking or walk-in" 才是具体的点。',
          },
          {
            en: '45? Too much! Half price!',
            zh: '45 镑？太贵！半价！',
            quality: 'weak',
            feedback: '健身房标价通常可议空间有限；先了解价值再谈价格。',
          },
        ],
        speechTip: 'booking 读 /ˈbʊ-kɪŋ/；show up 连读 /ʃəʊ-ʌp/。',
      },
      {
        system: {
          en: 'Peak-time classes need booking on the app; off-peak is walk-in.',
          zh: '高峰时段的课要在 App 上预约；非高峰直接到场即可。',
        },
        choices: [
          {
            en: 'Could I try one class before deciding? Spinning sounds fun.',
            zh: '决定之前能先体验一节课吗？动感单车听起来不错。',
            quality: 'best',
            feedback: '先试后买是最稳妥的消费策略，明确课程名称让预约更容易。',
          },
          {
            en: 'Can I try class?',
            zh: '能试课吗？',
            quality: 'ok',
            feedback: '意图清楚；加上具体课程（spinning / yoga）会得到更准的答复。',
          },
          {
            en: 'I join now. Give me contract.',
            zh: '我现在就办。给我合同。',
            quality: 'weak',
            feedback: '没体验就签约风险大；冲动消费常常后悔。',
          },
        ],
        speechTip: 'spinning 读 /ˈspɪ-nɪŋ/；deciding 读 /dɪ-ˈsaɪ-dɪŋ/。',
      },
      {
        system: {
          en: 'Of course — the first class is free. Thursday 7 pm spin has two bikes left.',
          zh: '当然——首节课免费。周四晚 7 点的动感单车还剩两个位。',
        },
        choices: [
          {
            en: 'Let\'s book Thursday then. And what\'s the notice period if I cancel later?',
            zh: '那就订周四的。另外如果以后要取消，需要提前多久通知？',
            quality: 'best',
            feedback: '订课与问退出机制一气呵成；签约前弄清"怎么退出"是成熟消费者的标志。',
          },
          {
            en: 'Thursday OK. Cancel... rules?',
            zh: '周四可以。取消……什么规则？',
            quality: 'ok',
            feedback: '两个问题都对了；把 notice period 这个词说出来更容易得到准确答复。',
          },
          {
            en: 'I never cancel. No need to ask.',
            zh: '我永远不会取消。不用问。',
            quality: 'weak',
            feedback: '雄心壮志不能代替合同常识；退出条款恰恰是最该问的。',
          },
        ],
        speechTip: 'notice period 读 /ˈnəʊ-tɪs-ˈpɪə-riəd/；cancel 读 /ˈkæn-səl/。',
      },
      {
        system: {
          en: 'One month\'s notice, or a 30-pound buy-out. Fair warning, most members stay!',
          zh: '提前一个月通知，或者 30 镑买断。友情提示，大多数会员都留着呢！',
        },
        choices: [
          {
            en: 'Sounds reasonable. Can I see the full membership terms before I sign anything?',
            zh: '听起来合理。签字之前能看下完整的会员条款吗？',
            quality: 'best',
            feedback: '先看条款再签字，一句 "before I sign anything" 守住了底线。',
          },
          {
            en: 'OK. Show me paper.',
            zh: '好。给我看文件。',
            quality: 'ok',
            feedback: '要求对了但太生硬；"membership terms" 是更准确的说法。',
          },
          {
            en: 'Paper? I trust you. Sign now!',
            zh: '文件？我信你。现在签！',
            quality: 'weak',
            feedback: '口头承诺不构成合同保障；再信任也要白纸黑字。',
          },
        ],
        speechTip: 'buy-out 读 /ˈbaɪ-aʊt/；terms 读 /tɜːmz/。',
      },
      {
        system: {
          en: 'Absolutely — here\'s the full terms sheet. Enjoy Thursday\'s class!',
          zh: '当然——这是完整条款。周四的课玩得开心！',
        },
        choices: [
          {
            en: 'Perfect, thanks. I\'ll read it tonight and confirm after my trial.',
            zh: '太好了，谢谢。我今晚读完条款，体验课后确认。',
            quality: 'best',
            feedback: '行动路径清晰：读条款→体验→再决定，理性消费的完美剧本。',
          },
          {
            en: 'OK thanks. See Thursday.',
            zh: '好，谢谢。周四见。',
            quality: 'ok',
            feedback: '流程正常；明确"看条款后再确认"会显得更专业。',
          },
          {
            en: 'Too much reading. Just charge me.',
            zh: '读这么多太麻烦。直接扣钱吧。',
            quality: 'weak',
            feedback: '跳过条款等于把主动权全交出去；出纠纷时后悔莫及。',
          },
        ],
        speechTip: 'terms sheet 连读 /tɜːmz-ʃiːt/；confirm 读 /kən-ˈfɜːm/。',
      },
    ],
    completion: {
      en: 'Tour done, trial booked, contract questions asked — you signed up smart, not just fast.',
      zh: '参观完毕、体验课订好、合同问题问到位——你是聪明地办卡，而不是冲动地办卡。',
    },
  },
  {
    id: 'b1-day-trip',
    level: 'B1',
    category: '旅行',
    title: 'Booking a Highlands Day Tour',
    titleZh: '高地一日游订团',
    minutes: 6,
    intro: {
      en: 'You have one free day in Edinburgh and want to see the Highlands. You step into the visitor centre on the Royal Mile.',
      zh: '你在爱丁堡只有一天空闲，想去高地看看，走进皇家英里大道上的游客中心。',
    },
    roles: {
      system: { name: 'Tour Advisor', nameZh: '旅游咨询员' },
      user: { name: 'Tourist', nameZh: '游客' },
    },
    tips: [
      '咨询先说时长："Do you have a one-day Highlands tour?"（有一日高地游吗？）',
      '价格问清包含项："Does the price include lunch and entrance fees?"',
      '确认集合信息："Where and what time is the pickup?"（几点在哪接团？）',
    ],
    keyPhrases: [
      { en: 'Do you have a one-day Highlands tour?', zh: '有一日高地游吗？' },
      { en: 'Does the price include lunch and entrance fees?', zh: '价格包含午餐和门票吗？' },
      { en: 'What time and where is the pickup?', zh: '接团时间和地点是？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome to the Edinburgh visitor centre! Planning something today?',
          zh: '欢迎来到爱丁堡游客中心！在规划什么行程吗？',
        },
        choices: [
          {
            en: 'Yes — do you have a one-day Highlands tour leaving tomorrow morning?',
            zh: '是的——明天早上出发的一日高地游有吗？',
            quality: 'best',
            feedback: '时长+目的地+出发时间三个条件一次给全，咨询效率满分。',
          },
          {
            en: 'Highlands tour. One day. Tomorrow?',
            zh: '高地游。一天。明天？',
            quality: 'ok',
            feedback: '关键词都对，但连不成句；一句话问完更利落。',
          },
          {
            en: 'I want to see everything. All of Scotland. Today.',
            zh: '我想全看一遍。整个苏格兰。今天。',
            quality: 'weak',
            feedback: '一天看遍苏格兰不现实；说清时长预算才能匹配到行程。',
          },
        ],
        speechTip: 'Highlands 读 /ˈhaɪ-ləndz/；Edinburgh 读 /ˈed-ɪn-bə-rə/（不读 "Edin-burg"）。',
      },
      {
        system: {
          en: 'We run two: the Loch Ness Express (12 hours) and the shorter Whisky & Castles (8 hours).',
          zh: '我们有两个：尼斯湖快线（12 小时）和较短的威士忌古堡线（8 小时）。',
        },
        choices: [
          {
            en: 'With only one day, the eight-hour one sounds safer. What\'s the itinerary?',
            zh: '只有一天的话，8 小时那条更稳妥。具体行程是什么？',
            quality: 'best',
            feedback: '先权衡再追问细节，"itinerary" 这个词一出来顾问就知道你是行家。',
          },
          {
            en: 'Short one. What places?',
            zh: '短的。去哪些地方？',
            quality: 'ok',
            feedback: '选型正确；"What\'s the itinerary?" 是更专业的问法。',
          },
          {
            en: 'Loch Ness! Monster! Twelve hours OK!',
            zh: '尼斯湖！水怪！12 小时没问题！',
            quality: 'weak',
            feedback: '看水怪固然浪漫，但 12 小时奔波会透支一天的体力；先算时间账。',
          },
        ],
        speechTip: 'itinerary 读 /aɪ-ˈtɪ-nə-rə-ri/，五个音节慢慢说；Loch 读 /lɒx/ 或 /lɒk/。',
      },
      {
        system: {
          en: 'It covers three stops: Doune Castle, Loch Lubnaig, and a whisky distillery tasting.',
          zh: '包含三站：杜恩城堡、卢布奈格湖，以及威士忌酒厂品鉴。',
        },
        choices: [
          {
            en: 'Does the 65 pounds include lunch and the distillery tasting?',
            zh: '65 镑包含午餐和酒厂品鉴吗？',
            quality: 'best',
            feedback: '价格+包含项一起核对，避免"低价报名高价加项"的套路。',
          },
          {
            en: 'Price include lunch?',
            zh: '价格含午餐吗？',
            quality: 'ok',
            feedback: '问对了午餐漏了品鉴；附加项目常常才是花钱大头。',
          },
          {
            en: '65 pounds... why so expensive?',
            zh: '65 镑……为什么这么贵？',
            quality: 'weak',
            feedback: '先质疑价格不如先核对内容；包含项弄清后价格才有意义。',
          },
        ],
        speechTip: 'distillery 读 /dɪ-ˈstɪ-lə-ri/；tasting 读 /ˈteɪ-stɪŋ/。',
      },
      {
        system: {
          en: 'Lunch is included; the tasting is 8 pounds extra, payable on the day.',
          zh: '午餐包含；品鉴另付 8 镑，当天现付即可。',
        },
        choices: [
          {
            en: 'Fine — I\'ll pay the tasting on the day. Is the bus comfortable for long stretches?',
            zh: '行——品鉴当天再付。长途坐车舒服吗？',
            quality: 'best',
            feedback: '接受条款+追问乘车体验，高地游一半时间在路上，这个问题很专业。',
          },
          {
            en: 'OK. Bus good?',
            zh: '好。车好吗？',
            quality: 'ok',
            feedback: '问题方向对；"comfortable for long stretches" 更能问出有效信息。',
          },
          {
            en: 'I don\'t care about bus.',
            zh: '我不在乎车。',
            quality: 'weak',
            feedback: '8 小时行程的车况直接决定体验质量；不在乎只会吃哑巴亏。',
          },
        ],
        speechTip: 'payable 读 /ˈpeɪ-ə-bəl/；stretches 读 /ˈstre-tʃɪz/。',
      },
      {
        system: {
          en: 'It\'s a 16-seat Mercedes with big windows. Pickup is 8 am at Castle Esplanade.',
          zh: '是 16 座奔驰大巴，大车窗。早上 8 点在城堡广场接团。',
        },
        choices: [
          {
            en: '8 am at Castle Espanade... sorry, the Esplanade. Should I bring anything?',
            zh: '8 点城堡 Espanade……抱歉，是 Esplanade。需要带什么吗？',
            quality: 'best',
            feedback: '复述时说错立刻自我纠正，还顺势问了装备清单，沟通滴水不漏。',
          },
          {
            en: 'Eight. Where? Say again?',
            zh: '八点。哪里？再说一遍？',
            quality: 'ok',
            feedback: '请求重复是对的；把听到的部分先复述出来效率更高。',
          },
          {
            en: 'Whatever time. I follow the crowd.',
            zh: '几点都行。我跟着人群走。',
            quality: 'weak',
            feedback: '跟着人群走容易跟错团；集合时间地点是参团的生死线。',
          },
        ],
        speechTip: 'Esplanade 读 /ˈes-plə-neɪd/；pickup 读 /ˈpɪk-ʌp/。',
      },
      {
        system: {
          en: 'Just layers — Highlands weather changes fast. You\'re booked; here\'s your voucher.',
          zh: '带件外套就行——高地天气变化快。订好了，这是您的凭证。',
        },
        choices: [
          {
            en: 'Layers it is. Thank you — see you at eight!',
            zh: '那就带外套。谢谢——明早八点见！',
            quality: 'best',
            feedback: '复述建议+感谢+确认时间，咨询收尾教科书级。',
          },
          {
            en: 'OK, thanks.',
            zh: '好，谢谢。',
            quality: 'ok',
            feedback: '合格；把"八点见"说回来会更踏实。',
          },
          {
            en: 'Voucher? I photograph it... no, I lose paper. Refund if lost?',
            zh: '凭证？我拍照……不行，纸会丢。丢了能退吗？',
            quality: 'weak',
            feedback: '电子凭证截图+纸质备份即可；还没出发就担心退款多虑了。',
          },
        ],
        speechTip: 'layers 读 /ˈleɪ-əz/；voucher 读 /ˈvaʊ-tʃə/。',
      },
    ],
    completion: {
      en: 'Tour picked, price decoded, pickup confirmed — see you in the Highlands!',
      zh: '行程选定、价格拆解、集合点确认——高地见！',
    },
  },
  {
    id: 'b1-rental-car',
    level: 'B1',
    category: '旅行',
    title: 'Renting a Car for the Coast Trip',
    titleZh: '海岸线自驾租车',
    minutes: 7,
    intro: {
      en: 'Five days of coast driving are planned, and you are at the rental desk with a booking code for a small automatic car.',
      zh: '五天的海岸线自驾计划已做好，你正拿着一张小型自动挡车的预订码站在租车柜台前。',
    },
    roles: {
      system: { name: 'Rental Agent', nameZh: '租车柜员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '先报预订码再确认车型：\"Booking code BC-2201, small automatic, five days.\"',
      '保险免赔额必问：\"What\'s the excess if something happens?\"（出险自付额是多少？）',
      '签字前确认油量政策：full-to-full（满油取还）通常最划算。',
    ],
    keyPhrases: [
      { en: 'I have a reservation — code BC-2201.', zh: '我有预订——编码 BC-2201。' },
      { en: 'What\'s the excess on the standard insurance?', zh: '标准保险的免赔额是多少？' },
      { en: 'Is the fuel policy full-to-full?', zh: '油量政策是满油取还吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome to Sunshine Rentals! Do you have a booking code?',
          zh: '欢迎来到 Sunshine 租车！您有预订码吗？',
        },
        choices: [
          {
            en: 'Yes — booking code BC-2201. A small automatic for five days, please.',
            zh: '有——预订码 BC-2201。一辆小型自动挡，租五天。',
            quality: 'best',
            feedback: '编码+车型+天数一口气报齐，柜员可直接调出订单开始办理。',
          },
          {
            en: 'I booked a car online. The code is... BC something, I think.',
            zh: '我在网上订了车。编码是……BC 什么来着。',
            quality: 'ok',
            feedback: '模糊的编码会拖慢查询；出发前把确认邮件截图存好最省事。',
          },
          {
            en: 'No code. I just walked in. Give me your best car!',
            zh: '没码。我直接走进来的。给我你们最好的车！',
            quality: 'weak',
            feedback: '现场价通常远高于网订价；预订码就是钱包的护身符。',
          },
        ],
        speechTip: 'automatic 读 /ˌɔː-tə-ˈmæ-tɪk/；reservation 读 /ˌre-zə-ˈveɪ-ʃən/。',
      },
      {
        system: {
          en: 'Found it — a small automatic, 45 a day, 225 for five days. Do you want our extra damage waiver?',
          zh: '查到了——小型自动挡，每天 45 镑，五天共 225 镑。需要加购免赔特惠险吗？',
        },
        choices: [
          {
            en: 'Standard is fine to start — but what\'s the excess if something happens?',
            zh: '先按标准来——不过出险的话免赔额是多少？',
            quality: 'best',
            feedback: '接受基础方案同时追问关键条款，避免出事才发现自付 800 镑。',
          },
          {
            en: 'Standard, please. Next question?',
            zh: '标准的就好。下一个问题？',
            quality: 'ok',
            feedback: '痛快但没有问免赔额；签字前弄清条款才是成熟租客。',
          },
          {
            en: 'I don\'t need insurance. I\'ve driven for twenty years.',
            zh: '我不需要保险。我开了二十年车。',
            quality: 'weak',
            feedback: '驾龄不能替代保障；异地窄路出险一次就是大额账单。',
          },
        ],
        speechTip: 'excess（免赔额）读 /ɪk-ˈses/；waiver 读 /ˈweɪ-və/。',
      },
      {
        system: {
          en: 'Standard excess is 800; for 12 a day we cut it to 100 — that\'s 60 across your five days.',
          zh: '标准免赔额 800 镑；每天加 12 镑可降到 100 镑——五天一共 60 镑。',
        },
        choices: [
          {
            en: 'Sixty for peace of mind on narrow coast roads — let\'s take the reduction.',
            zh: '60 镑换沿海窄路的安心——就选降免赔方案。',
            quality: 'best',
            feedback: '用 60 镑覆盖 700 镑的风险敞口，性价比算得清清楚楚。',
          },
          {
            en: 'Keep standard. I\'ll take my chances with the 800.',
            zh: '保持标准。800 的风险我自己担。',
            quality: 'ok',
            feedback: '省钱思路成立，只是海岸窄路剐蹭概率不低；多数老司机也会买这 60 镑。',
          },
          {
            en: 'Eight hundred?! That\'s a ransom! Waive it!',
            zh: '800？！这是敲诈！把它免了！',
            quality: 'weak',
            feedback: '免赔额是行业惯例不是勒索；要谈就谈降价方案，不是发脾气。',
          },
        ],
        speechTip: 'reduction 读 /rɪ-ˈdʌk-ʃən/；peace of mind 连读 /piːs-əv-ˈmaɪnd/。',
      },
      {
        system: {
          en: 'Noted. Any extras — GPS, child seat, or a second driver?',
          zh: '记下了。要附加服务吗——导航、儿童座椅，或第二驾驶人？',
        },
        choices: [
          {
            en: 'No extras — but please confirm the 45 includes unlimited mileage.',
            zh: '不要附加项——不过请确认 45 镑含无限里程。',
            quality: 'best',
            feedback: '拒绝推销的同时确认核心权益，海岸线长途最怕按公里计费。',
          },
          {
            en: 'Just the GPS then, I suppose.',
            zh: '那就只要个导航吧。',
            quality: 'ok',
            feedback: '手机导航基本够用；花钱前先确认里程政策更要紧。',
          },
          {
            en: 'One of everything! Prepare the car for an expedition!',
            zh: '每样都来一份！把车装备成探险队！',
            quality: 'weak',
            feedback: '附加项逐日计费，全买一遍预算立刻失控；按真实需求勾选。',
          },
        ],
        speechTip: 'mileage 读 /ˈmaɪ-lɪdʒ/；expedition 读 /ˌek-spə-ˈdɪ-ʃən/。',
      },
      {
        system: {
          en: 'Unlimited kilometres included. Fuel is full-to-full — collect and return with a full tank.',
          zh: '含无限里程。油量政策是满取满还——取车还车都满油。',
        },
        choices: [
          {
            en: 'Full-to-full works. Where\'s the nearest petrol station for the return morning?',
            zh: '满取满还行。还车那天最近的加油站在哪？',
            quality: 'best',
            feedback: '确认政策并提前踩点加油站，还车日不慌不忙。',
          },
          {
            en: 'OK, full-to-full.',
            zh: '好，满取满还。',
            quality: 'ok',
            feedback: '记下了政策；没问加油点，还车早晨会多绕路。',
          },
          {
            en: 'I\'ll bring it back empty — that\'s what the service fee is for, right?',
            zh: '我会空着油还——服务费不就是干这个的吗？',
            quality: 'weak',
            feedback: '空油还车的代加油费远高于市价油价；满取满还才是省钱路线。',
          },
        ],
        speechTip: 'petrol station 连读 /ˈpe-trəl-ˈsteɪ-ʃən/；tank 读 /tæŋk/。',
      },
      {
        system: {
          en: 'There\'s one two streets away. Now the walk-around — there\'s a scratch on the left door; I\'ll mark it on the condition sheet.',
          zh: '两条街外就有一家。现在绕车检查——左门有道划痕，我会记录在车况单上。',
        },
        choices: [
          {
            en: 'Let me photograph that scratch — and could you note the small dent on the rear bumper too?',
            zh: '我给划痕拍个照——后保险杠上的小凹痕也请记上。',
            quality: 'best',
            feedback: '拍照留证+主动补报损伤，还车时零扯皮。',
          },
          {
            en: 'OK, I\'ll trust your sheet.',
            zh: '好，我相信你的车况单。',
            quality: 'ok',
            feedback: '信任柜员没错，但拍照只需十秒，还车时值千金。',
          },
          {
            en: 'Skip the inspection. I\'m in a hurry.',
            zh: '跳过检查吧。我赶时间。',
            quality: 'weak',
            feedback: '省下两分钟检查，可能赔上几百镑押金争议；赶时间更该拍照。',
          },
        ],
        speechTip: 'scratch 读 /skrætʃ/；condition sheet 连读 /kən-ˈdɪ-ʃən-ʃiːt/。',
      },
    ],
    completion: {
      en: 'Booking honoured, excess cut to 100, fuel policy decoded, dents on record — drive the coast, not the paperwork.',
      zh: '订单照办、免赔降到位、油政弄懂、凹痕留证——你要驾驭的是海岸线，不是文书。',
    },
  },
  {
    id: 'b1-optician',
    level: 'B1',
    category: '生活',
    title: 'Eye Test and New Glasses',
    titleZh: '验光配镜',
    minutes: 7,
    intro: {
      en: 'Reading has been blurry for months and screen evenings end with headaches. You walk into an optician\'s for an eye test.',
      zh: '看近处模糊了好几个月，晚上看屏幕还头疼。你走进一家眼镜店准备验光。',
    },
    roles: {
      system: { name: 'Optician', nameZh: '验光师' },
      user: { name: 'Patient', nameZh: '患者' },
    },
    tips: [
      '描述症状带时间线：\"Words go blurry when I read — about three months now.\"',
      '问清处方对生活的影响：\"Does this affect night driving?\"（影响夜间驾驶吗？）',
      '镜片加项按需求选，别被\"全套\"话术带着走。',
    ],
    keyPhrases: [
      { en: 'Words go blurry when I read, even at arm\'s length.', zh: '我一看书字就模糊，一臂距离都糊。' },
      { en: 'What\'s the difference between the lens coatings?', zh: '这些镜片镀膜有什么区别？' },
      { en: 'Does this prescription change anything about night driving?', zh: '这个处方对夜间驾驶有影响吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good afternoon — do you have an appointment, or shall I fit you in?',
          zh: '下午好——您有预约吗？还是我现在给您安排？',
        },
        choices: [
          {
            en: 'No appointment — could you fit me in? Words go blurry when I read, even at arm\'s length.',
            zh: '没预约——能现在安排吗？我一看书字就模糊，一臂距离都糊。',
            quality: 'best',
            feedback: '请求+症状+时间感（模糊程度）一次说清，验光师立刻能定优先级。',
          },
          {
            en: 'No booking. My eyes are bad. Test, please.',
            zh: '没预约。眼睛不好。测试，谢谢。',
            quality: 'ok',
            feedback: '诉求明确但太粗；\"什么时候模糊、多模糊\"才是有效症状。',
          },
          {
            en: 'Skip the test. Just sell me reading glasses.',
            zh: '跳过验光。直接卖我老花镜。',
            quality: 'weak',
            feedback: '不验光就配镜，度数不对只会更晕；验光是配镜的前提不是推销。',
          },
        ],
        speechTip: 'blurry 读 /ˈblɜː-ri/；arm\'s length 连读 /ɑːmz-leŋθ/。',
      },
      {
        system: {
          en: 'Let\'s find out. How long has reading been blurry — any headaches, and where?',
          zh: '我们来查查。看近模糊多久了——有头疼吗，疼在哪个位置？',
        },
        choices: [
          {
            en: 'About three months, worse after dark, and the ache sits above my eyes after long screen sessions.',
            zh: '大约三个月，天黑后更明显，长时间看屏幕后眼眶上方疼。',
            quality: 'best',
            feedback: '时长+规律+疼痛位置三要素齐全，验光师能快速锁定方向。',
          },
          {
            en: 'A while now. Sometimes headaches.',
            zh: '有阵子了。有时头疼。',
            quality: 'ok',
            feedback: '方向对但信息量少；\"多久、什么时候加重、疼在哪\"都要说。',
          },
          {
            en: 'I\'m just tired, probably nothing.',
            zh: '我就是累的，应该没事。',
            quality: 'weak',
            feedback: '提前自我诊断会掩盖真实症状；让专业检查说话。',
          },
        ],
        speechTip: 'screen sessions 连读 /skriːn-ˈse-ʃənz/；ache 读 /eɪk/。',
      },
      {
        system: {
          en: 'Mild short-sightedness — minus 0.75 in both eyes. Glasses would mainly earn their keep in the evenings.',
          zh: '轻度近视——双眼 -0.75。眼镜主要在晚间发挥作用。',
        },
        choices: [
          {
            en: 'So daytime is fine — does that prescription change anything about night driving?',
            zh: '所以白天不用戴——这个度数对夜间驾驶有影响吗？',
            quality: 'best',
            feedback: '理解处方含义并追问具体生活场景，这才是验光的价值。',
          },
          {
            en: 'OK, glasses then.',
            zh: '好，那就配眼镜。',
            quality: 'ok',
            feedback: '接受了结论；\"什么时候戴、开不开车\"这些关键问题还没问。',
          },
          {
            en: 'Impossible! My eyes were perfect last year!',
            zh: '不可能！去年我眼睛还好得很！',
            quality: 'weak',
            feedback: '视力逐年微降是常态；抗议度数不如讨论怎么矫正。',
          },
        ],
        speechTip: 'prescription 读 /prɪ-ˈskrɪp-ʃən/；minus 0.75 读 \"minus nought point seven five\"。',
      },
      {
        system: {
          en: 'The dispensing team takes over now — try a few shapes before you decide.',
          zh: '接下来配镜师接手——决定前多试几个镜框形状。',
        },
        choices: [
          {
            en: 'These two feel right — which one suits a rounder face? You see a hundred faces a day.',
            zh: '这两副感觉都合适——哪副更适合偏圆的脸型？您每天见一百张脸。',
            quality: 'best',
            feedback: '试戴对比+请教专业意见，选框从\"看感觉\"升级为\"看搭配\"。',
          },
          {
            en: 'This black pair looks fine.',
            zh: '这副黑框看着不错。',
            quality: 'ok',
            feedback: '决定干脆；多试一副对比色和脸型会更稳。',
          },
          {
            en: 'Whatever\'s cheapest on that wall.',
            zh: '那面墙上最便宜的就行。',
            quality: 'weak',
            feedback: '镜框天天贴脸，舒适度与适配度比价格重要；便宜不等于合适。',
          },
        ],
        speechTip: 'dispensing 读 /dɪ-ˈspen-sɪŋ/；suit a face 读 /suːt-ə-feɪs/。',
      },
      {
        system: {
          en: 'Anti-reflective coating is 8; the blue-light filter adds 12.',
          zh: '防反射镀膜加 8 镑；防蓝光滤镜再加 12 镑。',
        },
        choices: [
          {
            en: 'Anti-reflective yes — my evenings are screen-heavy. Skip the blue filter; most of my reading is still on paper.',
            zh: '防反射要——我晚上盯屏幕多。防蓝光不要；我大部分阅读还在纸上。',
            quality: 'best',
            feedback: '按真实用眼场景逐项决策，钱花在刀刃上。',
          },
          {
            en: 'Both, please.',
            zh: '两个都要。',
            quality: 'ok',
            feedback: '全买省心但未必划算；至少想一想自己夜里到底看什么。',
          },
          {
            en: 'No coatings. Glasses are glasses.',
            zh: '都不加。眼镜就是眼镜。',
            quality: 'weak',
            feedback: '防反射对夜间驾驶和屏幕使用差别明显；一刀切拒绝容易后悔。',
          },
        ],
        speechTip: 'anti-reflective 读 /ˌæn-ti-rɪ-ˈflek-tɪv/；coating 读 /ˈkəʊ-tɪŋ/。',
      },
      {
        system: {
          en: 'Total 94 with the frame — ready Thursday. Pop in any time and we\'ll adjust the fit for free.',
          zh: '含镜框一共 94 镑——周四可取。随时来店里，我们免费调整佩戴松紧。',
        },
        choices: [
          {
            en: '94, Thursday, free adjustments — deal. Is there a warranty on the lenses themselves?',
            zh: '94 镑、周四取、免费调整——成交。镜片本身有保修吗？',
            quality: 'best',
            feedback: '复述要点+追问保修，配镜全流程一次闭环。',
          },
          {
            en: 'OK, see you Thursday.',
            zh: '好，周四见。',
            quality: 'ok',
            feedback: '流程正常；保修和调整范围多问一句不吃亏。',
          },
          {
            en: '94?! My friend pays 40 online!',
            zh: '94 镑？！我朋友网上配只要 40！',
            quality: 'weak',
            feedback: '线上配镜没有验光适配和现场调整；比价要对比完整服务。',
          },
        ],
        speechTip: 'adjust the fit 连读 /ə-ˈdʒʌst-ðə-fɪt/；warranty 读 /ˈwɒ-rən-ti/。',
      },
    ],
    completion: {
      en: 'Symptoms mapped, prescription decoded, coatings chosen with reasons — clear evenings are one week away.',
      zh: '症状讲清、处方弄懂、镀膜按需选——清晰的夜晚一周后到达。',
    },
  },
  {
    id: 'b1-phone-repair',
    level: 'B1',
    category: '服务',
    title: 'Repairing a Cracked Phone Screen',
    titleZh: '手机屏幕维修',
    minutes: 6,
    intro: {
      en: 'Your phone slipped on the pavement yesterday. The screen is cracked, and the top strip of the touchscreen is unreliable.',
      zh: '昨天手机摔在了人行道上。屏幕裂了，触屏顶部一指宽的区域时灵时不灵。',
    },
    roles: {
      system: { name: 'Repair Technician', nameZh: '维修技师' },
      user: { name: 'Owner', nameZh: '机主' },
    },
    tips: [
      '报修讲清机型+故障+诱因：\"iPhone 13, cracked screen, top strip misses taps.\"',
      '原厂件与副厂件要对比差异再决定。',      
      '维修前确认数据备份——这是不可逆操作的红线。',
    ],
    keyPhrases: [
      { en: 'The top strip of the touchscreen misses taps.', zh: '触屏顶部区域点按没反应。' },
      { en: 'What\'s the difference between the parts?', zh: '这两种配件有什么区别？' },
      { en: 'Is my data safe during the repair?', zh: '维修过程中我的数据安全吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Morning — what seems to be the problem?',
          zh: '早上好——机器什么问题？',
        },
        choices: [
          {
            en: 'iPhone 13, screen cracked on the pavement yesterday — it still works, but the top strip of the touchscreen misses taps.',
            zh: 'iPhone 13，昨天摔在人行道上屏裂了——还能用，但触屏顶部区域点按没反应。',
            quality: 'best',
            feedback: '机型+故障+诱因+残余功能一次讲全，技师可直接进入检测流程。',
          },
          {
            en: 'Screen broke. It works, mostly.',
            zh: '屏碎了。基本还能用。',
            quality: 'ok',
            feedback: '大意没错，但\"顶部触控失灵\"这种细节才是诊断关键。',
          },
          {
            en: 'It\'s broken. Fix everything you find.',
            zh: '坏了。查到什么修什么。',
            quality: 'weak',
            feedback: '无边界授权等于无上限账单；先诊断报价再决定修什么。',
          },
        ],
        speechTip: 'cracked 读 /krækt/；pavement 读 /ˈpeɪv-mənt/（英式为人行道）。',
      },
      {
        system: {
          en: 'Cracked glass with touch faults — the aftermarket screen is 89, the genuine Apple part 129. Both carry a 90-day warranty.',
          zh: '玻璃碎裂伴触控故障——副厂屏 89 镑，苹果原厂屏 129 镑，都带 90 天保修。',
        },
        choices: [
          {
            en: 'What actually differs — colour accuracy, touch response? I edit photos on this phone, so I\'d pay 40 for real colour.',
            zh: '实际差在哪——色准还是触控响应？我在这台手机上修图，为了真实色彩我愿意多付 40 镑。',
            quality: 'best',
            feedback: '先问差异再按自己的使用场景决策，40 镑的差价花得明明白白。',
          },
          {
            en: 'The 89 one, please.',
            zh: '就 89 的吧。',
            quality: 'ok',
            feedback: '选了便宜件；如果日常修图看视频，色准差异值得先问一句。',
          },
          {
            en: 'Do it free — the screen was clearly weak from the factory.',
            zh: '免费修——这屏明显是出厂就有问题。',
            quality: 'weak',
            feedback: '摔落是外因不是质量问题；指责式开场只会让报价变硬。',
          },
        ],
        speechTip: 'aftermarket 读 /ˈɑːf-tə-mɑː-kɪt/；genuine 读 /ˈde-nju-ɪn/。',
      },
      {
        system: {
          en: 'Whichever part — is your data backed up? We can\'t guarantee contents during a screen swap.',
          zh: '无论选哪种配件——您数据备份了吗？换屏过程中我们无法保证数据完好。',
        },
        choices: [
          {
            en: 'Backed up to my laptop last night — but I\'ll double-check the photo folder right now before handing it over.',
            zh: '昨晚备到笔记本电脑了——不过交机前我现在再核对一遍相册。',
            quality: 'best',
            feedback: '已备份+当场复核，把数据风险压到最低，技师也放心。',
          },
          {
            en: 'No backup... is that a problem?',
            zh: '没备份……这有问题吗？',
            quality: 'ok',
            feedback: '发现问题了；先去店里角落备份或回家备份，别裸奔送修。',
          },
          {
            en: 'You deal with the data. I don\'t care.',
            zh: '数据你们处理。我不在乎。',
            quality: 'weak',
            feedback: '数据丢失无法复原，\"不在乎\"的代价可能是几年照片；备份是机主的责任。',
          },
        ],
        speechTip: 'backed up 连读 /bækt-ʌp/；swap 读 /swɒp/。',
      },
      {
        system: {
          en: 'Two hours today if the part behaves — otherwise first thing tomorrow.',
          zh: '配件没问题的话今天两小时就好——否则就明早第一批。',
        },
        choices: [
          {
            en: 'Two hours works — I\'ll be at the café across the road. Could you text me the moment it\'s done?',
            zh: '两小时没问题——我在马路对面咖啡店等。修好能发短信告诉我吗？',
            quality: 'best',
            feedback: '接受时间+约定通知方式，等待安排明明白白。',
          },
          {
            en: 'Tomorrow morning is fine.',
            zh: '明天上午也行。',
            quality: 'ok',
            feedback: '接受改期没问题；如果今天能修，多跑一趟不如就地等。',
          },
          {
            en: 'Now! I have calls all afternoon!',
            zh: '现在就修！我一下午都有会！',
            quality: 'weak',
            feedback: '催促改变不了维修工序；换屏有既定流程，急着拿反而容易返工。',
          },
        ],
        speechTip: 'the moment it\'s done 连读 /ðə-ˈməʊ-mən-ɪts-ˈdʌn/；across the road 连读 /ə-ˈkrɒs-ðə-rəʊd/。',
      },
      {
        system: {
          en: 'We\'ll text you. The warranty covers the new screen and its touch function for 90 days.',
          zh: '我们会发短信。保修涵盖新屏幕及其触控功能，为期 90 天。',
        },
        choices: [
          {
            en: 'Does it also cover water damage if the seal is disturbed during the swap — or strictly the screen itself?',
            zh: '如果换屏时密封被破坏导致进水，保修也涵盖吗——还是只限屏幕本身？',
            quality: 'best',
            feedback: '把保修边界问到底，出问题时才知道能不能找回来。',
          },
          {
            en: 'Good to know, thanks.',
            zh: '了解了，谢谢。',
            quality: 'ok',
            feedback: '记下了保修范围；边界条款（如进水）值得再确认一句。',
          },
          {
            en: 'Warranties are just marketing. Whatever.',
            zh: '保修就是营销话术。随便。',
            quality: 'weak',
            feedback: '犬儒态度省不了心；90 天保修真出问题就能省一次维修费。',
          },
        ],
        speechTip: 'seal（密封）读 /siːl/；disturbed 读 /dɪ-ˈstɜːbd/。',
      },
      {
        system: {
          en: 'All set — genuine part, as you chose. Give it a proper test here at the counter.',
          zh: '修好了——按您选的原厂屏装好了。请在柜台充分测试一下。',
        },
        choices: [
          {
            en: 'Testing now — camera, Face ID, and the top strip that was missing taps... all responsive. Card, please.',
            zh: '现在测——相机、面容 ID，还有之前失灵的顶部区域……都灵敏了。刷卡。',
            quality: 'best',
            feedback: '按故障点逐项验证再付款，维修闭环滴水不漏。',
          },
          {
            en: 'Looks fine. Thanks.',
            zh: '看着挺好。谢谢。',
            quality: 'ok',
            feedback: '只看外观不算测试；原故障点必须当场验证。',
          },
          {
            en: 'Trust you. I\'ll test at home.',
            zh: '信你。回家再测。',
            quality: 'weak',
            feedback: '离店后发现触控问题就要再跑一趟；柜台两分钟的事别拖。',
          },
        ],
        speechTip: 'responsive 读 /rɪ-ˈspɒn-sɪv/；Face ID 读 /feɪs-aɪ-ˈdiː/。',
      },
    ],
    completion: {
      en: 'Symptom precise, parts compared, data secured, warranty pinned, tested at the counter — your phone lives another day.',
      zh: '症状精准、配件比清、数据保住、保修问透、柜台验机——手机再战一年。',
    },
  },
  {
    id: 'b1-lunch-colleague',
    level: 'B1',
    category: '社交',
    title: 'Lunch with the New Colleague',
    titleZh: '邀新同事吃午餐',
    minutes: 6,
    intro: {
      en: 'A new teammate, Sam, joined on Monday. It is Wednesday, and you want to make the first lunch move.',
      zh: '新同事 Sam 周一入职。今天周三，你想迈出第一顿午餐的邀请。',
    },
    roles: {
      system: { name: 'Sam', nameZh: '新同事 Sam' },
      user: { name: 'Teammate', nameZh: '老成员' },
    },
    tips: [
      '邀请带具体信息：\"There\'s a good ramen place round the corner — want to grab lunch?\"',
      '同事有顾虑（忌口）就给选项，别替人做主。',
      '账单 AA 最简单：\"Shall we split this?\"（我们分摊吧？）',
    ],
    keyPhrases: [
      { en: 'Want to grab lunch together?', zh: '一起吃个午饭？' },
      { en: 'They do a mild broth, if spice is a concern.', zh: '他们有不辣的汤底，怕辣也没关系。' },
      { en: 'Shall we split this?', zh: '我们把这单分摊了吧？' },
    ],
    turns: [
      {
        system: {
          en: 'Morning! Still finding the printer, honestly — this building has a sense of humour.',
          zh: '早上好！说实话我还没找到打印机——这栋楼很有幽默感。',
        },
        choices: [
          {
            en: 'Took me a week too. There\'s a decent ramen place round the corner — want to grab lunch together? I\'ll show you the printer trick with it.',
            zh: '我也找了一周。拐角有家不错的拉面店——一起吃午饭？顺便告诉你打印机的窍门。',
            quality: 'best',
            feedback: '共情+具体邀约+附加价值（打印机窍门），新人想拒绝都难。',
          },
          {
            en: 'It\'s downstairs, next to finance.',
            zh: '在楼下，财务部旁边。',
            quality: 'ok',
            feedback: '回答了问题但没有邀约；信息给完就散，关系建立少了一步。',
          },
          {
            en: 'Ask the office manager. I\'m buried today.',
            zh: '问行政经理吧。我今天忙死了。',
            quality: 'weak',
            feedback: '新人第一周的一句闲聊不是打扰；把门关上团队就冷了一度。',
          },
        ],
        speechTip: 'round the corner 连读 /raʊnd-ðə-ˈkɔː-nə/；grab lunch 连读 /ɡræb-lʌntʃ/。',
      },
      {
        system: {
          en: 'Ramen sounds perfect — how spicy are we talking? I\'m a lightweight.',
          zh: '拉面听起来很好——有多辣？我不太能吃辣。',
        },
        choices: [
          {
            en: 'They do a mild soy-butter broth — zero risk. Let\'s leave at 12:15 sharp; the queue turns silly after half past.',
            zh: '有不辣的黄油豆汤底——零风险。我们 12:15 准时走，过了半点排队会排到崩溃。',
            quality: 'best',
            feedback: '接住忌口顾虑+给出避峰策略，安排周到得像老手。',
          },
          {
            en: 'It\'s nice food. You\'ll like it.',
            zh: '东西挺好吃的。你会喜欢的。',
            quality: 'ok',
            feedback: '安心话说了，但辣度与排队时间两个实际问题没答。',
          },
          {
            en: 'Everything there is extremely spicy. Character building.',
            zh: '那边的东西都特辣。锻炼意志。',
            quality: 'weak',
            feedback: '明知对方怕辣还推全辣店；幽默不是建立在别人的胃上。',
          },
        ],
        speechTip: 'lightweight（不胜酒力/怕辣的人）读 /ˈlaɪt-weɪt/；soy-butter 连读 /sɔɪ-ˈbʌ-tə/。',
      },
      {
        system: {
          en: 'So many options... what\'s actually good here?',
          zh: '选择太多了……这里到底什么好吃？',
        },
        choices: [
          {
            en: 'Tonkotsu is the classic, but the grilled mackerel set is the quiet star. Fancy sharing a gyoza plate to start?',
            zh: '豚骨是经典款，但烤青花鱼套餐才是隐藏王牌。要不要先分一份煎饺？',
            quality: 'best',
            feedback: '推荐有层次（经典+隐藏款）+提出分享开场菜，点餐变社交。',
          },
          {
            en: 'Everything is quite good here, honestly.',
            zh: '说实话这儿样样都不错。',
            quality: 'ok',
            feedback: '没有错误信息但等于没推荐；新人要的是答案不是民主。',
          },
          {
            en: 'Two chef\'s specials for the lady! Trust me on this.',
            zh: '给这位女士来两份主厨特选！信我的。',
            quality: 'weak',
            feedback: '替人做主+\"the lady\" 的称呼也不合适；问过喜好再点。',
          },
        ],
        speechTip: 'tonkotsu 读 /tɒn-ˈkɒt-suː/；mackerel 读 /ˈmæ-kə-rəl/。',
      },
      {
        system: {
          en: 'Honestly? I\'m still nervous about the Hartwell project...',
          zh: '说真的……我对 Hartwell 项目还是挺紧张的……',
        },
        choices: [
          {
            en: 'Normal for week one. I\'ll add you to the project channel this afternoon — lurk first, nobody expects instant answers there.',
            zh: '第一周都这样。今天下午我把你拉进项目频道——先潜水观察，没人指望你立刻回答。',
            quality: 'best',
            feedback: '把焦虑正常化+给出可执行的第一步，新人安全感立刻建立。',
          },
          {
            en: 'You\'ll be fine. Don\'t worry.',
            zh: '你会没事的。别担心。',
            quality: 'ok',
            feedback: '安慰到位但空泛；一个具体的动作（拉频道、约答疑）比三句安心话有用。',
          },
          {
            en: 'It\'s not that hard, really. Anyone can do it.',
            zh: '其实没那么难。谁都能做。',
            quality: 'weak',
            feedback: '对方的紧张被一句话否定；先接情绪再给方法才是职场情商。',
          },
        ],
        speechTip: 'lurk 读 /lɜːk/；nervous about 连读 /ˈnɜː-vəs-ə-ˈbaʊt/。',
      },
      {
        system: {
          en: 'This was exactly what I needed. Shall we split this?',
          zh: '这顿饭来得正好。我们把这单分了吧？',
        },
        choices: [
          {
            en: 'Split works — workday lunches stay simple. The treat-yourselves version can wait for a Friday.',
            zh: '分摊好——工作日午餐从简。请客版留给周五。',
            quality: 'best',
            feedback: '干脆接受 AA 并划定\"请客\"的场合，关系边界清爽。',
          },
          {
            en: 'I\'ll get this one — call it a welcome.',
            zh: '这顿我来——就当欢迎你。',
            quality: 'ok',
            feedback: '大方没错，只是首次午餐就请客反而让对方欠了人情；AA 更轻松。',
          },
          {
            en: 'You ordered first, so it\'s only fair you get it.',
            zh: '你先点的，所以理应你付。',
            quality: 'weak',
            feedback: '把账单变成算术题很伤气氛；AA 是最不欠谁的方式。',
          },
        ],
        speechTip: 'split 读 /splɪt/；treat yourselves 连读 /triːt-jə-ˈselvz/。',
      },
      {
        system: {
          en: 'Thanks — that was a proper break. Same time next week?',
          zh: '谢谢——这真是好好的休息。下周这个时间？',
        },
        choices: [
          {
            en: 'Any time. Channel invite is coming this afternoon, plus the printer trick — my real gift to you.',
            zh: '随时奉陪。频道邀请下午就到，还有打印机窍门——那才是我送你的真礼。',
            quality: 'best',
            feedback: '接住再会邀约+兑现承诺清单， Lunch 关系变成工作盟友。',
          },
          {
            en: 'See you at the standup.',
            zh: '站会上见。',
            quality: 'ok',
            feedback: '简短自然；把\"下周同时间\"答应下来会更暖。',
          },
          {
            en: 'Anyway, back to my emails.',
            zh: '总之，我回去处理邮件了。',
            quality: 'weak',
            feedback: '对方已经伸出橄榄枝，冷收尾等于把它折断；一句话的成本，关系的复利。',
          },
        ],
        speechTip: 'standup 读 /ˈstæn-dʌp/；invite 读 /ˈɪn-vaɪt/（名词）。',
      },
    ],
    completion: {
      en: 'Invitation with specifics, menu rescue, bill without drama — lunch is the oldest onboarding tool, and it still works.',
      zh: '邀请有细节、点餐有救场、账单无戏码——午餐是最古老的融入工具，至今好用。',
    },
  },
  {
    id: 'b1-museum-visit',
    level: 'B1',
    category: '文化',
    title: 'Two Hours at the Maritime Museum',
    titleZh: '海事博物馆参观',
    minutes: 6,
    intro: {
      en: 'You have two free hours in the city and choose the Maritime Museum. The ticket desk is right ahead.',
      zh: '你在城里有两小时空闲，选了海事博物馆。售票处就在前方。',
    },
    roles: {
      system: { name: 'Ticket Clerk', nameZh: '售票员' },
      user: { name: 'Visitor', nameZh: '观众' },
    },
    tips: [
      '票价+附加项一起问：\"Is there a separate fee for the special exhibition?\"',
      '拍照规则提前确认：\"Is photography allowed?\"（允许拍照吗？）',
      '时间有限就请工作人员标出精华路线。',
    ],
    keyPhrases: [
      { en: 'Is there a separate fee for the special exhibition?', zh: '特展需要另外付费吗？' },
      { en: 'Is photography allowed inside?', zh: '馆内允许拍照吗？' },
      { en: 'Could you mark the highlights route on the map?', zh: '能在地图上标出精华路线吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome to the Maritime Museum! Adult entry is 12; the audio guide is 4 extra.',
          zh: '欢迎来到海事博物馆！成人票 12 镑；语音导览加 4 镑。',
        },
        choices: [
          {
            en: 'One adult with the guide, please — and is there a separate fee for the special exhibition?',
            zh: '一张成人票带导览——特展需要另外付费吗？',
            quality: 'best',
            feedback: '购票+追问特展费用，预算一次算清，柜台前不返工。',
          },
          {
            en: 'One ticket, please.',
            zh: '一张票。',
            quality: 'ok',
            feedback: '购票干脆；导览和特展费用没问，进去后还得回来补。',
          },
          {
            en: 'Twelve pounds? Museums should be free for everyone!',
            zh: '12 镑？博物馆就该对所有人免费！',
            quality: 'weak',
            feedback: '向售票员发表制度演讲改变不了票价；要省钱可以问免费开放日。',
          },
        ],
        speechTip: 'audio guide 连读 /ˈɔː-diəʊ-ɡaɪd/；separate fee 读 /ˈse-prət-fiː/。',
      },
      {
        system: {
          en: 'The special exhibition, Vikings of the North Sea, is 6 — or 16 combined with entry; it runs until January.',
          zh: '特展\"北海维京\"6 镑——或与门票合并 16 镑；展期到一月。',
        },
        choices: [
          {
            en: 'How long does the Vikings part usually take — and is entry timed?',
            zh: '维禁部分一般要看多久——进入是分时段的吗？',
            quality: 'best',
            feedback: '两个问题决定两小时怎么分配，时间管理型观众的标准问法。',
          },
          {
            en: 'The combined 16, please.',
            zh: '要 16 镑的联票。',
            quality: 'ok',
            feedback: '决策效率高；\"分时段进入\"没问，可能到场即被限流。',
          },
          {
            en: 'Vikings? Boring. Just the basics.',
            zh: '维京？无聊。就要基础票。',
            quality: 'weak',
            feedback: '特展常是镇馆精华；\"无聊\"的判断最好建立在问过内容之后。',
          },
        ],
        speechTip: 'timed entry 读 /taɪmd-ˈen-tri/；Vikings 读 /ˈvaɪ-kɪŋz/。',
      },
      {
        system: {
          en: 'Entry to Vikings is timed every 30 minutes. Photography is fine without flash; the special room is no-photos. Free lockers sit past the cloakroom.',
          zh: '维京展每 30 分钟放一批。拍照可以但不能开闪光灯；特展厅内禁止拍照。免费储物柜在衣帽间过去一点。',
        },
        choices: [
          {
            en: 'No flash in the special room — got it. Would a small cabin backpack fit the lockers?',
            zh: '特展厅禁闪光——明白了。小号登机背包放得进储物柜吗？',
            quality: 'best',
            feedback: '复述规则确认理解+追问柜子尺寸，细节控的完美剧本。',
          },
          {
            en: 'OK, thanks.',
            zh: '好的，谢谢。',
            quality: 'ok',
            feedback: '规则收下了；背包能不能存这种实际问题多问一句不亏。',
          },
          {
            en: 'I\'ll use flash anyway — it\'s quicker than adjusting settings.',
            zh: '我还是会用闪光灯——比调设置快。',
            quality: 'weak',
            feedback: '闪光灯伤展品也扰人；\"快\"不能成为违反规则的借口。',
          },
        ],
        speechTip: 'cloakroom 读 /ˈkləʊk-ruːm/；locker 读 /ˈlɒ-kə/。',
      },
      {
        system: {
          en: 'Anything else before you head in?',
          zh: '进馆之前还需要别的吗？',
        },
        choices: [
          {
            en: 'I have about two hours — could you mark the highlights route on the map?',
            zh: '我大概有两小时——能在地图上给我标出精华路线吗？',
            quality: 'best',
            feedback: '交代时间预算+要精华路线，有限时间看最多真品。',
          },
          {
            en: 'Where\'s a good place to start?',
            zh: '从哪儿开始看比较好？',
            quality: 'ok',
            feedback: '问了对但笼统；给出自己的时间才能换来定制路线。',
          },
          {
            en: 'Where\'s the gift shop? I like to plan backwards.',
            zh: '礼品店在哪？我喜欢倒着规划。',
            quality: 'weak',
            feedback: '先逛商店后看展的时间管理，本末倒置；展览才是主角。',
          },
        ],
        speechTip: 'highlights 读 /ˈhaɪ-laɪts/；route 读 /ruːt/（英式）或 /raʊt/。',
      },
      {
        system: {
          en: 'Start on floor two with the ship-model room, then follow the gold numbers. Last entry to Vikings is 5:15; we close at six.',
          zh: '从二层船模厅开始，然后跟着金色数字走。维京展最后入场 5:15；六点闭馆。',
        },
        choices: [
          {
            en: 'Floor two, gold numbers, 5:15 last entry — that\'s a plan. Thank you for the details.',
            zh: '二层、金色数字、5:15 最后入场——计划成立。谢谢你讲得这么细。',
            quality: 'best',
            feedback: '复述三要素+致谢，参观动线清清楚楚。',
          },
          {
            en: 'Great, thanks.',
            zh: '太好了，谢谢。',
            quality: 'ok',
            feedback: '礼貌到位；把 5:15 复述一遍更保险。',
          },
          {
            en: 'Maps ruin the adventure. I\'ll wander.',
            zh: '地图毁了探险感。我随便逛。',
            quality: 'weak',
            feedback: '随便逛在两小时里大概率错过精华；冒险精神留给第二次来。',
          },
        ],
        speechTip: 'ship-model 连读 /ʃɪp-ˈmɒ-dəl/；last entry 连读 /lɑːst-ˈen-tri/。',
      },
      {
        system: {
          en: 'Enjoy! And if you need fuel, the café does a decent scone.',
          zh: '参观愉快！要是需要补充能量，咖啡店的司康饼不错。',
        },
        choices: [
          {
            en: 'Scone at four, museum until six — thank you for being so thorough!',
            zh: '四点吃司康，看到六点闭馆——谢谢你讲得这么周到！',
            quality: 'best',
            feedback: '把建议编进自己的行程再致谢，接待员的好意物尽其用。',
          },
          {
            en: 'Thank you!',
            zh: '谢谢！',
            quality: 'ok',
            feedback: '有礼；接住司康这个友好细节会更有人情味。',
          },
          {
            en: 'Café prices are daylight robbery. I brought sandwiches.',
            zh: '咖啡店的价格就是明抢。我带了三明治。',
            quality: 'weak',
            feedback: '还没消费先骂价，好意变尴尬；自带食物安静吃就好，不必宣言。',
          },
        ],
        speechTip: 'scone 读 /skɒn/（英式）或 /skəʊn/；thorough 读 /ˈθʌ-rə/。',
      },
    ],
    completion: {
      en: 'Tickets decoded, exhibition timed, rules respected, highlights mapped — two hours, zero regrets.',
      zh: '票价算清、特展约好、规则守足、路线标好——两小时，零遗憾。',
    },
  },
];
