// Enhanced Web Worker for chord detection - Version 3
// Addresses actual issues from test analysis while maintaining accuracy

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
 * Enhanced chord detection v3 - Intelligently improved
 * Addresses real issues: over-detection, extended chord bias, false positives
 * While maintaining: timing accuracy, comprehensive templates, musical context
 */
class EnhancedChordDetector {
  private frameSize: number;
  private hopSize: number;
  private sampleRate: number;

  constructor(frameSize = 2048, sampleRate = 44100) {
    this.frameSize = frameSize;
    this.hopSize = frameSize / 2; // Keep original hop size for timing accuracy
    this.sampleRate = sampleRate;
  }

  /**
   * Detect BPM using original proven method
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
      const sampleStart = i * bpmHopSize;
      
      // Extract frame
      frame.fill(0);
      for (let j = 0; j < this.frameSize && (sampleStart + j) < pcm.length; j++) {
        frame[j] = pcm[sampleStart + j];
      }
      
      // Calculate spectral flux for onset detection (200Hz-2kHz range)
      let energySum = 0;
      const startBin = Math.floor(200 * this.frameSize / this.sampleRate);
      const endBin = Math.floor(2000 * this.frameSize / this.sampleRate);
      
      for (let k = startBin; k < endBin && k < frame.length; k++) {
        energySum += frame[k] * frame[k];
      }
      
      // Onset strength is positive energy increase
      const onsetStr = Math.max(0, energySum - prevEnergySum);
      onsetStrength.push(onsetStr);
      prevEnergySum = energySum;
    }
    
    // Find BPM from onsets
    const bpmResult = this.findBPMFromOnsets(onsetStrength);
    const beatInterval = 60.0 / bpmResult.bpm;
    
    console.log(`BPM detection result: ${bpmResult.bpm} BPM (confidence: ${bpmResult.confidence.toFixed(3)})`);
    
    return {
      bpm: bpmResult.bpm,
      confidence: bpmResult.confidence,
      beatInterval: beatInterval
    };
  }

  private findBPMFromOnsets(onsetStrength: number[]): { bpm: number; confidence: number } {
    const hopTimeSeconds = 512 / this.sampleRate;
    const autocorr: number[] = [];
    
    // Autocorrelation for periods corresponding to 60-200 BPM
    const minPeriod = Math.floor(60 / (200 * hopTimeSeconds));
    const maxPeriod = Math.floor(60 / (60 * hopTimeSeconds));
    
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
    
    return { bpm: Math.round(bpm), confidence: Math.min(1.0, confidence) };
  }

  /**
   * ENHANCED chord detection with intelligent improvements
   */
  async detectChords(pcm: Float32Array): Promise<ChordResult[]> {
    const audioDurationSeconds = pcm.length / this.sampleRate;
    console.log(`Starting enhanced chord detection for ${audioDurationSeconds.toFixed(2)}s of audio`);
    
    // Step 1: Detect BPM
    const bpmInfo = this.detectBPM(pcm);
    
    // Step 2: Use BPM for timing but with enhanced parameters
    let analysisInterval: number;
    let minChordDuration: number;
    
    if (bpmInfo.confidence > 0.3) {
      // Use BPM but with more conservative intervals to reduce over-detection
      analysisInterval = bpmInfo.beatInterval / 3; // Third-beat instead of quarter-beat
      minChordDuration = bpmInfo.beatInterval * 0.75; // Slightly longer minimum duration
      
      console.log(`Using enhanced BPM-based analysis: ${bpmInfo.bpm} BPM, interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    } else {
      analysisInterval = 0.3; // 300ms intervals
      minChordDuration = 0.6; // 600ms minimum
      
      console.log(`Using enhanced time-based analysis: interval: ${(analysisInterval * 1000).toFixed(0)}ms, min duration: ${(minChordDuration * 1000).toFixed(0)}ms`);
    }
    
    // Step 3: Analyze chords with enhanced algorithm
    const results: ChordResult[] = [];
    const numAnalysisPoints = Math.floor(audioDurationSeconds / analysisInterval);
    
    console.log(`Will analyze ${numAnalysisPoints} time points`);
    
    const analysisFrameSize = Math.floor(analysisInterval * this.sampleRate);
    const analysisFrame = new Float32Array(Math.max(analysisFrameSize, this.frameSize));
    const chroma = new Float32Array(12);
    
    // Enhanced chord tracking
    const recentChords: Array<{chord: string, confidence: number}> = [];
    const stabilityWindow = 2; // Reduced from 3 for better responsiveness
    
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
      
      // Compute chromagram and detect chord with confidence
      this.computeEnhancedChromagram(analysisFrame, chroma);
      const chordResult = this.detectChordFromChromaEnhanced(chroma);
      
      // Track recent detections with confidence
      recentChords.push(chordResult);
      if (recentChords.length > stabilityWindow) {
        recentChords.shift();
      }
      
      // Enhanced chord change logic
      if (recentChords.length >= stabilityWindow) {
        const stableChord = this.getStableChord(recentChords);
        
        if (stableChord && (results.length === 0 || this.shouldAddChord(results[results.length - 1], stableChord, timeSeconds, minChordDuration))) {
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
    
    // Enhanced post-processing
    const finalResults = this.enhancedPostProcessing(results, minChordDuration);
    
    console.log(`Enhanced chord detection complete: ${results.length} → ${finalResults.length} chords`);
    
    return finalResults;
  }

  /**
   * Enhanced chromagram computation with better harmonic analysis
   */
  private computeEnhancedChromagram(frame: Float32Array, outputChroma: Float32Array): void {
    outputChroma.fill(0);
    
    // Enhanced frequency range focusing on chord fundamentals
    const fundamentalFreqs = [
      // Enhanced bass range for chord roots
      82.41, 87.31, 92.50, 98.00, 103.83, 110.00, 116.54, 123.47,
      // Mid range (critical for chord identification)
      130.81, 138.59, 146.83, 155.56, 164.81, 174.61, 185.00, 196.00,
      207.65, 220.00, 233.08, 246.94, 261.63, 277.18, 293.66, 311.13,
      329.63, 349.23, 369.99, 392.00, 415.30, 440.00, 466.16, 493.88,
      // Upper harmonics (controlled weight)
      523.25, 554.37, 587.33, 622.25, 659.25, 698.46, 739.99, 783.99
    ];
    
    // Analyze frequency content with enhanced weighting
    for (const freq of fundamentalFreqs) {
      const energy = this.getEnergyAtFrequency(frame, freq);
      const pitchClass = this.frequencyToPitchClass(freq);
      if (pitchClass >= 0) {
        // Enhanced weighting: emphasize bass for roots, balance mids, control highs
        const weight = freq < 200 ? 2.0 : (freq < 400 ? 1.5 : (freq < 600 ? 1.0 : 0.6));
        outputChroma[pitchClass] += energy * weight;
      }
    }

    // Enhanced normalization with noise reduction
    let maxVal = 0;
    let totalEnergy = 0;
    for (let i = 0; i < 12; i++) {
      if (outputChroma[i] > maxVal) maxVal = outputChroma[i];
      totalEnergy += outputChroma[i];
    }
    
    // Apply intelligent noise gate and normalization
    if (maxVal > 0 && totalEnergy > 0.005) { // Higher energy threshold
      const noiseThreshold = maxVal * 0.15; // 15% noise gate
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
    const binRadius = 1.5; // Enhanced precision
    
    let energy = 0;
    let count = 0;
    
    for (let bin = Math.max(0, Math.floor(targetBin - binRadius)); 
         bin <= Math.min(frame.length - 1, Math.ceil(targetBin + binRadius)); 
         bin++) {
      const distance = Math.abs(bin - targetBin);
      const weight = Math.max(0, 1 - distance / binRadius);
      energy += frame[bin] * frame[bin] * weight;
      count += weight;
    }
    
    return count > 0 ? energy / count : 0;
  }

  private frequencyToPitchClass(freq: number): number {
    if (freq <= 0) return -1;
    const noteNumber = 12 * Math.log2(freq / 440) + 69;
    return Math.round(noteNumber) % 12;
  }

  /**
   * Enhanced chord detection with intelligent template selection
   */
  private detectChordFromChromaEnhanced(chroma: Float32Array): {chord: string, confidence: number} {
    // Apply 5th reduction from original algorithm
    const processedChroma = this.reduceFifths(chroma);
    
    // Use comprehensive templates but with enhanced scoring
    const chordTemplates = this.getEnhancedChordTemplates();
    
    let bestChord = 'N';
    let bestScore = 10000;
    let confidence = 0;
    
    // Find best matching chord with enhanced scoring
    for (const [chordName, template] of Object.entries(chordTemplates)) {
      const score = this.calculateEnhancedChordScore(processedChroma, template.profile, template.bias, template.noteCount);
      if (score < bestScore) {
        bestScore = score;
        bestChord = chordName;
      }
    }
    
    // Enhanced threshold with confidence calculation
    const threshold = 0.22; // Slightly more restrictive than original
    if (bestScore > threshold) {
      return {chord: 'N', confidence: 0};
    }
    
    // Calculate confidence based on score and harmonic strength
    confidence = Math.max(0, Math.min(1, (threshold - bestScore) / threshold));
    
    // Boost confidence for simple chords over complex ones
    if (!bestChord.includes('7') && !bestChord.includes('sus') && !bestChord.includes('add')) {
      confidence *= 1.2;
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

  private calculateEnhancedChordScore(chroma: Float32Array, chordProfile: number[], bias: number, noteCount: number): number {
    let sum = 0;
    
    for (let i = 0; i < 12; i++) {
      sum += ((1 - chordProfile[i]) * (chroma[i] * chroma[i]));
    }
    
    const delta = Math.sqrt(sum) / ((12 - noteCount) * bias);
    return delta;
  }

  /**
   * Enhanced chord templates with bias toward simpler chords
   */
  private getEnhancedChordTemplates(): Record<string, { profile: number[], bias: number, noteCount: number }> {
    const templates: Record<string, { profile: number[], bias: number, noteCount: number }> = {};
    
    // Enhanced bias values: favor simple over complex
    const majorBias = 1.2; // Increased bias for major chords
    const minorBias = 1.15; // Increased bias for minor chords
    const dimBias = 1.0;
    const seventh7Bias = 0.8; // Reduced bias for 7th chords
    
    // Major chords (enhanced bias)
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
    
    // Minor chords (enhanced bias)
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
    
    // Diminished chords (maintained)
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
    
    // 7th chords (reduced bias to discourage over-detection)
    const seventhChords = [
      { name: 'C7', notes: [0, 4, 7, 10] },
      { name: 'Dm7', notes: [2, 5, 9, 0] },
      { name: 'Em7', notes: [4, 7, 11, 2] },
      { name: 'Fmaj7', notes: [5, 9, 0, 4] },
      { name: 'G7', notes: [7, 11, 2, 5] },
      { name: 'Am7', notes: [9, 0, 4, 7] },
      { name: 'Bmaj7', notes: [11, 3, 6, 10] }
    ];
    
    seventhChords.forEach(chord => {
      const profile = new Array(12).fill(0);
      chord.notes.forEach(note => profile[note] = 1);
      templates[chord.name] = { profile, bias: seventh7Bias, noteCount: 4 };
    });
    
    return templates;
  }

  /**
   * Enhanced chord stability analysis
   */
  private getStableChord(recentChords: Array<{chord: string, confidence: number}>): {chord: string, confidence: number} | null {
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
    
    // Require minimum stability
    const bestChordData = chordCounts.get(bestChord);
    if (bestChordData) {
      const stability = bestChordData.count / recentChords.length;
      if (stability >= 0.6 && bestChord !== 'N') { // 60% stability threshold
        return {
          chord: bestChord,
          confidence: bestChordData.totalConfidence / bestChordData.count
        };
      }
    }
    
    return null;
  }

  /**
   * Enhanced chord change logic
   */
  private shouldAddChord(lastChord: ChordResult, newChord: {chord: string, confidence: number}, currentTime: number, minDuration: number): boolean {
    // Always add first chord
    if (!lastChord) return true;
    
    // Don't add if same chord
    if (lastChord.name === newChord.chord) return false;
    
    // Check minimum duration
    if (currentTime - lastChord.time < minDuration) return false;
    
    // Require higher confidence for complex chords
    const minConfidence = newChord.chord.includes('7') || newChord.chord.includes('sus') ? 0.7 : 0.5;
    if (newChord.confidence < minConfidence) return false;
    
    return true;
  }

  /**
   * Enhanced post-processing with musical intelligence
   */
  private enhancedPostProcessing(chords: ChordResult[], minDuration: number): ChordResult[] {
    if (chords.length <= 2) return chords;
    
    const processed: ChordResult[] = [];
    
    for (let i = 0; i < chords.length; i++) {
      const current = chords[i];
      const next = i < chords.length - 1 ? chords[i + 1] : null;
      const duration = next ? next.time - current.time : minDuration;
      
      // Remove very short isolated chords (likely false positives)
      if (duration < minDuration * 0.75) {
        // Skip this chord if it's too short and isolated
        const prev = processed[processed.length - 1];
        const nextChord = next ? next.name : (prev ? prev.name : 'N');
        
        // If surrounded by same chord, skip this one
        if (prev && next && prev.name === nextChord && prev.name !== current.name) {
          continue;
        }
      }
      
      processed.push(current);
    }
    
    return processed;
  }
}

// Enhanced worker message handler
self.onmessage = async ({ data }: { data: ChordWorkerMessage }) => {
  try {
    const { pcm, sampleRate } = data;
    
    // Create enhanced detector
    const detector = new EnhancedChordDetector(2048, sampleRate);
    
    // Detect chords with enhancements
    const chords = await detector.detectChords(pcm);
    
    // Send results back to main thread
    self.postMessage(chords);
    
  } catch (error) {
    self.postMessage({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};
