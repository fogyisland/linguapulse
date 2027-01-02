import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';

/// 绘本制作工具：把 pack.json 与插图打包成后台可导入的 ZIP。
///
/// 工具本身不联网抓取内容，只负责把「清单 + 插图」组装成符合
/// `server/docs/picture-book-pack.md` 规范的压缩包；图片来源可以是本地文件
/// 路径或 http(s) 地址。
class StoryPackStudioPage extends StatefulWidget {
  const StoryPackStudioPage({super.key});

  @override
  State<StoryPackStudioPage> createState() => _StoryPackStudioPageState();
}

class _StoryPackImageSource {
  _StoryPackImageSource({this.packPath = '', this.source = ''});

  String packPath;
  String source;
}

class _StoryPackStudioPageState extends State<StoryPackStudioPage> {
  static const String _template = '''{
  "format": "linguapulse-story-pack",
  "version": 1,
  "books": [
    {
      "id": "my-book-001",
      "title": "My Little Book",
      "titleZh": "我的小书",
      "level": "A2",
      "topic": "Fables",
      "coverImage": "images/my-book-001/cover.webp",
      "sentences": [
        { "text": "Hello!", "translation": "你好！", "image": "images/my-book-001/01.webp" }
      ]
    }
  ]
}''';

  final TextEditingController _jsonCtrl = TextEditingController(text: _template);
  final TextEditingController _pathCtrl = TextEditingController();
  final TextEditingController _sourceCtrl = TextEditingController();
  final List<_StoryPackImageSource> _images = [];
  String _status = '';
  bool _busy = false;

  @override
  void dispose() {
    _jsonCtrl.dispose();
    _pathCtrl.dispose();
    _sourceCtrl.dispose();
    super.dispose();
  }

  void _addImageSource() {
    final packPath = _pathCtrl.text.trim();
    final source = _sourceCtrl.text.trim();
    if (packPath.isEmpty || source.isEmpty) {
      setState(() => _status = '请填写包内路径与图片来源');
      return;
    }
    setState(() {
      _images.add(_StoryPackImageSource(packPath: packPath, source: source));
      _pathCtrl.clear();
      _sourceCtrl.clear();
      _status = '已加入 ${_images.length} 张插图';
    });
  }

  Future<Uint8List> _readSource(String source) async {
    if (source.startsWith('http://') || source.startsWith('https://')) {
      final res = await http.get(Uri.parse(source)).timeout(const Duration(seconds: 30));
      if (res.statusCode < 200 || res.statusCode >= 300) {
        throw Exception('下载失败 (${res.statusCode})：$source');
      }
      return res.bodyBytes;
    }
    final file = File(source);
    if (!await file.exists()) throw Exception('本地文件不存在：$source');
    return file.readAsBytes();
  }

  Future<void> _buildPack() async {
    if (_busy) return;
    final raw = _jsonCtrl.text.trim();
    if (raw.isEmpty) {
      setState(() => _status = '请先填写 pack.json 内容');
      return;
    }
    Object manifest;
    try {
      manifest = jsonDecode(raw);
    } catch (error) {
      setState(() => _status = 'pack.json 不是合法 JSON：$error');
      return;
    }
    if (manifest is! Map<String, dynamic> ||
        manifest['format'] != 'linguapulse-story-pack') {
      setState(() => _status = 'pack.json 的 format 必须是 linguapulse-story-pack');
      return;
    }
    setState(() {
      _busy = true;
      _status = '正在打包…';
    });
    try {
      final files = <String, Uint8List>{
        'pack.json': Uint8List.fromList(utf8.encode(raw)),
      };
      for (final image in _images) {
        files[image.packPath] = await _readSource(image.source);
      }
      final zip = buildStoredZip(files);
      final dir = await getApplicationDocumentsDirectory();
      final stamp = DateTime.now()
          .toIso8601String()
          .substring(0, 19)
          .replaceAll(':', '-');
      final target = File('${dir.path}/story-pack-$stamp.zip');
      await target.writeAsBytes(zip, flush: true);
      if (!mounted) return;
      setState(() {
        _busy = false;
        _status =
            '已生成：${target.path}\n共 ${files.length} 个文件、${(zip.length / 1024).round()} KB';
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _status = '打包失败：$error';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('绘本制作工具')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          const Text(
            '1. 填写 pack.json（格式见后台「绘本导入 → 下载打包规范」）',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _jsonCtrl,
            maxLines: 12,
            minLines: 6,
            style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
            decoration: const InputDecoration(
              isDense: true,
              border: OutlineInputBorder(),
              hintText: 'pack.json 内容',
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            '2. 加入插图（包内路径 = 本地文件路径或 http(s) 地址）',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _pathCtrl,
            style: const TextStyle(fontSize: 12),
            decoration: const InputDecoration(
              isDense: true,
              border: OutlineInputBorder(),
              hintText: '包内路径，如 images/my-book-001/01.webp',
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _sourceCtrl,
            style: const TextStyle(fontSize: 12),
            decoration: const InputDecoration(
              isDense: true,
              border: OutlineInputBorder(),
              hintText: '来源，如 D:\\book\\01.webp 或 https://…/01.webp',
            ),
          ),
          const SizedBox(height: 8),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: _addImageSource,
              icon: const Icon(Icons.add, size: 16),
              label: const Text('加入这张插图'),
            ),
          ),
          if (_images.isNotEmpty) ...[
            const SizedBox(height: 8),
            for (var index = 0; index < _images.length; index += 1)
              ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text(
                  _images[index].packPath,
                  style: const TextStyle(fontSize: 12),
                ),
                subtitle: Text(
                  _images[index].source,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 11),
                ),
                trailing: IconButton(
                  tooltip: '移除',
                  icon: const Icon(Icons.close, size: 16),
                  onPressed: () => setState(() => _images.removeAt(index)),
                ),
              ),
          ],
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _busy ? null : _buildPack,
            icon: const Icon(Icons.inventory_2_outlined, size: 18),
            label: Text(_busy ? '正在打包…' : '生成压缩包'),
          ),
          if (_status.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              _status,
              style: TextStyle(
                fontSize: 12,
                color: _status.startsWith('已生成') ? Colors.green : Colors.orange,
              ),
            ),
          ],
          const SizedBox(height: 12),
          const Text(
            '提示：生成后把 zip 上传到后台「内容 → 内容校对 → 绘本导入包」，先预检再正式导入。',
            style: TextStyle(fontSize: 11.5),
          ),
        ],
      ),
    );
  }
}

/// Builds a ZIP archive with stored (uncompressed) entries.
///
/// The importer reads both stored and deflated entries, and a picture-book
/// pack is usually a few megabytes, so storing avoids a deflate
/// implementation in the app.
Uint8List buildStoredZip(Map<String, Uint8List> files) {
  final output = BytesBuilder();
  final central = BytesBuilder();
  var offset = 0;
  var count = 0;

  for (final entry in files.entries) {
    final nameBytes = Uint8List.fromList(utf8.encode(entry.key));
    final data = entry.value;
    final crc = crc32(data);

    final local = ByteData(30);
    local.setUint32(0, 0x04034b50, Endian.little);
    local.setUint16(4, 20, Endian.little);
    local.setUint16(6, 0, Endian.little);
    local.setUint16(8, 0, Endian.little);
    local.setUint16(10, 0, Endian.little);
    local.setUint16(12, 0x21, Endian.little);
    local.setUint32(14, crc, Endian.little);
    local.setUint32(18, data.length, Endian.little);
    local.setUint32(22, data.length, Endian.little);
    local.setUint16(26, nameBytes.length, Endian.little);
    output.add(local.buffer.asUint8List());
    output.add(nameBytes);
    output.add(data);

    final centralHeader = ByteData(46);
    centralHeader.setUint32(0, 0x02014b50, Endian.little);
    centralHeader.setUint16(4, 20, Endian.little);
    centralHeader.setUint16(6, 20, Endian.little);
    centralHeader.setUint32(16, crc, Endian.little);
    centralHeader.setUint32(20, data.length, Endian.little);
    centralHeader.setUint32(24, data.length, Endian.little);
    centralHeader.setUint16(28, nameBytes.length, Endian.little);
    centralHeader.setUint32(42, offset, Endian.little);
    central.add(centralHeader.buffer.asUint8List());
    central.add(nameBytes);

    offset += 30 + nameBytes.length + data.length;
    count += 1;
  }

  final centralBytes = central.toBytes();
  final eocd = ByteData(22);
  eocd.setUint32(0, 0x06054b50, Endian.little);
  eocd.setUint16(8, count, Endian.little);
  eocd.setUint16(10, count, Endian.little);
  eocd.setUint32(12, centralBytes.length, Endian.little);
  eocd.setUint32(16, offset, Endian.little);
  output.add(centralBytes);
  output.add(eocd.buffer.asUint8List());
  return output.toBytes();
}

/// CRC-32 (IEEE) used by the ZIP container format.
int crc32(List<int> data) {
  var crc = 0xFFFFFFFF;
  for (final byte in data) {
    crc ^= byte;
    for (var bit = 0; bit < 8; bit += 1) {
      final mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xEDB88320 & mask);
    }
  }
  return (crc ^ 0xFFFFFFFF) & 0xFFFFFFFF;
}
