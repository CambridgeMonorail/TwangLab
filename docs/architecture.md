# Where does my recording go?

**Playback, chart import and editing keep your recording in the browser.** Choose **Analyse chords** or **Analyse again** and TwangLab sends the whole file and its name to the configured analysis host. Check the [configuration](configuration.md) before analysing private material.

![Setup loads a recording into the browser. The editor shares the song with the local library and playback. Optional analysis receives the file. Optional offline rendering uses a saved chart and separate audio.](recording-flow.svg)

## Follow an imported chart

1. **Setup.** [The browser entry point](../apps/chord-overlay-maker/src/main.tsx) mounts [the app](../apps/chord-overlay-maker/src/app/app.tsx). In [Setup](../apps/chord-overlay-maker/src/app/components/SetupView.tsx), choose a recording and the [Leave Four Open chart](fixtures/leave-four-open.json). The player gets a temporary object URL for the file. [decodeChart](../apps/chord-overlay-maker/src/app/utils/validation.ts) checks the JSON and sorts the events. The [active song](../apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx) now has chords and a written study. No analysis service is involved.
2. **Playback.** Choose **Play song study**, then jump to **Shift • Same E on G string 9**. The [playback clock](../apps/chord-overlay-maker/src/app/context/playbackClock.ts) follows the media element. The [overlay](../apps/chord-overlay-maker/src/app/components/ChordOverlay.tsx) and [Navigator](../apps/chord-overlay-maker/src/app/components/PracticeNavigator.tsx) follow that same time. Without a written study, Navigator can [generate a practice line](../apps/chord-overlay-maker/src/app/utils/practiceNavigator.ts).
3. **Check the result.** At 58 seconds Navigator shows Am7 leading to E7. At 61 seconds it highlights G♯ as the major third of E7. The [browser test](../apps/chord-overlay-maker-e2e/src/song-library.spec.ts) uses silent synthetic audio to check this transition without a source recording.

## Follow an analysed recording

1. **Send the file.** For an MP4, **Analyse chords** [posts the original video](../apps/chord-overlay-maker/src/app/utils/requestAnalysis.ts) to `/api/chord-analysis` and polls for the job by ID. The [Vite proxy](../apps/chord-overlay-maker/vite.config.ts) uses `CHORD_ANALYSIS_TARGET` in development and preview. Its default, `http://127.0.0.1:8765`, can also be the local end of an [SSH tunnel to a workstation](local-analysis.md). A static deployment needs its own proxy for this route.
2. **Extract and analyse.** The [Python service](../scripts/analysis_server.py) uses a temporary directory on the analysis host. FFmpeg extracts the audio there. [The analyser](../scripts/analyze_audio.py) predicts chords and beats. Temporary files are cleaned up when the job exits normally. Recent results remain in server memory. Stopping browser polling may leave the job running.
3. **Review and save.** The browser validates the returned chart, saves the analysis locally and opens the [editor](../apps/chord-overlay-maker/src/app/components/editor/EditorView.tsx). In the [verified A-minor blues example](roadmap-2026-12.md#verified-a-minor-blues-turnaround-correction), the prediction at 31.208 seconds was Em7. Changing it to E7 and choosing **Save Changes** kept E7 active after reopening and reanalysis. **Latest analysis** still showed the new Em7 prediction.

## What survives a reload?

Import alone loads a chart into memory. Keep the original JSON. After editing, choose **Save Changes** to store the revised chart. Successful analysis and changes to practice settings such as speed or loop can also store the recording locally.

The [song library](../apps/chord-overlay-maker/src/app/utils/songLibrary.ts) stores the actual file in IndexedDB alongside predictions, corrections and practice settings. It belongs to one browser profile and origin. Switching ports can make the library appear empty. Clearing site data can erase it. Keep the original recording and a separate chart export.

## Optional offline video

For a [written study](navigator-song-study.md), open **Offline video export** and choose **Save render chart**. The [download](../apps/chord-overlay-maker/src/app/utils/dataExport.ts) contains JSON including the guide level. Supply the audio separately to [pnpm export:play-along](export-play-along.md). The [local export script](../scripts/export-play-along.mjs) uses [study rendering code](../apps/chord-overlay-maker/src/app/utils/offlineStudy.ts), Chromium and FFmpeg to write an MP4 and matching JSON. Keep both outside the repository. Export does not publish to GitHub Pages.

For public lessons, embedded video and support information, see [#43, privacy and support](https://github.com/CambridgeMonorail/TwangLab/issues/43).
