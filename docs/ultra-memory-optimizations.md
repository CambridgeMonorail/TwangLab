# Ultra Memory Optimizations for Chord Diagrams

## Overview

This document describes the ultra-aggressive memory optimizations implemented to prevent browser crashes when dealing with complex songs containing many unique chords (20+ unique chords).

## Problem Analysis

- **Root Cause**: SVGuitar.js chord diagram rendering consumed excessive memory with complex songs
- **Trigger**: Songs with 20+ unique chords would crash browsers after rendering 4-5 diagrams
- **Memory Pattern**: Memory usage spikes during SVG creation and image caching

## Ultra-Aggressive Optimizations Implemented

### 1. Emergency Circuit Breaker System

```typescript
// Global memory monitoring for complex songs
- Monitors memory usage via performance.memory API
- Automatically enables "Emergency Memory Mode" when memory usage > 80%
- Disables all chord diagrams in emergency mode
- Visual indicator shows emergency mode to user
```

### 2. Ultra-Strict Cache Management

```typescript
// Adaptive cache sizing based on song complexity
const ULTRA_SMART_CACHE_SIZE = uniqueChords.length > 15 ? 8 : Math.min(uniqueChords.length + 3, 12);

// Hard emergency limit
if (diagramCache.current.size > 15) {
    diagramCache.current.clear(); // Clear ALL cache
}
```

### 3. Complex Song Detection & Mode Switching

```typescript
// Different rendering modes based on song complexity
if (uniqueChords.length > 20 && state.isPlaying && chord.state !== 'current') {
    // Only show current chord diagram during playback for very complex songs
    return;
}

if (uniqueChords.length > 15) {
    // Use smallest possible diagram options
    // Enable ultra-aggressive throttling
    // Limit preloading to max 8 chords
}
```

### 4. Minimized SVG Generation

```typescript
// Ultra-compact diagram options for complex songs
const diagramOptions = {
    width: uniqueChords.length > 15 ? 40 : 50,  // Much smaller
    height: uniqueChords.length > 15 ? 50 : 60,
    style: {
        fontSize: uniqueChords.length > 15 ? 6 : 8,        // Smaller fonts
        stringSpacing: uniqueChords.length > 15 ? 4 : 5,   // Tighter spacing
        fretSpacing: uniqueChords.length > 15 ? 5 : 6,     // Reduced spacing
    }
};
```

### 5. Ultra-Strict SVG Size Limits

```typescript
// Progressive size limits based on song complexity
const sizeLimit = uniqueChords.length > 15 ? 10000 :    // Very strict for complex songs
                  uniqueChords.length > 10 ? 15000 :    // Moderate for medium songs
                  20000;                                // Standard for simple songs

if (result.svg.length > sizeLimit) {
    // Reject SVG entirely
    return;
}
```

### 6. Intelligent Preloading Limits

```typescript
// Severely limited preloading for complex songs
const maxPreload = Math.min(uniqueChords.length, 8);   // Max 8 chords preloaded
const shouldPreload = uniqueChords.length <= 12;       // No preloading for 13+ unique chords

// Ultra-aggressive throttling
setTimeout(() => loadChord(index + 1), 500);           // 500ms delays between preloads
```

### 7. Race Condition Protection

```typescript
// Multiple safety checks during async operations
if (diagramCache.current.size >= 12) {
    console.warn('🚨 Cache at emergency size, skipping cache');
    return;
}

// Double-check before adding to cache
if (diagramCache.current.size < ULTRA_SMART_CACHE_SIZE) {
    diagramCache.current.set(cacheKey, img);
} else {
    console.warn('⚠️ Cache full during load, not adding');
}
```

### 8. Enhanced Error Handling

```typescript
// Comprehensive try-catch blocks around all diagram operations
// Graceful degradation when memory limits exceeded
// Detailed logging for debugging memory issues
```

## Musical Intelligence Enhancements

### Complexity-Based Strategies

- **Simple Songs (≤6 unique chords)**: Full optimization, preload all chords
- **Medium Songs (7-12 unique chords)**: Moderate optimization, limited preloading
- **Complex Songs (13-20 unique chords)**: Aggressive optimization, minimal preloading
- **Very Complex Songs (20+ unique chords)**: Emergency mode, current chord only

### Chord Frequency Analysis

```typescript
// Prioritize common chords (appearing 3+ times) for caching
const chordFrequency = state.chords.filter(c => c.name === chord.name).length;
const isCommonChord = chordFrequency >= 3;
```

## Performance Monitoring

### Memory Metrics Tracked

- Diagram cache size
- SVG content size (bytes)
- Browser memory usage (when available)
- Chord complexity metrics

### Emergency Triggers

- Cache size > 15 diagrams
- Memory usage > 80% of heap limit
- SVG size exceeding complexity-based limits
- Failed SVG generation attempts

## User Experience

### Visual Feedback

- Emergency mode indicator in top-right corner
- Console logging for debugging
- Graceful degradation (chords still show as text even without diagrams)

### Performance Characteristics

- **Simple songs**: No noticeable impact
- **Medium songs**: Slight preloading delay
- **Complex songs**: Diagrams appear on-demand only
- **Emergency mode**: Text-only chords, maximum stability

## Testing Strategy

### Test Scenarios

1. **Simple songs (4-6 unique chords)**: Verify normal operation
2. **Medium songs (8-12 unique chords)**: Check optimized caching
3. **Complex songs (15-20 unique chords)**: Test aggressive limits
4. **Very complex songs (20+ unique chords)**: Verify emergency mode activation

### Memory Stress Testing

- Rapid chord switching
- Extended playback sessions
- Multiple browser tabs
- Low-memory devices

## Implementation Notes

### Browser Compatibility

- Emergency mode detection requires `performance.memory` API (Chromium-based browsers)
- Fallback cache limits for browsers without memory API
- Progressive enhancement approach

### Future Optimizations

- WebAssembly chord diagram generation
- Service Worker caching
- IndexedDB persistence for chord diagrams
- Progressive diagram enhancement based on viewport
