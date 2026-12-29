# GuitarSet acoustic guitar benchmark

[Back to documentation](../README.md)

Run `pnpm benchmark:chords --guitarset` to compare the [saved GX10 predictions](guitarset-gx10.json)
with the [instructed chords](guitarset-references.json) offline. Keep this report
separate from the [ten development cases](README.md). The same [metrics](README.md#reading-the-metrics)
and per-case regression limits apply. The summary gives each recording equal weight.

## Third in the bass

Compared with `effdad6`, two F/A predictions became F. The performed
chord layer places F in the bass in both passages. The string annotations
also show why the correction needs to tolerate a short change of note.

| Take | Interval (s) | F2 lowest (s) | Exact agreement before → after |
| --- | ---: | ---: | ---: |
| `04_SS3-84-Bb_comp` | 42.887–45.708 | 2.74 | 65.25% → 71.42% |
| `05_SS3-98-C_comp` | 9.822–12.237 | 2.21 | 91.81% → 97.98% |

On the second take A2 was briefly lowest for 0.064 seconds. On the first
take the two earlier F/A passages kept their slash chords because F2
was intermittent. The final window ended one 4 kHz sample beyond the
decoded audio. The shared frame reader now pads up to two whole samples
with silence to cover millisecond rounding. Larger gaps and incomplete
16-bit samples still abort the optional evidence pass.

Across 30 takes, bass-only disagreement with the sheet fell from 92.94
to 87.70 seconds. Mean exact agreement rose from 48.43% to 48.84% and
last-second agreement from 44.00% to 47.33%. Root agreement (87.97%)
and change F1 (71.87%) held steady. These passages informed the
[low-root check](../model-evaluation.md#first-inversions-on-triads).
The [separate replay](../model-evaluation.md#replaying-documented-inversions)
covers only 13 eligible first inversions, so broader reliability remains
uncertain.

## Local timing update on 15 December 2026

The [boundary check](funk-timing.md#local-correction-after-the-investigation)
moved G from 19.180 to 19.807 seconds on `01_Funk1-97-C_comp`. The other
39 benchmark cases kept identical chord events. Compared with `340585f`,
mean root agreement rose from 87.90% to 87.97% and mean change F1 from
71.46% to 71.87%. Mean exact agreement rounds to 48.43% in both runs.
On the affected take it declined by 0.044 percentage points because
the preceding C/G still differs from the supplied C.

## Isolated strums on 15 December 2026

Compared with `40be9d3`, only `05_Funk3-98-A_comp` changed across the 40
cases. Inside the 4.876–13.444 second no-chord segment the adapter recovered
F♯m7 at 6.711–7.314 and D at 11.006–11.610. The performed layer agrees with
both. The sheet calls for F♯m, which limits the exact label gain. A rootless
C♯m9 voicing around 9.17 remains unlabelled. Its notes also suggest other roots.

| Metric | Take before | Take after | 30-take mean before | Mean after |
| --- | ---: | ---: | ---: | ---: |
| Exact label | 15.77% | 17.31% | 48.38% | 48.43% |
| Root | 43.77% | 46.85% | 87.80% | 87.90% |
| Change F1 | 20.00% | 23.53% | 71.34% | 71.46% |

Across the suite, no-chord time overlapping multiple annotated pitch classes
fell from 2.84 to 1.76 seconds. This measures overlap with played notes.
The sheet measures scheduled harmony even during rests. The target passage
informed development and still has low agreement.

The adapter checks explicit internal no-chord spans of 3–16 seconds with
adjacent voiced segments and aligned beats 0.5–1 second apart. For each
interior beat it compares the first half-second of audio with each neighbour.
It needs 16 times the energy, three strong distinct pitch classes and a
complete major or minor triad or root-position minor seventh supported by
the model's vocabulary for the recording or the gap. It restores one beat
and returns to no chord. It leaves the opening and ending alone.

### Additional strum check

With the external archives and FFmpeg, run the following from the checkout.

```sh
python3 -B scripts/check_guitarset_strums.py "$HOME/chord-analysis/benchmarks/guitarset"
```

The check treats whole takes as gaps and allows all major and minor triads
without revealing their chord annotations. It uses the dataset beat grid.
Across 4,785 eligible beats from 85 other accompaniment recordings it found
two A♭ attacks and one B♭m. Each chord's pitches appeared in the string notes
during its half-second window. This stresses the audio filter separately
from model segmentation. Three detections cannot establish general recall.

## Fifth inversion update on 15 December 2026

The [low-root check](../model-evaluation.md#fifth-inversions) removed 11 slash
fifths across six recordings. All event times, roots and chord qualities stayed
the same. None of the four metrics fell on any take. All ten development
cases retained identical chord events.

| Mean per recording | Before | After |
| --- | ---: | ---: |
| Exact label | 45.24% | 48.38% |
| Root | 87.80% | 87.80% |
| Change F1 | 70.68% | 71.34% |
| Last second | 40.66% | 44.00% |

On `01_SS1-68-E_comp`, E/B became E at 5.271, 21.177 and 35.294 seconds.
Exact agreement rose from 41.56% to 95.72%. Repeated labels collapse during
scoring, so removing a slash can improve change F1 without moving a boundary.

Bass-only disagreement fell from 129.69 to 92.33 seconds. The root was the
most frequent lowest pitch in all 11 changed segments. Within the corrected
bass-only intervals, the annotations still had the fifth lowest for 1.59
seconds. A single label cannot represent every movement within a segment.
These recordings informed development. Use the [separate inversion replay](../model-evaluation.md#replaying-documented-inversions)
to guard against removing documented fifths.

## Original GX10 baseline at `85b5f4f`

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

See the [funk timing investigation](funk-timing.md) for the beat grid, note attacks and shift experiment.
