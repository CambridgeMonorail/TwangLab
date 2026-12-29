# Troubleshoot your first session

If **Setup** opens, choose **Play demo**. Hearing the ten-second loop tells you the player works with generated audio. If you just want to practise, [open a recording and loop a passage](practice.md) or [import a chart](charts.md). You can edit chords and use Navigator without an analysis worker, FFmpeg or Playwright.

[Installation](#installation-and-ports) · [Playback](#playback) · [Saved songs](#saved-songs) · [Analysis](#automatic-analysis) · [Video export](#video-export) · [Get help](#get-help)

## Installation and ports

Run commands in the TwangLab folder containing `pnpm-lock.yaml`.

| What happened | Check | Try this |
| --- | --- | --- |
| Install fails or the terminal cannot find pnpm | Run `node --version` and `pnpm --version`. Expect Node 24 and the version in [packageManager](../package.json). | [Set up the pinned tools](development.md#before-installing), reopen the terminal and run `pnpm install --frozen-lockfile`. Keep the lockfile intact. |
| Vite warns about a missing cached ProjectGraph | Does Setup open at the address printed by `pnpm serve`? | If it opens, continue. To build the cache, stop your own server with Ctrl+C, run `pnpm exec nx show projects` and start it again. |
| The page will not open or port 4200 is busy | Check that the terminal is still running and compare its URL with your bookmark. | Use the printed address. If the server cannot start, try `pnpm serve --port 4201`. Leave other processes running. A different port opens a separate library. |

## Playback

**The demo plays but my file is silent or the video is blank.** Open the file directly in the same browser and check the tab and device volume. A file extension such as MP4 can contain different codecs. If the browser cannot decode it, try a browser that plays the original or make an audio-only copy for practice.

With [FFmpeg](#video-export) on your path, run this in a folder outside the checkout. Replace the input name with yours. The command keeps the original and refuses to overwrite an existing copy.

```sh
ffmpeg -n -i "My song.mp4" -vn -c:a pcm_s16le "practice.wav"
```

**The song plays but there are no chords.** Check **Chord Data** in Setup. A recording alone gives you playback and looping. [Import a matching JSON chart](charts.md#import-a-chord-chart) and check the loaded chord count before opening playback. If a chart is rejected, check for duplicate times and blank names.

## Saved songs

**My library looks empty.** Before clearing anything, check the browser profile and the original address, including scheme, host and port. For example, `localhost:4200`, `127.0.0.1:4200` and the preview on `localhost:4300` have separate storage. Return to the original address and [reopen the song](practice.md#reopen-a-saved-song). Clearing site data can erase the library. If it was erased, load your original recording and exported JSON together.

**A save failed.** Keep the tab open. In Editor choose **Export JSON** to keep a copy of the chart. Keep the recording separately. Check free disk space and whether the browser allows site storage. Free space elsewhere if needed, use the retry button and wait for save confirmation before reloading. For future sessions use a regular browser profile.

## Automatic analysis

**The workstation is unavailable.** Check connectivity without sending a recording. With the default [configuration](configuration.md), run these commands in a second terminal. Substitute your actual app port and local listener port if different.

```sh
curl -i http://127.0.0.1:8765/api/chord-analysis/status
curl -i http://localhost:4200/api/chord-analysis/status
```

- **Both return 404 with “Analysis job not found.”** The listener and proxy are reachable. The probe asks for a nonexistent job. It does not run the model.
- **The first connection fails.** Check the worker terminal or [restore the tunnel](local-analysis.md#analyse-from-the-browser). Reuse an existing listener. If you have no worker, skip analysis and import a chart.
- **Only the second fails or returns HTML.** Check the app address and `CHORD_ANALYSIS_TARGET`, then restart your Vite server. A static deployment needs a proxy for this route.

**The job fails after connecting.** Check for MP3, WAV, FLAC, OGG or MP4 up to 128 MiB. Check the worker log for missing chordotomy or FFmpeg on the analysis host. Follow the [worker setup](local-analysis.md) there. Only retry with a trusted target. [Analysis sends the whole file and filename](architecture.md), including video for MP4.

## Video export

Browser practice still works if these tools are missing. For offline rendering, run the checks from the project root.

| Symptom | Check | Recovery |
| --- | --- | --- |
| FFmpeg or ffprobe missing, or unknown encoder | Run `ffmpeg -version`, `ffprobe -version` and look for `libx264` in `ffmpeg -encoders`. For tools outside your path, use their full paths. | [Install the video tools](export-play-along.md#prepare-once) with libx264 support or set `FFMPEG` and `FFPROBE` to the executable paths in the export terminal. |
| Playwright says the browser executable is missing | Check whether the error names Chromium, Firefox or WebKit. | For export run `pnpm exec playwright install chromium` after installing project dependencies. For the [full browser tests](testing.md), use `pnpm exec playwright install`. |
| Export rejects the chart | Check for **Play song study** and a written part in the JSON. | [Prepare a study](navigator-song-study.md) and choose **Offline video export → Save render chart**. For chords alone use [recording view](recording.md#record-a-play-along). |

**The export stopped or says the output exists.** Check for both the MP4 and its matching JSON. Preserve any existing files. A lone file is an incomplete handoff. Check available space and choose a writable local folder outside the checkout that supports hard links. Allow about 46 MB per minute for temporary audio plus space for the movie. Run a [12-second preview](export-play-along.md#export-each-song) with a fresh output name. Once it plays, render the full take under another new name and confirm both files exist and the JSON says `preview: false`.

## Get help

[Search existing issues](https://github.com/CambridgeMonorail/TwangLab/issues) or [report a public bug](https://github.com/CambridgeMonorail/TwangLab/issues/new). Include your operating system, browser version, the step that failed, what you expected and the exact error with personal details removed. Mention whether the demo works. Leave out recordings, private charts, credentials and personal file paths.

**Security concern?** Keep the details private. Check [TwangLab Security](https://github.com/CambridgeMonorail/TwangLab/security) for a policy or **Report a vulnerability**. If neither appears, [ask for a security contact](https://github.com/CambridgeMonorail/TwangLab/issues/new?title=How%20can%20I%20contact%20the%20maintainers%20privately%3F) with just that question. This request is public. Wait for a private channel before sending any details. See [GitHub’s private reporting instructions](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately).

Follow [#42 for reporting options](https://github.com/CambridgeMonorail/TwangLab/issues/42) and [#43 for privacy and support information](https://github.com/CambridgeMonorail/TwangLab/issues/43). Both discussions are public.
