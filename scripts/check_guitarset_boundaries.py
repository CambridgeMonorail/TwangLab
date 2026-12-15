"""Probe one-beat delays at fifth-related sheet changes outside the benchmark."""

import argparse
import json
from collections import Counter
from pathlib import Path

import guitarset
from analyze_audio import pitch_class
from check_guitarset_inversions import TIMING_ERRORS, decode
from pitch_evidence import delayed_fifth_attack


def fifth_changes(layers):
    sheet, _ = [layer["data"] for layer in layers if layer["namespace"] == "chord"]
    tempo, = [layer for layer in layers if layer["namespace"] == "tempo"]
    period = 60 / tempo["data"][0]["value"]
    if not 0.5 <= period <= 0.75:
        return
    for old, new in zip(sheet, sheet[1:]):
        first, quality = old["value"].split(":")
        second, target = new["value"].split(":")
        if quality not in ("maj", "min") or target not in ("maj", "min"):
            continue
        root = pitch_class(first[0], first[1:])
        if (pitch_class(second[0], second[1:]) - root) % 12 != 7:
            continue
        if old["duration"] >= period and new["duration"] >= 2 * period:
            yield new["time"], period, root, 4 if target == "maj" else 3


def check(annotations, microphones):
    excluded = TIMING_ERRORS | guitarset.references().keys()
    counts = Counter(takes=0, changes=0, on_grid=0, early=0, anticipated=0, moved_anticipations=0)
    for name in sorted(annotations.namelist()):
        key = name.removesuffix(".jams")
        if not name.endswith("_comp.jams") or key in excluded:
            continue
        layers = json.loads(annotations.read(name))["annotations"]
        changes = list(fifth_changes(layers))
        if not changes:
            continue
        counts["takes"] += 1
        pcm = decode(microphones.read(key + "_mic.wav"))
        notes = [event for layer in layers if layer["namespace"] == "note_midi" for event in layer["data"]]
        for at, period, root, third in changes:
            counts["changes"] += 1
            # Look for complete incoming triads played a sixteenth or eighth
            # before the sheet. Test the actual attack as the proposed change.
            for fraction in (0.25, 0.5):
                attack = at - fraction * period
                pitches = {(round(n["value"]) - root) % 12 for n in notes if abs(n["time"] - attack) <= 0.075}
                if {7, 7 + third, 2} <= pitches:
                    counts["anticipated"] += 1
                    if delayed_fifth_attack(pcm, attack, attack + period, root, third):
                        counts["moved_anticipations"] += 1
                        print(key, "moved anticipation", round(attack, 3))
            # Check the audio filter without requiring a predicted inversion.
            for mode, start in (("on_grid", at), ("early", at - period)):
                if delayed_fifth_attack(pcm, start, start + period, root, third):
                    counts[mode] += 1
                    attacks = sorted({round(n["value"]) % 12 for n in notes if abs(n["time"] - at) <= 0.1})
                    print(key, mode, round(at, 3), attacks)
    print(dict(counts))
    if not counts["anticipated"] or counts["on_grid"] or counts["moved_anticipations"]:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    with (guitarset.verified_archive(args.directory / "annotation.zip", guitarset.ANNOTATION_MD5) as annotations,
          guitarset.verified_archive(args.directory / "audio_mono-mic.zip", guitarset.MIC_MD5) as microphones):
        check(annotations, microphones)
