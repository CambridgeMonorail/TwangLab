# Plans, prompts and technical reports

[Current documentation](README.md) · [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) · [Research evidence](#research-evidence)

**Reviewed 29 December 2026.** This date applies to every classification below. Original dates inside the documents identify the work or experiment. Follow the board for priorities, even when an old checklist still has empty boxes.

## Current references

Use these for ongoing work. Measurements in a living guide still belong to the named recording, revision and test conditions.

- **Current · Planning** — [Product scope](../PROJECT_SPEC.md), [roadmap](roadmap.md), [issue workflow](../AGENTS.md#github-issue-workflow) and [release notes](release-notes.md). The [planning chat mode](../.github/chatmodes/plan.chatmode.md) provides a reusable prompt. For the task queue, use the board linked above. The directory sketch in [Copilot instructions](../.github/copilot-instructions.md) describes the original task files.
- **Current · Engineering** — [Architecture](architecture.md), [development](development.md), [tests](testing.md), [local dependency views](projections.md) and [CSV conversion](chord-conversion-notes.md).
- **Current · Analysis** — [Service setup](local-analysis.md), [model evaluation](model-evaluation.md), [recognition benchmarks](benchmarks/README.md) and [GuitarSet scoring](benchmarks/guitarset.md).
- **Current · Lessons** — [Production guide](play-along-production.md), [written studies](navigator-song-study.md), [Leave Four Open worked example](leave-four-open.md) and [offline export](export-play-along.md).

## Archive

The archive stays at its original paths so bookmarks still work. **Historical** records preserve observations, designs and test conditions. **Superseded** instructions have a replacement. The last column gives the successor or the closest current guide for the same task. Keep the original URLs when adding entries here. Preserve credits, test inputs, results and limitations with the original text.

[Plans and tasks](#plans-and-tasks) · [Session prompts](#session-prompts) · [Reviews](#reviews-and-implementation-notes) · [Browser detector](#retired-browser-detector) · [Research evidence](#research-evidence)

### Plans and tasks

The 2025 task numbers belong to the original project checklist. GitHub issue numbers are independent.

| Record | Status | Use today |
| --- | --- | --- |
| [Original application requirements](Requirements.md) | Superseded | [Product direction](roadmap.md) |
| [December 2026 delivery log](roadmap-2026-12.md) | Historical | [Product direction](roadmap.md) |
| [Navigator incremental roadmap](navigator-incremental-roadmap.md) | Superseded | [Product direction](roadmap.md) |
| [Navigator 2.0 brief](navigator-2-brief.md) | Historical | [Navigator practice](navigator.md) |
| [Navigator target note brief](navigator-target-note-brief.md) | Historical | [Navigator practice](navigator.md) |
| [Play along video scripts](play-along-video-scripts.md) | Historical | [Lesson production](play-along-production.md) |
| [Original task register](../tasks/tasks.json) | Superseded | [Issue workflow](../AGENTS.md#github-issue-workflow) |
| [TASK-001 · Structure and types](../tasks/TASK-001.md) | Superseded | [Recording flow](architecture.md) |
| [TASK-002 · Timeline colours](../tasks/TASK-002.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-003 · Chord margins](../tasks/TASK-003.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-004 · Title box](../tasks/TASK-004.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-005 · Info box](../tasks/TASK-005.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-006 · Colour consistency](../tasks/TASK-006.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-007 · Vignette](../tasks/TASK-007.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-008 · Fonts](../tasks/TASK-008.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-009 · Chart format](../tasks/TASK-009.md) | Superseded | [Chart editing](charts.md) |
| [TASK-010 · Chart metadata](../tasks/TASK-010.md) | Superseded | [Chart editing](charts.md) |
| [TASK-011 · Intro title](../tasks/TASK-011.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [TASK-012 · Metadata types](../tasks/TASK-012.md) | Superseded | [Chart editing](charts.md) |
| [TASK-013 · Tabbed layout](../tasks/TASK-013.md) | Superseded | [Recording flow](architecture.md) |

### Session prompts

These handoffs describe specific working trees. Check the [issue workflow](../AGENTS.md#github-issue-workflow) before starting any work they suggest.

| Record | Status | Use today |
| --- | --- | --- |
| [Chord diagram reliability](fresh-session-chord-diagram-reliability-prompt.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [Narrow playback](fresh-session-narrow-playback-prompt.md) | Superseded | [Playback and rendering](development.md#playback-and-rendering) |
| [Navigator Connect playtest](fresh-session-navigator-connect-playtest-prompt.md) | Superseded | [Navigator practice](navigator.md) |
| [Navigator play-along](fresh-session-navigator-play-along-prompt.md) | Superseded | [Navigator practice](navigator.md) |
| [Song library save](fresh-session-song-library-save-prompt.md) | Superseded | [Song library](practice.md#reopen-a-saved-song) |
| [Tutorial capture](fresh-session-tutorial-capture-prompt.md) | Superseded | [Recording guide](recording.md) |
| [Tutorial upcoming chords](fresh-session-tutorial-upcoming-chords-prompt.md) | Superseded | [Recording guide](recording.md) |
| [UI review](fresh-session-ui-review-prompt.md) | Superseded | [Issue workflow](../AGENTS.md#github-issue-workflow) |

### Reviews and implementation notes

The [repair plan](maintainability-repair-plan.md) records follow-up to the first maintainability review. The [Navigator review](navigator-maintainability-review.md#status) tracks its findings through verification.

| Record | Status | Use today |
| --- | --- | --- |
| [UI review](ui-review.md) | Historical | [Issue workflow](../AGENTS.md#github-issue-workflow) |
| [Deep maintainability review](deep-maintainability-review.md) | Historical | [Testing](testing.md) |
| [Maintainability repair plan](maintainability-repair-plan.md) | Superseded | [Issue workflow](../AGENTS.md#github-issue-workflow) |
| [Navigator maintainability review](navigator-maintainability-review.md) | Historical | [Testing](testing.md) |
| [Navigator play-along verification](navigator-play-along-verification.md) | Historical | [Recording guide](recording.md) |
| [Chord editor implementation](chord-editor-implementation.md) | Historical | [Chart editing](charts.md) |
| [Chord overlay architecture](chord-overlay-architecture.md) | Historical | [Playback and rendering](development.md#playback-and-rendering) |
| [Chord construction](chord-construction.md) | Historical | [Playback and rendering](development.md#playback-and-rendering) |
| [High-fret diagram crash](chord-detection-memory-fixes.md) | Historical | [Playback and rendering](development.md#playback-and-rendering) |

### Retired browser detector

The [removal log](roadmap-2026-12.md#legacy-browser-analysis-removal) explains why the test page, workers and WASM files are absent. Do not install old dependencies or recreate those files to analyse a song.

| Record | Status | Use today |
| --- | --- | --- |
| [Accuracy analysis complete](accuracy-analysis-complete.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [Accuracy enhancements summary](accuracy-enhancements-summary.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [Accuracy focused testing plan](accuracy-focused-testing-plan.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Accuracy system demo](accuracy-system-demo.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Chord detector](chord%20detector.md) | Superseded | [Local analysis](local-analysis.md) |
| [Accuracy improvements](chord-detection-accuracy-improvements.md) | Historical | [Local analysis](local-analysis.md) |
| [BPM integration](chord-detection-bpm-integration.md) | Historical | [Local analysis](local-analysis.md) |
| [Original MP4 implementation](chord-detection-current.md) | Superseded | [Local analysis](local-analysis.md) |
| [Enhanced v3](chord-detection-enhanced-v3.md) | Historical | [Local analysis](local-analysis.md) |
| [Feature completion](chord-detection-feature-completion.md) | Historical | [Local analysis](local-analysis.md) |
| [Improvement summary](chord-detection-improvement-summary.md) | Historical | [Local analysis](local-analysis.md) |
| [Output files](chord-detection-output-files.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Performance improvements](chord-detection-performance-improvements.md) | Historical | [Local analysis](local-analysis.md) |
| [Pipeline implementation](chord-detection-pipeline-implementation.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [Pipeline log](chord-detection-pipeline-log.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [Pipeline plan](chord-detection-pipeline-plan.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Pipeline status](chord-detection-pipeline-status.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Test page rebuild](chord-detection-test-page-rebuild.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [Testing guide](chord-detection-testing-guide.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Testing plan](chord-detection-testing-plan.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Chord detector tasks](chord-detector-tasks.md) | Superseded | [Local analysis](local-analysis.md) |
| [FFT improvement](fft%20improvement.md) | Superseded | [Local analysis](local-analysis.md) |
| [FFT improvement assessment](fft-improvement-assessment.md) | Historical | [Local analysis](local-analysis.md) |
| [Frequency analysis implementation](frequency-analysis-implementation.md) | Historical | [Local analysis](local-analysis.md) |
| [How to start improvements](how-to-start-improvements.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [Incremental improvement strategy](incremental-improvement-strategy.md) | Superseded | [Recognition benchmarks](benchmarks/README.md) |
| [KissFFT WASM final solution](kissfft-wasm-final-solution.md) | Superseded | [Local analysis](local-analysis.md) |
| [KissFFT WASM investigation progress](kissfft-wasm-investigation-progress.md) | Superseded | [Local analysis](local-analysis.md) |
| [Phase 1 test page rebuild](phase-1-complete-summary.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [Phase 1 pipeline results](phase-1-complete.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
| [WASM issue current status](wasm-issue-current-status.md) | Superseded | [Local analysis](local-analysis.md) |
| [WASM loading issue help request](wasm-loading-issue-help-request.md) | Superseded | [Local analysis](local-analysis.md) |

### Research evidence

Keep the [original credits](credits.md), [reference annotations](benchmarks/guitarset-references.json) and [saved predictions](benchmarks/guitarset-gx10.json) with these results. The generated report below retains its original bytes.

| Record | Status | Use today |
| --- | --- | --- |
| [GuitarSet error investigation](benchmarks/guitarset-audit.md) | Historical | [GuitarSet benchmark](benchmarks/guitarset.md) |
| [Funk beat alignment](benchmarks/funk-timing.md) | Historical | [GuitarSet benchmark](benchmarks/guitarset.md) |
| [7 July 2025 detector test](../test%20results/chord-detection-test-1751908753590.md) | Historical | [Recognition benchmarks](benchmarks/README.md) |
