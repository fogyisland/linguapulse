import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

/// One Edge TTS neural voice from the cloud catalogue (server
/// `GET /api/voice-catalog`, synced daily from the Microsoft voice list).
class EdgeVoiceCatalogEntry {
  const EdgeVoiceCatalogEntry({
    required this.shortName,
    required this.locale,
    required this.gender,
  });

  final String shortName;
  final String locale;
  final String gender;

  bool get isMultilingual => shortName.contains('Multilingual');

  String get languageTag => locale.split('-').first;

  factory EdgeVoiceCatalogEntry.fromJson(Map<String, dynamic> json) {
    return EdgeVoiceCatalogEntry(
      shortName: (json['shortName'] ?? '').toString(),
      locale: (json['locale'] ?? '').toString(),
      gender: (json['gender'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'shortName': shortName,
        'locale': locale,
        'gender': gender,
      };
}

/// Curated fallback used when the cloud catalogue is unreachable or has
/// never been audited on the server (`catalog: null`).
const List<EdgeVoiceCatalogEntry> kBundledEdgeVoices = [
  EdgeVoiceCatalogEntry(
      shortName: 'en-US-AriaNeural', locale: 'en-US', gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-US-JennyNeural', locale: 'en-US', gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-US-GuyNeural', locale: 'en-US', gender: 'Male'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-GB-SoniaNeural', locale: 'en-GB', gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-GB-RyanNeural', locale: 'en-GB', gender: 'Male'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-AU-NatashaNeural', locale: 'en-AU', gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'zh-CN-XiaoxiaoNeural', locale: 'zh-CN', gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'zh-CN-XiaoyiNeural', locale: 'zh-CN', gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'zh-CN-YunjianNeural', locale: 'zh-CN', gender: 'Male'),
  EdgeVoiceCatalogEntry(
      shortName: 'zh-CN-YunxiNeural', locale: 'zh-CN', gender: 'Male'),
  EdgeVoiceCatalogEntry(
      shortName: 'zh-CN-YunyangNeural', locale: 'zh-CN', gender: 'Male'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-US-AvaMultilingualNeural',
      locale: 'en-US',
      gender: 'Female'),
  EdgeVoiceCatalogEntry(
      shortName: 'en-US-AndrewMultilingualNeural',
      locale: 'en-US',
      gender: 'Male'),
];

/// Fetches and caches the full Edge TTS voice catalogue from the cloud.
///
/// Resolution order (never throws — the picker must always open):
/// 1. fresh local cache (≤ 7 days old),
/// 2. network fetch from `GET <baseUrl>/api/voice-catalog`,
/// 3. stale local cache,
/// 4. [kBundledEdgeVoices].
class EdgeVoiceCatalogService {
  EdgeVoiceCatalogService({
    http.Client? client,
    this.timeout = const Duration(seconds: 12),
  }) : _client = client ?? http.Client();

  static const String _cacheKey = 'edge_voice_catalog_cache_v1';
  static const Duration _cacheMaxAge = Duration(days: 7);

  final http.Client _client;
  final Duration timeout;
  Future<List<EdgeVoiceCatalogEntry>>? _inFlight;
  String? _inFlightKey;

  /// Coalesces concurrent loads for the same server/token into a single pass.
  Future<List<EdgeVoiceCatalogEntry>> load({
    required String baseUrl,
    String? token,
  }) {
    final key = '${baseUrl.trim()}|${token?.trim() ?? ''}';
    final pending = _inFlight;
    if (pending != null && _inFlightKey == key) return pending;
    final task = _load(baseUrl: baseUrl, token: token).whenComplete(() {
      if (_inFlightKey == key) {
        _inFlight = null;
        _inFlightKey = null;
      }
    });
    _inFlight = task;
    _inFlightKey = key;
    return task;
  }

  Future<List<EdgeVoiceCatalogEntry>> _load({
    required String baseUrl,
    required String? token,
  }) async {
    final cached = await _readCache();
    if (cached != null && _isFresh(cached.$1)) return cached.$2;

    final fetched = await _fetch(baseUrl: baseUrl, token: token);
    if (fetched != null && fetched.isNotEmpty) {
      await _writeCache(fetched);
      return fetched;
    }
    if (cached != null) {
      debugPrint('[EdgeVoiceCatalog] network unavailable, using stale cache');
      return cached.$2;
    }
    debugPrint('[EdgeVoiceCatalog] falling back to the bundled voice list');
    return kBundledEdgeVoices;
  }

  bool _isFresh(DateTime fetchedAt) =>
      DateTime.now().difference(fetchedAt) <= _cacheMaxAge;

  Future<(DateTime, List<EdgeVoiceCatalogEntry>)?> _readCache() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_cacheKey);
      if (raw == null || raw.isEmpty) return null;
      final doc = jsonDecode(raw);
      if (doc is! Map<String, dynamic>) return null;
      final fetchedAt =
          DateTime.tryParse((doc['fetchedAt'] ?? '').toString());
      final voices = _parseVoices(doc['voices']);
      if (fetchedAt == null || voices.isEmpty) return null;
      return (fetchedAt, voices);
    } on FormatException catch (error) {
      debugPrint('[EdgeVoiceCatalog] corrupted cache ignored: $error');
      return null;
    } on Exception catch (error) {
      debugPrint('[EdgeVoiceCatalog] cache read failed: $error');
      return null;
    }
  }

  Future<void> _writeCache(List<EdgeVoiceCatalogEntry> voices) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final doc = jsonEncode(<String, dynamic>{
        'fetchedAt': DateTime.now().toUtc().toIso8601String(),
        'voices': [for (final voice in voices) voice.toJson()],
      });
      await prefs.setString(_cacheKey, doc);
    } on Exception catch (error) {
      debugPrint('[EdgeVoiceCatalog] cache write failed: $error');
    }
  }

  Future<List<EdgeVoiceCatalogEntry>?> _fetch({
    required String baseUrl,
    required String? token,
  }) async {
    final normalizedBase =
        baseUrl.endsWith('/') ? baseUrl.substring(0, baseUrl.length - 1) : baseUrl;
    final endpoint = Uri.parse('$normalizedBase/api/voice-catalog');
    try {
      final response = await _client
          .get(
            endpoint,
            headers: <String, String>{
              if (token != null && token.trim().isNotEmpty)
                'Authorization': 'Bearer ${token.trim()}',
            },
          )
          .timeout(timeout);
      if (response.statusCode != 200) {
        debugPrint(
            '[EdgeVoiceCatalog] HTTP ${response.statusCode} from $endpoint');
        return null;
      }
      final body = jsonDecode(response.body);
      if (body is! Map<String, dynamic>) return null;
      return _parseVoices((body['catalog'] as Map<String, dynamic>?)?['voices']);
    } on TimeoutException catch (error) {
      debugPrint('[EdgeVoiceCatalog] fetch timeout: $error');
      return null;
    } on FormatException catch (error) {
      debugPrint('[EdgeVoiceCatalog] malformed response: $error');
      return null;
    } on Exception catch (error) {
      debugPrint('[EdgeVoiceCatalog] fetch failed: $error');
      return null;
    }
  }

  List<EdgeVoiceCatalogEntry> _parseVoices(dynamic raw) {
    if (raw is! List) return const [];
    final voices = <EdgeVoiceCatalogEntry>[];
    final seen = <String>{};
    for (final item in raw) {
      if (item is! Map<String, dynamic>) continue;
      final entry = EdgeVoiceCatalogEntry.fromJson(item);
      if (entry.shortName.isEmpty || entry.locale.isEmpty) continue;
      if (!seen.add(entry.shortName)) continue;
      voices.add(entry);
    }
    voices.sort((a, b) => a.locale == b.locale
        ? a.shortName.compareTo(b.shortName)
        : a.locale.compareTo(b.locale));
    return voices;
  }

  void dispose() {
    _client.close();
  }
}
