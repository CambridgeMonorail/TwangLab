# Timeline Bar Chord Overlay Requirements

## Overview

Replace the current corner-based chord preview system with a horizontal timeline bar that provides better ergonomics and visual continuity for musicians during performance.

## Core Concept

A scrolling timeline bar similar to DAW interfaces where chords move horizontally across the screen with a fixed playhead indicating the current position.

## Visual Layout

```
                     Current Playhead (Fixed Position)
                              ↓
[Past] ←← [Bm] ←← [Am] | [D] [F] [G] [C] →→ [Future]
                       ▲
               Current Chord (Highlighted)
```

## Key Requirements

### 1. Timeline Bar Structure

- **Position**: Horizontal bar across the lower third of the video overlay
- **Width**: Spans most of the video width (with padding on sides)
- **Height**: Tall enough to clearly display chord names and visual indicators
- **Background**: Semi-transparent background for readability over video

### 2. Playhead (Current Position Indicator)

- **Position**: Fixed vertical line at center of timeline bar
- **Visual**: Bright, contrasting color (e.g., white or yellow)
- **Height**: Spans the full height of the timeline bar
- **Style**: Thin, prominent line that's always visible

### 3. Chord Blocks

- **Size**: Fixed width blocks containing chord names
- **Spacing**: Proportional to time duration between chords
- **Current Chord**:
  - Highlighted with different background color
  - Larger/bolder text
  - Always positioned at the playhead
- **Upcoming Chords**:
  - Normal styling
  - Slide in from the right side
  - Color-coded by proximity (soon = warmer colors)
- **Past Chords**:
  - Dimmed/faded styling
  - Slide out to the left side

### 4. Animation & Movement

- **Smooth Scrolling**: Chords move smoothly from right to left as time progresses
- **Fixed Playhead**: The playhead position never moves - chords move past it
- **Current Chord**: Always stays centered at the playhead position
- **Timing**: Movement speed matches video playback time

### 5. Visual Styling

- **Font**: Clear, readable font (Arial/system font)
- **Text Color**: High contrast white text with shadows
- **Current Chord**: Bright highlight (yellow/gold background)
- **Upcoming Chords**: Gradient from white (far future) to warm colors (near future)
- **Past Chords**: Faded gray/transparent
- **Shadows**: Text shadows for visibility over video content

### 6. Time Scaling

- **Viewport Window**: Show approximately 30-60 seconds of chord progression
- **Adaptive Scaling**: Adjust chord block spacing based on time density
- **Minimum Width**: Ensure chord names are always readable
- **Maximum Width**: Prevent excessive spacing for long chord durations

### 7. User Experience Goals

- **Single Focus Point**: User keeps eyes in one area (no corner-chasing)
- **Peripheral Awareness**: Upcoming chords visible in peripheral vision
- **Natural Flow**: Left-to-right progression matches western reading patterns
- **Professional Appearance**: Clean, modern interface like pro music software

### 8. Edge Cases

- **Song Start**: Handle gracefully when no past chords exist
- **Song End**: Handle gracefully when no future chords exist
- **Dense Chords**: Compress spacing for rapid chord changes
- **Sparse Chords**: Expand spacing for long chord durations
- **Long Chord Names**: Truncate or use smaller font if necessary

### 9. Performance Requirements

- **Smooth Animation**: 60fps rendering with no stuttering
- **Responsive**: Adapts to different video sizes
- **Efficient**: Minimal CPU impact during playback

### 10. Accessibility

- **High Contrast**: Ensure readability in various lighting conditions
- **Clear Hierarchy**: Visual distinction between current/upcoming/past chords
- **Readable Text**: Appropriate font sizes for various screen sizes

## Implementation Notes

- Replace existing `renderCurrentChord` and `renderUpcomingChords` functions
- Create new timeline bar rendering system
- Maintain canvas-based approach for smooth animations
- Keep debug information panel for development

## Success Criteria

- ✅ User can see current chord without moving eyes from center
- ✅ Upcoming chords are visible in peripheral vision
- ✅ Smooth, professional animation that matches video playback
- ✅ Clear visual hierarchy between current/upcoming/past chords
- ✅ Works well across different video sizes and chord timing patterns
