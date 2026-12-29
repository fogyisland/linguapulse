import 'dart:convert';

import 'package:http/http.dart' as http;

import 'about_content.dart';

/// Loads the live about-page payload from the LinguaPulse cloud.
///
/// Both endpoints are public (no token required). Failures are not fatal: the
/// caller keeps the bundled [AboutContent.fallback] copy so the about page
/// stays usable offline, and the donation goal summary degrades independently.
class AboutService {
  AboutService({http.Client? httpClient})
      : _client = httpClient ?? http.Client();

  final http.Client _client;

  /// Fetches `GET /api/about` (plus the donation summary, best-effort) and
  /// merges it with the bundled content.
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
      final content = AboutContent.fromCloud(decoded);
      final summary = await loadDonationSummary(baseUrl: baseUrl);
      if (summary == null) return content;
      return content.withDonationSummary(summary);
    } catch (_) {
      return null;
    }
  }

  /// Fetches `GET /api/donations/summary` (goal progress + supporters).
  ///
  /// Best-effort: returns `null` on any failure so the about page still
  /// renders without the progress figures.
  Future<AboutDonationSummary?> loadDonationSummary({
    required String baseUrl,
  }) async {
    final cleanBase = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    if (cleanBase.isEmpty) return null;
    try {
      final res = await _client
          .get(Uri.parse('$cleanBase/api/donations/summary'))
          .timeout(const Duration(seconds: 6));
      if (res.statusCode < 200 || res.statusCode >= 300) return null;
      final decoded = jsonDecode(res.body.isEmpty ? '{}' : res.body);
      if (decoded is! Map<String, dynamic>) return null;
      return AboutDonationSummary.fromJson(decoded);
    } catch (_) {
      return null;
    }
  }

  /// Releases the underlying HTTP client.
  void dispose() => _client.close();
}
