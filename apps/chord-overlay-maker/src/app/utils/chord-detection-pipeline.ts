/**
 * Chord Detection Pipeline - For Testing and Incremental Improvement
 * 
 * This class breaks down chord detection into testable stages,
 * allowing us to analyze and improve each component separately.
 */

export interface StageResult {
  stageName: string;
  timestamp: number;
  input: unknown;
  output: unknown;
  metadata: Record<string, unknown>;
  performance: {
    duration: number;
    memoryUsage?: number;
  };
}

export interface PipelineAnalysis {
  audioFile: string;
  totalDuration: number;
  stages: StageResult[];
  finalResult: ChordResult[];
  analysis: {
    weakestStage?: string;
    recommendations: string[];
    qualityScore: number;
  };
}

export interface ChordResult {
  name: string;
  time: number;
  confidence?: number;
}

export interface AudioSegment {
  pcm: Float32Array;
  startTime: number;
  endTime: number;
  sampleRate: number;
}

export interface FrequencyData {
  frequencies: Float32Array;
  magnitudes: Float32Array;
  sampleRate: number;
  frameSize: number;
}

export interface ChromaData {
  chroma: Float32Array;
  timestamp: number;
  energy: number;
  dominantPitches: number[];
}

export interface ChordCandidate {
  name: string;
  confidence: number;
  score: number;
  matchingNotes: number[];
  template: number[];
}

export interface TemporalData {
  candidates: ChordCandidate[];
  stability: number;
  confidence: number;
  timestamp: number;
}

/**
 * Main Pipeline Class - Testable Chord Detection
 */
export class ChordDetectionPipeline {
  private sampleRate: number;
  private frameSize: number;
  private hopSize: number;
  private analysisResults: StageResult[] = [];
  
  // Configuration for testing different approaches
  private config = {
    // Stage 1: Audio Processing
    windowType: 'hann' as 'hann' | 'hamming' | 'blackman',
    frameSize: 4096,
    hopSize: 1024,
    
    // Stage 2: FFT Analysis
    fftSize: 4096,
    frequencyRange: { min: 80, max: 2000 },
    
    // Stage 3: Chromagram
    chromaBins: 12,
    chromaMethod: 'cqt' as 'cqt' | 'fft' | 'harmonic',
    noiseGate: 0.1,
    
    // Stage 4: Template Matching
    templateSet: 'comprehensive' as 'basic' | 'comprehensive' | 'simple',
    matchingMethod: 'euclidean' as 'euclidean' | 'cosine' | 'correlation',
    
    // Stage 5: Temporal Analysis
    stabilityWindow: 3,
    confidenceThreshold: 0.5,
    temporalSmoothing: true,
    
    // Stage 6: Post-processing
    minChordDuration: 0.5,
    falsePositiveFilter: true,
    musicalValidation: true
  };

  constructor(sampleRate = 44100) {
    this.sampleRate = sampleRate;
    this.frameSize = this.config.frameSize;
    this.hopSize = this.config.hopSize;
    this.analysisResults = [];
  }

  /**
   * Run the complete pipeline with stage-by-stage analysis
   */
  async analyzePipeline(pcm: Float32Array, audioFileName: string): Promise<PipelineAnalysis> {
    console.log(`🎵 Starting pipeline analysis for: ${audioFileName}`);
    const startTime = performance.now();
    
    this.analysisResults = [];
    
    try {
      // Stage 1: Audio Preprocessing
      const audioSegments = await this.stage1_AudioPreprocessing(pcm);
      
      // Stage 2: Frequency Analysis
      const frequencyData = await this.stage2_FrequencyAnalysis(audioSegments);
      
      // Stage 3: Chromagram Generation
      const chromaData = await this.stage3_ChromagramGeneration(frequencyData);
      
      // Stage 4: Chord Template Matching
      const chordCandidates = await this.stage4_ChordTemplateMatching(chromaData);
      
      // Stage 5: Temporal Analysis
      const temporalData = await this.stage5_TemporalAnalysis(chordCandidates);
      
      // Stage 6: Post-processing
      const finalChords = await this.stage6_PostProcessing(temporalData);
      
      const totalDuration = performance.now() - startTime;
      
      // Analyze pipeline performance
      const analysis = this.analyzePipelinePerformance(finalChords);
      
      console.log(`✅ Pipeline analysis complete in ${totalDuration.toFixed(2)}ms`);
      
      return {
        audioFile: audioFileName,
        totalDuration,
        stages: this.analysisResults,
        finalResult: finalChords,
        analysis
      };
      
    } catch (error) {
      console.error('❌ Pipeline analysis failed:', error);
      throw error;
    }
  }

  /**
   * Stage 1: Audio Preprocessing
   * - Windowing
   * - Segmentation
   * - Energy analysis
   */
  private async stage1_AudioPreprocessing(pcm: Float32Array): Promise<AudioSegment[]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 1: Audio Preprocessing...');
    
    const segments: AudioSegment[] = [];
    
    for (let i = 0; i < pcm.length - this.frameSize; i += this.hopSize) {
      const segment = pcm.slice(i, i + this.frameSize);
      
      // Apply windowing
      const windowed = this.applyWindow(segment, this.config.windowType);
      
      segments.push({
        pcm: windowed,
        startTime: i / this.sampleRate,
        endTime: (i + this.frameSize) / this.sampleRate,
        sampleRate: this.sampleRate
      });
    }
    
    const stageDuration = performance.now() - stageStart;
    
    // Calculate energy distribution for analysis
    const energies = segments.map(seg => {
      let energy = 0;
      for (let i = 0; i < seg.pcm.length; i++) {
        energy += seg.pcm[i] * seg.pcm[i];
      }
      return energy / seg.pcm.length;
    });
    
    const avgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;
    const energyVariance = energies.reduce((sum, e) => sum + Math.pow(e - avgEnergy, 2), 0) / energies.length;
    
    this.analysisResults.push({
      stageName: 'Audio Preprocessing',
      timestamp: Date.now(),
      input: { pcmLength: pcm.length, sampleRate: this.sampleRate },
      output: { segmentCount: segments.length },
      metadata: {
        windowType: this.config.windowType,
        frameSize: this.frameSize,
        hopSize: this.hopSize,
        averageEnergy: avgEnergy,
        energyVariance: energyVariance,
        dynamicRange: Math.max(...energies) / Math.min(...energies.filter(e => e > 0))
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Created ${segments.length} audio segments (${stageDuration.toFixed(2)}ms)`);
    return segments;
  }

  /**
   * Stage 2: Frequency Analysis
   * - FFT computation
   * - Frequency domain analysis
   * - Harmonic detection
   */
  private async stage2_FrequencyAnalysis(segments: AudioSegment[]): Promise<FrequencyData[]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 2: Frequency Analysis...');
    
    const frequencyData: FrequencyData[] = [];
    
    for (const segment of segments) {
      const fftResult = this.computeFFT(segment.pcm);
      
      frequencyData.push({
        frequencies: fftResult.frequencies,
        magnitudes: fftResult.magnitudes,
        sampleRate: this.sampleRate,
        frameSize: this.frameSize
      });
    }
    
    const stageDuration = performance.now() - stageStart;
    
    // Analyze frequency content
    const spectralCentroids = frequencyData.map(fd => this.calculateSpectralCentroid(fd));
    const avgSpectralCentroid = spectralCentroids.reduce((a, b) => a + b, 0) / spectralCentroids.length;
    
    const harmonicContent = frequencyData.map(fd => this.analyzeHarmonicContent(fd));
    const avgHarmonicStrength = harmonicContent.reduce((a, b) => a + b, 0) / harmonicContent.length;
    
    this.analysisResults.push({
      stageName: 'Frequency Analysis',
      timestamp: Date.now(),
      input: { segmentCount: segments.length },
      output: { frequencyFrameCount: frequencyData.length },
      metadata: {
        fftSize: this.config.fftSize,
        frequencyRange: this.config.frequencyRange,
        averageSpectralCentroid: avgSpectralCentroid,
        averageHarmonicStrength: avgHarmonicStrength,
        frequencyResolution: this.sampleRate / this.config.fftSize
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Analyzed ${frequencyData.length} frequency frames (${stageDuration.toFixed(2)}ms)`);
    return frequencyData;
  }

  /**
   * Stage 3: Chromagram Generation
   * - Pitch class mapping
   * - Harmonic enhancement
   * - Noise reduction
   */
  private async stage3_ChromagramGeneration(frequencyData: FrequencyData[]): Promise<ChromaData[]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 3: Chromagram Generation...');
    
    const chromaData: ChromaData[] = [];
    
    for (let i = 0; i < frequencyData.length; i++) {
      const fd = frequencyData[i];
      const chroma = this.computeChromagram(fd);
      const energy = this.calculateFrameEnergy(fd);
      const dominantPitches = this.findDominantPitches(chroma);
      
      chromaData.push({
        chroma,
        timestamp: i * this.hopSize / this.sampleRate,
        energy,
        dominantPitches
      });
    }
    
    const stageDuration = performance.now() - stageStart;
    
    // Analyze chromagram quality
    const chromaEnergies = chromaData.map(cd => cd.energy);
    const avgChromaEnergy = chromaEnergies.reduce((a, b) => a + b, 0) / chromaEnergies.length;
    
    const chromaSparsity = chromaData.map(cd => {
      const nonZero = cd.chroma.filter(c => c > 0.1).length;
      return nonZero / 12;
    });
    const avgSparsity = chromaSparsity.reduce((a, b) => a + b, 0) / chromaSparsity.length;
    
    this.analysisResults.push({
      stageName: 'Chromagram Generation',
      timestamp: Date.now(),
      input: { frequencyFrameCount: frequencyData.length },
      output: { chromaFrameCount: chromaData.length },
      metadata: {
        chromaMethod: this.config.chromaMethod,
        noiseGate: this.config.noiseGate,
        averageChromaEnergy: avgChromaEnergy,
        averageSparsity: avgSparsity,
        chromaBins: this.config.chromaBins
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Generated ${chromaData.length} chroma frames (${stageDuration.toFixed(2)}ms)`);
    return chromaData;
  }

  /**
   * Stage 4: Chord Template Matching
   * - Template comparison
   * - Confidence scoring
   * - Candidate ranking
   */
  private async stage4_ChordTemplateMatching(chromaData: ChromaData[]): Promise<ChordCandidate[][]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 4: Chord Template Matching...');
    
    const chordCandidates: ChordCandidate[][] = [];
    const templates = this.getChordTemplates();
    
    for (const chroma of chromaData) {
      const frameCandidates: ChordCandidate[] = [];
      
      for (const [chordName, template] of Object.entries(templates)) {
        const score = this.calculateTemplateMatch(chroma.chroma, template);
        const confidence = this.calculateConfidence(score, chroma.energy);
        
        frameCandidates.push({
          name: chordName,
          confidence,
          score,
          matchingNotes: this.findMatchingNotes(chroma.chroma, template),
          template
        });
      }
      
      // Sort by confidence
      frameCandidates.sort((a, b) => b.confidence - a.confidence);
      chordCandidates.push(frameCandidates);
    }
    
    const stageDuration = performance.now() - stageStart;
    
    // Analyze matching quality
    const topConfidences = chordCandidates.map(candidates => candidates[0]?.confidence || 0);
    const avgConfidence = topConfidences.reduce((a, b) => a + b, 0) / topConfidences.length;
    const confidentDetections = topConfidences.filter(c => c > this.config.confidenceThreshold).length;
    
    this.analysisResults.push({
      stageName: 'Chord Template Matching',
      timestamp: Date.now(),
      input: { chromaFrameCount: chromaData.length },
      output: { candidateFrameCount: chordCandidates.length },
      metadata: {
        templateSet: this.config.templateSet,
        matchingMethod: this.config.matchingMethod,
        templateCount: Object.keys(templates).length,
        averageConfidence: avgConfidence,
        confidentDetections: confidentDetections,
        confidenceThreshold: this.config.confidenceThreshold
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Generated ${chordCandidates.length} candidate frames (${stageDuration.toFixed(2)}ms)`);
    return chordCandidates;
  }

  /**
   * Stage 5: Temporal Analysis
   * - Stability tracking
   * - Chord change detection
   * - Smoothing
   */
  private async stage5_TemporalAnalysis(chordCandidates: ChordCandidate[][]): Promise<TemporalData[]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 5: Temporal Analysis...');
    
    const temporalData: TemporalData[] = [];
    const window = this.config.stabilityWindow;
    
    for (let i = 0; i < chordCandidates.length; i++) {
      const candidates = chordCandidates[i];
      const stability = this.calculateStability(chordCandidates, i, window);
      const smoothedConfidence = this.calculateSmoothedConfidence(chordCandidates, i, window);
      
      temporalData.push({
        candidates,
        stability,
        confidence: smoothedConfidence,
        timestamp: i * this.hopSize / this.sampleRate
      });
    }
    
    const stageDuration = performance.now() - stageStart;
    
    // Analyze temporal consistency
    const stabilities = temporalData.map(td => td.stability);
    const avgStability = stabilities.reduce((a, b) => a + b, 0) / stabilities.length;
    const stableFrames = stabilities.filter(s => s > 0.7).length;
    
    this.analysisResults.push({
      stageName: 'Temporal Analysis',
      timestamp: Date.now(),
      input: { candidateFrameCount: chordCandidates.length },
      output: { temporalFrameCount: temporalData.length },
      metadata: {
        stabilityWindow: this.config.stabilityWindow,
        temporalSmoothing: this.config.temporalSmoothing,
        averageStability: avgStability,
        stableFrames: stableFrames,
        stabilityRatio: stableFrames / temporalData.length
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Analyzed ${temporalData.length} temporal frames (${stageDuration.toFixed(2)}ms)`);
    return temporalData;
  }

  /**
   * Stage 6: Post-processing
   * - Chord change detection
   * - False positive filtering
   * - Musical validation
   */
  private async stage6_PostProcessing(temporalData: TemporalData[]): Promise<ChordResult[]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 6: Post-processing...');
    
    let chords: ChordResult[] = [];
    
    // Extract chord changes
    let lastChord = '';
    
    for (const frame of temporalData) {
      const bestCandidate = frame.candidates[0];
      
      if (bestCandidate && 
          bestCandidate.confidence > this.config.confidenceThreshold &&
          frame.stability > 0.5 &&
          bestCandidate.name !== lastChord) {
        
        chords.push({
          name: bestCandidate.name,
          time: frame.timestamp,
          confidence: bestCandidate.confidence
        });
        
        lastChord = bestCandidate.name;
      }
    }
    
    // Apply filters
    if (this.config.falsePositiveFilter) {
      chords = this.filterFalsePositives(chords);
    }
    
    if (this.config.musicalValidation) {
      chords = this.applyMusicalValidation(chords);
    }
    
    // Apply minimum duration filter
    chords = this.filterMinimumDuration(chords, this.config.minChordDuration);
    
    const stageDuration = performance.now() - stageStart;
    
    this.analysisResults.push({
      stageName: 'Post-processing',
      timestamp: Date.now(),
      input: { temporalFrameCount: temporalData.length },
      output: { finalChordCount: chords.length },
      metadata: {
        minChordDuration: this.config.minChordDuration,
        falsePositiveFilter: this.config.falsePositiveFilter,
        musicalValidation: this.config.musicalValidation,
        averageChordDuration: chords.length > 1 ? 
          (chords[chords.length - 1].time - chords[0].time) / (chords.length - 1) : 0
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Generated ${chords.length} final chords (${stageDuration.toFixed(2)}ms)`);
    return chords;
  }

  // Helper methods will be implemented in the next part...
  
  /**
   * Update configuration for testing different approaches
   */
  updateConfig(newConfig: Partial<typeof this.config>): void {
    this.config = { ...this.config, ...newConfig };
    console.log('📊 Configuration updated:', newConfig);
  }

  /**
   * Get current configuration
   */
  getConfig(): typeof this.config {
    return { ...this.config };
  }

  /**
   * Get stage analysis results
   */
  getStageResults(): StageResult[] {
    return [...this.analysisResults];
  }

  // Private helper methods
  private applyWindow(signal: Float32Array, windowType: string): Float32Array {
    const windowed = new Float32Array(signal.length);
    const N = signal.length;
    
    for (let i = 0; i < N; i++) {
      let windowValue = 1;
      
      switch (windowType) {
        case 'hann':
          windowValue = 0.5 * (1 - Math.cos(2 * Math.PI * i / (N - 1)));
          break;
        case 'hamming':
          windowValue = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (N - 1));
          break;
        case 'blackman':
          windowValue = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)) + 
                       0.08 * Math.cos(4 * Math.PI * i / (N - 1));
          break;
        default:
          windowValue = 1; // rectangular window
      }
      
      windowed[i] = signal[i] * windowValue;
    }
    
    return windowed;
  }

  private computeFFT(signal: Float32Array): { frequencies: Float32Array; magnitudes: Float32Array } {
    const N = signal.length;
    const fftSize = Math.pow(2, Math.ceil(Math.log2(N))); // Next power of 2
    
    // Pad signal to power of 2 if needed
    const paddedSignal = new Float32Array(fftSize);
    paddedSignal.set(signal);
    
    // Simple FFT implementation using Web Audio API concepts
    // For now, we'll use a basic magnitude spectrum calculation
    const frequencies = new Float32Array(fftSize / 2);
    const magnitudes = new Float32Array(fftSize / 2);
    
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

  private analyzeHarmonicContent(fd: FrequencyData): number {
    // Look for harmonic relationships in the spectrum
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

  private computeChromagram(fd: FrequencyData): Float32Array {
    const chroma = new Float32Array(12);
    const A4_FREQ = 440.0;
    const C0_FREQ = A4_FREQ * Math.pow(2, -4.75); // C0 frequency
    
    for (let i = 0; i < fd.frequencies.length; i++) {
      const freq = fd.frequencies[i];
      const magnitude = fd.magnitudes[i];
      
      if (freq > 0 && magnitude > this.config.noiseGate) {
        // Convert frequency to MIDI note number
        const midiNote = 12 * Math.log2(freq / C0_FREQ);
        
        // Map to chroma bin (0-11, where 0=C, 1=C#, etc.)
        const chromaBin = Math.round(midiNote) % 12;
        
        if (chromaBin >= 0 && chromaBin < 12) {
          // Weight by magnitude and apply harmonic enhancement
          let weight = magnitude;
          
          // Apply harmonic weighting - emphasize notes that appear in multiple octaves
          const octave = Math.floor(midiNote / 12);
          if (octave >= 2 && octave <= 7) { // Focus on musical range
            weight *= (1 + octave * 0.1); // Slight boost for mid-range octaves
          }
          
          chroma[chromaBin] += weight;
        }
      }
    }
    
    // Normalize chroma vector
    const maxChroma = Math.max(...chroma);
    if (maxChroma > 0) {
      for (let i = 0; i < 12; i++) {
        chroma[i] /= maxChroma;
      }
    }
    
    return chroma;
  }

  private calculateFrameEnergy(fd: FrequencyData): number {
    let energy = 0;
    
    for (let i = 0; i < fd.magnitudes.length; i++) {
      energy += fd.magnitudes[i] * fd.magnitudes[i];
    }
    
    return Math.sqrt(energy / fd.magnitudes.length);
  }

  private findDominantPitches(chroma: Float32Array): number[] {
    const dominant: number[] = [];
    const threshold = Math.max(...chroma) * 0.6; // 60% of peak
    
    for (let i = 0; i < 12; i++) {
      if (chroma[i] >= threshold) {
        dominant.push(i);
      }
    }
    
    return dominant;
  }

  private findClosestFrequencyIndex(frequencies: Float32Array, targetFreq: number): number {
    let closestIndex = -1;
    let minDistance = Infinity;
    
    for (let i = 0; i < frequencies.length; i++) {
      const distance = Math.abs(frequencies[i] - targetFreq);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = i;
      }
    }
    
    return minDistance < targetFreq * 0.1 ? closestIndex : -1; // Within 10% tolerance
  }

  private getChordTemplates(): Record<string, number[]> {
    const templates: Record<string, number[]> = {};
    
    // Basic chord templates (12-bin chroma vectors)
    // 0=C, 1=C#, 2=D, 3=D#, 4=E, 5=F, 6=F#, 7=G, 8=G#, 9=A, 10=A#, 11=B
    
    const chordPatterns = {
      // Major chords (root, major third, perfect fifth)
      major: [0, 4, 7],
      // Minor chords (root, minor third, perfect fifth)
      minor: [0, 3, 7],
      // Diminished chords (root, minor third, diminished fifth)
      diminished: [0, 3, 6],
      // Augmented chords (root, major third, augmented fifth)
      augmented: [0, 4, 8],
      // Suspended chords
      sus2: [0, 2, 7],
      sus4: [0, 5, 7],
      // Seventh chords
      '7': [0, 4, 7, 10],        // Dominant 7th
      'maj7': [0, 4, 7, 11],     // Major 7th
      'min7': [0, 3, 7, 10],     // Minor 7th
      'dim7': [0, 3, 6, 9],      // Diminished 7th
    };
    
    const rootNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    // Generate templates for all roots and chord types
    for (let root = 0; root < 12; root++) {
      for (const [chordType, intervals] of Object.entries(chordPatterns)) {
        const chordName = `${rootNames[root]}${chordType === 'major' ? '' : chordType}`;
        const template = new Array(12).fill(0);
        
        // Set chord tones to 1
        for (const interval of intervals) {
          const noteIndex = (root + interval) % 12;
          template[noteIndex] = 1;
        }
        
        // Apply harmonic weighting based on chord tone importance
        if (intervals.length >= 3) {
          template[root] = 1.0;                    // Root - strongest
          template[(root + intervals[1]) % 12] = 0.8; // Third - strong
          template[(root + intervals[2]) % 12] = 0.6; // Fifth - medium
          
          // Additional chord tones get lower weights
          for (let i = 3; i < intervals.length; i++) {
            template[(root + intervals[i]) % 12] = 0.4;
          }
        }
        
        templates[chordName] = template;
      }
    }
    
    return templates;
  }

  private calculateTemplateMatch(chroma: Float32Array, template: number[]): number {
    let score = 0;
    
    switch (this.config.matchingMethod) {
      case 'euclidean': {
        // Euclidean distance (inverted for similarity)
        let distance = 0;
        for (let i = 0; i < 12; i++) {
          const diff = chroma[i] - template[i];
          distance += diff * diff;
        }
        score = 1 / (1 + Math.sqrt(distance));
        break;
      }
        
      case 'cosine': {
        // Cosine similarity
        let dotProduct = 0;
        let chromaMagnitude = 0;
        let templateMagnitude = 0;
        
        for (let i = 0; i < 12; i++) {
          dotProduct += chroma[i] * template[i];
          chromaMagnitude += chroma[i] * chroma[i];
          templateMagnitude += template[i] * template[i];
        }
        
        const magnitude = Math.sqrt(chromaMagnitude * templateMagnitude);
        score = magnitude > 0 ? dotProduct / magnitude : 0;
        break;
      }
        
      case 'correlation':
      default: {
        // Normalized cross-correlation
        const chromaMean = chroma.reduce((a, b) => a + b, 0) / 12;
        const templateMean = template.reduce((a, b) => a + b, 0) / 12;
        
        let numerator = 0;
        let chromaVariance = 0;
        let templateVariance = 0;
        
        for (let i = 0; i < 12; i++) {
          const chromaDeviation = chroma[i] - chromaMean;
          const templateDeviation = template[i] - templateMean;
          
          numerator += chromaDeviation * templateDeviation;
          chromaVariance += chromaDeviation * chromaDeviation;
          templateVariance += templateDeviation * templateDeviation;
        }
        
        const denominator = Math.sqrt(chromaVariance * templateVariance);
        score = denominator > 0 ? numerator / denominator : 0;
        break;
      }
    }
    
    return Math.max(0, score); // Ensure non-negative
  }

  private calculateConfidence(score: number, energy: number): number {
    // Combine template match score with signal energy
    const energyWeight = Math.min(1.0, energy / 0.1); // Normalize energy
    const confidence = score * energyWeight;
    
    // Apply sigmoid function to smooth confidence values
    return 1 / (1 + Math.exp(-10 * (confidence - 0.5)));
  }

  private findMatchingNotes(chroma: Float32Array, template: number[]): number[] {
    const matching: number[] = [];
    const threshold = 0.3;
    
    for (let i = 0; i < 12; i++) {
      if (chroma[i] > threshold && template[i] > 0) {
        matching.push(i);
      }
    }
    
    return matching;
  }

  private calculateStability(candidates: ChordCandidate[][], index: number, window: number): number {
    const halfWindow = Math.floor(window / 2);
    const start = Math.max(0, index - halfWindow);
    const end = Math.min(candidates.length, index + halfWindow + 1);
    
    if (end - start < 2) return 0;
    
    const currentChord = candidates[index]?.[0]?.name;
    if (!currentChord) return 0;
    
    let matchCount = 0;
    let totalFrames = 0;
    
    for (let i = start; i < end; i++) {
      const frameChord = candidates[i]?.[0]?.name;
      if (frameChord) {
        totalFrames++;
        if (frameChord === currentChord) {
          matchCount++;
        }
      }
    }
    
    return totalFrames > 0 ? matchCount / totalFrames : 0;
  }

  private calculateSmoothedConfidence(candidates: ChordCandidate[][], index: number, window: number): number {
    if (!this.config.temporalSmoothing) {
      return candidates[index]?.[0]?.confidence || 0;
    }
    
    const halfWindow = Math.floor(window / 2);
    const start = Math.max(0, index - halfWindow);
    const end = Math.min(candidates.length, index + halfWindow + 1);
    
    let totalConfidence = 0;
    let frameCount = 0;
    
    for (let i = start; i < end; i++) {
      const confidence = candidates[i]?.[0]?.confidence;
      if (confidence !== undefined) {
        // Apply gaussian weighting based on distance from center
        const distance = Math.abs(i - index);
        const weight = Math.exp(-distance * distance / (2 * (window / 3) * (window / 3)));
        
        totalConfidence += confidence * weight;
        frameCount += weight;
      }
    }
    
    return frameCount > 0 ? totalConfidence / frameCount : 0;
  }

  private filterFalsePositives(chords: ChordResult[]): ChordResult[] {
    if (chords.length < 2) return chords;
    
    const filtered: ChordResult[] = [];
    
    for (let i = 0; i < chords.length; i++) {
      const chord = chords[i];
      let isValid = true;
      
      // Remove chords with very low confidence
      if (chord.confidence && chord.confidence < 0.2) {
        isValid = false;
      }
      
      // Remove rapid oscillations (same chord appearing too quickly)
      if (i > 0 && i < chords.length - 1) {
        const prevChord = chords[i - 1];
        const nextChord = chords[i + 1];
        
        if (prevChord.name === nextChord.name && 
            chord.name !== prevChord.name &&
            (chord.time - prevChord.time) < 0.5 &&
            (nextChord.time - chord.time) < 0.5) {
          isValid = false; // Likely a false positive between stable regions
        }
      }
      
      if (isValid) {
        filtered.push(chord);
      }
    }
    
    return filtered;
  }

  private applyMusicalValidation(chords: ChordResult[]): ChordResult[] {
    // Apply basic musical theory constraints
    const validated: ChordResult[] = [];
    
    for (let i = 0; i < chords.length; i++) {
      const chord = chords[i];
      let isMusicallyValid = true;
      
      // Check for common musical progressions and penalize unlikely ones
      if (i > 0) {
        const prevChord = validated[validated.length - 1];
        if (prevChord) {
          const isCommonProgression = this.isCommonProgression(prevChord.name, chord.name);
          
          // If it's not a common progression, require higher confidence
          if (!isCommonProgression && chord.confidence && chord.confidence < 0.6) {
            isMusicallyValid = false;
          }
        }
      }
      
      if (isMusicallyValid) {
        validated.push(chord);
      }
    }
    
    return validated;
  }

  private isCommonProgression(fromChord: string, toChord: string): boolean {
    // Common progressions in major keys (simplified chord recognition)
    const commonProgressions = [
      ['C', 'F'], ['C', 'G'], ['C', 'Am'],  // I -> IV, V, vi
      ['F', 'C'], ['F', 'G'], ['F', 'Dm'],  // IV -> I, V, ii
      ['G', 'C'], ['G', 'Am'], ['G', 'F'],  // V -> I, vi, IV
      ['Am', 'F'], ['Am', 'C'], ['Am', 'G'], // vi -> IV, I, V
      ['Dm', 'G'], ['Dm', 'F'], ['Dm', 'C'], // ii -> V, IV, I
    ];
    
    return commonProgressions.some(([from, to]) => 
      fromChord.startsWith(from) && toChord.startsWith(to)
    );
  }

  private filterMinimumDuration(chords: ChordResult[], minDuration: number): ChordResult[] {
    if (chords.length < 2) return chords;
    
    const filtered: ChordResult[] = [];
    
    for (let i = 0; i < chords.length; i++) {
      const chord = chords[i];
      
      // Calculate duration to next chord or end
      let duration = minDuration;
      if (i < chords.length - 1) {
        duration = chords[i + 1].time - chord.time;
      }
      
      // Keep chord if it meets minimum duration or is the last chord
      if (duration >= minDuration || i === chords.length - 1) {
        filtered.push(chord);
      }
    }
    
    return filtered;
  }

  private analyzePipelinePerformance(finalChords: ChordResult[]): {
    weakestStage?: string;
    recommendations: string[];
    qualityScore: number;
  } {
    const recommendations: string[] = [];
    let qualityScore = 0;
    let weakestStage: string | undefined;
    let minStageScore = Infinity;
    
    // Analyze each stage performance
    for (const stage of this.analysisResults) {
      let stageScore = 1.0;
      
      switch (stage.stageName) {
        case 'Audio Preprocessing': {
          const metadata = stage.metadata;
          const dynamicRange = metadata.dynamicRange as number;
          const energyVariance = metadata.energyVariance as number;
          
          if (dynamicRange < 2) {
            stageScore *= 0.7;
            recommendations.push('Low dynamic range detected - audio may be over-compressed');
          }
          
          if (energyVariance < 0.001) {
            stageScore *= 0.8;
            recommendations.push('Low energy variance - audio may lack rhythmic variation');
          }
          break;
        }
        
        case 'Frequency Analysis': {
          const metadata = stage.metadata;
          const avgHarmonicStrength = metadata.averageHarmonicStrength as number;
          const avgSpectralCentroid = metadata.averageSpectralCentroid as number;
          
          if (avgHarmonicStrength < 0.1) {
            stageScore *= 0.6;
            recommendations.push('Low harmonic content - consider adjusting FFT parameters or window size');
          }
          
          if (avgSpectralCentroid < 200 || avgSpectralCentroid > 4000) {
            stageScore *= 0.8;
            recommendations.push('Unusual spectral content - check frequency analysis range');
          }
          break;
        }
        
        case 'Chromagram Generation': {
          const metadata = stage.metadata;
          const avgSparsity = metadata.averageSparsity as number;
          const avgChromaEnergy = metadata.averageChromaEnergy as number;
          
          if (avgSparsity < 0.2) {
            stageScore *= 0.7;
            recommendations.push('Very sparse chromagram - consider lowering noise gate or adjusting frequency mapping');
          }
          
          if (avgChromaEnergy < 0.1) {
            stageScore *= 0.8;
            recommendations.push('Low chroma energy - audio may be too quiet or heavily filtered');
          }
          break;
        }
        
        case 'Chord Template Matching': {
          const metadata = stage.metadata;
          const avgConfidence = metadata.averageConfidence as number;
          const confidentDetections = metadata.confidentDetections as number;
          const totalFrames = metadata.candidateFrameCount as number;
          
          if (avgConfidence < 0.3) {
            stageScore *= 0.6;
            recommendations.push('Low template matching confidence - consider different matching method or templates');
          }
          
          const confidenceRatio = confidentDetections / totalFrames;
          if (confidenceRatio < 0.3) {
            stageScore *= 0.7;
            recommendations.push('Few confident detections - may need to adjust confidence threshold');
          }
          break;
        }
        
        case 'Temporal Analysis': {
          const metadata = stage.metadata;
          const avgStability = metadata.averageStability as number;
          const stabilityRatio = metadata.stabilityRatio as number;
          
          if (avgStability < 0.5) {
            stageScore *= 0.7;
            recommendations.push('Low temporal stability - consider increasing smoothing window');
          }
          
          if (stabilityRatio < 0.4) {
            stageScore *= 0.8;
            recommendations.push('Many unstable frames - may need stronger temporal constraints');
          }
          break;
        }
        
        case 'Post-processing': {
          const metadata = stage.metadata;
          const avgChordDuration = metadata.averageChordDuration as number;
          
          if (avgChordDuration < 1.0) {
            stageScore *= 0.8;
            recommendations.push('Very short chord durations - consider increasing minimum duration filter');
          }
          
          if (finalChords.length === 0) {
            stageScore *= 0.1;
            recommendations.push('No chords detected - pipeline may be too restrictive');
          } else if (finalChords.length > 50) {
            stageScore *= 0.7;
            recommendations.push('Many chord detections - may have too many false positives');
          }
          break;
        }
      }
      
      // Track weakest stage
      if (stageScore < minStageScore) {
        minStageScore = stageScore;
        weakestStage = stage.stageName;
      }
      
      qualityScore += stageScore;
    }
    
    // Normalize quality score
    qualityScore = qualityScore / this.analysisResults.length;
    
    // Add overall recommendations
    if (qualityScore < 0.5) {
      recommendations.unshift('Overall pipeline performance is poor - consider significant parameter adjustments');
    } else if (qualityScore < 0.7) {
      recommendations.unshift('Pipeline performance is below average - focus on improving weakest stage');
    } else if (qualityScore > 0.9) {
      recommendations.unshift('Pipeline performance is excellent!');
    }
    
    return {
      weakestStage,
      recommendations,
      qualityScore
    };
  }
}
