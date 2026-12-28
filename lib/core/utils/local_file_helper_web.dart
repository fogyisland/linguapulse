import 'dart:typed_data';

import 'package:flutter/widgets.dart';
import 'package:http/http.dart' as http;

String joinLocalPath(String dir, String file) =>
    dir.endsWith('/') ? '$dir$file' : '$dir/$file';

bool localFileExists(String? path) => path != null && path.isNotEmpty;

Future<Uint8List?> readLocalFileBytes(String? path) async {
  if (path == null || path.isEmpty) return null;
  if (path.startsWith('blob:') ||
      path.startsWith('http://') ||
      path.startsWith('https://')) {
    final res = await http.get(Uri.parse(path));
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.bodyBytes;
    }
  }
  return null;
}

Future<String?> createTempWavPath() async =>
    'lingua_${DateTime.now().millisecondsSinceEpoch}.wav';

Widget buildLocalImage(
  String path, {
  BoxFit fit = BoxFit.cover,
  Widget Function(BuildContext, Object, StackTrace?)? errorBuilder,
}) {
  return const SizedBox.shrink();
}
