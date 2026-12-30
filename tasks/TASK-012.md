> **Superseded · Reviewed 29 December 2026** · [Archive](../docs/archive.md) · [Chart editing](../docs/charts.md)

# TASK-012: Update TypeScript type definitions to support new optional metadata fields in chord data structure

## Details

- **Priority**: medium
- **Status**: Closed
- **Created**: 6/30/2025

## Description

Update TypeScript type definitions to support new optional metadata fields in chord data structure

## Acceptance Criteria

- [x] Add new metadata interface for song information
- [x] Update chord data type to support both old and new formats
- [x] Update context state types to include metadata
- [x] Ensure type safety for all metadata fields
- [x] Update existing type exports

## Type Definitions to Add

### Metadata Interface

```typescript
export interface SongMetadata {
  songName?: string;
  bandName?: string; 
  key?: string;
  bpm?: number;
}
```

### Enhanced Chord Data Types

```typescript
// Support both legacy array format and new object format
export type ChordDataInput = Chord[] | {
  songName?: string;
  bandName?: string;
  key?: string;
  bpm?: number;
  chords: Chord[];
}

export interface ParsedChordData {
  chords: Chord[];
  metadata?: SongMetadata;
}
```

### Updated State Types

```typescript
export interface ChordMakerState {
  // ...existing fields...
  metadata?: SongMetadata;
}
```

## Files to Modify

- `apps/chord-overlay-maker/src/app/types/data.ts`
- `apps/chord-overlay-maker/src/app/types/state.ts`
- `apps/chord-overlay-maker/src/app/types/index.ts`

## Technical Details

- All metadata fields should be optional (using `?`)
- Maintain full backward compatibility with existing Chord interface
- Export all new types from main types/index.ts
- Use union types to support both input formats
- Consider using utility types for validation

## Validation Types (Optional Enhancement)

```typescript
type MusicalKey = 'C' | 'C#' | 'Db' | 'D' | 'D#' | 'Eb' | 'E' | 'F' | 'F#' | 'Gb' | 'G' | 'G#' | 'Ab' | 'A' | 'A#' | 'Bb' | 'B' | 
                  'Cm' | 'C#m' | 'Dm' | 'D#m' | 'Em' | 'Fm' | 'F#m' | 'Gm' | 'G#m' | 'Am' | 'A#m' | 'Bm';

export interface StrictSongMetadata {
  songName?: string;
  bandName?: string;
  key?: MusicalKey;
  bpm?: number; // Consider: number between 60-200
}
```

## Notes

- Created via Huckleberry Task Manager
- This should be implemented before TASK-010 (parsing logic)
- Consider using branded types for better type safety
