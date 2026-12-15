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
