"""Run chordotomy's model engine and export an editable chord chart."""

import argparse
import json
import logging
import math
import re
import subprocess
from bisect import bisect_left
from collections import Counter
from itertools import groupby
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from time import monotonic

from pitch_evidence import (
    FRAME, MIN_FRAMES, RATE, delayed_fifth_attack, doubled_major_third, isolated_pitches,
    confirmed_low_root, suspension_resolution, sustained,
)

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


def alternatives(segment):
    choices = segment.get("candidates")
    if (not isinstance(choices, list) or len(choices) < 2 or choices[0] != segment["chord"]
            or segment.get("inversion") not in (None, "root")
            or segment["end_time"] - segment["start_time"] < MIN_FRAMES * FRAME / RATE):
        return ()
    return choices[1:]


def seventh_candidate(segment):
    choices = alternatives(segment)
    if not choices:
        return None
    root, _, quality = segment["chord"].partition(":")
    for extension in {"maj": ("maj7", "7"), "min": ("min7",)}.get(quality, ()):
        if choices[0] == root + ":" + extension:
            interval = 11 if extension == "maj7" else 10
            return choices[0], (pitch_class(root[0], root[1:]) + interval) % 12
    return None


THIRD_SWAP = {"maj": "min", "min": "maj", "7": "min7", "min7": "7"}


def third_candidate(segment):
    root, _, quality = segment["chord"].partition(":")
    if quality not in THIRD_SWAP:
        return None
    target = THIRD_SWAP[quality]
    label = root + ":" + target
    if label not in alternatives(segment):
        return None
    interval = 3 if target in ("min", "min7") else 4
    return label, (pitch_class(root[0], root[1:]) + interval) % 12


def resolves_to_minor(segment, following):
    if following is None or following["start_time"] != segment["end_time"]:
        return False
    root = segment["chord"].split(":")[0]
    next_root, _, quality = following["chord"].partition(":")
    return (quality in ("min", "min7") and
            (pitch_class(next_root[0], next_root[1:]) - pitch_class(root[0], root[1:])) % 12 == 5)


def confirmed_quality(pcm, segment, following, counts):
    start, end = segment["start_time"], segment["end_time"]
    seventh = seventh_candidate(segment)
    if seventh:
        label, pitch = seventh
        if sustained(pcm, start, end, pitch, counts[label] >= 2):
            return label
    third = third_candidate(segment)
    if third:
        label, pitch = third
        original = (pitch + 1 if label.endswith((":min", ":min7")) else pitch - 1) % 12
        if sustained(pcm, start, end, pitch, competing=original):
            return label
        # A dominant resolving to a minor tonic can include a passing minor
        # third. Require the major third in two octaves at the onset as well.
        if (label.endswith(":7") and resolves_to_minor(segment, following)
                and doubled_major_third(pcm, start, pitch)):
            return label
    return None


def suspension_candidate(segment):
    root, _, quality = segment["chord"].partition(":")
    if quality not in ("maj", "min"):
        return None
    # The model can confuse sus2 and sus4. Let the audio choose between them.
    if not any(label in (root + ":sus2", root + ":sus4") for label in alternatives(segment)):
        return None
    return root, 4 if quality == "maj" else 3


def inversion_candidate(segment):
    if (segment.get("inversion") in (None, "root") or not segment.get("bass")
            or segment["end_time"] - segment["start_time"] < MIN_FRAMES * FRAME / RATE):
        return None
    root, _, quality = segment["chord"].partition(":")
    if quality not in ("maj", "min", "maj7", "min7", "7"):
        return None
    pitch = pitch_class(root[0], root[1:])
    # A2 and above can have a lower fifth on a standard guitar, even
    # when a quiet or short bass attack is missing from the sampled frames.
    if not NATURAL_PITCHES["E"] <= pitch < NATURAL_PITCHES["A"]:
        return None
    bass = segment["bass"]
    interval = (pitch_class(bass[0], bass[1:]) - pitch) % 12
    if interval == 7 or interval == {"maj": 4, "min": 3}.get(quality):
        return pitch, interval
    return None


def quality_events(pcm, segment, following, counts, beats):
    """Return changes only, keeping the original triad at a confirmed resolution."""
    start = segment["start_time"]
    inversion = inversion_candidate(segment)
    if inversion is not None:
        if confirmed_low_root(pcm, start, segment["end_time"], *inversion):
            return {start: chord_name({"chord": segment["chord"]})}
        return {}
    candidate = suspension_candidate(segment)
    if candidate:
        root, third = candidate
        resolution = suspension_resolution(
            pcm, start, segment["end_time"], pitch_class(root[0], root[1:]), third, beats,
        )
        if resolution:
            quality, beat = resolution
            return {start: chord_name({"chord": root + ":" + quality}), beat: chord_name(segment)}
    label = confirmed_quality(pcm, segment, following, counts)
    return {start: chord_name({**segment, "chord": label})} if label else {}


def strum_label(pitches, labels):
    """Accept a complete voicing supported by the model elsewhere or in this gap."""
    if not pitches:
        return None
    notes = {n % 12 for n in pitches}
    for root in sorted(notes):
        intervals = {(n - root) % 12 for n in notes}
        name = KEY_ROOTS[root]
        if intervals == {0, 4, 7} and name + ":maj" in labels:
            return name
        if intervals == {0, 3, 7} and name + ":min" in labels:
            return name + "m"
        # A minor seventh can also be heard as a major sixth.
        if (intervals == {0, 3, 7, 10} and min(pitches) % 12 == root
                and (name + ":min" in labels or name + ":min7" in labels)):
            return name + "m7"
    return None


def interior_rest(segments, index):
    if not 0 < index < len(segments) - 1:
        return False
    before, gap, after = segments[index - 1:index + 2]
    return (gap["chord"] == "N" and before["chord"] != "N" and after["chord"] != "N"
            and before["end_time"] == gap["start_time"] and after["start_time"] == gap["end_time"]
            and 3 <= gap["end_time"] - gap["start_time"] <= 16)


def strum_events(pcm, gap, beats, counts):
    """Restore isolated beats only, leaving quiet neighbours explicitly unvoiced."""
    grid = [beat for beat in beats if gap["start_time"] <= beat <= gap["end_time"]]
    if (len(grid) < 4 or grid[0] != gap["start_time"] or grid[-1] != gap["end_time"]
            or any(not FRAME / RATE <= b - a <= 1 for a, b in zip(grid, grid[1:]))):
        return {}
    labels = set(counts)
    choices = gap.get("candidates")
    if isinstance(choices, list) and choices[:1] == ["N"]:
        labels.update(label for label in choices[1:] if isinstance(label, str))
    evidence = [isolated_pitches(pcm, beat) for beat in grid[:-1]]
    updates = {}
    for i in range(1, len(evidence) - 1):
        energy, pitches = evidence[i]
        if energy < 16 * max(evidence[i - 1][0], evidence[i + 1][0]):
            continue
        label = strum_label(pitches, labels)
        if label:
            updates[grid[i]] = label
            updates[grid[i + 1]] = "N.C."
    return updates


def fifth_transition(previous, current, beats):
    """Only consider an inverted triad resolving to its bass as a new root."""
    start = current["start_time"]
    if (previous["end_time"] != start or previous.get("inversion") in (None, "root")
            or current.get("inversion") not in (None, "root")):
        return None
    old, _, quality = previous["chord"].partition(":")
    new, _, target = current["chord"].partition(":")
    if quality not in ("maj", "min") or target not in ("maj", "min") or previous.get("bass") != new:
        return None
    root = pitch_class(old[0], old[1:])
    if (pitch_class(new[0], new[1:]) - root) % 12 != 7:
        return None
    index = bisect_left(beats, start)
    if index + 2 >= len(beats) or beats[index] != start:
        return None
    beat, following = beats[index + 1:index + 3]
    if not (0.5 <= beat - start <= 0.75 and 0.5 <= following - beat <= 0.75
            and following <= current["end_time"]):
        return None
    return beat, root, 4 if target == "maj" else 3


def edit_candidates(segments, beats):
    """Select segment indices and possible moves from the original timeline."""
    transitions = {}
    for i in range(1, len(segments)):
        candidate = fifth_transition(segments[i - 1], segments[i], beats)
        if candidate:
            transitions[i] = candidate
    proposals = [i for i, s in enumerate(segments)
                 if seventh_candidate(s) or third_candidate(s) or suspension_candidate(s)
                 or inversion_candidate(s) is not None or interior_rest(segments, i)]
    return proposals, transitions


def plan_edits(pcm, segments, beats, proposals, transitions, deadline):
    """Resolve labels before moves. None deletes the old start of a moved event."""
    # Adjacent segments with the same label are a single musical occurrence.
    counts = Counter(label for label, _ in groupby(s["chord"] for s in segments))
    updates = {}
    for i in proposals:
        if monotonic() >= deadline:
            return {}
        segment = segments[i]
        if segment["chord"] == "N":
            updates.update(strum_events(pcm, segment, beats, counts))
            continue
        following = segments[i + 1] if i + 1 < len(segments) else None
        updates.update(quality_events(pcm, segment, following, counts, beats))
    for i, (beat, root, third) in transitions.items():
        if monotonic() >= deadline:
            return {}
        start = segments[i]["start_time"]
        # Never move an event that another evidence check has changed.
        if start in updates or segments[i - 1]["start_time"] in updates:
            continue
        if delayed_fifth_attack(pcm, start, beat, root, third):
            updates[start] = None
            updates[beat] = chord_name(segments[i])
    return updates


def check_qualities(segments, beats, audio, stage, ffmpeg, deadline):
    """Decode mono audio once if any evidence checks are needed."""
    proposals, transitions = edit_candidates(segments, beats)
    if (not proposals and not transitions) or monotonic() >= deadline:
        return {}
    path = stage / "notes.pcm"
    subprocess.run(
        [ffmpeg, "-nostdin", "-loglevel", "error", "-protocol_whitelist", "file,pipe",
         "-i", str(audio), "-map", "0:a:0", "-ac", "1", "-ar", str(RATE),
         "-f", "s16le", str(path)], check=True, timeout=max(0.1, deadline - monotonic()),
    )
    with path.open("rb") as pcm:
        return plan_edits(pcm, segments, beats, proposals, transitions, deadline)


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
        updates = check_qualities(model["segments"], beats, audio, stage, ffmpeg, limit)
        if updates:
            events = {event["time"]: event["name"] for event in chart["chords"]}
            events.update(updates)
            chart["chords"] = [{"name": events[t], "time": t} for t in sorted(events) if events[t] is not None]
    except (OSError, EOFError, subprocess.SubprocessError) as error:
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
