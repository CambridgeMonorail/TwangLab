# Practise with a recording

[Documentation](README.md) · [Back to TwangLab](../README.md)

**Launch**

Choose a recording and optionally load a chord chart. Reopen saved songs from **Song library** in Setup.

![TwangLab on first launch with the Setup tab selected, recording and chord chart uploads, and an empty song library](screenshots/launch.png)

## Automatic chord analysis

Selecting **Analyse chords** sends the recording to the configured analysis service. The service accepts MP4, MP3, WAV, FLAC and OGG files up to 128 MiB. For an MP4, the workstation uses FFmpeg to extract the first audio track and the app plays the original video with the generated chart. Start the workstation service and SSH tunnel using the [local analysis guide](local-analysis.md), then start the app with `pnpm serve`.

1. In **Setup**, select your recording under **Song File**.
2. Select **Analyse chords** and wait for the workstation. The app opens the **Editor** with the resulting chart.
3. Correct chord labels or timestamps, then use **Save Changes** to keep the edited chart. **Export JSON** creates a portable copy.

![Chord Editor showing the Dm change at 15 seconds, neighbouring chords and song settings for After Hours in A minor](screenshots/editor.png)

Open an analysed song again from **Song library** in Setup. The library keeps the recording and charts in browser storage for this app address. To update the predictions, reopen the saved song, return to Setup, and select **Analyse again**. The Editor keeps your saved chart and shows the fresh predictions under **Latest analysis**.

Analysis can fill in Chordotomy’s estimated key and a BPM calculated from the beat timestamps. A saved key or BPM takes precedence when reanalysing.

The Vite development and preview servers forward `/api/chord-analysis` to `http://127.0.0.1:8765` by default. To use another endpoint, set `CHORD_ANALYSIS_TARGET` before starting Vite. A separately hosted build needs a same-origin proxy for that path.

## Practise a passage with A/B looping

1. Open a recording in **Playback**. You can loop audio or video without a chart. For beat snapping, load a song study with beat markers or [analyse the recording](#automatic-chord-analysis).
2. Seek to the start of the passage and select **Set A**. Seek to the end and select **Set B**.
3. Select **Snap to beats** to move A and B to the nearest usable pair of beats. A written study takes precedence over detected beats. For an unmetered study (`"beats": []`), set the loop points by ear.
4. Turn on **Loop**, then play. Playback returns to A when it reaches B.

Use **Speed** to practise at 50%, 75% or 90%, or return to 100%. The player uses the browser’s pitch correction, and the chord overlay follows the recording’s playback clock at every speed.

The library saves the markers, loop on/off setting, and playback speed with the song. Wait for **Saved** before reloading. If a save fails, your current settings still work and you can retry the write. Use **Loop** to turn repetition off while keeping the markers, or **Clear loop** to remove them.

## Practise with Navigator

For a full-song lesson, [watch Leave Four Open](https://cambridgemonorail.github.io/TwangLab/lessons/leave-four-open/index.html). If you have the matching 3:55 MP3, load it with the [Leave Four Open chart](fixtures/leave-four-open.json) in the local app. The repository includes the chart only. Choose **Play song study** in Playback to follow the written part. [Lesson notes and loop points](leave-four-open.md) cover pentatonic runs, triads and position changes.

1. Open a recording with a chord chart and switch to **Playback**.
2. Select **Show practice fretboard**, then enable **Show Navigator practice tab**.
3. Choose **Connect chords**, **Follow roots**, or **Follow triads** and play along with the scrolling guitar tab. Gold notes mark chord targets. **Connect chords** adds pentatonic pickups and alternates sparser passages with later pickups into the next chord.

Navigator follows the recording when you seek or change playback speed. Use A/B looping to repeat the same passage. [Navigator roadmap](navigator-incremental-roadmap.md)

Use **Navigator position** to keep the exercise in one five-fret region: **Open** (0–4), **Low** (1–5), **Middle** (5–9), or **Upper** (12–16). **Follow fretboard** uses the current fretboard range or CAGED shape.

Choose **Whole neck** to move through overlapping five-fret positions about every 30 seconds, then descend back to open position. Watch for **Next position** before each shift. Recordings shorter than 90 seconds stay in open position.

**Connect chords** can aim for an upcoming chord’s third, including thirds outside the selected scale. When a pentatonic note is a semitone away and in reach, it can lead into that target. With **Whole neck**, Navigator can also echo a short phrase in the new position with the same rhythm and a different chord-tone ending.

In **Connect chords**, clear **Mute guide tone** to hear the generated notes as you play. The guide models a clean electric guitar with a picked attack and light vibrato on sustained notes. **Guide volume** controls it separately from the recording. The guide follows playback, including seeking and A/B loops.

In **Triads**, choose three adjacent strings and enable **Show pentatonic notes**. Try moving from a boxed chord tone through a scale note to the next chord. **Connect chords** uses that string group and can suggest targets beyond the displayed inversion. **CAGED** also lets you show pentatonic notes around the selected shape. Open **Help** for a two-string C to G example.

For a different rhythm, enable **Offbeat pickups**. The connecting notes aim for the spaces between beats. Without a nearby pair of beats, Navigator uses a four-beat subdivision of the chord. The chord targets stay on the changes.

### Play the A minor turnaround

Load a recording and a chart containing Am7 → E7 → Am or Am7. In **Playback**, select **Learn the A minor turnaround**. Try 75% speed, clear **Mute guide tone** and adjust **Guide volume**. The temporary loop leaves your saved A/B points intact. **Return to my practice settings** brings back your normal exercise.

Start with **Picked**. On Am7, play A (D string 7), C and D (G string 5 and 7), then E (B string 5). Count “one, two and, three”, then rest on four. D connects the A minor triad tones. Use the rest to move to fret 9. Pick E (G string 9), G♯ (B string 9) and B (high E 7) over E7. B and G♯ belong to the E major triad. Land on high E fret 5 as A minor returns. Let it ring.

- **Offbeat** delays the first attack and holds E longer. The horizontal lines show how long to hold each note.
- **Slide** shows 5/7. Pick fret 5 once and glide to 7 on the G string.
- **Bend** shows 7b9. Stay at fret 7 on the G string and bend D up a whole step to match E at fret 9.

When the last bar has room, hold A for a beat and a half, then walk down G–E–C–A on B 8–5, G 5 and D 7. G natural is back in the A minor pentatonic box. On a shorter ending, let A ring.

Each version repeats with the same tab and optional guide. Change **Variation** to cue a different version. Advanced call and response remains a separate option in **Connect chords**.

### Play by ear

Loop two chords. Start with **Follow roots** and listen for the change. Switch to **Follow triads** and try landing on the third. Then choose **Connect chords** and unmute the guide tone to hear how pentatonic notes can lead into the next chord. Once the change feels familiar, mute the guide and play your own phrase.

### Take turns over the same chords

In **Connect chords**, [set an A/B loop](#practise-a-passage-with-ab-looping) around a short phrase. Clear **Mute guide tone** to hear the call. **Call and response** starts **Off**, so you can keep playing with the full guide for as long as you like.

Choose **Answer with full tab** to hear Navigator on one pass and play the same phrase yourself on the next. The tab stays visible while the guide tone rests on **Your turn**. Try changing the rhythm or landing on a different chord tone.

For fewer hints, **Answer with targets** keeps the gold notes and **Answer by ear** hides the tab notes on your turn. The chord display and fretboard stay visible. Switch back to **Off** at any time to restore the usual guide on every pass.

When a chart has no saved key, the fretboard can suggest a scale from a clear chord progression. You can choose a different scale in Playback or use **Use suggested key** in the Editor and save it with the chart.

## Import a chord chart

In **Setup**, choose the recording first, then select a `.json` file under **Chord Data**. Each chord needs a non-blank `name` and a unique `time` in seconds from the start of the recording. Times must be finite and non-negative. TwangLab sorts the entries by time.

A chart can be a simple array with at least one chord.

```json
[
  {"name": "C", "time": 0.5},
  {"name": "Am", "time": 4.2},
  {"name": "F", "time": 8.0},
  {"name": "G", "time": 12.5}
]
```

To include song details, put the array under `chords` and add `metadata`.

```json
{
  "metadata": {
    "songName": "My Song",
    "bandName": "The Artist",
    "key": "C major",
    "bpm": 120,
    "genre": "Acoustic blues"
  },
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2},
    {"name": "F", "time": 8.0},
    {"name": "G", "time": 12.5}
  ]
}
```

All metadata fields are optional. The importer also accepts these fields alongside `chords` when there is no `metadata` object.

| Field | Accepted values |
| --- | --- |
| `songName`, `bandName` | Text up to 100 characters each |
| `genre` | Free text up to 50 characters |
| `key` | A note A–G, optionally followed by `#` or `b` and a suffix such as `m`, `major` or `minor`. Examples include `F#`, `Bbm` and `C major`. The importer ignores case when validating and keeps the trimmed spelling. |
| `bpm` | A number from 60 to 200 inclusive |

For a written guitar part, add an optional `study` object alongside `chords`. See the [two-bar example and field guide](navigator-song-study.md). Existing chord charts need no migration.

Use the [TwangLab JSON Schema](chord-data-schema.json) to check either format in a Draft 7 validator. The schema catches identical entries. The [importer](../apps/chord-overlay-maker/src/app/utils/validation.ts) also rejects different chords that start at the same time. If Setup reports a collision, check the timestamps at the two positions shown.

### Review and save a chart

In **Chords**, select a chord’s seek button to jump to its first appearance. In **Editor**, use **Seek** on a timeline card to check a particular change. You can switch to Playback and return to Editor without losing the current song’s draft.

Importing a JSON file alone does not save it to the library. After editing a chord or song detail, select **Save Changes** and wait for confirmation. If saving fails, use **Retry Save** or **Export JSON**. The exported file contains the chart and song details. Keep the recording separately.
