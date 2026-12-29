> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Playback and rendering](development.md#playback-and-rendering)

# Fresh-session prompt — reliable active chord diagrams

Make the active chord’s guitar fingering diagram reliable in TwangLab Playback and the Editor preview. This is a prerequisite for the planned YouTube tutorial recording view, where the diagram is part of the lesson. Keep the implementation focused on the shared overlay.

## Start here

- Check Git status and preserve existing work, including any local roadmap edits and prompt files. Read `AGENTS.md`, the narrow playback and tutorial recording sections in `docs/roadmap.md`, and the diagram coverage gap in `docs/ui-review.md`.
- Fetch `origin/main`, confirm it includes the squash merge of PR #4 (`3f3b188`), and create `codex/active-chord-diagrams` from the latest `origin/main`.
- Use the integrated browser first at `http://localhost:4200`. Keep source media and any generated recordings outside the repository.

## Deliverables

1. Reproduce and measure diagram behaviour in a single browser session with a chart that exceeds the existing diagram-cache limit, followed by a second chart. Include a cold start, revisiting an earlier chord, and a paused seek to an uncommon but supported chord. Check whether active diagrams are missing, stale or slow to appear, and inspect the cache and asynchronous rendering paths. Keep any minimal synthetic chart as JSON or generate it in the test.
2. Fix any reproduced issue. Give the active chord’s diagram priority, refresh when its image becomes ready during a pause, and keep resource use bounded during long sessions and rapid seeks. A missing or unsupported fingering must leave the correct chord symbol readable without showing an old or incorrect diagram. Preserve the diagram toggle, current and immediate next labels, playhead, timing, seeking and looping.
3. Keep the tutorial view itself, built-in capture and export, YouTube integration, model changes and dependency upgrades outside this task.

## Verification

- In **844 × 390 landscape** at **100%**, use the original **GELLER – Initial Reaction** MP4 from Downloads and `docs/fixtures/geller-initial-reaction-chordotomy.json`. Check the opening **G → G/D → G** and the **Bm → G/B → C** changes around **3:00**. Watch the diagram and label together. Record whether the slash chords have supported fingerings and how unsupported cases appear.
- Reopen the analysed **A-minor blues** MP4 from Song library if available. Check the saved **0:28.793–0:35.991** loop at **75%**, including **E7 at 0:31.208** and **Am7 at 0:33.599**. Leave its chart and saved practice settings intact. Use the MP4 from Downloads and `docs/fixtures/a-minor-blues-first-chorus.json` as a fallback. Use the documented GX10 path only if beat data is needed.
- Verify paused seeking, resuming, resizing, diagrams on and off, and switching between Playback and Editor. Add focused regression coverage for the underlying failure, run relevant lint and tests and the production build, and record results and remaining gaps in the roadmap and UI review.
