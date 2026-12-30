# Prepare a chart for playback

[Documentation](README.md) · [First loop](quick-start.md) · [Song library](practice.md#reopen-a-saved-song)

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

![Leave Four Open in Chord Editor with the Fmaj7 timeline card selected at 0:17.016, its Seek button, song settings and Export JSON](screenshots/editor.png)

Importing a JSON file alone does not save it to the library. After editing a chord or song detail, select **Save Changes** and wait for confirmation. If saving fails, use **Retry Save** or **Export JSON**. The exported file contains the chart and song details. Keep the recording separately.
