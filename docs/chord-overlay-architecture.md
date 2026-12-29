> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Playback and rendering](development.md#playback-and-rendering)

# Chord Overlay Architecture

## Overview

The `ChordOverlay` component is a sophisticated React component that renders dynamic chord information over video playback using HTML5 Canvas. It provides a timeline-based visualization that synchronizes with video playback to display current chords prominently and upcoming chords as previews. The timeline is fully adaptive, adjusting its scale and chord block sizes based on the song's tempo and chord density to ensure optimal readability.

## Core Architecture

### Component Structure

```text
ChordOverlay
├── Canvas Rendering System
│   ├── Timeline Bar Rendering
│   ├── Chord Block Rendering
│   ├── Chord Diagram Rendering
│   ├── Playhead Rendering
│   └── Animation Loop (requestAnimationFrame)
├── Adaptive Timeline System (via `timeline.ts`)
│   ├── Chord Density Analysis
│   ├── Optimal Timeline Window Calculation
│   └── Dynamic Chord Block Sizing
├── Timeline Calculations
│   ├── Chord Positioning (based on adaptive timeline)
│   ├── State Determination (past, current, upcoming)
│   └── Visibility Filtering (culling)
├── Chord Diagram System
│   ├── Chord Fingering Lookup (`ChordMappingService`)
│   ├── SVG Diagram Generation (`ChordDiagramRenderer`)
│   └── Asynchronous Caching (preloading and on-the-fly)
└── Responsive Canvas Sizing
    ├── Video Element Tracking (`ResizeObserver`)
    └── Resolution Matching
```

## Adaptive Timeline Configuration

The component has moved beyond a fixed configuration and now uses an **adaptive timeline system** driven by functions in `apps/chord-overlay-maker/src/app/utils/timeline.ts`. This system analyzes the chord data to create an optimal viewing experience.

### Key Features

- **Chord Density Analysis**: The `analyzeChordDensity` function calculates the average chord duration, the fastest chord change, and the overall chords-per-second.
- **BPM-Adaptive Timeline Window**: The `calculateOptimalTimelineWindow` function determines the ideal duration of the visible timeline (e.g., 20s, 30s, 40s). It uses the chord density analysis for high accuracy, falling back to BPM-based ranges if needed. This ensures a comfortable number of chords are visible at once, regardless of tempo.
- **Dynamic Chord Block Sizing**: The `calculateOptimalBlockWidth` function adjusts the width of chord blocks based on the average time between chords, preventing visual clutter in songs with frequent changes and using space effectively in slower songs.

### Example Configuration Logic (`timeline.ts`)

```typescript
// This function is the main entry point for creating the adaptive configuration
export const createTimelineConfig = (
  canvasWidth: number,
  chords: Chord[],
  metadata?: SongMetadata
): TimelineConfig => {
  // 1. Calculate the best timeline window (e.g., 25 seconds)
  const windowSeconds = calculateOptimalTimelineWindow(metadata?.bpm, ..., chords);

  // 2. Analyze chord timing
  const analysis = analyzeChordDensity(chords);

  // 3. Calculate the best block width based on the analysis
  const blockWidth = calculateOptimalBlockWidth(
    windowSeconds,
    canvasWidth,
    analysis.averageChordDuration
  );

  return {
    windowSeconds,
    pixelsPerSecond: canvasWidth / windowSeconds,
    blockWidth,
    minChordSpacing: blockWidth + 12,
  };
};
```

### Collision Detection

The system includes a utility function, `detectPotentialOverlaps`, to identify chords that might be too close together based on the calculated block width. Currently, this function is used for **debugging and validation** rather than for real-time collision avoidance during rendering. The primary mechanism for preventing overlap is the adaptive block sizing based on the *average* chord duration.

## Chord Diagram Rendering

A key feature of the overlay is its ability to render guitar chord diagrams (fretboards) above the timeline.

- **Services**: It uses the `ChordMappingService` to look up fingerings for a given chord name and the `ChordDiagramRenderer` to generate an SVG of the diagram.
- **Asynchronous Caching**: To ensure smooth playback, diagrams are preloaded into a cache when chords are first loaded. If a diagram is needed on-the-fly, it's rendered asynchronously and added to the cache to be used in the next frame, preventing any stutter in the animation loop.
- **Responsive Sizing**: The size of the diagrams can be adjusted by the user (`small`, `medium`, `large`) and scales relative to the chord block's width.
- **Theme Integration**: The chord diagrams use the application's theme colors for consistency. Finger positions are rendered in the primary theme color (`#FFD700` gold by default) to match the current chord highlighting in the timeline.

### Diagram Color Customization

The `ChordDiagramRenderer` supports dynamic theme color updates:

```typescript
// Update diagram colors to match theme
chordDiagramRenderer.updateThemeColors({
  primary: '#FFD700',    // Gold for finger positions (matches current chord)
  background: '#ffffff', // Diagram background
  text: '#1f2937'       // Text and stroke colors
});
```

Colors can also be passed directly when rendering individual diagrams:

```typescript
chordDiagramRenderer.renderChordDiagram(chordName, fingering, {
  colors: {
    fingers: '#FFD700',    // Primary theme color for fingers
    background: '#ffffff', // Diagram background
    fretboard: '#374151',  // Fretboard lines
    stroke: '#1f2937',     // Border strokes
    text: '#1f2937'        // Text labels
  }
});
```

## Visual Design System

### Color Palette

The component uses a **unified color system** designed for clarity and visual harmony across all elements:

#### Timeline Chord Blocks

The implementation in `renderTimelineChords` includes a pastel palette for upcoming chords (note: this palette is no longer used as upcoming chords now use semi-opaque black styling):

```typescript
const pastelColors = [
  { bg: '#B3C7F7', text: '#222222' }, // light blue
  { bg: '#E6C7F7', text: '#222222' }, // soft purple
  { bg: '#B3F7D8', text: '#222222' }, // light green
  { bg: '#FFF7B3', text: '#222222' }, // pale yellow
  { bg: '#F7B3C7', text: '#222222' }, // soft pink
];
```

#### Chord Diagrams

Chord diagrams use the same theme colors for consistency:

- **Finger Positions**: `#FFD700` (Gold) - matches the current chord highlighting
- **Background**: `#ffffff` (White) - clean background for readability
- **Fretboard**: `#374151` (Dark gray) - subtle fretboard lines
- **Strokes/Text**: `#1f2937` (Very dark gray) - high contrast for clarity

### State-Based Styling

The styling of each chord block changes dynamically based on its state relative to the playhead.

#### Current Chord (Active)

- **Background**: `#FFD700` (Gold)
- **Text**: `#222222` (Dark)
- **Font Size**: 20px
- **Font Weight**: Bold
- **Border**: 2px gold border

#### Upcoming Chords

- **Background**: `rgba(0, 0, 0, 0.5)` (Semi-opaque black)
- **Text**: `#FFFFFF` (White)
- **Font Size**: 16px
- **Font Weight**: 600
- **Border**: 1px `rgba(255, 255, 255, 0.5)` (Semi-opaque white)
- **Time Indicator**: Shows a countdown (e.g., "3s") for chords that are less than 10 seconds away.

#### Past Chords

- **Background**: `#E0E0E0` (Light gray)
- **Text**: `#B0B0B0` (Muted gray)
- **Font Size**: 14px
- **Font Weight**: Normal
- **Reduced Opacity**: Visual de-emphasis

## Performance Optimization

### Animation Loop Management

The component uses **requestAnimationFrame** for smooth 60fps rendering. The animation loop is intelligently managed:

- It runs continuously when the video is playing.
- It stops when the video is paused to conserve resources.
- A single frame is rendered when the video is paused or scrubbed to ensure the display is up-to-date.

### Conditional Rendering & Culling

- **Visibility Culling**: Chords outside the visible canvas area (plus a 100px buffer) are filtered out and not rendered, improving performance on songs with many chords.
- **Empty State**: The canvas is not rendered at all if there is no video and no chord data loaded.

### Canvas Resolution Optimization

The canvas resolution is dynamically matched to the video player's actual on-screen dimensions.

- It uses a `ResizeObserver` to detect size changes in the video container for high-precision updates.
- A fallback to listening to the `window`'s `resize` event is also included.
- This ensures the overlay is always crisp and perfectly aligned with the video content.

## Timeline Mathematics

### Coordinate System

The timeline uses a **center-based coordinate system** where the playhead is fixed at the horizontal center of the canvas.

- `playheadX = canvas.width / 2`
- Chords are positioned relative to the playhead based on their time difference from the video's `currentTime` and the adaptive `pixelsPerSecond` scale factor.
- `x = playheadX + (timeDiff * timelineConfig.pixelsPerSecond)`
