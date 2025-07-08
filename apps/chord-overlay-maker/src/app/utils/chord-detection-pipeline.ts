/**
 * Chord Detection Pipeline - For Testing and Incremental Improvement
 * 
 * This class breaks down chord detection into testable stages,
 * allowing us to analyze and improve each component separately.
 */

import { FFTWorkerManager } from './fft-worker-manager';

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
  quality?: {
    score: number; // 0-100 quality score for this stage
    issues: string[]; // Specific issues found
    recommendations: string[]; // Actionable suggestions
    metrics: Record<string, number>; // Detailed quality metrics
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
  private fftWorker: FFTWorkerManager;
  private chordResults: ChordResult[] = []; // Store intermediate chord results
  
  // Configuration for testing different approaches
  private config = {
    // Stage 1: Audio Processing
    windowType: 'hann' as 'hann' | 'hamming' | 'blackman',
    frameSize: 16384,  // Increased for better frequency resolution
    hopSize: 8192,     // 50% overlap
    
    // Stage 2: FFT Analysis (Enhanced with WASM)
    fftSize: 16384,    // Increased for ~3Hz resolution vs previous 10Hz
    frequencyRange: { min: 80, max: 5000 },  // Extended range for better harmonics
    
    // Stage 3: Chromagram (Now HPCP-based)
    chromaBins: 12,
    chromaMethod: 'hpcp' as 'cqt' | 'fft' | 'harmonic' | 'hpcp',
    noiseGate: 0.15,   // Adjusted for HPCP sensitivity
    
    // Stage 4: Template Matching (Now Tonal.js-based)
    templateSet: 'tonal' as 'basic' | 'comprehensive' | 'simple' | 'tonal',
    matchingMethod: 'tonal' as 'euclidean' | 'cosine' | 'correlation' | 'tonal',
    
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
    this.fftWorker = new FFTWorkerManager();
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    this.fftWorker.terminate();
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
      
      // Stage 2: Frequency Analysis (WASM-Enhanced with direct chord detection)
      const frequencyData = await this.stage2_FrequencyAnalysis(audioSegments);
      
      // Option 1: Use direct WASM/HPCP/Tonal results (fast path)
      if (this.config.chromaMethod === 'hpcp' && this.config.templateSet === 'tonal') {
        const finalChords = this.chordResults; // Use direct WASM results
        
        const totalDuration = performance.now() - startTime;
        const analysis = this.analyzePipelinePerformance(finalChords);
        
        console.log(`✅ Pipeline analysis complete (WASM fast path) in ${totalDuration.toFixed(2)}ms`);
        
        return {
          audioFile: audioFileName,
          totalDuration,
          stages: this.analysisResults,
          finalResult: finalChords,
          analysis
        };
      }
      
      // Option 2: Continue through traditional pipeline stages (for comparison)
      console.log('🔄 Continuing through traditional pipeline stages...');
      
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
    
    // Quality analysis for Stage 1
    this.analyzeAudioPreprocessingQuality(segments, this.analysisResults[this.analysisResults.length - 1]);
    
    return segments;
  }

  /**
   * Stage 2: Frequency Analysis (WASM-Enhanced)
   * - FFT computation using KissFFT WASM
   * - HPCP generation
   * - Direct chord detection
   */
  private async stage2_FrequencyAnalysis(segments: AudioSegment[]): Promise<FrequencyData[]> {
    const stageStart = performance.now();
    console.log('🔧 Stage 2: Frequency Analysis (WASM-Enhanced)...');
    
    const frequencyData: FrequencyData[] = [];
    const chordResults: ChordResult[] = [];
    
    for (const segment of segments) {
      // Convert Float32Array to ArrayBuffer for worker transfer
      const pcmBuffer = segment.pcm.buffer.slice(
        segment.pcm.byteOffset,
        segment.pcm.byteOffset + segment.pcm.byteLength
      );
      
      try {
        // Use WASM FFT worker for high-performance analysis
        const result = await this.fftWorker.request({
          pcm: pcmBuffer,
          fftSize: this.config.fftSize,
          sampleRate: this.sampleRate
        });
        
        // Store chord result
        chordResults.push({
          name: result.chord,
          time: segment.startTime
        });
        
        // Create frequency data for analysis (using spectrum from worker)
        if (result.spectrum) {
          const frequencies = new Float32Array(result.spectrum.length);
          for (let i = 0; i < frequencies.length; i++) {
            frequencies[i] = (i * this.sampleRate) / this.config.fftSize;
          }
          
          frequencyData.push({
            frequencies,
            magnitudes: result.spectrum,
            sampleRate: this.sampleRate,
            frameSize: this.config.fftSize
          });
        }
        
      } catch (error) {
        console.error('FFT Worker failed for segment:', error);
        // Fallback to no chord
        chordResults.push({
          name: 'N.C.',
          time: segment.startTime
        });
      }
    }
    
    const stageDuration = performance.now() - stageStart;
    
    // Analyze frequency content for quality metrics
    const spectralCentroids = frequencyData.map(fd => this.calculateSpectralCentroid(fd));
    const avgSpectralCentroid = spectralCentroids.length > 0 ? 
      spectralCentroids.reduce((a, b) => a + b, 0) / spectralCentroids.length : 0;
    
    const harmonicContent = frequencyData.map(fd => this.analyzeHarmonicContent(fd));
    const avgHarmonicStrength = harmonicContent.length > 0 ? 
      harmonicContent.reduce((a, b) => a + b, 0) / harmonicContent.length : 0;
    
    // Store chord results for later stages
    this.chordResults = chordResults;
    
    this.analysisResults.push({
      stageName: 'Frequency Analysis (WASM)',
      timestamp: Date.now(),
      input: { segmentCount: segments.length },
      output: { 
        frequencyFrameCount: frequencyData.length,
        chordCount: chordResults.length,
        detectedChords: chordResults.map(c => c.name).slice(0, 5) // First 5 for preview
      },
      metadata: {
        fftSize: this.config.fftSize,
        frequencyRange: this.config.frequencyRange,
        averageSpectralCentroid: avgSpectralCentroid,
        averageHarmonicStrength: avgHarmonicStrength,
        frequencyResolution: this.sampleRate / this.config.fftSize,
        usingWASM: true,
        usingHPCP: true,
        usingTonal: true
      },
      performance: { duration: stageDuration }
    });
    
    console.log(`  ✓ Analyzed ${frequencyData.length} frequency frames, detected ${chordResults.length} chords (${stageDuration.toFixed(2)}ms)`);
    
    // Quality analysis for Stage 2
    this.analyzeFrequencyAnalysisQuality(frequencyData, this.analysisResults[this.analysisResults.length - 1]);
    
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
    
    // Quality analysis for Stage 3
    this.analyzeChromagramQuality(chromaData, this.analysisResults[this.analysisResults.length - 1]);
    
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
    
    // Quality analysis for Stage 4
    this.analyzeTemplateMatchingQuality(chordCandidates, this.analysisResults[this.analysisResults.length - 1]);
    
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
    
    // Quality analysis for Stage 5
    this.analyzeTemporalAnalysisQuality(temporalData, this.analysisResults[this.analysisResults.length - 1]);
    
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
    
    // Quality analysis for Stage 6
    this.analyzePostProcessingQuality(chords, this.analysisResults[this.analysisResults.length - 1]);
    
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

  /**
   * Calculate quality metrics for Stage 1: Audio Preprocessing
   */
  private analyzeAudioPreprocessingQuality(segments: AudioSegment[], result: StageResult): void {
    const energies = segments.map(seg => {
      let energy = 0;
      for (let i = 0; i < seg.pcm.length; i++) {
        energy += seg.pcm[i] * seg.pcm[i];
      }
      return energy / seg.pcm.length;
    });

    const avgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;
    const maxEnergy = Math.max(...energies);
    const minEnergy = Math.min(...energies.filter(e => e > 0));
    const dynamicRange = maxEnergy / minEnergy;
    const energyVariance = energies.reduce((sum, e) => sum + Math.pow(e - avgEnergy, 2), 0) / energies.length;

    // Calculate quality score (0-100)
    let qualityScore = 100;
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check dynamic range
    if (dynamicRange < 2) {
      qualityScore -= 30;
      issues.push('Poor dynamic range (over-compression detected)');
      recommendations.push('Use less compressed audio or adjust input gain');
    } else if (dynamicRange > 1000) {
      qualityScore -= 15;
      issues.push('Excessive dynamic range (possible noise or clipping)');
      recommendations.push('Check for audio clipping or background noise');
    }

    // Check energy variance
    if (energyVariance < 0.001) {
      qualityScore -= 20;
      issues.push('Low energy variation (monotonic audio)');
      recommendations.push('Check if audio contains musical content with chord changes');
    }

    // Check for silence or near-silence
    const silentFrames = energies.filter(e => e < avgEnergy * 0.01).length;
    const silentRatio = silentFrames / energies.length;
    if (silentRatio > 0.2) {
      qualityScore -= 25;
      issues.push(`High silence ratio (${(silentRatio * 100).toFixed(1)}%)`);
      recommendations.push('Consider trimming silent sections or adjusting noise gate');
    }

    result.quality = {
      score: Math.max(0, qualityScore),
      issues,
      recommendations,
      metrics: {
        dynamicRange,
        energyVariance,
        silentRatio,
        averageEnergy: avgEnergy
      }
    };
  }

  /**
   * Calculate quality metrics for Stage 2: Frequency Analysis
   */
  private analyzeFrequencyAnalysisQuality(frequencyData: FrequencyData[], result: StageResult): void {
    let qualityScore = 100;
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Analyze spectral content
    const spectralCentroids: number[] = [];
    const spectralFluxes: number[] = [];
    const harmonicStrengths: number[] = [];

    for (let i = 0; i < frequencyData.length; i++) {
      const data = frequencyData[i];
      
      // Calculate spectral centroid
      let weightedSum = 0;
      let magnitudeSum = 0;
      for (let j = 0; j < data.magnitudes.length; j++) {
        const frequency = (j / data.magnitudes.length) * (data.sampleRate / 2);
        weightedSum += frequency * data.magnitudes[j];
        magnitudeSum += data.magnitudes[j];
      }
      const spectralCentroid = magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
      spectralCentroids.push(spectralCentroid);

      // Calculate spectral flux (measure of change)
      if (i > 0) {
        let flux = 0;
        const prevMagnitudes = frequencyData[i - 1].magnitudes;
        for (let j = 0; j < data.magnitudes.length; j++) {
          const diff = data.magnitudes[j] - prevMagnitudes[j];
          flux += diff > 0 ? diff : 0;
        }
        spectralFluxes.push(flux);
      }

      // Estimate harmonic strength (fundamental + harmonics)
      let harmonicStrength = 0;
      const fundamentalBins = [82, 110, 147, 196, 262, 330, 392]; // Musical notes
      for (const fundFreq of fundamentalBins) {
        const fundBin = Math.round((fundFreq / (data.sampleRate / 2)) * data.magnitudes.length);
        if (fundBin < data.magnitudes.length) {
          harmonicStrength += data.magnitudes[fundBin];
          // Add 2nd and 3rd harmonics
          const harm2Bin = fundBin * 2;
          const harm3Bin = fundBin * 3;
          if (harm2Bin < data.magnitudes.length) harmonicStrength += data.magnitudes[harm2Bin] * 0.5;
          if (harm3Bin < data.magnitudes.length) harmonicStrength += data.magnitudes[harm3Bin] * 0.3;
        }
      }
      harmonicStrengths.push(harmonicStrength);
    }

    const avgSpectralCentroid = spectralCentroids.reduce((a, b) => a + b, 0) / spectralCentroids.length;
    const avgSpectralFlux = spectralFluxes.length > 0 ? spectralFluxes.reduce((a, b) => a + b, 0) / spectralFluxes.length : 0;
    const avgHarmonicStrength = harmonicStrengths.reduce((a, b) => a + b, 0) / harmonicStrengths.length;

    // Check spectral centroid (should be in musical range)
    if (avgSpectralCentroid < 200) {
      qualityScore -= 25;
      issues.push('Spectral centroid too low (bass-heavy or low-quality audio)');
      recommendations.push('Check audio quality or adjust frequency analysis range');
    } else if (avgSpectralCentroid > 4000) {
      qualityScore -= 20;
      issues.push('Spectral centroid too high (treble-heavy or noisy audio)');
      recommendations.push('Apply low-pass filtering or check for noise');
    }

    // Check harmonic content
    if (avgHarmonicStrength < 0.1) {
      qualityScore -= 30;
      issues.push('Low harmonic content detected');
      recommendations.push('Increase FFT size or adjust frequency range for better harmonic resolution');
    }

    // Check spectral flux (indicates musical activity)
    if (avgSpectralFlux < 0.01) {
      qualityScore -= 20;
      issues.push('Low spectral flux (static or monotonic audio)');
      recommendations.push('Check if audio contains chord changes or musical variation');
    }

    result.quality = {
      score: Math.max(0, qualityScore),
      issues,
      recommendations,
      metrics: {
        avgSpectralCentroid,
        avgSpectralFlux,
        avgHarmonicStrength,
        spectralContentVariation: spectralCentroids.length > 1 ? 
          Math.sqrt(spectralCentroids.reduce((sum, sc) => sum + Math.pow(sc - avgSpectralCentroid, 2), 0) / spectralCentroids.length) : 0
      }
    };
  }

  /**
   * Calculate quality metrics for Stage 3: Chromagram Generation
   */
  private analyzeChromagramQuality(chromaData: ChromaData[], result: StageResult): void {
    let qualityScore = 100;
    const issues: string[] = [];
    const recommendations: string[] = [];

    if (chromaData.length === 0) {
      result.quality = {
        score: 0,
        issues: ['No chroma data generated'],
        recommendations: ['Check audio preprocessing and frequency analysis stages'],
        metrics: {}
      };
      return;
    }

    // Analyze chroma characteristics
    const sparsities: number[] = [];
    const energies: number[] = [];
    const dominantPitchCounts: number[] = [];

    for (const chroma of chromaData) {
      // Calculate sparsity (how many pitch classes are active)
      let activePitches = 0;
      let totalEnergy = 0;
      for (let i = 0; i < chroma.chroma.length; i++) {
        totalEnergy += chroma.chroma[i];
        if (chroma.chroma[i] > 0.1) activePitches++;
      }
      const sparsity = activePitches / chroma.chroma.length;
      sparsities.push(sparsity);
      energies.push(totalEnergy);
      dominantPitchCounts.push(chroma.dominantPitches.length);
    }

    const avgSparsity = sparsities.reduce((a, b) => a + b, 0) / sparsities.length;
    const avgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;
    const avgDominantPitches = dominantPitchCounts.reduce((a, b) => a + b, 0) / dominantPitchCounts.length;

    // Check sparsity
    if (avgSparsity < 0.15) {
      qualityScore -= 30;
      issues.push('Chromagram too sparse (very few pitches detected)');
      recommendations.push('Lower noise gate or adjust chroma generation parameters');
    } else if (avgSparsity > 0.8) {
      qualityScore -= 25;
      issues.push('Chromagram too dense (too many pitches detected)');
      recommendations.push('Raise noise gate or improve harmonic detection');
    }

    // Check energy levels
    if (avgEnergy < 0.1) {
      qualityScore -= 25;
      issues.push('Low chroma energy levels');
      recommendations.push('Check frequency analysis stage or adjust chroma sensitivity');
    }

    // Check dominant pitch detection
    if (avgDominantPitches < 1) {
      qualityScore -= 35;
      issues.push('Very few dominant pitches detected');
      recommendations.push('Adjust dominant pitch detection threshold or improve frequency analysis');
    } else if (avgDominantPitches > 6) {
      qualityScore -= 20;
      issues.push('Too many dominant pitches detected (possible noise)');
      recommendations.push('Increase selectivity in dominant pitch detection');
    }

    // Check for octave consistency
    const octaveConsistency = this.calculateOctaveConsistency(chromaData);
    if (octaveConsistency < 0.5) {
      qualityScore -= 15;
      issues.push('Poor octave consistency in chroma detection');
      recommendations.push('Improve octave folding or frequency mapping');
    }

    result.quality = {
      score: Math.max(0, qualityScore),
      issues,
      recommendations,
      metrics: {
        avgSparsity,
        avgEnergy,
        avgDominantPitches,
        octaveConsistency,
        chromaVariation: sparsities.length > 1 ? 
          Math.sqrt(sparsities.reduce((sum, s) => sum + Math.pow(s - avgSparsity, 2), 0) / sparsities.length) : 0
      }
    };
  }

  /**
   * Calculate quality metrics for Stage 4: Chord Template Matching
   */
  private analyzeTemplateMatchingQuality(candidates: ChordCandidate[][], result: StageResult): void {
    let qualityScore = 100;
    const issues: string[] = [];
    const recommendations: string[] = [];

    if (candidates.length === 0) {
      result.quality = {
        score: 0,
        issues: ['No chord candidates generated'],
        recommendations: ['Check chromagram generation stage'],
        metrics: {}
      };
      return;
    }

    // Analyze template matching effectiveness
    const confidences: number[] = [];
    const scores: number[] = [];
    const candidateCounts: number[] = [];
    let highConfidenceFrames = 0;

    for (const framesCandidates of candidates) {
      candidateCounts.push(framesCandidates.length);
      
      if (framesCandidates.length > 0) {
        const topCandidate = framesCandidates[0];
        confidences.push(topCandidate.confidence);
        scores.push(topCandidate.score);
        
        if (topCandidate.confidence > 0.6) {
          highConfidenceFrames++;
        }
      }
    }

    const avgConfidence = confidences.length > 0 ? confidences.reduce((a, b) => a + b, 0) / confidences.length : 0;
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const avgCandidates = candidateCounts.reduce((a, b) => a + b, 0) / candidateCounts.length;
    const highConfidenceRatio = highConfidenceFrames / candidates.length;

    // Check confidence levels
    if (avgConfidence < 0.3) {
      qualityScore -= 35;
      issues.push('Low template matching confidence');
      recommendations.push('Try different template set or matching method');
    }

    // Check high confidence ratio
    if (highConfidenceRatio < 0.2) {
      qualityScore -= 25;
      issues.push('Very few high-confidence detections');
      recommendations.push('Adjust confidence threshold or improve template matching');
    }

    // Check for too many candidates (indecision)
    if (avgCandidates > 8) {
      qualityScore -= 20;
      issues.push('Too many chord candidates per frame (indecisive matching)');
      recommendations.push('Increase template matching selectivity or adjust parameters');
    } else if (avgCandidates < 1.5) {
      qualityScore -= 15;
      issues.push('Very few chord candidates (overly restrictive matching)');
      recommendations.push('Lower matching threshold or expand template set');
    }

    // Check score distribution
    const scoreVariation = scores.length > 1 ? 
      Math.sqrt(scores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / scores.length) : 0;
    if (scoreVariation < 0.1) {
      qualityScore -= 15;
      issues.push('Low score variation (templates may not be discriminative)');
      recommendations.push('Use more diverse template set or adjust matching algorithm');
    }

    result.quality = {
      score: Math.max(0, qualityScore),
      issues,
      recommendations,
      metrics: {
        avgConfidence,
        avgScore,
        avgCandidates,
        highConfidenceRatio,
        scoreVariation
      }
    };
  }

  /**
   * Calculate quality metrics for Stage 5: Temporal Analysis
   */
  private analyzeTemporalAnalysisQuality(temporalData: TemporalData[], result: StageResult): void {
    let qualityScore = 100;
    const issues: string[] = [];
    const recommendations: string[] = [];

    if (temporalData.length === 0) {
      result.quality = {
        score: 0,
        issues: ['No temporal data generated'],
        recommendations: ['Check template matching stage'],
        metrics: {}
      };
      return;
    }

    // Analyze temporal characteristics
    const stabilities: number[] = [];
    const confidences: number[] = [];

    let previousTopChord: string | null = null;
    let changeCount = 0;

    for (const temporal of temporalData) {
      stabilities.push(temporal.stability);
      confidences.push(temporal.confidence);

      // Track chord changes
      if (temporal.candidates.length > 0) {
        const topChord = temporal.candidates[0].name;
        if (previousTopChord && topChord !== previousTopChord) {
          changeCount++;
        }
        previousTopChord = topChord;
      }
    }

    const avgStability = stabilities.reduce((a, b) => a + b, 0) / stabilities.length;
    const avgConfidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;
    const changeRate = changeCount / temporalData.length;

    // Check stability
    if (avgStability < 0.3) {
      qualityScore -= 30;
      issues.push('Low temporal stability (too many changes)');
      recommendations.push('Increase stability window or adjust temporal smoothing');
    } else if (avgStability > 0.9) {
      qualityScore -= 15;
      issues.push('Excessive stability (may miss chord changes)');
      recommendations.push('Reduce stability window or increase change sensitivity');
    }

    // Check change rate
    if (changeRate > 0.5) {
      qualityScore -= 25;
      issues.push('Excessive chord change rate (unstable detection)');
      recommendations.push('Increase temporal smoothing or stability requirements');
    } else if (changeRate < 0.05) {
      qualityScore -= 20;
      issues.push('Very low chord change rate (may miss actual changes)');
      recommendations.push('Reduce temporal smoothing or lower change threshold');
    }

    // Check confidence consistency
    const confidenceVariation = confidences.length > 1 ? 
      Math.sqrt(confidences.reduce((sum, c) => sum + Math.pow(c - avgConfidence, 2), 0) / confidences.length) : 0;

    if (avgConfidence < 0.4) {
      qualityScore -= 20;
      issues.push('Low temporal confidence');
      recommendations.push('Check template matching stage or adjust confidence calculation');
    }

    result.quality = {
      score: Math.max(0, qualityScore),
      issues,
      recommendations,
      metrics: {
        avgStability,
        avgConfidence,
        changeRate,
        confidenceVariation
      }
    };
  }

  /**
   * Calculate quality metrics for Stage 6: Post-processing
   */
  private analyzePostProcessingQuality(finalChords: ChordResult[], result: StageResult): void {
    let qualityScore = 100;
    const issues: string[] = [];
    const recommendations: string[] = [];

    if (finalChords.length === 0) {
      result.quality = {
        score: 0,
        issues: ['No final chords produced'],
        recommendations: ['Check all previous pipeline stages'],
        metrics: {}
      };
      return;
    }

    // Analyze final chord sequence
    const durations: number[] = [];
    const confidences: number[] = [];
    const chordTypes = new Set<string>();

    for (let i = 0; i < finalChords.length; i++) {
      const chord = finalChords[i];
      chordTypes.add(chord.name);
      
      if (chord.confidence !== undefined) {
        confidences.push(chord.confidence);
      }

      // Calculate duration to next chord
      if (i < finalChords.length - 1) {
        const duration = finalChords[i + 1].time - chord.time;
        durations.push(duration);
      }
    }

    const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    const avgConfidence = confidences.length > 0 ? confidences.reduce((a, b) => a + b, 0) / confidences.length : 0;
    const uniqueChords = chordTypes.size;

    // Check chord durations
    const tooShortChords = durations.filter(d => d < 0.5).length;
    if (tooShortChords > durations.length * 0.3) {
      qualityScore -= 25;
      issues.push('Many very short chord durations (possible false detections)');
      recommendations.push('Increase minimum chord duration or improve temporal filtering');
    }

    const tooLongChords = durations.filter(d => d > 8).length;
    if (tooLongChords > durations.length * 0.2) {
      qualityScore -= 20;
      issues.push('Some very long chord durations (possible missed changes)');
      recommendations.push('Improve change detection sensitivity');
    }

    // Check musical variety
    if (uniqueChords < 3) {
      qualityScore -= 20;
      issues.push('Very limited chord vocabulary detected');
      recommendations.push('Check if audio contains varied chord progressions');
    } else if (uniqueChords > 20) {
      qualityScore -= 15;
      issues.push('Excessive chord variety (possible false detections)');
      recommendations.push('Improve chord validation or reduce false positives');
    }

    // Check confidence levels
    if (avgConfidence < 0.5) {
      qualityScore -= 15;
      issues.push('Low final confidence scores');
      recommendations.push('Review confidence calculation or detection thresholds');
    }

    // Check for musical coherence
    const musicalCoherence = this.analyzeMusicality(finalChords);
    if (musicalCoherence < 0.6) {
      qualityScore -= 20;
      issues.push('Poor musical coherence in chord progression');
      recommendations.push('Enable musical validation or improve post-processing');
    }

    result.quality = {
      score: Math.max(0, qualityScore),
      issues,
      recommendations,
      metrics: {
        avgDuration,
        avgConfidence,
        uniqueChords,
        shortChordRatio: tooShortChords / Math.max(durations.length, 1),
        longChordRatio: tooLongChords / Math.max(durations.length, 1),
        musicalCoherence
      }
    };
  }

  /**
   * Helper method to calculate octave consistency
   */
  private calculateOctaveConsistency(chromaData: ChromaData[]): number {
    if (chromaData.length < 2) return 1.0;

    let consistencySum = 0;
    let comparisons = 0;

    for (let i = 1; i < chromaData.length; i++) {
      const prev = chromaData[i - 1];
      const curr = chromaData[i];

      // Compare dominant pitches across frames
      const prevPitches = new Set(prev.dominantPitches);
      const currPitches = new Set(curr.dominantPitches);
      
      // Calculate overlap in terms of pitch classes (ignoring octaves)
      const prevPitchClasses = new Set(Array.from(prevPitches).map(p => p % 12));
      const currPitchClasses = new Set(Array.from(currPitches).map(p => p % 12));
      
      const intersection = new Set([...prevPitchClasses].filter(x => currPitchClasses.has(x)));
      const union = new Set([...prevPitchClasses, ...currPitchClasses]);
      
      if (union.size > 0) {
        consistencySum += intersection.size / union.size;
        comparisons++;
      }
    }

    return comparisons > 0 ? consistencySum / comparisons : 1.0;
  }

  /**
   * Helper method to analyze musical coherence
   */
  private analyzeMusicality(chords: ChordResult[]): number {
    if (chords.length < 2) return 0.5;

    let coherenceScore = 0;
    let transitions = 0;

    for (let i = 1; i < chords.length; i++) {
      const prev = chords[i - 1].name;
      const curr = chords[i].name;

      // Simple musical transition scoring
      // This is a basic implementation - could be much more sophisticated
      const transitionScore = this.getChordTransitionScore(prev, curr);
      coherenceScore += transitionScore;
      transitions++;
    }

    return transitions > 0 ? coherenceScore / transitions : 0.5;
  }

  /**
   * Basic chord transition scoring
   */
  private getChordTransitionScore(chord1: string, chord2: string): number {
    // Very basic musical transition scoring
    // In a real implementation, this would use music theory rules
    
    if (chord1 === chord2) return 0.8; // Same chord is stable
    
    // Simple pattern recognition for common progressions
    const commonProgressions = [
      ['C', 'F'], ['C', 'G'], ['C', 'Am'],
      ['F', 'G'], ['F', 'C'], ['G', 'C'],
      ['Am', 'F'], ['Am', 'G'], ['Am', 'C'],
      // Add more common progressions
    ];

    for (const [first, second] of commonProgressions) {
      if ((chord1 === first && chord2 === second) ||
          (chord1 === second && chord2 === first)) {
        return 0.9;
      }
    }

    return 0.6; // Neutral score for unknown transitions
  }
}
