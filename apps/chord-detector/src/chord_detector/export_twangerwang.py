from __future__ import annotations

import json
from pathlib import Path

from .contracts import ChordData
from .validation import assert_valid_chord_data, normalize_chord_data


def write_twangerwang_json(data: ChordData, output_path: str | Path) -> ChordData:
    normalized = normalize_chord_data(data)
    assert_valid_chord_data(normalized)

    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(normalized, indent=2) + "\n", encoding="utf-8")
    return normalized

