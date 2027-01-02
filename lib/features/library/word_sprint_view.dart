import 'dart:async';
import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/services/app_state.dart';
import '../../core/services/offline_content_cache.dart';
import '../../core/services/speech_audio_service.dart';
import '../../core/services/word_sprint_ordering.dart';
import '../../core/services/word_sprint_service.dart';
import '../../core/theme/app_theme.dart';
import 'wordbook_view.dart';

enum _SprintQuizMode { mixed, en2zh, zh2en, card }

class _QuizChoice {
  const _QuizChoice({required this.label, required this.isCorrect});
  final String label;
  final bool isCorrect;
}

/// Rapid-memory workspace for Junior/Senior (5000+) and CET-4/6 vocabularies.
class WordSprintView extends StatefulWidget {
  const WordSprintView({super.key, this.service});

  final WordSprintService? service;

  @override
  State<WordSprintView> createState() => _WordSprintViewState();
}

class _WordSprintViewState extends State<WordSprintView> {
  static const List<({String id, String label})> _stages = [
    (id: 'all', label: '初高中 5000+'),
    (id: 'junior', label: '初中'),
    (id: 'senior', label: '高中'),
    (id: 'cet46', label: '大学 4-6 级'),
    (id: 'gre', label: 'GRE'),
    (id: 'toefl', label: '托福'),
  ];

  late final WordSprintService _service = widget.service ?? WordSprintService();
  final SpeechAudioService _audio = SpeechAudioService();
  final TextEditingController _searchCtrl = TextEditingController();
  final Random _rng = Random();

  String _stage = 'all';
  _SprintQuizMode _mode = _SprintQuizMode.mixed;
  /// 「只练错词」: narrows the page to words with FSRS lapses > 0.
  bool _wrongOnly = false;
  int _page = 1;
  int _total = 0;
  int _index = 0;
  int _turn = 0;
  bool _loading = true;
  String? _error;
  List<WordSprintEntry> _items = const [];
  List<WordSprintEntry> _allItems = const [];

  /// True while the current page was served from the offline content cache
  /// (network unreachable) — renders a subtle banner above the cards.
  bool _isOfflineCache = false;

  bool _isZh2EnTurn = false;
  List<_QuizChoice> _choices = const [];
  int? _pickedIndex;
  WordSprintContext _contextData = const WordSprintContext();
  bool _loadingContext = false;
  Timer? _autoNextTimer;

  @override
  void initState() {
    super.initState();
    _loadPage(1);
  }

  @override
  void dispose() {
    _autoNextTimer?.cancel();
    _searchCtrl.dispose();
    _audio.dispose();
    super.dispose();
  }

  WordSprintEntry? get _current =>
      _items.isEmpty ? null : _items[_index.clamp(0, _items.length - 1)];

  int _pageRequestGen = 0;

  Future<void> _loadPage(int page, {bool goLast = false}) async {
    _autoNextTimer?.cancel();
    final gen = ++_pageRequestGen;
    setState(() {
      _loading = true;
      _error = null;
    });
    final appState = context.read<AppState>();
    try {
      final res = await _service.fetchEntries(
        appState.cloudSyncConfig.baseUrl,
        stage: _stage,
        query: _searchCtrl.text.trim(),
        page: page,
        pageSize: 80,
      );
      if (!mounted || gen != _pageRequestGen) return;
      // Write-through: keep every page the user actually saw available for
      // offline sessions.
      unawaited(OfflineContentCache.instance.writeWordPage(
        stage: _stage,
        query: _searchCtrl.text.trim(),
        page: page,
        result: res,
      ));
      _adoptPage(page, goLast: goLast, res: res, offline: false);
      _prepareTurn();
    } on Exception catch (e) {
      if (!mounted || gen != _pageRequestGen) return;
      final cached = await OfflineContentCache.instance.readWordPage(
        stage: _stage,
        query: _searchCtrl.text.trim(),
        page: page,
      );
      if (!mounted || gen != _pageRequestGen) return;
      if (cached != null && cached.items.isNotEmpty) {
        _adoptPage(page, goLast: goLast, res: cached, offline: true);
        _prepareTurn();
        return;
      }
      setState(() {
        _error = e.toString().replaceFirst(RegExp(r'^Exception: '), '');
        _loading = false;
      });
    }
  }

  /// Applies a fetched (or cached) page to the state: smart-orders the items,
  /// resets the index and flags the offline banner when served from cache.
  void _adoptPage(
    int page, {
    required bool goLast,
    required WordSprintPage res,
    required bool offline,
  }) {
    // Smart session ordering (ported from the web portal): bucket by
    // FSRS state, interleave 新词:答错:已掌握 at 7:2:1, shuffle inside —
    // so every entry walks the words in a different sequence.
    final appState = context.read<AppState>();
    final ordered = smartOrderWordSprintItems(
      res.items,
      cardLookup: appState.reviewCardByKey,
      rng: _rng,
    );
    final visible = _applyPoolFilter(ordered);
    setState(() {
      _page = res.page;
      _total = res.total;
      _allItems = ordered;
      _items = visible;
      _index = goLast && visible.isNotEmpty ? visible.length - 1 : 0;
      _isOfflineCache = offline;
      _loading = false;
    });
  }

  /// 「只练错词」pool filter: keep only words with FSRS lapses > 0.
  List<WordSprintEntry> _applyPoolFilter(List<WordSprintEntry> items) {
    if (!_wrongOnly) return items;
    final appState = context.read<AppState>();
    return items.where((entry) {
      final word = entry.word.trim().toLowerCase();
      if (word.isEmpty) return false;
      final card = appState.reviewCardByKey('vocab:$word') ??
          appState.reviewCardByKey('wordbook:$word');
      return card != null && card.lapses > 0;
    }).toList(growable: false);
  }

  void _prepareTurn() {
    _autoNextTimer?.cancel();
    final cur = _current;
    if (cur == null) {
      setState(() {
        _choices = const [];
        _pickedIndex = null;
        _contextData = const WordSprintContext();
      });
      return;
    }

    _turn += 1;
    final zh2en = switch (_mode) {
      _SprintQuizMode.zh2en => true,
      _SprintQuizMode.en2zh => false,
      _SprintQuizMode.mixed => _turn.isEven,
      _SprintQuizMode.card => false,
    };

    final choices = _mode == _SprintQuizMode.card
        ? const <_QuizChoice>[]
        : _buildChoices(cur, zh2en);

    setState(() {
      _isZh2EnTurn = zh2en;
      _choices = choices;
      _pickedIndex = null;
    });

    if (_mode != _SprintQuizMode.card) {
      // Mirror the web portal: zh->en turns announce the prompt, en->zh
      // turns play the word itself, so every turn opens with audio.
      if (zh2en) {
        _speak('请选择正确的英文单词');
      } else {
        _speak(cur.word);
      }
    }
    _loadContext(cur.word);
  }

  List<_QuizChoice> _buildChoices(WordSprintEntry target, bool zh2en) {
    final pool = _items
        .where((e) => e.word.toLowerCase() != target.word.toLowerCase())
        .toList()
      ..shuffle(_rng);

    final targetLabel = zh2en ? target.word : target.conciseMeaning;
    final used = <String>{targetLabel.toLowerCase()};
    final out = <_QuizChoice>[
      _QuizChoice(label: targetLabel, isCorrect: true),
    ];

    for (final candidate in pool) {
      final label = zh2en ? candidate.word : candidate.conciseMeaning;
      if (label.isEmpty || label == '暂无释义') continue;
      if (!used.add(label.toLowerCase())) continue;
      out.add(_QuizChoice(label: label, isCorrect: false));
      if (out.length >= 4) break;
    }
    out.shuffle(_rng);
    return out;
  }

  Future<void> _loadContext(String word) async {
    setState(() => _loadingContext = true);
    final baseUrl = context.read<AppState>().cloudSyncConfig.baseUrl;
    WordSprintContext data;
    try {
      data = await _service.fetchContext(baseUrl, word, stage: _stage);
      if (_current?.word == word) {
        unawaited(
            OfflineContentCache.instance.writeWordContext(word, data));
      }
    } on Exception catch (error) {
      // Offline (or slow network): fall back to the cached context panel if
      // this word was opened before, otherwise show the panel without it.
      final cached =
          await OfflineContentCache.instance.readWordContext(word);
      if (cached == null) {
        debugPrint('[WordSprint] context load failed: $error');
        if (!mounted || _current?.word != word) return;
        setState(() => _loadingContext = false);
        return;
      }
      data = cached;
    }
    if (!mounted || _current?.word != word) return;
    setState(() {
      _contextData = data;
      _loadingContext = false;
    });
  }

  /// One-time notice flag: a toast on every turn would be too noisy.
  bool _ttsUnavailableNoted = false;

  Future<void> _speak(String text) async {
    if (text.trim().isEmpty) return;
    final appState = context.read<AppState>();
    try {
      final spoken = await _audio.speakText(
        text: text,
        edgeTtsConfig: appState.edgeTtsConfig,
        authToken: appState.cloudSyncConfig.token,
        localTtsEngine: appState.localTts,
        ttsModelDirPath: appState.ttsModels.localModelPath,
      );
      if (!spoken && mounted && !_ttsUnavailableNoted) {
        _ttsUnavailableNoted = true;
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('本机暂无可用的朗读引擎：请登录账号启用云端朗读，或在系统设置中安装语音包'),
        ));
      }
    } on Exception catch (error) {
      debugPrint('[WordSprint] speak failed: $error');
    }
  }

  Future<void> _pickChoice(int idx) async {
    if (_pickedIndex != null || idx < 0 || idx >= _choices.length) return;
    final cur = _current;
    if (cur == null) return;
    final chosen = _choices[idx];
    setState(() => _pickedIndex = idx);

    final appState = context.read<AppState>();
    appState.recordVocabularyReview(
      word: cur.word,
      accuracyPercent: chosen.isCorrect ? 88 : 40,
    );

    // 先把当前单词读完，再停顿约 1.2 秒才自动进入下一题：await 语音播放
    // 结束，避免下一 turn 的 stop() 把还没读完的发音掐断。
    final targetWord = cur.word;
    await _speak(targetWord);
    if (!mounted) return;

    if (chosen.isCorrect) {
      _autoNextTimer = Timer(const Duration(milliseconds: 1200), () {
        // 停顿期间用户手动翻页/切词时不再自动前进。
        if (mounted && _current?.word == targetWord) _step(1);
      });
    } else {
      appState.recordWordbookReview(word: cur.word, accuracyPercent: 0);
    }
  }

  void _step(int delta) {
    if (_items.isEmpty) return;
    final next = _index + delta;
    if (next >= _items.length) {
      final totalPages = (_total / 80).ceil().clamp(1, 9999);
      _loadPage(_page < totalPages ? _page + 1 : 1);
      return;
    }
    if (next < 0) {
      if (_page > 1) _loadPage(_page - 1, goLast: true);
      return;
    }
    setState(() => _index = next);
    _prepareTurn();
  }

  void _rateFsrs(double score) {
    final cur = _current;
    if (cur == null) return;
    context
        .read<AppState>()
        .recordVocabularyReview(word: cur.word, accuracyPercent: score);
    _step(1);
  }

  @override
  Widget build(BuildContext context) {
    final cur = _current;
    final answered = _pickedIndex != null;
    final showWordText = _mode == _SprintQuizMode.card || !_isZh2EnTurn || answered;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
      children: [
        // Stage filter chips
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: _stages
                .map((s) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(s.label),
                        selected: _stage == s.id,
                        onSelected: (_) {
                          setState(() => _stage = s.id);
                          _loadPage(1);
                        },
                      ),
                    ))
                .toList(growable: false),
          ),
        ),
        const SizedBox(height: 10),
        // Search + Mode selector
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _searchCtrl,
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => _loadPage(1),
                decoration: InputDecoration(
                  isDense: true,
                  prefixIcon: const Icon(Icons.search, size: 18),
                  hintText: '搜索单词或释义（共 $_total 词）',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            PopupMenuButton<_SprintQuizMode>(
              initialValue: _mode,
              onSelected: (m) {
                setState(() => _mode = m);
                _prepareTurn();
              },
              itemBuilder: (_) => const [
                PopupMenuItem(value: _SprintQuizMode.mixed, child: Text('4选1 混合')),
                PopupMenuItem(value: _SprintQuizMode.en2zh, child: Text('英 → 汉')),
                PopupMenuItem(value: _SprintQuizMode.zh2en, child: Text('汉 → 英')),
                PopupMenuItem(value: _SprintQuizMode.card, child: Text('纯卡片模式')),
              ],
              child: Chip(
                avatar: const Icon(Icons.tune_rounded, size: 16),
                label: Text(switch (_mode) {
                  _SprintQuizMode.mixed => '4选1 混合',
                  _SprintQuizMode.en2zh => '英→汉',
                  _SprintQuizMode.zh2en => '汉→英',
                  _SprintQuizMode.card => '纯卡片',
                }),
              ),
            ),
            const SizedBox(width: 8),
            FilterChip(
              label: const Text('只练错词'),
              selected: _wrongOnly,
              onSelected: (value) {
                setState(() {
                  _wrongOnly = value;
                  _items = _applyPoolFilter(_allItems);
                  _index = 0;
                });
                _prepareTurn();
              },
            ),
            const SizedBox(width: 8),
            IconButton(
              tooltip: '生词本',
              icon: const Icon(Icons.bookmark_outline),
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const WordbookView()),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (_isOfflineCache)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(
              children: [
                Icon(
                  Icons.cloud_off_outlined,
                  size: 16,
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '离线模式：展示本地缓存词库（连接服务器后自动更新）',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                  ),
                ),
              ],
            ),
          ),
        if (_loading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 48),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (_error != null)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Text('词库加载失败：$_error'),
                  const SizedBox(height: 10),
                  FilledButton(
                    onPressed: () => _loadPage(1),
                    child: const Text('重试'),
                  ),
                ],
              ),
            ),
          )
        else if (cur == null)
          const Center(
            child: Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Text('没有匹配的单词'),
            ),
          )
        else ...[
          // Word Hero Card
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
              side: BorderSide(color: AppTheme.border(context)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Row(
                    children: [
                      Chip(
                        label: Text(cur.stageLabel,
                            style: const TextStyle(fontSize: 11)),
                        visualDensity: VisualDensity.compact,
                      ),
                      const Spacer(),
                      Text(
                        '${(_page - 1) * 80 + _index + 1} / $_total',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppTheme.muted(context),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (_mode != _SprintQuizMode.card)
                    Text(
                      _isZh2EnTurn
                          ? '请选择正确的英文单词（4 选 1）'
                          : '听读音看单词，选择正确中文含义',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.brandIndigo,
                      ),
                    ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(
                          showWordText ? cur.word : cur.conciseMeaning,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: showWordText ? 34 : 22,
                            fontWeight: FontWeight.w800,
                            color: AppTheme.ink(context),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filledTonal(
                        onPressed: () => _speak(cur.word),
                        icon: const Icon(Icons.volume_up_rounded),
                        tooltip: '朗读单词',
                      ),
                    ],
                  ),
                  if (showWordText &&
                      (cur.phoneticUk.isNotEmpty ||
                          cur.phoneticUs.isNotEmpty ||
                          cur.phonetic.isNotEmpty)) ...[
                    const SizedBox(height: 4),
                    Text(
                      cur.phoneticUk.isNotEmpty || cur.phoneticUs.isNotEmpty
                          ? '英 /${cur.phoneticUk}/  ·  美 /${cur.phoneticUs}/'
                          : '/${cur.phonetic}/',
                      style: TextStyle(
                        fontSize: 13,
                        color: AppTheme.muted(context),
                      ),
                    ),
                  ],
                  if (_choices.isNotEmpty) ...[
                    const SizedBox(height: 16),
                    for (var i = 0; i < _choices.length; i++)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: SizedBox(
                          width: double.infinity,
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              alignment: Alignment.centerLeft,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 12,
                              ),
                              backgroundColor: _pickedIndex == null
                                  ? null
                                  : _choices[i].isCorrect
                                      ? Colors.green.withValues(alpha: 0.14)
                                      : _pickedIndex == i
                                          ? Colors.red.withValues(alpha: 0.12)
                                          : null,
                            ),
                            onPressed:
                                answered ? null : () => _pickChoice(i),
                            child: Text(
                              '${String.fromCharCode(65 + i)}. ${_choices[i].label}',
                              style: TextStyle(
                                color: AppTheme.ink(context),
                                fontSize: 14,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                  if (_mode == _SprintQuizMode.card || answered) ...[
                    const SizedBox(height: 10),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Theme.of(context)
                            .colorScheme
                            .surfaceContainerHighest,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        cur.conciseMeaning,
                        style: const TextStyle(fontSize: 15),
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      OutlinedButton(
                        onPressed: () => _step(-1),
                        child: const Text('← 上一词'),
                      ),
                      const SizedBox(width: 8),
                      OutlinedButton(
                        onPressed: () => _step(1),
                        child: const Text('下一词 →'),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: () => _rateFsrs(40),
                        child: const Text('忘记'),
                      ),
                      FilledButton.tonal(
                        onPressed: () => _rateFsrs(88),
                        child: const Text('记住'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          // Context: Sentences + Articles + Phrases + Related Words
          if (_loadingContext)
            const LinearProgressIndicator(minHeight: 2),
          if (cur.examples.isNotEmpty || _contextData.sentences.isNotEmpty)
            _ContextSection(
              title: '语境例句',
              children: [
                for (final e in cur.examples)
                  _ContextTile(
                    en: e.en,
                    zh: e.zh,
                    onSpeak: () => _speak(e.en),
                  ),
                for (final s in _contextData.sentences.take(4))
                  _ContextTile(
                    en: s.text,
                    zh: s.translation,
                    onSpeak: () => _speak(s.text),
                  ),
              ],
            ),
          if (_contextData.articles.isNotEmpty)
            _ContextSection(
              title: '关联文章与绘本',
              children: [
                for (final a in _contextData.articles)
                  _ContextTile(
                    badge: '${a.title} (${a.difficulty})',
                    en: a.excerptEn,
                    zh: a.matchZh,
                    onSpeak: () => _speak(a.excerptEn),
                  ),
              ],
            ),
          if (cur.phrases.isNotEmpty || _contextData.relatedWords.isNotEmpty)
            _ContextSection(
              title: '常用搭配与关联词',
              children: [
                for (final p in cur.phrases.take(5))
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Text('• ${p.phrase}  —  ${p.mean}'),
                  ),
                if (_contextData.relatedWords.isNotEmpty)
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: _contextData.relatedWords
                        .map((r) => ActionChip(
                              label: Text('${r.word} ${r.mean}'),
                              onPressed: () {
                                _searchCtrl.text = r.word;
                                _loadPage(1);
                              },
                            ))
                        .toList(growable: false),
                  ),
              ],
            ),
        ],
      ],
    );
  }
}

class _ContextSection extends StatelessWidget {
  const _ContextSection({required this.title, required this.children});
  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: AppTheme.border(context)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            ...children,
          ],
        ),
      ),
    );
  }
}

class _ContextTile extends StatelessWidget {
  const _ContextTile({
    this.badge,
    required this.en,
    required this.zh,
    required this.onSpeak,
  });

  final String? badge;
  final String en;
  final String zh;
  final VoidCallback onSpeak;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (badge != null) ...[
            Text(
              badge!,
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: AppTheme.brandIndigo,
              ),
            ),
            const SizedBox(height: 2),
          ],
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: Text(en, style: const TextStyle(fontSize: 14))),
              IconButton(
                onPressed: onSpeak,
                icon: const Icon(Icons.volume_up_outlined, size: 18),
                visualDensity: VisualDensity.compact,
              ),
            ],
          ),
          if (zh.isNotEmpty)
            Text(
              zh,
              style: TextStyle(fontSize: 12, color: AppTheme.muted(context)),
            ),
        ],
      ),
    );
  }
}
