import 'dart:convert';

import 'package:http/http.dart' as http;

import 'about_content.dart';

/// Loads the live about-page payload from the LinguaPulse cloud.
///
/// The endpoint is public (no token required). Failures are not fatal: the
/// caller keeps the bundled [AboutContent.fallback] copy so the about page
/// stays usable offline.
class AboutService {
  AboutService({http.Client? httpClient})
      : _client = httpClient ?? http.Client();

  final http.Client _client;

  /// Fetches `GET /api/about` and merges it with the bundled content.
  ///
  /// Returns `null` when the cloud cannot be reached or answers with an
  /// error, so the caller can keep showing the offline copy.
  Future<AboutContent?> load({required String baseUrl}) async {
    final cleanBase = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    if (cleanBase.isEmpty) return null;
    try {
      final res = await _client
          .get(Uri.parse('$cleanBase/api/about'))
          .timeout(const Duration(seconds: 6));
      if (res.statusCode < 200 || res.statusCode >= 300) return null;
      final decoded = jsonDecode(res.body.isEmpty ? '{}' : res.body);
      if (decoded is! Map<String, dynamic>) return null;
      return AboutContent.fromCloud(decoded);
    } catch (_) {
      return null;
    }
  }

  /// Releases the underlying HTTP client.
  void dispose() => _client.close();
}
