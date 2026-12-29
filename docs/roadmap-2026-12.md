> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Product direction](roadmap.md)

# December 2026 research and delivery history

[Product direction](roadmap.md) · [Current priorities](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) · [Release notes](release-notes.md)

This snapshot records the project as described on 18 December 2026. Proposals preserve the questions asked at the time, including work subsequently completed or superseded. Versions, milestone numbers and relative dates belong to that snapshot.

## Musical Navigator play-alongs

- [Create written lessons](navigator-song-study.md) with shared triad hints, pentatonic fretboard and timed prompts in live presentation and offline video. [Tablet take and remaining playtest](leave-four-open.md#tablet-play-along)

- [Export full song studies offline](export-play-along.md) for TwangLabStudio with the saved guitar level, a matching chart and a short preview option.
- Establish a lesson-specific opening and reusable outro in Studio. Carry the [production lessons](play-along-production.md) into the next song.
- **Original proposal.** Pilot a companion chord play-along for *Leave Four Open*. Reuse the recording and checked chord timings. Show the current and upcoming shapes and teach a steady rhythm through the changes. Check the voicings on guitar before recording.

- Load a song-specific part with an original recording. [Leave Four Open](leave-four-open.md) pairs a timed chord chart with 18 selectable cues and an optional guide.
- **Original proposal.** Produce a series of original backing tracks cleared for publication. Start each lesson with a familiar pentatonic phrase and a triad destination. Prepare a separate MIDI file, a song structure sheet with optional lyrics about the lesson and a Suno style prompt. Keep space for the player in the arrangement. Check the finished mix, rights and timing before recording the full play-along.

- **Play the phrase.** Drill pentatonic runs and chord triads through short melodic guitar phrases. Keep tab and the optional guide on every pass. Let players repeat a picked lick, vary its rhythm, slide into a note or try a bend with conventional tab. Reserve call and response for advanced practice. Verify a clean 16:9 TwangLab play-along for external recording. [Implementation brief](fresh-session-navigator-play-along-prompt.md)
- **Original proposal.** Build the next lessons from the same practice format. Try holding C across Am → F, then moving C down to B over C → G. Evaluate by ear and on the captured video before adding more settings.

## Deployment priorities

- **Short to medium term.** Build for our own use. Run analysis on the GX10, use the browser app on the local network, and prioritise reliable analysis, playback and editing.
- **Long term.** Make the tool practical for other people to run. Keep the analysis host configurable, document how to run the stack and its hardware requirements, and retain portable chord JSON. Revisit packaging and distribution when the local workflow is stable.

## Song library save feedback

- Speed and loop controls show when a write is pending, saved or failed. In the integrated browser at `localhost:4200`, an immediate reload after selecting 90% restored the last saved 75%. Rapid speed changes and clearing, setting, snapping and toggling the loop showed pending and saved feedback. After Saved and reopen, the benchmark restored 75% and the enabled 0:28.793–0:35.991 loop.
- The original A-minor blues MP4 played at 75%. The canvas highlighted E7 at 0:31.208 and Am7 at 0:33.599, and the sampled playback clock wrapped from about 0:36.035 to 0:28.793. Saved E7 again in the Editor and reopened the song. GX10 reanalysis kept the correction and practice settings. Latest analysis showed Em7 at 0:31.208 and Am7 at 0:33.599.
- An isolated Playwright test held the first speed write and confirmed a later value won. It then aborted speed and chart transactions, verified the saved entry still reopened, verified the session-only correction on the Playback canvas, downloaded the corrected JSON, and retried the chart save. Reloading restored the retried chart. The regression uses silent generated PCM and verifies the media seek and canvas. Continuous playback was verified separately with the benchmark MP4. Listening under simulated storage failure and exhausting a real browser quota remain unverified.


## Verified A-minor blues turnaround correction

- The generated chart predicted **Em7** at **0:31.208**. Changed it to **E7** at the same time using the [first-chorus reference chart](fixtures/a-minor-blues-first-chorus.json). The next event stayed **Am7** at **0:33.599**.
- At 75% speed with a beat-aligned loop from **0:28.793** to **0:35.991**, the overlay highlighted **E7** at about 0:31.449 and **Am7** at about 0:33.942. The playback clock wrapped from 0:35.890 to 0:28.793.
- After reload and reopen from Song library, Editor still showed **E7** at **0:31.208** and Playback restored both markers, the enabled loop and 75% speed. **Analyse again** preserved the edit and practice settings. **Latest analysis** displayed the fresh **Em7** prediction at **0:31.208** and **Am7** at **0:33.599**.

<a id="next-task--restore-the-documented-gx10-analysis-path"></a>

## Restored GX10 analysis path

- Reproduced the empty HTTP reply through the original tunnel. GX10 port 8765 belonged to an orphaned Python analysis service whose stderr pipe had no visible reader. Python logs each response before it sends headers, which explains the empty reply. The supported SSH tunnel now maps Mac port 8765 to the existing GX10 listener on port 8767. [Setup and diagnosis](local-analysis.md#gx10-recovery-and-verification)
- Analysed the local A-minor blues MP4 from `http://localhost:4200` with the default Vite proxy. The integrated browser showed upload and analysis progress, opened the generated chart in Editor, and snapped practice markers to returned beats. After reloading, Song library restored the original MP4 and the same chart.

## Narrow playback chord labels

- Reopened the analysed blues MP4 from Song library in the integrated browser at `localhost:4200`. The old overlay collided around 0:34–0:35 at 390 CSS px and at 844 × 390 in landscape. The shared Playback and Editor overlay now reserves room for the whole active symbol, uses a shorter, steady time window for dense charts, and keeps the immediate next chord visible with a labelled cue when its timeline position cannot fit. It keeps the playhead visible above and below an active label it crosses.
- With the saved **0:28.793–0:35.991** loop at **75%**, the landscape Playback overlay followed the turnaround and the clock wrapped to **0:28.793**. Exact paused seeks in Editor displayed **E7 at 0:31.208** and **Am7 at 0:33.599**. Checked keyboard play/pause and paused seeking, diagrams on and off, resizing with the recording loaded, and desktop context. The saved chart and practice settings were left intact.
- Retested **GELLER – Initial Reaction** at 100% in 844 × 390 landscape. The immediate next chord stayed visible in the opening G → G/D → G and the Bm → G/B → C passage around 3:00.
- Added coverage for 100 ms chord changes and `Cmaj7#11/G` in touch-enabled landscape emulation. Physical phone and screen-reader checks remain open. [Verification details](ui-review.md#landscape-playback-verification)

## Active chord fingering diagrams

- Playback and Editor preview draw the active fingering and refresh the paused overlay when it decodes. The decoded-image cache holds 12 recent results and works through one request at a time. The current and immediate next labels stay visible. Unsupported symbols remain readable with an empty diagram area.
- In 844 × 390 landscape, the original GELLER recording showed the opening and 3:00 chord changes at 100%, including distinct G/D and G/B shapes. The original A-minor blues recording reopened from Song library at 75%, showed E7 and Am7 at the saved cues, and wrapped to 0:28.793. [Measurements and remaining coverage](ui-review.md#active-chord-fingering-verification)

## Later work

- **Original proposal.** Evaluate optional stem separation during track preparation for practice backing mixes. Try reducing or removing guitar on representative tracks, compare bleed and audible artifacts, and verify the alternate mix stays aligned with the original chart and lyrics. Keep the original available and generated stems outside source control. [Project specification](../PROJECT_SPEC.md#35-potential-extensions)
**Original sequencing proposal**

1. **Fix remaining practice issues found in regular use.** Run physical touch and screen-reader checks and move any task-blocking finding ahead of visual polish. [Remaining review findings](ui-review.md#remaining-findings-and-coverage)
2. **Close verification gaps for routine development.** Recheck the known TypeScript errors and CI baseline, then review dependencies and runtime upgrades in a separate change. Use the annotated benchmark recordings to validate model accuracy before broadening the corpus and analysis features.
3. **Defer feature expansion.** Revisit YouTube playback when distributing shared charts becomes a priority. Keep lyrics, improvisation and broader analysis features behind the verified local workflow.

## Completed interface review

- Installed project-scoped Impeccable and reviewed Setup, Playback, Chords, Editor, Help and shared surfaces. Improved keyboard and narrow-screen use, preserved Editor drafts between tabs, and verified the local practice workflow. [Design review and verification](ui-review.md)

## Where we are

The legacy browser detector has been removed. The GX10 has run both neural candidates on the same 45-second excerpt, and chordotomy is the first candidate for integration. The [local analysis workflow](local-analysis.md) now sends audio from Setup to the GX10 and opens the returned chart in the editor. The CLI also exports standalone chart JSON. Engine selection remains provisional until the models are tested on more annotated recordings.

- Saved and reviewed the project specification.
- Checked out `main` at `f4a74d0` with `origin/main` tracking. Verified fetch and authenticated push access with a dry run.
- Reviewed the application and the unmerged detector branch at `1c83e31`.
- **Original proposal.** Verify the current playback and manual chord workflow in a running build. The application’s 34 Vitest tests and production build passed after removal. Chromium playback and seeking passed with the first benchmark excerpt and its imported chord chart. The TypeScript project build reports errors in the existing chord-fingering lookup and chart UI, which block clean declaration output.

The main application is a React and TypeScript app in an Nx/pnpm workspace, built with Vite. The checked-in workflow uses local video and timestamped chord JSON. It has an HTML video player, a playback-driven Canvas overlay, chord editing and JSON import/export. No YouTube player integration was found in the application source.

Before removal, the browser detector ran from video setup when a video had no companion chord JSON. The pipeline included Web Audio decoding, worker-based analysis and KissFFT/WASM experiments. The owner reports that automatic analysis is unusable, and the [checked-in test report](../test%20results/chord-detection-test-1751908753590.md) records low accuracy.

The unmerged `origin/codex/external-chord-detector` branch already changes the app toward manual import and adds a standalone Python CLI, a shared TypeScript chord contract, and a synthetic smoke fixture. Its documented pipeline uses optional stem separation, Basic Pitch, chroma and chord inference. It still contains browser DSP code. Review its changes individually for reuse. The fixture can establish interoperability, while real recordings are needed to establish accuracy.

## Legacy browser analysis removal

- **Original proposal.** Establish the baseline with the package manager and Node versions used by CI. Run build, lint, typecheck and tests. Smoke-test local video, both legacy JSON shapes, chord edits, export/reimport, seeking and overlay timing.
- **Original proposal.** Review the unmerged branch for the setup changes, contract tests and reusable fixture tooling. Identify imports shared by playback and detection, including media-file validation, before deleting analysis modules.
- Remove automatic analysis from video setup. Enable playback with a media file alone and keep manual chord JSON import available. Added regression coverage for video-only navigation and both legacy JSON formats.
- Removed the remaining detector test tab, workers, scripts, WASM assets, DSP workspace library and detection-only dependencies. Regenerated the lockfile with pnpm 9.0.0.
- Verified browser playback, seeking and Canvas rendering with the first benchmark excerpt and its imported chart.
- **Original proposal.** Verify video-only playback, timing against a verified chart, edit/export/reimport and invalid-data handling in the browser. Manual imports intentionally stay in Setup until the user opens playback or the editor.

## Toolchain and dependency review

- **Node 24 LTS.** Updated `.nvmrc` and the README from Node 20, which reached end of life. CI now reads the version from `.nvmrc`. Nx 21 supports Node 24 and the local application tests and production build passed on 24.21.0. [Node release schedule](https://nodejs.org/en/about/previous-releases) · [Nx compatibility matrix](https://nx.dev/docs/technologies/node/introduction)
- **Original proposal.** Verify the full CI workflow on the Node 24 runner and resolve the existing TypeScript errors in the chord-fingering lookup and chart UI.
- **Original proposal.** **Patch Vite after establishing the CI baseline.** The lockfile resolves Vite 6.3.5. Move to the latest compatible 6.4 patch for security backports and rerun the production build, Vitest and Playwright. [Vite support policy](https://vite.dev/releases)
- **Original proposal.** **Migrate pnpm separately.** Evaluate a supported release on Node 24. Keep the exact pin in `package.json` as the version source for local development and CI. Review the lockfile diff and build-script settings, and verify a clean frozen install on Mac and CI before merging. [pnpm migration guide](https://pnpm.io/migration)
- **Original proposal.** **Align Nx and upgrade compatible frontend tooling.** The repo mixes Nx 21.2.1 and 21.2.2 packages. Align them through Nx migrations, then select compatible Vite, Vitest and Playwright versions. Validate the production build and browser tests. [Nx release and migration policy](https://nx.dev/docs/reference/releases)
- **Original proposal.** **Evaluate Node 26 LTS after the Nx upgrade.** Use current Node 24 patches in the meantime. Test Node 26 locally and in CI once the workspace is on a compatible Nx release and the frontend checks pass. [Nx compatibility matrix](https://nx.dev/docs/technologies/node/introduction#requirements)
- **Original proposal.** **Review remaining packages after removing detector-only dependencies.** Audit the smaller lockfile and patch affected dependencies. React already runs on 19.0.0 even though the README badge says 18.3.1. Update the docs, keep React and React DOM aligned, and handle React Router, Storybook and Tailwind major changes as separate migrations with their own smoke tests.
- **Original proposal.** **Benchmark GX10 dependency upgrades separately.** When changing Python, FFmpeg, PyTorch or chordotomy, run the annotated MP3 and MP4 benchmarks on the GX10. Compare chord labels, beat timing and runtime with the recorded baseline, and verify that reanalysis preserves saved corrections. [Model evaluation](model-evaluation.md)

## Milestone 1 — Play Along

- **Original proposal.** Complete discovery in `docs/current-state.md` and `docs/architecture.md`. Define the versioned song-analysis timeline in seconds, including chord intervals, no-chord state, source identity, provenance, offsets and manual corrections. Retain compatibility with existing JSON imports.
- **Original proposal.** Build a small licensed or user-provided annotated corpus. Set pass targets for duration-weighted chord accuracy, boundary timing, runtime and memory before comparing candidates. Compare chordotomy and ChordMini first and include the existing CLI as a baseline if it runs. Record results in `docs/model-evaluation.md` and code and weight terms in `docs/licensing.md`. Check Mac CPU and GX10 ARM64/CUDA feasibility before choosing an engine.
- Added the local analysis CLI and ran it on the benchmark excerpt on the GX10. It exports compatible chord JSON with timestamped labels, slash chords for inversions and explicit no-chord events. Verified import, edit, save, download and reimport in the integrated browser.
- **Original proposal.** Deliver the first end-to-end replacement using local audio. Analyse a real recording, normalise and export its timestamped chords, and import them into the existing editor and overlay. Add beat and key data as available. Validate the chord path independently of lyrics.
- Added browser-initiated analysis over the GX10 SSH tunnel with upload and job status. Verified that the full MP3 completed at the service and that a 45-second WAV opened directly in the editor in the integrated browser.
- Added a browser-local song library. Reopen analysed recordings without reprocessing, save manual corrections separately, and compare a rerun with the preserved editable chart.
- **Original proposal.** Add server-side cancellation, caching and partial results to analysis jobs. Add optional lyrics analysis and independent reruns for each analysis stage. Extend the local library with analysis provenance and portable backups.
- Added saved A/B practice loops. In the integrated browser, GELLER wrapped from 3:45 back to 3:00 both before and after reopening it. The media clock and seek bar advanced together after each wrap, and the overlay highlighted Bm at the saved start.
- Added pitch-preserving playback speed and saved it with each song. In the integrated browser, GELLER’s 3:00–3:45 loop wrapped at 75% both before and after reopening, with the overlay visible and the playhead tracking the media clock.
- Added beat-aligned practice loops using beat timestamps from GX10 analysis. The song library restores both snapped markers and the beat data.
- Added native local audio playback with the shared chord overlay and practice controls. Verified seeking, beat snapping, 75% playback, and library restoration with the full Dm backing-track MP3 in the integrated browser.

### First benchmark recording

- Registered the user-provided `Dm Pentatonic Backing Track _ Easy Lesson_128k.mp3`. The local source is in Downloads. It runs about **9:01** and is a stereo 48 kHz MP3.
- Recorded the expected repeating order supplied by the user, **Dm → B♭ → F → Am**.
- Ran the excerpt and the full track through chordotomy’s CPU-only DSP engine and exported an importable preview. See [model evaluation](model-evaluation.md) for results and provisional change times.
- Ran chordotomy and ChordMini on the GX10 using CPU PyTorch. Both recovered all 11 expected chords in the excerpt. Chordotomy is the first integration candidate. Its exported preview passed the browser playback and seek check.
- Ran chordotomy on the complete 9:01 track. It returned 124 chord segments in the expected order across 31 repetitions in 45.07 seconds on the GX10 CPU. Saved the [full-track import JSON](fixtures/dm-backing-track-model-full.json).
- **Original proposal.** Verify the estimated change times by listening and repeat neural comparison on a varied, annotated corpus.

### Full-band benchmark

- Benchmarked **GELLER – Initial Reaction** on the GX10 CPU. The full 4:40 recording took 24.33 s in chordotomy and 2.15 s in ChordMini, with 84.0% chord-label agreement and 88.4% root agreement over reported overlap. [Results and charts](model-evaluation.md#geller--initial-reaction-full-band-benchmark)
- Imported the original video and the 191-event chordotomy chart in TwangLab. The user reviewed 3:00–3:45 and reported the chart looked fine.
- Added direct MP4 analysis on the GX10. In the integrated browser, the original GELLER MP4 produced 194 chord events and opened against the 4:40 video. Verified the overlay was visible at the 3:00 seek and that the library save succeeded.
- **Original proposal.** Mark exact changes against an independent reference before scoring detector accuracy or timing.

### A-minor 12-bar blues benchmark

[YouTube reference supplied by the user](https://www.youtube.com/watch?v=wlgnfOttRoU)

The user supplied **Minor Blues Backing Track in A minor – 12 Bar Blues** as a local MP4 in Downloads. The supplied screenshot gives the expected progression, with each cell representing one bar and each repeat sign expanded below.

| Bars | Chords |
| --- | --- |
| 1–4 | Am7 · Am7 · Am7 · Am7 |
| 5–8 | Dm7 · Dm7 · Am7 · Am7 |
| 9–12 | Em7 · Dm7 · Am7 · E7 |

- Estimated the first chorus from GX10 beat timestamps and the supplied chord chart. The first downbeat is at **0:04.807** and the next chorus starts at **0:33.599**. Bar starts in seconds are 4.807, 7.198, 9.590, 12.005, 14.396, 16.788, 19.180, 21.595, 23.986, 26.401, 28.793, and 31.208. [Importable first-chorus chart](fixtures/a-minor-blues-first-chorus.json)
- The reference uses the screenshot’s chord symbols. On the first turnaround at **0:31.208**, chordotomy reported **Em7** and the screenshot gives **E7**. Use that transition as an alignment checkpoint.
- Confirmed the YouTube watch page and its official embed preview play in the integrated browser. The embedded video reports **811.161 s** and the local MP4 is about **811.19 s**. Use **0.000 s** as the initial offset. A matched musical landmark is still needed to measure the offset.
- The YouTube reference is available for the deferred chart-sharing work below.

Keep audio and video files out of source control, including excerpts, converted audio, mixes, and stems. Store only documentation and derived chord timelines in the repository.

## Later — YouTube playback for shared charts

Revisit when we start distributing chord JSON to people who may only have the public video link. The current GX10 workflow starts with a local recording that can already play alongside its chart.

- **Original proposal.** Pair shared chord JSON with an embeddable YouTube video and provide a saved manual timing offset. Use the A-minor blues reference to measure alignment and verify sync after seeking, speed changes, looping, and reopening.

## Tutorial recording view

- Open the 16:9 presentation view from Playback with a recording and chord chart loaded. Choose whether to show the song title before entering. The frame shows the video, active chord and fingering, immediate next chord, and playhead.
- Hide the workspace, transport, practice controls, and editing tools from the frame. Space plays or pauses, the arrow keys seek one second, and Esc restores Playback without reloading the recording.
- Verified G → G/D → G at 1280 × 720 and Bm → G/B → C at 960 × 540 during uninterrupted playback of the original GELLER MP4 in the integrated browser. Checked title on and off, paused seeking, and resuming before returning to Playback. [Verification details](ui-review.md#tutorial-recording-view-verification)

- Capture and reopen a 10–15 second external sample with song audio. On 14 Dec 2026, the 12.83-second 720p take passed framing and overlay checks, and waveform matching confirmed the song. Motion was choppy and perceptual A/V sync remains open. [Capture results](ui-review.md#external-recording-check)
- Expand the upcoming chord display in the tutorial recording view. The immediate next chord is marked Next, and later cues appear in playback order as space permits. Verified with the original GELLER MP4 at 1280 × 720 and 640 × 360. [Preview verification](ui-review.md#expanded-tutorial-chord-preview)

## Milestone 2 — Learn to Improvise

- Add a standard-tuning practice fretboard above the chord strip in Playback, with CAGED, triad and pentatonic views. Highlight current and upcoming chord tones, including tones outside the selected scale. [Landscape verification](ui-review.md#landscape-practice-fretboard)
- Add deterministic root, triad and connecting exercises in the scrolling Navigator practice tab. The tab follows the recording clock and stays within the exercise position. [Navigator verification](ui-review.md#navigator-practice-tab)
- Shipped position selection, Whole neck, guide tone, offbeat pickups and call and response. [Current practice controls](navigator.md#practise-with-navigator)
- Bring the running exercise into the tutorial recording view and teach one short musical idea at a time. [Incremental roadmap](navigator-incremental-roadmap.md) · [Full Navigator 2.0 brief](navigator-2-brief.md)

## Progress log

- 18 December 2026 — Repeated the [full performance export](leave-four-open.md#repeating-the-export-on-18-december-2026). All 280 tab and pitch checks passed. A synthetic study also verified guide sustain through a six-second audio block boundary.

- 18 December 2026 — Reviewed [Leave Four Open](leave-four-open.md#video-handoff). The 7,045-frame performance sits inside the approved 9,194-frame v3 episode. Keep the app export and the finished video distinct.

- 17 December 2026 — Loaded the 234.8-second Leave Four Open mix in Chrome and checked the 57.87-second jump, Am7 to E7 change and 16:9 Navigator view. Six focused Chromium tests passed, including the song study, looping slide and original tutorial.

| Date | Completed | Evidence |
| --- | --- | --- |
| 13 Dec 2026 | Specification saved and repository linked | [Project specification](../PROJECT_SPEC.md), local `main` tracking `origin/main`, successful dry-run push |
| 13 Dec 2026 | Initial code and branch review recorded | `f4a74d0` on main and `1c83e31` on the external detector branch |
| 13 Dec 2026 | Roadmap created and legacy browser analysis removal prioritised | Next slice and milestone checklists above |
| 13 Dec 2026 | Browser analysis disconnected from song upload. Toolchain upgrade order recorded | 34 application tests passed and Vite production build succeeded on Node 24.21.0 |
| 13 Dec 2026 | Removed remaining browser DSP and aligned local and CI Node versions | 34 app tests passed. Main production JS fell from 1,561 kB to 731 kB before gzip. |
| 13 Dec 2026 | First real-audio benchmark candidate logged | User-supplied Dm–B♭–F–Am backing track. Change-time annotations pending. |
| 13 Dec 2026 | First audio benchmark and chord JSON preview | [DSP results and neural platform blocker](model-evaluation.md) |
| 13 Dec 2026 | Both neural candidates ran successfully on the GX10 | [Comparison and importable preview](model-evaluation.md#gx10-neural-comparison) |
| 13 Dec 2026 | Full-track neural run completed and chart exported | 124 chord segments across 31 expected repetitions in 45.07 s on the GX10 CPU. [Full-track chart](fixtures/dm-backing-track-model-full.json) |
| 13 Dec 2026 | GX10 analysis-to-editor workflow verified | [CLI setup and use](local-analysis.md). Changed the first Dm from 0.093 s to 0.193 s and verified the download and reimport preserved it. 36 app tests, two adapter tests and the production build passed. |
| 13 Dec 2026 | Deployment priorities recorded | Local GX10 workflow first, with a path to distribution for other users. |
| 13 Dec 2026 | Browser analysis and file-picker recovery verified | GX10 returned 125 events for the complete MP3, including the opening no-chord event. The excerpt opened directly in the Editor. [README](../README.md) and [setup guide](local-analysis.md) updated. |
| 13 Dec 2026 | Logged a future full-band benchmark and excluded source media from Git | GELLER – Initial Reaction video remains in Downloads. Repository guidance and media ignore rules added. |
| 13 Dec 2026 | Song library and correction preservation verified | GX10 excerpt analysed in Chromium. The 0.193 s Dm correction survived closing and reopening the tab and a rerun, while the latest prediction remained visible at 0.093 s. 39 app tests and the production build passed. |
| 13 Dec 2026 | Completed the GELLER full-band comparison on the GX10 | Both models ran on the full track. Only benchmark notes and derived chord JSON are in the workspace. [Benchmark results](model-evaluation.md#geller--initial-reaction-full-band-benchmark) |
| 13 Dec 2026 | User reviewed the GELLER comparison passage | The chordotomy chart for 3:00–3:45 looked fine to the user. No corrections were reported. |
| 13 Dec 2026 | Direct MP4 analysis verified with GELLER | 194 returned events. Original video sought to 3:00 with the overlay visible. Library save confirmed. |
| 13 Dec 2026 | Verified reopened GELLER playback in the integrated browser | Made per-frame overlay debug logging opt-in. The reopened video advanced from 3:00 to 3:06 with the chord overlay visible. |
| 13 Dec 2026 | GELLER practice loop saved and verified | A 3:00 and B 3:45 with looping enabled survived reopening. Playback wrapped to A with the overlay visible. [README](practice.md#practise-a-passage-with-ab-looping) updated. |
| 13 Dec 2026 | GELLER slow practice verified | The saved 75% rate and enabled 3:00–3:45 loop survived reopening. Playback wrapped to 3:00 with the overlay visible. README updated. |
| 13 Dec 2026 | GELLER beat-aligned loop verified | GX10 reanalysis supplied the beat times. In the integrated browser, 3:00–3:45 snapped to 2:59.978–3:45.001. After reloading and reopening GELLER, both markers, looping, and 75% speed persisted. The video returned to 179.978 s with the overlay visible and the playhead at 180.0 s. |
| 14 Dec 2026 | Dm backing-track MP3 playback verified | The 9:01 MP3 was analysed on the GX10. At 75%, seeking to 0:06 and 0:10 highlighted B♭ and F respectively. A nominal 0:01.300–0:17.400 loop snapped to 0:01.184–0:17.554 and returned to Dm. After a reload and reopening from Song library, both markers, the enabled loop, and 75% speed were restored, and playback wrapped again. |
| 14 Dec 2026 | A-minor 12-bar blues reference logged | Verified the local MP4 is present in Downloads. Recorded the expected chord sequence from the user’s screenshot. |
| 14 Dec 2026 | A-minor blues first-chorus chart and embed checked | GX10 beat timestamps place the first chorus at 0:04.807–0:33.599. Added an importable chart based on the supplied progression and verified that YouTube’s official embed preview plays. Timing calibration in TwangLab is pending. |
| 14 Dec 2026 | Local chart correction prioritised | Use the A-minor blues turnaround to test the correction workflow. Defer YouTube playback until chart sharing becomes a priority. |
| 14 Dec 2026 | Completed the TwangLab interface review | All five views revisited in Codex with a loaded MP4 and chart. GX10 MP3 analysis, library reopen, beat snapping, 75% playback and draft retention verified. 43 app tests, two adapter tests, three Playwright smoke checks and the production build passed. [Design review](ui-review.md) |
| 14 Dec 2026 | Reprioritised follow-up work | Restore the normal GX10 analysis path first, then verify the saved A-minor blues correction across playback and reanalysis. |
| 14 Dec 2026 | Restored the normal GX10 analysis path | Mac port 8765 now forwards to GX10 port 8767. At localhost:4200, the A-minor blues MP4 analysed successfully, beat snapping worked, and the original video and generated chart reopened together from Song library after reload. [Verification](local-analysis.md#gx10-recovery-and-verification) |
| 14 Dec 2026 | Verified the A-minor blues turnaround correction | The overlay followed E7 and Am7 at 75% speed. The corrected chart and practice settings survived reopening and GX10 reanalysis, and the raw Em7 prediction remained visible separately. [Benchmark results](#verified-a-minor-blues-turnaround-correction) |
| 14 Dec 2026 | Added Song library save feedback and recovery | 43 Vitest tests, two Python adapter tests, six Playwright checks across Chromium, Firefox and WebKit, and the production build passed. Verified the original MP4, saved practice settings and GX10 reanalysis in the integrated browser. [Save verification](#song-library-save-feedback) |
| 17 Dec 2026 | Added continuous guided A minor licks and Present Navigator | 27 focused Vitest tests, five Chromium checks and [recording review](navigator-play-along-verification.md) |

## Later work for advanced lessons

- **Original proposal.** Explore lead guitar transcription after the original backing tracks and guided fretboard lessons. Check pitch, timing, bends and alternate fingerings against isolated guitar recordings. Include teacher review of phrasing and hand position.
