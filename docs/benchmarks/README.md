# Chord recognition benchmark

[Back to documentation](../README.md)

Run `pnpm benchmark:chords` from the repository root to score the [saved GX10 predictions](gx10.json).
This reads JSON locally and requires Python 3.12 or later. The same report is available
with `python3 -B scripts/score_chords.py`. No audio, tunnel or model is needed for scoring.

Run `pnpm benchmark:chords --guitarset` for the separate [30-recording acoustic guitar benchmark](guitarset.md).

## Recognition edit planning · 15 December 2026

We ran fresh inference on GX10 for `2de8023` and the edit planning refactor
with the same installed chordotomy 0.4.0 model and separate temporary directories.
For the two suites we used `run_chord_benchmark.py` and captured the chart
and beats returned by `analyze_recording` before the runner discarded metadata
and beats. We compared ordered events before scoring, excluding elapsed time.

| Inputs | Events per revision | Changed events |
| --- | ---: | ---: |
| 10 development cases | 70 | 0 |
| 30 GuitarSet recordings | 456 | 0 |
| Three full recordings listed below | 447 | 0 |
| Additional Talking Out Loud mix | 126 | 0 |

All 4,431 beat timestamps and all chart metadata matched across the 44 inputs.
The three full charts also matched the earlier exports. To reproduce the
128-event Talking Out Loud result, use the **LANDR Warm-Medium** master of
the Stomp & Holler Mix (WAV SHA-256
`2cd964bf2819e962c543a3d35d690b5aa362900f9cc39caaa292e90440de1b46`).
The WAV without the LANDR mastering produced 126 events on both revisions.

## Full-recording comparison on 15 December 2026

We ran the same three complete recordings through the GX10 command-line
adapter at `70d4e19` and `4f607aa`. Both used the same installed chordotomy
executable and model weights. Each run used a fresh temporary directory.
We compared the parsed JSON exports before any merging of repeated labels.

| Recording | Chord events per run | Changed events |
| --- | ---: | ---: |
| GELLER – Initial Reaction | 194 | 0 |
| Talking Out Loud (Stomp & Holler Mix) | 128 | 0 |
| D minor backing track | 125 | 0 |

All labels, timestamps and exported metadata matched across the two full
mixes and the backing track. This checks that the inversion, isolated strum
and boundary changes preserved these outputs. These songs lack independent
full-length reference charts, so the comparison cannot establish accuracy.
The recordings remain outside the repository.

## Seventh recognition on 15 December 2026

The previous predictions are preserved in Git
at `39d2869:docs/benchmarks/gx10.json`. Release `ce583a6` improved two cases.

- The generated F progression went from 49.69% to **99.69%** label agreement.
  Its final F became Fmaj7 at 5.991 seconds.
- The A-minor blues chorus went from 49.92% to **91.61%**. Am became Am7
  at 7.198 and 19.180 seconds. A third correction at 35.991 seconds lies
  outside the scored chorus. That release still predicted Em7 where the
  chart calls for E7 at 31.208 seconds.

The other eight cases retained identical events. No sevenths were added in a
separate check of 124 eligible segments from the complete Dm recording and
31 from GELLER using their saved model timelines. The new thresholds were
developed on this corpus. Test on independently annotated performances
before drawing broader conclusions.

## Major and minor thirds on 15 December 2026

The [third check](../model-evaluation.md#distinguishing-major-and-minor-thirds)
in `fac9ed4` changed one event across the ten cases compared with
`84d594f:docs/benchmarks/gx10.json`. It identified E7 at 31.184 seconds,
24 ms before the chart boundary. The earlier Em7 at 23.986 seconds remained
unchanged. Agreement on the scored blues chorus rose from 91.61% to **99.92%**.
The staged HTTP service also processed the complete 13-minute MP4 in
about 70 seconds. Its first chorus returned Em7 at 23.986, E7 at 31.208 and
Am7 at 33.599 seconds. Later turnarounds varied and remain unscored.

This passage was used during development. The score describes agreement with
this chart and cannot establish general accuracy.

The quality check left all 124 eligible Dm and 58 eligible GELLER segments
unchanged when replayed against the full recordings and stored neural timelines.
Neither control has independently verified timestamps for the whole recording.

## Suspended resolutions on 15 December 2026

Compared with `6933a75:docs/benchmarks/gx10.json`, release `70d4e19`
recovered Dsus4 at 3.994 s resolving to D at 5.991 s. Label agreement
on the generated G progression rose from 79.56% to **99.47%** and change
F1 from 75.00% to 88.89%. The extra 23 ms opening transition still counts
against F1. All nine other cases retained identical chord events.

The staged GX10 listener also distinguished a generated Dsus2 resolving
to D from an ordinary held D. The quality pass left the stored Dm and
GELLER timelines unchanged across 124 and 69 eligible segments respectively.
These controls do not establish recall on real suspended passages.
See the [decision rule](../model-evaluation.md#suspended-resolutions).

## Baseline on 15 December 2026

Recognition took 46.094 seconds summed over ten cases, including model startup
for each case, the optional DSP ending check and the extra audio pass for
eligible seventh, third and suspension candidates.
Audio generation, video extraction, networking and scoring are excluded.
The GX10 ran Python 3.12.3, chordotomy 0.4.0, lv-chordia 1.1.0, beat-this 1.1.0
and CPU PyTorch 2.9.1. The report keeps cases separate because their references
have different levels of certainty.

| Case | Label | Root | Change F1 | Last second |
| --- | ---: | ---: | ---: | ---: |
| C major cadence | 99.58% | 99.58% | 85.71% | 100% |
| C major into silence | 68.81% | 68.81% | 33.33% | 100% |
| D major rock progression | 99.47% | 99.47% | 88.89% | 100% |
| E♭ major pop progression | 99.47% | 99.47% | 88.89% | 100% |
| A blues dominant sevenths | 95.43% | 95.43% | 72.73% | 100% |
| F major jazz progression | 99.69% | 99.69% | 80.00% | 100% |
| E minor fade | 99.49% | 99.49% | 85.71% | 100% |
| G major suspension | 99.47% | 99.56% | 88.89% | 100% |
| D minor excerpt, fitted grid | 99.80% | 99.80% | 100% | 100% |
| A minor blues, supplied chart | 99.92% | 99.92% | 100.00% | 100% |

### Reference quality

- **Generated** cases use exact chord schedules, sine tones and simple volume envelopes.
  Style names describe the progressions. These examples cannot establish accuracy on
  recorded bands, instruments or genres. The rest case misses the opening C and enters
  silence 734 ms early despite a correct final second.
- **Dm excerpt** uses the original 45-second decoded WAV. The [provisional grid](../model-evaluation.md#provisional-timing-reference)
  starts at 0.120 seconds with 4.360-second intervals. The chord order was supplied,
  while boundary times were fitted to the audio.
- **Am blues** uses the first 45 seconds of the original MP4 audio. Only the
  [first chorus](../fixtures/a-minor-blues-first-chorus.json) from 4.807 up to 33.599
  seconds counts. The supplied chart establishes the symbols. Beat estimates from the
  recogniser establish the timestamps, limiting independent timing conclusions.
- The GELLER charts are predictions from two engines. Neither supplies an independent
  reference. Keep new source media outside the checkout and record how each reference
  was verified before including it.

### Reading the metrics

The scorer partitions the reference window at every predicted and reference change.
Label and root scores are fractions of time in agreement. Label includes quality and
slash bass. Enharmonic spellings and explicit or implicit major are equivalent.
Root ignores quality and bass. An explicit no-chord event is a scored label.
Missing predictions before the first event score as unknown. The final event
continues to the end of the window. Ending is label agreement over its final second.

Change F1 pairs changes in time order, once each, within 150 ms regardless of label.
Repeated identical labels are collapsed. The start and end of the window are excluded.
A predicted transition from silence to C at 23 ms counts as an extra change if the
reference starts directly on C. F1 is twice the matched count divided by the combined
change count, or 100% if both are empty.

## Compare a candidate

From a checkout on the GX10 with the [analysis environment](../local-analysis.md)
and FFmpeg available, supply the original recordings as local paths. The runner checks
their SHA-256 values before inference. It uses fresh temporary directories and writes
only predictions and timings to the requested new file.

```sh
python3 -B scripts/run_chord_benchmark.py \
  --chordotomy "$HOME/.venvs/chord-overlay-analysis/bin/chordotomy" \
  --dm-excerpt "$DM_EXCERPT_WAV" --am-blues "$BLUES_MP4" \
  --output "$HOME/chord-candidate.json"
python3 -B scripts/score_chords.py --check "$HOME/chord-candidate.json"
```

Without either recording, omit both input flags and pass `--synthetic-only` with
`--check`. To score one exported TwangLab chart, use its matching case name.

```sh
pnpm benchmark:chords --case dm-excerpt docs/fixtures/dm-backing-track-dsp-preview.json
```

The provisional comparison fails on a drop **greater than one percentage point**
on any metric for any case. Exit 1 indicates a score regression. Missing required
cases produce exit 2. Timing is reported separately and does not gate a run.
Inspect the per-case events before accepting an intentional trade-off. Preserve
the previous predictions in version control and document any reference changes.

CI runs the offline tests through `pnpm test:analysis`, including known scores,
window boundaries, enharmonic labels and a deliberately broken ending. Run fresh
inference whenever recognition logic, model dependencies or weights change.
