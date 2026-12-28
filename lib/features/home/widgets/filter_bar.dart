part of '../home_screen.dart';

class _FilterBar extends StatelessWidget {
  const _FilterBar({
    required this.difficulties,
    required this.selected,
    required this.searchController,
    required this.onSelectDifficulty,
    required this.onSearchChanged,
  });

  final List<String> difficulties;
  final String selected;
  final TextEditingController searchController;
  final ValueChanged<String> onSelectDifficulty;
  final ValueChanged<String> onSearchChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TextField(
          controller: searchController,
          onChanged: onSearchChanged,
          textInputAction: TextInputAction.search,
          decoration: InputDecoration(
            isDense: true,
            prefixIcon: const Icon(Icons.search, size: 20),
            hintText: '搜索单词、释义或分类',
            suffixIcon: searchController.text.isEmpty
                ? null
                : IconButton(
                    icon: const Icon(Icons.clear, size: 18),
                    onPressed: () {
                      searchController.clear();
                      onSearchChanged('');
                    },
                  ),
          ),
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 36,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: difficulties.length,
            separatorBuilder: (_, __) => const SizedBox(width: 6),
            itemBuilder: (context, i) {
              final d = difficulties[i];
              final isSelected = d == selected;
              final color =
                  d.isEmpty ? AppTheme.brandBlue : AppTheme.difficultyColor(d);
              return ChoiceChip(
                label: Text(d.isEmpty ? '全部' : d),
                selected: isSelected,
                selectedColor: color.withValues(alpha: 0.18),
                backgroundColor: Theme.of(context).colorScheme.surface,
                side: BorderSide(
                  color: isSelected ? color : AppTheme.border(context),
                ),
                labelStyle: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: isSelected ? color : AppTheme.muted(context),
                ),
                onSelected: (_) => onSelectDifficulty(d),
              );
            },
          ),
        ),
      ],
    );
  }
}
