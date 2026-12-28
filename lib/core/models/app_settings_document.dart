import '../services/spaced_repetition.dart';
import 'cloud_provider_config.dart';

/// Serializable document mirroring the user's device configuration between
/// the app and the cloud account (`GET/PUT /api/users/me/settings`).
///
/// Every field is optional so a partial cloud document (for example one saved
/// by an older app version) only overrides the settings it actually contains.
class AppSettingsDocument {
  const AppSettingsDocument({
    this.routingMode,
    this.activeProvider,
    this.providerConfigs = const {},
    this.edgeTtsConfig,
    this.reviewCards,
    this.totalReviews,
    this.newBestCount,
    this.updatedAt = '',
  });

  final HybridRoutingMode? routingMode;
  final CloudProviderType? activeProvider;
  final Map<CloudProviderType, CloudProviderConfig> providerConfigs;
  final EdgeTtsConfig? edgeTtsConfig;
  final Map<String, ReviewCard>? reviewCards;
  final int? totalReviews;
  final int? newBestCount;

  /// Last-write-wins timestamp shared with the cloud.
  final String updatedAt;

  Map<String, dynamic> toJson() => {
        if (routingMode != null) 'routingMode': routingMode!.id,
        if (activeProvider != null) 'activeProvider': activeProvider!.id,
        'providers': {
          for (final entry in providerConfigs.entries)
            entry.key.id: _providerToJson(entry.value),
        },
        if (edgeTtsConfig != null) 'edgeTts': _edgeTtsToJson(edgeTtsConfig!),
        if (reviewCards != null)
          'reviewState': {
            'cards': {
              for (final entry in reviewCards!.entries)
                entry.key: entry.value.toJson(),
            },
            if (totalReviews != null) 'totalReviews': totalReviews,
            if (newBestCount != null) 'newBestCount': newBestCount,
          },
        if (updatedAt.isNotEmpty) 'updatedAt': updatedAt,
      };

  /// Parses a cloud settings document. Returns `null` when [raw] is absent or
  /// contains nothing this version understands.
  static AppSettingsDocument? tryParse(Map<String, dynamic>? raw) {
    if (raw == null || raw.isEmpty) return null;

    HybridRoutingMode? routingMode;
    final rawRouting = _asString(raw['routingMode']);
    if (rawRouting != null && rawRouting.trim().isNotEmpty) {
      routingMode = HybridRoutingMode.fromId(rawRouting.trim());
    }

    CloudProviderType? activeProvider;
    final rawProvider = _asString(raw['activeProvider']);
    if (rawProvider != null && rawProvider.trim().isNotEmpty) {
      final id = rawProvider.trim();
      for (final type in CloudProviderType.values) {
        if (type.id == id) {
          activeProvider = type;
          break;
        }
      }
    }

    final parsedProviders = <CloudProviderType, CloudProviderConfig>{};
    final rawProviders = raw['providers'];
    if (rawProviders is Map) {
      for (final type in CloudProviderType.values) {
        final entry = rawProviders[type.id];
        if (entry is Map) {
          parsedProviders[type] = _providerFromJson(
            type,
            Map<String, dynamic>.from(entry),
          );
        }
      }
    }

    EdgeTtsConfig? edgeTts;
    final rawEdge = raw['edgeTts'];
    if (rawEdge is Map) {
      final map = Map<String, dynamic>.from(rawEdge);
      edgeTts = EdgeTtsConfig.fromPublicJson(
        map,
        apiKey: _asString(map['apiKey']) ?? '',
      );
    }

    Map<String, ReviewCard>? reviewCards;
    int? totalReviews;
    int? newBestCount;
    final rawReview = raw['reviewState'];
    if (rawReview is Map) {
      final rMap = Map<String, dynamic>.from(rawReview);
      final parsedCards = <String, ReviewCard>{};
      final rawCards = rMap['cards'];
      if (rawCards is Map) {
        for (final entry in rawCards.entries) {
          if (entry.value is Map) {
            final card = ReviewCard.fromJson(
              Map<String, dynamic>.from(entry.value as Map),
            );
            if (card.sentenceId.isNotEmpty) {
              parsedCards[card.sentenceId] = card;
            }
          }
        }
      }
      reviewCards = parsedCards;
      totalReviews = (rMap['totalReviews'] as num?)?.toInt();
      newBestCount = (rMap['newBestCount'] as num?)?.toInt();
    }

    final doc = AppSettingsDocument(
      routingMode: routingMode,
      activeProvider: activeProvider,
      providerConfigs: parsedProviders,
      edgeTtsConfig: edgeTts,
      reviewCards: reviewCards,
      totalReviews: totalReviews,
      newBestCount: newBestCount,
      updatedAt: _asString(raw['updatedAt']) ?? '',
    );
    if (doc.routingMode == null &&
        doc.activeProvider == null &&
        doc.providerConfigs.isEmpty &&
        doc.edgeTtsConfig == null &&
        doc.reviewCards == null) {
      return null;
    }
    return doc;
  }

  static Map<String, dynamic> _providerToJson(CloudProviderConfig config) => {
        ...config.toPublicJson(),
        'apiKey': config.apiKey,
        'secondaryKey': config.secondaryKey,
      };

  static CloudProviderConfig _providerFromJson(
    CloudProviderType type,
    Map<String, dynamic> json,
  ) {
    final defaults = CloudProviderConfig.defaultFor(type);
    return defaults.copyWith(
      enabled: json['enabled'] is bool
          ? json['enabled'] as bool
          : defaults.enabled,
      apiKey: _asString(json['apiKey']) ?? '',
      secondaryKey: _asString(json['secondaryKey']) ?? '',
      endpoint: _asString(json['endpoint']) ?? defaults.endpoint,
      region: _asString(json['region']) ?? defaults.region,
      modelName: _asString(json['modelName']) ?? defaults.modelName,
      accentTarget: _asString(json['accentTarget']) ?? defaults.accentTarget,
      timeoutSeconds:
          _asInt(json['timeoutSeconds']) ?? defaults.timeoutSeconds,
    );
  }

  static Map<String, dynamic> _edgeTtsToJson(EdgeTtsConfig config) => {
        ...config.toPublicJson(),
        'apiKey': config.apiKey,
      };

  static String? _asString(Object? value) => value is String ? value : null;

  static int? _asInt(Object? value) =>
      value is num ? value.toInt() : null;
}
