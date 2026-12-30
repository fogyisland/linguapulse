/**
 * Scene-based English learning content — CEFR A2 (survival basics).
 * Ten hand-curated scenes for the dialogue trainer: the system plays the other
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
];
