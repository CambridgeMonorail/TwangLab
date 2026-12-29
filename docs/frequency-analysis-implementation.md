> **Historical · Reviewed 29 December 2026** · [Archive](archive.md) · [Local analysis](local-analysis.md)

# 🔊 Frequency Analysis in TwangLab

## Overview

The TwangLab project implements frequency analysis as a critical stage in the chord detection pipeline. This document explains our current approach, implementation details, and the role of FFT (Fast Fourier Transform) in the system.

## 📁 Location in Project

The frequency analysis code is primarily located in:

```text
apps/chord-overlay-maker/src/app/utils/chord-detection-pipeline.ts
```

Additional frequency analysis code exists in the legacy worker files:

```text
apps/chord-overlay-maker/src/app/workers/
├── chord-worker.ts
├── chord-worker-v3.ts
├── chord-worker-v4.ts
└── chord-worker-improved.ts
```

## 🔧 Current Implementation

### Stage 2: Frequency Analysis Pipeline

Our frequency analysis is implemented as **Stage 2** in the modular chord detection pipeline:

```typescript
/**
 * Stage 2: Frequency Analysis
 * - FFT computation
 * - Frequency domain analysis
 * - Harmonic detection
 */
private async stage2_FrequencyAnalysis(segments: AudioSegment[]): Promise<FrequencyData[]>
```

### FFT Implementation Details

#### 1. Custom FFT Implementation

We currently use a **custom FFT implementation** rather than Web Audio API's AnalyserNode:

```typescript
private computeFFT(signal: Float32Array): { 
  frequencies: Float32Array; 
  magnitudes: Float32Array 
} {
  const N = signal.length;
  const fftSize = Math.pow(2, Math.ceil(Math.log2(N))); // Next power of 2
  
  // Pad signal to power of 2 if needed
  const paddedSignal = new Float32Array(fftSize);
  paddedSignal.set(signal);
  
  // Generate frequency bins
  for (let i = 0; i < fftSize / 2; i++) {
    frequencies[i] = (i * this.sampleRate) / fftSize;
  }
  
  // Basic magnitude calculation (simplified FFT)
  for (let k = 0; k < fftSize / 2; k++) {
    let real = 0;
    let imag = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = -2 * Math.PI * k * n / fftSize;
      real += paddedSignal[n] * Math.cos(angle);
      imag += paddedSignal[n] * Math.sin(angle);
    }
    
    magnitudes[k] = Math.sqrt(real * real + imag * imag) / N;
  }
  
  return { frequencies, magnitudes };
}
```

#### 2. Configuration Parameters

The FFT analysis is controlled by these configurable parameters:

```typescript
private config = {
  // Stage 2: FFT Analysis
  fftSize: 4096,                          // FFT size (power of 2)
  frequencyRange: { min: 80, max: 2000 }, // Musical frequency range
  
  // Stage 1: Audio Processing  
  frameSize: 4096,                        // Analysis frame size
  hopSize: 1024,                          // Frame overlap
  windowType: 'hann'                      // Window function
}
```

#### 3. Output Data Structure

The FFT analysis produces `FrequencyData` objects:

```typescript
export interface FrequencyData {
  frequencies: Float32Array;  // Frequency bins (Hz)
  magnitudes: Float32Array;   // Magnitude spectrum
  sampleRate: number;         // Audio sample rate
  frameSize: number;          // Analysis frame size
}
```

## 🎵 Musical Frequency Analysis

### Spectral Centroid Calculation

We calculate the **spectral centroid** to understand the "brightness" of the audio:

```typescript
private calculateSpectralCentroid(fd: FrequencyData): number {
  let weightedSum = 0;
  let magnitudeSum = 0;
  
  for (let i = 0; i < fd.frequencies.length; i++) {
    const magnitude = fd.magnitudes[i];
    weightedSum += fd.frequencies[i] * magnitude;
    magnitudeSum += magnitude;
  }
  
  return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
}
```

### Harmonic Content Analysis

We analyze **harmonic relationships** to detect musical content:

```typescript
private analyzeHarmonicContent(fd: FrequencyData): number {
  let harmonicStrength = 0;
  const fundamentalRange = { min: 80, max: 400 }; // Typical fundamental range
  
  for (let i = 0; i < fd.frequencies.length; i++) {
    const freq = fd.frequencies[i];
    
    if (freq >= fundamentalRange.min && freq <= fundamentalRange.max) {
      const magnitude = fd.magnitudes[i];
      
      // Look for harmonics (2x, 3x, 4x frequency)
      for (let harmonic = 2; harmonic <= 4; harmonic++) {
        const harmonicFreq = freq * harmonic;
        const harmonicIndex = this.findClosestFrequencyIndex(fd.frequencies, harmonicFreq);
        
        if (harmonicIndex >= 0) {
          const harmonicMagnitude = fd.magnitudes[harmonicIndex];
          harmonicStrength += magnitude * harmonicMagnitude / harmonic;
        }
      }
    }
  }
  
  return harmonicStrength;
}
```

## 📊 Quality Analysis

### Stage 2 Quality Metrics

The frequency analysis stage includes comprehensive quality analysis:

```typescript
private analyzeFrequencyAnalysisQuality(frequencyData: FrequencyData[], stageResult: StageResult): void {
  // Calculate quality metrics
  const spectralCentroids = frequencyData.map(fd => this.calculateSpectralCentroid(fd));
  const harmonicStrengths = frequencyData.map(fd => this.analyzeHarmonicContent(fd));
  const spectralFlux = this.calculateSpectralFlux(frequencyData);
  
  // Quality scoring (0-100)
  let qualityScore = 100;
  const issues: string[] = [];
  const recommendations: string[] = [];
  
  // Check spectral centroid (musical frequency range)
  const avgCentroid = spectralCentroids.reduce((a, b) => a + b, 0) / spectralCentroids.length;
  if (avgCentroid < 200) {
    qualityScore -= 20;
    issues.push("Spectral centroid too low (bass-heavy audio)");
    recommendations.push("Increase high-frequency content or adjust EQ");
  } else if (avgCentroid > 4000) {
    qualityScore -= 15;
    issues.push("Spectral centroid too high (harsh audio)");
    recommendations.push("Reduce high-frequency noise or adjust filtering");
  }
  
  // Check harmonic content
  const avgHarmonic = harmonicStrengths.reduce((a, b) => a + b, 0) / harmonicStrengths.length;
  if (avgHarmonic < 0.1) {
    qualityScore -= 30;
    issues.push("Low harmonic content detected");
    recommendations.push("Increase FFT size or adjust frequency range");
  }
  
  // Additional quality checks...
}
```

## 🔄 Alternative Approaches

### Legacy Worker Implementation

The older worker-based system used a different approach with:

- **Energy-based onset detection** for BPM analysis
- **Direct chromagram computation** from time-domain data
- **Fixed frequency analysis points** rather than sliding windows

### Potential Web Audio API Integration

We could potentially use Web Audio API's `AnalyserNode` for more efficient FFT:

```typescript
// Potential future implementation
const analyser = audioContext.createAnalyser();
analyser.fftSize = 4096;
const frequencyData = new Float32Array(analyser.frequencyBinCount);
analyser.getFloatFrequencyData(frequencyData);
```

## 🎯 Current Challenges & Opportunities

### Performance Considerations

1. **Custom FFT is O(N²)** - could be optimized with proper FFT algorithm
2. **Memory allocation** - creating new arrays for each segment
3. **No hardware acceleration** - Web Audio API might be faster

### Accuracy Improvements

1. **Window functions** - currently using basic windowing
2. **Overlap processing** - could improve temporal resolution
3. **Adaptive FFT size** - based on audio characteristics

### Quality Analysis Benefits

The new quality analysis system provides:

- **🟢 Green (80-100%)**: FFT working optimally
- **🟡 Yellow (50-79%)**: Some frequency analysis issues
- **🔴 Red (0-49%)**: Major problems with spectral analysis

## 📈 Integration with Pipeline

The frequency analysis feeds directly into **Stage 3: Chromagram Generation**:

```text
Audio Segments → FFT Analysis → Frequency Data → Chromagram → Chord Detection
```

Each stage can be individually analyzed and optimized using our quality metrics system.

## 🛠️ Configuration Options

Key parameters that can be tuned:

- **`fftSize`**: 1024, 2048, 4096, 8192 (higher = better frequency resolution, slower)
- **`frequencyRange`**: Focus analysis on musical frequencies (80-2000 Hz)
- **`frameSize`**: Analysis window size
- **`hopSize`**: Overlap between analysis windows

## 📝 Summary

Our frequency analysis implementation provides:

✅ **Custom FFT computation** for full control over the analysis  
✅ **Musical frequency focus** (80-2000 Hz range)  
✅ **Harmonic content detection** for chord-relevant audio  
✅ **Quality analysis** with actionable recommendations  
✅ **Configurable parameters** for different audio types  
✅ **Stage-by-stage testing** for systematic improvement  

The system is designed to be modular, testable, and incrementally improvable based on quality metrics from real audio analysis.
