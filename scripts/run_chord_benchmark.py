"""Run production recognition serially, keeping all generated audio temporary."""

import argparse
import json
import sys
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from analyze_audio import analyze_recording
from benchmark_inputs import BLUES_SHA256, DM_SHA256, SYNTHETIC, extract_blues, render, verify_source


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chordotomy", default="chordotomy")
    parser.add_argument("--dm-excerpt", type=Path)
    parser.add_argument("--am-blues", type=Path, help="Original A-minor blues MP4")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Choose a new results file")
    cases = list(SYNTHETIC)
    if args.dm_excerpt:
        verify_source(args.dm_excerpt, DM_SHA256)
        cases.append("dm-excerpt")
    if args.am_blues:
        verify_source(args.am_blues, BLUES_SHA256)
        cases.append("am-blues")
    results = {}
    for key in cases:
        with TemporaryDirectory() as directory:
            stage = Path(directory)
            audio = stage / "input.wav"
            if key == "dm-excerpt":
                audio = args.dm_excerpt.resolve()
            elif key == "am-blues":
                extract_blues(args.am_blues, audio)
            else:
                render(key, audio)
            start = time.monotonic()
            chart, _ = analyze_recording(audio, key, args.chordotomy, stage, start + 600)
            elapsed = round(time.monotonic() - start, 3)
            results[key] = {"seconds": elapsed, "chords": chart["chords"]}
            print(key, elapsed, file=sys.stderr, flush=True)
    with args.output.open("x", encoding="utf-8") as output:
        json.dump(results, output, indent=2)
        output.write("\n")


if __name__ == "__main__":
    main()
