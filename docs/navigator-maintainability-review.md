# Navigator maintainability review · 18 December 2026

Reviewed [TwangLab at db1e164](https://github.com/CambridgeMonorail/TwangLab/tree/db1e1649528c123618f66ef869b42020f3488802), following the [earlier repair plan](maintainability-repair-plan.md). The focus was the 49 files changed by PR #23, the surrounding playback and storage code, and the lesson production workflow. This review excludes the unmerged GuitarSet work and the Python recognition engine.

**Decision.** Keep the architecture. Fix release timing before the next recording, then strengthen chart validation and export recovery. Defer larger performance work until there is a device trace.

## Follow-up

The findings below describe the reviewed revision. The follow-up fixed sustain and rest timing, shared overlap validation, recovered from export collisions and isolated guide retries. See the [tablet verification](leave-four-open.md#tablet-play-along), [recovery checks](leave-four-open.md#recovery-checks) and [landscape playback profile](leave-four-open.md#landscape-playback-profile) for results. The guide now handles device latency outside the scheduling loop. Physical tablet measurements and the separate render-chart builder remain open.

## What to preserve

The live and offline paths already share the guitar model, tab painter, harmony drawing and study cue lookup. The player owns the mounted media element. The tab reads media time directly and the written study updates React labels at event boundaries. The offline encoder streams six frames per batch and the mixer processes six-second blocks. These choices limit memory growth for ordinary songs and make the same musical logic testable in both paths.

## Spec

1. **High · A held note loses its tab sustain.** The [production guide](play-along-production.md) says to display the sounding note through its sustain. [The painter](../apps/chord-overlay-maker/src/app/utils/tabPainter.ts#L84) starts at the first attack after the left edge. When an older attack is still ringing, the code that clips its tail never sees it. In the tablet MP4 the opening A runs from 0.777 to 1.969 s. An 80 × 32 grayscale sample at x=310, y=826 on the D string had 480 pixels above 210 at 1.35 s and zero at 1.60 and 1.90 s. The note is still due to ring at both times. Start with the preceding note if it sustains into view. Test a direct seek into a hold, continuous playback and the closing note.
2. **Medium · Short rests have different meanings.** The [study guide](navigator-song-study.md) says white follows the sounding note. [Study cues](../apps/chord-overlay-maker/src/app/utils/songStudy.ts#L21) bridge gaps up to 60 ms. The tab ends the ring at release. Split the actual sounding state from any label hold intended to avoid flicker. Test 0, 59, 60 and 61 ms gaps on either side of the release in live and offline paths.
3. **Medium · The output pair can be incomplete.** The [exporter](../scripts/export-play-along.mjs#L300) links the movie and then its chart. If the second link fails, the first file survives and a retry with that name fails. This is a failure-path risk identified by inspection. Simulate a second-link failure, preserve any competing file and roll back only the link created by the failed invocation. Include the [export regression](../scripts/test-export-play-along.mjs) in CI with FFmpeg and Chromium. The current CI workflow does not invoke it.

## Standards

1. **Medium · One timing rule has three owners.** The [live boundary list](../apps/chord-overlay-maker/src/app/components/PracticeNavigator.tsx#L76), study cue lookup and tab painter independently decide release behaviour. Put note state and the associated boundary times behind one tested interface. This also addresses the short-rest finding above.
2. **Medium · Study errors surface late.** A copy of the pilot chart with its first duration changed to five seconds passed [chart decoding](../apps/chord-overlay-maker/src/app/utils/validation.ts#L59) and failed [offline preparation](../apps/chord-overlay-maker/src/app/utils/offlineStudy.ts#L17) on note one. The documentation describes this split, but the part is supposed to be monophonic. Share the overlap check at import and export. Keep duration checks that need the backing separate. Identify both conflicting note times.
3. **Medium · A stale guide failure can undo a later choice.** [The resume rejection handler](../apps/chord-overlay-maker/src/app/components/PracticeFretboard.tsx#L92) retains the volume and mode from the original render. Test a delayed rejection after a volume change, retry or mode switch. Ignore superseded attempts and update the mute flag against current state. This risk has not been reproduced.
4. **Medium · Measure the practice panel separately.** [The parent clock subscription](../apps/chord-overlay-maker/src/app/components/PracticeFretboard.tsx#L117) avoids ticks for written studies but remains active for turnarounds and open practice. Measure React commits and frame intervals for all three modes at 75% and 100%, across two loop wraps on a landscape tablet. Move time-dependent work closer to the drawing code if the parent is expensive.
5. **Low · Separate guide controls and render-chart creation.** The same 459-line practice panel also manages audio lifetime, exercise settings, fingering, presentation and download. Extract guide state with the retry fix and a small chart builder tested for mute and volume. Keep the shared renderers.

## Evidence and limits

An in-memory probe called the production cue lookup and tab painter at all 7,045 timestamps of the 30 fps lesson, at a 1,766 × 501 tab size with the export playhead. It recorded fret outlines and clipped sustain strokes. During 608 frames across 59 of 280 notes the attack was offscreen and the written sustain had no white tab indication. Three additional frames fell in short gaps at 48.867, 49.467 and 51.267 s. These are drawing decisions, not dropped frames. The decoded opening samples independently confirm the visible symptom. Earlier checks of all 280 attacks remain valid.

The [passing PR run](https://github.com/CambridgeMonorail/TwangLab/actions/runs/50267456351) covered the frozen install, dependency audit, type check, Python tests and affected Nx tasks. This review did not measure physical tablet frame rates, speaker latency or memory under long-session load. The offline path serialises every image as PNG and base64. Time drawing, conversion, transfer and FFmpeg separately before changing that path.
