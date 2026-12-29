/// Lifecycle state of the downloadable on-device TTS model.
enum TtsModelStatus {
  notDownloaded,
  downloading,
  ready,
  error,
}

/// One model artifact served by `GET /api/speech/tts-models`.
class TtsModelFile {
  const TtsModelFile({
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

  factory TtsModelFile.fromJson(Map<String, dynamic> json) {
    return TtsModelFile(
      name: '${json['name'] ?? ''}',
      size: (json['size'] as num?)?.toInt() ?? 0,
      sha256: '${json['sha256'] ?? ''}',
      url: '${json['url'] ?? ''}',
    );
  }
}

/// Metadata for one downloadable offline TTS (Kokoro) model package.
class TtsModelInfo {
  const TtsModelInfo({
    required this.id,
    required this.name,
    required this.description,
    required this.license,
    required this.version,
    required this.sampleRate,
    required this.files,
    this.engine = 'kokoro',
  });

  final String id;
  final String name;
  final String description;
  final String license;
  final String version;
  final int sampleRate;
  final String engine;
  final List<TtsModelFile> files;

  int get totalBytes => files.fold<int>(0, (sum, file) => sum + file.size);

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'description': description,
        'license': license,
        'version': version,
        'sampleRate': sampleRate,
        'engine': engine,
        'totalBytes': totalBytes,
        'files': files.map((file) => file.toJson()).toList(),
      };

  factory TtsModelInfo.fromJson(Map<String, dynamic> json) {
    final rawFiles = json['files'];
    final files = rawFiles is List
        ? rawFiles
            .whereType<Map>()
            .map((f) => TtsModelFile.fromJson(Map<String, dynamic>.from(f)))
            .toList()
        : const <TtsModelFile>[];
    final id = '${json['id'] ?? ''}';
    return TtsModelInfo(
      id: id,
      name: '${json['name'] ?? id}',
      description: '${json['description'] ?? ''}',
      license: '${json['license'] ?? ''}',
      version: '${json['version'] ?? '1'}',
      sampleRate: (json['sampleRate'] as num?)?.toInt() ?? 24000,
      engine: '${json['engine'] ?? 'kokoro'}',
      files: files,
    );
  }
}
