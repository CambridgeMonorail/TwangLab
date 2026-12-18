# Leave Four Open

[Play-along production guide](play-along-production.md) · [Draft lead and chord scripts](play-along-video-scripts.md) · [Video handoff](#video-handoff)

Use the [lesson chart](fixtures/leave-four-open.json) with `Leave Four Open - No Guitar.mp3` (234.8135 seconds). In Setup, choose the local MP3 as the song and the JSON as chord data. In Playback, select **Play song study**, choose a phrase under **Jump to**, then press play. Use A/B to repeat a passage. Keep the scrolling tab on every pass and unmute the guide at **55%** to reproduce the tested balance. **Present Navigator** gives a clean recording view.

The part is a teaching arrangement for standard tuning. The original full mix contains a separate guitar melody. Keep it as a listening reference. Recheck the sync if you change masters. All times below are relative to the source recording unless labelled as master times.

## Tablet play-along

For the full landscape lesson use `Leave Four Open - Navigator Tablet.mp4` with the guide at 55%. The MP4 plays by itself. Keep its matching JSON outside the repository alongside the video. To reproduce it, follow the [offline export guide](export-play-along.md) with the no-guitar backing and [current authored chart](fixtures/leave-four-open.json). Use a fresh output name.

- At 0:57.870, watch E stay common to Am7 and E7. At 1:00.271 the map changes to E, G♯ and B. The cue identifies G♯ as the major third. Listen for the return to A at 1:02.672.
- At 2:14.625, Export 02 asked for frets 8–12 while the map showed 9–13. The prompt also stayed up after the hand moved back. The tablet take names A string fret 12 and adds a return cue at 2:21.823 for G string fret 7. Both landing frames were checked in the corrected MP4.
- The tablet export passed format and duration checks at 7,045 frames, 1080p30 and 48 kHz stereo. The detailed 280-note checks below refer to earlier renders. Live layout checks covered widths of 1920, 1024, 800 and 560 pixels. Playing the full video on a physical tablet remains to be evaluated. Can you follow the tab through each shift and glance at the map without losing the beat?

## First lesson

Choose **Shift • Same E on G string 9**. Loop **0:57.870 to 1:05.074** using **Snap to beats**. Try 75% and then 100%. Count four beats to each bar. Play the gold notes as destinations. The D between C and E lets you hear the difference between a passing note and a landing.

| Chord | Play | Where |
| --- | --- | --- |
| Am7 | A on one, C on two, D on the “and”, E on three. Rest on four. | D7, G5, G7, B5 |
| E7 | Find the same E on another string. Play E, G♯, B. | G9, B9, high e7 |
| Am7 | Land on high A, then walk down G, E, D, C, A. | high e5, B8, B5, G7, G5, D7 |

A minor pentatonic gives A C D E G. The Am triad sits inside it. G♯ and B come from the E major triad over E7. For a direct G♯–A resolution, try the end of the phrase just before 0:53.07.

- At 1:36.266, wait through the first eighth note and enter on the “and”.
- At 2:02.62, play D, F♯, F. Follow the change from D7/F♯ to Dm7/F by moving one fret on the B string.
- At 2:14.625, play the opening A C D E shape again on A12, D10, D12 and G9.
- At 2:33.820, keep A and C in place. Compare F on B6 with E on B5 as Fmaj7 moves to Am7.
- At 3:43.430, follow G, F♯, F and E on the B string before landing on A.

## Recording notes

The chart estimates 100 BPM in 4/4 with a small timing drift. The beat grid follows percussion attacks interpolated between measured anchors, with separate times for the slowing ending. Bass motion and sustained upper pitches in the stereo mix suggest an Am7–E7 centre, D7/F♯ and Dm7/F colours and an extended Fmaj7–Am7 passage. The ending is reduced to F/G, D7/F♯, Dm7/F, E7 and Asus2. The F versus F♯ near 1:05, F♯m7 versus a D inversion near 1:24, implied harmony under the exposed vocal around 3:07 and Cmaj7/E near 3:24 are tentative. The last sonority has no clear third.

### Recorded lead excerpt

These approximate pitches come from listening and checking spectral peaks in the full mix. Accompaniment overlaps the lead, especially near 0:59.22. The fret choices above are for the lesson. The recording does not uniquely identify a fingering.

| Seconds | Likely line |
| --- | --- |
| 58.02–59.22 | A3, C4, D4, probably E4 with C4 underneath |
| 60.12–61.91 | E♭4 moving into E4, G♯4, B4 |
| 61.92–62.67 | Brief upper D5/E5 figure resolving to A4 |
| 63.50–64.92 | G4, E4, D4, C4, A3, possible F♯3 pickup |

The practice line simplifies the timing and skips the high flourish. The remaining sections use newly written melodic exercises. Keep the MP3 and any alternate mixes outside source control. Keep the source, generation date and commercial-use permissions with the production files before releasing a video.

## What changed during the pilot

### Give the written guitar part its own space

The full mix sounded like two pieces of music competing even though the guide was muted and only one player was active. Suno supplied nine aligned MP3 stems. The single guitar stem contained both lead and rhythm parts. We removed it entirely, retained the teaching lyrics and reduced prominent keyboard passages. The optional guide could then play exactly the pitches in the tab.

These are the pilot's **linear gain multipliers** before summing the aligned stems. They are starting points for reconstructing this mix only.

| Drums | Bass | Keyboard | Vocals | Backing vocals | Percussion | Brass | Woodwinds | Guitar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0.42 | 0.64 | 0.68 | 0.38 | 0.26 | 0.50 | 0.18 | 0.18 | 0 |

Multiply the keyboard again by 0.70 from 43–57 s and 0.45 from 152–172 s. The original mixer normalised the weighted sum, then multiplied by 3.24, the sum of the weights. Use equivalent gain once. The stereo backing peaked at about −6.2 dBFS. The full stem sum matched the original timing at 5, 58, 120 and 210 s. Preserve leading silence and check new stems independently.

The first guide was a plain tone. A picked electric-string model, clean amp, short room sound and light vibrato on holds blended better with the song. Keep the guide adjustable for practice. The performance render used 0.55 guide gain and a common 1.14 gain on the combined backing and guide.

### Separate pitch, timing and preview

At 158.776 s the old prompt showed the next high E string note due at 159.221 s. The B string note at 158.621 s was still ringing. A short fixed preview window made the display look early. Waiting for a canvas frame alone could also leave the text late.

Navigator now distinguishes **Now** from **Next**. Gold identifies a chord target. A white outline and sustain line identify the sounding note. The cue follows recording time at note, release, chord and section boundaries. The audio scheduler allows for browser-reported output delay.

On the integrated browser retest, the high E string prompt changed between samples at 159.213 and 159.230 s. This bounds the observed text change against the media clock. Speaker latency and a direct Chrome comparison remain unmeasured. The player accepted the loop at full speed. Recheck the very first attack after a wrap, where we observed a brief display discontinuity. The full performance has no loop.

## Video handoff

Reviewed 18 December 2026. The app chart contains **94 chord events, 382 beat markers, 18 sections and 280 notes**. The first downbeat is at **0.175 s**. The player enters on beat two at **0.777 s** with A on the D string at fret 7. The final A starts at 229.235 s. Preserve the remaining decay.

| Asset | Actual contents |
| --- | --- |
| `Leave Four Open - TwangLab Play Along 1080p30.mp4` | Uninterrupted 100% performance with guide and backing embedded. 7,045 frames, 234.833 s. No count-in, intro or outro. |
| `Leave Four Open - Fretboard Navigator - TwangLab v3.mp4` | Approved Studio edit. 9,194 frames, 306.467 s including the teaching introduction, count-in and 15-second outro. |

Both files are 1920 × 1080, 16:9, constant 30 fps H.264 with 48 kHz stereo AAC. Use the performance file for a new edit. Adding the backing or guide a second time would double the audio.

### What made the introduction useful

The short draft left two questions unanswered. What does gold mean, and what chord should I be hearing? The approved edit first played the opening four bars on electric piano, making the bass and chord tones audible. Am7 → E7 → Am7 → D7/F♯ describes only the opening. It then demonstrated the bar at source **29.048 s**. Gold A, C and E are in the chord. D connects C and E. Beat four stays open. Give the listening instruction first and let the example play without speech. Finish with the physical starting position and a single count-in.

The final introduction ran longer than the draft because of those demonstrations. Its duration is specific to this lesson. The reusable outro asks what helped and what to learn next. The companion chord play-along remains a proposal.

### Keep the two timelines distinct

At 100 BPM, a beat takes 0.6 seconds or 18 frames at 30 fps. In v3 the performance starts at frame **1,699**. For an event in the performance, add `1699 / 30` seconds to its source time. Use the actual edit offset for future videos.

| Event | Source seconds | v3 master seconds |
| --- | ---: | ---: |
| First of four clicks | — | 54.408 |
| Performance frame zero | 0 | 56.633 |
| First downbeat | 0.175 | 56.808 |
| First guide attack | 0.777 | 57.410 |
| Shift phrase begins on Am7 | 57.870 | 114.503 |
| E7 arrives | 60.271 | 116.904 |
| Outro begins | End of video | 291.467 |

Calculate the first click as the master downbeat minus four beats. The visual count overlaps the first five frames of the performance. Keep the lead-in intact and time clicks on the audio sample clock. Recalculate chapter markers after any intro change.

### What the render checks proved

The pilot used a one-off offline render. The following checks refer to that original performance.

- Decoded all 7,045 frames. At the first frame on or after each attack, all 280 highlights matched the expected string and target colour.
- Checked the isolated guide against each expected pitch, allowing a louder octave harmonic. All 280 attacks passed. This verifies the written part, not the original solo or the tentative chord analysis.
- Compared the decoded mix with the guide after accounting for the backing and gain at about 0.78, 57.87, 115.43, 159.22, 209.02 and 229.24 s. The correlation peaks showed no sample offset at those points.
- For the Studio handoff, verify the cut through the first several notes, the shift and the ending. Keep chapter timings paired with the chosen edit. The [earlier short capture test](navigator-play-along-verification.md) covers a different backing and exercise.

### Repeating the export on 18 December 2026

The [reusable renderer](export-play-along.md) now shares Navigator's tab drawing, cue lookup and guitar model. With the no-guitar MP3, [study chart](fixtures/leave-four-open.json) and 55% guide, the new take `Leave Four Open - Navigator Export 01.mp4` used a common gain of 1.14. It left the approved edit and original performance intact.

- The backing decoded to 11,271,048 stereo sample frames at 48 kHz (234.8135 s). Rounding up gave 7,045 video frames. Preserve the difference between the first beat at 0.175 s and the first note at 0.777 s when placing the count-in.
- Decoded all frames and checked the first frame on or after every attack. All 280 highlights matched the string and target colour. After subtracting the backing from the gain-adjusted decoded mix, all 280 pitch checks passed.
- Against the pilot's isolated guide, the six correlation checks above peaked within three samples (0.063 ms). This checks alignment at those points. The new take has not been substituted into the approved Studio edit.
