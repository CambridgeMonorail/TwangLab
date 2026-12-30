> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Local analysis](local-analysis.md)

# Enhanced Chord Detection Algorithm (v3)

## Overview

The Enhanced Chord Detection Algorithm v3 is a significant improvement over both the original and "improved" algorithms, designed to address the real issues identified in testing while maintaining accuracy and musical relevance.

## Key Problems Addressed

Based on the test results analysis, the main issues were:

1. **Over-detection**: Original algorithm detected 33 chords instead of expected 14
2. **Extended chord bias**: Detecting C7, Fmaj7, Gmaj7 instead of simple C, F, G
3. **False positives**: 25 false positives in original algorithm
4. **Poor diminished detection**: Both algorithms failed to detect Bdim correctly

## Enhanced Algorithm Features

### 1. **Intelligent Chord Template Bias**

```typescript
// Enhanced bias values favor simple over complex chords
const majorBias = 1.2;      // Increased bias for major chords
const minorBias = 1.15;     // Increased bias for minor chords  
const dimBias = 1.0;        // Standard bias for diminished
const seventh7Bias = 0.8;   // Reduced bias for 7th chords
```

This ensures simple triads are preferred over extended chords when the harmonic content could match either.

### 2. **Enhanced Timing Strategy**

```typescript
// More conservative timing than original but responsive
if (bpmInfo.confidence > 0.3) {
  analysisInterval = bpmInfo.beatInterval / 3;     // Third-beat (vs quarter-beat)
  minChordDuration = bpmInfo.beatInterval * 0.75; // Slightly longer minimum
}
```

Reduces over-detection while maintaining musical timing accuracy.

### 3. **Confidence-Weighted Stability Tracking**

```typescript
// Track chord stability with confidence weighting
const recentChords: Array<{chord: string, confidence: number}> = [];
const stabilityWindow = 2; // Reduced from 3 for better responsiveness

// Stability requires 60% agreement with confidence weighting
const stability = chordCounts.get(bestChord).count / recentChords.length;
if (stability >= 0.6 && bestChord !== 'N') {
  // Accept stable chord
}
```

### 4. **Enhanced Harmonic Analysis**

```typescript
// Enhanced frequency weighting emphasizes chord fundamentals
const weight = freq < 200 ? 2.0 : (freq < 400 ? 1.5 : (freq < 600 ? 1.0 : 0.6));
outputChroma[pitchClass] += energy * weight;

// Improved noise gate and normalization  
const noiseThreshold = maxVal * 0.15; // 15% noise gate
if (maxVal > 0 && totalEnergy > 0.005) { // Higher energy threshold
  // Process signal
} else {
  outputChroma.fill(0); // Clear weak signals
}
```

### 5. **Musical Intelligence Post-Processing**

```typescript
// Remove short isolated chords (likely false positives)
if (duration < minDuration * 0.75) {
  const prev = processed[processed.length - 1];
  const nextChord = next ? next.name : (prev ? prev.name : 'N');
  
  // If surrounded by same chord, skip this detection
  if (prev && next && prev.name === nextChord && prev.name !== current.name) {
    continue; // Skip false positive
  }
}
```

### 6. **Adaptive Confidence Thresholds**

```typescript
// Require higher confidence for complex chords
const minConfidence = newChord.chord.includes('7') || newChord.chord.includes('sus') ? 0.7 : 0.5;
if (newChord.confidence < minConfidence) return false;

// Boost confidence for simple chords
if (!bestChord.includes('7') && !bestChord.includes('sus') && !bestChord.includes('add')) {
  confidence *= 1.2;
}
```

## Expected Improvements

Based on the C major scale test case, the enhanced algorithm should:

1. **Reduce over-detection**: From 33 detections to ~14-16 expected
2. **Prefer simple chords**: Detect C, F, G instead of C7, Fmaj7, Gmaj7
3. **Better diminished detection**: Properly identify Bdim instead of Bm
4. **Maintain timing**: Keep the 92.5% timing accuracy from original
5. **Reduce false positives**: Significantly fewer than 25 false positives

## Implementation

The enhanced algorithm is implemented in:

- `chord-worker-v3.ts` - Enhanced chord detection worker
- `ChordDetectionComparison.tsx` - Testing interface component
- `ChordDetectionTestPage.tsx` - Test page for comparisons

## Testing

To test the enhanced algorithm:

1. Use the comparison interface to test all three algorithms
2. Compare results on the C major 100bpm test file
3. Evaluate based on:
   - Total chord count (should be closer to 14)
   - Chord types (should prefer simple triads)
   - Timing accuracy (should maintain 90%+)
   - False positive rate (should be significantly reduced)

## Benefits Over Previous Approaches

### vs Original Algorithm

- ✅ Reduces over-detection through conservative timing
- ✅ Prefers simple chords through enhanced bias
- ✅ Better false positive filtering
- ✅ Maintains timing accuracy and comprehensive templates

### vs "Improved" Algorithm

- ✅ Maintains chord detection capability (vs 0% accuracy)
- ✅ Keeps timing accuracy (vs complete loss)
- ✅ Uses proven BPM-based approach
- ✅ Comprehensive chord templates for real-world music

## Conclusion

The Enhanced Chord Detection Algorithm v3 represents a thoughtful evolution that addresses real problems while preserving the strengths of the original implementation. It should provide significantly better results for the C major test case and real-world music analysis.
