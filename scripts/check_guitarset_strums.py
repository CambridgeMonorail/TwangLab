"""Stress-test isolated chord detection without giving it the reference chords."""

import argparse
import json
from pathlib import Path

import guitarset
from analyze_audio import KEY_ROOTS, strum_events
from check_guitarset_inversions import TIMING_ERRORS, decode
from pitch_evidence import FRAME, RATE
from score_chords import normalize

ALL_TRIADS = {root + ":" + quality for root in KEY_ROOTS for quality in ("maj", "min")}


def check(annotations, microphones):
    excluded = TIMING_ERRORS | guitarset.references().keys()
    takes = tested = detected = unsupported = 0
    for name in sorted(annotations.namelist()):
        key = name.removesuffix(".jams")
        if not name.endswith("_comp.jams") or key in excluded:
            continue
        layers = json.loads(annotations.read(name))["annotations"]
        grid, = [layer for layer in layers if layer["namespace"] == "beat_position"]
        beats = [e["time"] for e in grid["data"]]
        if any(not FRAME / RATE <= b - a <= 1 for a, b in zip(beats, beats[1:])):
            continue
        takes += 1
        tested += len(beats) - 3
        # Treat the entire take as a gap so each eligible beat is tested once.
        pcm = decode(microphones.read(key + "_mic.wav"))
        events = strum_events(pcm, {"start_time": beats[0], "end_time": beats[-1]}, beats, ALL_TRIADS)
        for at, label in events.items():
            if label == "N.C.":
                continue
            detected += 1
            notes = {round(e["value"]) % 12 for layer in layers if layer["namespace"] == "note_midi"
                     for e in layer["data"] if e["time"] < at + FRAME / RATE and e["time"] + e["duration"] > at}
            root, quality, _ = normalize(label)
            expected = {0, 3 if quality.startswith("m") else 4, 7}
            if quality == "m7":
                expected.add(10)
            supported = expected <= {(note - root) % 12 for note in notes}
            unsupported += int(not supported)
            print(key, round(at, 3), label, "supported" if supported else "review")
    print(f"{takes} takes, {tested} beats, {detected} detected, {unsupported} unsupported")
    if not detected or unsupported:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    with (guitarset.verified_archive(args.directory / "annotation.zip", guitarset.ANNOTATION_MD5) as annotations,
          guitarset.verified_archive(args.directory / "audio_mono-mic.zip", guitarset.MIC_MD5) as microphones):
        check(annotations, microphones)
