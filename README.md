# TwangerWang

TwangerWang is a local-first chord overlay workflow for songs and videos.

The web app is the playback, overlay, review, and editing surface. Chord detection lives outside the browser in a sibling Python CLI that writes JSON the app can import.

```text
audio or video file
  -> apps/chord-detector
  -> TwangerWang chord JSON
  -> apps/chord-overlay-maker
  -> review, edit, play back, export
```

## What Is In This Repo

```text
apps/
  chord-overlay-maker/      React app for playback, overlay, review, and editing
  chord-detector/           Local Python chord detection CLI
  chord-overlay-maker-e2e/  Playwright tests

libs/
  chord-contract/           Shared chord JSON types, schema, and validation
  ui/                       Shared UI components
  utils/                    Chord diagram and utility services
  dsp-core/                 Legacy browser DSP support code

docs/
  external-chord-detector-implementation.md
  chord-data-schema.json
  archive/
```

## Architecture

The contract boundary is JSON. The detector should emit the canonical object form:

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

The app also accepts a bare chord array for backwards compatibility:

```json
[
  { "name": "C", "time": 0.0 },
  { "name": "Am", "time": 4.0 }
]
```

Validation lives in `libs/chord-contract` and is mirrored in the Python detector. Detector output must have non-negative chord times in seconds, sorted ascending. `metadata` is optional. `bpm`, when present, must be between `60` and `200`.

## Web App

The React app owns:

- media playback
- waveform/timeline style overlay rendering
- chord diagrams and chord timeline display
- JSON import/export
- metadata display
- manual chord correction

Start the app:

```bash
pnpm install
pnpm serve
```

Then open `http://localhost:4200`.

Useful app commands:

```bash
pnpm build
pnpm test
pnpm lint
pnpm typecheck
```

## External Chord Detector

The Python detector owns:

- audio decoding
- optional stem separation
- Basic Pitch note transcription
- librosa chroma fallback
- deterministic chord inference
- TwangerWang JSON export
- fixture validation and benchmarking

It is intentionally not bundled into the React app. The browser should not depend on PyTorch, Demucs, Basic Pitch, model files, or heavy browser DSP experiments.

Detector setup:

```powershell
cd apps/chord-detector
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -e .[test]
```

FFmpeg should be installed and available on `PATH` for broad audio format support and stem separation workflows.

Analyze an audio file:

```powershell
.\.venv\Scripts\python.exe -m chord_detector.cli analyze input.wav --out output.json --profile fast
.\.venv\Scripts\python.exe -m chord_detector.cli analyze input.wav --out output.json --profile accurate --key "Bb major" --bpm 106
```

Profiles:

- `fast`: analyze the whole mix directly.
- `accurate`: run stem separation first, then analyze the likely harmonic stem.

Detector tests and fixtures:

```powershell
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe -m chord_detector.cli validate-fixtures fixtures
.\.venv\Scripts\python.exe -m chord_detector.cli benchmark fixtures --out reports\benchmark.json
```

## Current Fixture State

`apps/chord-detector/fixtures/clean-backing-track` contains a small synthetic smoke fixture:

- `0s`: C major
- `4s`: A minor

The `dense-mix` and `difficult-edge-case` fixtures are placeholders for real supplied audio.

## Documentation

Current docs:

- [External chord detector implementation](docs/external-chord-detector-implementation.md)
- [Chord data JSON schema](docs/chord-data-schema.json)
- [Chord overlay architecture](docs/chord-overlay-architecture.md)
- [Chord construction pipeline](docs/chord-construction.md)
- [Branding notes](docs/branding.md)

Legacy browser-DSP, KissFFT, and earlier planning notes are preserved under [docs/archive](docs/archive/README.md). They are historical context, not the current implementation direction.

## Important Non-Goals

TwangerWang is not trying to do perfect chord recognition or real-time browser inference. The detector is a first-pass generator. The web app remains authoritative for review and manual correction.

## Built With

- React 19
- TypeScript 5.8
- Nx 21
- Vite
- Tailwind CSS
- Vitest
- Playwright
- Python 3.10
- Basic Pitch
- audio-separator
- librosa
- music21

## License

MIT. See [LICENSE](LICENSE).
