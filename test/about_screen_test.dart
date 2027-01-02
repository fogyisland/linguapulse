import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:lingua_pulse/core/services/app_state.dart';
import 'package:lingua_pulse/features/about/about_content.dart';
import 'package:lingua_pulse/features/about/about_screen.dart';
import 'package:lingua_pulse/features/about/about_service.dart';
import 'package:lingua_pulse/features/about/encrypted_donation_qr.dart';
import 'package:provider/provider.dart';

/// Stub loader: returns the canned cloud payload (or `null` when offline).
class _StubAboutService extends AboutService {
  _StubAboutService(this.payload, [this.summary]);

  final Map<String, dynamic>? payload;
  final AboutDonationSummary? summary;

  @override
  Future<AboutContent?> load({required String baseUrl}) async {
    if (payload == null) return null;
    final content = AboutContent.fromCloud(payload!);
    if (summary == null) return content;
    return content.withDonationSummary(summary);
  }
}

/// Pumps the about page with a fresh, un-initialised [AppState].
Future<void> pumpAboutScreen(
  WidgetTester tester, {
  Map<String, dynamic>? payload,
  AboutDonationSummary? summary,
}) async {
  tester.view.physicalSize = const Size(1170, 2532);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    ChangeNotifierProvider(
      create: (_) => AppState(),
      child: MaterialApp(
        home: AboutScreen(service: _StubAboutService(payload, summary)),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

/// Scrolls the about list until [text] is visible.
Future<void> revealAboutText(WidgetTester tester, String text) async {
  final matches = find.text(text);
  if (matches.evaluate().isNotEmpty) {
    await tester.ensureVisible(matches.first);
    await tester.pumpAndSettle();
    return;
  }
  await tester.scrollUntilVisible(
    matches,
    320,
    scrollable: find.byType(Scrollable).first,
  );
  await tester.pumpAndSettle();
}

void main() {
  group('AboutContent', () {
    test('bundled copy documents the project, the author and the donation',
        () {
      const fallback = AboutContent.fallback;
      expect(fallback.projectName, 'LinguaPulse');
      expect(fallback.principles, isNotEmpty);
      expect(fallback.architecture.length, 4);
      expect(fallback.modules, isNotEmpty);
      expect(fallback.quality.length, 5);
      expect(fallback.email, contains('@'));
      expect(fallback.projects.first.title, '如果你觉得这个很好，帮助我们 Star 下');
      expect(fallback.donation.enabled, isFalse);
    });

    test('cloud payload replaces the author projects and the donation block',
        () {
      final merged = AboutContent.fromCloud({
        'project': {'version': '1.1.0'},
        'author': {
          'name': 'fogyisland',
          'email': '10853913@qq.com',
          'projects': [
            {
              'title': 'BoomingRouter',
              'url': 'https://github.com/fogyisland/BoomRouter',
              'summary': '自研代理客户端',
            },
          ],
        },
        'donation': {
          'enabled': true,
          'wechatId': 'lp-support',
          'note': '感谢支持服务器成本',
          'qrUrl': '/assets/donation/wechat-qr.png',
          'goalCents': 1000000,
          'goalNote': '服务器与维护费用',
        },
      });
      expect(merged.version, '1.1.0');
      expect(merged.projects.single.title, 'BoomingRouter');
      expect(merged.donation.enabled, isTrue);
      expect(merged.donation.wechatId, 'lp-support');
      expect(merged.donation.qrUrl, '/assets/donation/wechat-qr.png');
      expect(merged.donation.goalCents, 1000000);
      expect(merged.donation.goalNote, '服务器与维护费用');
    });

    test('donation summary parses goal progress and tolerates bad input', () {
      final summary = AboutDonationSummary.fromJson({
        'raisedCents': 17050,
        'supporters': 3,
      });
      expect(summary.raisedCents, 17050);
      expect(summary.supporters, 3);

      // Malformed / negative / missing fields degrade to zero.
      final empty = AboutDonationSummary.fromJson(null);
      expect(empty.raisedCents, 0);
      expect(empty.supporters, 0);
      final bad = AboutDonationSummary.fromJson({
        'raisedCents': 'not-a-number',
        'supporters': -4,
      });
      expect(bad.raisedCents, 0);
      expect(bad.supporters, 0);
    });

    test('withDonationSummary carries the progress into the payload copy', () {
      const base = AboutContent.fallback;
      const summary = AboutDonationSummary(
        raisedCents: 5000,
        supporters: 1,
      );
      final merged = base.withDonationSummary(summary);
      expect(merged.donationSummary, isNotNull);
      expect(merged.donationSummary!.raisedCents, 5000);
      expect(merged.donation.enabled, base.donation.enabled);
      expect(merged.projectName, base.projectName);
    });
  });

  group('AboutScreen', () {
    testWidgets('renders the bundled documentation when the cloud is offline',
        (tester) async {
      await pumpAboutScreen(tester);

      expect(find.text('关于项目'), findsOneWidget);
      expect(find.text('LinguaPulse'), findsOneWidget);
      expect(find.text('版本 v1.0.0'), findsOneWidget);
      expect(find.text('离线内置信息'), findsOneWidget);

      await revealAboutText(tester, '设计原则');
      expect(find.text('设计原则'), findsOneWidget);
      expect(find.text('云端是唯一权威'), findsOneWidget);

      await revealAboutText(tester, '项目构造方式');
      expect(find.text('项目构造方式'), findsOneWidget);

      await revealAboutText(tester, '作者与联系');
      expect(find.textContaining('10853913@qq.com'), findsOneWidget);

      await revealAboutText(tester, '如果你觉得这个很好，帮助我们 Star 下');
      expect(find.text('如果你觉得这个很好，帮助我们 Star 下'), findsOneWidget);
      expect(
        find.textContaining('https://github.com/fogyisland/linguapulse'),
        findsOneWidget,
      );

      await revealAboutText(tester, '支持项目');
      expect(find.textContaining('未开放捐助通道'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('shows the WeChat QR code and the live donation copy',
        (tester) async {
      await pumpAboutScreen(
        tester,
        payload: {
          'donation': {
            'enabled': true,
            'wechatId': 'lp-support',
            'note': '感谢支持服务器与离线模型成本',
            'qrUrl': '/assets/donation/wechat-qr.png',
          },
        },
      );

      expect(find.text('云端信息已同步'), findsOneWidget);

      await revealAboutText(tester, '支持项目');
      expect(find.text('支持项目 · 小额捐助'), findsOneWidget);
      expect(find.textContaining('感谢支持服务器与离线模型成本'), findsOneWidget);
      expect(find.textContaining('lp-support'), findsOneWidget);
      expect(find.byType(Image), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('shows the donation goal progress and the donate page link',
        (tester) async {
      await pumpAboutScreen(
        tester,
        payload: {
          'donation': {
            'enabled': true,
            'wechatId': 'lp-support',
            'note': '感谢支持',
            'qrUrl': '/assets/donation/wechat-qr.png',
            'goalCents': 1000000,
            'goalNote': '服务器与维护费用',
          },
        },
        summary: const AboutDonationSummary(
          raisedCents: 17050,
          supporters: 3,
        ),
      );

      await revealAboutText(tester, '目标用途：服务器与维护费用');
      expect(find.textContaining('¥170.5'), findsOneWidget);
      expect(find.textContaining('目标 ¥10000'), findsOneWidget);
      expect(find.textContaining('3 位支持者'), findsOneWidget);
      expect(find.byType(LinearProgressIndicator), findsOneWidget);
      expect(
        find.text('捐赠支持 · 填写金额与查看爱心榜单'),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    });
  });

  group('EncryptedDonationQr', () {
    testWidgets('decrypts bundled QR asset and rejects tampered bytes',
        (tester) async {
      final data = await rootBundle.load(EncryptedDonationQr.assetPath);
      final raw = data.buffer.asUint8List(
        data.offsetInBytes,
        data.lengthInBytes,
      );
      final decrypted = EncryptedDonationQr.decryptAndVerify(raw);
      expect(decrypted, isNotNull);
      expect(decrypted!.length, greaterThan(1000));
      // JPEG magic header FF D8 FF
      expect(decrypted[0], 0xFF);
      expect(decrypted[1], 0xD8);
      expect(decrypted[2], 0xFF);

      // Tampering with even one byte must fail HMAC verification.
      final tampered = Uint8List.fromList(raw);
      tampered[30] ^= 0x01;
      expect(EncryptedDonationQr.decryptAndVerify(tampered), isNull);
    });
  });
}
