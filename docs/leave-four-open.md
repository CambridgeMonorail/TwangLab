# Leave Four Open

[Back to documentation](README.md)

[Play-along production guide](play-along-production.md) · [Draft lead and chord scripts](play-along-video-scripts.md) · [Video handoff](#video-handoff)

Use the [lesson chart](fixtures/leave-four-open.json) with `Leave Four Open - No Guitar.mp3` (234.8135 seconds). In Setup, choose the local MP3 as the song and the JSON as chord data. In Playback, select **Play song study**, choose a phrase under **Jump to**, then press play. Use A/B to repeat a passage. Keep the scrolling tab on every pass and unmute the guide at **55%** to reproduce the tested balance. **Present Navigator** gives a clean recording view.

The part is a teaching arrangement for standard tuning. The original full mix contains a separate guitar melody. Keep it as a listening reference. Recheck the sync if you change masters. All times below are relative to the source recording unless labelled as master times.

## Tablet play-along

For the full landscape lesson use `Leave Four Open - Navigator Tablet 02.mp4` with the guide at 55%. The MP4 plays by itself. Keep its matching JSON outside the repository alongside the video. To reproduce it, follow the [offline export guide](export-play-along.md) with the no-guitar backing and [current authored chart](fixtures/leave-four-open.json). Use a fresh output name.

- In the first tablet take the white line disappeared while the opening A was still ringing. In take 02, check D string fret 7 at 0:01.600 and 0:01.900. The hold runs from 0:00.777 to 0:01.969. Seek into the closing A at 3:52.000 and check that the line lasts until 3:52.035.
- Step through the frames at 0:48.867, 0:49.467 and 0:51.267. Each falls just inside a written rest. Look for **Next** until the next attack. At 30 fps some shorter rests fall entirely between frames.
- At 0:57.870, watch E stay common to Am7 and E7. At 1:00.271 the map changes to E, G♯ and B. The cue identifies G♯ as the major third. Listen for the return to A at 1:02.672.
- At 2:14.625, Export 02 asked for frets 8–12 while the map showed 9–13. The prompt also stayed up after the hand moved back. The tablet take names A string fret 12 and adds a return cue at 2:21.823 for G string fret 7. Both landing frames were checked in the corrected MP4.
- Decoding both tablet takes confirmed the fix. Across 7,045 frames, 608 showed a held note whose fret number had scrolled off the left edge. The first take lost the white line in all 608 frames across 59 notes. Take 02 kept it in all 608 and showed **Next** in the three short rests above. The encoded audio hashes matched.
- The tablet export passed format and duration checks at 7,045 frames, 1080p30 and 48 kHz stereo. The detailed 280-note checks below refer to earlier renders. Live layout checks covered widths of 1920, 1024, 800 and 560 pixels. Playing the full video on a physical tablet remains to be evaluated. Can you follow the tab through each shift and glance at the map without losing the beat?

## Landscape playback profile

From the repository root, with Playwright WebKit installed, run the following command. Append `chromium` to check a second engine. Keep the browser machine idle during the run.

```sh
node scripts/profile-navigator.mjs "$HOME/Downloads/Leave Four Open/Leave Four Open - No Guitar.mp3"
```

The script builds a temporary React profiling bundle, imports the entire chart and recording, and presents Navigator in a 1024 × 768 touch viewport with a device pixel ratio of 2. It times two loop wraps from 0.175 to 7.395 seconds (Am7 → E7 → Am7) with the guide muted. The turnaround selects that same loop automatically. Run each comparison with the same recording, browser and machine.

- `panel` and `navigator` count commits of the parent and the scrolling Navigator component respectively. A child can update without rerendering its parent.
- `subtreeMs` sums React Profiler render durations for the whole practice subtree including the video container. It excludes canvas drawing and browser compositing.
- `paints` counts tab canvas redraws. `p95ms` is the 95th percentile interval between redraws. `over33ms` counts gaps longer than one 30 fps frame. The measurements include startup and loop transitions. They cannot identify dropped display frames.

These are desktop browser samples. For a physical tablet check, repeat the same loop in landscape on the device and inspect a browser timeline for long frames. Listen for the return to A on each wrap and check the later E7 position shift at 1:00.271. The offline MP4 bypasses React and cannot measure live playback performance.

### WebKit 26.5 measurements on 18 December 2026

One paired run used the same Mac, recording and landscape viewport before and after moving note timing into Navigator. Each cell shows the earlier value followed by the later value.

| Mode | Speed | Parent commits | Navigator commits | Total React render time (ms) | Tab interval p95 (ms) | Gaps over 33.3 ms |
| --- | --- | --- | --- | --- | --- | --- |
| Open practice | 100% | 64 → 1 | 64 → 64 | 19 → 13 | 18 → 18 | 4 → 8 |
| Open practice | 75% | 83 → 1 | 83 → 82 | 24 → 19 | 18 → 18 | 4 → 3 |
| Turnaround | 100% | 67 → 1 | 67 → 68 | 14 → 13 | 17 → 18 | 0 → 9 |
| Turnaround | 75% | 86 → 1 | 86 → 87 | 26 → 23 | 18 → 18 | 1 → 19 |
| Written study | 100% | 1 → 1 | 18 → 17 | 5 → 8 | 18 → 18 | 5 → 14 |
| Written study | 75% | 1 → 1 | 18 → 18 | 6 → 7 | 18 → 18 | 3 → 13 |

The parent stopped rendering on routine transport ticks. Written studies already used a separate clock for musical cues. The tab still redraws independently. React render time was a small part of each 15–20 second run, and these samples show no clear gain in frame pacing.

A second turnaround comparison ran the updated build first at 75% and second at 100%. The parent again committed once at both speeds. At 75%, the old and new builds recorded 21 and 28 long gaps respectively (p95 of 18 and 20 ms). At full speed they recorded 16 and 20 (p95 of 21 and 22 ms). Both comparisons had more long gaps after the change. Counts also varied widely on the same code. Check a physical tablet trace before drawing conclusions about smoothness or changing the canvas renderer.

### Guide startup

The separate Firefox turnaround checks sometimes froze on Space. A trace entered the Web Audio output latency getter and never returned during media startup. Waiting for the `playing` event alone still reproduced the stall. The guide now measures latency when the audio context is running and refreshes it on context or output changes. The 25 ms scheduler uses the cached delay. A device that changes latency without notifying the browser may need a mute and unmute to refresh the value.

A separate WebKit run with the actual backing and the guide at 55% scheduled the expected three attacks per pass (0.777, 3.183 and 4.988 seconds) over two wraps at both speeds. Each run recorded one panel commit, 18 Navigator commits, 4 ms of React render time, an 18 ms p95 redraw interval and one gap above 33.3 ms. These checks count scheduled voices. Listening on the target tablet is still required to evaluate speaker or Bluetooth delay.

## Render chart verification

In a 1024 × 768 WebKit viewport, load the no-guitar backing and the [authored chart](fixtures/leave-four-open.json). Set playback speed to 75% and guide volume to 55%. Use **Offline video export → Save render chart** while muted, then unmute and save again. The two downloads should report 0% and 55%. For the last check, set 37% and save a fresh copy.

All three downloads matched the original metadata, 94 chords, 382 beats, 18 sections and 280 notes. Only `performance.guidePercent` was added. The first builder test caught a muted save that retained the slider level. The export panel and download now use the same value.

Rendering the 37% copy with `--preview` and no `--guide` override produced a verified 360-frame preview at 30 fps. Its JSON retained the full lesson and reported 37%. Using a value other than the 55% default makes a missing guide setting detectable. Keep 55% for the finished lesson.

## Recovery checks

- A competing JSON created during rendering used to strand the MP4. With the full 280-note chart and no-guitar backing, the exporter preserved the conflicting file and removed its own movie. After moving the conflict, the same output name worked for a 360-frame preview at 55%.
- In the browser, delaying a guide start failure exposed three symptoms. The slider jumped from 55% to 35%, a later retry saved a muted chart, and a reopened study showed a stale error. Check that a failed start keeps 55% while muted, then unmute and save the chart. The saved guide level should be 55%. Closing and reopening the study should restore the practice settings without the old error.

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
