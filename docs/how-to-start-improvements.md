> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# 🚀 HOW TO START: Incremental Pipeline Improvement

## ✅ Quick Start Guide (Do This Now)

### Step 1: Start the App & Run Baseline Test
```bash
# 1. Start development server
pnpm run serve

# 2. Open browser to localhost:4200 (or shown URL)
# 3. Navigate to "Test" tab
# 4. Upload your local copy of "c major 100bpm.mp4"
# 5. Click "Run Baseline Test"
```

### Step 2: Document Your Baseline
- Switch to "Markdown Output" tab
- Copy the generated markdown
- Paste it into `docs/chord-detection-pipeline-log.md` 
- This becomes your starting point for comparison

### Step 3: Identify Your First Target
Look at the stage visualization and find:
- **Slowest stage** (highest duration)
- **Memory hog** (highest memory usage)
- **Lowest confidence** (worst chord detection quality)

## 🎯 Your First Improvement Experiment

### Example: If "Frequency Analysis" is slowest...

**Current Problem**: Stage takes 50ms when it should take <10ms

**Hypothesis**: FFT window size (4096) is too large

**Test**: Try smaller window size

1. **Edit Configuration**
   ```typescript
   // In apps/chord-overlay-maker/src/app/utils/chord-detection-pipeline.ts
   // Line ~80 in constructor, change:
   
   frameSize: 2048,  // Was 4096
   hopSize: 512,     // Was 1024
   ```

2. **Run A/B Test**
   - Test with new settings
   - Compare duration, memory, and accuracy
   - Document results

3. **Repeat with Different Values**
   - Try frameSize: 1024, hopSize: 256
   - Try frameSize: 8192, hopSize: 2048
   - Find the sweet spot

## 🔧 Configuration Settings to Experiment With

### Audio Preprocessing (Stage 1)
```typescript
windowType: 'hann' | 'hamming' | 'blackman'
frameSize: 1024 | 2048 | 4096 | 8192
hopSize: 256 | 512 | 1024 | 2048
```

### Frequency Analysis (Stage 2)
```typescript
fftSize: 1024 | 2048 | 4096 | 8192
frequencyRange: { min: 80, max: 2000 } // Try different ranges
```

### Chromagram (Stage 3)
```typescript
chromaBins: 12 | 24 | 36
chromaMethod: 'cqt' | 'fft' | 'harmonic'
noiseGate: 0.05 | 0.1 | 0.2 | 0.3
```

### Template Matching (Stage 4)
```typescript
templateSet: 'basic' | 'comprehensive' | 'simple'
matchingMethod: 'euclidean' | 'cosine' | 'correlation'
```

### Temporal Analysis (Stage 5)
```typescript
stabilityWindow: 1 | 3 | 5 | 7
confidenceThreshold: 0.3 | 0.5 | 0.7
temporalSmoothing: true | false
```

### Post-processing (Stage 6)
```typescript
minChordDuration: 0.25 | 0.5 | 1.0
falsePositiveFilter: true | false
musicalValidation: true | false
```

## 📊 What Success Looks Like

### Target Metrics (for c major 100bpm.mp4)
- **Total Processing Time**: <100ms (currently ~500ms+)
- **Chord Detection Accuracy**: >70% (currently ~14%)
- **False Positives**: <5 chords
- **Detected Chord Count**: 12-16 (expected ~14)

### Stage Performance Targets
- **Stage 1 (Audio)**: <2ms per second of audio
- **Stage 2 (FFT)**: <5ms per second of audio
- **Stage 3 (Chroma)**: <3ms per second of audio
- **Stage 4 (Templates)**: <8ms per second of audio
- **Stage 5 (Temporal)**: <2ms per second of audio
- **Stage 6 (Post)**: <1ms per second of audio

## 🔄 Improvement Loop

1. **Baseline Test** → Identify weakest stage
2. **Form Hypothesis** → What might be wrong?
3. **Change Config** → Test one variable at a time
4. **A/B Test** → Compare before/after
5. **Document** → Add results to pipeline log
6. **Repeat** → Move to next weakest stage

## 🎯 Recommended Order of Attack

### Week 1: Quick Performance Wins
1. **FFT Window Size** - Usually biggest performance impact
2. **Chromagram Method** - Switch to faster algorithm
3. **Template Set Size** - Reduce from comprehensive to basic

### Week 2: Accuracy Improvements  
1. **Noise Gate Tuning** - Find optimal threshold
2. **Frequency Range** - Focus on chord-relevant frequencies
3. **Temporal Smoothing** - Reduce false chord changes

### Week 3: Fine-tuning
1. **Window Function** - Optimize for harmonic detection
2. **Confidence Thresholds** - Balance detection vs false positives
3. **Musical Validation** - Add domain knowledge rules

## 🚀 Start NOW

1. Run `pnpm run serve`
2. Go to Test tab
3. Upload `c major 100bpm.mp4`
4. Click "Run Baseline Test"
5. Find your slowest stage
6. Make your first configuration change
7. Test and compare!

The pipeline testing interface will show you exactly what's happening at each stage, making it easy to see the impact of your changes.

---

*Remember: Change ONE thing at a time, test it, document it, then move to the next improvement.*
