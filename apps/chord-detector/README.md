# TwangerWang Chord Detector

Standalone local chord detection CLI for generating TwangerWang chord JSON.

The detector is intentionally outside the React app. Python owns audio decoding, optional stem separation, note/chroma extraction, chord inference, validation, and JSON export. The TypeScript app owns playback, timeline UI, overlay rendering, editing, import, and export.

## Setup

Prerequisites:

- Python 3.10.x
- FFmpeg on `PATH` for broad audio decoding and stem separation
- enough disk space for locally downloaded separation/transcription models

```powershell
cd apps/chord-detector
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -e .[test]
```

Or through Nx:

```powershell
nx run chord-detector:setup
```

## Analyze

```powershell
chord-detector analyze input.wav --out output.json
chord-detector analyze input.wav --out output.json --key "Bb major" --bpm 106 --profile accurate
```

When running from source without installing the console script:

```powershell
.\.venv\Scripts\python.exe -m chord_detector.cli analyze input.wav --out output.json --profile fast
```

## Profiles

- `fast`: skips stem separation and analyzes the whole mix.
- `accurate`: runs `audio-separator` first, then prefers guitar, other, piano, or instrumental stems before transcription.

Both profiles produce the same TwangerWang JSON shape:

```json
{
  "metadata": {
    "songName": "Example Song",
    "key": "Bb major",
    "bpm": 106
  },
  "chords": [
    { "name": "C", "time": 0.0 },
    { "name": "Am", "time": 4.0 }
  ]
}
```

Invalid JSON is rejected before writing.

## Fixtures

Fixture folders are placeholders until real audio is supplied:

```text
fixtures/
  clean-backing-track/
  dense-mix/
  difficult-edge-case/
```

Each case should eventually contain:

- `input.wav`
- `expected.json`
- optional `actual.json`

Commands:

```powershell
.\.venv\Scripts\python.exe -m chord_detector.cli validate-fixtures fixtures
.\.venv\Scripts\python.exe -m chord_detector.cli benchmark fixtures --out reports\benchmark.json
```

