from __future__ import annotations

from pathlib import Path
from typing import Any

from .contracts import ChromaFrame, NoteEvent


def transcribe_notes(audio_path: str | Path) -> list[NoteEvent]:
    try:
        from basic_pitch import ICASSP_2022_MODEL_PATH
        from basic_pitch.inference import predict
    except ImportError as exc:
        raise RuntimeError("Basic Pitch is required for note transcription. Run detector setup first.") from exc

    _model_output, _midi_data, raw_note_events = predict(str(audio_path), ICASSP_2022_MODEL_PATH)
    return [_coerce_note_event(event) for event in raw_note_events]


def extract_chroma_frames(audio_path: str | Path, hop_length: int = 2048) -> list[ChromaFrame]:
    try:
        import librosa
        import numpy as np
    except ImportError as exc:
        raise RuntimeError("librosa and numpy are required for chroma extraction. Run detector setup first.") from exc

    samples, sample_rate = librosa.load(str(audio_path), sr=22050, mono=True)
    chroma = librosa.feature.chroma_cqt(y=samples, sr=sample_rate, hop_length=hop_length)
    times = librosa.frames_to_time(range(chroma.shape[1]), sr=sample_rate, hop_length=hop_length)

    frames: list[ChromaFrame] = []
    for index, time in enumerate(times):
        column = chroma[:, index]
        total = float(np.sum(column))
        values = tuple(float(value / total) if total else 0.0 for value in column)
        frames.append(ChromaFrame(time=float(time), values=values))

    return frames


def _coerce_note_event(event: Any) -> NoteEvent:
    if isinstance(event, dict):
        return NoteEvent(
            pitch=int(event.get("pitch_midi", event.get("pitch", event.get("midi_pitch")))),
            start=float(event.get("start_time_s", event.get("start", event.get("start_time")))),
            end=float(event.get("end_time_s", event.get("end", event.get("end_time")))),
            confidence=float(event.get("confidence", event.get("amplitude", 1.0))),
        )

    values = list(event)
    if len(values) < 3:
        raise ValueError(f"Unexpected Basic Pitch note event shape: {event!r}")

    # Basic Pitch commonly returns start, end, pitch, amplitude, bends.
    start, end, pitch = values[0], values[1], values[2]
    confidence = values[3] if len(values) > 3 and isinstance(values[3], (int, float)) else 1.0
    return NoteEvent(pitch=int(pitch), start=float(start), end=float(end), confidence=float(confidence))

