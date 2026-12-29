# Chord model evaluation

[Back to documentation](README.md)

See the [repeatable chord benchmark](benchmarks/README.md) for saved GX10 scores, reference limitations and candidate comparisons.

## Backing-track smoke test

Input is the user-supplied `Dm Pentatonic Backing Track _ Easy Lesson_128k.mp3`. The expected repeating order is Dm, B♭, F, Am. The source SHA-256 is `fdd62392ffe430713994fe48647808853f0f581e9d56fd2a1b2647fec3bf209c`. Use the first 45 seconds of the decoded track for initial comparison and the full track for runtime and consistency. Audio stays outside the repository.

Chord-order agreement on one repeated progression is a smoke test. Before selecting an engine, score duration-weighted chord agreement and boundary error against independently verified timestamps on varied recordings. Record end-to-end runtime and whether model loading and compilation are included.

## Platform findings

| Candidate | Result on the Intel Mac |
| --- | --- |
| chordotomy 0.4.0, model engine | Installation failed. The model extra needs PyTorch 2.4 or newer and pip found no compatible macOS x86-64 distribution for Python 3.13. |
| ChordMini, ChordNet checkpoint | The published setup pins PyTorch 2.9.1. The documented setup is blocked by the same platform constraint. |
| chordotomy 0.4.0, DSP engine | Installed with prebuilt Python wheels in a temporary environment. CPU baseline only. |

The [chordotomy setup](https://github.com/zeikar/chordotomy#quick-start) and [ChordMini dependencies](https://github.com/ptnghia-j/ChordMini/blob/main/requirements.txt) describe the two neural runtimes. See the [PyTorch Intel Mac build announcement](https://dev-discuss.pytorch.org/t/pytorch-macos-x86-builds-deprecation-starting-january-2024/1690). Run the neural comparison on a supported host, with the GX10 as the project's intended target. No engine selection has been made.

## DSP results

- **45-second excerpt.** 11 segments. The roots followed the supplied loop in all 11. Eight labels matched the expected chord quality. All three Dm passages were labelled D major. The first run took 52.86 seconds, including first-use startup and compilation.
- **Full track.** 541.176 seconds of decoded audio produced 128 segments in 47.91 seconds after warm-up, with OpenBLAS set to one thread. The output included 22 D-major and 11 A-major segments, even though the supplied loop calls for minor chords on those roots. The excerpt and full-run timings represent different startup and threading conditions.

### Provisional timing reference

A chroma fit constrained to the user-supplied chord order estimated a first Dm onset at 0.12 seconds and a 4.36-second chord interval. The first two cycles begin at 0.12, 4.48, 8.84, 13.20, 17.56, 21.92, 26.28 and 30.64 seconds. Across the excerpt, the DSP start times differ from this fitted grid by a median of 28 ms and a maximum of 50 ms. These figures describe agreement with a provisional estimate derived from the same audio. Listening verification is still open.

[Importable 45-second DSP preview](fixtures/dm-backing-track-dsp-preview.json). The conversion keeps the detected major/minor qualities and start times and spells A♯ as B♭ for display. Import it with the original track to preview its opening 45 seconds, or pair it with a clip beginning at the original start.

## Overlay smoke test

In local Chromium, importing the preview loaded 11 chords. The app played a temporary WebM containing the excerpt audio, accepted a seek to 14 seconds, and rendered the imported D, B♭, F and Am on the Canvas without an uncaught page error. The explicit **Open playback** button worked. Automatic navigation stayed on Setup after both files loaded. The temporary media is outside the repository.

## GX10 neural comparison

Ran both models on the same decoded 45-second WAV using Python 3.12.3 and PyTorch 2.9.1 CPU on the Linux ARM64 GX10. Both returned the 11 expected chord labels in order, including all three Dm passages.

| Engine | Duration-weighted chord agreement | Median change-time difference | First-run wall time |
| --- | ---: | ---: | ---: |
| chordotomy 0.4.0 with lv-chordia 1.1.0 and Beat This! 1.1.0 | 99.80% | 8 ms | 33.56 s |
| ChordMini ChordNet, checkpoint `2e1d_model_best.pth`, repository commit `aa6e3a8` | 98.55% | 74 ms | 7.00 s |

The accuracy figures use the provisional audio-fitted grid from 0.12 to 45.00 seconds and normalise enharmonic names. The timing statistic uses each internal reference boundary's distance to the nearest predicted start. The first-run figures include model startup and first-use work. Chordotomy also fetched Beat This! weights on that invocation. They are unsuitable for comparing steady-state throughput.

Chordotomy is the first candidate for an integration experiment because it produced the expected progression and already returns beats, chord intervals and model provenance. ChordMini remains a useful comparison for speed and chord quality. This repeated progression provides no evidence about performance across genres or complex harmony.

[Importable neural-model preview](fixtures/dm-backing-track-model-preview.json)

Chromium imported all 11 events from the neural preview, played the same benchmark excerpt, drew Dm, B♭, F and Am on the overlay, and accepted a seek to 14 seconds without an uncaught page error.

On the complete 541.176-second recording, chordotomy took **45.07 seconds** on the GX10 CPU with model weights already cached. It emitted exactly **31 repetitions** of Dm, B♭, F and Am in order, for 124 segments. These full-track results verify progression consistency. Full-track boundary accuracy remains unscored.

[Full-track chord JSON for the original MP3](fixtures/dm-backing-track-model-full.json)

## GELLER – Initial Reaction full-band benchmark

On 13 December 2026, both models analysed the full 280.126-second recording on the GX10 CPU using the same stereo 44.1 kHz PCM extracted from the original MP4. The models ran sequentially in the same environments as the backing-track comparison. Wall time is for each analysis command and includes model startup. The original MP4 and extracted WAV stayed outside the repository.

| Engine | Wall time | Output segments |
| --- | ---: | ---: |
| chordotomy 0.4.0 with lv-chordia 1.1.0 and Beat This! 1.1.0 | 24.33 s | 193 |
| ChordMini ChordNet at `aa6e3a8` | 2.15 s | 188 |

The outputs overlap for 271.72 seconds, about 97% of the recording. Duration-weighted agreement over that shared time was **84.0% on the chord label** and **88.4% on the root**, after normalising enharmonic note names and implied major. In the 3:00–3:45 window, chord label agreement dropped to 77.4% while root agreement was 89.7%. This makes that window a useful target for reviewing chord qualities. No independent chord or timing annotations were available, so accuracy and boundary error remain unscored.

- [Chordotomy chart for TwangLab](fixtures/geller-initial-reaction-chordotomy.json) contains 191 events after adjacent identical display labels are merged.
- [ChordMini prediction intervals](fixtures/geller-initial-reaction-chordmini.json) retain the predicted starts, ends and labels for comparison.

A subsequent integrated-browser session loaded the original MP4 and all 191 chart events, and displayed the overlay. The user reviewed the chordotomy chart at 3:00–3:45 and reported that it looked fine. This is a qualitative acceptance of the passage. Independent chord annotations and exact boundary measurements remain open.

## Final chord recovery

On 15 December 2026 the raw GX10 neural timeline for a synthetic C–F–G–C
progression ended with `N` from 8.220 to 12.000 seconds. Its second choice
was C major. The adapter correctly rendered `N` as no chord. Appending
one, three or five seconds of silence failed to restore the C and also
lost the opening chord. A DSP-only pass recognised the ending but called
the opening F.

The [live regression](../apps/chord-overlay-maker-e2e/src/workstation.spec.ts)
generates four three-second triads in memory at 16 kHz. The MP4 comparison
used the same audio encoded to AAC with a 160×90 black video at 10 fps,
then the service's FFmpeg extraction. The intended last change is at 9 s.

| Input | Original last event | Revised last event | Absolute onset error |
| --- | --- | --- | --- |
| WAV | N.C. at 8.220 s | C at 8.986 s | 14 ms |
| Fragmented MP4 | N.C. at 8.290 s | C at 9.056 s | 56 ms |
| WAV with the last triad replaced by digital silence | N.C. at 8.266 s | N.C. at 8.266 s | 734 ms |

The silence control preserves the label but still enters silence early.
Both musical examples finished in about six seconds each on the staged
GX10 listener, measured by polling once per second.

### Decision rule

The CLI and server share `analyze_recording`. Only a terminal no-chord
segment with a distinct second choice qualifies. DSP must agree with that
choice and the preceding chord, with the preceding start and the new beat
within 100 ms of the neural grid. The correction can extend the previous
chord by at most one beat and must leave another beat for the new chord.
The chart uses the original beat time. Earlier events, metadata, the raw
timeline and stored user corrections remain separate. If DSP fails, times
out or disagrees, the original chart stands.

Replaying the saved Dm excerpt, complete Dm backing track and GELLER
neural timelines triggered no changes. These are regression controls.
They provide no independent estimate of accuracy on real endings. The
next useful evaluation is a set of independently timed final changes,
fades, rests and sustained chords from different recordings.

## Checking proposed sevenths

The production adapter considers root-position major and minor triads lasting
at least 1.5 seconds. The model's second choice must retain the root and
third, adding only a minor or major seventh. This excludes changes to the
third, existing sevenths, inversions and unrelated alternatives.

For each candidate, the adapter checks up to 24 half-second frames of
4 kHz mono audio. A Hann window and Goertzel power estimate test the target
pitch in three octaves. The peak must be at least nine times as powerful
as both adjacent semitones. Each frame contributes at most one vote.
The normal thresholds are 5% of frame power and 60% of sampled frames.
For a seventh already recognised in two separate runs in the original
timeline, the thresholds are 0.05% and one third of frames to accommodate
quiet accompaniment. Both paths require at least three votes across the two
halves. Corrections do not become evidence for further corrections.

These thresholds are empirical. A recurring melody note can still resemble
a seventh, and a quiet or short voicing can be missed. Keep the [benchmark
controls](benchmarks/README.md) and check new real recordings before
relaxing them. Timing, beat data and existing saved edits are unchanged.

## Distinguishing major and minor thirds

The neural model offered both Em7 and E7 at two different points in the
A-minor blues. Both passages contain G and G♯. A root or key alone cannot
distinguish them. The analyser only considers alternatives from the original
model with the same root and the same seventh. It skips inversions and
segments shorter than 1.5 seconds. A confirmed seventh extension takes priority
so a segment cannot acquire both a new third and a new seventh in one pass.

A normal third change uses the strong sustained-note test (5% frame power,
60% coverage). The proposed third must beat the original third by a factor
of nine in power across the three checked octaves. Checking only neighbouring
frequencies within one octave caused a false switch in a mixed-third control.

For a minor seventh with a dominant seventh alternative immediately followed
by a minor chord a perfect fourth above, the analyser also checks the first
1.5 seconds for a doubled major third. Two consecutive half-second windows
at a 250 ms hop must share two octaves where the major third reaches 0.2%
of frame power and beats the minor third by a factor of three. The combined
major-third power must also exceed the combined minor-third power by that
factor. This lets a later melody note disagree with the initial voicing.
The interval and thresholds are heuristics. The [benchmark](benchmarks/README.md)
records the result and limitations.

## Suspended resolutions

The model called the whole four-second Dsus4–D passage D major. It also
suggested Dsus4 for Dsus2–D and plain D. The analyser therefore uses a
same-root suspension alternative to trigger an audio check. It only
examines root-position major or minor segments between three and six seconds.

Each half-second frame must show the root and fifth plus a distinct second,
minor third, major third or fourth. The middle note must have at least 5%
of frame power and nine times the power of its closest competitor among
those choices. The check requires at least three frames of a second or fourth
followed by three or more frames of the model's third. One ambiguous frame
may straddle the change. Silence, a brief passing note, a competing third
throughout, or a missing beat leaves the segment unsplit.

A confirmed suspension starts at the original onset. The original triad
returns on the nearest existing beat within 150 ms of the estimated change.
The beat grid remains unchanged. This recovers one resolution inside an
otherwise merged segment. Short ornaments, unresolved suspensions and
several changes within one segment are outside this check.

## Fifth inversions

The [GuitarSet audit](benchmarks/guitarset-audit.md) found repeated E/B
predictions even with E2 sustained below B2. The adapter can now remove a
slash fifth while preserving the model's chord quality, event time and beats.
This uses the existing optional PCM pass and its deadline. It never adds a
bass note or changes a seventh in the bass. The separate check for a
[third in the bass](#first-inversions-on-triads) uses the same PCM pass.

The check considers major and minor triads, major and minor sevenths and
dominant sevenths lasting at least 1.5 seconds. It only considers roots E,
F, F♯, G and G♯ in octave 2. For these roots the next lower fifth is below
a standard guitar's E2. At A2 and above a quiet low string is easier to miss.
An earlier broader test would have removed 9 of 177 annotated inversions,
including two Am/E passages with sustained low E.

For each sampled half-second frame, reject the correction if either lower
fifth (5 or 17 semitones below the tested root) has power at least 0.02%
of the frame energy. Require the root to exceed both adjacent semitones
by a factor of nine in power. A root with at least 5% of the frame energy
qualifies directly. A weaker root needs at least 0.1% and an octave with at
least 0.5%. The octave alone never suffices. Require at least three qualifying
frames covering at least 60% of the sample and spanning both halves.
These are empirical thresholds. A filtered bass instrument, nonstandard tuning
or a very short bass attack between frames can still mislead the check.

### First inversions on triads

For a major triad with its major third in the bass or a minor triad with
its minor third in the bass, check for a sustained low root over the same
E2–G♯2 range and minimum 1.5 seconds. Keep the slash if any sampled frame
is silent or has less than 0.1% power at the root. Apply the same 0.02%
veto to both the lower fifth and the predicted third in the two registers
below the root. This protects a brief low bass note in a mix.

A quiet low string can ring after its octave fades. Count root separation
and octave support independently. Each needs at least three frames and
60% coverage. For separation, require three times the power of each
adjacent semitone and hits in both halves. For support, require either
5% root power or 0.5% octave power. These thresholds come from the
[GuitarSet passages](benchmarks/guitarset.md#third-in-the-bass) and need
further testing on other instruments.

### Replaying documented inversions

With the [GuitarSet archives](benchmarks/guitarset.md) outside the checkout
and FFmpeg available, run the following from the repository root.

```sh
python3 -B scripts/check_guitarset_inversions.py "$HOME/chord-analysis/benchmarks/guitarset"
```

This constructs model-like segments from the performed chord layer on the
148 remaining accompaniment takes after excluding the benchmark and both
known timing issues. Of 177 plain fifth inversions of supported qualities
lasting at least 1.5 seconds, 51 passed the root filter and none were removed.
Of 31 first inversions on major or minor triads of the same minimum length,
13 passed the filter and none were removed. The script fails if it removes
an inversion or either group lacks eligible segments.
This isolates the correction stage. It cannot measure the neural engine's
inversion recall. The broader experiment informed the root filter, so this
set now serves as a regression control. Test other instruments and full mixes
before broadening the rule.
