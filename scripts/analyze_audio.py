"""Run chordotomy's model engine and export an editable chord chart."""

import argparse
import json
import math
import re
import subprocess
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory

QUALITIES = {
    "maj": "", "min": "m", "7": "7", "maj7": "maj7", "min7": "m7",
    "min6": "m6", "hdim7": "m7b5", "dim7": "dim7", "sus4": "sus4",
    "aug": "aug", "dim": "dim", "sus2": "sus2", "sus4(b7)": "7sus4",
    "maj(9)": "add9", "min(9)": "madd9",
}
NOTE = re.compile(r"[A-G][#b]?")
KEY_LABEL = re.compile(r"([A-G])([#b]?):(maj|min)")
KEY_ROOTS = ("C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B")
NATURAL_PITCHES = dict(zip("CDEFGAB", (0, 2, 4, 5, 7, 9, 11)))


def chord_name(segment):
    label = segment.get("chord", "")
    if label == "N":
        return "N.C."
    root, _, quality = label.partition(":")
    if not NOTE.fullmatch(root) or quality not in QUALITIES:
        raise ValueError(f"Unsupported chord label: {label!r}")
    name = ("Bb" if root == "A#" else root) + QUALITIES[quality]
    bass = segment.get("bass")
    if segment.get("inversion") not in (None, "root") and bass and bass != root:
        if not NOTE.fullmatch(bass):
            raise ValueError(f"Invalid bass note: {bass!r}")
        name += "/" + ("Bb" if bass == "A#" else bass)
    return name


def timestamp(value):
    return type(value) in (int, float) and math.isfinite(value) and value >= 0


def estimated_key(value):
    label = value.get("label") if isinstance(value, dict) else None
    match = KEY_LABEL.fullmatch(label) if isinstance(label, str) else None
    if not match:
        return None
    letter, accidental, quality = match.groups()
    pitch = (NATURAL_PITCHES[letter] + {"": 0, "#": 1, "b": -1}[accidental]) % 12
    root = KEY_ROOTS[pitch]
    # Match the spellings available in the app's metadata editor.
    return {"Ab": "G#"}.get(root, root) + "m" if quality == "min" else root


def beat_times(timeline):
    value = timeline.get("beats")
    if not isinstance(value, list):
        return []
    duration = timeline["source"]["duration"]
    return sorted({beat for beat in value if timestamp(beat) and beat <= duration})


def estimated_bpm(beats):
    if len(beats) < 4:
        return None
    bpm = 60 / median(b - a for a, b in zip(beats, beats[1:]))
    # Only emit whole-number values accepted by the app's metadata validator.
    return round(bpm) if 59.5 <= bpm <= 200.5 else None


def overlay_chart(timeline, title):
    if timeline.get("schema_version") != 12:
        raise ValueError("Expected chordotomy timeline schema 12")
    duration = timeline["source"]["duration"]
    if not timestamp(duration) or duration == 0:
        raise ValueError("Expected a positive audio duration")

    chords = []
    cursor = 0
    for segment in timeline["segments"]:
        start = segment["start_time"]
        end = segment["end_time"]
        if not (timestamp(start) and timestamp(end) and cursor <= start < end <= duration):
            raise ValueError(f"Invalid or overlapping segment at {start!r}–{end!r}")
        if start > cursor:
            chords.append({"name": "N.C.", "time": cursor})
        chords.append({"name": chord_name(segment), "time": start})
        cursor = end
    if cursor < duration:
        chords.append({"name": "N.C.", "time": cursor})

    # JavaScript validates title length in UTF-16 units.
    short_title = title.encode("utf-16-le")[:200].decode("utf-16-le", errors="ignore")
    metadata = {"songName": short_title}
    key = estimated_key(timeline.get("global_key"))
    bpm = estimated_bpm(beat_times(timeline))
    if key is not None:
        metadata["key"] = key
    if bpm is not None:
        metadata["bpm"] = bpm
    return {"metadata": metadata, "chords": chords}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path)
    parser.add_argument("-o", "--output", type=Path, required=True)
    parser.add_argument("--chordotomy", default="chordotomy", help="Path to the model-enabled CLI")
    args = parser.parse_args()

    if not args.audio.is_file():
        parser.error(f"Audio file does not exist: {args.audio}")
    if args.output.exists() or args.output.is_symlink():
        parser.error(f"Output already exists: {args.output}")

    try:
        # Stage both files on the output filesystem so the final link is atomic.
        with TemporaryDirectory(dir=args.output.parent) as directory:
            stage = Path(directory)
            timeline = stage / "timeline.json"
            subprocess.run(
                [args.chordotomy, "analyze", str(args.audio.resolve()), "--engine", "model",
                 "--output", str(timeline.resolve())],
                check=True,
            )
            chart = overlay_chart(json.loads(timeline.read_text(encoding="utf-8")), args.audio.stem)
            finished = stage / "chart.json"
            finished.write_text(json.dumps(chart, indent=2) + "\n", encoding="utf-8")
            args.output.hardlink_to(finished)
    except (OSError, ValueError, KeyError, AttributeError, TypeError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Analysis failed: {error}\n")

    print(f"Wrote {len(chart['chords'])} chord events to {args.output}")


if __name__ == "__main__":
    main()
