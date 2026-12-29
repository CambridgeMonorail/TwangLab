# Chord data conversion

With Node.js 24, run the converter from the repository root. Supply your own
local CSV and choose a new output file outside the repository. The converter
will refuse to overwrite an existing file.

```sh
node scripts/convert-chords.ts "$HOME/practice.csv" "$HOME/practice.json"
```

## Original format (CSV)

Use one chord label and timestamp in seconds per row, without a header.

```
B:min,0.046439909
D:maj,4.0402720830000005
G:maj,10.54185934
```

## Converted Format (JSON)
The converter writes an array of timed chords.
```json
[
  {
    "name": "Bm",
    "time": 0.046439909
  },
  {
    "name": "D", 
    "time": 4.0402720830000005
  },
  {
    "name": "G",
    "time": 10.54185934
  }
]
```

## Conversion Rules Applied

| Original | Converted | Description |
|----------|-----------|-------------|
| `B:min` | `Bm` | Minor chords get 'm' suffix |
| `D:maj` | `D` | Major chords are just the root note |
| `G:maj` | `G` | Major chords are just the root note |
| `A:maj` | `A` | Major chords are just the root note |

## Usage in Application

The converted JSON file can now be imported directly into TwangLab. The format matches the `Chord` interface:

```typescript
interface Chord {
  name: string; // The chord name (e.g., "Bm", "D", "G")
  time: number; // Time in seconds when the chord should be displayed
}
```
