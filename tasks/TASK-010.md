> **Superseded · Reviewed 29 December 2026** · [Archive](../docs/archive.md) · [Chart editing](../docs/charts.md)

# TASK-010: Enhance JSON input format to optionally include metadata fields: song name, band name, key, and BPM

## Details

- **Priority**: high
- **Status**: Completed ✅
- **Created**: 6/30/2025
- **Completed Date**: 6/30/2025

## Description

Enhance JSON input format to optionally include metadata fields: song name, band name, key, and BPM

## Acceptance Criteria

- [ ] Support new JSON format with optional metadata at root level
- [ ] Maintain backward compatibility with existing chord-only JSON format
- [ ] Add validation for optional metadata fields
- [ ] Update JSON parsing logic in FileInputs component
- [ ] Ensure metadata is stored in application state

## JSON Format Specification

### New Enhanced Format (with metadata)

```json
{
  "songName": "Sweet Child O' Mine",
  "bandName": "Guns N' Roses", 
  "key": "G",
  "bpm": 120,
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2}
  ]
}
```

### Legacy Format (still supported)

```json
[
  {"name": "C", "time": 0.5},
  {"name": "Am", "time": 4.2}
]
```

## Validation Rules

- `songName`: String, optional, max 100 characters
- `bandName`: String, optional, max 100 characters  
- `key`: String, optional, must be valid musical key (A-G with optional # or b, major/minor)
- `bpm`: Number, optional, must be between 60-200
- `chords`: Array, required, existing validation applies

## Files to Modify

- `apps/chord-overlay-maker/src/app/components/FileInputs.tsx`
- `apps/chord-overlay-maker/src/app/types/data.ts`
- `apps/chord-overlay-maker/src/app/context/ChordMakerContext.tsx`
- `apps/chord-overlay-maker/src/app/components/FileInputs.spec.tsx`

## Technical Details

- Update `parseJsonChordData` function to handle both formats
- Add metadata extraction and validation
- Update context state to store metadata
- Ensure backward compatibility with array-only format
- Add proper TypeScript types for metadata

## Notes

- Created via Huckleberry Task Manager
- Must maintain 100% backward compatibility
- Metadata fields are all optional
