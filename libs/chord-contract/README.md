# Chord Contract

Shared TwangerWang chord JSON contract used by the React app and the external detector.

Detector output should use the canonical object form:

```json
{
  "metadata": {
    "songName": "Example Song",
    "bandName": "Example Artist",
    "key": "Bb major",
    "bpm": 106,
    "genre": "Folk"
  },
  "chords": [
    { "name": "Bm", "time": 0 },
    { "name": "G", "time": 10 }
  ]
}
```

The app still accepts a bare chord array for backwards compatibility.

