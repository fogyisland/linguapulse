/**
 * Scene-based English learning content — CEFR B1 (travel & social).
 * Ten hand-curated scenes: longer turns, more register variety (polite requests,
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
];
