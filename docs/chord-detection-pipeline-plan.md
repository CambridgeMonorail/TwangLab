> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# Chord Detection Pipeline Test Rig - Implementation Plan

## Problem Analysis

Current chord detection algorithms show poor performance:

- Original: 14.3% accuracy (over-detection, false positives)
- Improved: 0% accuracy (under-detection)
- Enhanced v3: 7.1% accuracy (severe under-detection)
- Balanced v4: 7.1% accuracy (under-detection)

**Root Issues:**

1. Worker-based testing makes debugging difficult
2. No visibility into intermediate stages
3. Can't isolate which part of the pipeline is failing
4. No systematic way to test incremental improvements

## Proposed Architecture: Modular Pipeline

### Stage 1: Audio Processing

**Input:** Audio file/buffer
**Output:** Normalized audio samples

**Responsibilities:**

- Audio loading and decoding
- Sample rate normalization
- Windowing preparation

**Test Points:**

- Audio quality validation
- Sample rate verification
- Window overlap validation

### Stage 2: Frequency Analysis (FFT)

**Input:** Audio samples
**Output:** Frequency domain data

**Responsibilities:**

- FFT computation
- Windowing (Hann, Hamming, etc.)
- Overlap processing

**Test Points:**

- FFT accuracy validation
- Window function effectiveness
- Frequency resolution analysis

### Stage 3: Chromagram Generation

**Input:** FFT data
**Output:** 12-bin chromagram

**Responsibilities:**

- Frequency-to-pitch mapping
- Harmonic weighting
- Octave folding

**Test Points:**

- Pitch detection accuracy
- Harmonic content analysis
- Chromagram visualization

### Stage 4: Chord Template Matching

**Input:** Chromagram
**Output:** Chord confidence scores

**Responsibilities:**

- Template correlation
- Chord type recognition
- Confidence scoring

**Test Points:**

- Template effectiveness
- Confidence score distribution
- False positive analysis

### Stage 5: Temporal Analysis

**Input:** Chord confidence scores over time
**Output:** Smoothed chord probabilities

**Responsibilities:**

- Temporal smoothing
- Change detection
- Stability analysis

**Test Points:**

- Smoothing effectiveness
- Change detection sensitivity
- Stability vs responsiveness

### Stage 6: Post-Processing

**Input:** Smoothed chord probabilities
**Output:** Final chord sequence

**Responsibilities:**

- Threshold application
- Duplicate removal
- Minimum duration enforcement

**Test Points:**

- Threshold optimization
- Duration filtering effectiveness
- Final accuracy validation

## Implementation Steps

### Step 1: Create Pipeline Architecture (Day 1)

1. **Create base pipeline class** (`chord-detection-pipeline.ts`)
   - Stage interface definitions
   - Pipeline orchestration
   - Configuration management
   - Performance metrics collection

2. **Create test runner** (`pipeline-test-runner.ts`)
   - Single test execution
   - Multi-configuration testing
   - Stage-by-stage analysis
   - Performance benchmarking

3. **Create experiment log** (`chord-detection-experiments.md`)
   - Hypothesis tracking
   - Test results documentation
   - Configuration comparisons
   - Improvement roadmap

### Step 2: Implement Basic Stages (Day 2)

1. **Audio Processing Stage**
   - File loading utilities
   - Sample rate conversion
   - Basic windowing

2. **FFT Stage**
   - FFT implementation or library integration
   - Window function application
   - Overlap processing

3. **Basic Chromagram Stage**
   - Simple frequency-to-pitch mapping
   - Basic octave folding
   - 12-bin output

### Step 3: Create Testing Infrastructure (Day 3)

1. **Test UI Component** (`PipelineTestPanel.tsx`)
   - Quick test execution
   - Stage visualization
   - Configuration adjustment
   - Results comparison

2. **Baseline Testing**
   - Run C major 100bpm test
   - Document stage-by-stage results
   - Identify weakest stages

### Step 4: Iterative Improvement (Days 4-N)

1. **Stage Analysis**
   - Identify lowest-performing stage
   - Research improvement techniques
   - Implement and test changes

2. **Configuration Optimization**
   - Parameter tuning
   - A/B testing
   - Performance validation

3. **Documentation**
   - Record all experiments
   - Track improvement metrics
   - Build knowledge base

## Success Metrics

### Stage-Level Metrics

- **Audio Processing:** Clean signal, correct sample rate
- **FFT:** Accurate frequency representation
- **Chromagram:** Clear pitch peaks, low noise
- **Template Matching:** High confidence for correct chords
- **Temporal Analysis:** Smooth transitions, stable regions
- **Post-Processing:** Clean output, minimal false positives

### Overall Metrics

- **Accuracy:** > 80% chord detection accuracy
- **Timing:** < 0.5s average timing error
- **False Positives:** < 10% of total detections
- **Performance:** Real-time processing capability

## File Structure

```text
apps/chord-overlay-maker/src/app/
├── utils/
│   ├── chord-detection-pipeline.ts      # Main pipeline class
│   ├── pipeline-test-runner.ts          # Test execution
│   └── pipeline-stages/                 # Individual stage implementations
│       ├── audio-processing.ts
│       ├── fft-analysis.ts
│       ├── chromagram-generation.ts
│       ├── chord-template-matching.ts
│       ├── temporal-analysis.ts
│       └── post-processing.ts
├── components/
│   └── PipelineTestPanel.tsx            # Testing UI
└── types/
    └── pipeline-types.ts                # Type definitions

docs/
├── chord-detection-experiments.md       # Experiment log
└── chord-detection-pipeline-plan.md     # This document
```

## Next Steps

1. **Implement basic pipeline architecture**
2. **Create simple test runner**
3. **Run baseline tests on C major 100bpm**
4. **Identify weakest stage**
5. **Begin iterative improvement process**

This approach will give us:

- ✅ Clear visibility into each stage
- ✅ Ability to test incremental changes
- ✅ Systematic improvement tracking
- ✅ Easier debugging and optimization
- ✅ Knowledge base for future improvements
