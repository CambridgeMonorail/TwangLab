# Test a change

[Documentation](README.md) · [Commands](development.md#available-scripts) · [Configuration](configuration.md)

After [installing dependencies](quick-start.md#start-the-local-app), choose checks for the change you made. Run commands at the repository root.

| Change | First check | What to look for |
| --- | --- | --- |
| Player or shared utilities | `pnpm test` | Both Vitest runs finish without failures. |
| Analysis logic | `pnpm test:analysis` with Python 3.12 | Python tests pass without a running analysis worker. |
| Browser interactions | `pnpm exec playwright install` once, then `pnpm test:e2e` | Check Chromium, Firefox and WebKit. Use a free port 4300 so Playwright starts this checkout’s preview. |
| Before a PR | `pnpm validate` | Lint, types, unit tests, analysis tests and build pass. Run the browser suite separately for UI changes. |

To measure recognition accuracy, [score the saved predictions](benchmarks/README.md). A score measures agreement with reference annotations. It cannot tell you whether the player works.

## Check documentation

Run `pnpm check:docs` from the repository root after installing dependencies. Stage new files first so the checker sees the same paths as CI. The command runs regression tests and scans all tracked Markdown on every PR, including links from unchanged files into a renamed guide.

- Check the named source file and target in each error. Match filename case exactly. For a moved heading, update the link or keep a named HTML anchor at the replacement section.
- Put package commands in inline code or fenced examples. The checker compares `pnpm serve` and `pnpm run serve` style invocations with the root [scripts](../package.json). It reads examples without executing them.
- The scan stays offline. It checks local Markdown links, images and heading fragments. [Public site checks](https://github.com/CambridgeMonorail/TwangLab/issues/41) are separate.

## Required synthetic checks

The application CI workflow runs these checks on PRs targeting `main`, even when Nx finds no affected projects. After installing the [export prerequisites](export-play-along.md#prepare-once) and Python 3.12, run both from the repository root.

- `node scripts/required-export.mjs` renders a synthetic backing, revises the saved chart and probes the practice MP4. It checks that muting removes the 440 Hz guide while preserving the 80 Hz backing. It also tests recovery after failed exports.
- `python3 -B scripts/required_analysis.py` runs the analysis suite, including recognition edits and pitch evidence from synthetic PCM. It uses only the Python standard library.

Both commands fail on skips or missing required suites. The export runner also rejects TODOs. Update the required names in the corresponding runner when renaming a mandatory check.

## Check a local recording

For an optional playback check, use a free port 4300. Set
`CHORD_TEST_MEDIA` and `CHORD_TEST_CHART` to absolute paths for a recording
and its JSON chart, then run `pnpm test:e2e recording.spec.ts --project=chromium`.
Use a browser with the right codec for the recording. Keep recordings outside
the checkout. The test opens localhost and disables traces and video capture.

## Playback profiling and dependency checks

See the [Leave Four Open landscape playback profile](leave-four-open.md#landscape-playback-profile) to measure Navigator redraw intervals and React rendering at two practice speeds. The [Navigator maintainability review](navigator-maintainability-review.md#status) links each finding to its fix and verification.

Use the [pinned Playwright version](../package.json) on the development Mac. With 1.66.0, the
WebKit build available on macOS 14 rejects `PushAPIEnabled` before a page
opens. Verify all three browsers when upgrading.

Run `pnpm audit --prod` for production dependencies and `pnpm audit` for
the whole workspace. When updating Nx, recheck the version-specific
overrides in `package.json`. Remove them once Nx resolves patched versions
on its own.

## Continuous integration

[GitHub Actions](../.github/workflows/ci.yml) runs on pull requests targeting `main` and pushes to `main`. The lesson site has [separate checks on `gh-pages`](https://github.com/CambridgeMonorail/TwangLab/blob/gh-pages/.github/workflows/lesson-layout.yml).

The application workflow installs from the frozen lockfile and checks application and development dependencies for moderate or higher advisories. It then runs TypeScript and Python checks and asks Nx to lint, test, build and run browser tests for affected projects. `pnpm validate` runs local checks and a build. Run the registry audit and Playwright separately.

Review [workspace settings](../pnpm-workspace.yaml) when upgrading dependencies. Keep the release age check enabled, review new install scripts individually and remove security overrides once upstream packages resolve patched versions on their own. After updating the lockfile, verify a frozen install, run `pnpm audit` and `pnpm validate`, and exercise affected tools such as Storybook or the video exporter.
