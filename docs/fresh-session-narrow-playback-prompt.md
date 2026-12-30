> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Playback and rendering](development.md#playback-and-rendering)

# Fresh-session prompt for narrow playback readability

Paste the prompt below into a fresh Codex session in the chord-overlay-maker workspace.

---

Improve chord-label readability on narrow TwangLab playback. This is the next local-practice task in the roadmap. At about 390 CSS pixels, adjacent chord labels can collide on the A-minor blues turnaround. A player should be able to read the current chord at a glance while the recording is running.

Check Git status and preserve any existing changes. Fetch `origin/main` and create `codex/narrow-playback-overlay` from the latest `origin/main`. PR #3 was squash-merged at `9caf999`, so confirm the base includes that commit or a descendant. The Song library save feedback, Firefox regression fix and README project-status note are already on that base.

Read `AGENTS.md`, the practice section of `README.md`, the Song library and turnaround benchmarks in `docs/roadmap.md`, and the remaining findings in `docs/ui-review.md`.

## Deliverables

1. Keep the active chord label readable when the canvas gets narrow or chart events are close together. Reduce adjacent label density as needed. Keep a useful upcoming chord cue when there is room, and preserve wide-screen context. Include long chord symbols and diagrams on and off in the layout checks.
2. Trace the shared canvas overlay used by Playback and the Editor preview. Keep chord timing, seek behavior, playhead, and A/B looping accurate across resize, pause, seek, and play. Keep keyboard access working. Preserve existing recording, chart and Song library flows.
3. Check the basic narrow-screen practice flow with keyboard and browser mobile emulation. If a physical phone or screen reader is available, verify seeking, setting A/B markers, and identifying the active chord. Record actual coverage and any blockers separately from the canvas fix. Keep the LAN HTTP picker issue, dependency upgrades, model changes and new features outside this task.

## Verification

- Use the integrated browser first at `http://localhost:4200`. Reopen the analysed A-minor blues MP4 from **Song library** if available. Otherwise use the original local MP4 with `docs/fixtures/a-minor-blues-first-chorus.json` for the visual check, or use the documented GX10 setup if beat data is needed.
- Reproduce the collision around **0:35** at **390 CSS pixels** before editing. Compare before and after at that width and on desktop. Walk the **0:28.793–0:35.991** loop at **75%**, and verify that the active label shows **E7 at 0:31.208** and **Am7 at 0:33.599** and follows the playhead back to A. Check a paused seek, a resize with the recording loaded, the Editor preview, and a dense or long-label chart.
- Run the relevant existing tests and production build. Add focused regression coverage for label placement or prioritisation if the existing tests would miss the collision. Update the roadmap and UI review with the results and any unverified cases.

Keep all source and derived audio and video outside the repository. Retain the saved benchmark chart and practice settings.
