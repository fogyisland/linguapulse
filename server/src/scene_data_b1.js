/**
 * Scene-based English learning content — CEFR B1 (travel & social).
 * Five starter scenes: longer turns, more register variety (polite requests,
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
];
