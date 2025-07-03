# Chord Overlay Architecture

## Overview

The `ChordOverlay` component is a sophisticated React component that renders dynamic chord information over video playback using HTML5 Canvas. It provides a timeline-based visualization that synchronizes with video playback to display current chords prominently and upcoming chords as previews.

## Core Architecture

### Component Structure

```text
ChordOverlay
├── Canvas Rendering System
│   ├── Timeline Bar Rendering
│   ├── Chord Block Rendering  
│   ├── Playhead Rendering
│   └── Animation Loop
├── Timeline Calculations
│   ├── Chord Positioning
│   ├── State Determination
│   └── Visibility Filtering
└── Responsive Canvas Sizing
    ├── Video Element Tracking
    ├── Resize Handling
    └── Resolution Matching
```

## Timeline Configuration & BPM Considerations

### Current Timeline Settings

The component uses a **30-second timeline window** with the following configuration:

```typescript
const timelineWindow = 30; // Show 30 seconds of chords (15s past, 15s future)
const playheadX = canvas.width / 2; // Fixed playhead position at center
const pixelsPerSecond = canvas.width / timelineWindow; // Scale factor
```

### BPM Analysis & Spacing Recommendations

Based on the example data from "Talking Out Loud" (106 BPM):

#### Current Chord Density

- **BPM**: 106 beats per minute
- **Beat duration**: ~0.566 seconds per beat
- **Typical chord changes**: Every 2-8 beats (1.13-4.53 seconds)
- **Timeline density**: With 30-second window, shows ~7-27 chord changes simultaneously

#### Spacing Analysis

**Current Implementation:**

- **Chord block width**: 60px
- **Timeline window**: 30 seconds
- **Pixels per second**: `canvas.width / 30`
- **Minimum chord separation**: For 1920px canvas = 64px per second

**For 106 BPM songs:**

- Fast chord changes (every beat): 64px × 0.566s = **36px separation**
- Typical chord changes (every 2-4 beats): **72-144px separation**
- **Risk**: Fast chord changes may cause overlap since block width (60px) > minimum separation (36px)

### Recommended Improvements

#### 1. BPM-Adaptive Timeline Window

```typescript
const getTimelineWindow = (bpm?: number): number => {
  if (!bpm) return 30; // Default 30 seconds
  
  // Adjust window based on BPM for optimal chord density
  if (bpm < 80) return 40;      // Slower songs: longer window
  if (bpm < 120) return 30;     // Medium tempo: current window  
  if (bpm < 160) return 25;     // Faster songs: shorter window
  return 20;                    // Very fast: much shorter window
};
```

#### 2. Dynamic Chord Block Sizing

```typescript
const getChordBlockWidth = (bpm?: number, avgChordDuration?: number): number => {
  const baseWidth = 60;
  
  if (!bpm || !avgChordDuration) return baseWidth;
  
  // Scale block width based on average chord duration
  const scaleFactor = Math.max(0.6, Math.min(1.5, avgChordDuration / 2));
  return Math.floor(baseWidth * scaleFactor);
};
```

#### 3. Collision Detection & Overlapping

```typescript
const handleChordOverlaps = (chords: TimelineChord[], blockWidth: number): TimelineChord[] => {
  return chords.map((chord, index) => {
    const nextChord = chords[index + 1];
    if (!nextChord) return chord;
    
    const separation = Math.abs(nextChord.x - chord.x);
    const minSeparation = blockWidth + 8; // 8px padding
    
    if (separation < minSeparation) {
      // Reduce block width or stack vertically for overlapping chords
      return {
        ...chord,
        blockWidth: Math.max(30, separation - 8),
        isOverlapping: true
      };
    }
    
    return chord;
  });
};
```

## Visual Design System

### Color Palette

The component uses a **pastel color system** designed for:

- **Accessibility**: High contrast text on light backgrounds
- **Visual Harmony**: Consistent saturation levels
- **State Differentiation**: Clear visual hierarchy

```typescript
const pastelColors = [
  { bg: '#B3C7F7', text: '#222222' }, // light blue
  { bg: '#E6C7F7', text: '#222222' }, // soft purple  
  { bg: '#B3F7D8', text: '#222222' }, // light green
  { bg: '#FFF7B3', text: '#222222' }, // pale yellow
  { bg: '#F7B3C7', text: '#222222' }, // soft pink
];
```

### State-Based Styling

#### Current Chord (Active)

- **Background**: `#FFD700` (Gold)
- **Text**: `#222222` (Dark)
- **Font Size**: 20px
- **Font Weight**: Bold
- **Border**: 2px gold border

#### Upcoming Chords

- **Background**: Pastel colors (rotated by index)
- **Text**: `#222222` (Dark)
- **Font Size**: 16px
- **Font Weight**: 600
- **Time Indicator**: Shows countdown for chords within 10 seconds

#### Past Chords

- **Background**: `#E0E0E0` (Light gray)
- **Text**: `#B0B0B0` (Muted gray)
- **Font Size**: 14px
- **Font Weight**: Normal
- **Reduced Opacity**: Visual de-emphasis

## Performance Optimization

### Animation Loop Management

The component uses **requestAnimationFrame** for smooth 60fps rendering:

```typescript
const renderLoop = useCallback(() => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  renderTimeline(ctx);

  // Continue the animation loop
  animationFrameRef.current = requestAnimationFrame(renderLoop);
}, [renderTimeline]);
```

### Conditional Rendering

- **Only renders when playing**: Animation loop stops when video is paused
- **Visibility culling**: Chords outside viewport (±100px buffer) are filtered out
- **Static frame on pause**: Single render when video stops

### Canvas Resolution Optimization

```typescript
// Match canvas resolution to video element's display size
const updateCanvasSize = () => {
  const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
  if (!videoElement) return;

  const rect = videoElement.getBoundingClientRect();
  const displayWidth = Math.floor(rect.width);
  const displayHeight = Math.floor(rect.height);

  // Set canvas resolution to match display size for crisp rendering
  canvas.width = displayWidth;
  canvas.height = displayHeight;
};
```

## Timeline Mathematics

### Coordinate System

The timeline uses a **center-based coordinate system**:

```typescript
// Timeline configuration
const timelineWindow = 30; // Show 30 seconds total
const playheadX = canvas.width / 2; // Fixed playhead at center
const pixelsPerSecond = canvas.width / timelineWindow; // Scaling factor

// Chord position calculation
const timeDiff = chord.time - state.currentTime;
const x = playheadX + (timeDiff * pixelsPerSecond);
```

### State Determination Logic

```typescript
let chordState: 'past' | 'current' | 'upcoming';
if (chord.time <= state.currentTime) {
  // Check if this is the most recent chord that has passed
  const isCurrentChord = state.chords
    .filter(c => c.time <= state.currentTime)
    .sort((a, b) => b.time - a.time)[0] === chord;
  chordState = isCurrentChord ? 'current' : 'past';
} else {
  chordState = 'upcoming';
}
```

### Visibility Optimization

```typescript
return {
  // ...chord properties
  visible: x > -100 && x < canvas.width + 100 // 100px buffer for smooth transitions
};
```

## BPM-Specific Recommendations

### For Different Tempo Ranges

#### Slow Songs (60-80 BPM)

- **Timeline Window**: 40-45 seconds
- **Block Width**: 70-80px (more space available)
- **Font Size**: Larger text for better readability

#### Medium Tempo (80-120 BPM)

- **Timeline Window**: 25-35 seconds (current: 30s)
- **Block Width**: 50-70px
- **Current implementation works well**

#### Fast Songs (120-160 BPM)

- **Timeline Window**: 20-25 seconds
- **Block Width**: 40-55px
- **Consider stacked layout for rapid changes

#### Very Fast (160+ BPM)

- **Timeline Window**: 15-20 seconds
- **Block Width**: 30-45px
- **Mandatory overlap handling
- **Consider showing only every 2nd or 4th beat

### Chord Change Frequency Analysis

Based on typical musical patterns:

- **Ballads**: 1 chord per 4-8 beats
- **Pop/Rock**: 1 chord per 1-4 beats  
- **Jazz**: 1-4 chords per beat (very dense)
- **Folk**: 1 chord per 2-8 beats

## Proposed Enhancements

### 1. Intelligent Timeline Scaling

```typescript
const calculateOptimalTimeline = (chords: Chord[], bpm?: number) => {
  // Analyze chord density
  const avgChordDuration = calculateAverageChordDuration(chords);
  const chordsPerSecond = 1 / avgChordDuration;
  
  // Target: 8-12 visible chords at once for optimal readability
  const targetChords = 10;
  const optimalWindow = targetChords / chordsPerSecond;
  
  // Constrain to reasonable bounds
  return Math.max(15, Math.min(45, optimalWindow));
};
```

### 2. Adaptive Block Sizing

```typescript
const calculateBlockDimensions = (
  chords: TimelineChord[], 
  canvasWidth: number, 
  timelineWindow: number
) => {
  const pixelsPerSecond = canvasWidth / timelineWindow;
  const minChordDuration = Math.min(...chords.map(c => c.duration || 2));
  const availableWidth = minChordDuration * pixelsPerSecond * 0.8; // 80% of available space
  
  return {
    width: Math.max(30, Math.min(80, availableWidth)),
    height: 60 // Keep consistent
  };
};
```

### 3. Collision Resolution

```typescript
const resolveOverlaps = (chords: TimelineChord[], blockWidth: number) => {
  // Sort by x position
  const sorted = [...chords].sort((a, b) => a.x - b.x);
  
  return sorted.map((chord, index) => {
    const prevChord = sorted[index - 1];
    if (!prevChord) return chord;
    
    const overlap = (prevChord.x + blockWidth/2) - (chord.x - blockWidth/2);
    if (overlap > 0) {
      // Stack vertically or reduce size
      return {
        ...chord,
        stackLevel: (prevChord.stackLevel || 0) + 1,
        blockWidth: Math.max(25, blockWidth - overlap)
      };
    }
    
    return { ...chord, stackLevel: 0 };
  });
};
```

## Accessibility Considerations

### Visual Accessibility

- **High contrast ratios** (4.5:1 minimum)
- **Color blind friendly** palette
- **Scalable text** sizes
- **Clear visual hierarchy**

### Motor Accessibility

- **No interaction required** (passive display)
- **Pointer-events disabled** (won't interfere with video controls)

### Cognitive Accessibility

- **Predictable layout** (fixed playhead position)
- **Consistent timing** (steady scroll speed)
- **Clear state indicators** (color coding)

## Future Considerations

### 1. Multi-track Support

- Support for bass lines, melody, etc.
- Vertical stacking of different instruments
- Color coding by instrument type

### 2. User Customization

- Adjustable timeline window duration
- Customizable color schemes
- Font size preferences
- Toggle for past/future chords

### 3. Advanced Features

- Key signature display
- Beat/measure markers
- Chord quality indicators (maj7, sus4, etc.)
- Export timeline as image/video

## Implementation Status

### ✅ Completed Features

- Basic timeline rendering
- Chord state management
- Responsive canvas sizing
- Smooth animation loop
- Color-coded chord states
- Collision-aware visibility

### 🔄 Areas for Improvement

- BPM-adaptive timeline scaling
- Dynamic block sizing
- Overlap resolution
- Performance optimization for dense chord progressions

### 🔮 Future Enhancements

- Machine learning-based optimal spacing
- User preference persistence
- Advanced music theory integration
- Multi-device synchronization

## Conclusion

The current ChordOverlay implementation provides a solid foundation for chord visualization but would benefit from BPM-aware adaptations to handle varying chord densities effectively. The 30-second window works well for medium tempo songs (80-120 BPM) but should be dynamically adjusted for optimal user experience across different musical styles and tempos.

## Real-World Test Case: 106 BPM Analysis

### Scenario: 106 BPM, 4/4 Time, 2 Chords per Bar

This represents a common folk/rock tempo with typical chord progression density.

#### Timing Calculations

```text
BPM: 106 beats per minute
Time signature: 4/4 (4 beats per bar)  
Chord changes: 2 chords per bar

Beat duration = 60 ÷ 106 = 0.566 seconds per beat
Bar duration = 4 × 0.566s = 2.264 seconds per bar
Chord duration = 2.264s ÷ 2 = 1.132 seconds per chord
```

#### Current Implementation Results

```text
Timeline window: 30 seconds
Canvas width: 1920px (typical)
Pixels per second: 64px/s
Chord spacing: 1.132s × 64px/s = 72.45px
Block width: 60px
Minimum safe separation: 68px (60px + 8px padding)

Status: ⚠️ BARELY SAFE (4.45px margin - too tight)
```

#### Improved Solution for This Scenario

##### Option 1: Reduce Timeline Window

```typescript
const getOptimalTimelineWindow = (bpm: number, chordsPerBar: number): number => {
  const beatsPerMinute = bpm;
  const secondsPerBeat = 60 / beatsPerMinute;
  const chordsPerMinute = (beatsPerMinute / 4) * chordsPerBar; // Assuming 4/4 time
  const chordsPerSecond = chordsPerMinute / 60;
  
  // Target 8-12 visible chords for optimal readability
  const targetChords = 10;
  const optimalWindow = targetChords / chordsPerSecond;
  
  // For 106 BPM, 2 chords/bar: ~22.6 seconds
  return Math.max(15, Math.min(35, Math.round(optimalWindow)));
};
```

**Result for 106 BPM:**

- Optimal window: ~23 seconds
- New pixels per second: 1920px ÷ 23s = 83.5px/s  
- New chord spacing: 1.132s × 83.5px/s = **94.5px**
- **✅ COMFORTABLE SPACING (34.5px margin)**

##### Option 2: Smart Block Sizing

```typescript
const calculateSafeBlockWidth = (
  chordSpacing: number, 
  minPadding: number = 12
): number => {
  const maxSafeWidth = chordSpacing - minPadding;
  return Math.max(25, Math.min(60, Math.floor(maxSafeWidth)));
};

// For 106 BPM case:
// chordSpacing = 72.45px
// maxSafeWidth = 72.45 - 12 = 60.45px
// Result: 60px (current width is actually safe, but just barely)
```

#### Collision Detection Algorithm

```typescript
const detectAndResolveCollisions = (
  chords: TimelineChord[], 
  blockWidth: number,
  canvasWidth: number
): TimelineChord[] => {
  const minSeparation = blockWidth + 12; // 12px minimum padding
  
  return chords.map((chord, index) => {
    const nextChord = chords[index + 1];
    if (!nextChord) return chord;
    
    const actualSeparation = Math.abs(nextChord.x - chord.x);
    
    if (actualSeparation < minSeparation) {
      // Strategy 1: Reduce block width
      const reducedWidth = Math.max(25, actualSeparation - 12);
      
      // Strategy 2: If still too cramped, use vertical stacking
      if (reducedWidth < 35) {
        return {
          ...chord,
          blockWidth: 35,
          stackLevel: 1, // Move to second row
          y: 50 // Offset vertically
        };
      }
      
      return { ...chord, blockWidth: reducedWidth };
    }
    
    return chord;
  });
};
```

### Verdict for 106 BPM, 2 Chords/Bar

**Current Implementation:** ⚠️ Technically works but risky
**With Proposed Enhancements:** ✅ Robust and safe

The key insight is that **106 BPM with 2 chords per bar sits right at the edge** of what the current 30-second window can handle safely. The proposed adaptive timeline scaling would provide much more comfortable spacing.
