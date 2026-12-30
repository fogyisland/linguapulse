//! LCS-based dictation diff — Rust port of lib/core/utils/dictation_diff.dart.
//!
//! Word-level longest-common-subsequence alignment so a single inserted or
//! skipped word does not cascade into marking every following word wrong;
//! adjacent miss/extra pairs merge into a substitution (Wrong) to surface
//! "two → to" style slips as one actionable chip.

/// Status of one aligned word pair.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum DiffWordStatus {
    Matched,
    Wrong,
    Missing,
    Extra,
}

/// One aligned word pair (empty side marks missing/extra words).
#[derive(Clone, Debug)]
pub struct DictationWordDiff {
    pub expected: String,
    pub actual: String,
    pub status: DiffWordStatus,
}

/// Aggregate check outcome: chip list plus accuracy in percent.
#[derive(Clone, Debug)]
pub struct DictationCheckResult {
    pub accuracy_percent: f64,
    pub items: Vec<DictationWordDiff>,
}

impl DictationCheckResult {
    pub fn matched_count(&self) -> usize {
        self.count(DiffWordStatus::Matched)
    }

    pub fn wrong_count(&self) -> usize {
        self.count(DiffWordStatus::Wrong)
    }

    pub fn missing_count(&self) -> usize {
        self.count(DiffWordStatus::Missing)
    }

    pub fn extra_count(&self) -> usize {
        self.count(DiffWordStatus::Extra)
    }

    fn count(&self, status: DiffWordStatus) -> usize {
        self.items.iter().filter(|item| item.status == status).count()
    }
}

#[derive(Clone, Copy, PartialEq)]
enum OpType {
    Match,
    Miss,
    Extra,
}

struct Op(OpType, String);

/// Evaluates learner dictation input against the target sentence.
pub fn compare(expected_sentence: &str, user_input: &str) -> DictationCheckResult {
    let expected_tokens = normalize_words(expected_sentence);
    let actual_tokens = normalize_words(user_input);

    let ops = align(&expected_tokens, &actual_tokens);
    let mut items: Vec<DictationWordDiff> = Vec::with_capacity(ops.len());

    let mut k = 0;
    while k < ops.len() {
        let current = &ops[k];
        let next = ops.get(k + 1);
        let is_substitution = match next {
            Some(next) => {
                (current.0 == OpType::Miss && next.0 == OpType::Extra)
                    || (current.0 == OpType::Extra && next.0 == OpType::Miss)
            }
            None => false,
        };

        if is_substitution {
            let next = next.expect("checked above");
            let is_miss_first = current.0 == OpType::Miss;
            items.push(DictationWordDiff {
                expected: if is_miss_first {
                    current.1.clone()
                } else {
                    next.1.clone()
                },
                actual: if is_miss_first {
                    next.1.clone()
                } else {
                    current.1.clone()
                },
                status: DiffWordStatus::Wrong,
            });
            k += 2;
            continue;
        }

        match current.0 {
            OpType::Match => items.push(DictationWordDiff {
                expected: current.1.clone(),
                actual: current.1.clone(),
                status: DiffWordStatus::Matched,
            }),
            OpType::Miss => items.push(DictationWordDiff {
                expected: current.1.clone(),
                actual: String::new(),
                status: DiffWordStatus::Missing,
            }),
            OpType::Extra => items.push(DictationWordDiff {
                expected: String::new(),
                actual: current.1.clone(),
                status: DiffWordStatus::Extra,
            }),
        }
        k += 1;
    }

    let matched_count = items
        .iter()
        .filter(|item| item.status == DiffWordStatus::Matched)
        .count();
    let extra_count = items
        .iter()
        .filter(|item| item.status == DiffWordStatus::Extra)
        .count();
    let denominator = expected_tokens.len() + extra_count;
    let accuracy = if denominator == 0 {
        0.0
    } else {
        matched_count as f64 * 100.0 / denominator as f64
    };
    DictationCheckResult {
        accuracy_percent: accuracy,
        items,
    }
}

fn align(expected: &[String], actual: &[String]) -> Vec<Op> {
    let n = expected.len();
    let m = actual.len();
    // dp[i][j] = LCS length of expected[i..] and actual[j..]
    let mut dp = vec![vec![0usize; m + 1]; n + 1];
    for i in (0..n).rev() {
        for j in (0..m).rev() {
            dp[i][j] = if expected[i] == actual[j] {
                dp[i + 1][j + 1] + 1
            } else {
                dp[i + 1][j].max(dp[i][j + 1])
            };
        }
    }

    let mut ops = Vec::with_capacity(n + m);
    let mut i = 0;
    let mut j = 0;
    while i < n && j < m {
        if expected[i] == actual[j] {
            ops.push(Op(OpType::Match, expected[i].clone()));
            i += 1;
            j += 1;
        } else if dp[i + 1][j] >= dp[i][j + 1] {
            ops.push(Op(OpType::Miss, expected[i].clone()));
            i += 1;
        } else {
            ops.push(Op(OpType::Extra, actual[j].clone()));
            j += 1;
        }
    }
    while i < n {
        ops.push(Op(OpType::Miss, expected[i].clone()));
        i += 1;
    }
    while j < m {
        ops.push(Op(OpType::Extra, actual[j].clone()));
        j += 1;
    }
    ops
}

/// Lowercase, strip punctuation (keeping word chars and apostrophes), split on
/// whitespace. Mirrors Dart `[^\w\s']` with ECMAScript semantics (ASCII \w).
fn normalize_words(text: &str) -> Vec<String> {
    let mut tokens = Vec::new();
    let mut current = String::new();
    for c in text.chars() {
        if c.is_whitespace() {
            if !current.is_empty() {
                tokens.push(std::mem::take(&mut current));
            }
        } else if c.is_ascii_alphanumeric() || c == '_' || c == '\'' {
            current.push(c.to_ascii_lowercase());
        }
        // Any other punctuation is dropped.
    }
    if !current.is_empty() {
        tokens.push(current);
    }
    tokens
}

#[cfg(test)]
mod tests {
    use super::*;

    fn statuses(result: &DictationCheckResult) -> Vec<DiffWordStatus> {
        result.items.iter().map(|item| item.status).collect()
    }

    #[test]
    fn perfect_input_scores_full_accuracy() {
        let result = compare(
            "I want to grab a cup of coffee before the meeting starts.",
            "I want to grab a cup of coffee before the meeting starts.",
        );
        assert!((result.accuracy_percent - 100.0).abs() < 1e-9);
        assert_eq!(result.wrong_count(), 0);
        assert_eq!(result.missing_count(), 0);
        assert_eq!(result.extra_count(), 0);
        assert!(statuses(&result).iter().all(|s| *s == DiffWordStatus::Matched));
    }

    #[test]
    fn single_substitution_merges_into_one_wrong_chip() {
        let result = compare("I want two apples", "I want to apples");
        assert_eq!(result.wrong_count(), 1);
        assert_eq!(result.missing_count(), 0);
        assert_eq!(result.extra_count(), 0);
        let wrong = result
            .items
            .iter()
            .find(|item| item.status == DiffWordStatus::Wrong)
            .expect("one wrong chip");
        assert_eq!(wrong.expected, "two");
        assert_eq!(wrong.actual, "to");
        assert!((result.accuracy_percent - 75.0).abs() < 1e-9);
    }

    #[test]
    fn missing_word_is_marked_without_cascading() {
        let result = compare("She sells sea shells", "She sells shells");
        let missing = result
            .items
            .iter()
            .find(|item| item.status == DiffWordStatus::Missing)
            .expect("one missing chip");
        assert_eq!(missing.expected, "sea");
        assert_eq!(result.matched_count(), 3);
        assert!((result.accuracy_percent - 75.0).abs() < 1e-9);
    }

    #[test]
    fn extra_word_counts_against_accuracy_denominator() {
        let result = compare("Good morning teacher", "Good morning dear teacher");
        let extra = result
            .items
            .iter()
            .find(|item| item.status == DiffWordStatus::Extra)
            .expect("one extra chip");
        assert_eq!(extra.actual, "dear");
        assert_eq!(result.matched_count(), 3);
        assert!((result.accuracy_percent - 75.0).abs() < 1e-9);
    }

    #[test]
    fn punctuation_and_case_are_normalized() {
        let result = compare("Hello, World!", "hello world");
        assert!((result.accuracy_percent - 100.0).abs() < 1e-9);
        assert!(statuses(&result).iter().all(|s| *s == DiffWordStatus::Matched));
    }

    #[test]
    fn apostrophes_survive_normalization() {
        let result = compare("I don't know", "I don't know");
        assert!((result.accuracy_percent - 100.0).abs() < 1e-9);
        assert!(result.items.iter().any(|item| item.expected == "don't"));
    }

    #[test]
    fn empty_input_marks_everything_missing() {
        let result = compare("Open the door", "   ");
        assert_eq!(result.missing_count(), 3);
        assert_eq!(result.matched_count(), 0);
        assert!(result.accuracy_percent.abs() < 1e-9);
    }

    #[test]
    fn both_inputs_empty_keep_accuracy_at_zero() {
        let result = compare("", "");
        assert!(result.accuracy_percent.abs() < 1e-9);
        assert!(result.items.is_empty());
    }
}
