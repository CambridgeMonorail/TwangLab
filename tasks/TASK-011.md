> **Superseded · Reviewed 29 December 2026** · [Archive](../docs/archive.md) · [Playback and rendering](../docs/development.md#playback-and-rendering)

# TASK-011: Implement introductory title display in top left corner of screen with song metadata - First line: 'Key backing track - BPM bpm', Second line: 'Song Name - Band Name'

## Details

- **Priority**: high
- **Status**: Closed
- **Created**: 6/30/2025

## Description

Implement introductory title display in top left corner of screen with song metadata - First line: 'Key backing track - BPM bpm', Second line: 'Song Name - Band Name'

## Acceptance Criteria

- [x] Create new component for metadata title display  
- [x] Position in top left corner of video overlay area
- [x] Display two-line format as specified
- [x] Handle missing metadata gracefully
- [x] Only show when metadata is available
- [x] Ensure text is readable over video content
- [x] Make it responsive to different screen sizes

## Display Format

### When all metadata available

```
G backing track - 120 bpm
Sweet Child O' Mine - Guns N' Roses
```

### When partial metadata available

```
G backing track        (key only, no BPM)
Sweet Child O' Mine    (song only, no band)
Guns N' Roses         (band only, no song)
```

### When no metadata available

- Component should not render at all

## Positioning & Styling

- **Position**: Top left corner of video container
- **Offset**: 20px from top, 20px from left  
- **Background**: Semi-transparent dark background for readability
- **Text Color**: White with text shadow for contrast
- **Font**: System font stack, readable sizes
- **Z-index**: Above video, below timeline bar
- **Responsive**: Scale appropriately on mobile devices

## Files to Create/Modify

- `apps/chord-overlay-maker/src/app/components/SongMetadataDisplay.tsx` (new)
- `apps/chord-overlay-maker/src/app/components/VideoContainer.tsx` (modify)
- `apps/chord-overlay-maker/src/app/components/SongMetadataDisplay.spec.tsx` (new)

## Technical Details

- Access metadata from context state
- Use conditional rendering based on available data
- Apply appropriate CSS for overlay positioning
- Ensure proper z-index layering
- Handle undefined/null metadata gracefully
- Use TypeScript for proper type safety

## Component Props

```typescript
interface SongMetadataDisplayProps {
  songName?: string;
  bandName?: string;
  key?: string;
  bpm?: number;
  className?: string;
}
```

## Notes

- Created via Huckleberry Task Manager
- Should integrate with existing video overlay system
- Must not interfere with timeline bar or other UI elements
