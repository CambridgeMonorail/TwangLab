/**
 * Enhanced Chord Detection Algorithm v4
 * 
 * Addresses the over-conservative approach of v3 while maintaining improvements
 * Key fixes:
 * - Lower confidence thresholds for better detection
 * - Relaxed stability requirements
 * - Better balance between accuracy and detection count
 */

export interface ChordResult {
  name: string;
  time: number;
}

export class EnhancedChordDetectorV4 {
  private sampleRate: number;
  private frameSize: number;

  constructor(sampleRate = 44100) {
    this.sampleRate = sampleRate;
    this.frameSize = 4096;
  }

  /**
   * BPM detection for musical timing
   */
  private detectBPM(pcm: Float32Array): { bpm: number, confidence: number, beatInterval: number } {
    const hopSize = 512;
    const hopTimeSeconds = hopSize / this.sampleRate;
    
    // Onset strength calculation
    const onsetStrength: number[] = [];
    
    for (let i = 0; i < pcm.length - this.frameSize; i += hopSize) {
      const frame = pcm.slice(i, i + this.frameSize);
      let energy = 0;
      
      for (let j = 0; j < frame.length; j++) {
        energy += frame[j] * frame[j];
      }
      
      onsetStrength.push(Math.sqrt(energy));
    }
    
    // Autocorrelation for tempo detection
    const minBPM = 60;
    const maxBPM = 200;
    const minPeriod = Math.floor(60 / (maxBPM * hopTimeSeconds));
    const maxPeriod = Math.floor(60 / (minBPM * hopTimeSeconds));
    
    const autocorr = new Array(maxPeriod + 1).fill(0);
    
    for (let lag = minPeriod; lag <= maxPeriod; lag++) {
      let sum = 0;
      let count = 0;
      
      for (let i = 0; i < onsetStrength.length - lag; i++) {
        sum += onsetStrength[i] * onsetStrength[i + lag];
        count++;
      }
      
      autocorr[lag] = count > 0 ? sum / count : 0;
    }
    
    // Find peak
    let maxCorr = 0;
    let bestLag = minPeriod;
    
    for (let lag = minPeriod; lag <= maxPeriod; lag++) {
      if (autocorr[lag] > maxCorr) {
        maxCorr = autocorr[lag];
        bestLag = lag;
      }
    }
    
    const bpm = 60 / (bestLag * hopTimeSeconds);
    
    // Boost confidence for common tempos
    let confidence = Math.min(1.0, maxCorr / 1000);
    if (bpm >= 110 && bpm <= 140) {
      confidence *= 1.2;
    }
    
    return { 
      bpm: Math.round(bpm), 
      confidence: Math.min(1.0, confidence),
      beatInterval: 60 / bpm
    };
  }

  /**
   * BALANCED chord detection - less conservative than v3
   */
  async detectChords(pcm: Float32Array): Promise<ChordResult[]> {
    const audioDurationSeconds = pcm.length / this.sampleRate;
    console.log(`Starting balanced chord detection v4 for ${audioDurationSeconds.toFixed(2)}s of audio`);
    
    // Step 1: Detect BPM
    const bpmInfo = this.detectBPM(pcm);
    
    // Step 2: Use BPM for timing but with balanced parameters
    let analysisInterval: number;
    let minChordDuration: number;
    
    if (bpmInfo.confidence > 0.3) {
      // Use BPM with balanced intervals
      analysisInterval = bpmInfo.beatInterval / 4; // Quarter-beat for better responsiveness
      minChordDuration = bpmInfo.beatInterval * 0.5; // Shorter minimum duration
      
      console.log(`Using balanced BPM-based analysis: ${bpmInfo.bpm} BPM, interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    } else {
      analysisInterval = 0.25; // 250ms intervals (more responsive)
      minChordDuration = 0.5; // 500ms minimum
      
      console.log(`Using balanced time-based analysis: interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    }
    
    // Step 3: Analyze chords with balanced algorithm
    const results: ChordResult[] = [];
    const numAnalysisPoints = Math.floor(audioDurationSeconds / analysisInterval);
    
    console.log(`Will analyze ${numAnalysisPoints} time points`);
    
    const analysisFrameSize = Math.floor(analysisInterval * this.sampleRate);
    const analysisFrame = new Float32Array(Math.max(analysisFrameSize, this.frameSize));
    const chroma = new Float32Array(12);
    
    // Balanced chord tracking
    const recentChords: Array<{chord: string, confidence: number}> = [];
    const stabilityWindow = 3; // Balanced stability window
    
    for (let i = 0; i < numAnalysisPoints; i++) {
      const timeSeconds = i * analysisInterval;
      const sampleStart = Math.floor(timeSeconds * this.sampleRate);
      const sampleEnd = Math.min(sampleStart + analysisFrameSize, pcm.length);
      
      if (sampleStart >= pcm.length) break;
      
      // Extract audio segment
      analysisFrame.fill(0);
      for (let j = 0; j < sampleEnd - sampleStart; j++) {
        analysisFrame[j] = pcm[sampleStart + j];
      }
      
      // Compute chromagram and detect chord
      this.computeBalancedChromagram(analysisFrame, chroma);
      const chordResult = this.detectChordFromChromaBalanced(chroma);
      
      // Track recent detections
      recentChords.push(chordResult);
      if (recentChords.length > stabilityWindow) {
        recentChords.shift();
      }
      
      // Balanced chord change logic
      if (recentChords.length >= stabilityWindow) {
        const stableChord = this.getStableChordBalanced(recentChords);
        
        if (stableChord && (results.length === 0 || this.shouldAddChordBalanced(results[results.length - 1], stableChord, timeSeconds, minChordDuration))) {
          results.push({
            name: stableChord.chord,
            time: parseFloat(timeSeconds.toFixed(2))
          });
        }
      }
      
      // Yield control periodically
      if (i % 50 === 0 && i > 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    // Balanced post-processing
    const finalResults = this.balancedPostProcessing(results, minChordDuration);
    
    console.log(`Balanced chord detection v4 complete: ${results.length} → ${finalResults.length} chords`);
    
    return finalResults;
  }

  /**
   * Balanced chromagram computation
   */
  private computeBalancedChromagram(frame: Float32Array, outputChroma: Float32Array): void {
    outputChroma.fill(0);
    
    // Focus on key frequency ranges for chord detection
    const fundamentalFreqs = [
      // Bass range for chord roots
      82.41, 87.31, 92.50, 98.00, 103.83, 110.00, 116.54, 123.47,
      // Mid range (critical for chord identification)
      130.81, 138.59, 146.83, 155.56, 164.81, 174.61, 185.00, 196.00,
      207.65, 220.00, 233.08, 246.94, 261.63, 277.18, 293.66, 311.13,
      329.63, 349.23, 369.99, 392.00, 415.30, 440.00, 466.16, 493.88,
      // Upper harmonics
      523.25, 554.37, 587.33, 622.25, 659.25, 698.46, 739.99, 783.99
    ];
    
    // Analyze frequency content with balanced weighting
    for (const freq of fundamentalFreqs) {
      const energy = this.getEnergyAtFrequency(frame, freq);
      const pitchClass = this.frequencyToPitchClass(freq);
      if (pitchClass >= 0) {
        // Balanced weighting: emphasize fundamentals but don't over-weight
        const weight = freq < 250 ? 1.5 : (freq < 500 ? 1.2 : 1.0);
        outputChroma[pitchClass] += energy * weight;
      }
    }

    // Balanced normalization
    let maxVal = 0;
    let totalEnergy = 0;
    for (let i = 0; i < 12; i++) {
      if (outputChroma[i] > maxVal) maxVal = outputChroma[i];
      totalEnergy += outputChroma[i];
    }
    
    // Apply moderate noise gate
    if (maxVal > 0 && totalEnergy > 0.002) { // Lower energy threshold
      const noiseThreshold = maxVal * 0.1; // 10% noise gate (less aggressive)
      for (let i = 0; i < 12; i++) {
        if (outputChroma[i] < noiseThreshold) {
          outputChroma[i] = 0;
        } else {
          outputChroma[i] /= maxVal;
        }
      }
    } else {
      outputChroma.fill(0);
    }
  }

  private getEnergyAtFrequency(frame: Float32Array, targetFreq: number): number {
    const binSize = this.sampleRate / this.frameSize;
    const targetBin = targetFreq / binSize;
    const binRadius = 1.0;
    
    let energy = 0;
    let count = 0;
    
    const startBin = Math.max(0, Math.floor(targetBin - binRadius));
    const endBin = Math.min(this.frameSize / 2, Math.ceil(targetBin + binRadius));
    
    for (let bin = startBin; bin <= endBin; bin++) {
      if (bin < frame.length) {
        energy += frame[bin] * frame[bin];
        count++;
      }
    }
    
    return count > 0 ? energy / count : 0;
  }

  private frequencyToPitchClass(freq: number): number {
    // Convert frequency to pitch class (0-11, where 0 = C)
    const A4 = 440;
    const C0 = A4 * Math.pow(2, -4.75);
    
    if (freq <= 0) return -1;
    
    const semitoneFromC0 = Math.round(12 * Math.log2(freq / C0));
    return semitoneFromC0 % 12;
  }

  /**
   * Balanced chord detection with moderate bias
   */
  private detectChordFromChromaBalanced(chroma: Float32Array): {chord: string, confidence: number} {
    // Apply 5th reduction
    const processedChroma = this.reduceFifths(chroma);
    
    // Use balanced chord templates
    const chordTemplates = this.getBalancedChordTemplates();
    
    let bestChord = 'N';
    let bestScore = 10000;
    let confidence = 0;
    
    // Find best matching chord
    for (const [chordName, template] of Object.entries(chordTemplates)) {
      const score = this.calculateBalancedChordScore(processedChroma, template.profile, template.bias, template.noteCount);
      if (score < bestScore) {
        bestScore = score;
        bestChord = chordName;
      }
    }
    
    // Balanced threshold - not too strict
    const threshold = 0.25; // More permissive than v3
    if (bestScore > threshold) {
      return {chord: 'N', confidence: 0};
    }
    
    // Calculate confidence
    confidence = Math.max(0, Math.min(1, (threshold - bestScore) / threshold));
    
    // Moderate boost for simple chords
    if (!bestChord.includes('7') && !bestChord.includes('sus') && !bestChord.includes('add')) {
      confidence *= 1.1;
    }
    
    return {chord: bestChord, confidence: Math.min(1, confidence)};
  }

  private reduceFifths(chroma: Float32Array): Float32Array {
    const processed = new Float32Array(chroma);
    
    for (let i = 0; i < 12; i++) {
      const fifth = (i + 7) % 12;
      processed[fifth] = Math.max(0, processed[fifth] - (0.1 * processed[i]));
    }
    
    return processed;
  }

  private calculateBalancedChordScore(chroma: Float32Array, chordProfile: number[], bias: number, noteCount: number): number {
    let sum = 0;
    
    for (let i = 0; i < 12; i++) {
      sum += ((1 - chordProfile[i]) * (chroma[i] * chroma[i]));
    }
    
    const delta = Math.sqrt(sum) / ((12 - noteCount) * bias);
    return delta;
  }

  /**
   * Balanced chord templates with moderate bias
   */
  private getBalancedChordTemplates(): Record<string, { profile: number[], bias: number, noteCount: number }> {
    const templates: Record<string, { profile: number[], bias: number, noteCount: number }> = {};
    
    // Balanced bias values
    const majorBias = 1.15; // Moderate bias for major chords
    const minorBias = 1.1;  // Moderate bias for minor chords
    const dimBias = 1.05;   // Slight bias for diminished
    const seventh7Bias = 0.9; // Mild reduction for 7th chords
    
    // Major chords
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
    
    majorChords.forEach(chord => {
      const profile = new Array(12).fill(0);
      chord.notes.forEach(note => profile[note] = 1);
      templates[chord.name] = { profile, bias: majorBias, noteCount: 3 };
    });
    
    // Minor chords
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
    
    minorChords.forEach(chord => {
      const profile = new Array(12).fill(0);
      chord.notes.forEach(note => profile[note] = 1);
      templates[chord.name] = { profile, bias: minorBias, noteCount: 3 };
    });
    
    // Diminished chords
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
    
    dimChords.forEach(chord => {
      const profile = new Array(12).fill(0);
      chord.notes.forEach(note => profile[note] = 1);
      templates[chord.name] = { profile, bias: dimBias, noteCount: 3 };
    });
    
    // Add some 7th chords with reduced bias
    const seventhChords = [
      { name: 'C7', notes: [0, 4, 7, 10] },
      { name: 'D7', notes: [2, 6, 9, 0] },
      { name: 'E7', notes: [4, 8, 11, 2] },
      { name: 'F7', notes: [5, 9, 0, 3] },
      { name: 'G7', notes: [7, 11, 2, 5] },
      { name: 'A7', notes: [9, 1, 4, 7] },
      { name: 'B7', notes: [11, 3, 6, 9] }
    ];
    
    seventhChords.forEach(chord => {
      const profile = new Array(12).fill(0);
      chord.notes.forEach(note => profile[note] = 1);
      templates[chord.name] = { profile, bias: seventh7Bias, noteCount: 4 };
    });
    
    return templates;
  }

  /**
   * Balanced chord stability analysis - more permissive
   */
  private getStableChordBalanced(recentChords: Array<{chord: string, confidence: number}>): {chord: string, confidence: number} | null {
    if (recentChords.length === 0) return null;
    
    // Find most frequent chord with confidence weighting
    const chordCounts = new Map<string, {count: number, totalConfidence: number}>();
    
    recentChords.forEach(detection => {
      const current = chordCounts.get(detection.chord) || {count: 0, totalConfidence: 0};
      current.count++;
      current.totalConfidence += detection.confidence;
      chordCounts.set(detection.chord, current);
    });
    
    let bestChord = '';
    let bestScore = 0;
    
    for (const [chord, data] of chordCounts.entries()) {
      const avgConfidence = data.totalConfidence / data.count;
      const score = data.count * avgConfidence;
      
      if (score > bestScore) {
        bestScore = score;
        bestChord = chord;
      }
    }
    
    // More permissive stability requirement
    const bestChordData = chordCounts.get(bestChord);
    if (bestChordData) {
      const stability = bestChordData.count / recentChords.length;
      // Reduced from 60% to 40% for better detection
      if (stability >= 0.4 && bestChord !== 'N') {
        return {
          chord: bestChord,
          confidence: bestChordData.totalConfidence / bestChordData.count
        };
      }
    }
    
    return null;
  }

  /**
   * Balanced chord change logic - more permissive
   */
  private shouldAddChordBalanced(lastChord: ChordResult, newChord: {chord: string, confidence: number}, currentTime: number, minDuration: number): boolean {
    // Always add first chord
    if (!lastChord) return true;
    
    // Don't add if same chord
    if (lastChord.name === newChord.chord) return false;
    
    // Check minimum duration but be more flexible
    if (currentTime - lastChord.time < minDuration * 0.8) return false; // 80% of min duration
    
    // Lower confidence requirements
    const minConfidence = newChord.chord.includes('7') || newChord.chord.includes('sus') ? 0.4 : 0.3;
    if (newChord.confidence < minConfidence) return false;
    
    return true;
  }

  /**
   * Balanced post-processing
   */
  private balancedPostProcessing(chords: ChordResult[], minDuration: number): ChordResult[] {
    if (chords.length <= 2) return chords;
    
    const processed: ChordResult[] = [];
    
    for (let i = 0; i < chords.length; i++) {
      const current = chords[i];
      const next = i < chords.length - 1 ? chords[i + 1] : null;
      const duration = next ? next.time - current.time : minDuration;
      
      // Only remove extremely short chords (less aggressive filtering)
      if (duration < minDuration * 0.5) {
        const prev = processed[processed.length - 1];
        const nextChord = next ? next.name : (prev ? prev.name : 'N');
        
        // Only skip if clearly a false positive
        if (prev && next && prev.name === nextChord && prev.name !== current.name) {
          continue;
        }
      }
      
      processed.push(current);
    }
    
    return processed;
  }
}

/**
 * Worker interface
 */
declare const self: DedicatedWorkerGlobalScope;

type ChordWorkerMessage = {
  pcm: Float32Array;
  sampleRate: number;
};

// Handle worker messages
self.onmessage = async (event: MessageEvent<ChordWorkerMessage>) => {
  const { pcm, sampleRate } = event.data;
  
  try {
    const detector = new EnhancedChordDetectorV4(sampleRate);
    const result = await detector.detectChords(pcm);
    self.postMessage(result);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Unknown error occurred' });
  }
};

export {}; // Make this a module
