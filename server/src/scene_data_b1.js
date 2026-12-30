/**
 * Scene-based English learning content — CEFR B1 (travel & social).
 * Twenty hand-curated scenes: longer turns, more register variety (polite requests,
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
  {
    id: 'b1-car-service',
    level: 'B1',
    category: '生活',
    title: 'Car Annual Service',
    titleZh: '汽车保养送修',
    minutes: 7,
    intro: {
      en: 'Your hatchback is due for its annual service, and the brakes have been squealing for a week. You drive it to the garage by the industrial estate.',
      zh: '你的两厢车到了年度保养的时间，而刹车响了一个星期。你把车开到工业园区旁的车库。',
    },
    roles: {
      system: { name: 'Service Adviser', nameZh: '维修顾问' },
      user: { name: 'Car Owner', nameZh: '车主' },
    },
    tips: [
      '症状描述带时间：\"The brakes squeal at low speed, started a week ago.\"',
      '保养项目与额外维修分开报价：\"Quote the service first, then call me about the brakes.\"',
      '代步与取车时间一起确认：\"Will I get a courtesy car?\" / \"When can I collect it?\"',
    ],
    keyPhrases: [
      { en: 'The brakes squeal at low speed.', zh: '低速时刹车会响。' },
      { en: 'Please quote the service first.', zh: '请先报保养的价。' },
      { en: 'When can I collect the car?', zh: '我什么时候能取车？' },
    ],
    turns: [
      {
        system: {
          en: 'Morning! What can we do for you today?',
          zh: '早上好！今天需要做什么？',
        },
        choices: [
          {
            en: 'Annual service plus one issue — the brakes squeal at low speed, started about a week ago.',
            zh: '做年度保养，另外有个问题——低速刹车会响，大概从一周前开始。',
            quality: 'best',
            feedback: '常规项目+症状+起病时间一次讲全，技师排查方向直接锁定。',
          },
          {
            en: 'Service. And there is a noise.',
            zh: '保养。另外有个响声。',
            quality: 'ok',
            feedback: '两件事都提了；\"什么响、何时响\"没说，技师只能靠猜。',
          },
          {
            en: 'Something is wrong with my car. Find it.',
            zh: '我的车出问题了。给我找出来。',
            quality: 'weak',
            feedback: '没有任何线索的排查按小时计费；你掌握的一手症状才是最快的诊断。',
          },
        ],
        speechTip: 'squeal 读 /skwiːl/；low speed 连读 /ləʊ-ˈspiːd/。',
      },
      {
        system: {
          en: 'Noted. Full service is £145 — includes oil, filters and a 40-point check. For the brakes we quote after inspecting; nothing gets done without your say-so.',
          zh: '记下了。大保养 145 镑——含机油、滤芯和 40 项检查。刹车检查后报价；不经您同意不动工。',
        },
        choices: [
          {
            en: 'Go ahead with the £145 service. For the brakes, please call me before any work over £90.',
            zh: '145 镑的保养直接做。刹车的话，超过 90 镑的活儿请先打电话给我。',
            quality: 'best',
            feedback: '授权明确+设定预算上限，既不耽误工期又守住钱包。',
          },
          {
            en: 'OK, do everything.',
            zh: '好，都做吧。',
            quality: 'ok',
            feedback: '授权太宽；"都做"意味着报价单失去意义，先定上限再动手。',
          },
          {
            en: 'Service only. Brakes can wait another year!',
            zh: '只做保养。刹车可以再等一年！',
            quality: 'weak',
            feedback: '刹车响一周还拖延一年，安全件不等人；至少让技师检查评估。',
          },
        ],
        speechTip: 'say-so 读 /ˈseɪ-səʊ/；quote 读 /kwəʊt/。',
      },
      {
        system: {
          en: 'Understood — £90 cap on the brakes. We can lend you a courtesy car until five if you need one.',
          zh: '明白——刹车上限 90 镑。需要的话可以借您一辆代步车用到五点。',
        },
        choices: [
          {
            en: 'A courtesy car would help — and what time can I collect mine today?',
            zh: '代步车正好用上——我今天几点能取自己的车？',
            quality: 'best',
            feedback: '接受代步+确认取车时间，一天的计划立刻排开。',
          },
          {
            en: 'Yes please. And the car?',
            zh: '要的。那车呢？',
            quality: 'ok',
            feedback: '代步车要到；取车时间没问，下午只能干等电话。',
          },
          {
            en: 'No car. I will sit in your waiting room all day!',
            zh: '不用车。我在你们休息室坐一整天！',
            quality: 'weak',
            feedback: '免费代步不用，改坐冷板凳；时间成本也是钱。',
          },
        ],
        speechTip: 'courtesy car 连读 /ˈkɜː-tə-si-kɑː/；collect 读 /kə-ˈlekt/。',
      },
      {
        system: {
          en: 'Update from the ramp: front brake pads are worn to 3mm — that\'s the squeal. Pads and fitting come to £85, inside your cap. Rear discs are fine.',
          zh: '举升机上的检查结果：前刹车片磨到 3 毫米——响声就是它。刹车片加工时共 85 镑，在上限之内。后轮盘没问题。',
        },
        choices: [
          {
            en: '85 for front pads, rear discs fine — please go ahead, and keep the old pads to show me.',
            zh: '前片 85 镑，后盘没问题——做吧，换下来的旧片留着给我看。',
            quality: 'best',
            feedback: '按报价授权+索要旧件，维修透明度直接拉满。',
          },
          {
            en: 'OK, do the pads.',
            zh: '好，换刹车片。',
            quality: 'ok',
            feedback: '授权正确；留旧件这个小动作能让账单和工单对得上。',
          },
          {
            en: '3mm is plenty! Pads are a scam!',
            zh: '3 毫米还多得是！刹车片都是骗局！',
            quality: 'weak',
            feedback: '3 毫米已到更换线，再磨就是金属刮盘；怀疑归怀疑，测量数据不撒谎。',
          },
        ],
        speechTip: 'pads 读 /pædz/；worn to 读 /wɔːn-tə/。',
      },
      {
        system: {
          en: 'All done by four: service completed, new front pads fitted, test-driven twice. Total £145 plus £85 — £230, with an itemised invoice.',
          zh: '四点前全部完成：保养做完、前刹车片换好、试驾了两圈。合计 145 加 85——230 镑，附逐项明细发票。',
        },
        choices: [
          {
            en: '£230 — service £145, pads £85. That matches your quote, and itemised is perfect.',
            zh: '230 镑——保养 145、刹车片 85。和报价对得上，明细发票很好。',
            quality: 'best',
            feedback: '当场复述拆账核对，总账与报价口径一致才签字。',
          },
          {
            en: 'Fine. Where do I pay?',
            zh: '行。在哪付钱？',
            quality: 'ok',
            feedback: '付款顺利；230 这个数最好先和 145+85 对一遍再掏卡。',
          },
          {
            en: '£230?! You said £90 was the cap!',
            zh: '230 镑？！你们说上限 90！',
            quality: 'weak',
            feedback: '90 是刹车单项上限，145 是您自己批的保养；两笔账别混在一起算。',
          },
        ],
        speechTip: 'itemised 读 /ˈaɪ-tə-maɪzd/；total 读 /ˈtəʊ-təl/。',
      },
      {
        system: {
          en: 'Here are your keys and the invoice — old pads in the bag too. Drive safe, and squeal-free!',
          zh: '这是您的钥匙和发票——旧刹车片也装袋了。一路平安，再也不响！',
        },
        choices: [
          {
            en: 'Old pads, itemised invoice, done by four — thank you, this is how a garage should run!',
            zh: '旧件、明细发票、四点交车——谢谢，车库就该这么开！',
            quality: 'best',
            feedback: '逐项确认+点名表扬，下次保养知道该去哪。',
          },
          {
            en: 'Thanks a lot. Bye!',
            zh: '多谢。再见！',
            quality: 'ok',
            feedback: '自然收尾；invoice 放好，报销或二次质保都用得上。',
          },
          {
            en: 'Finally! You people took all day for two pads!',
            zh: '总算好了！两块刹车片你们干了一整天！',
            quality: 'weak',
            feedback: '保养四十项+换片+两圈试驾，四点交车已是按约；抱怨换不来什么。',
          },
        ],
        speechTip: 'invoice 读 /ˈɪn-vɔɪs/；squeal-free 连读 /skwiːl-friː/。',
      },
    ],
    completion: {
      en: 'Symptoms described, budget capped, old pads kept, invoice matched — the car squeals no more and neither does the bill.',
      zh: '症状讲清、预算设顶、旧件带走、账单对平——车不响了，账单也不扎手。',
    },
  },
  {
    id: 'b1-flower-order',
    level: 'B1',
    category: '生活',
    title: 'Ordering Flowers for a Retirement',
    titleZh: '花店订退休贺花',
    minutes: 6,
    intro: {
      en: 'Your team lead retires on Friday. You call the flower shop on the corner to order a bouquet and a card for the farewell party.',
      zh: '你们组长周五退休。你打电话给街角的花店，为欢送会订一束花和一张贺卡。',
    },
    roles: {
      system: { name: 'Florist', nameZh: '花店店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '场合+预算+花材偏好一次说全：\"A retirement bouquet, around £30, lilies if possible.\"',
      '署名是花束的一部分：\"The card should read \'Congratulations from Chen\'.\"',
      '配送时间按派对时间倒推，提前半小时到。',
    ],
    keyPhrases: [
      { en: 'It is for a retirement party on Friday.', zh: '是周五退休欢送会用的。' },
      { en: 'The card should read \'Congratulations from Chen\'.', zh: '贺卡上写"陈谨贺"。' },
      { en: 'Could you deliver it by two on Friday?', zh: '周五两点前能送到吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Petals & Stems, good morning! How can I help?',
          zh: '花瓣与花茎花店，早上好！有什么可以帮您？',
        },
        choices: [
          {
            en: 'Hello — I\'d like to order a bouquet for a retirement party on Friday. Budget around £30.',
            zh: '您好——我想为周五的退休欢送会订一束花，预算 30 镑左右。',
            quality: 'best',
            feedback: '场合+时间+预算开场三件套，花店立刻能给出候选方案。',
          },
          {
            en: 'I want flowers. For Friday.',
            zh: '我要花。周五的。',
            quality: 'ok',
            feedback: '时间对了；场合和预算没说，店员只能反问一轮。',
          },
          {
            en: 'Your cheapest flowers. It is not for me anyway.',
            zh: '你们最便宜的花。反正也不是送我。',
            quality: 'weak',
            feedback: '欢送会的花代表整个团队的心意；"不是送我"压不出好花束。',
          },
        ],
        speechTip: 'bouquet 读 /bəʊ-ˈkeɪ/（法语借词，t 不发音）；retirement 读 /rɪ-ˈtaɪə-mənt/。',
      },
      {
        system: {
          en: 'Congratulations bouquets are popular — sunflowers for cheer, lilies for elegance. Any preference or flowers to avoid?',
          zh: '贺退休的花束很常见——向日葵显喜气，百合显雅致。有偏好吗，或有要避开的？',
        },
        choices: [
          {
            en: 'Lilies sound right — but avoid anything strongly scented; the party room is small.',
            zh: '百合合适——但别用香味太重的，包间不大。',
            quality: 'best',
            feedback: '偏好明确+避讳说清（过敏、空间），专业花店最需要的两条信息。',
          },
          {
            en: 'Lilies, please.',
            zh: '百合，谢谢。',
            quality: 'ok',
            feedback: '花材定了；香味和过敏这类避讳值得多说一句。',
          },
          {
            en: 'Whatever. Flowers all look the same.',
            zh: '随便。花看起来都一样。',
            quality: 'weak',
            feedback: '花材是花束的灵魂；"随便"出来的效果多半也随随便便。',
          },
        ],
        speechTip: 'lilies 读 /ˈlɪ-liz/；scented 读 /ˈsen-tɪd/。',
      },
      {
        system: {
          en: 'Low-scent lilies it is. We can add a free card — what should it say?',
          zh: '就用低香型百合。可以附赠贺卡——想写什么？',
        },
        choices: [
          {
            en: 'Please write \'Congratulations from Chen\' — short and formal fits the occasion.',
            zh: '请写"陈谨贺"——简短正式，符合场合。',
            quality: 'best',
            feedback: '署名逐字交代+说明风格，贺卡不会写跑偏。',
          },
          {
            en: 'Just congratulations.',
            zh: '写恭喜就行。',
            quality: 'ok',
            feedback: '内容有了但没署名；收花的同事不知道该谢谁。',
          },
          {
            en: 'Write a poem. You are the flower expert!',
            zh: '写首诗吧。你是花艺专家！',
            quality: 'weak',
            feedback: '贺卡署名是订花人的事；代笔一时爽，读卡全场懵。',
          },
        ],
        speechTip: 'congratulations 读 /kən-ˌɡræ-tʃʊ-ˈleɪ-ʃənz/；occasion 读 /ə-ˈkeɪ-ʒən/。',
      },
      {
        system: {
          en: 'Done — \'Congratulations from Chen\'. Delivery on Friday?',
          zh: '写好了——"陈谨贺"。周五要配送吗？',
        },
        choices: [
          {
            en: 'Yes, to the office on Bay Road 12 — by two, the party starts at half past.',
            zh: '要，送到湾路 12 号办公室——两点前，聚会两点半开始。',
            quality: 'best',
            feedback: '地址+截止时间+理由一次说全，配送窗口不会误。',
          },
          {
            en: 'Deliver it on Friday. I will send the address.',
            zh: '周五送。地址我稍后发。',
            quality: 'ok',
            feedback: '配送定了但地址没给；订单没有地址就无法派送。',
          },
          {
            en: 'I will pick them up. If I am late, flowers keep well!',
            zh: '我自己来取。我迟到的话，花能放的！',
            quality: 'weak',
            feedback: '欢送会迟到半小时，花是新鲜了，场面凉了；配送费花得值。',
          },
        ],
        speechTip: 'Bay Road 12 读 /beɪ-rəʊd-twelv/；party starts 连读 /ˈpɑː-ti-stɑːts/。',
      },
      {
        system: {
          en: 'Noted — Bay Road 12, before two. That comes to £32 with the low-scent upgrade. Pay now or on delivery?',
          zh: '记好了——湾路 12 号，两点前。含低香升级一共 32 镑。现在付还是货到付？',
        },
        choices: [
          {
            en: '£32 is fine — I\'ll pay now by card, and could I get a photo of the finished bouquet before delivery?',
            zh: '32 镑可以——现在刷卡，配送前能发张成品照给我吗？',
            quality: 'best',
            feedback: '确认价格+预看成品，开场前发现问题还来得及调。',
          },
          {
            en: 'Pay now. Card.',
            zh: '现在付。刷卡。',
            quality: 'ok',
            feedback: '付款干脆；成品照这一步能避免"见花如见账单"的意外。',
          },
          {
            en: '£32? The website said £28!',
            zh: '32 镑？网站写着 28！',
            quality: 'weak',
            feedback: '28 是普通百合，低香型升级 4 镑；页面小字也是合同的一部分。',
          },
        ],
        speechTip: 'upgrade 读 /ˈʌp-ɡreɪd/；on delivery 连读 /ɒn-di-ˈlɪ-və-ri/。',
      },
      {
        system: {
          en: 'Photo goes to you Friday noon. Anything else for the party?',
          zh: '周五中午给您发照片。欢送会还需要别的吗？',
        },
        choices: [
          {
            en: 'That is all — thank you, and please handle the \'from Chen\' spelling carefully!',
            zh: '就这些——谢谢，署名的拼写请多留意！',
            quality: 'best',
            feedback: '礼貌收尾+复述关键细节，订单零误差收口。',
          },
          {
            en: 'No, thanks. Bye!',
            zh: '没有了，谢谢。拜！',
            quality: 'ok',
            feedback: '收尾自然；署名拼写再确认一遍更稳妥。',
          },
          {
            en: 'If the lilies are ugly, I want a refund on the spot!',
            zh: '百合要是难看，我当场要求退款！',
            quality: 'weak',
            feedback: '成品照就是为这一刻准备的；先看照再表态，比威胁退款有分量。',
          },
        ],
        speechTip: 'spelling 读 /ˈspel-ɪŋ/；refund 读 /ˈriː-fʌnd/。',
      },
    ],
    completion: {
      en: 'Occasion named, scents dodged, card signed, delivery timed — Friday\'s farewell will smell as sweet as it sounds.',
      zh: '场合讲明、香味避开、署名写好、配送卡点——周五的欢送会闻起来就够体面。',
    },
  },
  {
    id: 'b1-key-cutting',
    level: 'B1',
    category: '服务',
    title: 'Getting a Spare Key Cut',
    titleZh: '配一把备用钥匙',
    minutes: 6,
    intro: {
      en: 'You have moved into a new flat and your flatmate needs a spare key. You walk into the little locksmith shop next to the post office.',
      zh: '你搬进了新公寓，室友需要一把备用钥匙。你走进邮局旁边那家小小的锁匠铺。',
    },
    roles: {
      system: { name: 'Locksmith', nameZh: '锁匠' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '说清钥匙种类：\"It is a standard euro cylinder key.\"',
      '备用钥匙只给信得过的人：安全从源头做起。',
      '取件凭据或小票留好，出问题可复配。',
    ],
    keyPhrases: [
      { en: 'I need a spare key cut for my flat.', zh: '我要给公寓配一把备用钥匙。' },
      { en: 'It is a standard cylinder key.', zh: '是标准弹子锁钥匙。' },
      { en: 'How long will it take?', zh: '需要多长时间？' },
    ],
    turns: [
      {
        system: {
          en: 'Afternoon! Cutting, repairs, or locked out?',
          zh: '下午好！配钥匙、修锁，还是被锁在外面了？',
        },
        choices: [
          {
            en: 'Cutting — I need a spare key for my flatmate. The original is here.',
            zh: '配钥匙——给室友配一把备用。原钥匙在这儿。',
            quality: 'best',
            feedback: '开门见山说业务+说明对象+出示原钥，锁匠直接开机器。',
          },
          {
            en: 'A key. One more key.',
            zh: '钥匙。再要一把钥匙。',
            quality: 'ok',
            feedback: '意图能猜到；给谁配、原钥带没带，这两句省不掉。',
          },
          {
            en: 'Copy every key I own today!',
            zh: '把我所有的钥匙今天全配一遍！',
            quality: 'weak',
            feedback: '全配一遍费钱又增加丢失风险；按需配，一把一把来。',
          },
        ],
        speechTip: 'locksmith 读 /ˈlɒk-smɪθ/；spare key 连读 /speə-kiː/。',
      },
      {
        system: {
          en: 'Let me see... that is a standard euro cylinder, no problem. Machine copy or hand-filed precision?',
          zh: '我看看……标准欧标弹子锁，没问题。机器复制还是手工精修？',
        },
        choices: [
          {
            en: 'Whichever works better for daily use — what do most people take?',
            zh: '哪个日常用起来更顺就选哪个——大家一般选哪种？',
            quality: 'best',
            feedback: '把专业判断交回给行家+问多数人选择，决策又快又稳。',
          },
          {
            en: 'The normal one.',
            zh: '普通的那种。',
            quality: 'ok',
            feedback: '中规中矩；问一句两者的差别，钱花得更明白。',
          },
          {
            en: 'The cheapest. Keys are all the same.',
            zh: '最便宜的。钥匙都一样。',
            quality: 'weak',
            feedback: '差钥匙多磨几次锁芯就废了；一把钥匙配的好坏，差别在一扇门的寿命。',
          },
        ],
        speechTip: 'cylinder 读 /ˈsɪ-lɪn-də/；precision 读 /prɪ-ˈsɪ-ʒən/。',
      },
      {
        system: {
          en: 'Machine copy then — smoother in the lock, £6. Ten minutes. Will it just be your flatmate using it?',
          zh: '那就机器复制——开锁更顺滑，6 镑，十分钟。只有您室友会用这把吗？',
        },
        choices: [
          {
            en: 'Just the two of us — and if it ever goes missing, I will come straight back for a lock change.',
            zh: '就我们两个人——万一丢了，我会立刻回来换锁。',
            quality: 'best',
            feedback: '如实回答+展示安全意识，锁匠最放心的客户画像。',
          },
          {
            en: 'Yes, only her.',
            zh: '是的，只有她。',
            quality: 'ok',
            feedback: '回答清楚；丢钥匙要换锁这个常识记在心里。',
          },
          {
            en: 'Everyone in the building might borrow it!',
            zh: '楼里谁都可能来借！',
            quality: 'weak',
            feedback: '备用钥匙在陌生人手里转一圈，等于换了锁没换安全；一把钥匙一个主人。',
          },
        ],
        speechTip: 'lock change 连读 /lɒk-tʃeɪndʒ/；missing 读 /ˈmɪ-sɪŋ/。',
      },
      {
        system: {
          en: 'Good attitude. Here — try the copy in the tester lock at the counter before you pay.',
          zh: '安全意识不错。来——付款前先在柜台的测试锁上试试这把。',
        },
        choices: [
          {
            en: 'Good idea — turns smooth, no wobble. I will take it.',
            zh: '好主意——转动顺滑，不旷。就要这把。',
            quality: 'best',
            feedback: '当场试钥+给出具体感受，确认质量再付款，流程教科书级。',
          },
          {
            en: 'OK, it turns.',
            zh: '行，能转。',
            quality: 'ok',
            feedback: '试过了；\\"顺滑不旷\\"这类具体反馈能帮锁匠判断要不要再修一刀。',
          },
          {
            en: 'Testing is for people who doubt you!',
            zh: '测试是给不信任你的人准备的！',
            quality: 'weak',
            feedback: '试钥是锁匠主动给的质检环节，客气推掉反而耽误双方。',
          },
        ],
        speechTip: 'wobble 读 /ˈwɒ-bəl/；tester lock 连读 /ˈtes-tə-lɒk/。',
      },
      {
        system: {
          en: '£6, and here is a small sleeve for the key. Need anything else?',
          zh: '6 镑，这是钥匙的小套。还需要别的吗？',
        },
        choices: [
          {
            en: 'The sleeve is a nice touch — could I also ask when you close today? My flatmate may come later.',
            zh: '小套很贴心——顺便问下今天几点关门？室友可能晚点来。',
            quality: 'best',
            feedback: '接受好意+追问营业时间，替室友把路也探好了。',
          },
          {
            en: 'No, that is all.',
            zh: '不用了，就这些。',
            quality: 'ok',
            feedback: '收尾干净；钥匙套好别和原钥匙拴在一起，同时丢就全丢了。',
          },
          {
            en: 'A sleeve? Waste of six pennies!',
            zh: '钥匙套？六便士的浪费！',
            quality: 'weak',
            feedback: '免费的小套嫌浪费；钥匙磨花 identification 上的编码才是真浪费。',
          },
        ],
        speechTip: 'sleeve 读 /sliːv/；close 读 /kləʊz/。',
      },
      {
        system: {
          en: 'We close at six. Give your flatmate our card in case the key ever needs re-cutting.',
          zh: '我们六点关门。给室友一张我们的名片，万一钥匙要复配。',
        },
        choices: [
          {
            en: 'Card received — thanks for the quick and tidy work. See you next spare key!',
            zh: '名片收好——谢谢你们又快又利索。下把备用钥匙见！',
            quality: 'best',
            feedback: '确认信息+点评服务，锁匠铺从此是固定据点。',
          },
          {
            en: 'Thanks. Bye!',
            zh: '谢谢。拜！',
            quality: 'ok',
            feedback: '简洁自然；名片记得转交室友。',
          },
          {
            en: 'Re-cutting? Your copies last a week maybe!',
            zh: '复配？你们配的钥匙大概能用一周吧！',
            quality: 'weak',
            feedback: '试锁明明顺滑，走前还来一句贬损；气氛哪来的，话就哪来的。',
          },
        ],
        speechTip: 're-cutting 读 /riː-ˈkʌ-tɪŋ/；tidy 读 /ˈtaɪ-di/。',
      },
    ],
    completion: {
      en: 'Key type named, quality tested, safety promised — one brass copy, zero drama.',
      zh: '钥匙说清、当场试过、安全承诺到位——一把铜钥匙，全程零波折。',
    },
  },
  {
    id: 'b1-vet-visit',
    level: 'B1',
    category: '生活',
    title: 'Cat\'s First Vaccination',
    titleZh: '宠物猫首次疫苗',
    minutes: 7,
    intro: {
      en: 'Miso, your rescue cat, is four months old and due for her first vaccinations. You carry her basket into the vet clinic on Green Lane.',
      zh: '你领养的猫"味噌"四个月大了，该打第一针疫苗。你提着猫篮走进绿巷的宠物诊所。',
    },
    roles: {
      system: { name: 'Veterinarian', nameZh: '兽医' },
      user: { name: 'Cat Owner', nameZh: '猫主人' },
    },
    tips: [
      '基础信息一次给全：年龄、来源、有无症状。',
      '问清疫苗组合与时间表：\"Which vaccines does she need today?\"',
    ],
    keyPhrases: [
      { en: 'She is four months old, from a rescue shelter.', zh: '她四个月大，来自救助站。' },
      { en: 'Which vaccines does she need today?', zh: '她今天需要打哪些疫苗？' },
      { en: 'What should I watch for after the jab?', zh: '打完之后要留意什么？' },
    ],
    turns: [
      {
        system: {
          en: 'Come in! And who is this hiding at the back of the basket?',
          zh: '进来吧！躲篮子最里面的这位是谁呀？',
        },
        choices: [
          {
            en: 'This is Miso — four months old, from a rescue shelter, no symptoms so far. It is her first vaccination.',
            zh: '她叫味噌——四个月大，救助站领养的，目前没有症状。今天来打第一针疫苗。',
            quality: 'best',
            feedback: '年龄+来源+健康状况+来意四件事一句讲全，问诊直接进正题。',
          },
          {
            en: 'My cat. She needs a vaccine.',
            zh: '我的猫。她要打疫苗。',
            quality: 'ok',
            feedback: '来意清楚；年龄和来源是疫苗方案的两大依据，别漏。',
          },
          {
            en: 'Just give her all the shots quickly, she hates cars!',
            zh: '赶紧把针全打了，她讨厌坐车！',
            quality: 'weak',
            feedback: '疫苗组合有顺序有间隔，不是自助餐；催促反而容易漏问关键项。',
          },
        ],
        speechTip: 'rescue shelter 连读 /ˈres-kjuː-ˈʃel-tə/；vaccination 读 /ˌvæk-sɪ-ˈneɪ-ʃən/。',
      },
      {
        system: {
          en: 'Lovely. Let me check her weight and temperature first... 2.1 kilos, all normal. Any sneezing or poor appetite recently?',
          zh: '很好。先量体重和体温……2.1 公斤，都正常。最近有没有打喷嚏或食欲不好？',
        },
        choices: [
          {
            en: 'No — she eats well and plays constantly. She was dewormed two weeks ago.',
            zh: '没有——吃得好，玩得欢。两周前刚做过驱虫。',
            quality: 'best',
            feedback: '主诉阴性+补充驱虫史，兽医掌握的拼图直接完整。',
          },
          {
            en: 'No, she is fine.',
            zh: '没有，她挺好。',
            quality: 'ok',
            feedback: '回答正确；驱虫、既往病史这类细节主动说，诊断更准。',
          },
          {
            en: 'She sneezed once last month. Should we cancel everything?',
            zh: '上个月打过一次喷嚏。是不是全都得取消？',
            quality: 'weak',
            feedback: '一个月前的一次喷嚏不构成禁忌；具体细节交给兽医判断，别自己下结论。',
          },
        ],
        speechTip: 'dewormed 读 /diː-ˈwɜːmd/；appetite 读 /ˈæ-pɪ-taɪt/。',
      },
      {
        system: {
          en: 'Good — healthy enough for today. She needs the core F3 injection now, and the rabies jab in four weeks. Shall I book the follow-up?',
          zh: '很好——今天的健康状况没问题。现在打核心 F3 联苗，四周后接种狂犬疫苗。要预约复诊吗？',
        },
        choices: [
          {
            en: 'Yes, please book it — and what is the earliest safe date, in case we travel?',
            zh: '好，请预约——另外最早哪天打是安全的？我们可能要出行。',
            quality: 'best',
            feedback: '当场锁定复诊+追问最早安全期，疫苗时间表一次排死。',
          },
          {
            en: 'OK, book it.',
            zh: '好，预约吧。',
            quality: 'ok',
            feedback: '预约正确；出行计划这类约束早说，改约成本低。',
          },
          {
            en: 'One shot is enough. Rabies is for dogs!',
            zh: '一针就够了。狂犬疫苗是给狗打的！',
            quality: 'weak',
            feedback: '猫同样需要狂犬免疫，出门、寄养都查这一项；凭经验省针，风险自己扛。',
          },
        ],
        speechTip: 'core 读 /kɔː/；rabies 读 /ˈreɪ-biːz/。',
      },
      {
        system: {
          en: 'Booked for the 14th. Now the little sting... all done! She took it like a champion.',
          zh: '约 14 号。现在来一小针……好了！她表现得像个冠军。',
        },
        choices: [
          {
            en: 'Well done, Miso! What should I watch for at home tonight?',
            zh: '棒极了，味噌！今晚在家要留意什么？',
            quality: 'best',
            feedback: '顺势表扬+主动要术后观察清单，最后一环不掉链子。',
          },
          {
            en: 'Great. So we can go now?',
            zh: '好。现在可以走了吗？',
            quality: 'ok',
            feedback: '可以走，但观察要点没问；回家发现问题又得打电话。',
          },
          {
            en: 'She did not even cry? Is she broken?',
            zh: '她都没叫？是不是坏了？',
            quality: 'weak',
            feedback: '安静恰恰是勇敢的表现；对猫的误解没必要说出来吓自己。',
          },
        ],
        speechTip: 'sting 读 /stɪŋ/；champion 读 /ˈtʃæm-pi-ən/。',
      },
      {
        system: {
          en: 'Normal things: maybe sleepier tonight, a small lump at the injection site for a few days. No bathing for a week.',
          zh: '正常情况：今晚可能嗜睡，注射部位有个小硬块几天会消。一周内不要洗澡。',
        },
        choices: [
          {
            en: 'Sleepy, small lump, no bath — noted. And when is it worrying enough to call you?',
            zh: '嗜睡、小硬块、不洗澡——记下了。到什么程度就该给您打电话？',
            quality: 'best',
            feedback: '复述要点+主动划出报警线，术后护理闭环完整。',
          },
          {
            en: 'OK, I will remember.',
            zh: '好，我记住了。',
            quality: 'ok',
            feedback: '记性靠不住，纸和手机备忘才是硬的；报警线这条尤其要问。',
          },
          {
            en: 'A lump? You put it in the wrong spot!',
            zh: '有硬块？你们打错地方了！',
            quality: 'weak',
            feedback: '注射后局部小硬块是常见反应；先问清"正常范围"再定罪。',
          },
        ],
        speechTip: 'injection site 连读 /ɪn-ˈdʒek-ʃən-saɪt/；lump 读 /lʌmp/。',
      },
      {
        system: {
          en: 'Call us if she stops eating or the lump grows after a week. Otherwise — see you on the 14th. Give Miso a treat from us.',
          zh: '如果她不进食或一周后硬块变大就打电话来。否则——14 号见。替我们给味噌加个餐。',
        },
        choices: [
          {
            en: 'A treat she has earned! Thank you for being so patient with a nervous first-timer.',
            zh: '这顿加餐她挣到了！谢谢你对第一次来的紧张家长这么耐心。',
            quality: 'best',
            feedback: '幽默致谢+点名对方的专业态度，医患关系从此熟络。',
          },
          {
            en: 'Thank you. See you on the 14th.',
            zh: '谢谢。14 号见。',
            quality: 'ok',
            feedback: '干净利落；猫篮提稳，出门慢行。',
          },
          {
            en: 'A treat? Do you sell them here? How much?!',
            zh: '加餐？你们这儿卖吗？多少钱？！',
            quality: 'weak',
            feedback: '兽医说的是回家给猫的奖励，不是柜台商品；听懂语境再接话。',
          },
        ],
        speechTip: 'treat（零食奖励）读 /triːt/；patient 读 /ˈpeɪ-ʃənt/。',
      },
    ],
    completion: {
      en: 'History given, schedule booked, warning signs mapped — Miso is protected and you are prepared.',
      zh: '病史讲全、日程排定、预警划线——味噌有了保护，你有了预案。',
    },
  },
  {
    id: 'b1-match-tickets',
    level: 'B1',
    category: '休闲',
    title: 'Buying Football Match Tickets',
    titleZh: '买球赛门票',
    minutes: 6,
    intro: {
      en: 'Your city team plays the league leaders on Saturday. You queue at the club ticket office on match week, hoping for two seats together.',
      zh: '你们城市的球队周六对阵联赛领头羊。比赛周你到俱乐部门票窗口排队，希望买到两个连座。',
    },
    roles: {
      system: { name: 'Ticket Officer', nameZh: '票务员' },
      user: { name: 'Fan', nameZh: '球迷' },
    },
    tips: [
      '需求量化：几个人、什么区域、预算多少。',
      '问清优惠：会员价、学生票、家庭套票。',
      '取票方式和入场规则一起确认。',
    ],
    keyPhrases: [
      { en: 'Two seats together in the east stand, please.', zh: '请给我东看台两个连座。' },
      { en: 'Is there a member discount?', zh: '有会员折扣吗？' },
      { en: 'Are the tickets digital or paper?', zh: '门票是电子票还是纸质票？' },
    ],
    turns: [
      {
        system: {
          en: 'Next! Saturday against Riverside — what can I get you?',
          zh: '下一位！周六对滨河队——您要什么票？',
        },
        choices: [
          {
            en: 'Two seats together, east stand if possible — my dad has never seen the leaders live.',
            zh: '两个连座，最好东看台——我爸还没现场看过领头羊比赛。',
            quality: 'best',
            feedback: '数量+区域+一点故事，票务员愿意为这种需求多想一步。',
          },
          {
            en: 'Two tickets.',
            zh: '两张票。',
            quality: 'ok',
            feedback: '数量对了；看台和预算没说，分配全凭运气。',
          },
          {
            en: 'Best seats in the house! Money is fine!',
            zh: '全场最好的座！钱没问题！',
            quality: 'weak',
            feedback: '焦点大战的好座早被会员订完；预算再高也买不到不存在的票。',
          },
        ],
        speechTip: 'east stand 连读 /iːst-ˈstænd/；league leaders 连读 /liːɡ-ˈliː-dəz/。',
      },
      {
        system: {
          en: 'East stand is nearly gone... I have row 14, seats 22 and 23 — behind the dugout, £38 each.',
          zh: '东看台快没了……有 14 排 22 和 23 座——替补席后方，每张 38 镑。',
        },
        choices: [
          {
            en: 'Row 14 behind the dugout sounds perfect. Is there a member discount? I renew every year.',
            zh: '14 排替补席后方太理想了。有会员折扣吗？我每年都续会员。',
            quality: 'best',
            feedback: '先接座位再问资格，会员身份一亮，折扣立减。',
          },
          {
            en: 'OK, those two.',
            zh: '好，就要这两张。',
            quality: 'ok',
            feedback: '决策快；会员卡没问，38 镑两张可能多付了 6 镑。',
          },
          {
            en: '38?! For plastic seats in the rain?!',
            zh: '38 镑？！淋着雨坐塑料椅？！',
            quality: 'weak',
            feedback: '焦点战票价就是市场决定的；嫌贵可以选北看台 24 镑，但别冲报价发火。',
          },
        ],
        speechTip: 'dugout 读 /ˈdʌ-ɡaʊt/；renew 读 /rɪ-ˈnjuː/。',
      },
      {
        system: {
          en: 'Members save £3 a ticket with your card number. That brings it to £70 for the pair.',
          zh: '报会员号每张省 3 镑。两张一共 70 镑。',
        },
        choices: [
          {
            en: '£70 with the discount — happy with that. Are the tickets digital or printed?',
            zh: '折后 70 镑——可以。门票是电子的还是纸质的？',
            quality: 'best',
            feedback: '确认折后总价+问清票面形式，取票环节不会抓瞎。',
          },
          {
            en: 'Fine. How do I get them?',
            zh: '行。怎么拿票？',
            quality: 'ok',
            feedback: '问到取票了；总价 70 这个数先复述一遍再掏卡。',
          },
          {
            en: 'Only £3 off? Your membership is a scam!',
            zh: '才减 3 镑？你们会员就是骗局！',
            quality: 'weak',
            feedback: '3 镑乘以一个赛季二十场，省出的钱够买条围巾；账要这么算。',
          },
        ],
        speechTip: 'digital 读 /ˈdɪ-dʒɪ-təl/；printed 读 /ˈprɪn-tɪd/。',
      },
      {
        system: {
          en: 'Digital — I send them to your club app now. Gates open at one, kickoff three.',
          zh: '电子票——现在发到您的俱乐部 App。一点开门，三点开球。',
        },
        choices: [
          {
            en: 'App ticket for both seats — and does my dad need ID alongside his ticket?',
            zh: '两张都进 App——我爸入场需要带证件吗？',
            quality: 'best',
            feedback: '确认交付方式+问实名入场规则，入场当天零意外。',
          },
          {
            en: 'OK, app. What time again?',
            zh: '好，App。几点来着？',
            quality: 'ok',
            feedback: '时间没听牢；一点开门三点开球，复述一遍就不会错。',
          },
          {
            en: 'Apps are complicated! Print me ten copies!',
            zh: 'App 太复杂！给我印十份！',
            quality: 'weak',
            feedback: '一张票印十份也进不了十次场；让票务员演示一遍 App 就懂了。',
          },
        ],
        speechTip: 'kickoff 读 /ˈkɪk-ɒf/；gates open 连读 /ɡeɪts-ˈəʊ-pən/。',
      },
      {
        system: {
          en: 'No ID needed for seats, just keep the QR codes bright on your screen. Anything else?',
          zh: '看台不需要证件，二维码调亮就行。还需要什么？',
        },
        choices: [
          {
            en: 'One last thing — which entrance is fastest from the tram stop for two older knees?',
            zh: '最后一件事——从电车站过来，哪个入口对我爸的膝盖最友好？',
            quality: 'best',
            feedback: '带着具体需求问动线，票务员给出的入口信息往往最实用。',
          },
          {
            en: 'No, thanks. Bye!',
            zh: '没有了，谢谢。拜！',
            quality: 'ok',
            feedback: '收尾有礼；入口和安检路线值得多问一句。',
          },
          {
            en: 'Yes — can I resell these if the game gets boring?',
            zh: '有——比赛要是无聊我能转卖吗？',
            quality: 'weak',
            feedback: '开场就计划退场转卖，俱乐部条款可不允许；票是入场凭证不是理财产品。',
          },
        ],
        speechTip: 'QR code 读 /ˌkjuː-ˈɑː-kəʊd/；tram stop 连读 /træm-stɒp/。',
      },
      {
        system: {
          en: 'Gate C, flat ground all the way, stewards will point you through. Enjoy the match — hope your dad brings you luck!',
          zh: 'C 门，一路平地，工作人员会指引。看球愉快——希望你爸给你们带来好运！',
        },
        choices: [
          {
            en: 'Gate C for the knees, luck for the scoreline — thank you, you have been brilliant!',
            zh: '膝盖走 C 门，比分靠运气——谢谢，你的服务太棒了！',
            quality: 'best',
            feedback: '把两个细节都接住再致谢，窗口体验完美收官。',
          },
          {
            en: 'Thanks a lot. See you Saturday!',
            zh: '多谢。周六见！',
            quality: 'ok',
            feedback: '自然热情；二维码调亮这条提醒转告爸爸。',
          },
          {
            en: 'Luck? Luck is for teams who cannot play!',
            zh: '运气？不会踢的球队才靠运气！',
            quality: 'weak',
            feedback: '票务员一句吉祥话被你当战术分析；球场的善意，接住就好。',
          },
        ],
        speechTip: 'scoreline 读 /ˈskɔː-laɪn/；stewards 读 /ˈstjuː-ədz/。',
      },
    ],
    completion: {
      en: 'Seats secured, discount claimed, app loaded, gate chosen — Saturday belongs to you and your dad.',
      zh: '座位锁定、折扣到手、App 装好、入口选对——周六属于你和你爸。',
    },
  },

  {
    id: 'b1-online-return',
    level: 'B1',
    category: '服务',
    minutes: 7,
    title: 'Returning Faulty Headphones',
    titleZh: '网购退货耳机',
    intro: {
      en: 'The wireless headphones you bought online last month stopped charging after three weeks. You open a chat with customer support, refund policy in hand.',
      zh: '上个月网购的无线耳机用了三周就充不进电。你打开客服聊天窗口，退货政策就摆在手边。',
    },
    roles: {
      system: { name: 'Support Agent', nameZh: '在线客服' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '订单号+故障现象+购买时间，开场三件套',
      '退款、换新、维修三种诉求先想清楚',
      '客服提出方案时，追问时间表和责任方',
    ],
    keyPhrases: [
      { en: 'The order number is 88-4127, purchased on the 3rd.', zh: '订单号 88-4127，3 号买的。' },
      { en: 'It stopped charging after three weeks of normal use.', zh: '正常使用三周后就充不进电了。' },
      { en: 'I\'d prefer a refund rather than a replacement.', zh: '比起换新，我更想要退款。' },
    ],
    turns: [
      {
        system: {
          en: 'Hello, thanks for contacting TechLine support. How can I help you today?',
          zh: '您好，感谢联系 TechLine 客服。请问有什么可以帮您？',
        },
        choices: [
          {
            en: 'Hi. The order number is 88-4127, purchased on the 3rd — the headphones stopped charging after three weeks of normal use.',
            zh: '您好。订单号 88-4127，3 号买的——耳机正常使用三周后就充不进电了。',
            quality: 'best',
            feedback: '订单号+购买时间+故障现象一次给全，客服直接进入查单流程。',
          },
          {
            en: 'My headphones from you are broken and I want to return them.',
            zh: '我在你们这买的耳机坏了，我想退货。',
            quality: 'ok',
            feedback: '诉求明确，但没给订单号，客服还得先花一轮去查。',
          },
          {
            en: 'Your product is bad quality, this is a scandal!',
            zh: '你们产品质量太差了，真是离谱！',
            quality: 'weak',
            feedback: '情绪开场只会触发安抚话术，问题解决流程反而更慢。',
          },
        ],
        speechTip: 'order number 连读 /ˈɔː-də-ˈnʌm-bə/；purchased 读 /ˈpɜː-tʃɪst/。',
      },
      {
        system: {
          en: 'Thank you, I can see the order. Let me check the item\'s warranty status. One moment, please.',
          zh: '感谢，订单查到了。我查一下商品的保修状态，请稍等。',
        },
        choices: [
          {
            en: 'Sure. While you check — it\'s still within the 30-day return window, correct? I want to confirm before we go further.',
            zh: '好的。您查的时候我确认一下——还在 30 天退货期内，对吧？提前确认省得后面绕弯。',
            quality: 'best',
            feedback: '等待时间利用起来核对关键政策，方向不跑偏。',
          },
          {
            en: 'OK, no problem.',
            zh: '好的，没问题。',
            quality: 'ok',
            feedback: '礼貌配合，只是把主导权完全交给了对方。',
          },
          {
            en: 'Hurry up please, I am busy.',
            zh: '快点，我很忙。',
            quality: 'weak',
            feedback: '催促不缩短查询时间，反而让客服更倾向走标准流程。',
          },
        ],
        speechTip: 'warranty 读 /ˈwɒ-rən-ti/；window 这里指"期限"，读 /ˈwɪn-dəʊ/。',
      },
      {
        system: {
          en: 'Good news — you\'re within the window. Our policy offers a replacement first; refunds only when no stock remains. Would a replacement suit you?',
          zh: '好消息——您还在退货期内。按政策优先换新，缺货时才退款。换一个可以吗？',
        },
        choices: [
          {
            en: 'I\'d prefer a refund rather than a replacement — the fault appeared within weeks, so I don\'t trust the batch. If the policy allows, what do you need from me?',
            zh: '比起换新我更想要退款——几周内就出故障，我对这批次不放心。如果政策允许，需要我提供什么？',
            quality: 'best',
            feedback: '诉求+理由+主动问流程，客服有据可依去申请特例。',
          },
          {
            en: 'OK, a replacement is fine.',
            zh: '好，换一个也行。',
            quality: 'ok',
            feedback: '接受方案没错，只是没为第一批的隐患争取退款选项。',
          },
          {
            en: 'No, refund! Your policy says refund!',
            zh: '不行，退款！你们政策写了退款！',
            quality: 'weak',
            feedback: '断言式引用政策不如问清适用条件，争执只会升级。',
          },
        ],
        speechTip: 'replacement 读 /rɪ-ˈpleɪs-mənt/；batch 读 /bætʃ/。',
      },
      {
        system: {
          en: 'I understand your concern. I can submit a refund request with a quality note. You\'ll need to post the item back — our label covers the cost.',
          zh: '理解您的顾虑。我可以带质量备注提交退款申请。商品需要寄回——运费由我们的面单承担。',
        },
        choices: [
          {
            en: 'That works. When will the label arrive, and how many days do I have to post it?',
            zh: '可以。面单什么时候到？寄回期限是几天？',
            quality: 'best',
            feedback: '两个关键问题一次问清，退货流程的时间边界立刻清楚。',
          },
          {
            en: 'OK, I\'ll post it back.',
            zh: '好，我会寄回。',
            quality: 'ok',
            feedback: '接受安排，期限没问清，超期风险留给自己。',
          },
          {
            en: 'Why should I pay for posting?',
            zh: '凭什么寄回运费要我出？',
            quality: 'weak',
            feedback: '对方已说运费他们承担，没听完就反驳显得没诚意。',
          },
        ],
        speechTip: 'submit 读 /səb-ˈmɪt/；label 读 /ˈleɪ-bl/。',
      },
      {
        system: {
          en: 'The label is emailed instantly, and you have 14 days to post. Refunds land 3–5 working days after we receive the item.',
          zh: '面单即时发出，14 天内寄回即可。我们收到商品后 3–5 个工作日退款到账。',
        },
        choices: [
          {
            en: 'Clear. So by the 18th it\'s posted, and if nothing arrives by the 28th I\'ll come back to this chat with the tracking number.',
            zh: '清楚了。那我 18 号前寄出，如果 28 号还没到账，我就带着快递单号回到这个对话。',
            quality: 'best',
            feedback: '把口头承诺换算成日历上的检查点，后续追责有凭有据。',
          },
          {
            en: 'OK, I\'ll wait for the money.',
            zh: '好，我等钱到账。',
            quality: 'ok',
            feedback: '流程接受，但没给自己留核查的时间点。',
          },
          {
            en: 'Five days is too slow!',
            zh: '五天太慢了！',
            quality: 'weak',
            feedback: '到账时效由财务流程决定，抱怨改变不了，记下日期更实际。',
          },
        ],
        speechTip: 'working days 读 /ˈwɜː-kɪŋ-deɪz/；tracking number 连读 /ˈtræ-kɪŋ-ˈnʌm-bə/。',
      },
      {
        system: {
          en: 'Perfect. I\'ve emailed the label and logged a refund reference number R-90312. Anything else today?',
          zh: '完美。面单已发送，退款参考号 R-90312 已登记。今天还有其他事吗？',
        },
        choices: [
          {
            en: 'That\'s all — and could you send me this chat transcript? It has the dates I may need later.',
            zh: '没了——能把这段聊天记录发给我吗？里面的日期以后可能用得上。',
            quality: 'best',
            feedback: '主动留存书面记录，后续任何争议都有一手凭证。',
          },
          {
            en: 'No, thank you. Bye!',
            zh: '没有了，谢谢，拜拜！',
            quality: 'ok',
            feedback: '干脆收尾，凭证留在邮箱里也可查。',
          },
          {
            en: 'Wait, what was the number again?',
            zh: '等等，刚才的号码是多少？',
            quality: 'weak',
            feedback: '关键号码当场没记，回头还得重新排队找客服。',
          },
        ],
        speechTip: 'transcript 读 /ˈtræn-skrɪpt/；reference number 连读 /ˈre-fər-əns-ˈnʌm-bə/。',
      },
    ],
    completion: {
      en: 'Order cited, policy confirmed, refund logged with dates and a transcript saved — the faulty batch never stood a chance.',
      zh: '订单报清、政策确认、退款登记、日期与聊天记录留档——这批问题耳机没能讨到便宜。',
    },
  },
  {
    id: 'b1-currency-exchange',
    level: 'B1',
    category: '生活',
    minutes: 6,
    title: 'Exchanging Currency Before the Trip',
    titleZh: '银行兑换外币',
    intro: {
      en: 'Your trip to Japan starts on Saturday. Today you visit the bank counter to exchange pounds for yen — and the rate board is not on your side.',
      zh: '周六出发去日本。今天你到银行柜台把英镑换成日元——汇率牌可不太友好。',
    },
    roles: {
      system: { name: 'Bank Teller', nameZh: '银行柜员' },
      user: { name: 'Customer', nameZh: '客户' },
    },
    tips: [
      '问清"现钞价"还是"现汇价"，差价不小',
      '换汇前先问手续费怎么算',
      '大额兑换提前预约，当场多半办不了',
    ],
    keyPhrases: [
      { en: 'What\'s today\'s rate for pounds to yen?', zh: '今天英镑兑日元的汇率是多少？' },
      { en: 'Is there a commission on top?', zh: '手续费是另收的吗？' },
      { en: 'I\'d like to exchange 500 pounds.', zh: '我想换 500 英镑。' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning. How can I help at the counter today?',
          zh: '上午好。今天柜台有什么可以帮您？',
        },
        choices: [
          {
            en: 'I\'d like to exchange 500 pounds into Japanese yen. What\'s today\'s rate?',
            zh: '我想把 500 英镑换成日元。今天的汇率是多少？',
            quality: 'best',
            feedback: '金额+币种+汇率问题一次说完，柜员直接进入报价流程。',
          },
          {
            en: 'I need some Japanese money, please.',
            zh: '我需要一些日元，谢谢。',
            quality: 'ok',
            feedback: '意图清楚，但金额没说，柜员还得反问一轮。',
          },
          {
            en: 'Money? Change money here?',
            zh: '钱？这里能换钱吗？',
            quality: 'weak',
            feedback: '银行柜台本来就有兑换业务，问句白白浪费一轮对话。',
          },
        ],
        speechTip: 'yen 读 /jen/；exchange rate 连读 /ɪks-ˈtʃeɪndʒ-reɪt/。',
      },
      {
        system: {
          en: 'Today\'s board rate is 186 yen to the pound. That\'s the cash rate — the online app shows 188.4. Shall I proceed with 500?',
          zh: '今天的牌价是 1 英镑兑 186 日元，这是现钞价——手机银行显示 188.4。按 500 英镑办理吗？',
        },
        choices: [
          {
            en: 'Before we proceed — is there a commission on top of that rate? Last time it shaved a fair bit off.',
            zh: '办理之前——这个汇率之外还有手续费吗？上次被扣掉了不少。',
            quality: 'best',
            feedback: '先把费用口径问清再确认金额，避免到手的数字缩水。',
          },
          {
            en: 'OK, 500 pounds, please.',
            zh: '好，就换 500 英镑。',
            quality: 'ok',
            feedback: '直接办理没错，费用没问清，到账数可能比预期少。',
          },
          {
            en: '188? That is not fair!',
            zh: '188？这不公平！',
            quality: 'weak',
            feedback: '汇率由市场决定，柜员不定价，抱怨改变不了任何数字。',
          },
        ],
        speechTip: 'commission 读 /kə-ˈmɪ-ʃən/；board rate 连读 /bɔːd-reɪt/。',
      },
      {
        system: {
          en: 'Good question — there\'s a flat 2.5 pound fee per transaction, no percentage. For 500 pounds that works out better than a percentage fee.',
          zh: '问得好——每笔固定收 2.5 英镑手续费，不按比例。对 500 英镑来说，比按比例收划算。',
        },
        choices: [
          {
            en: 'So net I\'d get about ninety-two thousand yen. And if I change my mind on the amount, is the fee still 2.5?',
            zh: '那净到手大概九万二千日元。如果我想调整金额，手续费还是 2.5 吗？',
            quality: 'best',
            feedback: '当场心算净额+确认费用与金额脱钩，柜台前的算账能力满分。',
          },
          {
            en: 'OK, that sounds fine.',
            zh: '好，听起来没问题。',
            quality: 'ok',
            feedback: '接受条款，但净到手金额没算，心里没数。',
          },
          {
            en: 'Fee? I don\'t want any fee.',
            zh: '手续费？我不想交手续费。',
            quality: 'weak',
            feedback: '手续费是服务成本，拒绝它不构成谈判，只会拖慢办理。',
          },
        ],
        speechTip: 'flat fee 读 /flæt-fiː/；net amount 连读 /net-ˈæ-maʊnt/。',
      },
      {
        system: {
          en: 'Correct, it\'s per transaction. Do you want the yen in cash, or partly on a travel card?',
          zh: '对，按笔收。日元要全给现金，还是部分放旅行卡里？',
        },
        choices: [
          {
            en: 'Three hundred in cash for the first days, and two hundred on the travel card — safer for the rest of the trip.',
            zh: '三百英镑换现金应付头几天，两百放旅行卡——剩下的行程更安全。',
            quality: 'best',
            feedback: '现金+卡分仓，现金丢了有卡兜底，旅行理财意识到位。',
          },
          {
            en: 'All in cash, please.',
            zh: '全部现金，谢谢。',
            quality: 'ok',
            feedback: '可以，但大额现金丢了就全丢了，旅行卡更稳。',
          },
          {
            en: 'What is a travel card?',
            zh: '什么是旅行卡？',
            quality: 'weak',
            feedback: '不了解就问细节没错，但建议办之前先做功课，柜面时间有限。',
          },
        ],
        speechTip: 'travel card 连读 /ˈtræ-vl-kɑːd/；in cash 读 /ɪn-kæʃ/。',
      },
      {
        system: {
          en: 'Sensible split. I\'ll prepare 300 cash and load 200 onto the card. Your passport, please.',
          zh: '分配很合理。我准备 300 英镑的现金，再往卡里充 200。请出示护照。',
        },
        choices: [
          {
            en: 'Here you are. Does the card\'s exchange rate match today\'s board rate, or its own?',
            zh: '给您。卡里的兑换汇率是跟今天的牌价一致，还是它自己的一套？',
            quality: 'best',
            feedback: '追问卡汇率口径，充进去的钱才花得明白。',
          },
          {
            en: 'Sure, here\'s my passport.',
            zh: '好的，这是我的护照。',
            quality: 'ok',
            feedback: '配合高效，汇率口径可以等卡到手再看说明。',
          },
          {
            en: 'Why do you need my passport?',
            zh: '为什么要我的护照？',
            quality: 'weak',
            feedback: '大额兑换需要身份核验是监管要求，质疑只会拖慢流程。',
          },
        ],
        speechTip: 'passport 读 /ˈpɑː-spɔːt/；load onto 读 /ləʊd-ˈɒn-tuː/。',
      },
      {
        system: {
          en: 'Same board rate at the moment of loading. Here\'s your receipt — 92,010 yen to the card, 55,800 in cash after the fee. Anything else?',
          zh: '充值时点按同一牌价。这是您的回单——卡里 92,010 日元，扣完手续费现金 55,800。还有其他事吗？',
        },
        choices: [
          {
            en: 'Numbers match my calculation — thank you. Have a good day!',
            zh: '数字和我算的对上了——谢谢。祝您愉快！',
            quality: 'best',
            feedback: '当场核对回单与自己心算一致，这笔兑换办得滴水不漏。',
          },
          {
            en: 'Thank you very much.',
            zh: '非常感谢。',
            quality: 'ok',
            feedback: '礼貌收尾，回单留好备查。',
          },
          {
            en: 'Wait, which number is which?',
            zh: '等等，哪个数字是哪个？',
            quality: 'weak',
            feedback: '回单当场没看懂就走，回头对账会很痛苦，请柜员指一遍更稳。',
          },
        ],
        speechTip: 'receipt 读 /rɪ-ˈsiːt/；match my calculation 读 /mætʃ-maɪ-ˌkæl-kju-ˈleɪ-ʃən/。',
      },
    ],
    completion: {
      en: 'Rate checked, fee decoded, cash and card split wisely — Saturday\'s flight now has money that works as hard as you do.',
      zh: '汇率问清、费用拆明、现金与卡分仓——周六的航班带上了跟你一样精打细算的钱。',
    },
  },
  {
    id: 'b1-swim-class',
    level: 'B1',
    category: '休闲',
    minutes: 6,
    title: 'Signing Up for Swim Classes',
    titleZh: '游泳班报名',
    intro: {
      en: 'The community pool runs adult beginner classes on weekday evenings. You\'re at the front desk to sign up — and to find out whether it\'s the right level.',
      zh: '社区游泳馆在工作日晚上开成人初级班。你到前台报名——顺便搞清楚这是不是适合你的级别。',
    },
    roles: {
      system: { name: 'Front Desk Staff', nameZh: '前台工作人员' },
      user: { name: 'New Member', nameZh: '新学员' },
    },
    tips: [
      '报名先说基础水平，方便分班',
      '问清装备与更衣流程，第一天不慌',
      '缺课补课政策问在前头',
    ],
    keyPhrases: [
      { en: 'I can float, but I can\'t do proper strokes.', zh: '我能漂浮，但不会标准泳姿。' },
      { en: 'Which class fits my level?', zh: '哪个班适合我的水平？' },
      { en: 'What if I miss a lesson?', zh: '缺课了怎么办？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome to Riverside Pool! Thinking about our adult swim classes?',
          zh: '欢迎来到河畔游泳馆！在考虑成人游泳班吗？',
        },
        choices: [
          {
            en: 'Yes. I can float but can\'t do proper strokes — which class fits my level?',
            zh: '是的。我能漂浮但不会标准泳姿——哪个班适合我的水平？',
            quality: 'best',
            feedback: '自评水平+分班问题一起给，前台直接锁定班级。',
          },
          {
            en: 'Yes, I want to learn swimming.',
            zh: '是的，我想学游泳。',
            quality: 'ok',
            feedback: '意图清楚，但水平没说，前台只能从零基础班开始问。',
          },
          {
            en: 'Swim? How much? Cheap?',
            zh: '游泳？多少钱？便宜吗？',
            quality: 'weak',
            feedback: '上来只砍价，水平信息缺失，很可能分进不合适的班。',
          },
        ],
        speechTip: 'float 读 /fləʊt/；strokes 读 /strəʊks/。',
      },
      {
        system: {
          en: 'That describes our Improver class — Tuesdays and Thursdays, seven to eight, max eight swimmers. Full course is ten weeks, 130 pounds.',
          zh: '这就是我们的提高班——周二、周四晚七点到八点，每班最多八人。整期十周，130 英镑。',
        },
        choices: [
          {
            en: 'Ten weeks sounds right. Can I watch or try one session before paying the full course?',
            zh: '十周听起来合适。付全款之前能先观摩或试上一节吗？',
            quality: 'best',
            feedback: '试课再报名，师生节奏合不合拍一试便知。',
          },
          {
            en: 'OK, I\'ll take the course.',
            zh: '好，我报整期。',
            quality: 'ok',
            feedback: '果断报名，但对课程合不合适没有验证过。',
          },
          {
            en: '130? That is expensive!',
            zh: '130？太贵了！',
            quality: 'weak',
            feedback: '嫌贵可以问有没有分期或早鸟价，光喊贵没有产出。',
          },
        ],
        speechTip: 'improver 读 /ɪm-ˈpruː-və/；session 读 /ˈse-ʃən/。',
      },
      {
        system: {
          en: 'We offer a paid trial lesson at 12 pounds, deducted from the course fee if you join. Tuesdays work?',
          zh: '我们提供 12 英镑的付费试课，报整期时抵扣。周二可以吗？',
        },
        choices: [
          {
            en: 'Tuesday works. What should I bring — goggles, cap, and anything else?',
            zh: '周二可以。要带什么——泳镜、泳帽，还有别的吗？',
            quality: 'best',
            feedback: '确认时间+装备清单一次问全，第一天不会手忙脚乱。',
          },
          {
            en: 'Tuesday is OK for me.',
            zh: '周二我可以。',
            quality: 'ok',
            feedback: '时间确认了，装备没问，第一天可能现买现抓瞎。',
          },
          {
            en: 'Can the trial be free?',
            zh: '试课能免费吗？',
            quality: 'weak',
            feedback: '12 英镑的试课还讨价，给前台的印象分全是负数。',
          },
        ],
        speechTip: 'trial lesson 连读 /ˈtraɪ-əl-ˈle-sən/；goggles 读 /ˈɡɒ-glz/。',
      },
      {
        system: {
          en: 'Just those two plus a towel — we sell caps at the desk for 3 pounds. The coach is Mara, she\'s great with nervous adults.',
          zh: '就这两样加条毛巾——泳帽前台有售，3 英镑。教练是玛拉，带紧张的成年人特别有经验。',
        },
        choices: [
          {
            en: 'Good to know. Honestly I\'m a bit nervous in deep water — is that common in this class?',
            zh: '了解了。说实话我在深水区有点紧张——这个班里这种情况常见吗？',
            quality: 'best',
            feedback: '把恐惧摆到台面上，教练能提前准备教学策略。',
          },
          {
            en: 'OK, thank you.',
            zh: '好的，谢谢。',
            quality: 'ok',
            feedback: '轻松收下信息，紧张的事没说，教练只能上课时才发现。',
          },
          {
            en: 'I am not nervous, I am strong.',
            zh: '我不紧张，我很强。',
            quality: 'weak',
            feedback: '嘴硬对教练没帮助，隐藏短板只会拖慢自己的进度。',
          },
        ],
        speechTip: 'deep water 连读 /diːp-ˈwɔː-tə/；nervous 读 /ˈnɜː-vəs/。',
      },
      {
        system: {
          en: 'Very common — half the class starts that way, and the pool\'s shallow end is 1.2 metres for exactly that reason. One more thing: what if you miss a lesson?',
          zh: '非常常见——一半学员都是这么开始的，泳池浅端 1.2 米正是为此设计。还有一点：缺课怎么办？',
        },
        choices: [
          {
            en: 'That\'s my question too — do missed lessons roll over to the next course, or are they lost?',
            zh: '正想问这个——缺的课能顺延到下期吗，还是就作废了？',
            quality: 'best',
            feedback: '接住对方的问题当场问清政策，十周课的价值有了保障。',
          },
          {
            en: 'I will try not to miss any.',
            zh: '我会尽量不缺课。',
            quality: 'ok',
            feedback: '有决心是好事，但计划赶不上变化，政策还是该问。',
          },
          {
            en: 'I never miss things.',
            zh: '我从不缺东西。',
            quality: 'weak',
            feedback: 'flag 立得太满，感冒一场你就回来找政策了。',
          },
        ],
        speechTip: 'roll over 读 /rəʊl-ˈəʊ-və/；shallow end 连读 /ˈʃæ-ləʊ-end/。',
      },
      {
        system: {
          en: 'One free catch-up per course, bookable online. Shall I reserve your Tuesday trial now?',
          zh: '每期可免费补课一次，线上预约。现在帮您预约周二的试课吗？',
        },
        choices: [
          {
            en: 'Yes, please — Tuesday at seven, trial lesson with the 12-pound deduction noted. See you then!',
            zh: '好的——周二七点试课，12 英镑抵扣政策也记上。到时见！',
            quality: 'best',
            feedback: '预约+复述关键条款，报名流程一步到位。',
          },
          {
            en: 'Yes, book it, please.',
            zh: '好的，请预约。',
            quality: 'ok',
            feedback: '预约成功，抵扣细节留意收据即可。',
          },
          {
            en: 'Maybe. I will think.',
            zh: '也许吧。我想想。',
            quality: 'weak',
            feedback: '犹豫到离开前台，试课名额很可能被别人订走。',
          },
        ],
        speechTip: 'catch-up 读 /ˈkætʃ-ʌp/；reserve 读 /rɪ-ˈzɜːv/。',
      },
    ],
    completion: {
      en: 'Level matched, trial booked, gear listed, nerves declared — Tuesday at seven, the shallow end is yours.',
      zh: '级别匹配、试课订好、装备清单齐、紧张也坦白了——周二晚七点，浅水区等你。',
    },
  },
  {
    id: 'b1-used-bookshelf',
    level: 'B1',
    category: '购物',
    minutes: 6,
    title: 'Buying a Second-Hand Bookshelf',
    titleZh: '二手书架当面交易',
    intro: {
      en: 'A solid oak bookshelf listed for 45 pounds, collection only. You\'ve arranged to view it at the seller\'s flat this evening.',
      zh: '一张标价 45 英镑的实木橡木书架，仅限自提。你约好今晚到卖家家里验货。',
    },
    roles: {
      system: { name: 'Seller', nameZh: '卖家' },
      user: { name: 'Buyer', nameZh: '买家' },
    },
    tips: [
      '验货按"结构-外观-尺寸"三步走',
      '议价要给出理由，别空口砍价',
      '付定金不如当面全款自提',
    ],
    keyPhrases: [
      { en: 'Mind if I check it over first?', zh: '我先检查一下可以吗？' },
      { en: 'There\'s a wobble in the left leg.', zh: '左腿有点晃。' },
      { en: 'Would you take 38, given the scratch?', zh: '有这道划痕，38 英镑能出手吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Hi, come in — it\'s the oak one in the corner. Still in good shape, as the photos showed.',
          zh: '你好，请进——角落那张橡木的。状态良好，和照片上一样。',
        },
        choices: [
          {
            en: 'Thanks for having me. Mind if I check it over first — joints, shelves, the back panel?',
            zh: '谢谢让我来。我先检查一下可以吗——接缝、层板、背板？',
            quality: 'best',
            feedback: '礼貌+专业验货路径，卖家立刻知道你是认真的买家。',
          },
          {
            en: 'Wow, it looks nice. Is it strong?',
            zh: '哇，看着不错。结实吗？',
            quality: 'ok',
            feedback: '问了关键问题，但自己不动手查，答案全靠卖家说。',
          },
          {
            en: 'OK, 45, here is the money.',
            zh: '行，45 英镑，钱给你。',
            quality: 'weak',
            feedback: '一分钱没验就付款，回家发现晃腿就只能自认。',
          },
        ],
        speechTip: 'oak 读 /əʊk/；joints 读 /dʒɔɪnts/；panel 读 /ˈpæ-nl/。',
      },
      {
        system: {
          en: 'Go ahead, take your time.',
          zh: '随便看，慢慢来。',
        },
        choices: [
          {
            en: 'It\'s solid, nice grain... but there\'s a wobble in the left leg, and this scratch on the side is deeper than in the photos.',
            zh: '结构挺实，纹理也不错……不过左腿有点晃，侧面这道划痕比照片上深。',
            quality: 'best',
            feedback: '先肯定优点再点出两处硬伤，事实摆在桌面上，议价的地基就有了。',
          },
          {
            en: 'It looks fine to me.',
            zh: '我看挺好的。',
            quality: 'ok',
            feedback: '没发现也没细看，45 的原价就没得谈了。',
          },
          {
            en: 'This is broken! Very bad quality!',
            zh: '这是坏的！质量太差了！',
            quality: 'weak',
            feedback: '一点晃就叫"broken"，卖家只会觉得你不懂行情。',
          },
        ],
        speechTip: 'grain 这里指木纹，读 /ɡreɪn/；wobble 读 /ˈwɒ-bl/。',
      },
      {
        system: {
          en: 'Fair points — the scratch happened moving it, and the leg just needs a shim. What did you have in mind?',
          zh: '有道理——划痕是搬家弄的，桌腿垫个垫片就行。你心里价位是多少？',
        },
        choices: [
          {
            en: 'Would you take 38, given the scratch and the shim job? I\'m collecting today with my own car, no hassle for you.',
            zh: '算上划痕和垫片的活，38 英镑能出手吗？我今天自己开车来拉，不麻烦你。',
            quality: 'best',
            feedback: '折价理由+卖家收益（即拉即走）打包出价，38 就很有机会成交。',
          },
          {
            en: 'Can you do 40?',
            zh: '40 能卖吗？',
            quality: 'ok',
            feedback: '报价合理，但没给理由，卖家砍还价时你没什么可交换的。',
          },
          {
            en: '20. Take it or leave it.',
            zh: '20。爱卖不卖。',
            quality: 'weak',
            feedback: '五五开直砍还带最后通牒，谈崩概率极高。',
          },
        ],
        speechTip: 'shim 读 /ʃɪm/；given the scratch 连读 /ˈɡɪ-vn-ðə-skrætʃ/。',
      },
      {
        system: {
          en: '38 is a bit sharp... tell you what, 42 and it\'s yours, I\'ll even help you carry it down.',
          zh: '38 稍狠了点……这样，42 拿走，我还帮你搬到楼下。',
        },
        choices: [
          {
            en: '40, and we shake on it now — I\'ll skip the help, my car boot opens wide enough.',
            zh: '40，现在成交——搬运就不麻烦你了，我后备箱够宽敞。',
            quality: 'best',
            feedback: '折中到 40 并放弃对方成本项（搬抬），两边都有台阶，成交利落。',
          },
          {
            en: 'OK, 42 is fine.',
            zh: '好，42 就 42。',
            quality: 'ok',
            feedback: '接受了对方第一轮还价，通常还能再挤出两三镑。',
          },
          {
            en: 'No. I said 38.',
            zh: '不行。我说了 38。',
            quality: 'weak',
            feedback: '首轮报价咬死不动，谈判没有弹性就只剩拉黑。',
          },
        ],
        speechTip: 'shake on it 读 /ʃeɪk-ɒn-ɪt/；boot 这里指后备箱，读 /buːt/。',
      },
      {
        system: {
          en: 'Deal — 40. Cash or transfer?',
          zh: '成交——40。现金还是转账？',
        },
        choices: [
          {
            en: 'Cash, 4 tens counted out in front of you. Could you jot a quick receipt — "oak bookshelf, 40, sold as viewed"?',
            zh: '现金，四张十镑当面点清。能草写个收据吗——"橡木书架，40 英镑，验视后出售"？',
            quality: 'best',
            feedback: '当面点钞+要收据+"sold as viewed"条款，二手交易的自我保护三件套。',
          },
          {
            en: 'Transfer is easier for me.',
            zh: '转账对我来说方便些。',
            quality: 'ok',
            feedback: '转账留有记录，也不错，只是出装运前等一下到账提示。',
          },
          {
            en: 'Money is money, whatever.',
            zh: '钱都一样，随便。',
            quality: 'weak',
            feedback: '支付方式无所谓，出门口角就说不清了。',
          },
        ],
        speechTip: 'sold as viewed 读 /səʊld-əz-vjuːd/；jot 读 /dʒɒt/。',
      },
      {
        system: {
          en: 'Here\'s a pen. It\'s heavy — mind the door frame on the way out.',
          zh: '给你笔。挺沉的——出门小心门框。',
        },
        choices: [
          {
            en: 'Will do. Thanks for the easy deal — enjoy the extra floor space!',
            zh: '会的。谢谢你爽快成交——恭喜腾出空间！',
            quality: 'best',
            feedback: '提醒收下+祝福收尾，这次交易给双方都留了好口碑。',
          },
          {
            en: 'Thanks, bye!',
            zh: '谢谢，拜拜！',
            quality: 'ok',
            feedback: '简短收尾，没毛病。',
          },
          {
            en: 'OK, where is the lift?',
            zh: '好，电梯在哪？',
            quality: 'weak',
            feedback: '交易刚成就只顾自己，一句道谢会让卖家下次还愿意卖你好东西。',
          },
        ],
        speechTip: 'door frame 连读 /dɔː-freɪm/；deal 读 /diːl/。',
      },
    ],
    completion: {
      en: 'Inspected top to bottom, wobble priced in, receipt in pocket — forty pounds of solid oak is riding home with you.',
      zh: '从上到下验完、晃腿折进价、收据揣兜里——四十英镑的橡木书架正随你回家。',
    },
  },
  {
    id: 'b1-driving-school',
    level: 'B1',
    category: '服务',
    minutes: 6,
    title: 'Enquiring at the Driving School',
    titleZh: '驾校报名咨询',
    intro: {
      en: 'You want a licence before summer. At the driving school\'s desk, the instructor walks you through lessons, tests and realistic timelines.',
      zh: '你想在夏天前拿到驾照。在驾校前台，教练带你过一遍课程、考试和现实的时间表。',
    },
    roles: {
      system: { name: 'Instructor', nameZh: '驾校教练' },
      user: { name: 'Enquirer', nameZh: '咨询者' },
    },
    tips: [
      '先说自己可练的时间段，排课才现实',
      '问清学费含不含考试费与补考费',
      '教练可否更换，报名前问明',
    ],
    keyPhrases: [
      { en: 'I can practise on weekday evenings.', zh: '我工作日晚上能来练。' },
      { en: 'Does the fee include the test day?', zh: '学费含考试当天的费用吗？' },
      { en: 'Can I switch instructors if it doesn\'t click?', zh: '如果不合适，能换教练吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Hi, welcome to Apex Driving. First licence?',
          zh: '你好，欢迎来到 Apex 驾校。第一次考驾照？',
        },
        choices: [
          {
            en: 'Yes, first licence. I can practise on weekday evenings after six — how should we plan around that?',
            zh: '对，第一次考。我工作日六点后能练——课程怎么围绕这个安排？',
            quality: 'best',
            feedback: '基础信息+可用时段一起给，排课方案当场就能落地。',
          },
          {
            en: 'Yes, I want to learn driving.',
            zh: '对，我想学开车。',
            quality: 'ok',
            feedback: '意图明确，但时间没给，排课只能先猜。',
          },
          {
            en: 'How fast can I get licence?',
            zh: '多快能拿证？',
            quality: 'weak',
            feedback: '只关心速度不关心过程，教练没法评估你的真实节奏。',
          },
        ],
        speechTip: 'licence 读 /ˈlaɪ-səns/；weekday evenings 连读 /ˈwiːk-deɪ-ˈiːv-nɪŋz/。',
      },
      {
        system: {
          en: 'Evenings work fine — most learners need around 40 hours. We do 2-hour lessons, so twenty sessions. Budget-wise, that\'s 1,100 pounds including the practical test fee.',
          zh: '晚间没问题——大多数学员需要约 40 小时。我们按两小时一节课，共二十节。费用 1100 英镑，含路考费。',
        },
        choices: [
          {
            en: 'Does the 1,100 also cover a retake if I fail, or is that separate?',
            zh: '1100 也包含补考吗，还是另算？',
            quality: 'best',
            feedback: '直接问补考口径，预算边界一次划清。',
          },
          {
            en: 'OK, 1,100 is acceptable.',
            zh: '好，1100 可以接受。',
            quality: 'ok',
            feedback: '接受了总价，补考等隐性费用还没问。',
          },
          {
            en: '40 hours? I am a fast learner, maybe 10?',
            zh: '40 小时？我学得快，10 小时行吗？',
            quality: 'weak',
            feedback: '自估时长通常偏乐观，听教练按数据说话更靠谱。',
          },
        ],
        speechTip: 'retake 读 /ˈriː-teɪk/；practical test 连读 /ˈpræk-tɪ-kl-test/。',
      },
      {
        system: {
          en: 'Good question — one retake fee is included, second one onwards is 62 each. Lessons continue until your instructor signs you off for test.',
          zh: '问得好——含一次补考费，第二次起每次 62。课程会一直延续到教练签字认定你可以考试。',
        },
        choices: [
          {
            en: 'Fair enough. And what if my instructor and I don\'t click — can I switch mid-course?',
            zh: '合理。那如果我和教练不合拍，课程中途能换吗？',
            quality: 'best',
            feedback: '换教练权提前锁定，40 小时的相处容错就有了保障。',
          },
          {
            en: 'OK, I understand.',
            zh: '好，我明白。',
            quality: 'ok',
            feedback: '条款清楚，换教练的事还没想过，遇到不合拍会被动。',
          },
          {
            en: 'I will pass first time, no retake.',
            zh: '我一次就过，不用补考。',
            quality: 'weak',
            feedback: '自信没错，但预算规划要按最坏情况留余地。',
          },
        ],
        speechTip: 'sign off 读 /saɪn-ɒf/；mid-course 连读 /mɪd-ˈkɔːs/。',
      },
      {
        system: {
          en: 'Of course, one switch is free, just tell the office. Now, the theory test — you can book it while the lessons run. Have you started practising the hazard clips?',
          zh: '当然可以，免费换一次，跟办公室说一声就行。再说理论考试——上课期间就可以预约。危险感知题开始练了吗？',
        },
        choices: [
          {
            en: 'Not yet — I didn\'t realise the theory runs in parallel. I\'ll get the app tonight and do twenty clips a day.',
            zh: '还没有——我原以为理论和实车是先后的。今晚就装 App，每天刷二十道视频题。',
            quality: 'best',
            feedback: '承认认知盲区+立刻给出可执行的计划，教练对你的执行力有数了。',
          },
          {
            en: 'No, I thought that comes later.',
            zh: '没练，我以为那是后面的事。',
            quality: 'ok',
            feedback: '常见误解，知道了就补上即可。',
          },
          {
            en: 'Theory? Why theory? I just want to drive.',
            zh: '理论？为什么要理论？我只想开车。',
            quality: 'weak',
            feedback: '理论考试是法定环节，抵触情绪改变不了流程。',
          },
        ],
        speechTip: 'hazard clips 读 /ˈhæ-zəd-klɪps/；in parallel 读 /ɪn-ˈpæ-rə-lel/。',
      },
      {
        system: {
          en: 'That daily habit is exactly what passes theory tests. Realistically, with two evenings a week, you\'re test-ready in four to five months — so early summer.',
          zh: '这种每日练习正是理论考试的通关之道。按每周两个晚上算，四到五个月可以考——也就是初夏。',
        },
        choices: [
          {
            en: 'Four to five months works — my target was summer anyway. Let\'s book two evenings a week and adjust after ten sessions.',
            zh: '四到五个月没问题——我的目标本来就是夏天。先按每周两个晚上排，十节课后再调。',
            quality: 'best',
            feedback: '接受现实时间线+内置复盘节点，计划既有弹性又有抓手。',
          },
          {
            en: 'OK, book me in, please.',
            zh: '好，帮我排课。',
            quality: 'ok',
            feedback: '直接报名，节奏调整可以之后再说。',
          },
          {
            en: 'Five months? Too slow! Other schools promise two!',
            zh: '五个月？太慢！别的驾校承诺两个月！',
            quality: 'weak',
            feedback: '承诺两个月的多是按你天天有空算的，拿它压价没有意义。',
          },
        ],
        speechTip: 'test-ready 读 /test-ˈre-di/；adjust 读 /ə-ˈdʒʌst/。',
      },
      {
        system: {
          en: 'Sensible plan. I\'ll put you with Colin on Tuesday and Thursday evenings — first lesson next Tuesday. Bring your provisional licence.',
          zh: '合理的计划。安排你和科林周二、周四晚上课——首课下周二。带好临时驾照。',
        },
        choices: [
          {
            en: 'Tuesday with Colin, provisional licence in hand — done. Thanks for the straight answers!',
            zh: '周二和科林，临时驾照带上——就这么定。感谢你交底式的解答！',
            quality: 'best',
            feedback: '复述关键信息+致谢，报名收尾干净利落。',
          },
          {
            en: 'Great, see you Tuesday!',
            zh: '好，周二见！',
            quality: 'ok',
            feedback: '愉快收尾，证件清单再自查一遍即可。',
          },
          {
            en: 'Colin? Is he good?',
            zh: '科林？他教得好吗？',
            quality: 'weak',
            feedback: '刚说过可以换教练，人选的疑虑可以在首课后验证。',
          },
        ],
        speechTip: 'provisional licence 读 /prə-ˈvɪ-ʒə-nl-ˈlaɪ-səns/。',
      },
    ],
    completion: {
      en: 'Budget mapped, retake covered, instructor switch secured, theory plan daily — summer licence, here you come.',
      zh: '预算框定、补考覆盖、换教练权锁定、理论每日打卡——夏天拿证，势在必得。',
    },
  },
];

