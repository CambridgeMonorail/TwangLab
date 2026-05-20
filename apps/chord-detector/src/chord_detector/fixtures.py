from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .validation import validate_chord_data

AUDIO_FILENAMES = ("input.wav", "input.mp3", "input.flac", "input.m4a", "input.ogg")


def validate_fixture_set(fixtures_dir: str | Path) -> dict[str, Any]:
    root = Path(fixtures_dir)
    cases: list[dict[str, Any]] = []

    for fixture_dir in sorted(path for path in root.iterdir() if path.is_dir()):
        audio_path = next((fixture_dir / name for name in AUDIO_FILENAMES if (fixture_dir / name).exists()), None)
        expected_path = fixture_dir / "expected.json"

        status = "ready"
        issues: list[str] = []
        if audio_path is None:
            status = "pending"
            issues.append("missing input audio")
        if not expected_path.exists():
            status = "pending"
            issues.append("missing expected.json")
        else:
            data = json.loads(expected_path.read_text(encoding="utf-8"))
            validation_issues = validate_chord_data(data)
            if validation_issues:
                status = "invalid"
                issues.extend(f"{issue['field']}: {issue['message']}" for issue in validation_issues)

        cases.append(
            {
                "name": fixture_dir.name,
                "status": status,
                "audio": str(audio_path) if audio_path else None,
                "expected": str(expected_path) if expected_path.exists() else None,
                "issues": issues,
            }
        )

    return {"fixtures": cases}

