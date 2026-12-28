/// Lifecycle state of the downloadable on-device ASR model.
enum AsrModelStatus {
  notDownloaded,
  downloading,
  ready,
  error,
}

/// One model artifact served by `GET /api/speech/models`.
class AsrModelFile {
  const AsrModelFile({
    required this.name,
    required this.size,
    required this.sha256,
    required this.url,
  });

  final String name;
  final int size;
  final String sha256;
  final String url;

  bool get isSafeName => RegExp(r'^[A-Za-z0-9._-]+$').hasMatch(name);

  Map<String, dynamic> toJson() => {
        'name': name,
        'size': size,
        'sha256': sha256,
        'url': url,
      };

  factory AsrModelFile.fromJson(Map<String, dynamic> json) {
    return AsrModelFile(
      name: '${json['name'] ?? ''}',
      size: (json['size'] as num?)?.toInt() ?? 0,
      sha256: '${json['sha256'] ?? ''}',
      url: '${json['url'] ?? ''}',
    );
  }
}

/// Metadata for one downloadable ASR model package.
class AsrModelInfo {
  const AsrModelInfo({
    required this.id,
    required this.name,
    required this.description,
    required this.license,
    required this.version,
    required this.sampleRate,
    required this.files,
  });

  final String id;
  final String name;
  final String description;
  final String license;
  final String version;
  final int sampleRate;
  final List<AsrModelFile> files;

  int get totalBytes => files.fold<int>(0, (sum, file) => sum + file.size);

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'description': description,
        'license': license,
        'version': version,
        'sampleRate': sampleRate,
        'totalBytes': totalBytes,
        'files': files.map((file) => file.toJson()).toList(),
      };

  factory AsrModelInfo.fromJson(Map<String, dynamic> json) {
    final rawFiles = json['files'];
    final files = rawFiles is List
        ? rawFiles
            .whereType<Map>()
            .map((f) => AsrModelFile.fromJson(Map<String, dynamic>.from(f)))
            .toList()
        : const <AsrModelFile>[];
    final id = '${json['id'] ?? ''}';
    return AsrModelInfo(
      id: id,
      name: '${json['name'] ?? id}',
      description: '${json['description'] ?? ''}',
      license: '${json['license'] ?? ''}',
      version: '${json['version'] ?? '1'}',
      sampleRate: (json['sampleRate'] as num?)?.toInt() ?? 16000,
      files: files,
    );
  }
}