> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recording guide](recording.md)

# Fresh-session prompt — expand the tutorial chord preview

Implement the unchecked **Tutorial recording view** task in `docs/roadmap.md`. In TwangLab’s 16:9 tutorial view, use the space to the right of the left-aligned playhead to show more upcoming chord symbols in playback order.

## Start here

- Read `AGENTS.md` and the **Tutorial recording view** section of `docs/roadmap.md`. Check Git status and preserve existing tracked and untracked work.
- The left-aligned tutorial layout and its browser regression were still local edits when this prompt was written. Check the working tree and current branch before switching branches or fetching. Use the existing layout as the baseline and verify that the current chord, fingering, and playhead are grouped near the left edge.
- Review `ChordOverlay.tsx`, `chordLabelLayout.ts`, and the existing tutorial regression in `apps/chord-overlay-maker-e2e/src/song-library.spec.ts`. Reuse the existing label placement and media clock where they meet the requirements.

## Behavior

- Keep the active chord, fingering, and playhead at the left anchor. Keep the immediate next chord visually distinct and readable when its time-based position would collide with the active chord.
- Show additional future chord symbols to the right in playback order when space permits. Fit the preview to the actual frame width and measured labels. When space is tight, drop the later chords first. Avoid overlap, clipped labels, and cues that jump ahead of an earlier chord.
- Check that the preview updates through playback and seeks, including closely spaced transitions and the end of the chart. Keep the change scoped to the tutorial view. Leave regular Playback, capture, and export outside this task.

## Verify and deliver

- Use the integrated browser first at `http://localhost:4200`. Load the original **GELLER – Initial Reaction** MP4 from Downloads and `docs/fixtures/geller-initial-reaction-chordotomy.json`. Use the chart as supplied and keep the source media outside Git.
- At **1280 × 720** and **640 × 360**, hide the title and use 100% playback. Check **Bm → G/B → C** around **2:59.978**, **3:00.791**, and **3:01.626**. Confirm that the active chord, fingering, and playhead stay aligned, the next cue stays distinct, and the later cues remain ordered and legible. Verify that the wider frame can show multiple future chords when the chart and spacing allow.
- Extend the existing browser regression to cover multiple upcoming cues, the narrow-frame fallback, and a seek that advances the preview. Run the relevant app and browser tests, lint, and the production build. Record the verified outcome in the roadmap and UI review.
