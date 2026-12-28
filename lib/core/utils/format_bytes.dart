/// Formats a byte count as a compact human-readable size (MB/KB).
String formatFileSize(int bytes) {
  if (bytes <= 0) return '0 KB';
  const kb = 1024;
  const mb = 1024 * 1024;
  if (bytes < mb) return '${(bytes / kb).toStringAsFixed(0)} KB';
  final value = bytes / mb;
  return '${value.toStringAsFixed(value >= 100 ? 0 : 1)} MB';
}