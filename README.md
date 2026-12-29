# TwangLab

[Try a video lesson without installing anything](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html) · [Documentation](docs/README.md) · [Developer setup](#-quick-start)

**Do I need an analysis service?** Only if you want TwangLab to detect chords from a recording. Lessons, playback, practice with a chart and MP4 export work without a GX10 or dedicated GPU. [Check what you need](#prerequisites).

> [!WARNING]
> **TwangLab is an early prototype under active development.** The setup below runs the development version from `main`. Expect bugs and breaking changes. Track the [first tagged prerelease](https://github.com/CambridgeMonorail/TwangLab/issues/44).

**Open-source guitar practice and play-along video tools, featuring automatic chord analysis, interactive fretboard navigation and guided improvisation.**

Play along with music you already own and love. Load a favourite recording, loop a few bars and try out your own ideas as the chords change.

[Navigator](#practise-with-navigator) turns the chord chart into scrolling guitar exercises. Follow the roots, pick out the notes of each triad or use pentatonic notes to lead into the next chord. Try changing the last note on each pass and listen for what fits.

**Launch**

Choose a recording and optionally load a chord chart. Reopen saved songs from **Song library** in Setup.

![TwangLab on first launch with the Setup tab selected, recording and chord chart uploads, and an empty song library](docs/screenshots/launch.png)

**Playback**

![TwangLab playing After Hours at 0:16 with Dm highlighted, E7 up next and the Navigator tab above the timeline](docs/screenshots/playback.png)

Follow the current chord in gold while the recording plays. Turn on the practice fretboard to see where the next chord lands. Enable Navigator to scroll a practice phrase in time with the song. [See the chord editor](#automatic-chord-analysis).

## 🎯 Features

- **Play along** with local audio or video. Follow the current chord in gold and see the next change coming.
- **Explore the fretboard** with major and minor pentatonic scales, CAGED shapes and triad inversions.
- **Practise with Navigator** in one position or across the neck. In **Connect chords**, turn on the guide tone to hear the phrase before you try it.
- **Work on a tricky change** with [A/B loops](#practise-a-passage-with-ab-looping), beat snapping and slower playback.
- **Build a song library** by saving edits to [imported JSON charts](#import-a-chord-chart) or running [automatic chord analysis](#automatic-chord-analysis).
- **[Create a Navigator lesson](#create-a-navigator-lesson)** with written tab, gold triad targets, pentatonic connections and timed coaching.
- **[Record a play-along](#record-a-play-along)** with offline MP4 export for song studies or a 16:9 capture view.

## 🚀 Quick Start

### Prerequisites

| Task | What to use | Analysis service |
| --- | --- | --- |
| [Watch a lesson](https://cambridgemonorail.github.io/TwangLab/) | A browser, internet access and YouTube playback | No |
| [Play or loop a recording](#practise-a-passage-with-ab-looping) | The local app and a browser that can play your file | No |
| [Import a chart](#import-a-chord-chart) | The local app, your recording and matching JSON | No |
| [Practise with Navigator](#practise-with-navigator) | The local app, your recording and a chord chart or written study | No |
| [Export an MP4](docs/export-play-along.md#prepare-once) | A backing track, written study and local export tools | No |
| [Detect chords automatically](#automatic-chord-analysis) | The local app and a configured analysis service | Yes |

**Local app.** Follow the [installation steps](#installation) with Node.js 24 ([`.nvmrc`](.nvmrc)) and the [pinned pnpm version](package.json). Python 3.12 is used for the analysis service and Python tests.

**Local export.** Install the project dependencies, Playwright Chromium, FFmpeg with libx264 and ffprobe. The exporter runs without the app server.

**Tested analysis setup.** Selecting **Analyse chords** sends your recording to the configured service. Our [setup guide](docs/local-analysis.md) connects a Mac over SSH to a GX10 running CPU PyTorch on Linux ARM64.

**Planned work.** Track [service readiness checks](https://github.com/CambridgeMonorail/TwangLab/issues/46), [single-computer CPU setup](https://github.com/CambridgeMonorail/TwangLab/issues/62), [NVIDIA acceleration testing](https://github.com/CambridgeMonorail/TwangLab/issues/63) and the [hosted pilot](https://github.com/CambridgeMonorail/TwangLab/issues/82).

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/CambridgeMonorail/TwangLab.git
   cd TwangLab
   ```

2. **Install dependencies**

   If you use nvm, run `nvm install` in the checkout. Check `pnpm --version` against `packageManager` in `package.json`. If needed, install the pinned version with `npm install --global pnpm@12.29.0`.

   ```bash
   pnpm install --frozen-lockfile
   ```

3. **Start the development server**

   ```bash
   pnpm serve
   ```

4. **Play your first recording**

   Open the URL printed by Vite (normally [localhost:4200](http://localhost:4200)). In **Setup**, choose a local recording under **Song File**. If you have a [JSON chart](#import-a-chord-chart), select it under **Chord Data**. Choose **Open playback** and press play.

   Saved songs live in this browser’s storage for this app address. Switching ports or browsers opens a different library. Keep the original recording and export a copy of any chart you want to keep.

## Automatic chord analysis

Selecting **Analyse chords** sends the recording to the configured analysis service. The service accepts MP4, MP3, WAV, FLAC and OGG files up to 128 MiB. For an MP4, the workstation uses FFmpeg to extract the first audio track and the app plays the original video with the generated chart. Start the workstation service and SSH tunnel using the [local analysis guide](docs/local-analysis.md), then start the app with `pnpm serve`.

1. In **Setup**, select your recording under **Song File**.
2. Select **Analyse chords** and wait for the workstation. The app opens the **Editor** with the resulting chart.
3. Correct chord labels or timestamps, then use **Save Changes** to keep the edited chart. **Export JSON** creates a portable copy.

![Chord Editor showing the Dm change at 15 seconds, neighbouring chords and song settings for After Hours in A minor](docs/screenshots/editor.png)

Open an analysed song again from **Song library** in Setup. The library keeps the recording and charts in browser storage for this app address. To update the predictions, reopen the saved song, return to Setup, and select **Analyse again**. The Editor keeps your saved chart and shows the fresh predictions under **Latest analysis**.

Analysis can fill in Chordotomy’s estimated key and a BPM calculated from the beat timestamps. A saved key or BPM takes precedence when reanalysing.

The Vite development and preview servers forward `/api/chord-analysis` to `http://127.0.0.1:8765` by default. To use another endpoint, set `CHORD_ANALYSIS_TARGET` before starting Vite. A separately hosted build needs a same-origin proxy for that path.

## Practise a passage with A/B looping

1. Open a recording in **Playback**. You can loop audio or video without a chart. For beat snapping, load a song study with beat markers or [analyse the recording](#automatic-chord-analysis).
2. Seek to the start of the passage and select **Set A**. Seek to the end and select **Set B**.
3. Select **Snap to beats** to move A and B to the nearest usable pair of beats. A written study takes precedence over detected beats. For an unmetered study (`"beats": []`), set the loop points by ear.
4. Turn on **Loop**, then play. Playback returns to A when it reaches B.

Use **Speed** to practise at 50%, 75% or 90%, or return to 100%. The player uses the browser’s pitch correction, and the chord overlay follows the recording’s playback clock at every speed.

The library saves the markers, loop on/off setting, and playback speed with the song. Wait for **Saved** before reloading. If a save fails, your current settings still work and you can retry the write. Use **Loop** to turn repetition off while keeping the markers, or **Clear loop** to remove them.

## Practise with Navigator

For a full-song lesson, [watch Leave Four Open](https://cambridgemonorail.github.io/TwangLab/lessons/leave-four-open/index.html). If you have the matching 3:55 MP3, load it with the [Leave Four Open chart](docs/fixtures/leave-four-open.json) in the local app. The repository includes the chart only. Choose **Play song study** in Playback to follow the written part. [Lesson notes and loop points](docs/leave-four-open.md) cover pentatonic runs, triads and position changes.

1. Open a recording with a chord chart and switch to **Playback**.
2. Select **Show practice fretboard**, then enable **Show Navigator practice tab**.
3. Choose **Connect chords**, **Follow roots**, or **Follow triads** and play along with the scrolling guitar tab. Gold notes mark chord targets. **Connect chords** adds pentatonic pickups and alternates sparser passages with later pickups into the next chord.

Navigator follows the recording when you seek or change playback speed. Use A/B looping to repeat the same passage. [Navigator roadmap](docs/navigator-incremental-roadmap.md)

Use **Navigator position** to keep the exercise in one five-fret region: **Open** (0–4), **Low** (1–5), **Middle** (5–9), or **Upper** (12–16). **Follow fretboard** uses the current fretboard range or CAGED shape.

Choose **Whole neck** to move through overlapping five-fret positions about every 30 seconds, then descend back to open position. Watch for **Next position** before each shift. Recordings shorter than 90 seconds stay in open position.

**Connect chords** can aim for an upcoming chord’s third, including thirds outside the selected scale. When a pentatonic note is a semitone away and in reach, it can lead into that target. With **Whole neck**, Navigator can also echo a short phrase in the new position with the same rhythm and a different chord-tone ending.

In **Connect chords**, clear **Mute guide tone** to hear the generated notes as you play. The guide models a clean electric guitar with a picked attack and light vibrato on sustained notes. **Guide volume** controls it separately from the recording. The guide follows playback, including seeking and A/B loops.

In **Triads**, choose three adjacent strings and enable **Show pentatonic notes**. Try moving from a boxed chord tone through a scale note to the next chord. **Connect chords** uses that string group and can suggest targets beyond the displayed inversion. **CAGED** also lets you show pentatonic notes around the selected shape. Open **Help** for a two-string C to G example.

For a different rhythm, enable **Offbeat pickups**. The connecting notes aim for the spaces between beats. Without a nearby pair of beats, Navigator uses a four-beat subdivision of the chord. The chord targets stay on the changes.

### Play the A minor turnaround

Load a recording and a chart containing Am7 → E7 → Am or Am7. In **Playback**, select **Learn the A minor turnaround**. Try 75% speed, clear **Mute guide tone** and adjust **Guide volume**. The temporary loop leaves your saved A/B points intact. **Return to my practice settings** brings back your normal exercise.

Start with **Picked**. On Am7, play A (D string 7), C and D (G string 5 and 7), then E (B string 5). Count “one, two and, three”, then rest on four. D connects the A minor triad tones. Use the rest to move to fret 9. Pick E (G string 9), G♯ (B string 9) and B (high E 7) over E7. B and G♯ belong to the E major triad. Land on high E fret 5 as A minor returns. Let it ring.

- **Offbeat** delays the first attack and holds E longer. The horizontal lines show how long to hold each note.
- **Slide** shows 5/7. Pick fret 5 once and glide to 7 on the G string.
- **Bend** shows 7b9. Stay at fret 7 on the G string and bend D up a whole step to match E at fret 9.

When the last bar has room, hold A for a beat and a half, then walk down G–E–C–A on B 8–5, G 5 and D 7. G natural is back in the A minor pentatonic box. On a shorter ending, let A ring.

Each version repeats with the same tab and optional guide. Change **Variation** to cue a different version. Advanced call and response remains a separate option in **Connect chords**.

### Play by ear

Loop two chords. Start with **Follow roots** and listen for the change. Switch to **Follow triads** and try landing on the third. Then choose **Connect chords** and unmute the guide tone to hear how pentatonic notes can lead into the next chord. Once the change feels familiar, mute the guide and play your own phrase.

### Take turns over the same chords

In **Connect chords**, [set an A/B loop](#practise-a-passage-with-ab-looping) around a short phrase. Clear **Mute guide tone** to hear the call. **Call and response** starts **Off**, so you can keep playing with the full guide for as long as you like.

Choose **Answer with full tab** to hear Navigator on one pass and play the same phrase yourself on the next. The tab stays visible while the guide tone rests on **Your turn**. Try changing the rhythm or landing on a different chord tone.

For fewer hints, **Answer with targets** keeps the gold notes and **Answer by ear** hides the tab notes on your turn. The chord display and fretboard stay visible. Switch back to **Off** at any time to restore the usual guide on every pass.

When a chart has no saved key, the fretboard can suggest a scale from a clear chord progression. You can choose a different scale in Playback or use **Use suggested key** in the Editor and save it with the chart.

## Import a chord chart

In **Setup**, choose the recording first, then select a `.json` file under **Chord Data**. Each chord needs a non-blank `name` and a unique `time` in seconds from the start of the recording. Times must be finite and non-negative. TwangLab sorts the entries by time.

A chart can be a simple array with at least one chord.

```json
[
  {"name": "C", "time": 0.5},
  {"name": "Am", "time": 4.2},
  {"name": "F", "time": 8.0},
  {"name": "G", "time": 12.5}
]
```

To include song details, put the array under `chords` and add `metadata`.

```json
{
  "metadata": {
    "songName": "My Song",
    "bandName": "The Artist",
    "key": "C major",
    "bpm": 120,
    "genre": "Acoustic blues"
  },
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2},
    {"name": "F", "time": 8.0},
    {"name": "G", "time": 12.5}
  ]
}
```

All metadata fields are optional. The importer also accepts these fields alongside `chords` when there is no `metadata` object.

| Field | Accepted values |
| --- | --- |
| `songName`, `bandName` | Text up to 100 characters each |
| `genre` | Free text up to 50 characters |
| `key` | A note A–G, optionally followed by `#` or `b` and a suffix such as `m`, `major` or `minor`. Examples include `F#`, `Bbm` and `C major`. The importer ignores case when validating and keeps the trimmed spelling. |
| `bpm` | A number from 60 to 200 inclusive |

For a written guitar part, add an optional `study` object alongside `chords`. See the [two-bar example and field guide](docs/navigator-song-study.md). Existing chord charts need no migration.

Use the [TwangLab JSON Schema](docs/chord-data-schema.json) to check either format in a Draft 7 validator. The schema catches identical entries. The [importer](apps/chord-overlay-maker/src/app/utils/validation.ts) also rejects different chords that start at the same time. If Setup reports a collision, check the timestamps at the two positions shown.

### Review and save a chart

In **Chords**, select a chord’s seek button to jump to its first appearance. In **Editor**, use **Seek** on a timeline card to check a particular change. You can switch to Playback and return to Editor without losing the current song’s draft.

Importing a JSON file alone does not save it to the library. After editing a chord or song detail, select **Save Changes** and wait for confirmation. If saving fails, use **Retry Save** or **Export JSON**. The exported file contains the chart and song details. Keep the recording separately.

## Create a Navigator lesson

Start with a move the player can hear. In [Leave Four Open](docs/leave-four-open.md#first-lesson), the same E moves from B string fret 5 to G string fret 9, putting the major third of E7 within reach.

1. **Choose the backing.** Leave the lead part open for the player. Follow the [production guide](docs/play-along-production.md) to prepare the music and check the beat grid and chord changes against the finished take.
2. **Write the line.** Copy the [two-bar JSON example](docs/navigator-song-study.md#try-two-bars) or adapt the [full study](docs/fixtures/leave-four-open.json). Mark the triad landings with `target: true`, join them with pentatonic notes and give the player time to shift. Write a short cue for each move. Navigator derives the map and chord hints.
3. **Play it through.** Load the recording and chart in **Setup**. Choose **Playback → Play song study → Jump to**. Loop the hardest change at 75% and 100%. Listen with the guide on and off. Check that the prompt changes when the hand comes back down.
4. **Make a tablet copy.** [Export a play-along](#record-a-play-along) and open the MP4 full-screen in landscape. The video includes the mix and always shows the full fretboard layout. Keep the [generated files](docs/navigator-song-study.md#which-json-should-i-keep) outside the repository.

## Record a play-along

The [play-along production guide](docs/play-along-production.md) covers writing a lesson, preparing a backing mix, checking sync and handing off the performance for editing. [Leave Four Open](docs/leave-four-open.md) is the worked example.

For a written song study, choose **Playback → Play song study → Offline video export → Save render chart**. Follow the [offline export guide](docs/export-play-along.md) to make a 1080p30 MP4 and matching chart for TwangLabStudio. The local command uses the saved guide level.

```sh
pnpm export:play-along --audio "/path/to/backing.wav" --chart "/path/to/song-study.json" --preview
```

For live capture in **Playback**, set **Show song title** and choose **Present Navigator** from the lesson or any visible Navigator exercise. Check the guide and backing levels before starting. For chords alone choose **Open tutorial recording view**. Use your own screen recorder to capture just the 16:9 view with tab or system audio. Use original or cleared music for a shared clip. Press Space to play or pause, the left or right arrow to seek one second, and Esc to return to Playback.

In **Present Navigator**, read the current chord on the left and the next chord on the right. On the five-fret map, gold marks the current triad and blue shows pentatonic connections. The white ring follows the played note. A gold outline previews the next attack when it is a target in view. The scrolling tab marks the specific targets chosen for the line. Narrow live views keep the chord notes and tab and omit the map.

Try [Leave Four Open](docs/leave-four-open.md) at 0:57.870. Watch E move from the B string to the G string as its role changes from the fifth of Am7 to the root of E7. On a second pass, listen for G♯ and B outside A minor pentatonic.

## 📁 Project Structure

| Location | What you’ll find |
| --- | --- |
| [Web app](apps/chord-overlay-maker/src/app) | Setup, playback, the editor, fretboard and Navigator |
| [Browser tests](apps/chord-overlay-maker-e2e/src) | Playwright scenarios |
| [UI](libs/ui) and [utilities](libs/utils) | Shared components, chord fingerings and diagram rendering |
| [Analysis scripts](scripts) | Workstation service, pitch checks and offline scoring |
| [Benchmarks](docs/benchmarks/README.md) | Reference charts, scoring rules and results |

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

The application CI workflow runs these checks on PRs targeting `main`, even when Nx finds no affected projects. After installing the [export prerequisites](docs/export-play-along.md#prepare-once) and Python 3.12, run both from the repository root.

- `node scripts/required-export.mjs` renders a synthetic backing, revises the saved chart and probes the practice MP4. It checks that muting removes the 440 Hz guide while preserving the 80 Hz backing. It also tests recovery after failed exports.
- `python3 -B scripts/required_analysis.py` runs the analysis suite, including recognition edits and pitch evidence from synthetic PCM. It uses only the Python standard library.

Both commands fail on skips or missing required suites. The export runner also rejects TODOs. Update the required names in the corresponding runner when renaming a mandatory check.

### Separate local benchmarks

Fresh inference on original recordings requires local media and model weights. Keep recordings outside the checkout. These comparisons are separate from CI.

- [D minor excerpt and A minor blues](docs/benchmarks/README.md#compare-a-candidate)
- [Full recordings of Initial Reaction, Talking Out Loud and the D minor backing track](docs/benchmarks/README.md#full-recording-comparison-on-15-december-2026)
- [GuitarSet acoustic recordings](docs/benchmarks/guitarset.md)

Scoring the saved predictions with `pnpm benchmark:chords` or `pnpm benchmark:chords --guitarset` needs no recordings.

For an optional playback check, stop any existing preview on port 4300. Set
`CHORD_TEST_MEDIA` and `CHORD_TEST_CHART` to absolute paths for a recording
and its JSON chart, then run `pnpm test:e2e recording.spec.ts --project=chromium`.
Use a browser with the right codec for the recording. Keep recordings outside
the checkout. The test opens localhost and disables traces and video capture.

### Playback profiling and dependency checks

See the [Leave Four Open landscape playback profile](docs/leave-four-open.md#landscape-playback-profile) to measure Navigator redraw intervals and React rendering at two practice speeds. The [Navigator maintainability review](docs/navigator-maintainability-review.md#status) links each finding to its fix and verification.

Use the [pinned Playwright version](package.json) on the development Mac. With 1.66.0, the
WebKit build available on macOS 14 rejects `PushAPIEnabled` before a page
opens. Verify all three browsers when upgrading.

Run `pnpm audit --prod` for production dependencies and `pnpm audit` for
the whole workspace. When updating Nx, recheck the version-specific
overrides in `package.json`. Remove them once Nx resolves patched versions
on its own.

### Continuous integration

[GitHub Actions](.github/workflows/ci.yml) runs on pull requests targeting `main` and pushes to `main`. The lesson site has [separate checks on `gh-pages`](https://github.com/CambridgeMonorail/TwangLab/blob/gh-pages/.github/workflows/lesson-layout.yml).

The application workflow installs from the frozen lockfile and checks application and development dependencies for moderate or higher advisories. It then runs TypeScript and Python checks and asks Nx to lint, test, build and run browser tests for affected projects. `pnpm validate` runs local checks and a build. Run the registry audit and Playwright separately.

Review [workspace settings](pnpm-workspace.yaml) when upgrading dependencies. Keep the release age check enabled, review new install scripts individually and remove security overrides once upstream packages resolve patched versions on their own. After updating the lockfile, verify a frozen install, run `pnpm audit` and `pnpm validate`, and exercise affected tools such as Storybook or the video exporter.

### Playback and rendering

[React context](apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx) holds the active recording, chart and editor state. The [playback clock](apps/chord-overlay-maker/src/app/context/playbackClock.ts) lets components follow playback without updating the entire context on every frame.

The [chord overlay](apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx) draws on a canvas using the media element’s current time. Its [render loop](apps/chord-overlay-maker/src/app/utils/mediaFrames.ts) runs during playback and redraws on pause and seek, so you can inspect a change while paused.

## Roadmap

See the [open milestones](https://github.com/CambridgeMonorail/TwangLab/milestones) for current priorities, the [project roadmap](docs/roadmap.md) for planned features and the [project specification](PROJECT_SPEC.md) for the broader product vision.

## 🤝 Contributing

For the [public lesson site](https://cambridgemonorail.github.io/TwangLab/), branch from and target `gh-pages`. For the app and its documentation, use the following workflow.

1. Fork the repository and create a feature branch from `main`.
2. Make your changes and run `pnpm validate`. For playback or interface changes, also run the [browser tests](#available-scripts).
3. Keep recordings, media fixtures and generated audio or video outside the repository. For benchmark changes, include reproducible notes, timestamp annotations or derived chord JSON.
4. Commit your changes, including `pnpm-lock.yaml` if dependencies changed. Push to your fork and open a pull request against `main`.

## Acknowledgements

TwangLab owes a lot to the musicians, researchers and open-source maintainers who share their recordings, annotations, models and code. Thank you for making it possible to go from a recording to a chord chart you can play along with.

- **Chords and beats.** [Chordotomy](https://github.com/zeikar/chordotomy) brings together [lv-chordia](https://pypi.org/project/lv-chordia/) for chord recognition and [Beat This!](https://github.com/CPJKU/beat_this) for beat tracking. Both models run on [PyTorch](https://pytorch.org/).
- **Listening for individual notes.** [FFmpeg](https://ffmpeg.org/) decodes the audio. TwangLab’s [pitch checks](scripts/pitch_evidence.py) then look for sustained notes that help distinguish similar chords. For example, an E or an F can help tell C major from Csus4.
- **From notes to fingers.** [Tonal](https://github.com/tonaljs/tonal) identifies the notes in a chord, [chord-fingering](https://github.com/hyvyys/chord-fingering) finds ways to play it on guitar and [SVGuitar](https://github.com/omnibrain/svguitar) draws the diagrams.
- **Checking our work.** Thanks to the guitarists and researchers behind [GuitarSet](https://guitarset.weebly.com/). Their recordings and annotations let us [compare TwangLab’s predictions](docs/benchmarks/guitarset.md) with the chords and individual notes played on real guitars.

## 📝 License

Copyright © 2025–2026 CambridgeMonorail.

TwangLab is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). You’re welcome to build on TwangLab, sell copies and charge for services.

If you distribute a modified version, keep the covered work under the AGPL and make the corresponding source available to recipients. If people interact with your modified version over a network, prominently offer them its corresponding source free of charge. See [section 13](https://www.gnu.org/licenses/agpl-3.0.html#section13).

Copies previously distributed under the [MIT licence](docs/previous-mit-license.txt) retain those permissions. Third-party components retain their own licences.

## 🚀 Built With

- [React](https://react.dev/) - UI Library
- [TypeScript](https://www.typescriptlang.org/) - Type Safety
- [Nx](https://nx.dev/) - Monorepo Management
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Vite](https://vite.dev/) - Build Tool
- [Vitest](https://vitest.dev/) - Testing Framework
- [Playwright](https://playwright.dev/) - E2E Testing
- [pnpm](https://pnpm.io/) - Package Manager

---

Made with ❤️ for musicians who love to play along
