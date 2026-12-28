import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart' show Brightness, ThemeMode;
import 'package:shared_preferences/shared_preferences.dart';

/// Persists the user's light/dark appearance choice on the device.
///
/// Before the user makes an explicit choice the controller stays on
/// [ThemeMode.system], so the app follows the operating system. Once the
/// toggle in the header (or the appearance switch in "我的") is used, the
/// choice is stored under [storageKey] and restored on every launch.
class ThemeController extends ChangeNotifier {
  ThemeController({SharedPreferences? preferences})
      : _preferences = preferences;

  static const String storageKey = 'lp_theme_mode';
  static const String lightValue = 'light';
  static const String darkValue = 'dark';

  SharedPreferences? _preferences;
  ThemeMode _themeMode = ThemeMode.system;
  bool _isLoaded = false;

  ThemeMode get themeMode => _themeMode;
  bool get isLoaded => _isLoaded;
  bool get isDarkMode => _themeMode == ThemeMode.dark;

  /// Restores the stored preference; failures degrade to following the system.
  Future<void> init() async {
    try {
      final prefs = _preferences ?? await SharedPreferences.getInstance();
      _preferences = prefs;
      final stored = prefs.getString(storageKey);
      if (stored == darkValue) {
        _themeMode = ThemeMode.dark;
      } else if (stored == lightValue) {
        _themeMode = ThemeMode.light;
      } else {
        _themeMode = ThemeMode.system;
      }
    } catch (error, stack) {
      debugPrint('ThemeController init failed: $error\n$stack');
    } finally {
      _isLoaded = true;
      notifyListeners();
    }
  }

  /// Switches to the opposite of the currently visible [currentBrightness].
  Future<void> toggle(Brightness currentBrightness) {
    final next = currentBrightness == Brightness.dark
        ? ThemeMode.light
        : ThemeMode.dark;
    return setThemeMode(next);
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    if (mode == _themeMode) return;
    _themeMode = mode;
    notifyListeners();
    await _persist(mode);
  }

  Future<void> _persist(ThemeMode mode) async {
    try {
      final prefs = _preferences ?? await SharedPreferences.getInstance();
      _preferences = prefs;
      if (mode == ThemeMode.system) {
        await prefs.remove(storageKey);
      } else {
        await prefs.setString(
          storageKey,
          mode == ThemeMode.dark ? darkValue : lightValue,
        );
      }
    } catch (error, stack) {
      debugPrint('ThemeController persist failed: $error\n$stack');
    }
  }
}
