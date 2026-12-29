> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recording guide](recording.md)

# Fresh-session prompt — verify a real tutorial recording

Close the gap between the verified in-browser tutorial view and a file I can watch back. Produce one short local 16:9 recording with an external screen recorder, then check the recorded picture and song audio. Make a focused TwangLab fix only if the recording exposes a blocker you can reproduce.

## Start here

- Check Git status and preserve existing work and untracked prompt files. Read `AGENTS.md`, the **Tutorial recording view** section of `docs/roadmap.md`, and **Tutorial recording view verification** in `docs/ui-review.md`.
- Fetch `origin/main` and verify that PR #6 is present. It merged as `85337fe`. Verify the merged build before making changes. If an app fix is needed, use a separate `codex/` branch based on current `origin/main`.
- Use the integrated browser first at `http://localhost:4200`. Load the original **GELLER – Initial Reaction** MP4 from Downloads and `docs/fixtures/geller-initial-reaction-chordotomy.json`. Use the existing chart without editing or saving over it.

## Capture and verify

1. At **1280 × 720** or **1920 × 1080**, use Playback’s tutorial recording view with the song title hidden and playback at **100%**. Capture only the presentation frame with an available external recorder. Keep the source MP4 and the capture outside the repository. Use the existing capture setup if available. If access or an OS permission is needed, say what is required and complete any checks that can proceed in the meantime.
2. Record one continuous 10–15 second sample through **Bm → G/B → C**, around **2:59.978**, **3:00.791**, and **3:01.626** in the source. Start before Bm and leave a few seconds after C so the changes can be checked in context. Capture the song audio.
3. Reopen the resulting file in a local player and listen to it. Verify the actual file’s resolution, framing, audio presence and audibility, and the visible agreement between the chord symbols, fingerings, next cue, and playhead during the three changes. Check the recorded frame for browser or desktop UI. Use a recognisable audible and visual landmark to check for obvious audio/video offset. List any sync findings that are estimates.
4. If a problem appears, determine whether it occurs in the live app, in the capture setup, or in the resulting file. Retry with a corrected capture setup when appropriate. If it is an app regression, make the smallest fix, add focused regression coverage where it can reproduce the issue, run the relevant checks, and record a second sample to verify the fix.

## Deliverables

- The local path to the verified recording, with the recorder and capture settings used.
- A pass/fail result for framing, overlay readability, song audio, and sync, with the timestamps checked and any remaining gaps. Record the outcome in the roadmap and UI review. Keep only notes and derived data in Git.

Keep built-in capture, export, YouTube uploading or playback integration, model changes, and dependency upgrades outside this task.
