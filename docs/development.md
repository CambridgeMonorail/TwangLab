# Develop TwangLab

[Documentation](README.md) · [Back to TwangLab](../README.md)

## Before installing

Use [Node.js 24](../.nvmrc) and the [project’s pnpm version](../package.json). If you use nvm, run `nvm install` in the checkout. Check `pnpm --version` against `packageManager` in `package.json`. If needed, install the pinned version with `npm install --global pnpm@12.29.0`.

[Continue with installation](../README.md#installation)

## Contributing

For the [public lesson site](https://cambridgemonorail.github.io/TwangLab/), branch from and target `gh-pages`. For the app and its documentation, use the following workflow.

1. Fork the repository and create a feature branch from `main`.
2. Make your changes and run `pnpm validate`. For playback or interface changes, also run the [browser tests](#available-scripts).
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

```bash
# Development server
pnpm serve

# Build for production
pnpm build

# Run the web app and utility tests
pnpm test

# Run the Python analysis tests
pnpm test:analysis

# Lint source folders, then run the broader Nx lint targets
pnpm lint
pnpm lint:all

# Type check
pnpm typecheck

# Check the app, shared utilities and analysis service, then build
pnpm validate

# Check the full dependency tree for advisories, then review available updates
pnpm audit
pnpm outdated

# Score saved chord predictions offline (see docs/benchmarks/README.md)
pnpm benchmark:chords
pnpm benchmark:chords --guitarset

# Run browser tests separately
pnpm exec playwright install
pnpm test:e2e

# Generate dependency graph
pnpm graph
```

### Required synthetic checks

The application CI workflow runs these checks on PRs targeting `main`, even when Nx finds no affected projects. After installing the [export prerequisites](export-play-along.md#prepare-once) and Python 3.12, run both from the repository root.

- `node scripts/required-export.mjs` renders a synthetic backing, revises the saved chart and probes the practice MP4. It checks that muting removes the 440 Hz guide while preserving the 80 Hz backing. It also tests recovery after failed exports.
- `python3 -B scripts/required_analysis.py` runs the analysis suite, including recognition edits and pitch evidence from synthetic PCM. It uses only the Python standard library.

Both commands fail on skips or missing required suites. The export runner also rejects TODOs. Update the required names in the corresponding runner when renaming a mandatory check.

### Separate local benchmarks

Fresh inference on original recordings requires local media and model weights. Keep recordings outside the checkout. These comparisons are separate from CI.

- [D minor excerpt and A minor blues](benchmarks/README.md#compare-a-candidate)
- [Full recordings of Initial Reaction, Talking Out Loud and the D minor backing track](benchmarks/README.md#full-recording-comparison-on-15-december-2026)
- [GuitarSet acoustic recordings](benchmarks/guitarset.md)

Scoring the saved predictions with `pnpm benchmark:chords` or `pnpm benchmark:chords --guitarset` needs no recordings.

For an optional playback check, stop any existing preview on port 4300. Set
`CHORD_TEST_MEDIA` and `CHORD_TEST_CHART` to absolute paths for a recording
and its JSON chart, then run `pnpm test:e2e recording.spec.ts --project=chromium`.
Use a browser with the right codec for the recording. Keep recordings outside
the checkout. The test opens localhost and disables traces and video capture.

### Playback profiling and dependency checks

See the [Leave Four Open landscape playback profile](leave-four-open.md#landscape-playback-profile) to measure Navigator redraw intervals and React rendering at two practice speeds. The [Navigator maintainability review](navigator-maintainability-review.md#status) links each finding to its fix and verification.

Use the [pinned Playwright version](../package.json) on the development Mac. With 1.66.0, the
WebKit build available on macOS 14 rejects `PushAPIEnabled` before a page
opens. Verify all three browsers when upgrading.

Run `pnpm audit --prod` for production dependencies and `pnpm audit` for
the whole workspace. When updating Nx, recheck the version-specific
overrides in `package.json`. Remove them once Nx resolves patched versions
on its own.

### Continuous integration

[GitHub Actions](../.github/workflows/ci.yml) runs on pull requests targeting `main` and pushes to `main`. The lesson site has [separate checks on `gh-pages`](https://github.com/CambridgeMonorail/TwangLab/blob/gh-pages/.github/workflows/lesson-layout.yml).

The application workflow installs from the frozen lockfile and checks application and development dependencies for moderate or higher advisories. It then runs TypeScript and Python checks and asks Nx to lint, test, build and run browser tests for affected projects. `pnpm validate` runs local checks and a build. Run the registry audit and Playwright separately.

Review [workspace settings](../pnpm-workspace.yaml) when upgrading dependencies. Keep the release age check enabled, review new install scripts individually and remove security overrides once upstream packages resolve patched versions on their own. After updating the lockfile, verify a frozen install, run `pnpm audit` and `pnpm validate`, and exercise affected tools such as Storybook or the video exporter.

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
