from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal, TypedDict

Profile = Literal["fast", "accurate"]


class Chord(TypedDict):
    name: str
    time: float


class SongMetadata(TypedDict, total=False):
    songName: str
    bandName: str
    key: str
    bpm: int | float
    genre: str


class ChordData(TypedDict, total=False):
    metadata: SongMetadata
    chords: list[Chord]


@dataclass(frozen=True)
class NoteEvent:
    pitch: int
    start: float
    end: float
    confidence: float = 1.0


@dataclass(frozen=True)
class ChromaFrame:
    time: float
    values: tuple[float, ...]


@dataclass(frozen=True)
class DetectionInput:
    audio_path: str
    profile: Profile
    metadata: SongMetadata


ValidationIssue = dict[str, Any]

