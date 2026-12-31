# Write a Navigator song study

[Back to documentation](README.md)

A song study is a guitar or four-string bass part you write against a specific recording. Every player gets the same notes, fingerings, rests and teaching cues. Use [generated exercises](navigator.md#practise-with-navigator) to explore a chord chart first. For a repeatable lesson or an offline MP4, [edit a bass track in Playback](bass-production.md#edit-a-bass-track) or write the part in JSON.

[Plan the music](play-along-production.md) · [Full example](fixtures/leave-four-open.json) · [Play the example](leave-four-open.md) · [Export an MP4](export-play-along.md)

## Adjust tab timing

In **Playback → Play song study**, find **Tab timing** beside **Present Navigator**. If you hear the attack before the highlight, choose **20 ms earlier** and increase the lead until they line up. If the highlight arrives first, choose **later**. Choose **Original** to reset.

This browser remembers the setting across guitar and bass studies when local storage is available. The adjustment stays in real milliseconds at every speed and applies during playback, including presentation mode. Pause to inspect the original chart time. Audio, guide notes, loop points and exported files keep their written timing.

## Try two bars

This example assumes a backing with Am7 at zero and E7 at two seconds, in 4/4 at 120 BPM. Save the block as a JSON file. Pair it with a matching recording of at least four seconds in **Setup → Song File → Chord Data**. Select **Playback → Play song study**. Use **Jump to** to revisit a cue.

Play A, C, D, E. D connects C to E. Leave beat four free to shift. Play exactly the same E on the G string as E7 arrives, then find G♯ and B. Notice how E changes from the fifth of Am7 to the root of E7.

```json
{
  "metadata": { "songName": "Same E", "key": "Am", "bpm": 120 },
  "chords": [
    { "time": 0, "name": "Am7" },
    { "time": 2, "name": "E7" }
  ],
  "study": {
    "beats": [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4],
    "sections": [
      { "time": 0, "cue": "Pass through D to E" },
      { "time": 1.5, "cue": "Same E on G string 9" },
      { "time": 2.5, "cue": "G♯ is the third of E7" }
    ],
    "notes": [
      { "time": 0,    "duration": 0.4, "string": 4, "fret": 7, "target": true },
      { "time": 0.5,  "duration": 0.2, "string": 3, "fret": 5, "target": true },
      { "time": 0.75, "duration": 0.2, "string": 3, "fret": 7, "target": false },
      { "time": 1,    "duration": 0.5, "string": 2, "fret": 5, "target": true },
      { "time": 2,    "duration": 0.4, "string": 3, "fret": 9, "target": true },
      { "time": 2.5,  "duration": 0.4, "string": 2, "fret": 9, "target": true },
      { "time": 3,    "duration": 0.9, "string": 1, "fret": 7, "target": true }
    ]
  }
}
```

## Adapt the chart to your song

Existing chord arrays and objects still work. For a bare array, put it under `chords` in an object and add `study` beside it. Write the part in a text editor. TwangLab’s Editor edits chord events and song details and carries the study through export. Changing chord times does not retime the study.

| Field | What to write |
| --- | --- |
| `metadata.key` | Set the song key explicitly, e.g. `Am`. This anchors one pentatonic scale across the changes. Without a key, Navigator tries to infer one and falls back to chord tones if unsure. |
| `chords` | Give each change a unique start in recording seconds and a chord name. Check the actual change by ear. Use `E7` for the dominant even if the part plays just E, G♯ and B. |
| `study.instrument` | Omit for guitar or choose `"guitar"` or `"bass"`. Try [Bass Crossing](bass-crossing.md) for four-line tab and a sounding-pitch guide. |
| `study.beats` | Measure actual beat times, including drift. These drive grid lines and loop snapping. A BPM value alone cannot supply them. |
| `study.sections` | Each start time and nonblank cue of up to 32 characters creates a jump point and a prompt. The first cue also appears before its start. Each cue stays until the next one. Add a return cue after a shift. |
| `study.notes` | Give each attack a start time, positive duration in seconds, integer string (guitar 1 high E through 6 low E, bass 1 G through 4 low E), integer fret (0 open through 24) and boolean target. Use standard tuning, one note at a time. Leave gaps for rests. |

Keep all three arrays in strictly increasing time order. Notes and sections must be nonempty. For unmetered music, use `"beats": []` to omit grid lines and beat snapping. Use non-negative seconds from the start of the exact backing, including any silence. A section, beat, chord and note can share a timestamp. The [Draft 7 schema](chord-data-schema.json) checks structure. Import and offline export both check ordering, chord collisions and overlapping study notes. Write one note at a time. The next note can start exactly when the previous one ends. Any gap is a rest, even if it lasts only a few milliseconds. During a rest, **Next** previews the upcoming note. The white tab line and fretboard highlight last from the attack up to, but excluding, the written release. Seeking into a sustain restarts the guide tone for the remaining time. Playback speed changes how long that takes to hear. The export uses the original recording clock. Offline export also checks for notes extending past the end and events outside the recording. A beat may mark the exact end.

## What Navigator works out

- **Tab.** Set `target: true` for the chord tones you want the player to aim for. Use `false` for connecting notes. The flag controls gold in the tab. Check the pitch against the chord yourself. A pitch can belong to both the triad and the pentatonic.
- **Harmony.** Current and next chord names determine the displayed triads. When a chord lacks a full triad, Navigator can show available chord tones instead. It can point out two shared notes and the moving voice, tones outside the pentatonic or a common note. Use the written cue for the musical idea you want heard.
- **Fretboard.** Gold shows the current chord shape and blue shows pentatonic connections. White follows the sounding note. A gold outline previews the next attack when it is a target in view. The five-fret window follows the written fingering. Name a landing string and fret in the cue rather than guessing the window.
- **Layout.** Keep the tab readable in landscape. Narrow live views omit the map and string/fret readout. An exported MP4 keeps the full 16:9 layout on every device. Check it full-screen on the intended tablet.

There are no extra JSON fields for colours, pitch labels, fret windows or automatic hints. Slides and bends in the built-in turnaround are separate from the song study format.

## Which JSON should I keep?

| File | Purpose |
| --- | --- |
| Authored chart or **Editor → Export JSON** | Keep the reusable chords, metadata and study. A reviewed lesson source can live under `docs/fixtures/`. |
| **Playback → Play song study → Offline video export → Save render chart** | Keeps all chords, optional metadata and the entire study, even at reduced speed or inside a practice loop. The displayed guide level is saved as `performance.guidePercent`, rounded to a whole percentage from 0 to 100. Mute or zero volume saves 0. The export command uses `--guide` first, then this value, then 55. |
| JSON beside the rendered MP4 | Keep this generated file with its video. It records the full chart and the actual render settings and timing. A preview still contains the full chart. Check `performance.preview` before handoff. |

The app imports the chart fields and ignores `performance`. Reimporting a render file does not restore the guide level. Keep recordings, MIDI, downloaded render copies, MP4s and their generated JSON outside Git. For tablet practice, the MP4 alone contains both backing and guide when the guide is enabled.
