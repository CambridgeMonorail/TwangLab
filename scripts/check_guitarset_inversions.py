"""Replay performed fifth inversions outside the 30 benchmark takes."""

import argparse
import io
import json
import subprocess
from pathlib import Path

import guitarset
from analyze_audio import KEY_ROOTS, fifth_inversion_root, pitch_class
from pitch_evidence import FRAME, MIN_FRAMES, RATE, root_below_fifth

TIMING_ERRORS = {"04_BN3-154-E_comp", "04_Jazz1-200-B_comp"}


def performed_fifths(jams):
    _, performed = [a for a in jams["annotations"] if a["namespace"] == "chord"]
    for row in performed["data"]:
        chord, degree = row["value"].split("/")
        root, quality = chord.split(":")
        if degree != "5" or quality not in ("maj", "min", "maj7", "min7", "7"):
            continue
        if row["duration"] < MIN_FRAMES * FRAME / RATE:
            continue
        bass = KEY_ROOTS[(pitch_class(root[0], root[1:]) + 7) % 12]
        yield {"chord": chord, "inversion": "2nd", "bass": bass,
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
    takes = tested = eligible = removed = 0
    for name in sorted(annotations.namelist()):
        key = name.removesuffix(".jams")
        if not name.endswith("_comp.jams") or key in excluded:
            continue
        takes += 1
        pcm = None
        for segment in performed_fifths(json.loads(annotations.read(name))):
            tested += 1
            root = fifth_inversion_root(segment)
            if root is None:
                continue
            eligible += 1
            if pcm is None:
                pcm = decode(microphones.read(key + "_mic.wav"))
            if root_below_fifth(pcm, segment["start_time"], segment["end_time"], root):
                print(key, segment)
                removed += 1
    print(f"{takes} takes, {tested} inversions, {eligible} eligible, {removed} removed")
    if not tested or not eligible or removed:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    with (guitarset.verified_archive(args.directory / "annotation.zip", guitarset.ANNOTATION_MD5) as annotations,
          guitarset.verified_archive(args.directory / "audio_mono-mic.zip", guitarset.MIC_MD5) as microphones):
        check(annotations, microphones)
