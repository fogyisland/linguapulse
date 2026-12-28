import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../theme/theme_controller.dart';
import 'haptics.dart';

/// Header button that flips between the light ("白天") and dark ("黑夜")
/// themes. The icon shows the target mode: a sun while the dark theme is
/// active and a moon while the light theme is active.
class ThemeToggleButton extends StatelessWidget {
  const ThemeToggleButton({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<ThemeController>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final label = isDark ? '切换到白天模式' : '切换到黑夜模式';
    return IconButton(
      key: const ValueKey('theme-toggle'),
      tooltip: label,
      onPressed: () {
        AppHaptics.light();
        final next = isDark ? ThemeMode.light : ThemeMode.dark;
        controller.setThemeMode(next);
      },
      icon: Icon(isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
    );
  }
}
