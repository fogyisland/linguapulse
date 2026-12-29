import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lingua_pulse/core/services/system_tts_service.dart';

/// Exercises the platform-TTS channel client against a mocked messenger:
/// success, engine failure, and the unimplemented-channel fallback.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const MethodChannel channel = MethodChannel('linguapulse/system_tts');
  late SystemTtsService service;

  setUp(() {
    service = SystemTtsService();
  });

  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, null);
  });

  testWidgets('speak returns true when the platform engine finishes',
      (WidgetTester tester) async {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (MethodCall call) async {
      expect(call.method, 'speak');
      expect(call.arguments['text'], 'I want to grab a cup of coffee.');
      expect(call.arguments['speed'], 1.0);
      return true;
    });

    final bool played =
        await service.speak('I want to grab a cup of coffee.');
    expect(played, isTrue);
  });

  testWidgets('speak returns false when the engine reports failure',
      (WidgetTester tester) async {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (MethodCall call) async {
      throw PlatformException(code: 'no_voice', message: 'no English data');
    });

    final bool played = await service.speak('Hello', speed: 0.75);
    expect(played, isFalse);
  });

  testWidgets('speak returns false when the channel is unimplemented',
      (WidgetTester tester) async {
    // An unimplemented platform channel resolves with a null envelope, which
    // invokeMethod surfaces as MissingPluginException (never happens in
    // testWidgets implicitly, so mock the null reply explicitly).
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (MethodCall call) async => null);

    final bool played = await service.speak('Hello');
    expect(played, isFalse);
  });

  testWidgets('stop tolerates an unimplemented channel',
      (WidgetTester tester) async {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (MethodCall call) async => null);
    await service.stop();
  });
}
