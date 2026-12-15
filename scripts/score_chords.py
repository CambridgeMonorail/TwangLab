"""Score exported charts over explicit reference windows, without audio or model dependencies."""

import argparse
import json
import re
from pathlib import Path
from statistics import fmean

import guitarset
from analyze_audio import NATURAL_PITCHES, timestamp
from benchmark_inputs import FIXTURES, SYNTHETIC, references

BASELINE = FIXTURES.parent / "benchmarks" / "gx10.json"
TOLERANCE = 0.15
METRICS = ("label", "root", "changes", "ending")
LABEL = re.compile(r"([A-G])([#b]?)([^/\s]*)(?:/([A-G])([#b]?))?")


def pitch(letter, accidental):
    return (NATURAL_PITCHES[letter] + {"": 0, "b": -1, "#": 1}[accidental]) % 12


def normalize(name):
    if name == "N.C.":
        return ("N", "", None)
    match = LABEL.fullmatch(name) if isinstance(name, str) else None
    if not match:
        raise ValueError(f"Invalid chord label {name!r}")
    letter, accidental, quality, bass, modifier = match.groups()
    return (pitch(letter, accidental), "" if quality == "maj" else quality,
            pitch(bass, modifier) if bass else None)


def changes(events, start, end):
    # A missing prefix is unknown, even if the expected chord is silence.
    result = {start: (None, "", None)}
    previous = -1
    for event in events:
        at = event["time"]
        if not timestamp(at) or at <= previous:
            raise ValueError("Expected strictly increasing non-negative event times")
        previous = at
        label = normalize(event["name"])
        if at <= start:
            result[start] = label
        elif at < end and label != result[next(reversed(result))]:
            result[at] = label
    return result


def boundary_f1(reference, prediction):
    # Match each change once, in order, independently of chord identity.
    i = j = matched = 0
    while i < len(reference) and j < len(prediction):
        delta = reference[i] - prediction[j]
        if abs(delta) <= TOLERANCE + 1e-9:
            matched += 1
            i += 1
            j += 1
        elif delta < 0:
            i += 1
        else:
            j += 1
    total = len(reference) + len(prediction)
    return 2 * matched / total if total else 1.0


def score(reference, prediction, start, end):
    if not timestamp(start) or not timestamp(end) or end <= start:
        raise ValueError("Invalid scoring window")
    truth = changes(reference, start, end)
    guess = changes(prediction, start, end)
    if truth[start][0] is None:
        raise ValueError("The reference must cover the whole window")
    points = sorted(truth.keys() | guess.keys() | {end})
    last_second = max(start, end - 1)
    label = root = ending = 0
    expected = actual = None
    for left, right in zip(points, points[1:]):
        expected = truth.get(left, expected)
        actual = guess.get(left, actual)
        if expected[0] == actual[0]:
            root += right - left
        if expected == actual:
            label += right - left
            ending += max(0, right - max(left, last_second))
    return {
        "label": label / (end - start),
        "root": root / (end - start),
        "changes": boundary_f1(list(truth)[1:], list(guess)[1:]),
        "ending": ending / (end - last_second),
    }


def evaluate(key, chart, cases):
    start, end, reference = cases[key]
    return score(reference, chart["chords"], start, end)


def regressions(current, baseline):
    return [name for name in METRICS if baseline[name] - current[name] > 0.01 + 1e-9]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("results", nargs="?", type=Path)
    parser.add_argument("--guitarset", action="store_true", help="Score GuitarSet microphone recordings")
    parser.add_argument("--case", help="Score one exported chart instead of a suite")
    parser.add_argument("--check", action="store_true", help="Fail on missing cases or drops over one percentage point")
    parser.add_argument("--synthetic-only", action="store_true", help="Allow a check without either real recording")
    args = parser.parse_args()
    cases = guitarset.references() if args.guitarset else references()
    saved = guitarset.BASELINE if args.guitarset else BASELINE
    if args.guitarset and args.synthetic_only:
        parser.error("GuitarSet contains no synthetic cases")
    if args.case is not None and (args.case not in cases or args.results is None):
        parser.error("Provide a known case name and a chart file")
    if args.synthetic_only and not args.check:
        parser.error("--synthetic-only requires --check")
    if args.check and (args.results is None or args.results.resolve() == saved.resolve()):
        parser.error("Provide fresh predictions to compare against the baseline")
    if args.case and args.check:
        parser.error("--check requires a complete benchmark run")
    data = json.loads((args.results or saved).read_text())
    current = {args.case: data} if args.case else data
    if not current or not current.keys() <= cases.keys():
        parser.error("Expected known benchmark case names")
    baseline = json.loads(saved.read_text()) if args.check else {}
    if args.check and baseline.keys() != cases.keys():
        parser.error("Recorded baseline differs from the reference case set")
    required = SYNTHETIC.keys() if args.synthetic_only else cases.keys()
    if args.check and current.keys() != required:
        parser.error("Case set differs from the recorded baseline")
    print(f"{'case':22} {'label':>7} {'root':>7} {'changes':>7} {'ending':>7}   reference")
    failed = False
    sources = {"dm-excerpt": "fitted grid", "am-blues": "chart / estimated beats"}
    report = {key: evaluate(key, chart, cases) for key, chart in current.items()}
    for key, scores in report.items():
        source = "GuitarSet sheet" if args.guitarset else sources.get(key, "generated")
        print(f"{key:22}", " ".join(f"{scores[m]:7.2%}" for m in METRICS), " ", source)
        if args.check:
            drops = regressions(scores, evaluate(key, baseline[key], cases))
            if drops:
                print("  regression in", ", ".join(drops))
                failed = True
    if args.guitarset and len(report) > 1:
        means = [fmean(row[m] for row in report.values()) for m in METRICS]
        print(f"{'Mean per recording':22}", " ".join(f"{value:7.2%}" for value in means))
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
