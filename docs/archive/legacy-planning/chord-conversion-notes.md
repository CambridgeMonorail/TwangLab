# Chord Data Conversion

## Original Format (CSV)
The original file `Talking Out Loud (Stomp & Holler Mix).wav-chord_csv.csv` contained data in the format:
```
B:min,0.046439909
D:maj,4.0402720830000005
G:maj,10.54185934
```

## Converted Format (JSON)
The converted file `talking-out-loud-chords.json` now contains data in the required format:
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

The converted JSON file can now be imported directly into your chord overlay maker application. The format matches the `Chord` interface:

```typescript
interface Chord {
  name: string; // The chord name (e.g., "Bm", "D", "G")
  time: number; // Time in seconds when the chord should be displayed
}
```

## Statistics
- **Total chords converted**: 127
- **Duration**: Approximately 3.2 minutes (193.56 seconds)
- **Chord progression**: Primarily B minor, D major, G major, and A major
