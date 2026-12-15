# Production readiness repair plan

Follow-up to the [maintainability review](deep-maintainability-review.md). Work in dependency order.

1. Protect edits. Reconcile analysis with the active song in one provider update. Test dirty drafts, saved and failed corrections, failed analysis writes and stale results.
2. Restore compiler checks. Match the installed fingering API, remove duplicate fallback conversion and resolve remaining project-reference diagnostics. Run the same TypeScript check in CI.
3. Unify chart semantics. Decode legacy imports and analysis through one boundary, validate editor changes against it and order events once before playback. Cover conflicts, near neighbours and round trips.
4. Give the player ownership of the mounted media and frame. Drive canvases from media time and verify seeks, loops, resizing, mode changes and cleanup.
5. Run the build, type checks, unit tests and browser suite. Review the diff for regressions and record any remaining gaps.

## Implementation decisions

- The provider distinguishes an analysis from an import or correction. Only an analysis can be replaced automatically by another analysis. A dirty editor draft remains separate. The library write determines durability, and the same reconciliation runs on success and failure.
- The fingering declaration describes the portion of the installed package used by the service. A missing symbol returns null. Fallback candidates share one conversion path. CI builds the TypeScript project references before running the affected Nx tasks.
- New charts must have nonempty names, finite non-negative times and distinct timestamps. Import errors identify the original conflicting positions. Times are never rounded for comparison. Bare arrays, flat metadata and nested metadata remain supported. Stored charts are sorted on reopen without rewriting IndexedDB.
- The player publishes its mounted media element. VideoContainer owns frame and Navigator panel references. Both canvas renderers subscribe to media time, while controls use React state. Local media preloads for paused seeks. Entering and leaving tutorial mode must preserve the player element.

## Regression checks

Run these from the workspace root with the installed toolchain.

```sh
pnpm exec tsc -b apps/chord-overlay-maker/tsconfig.json --force
pnpm exec eslint apps/chord-overlay-maker/src libs/utils/src libs/ui/src apps/chord-overlay-maker-e2e/src
pnpm exec vitest run --config apps/chord-overlay-maker/vite.config.ts
pnpm exec vitest run --config libs/utils/vite.config.ts
pnpm exec vite build --config apps/chord-overlay-maker/vite.config.ts
pnpm exec playwright test --config apps/chord-overlay-maker-e2e/playwright.config.ts
```

Playwright needs the browser revisions matching the lockfile. Use an isolated local preview and keep generated recordings outside the repository.

## Follow-up review · 15 December 2026

**The four findings clear the review bar for the paths examined.** Reanalysis preserves dirty edits through both write outcomes. The library and TypeScript agree on fingering results. Chart validation and playback selection have one owner each. The overlay dropped from 834 to 418 lines, and neither canvas discovers media through test IDs. A remounted player now waits for its own metadata and applies the latest pending seek.

Verified locally with installed binaries. TypeScript and ESLint passed. Vitest passed 93 app tests and 23 utility tests. The production build succeeded. Playwright passed all 21 cases across Chromium, Firefox and WebKit with two workers and a 60-second test timeout. Browser tests used temporary matched browser revisions and a local production preview. CI itself was not run.

Vite still reports a main bundle above 500 kB minified. This review did not cover live workstation analysis, deployment, or a long recording on physical mobile hardware.

## Production hardening review · 15 December 2026

This pass follows the original four repairs. It covers playback state, rendering,
library recovery, analysis job ownership and the local validation commands.

| Risk | Change and evidence |
| --- | --- |
| High · stale edits or lost corrections | The library validates the saved chart and draft independently. It reports damaged fields and retains the usable chart. Tests cover quota failure, retry and superseded imports. |
| High · blocked workstation | `AnalysisServer.submit` owns upload cleanup and hands the single analysis slot to the worker. Server tests cover partial uploads, launch failure, timeout and unexpected exceptions. |
| Medium · repeated React work | Each recording owns its playback clock. In `PlaybackIsolation.spec.tsx`, 60 ticks previously triggered 60 renders of an unrelated consumer. The same test now observes zero. |
| Medium · long chart cost | `timeline.ts` locates the visible range by binary search. On a synthetic two-hour chart with 14,400 events, 1,000 lookups near the end took 212 ms before and 2.4 ms after (median of seven runs, same event count). This measures selection only. |
| Medium · initial load | Loading Playback, Chords and Editor on demand reduced the main Vite JavaScript chunk from 751 kB to about 301 kB. A browser regression checks that a failed import leaves Setup available. |
| Medium · mobile overflow | The filename in `InfoBox` could widen a 390 px page to 436 px in WebKit and 461 px in Chromium. The container now shrinks so the existing filename truncation works. |
| High · misleading local checks | Root scripts previously delegated to missing package scripts. `pnpm validate` directly runs lint, TypeScript, app and utility tests, Python tests and the build. Browser tests run separately. CI retains Nx affected checks. |

### Release checks still required

- Deploy the reviewed Python changes to a test instance of the workstation service
  and repeat the job failure and recovery checks there. The existing GX10 service
  recognised C, F and G in a synthetic 12-second C–F–G–C progression and marked
  the final C as no chord. Keep chord accuracy separate from job availability.
- Check sustained playback, orientation changes and touch controls on physical
  mobile hardware. Browser viewport tests cannot establish device performance.
- Confirm the hosted CI run from a clean frozen install.

### Review outcome

The reviewed paths clear the maintainability bar. Playback time, chart recovery
and analysis job cleanup have distinct owners. The release checks above remain open.

Local validation passed with pnpm 9.0.0, including lint, TypeScript, 100 app tests,
23 utility tests, 11 Python tests and the production build. The build warned about
outdated Browserslist data. The frozen lockfile check covered all six manifests
in an isolated directory without installing dependencies.

The 24 browser cases passed across Chromium, Firefox and WebKit before the
filename fix. The new regression passed separately on all three after the fix.
A local MP4 in WebKit and WAV in Chromium both played, paused and retained their
position through 390×844, 844×390, 1024×768 and 1280×900 viewports.
