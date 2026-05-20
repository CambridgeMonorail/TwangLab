from __future__ import annotations

import argparse
import json
import sys
import tempfile
from pathlib import Path
from typing import Any

from .benchmark import benchmark_fixtures
from .chord_inference import infer_chords
from .contracts import ChordData, SongMetadata
from .export_twangerwang import write_twangerwang_json
from .fixtures import validate_fixture_set
from .separator import select_analysis_audio
from .transcription import extract_chroma_frames, transcribe_notes


def analyze(
    input_path: str,
    out: str,
    profile: str = "fast",
    key: str | None = None,
    bpm: float | None = None,
    song_name: str | None = None,
    band_name: str | None = None,
    genre: str | None = None,
) -> ChordData:
    source = Path(input_path)
    if not source.exists():
        raise FileNotFoundError(f"Input audio does not exist: {source}")
    if profile not in {"fast", "accurate"}:
        raise ValueError(f'Unknown profile "{profile}". Expected "fast" or "accurate".')

    metadata: SongMetadata = {}
    if song_name:
        metadata["songName"] = song_name
    if band_name:
        metadata["bandName"] = band_name
    if key:
        metadata["key"] = key
    if bpm is not None:
        metadata["bpm"] = bpm
    if genre:
        metadata["genre"] = genre

    with tempfile.TemporaryDirectory(prefix="twangerwang-detector-") as temp_dir:
        analysis_audio = select_analysis_audio(source, temp_dir, profile)
        notes = transcribe_notes(analysis_audio)
        chroma_frames = extract_chroma_frames(analysis_audio) if not notes else []
        chords = infer_chords(notes, chroma_frames)

    output: ChordData = {"chords": chords}
    if metadata:
        output["metadata"] = metadata

    return write_twangerwang_json(output, out)


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        result = args.handler(args)
    except Exception as exc:  # noqa: BLE001 - CLI should convert any failure into a clear exit.
        print(f"chord-detector: error: {exc}", file=sys.stderr)
        return 1

    if result is not None:
        print(json.dumps(result, indent=2))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="chord-detector")
    subparsers = parser.add_subparsers(dest="command", required=True)

    analyze_parser = subparsers.add_parser("analyze", help="Analyze an audio file and write TwangerWang JSON.")
    analyze_parser.add_argument("input_path")
    analyze_parser.add_argument("--out", required=True)
    analyze_parser.add_argument("--profile", choices=("fast", "accurate"), default="fast")
    analyze_parser.add_argument("--key")
    analyze_parser.add_argument("--bpm", type=float)
    analyze_parser.add_argument("--song-name")
    analyze_parser.add_argument("--band-name")
    analyze_parser.add_argument("--genre")
    analyze_parser.set_defaults(handler=_handle_analyze)

    fixtures_parser = subparsers.add_parser("validate-fixtures", help="Validate fixture readiness.")
    fixtures_parser.add_argument("fixtures_dir", nargs="?", default="fixtures")
    fixtures_parser.set_defaults(handler=_handle_validate_fixtures)

    benchmark_parser = subparsers.add_parser("benchmark", help="Benchmark actual fixture outputs against expected JSON.")
    benchmark_parser.add_argument("fixtures_dir", nargs="?", default="fixtures")
    benchmark_parser.add_argument("--out")
    benchmark_parser.set_defaults(handler=_handle_benchmark)

    return parser


def _handle_analyze(args: argparse.Namespace) -> Any:
    return analyze(
        args.input_path,
        args.out,
        profile=args.profile,
        key=args.key,
        bpm=args.bpm,
        song_name=args.song_name,
        band_name=args.band_name,
        genre=args.genre,
    )


def _handle_validate_fixtures(args: argparse.Namespace) -> Any:
    return validate_fixture_set(args.fixtures_dir)


def _handle_benchmark(args: argparse.Namespace) -> Any:
    result = benchmark_fixtures(args.fixtures_dir)
    if args.out:
        output_path = Path(args.out)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return result


if __name__ == "__main__":
    raise SystemExit(main())
