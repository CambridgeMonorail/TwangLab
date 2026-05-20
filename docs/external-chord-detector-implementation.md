# External Chord Detector Implementation

## Goal

Build and maintain a standalone local chord detection utility inside the Nx monorepo.

The detector generates TwangerWang JSON. The web app remains the playback, overlay, review, editing, import, and export surface.

```text
audio file
  -> chord-detector CLI
  -> output.json
  -> manual import into chord-overlay-maker
```

## Technical Stack

This project is not trying to invent a new music AI model. It assembles a practical, local, open-source pipeline with replaceable components.

Required local stack:

- Python 3.10.x
- `audio-separator[cpu]` for source separation
- Hybrid Demucs models through `audio-separator`
- Basic Pitch for local polyphonic note transcription
- `librosa` and `soundfile` for audio/chroma analysis
- `music21` plus deterministic custom logic for chord naming support
- FFmpeg on `PATH` for broad audio decoding and separator support

No custom ML models are trained. Model downloads and experimentation stay isolated in `apps/chord-detector`.

## Detection Pipeline

```text
input audio
  -> optional stem separation
  -> isolated harmonic content
  -> Basic Pitch note extraction
  -> librosa chroma fallback
  -> deterministic chord inference
  -> TwangerWang JSON export
```

Profiles:

- `fast`: analyze the whole mix directly.
- `accurate`: run stem separation first, then prefer guitar, other, piano, or instrumental stems.

Stem separation exists because chord detection from full mixes is unreliable. Isolating harmonic content should improve note extraction, chroma stability, and chord-change timing, especially for guitar-based or dense recordings.

## Runtime Responsibilities

Python detector owns:

- audio decoding
- optional stem separation
- local ML inference with existing models
- chroma extraction
- note transcription
- chord inference
- validation
- JSON generation
- fixture benchmarking

TypeScript app owns:

- playback
- timeline UI
- chord overlay rendering
- metadata display
- chord editing
- JSON import/export
- manual correction workflow

The web app should not run Demucs, PyTorch, Basic Pitch, heavy FFT processing, or browser WASM DSP experiments as the primary detection path.

## Contract

Detector output must use the object form:

```json
{
  "metadata": {
    "songName": "Example Song",
    "bandName": "Example Artist",
    "key": "Bb major",
    "bpm": 106,
    "genre": "Folk"
  },
  "chords": [
    { "name": "C", "time": 0.0 },
    { "name": "Am", "time": 4.0 }
  ]
}
```

Validation rules live in `libs/chord-contract` and are mirrored in Python:

- `chords` is required
- chord names are non-empty strings
- chord times are seconds
- chord times are non-negative
- chord times are sorted ascending
- metadata is optional
- `bpm`, if present, is between `60` and `200`
- invalid detector output fails before JSON is written

The app still accepts a bare chord array for compatibility, but detector output should not use that form.

## Commands

Setup:

```powershell
nx run chord-detector:setup
```

Analyze:

```powershell
chord-detector analyze input.wav --out output.json
chord-detector analyze input.wav --out output.json --key "Bb major" --bpm 106 --profile accurate
```

Fixtures:

```powershell
nx run chord-detector:validate-fixtures
nx run chord-detector:benchmark
```

## Fixtures

Fixture folders are present for smoke testing and future real-audio benchmarking:

```text
apps/chord-detector/fixtures/
  clean-backing-track/
  dense-mix/
  difficult-edge-case/
```

Each completed case should contain:

- `input.wav`
- `expected.json`
- generated `actual.json`

Current fixture state:

- `clean-backing-track` contains a small synthetic C-to-Am WAV smoke fixture.
- `dense-mix` is a placeholder for user-supplied real audio.
- `difficult-edge-case` is a placeholder for user-supplied real audio.

Benchmark reports should compare:

- chord label accuracy
- average chord timing delta
- spurious chord changes
- missing chord changes

## Non-Goals

This project is not attempting:

- perfect chord recognition
- real-time browser inference
- training custom foundation models
- replacing manual correction entirely
- adding Python, PyTorch, Basic Pitch, Demucs, or model files to the React app

Success means useful first-pass chord JSON that reduces manual editing time while keeping the web app clean.
