import 'dart:typed_data';

/// Wraps raw 16kHz mono 16-bit PCM samples into a standard RIFF/WAV byte buffer
/// expected by Azure Speech, SpeechSuper, and ELSA REST endpoints.
class WavEncoder {
  static Uint8List encodePcm16({
    required Int16List pcmSamples,
    int sampleRate = 16000,
    int channels = 1,
  }) {
    final dataByteLength = pcmSamples.length * 2;
    final totalLength = 44 + dataByteLength;
    final buffer = ByteData(totalLength);

    // RIFF header
    _writeAscii(buffer, 0, 'RIFF');
    buffer.setUint32(4, 36 + dataByteLength, Endian.little);
    _writeAscii(buffer, 8, 'WAVE');

    // fmt chunk
    _writeAscii(buffer, 12, 'fmt ');
    buffer.setUint32(16, 16, Endian.little); // PCM chunk size
    buffer.setUint16(20, 1, Endian.little); // AudioFormat = 1 (PCM)
    buffer.setUint16(22, channels, Endian.little);
    buffer.setUint32(24, sampleRate, Endian.little);
    buffer.setUint32(28, sampleRate * channels * 2, Endian.little); // ByteRate
    buffer.setUint16(32, channels * 2, Endian.little); // BlockAlign
    buffer.setUint16(34, 16, Endian.little); // BitsPerSample

    // data chunk
    _writeAscii(buffer, 36, 'data');
    buffer.setUint32(40, dataByteLength, Endian.little);

    for (var i = 0; i < pcmSamples.length; i++) {
      buffer.setInt16(44 + i * 2, pcmSamples[i], Endian.little);
    }

    return buffer.buffer.asUint8List();
  }

  static void _writeAscii(ByteData data, int offset, String value) {
    for (var i = 0; i < value.length; i++) {
      data.setUint8(offset + i, value.codeUnitAt(i));
    }
  }

  /// Decodes 16-bit PCM samples from a RIFF/WAVE buffer into normalized
  /// floats in [-1, 1]. Chunk headers are scanned so recorders that prepend
  /// extra chunks (LIST, fact, JUNK) before `data` still decode correctly.
  static Float32List decodePcm16ToFloat(Uint8List wavBytes) {
    if (wavBytes.length < 12) return Float32List(0);
    if (_readAscii(wavBytes, 0, 4) != 'RIFF' ||
        _readAscii(wavBytes, 8, 4) != 'WAVE') {
      return Float32List(0);
    }
    final view = ByteData.sublistView(wavBytes);
    var offset = 12;
    while (offset + 8 <= wavBytes.length) {
      final chunkId = _readAscii(wavBytes, offset, 4);
      final chunkSize = view.getUint32(offset + 4, Endian.little);
      final dataStart = offset + 8;
      if (chunkId == 'data') {
        var dataEnd = dataStart + chunkSize;
        if (chunkSize == 0 || dataEnd > wavBytes.length) {
          dataEnd = wavBytes.length;
        }
        return _pcm16ChunkToFloat(wavBytes, dataStart, dataEnd);
      }
      final next = dataStart + chunkSize + (chunkSize.isOdd ? 1 : 0);
      if (next <= offset || next > wavBytes.length) break;
      offset = next;
    }
    return Float32List(0);
  }

  static Float32List _pcm16ChunkToFloat(
    Uint8List bytes,
    int start,
    int end,
  ) {
    final sampleCount = end > start ? (end - start) ~/ 2 : 0;
    if (sampleCount <= 0) return Float32List(0);
    final view = ByteData.sublistView(bytes, start, start + sampleCount * 2);
    final floats = Float32List(sampleCount);
    for (var i = 0; i < sampleCount; i++) {
      floats[i] = view.getInt16(i * 2, Endian.little) / 32768.0;
    }
    return floats;
  }

  static String _readAscii(Uint8List bytes, int offset, int length) {
    if (offset + length > bytes.length) return '';
    return String.fromCharCodes(bytes.sublist(offset, offset + length));
  }
}
