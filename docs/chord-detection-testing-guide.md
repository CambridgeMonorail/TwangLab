> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# Chord Detection Testing & Debugging Guide

This guide provides a comprehensive approach to testing and improving chord detection accuracy using the new testing framework.

## 🎯 Testing Strategy Overview

We've implemented a robust testing system with the following components:

### 1. Test Infrastructure

- **`ChordDetectionTestPanel`**: UI component in the "Test" tab for running tests
- **`chord-detection-test.ts`**: Testing utilities with accuracy analysis
- **`chord-detection-debug.ts`**: Debug utilities with detailed logging
- **Test Progressions**: Predefined expected results for known test files

### 2. Test File: `c major 100bpm.mp4`

Supply your own local copy of this recording for accuracy checks. It is excluded from Git. Use Debug mode for other recordings.

This controlled test file contains:

- **Key**: C Major
- **BPM**: 100
- **Progression**: C - Dm - Em - F - G - Am - Bdim (played twice)
- **Timing**: ~2.4 seconds per chord (4 beats at 100 BPM)

Expected sequence:

```
0.0s  - C major (I)     - C-E-G
2.4s  - D minor (ii)    - D-F-A  
4.8s  - E minor (iii)   - E-G-B
7.2s  - F major (IV)    - F-A-C
9.6s  - G major (V)     - G-B-D
12.0s - A minor (vi)    - A-C-E
14.4s - B diminished    - B-D-F
16.8s - (repeat sequence)
```

## 🧪 How to Run Tests

### 1. Access the Test Panel

1. Open the application
2. Navigate to the **"Test"** tab
3. You'll see two modes: **"Accuracy Test"** and **"Debug Analysis"**

### 2. Accuracy Test Mode

- **Purpose**: Compare detected chords against known progression
- **Input**: Must use predefined test files (like `c major 100bpm.mp4`)
- **Output**: Detailed accuracy metrics and timing analysis

**Steps:**

1. Select "Accuracy Test" mode
2. Upload your local copy of `c major 100bpm.mp4`
3. Review results:
   - Overall accuracy percentage
   - Timing accuracy
   - Detailed chord-by-chord comparison
   - False positive count

### 3. Debug Analysis Mode

- **Purpose**: Deep dive into detection algorithm behavior
- **Input**: Any audio/video file
- **Output**: BPM detection info, analysis parameters, debug logs

**Steps:**

1. Select "Debug Analysis" mode
2. Upload any audio file
3. Review detailed information:
   - BPM detection results
   - Analysis parameters used
   - Raw vs. smoothed chord counts
   - Step-by-step debug logs

## 📊 Interpreting Results

### Accuracy Metrics

**Good Performance Indicators:**

- Overall Accuracy: >70%
- Timing Accuracy: >70%
- Low false positive rate (<20% of detections)
- Average timing error: <0.5 seconds

**Poor Performance Indicators:**

- Overall Accuracy: <50%
- High false positive rate (>50% of detections)
- Large timing errors (>1.0 seconds)
- Many missed detections

### Common Issues & Solutions

#### Issue 1: Low Overall Accuracy

**Symptoms:** Many wrong chord detections
**Potential Causes:**

- Chord template matching not working properly
- Chromagram analysis issues
- Insufficient harmonic analysis

**Debug Steps:**

1. Run debug mode to examine chromagram data
2. Check if dominant pitches align with expected chords
3. Review chord template definitions

#### Issue 2: Poor Timing Accuracy

**Symptoms:** Right chords detected at wrong times
**Potential Causes:**

- BPM detection failure
- Musical quantization issues
- Onset detection problems

**Debug Steps:**

1. Check BPM detection confidence in debug output
2. Verify analysis interval calculations
3. Review beat alignment logic

#### Issue 3: Too Many False Positives

**Symptoms:** Many extra chord detections
**Potential Causes:**

- Insufficient smoothing
- Too sensitive chord change detection
- Poor noise filtering

**Debug Steps:**

1. Compare raw vs. final detection counts
2. Adjust minimum chord duration thresholds
3. Review smoothing algorithm parameters

## 🔧 Debugging Workflow

### Step 1: Run Initial Test

```
1. Load c major 100bpm.mp4 in Accuracy Test mode
2. Note overall accuracy percentage
3. Identify specific problem areas (timing vs. chord recognition)
```

### Step 2: Deep Debug Analysis

```
1. Switch to Debug Analysis mode
2. Load the same file
3. Examine:
   - BPM detection (should be ~100 BPM with high confidence)
   - Analysis parameters (should use BPM-based intervals)
   - Raw detection count vs. final count
```

### Step 3: Parameter Analysis

```
Key Questions to Answer:
- Is BPM correctly detected as 100?
- Are analysis intervals appropriate (~0.15s for quarter-beat)?
- Is minimum duration reasonable (~0.30s for half-beat)?
- Are chord templates matching expected pitch content?
```

### Step 4: Algorithm Adjustments

Based on findings, consider adjusting:

**In `chord-worker.ts`:**

- BPM detection sensitivity
- Chord template definitions
- Chromagram analysis parameters
- Smoothing algorithm thresholds

**In `MusicalChordDetector`:**

- Frame size and hop size
- Frequency range analysis
- Harmonic weighting factors

## 🎵 Advanced Testing Scenarios

### Test 1: BPM Edge Cases

Create test files at different tempos:

- 60 BPM (slow)
- 180 BPM (fast)
- Variable tempo

### Test 2: Complex Progressions

Test with:

- Jazz progressions (7th chords, extensions)
- Modal progressions
- Chromatic progressions

### Test 3: Audio Quality Variations

Test with:

- Different bit rates
- Compressed audio
- Background noise

## 📈 Performance Optimization

### Current Performance Targets

- **Processing Speed**: 0.2-0.8x real-time
- **Memory Usage**: <15MB for 3-minute song
- **Accuracy**: >80% on simple progressions

### Optimization Opportunities

1. **FFT Library Integration**: Replace DFT with optimized FFT
2. **WebAssembly**: Compile core algorithms to WASM
3. **Neural Networks**: ML-based chord recognition
4. **Real-time Processing**: Streaming analysis

## 🔍 Troubleshooting Common Problems

### Problem: "No test progression defined"

**Solution:** Currently only `c major 100bpm.mp4` has a defined test progression. Use Debug mode for other files or add new progressions to `TEST_PROGRESSIONS`.

### Problem: Worker fails to load

**Solution:** Check browser console for worker errors. Ensure all imports are properly typed.

### Problem: Audio extraction fails

**Solution:** Verify file format support. Try re-encoding problematic files to MP4 with AAC audio.

### Problem: Very slow processing

**Solution:**

1. Check if BPM detection is working (should complete in ~1-2 seconds)
2. Verify analysis interval calculations
3. Consider reducing audio quality for testing

## 📋 Next Steps for Improvement

### Immediate Actions

1. **Test with known file**: Run `c major 100bpm.mp4` to establish baseline
2. **Identify primary issue**: Timing vs. chord recognition accuracy
3. **Targeted improvements**: Focus on the biggest problem area

### Medium-term Goals

1. **Expand test suite**: Add more test progressions
2. **Algorithm refinements**: Based on test results
3. **Performance optimization**: Reduce processing time

### Long-term Vision

1. **Machine learning integration**: Neural network chord recognition
2. **Real-time processing**: Live audio analysis
3. **Advanced features**: Key detection, genre adaptation

---

## 🚀 Getting Started

1. **Navigate to Test tab** in the application
2. **Upload `c major 100bpm.mp4`** in Accuracy Test mode
3. **Review results** and identify improvement areas
4. **Switch to Debug mode** for detailed analysis
5. **Use findings** to guide algorithm improvements

This testing framework provides the foundation for systematic chord detection improvement. Use it to validate changes and track progress toward better accuracy.
