# TwangLab roadmap

TwangLab helps guitarists hear a change, practise it in time and share what they learned. The [product specification](../PROJECT_SPEC.md) explains the wider scope.

**Choosing work?** Start with [Up next](https://github.com/orgs/CambridgeMonorail/projects/1/views/2) for the ordered Ready queue. Use [By milestone](https://github.com/orgs/CambridgeMonorail/projects/1/views/3) to see how work fits together. [Release notes](release-notes.md) describe what changed.

## Practice that survives the next session

A player should be able to open their own recording, loop a difficult change and pick up where they left off. Keep playback and chart editing usable without a model service. Judge progress by whether a new player can [start a loop](https://github.com/CambridgeMonorail/TwangLab/issues/51) and [return to it](https://github.com/CambridgeMonorail/TwangLab/issues/50) without losing edits.

For future exploration, see [Game design ideas for guitar practice](game-design-for-practice.md). The note covers phrase retries, fretboard challenges and ways to hear progress over time.

## Lessons that are easy to follow and share

A written part should give the same musical cues in [Navigator](navigator.md), the [exported video](export-play-along.md) and future practice materials. Give creators a [portable lesson project](https://github.com/CambridgeMonorail/TwangLab/issues/55) and students a way to [play without installation](https://github.com/CambridgeMonorail/TwangLab/issues/47). Keep public lessons reachable on phones and check the remaining GitHub Pages storage before publishing more media.

## Analysis people can run and review

The [GX10 setup](local-analysis.md) is a tested route. Make [ordinary hardware](https://github.com/CambridgeMonorail/TwangLab/issues/62) practical and evaluate [NVIDIA acceleration](https://github.com/CambridgeMonorail/TwangLab/issues/63) and [hosted jobs](https://github.com/CambridgeMonorail/TwangLab/issues/82) against the same recordings. Players should be able to check predictions and retain their corrections regardless of where inference runs.

## Maintaining the plan

| Decision | Where to record it |
| --- | --- |
| What outcome matters and why? | Update this roadmap when product direction changes. Keep experiments and measurements in dated [research notes](benchmarks/README.md). |
| What would count as complete? | Search [issues](https://github.com/CambridgeMonorail/TwangLab/issues) first. Put acceptance criteria, dependencies and verification requirements in the issue. |
| What comes next? | Group related issues in [milestones](https://github.com/CambridgeMonorail/TwangLab/milestones). Set value, effort and delivery order on the [board](https://github.com/orgs/CambridgeMonorail/projects/1/views/1). Follow the [issue workflow](../AGENTS.md#github-issue-workflow) for status and PR links. |
| What reached users? | Record verification in the PR. Add user-facing changes to [Unreleased](release-notes.md#unreleased) with an issue or PR link. Track incomplete checks in the issue. At release, move the entries under the version and date and link the [tagged notes](https://github.com/CambridgeMonorail/TwangLab/releases) with setup, platforms and limitations as specified in [#44](https://github.com/CambridgeMonorail/TwangLab/issues/44). |

## Historical evidence

Use the [archive index](archive.md#archive) to check the status of an older plan, prompt or technical report.

The December 2026 [research archive](roadmap-2026-12.md) preserves early plans, measurements and test conditions. The original milestone names and proposed checks describe that period. Use the linked issues for subsequent decisions.

- **Playback and analysis.** The [practice guide](practice.md) and [chart guide](charts.md) cover the working local workflow. The [benchmark reports](benchmarks/README.md) extend the initial detector comparison. Architecture documentation and project contracts have separate scopes in [#114](https://github.com/CambridgeMonorail/TwangLab/issues/114) and [#56](https://github.com/CambridgeMonorail/TwangLab/issues/56).
- **Tooling.** The old Vite 6.3 and mixed Nx 21 upgrade proposals predate the [current package pins](../package.json). Use the [CI guide](testing.md#continuous-integration) for today’s checks. [PR #86](https://github.com/CambridgeMonorail/TwangLab/pull/86) patched transitive dependencies.
- **Distribution.** [#30](https://github.com/CambridgeMonorail/TwangLab/issues/30) retained GitHub Pages. The [search baseline](https://github.com/CambridgeMonorail/TwangLab/issues/29) records a verification step separately from the 28-day follow-up.

<details>
<summary>December 2026 research by topic</summary>

- <a name="musical-navigator-play-alongs"></a>[Musical Navigator play-alongs](roadmap-2026-12.md#musical-navigator-play-alongs)
- <a name="deployment-priorities"></a>[Deployment priorities](roadmap-2026-12.md#deployment-priorities)
- <a name="song-library-save-feedback"></a>[Song library save feedback](roadmap-2026-12.md#song-library-save-feedback)
- <a name="verified-a-minor-blues-turnaround-correction"></a>[Verified A-minor blues turnaround correction](roadmap-2026-12.md#verified-a-minor-blues-turnaround-correction)
- <a name="next-task--restore-the-documented-gx10-analysis-path"></a><a name="restored-gx10-analysis-path"></a>[Restored GX10 analysis path](roadmap-2026-12.md#restored-gx10-analysis-path)
- <a name="narrow-playback-chord-labels"></a>[Narrow playback chord labels](roadmap-2026-12.md#narrow-playback-chord-labels)
- <a name="active-chord-fingering-diagrams"></a>[Active chord fingering diagrams](roadmap-2026-12.md#active-chord-fingering-diagrams)
- <a name="later-work"></a>[Later work](roadmap-2026-12.md#later-work)
- <a name="completed-interface-review"></a>[Completed interface review](roadmap-2026-12.md#completed-interface-review)
- <a name="where-we-are"></a>[Where we are](roadmap-2026-12.md#where-we-are)
- <a name="legacy-browser-analysis-removal"></a>[Legacy browser analysis removal](roadmap-2026-12.md#legacy-browser-analysis-removal)
- <a name="toolchain-and-dependency-review"></a>[Toolchain and dependency review](roadmap-2026-12.md#toolchain-and-dependency-review)
- <a name="milestone-1--play-along"></a>[Milestone 1 — Play Along](roadmap-2026-12.md#milestone-1--play-along)
- <a name="first-benchmark-recording"></a>[First benchmark recording](roadmap-2026-12.md#first-benchmark-recording)
- <a name="full-band-benchmark"></a>[Full-band benchmark](roadmap-2026-12.md#full-band-benchmark)
- <a name="a-minor-12-bar-blues-benchmark"></a>[A-minor 12-bar blues benchmark](roadmap-2026-12.md#a-minor-12-bar-blues-benchmark)
- <a name="later--youtube-playback-for-shared-charts"></a>[Later — YouTube playback for shared charts](roadmap-2026-12.md#later--youtube-playback-for-shared-charts)
- <a name="tutorial-recording-view"></a>[Tutorial recording view](roadmap-2026-12.md#tutorial-recording-view)
- <a name="milestone-2--learn-to-improvise"></a>[Milestone 2 — Learn to Improvise](roadmap-2026-12.md#milestone-2--learn-to-improvise)
- <a name="progress-log"></a>[Progress log](roadmap-2026-12.md#progress-log)
- <a name="later-work-for-advanced-lessons"></a>[Later work for advanced lessons](roadmap-2026-12.md#later-work-for-advanced-lessons)

</details>
