# Develop TwangLab

[Documentation](README.md) · [Back to TwangLab](../README.md)

## Before installing

Use [Node.js 24](../.nvmrc) and the [project’s pnpm version](../package.json). If you use nvm, run `nvm install` in the checkout. Check `pnpm --version` against `packageManager` in `package.json`. If needed, install the pinned version with `npm install --global pnpm@12.29.0`.

[Architecture and recording flow](architecture.md) · [Start the app](quick-start.md) · [Configure local services](configuration.md) · [Test a change](testing.md)

## Contributing

For the [public lesson site](https://cambridgemonorail.github.io/TwangLab/), branch from and target `gh-pages`. For the app and its documentation, use the following workflow.

1. Fork the repository and create a feature branch from `main`.
2. Make your changes and run `pnpm validate`. For playback or interface changes, also run the [browser tests](testing.md).
3. Keep recordings, media fixtures and generated audio or video outside the repository. For benchmark changes, include reproducible notes, timestamp annotations or derived chord JSON.
4. Commit your changes, including `pnpm-lock.yaml` if dependencies changed. Push to your fork and open a pull request against `main`.

## 📁 Project Structure

| Location | What you’ll find |
| --- | --- |
| [Web app](../apps/chord-overlay-maker/src/app) | Setup, playback, the editor, fretboard and Navigator |
| [Browser tests](../apps/chord-overlay-maker-e2e/src) | Playwright scenarios |
| [UI](../libs/ui) and [utilities](../libs/utils) | Shared components, chord fingerings and diagram rendering |
| [Analysis scripts](../scripts) | Workstation service, pitch checks and offline scoring |
| [Benchmarks](benchmarks/README.md) | Reference charts, scoring rules and results |

## 🛠️ Development

### Available Scripts

Run these from the repository root after installation. See [package.json](../package.json) for all scripts and Nx variants.

| Task | Command |
| --- | --- |
| Check [Markdown links and commands](testing.md#check-documentation) | `pnpm check:docs` |
| Start the player | `pnpm serve` |
| Build the app | `pnpm build` |
| Lint source or all Nx projects | `pnpm lint` or `pnpm lint:all` |
| Check TypeScript | `pnpm typecheck` |
| Run unit or analysis tests | `pnpm test` or `pnpm test:analysis` |
| Run local checks and build | `pnpm validate` |
| Install browsers and run browser tests | `pnpm exec playwright install` then `pnpm test:e2e` |
| Review dependencies | `pnpm audit` and `pnpm outdated` |
| Inspect the workspace graph | `pnpm graph` |
| Render a lesson | [Export command and flags](export-play-along.md) |

### Required synthetic checks

[Run the mandatory export and analysis checks](testing.md#required-synthetic-checks).

### Separate local benchmarks

Fresh inference on original recordings requires local media and model weights. Keep recordings outside the checkout. These comparisons are separate from CI.

- [D minor excerpt and A minor blues](benchmarks/README.md#compare-a-candidate)
- [Full recordings of Initial Reaction, Talking Out Loud and the D minor backing track](benchmarks/README.md#full-recording-comparison-on-15-december-2026)
- [GuitarSet acoustic recordings](benchmarks/guitarset.md)

Scoring the saved predictions with `pnpm benchmark:chords` or `pnpm benchmark:chords --guitarset` needs no recordings.

[Check playback with your own recording](testing.md#check-a-local-recording).

### Playback profiling and dependency checks

[Measure playback and check dependencies](testing.md#playback-profiling-and-dependency-checks).

### Continuous integration

[See what GitHub Actions runs](testing.md#continuous-integration).

### Playback and rendering

[React context](../apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx) holds the active recording, chart and editor state. The [playback clock](../apps/chord-overlay-maker/src/app/context/playbackClock.ts) lets components follow playback without updating the entire context on every frame.

The [chord overlay](../apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx) draws on a canvas using the media element’s current time. Its [render loop](../apps/chord-overlay-maker/src/app/utils/mediaFrames.ts) runs during playback and redraws on pause and seek, so you can inspect a change while paused.

## 🚀 Built With

- [React](https://react.dev/) - UI Library
- [TypeScript](https://www.typescriptlang.org/) - Type Safety
- [Nx](https://nx.dev/) - Monorepo Management
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Vite](https://vite.dev/) - Build Tool
- [Vitest](https://vitest.dev/) - Testing Framework
- [Playwright](https://playwright.dev/) - E2E Testing
- [pnpm](https://pnpm.io/) - Package Manager
