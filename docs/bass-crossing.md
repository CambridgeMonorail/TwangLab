# Bass Crossing

[Back to song studies](navigator-song-study.md)

This original two-bar exercise uses all four strings. Download the [written chart](fixtures/bass-crossing.json) and use a four-second click at 120 BPM, starting on beat one. A silent four-second WAV also works with the guide enabled.

1. Load the audio and chart in **Setup**. Choose **Playback → Play song study** and clear **Mute guide tone**.
2. At zero, choose **Set A**. Jump to **Return from G**, choose **Set B**, then **Loop**. Jump to **Climb from low E**, choose **75%** and press **Play**.
3. Follow the bottom line first. Play open E, second fret on A, open D and second fret on D. Release before the repeat. Try full speed.
4. Turn off the loop. Land on open G at two seconds, then descend through D and B. Save the render chart for [offline export](export-play-along.md). The movie plays both bars at original speed.

For a complete recording, follow the [bass production guide](bass-production.md).

## Review notes

The pitch check follows E1, B1, D2, E2, G2, D2, B1. The first three notes outline Em7 and the return outlines G. The ascent stays within two frets. The MP4 test uses a synthetic backing to check the guide and checks the low E, the gap before G and the G attack.

In the player trial the first bar was already looped at 75%. The player found the fret boxes too tall and heard the audio slightly ahead of the tab. Independent loop setup remains untested. Four rows stretched the boxes, so they now fit the numerals while retaining the original type size.

In a local Chromium trace, an in-loop highlight lagged estimated guide output by up to 123 ms. The text timer could wake while the tab waited for an animation frame. Repainting both on written boundaries brought the observed gap to 5–16 ms across 75% and full speed in the repeat run. These are canvas draw calls against browser output timestamps. Physical speaker and display latency remain unmeasured. Check the return to low E separately from the notes inside the loop.

## Compare suggested positions

The reference for the fingering check is the original exercise used in the player trial above. Starting from pitch, attack and duration alone, the mapper matched all seven written positions. The ascent stays within frets 0–2 and every string change moves one row. No position edits were needed to match the played chart. The earlier feedback concerned timing and marker height. It did not record a timed fingering edit or rate the feel of each shift.

To repeat the check, run `pnpm exec vitest run --config apps/chord-overlay-maker/vite.config.ts bassFingering`. The test also locks the second note to E fret 7 and the fifth to D fret 5. These alternatives exercise the controls. The first introduces a two-string jump to open D. Try the default and the locked versions at 75% and full speed, then note the awkward transition and time from unlocking it to a comfortable repeat.

In an offline MP4 check, the playhead showed the locked 7 on E at 0.500 s and 5 on D at 2.000 s. The matching JSON retained both positions.

## Chart compatibility

The only addition is optional `study.instrument`. Omission preserves six-string guitar. Use `"bass"` for standard bass. String 1 is G2, 2 is D2, 3 is A1 and 4 is E1. Frets 0–24 add semitones to sounding pitch. Never infer the instrument from string numbers. Older builds can ignore the field and play the wrong octave, so use a bass-aware release.

The [editor](https://github.com/CambridgeMonorail/TwangLab/issues/145) and [stem transcription](https://github.com/CambridgeMonorail/TwangLab/issues/77) should emit the same reviewed monophonic notes in recording seconds. Keep the field through render-chart round trips. Include this fixture and legacy guitar files in the [versioning work](https://github.com/CambridgeMonorail/TwangLab/issues/56).
