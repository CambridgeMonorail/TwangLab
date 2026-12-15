# GuitarSet acoustic guitar benchmark

Run `pnpm benchmark:chords --guitarset` to compare the [saved GX10 predictions](guitarset-gx10.json)
with the [instructed chords](guitarset-references.json) offline. Keep this report
separate from the [ten development cases](README.md). The same [metrics](README.md#reading-the-metrics)
and per-case regression limits apply. The summary gives each recording equal weight.

## GX10 baseline on 15 December 2026

Release `70d4e19` took 156.89 seconds for recognition across 30 takes.
Each style row averages six recordings. Change F1 uses a 150 ms tolerance.

| Style | Exact label | Root | Change F1 | Last second |
| --- | ---: | ---: | ---: | ---: |
| Bossa nova | 42.91% | 89.11% | 59.62% | 19.99% |
| Funk | 35.72% | 70.48% | 52.36% | 33.33% |
| Jazz | 35.88% | 87.58% | 78.20% | 50.00% |
| Rock | 62.53% | 93.57% | 80.50% | 66.67% |
| Singer-songwriter | 49.16% | 98.26% | 82.72% | 33.33% |
| **Mean per recording** | **45.24%** | **87.80%** | **70.68%** | **40.66%** |

Across the full 914 seconds, 129.69 seconds differed only by slash bass,
while 112.81 seconds disagreed on root or chord presence. Among intervals
with matching roots but differing qualities, the largest single discrepancy
was a major triad on the sheet and a predicted major seventh (60.52 seconds).
These totals sum interval durations across tracks. Review the string annotations
for those passages before changing bass or seventh detection.

## Selection and reference quality

We fixed the sample before inference. Sort the 30 distinct accompaniment track
names lexicographically without their player prefixes. Assign player 00 to the
first, 01 to the second and so on, cycling after 05. This gives one take per
track and one per player in each style, covering three progressions at two tempi.
The resulting 30 mono microphone recordings span 914.04 seconds. Neither take
with [known timing errors](https://github.com/marl/GuitarSet/issues/5) is included.
Each selected WAV duration agreed with its JAMS duration within 11 microseconds.

The reference uses the first [chord layer](https://mirdata.readthedocs.io/en/stable/source/mirdata.html#module-mirdata.datasets.guitarset),
the lead sheet given to the player. The importer checks for contiguous coverage,
converts symbols to the app's spelling and rounds timestamps to microseconds.
The second layer infers voicings from note transcriptions and shares the sheet's
roots and boundaries. We exclude it from this comparison.

The sheet is independent of our predictions. A guitarist may anticipate a change,
omit a chord tone, add a seventh or play an inversion. Exact agreement penalises
these differences even when the recogniser follows the performance. Check the
recording before classifying a mismatch as a model error. The same player always
covers the same progression index within each style, so player and progression
effects cannot be separated. These are individual acoustic guitars. Full-band
mixes, vocals and real suspended resolutions still need separate evaluation.
We have not established whether these recordings featured in model training.

## Reproduce on the analysis workstation

Download `annotation.zip` and `audio_mono-mic.zip` from
[GuitarSet 1.1.0](https://zenodo.org/records/3371780) to external storage.
The commands below use the GX10 location and the [analysis environment](../local-analysis.md).
Each script checks its archive against Zenodo's published MD5 before reading it.
Only the selected takes are unpacked, one at a time in temporary storage.
Keep archives, temporary storage and all media outside the checkout.

```sh
data="$HOME/chord-analysis/benchmarks/guitarset"
python3 -B scripts/guitarset.py "$data/annotation.zip" > "$data/rebuilt.json"
diff -u docs/benchmarks/guitarset-references.json "$data/rebuilt.json"

python3 -B scripts/run_chord_benchmark.py \
  --chordotomy "$HOME/.venvs/chord-overlay-analysis/bin/chordotomy" \
  --guitarset "$data/audio_mono-mic.zip" --output "$data/candidate.json"
python3 -B scripts/score_chords.py --guitarset --check "$data/candidate.json"
```

Choose a fresh candidate filename for each run. For a single exported chart use
`pnpm benchmark:chords --guitarset --case 00_BN1-129-Eb_comp chart.json`.

## Attribution

The reference JSON adapts annotations from [GuitarSet v1.1.0](https://doi.org/10.5281/zenodo.3371780)
by Qingyang Xi, Rachel M. Bittner, Johan Pauwels, Xuzhou Ye and Juan P. Bello,
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The changes are selection, formatting, chord notation and time precision as described above.
See also Xi et al., *GuitarSet: A Dataset for Guitar Transcription*, ISMIR 2018.

See the [note-level investigation](guitarset-audit.md) for bass, chord quality and funk timing findings.
