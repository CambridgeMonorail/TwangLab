"""Rebuild the GuitarSet chord-sheet references from the Zenodo 1.1.0 archive."""

import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

from analyze_audio import chord_name, timestamp
from benchmark_inputs import FIXTURES

DIRECTORY = FIXTURES.parent / "benchmarks"
REFERENCE = DIRECTORY / "guitarset-references.json"
BASELINE = DIRECTORY / "guitarset-gx10.json"
# Published file identifiers from https://zenodo.org/records/3371780
ANNOTATION_MD5 = "b39b78e63d3446f2e54ddb7a54df9b10"
MIC_MD5 = "275966d6610ac34999b58426beb119c3"


def verified_archive(path, expected):
    with path.open("rb") as source:
        digest = hashlib.file_digest(source, lambda: hashlib.md5(usedforsecurity=False))
    if digest.hexdigest() != expected:
        raise ValueError(f"Unexpected GuitarSet archive: {path.name}")
    return ZipFile(path)


def references():
    data = json.loads(REFERENCE.read_text())
    return {key: (0, chart["duration"], chart["chords"]) for key, chart in data.items()}


def chord_sheet(jams):
    # In 1.1.0 the first chord layer is instructed. The second interprets voicings.
    instructed, performed = [a for a in jams["annotations"] if a["namespace"] == "chord"]
    if instructed["annotation_metadata"]["data_source"] or not performed["annotation_metadata"]["data_source"]:
        raise ValueError("Unexpected GuitarSet chord layers")
    end = 0
    events = []
    for row in instructed["data"]:
        start, duration = row["time"], row["duration"]
        if not timestamp(start) or abs(start - end) > 1e-6 or not timestamp(duration) or not duration:
            raise ValueError("Expected contiguous positive chord intervals")
        events.append({"time": round(start, 6), "name": chord_name({"chord": row["value"]})})
        end = start + duration
    length = jams["file_metadata"]["duration"]
    if not events or not timestamp(length) or abs(end - length) > 1e-6:
        raise ValueError("Incomplete GuitarSet chord sheet")
    return {"duration": round(length, 6), "chords": events}


def build_references(archive):
    # One take per backing track, rotating through every player within each style.
    tracks = sorted(n[3:-5] for n in archive.namelist() if n.startswith("00_") and n.endswith("_comp.jams"))
    if len(tracks) != 30:
        raise ValueError("Expected 30 GuitarSet backing tracks")
    result = {}
    for index, track in enumerate(tracks):
        key = f"{index % 6:02}_{track}"
        result[key] = chord_sheet(json.loads(archive.read(key + ".jams")))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("annotations", type=Path)
    args = parser.parse_args()
    with verified_archive(args.annotations, ANNOTATION_MD5) as archive:
        print(json.dumps(build_references(archive), indent=2))
