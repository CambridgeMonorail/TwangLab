# Export a Navigator song study for TwangLabStudio

[Back to documentation](README.md)

Use this for a complete, teacher-written guitar or bass part with synchronised tab. For a chord-only video, an improvised Navigator route or a slowed practice loop, use the [recording view](recording.md#record-a-play-along). See the [production guide](play-along-production.md) for lesson design and the [pilot checks](leave-four-open.md#what-the-render-checks-proved) for a worked example.

If you have only chord timings, [write a study](navigator-song-study.md) first. For tablet practice, play the finished MP4 directly. The map, cues and mix are embedded. The [matching JSON](navigator-song-study.md#which-json-should-i-keep) is useful for a later edit.

For [bass practice](bass-production.md#check-the-handoff), export both passes against the same [saved stereo backing](bass-production.md#build-a-practice-mix). Pass that WAV to `--audio`. The preview mix and its recorded part level are session settings and do not travel in the chart. Muting the guide only silences the synthesised part. Check the white outline around low E on the guided pass and verify that the player-only mix leaves room for the instrument.

## Prepare once

From the repository root, install the project dependencies with `pnpm install` and the local rendering browser with `pnpm exec playwright install chromium`. Install FFmpeg with libx264 and ffprobe (on macOS with Homebrew, `brew install ffmpeg`). Check `ffmpeg -version` and `ffprobe -version`. If installed elsewhere, set `FFMPEG` and `FFPROBE` to absolute executable paths. The command also looks in `~/.local/share/twanglab/video-tools/bin` after checking the system path. Keep these tools updated and use trusted local recordings. The renderer runs locally without the app server, microphone, screen recorder or Studio.

## Export each song

1. In TwangLab, load the exact backing and a [chart with a study](fixtures/leave-four-open.json). Remove any competing lead before aligning the part. Keep the original timing, including the opening silence and fade.
2. Open **Playback → Play song study**. Listen through a shift and a rest at practice speed and full speed. Set the guide level, then choose **Offline video export → Save render chart**. This downloads JSON with the current chords, study and guide setting. Muting saves 0%. Use the original backing file separately.
3. In the project folder, substitute your two file paths below. A study JSON you already have also works.

```sh
backing="$HOME/Downloads/My Song/Backing.wav"
chart="$HOME/Downloads/my-song-study.json"
pnpm export:play-along --audio "$backing" --chart "$chart" --preview
```

4. Check the first 12 seconds for title, cue length, legibility, entry and mix. If the first phrase starts later, check that passage in Playback and the full export. Run again without the preview flag.

```sh
pnpm export:play-along --audio "$backing" --chart "$chart" \
  --output "$HOME/Downloads/My Song/Performance 01.mp4"
```

- Without `--output`, the command names the files beside the backing. Preview and full exports have different names. Pick a fresh name for each take. Neither the MP4 nor its matching JSON may already exist.
- Use `--guide 55` to override the saved level or `--guide 0` for backing alone. Charts without a saved level default to 55%. The guide uses the same picked-string model as Navigator. Browser playback volume and device latency compensation do not affect the file.
- The full render runs once at 100% from source time zero through the decoded ending. It ignores loop points, seek position and playback speed. It always shows the song title from metadata or the backing filename.
- Keep inputs containing media and all output outside the checkout. Choose an existing local folder that supports hard links. Allow about 46 MB per minute for temporary PCM plus space for the movie. The renderer removes temporary files on normal completion or a handled failure.

## Check the guide and picture

The command uses the same guide level for sound and picture. An explicit `--guide` overrides the saved `performance.guidePercent`. Without either setting the level is 55%.

| Effective level | What to look for in the MP4 |
| --- | --- |
| Above zero | **Now** identifies the sounding guide note. The white fretboard ring and tab outline follow the attack and hold, then clear on release. |
| Zero | **Your turn** stays in the header. **Play** gives the written string and fret. Gold targets, duration lines, scrolling tab and the white playhead keep time without a sounding ring or active fret outline. |

Both passes show **Next** during a rest when a note follows. Interactive practice still highlights the written part with the guide muted so you can follow it on screen. Check the exported MP4 and its own JSON before handoff. Older muted movies need a fresh export for the new cues.

For a quick review, compare the same phrase with and without the guide. Listen for the backing in both. Check the first attack, a held note, the release and a rest. For a player-only pass, remove any competing recorded part from the backing separately.

## Hand off the pair

Import the MP4 with its embedded stereo mix. Keep the same-named JSON beside it. It includes the normalised full chart and a `performance` object with the filename, preview flag, frame and sample counts, rates, guide percentage, common gain and first beat and note in recording seconds. Even previews retain the complete chart. Check `preview` is false before editing.

The video is 1920 × 1080, 16:9, 30 fps, H.264 High, Rec. 709, with 48 kHz AAC stereo. The command checks both stream starts, frame count, format and duration agreement within one frame. In Studio, add the teaching intro, one count-in and the reusable outro. Align the count-in to the first downbeat after checking the grid for a pickup. Choose the section cues that start meaningful chapters and add the performance start offset. A short coaching cue may only last one beat. Keep the original mix attached and avoid layering a second backing or guide. Check the first attack, a late shift, final release and chapter times in the finished edit.

## Diagnose and verify

- A chord chart alone cannot specify fingering or timing. Supply the [study fields](chord-data-schema.json) with one note at a time, numbered from string 1 high E through 6 low E. Fix overlaps, truncated notes and out-of-range cues against the recording. A file of the wrong take can pass duration checks.
- If the disk fills while publishing the JSON, free up space and check the output folder. If both output names are free, rerun the same command. If either file remains, use a new output name to protect the existing take.
- If another file claims the JSON name during export, TwangLab tries to remove its own newly published MP4 and leaves the competing file alone. Choose another output name or move the conflict before retrying. After an interruption, check for both files before sharing a take.
- If guide audio fails to start, clear **Mute guide tone** to retry at your chosen volume. Confirm the level under **Offline video export** before saving the chart.
- A long title that cannot fit at a readable size stops the render. Shorten the title and try a fresh take. Check long chord symbols in the preview as they shrink to fit.
- [The command](../scripts/export-play-along.mjs) uses decoded sample count to compute the frame count, rounded up. [The offline renderer](../apps/chord-overlay-maker/src/app/utils/offlineStudy.ts) draws at frame index divided by 30 using the shared harmony map, tab painter and cue lookup. It schedules guitar audio at 48 kHz in six-second blocks, including earlier notes and room tails across boundaries.
- Run `node scripts/required-export.mjs` with the same tools to encode a temporary synthetic study. It checks saved level, mute override, sustain across a block boundary, frame rounding, overwrite protection and recovery from competing writes and a simulated full disk. CI runs this test too. Run `pnpm validate` for the regular project checks.
- After each lesson, [record useful discoveries](play-along-production.md#learn-from-every-lesson) while the timings and review feedback are still available.
