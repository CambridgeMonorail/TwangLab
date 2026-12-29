> **Historical · Reviewed 29 December 2026** · [Archive](../archive.md) · [GuitarSet benchmark](guitarset.md)

# Funk beat alignment investigation

The six GX10 runs reproduced the [saved chords](guitarset-gx10.json) at
`49d3cb3`. The [model beats](funk-beats.json) stayed within 54 ms of all
352 reference beats. The shortest beat lasted about 504 ms. A global beat
tracking error cannot explain the apparent one-beat offsets on these takes.

| Player | Beats | Median absolute error | Maximum | Missed sheet changes | About one beat away | Same root transition |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 00 | 48 | 16.0 ms | 53.7 ms | 3/5 | 2 | 2 |
| 01 | 48 | 10.3 ms | 30.2 ms | 1/5 | 1 | 1 |
| 02 | 64 | 12.1 ms | 35.1 ms | 1/13 | 1 | 0 |
| 03 | 64 | 18.6 ms | 46.5 ms | 5/13 | 3 | 1 |
| 04 | 64 | 17.5 ms | 36.7 ms | 3/15 | 3 | 1 |
| 05 | 64 | 14.1 ms | 32.9 ms | 11/15 | 9 | 3 |

## Why the count changed

The [original audit](guitarset-audit.md) found 18 of 25 misses about one beat
away. The current count is 19 of 24. The [strum recovery](guitarset.md#isolated-strums-on-15-december-2026)
added a matched boundary at 7.314 seconds. Returning to no chord at 11.610
also put a rest edge about one beat before the scheduled change at 12.245.
The number with both roots correct stayed at eight.

Among the other 11 nearby edges, three enter or leave no chord, two keep
the same root, three reach the right root from a different root and three
go to the wrong root. Moving those edges cannot correct both roots.

## Eight changes with matching roots

Times are seconds from the start of each microphone recording. We checked
the individual string note starts within 100 ms of each boundary and reviewed
the surrounding notes where the windows were empty. Sustained notes do not
count as attacks. A matching root pair can still have different voicings.

| Player | Sheet → prediction | String evidence |
| --- | --- | --- |
| 00 | 12.632 → 12.121 | Neither window has attacks. A♭ and E♭ enter about 150 ms after the sheet. |
| 00 | 21.053 → 21.595 | Both windows are empty. The playing includes offbeat attacks between them. |
| 01 | 19.794 → 19.180 | C and G sound again after the predicted change. G, B and D attack together at the sheet boundary. This is the clearest early change. |
| 03 | 8.067 → 7.570 | A, C, E♭ and G attack at the sheet boundary. A, E♭ and G already appear about 260 ms earlier. |
| 04 | 19.286 → 18.762 | Both windows have attacks. G♯ and C are common to both. The earlier window includes F and the later one includes G. |
| 05 | 2.449 → 3.065 | Both fall in a rest. The next group starts around 3.65. |
| 05 | 22.041 → 22.639 | Both fall in a rest. The next group starts around 23.27. |
| 05 | 29.388 → 30.000 | The D, F♯ and A attacks support the predicted time. |

## Decision at `49d3cb3`

Keep the beat grid and chord timing unchanged. On the current six takes,
moving all internal predicted boundaries one nominal beat earlier reduced
mean change F1 from 52.95% to 16.11%. Moving them later gave 9.64%.
Only player 05 benefited from the earlier shift. The simulation discards
shifted boundaries outside the scoring window and uses the existing
one-to-one 150 ms tolerance. It measures timing independently of identity.

A future experiment should test whether the outgoing chord is still played
after a proposed change and the incoming chord first sounds on the next beat.
Use player 01 as a positive case and player 05 at 30.000 as a control.
Check this on new recordings before adopting a timing rule.

## Local correction after the investigation

The adapter now tests a narrower case. An inverted major or minor triad
must be followed immediately by a root-position triad whose root was the
previous bass and perfect fifth. The original change must already be on a
model beat. The next two beat intervals must each be 0.5–0.75 seconds long
and contained in the incoming segment. If another note check edits either
chord, leave its timing alone.

The detector uses the existing mono PCM pass. In 50 ms windows it looks for
a fresh rise within the disputed beat, a quiet interval and a new attack on
the next beat. It compares pitch strengths in half-second windows. The old
root and shared fifth must dominate the incoming third and fifth. The new
attack must support all three incoming notes while the old root recedes.
Only then can the original event move to the next existing beat.

On `01_Funk1-97-C_comp` the C/G → G boundary moved from 19.180 to 19.807,
13 ms after the sheet change. The original grid and all labels were retained.
Root agreement rose from 97.63% to 99.65% and change F1 from 50% to 62.5%.
Exact label agreement edged down from 83.16% to 83.12%. The sheet has C
where the recogniser has C/G. Extending C/G does not earn exact agreement,
and the last 13 ms now overlap the sheet's G. The string attacks support
the later boundary. The rule does not try to infer a new bass.

### Transfer checks

Run the following with the external archives and FFmpeg.

```sh
python3 -B scripts/check_guitarset_boundaries.py "$HOME/chord-analysis/benchmarks/guitarset"
```

Outside the 30 benchmark takes and two known timing issues, 50 recordings
provided 240 sheet transitions with eligible root relationships, qualities
and tempi. The probe bypasses the model inversion requirement to challenge
the audio check directly. It left all 240 on-grid placements unchanged.
It also left eight anticipated placements unchanged. These controls require
all three incoming pitch classes to start within 75 ms of a point a sixteenth
or eighth note before the sheet change.

Of 240 deliberately early placements, only two moved back to the sheet beat.
Both had all incoming triad notes in the string annotations within 100 ms.
They were at 12.245 seconds on `01_Funk3-98-A_comp` and 19.200 seconds on
`01_SS1-100-C#_comp`. Both are the same player as the development example.
The probe informed threshold selection and the artificial offsets need not
match real model errors. Evidence of benefit on other players is still missing.

## Reproduce

Use the [GuitarSet archives and environment](guitarset.md#reproduce-on-the-analysis-workstation).
The offline report reads the annotation archive and the saved grids. Use the
archived charts to reproduce the table above. Pitch
classes use C = 0. Offsets are prediction minus sheet. A near miss must be
outside 150 ms and within 50 ms of one nominal beat in either direction.
The nearest edge diagnostic does not change the benchmark's matching rules.

```sh
data="$HOME/chord-analysis/benchmarks/guitarset"
git show 49d3cb3:docs/benchmarks/guitarset-gx10.json > "$data/before-timing.json"
python3 -B scripts/audit_funk_timing.py --annotations "$data/annotation.zip" --predictions "$data/before-timing.json"
git show 85b5f4f:docs/benchmarks/guitarset-gx10.json > "$data/original.json"
python3 -B scripts/audit_funk_timing.py --annotations "$data/annotation.zip" --predictions "$data/original.json"
```

To rebuild on GX10, choose an unused output path. Capture checks the complete
chord event list before saving each grid. Pair beats by index, excluding one
extra terminal marker within 150 ms of the end on each recording.

```sh
python3 -B scripts/audit_funk_timing.py --capture "$data/audio_mono-mic.zip" \
  --chordotomy "$HOME/.venvs/chord-overlay-analysis/bin/chordotomy" --grids "$data/rebuilt-beats.json"
diff -u docs/benchmarks/funk-beats.json "$data/rebuilt-beats.json"
```
