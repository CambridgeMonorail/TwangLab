from __future__ import annotations

from collections.abc import Iterable
from typing import Any

from .contracts import ChordData, SongMetadata, ValidationIssue

BPM_MIN = 60
BPM_MAX = 200
STRING_LIMITS = {
    "songName": 100,
    "bandName": 100,
    "genre": 50,
}


class ChordValidationError(ValueError):
    def __init__(self, issues: Iterable[ValidationIssue]) -> None:
        self.issues = list(issues)
        super().__init__(format_issues(self.issues))


def validate_chord_data(data: Any) -> list[ValidationIssue]:
    errors: list[ValidationIssue] = []

    if not isinstance(data, dict):
        return [{"field": "root", "message": "Detector output must be an object"}]

    chords = data.get("chords")
    if not isinstance(chords, list):
        errors.append({"field": "chords", "message": "Chords array is required"})
    else:
        errors.extend(validate_chords(chords))

    metadata = data.get("metadata")
    if metadata is not None:
        if not isinstance(metadata, dict):
            errors.append({"field": "metadata", "message": "Metadata must be an object"})
        else:
            errors.extend(validate_metadata(metadata))

    return errors


def assert_valid_chord_data(data: ChordData) -> None:
    errors = validate_chord_data(data)
    if errors:
        raise ChordValidationError(errors)


def validate_chords(chords: list[Any]) -> list[ValidationIssue]:
    errors: list[ValidationIssue] = []
    previous_time = float("-inf")

    for index, chord in enumerate(chords):
        if not isinstance(chord, dict):
            errors.append({"field": f"chords[{index}]", "message": "Chord must be an object"})
            continue

        name = chord.get("name")
        if not isinstance(name, str) or not name.strip():
            errors.append({"field": f"chords[{index}].name", "message": "Chord name must be a string"})

        time = chord.get("time")
        if not isinstance(time, (int, float)):
            errors.append({"field": f"chords[{index}].time", "message": "Chord time must be a number"})
            continue

        if time < 0:
            errors.append(
                {
                    "field": f"chords[{index}].time",
                    "message": "Chord time must be non-negative",
                    "value": time,
                }
            )

        if time < previous_time:
            errors.append(
                {
                    "field": f"chords[{index}].time",
                    "message": "Chord times must be sorted ascending",
                    "value": time,
                }
            )

        previous_time = float(time)

    return errors


def validate_metadata(metadata: SongMetadata | dict[str, Any]) -> list[ValidationIssue]:
    errors: list[ValidationIssue] = []

    for field, limit in STRING_LIMITS.items():
        if field not in metadata:
            continue
        value = metadata[field]  # type: ignore[literal-required]
        if not isinstance(value, str):
            errors.append({"field": f"metadata.{field}", "message": "Value must be a string"})
        elif len(value) > limit:
            errors.append(
                {
                    "field": f"metadata.{field}",
                    "message": f"Value must be {limit} characters or less",
                    "value": len(value),
                }
            )

    if "key" in metadata and not isinstance(metadata["key"], str):
        errors.append({"field": "metadata.key", "message": "Key must be a string"})

    if "bpm" in metadata:
        bpm = metadata["bpm"]
        if not isinstance(bpm, (int, float)):
            errors.append({"field": "metadata.bpm", "message": "BPM must be a number"})
        elif bpm < BPM_MIN or bpm > BPM_MAX:
            errors.append(
                {
                    "field": "metadata.bpm",
                    "message": f"BPM must be between {BPM_MIN} and {BPM_MAX}",
                    "value": bpm,
                }
            )

    return errors


def normalize_chord_data(data: ChordData) -> ChordData:
    chords = [
        {"name": chord["name"].strip(), "time": float(chord["time"])}
        for chord in data.get("chords", [])
        if chord.get("name", "").strip()
    ]
    chords.sort(key=lambda chord: chord["time"])

    output: ChordData = {"chords": chords}
    metadata = data.get("metadata")
    if metadata:
        clean_metadata: SongMetadata = {
            key: value
            for key, value in metadata.items()
            if value is not None and value != ""
        }  # type: ignore[assignment]
        if clean_metadata:
            output["metadata"] = clean_metadata

    return output


def format_issues(issues: Iterable[ValidationIssue]) -> str:
    return "; ".join(f"{issue['field']}: {issue['message']}" for issue in issues)

