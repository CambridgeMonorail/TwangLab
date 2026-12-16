> [!WARNING]
> **TwangLab is an early prototype under active development.** Expect bugs, breaking changes and rough edges during setup.
>
> You can play recordings and import JSON chord charts locally. Automatic chord analysis is currently tested on a Mac connected to a GX10 workstation over SSH. Other setups may need extra work. [Current setup](docs/local-analysis.md) · [Roadmap](docs/roadmap.md)

# TwangLab

**Open-source guitar practice and play-along video tools, featuring automatic chord analysis, interactive fretboard navigation and guided improvisation.**

Play along with music you already own and love. Load a favourite recording, loop a few bars and try out your own ideas as the chords change.

[Navigator](#practise-with-navigator) turns the chord chart into scrolling guitar exercises. Follow the roots, pick out the notes of each triad or use pentatonic notes to lead into the next chord. Try changing the last note on each pass and listen for what fits.

**Launch**

Choose a recording and optionally load a chord chart. Saved songs appear in the library below.

![TwangLab on first launch with the Setup tab selected, recording and chord chart uploads, and an empty song library](docs/screenshots/launch.png)

**Playback**

![TwangLab playing After Hours at 0:16 with Dm highlighted, E7 up next and the Navigator tab above the timeline](docs/screenshots/playback.png)

Follow the current chord in gold while the recording plays. The fretboard shows where the next chord lands, and Navigator scrolls a practice phrase in time with the song. [See the chord editor](#automatic-chord-analysis).

![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue)
![React](https://img.shields.io/badge/React-19.0.0-blue)
![Nx](https://img.shields.io/badge/Nx-22.7.12-purple)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.3-teal)
![pnpm](https://img.shields.io/badge/pnpm-9.0.0-orange)

## 🎯 Features

- **Play along** with local audio or video. Follow the current chord in gold and see the next change coming.
- **Explore the fretboard** with major and minor pentatonic scales, CAGED shapes and triad inversions.
- **Practise with Navigator** in one position or across the neck. In **Connect chords**, turn on the guide tone to hear the phrase before you try it.
- **Work on a tricky change** with [A/B loops](#practise-a-passage-with-ab-looping), beat snapping and slower playback.
- **Build a song library** with imported JSON charts or [automatic chord analysis](#automatic-chord-analysis). Edit chord names and timings, save corrections and export your chart.

## 🚀 Quick Start

### Prerequisites

- Node.js 24 LTS (use `nvm use` to select the version in `.nvmrc`)
- pnpm 9.0.0
- Python 3.12 for the analysis tests in CI

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/CambridgeMonorail/TwangLab.git
   cd TwangLab
   ```

2. **Install dependencies**

   Use pnpm for this workspace. Commit dependency updates to `pnpm-lock.yaml`, the lockfile used by CI.

   ```bash
   pnpm install --frozen-lockfile
   ```

3. **Start the development server**

   ```bash
   pnpm serve
   ```

4. **Open your browser**
   Navigate to `http://localhost:4200`

## Automatic chord analysis

TwangLab can analyse local MP4, MP3, WAV, FLAC and OGG files on the GX10. For an MP4, the workstation uses FFmpeg to extract the first audio track and the app plays the original video with the generated chart. Start the workstation service and SSH tunnel using the [local analysis guide](docs/local-analysis.md), then start the app with `pnpm serve`.

1. In **Setup**, select your recording under **Song File**.
2. Select **Analyse chords** and wait for the workstation. The app opens the **Editor** with the resulting chart.
3. Correct chord labels or timestamps, then use **Save Changes** to keep the edited chart. **Export JSON** creates a portable copy.

![Chord Editor showing the Dm change at 15 seconds, neighbouring chords and song settings for After Hours in A minor](docs/screenshots/editor.png)

Open an analysed song again from **Song library** in Setup. The library keeps the recording and charts in browser storage for this app address. To update the predictions, reopen the saved song, return to Setup, and select **Analyse again**. The Editor keeps your saved chart and shows the fresh predictions under **Latest analysis**.

Analysis can fill in Chordotomy’s estimated key and a BPM calculated from the beat timestamps. A saved key or BPM takes precedence when reanalysing.

The workstation connection is configurable through `CHORD_ANALYSIS_TARGET` on the local web server. You can also play a recording or import chord JSON directly from Setup.

The current development priority is making generated charts easier to correct and verify against local recordings. You can export charts as JSON today. YouTube playback and timing offsets are planned for when we start sharing charts with people who use the public video. [Development roadmap](docs/roadmap.md)

## Practise a passage with A/B looping

1. Open a song and switch to **Playback**. For a local MP3, select it under **Song File**, then choose **Analyse chords** to generate a chart and beat markers. The audio player shows the chord overlay and uses the same seek, speed, and loop controls as video.
2. Seek to the start of the passage and select **Set A**. Seek to the end and select **Set B**.
3. Select **Snap to beats** to move A and B to the nearest usable pair of detected beats. If the song has no beat markers, reopen it from the library and use **Analyse again** in Setup.
4. Turn on **Loop**, then play. Playback returns to A when it reaches B.

Use **Speed** to practise at 50%, 75% or 90%, or return to 100%. The player uses the browser’s pitch correction, and the chord overlay follows the recording’s playback clock at every speed.

The library saves the markers, loop on/off setting, and playback speed with the song. Wait for **Saved** before reloading. If a save fails, your current settings still work and you can retry the write. Use **Loop** to turn repetition off while keeping the markers, or **Clear loop** to remove them.

## Practise with Navigator

1. Open a recording with a chord chart and switch to **Playback**.
2. Select **Show practice fretboard**, then enable **Show Navigator practice tab**.
3. Choose **Connect chords**, **Follow roots**, or **Follow triads** and play along with the scrolling guitar tab. Gold notes mark chord targets. **Connect chords** adds pentatonic pickups and alternates sparser passages with later pickups into the next chord.

Navigator follows the recording when you seek or change playback speed. Use A/B looping to repeat the same passage. [Navigator roadmap](docs/navigator-incremental-roadmap.md)

Use **Navigator position** to keep the exercise in one five-fret region: **Open** (0–4), **Low** (1–5), **Middle** (5–9), or **Upper** (12–16). **Follow fretboard** uses the current fretboard range or CAGED shape.

Choose **Whole neck** for an exercise that moves through overlapping five-fret positions about every 30 seconds, then descends back to open position. Watch for **Next position** before each shift.

**Connect chords** can aim for an upcoming chord’s third, including thirds outside the selected scale. When a pentatonic note is a semitone away and in reach, it can lead into that target. With **Whole neck**, Navigator can also echo a short phrase in the new position with the same rhythm and a different chord-tone ending.

In **Connect chords**, clear **Mute guide tone** to hear the generated notes as you play. **Guide volume** controls the tone separately from the recording. The guide follows playback, including seeking and A/B loops.

In **Triads**, choose three adjacent strings and enable **Show pentatonic notes**. Try moving from a boxed chord tone through a scale note to the next chord. **Connect chords** uses that string group and can suggest targets beyond the displayed inversion. **CAGED** also lets you show pentatonic notes around the selected shape. Open **Help** for a two-string C to G example.

For a different rhythm, enable **Offbeat pickups**. The connecting notes aim for the spaces between beats. Without a nearby pair of beats, Navigator uses a four-beat subdivision of the chord. The chord targets stay on the changes.

### Take turns over the same chords

In **Connect chords**, [set an A/B loop](#practise-a-passage-with-ab-looping) around a short phrase. Clear **Mute guide tone** to hear the call. **Call and response** starts **Off**, so you can keep playing with the full guide for as long as you like.

Choose **Answer with full tab** to hear Navigator on one pass and play the same phrase yourself on the next. The tab stays visible while the guide tone rests on **Your turn**. Try changing the rhythm or landing on a different chord tone.

For fewer hints, **Answer with targets** keeps the gold notes and **Answer by ear** hides the tab notes on your turn. The chord display and fretboard stay visible. Switch back to **Off** at any time to restore the usual guide on every pass.

When a chart has no saved key, the fretboard can suggest a scale from a clear chord progression. You can choose a different scale in Playback or use **Use suggested key** in the Editor and save it with the chart.

## 📁 Project Structure

```text
TwangLab/
├── apps/
│   ├── chord-overlay-maker/          # Main React application
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── components/       # React components
│   │   │   │   │   ├── ChordOverlay.tsx
│   │   │   │   │   ├── SetupView.tsx
│   │   │   │   │   ├── PracticeFretboard.tsx
│   │   │   │   │   ├── PracticeNavigator.tsx
│   │   │   │   │   ├── MainLayout.tsx
│   │   │   │   │   ├── PlaybackControls.tsx
│   │   │   │   │   ├── VideoContainer.tsx
│   │   │   │   │   └── VideoPlayer.tsx
│   │   │   │   ├── context/          # React Context
│   │   │   │   │   └── ChordMakerContext.tsx
│   │   │   │   ├── state/            # State management
│   │   │   │   │   └── initialState.ts
│   │   │   │   ├── types/            # TypeScript definitions
│   │   │   │   │   ├── data.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   └── state.ts
│   │   │   │   └── utils/            # Utility functions
│   │   │   │       └── time.ts
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   └── vite.config.ts
│   └── chord-overlay-maker-e2e/      # End-to-end tests
├── docs/
│   └── Requirements.md               # Project requirements
├── tasks/                           # Task management
│   ├── TASK-001.md to TASK-007.md   # Individual task files
│   └── tasks.json                   # Task metadata
├── package.json
├── pnpm-workspace.yaml
├── nx.json
└── README.md
```

## 🎵 How to Use

### 1. Upload Files

- In **Setup**, choose an MP4, MP3, WAV, FLAC or OGG recording under **Song File**.
- Under **Chord Data**, select a JSON chart with chord times and optional song metadata, or choose **Analyse chords** if your workstation is connected.

  #### JSON Format
  
  The application accepts JSON files with chord timing data. You can use either a simple format or include song metadata:

  **Simple Format:**

  ```json
  [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2},
    {"name": "F", "time": 8.0},
    {"name": "G", "time": 12.5}
  ]
  ```

  **Enhanced Format with Metadata:**

  ```json
  {
    "metadata": {
      "songName": "My Song",
      "bandName": "The Artist",
      "key": "C major",
      "bpm": 120
    },
    "chords": [
      {"name": "C", "time": 0.5},
      {"name": "Am", "time": 4.2},
      {"name": "F", "time": 8.0},
      {"name": "G", "time": 12.5}
    ]
  }
  ```

  **Metadata Fields (all optional):**
  - `songName`: Name of the song (max 100 characters)
  - `bandName`: Artist or band name (max 100 characters)
  - `key`: Musical key - must be one of the supported values (see below)
  - `bpm`: Beats per minute (60-200)
  - `genre`: Music genre - must be one of the supported values (see below)

  #### Supported Keys

  The application supports the following musical keys (case-sensitive):

  **Major Keys:**
  - `C`, `C#`, `Db`, `D`, `D#`, `Eb`, `E`, `F`, `F#`, `Gb`, `G`, `G#`, `Ab`, `A`, `A#`, `Bb`, `B`

  **Minor Keys:**
  - `Am`, `A#m`, `Bbm`, `Bm`, `Cm`, `C#m`, `Dm`, `D#m`, `Ebm`, `Em`, `Fm`, `F#m`, `Gm`, `G#m`

  You can also use display names like `"C major"` or `"A minor"` in your JSON - the application will automatically convert them to the short form.

  #### Supported Genres

  The application supports the following music genres (case-sensitive):
  
  `Rock`, `Pop`, `Blues`, `Jazz`, `Country`, `Folk`, `Classical`, `Alternative`, `Indie`, `Funk`, `Soul`, `R&B`, `Electronic`, `Hip-Hop`, `Reggae`, `Metal`, `Punk`, `Gospel`, `Bluegrass`, `Other`

  #### Validation

  When you upload a JSON file with metadata:
  - **Invalid keys or genres** will show red validation errors in the UI
  - **Display names** (like "C major") will be automatically converted to short form (like "C")
  - **Invalid BPM values** outside the 60-200 range will show validation errors
  - **Text fields** exceeding 100 characters will be truncated

  #### JSON Schema

  For developers and advanced users, a complete JSON Schema is available at [`docs/chord-data-schema.json`](docs/chord-data-schema.json). This schema can be used with JSON validators or IDEs that support JSON Schema for automatic validation and autocomplete when creating chord data files.

In **Chords**, use **Seek to** on a chord card to open Playback at its first occurrence. In **Editor**, use each timeline card’s **Seek** button to listen at that timestamp. You can switch to Playback and return to Editor with your draft intact for the current song. Use **Save Changes** to apply a valid correction immediately. The Editor confirms when the correction is saved to Song library. If the save fails, the correction stays available for this session and you can retry or keep a copy with **Export JSON**.

### 2. Playback Controls

Use **Playback** to play, pause, seek and adjust the volume. To work on a short passage, [set a loop and slow it down](#practise-a-passage-with-ab-looping).

### 3. Play by ear with Navigator

Try a loop with two chords. Start with **Follow roots** and listen for the change. Switch to **Follow triads** and try landing on the third instead. Then choose **Connect chords** and clear **Mute guide tone** to hear how pentatonic notes can lead into the next chord. Once the change feels familiar, mute the guide tone and play your own phrase.

## 🛠️ Development

### Available Scripts

```bash
# Development server
pnpm serve

# Build for production
pnpm build

# Run tests
pnpm test

# Lint code
pnpm lint

# Type check
pnpm typecheck

# Check the app, shared utilities and analysis service, then build
pnpm validate

# Score saved chord predictions offline (see docs/benchmarks/README.md)
pnpm benchmark:chords
pnpm benchmark:chords --guitarset

# Run browser tests separately
pnpm exec playwright install
pnpm test:e2e

# Generate dependency graph
pnpm graph
```

Playwright is pinned to 1.61.1 for the development Mac. With 1.66.0, the
WebKit build available on macOS 14 rejects `PushAPIEnabled` before a page
opens. Verify all three browsers when upgrading.

Run `pnpm audit --prod` for production dependencies and `pnpm audit` for
the whole workspace. When updating Nx, recheck the version-specific
overrides in `package.json`. Remove them once Nx resolves patched versions
on its own.

For an optional playback check, stop any existing preview on port 4300. Set
`CHORD_TEST_MEDIA` and `CHORD_TEST_CHART` to absolute paths for a recording
and its JSON chart, then run `pnpm test:e2e recording.spec.ts --project=chromium`.
Use a browser with the right codec for the recording. Keep recordings outside
the checkout. The test opens localhost and disables traces and video capture.

### Code Quality

The project maintains high code quality with:

- **ESLint**: Code linting with strict rules
- **TypeScript**: Strict type checking
- **Prettier**: Code formatting
- **Testing**: Unit tests with Vitest and @testing-library/react
- **E2E Testing**: End-to-end tests with Playwright

### Architecture

- **Nx Monorepo**: Scalable monorepo structure
- **React 19**: Modern React with functional components and hooks
- **TypeScript**: Strict typing for better development experience
- **Context API**: Global state management
- **Tailwind CSS**: Utility-first CSS framework
- **HTML5 Canvas**: High-performance chord overlay rendering
- **HTML5 media** for local audio and video playback

## 🏗️ Technical Implementation

### State Management

Global application state managed through React Context:

- Recording URL and metadata
- Chord data array
- Playback state (playing, current time, duration)
- Volume control
- Video dimensions for overlay positioning

### Canvas Rendering

Chord overlays are rendered using HTML5 Canvas with:

- Optimized rendering loop using `requestAnimationFrame`
- Dynamic text sizing based on video dimensions
- Smooth animations with fade effects
- Chord timing based on the playback clock

### Performance Optimizations

- Canvas rendering only when video is playing
- Memory leak prevention with proper cleanup
- Efficient state updates with minimal re-renders
- Optimized file parsing and data structures

## 📋 Task Management

The project uses Huckleberry Task Manager for development tracking:

- 7 completed tasks covering all major features
- Comprehensive task breakdown from setup to final implementation
- Documentation of requirements and acceptance criteria

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -m 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Open a pull request

## Acknowledgements

TwangLab owes a lot to the musicians, researchers and open-source maintainers who share their recordings, annotations, models and code. Thank you for making it possible to go from a recording to a chord chart you can play along with.

- **Chords and beats.** [Chordotomy](https://github.com/zeikar/chordotomy) brings together [lv-chordia](https://pypi.org/project/lv-chordia/) for chord recognition and [Beat This!](https://github.com/CPJKU/beat_this) for beat tracking. Both models run on [PyTorch](https://pytorch.org/).
- **Listening for individual notes.** [FFmpeg](https://ffmpeg.org/) decodes the audio. TwangLab’s [pitch checks](scripts/pitch_evidence.py) then look for sustained notes that help distinguish similar chords. For example, an E or an F can help tell C major from Csus4.
- **From notes to fingers.** [Tonal](https://github.com/tonaljs/tonal) identifies the notes in a chord, [chord-fingering](https://github.com/hyvyys/chord-fingering) finds ways to play it on guitar and [SVGuitar](https://github.com/omnibrain/svguitar) draws the diagrams.
- **Checking our work.** Thanks to the guitarists and researchers behind [GuitarSet](https://guitarset.weebly.com/). Their recordings and annotations let us [compare TwangLab’s predictions](docs/benchmarks/guitarset.md) with the chords and individual notes played on real guitars.

## 📝 License

Copyright © 2025 CambridgeMonorail.

TwangLab is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). You’re welcome to build on TwangLab, sell copies and charge for services.

If you distribute a modified version, keep the covered work under the AGPL and make the corresponding source available to recipients. If people interact with your modified version over a network, prominently offer them its corresponding source free of charge. See [section 13](https://www.gnu.org/licenses/agpl-3.0.html#section13).

Copies previously distributed under the [MIT licence](docs/previous-mit-license.txt) retain those permissions. Third-party components retain their own licences.

## 🚀 Built With

- [React](https://reactjs.org/) - UI Library
- [TypeScript](https://www.typescriptlang.org/) - Type Safety
- [Nx](https://nx.dev/) - Monorepo Management
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Vite](https://vitejs.dev/) - Build Tool
- [Vitest](https://vitest.dev/) - Testing Framework
- [Playwright](https://playwright.dev/) - E2E Testing
- [pnpm](https://pnpm.io/) - Package Manager

---

Made with ❤️ for musicians who love to play along
