/**
 * Scene-based English learning content — CEFR A2 (survival basics).
 * Twenty hand-curated scenes for the dialogue trainer: the system plays the other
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
  {
    id: 'a2-post-office',
    level: 'A2',
    category: '生活',
    title: 'Mailing a Parcel at the Post Office',
    titleZh: '邮局寄包裹',
    minutes: 6,
    intro: {
      en: 'You need to mail a small parcel to your family back home. You walk into the neighborhood post office.',
      zh: '你要给家里的亲人寄一个小包裹，走进了社区邮局。',
    },
    roles: {
      system: { name: 'Clerk', nameZh: '柜员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '寄快递先说目的地："I\'d like to send this to China."（我想把这个寄到中国。）',
      '被问到内容时如实回答："It\'s clothes and some books."（是衣服和一些书。）',
      '听关键词选服务：airmail（空运）更快更贵，surface mail（水陆运）更慢更便宜。',
    ],
    keyPhrases: [
      { en: 'I\'d like to send this parcel to China.', zh: '我想把这个包裹寄到中国。' },
      { en: 'How long does it take to arrive?', zh: '多久能到？' },
      { en: 'Does that include tracking?', zh: '这个价格包含物流跟踪吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning! How can I help you today?',
          zh: '早上好！今天有什么可以帮您？',
        },
        choices: [
          {
            en: 'Morning! I\'d like to send this parcel to China, please.',
            zh: '早上好！我想把这个包裹寄到中国。',
            quality: 'best',
            feedback: '开门见山说清目的和去向，柜员能立刻进入流程，这是最专业的开场。',
          },
          {
            en: 'Hi. This box... China. How?',
            zh: '你好。这个箱子……中国。怎么寄？',
            quality: 'ok',
            feedback: '意思能猜到，但电报式表达让柜员要多问几轮；补上 "I\'d like to send" 更清楚。',
          },
          {
            en: 'China. Fast. Money?',
            zh: '中国。快。多少钱？',
            quality: 'weak',
            feedback: '只有单词没有句子，柜员无法确认你的需求；完整句子是柜台沟通的底线。',
          },
        ],
        speechTip: 'parcel 读 /ˈpɑːr-səl/，重音在第一音节；send this 连读为 /sen-ðis/。',
      },
      {
        system: {
          en: 'Sure. Let me weigh it... one point two kilos. What\'s inside the parcel, please?',
          zh: '好的。我称一下……1.2 公斤。请问包裹里是什么？',
        },
        choices: [
          {
            en: 'Just clothes and a few books — nothing breakable.',
            zh: '只有衣服和几本书——没有易碎品。',
            quality: 'best',
            feedback: '如实申报并补充"无易碎品"这个海关关心的信息，一次回答到位。',
          },
          {
            en: 'Clothes and books.',
            zh: '衣服和书。',
            quality: 'ok',
            feedback: '内容正确但太短；加上 "nothing breakable" 能让柜员直接完成登记。',
          },
          {
            en: 'Why do you ask? It\'s private.',
            zh: '为什么问？这是隐私。',
            quality: 'weak',
            feedback: '海关规定必须申报内容物，拒绝回答会被拒绝收寄，态度对抗只会更慢。',
          },
        ],
        speechTip: 'breakable 读 /ˈbreɪ-kə-bəl/，重音在前；nothing 后的 /θ/ 轻咬舌尖。',
      },
      {
        system: {
          en: 'Thank you. Would you like airmail or surface mail?',
          zh: '谢谢。您要空运还是水陆运？',
        },
        choices: [
          {
            en: 'How long does airmail take, and how much more is it?',
            zh: '空运要多久？贵多少？',
            quality: 'best',
            feedback: '先问时间和差价再做决定，信息完整、决策聪明，柜员也最爱这种问法。',
          },
          {
            en: 'Airmail, I think.',
            zh: '空运吧，我想。',
            quality: 'ok',
            feedback: '可以，但没弄清价格就答应，容易被账单吓一跳。',
          },
          {
            en: 'The cheap one.',
            zh: '便宜的那个。',
            quality: 'weak',
            feedback: '"便宜的那个"指代不清，两个服务的名字都没用上，柜员还得反问。',
          },
        ],
        speechTip: 'airmail 重音在 air，读 /ˈeə-meɪl/；surface mail 读 /ˈsɜː-fɪs meɪl/。',
      },
      {
        system: {
          en: 'Airmail takes about seven to ten days. It\'s eighteen fifty in total, tracking included.',
          zh: '空运大约 7 到 10 天。总共 18.50，含物流跟踪。',
        },
        choices: [
          {
            en: 'Eighteen fifty — does that include tracking?',
            zh: '18.50——包含跟踪服务吗？',
            quality: 'best',
            feedback: '复述数字再确认关键服务，这是防止误解的经典话术。',
          },
          {
            en: 'OK. Tracking is included?',
            zh: '好。跟踪包含在内吗？',
            quality: 'ok',
            feedback: '确认了要点，但没有复述金额；大额支付前最好把数字说回来。',
          },
          {
            en: 'Expensive! Why so much?',
            zh: '太贵了！为什么这么贵？',
            quality: 'weak',
            feedback: '抱怨价格不解决问题；先问清楚包含什么，再决定选不选。',
          },
        ],
        speechTip: 'eighteen fifty 读 /ˌeɪ-tiːn ˈfɪf-ti/；tracking 的 /tr/ 舌尖卷起不要发成 /tʃ/。',
      },
      {
        system: {
          en: 'Yes, it\'s included. Please fill in this customs form — name, address, and what\'s inside.',
          zh: '是的，包含在内。请填一下这张报关单——姓名、地址和内件。',
        },
        choices: [
          {
            en: 'Sure. Could I borrow a pen?',
            zh: '好的。能借支笔吗？',
            quality: 'best',
            feedback: '爽快接单并顺手解决"没笔"这个小障碍，办事效率满分。',
          },
          {
            en: 'OK... form... pen?',
            zh: '好……表格……笔？',
            quality: 'ok',
            feedback: '单词能对上，但整句断开让柜员不确定你要什么；一句话问完更稳。',
          },
          {
            en: 'I write later at home.',
            zh: '我回家再写。',
            quality: 'weak',
            feedback: '报关单必须当场填写完整才能收寄，拖到家里只会白跑一趟。',
          },
        ],
        speechTip: 'customs 读 /ˈkʌs-təmz/，结尾 /mz/ 轻收；borrow a pen 三词连读 /ˈbɒr-ə-ə-pen/。',
      },
      {
        system: {
          en: 'Here\'s your receipt with the tracking number. Keep it safe.',
          zh: '这是您的收据和跟踪号，请收好。',
        },
        choices: [
          {
            en: 'Thank you so much — have a great day!',
            zh: '非常感谢——祝您一天愉快！',
            quality: 'best',
            feedback: '致谢加祝福收尾，礼貌完整，柜员的好印象就是你下次办事的通行证。',
          },
          {
            en: 'Thanks. Bye.',
            zh: '谢了。拜拜。',
            quality: 'ok',
            feedback: '简短但不算失礼；加上一句祝福会更自然。',
          },
          {
            en: 'Give me the paper. I go now.',
            zh: '给我那张纸。我走了。',
            quality: 'weak',
            feedback: '命令式表达显得粗鲁；同样的意思用 "May I have the receipt?" 更得体。',
          },
        ],
        speechTip: 'receipt 的 p 不发音，读 /rɪˈsiːt/；keep it safe 连读 /kiː-pɪt-seɪf/。',
      },
    ],
    completion: {
      en: 'Parcel weighed, service chosen, form done, tracking in hand — mailing home made easy!',
      zh: '称重、选服务、填单、拿到跟踪号——寄包裹回家 so easy！',
    },
  },
  {
    id: 'a2-lost-backpack',
    level: 'A2',
    category: '服务',
    title: 'Lost Backpack at the Station',
    titleZh: '车站丢失背包求助',
    minutes: 6,
    intro: {
      en: 'Your backpack went missing somewhere in the central train station. You walk up to the information desk for help.',
      zh: '你的背包不知丢在了中央火车站的哪个角落，走到服务台求助。',
    },
    roles: {
      system: { name: 'Station Staff', nameZh: '车站工作人员' },
      user: { name: 'Passenger', nameZh: '旅客' },
    },
    tips: [
      '报失先说东西丢了："I\'ve lost my backpack."（我的背包丢了。）',
      '描述物品用颜色加特征："A grey backpack with a red keychain."（灰色背包、红色钥匙扣。）',
      '主动留联系方式，工作人员找到后才能第一时间联系你。',
    ],
    keyPhrases: [
      { en: 'I\'ve lost my backpack somewhere in the station.', zh: '我把背包丢在车站里了。' },
      { en: 'It\'s a grey backpack with a red keychain.', zh: '是一个灰色背包，挂着红色钥匙扣。' },
      { en: 'Where is the lost and found office?', zh: '失物招领处在哪里？' },
    ],
    turns: [
      {
        system: {
          en: 'Hello, information desk. What can I do for you?',
          zh: '您好，服务台。有什么可以帮您？',
        },
        choices: [
          {
            en: 'Hi, I\'ve lost my backpack somewhere in the station. Can you help?',
            zh: '您好，我把背包丢在车站里了，能帮帮我吗？',
            quality: 'best',
            feedback: '一句话说清"丢了什么+丢在哪+要什么帮助"，求助的标准姿势。',
          },
          {
            en: 'My bag is lost.',
            zh: '我的包丢了。',
            quality: 'ok',
            feedback: '核心信息有了，但"在哪丢的、需要什么帮助"都留白，工作人员要追问。',
          },
          {
            en: 'Where is my bag? You took it?',
            zh: '我的包呢？你们拿了吗？',
            quality: 'weak',
            feedback: '质问式开场让人 defensive；先陈述事实再请求帮助。',
          },
        ],
        speechTip: 'I\'ve lost 连读 /aɪv-lɒst/；backpack 读 /ˈbæk-pæk/ 两个清脆的 /k/。',
      },
      {
        system: {
          en: 'Oh no, let\'s see. When did you last have it?',
          zh: '哎呀，别急。您最后一次见到它是什么时候？',
        },
        choices: [
          {
            en: 'I had it on the platform about twenty minutes ago, near the coffee stand.',
            zh: '大约 20 分钟前还在站台的咖啡摊旁边。',
            quality: 'best',
            feedback: '时间+地点+参照物，三个要素给了寻回最大的搜索范围。',
          },
          {
            en: 'Maybe twenty minutes ago? I don\'t know where.',
            zh: '大概 20 分钟前？不知道在哪。',
            quality: 'ok',
            feedback: '给了时间但没给地点；哪怕说个大概区域也比"不知道"强。',
          },
          {
            en: 'A long time ago. I don\'t remember.',
            zh: '很久以前。我不记得了。',
            quality: 'weak',
            feedback: '零线索等于放弃寻找；冷静回忆"最后一次用到它"是关键一步。',
          },
        ],
        speechTip: 'platform 读 /ˈplæt-fɔːm/；twenty 的 /t/ 浊化接近 /d/ 音 /ˈtwen-di/。',
      },
      {
        system: {
          en: 'Can you describe it for me?',
          zh: '能描述一下它长什么样吗？',
        },
        choices: [
          {
            en: 'It\'s a small grey backpack with a red keychain and a water bottle in the side pocket.',
            zh: '是个小号灰色背包，挂红色钥匙扣，侧袋插着一个水瓶。',
            quality: 'best',
            feedback: '颜色+大小+独特标记+内容物，四层描述让物品"独一无二"。',
          },
          {
            en: 'It is grey and small.',
            zh: '灰色的，小的。',
            quality: 'ok',
            feedback: '太笼统——灰色背包一个车站几百个；独特标记才是辨识关键。',
          },
          {
            en: 'It looks like other bags.',
            zh: '长得跟别的包一样。',
            quality: 'weak',
            feedback: '放弃描述等于放弃找回；再普通的东西也有一两个特征可说。',
          },
        ],
        speechTip: 'keychain 读 /ˈkiː-tʃeɪn/；side pocket 连读 /saɪd-ˈpɒ-kɪt/。',
      },
      {
        system: {
          en: 'Let me check the lost property list... nothing yet. I\'ll radio the cleaning team. Where are you staying?',
          zh: '我查一下失物登记……还没有。我用对讲机叫保洁队找找。您住在哪？',
        },
        choices: [
          {
            en: 'At the Star Hotel near Exit B. My phone number is one-three-seven, five-five-six-six, eight-eight-double-nine.',
            zh: '住在 B 出口附近的 Star 酒店。我的电话是 137-5566-8899。',
            quality: 'best',
            feedback: '酒店+电话一次给全，号码按位报避免听错——失物联系的黄金信息。',
          },
          {
            en: 'Star Hotel. My phone... one three seven... five five six six... eight eight nine nine?',
            zh: 'Star 酒店。电话……137……5566……8899？',
            quality: 'ok',
            feedback: '信息对了但带着不确定的语气；电话号码要报得干脆肯定。',
          },
          {
            en: 'Call my friend later. She knows me.',
            zh: '晚点打给我朋友吧。她认识我。',
            quality: 'weak',
            feedback: '让第三方转达会拖慢失物归还；直接留自己的联系方式最有效。',
          },
        ],
        speechTip: '报电话号码用 individual digits："one-three-seven"；double nine 表示连着的两个 9。',
      },
      {
        system: {
          en: 'Got it. If it turns up, we\'ll call you. You can also check the lost and found office — Room 12, next to Exit A.',
          zh: '记下了。如果找到了我们打电话给您。您也可以去失物招领处看看——12 号房间，A 出口旁边。',
        },
        choices: [
          {
            en: 'Room 12, next to Exit A. Got it. Thank you for your help!',
            zh: '12 号房、A 出口旁边，记住了。谢谢您的帮忙！',
            quality: 'best',
            feedback: '复述关键信息再道谢，既确认了地点又表达了礼貌。',
          },
          {
            en: 'OK. Room twelve.',
            zh: '好。12 号房间。',
            quality: 'ok',
            feedback: '抓住了地点，但少了道谢；服务人员帮你可不是理所当然。',
          },
          {
            en: 'I wait here all day.',
            zh: '我就在这儿等一天。',
            quality: 'weak',
            feedback: '原地干等不如去失物招领处主动登记查询，双线并进效率最高。',
          },
        ],
        speechTip: 'lost and found 读 /ˌlɒst-ənd-ˈfaʊnd/；Exit A 连读 /ˈek-sɪt-eɪ/。',
      },
      {
        system: {
          en: 'And check your other pockets first — phones and wallets often turn up in coats!',
          zh: '先翻翻其他口袋——手机钱包经常在大衣里自己出现！',
        },
        choices: [
          {
            en: 'Ha, good idea. Let me check... Oh no. It was in my coat pocket the whole time! Sorry and thank you!',
            zh: '哈哈有道理。我找找……啊不是吧。它一直在我大衣口袋里！抱歉还谢谢您！',
            quality: 'best',
            feedback: '自嘲式收尾+真诚致谢，把一场虚惊变成双方都愉快的小故事。',
          },
          {
            en: 'Wait... I see it now! Sorry!',
            zh: '等等……我看到了！抱歉！',
            quality: 'ok',
            feedback: '找到就好；补一句对工作人员时间的感谢会更周到。',
          },
          {
            en: 'No, my bag is lost. You find it!',
            zh: '不，包就是丢了。你们去找！',
            quality: 'weak',
            feedback: '不听建议也不自查，把责任全推给别人；先配合再求助才讨人喜欢。',
          },
        ],
        speechTip: 'turn up（出现）读 /tɜːn-ʌp/；coat pocket 连读 /kəʊt-ˈpɒ-kɪt/。',
      },
    ],
    completion: {
      en: 'Backpack found in your own coat pocket — and you learned the whole lost-and-found script anyway!',
      zh: '背包就在自己大衣口袋里找到了——不过失物招领的整套说法你已经学会！',
    },
  },
  {
    id: 'a2-doctor-visit',
    level: 'A2',
    category: '医疗',
    title: 'Seeing the Doctor for a Cold',
    titleZh: '诊所看感冒',
    minutes: 6,
    intro: {
      en: 'You have had a sore throat and a runny nose since yesterday morning. You booked an appointment at the community clinic.',
      zh: '从昨天早上开始你嗓子疼、流鼻涕，已经在社区诊所预约了今天就诊。',
    },
    roles: {
      system: { name: 'Doctor', nameZh: '医生' },
      user: { name: 'Patient', nameZh: '病人' },
    },
    tips: [
      '描述症状用 "I have a ..." 句型：sore throat 嗓子疼、runny nose 流鼻涕、cough 咳嗽。',
      '说持续时间用 since（从……开始）或 for（持续了……）。',
      '听不懂医嘱就请医生重复："Could you say that again, please?"',
    ],
    keyPhrases: [
      { en: 'I have a sore throat and a runny nose.', zh: '我嗓子疼还流鼻涕。' },
      { en: 'It started yesterday morning.', zh: '从昨天早上开始的。' },
      { en: 'Do I need any medicine?', zh: '我需要吃药吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Come in, take a seat. What brings you here today?',
          zh: '请进，坐。今天哪里不舒服？',
        },
        choices: [
          {
            en: 'I have a sore throat and a runny nose, doctor.',
            zh: '医生，我嗓子疼还流鼻涕。',
            quality: 'best',
            feedback: '主症状一句话报完，标准型+器官名，医生立刻能定位问诊方向。',
          },
          {
            en: 'I am sick. Throat... nose.',
            zh: '我病了。喉咙……鼻子。',
            quality: 'ok',
            feedback: '指对了部位但没说"怎么不舒服"；补上 sore / runny 这类形容词才完整。',
          },
          {
            en: 'I want a sick leave paper.',
            zh: '我要一张病假条。',
            quality: 'weak',
            feedback: '没说症状就先要病假条，医生无法下诊断；先讲病情再谈需求。',
          },
        ],
        speechTip: 'sore 读 /sɔː/ 与 saw 同音；runny nose 连读 /ˈrʌ-ni-neɪz/。',
      },
      {
        system: {
          en: 'I see. When did it start?',
          zh: '明白了。什么时候开始的？',
        },
        choices: [
          {
            en: 'It started yesterday morning, and it\'s getting worse.',
            zh: '昨天早上开始的，而且越来越重。',
            quality: 'best',
            feedback: '起点+趋势是病史的两个关键坐标，回答又快又准。',
          },
          {
            en: 'Yesterday, I think.',
            zh: '昨天吧，我想。',
            quality: 'ok',
            feedback: '时间有了但太含糊；"早上/晚上"这种细化对诊断很有用。',
          },
          {
            en: 'Long time. Many days.',
            zh: '很久了。好多天。',
            quality: 'weak',
            feedback: '"很多天"太模糊；说不出具体天数就说 "since Monday"（周一以来）。',
          },
        ],
        speechTip: 'getting worse 连读 /ˈge-tɪŋ-wɜːs/；注意 worse 与 word 的元音区别。',
      },
      {
        system: {
          en: 'Any fever or cough?',
          zh: '发烧或咳嗽吗？',
        },
        choices: [
          {
            en: 'A little fever last night — thirty-seven point eight. No cough yet.',
            zh: '昨晚有点烧，37.8 度。还没咳嗽。',
            quality: 'best',
            feedback: '带了具体体温数字，医生最需要这种可量化的信息。',
          },
          {
            en: 'Fever? Maybe. I feel hot.',
            zh: '发烧吗？可能吧。我觉得热。',
            quality: 'ok',
            feedback: '"我觉得热"不等于体温数据；家里备支体温计很值。',
          },
          {
            en: 'I don\'t take my temperature.',
            zh: '我没量体温。',
            quality: 'weak',
            feedback: '不量可以，但完全放弃这个信息点会让判断变粗；可以请护士现场量。',
          },
        ],
        speechTip: 'thirty-seven point eight：小数点读 point；fever 读 /ˈfiː-və/。',
      },
      {
        system: {
          en: 'Let me look at your throat... say "ahh"... OK, mild infection. Any allergies to medicine?',
          zh: '看一下喉咙……说"啊"……好，轻度感染。对药物过敏吗？',
        },
        choices: [
          {
            en: 'Not that I know of. I\'m not taking any medicine right now.',
            zh: '据我所知没有。我现在也没在吃任何药。',
            quality: 'best',
            feedback: '"据我所知没有"既诚实又严谨，还主动交代了当前用药情况。',
          },
          {
            en: 'No allergies... I think?',
            zh: '没有过敏……大概？',
            quality: 'ok',
            feedback: '答案可用但犹豫； allergies 这种安全问题要答得肯定。',
          },
          {
            en: 'How do I know? You tell me.',
            zh: '我怎么知道？你告诉我。',
            quality: 'weak',
            feedback: '过敏史只有自己最清楚，反问医生等于放弃安全把关。',
          },
        ],
        speechTip: 'allergy 读 /ˈæ-lə-dʒi/，复数 allergies 读 /ˈæ-lə-dʒiz/；infection 重音在 in。',
      },
      {
        system: {
          en: 'Good. I\'ll prescribe lozenges for the throat and paracetamol for the fever. Drink warm water and rest for two days.',
          zh: '好。我开润喉糖和退烧药。多喝温水，休息两天。',
        },
        choices: [
          {
            en: 'So — lozenges for the throat, paracetamol for the fever, and lots of rest. Right?',
            zh: '所以是——润喉糖治嗓子、退烧药退烧、多休息。对吗？',
            quality: 'best',
            feedback: '复述医嘱三要素再求确认，回家不会吃错；这是就医英语的满分动作。',
          },
          {
            en: 'OK, medicine and rest.',
            zh: '好，吃药加休息。',
            quality: 'ok',
            feedback: '抓住了大概，但两种药的用途混在一起；分别复述才不会弄混。',
          },
          {
            en: 'Give me antibiotics. Stronger is better.',
            zh: '给我开抗生素。越强越好。',
            quality: 'weak',
            feedback: '抗生素不能滥用，病毒性感冒吃了也无效；遵医嘱才是对自己负责。',
          },
        ],
        speechTip: 'lozenge 读 /ˈlɒz-ɪndʒ/，中间是 /ɪndʒ/；paracetamol 读 /ˌpær-əˈsiː-tə-mɒl/。',
      },
      {
        system: {
          en: 'Exactly right. The pharmacy is downstairs. Feel better soon!',
          zh: '完全正确。药房在楼下。祝早日康复！',
        },
        choices: [
          {
            en: 'Thank you, doctor. See you — hopefully never!',
            zh: '谢谢医生。希望再也不见！',
            quality: 'best',
            feedback: '幽默+感谢双杀，医患气氛拉满；轻松的收尾人人受益。',
          },
          {
            en: 'Thanks. Bye.',
            zh: '谢了。拜。',
            quality: 'ok',
            feedback: '简洁没毛病；加一句对医嘱的感谢会更有温度。',
          },
          {
            en: 'Give me two boxes, not one.',
            zh: '给我开两盒，不要一盒。',
            quality: 'weak',
            feedback: '自作主张加大剂量有风险；对用量有疑问要请医生解释，而不是讨价还价。',
          },
        ],
        speechTip: 'pharmacy 读 /ˈfɑː-mə-si/，第一个 a 发 /ɑː/；hopefully 重音在 hope。',
      },
    ],
    completion: {
      en: 'Symptoms described, timeline clear, prescription confirmed — you saw the doctor like a pro!',
      zh: '症状说清、时间线明确、医嘱复述确认——看医生你已经是熟手了！',
    },
  },
  {
    id: 'a2-exchange-shoes',
    level: 'A2',
    category: '购物',
    title: 'Exchanging Shoes at the Store',
    titleZh: '门店退换运动鞋',
    minutes: 6,
    intro: {
      en: 'The running shoes you bought yesterday are one size too big. You walk back into the store with the receipt.',
      zh: '昨天买的跑鞋大了一码，你带着小票回到店里。',
    },
    roles: {
      system: { name: 'Shop Assistant', nameZh: '店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '退换货开场："I\'d like to exchange these shoes."（我想换这双鞋。）',
      '说清原因："They are one size too big."（大了一码。）',
      '小票是通行证："Here\'s my receipt."（这是我的小票。）',
    ],
    keyPhrases: [
      { en: 'I\'d like to exchange these shoes, please.', zh: '我想换一下这双鞋。' },
      { en: 'They are one size too big.', zh: '它们大了一码。' },
      { en: 'Here\'s my receipt.', zh: '这是我的小票。' },
    ],
    turns: [
      {
        system: {
          en: 'Hi there! How can I help you today?',
          zh: '您好！今天有什么能帮您？',
        },
        choices: [
          {
            en: 'Hello. I\'d like to exchange these running shoes — they\'re one size too big.',
            zh: '您好，我想换这双跑鞋——大了一码。',
            quality: 'best',
            feedback: '诉求（exchange）+原因（too big）一次说全，店员可直接进入流程。',
          },
          {
            en: 'These shoes too big. Exchange?',
            zh: '这鞋太大。换？',
            quality: 'ok',
            feedback: '关键词都在但没有句子；"I\'d like to" 开头立刻提升礼貌度。',
          },
          {
            en: 'Your shoes are bad quality!',
            zh: '你们的鞋质量太差了！',
            quality: 'weak',
            feedback: '尺码不合是选码问题不是质量问题，指责开场只会让换货变成吵架。',
          },
        ],
        speechTip: 'exchange 读 /ɪksˈtʃeɪndʒ/；too big 连读 /tuː-bɪɡ/。',
      },
      {
        system: {
          en: 'No problem. Do you have the receipt?',
          zh: '没问题。您带小票了吗？',
        },
        choices: [
          {
            en: 'Yes, here\'s my receipt — I bought them yesterday afternoon.',
            zh: '带了，这是小票——昨天下午买的。',
            quality: 'best',
            feedback: '出示凭证+补充购买时间，退货信息一次交齐。',
          },
          {
            en: 'Receipt... yes, somewhere. Here.',
            zh: '小票……有，在什么地方。给。',
            quality: 'ok',
            feedback: '找到了就行，但"在什么地方"的犹豫会让店员怀疑凭证来源；干脆出示即可。',
          },
          {
            en: 'No receipt. You remember me, right?',
            zh: '没小票。你记得我的，对吧？',
            quality: 'weak',
            feedback: '没有小票通常无法退换，店员不可能"记得"每位顾客；保留小票是硬规则。',
          },
        ],
        speechTip: 'receipt 的 p 不发音，读 /rɪˈsiːt/；yesterday afternoon 连读 /ˈjes-tə-deɪ-ˌɑːf-təˈnuːn/。',
      },
      {
        system: {
          en: 'Great, receipt and box, perfect. What size do you need?',
          zh: '好，小票和鞋盒都齐了。您需要什么码？',
        },
        choices: [
          {
            en: 'I take these in a size 41, please — the same colour if you have it.',
            zh: '我要 41 码的——有的话要同一个颜色。',
            quality: 'best',
            feedback: '码数+颜色偏好一并给出，店员查库存一次到位。',
          },
          {
            en: 'Size forty-one.',
            zh: '41 码。',
            quality: 'ok',
            feedback: '信息正确但没提颜色；同款不同色也可以主动说，省一轮对话。',
          },
          {
            en: 'Surprise me.',
            zh: '你看着办，给我个惊喜。',
            quality: 'weak',
            feedback: '换货要换的是"合脚"，不是"惊喜"；需求模糊只会来回折腾。',
          },
        ],
        speechTip: 'size 41 读 "size forty-one"；colour 英式拼写美式为 color。',
      },
      {
        system: {
          en: 'Let me check the back... we have size 41 in blue, but not in grey. Is blue OK?',
          zh: '我去后面看看……41 码有蓝色，灰色没有。蓝色可以吗？',
        },
        choices: [
          {
            en: 'Hmm — would a grey 42 be any closer, or should I just take blue?',
            zh: '嗯——灰色 42 码会不会更接近？还是我就拿蓝色？',
            quality: 'best',
            feedback: '给出备选思路（大一号可能也合脚），既灵活又把选择权交给店员的专业判断。',
          },
          {
            en: 'Blue OK.',
            zh: '蓝色可以。',
            quality: 'ok',
            feedback: '干脆利落，很好；如果想比较，像 best 选项那样先问一句也无妨。',
          },
          {
            en: 'Why no grey? Bad shop!',
            zh: '为什么没有灰色？差劲的店！',
            quality: 'weak',
            feedback: '库存不全是常态，发脾气解决不了；接受替代方案才是聪明消费者。',
          },
        ],
        speechTip: 'would a 连读 /wʊ-də/；closer 读 /ˈkləʊ-sə/ 注意 /əʊ/ 滑音。',
      },
      {
        system: {
          en: 'The 42 would still be loose. Most people prefer the smaller size with thick socks.',
          zh: '42 码还是会松。大多数人穿厚袜子配小一号更合适。',
        },
        choices: [
          {
            en: 'Then I\'ll take the blue 41. Do I need to pay anything extra?',
            zh: '那我要蓝色 41 码。需要补差价吗？',
            quality: 'best',
            feedback: '采纳专业建议并主动确认费用，交易清晰不扯皮。',
          },
          {
            en: 'OK blue. Money more?',
            zh: '行，蓝色。还要加钱吗？',
            quality: 'ok',
            feedback: '要点对了；完整问法是 "Do I need to pay extra?" 更自然。',
          },
          {
            en: 'You give me discount for the trouble!',
            zh: '给我打个折补偿一下！',
            quality: 'weak',
            feedback: '等价换货本就无差价可补，强索折扣显得无理；好态度换好服务。',
          },
        ],
        speechTip: 'thick socks 连读 /θɪk-sɒks/；loose 的 /uː/ 拉长，区别于 lose /luːz/。',
      },
      {
        system: {
          en: 'No extra charge — same price. Here you go, and thanks for keeping your receipt!',
          zh: '不用补钱——同价。给您鞋，也谢谢您保存了小票！',
        },
        choices: [
          {
            en: 'Perfect. Thank you for your help. Have a nice day!',
            zh: '太好了。谢谢您的帮忙，祝您今天愉快！',
            quality: 'best',
            feedback: '致谢+祝福标准收尾，双方都带着好心情结束交易。',
          },
          {
            en: 'Thank you. Bye.',
            zh: '谢谢。拜拜。',
            quality: 'ok',
            feedback: '礼貌合格；加上 "for your help" 会更完整。',
          },
          {
            en: 'Finally. So slow.',
            zh: '终于搞定了。真慢。',
            quality: 'weak',
            feedback: '查库存本就需要时间，抱怨收尾只会毁掉前面所有配合。',
          },
        ],
        speechTip: 'extra charge 连读 /ˈek-strə-tʃɑːdʒ/；here you go 读 /hɪə-jə-ˈɡəʊ/。',
      },
    ],
    completion: {
      en: 'Receipt ready, size swapped, zero drama — exchanging goods in English is now your superpower.',
      zh: '小票在手、换码成功、零冲突——用英语退换货已经是你的超能力。',
    },
  },
  {
    id: 'a2-weekend-plan',
    level: 'A2',
    category: '社交',
    title: 'Inviting a Colleague for a Picnic',
    titleZh: '邀请同事周末野餐',
    minutes: 6,
    intro: {
      en: 'Friday afternoon at the office. Your colleague Amy looks relaxed, and you want to invite her to a weekend picnic.',
      zh: '周五下午的办公室，同事 Amy 看起来很放松，你想邀请她参加周末野餐。',
    },
    roles: {
      system: { name: 'Amy', nameZh: '同事 Amy' },
      user: { name: 'You', nameZh: '你' },
    },
    tips: [
      '邀请用 "Would you like to..." 或 "Do you fancy...?"（你想不想……？）',
      '时间地点双向确认："Shall we meet at ten at the east gate?"',
      '给对方留退路："No worries if you can\'t make it!"（来不了也没关系！）',
    ],
    keyPhrases: [
      { en: 'Do you have any plans for Saturday?', zh: '你周六有安排吗？' },
      { en: 'Would you like to join us for a picnic?', zh: '想和我们一起去野餐吗？' },
      { en: 'Let\'s meet at the east gate at ten.', zh: '我们十点东门见吧。' },
    ],
    turns: [
      {
        system: {
          en: 'Ugh, this week was long. Glad it\'s Friday!',
          zh: '唉，这周好长。总算周五了！',
        },
        choices: [
          {
            en: 'Same here! Say, do you have any plans for Saturday?',
            zh: '我也是！对了，你周六有安排吗？',
            quality: 'best',
            feedback: '先共情再探问，"Say," 这个过渡词让邀请不突兀。',
          },
          {
            en: 'Yes, week long. Saturday? Nothing.',
            zh: '是啊，一周好长。周六？没安排。',
            quality: 'ok',
            feedback: '共情有了但后半句太碎；"do you have any plans" 是标准问法。',
          },
          {
            en: 'You free? We go out? Now?',
            zh: '你有空吗？我们出去？现在？',
            quality: 'weak',
            feedback: '三个碎片问题连发让人接不住；邀请要先铺垫再发出。',
          },
        ],
        speechTip: 'Same here 连读 /seɪm-hɪə/；Say, do you 连读 /seɪ-dʒə/。',
      },
      {
        system: {
          en: 'Not yet — why do you ask?',
          zh: '还没定——你问这个干嘛？',
        },
        choices: [
          {
            en: 'A few of us are having a picnic in Green Park. Would you like to join us?',
            zh: '我们几个人要去绿园野餐，想不想一起？',
            quality: 'best',
            feedback: '交代活动+地点+人数背景，再发出正式邀请，信息透明让人放心。',
          },
          {
            en: 'We have picnic. You come?',
            zh: '我们有野餐。你来吗？',
            quality: 'ok',
            feedback: '邀请意图清楚，但缺地点人数；细节说全对方更好决定。',
          },
          {
            en: 'Come out with me. You must.',
            zh: '跟我出去玩。你必须来。',
            quality: 'weak',
            feedback: '"must" 命令式邀请让人不舒服；邀请应给对方选择空间。',
          },
        ],
        speechTip: 'picnic 读 /ˈpɪk-nɪk/；join us 连读 /dʒɔɪ-nʌs/。',
      },
      {
        system: {
          en: 'A picnic sounds lovely! What should I bring?',
          zh: '野餐听起来太棒了！我要带点什么？',
        },
        choices: [
          {
            en: 'Just yourself — we have sandwiches and fruit. Maybe bring a drink you like?',
            zh: '人来就行——我们有三明治和水果。可以带一瓶你喜欢的饮料？',
            quality: 'best',
            feedback: '先卸掉对方负担（just yourself），再给一个轻量建议，体贴又具体。',
          },
          {
            en: 'Nothing... or something to eat.',
            zh: '什么都不用……或者带点吃的。',
            quality: 'ok',
            feedback: '前后矛盾会让对方纠结；明确说"什么都不用带"或指定一样东西。',
          },
          {
            en: 'Everything. Food, table, chairs.',
            zh: '都带。食物、桌子、椅子。',
            quality: 'weak',
            feedback: '让客人搬运全套装备不现实；组织者的分担体贴是邀请的礼貌。',
          },
        ],
        speechTip: 'sandwiches 读 /ˈsæm-wɪ-dʒɪz/ 或 /-wɪtʃ-/；yourself 重音在 self。',
      },
      {
        system: {
          en: 'Easy! What time and where?',
          zh: '简单！几点在哪碰头？',
        },
        choices: [
          {
            en: 'Let\'s meet at the east gate at ten — we\'ll grab a good spot before it gets busy.',
            zh: '十点东门见——赶在人多前占个好位置。',
            quality: 'best',
            feedback: '时间+地点+理由一次说清，还透着组织者的经验。',
          },
          {
            en: 'Ten o\'clock. East gate.',
            zh: '十点。东门。',
            quality: 'ok',
            feedback: '关键信息都有了；加个 "Let\'s meet" 句式更自然。',
          },
          {
            en: 'I text you. Maybe.',
            zh: '我发消息给你。也许吧。',
            quality: 'weak',
            feedback: '"也许"是邀约大忌；当面把时间地点定死才不会放鸽子。',
          },
        ],
        speechTip: 'east gate 连读 /iːst-ɡeɪt/；grab a good spot 读 /ɡræb-ə-ɡʊd-spɒt/。',
      },
      {
        system: {
          en: 'Perfect. What\'s the weather looking like?',
          zh: '太好了。天气怎么样？',
        },
        choices: [
          {
            en: 'Sunny, twenty-two degrees — but bring a hat, there\'s little shade in the open field.',
            zh: '晴天，22 度——不过带上帽子，开阔草地没什么遮阴。',
            quality: 'best',
            feedback: '预报+提醒一步到位，专业组织者风范。',
          },
          {
            en: 'Sun. Hot. I think.',
            zh: '晴。热。我觉得。',
            quality: 'ok',
            feedback: '意思到了；补上温度数字和建议（帽子）就是完整回答。',
          },
          {
            en: 'I don\'t watch weather.',
            zh: '我不看天气预报。',
            quality: 'weak',
            feedback: '组织者应该掌握天气信息；临时抱佛脚也要现在查一下。',
          },
        ],
        speechTip: 'twenty-two degrees 读 /ˌtwen-ti-tuː dɪˈɡriːz/；shade 读 /ʃeɪd/。',
      },
      {
        system: {
          en: 'Got it — hat it is. See you Saturday!',
          zh: '明白——帽子带上。周六见！',
        },
        choices: [
          {
            en: 'See you then! If anything changes, I\'ll message you on WeChat.',
            zh: '到时候见！如有变动我会在微信上说。',
            quality: 'best',
            feedback: '确认+备用沟通渠道，为计划上了双保险。',
          },
          {
            en: 'OK, see you.',
            zh: '好，再见。',
            quality: 'ok',
            feedback: '简洁合格；补充"有变会通知"会更让人安心。',
          },
          {
            en: 'Don\'t be late. Goodbye.',
            zh: '别迟到。再见。',
            quality: 'weak',
            feedback: '还没开始就警告对方别迟到，气氛减分；期待式收尾更讨喜。',
          },
        ],
        speechTip: 'anything changes 连读 /ˈe-ni-θɪŋ-ˈtʃeɪn-dʒɪz/；message you 读 /ˈme-sɪ-dʒə/。',
      },
    ],
    completion: {
      en: 'Invitation sent, details locked, weather covered — weekend plans are officially in motion!',
      zh: '邀请发出、细节敲定、天气提醒到位——周末计划正式启动！',
    },
  },
  {
    id: 'a2-taxi-ride',
    level: 'A2',
    category: '出行',
    title: 'Taking a Taxi from the Airport',
    titleZh: '机场打车去酒店',
    minutes: 6,
    intro: {
      en: 'You land in a new city and hail a taxi to your hotel. The driver is friendly and likes to chat.',
      zh: '你刚到一座新城市，打车去酒店。司机很友好，喜欢聊天。',
    },
    roles: {
      system: { name: 'Driver', nameZh: '出租车司机' },
      user: { name: 'Passenger', nameZh: '乘客' },
    },
    tips: [
      '上车先说目的地："To the Grand Hotel, please."（请去格兰德酒店。）',
      '听不清就请司机重复："Sorry, could you say that again?"',
      '下车前确认车费构成（表显+附加费）再付款。',
    ],
    keyPhrases: [
      { en: 'To the Grand Hotel on River Road, please.', zh: '请去河滨路的格兰德酒店。' },
      { en: 'How much will it cost, roughly?', zh: '大概多少钱？' },
      { en: 'Could you stop here, please?', zh: '请在这儿停一下。' },
    ],
    turns: [
      {
        system: {
          en: 'Where to, mate?',
          zh: '去哪儿，朋友？',
        },
        choices: [
          {
            en: 'To the Grand Hotel on River Road, please — here\'s the address on my phone.',
            zh: '请去河滨路的格兰德酒店——地址在我手机上。',
            quality: 'best',
            feedback: '目的地+路名+手机展示地址，三重保险防走错。',
          },
          {
            en: 'Hotel. Grand Hotel.',
            zh: '酒店。格兰德酒店。',
            quality: 'ok',
            feedback: '说清了酒店但没给路名；同名酒店一条街两家并不稀奇。',
          },
          {
            en: 'Drive. Fast please.',
            zh: '开车。快点。',
            quality: 'weak',
            feedback: '没有目的地的"快"无从谈起；先说地址再谈速度。',
          },
        ],
        speechTip: 'River Road 连读 /ˈrɪ-və-rəʊd/；address 读 /ə-ˈdres/。',
      },
      {
        system: {
          en: 'No worries, about twenty minutes. Rush hour might slow us down.',
          zh: '没问题，大约 20 分钟。高峰期可能会慢一点。',
        },
        choices: [
          {
            en: 'Twenty minutes is fine — how much will it cost, roughly?',
            zh: '20 分钟没问题——大概要多少钱？',
            quality: 'best',
            feedback: '先接受时间再问价格，避免到达时才谈钱的尴尬。',
          },
          {
            en: 'OK. How much?',
            zh: '好。多少钱？',
            quality: 'ok',
            feedback: '问到了价格；加个 roughly 会显得更随和。',
          },
          {
            en: 'Too slow! Faster!',
            zh: '太慢！开快点！',
            quality: 'weak',
            feedback: '催促司机超速既危险又无效；高峰期谁都堵。',
          },
        ],
        speechTip: 'roughly 读 /ˈrʌf-li/；rush hour 连读 /ˈrʌ-ʃaʊə/。',
      },
      {
        system: {
          en: 'Meter runs about 30, plus two for the airport fee.',
          zh: '表显大约 30，加 2 镑机场费。',
        },
        choices: [
          {
            en: 'Sounds fair. Is card OK, or cash only?',
            zh: '合理。能刷卡吗，还是只收现金？',
            quality: 'best',
            feedback: '价格接受+支付方式提前确认，下车零波折。',
          },
          {
            en: 'OK, thirty.',
            zh: '好，30。',
            quality: 'ok',
            feedback: '记下了表显价；机场附加费和支付方式还没确认。',
          },
          {
            en: 'No! Cheaper! Fix your meter!',
            zh: '不行！便宜点！修修你的表！',
            quality: 'weak',
            feedback: '指控司机作弊没有依据； Airport 费是公开规则，先问清再说。',
          },
        ],
        speechTip: 'meter 读 /ˈmiː-tə/；fee 读 /fiː/。',
      },
      {
        system: {
          en: 'Card\'s fine. First time in the city?',
          zh: '可以刷卡。第一次来这座城市？',
        },
        choices: [
          {
            en: 'Yes, first visit — any must-see places you\'d recommend?',
            zh: '第一次来——有什么必去的地方推荐吗？',
            quality: 'best',
            feedback: '接受闲聊并顺势请教，本地司机的攻略比攻略书新鲜多了。',
          },
          {
            en: 'Yes, first time.',
            zh: '嗯，第一次来。',
            quality: 'ok',
            feedback: '回答了但没接住话头；司机的好意聊聊无妨。',
          },
          {
            en: 'None of your business.',
            zh: '不关你的事。',
            quality: 'weak',
            feedback: '冷脸把善意推开；一句"第一次来"就能让车程愉快。',
          },
        ],
        speechTip: 'must-see 读 /ˈmʌst-siː/；recommend 读 /ˌre-kə-ˈmend/。',
      },
      {
        system: {
          en: 'The old harbour at sunset — trust me. And the noodle shop right next to it!',
          zh: '日落时的老港口——相信我。旁边那家面馆也很棒！',
        },
        choices: [
          {
            en: 'The harbour and noodles — I\'ll write those down. Thank you!',
            zh: '港口和面馆——我记下来。谢谢！',
            quality: 'best',
            feedback: '复述推荐+致谢，司机的好意落到实处。',
          },
          {
            en: 'Oh nice. Thank you.',
            zh: '哦不错。谢谢。',
            quality: 'ok',
            feedback: '礼貌合格；把两个推荐复述一遍显得更在意。',
          },
          {
            en: 'I eat my own food. Stop talking.',
            zh: '我吃自己带的食物。别说了。',
            quality: 'weak',
            feedback: '拒绝聊天可以安静点头，不必出言打断；同理心零成本。',
          },
        ],
        speechTip: 'harbour 读 /ˈhɑː-bə/；sunset 读 /ˈsʌn-set/。',
      },
      {
        system: {
          en: 'Grand Hotel on your right. Thirty-two on the meter.',
          zh: '格兰德酒店就在你右手边。表显 32。',
        },
        choices: [
          {
            en: 'Here — thirty-two plus the airport fee, card please. Thank you for the tips!',
            zh: '给——32 加机场费，刷卡。谢谢你的攻略！',
            quality: 'best',
            feedback: '算清总价+刷卡+感谢推荐，一次结清宾主尽欢。',
          },
          {
            en: 'Card. Thanks.',
            zh: '刷卡。谢谢。',
            quality: 'ok',
            feedback: '简洁收尾；把附加费说回来能避免账单疑问。',
          },
          {
            en: 'Why thirty-two? You cheat!',
            zh: '为什么 32？你作弊！',
            quality: 'weak',
            feedback: '上车时已告知"表显+机场费"结构；不问规则先指控只会不欢而散。',
          },
        ],
        speechTip: 'thirty-two 重音在 thirty；tips（攻略）读 /tɪps/。',
      },
    ],
    completion: {
      en: 'Destination clear, fare decoded, local tips collected — the city welcomed you before the hotel did!',
      zh: '目的地明确、车费算清、本地攻略到手——酒店还没 check in，城市已经接纳了你！',
    },
  },
  {
    id: 'a2-library-card',
    level: 'A2',
    category: '生活',
    title: 'Signing Up at the City Library',
    titleZh: '市图书馆办借书证',
    minutes: 6,
    intro: {
      en: 'You want to borrow English books to keep studying. You walk into the city library for the first time.',
      zh: '你想借英文书坚持学习，第一次走进市图书馆。',
    },
    roles: {
      system: { name: 'Librarian', nameZh: '图书管理员' },
      user: { name: 'Visitor', nameZh: '读者' },
    },
    tips: [
      '办证先问要求："What do I need to sign up?"（办证需要什么？）',
      '借期与续借要问清："How long can I keep them?"',
      '逾期费用提前知道，安心借书。',
    ],
    keyPhrases: [
      { en: 'I\'d like to sign up for a library card.', zh: '我想办一张借书证。' },
      { en: 'How many books can I borrow?', zh: '一次能借几本？' },
      { en: 'How long can I keep them?', zh: '可以借多久？' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning! How can I help?',
          zh: '早上好！有什么能帮您？',
        },
        choices: [
          {
            en: 'Morning! I\'d like to sign up for a library card, please.',
            zh: '早上好！我想办一张借书证。',
            quality: 'best',
            feedback: '诉求一句话说清，办证流程立刻开始。',
          },
          {
            en: 'Library card? How?',
            zh: '借书证？怎么办？',
            quality: 'ok',
            feedback: '意思到了；"I\'d like to sign up" 是更完整自然的表达。',
          },
          {
            en: 'Give me books.',
            zh: '给我书。',
            quality: 'weak',
            feedback: '没有借书证借不了书；命令式开场也不讨喜。',
          },
        ],
        speechTip: 'sign up 连读 /saɪ-nʌp/；library 读 /ˈlaɪ-brə-ri/（英式常读三音节）。',
      },
      {
        system: {
          en: 'Sure — proof of address and photo ID, please.',
          zh: '好的——请提供住址证明和带照片的证件。',
        },
        choices: [
          {
            en: 'I have my rental contract and passport. Here you are.',
            zh: '我有租房合同和护照，给您。',
            quality: 'best',
            feedback: '两种材料一次备齐递交，办证一次过。',
          },
          {
            en: 'Here... passport. Contract... wait.',
            zh: '给……护照。合同……等等。',
            quality: 'ok',
            feedback: '材料对了但没备齐；出门前把两样放一起更稳。',
          },
          {
            en: 'I have nothing. You trust me?',
            zh: '我什么都没带。你相信我吗？',
            quality: 'weak',
            feedback: '没有证件办不了证；"信任"不能代替流程。',
          },
        ],
        speechTip: 'proof of 连读 /pruːf-əv/；photo ID 连读 /ˈfəʊ-təʊ-aɪ-ˈdiː/。',
      },
      {
        system: {
          en: 'Perfect. Card\'s ready — you can borrow up to six items for three weeks.',
          zh: '完美。证办好了——一次最多借 6 件，为期三周。',
        },
        choices: [
          {
            en: 'Six items for three weeks. Can I renew them online?',
            zh: '6 件借三周。能在网上续借吗？',
            quality: 'best',
            feedback: '复述规则+追问续借渠道，把借阅管理一次搞懂。',
          },
          {
            en: 'Three weeks, OK.',
            zh: '三周，好的。',
            quality: 'ok',
            feedback: '记下了借期；续借方式还不知道，快到期会抓瞎。',
          },
          {
            en: 'Six is not enough! Change the rule!',
            zh: '6 本不够！改规则！',
            quality: 'weak',
            feedback: '馆规不是柜台能改的；先办证借满 6 本再说。',
          },
        ],
        speechTip: 'renew 读 /rɪ-ˈnjuː/；items 读 /ˈaɪ-təmz/。',
      },
      {
        system: {
          en: 'Yes, renewal is one click on our site — unless someone reserved the book.',
          zh: '可以，网站上一键续借——除非有人预约了那本书。',
        },
        choices: [
          {
            en: 'Good to know. Where are the graded readers?',
            zh: '明白了。分级读物在哪个区？',
            quality: 'best',
            feedback: '顺势问到自己真正的目标书架，办证学习两不误。',
          },
          {
            en: 'OK. Where English books?',
            zh: '好。英文书在哪？',
            quality: 'ok',
            feedback: '问到了方向；"graded readers"（分级读物）是更精准的说法。',
          },
          {
            en: 'I only read bestsellers. Where are the celebrities\' books?',
            zh: '我只读畅销书。名人的书在哪？',
            quality: 'weak',
            feedback: '图书馆没有的可以问预约调书，但"只读名人书"学与不学没差别——你是来学英语的呀。',
          },
        ],
        speechTip: 'reserved 读 /rɪ-ˈzɜːvd/；graded readers 连读 /ˈɡreɪ-dɪd-ˈriː-dəz/。',
      },
      {
        system: {
          en: 'Aisle four, blue shelves, sorted by level.',
          zh: '第四排过道，蓝色书架，按级别排的。',
        },
        choices: [
          {
            en: 'Aisle four — thank you. Do you have wifi here?',
            zh: '第四排，谢谢。这里有 wifi 吗？',
            quality: 'best',
            feedback: '确认方位+补问配套服务，一趟图书馆全摸清。',
          },
          {
            en: 'Blue shelves. Thanks.',
            zh: '蓝色书架。谢谢。',
            quality: 'ok',
            feedback: '简洁有礼；wifi 这类问题多问一句不吃亏。',
          },
          {
            en: 'You take me there!',
            zh: '你带我过去！',
            quality: 'weak',
            feedback: '管理员有本职工作；照"第四排蓝色书架"走两步就到。',
          },
        ],
        speechTip: 'aisle 的 s 不发音，读 /aɪl/；sorted by level 连读 /ˈsɔː-tɪd-baɪ-ˈle-vəl/。',
      },
      {
        system: {
          en: 'Free wifi, password on your card. Happy reading!',
          zh: '免费 wifi，密码在你卡背面。阅读愉快！',
        },
        choices: [
          {
            en: 'Wonderful. Thanks a lot — see you soon!',
            zh: '太好了。多谢——回见！',
            quality: 'best',
            feedback: '热情致谢+常来预告，图书馆关系网就此建立。',
          },
          {
            en: 'OK. Bye.',
            zh: '好。拜。',
            quality: 'ok',
            feedback: '简短收尾；"see you soon" 更契合图书馆常客身份。',
          },
          {
            en: 'If wifi is slow, it\'s your problem.',
            zh: '如果 wifi 慢，就是你们的问题。',
            quality: 'weak',
            feedback: '免费的 wifi 还没连就立规矩；先体验再反馈。',
          },
        ],
        speechTip: 'password 读 /ˈpɑːs-wɜːd/；happy reading 连读 /ˈhæ-pi-ˈriː-dɪŋ/。',
      },
    ],
    completion: {
      en: 'Card in hand, six books possible, renewal one click — your free English classroom just opened!',
      zh: '借书证到手、6 本额度、一键续借——你的免费英语教室开张了！',
    },
  },
  {
    id: 'a2-haircut',
    level: 'A2',
    category: '服务',
    title: 'Getting a Haircut',
    titleZh: '理发店剪头发',
    minutes: 6,
    intro: {
      en: 'Your hair is getting long before an important week. You walk into the barbershop near your flat.',
      zh: '重要的一周到来前，头发有点长了。你走进家附近的理发店。',
    },
    roles: {
      system: { name: 'Barber', nameZh: '理发师' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '描述发型短而具体："Short on the sides, two on top."',
      '怕剪太短就提前说："Not too short, please."',
      '结束前在镜子前确认，小修小改当场解决。',
    ],
    keyPhrases: [
      { en: 'Just a trim, please.', zh: '就稍微修一下。' },
      { en: 'Short on the sides, a bit longer on top.', zh: '两边剪短，上面留长一点。' },
      { en: 'Not too short, please.', zh: '请别剪太短。' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome! What are we doing today?',
          zh: '欢迎！今天怎么弄？',
        },
        choices: [
          {
            en: 'Just a trim, please — maybe two centimetres off the top.',
            zh: '就修一下——顶上剪掉两厘米左右。',
            quality: 'best',
            feedback: '"just a trim"+具体长度，理发师立刻有数。',
          },
          {
            en: 'Cut hair. Short.',
            zh: '剪头发。短的。',
            quality: 'ok',
            feedback: '方向有了但"多短"没说；厘米数是最好的语言。',
          },
          {
            en: 'You decide. Surprise me.',
            zh: '你决定。给我个惊喜。',
            quality: 'weak',
            feedback: '头发长回来要一个月；"惊喜"的代价太大。',
          },
        ],
        speechTip: 'trim 读 /trɪm/；centimetres 读 /ˈsen-tɪ-miː-təz/。',
      },
      {
        system: {
          en: 'Trim it is. Sides as usual?',
          zh: '那就修一修。两边照旧？',
        },
        choices: [
          {
            en: 'Short on the sides, a bit longer on top. Not too short, please.',
            zh: '两边短、顶上留长一点。请别剪太短。',
            quality: 'best',
            feedback: '结构+保底要求（not too short）双保险，剪后不惊吓。',
          },
          {
            en: 'Sides short.',
            zh: '两边短。',
            quality: 'ok',
            feedback: '只说了一半；顶上怎么处理同样重要。',
          },
          {
            en: 'Very very short everywhere. Bald!',
            zh: '哪里都特别短。光头！',
            quality: 'weak',
            feedback: '真要求光头理发师会跟你确认三次；开玩笑会被当真。',
          },
        ],
        speechTip: 'clipper（推剪）读 /ˈklɪ-pə/；fringe（刘海）读 /frɪndʒ/。',
      },
      {
        system: {
          en: 'Clipper two on the sides, scissors on top — good?',
          zh: '两边用 2 号推剪，上面用剪刀——可以吗？',
        },
        choices: [
          {
            en: 'Clipper two sounds good. Can you keep my fringe?',
            zh: '2 号可以。刘海能保留吗？',
            quality: 'best',
            feedback: '确认号数+追问刘海细节，专业顾客与理发师同频。',
          },
          {
            en: 'OK OK.',
            zh: '好好好。',
            quality: 'ok',
            feedback: '照单全收也行；刘海这种细节值得确认一句。',
          },
          {
            en: 'I don\'t know words. You are the expert!',
            zh: '我不懂这些词。你是专家！',
            quality: 'weak',
            feedback: '完全放手的结果常常是"不是我想的"；至少说清长短意愿。',
          },
        ],
        speechTip: 'scissors 读 /ˈsɪ-zəz/；sounds good 连读 /saʊndz-ɡʊd/。',
      },
      {
        system: {
          en: 'Nice and tidy... any styling?',
          zh: '干净利落……要做造型吗？',
        },
        choices: [
          {
            en: 'No wax today — I\'ll style it myself at home.',
            zh: '今天不打蜡——回家自己造型。',
            quality: 'best',
            feedback: '明确拒绝+说明自理，服务流程清楚收尾。',
          },
          {
            en: 'No wax.',
            zh: '不打蜡。',
            quality: 'ok',
            feedback: '简洁正确；补充一句自理更完整。',
          },
          {
            en: 'Everything! Gel, spray, perfume!',
            zh: '全都来！发胶、喷雾、香水！',
            quality: 'weak',
            feedback: '全套造型是加项收费；先把基础剪对再说。',
          },
        ],
        speechTip: 'styling 读 /ˈstaɪ-lɪŋ/；wax 读 /wæks/。',
      },
      {
        system: {
          en: 'All done — how does it look from the side?',
          zh: '剪好了——侧面看怎么样？',
        },
        choices: [
          {
            en: 'Looks clean — a little shorter at the back, please.',
            zh: '挺利落——后面再稍微剪短一点。',
            quality: 'best',
            feedback: '先肯定再提小修，理发师最容易配合的话术顺序。',
          },
          {
            en: 'OK good.',
            zh: '挺好的。',
            quality: 'ok',
            feedback: '满意就确认；有微调要求别憋着，当场说。',
          },
          {
            en: 'Bad! You ruined it!',
            zh: '糟糕！你毁了它！',
            quality: 'weak',
            feedback: '即使真不满意，具体指出问题（"后面太长"）也比全盘否定更能补救。',
          },
        ],
        speechTip: 'from the side 连读 /frəm-ðə-saɪd/；ruined 读 /ˈruː-ɪnd/。',
      },
      {
        system: {
          en: 'Fixed the back. Fifteen pounds, cash or card?',
          zh: '后面修好了。15 镑，现金还是刷卡？',
        },
        choices: [
          {
            en: 'Card please. Keep the change — thank you!',
            zh: '刷卡。不用找了——谢谢！',
            quality: 'best',
            feedback: '支付方式+小费致谢，理发师下次见你更亲切。',
          },
          {
            en: 'Card.',
            zh: '刷卡。',
            quality: 'ok',
            feedback: '干脆；一句谢谢会让服务有个好句号。',
          },
          {
            en: 'Fifteen? Too expensive for ten minutes!',
            zh: '15 镑？十分钟的工作太贵了！',
            quality: 'weak',
            feedback: '价格含的是十年手艺不是十分钟；价目异议应当在剪前谈。',
          },
        ],
        speechTip: 'keep the change 连读 /kiːp-ðə-tʃeɪndʒ/；cash or card 连读 /kæ-ʃɔː-kɑːd/。',
      },
    ],
    completion: {
      en: 'Trim requested, clipper numbers confirmed, mirror check done — haircut anxiety officially retired.',
      zh: '修剪讲清、推剪号数确认、镜前检查完成——理发焦虑正式退休。',
    },
  },
  {
    id: 'a2-gift-shopping',
    level: 'A2',
    category: '购物',
    title: 'Choosing a Birthday Gift',
    titleZh: '挑选生日礼物',
    minutes: 6,
    intro: {
      en: 'Your host family\'s daughter turns ten this weekend. You are in a gift shop looking for something she will love.',
      zh: '寄宿家庭的小女儿这周末满十岁，你在礼品店里挑一份她会喜欢的礼物。',
    },
    roles: {
      system: { name: 'Shop Assistant', nameZh: '店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '说清对象与场合："It\'s for a ten-year-old girl."',
      '预算先说清："Around fifteen pounds."',
      '问可换货："Can she exchange it if she doesn\'t like it?"',
    ],
    keyPhrases: [
      { en: 'I\'m looking for a gift for a ten-year-old girl.', zh: '我想给十岁女孩挑礼物。' },
      { en: 'Around fifteen pounds.', zh: '大概 15 镑。' },
      { en: 'Can she exchange it if she doesn\'t like it?', zh: '她不喜欢的话能换吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Hello! Anything I can help you find?',
          zh: '您好！需要帮您找什么吗？',
        },
        choices: [
          {
            en: 'Hi! I\'m looking for a birthday gift for a ten-year-old girl — something fun but not a toy that breaks in a day.',
            zh: '你好！我想给十岁女孩挑生日礼物——好玩、但不是一天就玩坏的玩具。',
            quality: 'best',
            feedback: '对象+场合+质量要求一次说全，推荐立刻有的放矢。',
          },
          {
            en: 'Gift. Girl. Ten years.',
            zh: '礼物。女孩。十岁。',
            quality: 'ok',
            feedback: '关键词对了但太碎；一句话连起来更高效。',
          },
          {
            en: 'Something cheap. It doesn\'t matter.',
            zh: '便宜的东西。无所谓。',
            quality: 'weak',
            feedback: '"无所谓"的礼物往往真的无人喜欢；说清对象才有好推荐。',
          },
        ],
        speechTip: 'ten-year-old 读 /ˌten-jɪər-ˈəʊld/；breaks in a day 连读 /breɪks-ɪ-nə-ˈdeɪ/。',
      },
      {
        system: {
          en: 'How sweet! Is there a budget?',
          zh: '真贴心！预算大概多少？',
        },
        choices: [
          {
            en: 'Around fifteen pounds, maybe a bit more if it\'s perfect.',
            zh: '15 镑左右，如果特别合适可以稍多。',
            quality: 'best',
            feedback: '预算+弹性区间，店员能在价格带内放心推荐。',
          },
          {
            en: 'Fifteen.',
            zh: '15 镑。',
            quality: 'ok',
            feedback: '数字清楚；加个"左右"能给店员操作空间。',
          },
          {
            en: 'You choose the price. Whatever.',
            zh: '价格你定。随便。',
            quality: 'weak',
            feedback: '预算不设限容易被带到高价区；说清区间是自我保护。',
          },
        ],
        speechTip: 'budget 读 /ˈbʌ-dʒɪt/；maybe a bit more 连读 /ˈmeɪ-bi-ə-bɪt-mɔː/。',
      },
      {
        system: {
          en: 'These art sets are popular at that age — paints, brushes, a sketchbook.',
          zh: '这个年龄的孩子很喜欢这类美术套装——颜料、画笔、素描本。',
        },
        choices: [
          {
            en: 'She loves drawing! Does it include a guide book for beginners?',
            zh: '她爱画画！套装里有新手教程吗？',
            quality: 'best',
            feedback: '接住推荐并追问匹配度细节，选品立刻从"流行"升级为"合适"。',
          },
          {
            en: 'Art set. OK.',
            zh: '美术套装。行。',
            quality: 'ok',
            feedback: '接受了推荐；"她爱画画"这个信息说出来店员能选得更准。',
          },
          {
            en: 'Girl? Art? Girls like dolls!',
            zh: '女孩？美术？女孩喜欢娃娃！',
            quality: 'weak',
            feedback: '刻板印象既不准也无礼；兴趣不分性别，按她本人喜好选。',
          },
        ],
        speechTip: 'sketchbook 读 /ˈsketʃ-bʊk/；beginners 读 /bɪ-ˈɡɪ-nəz/。',
      },
      {
        system: {
          en: 'Guide book included. We also have this star projector — kids adore it.',
          zh: '教程包含在内。我们还有这个星空投影灯——孩子们特别喜欢。',
        },
        choices: [
          {
            en: 'Hmm, both are lovely. Which one would you pick for a quiet child?',
            zh: '嗯，两个都很好。如果是安静内向的孩子，你会选哪个？',
            quality: 'best',
            feedback: '请店员按孩子性格给专业意见，比独自纠结高效得多。',
          },
          {
            en: 'Which is better?',
            zh: '哪个更好？',
            quality: 'ok',
            feedback: '问了但没给参照；加上"安静的孩子"这类特征才有针对性。',
          },
          {
            en: 'Buy both! Money no problem!... wait, fifteen.',
            zh: '都买！钱不是问题！……等等，只有 15 镑。',
            quality: 'weak',
            feedback: '冲动报价再尴尬缩回；预算说到做到更体面。',
          },
        ],
        speechTip: 'projector 读 /prə-ˈdʒek-tə/；adore 读 /ə-ˈdɔː/。',
      },
      {
        system: {
          en: 'For a quiet child, the projector — cosy evenings, no mess.',
          zh: '安静的孩子选投影灯——温馨的夜晚，还不留收拾残局。',
        },
        choices: [
          {
            en: 'Perfect, the projector then. Can she exchange it if she doesn\'t like it?',
            zh: '好，就投影灯。她不喜欢的话能换吗？',
            quality: 'best',
            feedback: '采纳建议+确认退换政策，送礼的最后一道保险。',
          },
          {
            en: 'Projector. Exchange possible?',
            zh: '投影灯。能换吗？',
            quality: 'ok',
            feedback: '两个要点都到了；完整句式更自然。',
          },
          {
            en: 'You promise she likes it?',
            zh: '你保证她会喜欢？',
            quality: 'weak',
            feedback: '店员无法保证孩子的喜好；退换政策才是可靠保障。',
          },
        ],
        speechTip: 'cosy 读 /ˈkəʊ-zi/；exchange 读 /ɪks-ˈtʃeɪndʒ/。',
      },
      {
        system: {
          en: 'Thirty days with the receipt. Shall I wrap it?',
          zh: '凭小票 30 天内可换。要包装吗？',
        },
        choices: [
          {
            en: 'Please — with the blue paper. Thank you for your help!',
            zh: '要——用蓝色的纸。谢谢你的帮忙！',
            quality: 'best',
            feedback: '确认政策+具体要求+致谢，购物体验完美闭环。',
          },
          {
            en: 'Yes, wrap.',
            zh: '要包装。',
            quality: 'ok',
            feedback: '简洁；补一句致谢和颜色偏好更周到。',
          },
          {
            en: 'No wrap. No receipt. No time.',
            zh: '不包装。不要小票。没时间。',
            quality: 'weak',
            feedback: '丢了小票就丢了退换权；三个"不"里最亏的是第二个。',
          },
        ],
        speechTip: 'receipt 的 p 不发音，读 /rɪˈsiːt/；wrap 的 w 不发音，读 /ræp/。',
      },
    ],
    completion: {
      en: 'Budget set, taste matched, policy confirmed, gift wrapped — you are officially the cool guest.',
      zh: '预算明确、按性格选品、政策确认、包装完毕——你正式成为"很会送礼"的那位客人。',
    },
  },
  {
    id: 'a2-farmers-market',
    level: 'A2',
    category: '餐饮',
    title: 'Saturday Morning at the Farmers Market',
    titleZh: '周六集市买水果',
    minutes: 6,
    intro: {
      en: 'Saturday morning at the farmers market. You want fresh fruit for the week — and a bit of friendly market talk.',
      zh: '周六清晨的农夫集市。你想买一周的新鲜水果——顺便练练地道的集市英语。',
    },
    roles: {
      system: { name: 'Vendor', nameZh: '摊主' },
      user: { name: 'Shopper', nameZh: '顾客' },
    },
    tips: [
      '问价："How much for the peaches?"（桃子怎么卖？）',
      '试吃："Could I try one?"（能尝一个吗？）',
      '量大可问优惠："Any discount for two boxes?"',
    ],
    keyPhrases: [
      { en: 'How much are the peaches?', zh: '桃子怎么卖？' },
      { en: 'Could I try one?', zh: '能尝一个吗？' },
      { en: 'Any discount if I take two boxes?', zh: '买两盒有优惠吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Morning! Sweetest peaches of the season — come and try!',
          zh: '早上好！本季最甜的桃子——来尝尝！',
        },
        choices: [
          {
            en: 'Morning! How much are the peaches?',
            zh: '早上好！桃子怎么卖？',
            quality: 'best',
            feedback: '热情回应+直接问价，摊主最爱这种爽快顾客。',
          },
          {
            en: 'Peach. How much?',
            zh: '桃。多少钱？',
            quality: 'ok',
            feedback: '问价到位；复数 peaches 说全更自然。',
          },
          {
            en: 'Free sample! Give! Give!',
            zh: '免费试吃！给！给！',
            quality: 'weak',
            feedback: '试吃要请求不要命令；摊主递上来的是好意不是义务。',
          },
        ],
        speechTip: 'peaches 读 /ˈpiː-tʃɪz/；sweetest 读 /ˈwiː-tɪst/（/sw/ 连读弱化）。',
      },
      {
        system: {
          en: 'Five a box, or three for the small basket.',
          zh: '一盒 5 镑，小篮 3 镑。',
        },
        choices: [
          {
            en: 'Could I try one first? I don\'t want them too soft.',
            zh: '能先尝一个吗？我不想要太软的。',
            quality: 'best',
            feedback: '礼貌请求试吃+说明挑选标准，买得放心。',
          },
          {
            en: 'Can try?',
            zh: '能尝吗？',
            quality: 'ok',
            feedback: '请求成立；补一句挑选标准摊主会帮你挑。',
          },
          {
            en: 'Five? Robbery! Next shop!',
            zh: '5 镑？抢钱！去下一家！',
            quality: 'weak',
            feedback: '农夫市集定价含人工与品质；嫌贵可以微笑离开，不必指控。',
          },
        ],
        speechTip: 'soft 读 /sɒft/；robbery 读 /ˈrɒ-bə-ri/。',
      },
      {
        system: {
          en: 'Go ahead — that\'s what they\'re for. Ripe but firm.',
          zh: '来——就是给人尝的。熟了但还硬实。',
        },
        choices: [
          {
            en: 'Mm, sweet and firm. I\'ll take a box — and those plums, how much?',
            zh: '嗯，又甜又脆。来一盒——那些李子怎么卖？',
            quality: 'best',
            feedback: '反馈口感+成交+连带提问，集市英语一气呵成。',
          },
          {
            en: 'Sweet. One box.',
            zh: '甜。来一盒。',
            quality: 'ok',
            feedback: '成交干脆；表达"为什么买"（又甜又脆）摊主听着更有成就感。',
          },
          {
            en: 'Only try. No buy. Bye.',
            zh: '只尝。不买。拜。',
            quality: 'weak',
            feedback: '尝了不买也不失礼，但连招呼都不打地走开很尴尬；"我再逛逛，可能回来"是礼貌退场。',
          },
        ],
        speechTip: 'ripe 读 /raɪp/；plums 读 /plʌmz/。',
      },
      {
        system: {
          en: 'Plums are four a box. Take peaches and plums — seven for both.',
          zh: '李子一盒 4 镑。桃子加李子——两样 7 镑。',
        },
        choices: [
          {
            en: 'Seven for both — deal! Any discount if I come back every Saturday?',
            zh: '两样 7 镑——成交！每周六都来的话有优惠吗？',
            quality: 'best',
            feedback: '当场成交+探问回头客优惠，从一次性买家升级为熟客。',
          },
          {
            en: 'Seven. OK.',
            zh: '7 镑。行。',
            quality: 'ok',
            feedback: '成交利落；问问常客优惠不吃亏。',
          },
          {
            en: 'Lower! Or I shout!',
            zh: '便宜点！不然我喊了！',
            quality: 'weak',
            feedback: '威胁式砍价在集市同样难看；"常客优惠"是更聪明的杠杆。',
          },
        ],
        speechTip: 'deal 读 /diːl/；discount 读 /ˈdɪs-kaʊnt/。',
      },
      {
        system: {
          en: 'For a weekly regular — you get the loyalty card, every sixth box free.',
          zh: '给常客的——这是会员卡，每买六盒送一盒。',
        },
        choices: [
          {
            en: 'A card that gives free fruit? You\'ve earned a loyal customer.',
            zh: '能送水果的卡？你这常客我当定了。',
            quality: 'best',
            feedback: '幽默接梗+承诺回头，摊主从此记住你。',
          },
          {
            en: 'Good idea. Card.',
            zh: '好主意。卡。',
            quality: 'ok',
            feedback: '接受了会员卡；一句玩笑话能让市集人情味更浓。',
          },
          {
            en: 'Card? More plastic. I hate cards.',
            zh: '卡？又是塑料卡。我讨厌卡。',
            quality: 'weak',
            feedback: '白送的优惠拒绝掉很可惜；不喜欢可以只收卡不打卡。',
          },
        ],
        speechTip: 'loyalty card 连读 /ˈlɔɪ-əl-ti-kɑːd/；earned 读 /ɜːnd/。',
      },
      {
        system: {
          en: 'See you Saturday, then! Keep the card in your wallet.',
          zh: '那就周六见！卡收在钱包里。',
        },
        choices: [
          {
            en: 'See you Saturday — thanks, and have a good market!',
            zh: '周六见——谢谢，祝今天生意兴隆！',
            quality: 'best',
            feedback: '确认再会+祝生意兴隆，集市英语最地道的一句收尾。',
          },
          {
            en: 'OK. Bye.',
            zh: '好。拜。',
            quality: 'ok',
            feedback: '简短合格；"周六见"说回来更显熟络。',
          },
          {
            en: 'If peaches are bad next time, I return all!',
            zh: '下次桃子不好，我全退！',
            quality: 'weak',
            feedback: '还没买就预告退货；好水果配好态度，先尝后买没这烦恼。',
          },
        ],
        speechTip: 'wallet 读 /ˈwɒ-lɪt/；have a good market 读 /həv-ə-ɡʊd-ˈmɑː-kɪt/。',
      },
    ],
    completion: {
      en: 'Prices asked, peaches tasted, loyalty earned — market English is the sweetest kind.',
      zh: '价格问明、桃子尝过、熟客身份到手——集市英语是最甜的一种。',
    },
  },
  {
    id: 'a2-parcel-pickup',
    level: 'A2',
    category: '生活',
    title: 'Collecting a Parcel at the Pickup Point',
    titleZh: '快递代收点取件',
    minutes: 5,
    intro: {
      en: 'Your parcel could not be delivered, so it waits at the corner collection point. You have the collection code on your phone.',
      zh: '你的包裹没能派送成功，正躺在街角代收点。取件码就在你手机里。',
    },
    roles: {
      system: { name: 'Shop Keeper', nameZh: '代收点店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '出示取件码最直接："Here\'s the collection code — C-H-4-8-2."',
      '核名配合核对："Li Wen — L-I, W-E-N."（姓名逐字母拼）',
      '当面验货再离店：破损当场登记最有效。',
    ],
    keyPhrases: [
      { en: 'I have a collection code for a parcel.', zh: '我有一个包裹的取件码。' },
      { en: 'Here\'s the code on my phone.', zh: '取件码在我手机上。' },
      { en: 'Could I check it here before I go?', zh: '走之前能在这里验一下吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Morning! Collection or posting?',
          zh: '早上好！取件还是寄件？',
        },
        choices: [
          {
            en: 'Collection — here\'s the code on my phone: C-H-4-8-2.',
            zh: '取件——这是手机上的取件码：C-H-4-8-2。',
            quality: 'best',
            feedback: '开门见山给码，字母逐个报清，店员一步到位找到包裹。',
          },
          {
            en: 'I take a parcel. Code here... somewhere.',
            zh: '我来取包裹。码在……某个地方。',
            quality: 'ok',
            feedback: '意思对了但翻手机；出发前把取件码设成置顶最省事。',
          },
          {
            en: 'Find my parcel. It must be here!',
            zh: '找到我的包裹。一定在这里！',
            quality: 'weak',
            feedback: '没有取件码的仓库翻找全靠运气；命令式开场更让店员无从下手。',
          },
        ],
        speechTip: 'collection code 连读 /kə-ˈlek-ʃən-kəʊd/；parcel 读 /ˈpɑː-səl/。',
      },
      {
        system: {
          en: 'C-H-4-8-2... yes, here it is. Can I just check your name?',
          zh: 'C-H-4-8-2……有了，在这儿。能核对一下您的姓名吗？',
        },
        choices: [
          {
            en: 'Li Wen — L-I, W-E-N. It\'s spelled on the label too.',
            zh: '李文——L-I，W-E-N。面单上也有拼写。',
            quality: 'best',
            feedback: '主动逐字母拼写+提示面单，核名环节零摩擦。',
          },
          {
            en: 'Li Wen.',
            zh: '李文。',
            quality: 'ok',
            feedback: '回答正确；多拼一遍字母能避免同音姓的误会。',
          },
          {
            en: 'Doesn\'t matter! The code is enough!',
            zh: '不重要！有码就够了！',
            quality: 'weak',
            feedback: '姓名核对是防冒领的硬规则；发脾气核不过去。',
          },
        ],
        speechTip: 'label 读 /ˈleɪ-bəl/；spelled 读 /speld/。',
      },
      {
        system: {
          en: 'Thanks — matches the label. Sign here, please.',
          zh: '谢谢——与面单一致。请在这里签字。',
        },
        choices: [
          {
            en: 'Done. Could I open it here? I want to check it\'s not damaged.',
            zh: '签好了。能在这里拆开吗？我想确认没有破损。',
            quality: 'best',
            feedback: '当面开箱验货，有问题当场登记，离店后维权难十倍。',
          },
          {
            en: 'OK, signing.',
            zh: '好，签。',
            quality: 'ok',
            feedback: '签字利落；易碎品最好还是当场开箱看一眼。',
          },
          {
            en: 'No signing! I don\'t share my signature!',
            zh: '不签！我不随便给人签名！',
            quality: 'weak',
            feedback: '签收是取件流程的一部分；拒签等于拒收自己的包裹。',
          },
        ],
        speechTip: 'damaged 读 /ˈdæ-mɪ-dʒd/；sign here 连读 /saɪn-ˈhɪə/。',
      },
      {
        system: {
          en: 'Of course — take a look... any damage?',
          zh: '当然——您看看……有破损吗？',
        },
        choices: [
          {
            en: 'Corners are fine, tape intact — all good. Thanks!',
            zh: '边角完好，胶带完整——没问题。谢谢！',
            quality: 'best',
            feedback: '按部位快速检查并给结论，验货十秒搞定。',
          },
          {
            en: 'Looks OK, I think.',
            zh: '看着还行，我觉得。',
            quality: 'ok',
            feedback: '\"我觉得\"不如\"边角和胶带都完好\"这样的具体结论。',
          },
          {
            en: 'Why do I check? If it\'s broken, that\'s your problem!',
            zh: '为什么要检查？碎了就是你们的问题！',
            quality: 'weak',
            feedback: '当面不验、离店索赔，举证全在你自己；责任划分就是这么定的。',
          },
        ],
        speechTip: 'corners 读 /ˈkɔː-nəz/；tape intact 连读 /teɪp-ɪn-ˈtækt/。',
      },
      {
        system: {
          en: 'Great. Anything else? We also take returns.',
          zh: '很好。还需要别的吗？我们这里也能办退件。',
        },
        choices: [
          {
            en: 'Not today — but good to know you take returns. See you next parcel!',
            zh: '今天不用——不过知道能办退件真好。下个包裹见！',
            quality: 'best',
            feedback: '接住有用信息+友好收尾，代收点从此变成你的固定据点。',
          },
          {
            en: 'No, thanks. Bye.',
            zh: '不用了，谢谢。拜。',
            quality: 'ok',
            feedback: '礼貌收尾；退件功能记下来以后用得上。',
          },
          {
            en: 'Returns? That\'s the shop\'s job, not yours!',
            zh: '退件？那是商家的事，轮不到你们！',
            quality: 'weak',
            feedback: '对方在免费提供便利，被你当成了多管闲事；好意不该被怼。',
          },
        ],
        speechTip: 'returns 读 /rɪ-ˈtɜːnz/；next parcel 连读 /nekst-ˈpɑː-səl/。',
      },
      {
        system: {
          en: 'See you! Mind the step on your way out.',
          zh: '回见！出门留意台阶。',
        },
        choices: [
          {
            en: 'Thanks for the quick service — have a good day!',
            zh: '谢谢你们这么快——祝生意兴隆！',
            quality: 'best',
            feedback: '感谢+祝福，取件以微笑结束。',
          },
          {
            en: 'Thanks. Bye!',
            zh: '谢谢。拜！',
            quality: 'ok',
            feedback: '简洁自然；台阶提醒别忘，出门看脚下。',
          },
          {
            en: 'The step? Fix your floor!',
            zh: '台阶？把你们地板修修！',
            quality: 'weak',
            feedback: '善意的提醒换来一句指责；下次取件气氛可想而知。',
          },
        ],
        speechTip: 'on your way out 连读 /ɒn-jɔː-ˈweɪ-aʊt/；step 读 /step/。',
      },
    ],
    completion: {
      en: 'Code shown, name matched, parcel checked, friendly exit — pickup points hold no more secrets for you.',
      zh: '码给对了、名核过了、包裹验完、微笑离店——代收点从此对你没有秘密。',
    },
  },
  {
    id: 'a2-laundry-drop',
    level: 'A2',
    category: '服务',
    title: 'Dropping Off a Winter Coat',
    titleZh: '洗衣店送洗冬装',
    minutes: 5,
    intro: {
      en: 'Your winter coat came back from a camping trip with mud on the sleeves. You drop it at the laundrette on the high street.',
      zh: '冬装外套露营回来袖子上全是泥。你把它送到大街上的洗衣店。',
    },
    roles: {
      system: { name: 'Laundry Assistant', nameZh: '洗衣店店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '衣物+污渍一次说清："It\'s a down jacket — mud on the sleeves."',
      '取件时间与价格一起确认。',
      '取件凭据保管好，凭票取衣。',
    ],
    keyPhrases: [
      { en: 'I\'d like this coat dry-cleaned.', zh: '这件外套要干洗。' },
      { en: 'When will it be ready?', zh: '什么时候能取？' },
      { en: 'It has mud stains on the sleeves.', zh: '袖子上有泥渍。' },
    ],
    turns: [
      {
        system: {
          en: 'Hello! What are we cleaning today?',
          zh: '您好！今天洗什么？',
        },
        choices: [
          {
            en: 'This down jacket — dry-clean, please. It came back from camping with mud on the sleeves.',
            zh: '这件羽绒服——干洗。露营回来袖子上全是泥。',
            quality: 'best',
            feedback: '衣物类型+污渍位置+来龙去脉一次讲全，预处理有的放矢。',
          },
          {
            en: 'Wash this jacket, please.',
            zh: '洗这件外套。',
            quality: 'ok',
            feedback: '诉求简单明确；污渍在哪、什么污渍没说，处理效果打折。',
          },
          {
            en: 'Make it clean. All of it.',
            zh: '洗干净。全都洗干净。',
            quality: 'weak',
            feedback: '没有衣况说明的\"全洗干净\"无从执行；干洗水洗也不清楚。',
          },
        ],
        speechTip: 'down jacket 连读 /daʊn-ˈdʒæ-kɪt/；sleeves 读 /sliːvz/。',
      },
      {
        system: {
          en: 'Down jackets are 9 here. The mud may need a pre-treatment — no extra charge.',
          zh: '羽绒服干洗 9 镑。泥渍可能需要预处理——不额外收费。',
        },
        choices: [
          {
            en: 'Pre-treatment sounds good — when will it be ready?',
            zh: '预处理没问题——什么时候能取？',
            quality: 'best',
            feedback: '接受专业建议+确认取件时间，流程一次走完。',
          },
          {
            en: 'OK, and it\'s ready when?',
            zh: '好，那什么时候好？',
            quality: 'ok',
            feedback: '问了时间但没接预处理；泥渍不处理洗不干净。',
          },
          {
            en: 'Nine?! My neighbour does it for three!',
            zh: '9 镑？我邻居只要 3 镑！',
            quality: 'weak',
            feedback: '家用洗衣机洗不了干洗标准；比价比错了参照系。',
          },
        ],
        speechTip: 'pre-treatment 读 /priː-ˈtriːt-mənt/；extra charge 读 /ˈek-strə-tʃɑːdʒ/。',
      },
      {
        system: {
          en: 'Thursday afternoon. Do you want a carry bag for the trip home?',
          zh: '周四下午。回家路上要个手提袋吗？',
        },
        choices: [
          {
            en: 'Yes, please — and I\'ll keep the receipt in case of any issue.',
            zh: '要——收据我会留着，万一有问题好出示。',
            quality: 'best',
            feedback: '接受袋子+主动保管凭据，售后通道提前打通。',
          },
          {
            en: 'Yes, a bag.',
            zh: '要个袋子。',
            quality: 'ok',
            feedback: '袋子要了；收据是取衣凭证，别忘了拿。',
          },
          {
            en: 'Bags cost extra? Then no!',
            zh: '袋子要钱？那不要了！',
            quality: 'weak',
            feedback: '猜价格再发脾气；先问一句\"袋子收费吗\"就不会误会。',
          },
        ],
        speechTip: 'receipt 的 p 不发音，读 /rɪ-ˈsiːt/；carry bag 读 /ˈkæ-ri-bæɡ/。',
      },
      {
        system: {
          en: 'Bag\'s free with every order. Name and phone for the ticket?',
          zh: '袋子每单免费。登记姓名和电话出取件单？',
        },
        choices: [
          {
            en: 'Li Wen, 07700 900123 — text me if it\'s ready early.',
            zh: '李文，07700 900123——提前好的话发短信给我。',
            quality: 'best',
            feedback: '姓名电话给全+约好通知方式，取衣零等待。',
          },
          {
            en: 'Li Wen. Phone is on the form.',
            zh: '李文。电话在单子上。',
            quality: 'ok',
            feedback: '登记了但没说通知偏好；\"提前好发短信\"很实用。',
          },
          {
            en: 'Don\'t need a ticket. You remember me, right?',
            zh: '不用取件单。你记得我，对吧？',
            quality: 'weak',
            feedback: '店员每天接几十单；没有凭据取衣全靠赌。',
          },
        ],
        speechTip: 'ready early 连读 /ˈre-di-ˈɜː-li/；ticket（取件单）读 /ˈtɪ-kɪt/。',
      },
      {
        system: {
          en: 'All set — ticket 042, ready Thursday after two.',
          zh: '办好了——取件单 042，周四两点后可取。',
        },
        choices: [
          {
            en: 'Ticket 042, Thursday after two. What are your opening hours that day?',
            zh: '取件单 042，周四两点后。那天营业到几点？',
            quality: 'best',
            feedback: '复述单号时间+确认营业时间，取件当天不跑空。',
          },
          {
            en: 'OK, Thursday.',
            zh: '好，周四。',
            quality: 'ok',
            feedback: '记下了日子；营业时间没问，白跑一趟就亏了。',
          },
          {
            en: 'If it shrinks, you buy me a new one!',
            zh: '缩水了你们赔我一件新的！',
            quality: 'weak',
            feedback: '还没洗就预告索赔；正规店的赔付规则写在票据上，按规则走。',
          },
        ],
        speechTip: 'opening hours 连读 /ˈəʊ-pə-nɪŋ-ˈaʊ-əz/；shrinks 读 /ʃrɪŋks/。',
      },
      {
        system: {
          en: 'Nine to six every day. See you Thursday!',
          zh: '每天 9 点到 6 点。周四见！',
        },
        choices: [
          {
            en: 'Perfect — see you Thursday, and thanks for the pre-treatment tip!',
            zh: '太好了——周四见，谢谢你讲预处理！',
            quality: 'best',
            feedback: '确认时间+感谢专业建议，送洗收尾舒舒服服。',
          },
          {
            en: 'Bye!',
            zh: '拜！',
            quality: 'ok',
            feedback: '简短自然；周四带好取件单 042。',
          },
          {
            en: 'You better not lose it!',
            zh: '你最好别弄丢了！',
            quality: 'weak',
            feedback: '威胁式收尾没有意义；单据在手、电话在册，双方都有保障。',
          },
        ],
        speechTip: 'tip（建议）读 /tɪp/；Thursday 读 /ˈθɜːz-deɪ/。',
      },
    ],
    completion: {
      en: 'Stains declared, price clear, ticket in pocket — the coat returns cleaner than the campfire found it.',
      zh: '污渍报明、价格清楚、取件单在手——外套会比篝火见到它时更干净。',
    },
  },
  {
    id: 'a2-transit-card',
    level: 'A2',
    category: '出行',
    title: 'Topping Up at the Metro Kiosk',
    titleZh: '地铁亭充值公交卡',
    minutes: 5,
    intro: {
      en: 'Your bus pass runs out today. At the metro kiosk you want to top up — and check if the weekly pass is better.',
      zh: '你的公交卡今天到期。在地铁服务亭充值——顺便看看周票是不是更划算。',
    },
    roles: {
      system: { name: 'Kiosk Staff', nameZh: '服务亭工作人员' },
      user: { name: 'Passenger', nameZh: '乘客' },
    },
    tips: [
      '充值报金额："Ten pounds, please."',
      '通勤族算笔账：周票可能比单次充值划算。',
      '小票留好，余额随时可查。',
    ],
    keyPhrases: [
      { en: 'I\'d like to top up my card, please.', zh: '我要给卡充值。' },
      { en: 'Is the weekly pass cheaper for me?', zh: '周票对我来说更便宜吗？' },
      { en: 'Could I have a receipt?', zh: '能给我张小票吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Top-up or new card?',
          zh: '充值还是办新卡？',
        },
        choices: [
          {
            en: 'Top-up, please — ten pounds. Also, is the weekly pass cheaper if I ride twice a day?',
            zh: '充值——充 10 镑。另外，一天坐两趟的话周票更便宜吗？',
            quality: 'best',
            feedback: '充值金额+算账请求一起提，工作人员能直接给出最优方案。',
          },
          {
            en: 'Top up. Ten pounds.',
            zh: '充值。10 镑。',
            quality: 'ok',
            feedback: '充值干脆；通勤族的省钱问题没问，可能白花好几镑。',
          },
          {
            en: 'Money in! Quick!',
            zh: '充钱！快点！',
            quality: 'weak',
            feedback: '没有金额的\"充钱\"没法执行；排队时越催越慢。',
          },
        ],
        speechTip: 'top up 连读 /tɒ-pʌp/；weekly pass 连读 /ˈwiː-kli-pɑːs/。',
      },
      {
        system: {
          en: 'Ten pounds done. Twice a day, five days a week — the weekly at 22 saves you about 8.',
          zh: '10 镑充好了。每天两趟、每周五天——22 镑的周票能省 8 镑左右。',
        },
        choices: [
          {
            en: 'Then the weekly, please — same card?',
            zh: '那就办周票——还是用这张卡吗？',
            quality: 'best',
            feedback: '听完测算立刻决策+确认载体，一趟办成两件事。',
          },
          {
            en: 'OK, weekly... maybe. Is it active now?',
            zh: '好，周票……也许吧。现在生效吗？',
            quality: 'ok',
            feedback: '决策犹豫了半拍；\"maybe\" 会让办理流程卡住。',
          },
          {
            en: '22?! Highway robbery!',
            zh: '22 镑？！明抢！',
            quality: 'weak',
            feedback: '帮您省 8 镑的方案被骂成抢劫；先听完整笔账再表态。',
          },
        ],
        speechTip: 'saves you about 连读 /seɪvz-ju-ə-ˈbaʊt/；active 读 /ˈæk-tɪv/。',
      },
      {
        system: {
          en: 'Same card — one tap and it\'s active until Sunday.',
          zh: '同一张卡——刷一下就生效，用到周日。',
        },
        choices: [
          {
            en: 'Until Sunday midnight, or Sunday morning?',
            zh: '到周日午夜，还是周日早上？',
            quality: 'best',
            feedback: '生效边界问清，周日晚班机还是周早回家，差别就在这一问。',
          },
          {
            en: 'Good. And the receipt?',
            zh: '好。小票呢？',
            quality: 'ok',
            feedback: '要小票的习惯很好；有效期边界也值得确认一句。',
          },
          {
            en: 'Tap tap tap, done? You people and your technology!',
            zh: '刷刷刷，完事了？你们这些人和你们的技术！',
            quality: 'weak',
            feedback: '对技术发牢骚改变不了任何流程；问清规则才是正经事。',
          },
        ],
        speechTip: 'midnight 读 /ˈmɪd-naɪt/；until 读 /ən-ˈtɪl/。',
      },
      {
        system: {
          en: 'Sunday end of service — you\'re covered for the last late bus. Receipt?',
          zh: '到周日末班车结束——最后一班夜车也覆盖。要小票吗？',
        },
        choices: [
          {
            en: 'Yes, please — and can I check my balance on the machines by the gate?',
            zh: '要——闸机那边的机器能查余额吗？',
            quality: 'best',
            feedback: '小票+自助查询渠道一起搞定，以后不用每次问人。',
          },
          {
            en: 'Yes, receipt.',
            zh: '要，小票。',
            quality: 'ok',
            feedback: '小票到手；\"在哪能自查余额\"再问一句更省心。',
          },
          {
            en: 'Paper? Trees! No receipt!',
            zh: '纸？环保！不要小票！',
            quality: 'weak',
            feedback: '环保情怀不能替你核对余额；小票十秒，纠纷一小时。',
          },
        ],
        speechTip: 'end of service 连读 /end-əv-ˈsɜː-vɪs/；balance 读 /ˈbæ-ləns/。',
      },
      {
        system: {
          en: 'Balance shows on the yellow reader at every gate. Here\'s your receipt.',
          zh: '余额在每个闸口的黄色读卡器上显示。这是小票。',
        },
        choices: [
          {
            en: 'Yellow reader at the gates — got it. Thanks for explaining!',
            zh: '闸口的黄色读卡器——记住了。谢谢讲解！',
            quality: 'best',
            feedback: '复述要点+致谢，充值之旅满载而归。',
          },
          {
            en: 'Thanks.',
            zh: '谢谢。',
            quality: 'ok',
            feedback: '简洁有礼；黄色读卡器这个细节复述一遍更牢。',
          },
          {
            en: 'Yellow? Blue? Whatever, I\'ll ask the driver every time!',
            zh: '黄色？蓝色？随便，我每次问司机好了！',
            quality: 'weak',
            feedback: '放弃理解规则，把麻烦转嫁给司机；明明一句话就记住了。',
          },
        ],
        speechTip: 'reader 读 /ˈriː-də/；at the gates 连读 /ət-ðə-ˈɡeɪts/。',
      },
      {
        system: {
          en: 'Happy travels! The 43 bus is your fastest link to the centre.',
          zh: '一路顺风！43 路是去市中心最快的线路。',
        },
        choices: [
          {
            en: 'The 43 — noted! Thanks, have a good one!',
            zh: '43 路——记下了！谢谢，祝顺利！',
            quality: 'best',
            feedback: '接住额外信息+祝福收尾，服务亭的好感度拉满。',
          },
          {
            en: 'OK, thanks. Bye.',
            zh: '好，谢谢。拜。',
            quality: 'ok',
            feedback: '礼貌合格；把\"43 路\"说回来更显用心。',
          },
          {
            en: 'I know my buses better than you!',
            zh: '我比你懂公交！',
            quality: 'weak',
            feedback: '免费的路况情报被怼了回去；好意领受不花一分钱。',
          },
        ],
        speechTip: 'have a good one 读 /həv-ə-ɡʊd-ˈwʌn/；link to the centre 连读 /lɪŋk-tə-ðə-ˈsen-tə/。',
      },
    ],
    completion: {
      en: 'Ten topped, weekly unlocked, receipt in pocket — the city bus system just became your friend.',
      zh: '10 镑充好、周票解锁、小票揣兜——城市公交系统刚刚成为你的朋友。',
    },
  },
  {
    id: 'a2-bike-shop',
    level: 'A2',
    category: '购物',
    title: 'Buying Your First City Bike',
    titleZh: '买第一辆城市自行车',
    minutes: 6,
    intro: {
      en: 'You want a simple bike for short city rides — the shop, the market, the park. The assistant asks a few questions first.',
      zh: '你想买辆简单的自行车在城里短途骑——去商店、集市、公园。店员先问了几个问题。',
    },
    roles: {
      system: { name: 'Shop Assistant', nameZh: '车行店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '用途+预算先说："City rides, under two hundred pounds."',
      '试骑是权利："Could I take a test ride?"（能试骑吗？）',
      '问保修与首月调校，购车不踩坑。',
    ],
    keyPhrases: [
      { en: 'I need a bike for short city rides.', zh: '我需要一辆市区短途骑的车。' },
      { en: 'Could I take a test ride?', zh: '我能试骑一下吗？' },
      { en: 'Is a tune-up included?', zh: '包含首次调校吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome! Riding for fun, commuting, or sport?',
          zh: '欢迎！骑行是为了休闲、通勤还是运动？',
        },
        choices: [
          {
            en: 'Short city rides — the shop, the market, maybe the park. Budget around two hundred.',
            zh: '市区短途——去商店、集市，可能去公园。预算 200 镑左右。',
            quality: 'best',
            feedback: '用途+场景+预算三个条件齐备，推荐立刻聚焦。',
          },
          {
            en: 'City. How much is a bike?',
            zh: '城市。自行车多少钱？',
            quality: 'ok',
            feedback: '方向对但没有预算和场景；推荐范围收不窄。',
          },
          {
            en: 'The fastest bike you have! Money is no object!',
            zh: '你们最快的车！钱不是问题！',
            quality: 'weak',
            feedback: '城市短途买竞速车纯属错配；先想清楚去哪骑。',
          },
        ],
        speechTip: 'budget 读 /ˈbʌ-dʒɪt/；commuting 读 /kə-ˈmjuː-tɪŋ/。',
      },
      {
        system: {
          en: 'Then a city hybrid. We have two at 180 and 220 — the 180 suits your budget.',
          zh: '那就是城市通勤混合款。有两辆，180 和 220——180 那辆符合你的预算。',
        },
        choices: [
          {
            en: 'Show me the 180 one — what\'s different from the 220?',
            zh: '给我看 180 那辆——它和 220 差在哪？',
            quality: 'best',
            feedback: '按预算锁定+追问差异，买得明白才不后悔。',
          },
          {
            en: 'OK, show me the cheaper.',
            zh: '好，看便宜的那辆。',
            quality: 'ok',
            feedback: '决策快；两辆的差别问一句，值不值一目了然。',
          },
          {
            en: 'The cheapest on the wall. Don\'t explain.',
            zh: '墙上最便宜的。不用解释。',
            quality: 'weak',
            feedback: '拒绝了解差异，最容易买到不合适的车；解释是免费的。',
          },
        ],
        speechTip: 'hybrid 读 /ˈhaɪ-brɪd/；different from 读 /ˈdɪ-frent-frəm/。',
      },
      {
        system: {
          en: 'The 220 has lighter wheels and a better saddle — nice, but not necessary for short rides.',
          zh: '220 那辆轮组更轻、坐垫更好——不错，但短途骑行并非必需。',
        },
        choices: [
          {
            en: 'Short rides it is. Could I take a test ride round the block?',
            zh: '那就短途款。能绕街区试骑一圈吗？',
            quality: 'best',
            feedback: '决策讲清理由+行使试骑权利，购车流程标准动作。',
          },
          {
            en: 'Fine, the 180.',
            zh: '行，就 180。',
            quality: 'ok',
            feedback: '接受推荐；不试骑就掏钱，坐垫合不合身全凭运气。',
          },
          {
            en: 'Who needs test rides? Bikes are bikes!',
            zh: '谁要试骑？自行车不都一样！',
            quality: 'weak',
            feedback: '车架尺寸、刹车手感差异很大；\"都一样\"的人常常退货。',
          },
        ],
        speechTip: 'saddle 读 /ˈsæ-dəl/；round the block 连读 /raʊnd-ðə-blɒk/。',
      },
      {
        system: {
          en: 'Of course — helmet on, five minutes. Mind the tram rails outside.',
          zh: '当然——戴上头盔，骑五分钟。小心外面的电车轨道。',
        },
        choices: [
          {
            en: 'Feels light and the brakes bite well. Does it come with lights?',
            zh: '骑感很轻，刹车也很跟手。带车灯吗？',
            quality: 'best',
            feedback: '反馈试骑感受+追问安全配置，试骑价值全额兑现。',
          },
          {
            en: 'It\'s fine. I\'ll take it.',
            zh: '还行。我要了。',
            quality: 'ok',
            feedback: '决定快；说清\"哪里好\"（轻、刹车灵）下次换车更有参照。',
          },
          {
            en: 'Too slow! Can you make it faster?!',
            zh: '太慢了！能让它快一点吗？！',
            quality: 'weak',
            feedback: '城市通勤车的速度上限是设计好的；要快去看公路车，价格另算。',
          },
        ],
        speechTip: 'brakes 读 /breɪks/；tram rails 连读 /træm-ˈreɪlz/。',
      },
      {
        system: {
          en: 'Front and rear lights included, plus a free tune-up after your first month.',
          zh: '前后车灯都含，购车满一个月还送一次免费调校。',
        },
        choices: [
          {
            en: 'A free tune-up after a month — that\'s a deal. Can you adjust the saddle height now?',
            zh: '一个月后免费调校——成交。现在能调一下坐垫高度吗？',
            quality: 'best',
            feedback: '确认权益+当场调试，提车即可舒适上路。',
          },
          {
            en: 'Good. Wrap it up.',
            zh: '好。包起来吧。',
            quality: 'ok',
            feedback: '成交利落；坐垫高度这种小事当场解决更省心。',
          },
          {
            en: 'Tune-up? I fix things with duct tape!',
            zh: '调校？我用胶带修东西！',
            quality: 'weak',
            feedback: '白送的调校都拒绝，刹车偏了再想起就晚了；玩笑要分场合。',
          },
        ],
        speechTip: 'tune-up 读 /ˈtjuːn-ʌp/；saddle height 连读 /ˈsæ-dəl-haɪt/。',
      },
      {
        system: {
          en: 'Saddle set for your height. Enjoy the new wheels — ring the bell twice if you pass the shop!',
          zh: '坐垫按你的身高调好了。新座驾愉快——路过店门口按两声铃！',
        },
        choices: [
          {
            en: 'Two rings for you then — thanks for all the patient advice!',
            zh: '那我一定按两声——谢谢你这么耐心的讲解！',
            quality: 'best',
            feedback: '接住玩笑+致谢，买车变成一段愉快的开始。',
          },
          {
            en: 'Thanks. Bye!',
            zh: '谢谢。拜！',
            quality: 'ok',
            feedback: '简短自然；一个月后记得回来做免费调校。',
          },
          {
            en: 'If it squeaks next week, I return it!',
            zh: '下周要是有异响，我就退货！',
            quality: 'weak',
            feedback: '还没出门先立规矩；异响属于免费调校范围，按流程来就好。',
          },
        ],
        speechTip: 'wheels 读 /wiːlz/；ring the bell 连读 /rɪŋ-ðə-bel/。',
      },
    ],
    completion: {
      en: 'Use case clear, budget respected, test ride taken, tune-up booked — city riding starts on the right saddle.',
      zh: '用途明确、预算守住、试骑到位、调校预约——城市骑行从合适的坐垫开始。',
    },
  },
  {
    id: 'a2-volunteer-signup',
    level: 'A2',
    category: '社区',
    title: 'Signing Up at the Community Garden',
    titleZh: '社区花园志愿者报名',
    minutes: 5,
    intro: {
      en: 'The community garden is looking for weekend volunteers. You stop by their table at the neighbourhood fair.',
      zh: '社区花园在招周末志愿者。你在社区集市上路过他们的摊位。',
    },
    roles: {
      system: { name: 'Coordinator', nameZh: '组织者' },
      user: { name: 'Resident', nameZh: '居民' },
    },
    tips: [
      '介绍自己带一句特长："I can do watering and simple digging."',
      '问时间与频次："How often do you meet?"',
      '首次参加问培训："Is there any training first?"',
    ],
    keyPhrases: [
      { en: 'I\'d like to volunteer at the garden.', zh: '我想去花园做志愿者。' },
      { en: 'How often do you meet?', zh: '你们多久活动一次？' },
      { en: 'Do I need any training first?', zh: '参加前需要培训吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Hi! Interested in the community garden?',
          zh: '你好！对社区花园感兴趣吗？',
        },
        choices: [
          {
            en: 'Yes — I live two streets away and I\'d like to help on weekends. What kind of tasks do volunteers do?',
            zh: '感兴趣——我住两条街外，周末想帮忙。志愿者都做些什么？',
            quality: 'best',
            feedback: '住址拉近距离+主动询问任务，报名立刻进入正题。',
          },
          {
            en: 'Yes. How to join?',
            zh: '感兴趣。怎么加入？',
            quality: 'ok',
            feedback: '意向明确；说说你自己住哪、能帮什么，对方好安排。',
          },
          {
            en: 'I want a free allotment. Volunteering is just the price, right?',
            zh: '我想要块免费地块。做志愿者就是付的门票吧？',
            quality: 'weak',
            feedback: '把志愿当交易，心态一开始就不对；志同道合才走得远。',
          },
        ],
        speechTip: 'volunteer 读 /ˌvɒ-lən-ˈtɪə/；allotment 读 /ə-ˈlɒt-mənt/。',
      },
      {
        system: {
          en: 'Watering, weeding, planting — and this month, building raised beds.',
          zh: '浇水、除草、种植——这个月还要搭高架苗床。',
        },
        choices: [
          {
            en: 'Watering and planting suit me. How often do you meet?',
            zh: '浇水和种植适合我。你们多久活动一次？',
            quality: 'best',
            feedback: '按特长认领任务+确认频次，双向匹配高效。',
          },
          {
            en: 'OK. When?',
            zh: '好。什么时候？',
            quality: 'ok',
            feedback: '问了时间但没挑任务；先说能做什么，安排更顺。',
          },
          {
            en: 'Building? I only do sitting jobs!',
            zh: '搭架子？我只做坐着干的活！',
            quality: 'weak',
            feedback: '园艺活需要的是搭把手不是挑工种；从简单的开始也无妨，别先推。',
          },
        ],
        speechTip: 'weeding 读 /ˈwiː-dɪŋ/；raised beds 连读 /reɪzd-bedz/。',
      },
      {
        system: {
          en: 'Saturday mornings, nine to eleven — come when you can, no minimum hours.',
          zh: '周六早上 9 点到 11 点——有空就来，没有最低时长要求。',
        },
        choices: [
          {
            en: 'Saturday mornings work. Do I need any training first?',
            zh: '周六早上没问题。参加前需要培训吗？',
            quality: 'best',
            feedback: '时间敲定+问培训，第一次去不慌不忙。',
          },
          {
            en: 'OK. Saturday.',
            zh: '好。周六。',
            quality: 'ok',
            feedback: '时间记住了；工具怎么用这种培训问题值得问。',
          },
          {
            en: 'Nine? Too early! Move it to lunchtime!',
            zh: '9 点？太早了！挪到中午吧！',
            quality: 'weak',
            feedback: '园艺要趁凉快干活，9 点已是安排过的；新来的先适应节奏。',
          },
        ],
        speechTip: 'minimum hours 连读 /ˈmɪ-nɪ-məm-ˈaʊ-əz/；training 读 /ˈtreɪ-nɪŋ/。',
      },
      {
        system: {
          en: 'A ten-minute intro on your first day covers the tools. Bring gloves and water.',
          zh: '首日有 10 分钟的工具讲解。带好手套和水。',
        },
        choices: [
          {
            en: 'Gloves and water, ten-minute intro — easy. Should I sign up somewhere?',
            zh: '手套和水，10 分钟讲解——简单。要在哪里登记吗？',
            quality: 'best',
            feedback: '复述要点+主动问登记流程，报名一次到位。',
          },
          {
            en: 'OK. And sign where?',
            zh: '好。在哪儿签？',
            quality: 'ok',
            feedback: '问到了登记；手套和水这两样别忘带。',
          },
          {
            en: 'I never wear gloves. My hands are strong!',
            zh: '我从不戴手套。我的手很有力！',
            quality: 'weak',
            feedback: '手套防刺防过敏不是力气问题；老志愿者的建议要听。',
          },
        ],
        speechTip: 'gloves 读 /ɡlʌvz/；sign up 连读 /saɪ-nʌp/。',
      },
      {
        system: {
          en: 'Write your name here — welcome aboard, Li! This Saturday, by the tool shed.',
          zh: '在这里写名字——欢迎加入，小李！本周六，工具棚前见。',
        },
        choices: [
          {
            en: 'Done — Li Wen. Anything I can bring besides gloves?',
            zh: '写好了——李文。除了手套还要带什么吗？',
            quality: 'best',
            feedback: '完成登记+追问准备清单，第一天就能像个老队员。',
          },
          {
            en: 'OK, signed.',
            zh: '好，签了。',
            quality: 'ok',
            feedback: '登记完成；工具棚的位置周六记得找对地方。',
          },
          {
            en: 'Write it for me. My handwriting is art.',
            zh: '帮我写吧。我的字迹是艺术。',
            quality: 'weak',
            feedback: '自己的名字自己签，这是志愿者的第一份责任。',
          },
        ],
        speechTip: 'tool shed 连读 /ˈtuːl-ʃed/；aboard 读 /ə-ˈbɔːd/。',
      },
      {
        system: {
          en: 'Just yourself — and maybe spare seeds if you have any. See you Saturday!',
          zh: '带上你自己就行——有多余的种子也可以带些。周六见！',
        },
        choices: [
          {
            en: 'Seeds I can do — see you Saturday at nine!',
            zh: '种子没问题——周六九点见！',
            quality: 'best',
            feedback: '接住建议+复述时间，志愿之旅顺利启程。',
          },
          {
            en: 'See you!',
            zh: '见！',
            quality: 'ok',
            feedback: '简短热情；周六 9 点工具棚，别忘了。',
          },
          {
            en: 'Seeds cost money! I bring myself only!',
            zh: '种子要钱！我只带我自己！',
            quality: 'weak',
            feedback: '"maybe" 是可选项不是摊派；有余力再带，没必要先呛声。',
          },
        ],
        speechTip: 'spare seeds 连读 /speə-siːdz/；Saturday at nine 连读 /ˈsæ-tə-deɪ-ət-ˈnaɪn/。',
      },
    ],
    completion: {
      en: 'Motives clear, tasks matched, gloves packed — the garden gains a weekend friend.',
      zh: '动机真诚、任务对路、手套备好——社区花园多了一位周末之友。',
    },
  },

  {
    id: 'a2-bakery-order',
    level: 'A2',
    category: '生活',
    minutes: 5,
    title: 'Saturday Bakery Run',
    titleZh: '面包房买早餐',
    intro: {
      en: 'Saturday morning at a small bakery. Fresh bread is out of the oven, and the baker behind the counter is ready for your order.',
      zh: '周六早晨的小面包房。新出炉的面包刚上架，柜台后的店员正准备为你点单。',
    },
    roles: {
      system: { name: 'Baker', nameZh: '面包房店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '点单先报品类与数量，补充项放在最后说',
      '拿不准口味时大方要一小块试吃',
      '付款前复述一遍金额，数字当面核对',
    ],
    keyPhrases: [
      { en: 'One croissant and two baguettes, please.', zh: '请给我一个牛角包和两条法棍。' },
      { en: 'Is it still warm from the oven?', zh: '这个还是刚出炉的热乎的吗？' },
      { en: 'I\'ll eat here, please.', zh: '请在店里吃。' },
    ],
    turns: [
      {
        system: {
          en: 'Good morning! Fresh out of the oven — the croissants are still warm. What can I get you?',
          zh: '早上好！刚出炉的——牛角包还热乎着。来点什么？',
        },
        choices: [
          {
            en: 'One croissant and two baguettes, please. And a slice of that banana bread too.',
            zh: '一个牛角包和两条法棍，再要一块那个香蕉面包。',
            quality: 'best',
            feedback: '数量+品类一次报清，还顺手补了第三样，点单效率拉满。',
          },
          {
            en: 'I want bread. Two, please.',
            zh: '我要面包。请来两个。',
            quality: 'ok',
            feedback: '"bread"太笼统，店员还得追问要哪种，队伍跟着慢半拍。',
          },
          {
            en: 'Bread... bread is good?',
            zh: '面包……面包好吗？',
            quality: 'weak',
            feedback: '疑问句式像在打听信息而不是下单，店员只能干等。',
          },
        ],
        speechTip: 'croissant 读 /krwɑː-ˈsɒn/，尾音轻收；baguette 读 /bæ-ˈɡet/。',
      },
      {
        system: {
          en: 'Of course. This baguette just came out — careful, it\'s hot. Anything to drink?',
          zh: '好的。这条法棍刚出炉——小心烫。要喝的吗？',
        },
        choices: [
          {
            en: 'A small latte, please. And could I try a little piece of the almond croissant first?',
            zh: '请给我一杯小杯拿铁。另外，能先尝一小口杏仁牛角包吗？',
            quality: 'best',
            feedback: '先试吃再决定，不买错口味不浪费，聪明。',
          },
          {
            en: 'Coffee, please.',
            zh: '请来杯咖啡。',
            quality: 'ok',
            feedback: '简洁但少了杯型和奶种，店员只能给默认款。',
          },
          {
            en: 'Hot! Why hot?',
            zh: '好烫！为什么是烫的？',
            quality: 'weak',
            feedback: '现烤面包本来就是热的，这句听着像挑刺。',
          },
        ],
        speechTip: 'latte 读 /ˈlɑː-teɪ/；almond 的 l 不发音，读 /ˈɑː-mənd/。',
      },
      {
        system: {
          en: 'The latte is on the machine now. Will you eat here or take it away?',
          zh: '拿铁正在做。在店里吃还是带走？',
        },
        choices: [
          {
            en: 'I\'ll eat here, please. Could you cut the baguettes in half? They\'re long.',
            zh: '在店里吃，谢谢。法棍能帮我切成两半吗？太长了。',
            quality: 'best',
            feedback: '顺手提分切需求，好带也好吃。',
          },
          {
            en: 'Take away, please.',
            zh: '带走，谢谢。',
            quality: 'ok',
            feedback: '干脆明确，店员马上装袋。',
          },
          {
            en: 'Maybe here... or not here.',
            zh: '可能在这……也可能不在。',
            quality: 'weak',
            feedback: '摇摆不定，店员和排队的顾客都跟着等。',
          },
        ],
        speechTip: 'eat here 连读 /iːt-hɪə/；take away 重音在 take。',
      },
      {
        system: {
          en: 'Eating in it is. That table by the window is free. Do you want the receipt?',
          zh: '那就是在店里吃。窗边那张桌子空着。要收据吗？',
        },
        choices: [
          {
            en: 'Yes, please. I\'m collecting them — it helps me remember what I spend.',
            zh: '要的。我在收集小票——帮我记下花了多少钱。',
            quality: 'best',
            feedback: '要小票还说明用途，金额有据可查。',
          },
          {
            en: 'No, thank you.',
            zh: '不用了，谢谢。',
            quality: 'ok',
            feedback: '礼貌明确，只是面包有问题时没凭证。',
          },
          {
            en: 'Paper? What paper?',
            zh: '纸？什么纸？',
            quality: 'weak',
            feedback: 'receipt 是收据，点单高频词，回头补一课。',
          },
        ],
        speechTip: 'receipt 读 /rɪ-ˈsiːt/，p 不发音。',
      },
      {
        system: {
          en: 'Here you are — one croissant, two baguettes, banana bread, and a latte. That\'s twelve pounds sixty.',
          zh: '给您——一个牛角包、两条法棍、香蕉面包和一杯拿铁。一共十二英镑六十便士。',
        },
        choices: [
          {
            en: 'Twelve sixty — here you are. Thank you so much!',
            zh: '十二六十——给你。非常感谢！',
            quality: 'best',
            feedback: '复述金额再付款，当面核对不找错钱。',
          },
          {
            en: 'OK, thank you.',
            zh: '好，谢谢。',
            quality: 'ok',
            feedback: '没问题，但复述金额是防差错的好习惯。',
          },
          {
            en: 'Sixty? No, twelve?',
            zh: '六十？不对，十二？',
            quality: 'weak',
            feedback: '口语里 twelve sixty 指 12.60 英镑，不是 60 或 120。',
          },
        ],
        speechTip: 'twelve sixty 读 /twelv ˈsɪk-sti/，指 12.60。',
      },
      {
        system: {
          en: 'Enjoy! And the almond croissant is lovely with coffee — next time, maybe?',
          zh: '慢用！杏仁牛角包配咖啡特别搭——下次试试？',
        },
        choices: [
          {
            en: 'Sounds like a plan. See you next Saturday!',
            zh: '就这么定了。下周六见！',
            quality: 'best',
            feedback: '自然接住好意还给了回访承诺，熟客就是这么养成的。',
          },
          {
            en: 'OK, maybe next time.',
            zh: '好，也许下次吧。',
            quality: 'ok',
            feedback: '简短礼貌，加一句"听起来不错"会更暖。',
          },
          {
            en: 'Next time is next time.',
            zh: '下次就是下次。',
            quality: 'weak',
            feedback: '字面重复没有回应对方的好意，对话就断了。',
          },
        ],
        speechTip: 'sounds like a plan 连读 /saʊndz-laɪk-ə-plæn/。',
      },
    ],
    completion: {
      en: 'Order placed in one breath, almond croissant tasted, amount read back — the baker already knows your Saturday face.',
      zh: '一口气报完单、试吃了杏仁牛角包、金额当面核对——店员已经记住你这个周六常客了。',
    },
  },
  {
    id: 'a2-plumber-visit',
    level: 'A2',
    category: '生活',
    minutes: 6,
    title: 'Booking the Plumber',
    titleZh: '预约水管维修上门',
    intro: {
      en: 'Water is dripping from the kitchen ceiling. You call the building\'s repair line to book a plumber before things get worse.',
      zh: '厨房天花板在滴水。趁情况没恶化，你拨打楼里报修热线预约水管工。',
    },
    roles: {
      system: { name: 'Repair Desk', nameZh: '报修接线员' },
      user: { name: 'Tenant', nameZh: '租客' },
    },
    tips: [
      '报修先说位置和现象，再说时间要求',
      '把能等的时间窗说清楚，别只说"尽快"',
      '记下工单号，追问进度全靠它',
    ],
    keyPhrases: [
      { en: 'The kitchen ceiling is leaking.', zh: '厨房天花板在漏水。' },
      { en: 'Can someone come tomorrow morning?', zh: '明天上午能来人吗？' },
      { en: 'Could I have the job number?', zh: '能给我工单号吗？' },
    ],
    turns: [
      {
        system: {
          en: 'Building repairs, good afternoon. What seems to be the problem?',
          zh: '楼内报修，下午好。什么问题？',
        },
        choices: [
          {
            en: 'Hello. Water is dripping from my kitchen ceiling — it started about an hour ago.',
            zh: '你好。厨房天花板在滴水，一小时前开始的。',
            quality: 'best',
            feedback: '位置+现象+起点时间三要素齐全，接线员能直接分级派单。',
          },
          {
            en: 'My kitchen has water, I think.',
            zh: '我的厨房好像有水。',
            quality: 'ok',
            feedback: '"好像"会引来反问，直接说漏在哪更快。',
          },
          {
            en: 'Hello? Hello? My house is broken.',
            zh: '喂？喂？我家坏了。',
            quality: 'weak',
            feedback: '"broken"太泛，房子哪坏了说清楚才能派工。',
          },
        ],
        speechTip: 'dripping 读 /ˈdrɪ-pɪŋ/；ceiling 读 /ˈsiː-lɪŋ/。',
      },
      {
        system: {
          en: 'A ceiling leak — got it. Is the water clean, or is it coming through a bathroom above?',
          zh: '天花板漏水——明白。是清水，还是从楼上卫生间渗下来的？',
        },
        choices: [
          {
            en: 'It\'s clean water, I think. The bathroom above is dry, and there\'s a pipe box in my kitchen ceiling.',
            zh: '应该是清水。楼上卫生间是干的，我厨房天花板上有管道盒。',
            quality: 'best',
            feedback: '上报观察细节帮接线员排除楼上渗水，直接锁定厨房管道。',
          },
          {
            en: 'I don\'t know. Just water.',
            zh: '我不知道。就是有水。',
            quality: 'ok',
            feedback: '没观察就答不上来，先看一眼再打电话更高效。',
          },
          {
            en: 'Water is water.',
            zh: '水就是水。',
            quality: 'weak',
            feedback: '帮不上任何判断，接线员只能按最保守方案排人。',
          },
        ],
        speechTip: 'leak 读 /liːk/；pipe 读 /paɪp/。',
      },
      {
        system: {
          en: 'Understood. We have a slot tomorrow between nine and noon, or Thursday all day. Which works?',
          zh: '了解了。明天上午九点到十二点有空档，或者周四全天。哪个合适？',
        },
        choices: [
          {
            en: 'Tomorrow morning, please. I work from home on Mondays and Tuesdays, so I can let them in.',
            zh: '明天上午吧。我周一周二在家办公，可以开门。',
            quality: 'best',
            feedback: '给出可用时间窗+说明能开门，派单条件全齐。',
          },
          {
            en: 'Tomorrow is OK, maybe.',
            zh: '明天也许可以。',
            quality: 'ok',
            feedback: '排单系统里"也许"等于"不行"，请给确定答复。',
          },
          {
            en: 'Today! Come today!',
            zh: '今天！今天就来了！',
            quality: 'weak',
            feedback: '语气再急也按排班派单；问一句"今天有取消的空位吗"更有效。',
          },
        ],
        speechTip: 'slot 读 /slɒt/；noon 读 /nuːn/。',
      },
      {
        system: {
          en: 'I\'ll book tomorrow, nine to twelve. While you wait, please put a bucket under the drip and turn off the kitchen tap.',
          zh: '就订明天九点到十二点。等待期间，请在滴水处放个水桶，关掉厨房水龙头。',
        },
        choices: [
          {
            en: 'Bucket is ready. Should I also turn off the water valve under the sink?',
            zh: '水桶放好了。要不要把水槽下的总阀也关掉？',
            quality: 'best',
            feedback: '主动问总阀位置，把损失止在最小。',
          },
          {
            en: 'OK, I\'ll put a bucket.',
            zh: '好，我放个桶。',
            quality: 'ok',
            feedback: '照做了，但主动多问一步能更快止损。',
          },
          {
            en: 'Why? The water is small.',
            zh: '为什么？水很小。',
            quality: 'weak',
            feedback: '滴水几小时就能泡坏吊顶，"小"不等于"没事"。',
          },
        ],
        speechTip: 'valve 读 /vælv/；bucket 读 /ˈbʌ-kɪt/。',
      },
      {
        system: {
          en: 'Good idea — it\'s the round knob. You\'ll get a text with the job number tonight.',
          zh: '好主意——总阀是那个圆形旋钮。今晚你会收到带工单号的短信。',
        },
        choices: [
          {
            en: 'Thank you. Could you read the job number to me now as well?',
            zh: '谢谢。现在也能把工单号念给我一遍吗？',
            quality: 'best',
            feedback: '短信之外电话再确认一次，双保险。',
          },
          {
            en: 'OK, I\'ll wait for the text.',
            zh: '好，我等短信。',
            quality: 'ok',
            feedback: '可以，当场记下号码，明早追问更顺。',
          },
          {
            en: 'Text? My phone is old.',
            zh: '短信？我手机很旧。',
            quality: 'weak',
            feedback: '提前说清联系方式问题，接线员可以改成电话通知。',
          },
        ],
        speechTip: 'knob 读 /nɒb/，k 不发音；job number 连读 /dʒɒb-ˈnʌm-bə/。',
      },
      {
        system: {
          en: 'No problem, I\'ll note it. If the drip gets worse before nine, call this line again and quote the address.',
          zh: '没问题，我记下了。如果九点前滴水变严重，再打这条热线并报地址。',
        },
        choices: [
          {
            en: 'Got it. If it gets worse, I\'ll call back and give my flat number. Thanks a lot!',
            zh: '明白。如果变严重，我就回电报门牌号。非常感谢！',
            quality: 'best',
            feedback: '复述应急预案，报修电话到此闭环。',
          },
          {
            en: 'OK, thank you.',
            zh: '好，谢谢。',
            quality: 'ok',
            feedback: '礼貌收尾，漏了"变严重就回电"的关键确认。',
          },
          {
            en: 'Bye.',
            zh: '拜拜。',
            quality: 'weak',
            feedback: '什么都不确认就挂电话，明早来人还得重新说明一遍。',
          },
        ],
        speechTip: 'quote the address 读 /kwəʊt ði ə-ˈdres/。',
      },
    ],
    completion: {
      en: 'Leak located, morning slot booked, valve closed, job number saved — the drip never stood a chance.',
      zh: '漏水点定位、上午时段订好、总阀关闭、工单号存好——这场滴水没能成气候。',
    },
  },
  {
    id: 'a2-cinema-tickets',
    level: 'A2',
    category: '休闲',
    minutes: 5,
    title: 'Friday Night at the Movies',
    titleZh: '电影院买票选座',
    intro: {
      en: 'Friday evening at the cinema box office. A new family film starts at eight, and the cashier is ready for your order.',
      zh: '周五晚上的电影院售票处。一部新的家庭片八点开场，票务员正等着为你服务。',
    },
    roles: {
      system: { name: 'Cashier', nameZh: '票务员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '片名+场次+张数一句话说全',
      '选座用"中间靠后"这类区域描述更准',
      '学生卡/会员卡主动出示',
    ],
    keyPhrases: [
      { en: 'Two tickets for the eight o\'clock show, please.', zh: '两张八点场的票，谢谢。' },
      { en: 'Somewhere in the middle, not too close to the screen.', zh: '中间靠后一点，别太贴银幕。' },
      { en: 'Here is my student card.', zh: '这是我的学生卡。' },
    ],
    turns: [
      {
        system: {
          en: 'Good evening! What can I get you tonight?',
          zh: '晚上好！今晚看什么？',
        },
        choices: [
          {
            en: 'Two tickets for the eight o\'clock family film, please.',
            zh: '两张八点场的家庭片，谢谢。',
            quality: 'best',
            feedback: '片名+场次+张数一句话说全，直接出票。',
          },
          {
            en: 'Two tickets, please.',
            zh: '两张票，谢谢。',
            quality: 'ok',
            feedback: '没说场次，票务员得反问你看哪场。',
          },
          {
            en: 'Film! Eight!',
            zh: '电影！八点！',
            quality: 'weak',
            feedback: '崩词式表达碰运气，嘈杂环境极易理解错。',
          },
        ],
        speechTip: 'eight o\'clock show 连读 /eɪt-ə-ˈklɒk-ʃəʊ/。',
      },
      {
        system: {
          en: 'The eight o\'clock show still has seats. Where would you like to sit?',
          zh: '八点场还有座。想坐哪个位置？',
        },
        choices: [
          {
            en: 'Somewhere in the middle rows, please — not too close to the screen.',
            zh: '中间几排就好——别太贴银幕。',
            quality: 'best',
            feedback: '区域描述选座，票务员好安排，观影体验也有保障。',
          },
          {
            en: 'Near the back?',
            zh: '靠后一点？',
            quality: 'ok',
            feedback: '可以，只是后墙边视野常偏斜，说"中间靠后"更好。',
          },
          {
            en: 'Good seats.',
            zh: '好座位。',
            quality: 'weak',
            feedback: '"好"没有标准，票务员只能猜你的偏好。',
          },
        ],
        speechTip: 'screen 读 /skriːn/；middle rows 连读 /ˈmɪ-dl-rəʊz/。',
      },
      {
        system: {
          en: 'Row F, seats 12 and 13 — middle of the screen, nice height. Do you have a student or member card?',
          zh: 'F 排 12、13 座——正对银幕中间，高度合适。有学生卡或会员卡吗？',
        },
        choices: [
          {
            en: 'Yes, here\'s my student card. And my friend is a member — does that help the price?',
            zh: '有，这是我的学生卡。我朋友还是会员——能叠加优惠吗？',
            quality: 'best',
            feedback: '主动出示证件还追问叠加规则，票价算到最省。',
          },
          {
            en: 'I have a student card, here.',
            zh: '我有学生卡，给。',
            quality: 'ok',
            feedback: '该给的给了，没追问会员优惠，小亏但没毛病。',
          },
          {
            en: 'Card? No card.',
            zh: '卡？没卡。',
            quality: 'weak',
            feedback: '没有就说"全价两张"，原地"没卡"解决不了出票。',
          },
        ],
        speechTip: 'Row F 读 /rəʊ ef/；member card 连读 /ˈmem-bə-kɑːd/。',
      },
      {
        system: {
          en: 'With the student rate that\'s eighteen pounds. Popcorn combo for a pound more?',
          zh: '学生价一共十八英镑。再加一英镑配爆米花套餐吗？',
        },
        choices: [
          {
            en: 'Eighteen, OK. One small popcorn combo, please — but no drink, just the popcorn.',
            zh: '十八可以。来一份小份爆米花套餐——不要饮料，只要爆米花。',
            quality: 'best',
            feedback: '先复述价格再按需改套餐，钱花在刀刃上。',
          },
          {
            en: 'OK, and one popcorn, please.',
            zh: '好，再来一份爆米花。',
            quality: 'ok',
            feedback: '简洁清楚，只是没确认是套餐还是单点。',
          },
          {
            en: 'Popcorn? How big?',
            zh: '爆米花？多大？',
            quality: 'weak',
            feedback: '问清大小没错，但记得回一句要不要，别让票务员干等。',
          },
        ],
        speechTip: 'combo 读 /ˈkɒm-bəʊ/；popcorn 连读 /ˈpɒp-kɔːn/。',
      },
      {
        system: {
          en: 'Here are your tickets, row F, 12 and 13. Screen 3, up the stairs and to the left.',
          zh: '您的票，F 排 12、13 座。3 号厅，上楼左转。',
        },
        choices: [
          {
            en: 'Row F, 12 and 13, screen 3 — got it. Thank you!',
            zh: 'F 排 12、13 座，3 号厅——记下了。谢谢！',
            quality: 'best',
            feedback: '复述座位与影厅号，进场不迷路。',
          },
          {
            en: 'OK, thank you.',
            zh: '好，谢谢。',
            quality: 'ok',
            feedback: '没毛病，票面信息最好当场核一眼。',
          },
          {
            en: 'Where? Left?',
            zh: '哪里？左边？',
            quality: 'weak',
            feedback: '刚说过"上楼左转"，走神就再问一遍，别含糊带过。',
          },
        ],
        speechTip: 'up the stairs 连读 /ʌp-ðə-steəz/；screen 3 读 /skriːn θriː/。',
      },
      {
        system: {
          en: 'Enjoy the film! Previews start in ten minutes, so you have time for snacks.',
          zh: '观影愉快！十分钟后放预告片，还有时间买点零食。',
        },
        choices: [
          {
            en: 'Perfect timing, thanks! Have a good evening!',
            zh: '时间刚好，谢谢！祝你今晚愉快！',
            quality: 'best',
            feedback: '接住提示还回一句祝福，购票体验以好印象收尾。',
          },
          {
            en: 'Thanks, bye!',
            zh: '谢谢，拜拜！',
            quality: 'ok',
            feedback: '简短礼貌，无功无过。',
          },
          {
            en: 'Ten minutes? Fast!',
            zh: '十分钟？这么快！',
            quality: 'weak',
            feedback: '十分钟是预告片启动时间，不是催你，答非所问了。',
          },
        ],
        speechTip: 'previews 读 /ˈpre-vjuːz/；snacks 读 /snæks/。',
      },
    ],
    completion: {
      en: 'Show picked, seats chosen by zone, student rate applied, amount read back — screen 3 here you come.',
      zh: '场次敲定、按区域选好座、学生价到位、金额复述完毕——3 号厅走起。',
    },
  },
  {
    id: 'a2-pet-shop',
    level: 'A2',
    category: '生活',
    minutes: 5,
    title: 'Choosing the Next Cat Food',
    titleZh: '宠物店买猫粮',
    intro: {
      en: 'Your one-year-old cat has finished her old food. You visit the neighbourhood pet shop to pick the next bag.',
      zh: '你一岁的猫吃完旧粮了。你到小区宠物店挑选下一袋。',
    },
    roles: {
      system: { name: 'Shop Assistant', nameZh: '宠物店店员' },
      user: { name: 'Cat Owner', nameZh: '猫主人' },
    },
    tips: [
      '报猫龄+当前吃的粮，店员好推荐',
      '换粮要问"七天过渡"的比例',
      '小包装先试吃，猫认了再囤大袋',
    ],
    keyPhrases: [
      { en: 'She is one year old.', zh: '它一岁。' },
      { en: 'Do you have a small bag to try first?', zh: '有小包装先试试吗？' },
      { en: 'How do I switch the food slowly?', zh: '怎么慢慢换粮？' },
    ],
    turns: [
      {
        system: {
          en: 'Welcome! Looking for cat food today?',
          zh: '欢迎！今天来买猫粮？',
        },
        choices: [
          {
            en: 'Yes, please. My cat is one year old, and her old bag just finished.',
            zh: '是的。我的猫一岁，旧的那袋刚吃完。',
            quality: 'best',
            feedback: '猫龄+换粮背景一句话交代，店员直接圈定成猫粮区。',
          },
          {
            en: 'Yes, cat food.',
            zh: '是，猫粮。',
            quality: 'ok',
            feedback: '正确但信息太少，店员还要补问猫的年龄。',
          },
          {
            en: 'Cat... eat.',
            zh: '猫……吃。',
            quality: 'weak',
            feedback: '崩词传达不了猫龄，可能被推荐幼猫或老年猫粮。',
          },
        ],
        speechTip: 'one year old 连读 /wʌn-jɪə-əʊld/。',
      },
      {
        system: {
          en: 'At one year she\'s an adult now — adult formulas are on this shelf. Any favourites so far?',
          zh: '一岁就是成猫了——成猫粮在这排货架。目前它爱吃哪种口味？',
        },
        choices: [
          {
            en: 'She likes fish flavour. Is there a salmon one with small pieces?',
            zh: '它喜欢鱼味。有三文鱼味、颗粒小一点的吗？',
            quality: 'best',
            feedback: '口味+颗粒大小说清楚，推荐立刻聚焦到两三款。',
          },
          {
            en: 'Fish, I think.',
            zh: '鱼，我猜。',
            quality: 'ok',
            feedback: '"我猜"不太确定，回家翻旧粮袋的口味名更稳。',
          },
          {
            en: 'All food is OK.',
            zh: '什么粮都行。',
            quality: 'weak',
            feedback: '猫对口味很挑，"都行"常常换来绝食抗议。',
          },
        ],
        speechTip: 'salmon 读 /ˈsæ-mən/，l 不发音；kibble 读 /ˈkɪ-bl/。',
      },
      {
        system: {
          en: 'This salmon one is our best seller, small kibble. Do you want a big bag or to try first?',
          zh: '这款三文鱼是销冠，小颗粒。要大袋还是先试小袋？',
        },
        choices: [
          {
            en: 'A small bag to try first, please. If she eats it well, I\'ll come back for the big one.',
            zh: '先拿小袋试试。它爱吃的话，我再来买大袋。',
            quality: 'best',
            feedback: '小试后回购，猫不挑食也不浪费，这单下得精明。',
          },
          {
            en: 'A big bag, please. It\'s cheaper.',
            zh: '大袋吧。划算。',
            quality: 'ok',
            feedback: '单价便宜没错，但猫不爱吃就全砸手里了。',
          },
          {
            en: 'Big. Big is good.',
            zh: '大袋。大袋好。',
            quality: 'weak',
            feedback: '没理由的下结论，店员想帮你省钱都插不上话。',
          },
        ],
        speechTip: 'best seller 连读 /best-ˈse-lə/。',
      },
      {
        system: {
          en: 'Smart choice. When you switch foods, mix the new one in over a week — day one is mostly old food.',
          zh: '聪明的做法。换粮要在一周内混着过渡——第一天以旧粮为主。',
        },
        choices: [
          {
            en: 'Mix over a week — got it. So day one is old food with a little new?',
            zh: '一周混着换——记住了。第一天是旧粮为主加一点新粮？',
            quality: 'best',
            feedback: '复述+细化到第一天比例，换粮软便的坑提前避开。',
          },
          {
            en: 'OK, mix them.',
            zh: '好，混着来。',
            quality: 'ok',
            feedback: '方向对，"怎么混"不问清楚，操作容易跑偏。',
          },
          {
            en: 'Mix? Why mix?',
            zh: '混？为什么要混？',
            quality: 'weak',
            feedback: '猫的肠胃需要适应新粮，直接换容易呕吐软便。',
          },
        ],
        speechTip: 'switch foods 连读 /swɪtʃ-fuːdz/；mix in 读 /mɪks-ɪn/。',
      },
      {
        system: {
          en: 'Exactly. Here\'s the small bag — six pounds. Do you also need treats or toys today?',
          zh: '正是。小袋在这里——六英镑。今天还要零食或玩具吗？',
        },
        choices: [
          {
            en: 'Just the food today, thank you. Her toy box is already full!',
            zh: '今天就买粮，谢谢。它的玩具箱已经满了！',
            quality: 'best',
            feedback: '温和而明确地拒绝连带销售，预算守得漂亮。',
          },
          {
            en: 'No, thank you. Maybe next time.',
            zh: '不用了，谢谢。也许下次。',
            quality: 'ok',
            feedback: '礼貌拒绝，还留了个回头的由头。',
          },
          {
            en: 'Treats? Toys? OK... maybe.',
            zh: '零食？玩具？好吧……也许。',
            quality: 'weak',
            feedback: '"也许"就是会买，结账金额马上失控。',
          },
        ],
        speechTip: 'treats 读 /triːts/；toy box 连读 /tɔɪ-bɒks/。',
      },
      {
        system: {
          en: 'See you soon — hope she loves the salmon!',
          zh: '回头见——希望它爱死这款三文鱼！',
        },
        choices: [
          {
            en: 'Me too! If she cleans the bowl, I\'ll be back for the big bag. Thanks!',
            zh: '希望如此！要是它把碗舔干净，我就回来买大袋。谢谢！',
            quality: 'best',
            feedback: '用"舔碗"定下回购标准，可爱又把下次消费说得明明白白。',
          },
          {
            en: 'Thank you, bye!',
            zh: '谢谢，拜拜！',
            quality: 'ok',
            feedback: '干净利落的收尾。',
          },
          {
            en: 'Fish is fish.',
            zh: '鱼就是鱼。',
            quality: 'weak',
            feedback: '没头没尾的一句，店员的祝语都接不住。',
          },
        ],
        speechTip: 'cleans the bowl 连读 /kliːnz-ðə-bəʊl/。',
      },
    ],
    completion: {
      en: 'Adult formula found, small bag first, seven-day switch understood — the bowl verdict arrives this week.',
      zh: '成猫粮锁定、小袋先试、七天过渡记牢——本周就能看到猫碗的裁决。',
    },
  },
  {
    id: 'a2-fastfood-order',
    level: 'A2',
    category: '生活',
    minutes: 5,
    title: 'Lunch Rush Combo',
    titleZh: '快餐店点套餐',
    intro: {
      en: 'Lunchtime at a busy burger counter. The queue behind you is long, so quick and clear ordering wins today.',
      zh: '午市高峰的汉堡柜台。你身后排着长队，今天点得又快又清楚就是赢。',
    },
    roles: {
      system: { name: 'Counter Staff', nameZh: '柜台店员' },
      user: { name: 'Customer', nameZh: '顾客' },
    },
    tips: [
      '套餐号+规格+堂食外带，三件事一口气说',
      '去掉什么（no onion）比解释为什么快',
      '取餐号在收据上，听叫号再看屏',
    ],
    keyPhrases: [
      { en: 'Number three meal, please.', zh: '请给我 3 号套餐。' },
      { en: 'No onions, please.', zh: '请不要放洋葱。' },
      { en: 'For here, please.', zh: '堂食，谢谢。' },
    ],
    turns: [
      {
        system: {
          en: 'Hi there! What\'ll it be today?',
          zh: '你好！今天来点什么？',
        },
        choices: [
          {
            en: 'Number three meal, please — burger, fries and a cola.',
            zh: '3 号套餐——汉堡、薯条加可乐。',
            quality: 'best',
            feedback: '套餐号+内容复述，高峰期又快又准。',
          },
          {
            en: 'A burger and fries, please.',
            zh: '一个汉堡一份薯条，谢谢。',
            quality: 'ok',
            feedback: '单点也行，就是比套餐慢一点、贵一点。',
          },
          {
            en: 'Burger... cola... food.',
            zh: '汉堡……可乐……食物。',
            quality: 'weak',
            feedback: '崩词点单在高峰期会被后面的人催，记住套餐号。',
          },
        ],
        speechTip: 'what\'ll it be 读 /ˈwɒt-əl-ɪt-biː/；fries 读 /fraɪz/。',
      },
      {
        system: {
          en: 'Great choice. Any changes to the burger?',
          zh: '好选择。汉堡要做改动吗？',
        },
        choices: [
          {
            en: 'No onions, please. And could the fries be fresh — well done?',
            zh: '请不要洋葱。薯条能炸新一点吗——炸透些？',
            quality: 'best',
            feedback: '"no + 名词"报改动两个字搞定，还加了火候要求。',
          },
          {
            en: 'No onions, please.',
            zh: '请不要洋葱。',
            quality: 'ok',
            feedback: '干净利落，后厨一眼看懂。',
          },
          {
            en: 'I don\'t like onions... and tomato... and...',
            zh: '我不喜欢洋葱……还有番茄……还有……',
            quality: 'weak',
            feedback: '说"不喜欢"列表越拉越长，直接说"不要什么"更快。',
          },
        ],
        speechTip: 'well done 在这里指炸透，读 /wel-dʌn/。',
      },
      {
        system: {
          en: 'Noted. For here or to go?',
          zh: '记下了。堂食还是带走？',
        },
        choices: [
          {
            en: 'For here, please. Could I get extra napkins?',
            zh: '堂食，谢谢。能多给几张纸巾吗？',
            quality: 'best',
            feedback: '顺手要纸巾，省得吃一半跑去柜台。',
          },
          {
            en: 'For here.',
            zh: '堂食。',
            quality: 'ok',
            feedback: '明确干脆。',
          },
          {
            en: 'Here... no, go... here.',
            zh: '这……不，带走……这。',
            quality: 'weak',
            feedback: '来回改口最耽误队伍，想好再答。',
          },
        ],
        speechTip: 'for here 连读 /fə-hɪə/；napkins 读 /ˈnæp-kɪnz/。',
      },
      {
        system: {
          en: 'Coming up. That\'s nine pounds forty — card or cash?',
          zh: '马上好。一共九英镑四十——刷卡还是现金？',
        },
        choices: [
          {
            en: 'Card, please. Nine forty, right?',
            zh: '刷卡。九磅四十，对吧？',
            quality: 'best',
            feedback: '复述金额再付款，机器响错单也来得及纠正。',
          },
          {
            en: 'Card, please.',
            zh: '刷卡。',
            quality: 'ok',
            feedback: '没问题，金额留意小票就好。',
          },
          {
            en: 'Money? How much... sorry?',
            zh: '钱？多少……抱歉？',
            quality: 'weak',
            feedback: '没听清就请对方再说一遍价格，比猜着付强。',
          },
        ],
        speechTip: 'nine forty 读 /naɪn ˈfɔː-ti/，指 9.40 英镑。',
      },
      {
        system: {
          en: 'All done — your number is 27. Pick up at the counter when the screen calls it.',
          zh: '好了——您的号是 27。屏幕叫号后到柜台取餐。',
        },
        choices: [
          {
            en: 'Twenty-seven, counter pick-up. Thanks!',
            zh: '27 号，柜台取餐。谢谢！',
            quality: 'best',
            feedback: '复述取餐号和地点，听到叫号不会错过。',
          },
          {
            en: 'OK, thank you.',
            zh: '好，谢谢。',
            quality: 'ok',
            feedback: '没毛病，看一眼收据上的号码更保险。',
          },
          {
            en: 'Where? Screen? What screen?',
            zh: '哪里？屏幕？什么屏幕？',
            quality: 'weak',
            feedback: '叫号屏就在柜台上方，别慌，指一下请店员再指一次位置也行。',
          },
        ],
        speechTip: 'twenty-seven 重音在 twenty，读 /ˈtwen-ti-ˈse-vn/。',
      },
      {
        system: {
          en: 'Number 27! Your order is ready — enjoy!',
          zh: '27 号！您的餐好了——慢用！',
        },
        choices: [
          {
            en: 'That\'s me, thank you! Have a good one!',
            zh: '是我的，谢谢！祝你愉快！',
            quality: 'best',
            feedback: '听到号立刻应答取餐，礼貌收尾，全程无缝。',
          },
          {
            en: 'Thanks!',
            zh: '谢谢！',
            quality: 'ok',
            feedback: '简短有力。',
          },
          {
            en: 'Twenty-seven... my food?',
            zh: '27……我的餐？',
            quality: 'weak',
            feedback: '叫到号就上前确认，站原地犹豫会让店员重复叫号。',
          },
        ],
        speechTip: 'that\'s me 读 /ðæts-miː/；have a good one 连读 /hæv-ə-gʊd-wʌn/。',
      },
    ],
    completion: {
      en: 'Combo ordered in one go, onions off, number twenty-seven in hand — the lunch queue never even noticed you.',
      zh: '一口气点完套餐、洋葱去掉、27 号在手——整条队伍都没察觉你出现过。',
    },
  },
];
