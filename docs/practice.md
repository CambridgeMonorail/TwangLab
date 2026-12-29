# Practise with a recording

[Documentation](README.md) · [Back to TwangLab](../README.md)

## Open a recording

[Start the app](quick-start.md). In **Setup**, choose **Song File** and select **Open playback** to practise by ear. To follow chord changes, load a chart before opening playback.

![TwangLab on first launch with the Setup tab selected, recording and chord chart uploads, and an empty song library](screenshots/launch.png)

## Practise a passage with A/B looping

1. Open a recording in **Playback**. You can loop audio or video without a chart. For beat snapping, load a song study with beat markers or [analyse the recording](#automatic-chord-analysis).
2. Seek to the start of the passage and select **Set A**. Seek to the end and select **Set B**.
3. If beats are available, select **Snap to beats** to move A and B to the nearest usable pair of beats. A written study takes precedence over detected beats. For an unmetered study (`"beats": []`), set the loop points by ear.
4. Turn on **Loop**, then play. Playback returns to A when it reaches B.

Use **Speed** to practise at 50%, 75% or 90%, or return to 100%. The player uses the browser’s pitch correction, and the chord overlay follows the recording’s playback clock at every speed.

The library saves the markers, loop on/off setting, and playback speed with the song. Wait for **Saved** before reloading. If a save fails, your current settings still work and you can retry the write. Use **Loop** to turn repetition off while keeping the markers, or **Clear loop** to remove them.

## Reopen a saved song

Return to **Setup** in the same browser profile at the same address. In **Song library**, select **Open** for the saved song. Check the speed and loop markers in **Playback**.

If the library looks empty, check the host and port first. Clearing browser site data can remove saved work. Keep the original recording and an exported JSON copy of your edits. To move to another device, load both files there.

## Add a chart or tab

- <a name="import-a-chord-chart"></a>[Import a chord chart](charts.md#import-a-chord-chart)
- <a name="review-and-save-a-chart"></a>[Review and save a chart](charts.md#review-and-save-a-chart)
- <a name="practise-with-navigator"></a>[Practise with Navigator](navigator.md#practise-with-navigator)
- <a name="play-the-a-minor-turnaround"></a>[Play the A minor turnaround](navigator.md#play-the-a-minor-turnaround)
- <a name="play-by-ear"></a>[Play by ear](navigator.md#play-by-ear)
- <a name="take-turns-over-the-same-chords"></a>[Take turns over the same chords](navigator.md#take-turns-over-the-same-chords)

## Automatic chord analysis

Selecting **Analyse chords** sends the recording to the configured analysis service. The service accepts MP4, MP3, WAV, FLAC and OGG files up to 128 MiB. For an MP4, the workstation uses FFmpeg to extract the first audio track and the app plays the original video with the generated chart. Start the workstation service and SSH tunnel using the [local analysis guide](local-analysis.md), then start the app with `pnpm serve`.

1. In **Setup**, select your recording under **Song File**.
2. Select **Analyse chords** and wait for the workstation. The app opens the **Editor** with the resulting chart.
3. Correct chord labels or timestamps, then use **Save Changes** to keep the edited chart. **Export JSON** creates a portable copy.

![Chord Editor showing the Dm change at 15 seconds, neighbouring chords and song settings for After Hours in A minor](screenshots/editor.png)

Open an analysed song again from **Song library** in Setup. The library keeps the recording and charts in browser storage for this app address. To update the predictions, reopen the saved song, return to Setup, and select **Analyse again**. The Editor keeps your saved chart and shows the fresh predictions under **Latest analysis**.

Analysis can fill in Chordotomy’s estimated key and a BPM calculated from the beat timestamps. A saved key or BPM takes precedence when reanalysing.

[Configure the analysis endpoint](configuration.md#app-and-analysis).
