import 'dart:convert';

import 'package:crypto/crypto.dart';
import 'package:flutter/services.dart';

/// Loads and verifies the bundled encrypted WeChat donation QR code.
///
/// The raw image is stored as `assets/donation/wechat_qr.enc` with a
/// SHA-256 stream cipher + HMAC-SHA256 integrity tag so unpacking and
/// swapping the asset inside an APK/bundle is detected and rejected.
class EncryptedDonationQr {
  EncryptedDonationQr._();

  static const String assetPath = 'assets/donation/wechat_qr.enc';
  static const List<int> _magic = [0x4C, 0x50, 0x51, 0x52, 0x31]; // "LPQR1"
  static const int _nonceLen = 16;
  static const int _tagLen = 32;

  static Uint8List? _cached;

  static List<int> _deriveKey() => sha256
      .convert(utf8.encode('LinguaPulse::DonationQR::v1::fogyisland'))
      .bytes;

  /// Loads and caches the decrypted QR bytes from [assetPath], or returns
  /// `null` if the asset is missing or tampered with.
  static Future<Uint8List?> loadVerifiedBytes({AssetBundle? bundle}) async {
    if (_cached != null) return _cached;
    try {
      final data = await (bundle ?? rootBundle).load(assetPath);
      final raw = data.buffer.asUint8List(
        data.offsetInBytes,
        data.lengthInBytes,
      );
      final decoded = decryptAndVerify(raw);
      if (decoded != null) {
        _cached = decoded;
      }
      return decoded;
    } catch (_) {
      return null;
    }
  }

  /// Verifies the HMAC-SHA256 tag and decrypts [payload]; returns `null` if
  /// the header, length, or authentication tag is invalid.
  static Uint8List? decryptAndVerify(Uint8List payload) {
    final minLen = _magic.length + _nonceLen + _tagLen + 1;
    if (payload.length < minLen) return null;
    for (var i = 0; i < _magic.length; i++) {
      if (payload[i] != _magic[i]) return null;
    }

    final key = _deriveKey();
    final macInputEnd = payload.length - _tagLen;
    final macInput = payload.sublist(0, macInputEnd);
    final expectedTag = Hmac(sha256, key).convert(macInput).bytes;
    final actualTag = payload.sublist(macInputEnd);
    var diff = 0;
    for (var i = 0; i < _tagLen; i++) {
      diff |= expectedTag[i] ^ actualTag[i];
    }
    if (diff != 0) return null;

    final nonceStart = _magic.length;
    final ctStart = nonceStart + _nonceLen;
    final nonce = payload.sublist(nonceStart, ctStart);
    final ct = payload.sublist(ctStart, macInputEnd);

    final out = Uint8List(ct.length);
    var offset = 0;
    var counter = 0;
    while (offset < ct.length) {
      final counterBytes = [
        (counter >> 24) & 0xFF,
        (counter >> 16) & 0xFF,
        (counter >> 8) & 0xFF,
        counter & 0xFF,
      ];
      final block = sha256.convert([...key, ...nonce, ...counterBytes]).bytes;
      for (var i = 0; i < block.length && offset < ct.length; i++) {
        out[offset] = ct[offset] ^ block[i];
        offset++;
      }
      counter++;
    }
    return out;
  }
}
