// Improved Web Worker for chord detection
// Focus on accuracy improvements based on test results analysis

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
  beatInterval: number;
};

/**
 * Improved chord detection with accuracy focus
 * Based on analysis of test results showing over-detection and complex chord bias
 */
class ImprovedChordDetector {
  private frameSize: number;
  private hopSize: number;
  private sampleRate: number;

  constructor(frameSize = 2048, sampleRate = 44100) {
    this.frameSize = frameSize;
    this.hopSize = frameSize / 4; // Smaller hop for better resolution
    this.sampleRate = sampleRate;
  }

  /**
   * Detect BPM (keeping existing algorithm but with better logging)
   */
  private detectBPM(pcm: Float32Array): BPMInfo {
    const bpmHopSize = 512;
    const numFrames = Math.floor((pcm.length - this.frameSize) / bpmHopSize) + 1;
    const maxFramesForBPM = Math.min(numFrames, Math.floor(30 * this.sampleRate / bpmHopSize));
    
    console.log(`BPM detection: analyzing ${maxFramesForBPM} frames (${(maxFramesForBPM * bpmHopSize / this.sampleRate).toFixed(1)}s)`);
    
    const frame = new Float32Array(this.frameSize);
    const onsetStrength: number[] = [];
    let prevEnergySum = 0;
    
    for (let i = 0; i < maxFramesForBPM; i++) {
      const start = i * bpmHopSize;
      const end = Math.min(start + this.frameSize, pcm.length);
      
      if (start >= pcm.length) break;
      
      frame.fill(0);
      for (let j = 0; j < end - start; j++) {
        frame[j] = pcm[start + j];
      }
      
      let energySum = 0;
      const binStart = Math.floor(200 * this.frameSize / this.sampleRate);
      const binEnd = Math.floor(2000 * this.frameSize / this.sampleRate);
      
      for (let k = binStart; k < binEnd && k < frame.length; k++) {
        energySum += frame[k] * frame[k];
      }
      
      const onset = Math.max(0, energySum - prevEnergySum);
      onsetStrength.push(onset);
      prevEnergySum = energySum;
    }
    
    const bpm = this.findBPMFromOnsets(onsetStrength, bpmHopSize);
    
    return {
      bpm: bpm.bpm,
      confidence: bpm.confidence,
      beatInterval: 60 / bpm.bpm
    };
  }

  private findBPMFromOnsets(onsetStrength: number[], hopSize: number): { bpm: number; confidence: number } {
    if (onsetStrength.length < 100) {
      return { bpm: 120, confidence: 0 };
    }
    
    const maxOnset = Math.max(...onsetStrength);
    if (maxOnset === 0) {
      return { bpm: 120, confidence: 0 };
    }
    
    const normalized = onsetStrength.map(x => x / maxOnset);
    const frameRate = this.sampleRate / hopSize;
    const minBPM = 60;
    const maxBPM = 200;
    
    const minLag = Math.floor(60 * frameRate / maxBPM);
    const maxLag = Math.floor(60 * frameRate / minBPM);
    
    let bestBPM = 120;
    let bestCorrelation = 0;
    
    for (let lag = minLag; lag <= maxLag && lag < normalized.length / 2; lag++) {
      let correlation = 0;
      let count = 0;
      
      for (let i = 0; i < normalized.length - lag; i++) {
        correlation += normalized[i] * normalized[i + lag];
        count++;
      }
      
      if (count > 0) {
        correlation /= count;
        const bpm = (60 * frameRate) / lag;
        
        let boost = 1.0;
        if (bpm >= 110 && bpm <= 140) boost = 1.2;
        if (bpm >= 80 && bpm <= 110) boost = 1.1;
        if (bpm >= 140 && bpm <= 180) boost = 1.1;
        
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
   * IMPROVED chord detection with focus on accuracy
   */
  async detectChords(pcm: Float32Array): Promise<ChordResult[]> {
    const audioDurationSeconds = pcm.length / this.sampleRate;
    console.log(`Starting IMPROVED chord detection for ${audioDurationSeconds.toFixed(2)}s of audio`);
    
    // Step 1: Detect BPM
    const bpmInfo = this.detectBPM(pcm);
    
    // Step 2: Use more conservative analysis intervals to reduce over-detection
    let analysisInterval: number;
    let minChordDuration: number;
    
    if (bpmInfo.confidence > 0.3) {
      const beatLength = bpmInfo.beatInterval;
      // More conservative: analyze every half beat instead of quarter beat
      analysisInterval = beatLength / 2;
      // Longer minimum duration: full beat instead of half beat
      minChordDuration = beatLength;
      
      console.log(`Using BPM-based analysis: ${bpmInfo.bpm} BPM, interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    } else {
      // More conservative time-based intervals
      analysisInterval = 0.5; // 500ms intervals instead of 250ms
      minChordDuration = 1.0;  // 1 second minimum duration
      
      console.log(`Using time-based analysis (BPM confidence too low): interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    }
    
    // Step 3: Analyze with improved algorithm
    const results: ChordResult[] = [];
    const numAnalysisPoints = Math.floor(audioDurationSeconds / analysisInterval);
    
    console.log(`Will analyze ${numAnalysisPoints} time points`);
    
    const analysisFrameSize = Math.floor(analysisInterval * this.sampleRate);
    const analysisFrame = new Float32Array(Math.max(analysisFrameSize, this.frameSize));
    const chroma = new Float32Array(12);
    
    // Track chord stability for better change detection
    const recentChords: string[] = [];
    const stabilityWindow = 3; // Need 3 consecutive detections for stability
    
    for (let i = 0; i < numAnalysisPoints; i++) {
      const timeSeconds = i * analysisInterval;
      const sampleStart = Math.floor(timeSeconds * this.sampleRate);
      if (sampleStart >= pcm.length) break;
      
      // Extract larger analysis window for better frequency resolution
      const windowSize = Math.floor(1.0 * this.sampleRate); // 1 second window
      const windowStart = Math.max(0, sampleStart - windowSize / 2);
      const windowEnd = Math.min(pcm.length, sampleStart + windowSize / 2);
      
      analysisFrame.fill(0);
      for (let j = 0; j < windowEnd - windowStart; j++) {
        analysisFrame[j] = pcm[windowStart + j];
      }
      
      // Compute chromagram and detect chord
      this.computeImprovedChromagram(analysisFrame, chroma);
      const chord = this.detectChordFromChromaImproved(chroma);
      
      // Add to stability tracking
      recentChords.push(chord);
      if (recentChords.length > stabilityWindow) {
        recentChords.shift();
      }
      
      // Only add chord if it's stable (appears consistently) and different from last
      if (recentChords.length >= stabilityWindow) {
        const stableChord = this.getMostFrequentChord(recentChords);
        const isStable = recentChords.filter(c => c === stableChord).length >= Math.ceil(stabilityWindow * 0.7);
        
        if (isStable && (results.length === 0 || results[results.length - 1].name !== stableChord)) {
          results.push({
            name: stableChord,
            time: parseFloat(timeSeconds.toFixed(2))
          });
        }
      }
      
      if (i % 50 === 0 && i > 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    console.log(`Raw chord detection: ${results.length} changes detected`);
    
    // Step 4: Apply improved smoothing
    const smoothedResults = this.smoothChordProgressionImproved(results, bpmInfo, minChordDuration);
    
    console.log(`Final result: ${smoothedResults.length} chord changes (${(smoothedResults.length / audioDurationSeconds * 60).toFixed(1)} changes/minute)`);
    
    return smoothedResults;
  }

  private getMostFrequentChord(chords: string[]): string {
    const counts: Record<string, number> = {};
    for (const chord of chords) {
      counts[chord] = (counts[chord] || 0) + 1;
    }
    
    let maxCount = 0;
    let mostFrequent = 'N';
    for (const [chord, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        mostFrequent = chord;
      }
    }
    
    return mostFrequent;
  }

  /**
   * Improved chromagram with better frequency resolution and noise reduction
   */
  private computeImprovedChromagram(frame: Float32Array, outputChroma: Float32Array): void {
    outputChroma.fill(0);
    
    // Focus on fundamental frequencies with better resolution
    const fundamentalFreqs = [
      // Bass register (critical for chord roots)
      65.41,   // C2
      69.30,   // C#2
      73.42,   // D2
      77.78,   // D#2
      82.41,   // E2
      87.31,   // F2
      92.50,   // F#2
      98.00,   // G2
      103.83,  // G#2
      110.00,  // A2
      116.54,  // A#2
      123.47,  // B2
      // Mid register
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
      493.88   // B4
    ];
    
    // Analyze frequency content with improved method
    for (const freq of fundamentalFreqs) {
      const energy = this.getImprovedEnergyAtFrequency(frame, freq);
      const pitchClass = this.frequencyToPitchClass(freq);
      if (pitchClass >= 0) {
        // Weight bass frequencies more heavily for chord root detection
        const weight = freq < 196 ? 2.0 : (freq < 330 ? 1.5 : 1.0);
        outputChroma[pitchClass] += energy * weight;
      }
    }

    // Improved normalization with noise gate
    let maxVal = 0;
    let totalEnergy = 0;
    for (let i = 0; i < 12; i++) {
      if (outputChroma[i] > maxVal) maxVal = outputChroma[i];
      totalEnergy += outputChroma[i];
    }
    
    // Apply noise gate and normalize
    const noiseThreshold = maxVal * 0.1; // 10% of max is considered noise
    if (maxVal > 0 && totalEnergy > 0.001) {
      for (let i = 0; i < 12; i++) {
        if (outputChroma[i] < noiseThreshold) {
          outputChroma[i] = 0; // Remove noise
        } else {
          outputChroma[i] /= maxVal;
        }
      }
    } else {
      outputChroma.fill(0);
    }
  }

  private getImprovedEnergyAtFrequency(frame: Float32Array, targetFreq: number): number {
    const N = frame.length;
    const binIndex = Math.round(targetFreq * N / this.sampleRate);
    
    if (binIndex >= N / 2) return 0;
    
    // Use higher resolution DFT with better windowing
    let real = 0;
    let imag = 0;
    const step = 1; // Full resolution
    
    for (let n = 0; n < N; n += step) {
      const angle = 2 * Math.PI * binIndex * n / N;
      // Improved Hann window
      const window = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1));
      const sample = frame[n] * window;
      real += sample * Math.cos(angle);
      imag += sample * Math.sin(angle);
    }
    
    const magnitude = Math.sqrt(real * real + imag * imag);
    return magnitude;
  }

  private frequencyToPitchClass(freq: number): number {
    if (freq < 60 || freq > 500) return -1; // Focus on fundamental range
    
    const C4 = 261.626;
    const semitonesFromC4 = 12 * Math.log2(freq / C4);
    
    let pitchClass = Math.round(semitonesFromC4) % 12;
    if (pitchClass < 0) pitchClass += 12;
    
    return pitchClass;
  }

  /**
   * IMPROVED chord detection with simple chord preference
   */
  private detectChordFromChromaImproved(chroma: Float32Array): string {
    // Simple chord templates with preference for basic triads
    const chordTemplates = this.getSimpleChordTemplates();
    
    let bestChord = 'N';
    let bestScore = -1; // Using correlation (higher is better)
    
    // Find best matching chord template
    for (const [chordName, template] of Object.entries(chordTemplates)) {
      const score = this.calculateSimpleChordScore(chroma, template.profile);
      if (score > bestScore) {
        bestScore = score;
        bestChord = chordName;
      }
    }
    
    // Apply more strict threshold for chord detection
    const threshold = 0.4; // Higher threshold for better accuracy
    if (bestScore < threshold) {
      return 'N';
    }
    
    return bestChord;
  }

  /**
   * Simple chord templates focusing on basic triads
   */
  private getSimpleChordTemplates(): Record<string, { profile: number[] }> {
    const templates: Record<string, { profile: number[] }> = {};
    
    // Major chords only (simple triads)
    const majorChords = [
      { name: 'C', notes: [0, 4, 7] },
      { name: 'Db', notes: [1, 5, 8] },
      { name: 'D', notes: [2, 6, 9] },
      { name: 'Eb', notes: [3, 7, 10] },
      { name: 'E', notes: [4, 8, 11] },
      { name: 'F', notes: [5, 9, 0] },
      { name: 'Gb', notes: [6, 10, 1] },
      { name: 'G', notes: [7, 11, 2] },
      { name: 'Ab', notes: [8, 0, 3] },
      { name: 'A', notes: [9, 1, 4] },
      { name: 'Bb', notes: [10, 2, 5] },
      { name: 'B', notes: [11, 3, 6] }
    ];
    
    // Minor chords only (simple triads)
    const minorChords = [
      { name: 'Cm', notes: [0, 3, 7] },
      { name: 'Dbm', notes: [1, 4, 8] },
      { name: 'Dm', notes: [2, 5, 9] },
      { name: 'Ebm', notes: [3, 6, 10] },
      { name: 'Em', notes: [4, 7, 11] },
      { name: 'Fm', notes: [5, 8, 0] },
      { name: 'Gbm', notes: [6, 9, 1] },
      { name: 'Gm', notes: [7, 10, 2] },
      { name: 'Abm', notes: [8, 11, 3] },
      { name: 'Am', notes: [9, 0, 4] },
      { name: 'Bbm', notes: [10, 1, 5] },
      { name: 'Bm', notes: [11, 2, 6] }
    ];
    
    // Diminished chords (common in progressions)
    const dimChords = [
      { name: 'Cdim', notes: [0, 3, 6] },
      { name: 'Dbdim', notes: [1, 4, 7] },
      { name: 'Ddim', notes: [2, 5, 8] },
      { name: 'Ebdim', notes: [3, 6, 9] },
      { name: 'Edim', notes: [4, 7, 10] },
      { name: 'Fdim', notes: [5, 8, 11] },
      { name: 'Gbdim', notes: [6, 9, 0] },
      { name: 'Gdim', notes: [7, 10, 1] },
      { name: 'Abdim', notes: [8, 11, 2] },
      { name: 'Adim', notes: [9, 0, 3] },
      { name: 'Bbdim', notes: [10, 1, 4] },
      { name: 'Bdim', notes: [11, 2, 5] }
    ];
    
    // Create templates for all simple chords
    for (const chord of [...majorChords, ...minorChords, ...dimChords]) {
      const profile = new Array(12).fill(0);
      chord.notes.forEach(note => profile[note] = 1);
      templates[chord.name] = { profile };
    }
    
    return templates;
  }

  /**
   * Simple correlation-based chord scoring
   */
  private calculateSimpleChordScore(chroma: Float32Array, chordProfile: number[]): number {
    let correlation = 0;
    let chromaSum = 0;
    let templateSum = 0;
    
    for (let i = 0; i < 12; i++) {
      correlation += chroma[i] * chordProfile[i];
      chromaSum += chroma[i] * chroma[i];
      templateSum += chordProfile[i] * chordProfile[i];
    }
    
    // Normalized correlation
    const denominator = Math.sqrt(chromaSum * templateSum);
    if (denominator === 0) return 0;
    
    return correlation / denominator;
  }

  /**
   * Improved chord progression smoothing
   */
  private smoothChordProgressionImproved(chords: ChordResult[], bpmInfo: BPMInfo, minDuration: number): ChordResult[] {
    if (chords.length < 2) return chords;
    
    console.log(`Smoothing ${chords.length} chord changes with improved algorithm`);
    
    const smoothed: ChordResult[] = [];
    let currentChord = chords[0];
    smoothed.push(currentChord);
    
    for (let i = 1; i < chords.length; i++) {
      const chord = chords[i];
      const timeSinceLastChord = chord.time - currentChord.time;
      
      // Only accept chord change if it meets minimum duration requirement
      if (timeSinceLastChord >= minDuration) {
        // Additional check: avoid rapid back-and-forth changes
        if (smoothed.length >= 2) {
          const prevChord = smoothed[smoothed.length - 2];
          if (prevChord.name === chord.name && timeSinceLastChord < minDuration * 2) {
            // Skip this change - it's likely a false positive
            continue;
          }
        }
        
        currentChord = chord;
        smoothed.push(currentChord);
      }
    }
    
    console.log(`After smoothing: ${smoothed.length} chord changes`);
    return smoothed;
  }
}

/**
 * Web Worker message handler
 */
self.onmessage = async ({ data }: { data: ChordWorkerMessage }) => {
  try {
    const { pcm, sampleRate } = data;
    
    // Create improved chord detector
    const detector = new ImprovedChordDetector(2048, sampleRate);
    
    // Detect chords with improved algorithm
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
