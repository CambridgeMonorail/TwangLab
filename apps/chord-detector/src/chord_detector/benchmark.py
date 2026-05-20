from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .fixtures import AUDIO_FILENAMES


def benchmark_fixtures(fixtures_dir: str | Path) -> dict[str, Any]:
    root = Path(fixtures_dir)
    cases: list[dict[str, Any]] = []

    for fixture_dir in sorted(path for path in root.iterdir() if path.is_dir()):
        audio_path = next((fixture_dir / name for name in AUDIO_FILENAMES if (fixture_dir / name).exists()), None)
        expected_path = fixture_dir / "expected.json"
        actual_path = fixture_dir / "actual.json"

        if audio_path is None or not expected_path.exists() or not actual_path.exists():
            cases.append({"name": fixture_dir.name, "status": "pending"})
            continue

        expected = json.loads(expected_path.read_text(encoding="utf-8"))
        actual = json.loads(actual_path.read_text(encoding="utf-8"))
        cases.append(compare_chords(fixture_dir.name, expected.get("chords", []), actual.get("chords", [])))

    return {"benchmarks": cases}


def compare_chords(name: str, expected: list[dict[str, Any]], actual: list[dict[str, Any]]) -> dict[str, Any]:
    expected_names = [chord["name"] for chord in expected]
    actual_names = [chord["name"] for chord in actual]
    paired_count = min(len(expected_names), len(actual_names))
    label_matches = sum(1 for index in range(paired_count) if expected_names[index] == actual_names[index])

    timing_deltas = [
        abs(float(expected[index]["time"]) - float(actual[index]["time"]))
        for index in range(paired_count)
    ]

    return {
        "name": name,
        "status": "complete",
        "expectedCount": len(expected),
        "actualCount": len(actual),
        "labelAccuracy": label_matches / paired_count if paired_count else 0,
        "averageTimingDelta": sum(timing_deltas) / len(timing_deltas) if timing_deltas else None,
        "spuriousChanges": max(0, len(actual) - len(expected)),
        "missingChanges": max(0, len(expected) - len(actual)),
    }

