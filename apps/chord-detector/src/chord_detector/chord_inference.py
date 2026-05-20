from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from math import isfinite

from .contracts import Chord, ChromaFrame, NoteEvent

PITCH_CLASS_NAMES_SHARP = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")

TEMPLATES: tuple[tuple[str, tuple[int, ...], float], ...] = (
    ("", (0, 4, 7), 1.0),
    ("m", (0, 3, 7), 1.0),
    ("7", (0, 4, 7, 10), 0.94),
    ("maj7", (0, 4, 7, 11), 0.94),
    ("m7", (0, 3, 7, 10), 0.94),
    ("sus4", (0, 5, 7), 0.9),
    ("sus2", (0, 2, 7), 0.9),
    ("dim", (0, 3, 6), 0.88),
    ("aug", (0, 4, 8), 0.88),
)


@dataclass(frozen=True)
class ChordCandidate:
    name: str
    score: float


def infer_chords(
    note_events: list[NoteEvent],
    chroma_frames: list[ChromaFrame],
    min_duration: float = 0.75,
    window_seconds: float = 1.0,
) -> list[Chord]:
    if note_events:
        raw_chords = infer_from_notes(note_events, window_seconds=window_seconds)
    else:
        raw_chords = infer_from_chroma(chroma_frames)

    return smooth_chords(raw_chords, min_duration=min_duration)


def infer_from_notes(note_events: list[NoteEvent], window_seconds: float = 1.0) -> list[Chord]:
    if not note_events:
        return []

    end_time = max(event.end for event in note_events)
    chord_events: list[Chord] = []
    current_time = 0.0

    while current_time <= end_time:
        active_pitch_classes: Counter[int] = Counter()
        window_end = current_time + window_seconds
        for event in note_events:
            if event.end <= current_time or event.start >= window_end:
                continue
            duration = max(0.0, min(event.end, window_end) - max(event.start, current_time))
            if duration > 0:
                active_pitch_classes[event.pitch % 12] += max(1, round(duration * 10))

        if active_pitch_classes:
            candidate = best_chord(active_pitch_classes)
            if candidate.score > 0:
                chord_events.append({"name": candidate.name, "time": round(current_time, 3)})

        current_time += window_seconds

    return chord_events


def infer_from_chroma(chroma_frames: list[ChromaFrame], frames_per_group: int = 8) -> list[Chord]:
    chord_events: list[Chord] = []
    for start in range(0, len(chroma_frames), frames_per_group):
        group = chroma_frames[start : start + frames_per_group]
        if not group:
            continue

        weights: Counter[int] = Counter()
        for frame in group:
            for pitch_class, value in enumerate(frame.values):
                if isfinite(value):
                    weights[pitch_class] += value

        candidate = best_chord(weights)
        if candidate.score > 0:
            chord_events.append({"name": candidate.name, "time": round(group[0].time, 3)})

    return chord_events


def best_chord(weights: Counter[int]) -> ChordCandidate:
    if not weights:
        return ChordCandidate(name="", score=0.0)

    best = ChordCandidate(name="", score=0.0)
    total_weight = sum(weights.values()) or 1.0

    for root in range(12):
        for suffix, intervals, template_weight in TEMPLATES:
            chord_tones = {(root + interval) % 12 for interval in intervals}
            matched = sum(float(weights[pitch_class]) for pitch_class in chord_tones)
            extra = sum(float(weight) for pitch_class, weight in weights.items() if pitch_class not in chord_tones)
            coverage = matched / total_weight
            noise = extra / total_weight
            size_penalty = 0.015 * max(0, len(intervals) - 3)
            score = coverage * template_weight - noise * 0.35 - size_penalty

            if score > best.score:
                best = ChordCandidate(name=f"{PITCH_CLASS_NAMES_SHARP[root]}{suffix}", score=score)

    return best


def smooth_chords(chords: list[Chord], min_duration: float) -> list[Chord]:
    deduped: list[Chord] = []
    for chord in chords:
        if not deduped or deduped[-1]["name"] != chord["name"]:
            deduped.append(chord)

    if not deduped:
        return []

    smoothed: list[Chord] = [deduped[0]]
    for chord in deduped[1:]:
        if chord["time"] - smoothed[-1]["time"] < min_duration:
            continue
        smoothed.append(chord)

    return smoothed
