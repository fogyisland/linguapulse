/// Phoneme accuracy tier for ELSA-style color coding.
enum PhonemeGrade {
  good, // >= 80 (Green)
  fair, // 55..79 (Amber)
  poor, // < 55 (Red)
}

/// Evaluation of a single phoneme inside a word.
class PhonemeEvaluation {
  const PhonemeEvaluation({
    required this.symbol,
    required this.accuracyScore,
    this.errorType,
    this.tip,
  });

  final String symbol;
  final double accuracyScore;
  final String? errorType;
  final String? tip;

  PhonemeGrade get grade {
    if (accuracyScore >= 80) return PhonemeGrade.good;
    if (accuracyScore >= 55) return PhonemeGrade.fair;
    return PhonemeGrade.poor;
  }
}

/// Evaluation of a single word in the spoken utterance.
class WordEvaluation {
  const WordEvaluation({
    required this.word,
    required this.accuracyScore,
    this.errorType = 'None',
    this.stressMatched = true,
    this.phonemes = const [],
  });

  final String word;
  final double accuracyScore;
  final String errorType; // None, Omission, Insertion, Mispronunciation
  final bool stressMatched;
  final List<PhonemeEvaluation> phonemes;

  PhonemeGrade get grade {
    if (accuracyScore >= 80) return PhonemeGrade.good;
    if (accuracyScore >= 55) return PhonemeGrade.fair;
    return PhonemeGrade.poor;
  }
}

/// Unified pronunciation & speech assessment result returned by both
/// on-device sherpa-onnx engine and cloud adapters.
class SpeechAssessmentResult {
  const SpeechAssessmentResult({
    required this.sourceLabel,
    required this.isCloudResult,
    required this.recognizedText,
    required this.overallScore,
    required this.accuracyScore,
    required this.fluencyScore,
    required this.completenessScore,
    required this.prosodyScore,
    required this.words,
    this.cefrEstimate,
    this.coachingTip,
    this.latencyMs = 0,
  });

  final String sourceLabel;
  final bool isCloudResult;
  final String recognizedText;
  final double overallScore;
  final double accuracyScore;
  final double fluencyScore;
  final double completenessScore;
  final double prosodyScore;
  final List<WordEvaluation> words;
  final String? cefrEstimate;
  final String? coachingTip;
  final int latencyMs;
}
