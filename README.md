# TwangLab

**Practise guitar with your own recordings.** Loop a tricky change, follow the chords and play along with scrolling guitar tab.

- **[Watch a free lesson](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html)** — Hear how one note sounds over two chords. No installation required.
- **[Run the app locally](#installation)** — Start with the [ten-second demo](docs/quick-start.md#try-the-demo) or loop your own recording. Add a chart to see the chords change.
- **[Make a lesson](docs/recording.md)** — Write a guitar part in a chart, practise it in the local app and export a video with timed tab and coaching cues.

[![Watch TwangLab in 40 seconds on YouTube. Loop a change, follow the tab and export a lesson.](docs/screenshots/walkthrough.png)](https://youtu.be/cd_BXeCAonA)

[Watch the captioned walkthrough](https://youtu.be/cd_BXeCAonA) · [Read the text alternative](docs/walkthrough.md#text-alternative) · [View the full playback screen](docs/screenshots/playback.png)

**Need a chart?** [Import one](docs/charts.md#import-a-chord-chart) or use the optional [analysis service](docs/local-analysis.md) to detect chords from your recording. You can practise with an existing chart and export lessons without a GX10 or a dedicated GPU.

[Documentation](docs/README.md) · [Hardware requirements](#prerequisites) · [Developer setup](#-quick-start) · [Roadmap](#roadmap) · [Contribute](docs/development.md#contributing) · [Licence](LICENSE)

> [!NOTE]
> TwangLab is an open-source prototype. These instructions run the development version from `main`. Expect bugs and breaking changes. [Track the first prerelease](https://github.com/CambridgeMonorail/TwangLab/issues/44).

## 🎯 Features

Try this on a chord change you find difficult.

1. <a name="practise-a-passage-with-ab-looping"></a>[Loop a few bars](docs/practice.md#practise-a-passage-with-ab-looping) at 75% speed. Follow the current chord in gold and look ahead to the next shape.
2. <a name="practise-with-navigator"></a>[Turn on Navigator](docs/navigator.md#practise-with-navigator) to follow a phrase across the fretboard. Try roots first, then triads. Explore CAGED shapes, inversions and pentatonic scales as you move up the neck.
3. <a name="play-by-ear"></a><a name="take-turns-over-the-same-chords"></a>[Listen to the guide](docs/navigator.md#play-by-ear), then [take turns](docs/navigator.md#take-turns-over-the-same-chords) playing the phrase. Change the last note each time. Which one sounds settled when the chord changes?

<a name="play-the-a-minor-turnaround"></a>For a worked exercise, try the [A minor turnaround](docs/navigator.md#play-the-a-minor-turnaround).

## 🚀 Quick Start

### Prerequisites

| Task | What to use | Analysis service |
| --- | --- | --- |
| [Watch a lesson](https://cambridgemonorail.github.io/TwangLab/) | A browser, internet access and YouTube playback | No |
| [Play or loop a recording](docs/practice.md#practise-a-passage-with-ab-looping) | The local app and a browser that can play your file | No |
| [Import a chart](docs/charts.md#import-a-chord-chart) | The local app, your recording and matching JSON | No |
| [Practise with Navigator](docs/navigator.md#practise-with-navigator) | The local app, your recording and a chord chart or written study | No |
| [Export an MP4](docs/export-play-along.md#prepare-once) | A backing track, written study and local export tools | No |
| [Detect chords automatically](docs/practice.md#automatic-chord-analysis) | The local app and a configured analysis service | Yes |

**Local app.** Follow the [installation steps](#installation) with Node.js 24 ([`.nvmrc`](.nvmrc)) and the [pinned pnpm version](package.json). Python 3.12 is used for the analysis service and Python tests.

**Local export.** Install the project dependencies, Playwright Chromium, FFmpeg with libx264 and ffprobe. The exporter runs without the app server.

**Tested analysis setup.** Selecting **Analyse chords** sends your recording to the configured service. Our [setup guide](docs/local-analysis.md) connects a Mac over SSH to a GX10 running CPU PyTorch on Linux ARM64.

**Planned work.** Track [service readiness checks](https://github.com/CambridgeMonorail/TwangLab/issues/46), [single-computer CPU setup](https://github.com/CambridgeMonorail/TwangLab/issues/62), [NVIDIA acceleration testing](https://github.com/CambridgeMonorail/TwangLab/issues/63) and the [hosted pilot](https://github.com/CambridgeMonorail/TwangLab/issues/82).

### Installation

Follow the [five-minute guide to your first loop](docs/quick-start.md) or [check the required Node.js and pnpm versions](docs/development.md#before-installing) before running these commands.

```bash
git clone https://github.com/CambridgeMonorail/TwangLab.git
cd TwangLab
pnpm install --frozen-lockfile
pnpm serve
```

[Troubleshoot installation, playback or missing songs](docs/troubleshooting.md).

Open the URL Vite prints (usually [localhost:4200](http://localhost:4200)). In **Setup**, select **Play demo** or choose **Song File**, optionally load a JSON chart under **Chord Data**, then select **Open playback** and press play.

Saved songs belong to this browser and app address. Changing browsers or ports opens a different library. Keep your recordings and export your charts.

## Work with charts and lessons

- <a name="automatic-chord-analysis"></a>[Detect chords automatically](docs/practice.md#automatic-chord-analysis) and correct the predictions in the editor.
- <a name="import-a-chord-chart"></a><a name="review-and-save-a-chart"></a>[Import a JSON chart](docs/charts.md#import-a-chord-chart) and [save your edits](docs/charts.md#review-and-save-a-chart) to the [song library](docs/practice.md#reopen-a-saved-song).
- <a name="create-a-navigator-lesson"></a>[Create a Navigator lesson](docs/recording.md#create-a-navigator-lesson) with written tab and timed prompts.
- <a name="record-a-play-along"></a>[Record a live play-along](docs/recording.md#record-a-play-along) in the 16:9 presentation view or [export a written study to MP4](docs/export-play-along.md).

## 🛠️ Development

- [See the architecture and follow a recording through TwangLab](docs/architecture.md)
- <a name="-project-structure"></a><a name="playback-and-rendering"></a>[Explore the project structure](docs/development.md#-project-structure) and [trace playback and rendering](docs/development.md#playback-and-rendering).
- <a name="available-scripts"></a><a name="continuous-integration"></a>[Find commands](docs/development.md#available-scripts) and [see what CI runs](docs/testing.md#continuous-integration).
- <a name="required-synthetic-checks"></a><a name="separate-local-benchmarks"></a>[Run synthetic checks](docs/testing.md#required-synthetic-checks) or [compare local benchmarks](docs/development.md#separate-local-benchmarks).
- <a name="playback-profiling-and-dependency-checks"></a>[Profile playback and check dependencies](docs/testing.md#playback-profiling-and-dependency-checks).

## Roadmap

See [Up next on the project board](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) for delivery order and [open milestones](https://github.com/CambridgeMonorail/TwangLab/milestones) for related work. Read the [roadmap](docs/roadmap.md) for product direction, the [specification](PROJECT_SPEC.md) for scope and the [release notes](docs/release-notes.md) for changes.

## 🤝 Contributing

[Read the contribution steps](docs/development.md#contributing) before opening a PR. Target `main` for the app and documentation, or `gh-pages` for the lesson site. Keep audio and video out of Git.

## Acknowledgements

<a name="-built-with"></a>Thank you to the musicians, researchers and maintainers behind [the models, data and guitar tools](docs/credits.md) and [the development stack](docs/development.md#-built-with).

## 📝 License

Copyright © 2025–2026 CambridgeMonorail.

TwangLab is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). You’re welcome to build on TwangLab, sell copies and charge for services.

If you distribute a modified version, keep the covered work under the AGPL and make the corresponding source available to recipients. If people interact with your modified version over a network, prominently offer them its corresponding source free of charge. See [section 13](https://www.gnu.org/licenses/agpl-3.0.html#section13).

Copies previously distributed under the [MIT licence](docs/previous-mit-license.txt) retain those permissions. Third-party components retain their own licences.
