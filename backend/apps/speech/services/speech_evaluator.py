import re
from decimal import Decimal


def normalize_text(text):
    text = text.lower().strip()
    return re.sub(r"[^a-z0-9' ]+", " ", text).split()


def word_error_rate(reference, hypothesis):
    ref = normalize_text(reference)
    hyp = normalize_text(hypothesis)
    if not ref:
        return 0.0 if not hyp else 1.0
    previous = list(range(len(hyp) + 1))
    for i, ref_word in enumerate(ref, start=1):
        current = [i]
        for j, hyp_word in enumerate(hyp, start=1):
            cost = 0 if ref_word == hyp_word else 1
            current.append(min(
                current[j - 1] + 1,
                previous[j] + 1,
                previous[j - 1] + cost,
            ))
        previous = current
    return previous[-1] / len(ref)


class SpeechEvaluator:
    def evaluate(self, expected_text, recognized_text):
        error_rate = word_error_rate(expected_text, recognized_text)
        score = max(0.0, min(100.0, (1.0 - error_rate) * 100.0))
        return {
            "score": Decimal(str(round(score, 2))),
            "expected_word_count": len(normalize_text(expected_text)),
            "recognized_word_count": len(normalize_text(recognized_text)),
        }
