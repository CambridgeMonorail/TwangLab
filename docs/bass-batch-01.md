# Checking a bass draft for fast moves

[Production guide](bass-production.md) · [Preparation batch](https://github.com/CambridgeMonorail/TwangLab/issues/188)

The next local draft after the first two songs exposed a trade-off. Staying near the nut made the fretting hand travel less, but the picking hand had to cross more strings. Compare both hands before settling on a position. The take inventory and review media stay local.

## What changed

The first beat was 146 ms into the recording. Adding 2.854 seconds put it at the end of four clicks at 80 BPM. The supplied MIDI had a different origin. Strong attacks in five windows suggested shifts of 170–180 ms later. We applied 175 ms to MIDI before adding the same count-in. We kept the measured beat map through the slowing ending. The player's display adjustment stays separate.

The source had 287 attacks. One repeated note-on and five weak or doubled events left 281 notes in the draft. A sustained note produced high partials that looked like extra attacks. Seven pitch edits and three octave changes remain provisional. Check the quiet fill around 0:49 and the passing notes around 1:35 by ear. These times include the count-in at full speed.

## Compare both hands

Use the same pitches, attacks and releases for both routes. Here a fast move means attacks less than 400 ms apart. A reach means at least three frets between two fretted notes. A skip crosses at least one unused string. Outer-string moves are a subset of skips.

| Four-string route | Highest fret | Fast reaches | Fast skips | G to low E or back |
| --- | ---: | ---: | ---: | ---: |
| Initial suggestion | 12 | 18 | 22 | 1 |
| Upper responses on the G string | 3 | 0 | 40 | 3 |

Twenty positions changed. Play the returns at 1:18, 3:16 and 3:22 at 75% and full speed. The outer strings are only 183–188 ms apart at full speed. Check muting, comfort and whether the player can keep the pulse. Revisit individual positions if the skips disrupt the groove. Player review is pending.

## Evidence and limits

- The counted reference, guided pass and bass-free band each have 10,300,613 stereo frames at 44.1 kHz. The count-ins match. Subtracting the band from the guided mix recovered the scaled isolated bass to within one 16-bit sample step. Listen for leakage in the other stems separately.
- The last release is at 232.864 seconds, inside the 233.574-second backing. Phone-width browser checks covered the opening, three returns and the final rest with both practice mixes.
- On one local run, mixing and writing the three WAVs took 5.20 seconds. Reapplying the prepared repair list took about 4 ms. Assigning positions, targets and validating the chart took about 11 ms. These are processing times. They exclude listening, deciding corrections and player review.
- The [160-note pilot](you-dont-need-to-go-fast.md) passed a player check. Neither run timed hands-on repairs separately. No manual speedup or accuracy improvement can be inferred. For the next comparison, time setup and repairs separately on matched passages, then record missed notes, false flags and player-requested changes for each route.
