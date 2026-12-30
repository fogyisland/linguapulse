/**
 * Scene-based English learning content — CEFR A2 (survival basics).
 * Five starter scenes for the dialogue trainer: the system plays the other
 * role, the learner picks a reply each turn (best/ok/weak) and then reads
 * the model line aloud. All copy is hand-curated; `choices[0]` is always the
 * model answer used for shadowing practice.
 */

export const A2_SCENES = [
  {
    id: 'a2-coffee-shop',
    level: 'A2',
    category: '餐饮',
    title: 'At the Coffee Shop',
    titleZh: '咖啡店点单',
    minutes: 6,
    intro: {
      en: 'You are on a trip abroad. In the morning you walk into a busy coffee shop, and the barista smiles at you.',
      zh: '你正在国外旅行。早晨走进一家热闹的咖啡店，店员笑着向你打招呼。',
    },
    roles: {
      system: { name: 'Barista', nameZh: '店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '英文咖啡店常先问 "For here or to go?"（堂食还是带走），回答时说 For here, please 或 To go, please。',
      '用 "Could I get…, please?" 开头比 "I want…" 自然礼貌得多。',
    ],
    keyPhrases: [
      { en: 'Could I get a medium latte, please?', zh: '请给我一杯中杯拿铁好吗？' },
      { en: 'For here or to go?', zh: '在这儿喝还是带走？' },
      { en: 'Anything else?', zh: '还要别的吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning! Welcome to Sunny Beans. What can I get started for you today?',
          zh: '早上好！欢迎光临 Sunny Beans，今天想喝点什么？',
        },
        choices: [
          { en: 'Could I get a medium latte with oat milk, please?', zh: '麻烦给我一杯中杯燕麦奶拿铁。', quality: 'best', feedback: '非常地道：Could I get… 是点单最自然的句式，句尾 please 礼貌满分。' },
          { en: 'A latte, please. Medium.', zh: '一杯拿铁，中杯。', quality: 'ok', feedback: '简洁能懂；更顺口的是 Could I get a medium latte, please?' },
          { en: 'I want you give me one coffee.', zh: '我想要你给我一杯咖啡（直译）。', quality: 'weak', feedback: '直译显得生硬。试试：Could I get a coffee, please?' },
        ],
        speechTip: 'Could I 连读成 /kə-daɪ/；latte 重音在第一个音节 LAH-teh。',
      },
      {
        system: {
          en: 'Sure thing. And would you like that for here or to go?',
          zh: '好的。请问是堂食还是带走？',
        },
        choices: [
          { en: 'To go, please. I am in a bit of a hurry.', zh: '带走，我赶时间。', quality: 'best', feedback: '自然完整：To go, please + 说明原因，母语者常这样补一句。' },
          { en: 'To go.', zh: '带走。', quality: 'ok', feedback: '完全没问题；加个 please 更礼貌：To go, please.' },
          { en: 'No here, take away me.', zh: '不在这喝，带我走（错误搭配）。', quality: 'weak', feedback: '英语说 To go 或 take away，不是 take away me。记住：To go, please.' },
        ],
        speechTip: 'To go 读 /tə-ɡoʊ/；please 轻轻带过即可。',
      },
      {
        system: {
          en: 'No problem. Anything else with that? Our banana bread is fresh today.',
          zh: '没问题。还要别的吗？我们的香蕉面包今天是新鲜出炉的。',
        },
        choices: [
          { en: 'That sounds great. I will take one slice.', zh: '听起来不错，来一块。', quality: 'best', feedback: '地道：That sounds great 是接受推荐的自然回应。' },
          { en: 'OK, one banana bread.', zh: '好，一个香蕉面包。', quality: 'ok', feedback: '可以理解；更自然：I will take a slice of the banana bread.' },
          { en: 'Give me bread now.', zh: '现在给我面包。', quality: 'weak', feedback: '命令式太生硬。礼貌版：Could I also get the banana bread?' },
        ],
        speechTip: 'will 取缩读 /wɪl/ 也可读满；slice 的 /s/ 清晰起头。',
      },
      {
        system: {
          en: 'Perfect choice. That comes to seven fifty altogether. How would you like to pay?',
          zh: '好选择。一共 7 美元 50 美分。您怎么付款？',
        },
        choices: [
          { en: 'Can I pay by card, please?', zh: '可以刷卡吗？', quality: 'best', feedback: '标准问法：Can I pay by card? 注意介词是 by。' },
          { en: 'Card, please.', zh: '刷卡。', quality: 'ok', feedback: '简短够用；完整版 Can I pay by card, please? 更显自然。' },
          { en: 'I give you money paper.', zh: '我给你纸币（错误说法）。', quality: 'weak', feedback: '纸币英文是 cash / bill。说：I will pay cash, please.' },
        ],
        speechTip: 'pay by card 中 by 弱读 /bə/；card 的 r 要卷舌。',
      },
      {
        system: {
          en: 'Of course. Please tap here… great! Your order will be ready at the end of the bar.',
          zh: '当然可以。请在这里刷卡……好了！您的餐点会在吧台尽头叫号。',
        },
        choices: [
          { en: 'Thank you so much. Have a nice day!', zh: '非常感谢，祝你有美好的一天！', quality: 'best', feedback: '完美收尾：Thank you so much + Have a nice day 是最常用的告别组合。' },
          { en: 'Thanks a lot.', zh: '多谢。', quality: 'ok', feedback: '自然简短；再加一句 Have a nice day 更完整。' },
          { en: 'OK bye good day you.', zh: '好，再见，好日子你（直译）。', quality: 'weak', feedback: '告别直接说 Thanks! Have a nice day! 就好。' },
        ],
        speechTip: 'Have a nice day 三词连读 /hæ-və-nai-sei-dei/，整句要连贯。',
      },
      {
        system: {
          en: 'Latte with oat milk and banana bread for the rush-hour traveler! Here you go — enjoy!',
          zh: '赶路的客人，您的燕麦拿铁和香蕉面包好了！请拿好——慢用！',
        },
        choices: [
          { en: 'Thank you! This smells amazing.', zh: '谢谢！闻起来太香了。', quality: 'best', feedback: '加分回应：This smells amazing 让对话更有人情味。' },
          { en: 'Thanks. Bye!', zh: '谢谢，再见。', quality: 'ok', feedback: '简洁自然；想练口语可多加一句夸赞。' },
          { en: 'You give me? OK.', zh: '你给我？好吧。', quality: 'weak', feedback: '这里直接说 Thank you! 就好，不需要反问。' },
        ],
        speechTip: 'smells amazing 中 s 连接 /z-ə/；重音落在 a-MA-zing。',
      },
    ],
    completion: {
      en: 'Coffee in hand — you just survived your first coffee run in English!',
      zh: '咖啡到手——你刚用英语完成了第一次点单！',
    },
  },
  {
    id: 'a2-asking-directions',
    level: 'A2',
    category: '出行',
    title: 'Asking for Directions',
    titleZh: '问路指路',
    minutes: 6,
    intro: {
      en: 'You are looking for the train station but your phone battery just died. A friendly local is walking by.',
      zh: '你找不到火车站，手机又刚好没电。一位热心的路人正走过来。',
    },
    roles: {
      system: { name: 'Local', nameZh: '本地路人' },
      user: { name: 'Traveler', nameZh: '旅客' },
    },
    tips: [
      '问路万能开头：Excuse me, could you tell me how to get to…？比 Where is…? 礼貌。',
      '听方向时抓关键词：left / right / straight / next to / across from。',
    ],
    keyPhrases: [
      { en: 'Excuse me, how do I get to the train station?', zh: '打扰一下，请问火车站怎么走？' },
      { en: 'Is it far from here?', zh: '离这里远吗？' },
      { en: 'Go straight and turn left at the lights.', zh: '直走到红绿灯左转。' },
    ],
    turns: [
      {
        system: {
          en: 'You look a little lost. Do you need any help?',
          zh: '你看起来好像迷路了，需要帮忙吗？',
        },
        choices: [
          { en: 'Yes, please. Could you tell me how to get to the train station?', zh: '好的，请问火车站怎么走？', quality: 'best', feedback: '标准问路句：Could you tell me how to get to…？满分。' },
          { en: 'Where is train station?', zh: '火车站在哪？', quality: 'ok', feedback: '能懂但生硬；加上 Excuse me 和 how do I get to 更自然。' },
          { en: 'You say me station way.', zh: '你说我车站的路（直译）。', quality: 'weak', feedback: '中式直译。记住句型：how do I get to + 地点。' },
        ],
        speechTip: 'Excuse me 读 /ɪk-skyuz-mi/；get to 连读 /ge-tə/。',
      },
      {
        system: {
          en: 'Of course. Go straight down this street for about two blocks, then turn left at the traffic lights.',
          zh: '当然。沿这条街直走大约两个街区，到红绿灯左转。',
        },
        choices: [
          { en: 'Two blocks and then left. Got it. Is it far from here?', zh: '两个街区再左转，明白了。离这儿远吗？', quality: 'best', feedback: '复述确认 + 追问距离，问路的高分策略。' },
          { en: 'Left at lights, OK. Far?', zh: '红绿灯左转，好。远吗？', quality: 'ok', feedback: '关键词抓对了；完整问法：Is it far from here?' },
          { en: 'Left? Where? I no understand.', zh: '左转？哪里？我不懂。', quality: 'weak', feedback: '没抓住关键词。可以请对方慢说：Could you speak more slowly, please?' },
        ],
        speechTip: 'blocks 的 /ks/ 收尾；far 的长元音 /ɑː/ 要拉满。',
      },
      {
        system: {
          en: 'Not at all — about ten minutes on foot. The station is the big glass building on your right, next to a bakery.',
          zh: '不远，步行大概十分钟。车站是你右手边那栋玻璃大楼，旁边有一家面包店。',
        },
        choices: [
          { en: 'Ten minutes walking, on the right, next to a bakery. Thank you!', zh: '步行十分钟，右手边，面包店旁边。谢谢！', quality: 'best', feedback: '把三个关键信息复述一遍——确认理解的最佳方式。' },
          { en: 'OK, right side. Thanks.', zh: '好，右边。谢谢。', quality: 'ok', feedback: '抓到了重点；把 next to the bakery 也复述会更稳。' },
          { en: 'Ten minute I fly there.', zh: '十分钟我飞过去（错误搭配）。', quality: 'weak', feedback: '步行用 on foot / walking，不用 fly。试试：Ten minutes on foot, right?' },
        ],
        speechTip: 'on foot 读 /ɔn-fut/；bakery 重音在 BAY。',
      },
      {
        system: {
          en: 'Exactly! One more thing — the left lane over there is for trams, so watch your step.',
          zh: '没错！再提醒一句——那边左边的车道是有轨电车用的，注意脚下。',
        },
        choices: [
          { en: 'Good to know. I really appreciate your help.', zh: '学到了，非常感谢你的帮助。', quality: 'best', feedback: 'Good to know + I really appreciate… 是礼貌致谢的高级组合。' },
          { en: 'OK, thank you very much.', zh: '好，非常感谢。', quality: 'ok', feedback: '标准致谢；加 Good to know 更显自然。' },
          { en: 'You are good man thank you giving me road.', zh: '你是好人谢谢给我路（直译）。', quality: 'weak', feedback: '致谢简化为 Thank you for your help 即可。' },
        ],
        speechTip: 'appreciate 四音节 /ə-PRE-shi-eit/，重音在 PRE。',
      },
      {
        system: {
          en: 'My pleasure. Have a safe trip, and the bakery there does great croissants if you get hungry!',
          zh: '不客气。一路顺风！饿了的话那家面包店的可颂很棒！',
        },
        choices: [
          { en: 'That is a great tip. Thanks again — bye!', zh: '好建议！再次感谢，再见！', quality: 'best', feedback: 'Thanks again 收尾，告别得体又完整。' },
          { en: 'Thank you. Bye bye.', zh: '谢谢，再见。', quality: 'ok', feedback: '自然口语；加一句 That is a great tip 更出彩。' },
          { en: 'I go eat croissant now you bye.', zh: '我现在去吃可颂你再见（混乱）。', quality: 'weak', feedback: '告别句保持简单：Thanks again! Bye!' },
        ],
        speechTip: 'croissant 读 /krwa-SANT/，法语借词 t 轻轻收。',
      },
      {
        system: {
          en: 'You walk straight, turn left at the lights, and there it is — the big glass station, just like the local said.',
          zh: '你直走、红绿灯左转，玻璃大楼车站赫然出现在眼前，正如路人所说。',
        },
        choices: [
          { en: 'I made it! Asking for directions in English really works.', zh: '我到了！用英语问路真的管用。', quality: 'best', feedback: 'I made it! 是"成功达成"的地道感叹，完美收场。' },
          { en: 'Great, I found the station.', zh: '太好了，我找到车站了。', quality: 'ok', feedback: '清晰达意；I made it! 更有成就感。' },
          { en: 'Station is here I am happy finish.', zh: '车站到了我很高兴结束（直译）。', quality: 'weak', feedback: '表达感受用 I made it! 或 I found it!' },
        ],
        speechTip: 'made it 连读 /mei-dit/，t 轻轻一带而过。',
      },
    ],
    completion: {
      en: 'You reached the station with nothing but English — phone battery not required!',
      zh: '只靠英语就到了车站——手机没电也不怕！',
    },
  },
  {
    id: 'a2-supermarket-checkout',
    level: 'A2',
    category: '购物',
    title: 'At the Supermarket Checkout',
    titleZh: '超市结账',
    minutes: 6,
    intro: {
      en: 'You have a basket of groceries at a supermarket abroad. The cashier starts scanning your items.',
      zh: '你在国外超市推着一篮食材，收银员开始扫码结账。',
    },
    roles: {
      system: { name: 'Cashier', nameZh: '收银员' },
      user: { name: 'Shopper', nameZh: '顾客' },
    },
    tips: [
      '被问 Do you need a bag? 时，回答 Yes, one please 或 No, thanks, I have one。',
      '收据小票英文是 receipt，重音在第一个音节。',
    ],
    keyPhrases: [
      { en: 'Do you have a loyalty card?', zh: '您有会员卡吗？' },
      { en: 'Paper or plastic bag?', zh: '纸袋还是塑料袋？' },
      { en: 'Could I have a receipt, please?', zh: '请给我一张小票好吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Hi there! Did you find everything okay today?',
          zh: '你好！今天东西都找齐了吗？',
        },
        choices: [
          { en: 'Yes, all good, thank you.', zh: '都找到了，谢谢。', quality: 'best', feedback: 'Yes, all good 是对这句寒暄的自然回应。' },
          { en: 'Yes, okay.', zh: '嗯，还好。', quality: 'ok', feedback: '简短可以；加 thank you 更友善。' },
          { en: 'I find all things myself.', zh: '我自己找到所有东西（生硬）。', quality: 'weak', feedback: '回答寒暄只需 Yes, all good, thanks.' },
        ],
        speechTip: 'all good 连读 /ɔl-ɡud/，d 轻接 thank。',
      },
      {
        system: {
          en: 'Great! Do you have a loyalty card with us?',
          zh: '好的！您有我们的会员卡吗？',
        },
        choices: [
          { en: 'No, I do not. Could I sign up for one?', zh: '没有，可以办一张吗？', quality: 'best', feedback: 'No, I do not + Could I sign up? 回答完整且有行动。' },
          { en: 'No, sorry.', zh: '没有，抱歉。', quality: 'ok', feedback: '够用；想办卡就说 Could I sign up for one?' },
          { en: 'Card? I have no card you mean.', zh: '卡？我是说没有卡（混乱）。', quality: 'weak', feedback: '直接回答：No, I do not have one.' },
        ],
        speechTip: 'sign up 连读 /sai-nʌp/，p 轻收。',
      },
      {
        system: {
          en: 'No worries, it is optional. Would you like a paper or plastic bag today?',
          zh: '没关系，办卡是自愿的。今天需要纸袋还是塑料袋？',
        },
        choices: [
          { en: 'A paper bag, please. Plastic is bad for the environment.', zh: '纸袋，塑料袋不环保。', quality: 'best', feedback: '有立场的回答 + 补充原因，非常自然。' },
          { en: 'Paper, please.', zh: '纸袋，谢谢。', quality: 'ok', feedback: '简洁标准。' },
          { en: 'Bag me one any any.', zh: '给我一个袋子随便哪个（生硬）。', quality: 'weak', feedback: '二选一直接说：A paper bag, please.' },
        ],
        speechTip: 'plastic 重音在 PLAS；environment 读 /ɪn-VAI-rən-mənt/，中间的 r 轻带。',
      },
      {
        system: {
          en: 'One paper bag coming up. That will be twelve pounds forty, please.',
          zh: '一个纸袋。一共 12 英镑 40 便士。',
        },
        choices: [
          { en: 'Here is my card. Could I have a receipt, please?', zh: '刷卡，请给我一张小票。', quality: 'best', feedback: '付款 + 要收据一气呵成，最实用组合。' },
          { en: 'Card. Receipt too, please.', zh: '刷卡。也要小票。', quality: 'ok', feedback: '达意；连成一句更顺：Could I have a receipt, please?' },
          { en: 'I pay now you give paper small.', zh: '我现在付你给纸小（直译）。', quality: 'weak', feedback: '小票是 receipt，不是 paper small。' },
        ],
        speechTip: 'receipt 的 p 不发音，读 /rɪ-SIIT/。',
      },
      {
        system: {
          en: 'All done! Your receipt is in the bag. Have a lovely day, and thank you for shopping with us.',
          zh: '好了！小票放袋子里了。祝您今天愉快，感谢光临。',
        },
        choices: [
          { en: 'Thank you, you too. Bye!', zh: '谢谢，你也是，再见！', quality: 'best', feedback: '对祝 you too 回应祝福——礼貌闭环。' },
          { en: 'Thanks, bye.', zh: '谢谢，再见。', quality: 'ok', feedback: '自然；加 you too 回应祝福更完整。' },
          { en: 'Same to you good day shopping.', zh: '同样祝你购物好日（混乱）。', quality: 'weak', feedback: '简单回应：Thank you, you too!' },
        ],
        speechTip: 'you too 连读 /ju-tuː/，轻快带过。',
      },
      {
        system: {
          en: 'You grab your paper bag and head out into the sunshine — checkout survived, receipt in hand.',
          zh: '你拎起纸袋走出超市——结账搞定，小票在手。',
        },
        choices: [
          { en: 'That was smooth. English checkout: done!', zh: '很顺利。英语结账，完成！', quality: 'best', feedback: 'That was smooth 表达顺利，收尾自信。' },
          { en: 'Nice, all finished.', zh: '不错，都搞定了。', quality: 'ok', feedback: '达意；That was smooth 更地道。' },
          { en: 'I am exit now happy.', zh: '我现在出去很高兴（直译）。', quality: 'weak', feedback: '表达顺利用 That was smooth / Easy!' },
        ],
        speechTip: 'smooth 的 /sm/ 开头别加元音，直接/sm/。',
      },
    ],
    completion: {
      en: 'Groceries, paper bag, receipt — a full English checkout under your belt.',
      zh: '食材、纸袋、小票——一次完整的英语结账体验收入囊中。',
    },
  },
  {
    id: 'a2-hotel-check-in',
    level: 'A2',
    category: '旅行',
    title: 'Hotel Check-in',
    titleZh: '酒店入住',
    minutes: 7,
    intro: {
      en: 'After a long flight you arrive at your hotel. The receptionist looks up from the computer as you approach.',
      zh: '长途飞行后你抵达酒店，走向前台，接待员从电脑前抬起头。',
    },
    roles: {
      system: { name: 'Receptionist', nameZh: '前台接待' },
      user: { name: 'Guest', nameZh: '住客' },
    },
    tips: [
      '办理入住万能句：I have a reservation under + 姓名。',
      'Breakfast is included 意思是"含早餐"；听到 included 就是不另收费。',
    ],
    keyPhrases: [
      { en: 'I have a reservation under Wang.', zh: '我用“王”的名字订了房。' },
      { en: 'What time is breakfast?', zh: '早餐是几点？' },
      { en: 'Is breakfast included?', zh: '含早餐吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good evening! Welcome to the Grand Park Hotel. How may I help you?',
          zh: '晚上好！欢迎光临 Grand Park 酒店，有什么可以帮您？',
        },
        choices: [
          { en: 'Good evening. I have a reservation under Wang.', zh: '晚上好，我用“王”订了房。', quality: 'best', feedback: 'I have a reservation under + 姓——入住必背句。' },
          { en: 'I book a room. Name Wang.', zh: '我订了房，名字王。', quality: 'ok', feedback: '能懂；标准说法：I have a reservation under Wang.' },
          { en: 'You have my room? Wang.', zh: '你有我的房吗？王。', quality: 'weak', feedback: '问前台要房间说：I have a reservation under Wang.' },
        ],
        speechTip: 'reservation 重音在 re-ser-VA-tion；under Wang 连读 /ʌn-dər-wɑːŋ/。',
      },
      {
        system: {
          en: 'Let me check… yes, a double room for three nights. Could I see your passport, please?',
          zh: '我查一下……对，双人间住三晚。请出示您的护照。',
        },
        choices: [
          { en: 'Sure, here you are.', zh: '好的，给您。', quality: 'best', feedback: 'Here you are 是递东西的标准用语。' },
          { en: 'Yes, my passport.', zh: '好的，我的护照。', quality: 'ok', feedback: '达意；递出去时说 Here you are 更地道。' },
          { en: 'Why you need passport from me?', zh: '你为什么要我护照？（语气不对）', quality: 'weak', feedback: '酒店查验证件是常规流程，配合说 Sure, here you are.' },
        ],
        speechTip: 'Here you are 三词连读 /hir-ju-ɑr/。',
      },
      {
        system: {
          en: 'Thank you… perfect. You are in room 508, fourth floor, with a garden view. Breakfast is included, served from seven to ten.',
          zh: '谢谢……好了。您的房间是 508，四层，带花园景观。含早餐，供应时间 7 点到 10 点。',
        },
        choices: [
          { en: 'Great. What time does breakfast end exactly?', zh: '太好了，早餐确切到几点结束？', quality: 'best', feedback: '追问细节 end exactly，避免错过早餐，聪明。' },
          { en: 'Nice. Breakfast at seven, OK.', zh: '不错，早餐七点，好的。', quality: 'ok', feedback: '抓到信息了；追问结束时间更稳妥。' },
          { en: 'Room five zero eight I remember seven food.', zh: '房 508 我记得七食物（混乱）。', quality: 'weak', feedback: '不确定时确认：Breakfast is from seven to ten, right?' },
        ],
        speechTip: 'exactly 重音在 ex-AC-tly；fifty /fif-ti/ 与 fifteen /fif-tiːn/ 注意长短音。',
      },
      {
        system: {
          en: 'That is right, ten o clock. Would you like help with your luggage?',
          zh: '对，到十点。需要帮您搬行李吗？',
        },
        choices: [
          { en: 'No, thanks. I only have one small suitcase.', zh: '不用了，我只有一个小箱子。', quality: 'best', feedback: '婉拒 + 说明原因，礼貌又清楚。' },
          { en: 'No, thank you. It is light.', zh: '不用了，很轻。', quality: 'ok', feedback: '自然；加 I only have one suitcase 更完整。' },
          { en: 'I carry myself my bag heavy no.', zh: '我自己搬包重不（混乱）。', quality: 'weak', feedback: '婉拒说：No, thanks. I can manage.' },
        ],
        speechTip: 'I can manage 表示"我自己来"，manage 读 /MA-nij/。',
      },
      {
        system: {
          en: 'Very well. Here is your key card — tap it on the black panel by the door. Enjoy your stay with us!',
          zh: '好的。这是您的房卡——在门边黑色面板上刷一下即可。祝您入住愉快！',
        },
        choices: [
          { en: 'Thank you very much. Oh, and what is the Wi-Fi password?', zh: '非常感谢。对了，Wi-Fi 密码是多少？', quality: 'best', feedback: '致谢 + 追问 Wi-Fi，住店高频问题满分。' },
          { en: 'Thanks. Wi-Fi password, please?', zh: '谢谢。Wi-Fi 密码？', quality: 'ok', feedback: '实用；完整句：Could you tell me the Wi-Fi password?' },
          { en: 'Give me internet code now.', zh: '现在给我网络密码。', quality: 'weak', feedback: '礼貌版：Could you tell me the Wi-Fi password, please?' },
        ],
        speechTip: 'Wi-Fi 读 /WAI-fai/；password 重音在 PASS。',
      },
      {
        system: {
          en: 'It is your room number and surname, all lowercase. If you need anything, dial zero for the front desk.',
          zh: '密码是房间号加您的姓，全小写。有任何需要拨 0 找前台。',
        },
        choices: [
          { en: 'Perfect, that is very clear. Thanks again!', zh: '太清楚了，再次感谢！', quality: 'best', feedback: 'That is very clear 确认理解，收尾漂亮。' },
          { en: 'OK, thank you. Good night.', zh: '好的，谢谢，晚安。', quality: 'ok', feedback: '晚间入住加 Good night 很得体。' },
          { en: 'Zero call you I understand small letters.', zh: '拨零打你我懂小字母（混乱）。', quality: 'weak', feedback: '确认理解说：Got it, thank you!' },
        ],
        speechTip: 'Got it 连读 /ga-dit/，表示"明白了"。',
      },
      {
        system: {
          en: 'You tap the key card, the green light blinks, and the door swings open to a cozy garden-view room. Check-in complete!',
          zh: '你刷了房卡，绿灯一闪，门开了——温馨的花园景观房。入住完成！',
        },
        choices: [
          { en: 'Home sweet home for the next three nights!', zh: '未来三晚的甜蜜小家！', quality: 'best', feedback: 'Home sweet home 是入住时的俏皮地道表达。' },
          { en: 'The room looks great.', zh: '房间看起来真不错。', quality: 'ok', feedback: '自然；Home sweet home 更有味道。' },
          { en: 'I enter my room now finish.', zh: '我进房间现在结束（直译）。', quality: 'weak', feedback: '感叹房间用：The room looks great!' },
        ],
        speechTip: 'sweet home 连读 /swi-tum/，语调上扬表达喜悦。',
      },
    ],
    completion: {
      en: 'Room 508, breakfast till ten, Wi-Fi sorted — check-in mastered!',
      zh: '508 房、早餐到十点、Wi-Fi 搞定——入住流程全部拿下！',
    },
  },
  {
    id: 'a2-ordering-takeout',
    level: 'A2',
    category: '餐饮',
    title: 'Ordering Takeout by Phone',
    titleZh: '电话订外卖',
    minutes: 6,
    intro: {
      en: 'It is raining, and you do not feel like going out. You decide to call a pizza place for delivery.',
      zh: '外面下雨，你不想出门，决定打电话叫披萨外卖。',
    },
    roles: {
      system: { name: 'Pizza Clerk', nameZh: '披萨店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '电话开场：Hi, I would like to order a pizza for delivery, please.',
      '听不清时大胆说：Sorry, could you say that again? 对方不会介意。',
    ],
    keyPhrases: [
      { en: 'I would like to order a pizza for delivery.', zh: '我想订一份披萨外卖。' },
      { en: 'How long will that take?', zh: '大概要多久？' },
      { en: 'Sorry, could you say that again?', zh: '抱歉，您能再说一遍吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Pizza Palace, good evening! What can I get for you?',
          zh: '披萨宫殿，晚上好！您想来点什么？',
        },
        choices: [
          { en: 'Hi, I would like to order a pizza for delivery, please.', zh: '你好，我想订一份披萨外卖。', quality: 'best', feedback: '电话订餐标准开场：I would like to order… for delivery.' },
          { en: 'Hello, one pizza to my house.', zh: '你好，一份披萨到我家。', quality: 'ok', feedback: '达意；for delivery 是"外卖"的固定说法。' },
          { en: 'You send pizza me home now.', zh: '你送披萨我现在家（直译）。', quality: 'weak', feedback: '说：I would like to order a pizza for delivery.' },
        ],
        speechTip: 'I would like 读 /aɪ-wud-laik/，would 轻读。',
      },
      {
        system: {
          en: 'Sure! We have a large pepperoni on special tonight. Would you like to try that?',
          zh: '好的！今晚大号意大利辣香肠披萨特价，要试试吗？',
        },
        choices: [
          { en: 'That sounds good. One large pepperoni, please.', zh: '听起来不错，来一份大号辣香肠。', quality: 'best', feedback: '接受推荐 + 复述订单，电话点单模板句。' },
          { en: 'OK, pepperoni large.', zh: '好，大号辣香肠。', quality: 'ok', feedback: '关键词都对；语序 One large pepperoni 更自然。' },
          { en: 'Special is what? I take it.', zh: '特价是什么？我拿了（生硬）。', quality: 'weak', feedback: '接受推荐说：That sounds good. One, please.' },
        ],
        speechTip: 'pepperoni 四音节 /pe-pə-RO-ni/，重音在 RO。',
      },
      {
        system: {
          en: 'Great choice. Can I get your address, please?',
          zh: '好选择。请问您的地址是？',
        },
        choices: [
          { en: 'It is Flat 3, 12 Garden Road. Do you need my phone number too?', zh: '花园路 12 号 3 单元。还需要我的电话吗？', quality: 'best', feedback: '报地址 + 主动补电话——外卖老手。' },
          { en: 'Garden Road, number twelve, flat three.', zh: '花园路 12 号 3 单元。', quality: 'ok', feedback: '地址清楚；主动问 Do you need my phone number? 更稳。' },
          { en: 'My home is where I live, you come.', zh: '我家是我住的地方你来（无效信息）。', quality: 'weak', feedback: '地址要说具体：路名 + 门牌 + 门牌号。' },
        ],
        speechTip: 'Flat 读 /flæt/；数字 12 读 twelve /twelv/。',
      },
      {
        system: {
          en: 'Yes, please, so the driver can call you. That is 9.99 plus 1.50 delivery, so 11.49 in total. Cash or card on delivery?',
          zh: '要的，司机好联系您。一共 9.99 加 1.50 配送费，合计 11.49。送到时付现金还是刷卡？',
        },
        choices: [
          { en: 'Sorry, could you say the total again? It was a bit fast.', zh: '抱歉，总额能再说一遍吗？有点快。', quality: 'best', feedback: '听不清就请对方重复——电话沟通最重要的技能！' },
          { en: 'Card. Total is eleven forty-nine?', zh: '刷卡。总额是 11.49 对吧？', quality: 'ok', feedback: '复述确认金额，好习惯。' },
          { en: 'I no catch you money talk.', zh: '我没抓住你的钱话（生硬）。', quality: 'weak', feedback: '请对方重复：Sorry, could you say that again?' },
        ],
        speechTip: 'total 读 /TO-təl/；again 的重音在 GAIN。',
      },
      {
        system: {
          en: 'No problem — 11.49 in total. The driver should reach you in about thirty minutes.',
          zh: '没问题，一共 11.49。司机大概 30 分钟到。',
        },
        choices: [
          { en: 'Thirty minutes is fine. Thank you very much!', zh: '30 分钟可以，非常感谢！', quality: 'best', feedback: '确认时间 + 致谢，电话收尾干净利落。' },
          { en: 'OK good. Thanks.', zh: '好，谢谢。', quality: 'ok', feedback: '简短自然；加 Thirty minutes is fine 更完整。' },
          { en: 'Thirty minute you come I wait door.', zh: '三十分钟你来我等门（直译）。', quality: 'weak', feedback: '回应时间用：Thirty minutes is fine.' },
        ],
        speechTip: 'thirty 咬舌 /θ/ 开头，别读成 sirty。',
      },
      {
        system: {
          en: 'Doorbell rings right on time — pepperoni pizza in hand, still steaming. Enjoy your dinner!',
          zh: '门铃准时响起——热气腾腾的辣香肠披萨到手。晚餐愉快！',
        },
        choices: [
          { en: 'Thank you! Enjoy… I mean, have a good night!', zh: '谢谢！祝……我是说，晚安！', quality: 'best', feedback: '幽默自然，真实口语里自我纠正也很常见。' },
          { en: 'Thanks a lot. Bye!', zh: '多谢，再见！', quality: 'ok', feedback: '标准收尾。' },
          { en: 'Pizza hot I go eat bye you.', zh: '披萨热我去吃再见你（混乱）。', quality: 'weak', feedback: '收尾简单说：Thanks a lot. Bye!' },
        ],
        speechTip: 'Have a good night 连读 /hə-və-gu-dnait/。',
      },
    ],
    completion: {
      en: 'Pizza ordered, total confirmed, thirty minutes on the clock — phone English level up!',
      zh: '披萨订好、金额确认、30 分钟到货——电话英语升级！',
    },
  },
];
