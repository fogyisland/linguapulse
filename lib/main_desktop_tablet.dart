import 'core/config/app_release_target.dart';
import 'main.dart' as app;

/// Release entrypoint 1: PC (Windows/macOS/Linux/Web) & Tablet (Android/iOS).
void main() => app.launchLinguaPulse(AppReleaseTarget.desktopTablet);
