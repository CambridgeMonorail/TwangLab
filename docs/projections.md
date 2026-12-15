# Local review with GitHub Next Projections

These two views run independently of TwangerWang and CI. Use the [verified CLI](https://github.com/githubnext/projections/blob/main/docs/setup/install.md) (tested with v0.6.0), Node 24 and the repository's installed TypeScript. Run from the repository root. The examples use the local Mac installation. Review extractor code before using `--trust`, which permits running it.

## See a change in feature imports

```sh
~/.local/bin/projections view show --trust -p app-imports --before 'e296031^' --after e296031
```

Open the printed loopback URL. Select the changes view to see App switch three imports to dynamic loading. Try `78ef653^` and `78ef653` for the media clock refactor. To review local edits, use `--before HEAD --after working-tree`.

Arrows run from importer to imported feature. Each arrow groups direct relative imports of one kind. Select it to inspect source files. The groups in [the extractor](../.github/projections/app-imports/extract.mjs) cover selected areas of the app. Update them when moving or adding features. The map skips explicit `import type` declarations, tests, external packages, aliases and re-exports. A two-way connection between groups needn't be a file-level cycle. Use the production build to check actual chunk sizes.

## Review the 45-second Dm excerpt

```sh
~/.local/bin/projections view show --trust -p chord-benchmark --choice now
```

Each label gives the position in a loop, DSP → neural prediction and the difference in onset times. Negative values mean the neural prediction starts earlier. Select a slot for both raw events and the expected label. The three groups cover two full loops and the first three chords of the next one.

The extractor pairs events by the nearest start on the [provisional grid](model-evaluation.md). A slot with missing or multiple events shows “unpaired”. A review flag means at least one prediction differs from the expected Dm, Bb, F, Am sequence. This checks the two saved JSON previews. It neither runs a model nor establishes timing accuracy. Changing analysis code alone won't change this view. Refresh the previews separately when testing new predictions and keep recordings outside Git.

## Check or stop

```sh
~/.local/bin/projections check --trust --no-render
~/.local/bin/projections view stop
```

Omit `--no-render` to include the CLI's headless browser checks.
