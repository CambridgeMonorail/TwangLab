"""Replay performed third and fifth inversions outside the 30 benchmark takes."""

import argparse
import io
import json
import subprocess
from collections import Counter
from pathlib import Path

import guitarset
from analyze_audio import KEY_ROOTS, inversion_candidate, pitch_class
from pitch_evidence import FRAME, MIN_FRAMES, RATE, confirmed_low_root

TIMING_ERRORS = {"04_BN3-154-E_comp", "04_Jazz1-200-B_comp"}


def performed_inversions(jams):
    _, performed = [a for a in jams["annotations"] if a["namespace"] == "chord"]
    for row in performed["data"]:
        chord, degree = row["value"].split("/")
        root, quality = chord.split(":")
        if degree == "5" and quality in ("maj", "min", "maj7", "min7", "7"):
            interval = 7
        elif (quality, degree) in (("maj", "3"), ("min", "b3")):
            interval = 4 if degree == "3" else 3
        else:
            continue
        if row["duration"] < MIN_FRAMES * FRAME / RATE:
            continue
        bass = KEY_ROOTS[(pitch_class(root[0], root[1:]) + interval) % 12]
        yield {"chord": chord, "inversion": "2nd" if interval == 7 else "1st", "bass": bass,
               "start_time": row["time"], "end_time": row["time"] + row["duration"]}


def decode(wav):
    result = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", "pipe:0", "-ac", "1",
         "-ar", str(RATE), "-f", "s16le", "pipe:1"],
        input=wav, stdout=subprocess.PIPE, check=True, timeout=30,
    )
    return io.BytesIO(result.stdout)


def check(annotations, microphones):
    excluded = TIMING_ERRORS | guitarset.references().keys()
    takes = removed = 0
    tested, eligible = Counter(), Counter()
    for name in sorted(annotations.namelist()):
        key = name.removesuffix(".jams")
        if not name.endswith("_comp.jams") or key in excluded:
            continue
        takes += 1
        pcm = None
        for segment in performed_inversions(json.loads(annotations.read(name))):
            kind = segment["inversion"]
            tested[kind] += 1
            candidate = inversion_candidate(segment)
            if candidate is None:
                continue
            eligible[kind] += 1
            if pcm is None:
                pcm = decode(microphones.read(key + "_mic.wav"))
            if confirmed_low_root(pcm, segment["start_time"], segment["end_time"], *candidate):
                print(key, segment)
                removed += 1
    print(f"{takes} takes, {removed} removed")
    for kind in ("1st", "2nd"):
        print(f"{kind} inversion: {tested[kind]} tested, {eligible[kind]} eligible")
    if not eligible["1st"] or not eligible["2nd"] or removed:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    with (guitarset.verified_archive(args.directory / "annotation.zip", guitarset.ANNOTATION_MD5) as annotations,
          guitarset.verified_archive(args.directory / "audio_mono-mic.zip", guitarset.MIC_MD5) as microphones):
        check(annotations, microphones)
