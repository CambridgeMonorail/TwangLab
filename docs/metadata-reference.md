# Metadata Reference Guide

This guide provides comprehensive information about the metadata fields supported in chord data JSON files.

## Overview

TwangerWang supports rich metadata to enhance your chord overlay videos. All metadata fields are optional, but following the constraints below ensures proper validation and display.

## Supported Fields

### Song Information

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| `songName` | string | Max 100 characters | The name of the song |
| `bandName` | string | Max 100 characters | Artist or band name |
| `bpm` | number | 60-200 | Beats per minute |
| `key` | string | See keys below | Musical key of the song |
| `genre` | string | See genres below | Music genre classification |

## Musical Keys

The application supports standard musical notation for keys. You can use either the short form (recommended) or display names.

### Major Keys

| Short Form | Display Name |
|------------|--------------|
| `C` | C major |
| `C#` | C# major |
| `Db` | Db major |
| `D` | D major |
| `D#` | D# major |
| `Eb` | Eb major |
| `E` | E major |
| `F` | F major |
| `F#` | F# major |
| `Gb` | Gb major |
| `G` | G major |
| `G#` | G# major |
| `Ab` | Ab major |
| `A` | A major |
| `A#` | A# major |
| `Bb` | Bb major |
| `B` | B major |

### Minor Keys

| Short Form | Display Name |
|------------|--------------|
| `Am` | A minor |
| `A#m` | A# minor |
| `Bbm` | Bb minor |
| `Bm` | B minor |
| `Cm` | C minor |
| `C#m` | C# minor |
| `Dm` | D minor |
| `D#m` | D# minor |
| `Ebm` | Eb minor |
| `Em` | E minor |
| `Fm` | F minor |
| `F#m` | F# minor |
| `Gm` | G minor |
| `G#m` | G# minor |

## Music Genres

The following genres are supported (case-sensitive):

- `Rock`
- `Pop`
- `Blues`
- `Jazz`
- `Country`
- `Folk`
- `Classical`
- `Alternative`
- `Indie`
- `Funk`
- `Soul`
- `R&B`
- `Electronic`
- `Hip-Hop`
- `Reggae`
- `Metal`
- `Punk`
- `Gospel`
- `Bluegrass`
- `Other`

## JSON Examples

### Basic Example with Short Form Keys

```json
{
  "metadata": {
    "songName": "Wonderwall",
    "bandName": "Oasis",
    "key": "Em",
    "bpm": 87,
    "genre": "Rock"
  },
  "chords": [
    {"name": "Em7", "time": 0.5},
    {"name": "G", "time": 4.2},
    {"name": "D", "time": 8.0},
    {"name": "C", "time": 12.5}
  ]
}
```

### Example with Display Names (Auto-converted)

```json
{
  "metadata": {
    "songName": "Let It Be",
    "bandName": "The Beatles",
    "key": "C major",
    "bpm": 73,
    "genre": "Pop"
  },
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "G", "time": 4.2},
    {"name": "Am", "time": 8.0},
    {"name": "F", "time": 12.5}
  ]
}
```

## Validation Behavior

### Automatic Corrections

- **Display names**: Keys like "C major" or "A minor" are automatically converted to short form ("C", "Am")
- **Case sensitivity**: Keys and genres must match exactly (case-sensitive)

### Error Handling

When invalid values are detected:

1. **Invalid keys**: Red border around key field with error message
2. **Invalid genres**: Red border around genre field with error message  
3. **Invalid BPM**: Red border around BPM field with range reminder
4. **Text overflow**: Fields are truncated at maximum length

### Best Practices

1. **Use short form keys** (`C`, `Am`) for consistency
2. **Check genre spelling** against the supported list
3. **Keep text fields concise** (under 100 characters)
4. **Use realistic BPM values** (most songs are 60-200 BPM)
5. **Validate your JSON** before uploading to avoid errors

## Integration Notes

This metadata system uses a single source of truth defined in the application's constants, ensuring consistency between:

- UI form validation
- JSON parsing and display
- Documentation and help content
- Error messages and user feedback

For developers: See `apps/chord-overlay-maker/src/app/constants/metadata.ts` for the authoritative list of supported values.
