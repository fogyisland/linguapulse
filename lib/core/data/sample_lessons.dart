import '../models/lesson_item.dart';

/// Curated sample curriculum demonstrating the Input (Dictation) ->
/// Output (Pronunciation) loop with linking, weak forms, and stress cues.
const List<LessonSentence> sampleLessonSentences = [
  LessonSentence(
    id: 'lesson_01',
    text: 'I want to grab a cup of coffee before the meeting starts.',
    translation: '我想在会议开始前去买杯咖啡。',
    ipa: '/aɪ ˈwɑnə ɡræb ə ˈkʌpəv ˈkɔfi bɪˈfɔr ðə ˈmitɪŋ stɑrts/',
    difficulty: 'B1',
    category: '职场日常',
    cues: [
      PhoneticCue(
        phrase: 'want to',
        ipa: '/ˈwɑnə/',
        type: '连读缩读 Reduction',
        explanation: '口语中 want to 常弱化连读为 wanna，t 音弱化。',
      ),
      PhoneticCue(
        phrase: 'cup of',
        ipa: '/ˈkʌpəv/',
        type: '辅元连读 Linking',
        explanation: 'cup 尾音 /p/ 与弱读的 of /əv/ 连在一起读作 /pəv/。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_02',
    text: 'Could you walk me through the quarterly report by Friday?',
    translation: '你能在周五前带我过一遍季度报告吗？',
    ipa: '/kʊdʒu wɔk mi θru ðə ˈkwɔrtərli rɪˈpɔrt baɪ ˈfraɪdeɪ/',
    difficulty: 'B2',
    category: '商务沟通',
    cues: [
      PhoneticCue(
        phrase: 'Could you',
        ipa: '/ˈkʊdʒu/',
        type: '同化连读 Assimilation',
        explanation: '/d/ 遇到 /j/ 同化为 /dʒ/，听起来像 "could-ju"。',
      ),
      PhoneticCue(
        phrase: 'through',
        ipa: '/θru/',
        type: '易错齿间音 /θ/',
        explanation: '舌尖轻触上下齿背送气，避免发成 /s/ 或 /t/。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_03',
    text: 'It is kind of hard to tell whether she actually meant it.',
    translation: '有点难判断她是不是真心的。',
    ipa: '/ɪts ˈkaɪndə hɑrd tə tɛl ˈwɛðər ʃi ˈæktʃuəli ˈmɛnt ɪt/',
    difficulty: 'B2',
    category: '地道表达',
    cues: [
      PhoneticCue(
        phrase: 'kind of',
        ipa: '/ˈkaɪndə/',
        type: '弱读 Weak Form',
        explanation: 'of 在非重读位置常弱读为 /ə/，连作 kinda。',
      ),
      PhoneticCue(
        phrase: 'meant it',
        ipa: '/ˈmɛntɪt/',
        type: '辅元连读 Linking',
        explanation: 'meant 尾音 /t/ 与 it 连读，形成自然的节奏连接。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_04',
    text: 'Let us circle back on that once we have the final numbers.',
    translation: '等我们拿到最终数据后，再回过头讨论这件事。',
    ipa: '/lɛts ˈsɜrkəl bæk ɑn ðæt wʌns wi hæv ðə ˈfaɪnəl ˈnʌmbərz/',
    difficulty: 'B2',
    category: '商务沟通',
    cues: [
      PhoneticCue(
        phrase: 'circle back on',
        ipa: '/ˈsɜrkəl bæk ɑn/',
        type: '高频短语 Phrasal Verb',
        explanation: '职场高频表达，意为“稍后再讨论/跟进”，back 与 on 辅元连读。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_05',
    text: 'We need to figure out why the latency spiked after deployment.',
    translation: '我们需要查明为什么部署之后延迟突然升高了。',
    ipa: '/wi nid tə ˈfɪɡjər aʊt waɪ ðə ˈleɪtənsi spaɪkt ˈæftər dɪˈplɔɪmənt/',
    difficulty: 'B2',
    category: '技术协作',
    cues: [
      PhoneticCue(
        phrase: 'figure out',
        ipa: '/ˈfɪɡjər aʊt/',
        type: '辅元连读 Linking',
        explanation: 'figure 尾音 /r/ 与 out 连读，发音流畅自然。',
      ),
      PhoneticCue(
        phrase: 'need to',
        ipa: '/ˈnidtə/',
        type: '弱读 Weak Form',
        explanation: 'to 弱读为 /tə/，重心落在 need 与 figure。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_06',
    text: 'Excuse me, could you tell me where the boarding gate is?',
    translation: '打扰一下，请问登机口在哪里？',
    ipa: '/ɪkˈskjuz mi kʊdʒu tɛl mi wɛr ðə ˈbɔrdɪŋ ɡeɪt ɪz/',
    difficulty: 'A2',
    category: '出行场景',
    cues: [
      PhoneticCue(
        phrase: 'gate is',
        ipa: '/ˈɡeɪtɪz/',
        type: '辅元连读 Linking',
        explanation: 'gate 尾音 /t/ 在美音中常浊化闪音为 /ɾ/ 并与 is 连读。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_07',
    text: 'From my perspective, consistency matters far more than intensity.',
    translation: '在我看来，持续坚持比一时猛冲重要得多。',
    ipa: '/frʌm maɪ pərˈspɛktɪv kənˈsɪstənsi ˈmætərz fɑr mɔr ðən ɪnˈtɛnsɪti/',
    difficulty: 'C1',
    category: '观点表达',
    cues: [
      PhoneticCue(
        phrase: 'more than',
        ipa: '/mɔr ðən/',
        type: '弱读 Weak Form',
        explanation: 'than 在比较结构中弱读为 /ðən/，避免重读成 /ðæn/。',
      ),
    ],
  ),
  LessonSentence(
    id: 'lesson_08',
    text: 'I really appreciate you taking the time to review this.',
    translation: '非常感谢你抽时间来审阅这个内容。',
    ipa: '/aɪ ˈrɪli əˈpriʃieɪt ju ˈteɪkɪŋ ðə taɪm tə rɪˈvju ðɪs/',
    difficulty: 'B1',
    category: '职场礼貌',
    cues: [
      PhoneticCue(
        phrase: 'appreciate you',
        ipa: '/əˈpriʃieɪtʃu/',
        type: '同化连读 Assimilation',
        explanation: '/t/ 与 /j/ 相遇常发生轻微同化，听感柔和连贯。',
      ),
    ],
  ),
];
