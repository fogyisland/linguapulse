import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'core/config/app_release_target.dart';
import 'core/models/lesson_item.dart';
import 'core/services/app_state.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/theme_controller.dart';
import 'core/widgets/haptics.dart';
import 'core/widgets/theme_toggle_button.dart';
import 'features/dictation/dictation_screen.dart';
import 'features/home/home_screen.dart';
import 'features/library/library_screen.dart';
import 'features/library/word_sprint_view.dart';
import 'features/pronunciation/pronunciation_screen.dart';
import 'features/scenes/scenes_catalog_screen.dart';
import 'features/settings/api_settings_screen.dart';
import 'features/about/about_screen.dart';
import 'features/splash/splash_screen.dart';

void main() => launchLinguaPulse();

void launchLinguaPulse([AppReleaseTarget? target]) {
  WidgetsFlutterBinding.ensureInitialized();
  final resolved = target ?? ReleaseProfile.resolveDefault();
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => AppState()..init(),
        ),
        ChangeNotifierProvider(
          create: (_) => ThemeController()..init(),
        ),
      ],
      child: LinguaPulseApp(target: resolved),
    ),
  );
}

class LinguaPulseApp extends StatelessWidget {
  const LinguaPulseApp({super.key, this.target});

  final AppReleaseTarget? target;

  @override
  Widget build(BuildContext context) {
    final profile = ReleaseProfile.of(target ?? ReleaseProfile.resolveDefault());
    final themeController = context.watch<ThemeController>();
    return MaterialApp(
      title: profile.displayName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(platform: profile.targetPlatform),
      darkTheme: AppTheme.dark(platform: profile.targetPlatform),
      themeMode: themeController.themeMode,
      scrollBehavior: _TargetScrollBehavior(profile.scrollPhysics),
      home: SplashScreen(profile: profile),
    );
  }
}

class _TargetScrollBehavior extends MaterialScrollBehavior {
  const _TargetScrollBehavior(this.physics);

  final ScrollPhysics physics;

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) => physics;
}

/// Opens the shared "关于项目" page from any workspace.
void openAboutScreen(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute<void>(builder: (_) => const AboutScreen()),
  );
}

/// Root shell hosting the seven top-level workspaces, adapting across
/// PC/Tablet (NavigationRail), Mobile Android (Material 3 NavigationBar),
/// and Mobile iOS (CupertinoTabBar). The compact phone bars drop the
/// accent-evaluation destination to stay scannable; speaking then opens as
/// a pushed route from the home card and the dictation follow-up CTA.
class MainShell extends StatefulWidget {
  const MainShell({super.key, required this.profile});

  final ReleaseProfile profile;

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  /// Canonical tab order: 0 学习路径, 1 单词速记, 2 绘本馆, 3 精听听写,
  /// 4 场景练习, 5 口音评测, 6 我的. The rail uses these verbatim; the
  /// compact bottom bars (Material + Cupertino) hide the accent-evaluation
  /// tab (5) and remap indices around it.
  static const int _tabHome = 0;
  static const int _tabDictation = 3;
  static const int _tabScenes = 4;
  static const int _tabSpeaking = 5;

  int _currentIndex = _tabHome;
  final Set<int> _visitedTabs = {_tabHome};

  /// Updated on every layout pass: true when the shell renders a bottom
  /// bar instead of the rail (phones and narrow windows).
  bool _isCompactTabs = false;

  static const List<String> _titles = [
    '学习路径',
    '单词速记',
    '绘本馆',
    '精听听写工作室',
    '场景练习',
    '口音评测工作室',
    '我的',
  ];

  /// The compact bottom bars skip [_tabSpeaking]; bar index [i] above it
  /// shifts back up by one into canonical space.
  static int _canonicalTabForBarIndex(int barIndex) =>
      barIndex < _tabSpeaking ? barIndex : barIndex + 1;

  static int _barIndexForCanonicalTab(int canonicalTab) =>
      canonicalTab <= _tabScenes ? canonicalTab : canonicalTab - 1;

  void _selectTab(int canonicalTab) {
    if (canonicalTab == _currentIndex) return;
    AppHaptics.light();
    setState(() {
      _currentIndex = canonicalTab;
      _visitedTabs.add(canonicalTab);
    });
  }

  /// Opens the accent-evaluation workspace. Wide layouts switch the rail
  /// tab; compact layouts push it as a route because the bottom bar has no
  /// speaking destination.
  void _openSpeaking() {
    if (_isCompactTabs) {
      AppHaptics.light();
      Navigator.of(context).push(MaterialPageRoute<void>(
        builder: (_) => const PronunciationScreen(),
      ));
      return;
    }
    _selectTab(_tabSpeaking);
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final accent = isDark ? AppTheme.inkDark : AppTheme.inkPrimary;
    // On 320px phones the header cannot fit the theme toggle, the about
    // button and the streak pill at once; the about entry stays reachable
    // from "我的" so the theme toggle wins the slot.
    final isNarrow = MediaQuery.sizeOf(context).width < 360;

    final screens = [
      HomeScreen(
        onOpenDictation: () => _selectTab(_tabDictation),
        onOpenSpeaking: _openSpeaking,
      ),
      _visitedTabs.contains(1)
          ? const WordSprintView()
          : const SizedBox.shrink(),
      _visitedTabs.contains(2)
          ? const LibraryScreen()
          : const SizedBox.shrink(),
      _visitedTabs.contains(3)
          ? DictationScreen(onProceedToSpeaking: _openSpeaking)
          : const SizedBox.shrink(),
      _visitedTabs.contains(4)
          ? const ScenesCatalogScreen()
          : const SizedBox.shrink(),
      _visitedTabs.contains(5)
          ? const PronunciationScreen()
          : const SizedBox.shrink(),
      _visitedTabs.contains(6)
          ? const ApiSettingsScreen()
          : const SizedBox.shrink(),
    ];

    final railDestinations = [
      const NavigationRailDestination(
        icon: Icon(Icons.route_outlined),
        selectedIcon: Icon(Icons.route),
        label: Text('学习路径'),
      ),
      const NavigationRailDestination(
        icon: Icon(Icons.bolt_outlined),
        selectedIcon: Icon(Icons.bolt),
        label: Text('单词速记'),
      ),
      const NavigationRailDestination(
        icon: Icon(Icons.auto_stories_outlined),
        selectedIcon: Icon(Icons.auto_stories),
        label: Text('绘本馆'),
      ),
      const NavigationRailDestination(
        icon: Icon(Icons.headphones_outlined),
        selectedIcon: Icon(Icons.headphones),
        label: Text('精听听写'),
      ),
      const NavigationRailDestination(
        icon: Icon(Icons.theater_comedy_outlined),
        selectedIcon: Icon(Icons.theater_comedy),
        label: Text('场景练习'),
      ),
      const NavigationRailDestination(
        icon: Icon(Icons.mic_none),
        selectedIcon: Icon(Icons.mic),
        label: Text('口音评测'),
      ),
      const NavigationRailDestination(
        icon: Icon(Icons.person_outline),
        selectedIcon: Icon(Icons.person),
        label: Text('我的'),
      ),
    ];

    // Six short labels keep every destination legible on a 320px phone.
    final barDestinations = [
      const NavigationDestination(
        icon: Icon(Icons.route_outlined),
        selectedIcon: Icon(Icons.route),
        label: '路径',
      ),
      const NavigationDestination(
        icon: Icon(Icons.bolt_outlined),
        selectedIcon: Icon(Icons.bolt),
        label: '速记',
      ),
      const NavigationDestination(
        icon: Icon(Icons.auto_stories_outlined),
        selectedIcon: Icon(Icons.auto_stories),
        label: '绘本',
      ),
      const NavigationDestination(
        icon: Icon(Icons.headphones_outlined),
        selectedIcon: Icon(Icons.headphones),
        label: '听写',
      ),
      const NavigationDestination(
        icon: Icon(Icons.theater_comedy_outlined),
        selectedIcon: Icon(Icons.theater_comedy),
        label: '场景',
      ),
      const NavigationDestination(
        icon: Icon(Icons.person_outline),
        selectedIcon: Icon(Icons.person),
        label: '我的',
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final isWide = widget.profile.preferNavigationRail
            ? constraints.maxWidth >= 600
            : constraints.maxWidth >= 760;
        // Bottom-bar layouts remap indices around the hidden speaking tab;
        // reading it in [_openSpeaking] keeps callbacks layout-aware.
        _isCompactTabs = !isWide;

        final bodyContent = Center(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: widget.profile.maxContentWidth),
            child: IndexedStack(
              index: _currentIndex,
              children: screens,
            ),
          ),
        );

        if (isWide) {
          final isExtended = constraints.maxWidth >= 1040;
          return Scaffold(
            body: SafeArea(
              child: Row(
                children: [
                  NavigationRail(
                    selectedIndex: _currentIndex,
                    onDestinationSelected: _selectTab,
                    extended: isExtended,
                    backgroundColor: Theme.of(context).colorScheme.surface,
                    indicatorColor: AppTheme.brandBlue.withValues(alpha: 0.12),
                    selectedIconTheme:
                        const IconThemeData(color: AppTheme.brandBlue),
                    selectedLabelTextStyle: const TextStyle(
                      color: AppTheme.brandBlue,
                      fontWeight: FontWeight.w700,
                    ),
                    unselectedIconTheme:
                        IconThemeData(color: AppTheme.muted(context)),
                    leading: Padding(
                      padding: const EdgeInsets.symmetric(
                          vertical: 16, horizontal: 12),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 42,
                            height: 42,
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [
                                  AppTheme.brandBlue,
                                  AppTheme.brandIndigo
                                ],
                              ),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(Icons.graphic_eq,
                                color: Colors.white, size: 24),
                          ),
                          if (isExtended) ...[
                            const SizedBox(height: 8),
                            const Text(
                              '灵光英语',
                              style: TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 15),
                            ),
                          ],
                        ],
                      ),
                    ),
                    trailing: const Expanded(
                      child: Align(
                        alignment: Alignment.bottomCenter,
                        child: Padding(
                          padding: EdgeInsets.only(bottom: 16),
                          child: _StreakPill(),
                        ),
                      ),
                    ),
                    destinations: railDestinations,
                  ),
                  const VerticalDivider(width: 1),
                  Expanded(
                    child: Column(
                      children: [
                        Container(
                          height: 60,
                          padding: const EdgeInsets.symmetric(horizontal: 24),
                          alignment: Alignment.centerLeft,
                          child: Row(
                            children: [
                              _AnimatedTitle(
                                  title: _titles[_currentIndex], color: accent),
                              const Spacer(),
                              const _HeaderPills(),
                              const SizedBox(width: 8),
                              const ThemeToggleButton(),
                              IconButton(
                                tooltip: '关于项目',
                                onPressed: () => openAboutScreen(context),
                                icon: const Icon(Icons.info_outline),
                              ),
                            ],
                          ),
                        ),
                        const Divider(height: 1),
                        Expanded(child: bodyContent),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        if (widget.profile.useCupertinoChrome) {
          return Scaffold(
            appBar: AppBar(
              centerTitle: true,
              title: _AnimatedTitle(title: _titles[_currentIndex], color: accent),
              actions: [
                const ThemeToggleButton(),
                if (!isNarrow)
                  Padding(
                    padding: const EdgeInsets.only(right: 4),
                    child: IconButton(
                      tooltip: '关于项目',
                      onPressed: () => openAboutScreen(context),
                      icon: const Icon(Icons.info_outline),
                    ),
                  ),
                const Padding(
                  padding: EdgeInsets.only(right: 12),
                  child: Center(child: _StreakPill()),
                ),
              ],
            ),
            body: bodyContent,
            bottomNavigationBar: CupertinoTabBar(
              currentIndex: _barIndexForCanonicalTab(_currentIndex),
              onTap: (index) => _selectTab(_canonicalTabForBarIndex(index)),
              activeColor: AppTheme.brandBlue,
              inactiveColor: AppTheme.muted(context),
              backgroundColor:
                  Theme.of(context).colorScheme.surface.withValues(alpha: 0.92),
              items: const [
                BottomNavigationBarItem(
                  icon: Icon(CupertinoIcons.compass),
                  activeIcon: Icon(CupertinoIcons.compass_fill),
                  label: '路径',
                ),
                BottomNavigationBarItem(
                  icon: Icon(CupertinoIcons.bolt),
                  activeIcon: Icon(CupertinoIcons.bolt_fill),
                  label: '速记',
                ),
                BottomNavigationBarItem(
                  icon: Icon(CupertinoIcons.book),
                  activeIcon: Icon(CupertinoIcons.book_fill),
                  label: '绘本',
                ),
                BottomNavigationBarItem(
                  icon: Icon(CupertinoIcons.headphones),
                  label: '听写',
                ),
                BottomNavigationBarItem(
                  icon: Icon(CupertinoIcons.chat_bubble_2),
                  activeIcon: Icon(CupertinoIcons.chat_bubble_2_fill),
                  label: '场景',
                ),
                BottomNavigationBarItem(
                  icon: Icon(CupertinoIcons.person),
                  activeIcon: Icon(CupertinoIcons.person_fill),
                  label: '我的',
                ),
              ],
            ),
          );
        }

        return Scaffold(
          appBar: AppBar(
            title: _AnimatedTitle(title: _titles[_currentIndex], color: accent),
            actions: [
              const ThemeToggleButton(),
              if (!isNarrow)
                IconButton(
                  tooltip: '关于项目',
                  onPressed: () => openAboutScreen(context),
                  icon: const Icon(Icons.info_outline),
                ),
              const Padding(
                padding: EdgeInsets.only(right: 12),
                child: Center(child: _StreakPill()),
              ),
            ],
          ),
          body: bodyContent,
          bottomNavigationBar: NavigationBar(
            selectedIndex: _barIndexForCanonicalTab(_currentIndex),
            onDestinationSelected: (index) =>
                _selectTab(_canonicalTabForBarIndex(index)),
            destinations: barDestinations,
          ),
        );
      },
    );
  }
}

class _AnimatedTitle extends StatelessWidget {
  const _AnimatedTitle({required this.title, required this.color});

  final String title;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 260),
      switchInCurve: Curves.easeOutCubic,
      transitionBuilder: (child, animation) => FadeTransition(
        opacity: animation,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.25), end: Offset.zero)
              .animate(animation),
          child: child,
        ),
      ),
      child: Text(
        title,
        key: ValueKey(title),
        style: TextStyle(
          fontSize: 20,
          fontWeight: FontWeight.w800,
          color: color,
          letterSpacing: -0.3,
        ),
      ),
    );
  }
}

/// Rebuilds only when [UserProgress] changes, not on lesson selection or
/// provider configuration updates.
class _StreakPill extends StatelessWidget {
  const _StreakPill();

  @override
  Widget build(BuildContext context) {
    return Selector<AppState, UserProgress>(
      selector: (_, state) => state.progress,
      builder: (context, progress, _) => _HeaderPill(
        icon: Icons.local_fire_department,
        color: Colors.deepOrange,
        text: '${progress.streakDays}天 · ${progress.totalXp} XP',
      ),
    );
  }
}

class _HeaderPills extends StatelessWidget {
  const _HeaderPills();

  @override
  Widget build(BuildContext context) {
    return Selector<AppState, UserProgress>(
      selector: (_, state) => state.progress,
      builder: (context, progress, _) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _HeaderPill(
            icon: Icons.bolt,
            color: AppTheme.amber,
            text: '今日 ${progress.todayXp}/${progress.dailyGoalXp} XP',
          ),
          const SizedBox(width: 8),
          _HeaderPill(
            icon: Icons.lightbulb_outline,
            color: AppTheme.emerald,
            text: '${progress.hintTokens} 提示卡',
          ),
        ],
      ),
    );
  }
}

class _HeaderPill extends StatelessWidget {
  const _HeaderPill({
    required this.icon,
    required this.color,
    required this.text,
  });

  final IconData icon;
  final Color color;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.border(context)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: color),
          const SizedBox(width: 5),
          Text(
            text,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppTheme.ink(context),
            ),
          ),
        ],
      ),
    );
  }
}
