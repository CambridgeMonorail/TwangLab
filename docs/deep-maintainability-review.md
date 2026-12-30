> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Testing](testing.md)

# Deep maintainability review · 15 December 2026

For the subsequent fixes and verification, see the [repair plan and follow-up review](maintainability-repair-plan.md).

**Original decision — request changes.** Reanalysis can erase work. The TypeScript build also fails, so a passing app test suite gives incomplete evidence for release.

Reviewed the feature range `6096816..231758c` and adjacent code governing library saves, editor drafts, chart input, chord diagrams, tutorial playback and Navigator. This is a targeted review of the current foundations. Some problems predate the range. The Python analysis engine, deployment and visual or audio quality were outside scope.

## 1. Blocker — Reanalysis discards a dirty draft

[SetupView.tsx:76–90](../apps/chord-overlay-maker/src/app/components/SetupView.tsx#L76) chooses a chart differently depending on whether IndexedDB succeeds. [ChordMakerContext.tsx:105–113](../apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx#L105) then protects a failed save but unconditionally resets the editor. The dirty check in [initializeEditor](../apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx#L165) runs too late.

A temporary provider test reproduced this sequence. Open a saved C chart, edit C to Dm, mark it dirty, switch to Setup, apply analysis for the same song and initialize the editor. The editor shows C and reports a clean draft. This needs no storage failure.

**Fix first.** Let the provider accept one analysis result and reconcile it with the current song, correction and draft in one state update. Keep a dirty draft intact and expose the new analysis for comparison. Keep the existing stale-song guard. Remove chart selection from the storage error handler so a failed write changes persistence status without silently changing musical content.

**Acceptance test.** Run the sequence with successful and failed storage. Dm must remain editable and dirty, and the new analysis must be visible. Also cover a clean draft, a failed correction save and a late result for another song.

## 2. High — Diagram lookup relies on a false type contract

[The local declaration](../libs/utils/src/lib/chord-fingering.d.ts#L14) promises an array. [The mapping service](../libs/utils/src/lib/chord-mapping.service.ts#L90) reads an object's fingerings in both direct and alternative searches. Calling the installed library with C returned a non-array object with 18 fingerings. The service already defines a separate unused result interface at line 26. New fallback rules now depend on a contract the compiler rejects.

Replace the conflicting definitions with one accurate declaration for the fields consumed, including the observed missing-result case. Use the same conversion for every candidate. Preserve the chroma and slash-chord checks. Test a hit, a miss and a major-seventh alias against the installed library.

[CI](../.github/workflows/ci.yml#L46) lists lint, test, build and e2e without an explicit typecheck. Repair library errors first, rebuild references and reassess remaining diagnostics. Require a clean project-reference check in CI before calling this resolved.

## 3. High — The same chart can imply different chords across views

[SetupView.tsx:310–324](../apps/chord-overlay-maker/src/app/components/SetupView.tsx#L310) accepts simultaneous events. [Editor validation](../apps/chord-overlay-maker/src/app/utils/dataExport.ts#L35) rejects them. [Navigator](../apps/chord-overlay-maker/src/app/utils/practiceNavigator.ts#L12) keeps the last event per timestamp. [ChordOverlay](../apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx#L117) only applies that rule when Navigator is visible. Its [active chord selection](../apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx#L156) otherwise keeps the first matching event on a tie.

With C then G at zero seconds, the ordinary overlay selects C, Navigator selects G and the editor refuses to save the unchanged pair. A display toggle should never choose the harmony.

Move chart decoding out of SetupView. Decode file JSON and workstation objects through the same function, preserving legacy input shapes. Apply one explicit timestamp policy before playback. Prefer reporting both conflicting entries for correction over silently discarding one. Share the ordered result across both views and remove repeated normalization inside [whole-neck generation](../apps/chord-overlay-maker/src/app/utils/practiceNavigator.ts#L71). Retire the unused [parallel validator](../apps/chord-overlay-maker/src/app/utils/validation.ts#L26) after checking its unique rules.

**Acceptance test.** Cover equal and closely spaced distinct timestamps, unsorted input and empty names. A valid chart must round-trip through save and keep the same active chord across mode changes.

## 4. Medium — Playback depends on markup and multiple clocks

[PlaybackView](../apps/chord-overlay-maker/src/app/components/PlaybackView.tsx#L41) queries media for keyboard transport. [PracticeNavigator](../apps/chord-overlay-maker/src/app/components/PracticeNavigator.tsx#L29) finds the same element twice via a test ID. [ChordOverlay](../apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx#L650) uses document-wide selectors for sizing and [switches clocks by mode](../apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx#L151). A wrapper or test-ID change can silently disable guide playback or attach sizing to the wrong player.

Have VideoContainer expose the mounted media element and frame to its consumers. Keep play inside the keyboard gesture. Use the media clock for frame rendering and React state for controls. Let each canvas paint from an explicit time and bounds. Remove global queries and avoid restarting the overlay animation on each React time update. The overlay shrank by 346 lines to 834 in this range. Its remaining responsibilities matter more than its length.

**Acceptance test.** Exercise play, pause, seek, loop, resize, source replacement and tutorial entry/exit. Verify the same media node survives view changes and old listeners and guide audio stop on replacement.

## Verification

- App Vitest suite passed all 74 tests in 15 files using the installed Vitest binary and the app Vite config.
- A separate temporary provider test confirmed finding 1 and was removed after the run.
- `tsc -b apps/chord-overlay-maker/tsconfig.json --pretty false` reported 117 diagnostics, including 51 TS6305 missing-output diagnostics. These are not 117 independent defects or necessarily new regressions.
- The pnpm wrapper stopped during dependency setup. Checks used installed binaries directly. Browser end-to-end tests were inspected but not executed.

Start with draft protection and the library contract. Reconcile chart semantics before changing the renderer so playback tests have a single expected answer.
