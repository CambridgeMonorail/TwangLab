// Web Worker for chord detection
// Using enhanced chord detection with BPM detection and musical quantization

declare const self: DedicatedWorkerGlobalScope;

type ChordWorkerMessage = {
  pcm: Float32Array;
  sampleRate: number;
};

type ChordResult = {
  name: string;
  time: number;
};

type BPMInfo = {
  bpm: number;
  confidence: number;
  beatInterval: number; // seconds per beat
};

/**
 * Enhanced chord detection with BPM detection and musical quantization
 * Combines chromagram-based chord detection with tempo analysis for musically-aligned results
 */
class MusicalChordDetector {
  private frameSize: number;
  private hopSize: number;
  private sampleRate: number;

  constructor(frameSize = 2048, sampleRate = 44100) {
    this.frameSize = frameSize;
    this.hopSize = frameSize / 2; // 50% overlap for better performance
    this.sampleRate = sampleRate;
  }

  /**
   * Detect BPM using onset detection and autocorrelation
   * This provides tempo information to guide chord change quantization
   */
  private detectBPM(pcm: Float32Array): BPMInfo {
    // Use a smaller hop size for better onset detection resolution
    const bpmHopSize = 512; // ~86 FPS for 44.1kHz
    const numFrames = Math.floor((pcm.length - this.frameSize) / bpmHopSize) + 1;
    
    // Limit analysis to first 30 seconds for performance (sufficient for BPM detection)
    const maxFramesForBPM = Math.min(numFrames, Math.floor(30 * this.sampleRate / bpmHopSize));
    
    console.log(`BPM detection: analyzing ${maxFramesForBPM} frames (${(maxFramesForBPM * bpmHopSize / this.sampleRate).toFixed(1)}s)`);
    
    // Pre-allocate arrays for efficiency
    const frame = new Float32Array(this.frameSize);
    const onsetStrength: number[] = [];
    
    let prevEnergySum = 0;
    
    // Detect onsets using spectral flux (energy increase detection)
    for (let i = 0; i < maxFramesForBPM; i++) {
      const start = i * bpmHopSize;
      const end = Math.min(start + this.frameSize, pcm.length);
      
      if (start >= pcm.length) break;
      
      // Copy frame data
      frame.fill(0);
      for (let j = 0; j < end - start; j++) {
        frame[j] = pcm[start + j];
      }
      
      // Compute spectral energy in onset-sensitive frequency bands (roughly 200Hz - 2kHz)
      let energySum = 0;
      const binStart = Math.floor(200 * this.frameSize / this.sampleRate);
      const binEnd = Math.floor(2000 * this.frameSize / this.sampleRate);
      
      // Simple energy calculation in frequency domain (approximated)
      for (let k = binStart; k < binEnd && k < frame.length; k++) {
        energySum += frame[k] * frame[k];
      }
      
      // Onset strength is the positive derivative of energy
      const onset = Math.max(0, energySum - prevEnergySum);
      onsetStrength.push(onset);
      prevEnergySum = energySum;
    }
    
    // Find BPM using autocorrelation of onset strength
    const bpm = this.findBPMFromOnsets(onsetStrength, bpmHopSize);
    
    return {
      bpm: bpm.bpm,
      confidence: bpm.confidence,
      beatInterval: 60 / bpm.bpm
    };
  }

  /**
   * Find BPM using autocorrelation of onset strength signal
   */
  private findBPMFromOnsets(onsetStrength: number[], hopSize: number): { bpm: number; confidence: number } {
    if (onsetStrength.length < 100) {
      return { bpm: 120, confidence: 0 }; // Default fallback
    }
    
    // Normalize onset strength
    const maxOnset = Math.max(...onsetStrength);
    if (maxOnset === 0) {
      return { bpm: 120, confidence: 0 };
    }
    
    const normalized = onsetStrength.map(x => x / maxOnset);
    
    // Autocorrelation for lag detection
    const frameRate = this.sampleRate / hopSize; // frames per second
    const minBPM = 60; // minimum reasonable BPM
    const maxBPM = 200; // maximum reasonable BPM
    
    const minLag = Math.floor(60 * frameRate / maxBPM); // frames per beat at max BPM
    const maxLag = Math.floor(60 * frameRate / minBPM); // frames per beat at min BPM
    
    let bestBPM = 120;
    let bestCorrelation = 0;
    
    // Test different lag values (beat intervals)
    for (let lag = minLag; lag <= maxLag && lag < normalized.length / 2; lag++) {
      let correlation = 0;
      let count = 0;
      
      // Compute autocorrelation at this lag
      for (let i = 0; i < normalized.length - lag; i++) {
        correlation += normalized[i] * normalized[i + lag];
        count++;
      }
      
      if (count > 0) {
        correlation /= count;
        
        // Convert lag to BPM
        const bpm = (60 * frameRate) / lag;
        
        // Prefer common BPM ranges (boost confidence for typical music tempos)
        let boost = 1.0;
        if (bpm >= 110 && bpm <= 140) boost = 1.2; // Common pop/rock range
        if (bpm >= 80 && bpm <= 110) boost = 1.1;  // Slower songs
        if (bpm >= 140 && bpm <= 180) boost = 1.1; // Faster songs
        
        const boostedCorrelation = correlation * boost;
        
        if (boostedCorrelation > bestCorrelation) {
          bestCorrelation = boostedCorrelation;
          bestBPM = bpm;
        }
      }
    }
    
    console.log(`BPM detection result: ${bestBPM.toFixed(1)} BPM (confidence: ${bestCorrelation.toFixed(3)})`);
    
    return {
      bpm: Math.round(bestBPM),
      confidence: bestCorrelation
    };
  }
  /**
   * Detect chords with BPM-aware temporal quantization
   * This dramatically reduces excessive chord detections by aligning changes to musical beats
   */
  async detectChords(pcm: Float32Array): Promise<ChordResult[]> {
    const audioDurationSeconds = pcm.length / this.sampleRate;
    console.log(`Starting chord detection for ${audioDurationSeconds.toFixed(2)}s of audio`);
    
    // Step 1: Detect BPM to inform temporal quantization
    const bpmInfo = this.detectBPM(pcm);
    
    // Step 2: Use BPM to determine appropriate chord analysis intervals
    // Instead of analyzing every frame (~43 FPS), analyze at musically-relevant intervals
    let analysisInterval: number;
    let minChordDuration: number;
    
    if (bpmInfo.confidence > 0.3) {
      // High confidence BPM detection - use musical time
      const beatLength = bpmInfo.beatInterval; // seconds per beat
      
      // Analyze every quarter beat for responsiveness but not excessive detail
      analysisInterval = beatLength / 4; // 4 analysis points per beat
      minChordDuration = beatLength / 2; // minimum chord duration is half a beat
      
      console.log(`Using BPM-based analysis: ${bpmInfo.bpm} BPM, interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    } else {
      // Low confidence BPM - use conservative time-based intervals
      analysisInterval = 0.25; // 250ms intervals (4 FPS)
      minChordDuration = 0.5;   // 500ms minimum duration
      
      console.log(`Using time-based analysis (BPM confidence too low): interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    }
    
    // Step 3: Analyze chords at musical intervals instead of every audio frame
    const results: ChordResult[] = [];
    const numAnalysisPoints = Math.floor(audioDurationSeconds / analysisInterval);
    
    console.log(`Will analyze ${numAnalysisPoints} time points (vs ~${Math.floor(audioDurationSeconds * 43)} raw frames)`);
    
    // Pre-allocate reusable arrays for memory efficiency
    const analysisFrameSize = Math.floor(analysisInterval * this.sampleRate);
    const analysisFrame = new Float32Array(Math.max(analysisFrameSize, this.frameSize));
    const chroma = new Float32Array(12);
    
    for (let i = 0; i < numAnalysisPoints; i++) {
      const timeSeconds = i * analysisInterval;
      const sampleStart = Math.floor(timeSeconds * this.sampleRate);
      const sampleEnd = Math.min(sampleStart + analysisFrameSize, pcm.length);
      
      if (sampleStart >= pcm.length) break;
      
      // Extract audio segment for analysis
      analysisFrame.fill(0);
      for (let j = 0; j < sampleEnd - sampleStart; j++) {
        analysisFrame[j] = pcm[sampleStart + j];
      }
      
      // Compute chromagram and detect chord
      this.computeChromagram(analysisFrame, chroma);
      const chord = this.detectChordFromChroma(chroma);
      
      // Only add if different from previous chord or first detection
      if (results.length === 0 || results[results.length - 1].name !== chord) {
        results.push({
          name: chord,
          time: parseFloat(timeSeconds.toFixed(2))
        });
      }
      
      // Yield control occasionally to prevent blocking
      if (i % 50 === 0 && i > 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    console.log(`Raw chord detection: ${results.length} changes detected`);
    
    // Step 4: Apply BPM-aware smoothing to remove false positives
    const smoothedResults = smoothChordProgressionMusically(results, bpmInfo, minChordDuration);
    
    console.log(`Final result: ${smoothedResults.length} chord changes (${(smoothedResults.length / audioDurationSeconds * 60).toFixed(1)} changes/minute)`);
    
    return smoothedResults;
  }

  /**
   * Compute chromagram with memory-efficient approach
   */
  private computeChromagram(frame: Float32Array, outputChroma: Float32Array): void {
    // Reset output array
    outputChroma.fill(0);
    
    // Expanded frequency range for better chord detection
    const fundamentalFreqs = [
      // Bass range (important for chord roots)
      82.41,   // E2
      87.31,   // F2  
      92.50,   // F#2
      98.00,   // G2
      103.83,  // G#2
      110.00,  // A2
      116.54,  // A#2
      123.47,  // B2
      // Mid range
      130.81,  // C3
      138.59,  // C#3
      146.83,  // D3
      155.56,  // D#3
      164.81,  // E3
      174.61,  // F3
      185.00,  // F#3
      196.00,  // G3
      207.65,  // G#3
      220.00,  // A3
      233.08,  // A#3
      246.94,  // B3
      261.63,  // C4
      277.18,  // C#4
      293.66,  // D4
      311.13,  // D#4
      329.63,  // E4
      349.23,  // F4
      369.99,  // F#4
      392.00,  // G4
      415.30,  // G#4
      440.00,  // A4
      466.16,  // A#4
      493.88,  // B4
      // Higher harmonics for better detection
      523.25,  // C5
      554.37,  // C#5
      587.33,  // D5
      622.25,  // D#5
      659.25,  // E5
      698.46,  // F5
      739.99,  // F#5
      783.99   // G5
    ];
    
    // Enhanced energy detection with harmonic weighting
    for (const freq of fundamentalFreqs) {
      const energy = this.getEnergyAtFrequency(frame, freq);
      const pitchClass = this.frequencyToPitchClass(freq);
      if (pitchClass >= 0) {
        // Weight lower frequencies more heavily (fundamental frequencies)
        const weight = freq < 261.63 ? 1.5 : (freq < 523.25 ? 1.0 : 0.7);
        outputChroma[pitchClass] += energy * weight;
      }
    }

    // Normalize with improved method
    let maxVal = 0;
    let totalEnergy = 0;
    for (let i = 0; i < 12; i++) {
      if (outputChroma[i] > maxVal) maxVal = outputChroma[i];
      totalEnergy += outputChroma[i];
    }
    
    // Use both max normalization and energy threshold
    if (maxVal > 0 && totalEnergy > 0.001) { // Minimum energy threshold
      for (let i = 0; i < 12; i++) {
        outputChroma[i] /= maxVal;
      }
    } else {
      // Clear weak signals
      outputChroma.fill(0);
    }
  }

  /**
   * Get energy at a specific frequency using improved method
   */
  private getEnergyAtFrequency(frame: Float32Array, targetFreq: number): number {
    const N = frame.length;
    const sampleRate = this.sampleRate;
    const binIndex = Math.round(targetFreq * N / sampleRate);
    
    if (binIndex >= N / 2) return 0;
    
    // Improved windowed correlation with better resolution
    let real = 0;
    let imag = 0;
    const step = Math.max(1, Math.floor(N / 512)); // Better resolution than before
    
    for (let n = 0; n < N; n += step) {
      const angle = 2 * Math.PI * binIndex * n / N;
      const window = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1)); // Hann window
      const sample = frame[n] * window;
      real += sample * Math.cos(angle);
      imag += sample * Math.sin(angle);
    }
    
    const magnitude = Math.sqrt(real * real + imag * imag);
    
    // Add harmonic analysis - check for harmonic content
    const harmonicFreq = targetFreq * 2;
    const harmonicBinIndex = Math.round(harmonicFreq * N / sampleRate);
    
    if (harmonicBinIndex < N / 2) {
      let harmonicReal = 0;
      let harmonicImag = 0;
      
      for (let n = 0; n < N; n += step) {
        const angle = 2 * Math.PI * harmonicBinIndex * n / N;
        const window = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1));
        const sample = frame[n] * window;
        harmonicReal += sample * Math.cos(angle);
        harmonicImag += sample * Math.sin(angle);
      }
      
      const harmonicMagnitude = Math.sqrt(harmonicReal * harmonicReal + harmonicImag * harmonicImag);
      // Add 30% of harmonic content to fundamental
      return magnitude + (0.3 * harmonicMagnitude);
    }
    
    return magnitude;
  }

  /**
   * Convert frequency to pitch class with improved accuracy and harmonic consideration
   */
  private frequencyToPitchClass(freq: number): number {
    if (freq < 65 || freq > 4000) return -1; // Extended musical range (C2 to B7)
    
    // Use C4 = 261.63 Hz as reference for more accurate calculation
    const C4 = 261.626;
    const semitonesFromC4 = 12 * Math.log2(freq / C4);
    
    // Round to nearest semitone and normalize to 0-11 range
    let pitchClass = Math.round(semitonesFromC4) % 12;
    if (pitchClass < 0) pitchClass += 12;
    
    return pitchClass;
  }

  /**
   * Detect chord from chromagram using improved algorithm based on Adam Stark's approach
   */
  private detectChordFromChroma(chroma: Float32Array): string {
    // Apply 5th reduction technique from Adam Stark's algorithm
    const processedChroma = this.reduceFifths(chroma);
    
    // Comprehensive chord templates based on Adam Stark's algorithm
    const chordTemplates = this.getComprehensiveChordTemplates();
    
    let bestChord = 'N'; // No chord
    let bestScore = 10000; // Using minimum distance (lower is better)
    
    // Find best matching chord template using Adam Stark's scoring method
    for (const [chordName, template] of Object.entries(chordTemplates)) {
      const score = this.calculateChordScore(processedChroma, template.profile, template.bias, template.noteCount);
      if (score < bestScore) {
        bestScore = score;
        bestChord = chordName;
      }
    }
    
    // Apply threshold - if no chord scores well enough, return 'N'
    const threshold = 0.25; // More permissive threshold for better detection
    if (bestScore > threshold) {
      return 'N';
    }
    
    return bestChord;
  }

  /**
   * Reduce 5th harmonic energy from chromagram (from Adam Stark's algorithm)
   */
  private reduceFifths(chroma: Float32Array): Float32Array {
    const processed = new Float32Array(chroma);
    
    for (let i = 0; i < 12; i++) {
      const fifth = (i + 7) % 12;
      processed[fifth] = Math.max(0, processed[fifth] - (0.1 * processed[i]));
    }
    
    return processed;
  }

  /**
   * Calculate chord score using Adam Stark's method
   */
  private calculateChordScore(chroma: Float32Array, chordProfile: number[], bias: number, noteCount: number): number {
    let sum = 0;
    
    for (let i = 0; i < 12; i++) {
      sum += ((1 - chordProfile[i]) * (chroma[i] * chroma[i]));
    }
    
    const delta = Math.sqrt(sum) / ((12 - noteCount) * bias);
    return delta;
  }

  /**
   * Get comprehensive chord templates based on Adam Stark's algorithm
   */
  private getComprehensiveChordTemplates(): Record<string, { profile: number[], bias: number, noteCount: number }> {
    const templates: Record<string, { profile: number[], bias: number, noteCount: number }> = {};
    const bias = 1.06;
    
    // Major chords
    const majorNotes = [
      [0, 4, 7], // C, E, G
      [1, 5, 8], // C#, F, G#
      [2, 6, 9], // D, F#, A
      [3, 7, 10], // D#, G, A#
      [4, 8, 11], // E, G#, B
      [5, 9, 0], // F, A, C
      [6, 10, 1], // F#, A#, C#
      [7, 11, 2], // G, B, D
      [8, 0, 3], // G#, C, D#
      [9, 1, 4], // A, C#, E
      [10, 2, 5], // A#, D, F
      [11, 3, 6]  // B, D#, F#
    ];
    
    const majorChords = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      majorNotes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i]] = { profile, bias, noteCount: 3 };
    }
    
    // Minor chords
    const minorNotes = [
      [0, 3, 7], // C, D#, G
      [1, 4, 8], // C#, E, G#
      [2, 5, 9], // D, F, A
      [3, 6, 10], // D#, F#, A#
      [4, 7, 11], // E, G, B
      [5, 8, 0], // F, G#, C
      [6, 9, 1], // F#, A, C#
      [7, 10, 2], // G, A#, D
      [8, 11, 3], // G#, B, D#
      [9, 0, 4], // A, C, E
      [10, 1, 5], // A#, C#, F
      [11, 2, 6]  // B, D, F#
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      minorNotes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'm'] = { profile, bias, noteCount: 3 };
    }
    
    // Diminished chords
    const dimNotes = [
      [0, 3, 6], // C, D#, F#
      [1, 4, 7], // C#, E, G
      [2, 5, 8], // D, F, G#
      [3, 6, 9], // D#, F#, A
      [4, 7, 10], // E, G, A#
      [5, 8, 11], // F, G#, B
      [6, 9, 0], // F#, A, C
      [7, 10, 1], // G, A#, C#
      [8, 11, 2], // G#, B, D
      [9, 0, 3], // A, C, D#
      [10, 1, 4], // A#, C#, E
      [11, 2, 5]  // B, D, F
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      dimNotes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'dim'] = { profile, bias, noteCount: 3 };
    }
    
    // Augmented chords
    const augNotes = [
      [0, 4, 8], // C, E, G#
      [1, 5, 9], // C#, F, A
      [2, 6, 10], // D, F#, A#
      [3, 7, 11], // D#, G, B
      [4, 8, 0], // E, G#, C
      [5, 9, 1], // F, A, C#
      [6, 10, 2], // F#, A#, D
      [7, 11, 3], // G, B, D#
      [8, 0, 4], // G#, C, E
      [9, 1, 5], // A, C#, F
      [10, 2, 6], // A#, D, F#
      [11, 3, 7]  // B, D#, G
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      augNotes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'aug'] = { profile, bias, noteCount: 3 };
    }
    
    // Suspended 2nd chords
    const sus2Notes = [
      [0, 2, 7], // C, D, G
      [1, 3, 8], // C#, D#, G#
      [2, 4, 9], // D, E, A
      [3, 5, 10], // D#, F, A#
      [4, 6, 11], // E, F#, B
      [5, 7, 0], // F, G, C
      [6, 8, 1], // F#, G#, C#
      [7, 9, 2], // G, A, D
      [8, 10, 3], // G#, A#, D#
      [9, 11, 4], // A, B, E
      [10, 0, 5], // A#, C, F
      [11, 1, 6]  // B, C#, F#
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      sus2Notes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'sus2'] = { profile, bias: 1, noteCount: 3 };
    }
    
    // Suspended 4th chords
    const sus4Notes = [
      [0, 5, 7], // C, F, G
      [1, 6, 8], // C#, F#, G#
      [2, 7, 9], // D, G, A
      [3, 8, 10], // D#, G#, A#
      [4, 9, 11], // E, A, B
      [5, 10, 0], // F, A#, C
      [6, 11, 1], // F#, B, C#
      [7, 0, 2], // G, C, D
      [8, 1, 3], // G#, C#, D#
      [9, 2, 4], // A, D, E
      [10, 3, 5], // A#, D#, F
      [11, 4, 6]  // B, E, F#
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      sus4Notes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'sus4'] = { profile, bias: 1, noteCount: 3 };
    }
    
    // Add 7th chords (very common in popular music)
    const dom7Notes = [
      [0, 4, 7, 10], // C7: C, E, G, Bb
      [1, 5, 8, 11], // C#7: C#, F, G#, B
      [2, 6, 9, 0], // D7: D, F#, A, C
      [3, 7, 10, 1], // D#7: D#, G, A#, C#
      [4, 8, 11, 2], // E7: E, G#, B, D
      [5, 9, 0, 3], // F7: F, A, C, D#
      [6, 10, 1, 4], // F#7: F#, A#, C#, E
      [7, 11, 2, 5], // G7: G, B, D, F
      [8, 0, 3, 6], // G#7: G#, C, D#, F#
      [9, 1, 4, 7], // A7: A, C#, E, G
      [10, 2, 5, 8], // A#7: A#, D, F, G#
      [11, 3, 6, 9]  // B7: B, D#, F#, A
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      dom7Notes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + '7'] = { profile, bias: 1.1, noteCount: 4 };
    }
    
    // Add minor 7th chords
    const min7Notes = [
      [0, 3, 7, 10], // Cm7: C, Eb, G, Bb
      [1, 4, 8, 11], // C#m7: C#, E, G#, B
      [2, 5, 9, 0], // Dm7: D, F, A, C
      [3, 6, 10, 1], // D#m7: D#, F#, A#, C#
      [4, 7, 11, 2], // Em7: E, G, B, D
      [5, 8, 0, 3], // Fm7: F, G#, C, D#
      [6, 9, 1, 4], // F#m7: F#, A, C#, E
      [7, 10, 2, 5], // Gm7: G, A#, D, F
      [8, 11, 3, 6], // G#m7: G#, B, D#, F#
      [9, 0, 4, 7], // Am7: A, C, E, G
      [10, 1, 5, 8], // A#m7: A#, C#, F, G#
      [11, 2, 6, 9]  // Bm7: B, D, F#, A
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      min7Notes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'm7'] = { profile, bias: 1.1, noteCount: 4 };
    }
    
    // Add major 7th chords
    const maj7Notes = [
      [0, 4, 7, 11], // Cmaj7: C, E, G, B
      [1, 5, 8, 0], // C#maj7: C#, F, G#, C
      [2, 6, 9, 1], // Dmaj7: D, F#, A, C#
      [3, 7, 10, 2], // D#maj7: D#, G, A#, D
      [4, 8, 11, 3], // Emaj7: E, G#, B, D#
      [5, 9, 0, 4], // Fmaj7: F, A, C, E
      [6, 10, 1, 5], // F#maj7: F#, A#, C#, F
      [7, 11, 2, 6], // Gmaj7: G, B, D, F#
      [8, 0, 3, 7], // G#maj7: G#, C, D#, G
      [9, 1, 4, 8], // Amaj7: A, C#, E, G#
      [10, 2, 5, 9], // A#maj7: A#, D, F, A
      [11, 3, 6, 10]  // Bmaj7: B, D#, F#, A#
    ];
    
    for (let i = 0; i < 12; i++) {
      const profile = new Array(12).fill(0);
      maj7Notes[i].forEach(note => profile[note] = 1);
      templates[majorChords[i] + 'maj7'] = { profile, bias: 1.1, noteCount: 4 };
    }
    
    return templates;
  }
}

/**
 * Web Worker message handler
 */
self.onmessage = async ({ data }: { data: ChordWorkerMessage }) => {
  try {
    const { pcm, sampleRate } = data;
    
    // Create enhanced chord detector with BPM detection
    const detector = new MusicalChordDetector(2048, sampleRate);
    
    // Detect chords with BPM-aware analysis
    const chords = await detector.detectChords(pcm);
    
    // Send results back to main thread
    self.postMessage(chords);
    
  } catch (error) {
    // Send error back to main thread
    self.postMessage({ 
      error: error instanceof Error ? error.message : 'Unknown error during chord detection' 
    });
  }
};

/**
 * BPM-aware chord progression smoothing
 * Uses musical timing to make more intelligent decisions about chord changes
 */
function smoothChordProgressionMusically(chords: ChordResult[], bpmInfo: BPMInfo, minDuration: number): ChordResult[] {
  if (chords.length < 2) return chords;
  
  console.log(`Smoothing ${chords.length} chord changes with BPM info (${bpmInfo.bpm} BPM, confidence: ${bpmInfo.confidence.toFixed(3)})`);
  
  const smoothed: ChordResult[] = [];
  
  // First pass: remove very short chords that don't align with musical timing
  for (let i = 0; i < chords.length; i++) {
    const current = chords[i];
    const next = chords[i + 1];
    
    // Calculate duration of current chord
    const duration = next ? next.time - current.time : minDuration;
    
    // Keep chord if it meets minimum duration OR if it's at a significant musical boundary
    let shouldKeep = duration >= minDuration;
    
    // For high-confidence BPM detection, also check musical alignment
    if (bpmInfo.confidence > 0.3) {
      // Check if this chord change is near a beat boundary
      const beatPosition = (current.time % bpmInfo.beatInterval) / bpmInfo.beatInterval;
      const nearBeatBoundary = beatPosition < 0.1 || beatPosition > 0.9; // within 10% of beat boundary
      
      // Keep chords that align with musical beats, even if short
      if (nearBeatBoundary && duration >= minDuration * 0.5) {
        shouldKeep = true;
      }
    }
    
    // Always keep the first and last chord
    if (i === 0 || !next) {
      shouldKeep = true;
    }
    
    // Check for important harmonic transitions (different from neighbors)
    const prev = smoothed[smoothed.length - 1];
    const isDifferentFromPrev = !prev || prev.name !== current.name;
    const isDifferentFromNext = !next || next.name !== current.name;
    
    if (shouldKeep || (isDifferentFromPrev && isDifferentFromNext && duration >= minDuration * 0.75)) {
      smoothed.push(current);
    }
  }
  
  // Second pass: remove isolated single chords that are likely false positives
  const filtered: ChordResult[] = [];
  
  for (let i = 0; i < smoothed.length; i++) {
    const prev = smoothed[i - 1];
    const current = smoothed[i];
    const next = smoothed[i + 1];
    
    // Always keep first and last
    if (i === 0 || i === smoothed.length - 1) {
      filtered.push(current);
      continue;
    }
    
    // Remove isolated chords that are different from both neighbors and very short
    const duration = next ? next.time - current.time : minDuration;
    const isIsolated = prev && next && prev.name === next.name && prev.name !== current.name;
    
    if (isIsolated && duration < minDuration * 1.5) {
      // Skip this chord - it's likely a false positive
      console.log(`Filtering isolated chord: ${current.name} at ${current.time}s (duration: ${(duration * 1000).toFixed(0)}ms)`);
      continue;
    }
    
    filtered.push(current);
  }
  
  console.log(`Smoothing result: ${chords.length} → ${smoothed.length} → ${filtered.length} chords`);
  
  return filtered;
}
