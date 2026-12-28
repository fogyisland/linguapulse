import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/widgets.dart';
import 'package:path_provider/path_provider.dart';

String joinLocalPath(String dir, String file) =>
    '$dir${Platform.pathSeparator}$file';

bool localFileExists(String? path) =>
    path != null && path.isNotEmpty && File(path).existsSync();

Future<Uint8List?> readLocalFileBytes(String? path) async {
  if (!localFileExists(path)) return null;
  return File(path!).readAsBytes();
}

Future<String?> createTempWavPath() async {
  final tempDir = await getTemporaryDirectory();
  return '${tempDir.path}${Platform.pathSeparator}'
      'lingua_${DateTime.now().millisecondsSinceEpoch}.wav';
}

Widget buildLocalImage(
  String path, {
  BoxFit fit = BoxFit.cover,
  Widget Function(BuildContext, Object, StackTrace?)? errorBuilder,
}) {
  return Image.file(
    File(path),
    fit: fit,
    errorBuilder: errorBuilder,
  );
}
