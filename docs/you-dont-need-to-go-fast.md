# You Don’t Need to Go Fast · bass practice

[Production guide](bass-production.md) · [Player feedback](https://github.com/CambridgeMonorail/TwangLab/issues/174#issuecomment-8256879920)

Practise holding the groove through the rests. Use standard four-string tuning. Start with the recorded bass at 75%, then play the part yourself at full speed.

## Play through the song

Use the same bass study with each local recording. **Listen** plays the reference. **Guided** brings the recorded bass forward. **Your turn** keeps the guitar and the rest of the band while removing the bass stem. Leave the synthetic guide muted for all three.

| Practice clock | What to listen for |
| --- | --- |
| 0:00 | Count four clicks. Let the band enter before you play. |
| 0:05.57 | Start on open A. The empty tab during the count-in is intentional. |
| 0:20–0:22 | Drop from open G to fret three on low E. Keep the following walk-up even. |
| 3:53.52–4:06.56 | Leave the 13-second gap empty. Follow the band back in on open D. |
| 4:22 | Play A and B flat before dropping to G. |
| 4:51.47 | Hold the last C until 4:57.25 and let the recording fade. |

## What changed during production

The rehearsal WAV ended about 26 seconds early. The full take matched the approved v4 performance at the beginning, middle and end. Its first band beat falls 185 ms after recording zero. Adding 3.015 seconds to the audio and chart placed that beat at 3.2 seconds, after four clicks at 75 BPM.

The supplied bass MIDI needed about 190 ms of alignment **before** adding the count-in. Comparing it with the isolated stem exposed a short overlapping event, five doubled octaves at the end and three pitch corrections, including the passing notes at 4:22. Adjusting attacks and releases against the recording left 160 notes with fixed string and fret positions.

## What the player heard

The bassist initially heard the audio ahead of the tab. On four attacks near 0:21, the active position changed 3–17 ms after the written time in browser tests. That comparison only measured the browser clock. The bassist preferred **60 ms earlier** and reported that both guided practice and the full-speed bass-free pass felt good. No further corrections were requested.

Use [Tab timing](navigator-song-study.md#adjust-tab-timing) for this adjustment. Keep it separate from MIDI alignment so another player can use the same chart with their own display setting.

## Checks and handoff

The two practice mixes have identical count-ins and durations of 297.95 seconds. The chart has 18 section cues, no overlapping notes and a final release inside both fades. Browser checks covered reduced and full speed, the ending and the low E marker at phone width. The player review did not measure residual bleed or individually certify every pitch.

Keep the reference, both practice mixes and the shared chart together outside Git. TwangLabStudio handles finished video packages. For [batch export planning](https://github.com/CambridgeMonorail/TwangLab/issues/70), the pilot did not separately time hands-on preparation and repairs. No offline video export was timed. Measure those steps separately on the next run.
