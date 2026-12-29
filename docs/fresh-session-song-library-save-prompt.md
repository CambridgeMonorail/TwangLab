> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Song library](practice.md#reopen-a-saved-song)

# Fresh-session prompt for Song library save reliability

Paste the prompt below into a fresh Codex session in the chord-overlay-maker workspace on `codex/song-library-save-feedback`.

---

Implement reliable Song library saves and clear save feedback in TwangLab. Start on `codex/song-library-save-feedback`, created from `origin/main` at `6096816` after PR #2 merged. Check Git status and preserve any existing changes. Read `AGENTS.md`, the Song library and practice sections of `README.md`, `docs/local-analysis.md`, and the next task and turnaround benchmark in `docs/roadmap.md`. Read the remaining findings in `docs/ui-review.md`.

Changing speed or A/B loop settings writes to browser storage asynchronously. Reloading immediately can restore older values without explaining that a write was pending. In Editor, **Save Changes** currently waits for the library write before applying a correction to the active chart. If browser storage fails, the corrected chord can remain unavailable in Playback for that session.

## Deliverables

1. Show when playback speed and loop settings are saving, saved, or failed. Cover speed changes, setting and clearing markers, beat snapping and toggling the loop. Handle successive changes so the latest successful save wins and feedback reflects the current song and pending changes.
2. Apply valid chart corrections to the active chart for the current session even when the Song library write fails. Clearly tell the user whether the correction was saved to the library or applied for this session only. Keep **Export JSON** available with the corrected chart, and allow a failed save to be retried. Preserve validation and the last successfully saved library entry.
3. Keep the existing local recording, chart import and export, analysis and reanalysis flows working. **Latest analysis** should still show model predictions separately from the editable chart. Keep the plain HTTP LAN file-picker issue, dependency upgrades and new features outside this change.

## Verification

- Run the relevant existing tests and production build. Add focused regression coverage for save ordering and failed writes where the existing tests would miss them.
- Use the integrated browser first at `http://localhost:4200`. Reopen the analysed A-minor blues MP4 from **Song library** if it is available in that browser profile. Otherwise analyse the original local MP4 from Downloads using the documented GX10 setup. The reference chart is `docs/fixtures/a-minor-blues-first-chorus.json`.
- Verify rapid speed and marker changes, a reload immediately after a change, and a reload after **Saved**. On reopen, confirm the last successfully saved settings. Use 75% playback and the beat-aligned loop at **0:28.793–0:35.991**, through **E7 at 0:31.208** and **Am7 at 0:33.599**, as the playback benchmark.
- Simulate a storage write failure in an isolated test or disposable browser profile. Verify failure feedback, that the last saved entry still reopens, and that a new correction can be heard in Playback and exported as JSON for the current session. Confirm recovery when storage is available again.
- Verify that a successfully saved correction and the practice settings still survive reopening and GX10 reanalysis. Record the results and any unverified cases in the roadmap.

Keep all source and derived audio and video outside the repository. Leave the user's saved benchmark entry intact when simulating failures.
