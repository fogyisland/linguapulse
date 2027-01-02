import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/models/review_card.dart';
import '../../core/services/app_state.dart';
import '../../core/services/speech_audio_service.dart';
import '../../core/services/word_sprint_service.dart';
import '../../core/theme/app_theme.dart';

/// 生词本：every word the learner missed or bookmarked, taken from the FSRS
/// cards of type [ReviewItemType.wordbook]. Mirrors the portal's `/wordbook`
/// workspace — search, mastery state and a flash-card review pass.
class WordbookView extends StatefulWidget {
  const WordbookView({super.key, this.service});

  final WordSprintService? service;

  @override
  State<WordbookView> createState() => _WordbookViewState();
}

class _WordbookViewState extends State<WordbookView> {
  late final WordSprintService _service = widget.service ?? WordSprintService();
  final SpeechAudioService _audio = SpeechAudioService();
  final TextEditingController _searchCtrl = TextEditingController();

  Map<String, WordSprintEntry> _entries = const {};
  bool _loading = true;
  String? _error;
  int _reviewIndex = -1;
  bool _revealed = false;

  @override
  void initState() {
    super.initState();
    _loadEntries();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _audio.dispose();
    super.dispose();
  }

  List<ReviewCard> get _cards {
    final all = context
        .read<AppState>()
        .reviewCards
        .where((card) => card.itemType == ReviewItemType.wordbook)
        .toList();
    final needle = _searchCtrl.text.trim().toLowerCase();
    if (needle.isEmpty) return all;
    return all.where((card) {
      final entry = _entries[_wordOf(card)];
      final meanings = entry == null
          ? ''
          : entry.translations.map((t) => t.mean).join(' ');
      return _wordOf(card).contains(needle) || meanings.contains(needle);
    }).toList(growable: false);
  }

  String _wordOf(ReviewCard card) =>
      card.sentenceId.replaceFirst('wordbook:', '').trim().toLowerCase();

  Future<void> _loadEntries() async {
    final appState = context.read<AppState>();
    final words = appState.reviewCards
        .where((card) => card.itemType == ReviewItemType.wordbook)
        .map(_wordOf)
        .where((word) => word.isNotEmpty)
        .toList(growable: false);
    if (words.isEmpty) {
      setState(() {
        _loading = false;
        _entries = const {};
      });
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final items = await _service.lookupWords(
        appState.cloudSyncConfig.baseUrl,
        words,
      );
      if (!mounted) return;
      setState(() {
        _entries = {for (final item in items) item.word.toLowerCase(): item};
        _loading = false;
      });
    } on Exception catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.toString().replaceFirst(RegExp(r'^Exception: '), '');
        _loading = false;
      });
    }
  }

  Future<void> _speak(String text) async {
    final appState = context.read<AppState>();
    try {
      await _audio.speakText(
        text: text,
        edgeTtsConfig: appState.edgeTtsConfig,
        authToken: appState.cloudSyncConfig.token,
        localTtsEngine: appState.localTts,
        ttsModelDirPath: appState.ttsModels.localModelPath,
      );
    } on Exception catch (error) {
      debugPrint('[Wordbook] speak failed: $error');
    }
  }

  void _rate(ReviewCard card, double accuracy) {
    context
        .read<AppState>()
        .recordWordbookReview(word: card.label, accuracyPercent: accuracy);
    setState(() {
      _reviewIndex = -1;
      _revealed = false;
    });
  }

  String _meaningOf(ReviewCard card) {
    final entry = _entries[_wordOf(card)];
    if (entry == null || entry.translations.isEmpty) return '暂无释义';
    return entry.translations
        .take(2)
        .map((t) => t.pos.isEmpty ? t.mean : '${t.pos} ${t.mean}')
        .join('；');
  }

  @override
  Widget build(BuildContext context) {
    final cards = _cards;
    final reviewing = _reviewIndex >= 0 && _reviewIndex < cards.length;
    return Scaffold(
      appBar: AppBar(
        title: const Text('生词本'),
        actions: [
          IconButton(
            tooltip: '开始复习',
            icon: const Icon(Icons.play_circle_outline),
            onPressed: cards.isEmpty
                ? null
                : () => setState(() {
                      _reviewIndex = 0;
                      _revealed = false;
                    }),
          ),
          IconButton(
            tooltip: '刷新释义',
            icon: const Icon(Icons.refresh),
            onPressed: _loadEntries,
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('释义加载失败：$_error'),
                        const SizedBox(height: 10),
                        FilledButton(
                          onPressed: _loadEntries,
                          child: const Text('重试'),
                        ),
                      ],
                    ),
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                  children: [
                    TextField(
                      controller: _searchCtrl,
                      onChanged: (_) => setState(() {}),
                      decoration: InputDecoration(
                        isDense: true,
                        prefixIcon: const Icon(Icons.search, size: 18),
                        hintText: '搜索单词或释义（共 ${cards.length} 词）',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    if (reviewing) _buildReviewCard(cards[_reviewIndex]),
                    if (cards.isEmpty)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 40),
                        child: Center(
                          child: Text('生词本还是空的：在速记或精听里答错的词会出现在这里'),
                        ),
                      ),
                    for (final card in cards) _buildRow(card),
                  ],
                ),
    );
  }

  Widget _buildReviewCard(ReviewCard card) {
    final entry = _entries[_wordOf(card)];
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: AppTheme.border(context)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          children: [
            Text(
              entry?.word ?? card.label,
              style: TextStyle(
                fontSize: 30,
                fontWeight: FontWeight.w800,
                color: AppTheme.ink(context),
              ),
            ),
            if (entry != null && entry.phonetic.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text('/${entry.phonetic}/',
                    style: TextStyle(color: AppTheme.muted(context))),
              ),
            const SizedBox(height: 10),
            if (_revealed)
              Text(_meaningOf(card), style: const TextStyle(fontSize: 15))
            else
              OutlinedButton(
                onPressed: () => setState(() => _revealed = true),
                child: const Text('显示释义'),
              ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                OutlinedButton(
                  onPressed: () => _rate(card, 40),
                  child: const Text('忘记'),
                ),
                FilledButton.tonal(
                  onPressed: () => _rate(card, 70),
                  child: const Text('模糊'),
                ),
                FilledButton(
                  onPressed: () => _rate(card, 88),
                  child: const Text('记住'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRow(ReviewCard card) {
    final entry = _entries[_wordOf(card)];
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: AppTheme.border(context)),
      ),
      child: ListTile(
        title: Text(entry?.word ?? card.label,
            style: const TextStyle(fontWeight: FontWeight.w800)),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(_meaningOf(card)),
            Text(
              '错误 ${card.lapses} 次 · 下次复习 ${card.dueDate}',
              style: TextStyle(fontSize: 12, color: AppTheme.muted(context)),
            ),
          ],
        ),
        trailing: IconButton(
          tooltip: '朗读',
          icon: const Icon(Icons.volume_up_outlined),
          onPressed: () => _speak(entry?.word ?? card.label),
        ),
      ),
    );
  }
}
