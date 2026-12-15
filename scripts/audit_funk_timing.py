"""Separate beat tracking, chord changes and string attacks in the six funk takes."""

import argparse
import json
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from time import monotonic

import guitarset
from analyze_audio import analyze_recording, timestamp
from score_chords import TOLERANCE, boundary_f1, changes

GRIDS = guitarset.DIRECTORY / "funk-beats.json"


def grid_errors(reference, model, end):
    """Pair by index, allowing one terminal marker near the audio end."""
    if not reference or not all(timestamp(t) for t in model):
        raise ValueError("Invalid beat times")
    if len(model) == len(reference) + 1 and abs(model[-1] - end) <= TOLERANCE:
        model = model[:-1]
    if len(model) != len(reference) or any(a >= b for a, b in zip(model, model[1:])):
        raise ValueError("Beat grids cannot be paired by index")
    return [actual - expected for actual, expected in zip(model, reference)]


def root_edges(timeline):
    rows = list(timeline.items())
    return {at: (before[0], after[0]) for (_, before), (at, after) in zip(rows, rows[1:])}


def classify(expected, actual):
    if actual == expected:
        return "same roots"
    if "N" in actual or None in actual:
        return "rest edge"
    if actual[0] == actual[1]:
        return "same-root edit"
    if expected[1] == actual[1]:
        return "incoming only"
    return "different target"


def attacks(notes, at, radius=0.1):
    return sorted({round(row["value"]) % 12 for row in notes if abs(row["time"] - at) <= radius})


def audit(case, chart, model, layers):
    start, end, events = case
    grid, = [a for a in layers if a["namespace"] == "beat_position"]
    ticks = [row["time"] for row in grid["data"]]
    errors = grid_errors(ticks, model, end)
    period = median(b - a for a, b in zip(ticks, ticks[1:]))
    notes = [e for layer in layers if layer["namespace"] == "note_midi" for e in layer["data"]]
    reference = root_edges(changes(events, start, end))
    prediction = root_edges(changes(chart["chords"], start, end))
    if not prediction:
        raise ValueError("Expected predicted changes for timing comparison")
    rows = []
    for at, pair in reference.items():
        edge = min(prediction, key=lambda t: abs(t - at))
        delta = edge - at
        if abs(delta) <= TOLERANCE:
            continue
        rows.append({
            "sheet": at, "predicted": edge, "offset_beats": round(delta / period, 3),
            "one_beat": abs(abs(delta) - period) <= 0.05,
            "expected_roots": pair, "actual_roots": prediction[edge],
            "transition": classify(pair, prediction[edge]),
            "sheet_attacks": attacks(notes, at), "predicted_attacks": attacks(notes, edge),
        })
    # These sheet boundaries are widely spaced. Check for any ambiguity
    # between the nearest-edge diagnostic and one-to-one benchmark matching.
    f1 = boundary_f1(list(reference), list(prediction))
    if len(reference) - len(rows) != round(f1 * (len(reference) + len(prediction)) / 2):
        raise ValueError("Ambiguous nearest-edge matches")
    return {
        "beats": len(errors), "max_error_ms": round(1000 * max(map(abs, errors)), 1),
        "median_absolute_ms": round(1000 * median(map(abs, errors)), 1),
        "changes": len(reference), "misses": rows,
        "shift_f1": {str(step): boundary_f1(list(reference), [
            t + step * period for t in prediction if start < t + step * period < end
        ]) for step in (-1, 0, 1)},
    }


def capture(microphones, chordotomy, charts):
    """Save a grid only when fresh inference reproduces the chart it explains."""
    grids = {}
    with guitarset.verified_archive(microphones, guitarset.MIC_MD5) as archive:
        for key in guitarset.references():
            if "_Funk" not in key:
                continue
            with TemporaryDirectory() as directory:
                stage = Path(directory)
                audio = stage / "input.wav"
                audio.write_bytes(archive.read(key + "_mic.wav"))
                chart, beats = analyze_recording(audio, key, chordotomy, stage, monotonic() + 600)
                if chart["chords"] != charts[key]["chords"]:
                    raise ValueError(f"New predictions differ for {key}")
                grids[key] = beats
    return grids


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    inputs = parser.add_mutually_exclusive_group(required=True)
    inputs.add_argument("--annotations", type=Path, help="Audit using annotation.zip")
    inputs.add_argument("--capture", type=Path, help="Rebuild beats from audio_mono-mic.zip")
    parser.add_argument("--chordotomy", default="chordotomy")
    parser.add_argument("--grids", type=Path, default=GRIDS)
    parser.add_argument("--predictions", type=Path, default=guitarset.BASELINE)
    args = parser.parse_args()
    charts = json.loads(args.predictions.read_text())
    if args.capture:
        if args.grids.exists():
            parser.error("Use --grids with a new output path")
        grids = capture(args.capture, args.chordotomy, charts)
        with args.grids.open("x") as output:
            print(json.dumps(grids, indent=2), file=output)
        return
    grids = json.loads(args.grids.read_text())
    cases = guitarset.references()
    if grids.keys() != {key for key in cases if "_Funk" in key}:
        parser.error("Expected the six funk grids")
    with guitarset.verified_archive(args.annotations, guitarset.ANNOTATION_MD5) as archive:
        result = {key: audit(cases[key], charts[key], grid, json.loads(archive.read(key + ".jams"))["annotations"])
                  for key, grid in grids.items()}
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
