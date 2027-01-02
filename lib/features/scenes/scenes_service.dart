import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'scene_models.dart';

/// HTTP client for the scene-based dialogue trainer.
///
/// All requests go to the LinguaPulse portal the account is signed into
/// (`appState.cloudBaseUrl`). Catalog and detail endpoints are public; the
/// progress endpoint requires the session bearer token and silently yields
/// an empty map for guests.
class ScenesService {
  ScenesService({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  static const Duration _timeout = Duration(seconds: 12);

  String _cleanBase(String baseUrl) =>
      baseUrl.trim().replaceAll(RegExp(r'/+$'), '');

  Future<List<SceneSummary>> fetchCatalog(String baseUrl) async {
    final uri = Uri.parse('${_cleanBase(baseUrl)}/api/scenes');
    final response = await _client.get(uri).timeout(_timeout);
    final decoded = _decodeOrThrow(response);
    final rawScenes = decoded['scenes'];
    if (rawScenes is! List) {
      throw const ScenesServiceException('场景目录返回格式无效');
    }
    return rawScenes
        .whereType<Map>()
        .map((item) => SceneSummary.fromJson(Map<String, dynamic>.from(item)))
        .toList(growable: false);
  }

  Future<SceneDetail> fetchScene(String baseUrl, String sceneId) async {
    final uri = Uri.parse(
        '${_cleanBase(baseUrl)}/api/scenes/${Uri.encodeComponent(sceneId)}');
    final response = await _client.get(uri).timeout(_timeout);
    final decoded = _decodeOrThrow(response);
    final rawScene = decoded['scene'];
    if (rawScene is! Map) {
      throw ScenesServiceException('场景不存在或尚未上线（$sceneId）');
    }
    return SceneDetail.fromJson(Map<String, dynamic>.from(rawScene));
  }

  Future<Map<String, SceneProgress>> fetchProgress(
    String baseUrl,
    String authToken,
  ) async {
    final token = authToken.trim();
    if (token.isEmpty) return const {};
    final uri = Uri.parse('${_cleanBase(baseUrl)}/api/scenes/progress');
    final response = await _client
        .get(uri, headers: {'Authorization': 'Bearer $token'})
        .timeout(_timeout);
    if (response.statusCode == 401) {
      // Stale session: treat as signed-out instead of failing the page.
      return const {};
    }
    final decoded = _decodeOrThrow(response);
    final rawProgress = decoded['progress'];
    if (rawProgress is! Map) return const {};
    final result = <String, SceneProgress>{};
    rawProgress.forEach((key, value) {
      if (value is Map) {
        final entry = SceneProgress.tryFromJson(
          key.toString(),
          Map<String, dynamic>.from(value),
        );
        if (entry != null) result[key.toString()] = entry;
      }
    });
    return result;
  }

  Map<String, dynamic> _decodeOrThrow(http.Response response) {
    final body = utf8.decode(response.bodyBytes, allowMalformed: true);
    if (response.statusCode != 200) {
      String message = '场景接口返回 ${response.statusCode}';
      if (body.trim().isNotEmpty) {
        try {
          final decoded = jsonDecode(body);
          if (decoded is Map && decoded['error'] is String) {
            message = decoded['error'] as String;
          }
        } on FormatException catch (error) {
          debugPrint('ScenesService error payload unparsable: $error');
        }
      }
      throw ScenesServiceException(message);
    }
    if (body.trim().isEmpty) {
      throw const ScenesServiceException('场景接口返回空内容');
    }
    final decoded = jsonDecode(body);
    if (decoded is! Map) {
      throw const ScenesServiceException('场景接口返回格式无效');
    }
    return Map<String, dynamic>.from(decoded);
  }
}

class ScenesServiceException implements Exception {
  const ScenesServiceException(this.message);

  final String message;

  @override
  String toString() => message;
}
