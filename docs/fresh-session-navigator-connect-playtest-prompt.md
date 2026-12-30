> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Navigator practice](navigator.md)

# Fresh-session prompt — Play-test the Connect exercise

Work in the TwangLab repository. The next task is to play-test the revised Navigator Connect exercise against a real recording and decide whether its rhythm needs one more small adjustment.

Read [the incremental roadmap](navigator-incremental-roadmap.md), then inspect the working tree and recent changes. Connect now alternates a sparse early pickup with a later answer into the next chord. The change uses the existing beat snap and scrolling tab. All 80 Vitest tests passed when it was introduced. Listening against a recording is the remaining check.

1. Use an available local recording and its matching chord chart, preferably an existing benchmark. Keep audio and video outside source control. Try the integrated browser first and use the normal Playback → practice fretboard → Navigator → Connect workflow.
2. Play through a passage with several chord changes. Compare the same passage and fret position with the previous all-similar pickup pattern where practical, using a temporary local comparison. Play the tab along with the recording if feasible. If you can only observe the tab, report that distinction. Check whether the spacing is audible, the later pickups lead into the next chord, and the notes line up when playback resumes after a seek.
3. If the passage exposes a clear problem, make one targeted adjustment to the existing Connect rhythm and replay the same passage. Add or update a focused test for the behaviour you changed and run the test suite. If the rhythm works as intended, record the result without changing code.
4. Record the track or fixture, passage timestamps, fret position, what you heard or observed, and any verification limits. A brief note in the incremental roadmap or an existing verification document is enough.

Keep this session focused on the base exercise. Starting-register selection is the next feature slice after this check. Optional stem separation for guitar-reduced practice mixes is already tracked under Later work in the [project roadmap](roadmap.md#later-work).
