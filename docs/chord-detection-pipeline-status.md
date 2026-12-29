> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Recognition benchmarks](benchmarks/README.md)

# Chord Detection Pipeline Test Rig - Current Status & Next Steps

## Current Status ✅

We have successfully implemented a **complete chord detection testing architecture** that replaces the problematic worker-based approach with a modular, debuggable system:

### ✅ Implemented Components

1. **Pipeline Architecture** (`chord-detection-pipeline.ts`)
   - 6-stage modular pipeline (Audio → FFT → Chromagram → Template Matching → Temporal → Post-processing)
   - Stage-by-stage performance monitoring
   - Configurable parameters for each stage
   - Detailed metadata collection

2. **Test Runner** (`pipeline-test-runner.ts`)
   - Single and multi-configuration testing
   - Statistical performance analysis
   - Accuracy calculation (overall, timing, chord type)
   - Bottleneck identification

3. **UI Testing Panel** (`PipelineTestPanel.tsx`)
   - Quick test with C major 100bpm file
   - Custom file testing
   - Stage performance analysis
   - Real-time results visualization

4. **Documentation**
   - Experiment tracking log (`chord-detection-pipeline-log.md`)
   - Implementation summary (`chord-detection-pipeline-implementation.md`)
   - This plan document

5. **Full Nx Validation** ✅
   - All linting passes
   - All type checking passes
   - All tests pass
   - All builds succeed

## Problem Analysis 📊

**Current Algorithm Performance (C Major 100bpm):**

- Original: 14.3% accuracy (over-detection, extended chord bias)
- Improved: 0% accuracy (too restrictive)
- Enhanced v3: 7.1% accuracy (too conservative)
- Balanced v4: 7.1% accuracy (still too conservative)

**Root Issues Identified:**

1. Worker-based testing made debugging impossible
2. No stage-by-stage visibility
3. Can't isolate failure points
4. No systematic improvement methodology

## What Needs Implementation 🔧

The pipeline architecture is complete, but **helper methods** need implementation:

### Stage 1: Audio Processing

```typescript
- applyWindow() - Windowing functions (Hann/Hamming/Blackman)
- resampleAudio() - Sample rate conversion
- normalizeAudio() - Audio level normalization
- calculateFrameEnergy() - Energy analysis
```

### Stage 2: FFT Analysis

```typescript
- computeFFT() - Fast Fourier Transform
- applyWindowing() - Window function application
- extractSpectralFeatures() - Frequency/magnitude extraction
```

### Stage 3: Chromagram Generation

```typescript
- computeChromagram() - Frequency to pitch class mapping
- applyHarmonicWeighting() - Harmonic emphasis
- foldOctaves() - 12-bin chroma representation
```

### Stage 4: Template Matching

```typescript
- createChordTemplates() - Template generation
- correlateWithTemplates() - Pattern matching
- calculateConfidenceScores() - Scoring algorithm
```

### Stage 5: Temporal Analysis

```typescript
- applyTemporalSmoothing() - Smoothing algorithms
- detectChordChanges() - Change point detection
- calculateStability() - Stability metrics
```

### Stage 6: Post-processing

```typescript
- applyConfidenceThreshold() - Filtering
- removeDuplicates() - Duplicate elimination
- interpolateGaps() - Gap filling
```

## Recommended Implementation Strategy 🚀

### Phase 1: Quick Validation (Day 1)

**Goal:** Get basic pipeline working to establish baseline

1. **Implement minimal FFT** using existing Web Audio API
2. **Create simple chromagram** with basic frequency mapping
3. **Use basic chord templates** (major/minor only)
4. **Run baseline test** on C major 100bpm
5. **Document initial results** in experiment log

### Phase 2: Stage Analysis (Day 2-3)

**Goal:** Identify weakest stages

1. **Analyze each stage output** for quality
2. **Identify bottlenecks** and failure points
3. **Document stage-specific issues**
4. **Prioritize improvement areas**

### Phase 3: Iterative Improvement (Day 4+)

**Goal:** Systematic improvement of weakest stages

1. **Improve lowest-performing stage** first
2. **Test single-stage improvements**
3. **Document before/after results**
4. **Move to next weakest stage**
5. **Track overall accuracy progression**

## Key Benefits of This Approach ✨

1. **🔍 Transparency:** Can see exactly where algorithm fails
2. **🧪 Testability:** Can test individual improvements in isolation
3. **📊 Measurability:** Clear metrics for each stage and overall
4. **🔄 Iterative:** Can improve incrementally without breaking everything
5. **📝 Documented:** Every experiment tracked for knowledge building
6. **🚀 Scalable:** Easy to add new stages or try different approaches

## Next Action Items 📝

1. **Implement basic helper methods** (Phase 1)
2. **Run first baseline test** with C major 100bpm
3. **Document results** in pipeline log
4. **Analyze stage performance** to identify weakest link
5. **Begin systematic improvement process**

This modular approach should help us move from the current poor performance (max 14.3% accuracy) to a much more effective chord detection system by allowing us to:

- See exactly where detection is failing
- Fix problems incrementally
- Build up a knowledge base of what works
- Systematically improve each component
