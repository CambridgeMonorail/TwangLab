"""Compare saved predictions with GuitarSet string notes and performed voicings."""

import argparse
import json
from collections import Counter, defaultdict
from pathlib import Path

import guitarset
from score_chords import TOLERANCE, boundary_f1, changes, normalize

DEGREES = {"1": 0, "b2": 1, "2": 2, "b3": 3, "3": 4, "4": 5,
           "b5": 6, "5": 7, "6": 9, "b7": 10, "7": 11}
# Sheet quality, prediction -> diagnostic interval, literal performed quality.
CONTRASTS = {
    ("", "maj7"): (11, "maj7"),
    ("", "7"): (10, "7"),
    ("m", "m7"): (10, "min7"),
    ("7", ""): (10, "7"),
    ("m", ""): (3, "min"),
}


def note_spans(annotations, start, end):
    """Partition at every note edge. Overlapping strings count once in time."""
    edges = defaultdict(Counter)
    edges[start]
    edges[end]
    for layer in annotations:
        if layer["namespace"] != "note_midi":
            continue
        for note in layer["data"]:
            left = max(start, note["time"])
            right = min(end, note["time"] + note["duration"])
            if left < right:
                midi = round(note["value"])
                edges[left][midi] += 1
                edges[right][midi] -= 1
    active = Counter()
    times = sorted(edges)
    for left, right in zip(times, times[1:]):
        active += edges[left]
        yield right - left, set(active)


def compare(sheet, guess, performed, seconds, notes, totals):
    root, quality, _ = sheet
    predicted, kind, bass = guess
    if root != predicted:
        totals["root disagreement"] += seconds
        if predicted == "N":
            totals["no chord"] += seconds
            if len({n % 12 for n in notes}) >= 2:
                totals["no chord with multiple pitches"] += seconds
        return
    voicing, degree = performed.split(":")[1].split("/")
    if quality == kind:
        if bass is None:
            return
        totals["bass only"] += seconds
        if (bass - root) % 12 == DEGREES[degree]:
            totals["performed bass agrees"] += seconds
        if not notes:
            bucket = "silent"
        elif min(notes) % 12 == bass:
            bucket = "predicted"
        elif min(notes) % 12 == root:
            bucket = "root"
        else:
            bucket = "other"
        totals["lowest " + bucket] += seconds
        return
    totals["quality disagreement"] += seconds
    if (quality, kind) not in CONTRASTS:
        return
    interval, literal = CONTRASTS[quality, kind]
    prefix = f"{quality or 'maj'} to {kind or 'maj'} "
    totals[prefix + "total"] += seconds
    if voicing == literal:
        totals[prefix + "literal voicing"] += seconds
    intervals = {(n - root) % 12 for n in notes}
    if not intervals:
        totals[prefix + "silent"] += seconds
    if interval in intervals:
        totals[prefix + "tone"] += seconds
    if interval == 3 and 4 in intervals:
        totals[prefix + "major third"] += seconds


def root_changes(timeline):
    items = list(timeline.items())
    return [at for (_, previous), (at, current) in zip(items, items[1:]) if previous[0] != current[0]]


def audit_case(case, chart, annotations):
    start, end, events = case
    truth = changes(events, start, end)
    guesses = changes(chart["chords"], start, end)
    _, performed = [a for a in annotations if a["namespace"] == "chord"]
    layers = {round(e["time"], 6): e["value"] for e in performed["data"]}
    if list(layers) != [e["time"] for e in events]:
        raise ValueError("Performed and instructed chord boundaries differ")
    totals = Counter()
    points = sorted(layers.keys() | guesses.keys() | {end})
    sheet = guess = voicing = None
    for left, right in zip(points, points[1:]):
        sheet = truth.get(left, sheet)
        guess = guesses.get(left, guess)
        voicing = layers.get(left, voicing)
        if normalize(voicing.split(":")[0])[0] != sheet[0]:
            raise ValueError("Performed and instructed roots differ")
        for duration, notes in note_spans(annotations, left, right):
            compare(sheet, guess, voicing, duration, notes, totals)
    boundaries = list(truth)[1:]
    # Nearest-edge offsets describe timing only. They do not rematch F1 pairs.
    tempo, = [a for a in annotations if a["namespace"] == "tempo"]
    beat = 60 / tempo["data"][0]["value"]
    edges = list(guesses)[1:]
    for at in boundaries:
        if not edges:
            break
        delta = min(edges, key=lambda edge: abs(edge - at)) - at
        if abs(delta) > TOLERANCE and abs(abs(delta) - beat) <= 0.05:
            totals["one beat early" if delta < 0 else "one beat late"] += 1
    totals["seconds"] = end - start
    totals["change F1"] = boundary_f1(boundaries, list(guesses)[1:])
    totals["root change F1"] = boundary_f1(root_changes(truth), root_changes(guesses))
    totals["sheet changes"] = len(boundaries)
    totals["predicted changes"] = len(guesses) - 1
    totals["matched changes"] = round(totals["change F1"] * (len(boundaries) + len(guesses) - 1) / 2)
    totals["root agreement"] = 1 - totals["root disagreement"] / (end - start)
    return totals


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("annotations", type=Path)
    parser.add_argument("--predictions", type=Path, default=guitarset.BASELINE)
    args = parser.parse_args()
    charts = json.loads(args.predictions.read_text())
    cases = guitarset.references()
    results = {}
    with guitarset.verified_archive(args.annotations, guitarset.ANNOTATION_MD5) as archive:
        for key, case in cases.items():
            jams = json.loads(archive.read(key + ".jams"))
            results[key] = audit_case(case, charts[key], jams["annotations"])
    totals = Counter()
    for row in results.values():
        totals.update(row)
    for metric in ("change F1", "root change F1", "root agreement"):
        totals[metric] /= len(results)
    print(json.dumps({"all": totals, "cases": results}, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
