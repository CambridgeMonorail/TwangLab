"""Run chordotomy's model engine and export an editable chord chart."""

import argparse
import json
import logging
import math
import re
import subprocess
from collections import Counter
from itertools import groupby
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from time import monotonic

from seventh_evidence import FRAME, MIN_FRAMES, RATE, sustained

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


def pitch_class(letter, accidental):
    return (NATURAL_PITCHES[letter] + {"": 0, "#": 1, "b": -1}[accidental]) % 12


def estimated_key(value):
    label = value.get("label") if isinstance(value, dict) else None
    match = KEY_LABEL.fullmatch(label) if isinstance(label, str) else None
    if not match:
        return None
    letter, accidental, quality = match.groups()
    pitch = pitch_class(letter, accidental)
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


# Allow small differences between the neural and DSP beat grids.
BOUNDARY_TOLERANCE = 0.1


def ending_candidate(timeline):
    segments = timeline["segments"]
    if len(segments) < 2:
        return None
    previous, last = segments[-2:]
    choices = last.get("candidates")
    if (last["chord"] != "N" or previous["chord"] == "N"
            or last["end_time"] != timeline["source"]["duration"]
            or previous["end_time"] != last["start_time"]
            or not isinstance(choices, list) or len(choices) < 2 or choices[0] != "N"
            or choices[1] in ("N", previous["chord"])):
        return None
    return choices[1]


def confirmed_ending(timeline, dsp, candidate, beats):
    """Only repair a missed transition, never fill an arbitrary silent tail."""
    previous, last = timeline["segments"][-2:]
    before, final = dsp["segments"][-2:]
    if (dsp["schema_version"] != timeline["schema_version"]
            or before["chord"] != previous["chord"] or final["chord"] != candidate
            or before["end_time"] != final["start_time"]
            or final["end_time"] != last["end_time"]
            or not timestamp(before["start_time"]) or not timestamp(final["start_time"])
            or not before["start_time"] <= last["start_time"] <= final["start_time"] < final["end_time"]
            or abs(before["start_time"] - previous["start_time"]) > BOUNDARY_TOLERANCE):
        return None

    # Extend the preceding chord by at most one beat. Require a full beat
    # of support for the new chord and keep the original recording's grid.
    tail = [beat for beat in beats if last["start_time"] <= beat < last["end_time"]]
    if len(tail) < 2 or tail[0] != last["start_time"]:
        return None
    onset = min(tail, key=lambda beat: abs(beat - final["start_time"]))
    if onset > tail[1] or onset == tail[-1] or abs(onset - final["start_time"]) > BOUNDARY_TOLERANCE:
        return None
    return {"name": chord_name(final), "time": onset}


def seventh_candidate(segment):
    choices = segment.get("candidates")
    if (not isinstance(choices, list) or len(choices) < 2 or choices[0] != segment["chord"]
            or segment.get("inversion") not in (None, "root")
            or segment["end_time"] - segment["start_time"] < MIN_FRAMES * FRAME / RATE):
        return None
    root, _, quality = segment["chord"].partition(":")
    for extension in {"maj": ("maj7", "7"), "min": ("min7",)}.get(quality, ()):
        if choices[1] == root + ":" + extension:
            interval = 11 if extension == "maj7" else 10
            return choices[1], (pitch_class(root[0], root[1:]) + interval) % 12
    return None


def check_sevenths(model, audio, stage, ffmpeg, deadline):
    segments = model["segments"]
    proposals = [(s, candidate) for s in segments if (candidate := seventh_candidate(s))]
    if not proposals or monotonic() >= deadline:
        return {}
    # Adjacent segments with the same label are a single musical occurrence.
    counts = Counter(label for label, _ in groupby(s["chord"] for s in segments))
    path = stage / "notes.pcm"
    subprocess.run(
        [ffmpeg, "-nostdin", "-loglevel", "error", "-protocol_whitelist", "file,pipe",
         "-i", str(audio), "-map", "0:a:0", "-ac", "1", "-ar", str(RATE),
         "-f", "s16le", str(path)], check=True, timeout=max(0.1, deadline - monotonic()),
    )
    updates = {}
    with path.open("rb") as pcm:
        for segment, (label, pitch) in proposals:
            if monotonic() >= deadline:
                return {}
            start = segment["start_time"]
            if sustained(pcm, start, segment["end_time"], pitch, counts[label] >= 2):
                updates[start] = chord_name({**segment, "chord": label})
    return updates


def analyze_recording(audio, title, chordotomy, stage, deadline=None, ffmpeg="ffmpeg"):
    """Share one recognition policy across the workstation and command line."""
    def run(engine, timeout):
        output = stage / (engine + ".json")
        subprocess.run(
            [chordotomy, "analyze", str(audio), "--engine", engine, "--output", str(output)],
            check=True, timeout=timeout,
        )
        return json.loads(output.read_text(encoding="utf-8"))

    model = run("model", None if deadline is None else max(1, deadline - monotonic()))
    chart = overlay_chart(model, title)
    beats = beat_times(model)
    candidate = ending_candidate(model)
    budget = 30 if deadline is None else min(30, deadline - monotonic())
    if candidate and beats and budget > 0:
        try:
            ending = confirmed_ending(model, run("dsp", budget), candidate, beats)
            if ending:
                chart["chords"][-1] = ending
        except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.SubprocessError) as error:
            logging.warning("Keeping original ending after DSP check failed: %s", error)
    limit = monotonic() + 15
    if deadline is not None:
        limit = min(limit, deadline)
    try:
        updates = check_sevenths(model, audio, stage, ffmpeg, limit)
        for event in chart["chords"]:
            if event["time"] in updates:
                event["name"] = updates[event["time"]]
    except (OSError, subprocess.SubprocessError) as error:
        logging.warning("Keeping original qualities after note check failed: %s", error)
    return chart, beats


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
            chart, _ = analyze_recording(args.audio.resolve(), args.audio.stem, args.chordotomy, stage.resolve())
            finished = stage / "chart.json"
            finished.write_text(json.dumps(chart, indent=2) + "\n", encoding="utf-8")
            args.output.hardlink_to(finished)
    except (OSError, ValueError, KeyError, AttributeError, TypeError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Analysis failed: {error}\n")

    print(f"Wrote {len(chart['chords'])} chord events to {args.output}")


if __name__ == "__main__":
    main()
