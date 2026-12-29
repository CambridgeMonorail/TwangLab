> **Historical · Reviewed 29 December 2026** · [Archive](../archive.md) · [GuitarSet benchmark](guitarset.md)

# GuitarSet error investigation, 15 December 2026

We compared the [30 predictions](guitarset.md) saved at `85b5f4f` with the performed chord
layer and six string transcriptions from the same GuitarSet 1.1.0 archive.
No recognition or scoring rules changed. Reproduce the per-take and pooled
statistics from the checkout using the [external archive](guitarset.md#reproduce-on-the-analysis-workstation).

```sh
data="$HOME/chord-analysis/benchmarks/guitarset"
git show 85b5f4f:docs/benchmarks/guitarset-gx10.json > "$data/before-inversions.json"
python3 -B scripts/audit_guitarset.py "$data/annotation.zip" --predictions "$data/before-inversions.json"
python3 -B scripts/audit_guitarset.py "$data/annotation.zip"
```

The audit partitions time at sheet, prediction and note edges. Each instant
counts once, even for overlapping strings. MIDI pitches are rounded to the
nearest semitone. The performed layer summarises a whole chord, derives from
the same notes and inherits sheet roots and timing. It cannot independently
validate roots or timing. A missing annotated note can reflect articulation,
a rest or transcription loss. All durations below are seconds.

## Inversions are the clearest target

Across 129.69 seconds with matching root and quality but a slash bass, the
lowest active pitch was the root for 81.92, the predicted bass for 16.72 and
another pitch for 20.33. No notes were active for 10.72. The performed layer
agreed with the predicted bass for 18.03 seconds across the entire group.

In `01_SS1-68-E_comp`, the raw model repeatedly gave E/B, including
5.271–14.095. The performed annotation gives root-position E. Across this
take the root was lowest for 22.78 of 24.70 disputed seconds. Preserve
counterexamples such as `04_Funk3-112-C#_comp` at 10.728, where the predicted
C#maj7/G# agrees with the performed fifth in the bass.

Before changing inversion handling, assemble paired tests for persistent
root bass and real inversions. Check multi-instrument passages separately
because the lowest guitar note need not be the band's bass.

## Many seventh disagreements reflect the performance

The middle column measures time with the diagnostic pitch sounding.
The last column uses the exact performed quality ignoring bass. An extended
voicing such as a ninth can contain the pitch without matching that label.

| Sheet → prediction | Total | Pitch present | Literal performed quality |
| --- | ---: | ---: | ---: |
| Major → major seventh | 60.52 | 31.78 major seventh | 47.15 maj7 |
| Major → dominant seventh | 41.45 | 18.60 minor seventh | 14.72 dominant 7 |
| Minor → minor seventh | 37.58 | 17.58 minor seventh | 27.60 min7 |
| Dominant seventh → major | 51.87 | 4.51 minor seventh | 10.83 dominant 7 |
| Minor → major | 45.79 | 0.92 minor third | 6.50 minor |

The five contrasts are the most common of 265.81 seconds with matching
root and differing quality. A major third sounded for only 3.52 seconds of
the minor → major group. In `02_Funk2-108-Eb_comp` the opening G#m was
played with G# and D# alone. The model gave G# major. Neither third is
established. In `03_Rock2-85-F_comp` the two closing F minor passages also
have root-and-fifth annotations. Separate ambiguous voicings from confirmed
third errors before adjusting quality thresholds.

## Funk has several failure modes

| Player | Root agreement | Matched / sheet changes | Predicted changes | Within 50 ms of one beat early / late |
| --- | ---: | ---: | ---: | ---: |
| 00 | 87.3% | 2 / 5 | 9 | 1 / 1 |
| 01 | 97.6% | 4 / 5 | 11 | 1 / 0 |
| 02 | 91.7% | 12 / 13 | 15 | 0 / 1 |
| 03 | 26.4% | 8 / 13 | 15 | 1 / 2 |
| 04 | 76.1% | 12 / 15 | 18 | 2 / 1 |
| 05 | 43.8% | 3 / 15 | 15 | 0 / 8 |

Of 66 sheet changes, 41 matched within 150 ms. For 18 of the remaining
25 the nearest predicted change was about one beat away, in both directions
across the sample. Nearest changes ignore label and can be reused for this
diagnostic. They do not prove a beat tracking error. Check note attacks and
the raw beat grid before trying a timing correction.

- **Player 01** has extra C ↔ C/G changes. Counting only root transitions
  raises change F1 from 50.0% to 72.7%.
- **Player 03** has 23.73 seconds of root disagreement. At 2.554 the model
  gives Am7b5 during a rootless F9. The annotated A, C, E♭ and G also spell
  Am7b5. Context matters even when the notes fit.
- **Player 05** accounts for 13.47 of 15.18 predicted no-chord seconds
  across all 30 recordings. From 4.876 to 13.444 the model reports no chord.
  There are 17 string onsets in this interval, with notes active for 1.85
  seconds and multiple pitch classes for 1.63. Sparse playing is real here.
  Test short strums and actual rests together before filling any gaps.

A direct GX10 rerun of chordotomy's model engine on the E/B example and
funk players 02–05 reproduced the cited predictions before app processing.
The long gap was an explicit N segment. The cause inside the model remains
unverified. Preserve the original baseline for comparisons and reserve new
performances for independent validation after tuning.
