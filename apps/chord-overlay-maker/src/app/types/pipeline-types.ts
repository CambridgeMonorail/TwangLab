export type AudioData = {
  samples: Float32Array;
  sampleRate: number;
  duration: number;
};

export type FFTResult = {
  frequencies: Float32Array;
  magnitudes: Float32Array;
  timestamp: number;
  windowSize: number;
};

export type ChromagramFrame = {
  chromaVector: Float32Array; // 12-bin chroma vector (C, C#, D, D#, E, F, F#, G, G#, A, A#, B)
  timestamp: number;
  energy: number;
};

export type ChordConfidence = {
  chord: string;
  confidence: number;
  timestamp: number;
  rootConfidence: number;
  qualityConfidence: number;
};

export type TemporalChordData = {
  chord: string;
  confidence: number;
  timestamp: number;
  duration: number;
  stability: number;
};

export type DetectedChord = {
  chord: string;
  startTime: number;
  endTime: number;
  confidence: number;
  source: 'detection' | 'interpolation' | 'smoothing';
};

export type StageMetrics = {
  stageName: string;
  executionTime: number;
  inputSize: number;
  outputSize: number;
  memoryUsage?: number;
  errorRate?: number;
};

export type PipelineMetrics = {
  totalExecutionTime: number;
  stageMetrics: StageMetrics[];
  overallAccuracy?: number;
  detectionCount: number;
  falsePositiveRate?: number;
  memoryPeak?: number;
};

export type WindowFunction = 'hann' | 'hamming' | 'blackman' | 'rectangular';

export type AudioProcessingConfig = {
  targetSampleRate: number;
  windowSize: number;
  hopSize: number;
  windowFunction: WindowFunction;
  preEmphasis: number;
  normalization: boolean;
};

export type FFTConfig = {
  fftSize: number;
  windowFunction: WindowFunction;
  overlap: number;
  zeroPhaseWindowing: boolean;
};

export type ChromagramConfig = {
  minFrequency: number;
  maxFrequency: number;
  bins: number;
  harmonicWeighting: boolean;
  tuningFrequency: number;
  octaveFolding: boolean;
};

export type ChordTemplateConfig = {
  chordTypes: string[];
  templateNormalization: boolean;
  harmonicWeighting: number[];
  minConfidenceThreshold: number;
  useInversions: boolean;
};

export type TemporalConfig = {
  smoothingWindow: number;
  stabilityThreshold: number;
  changeDetectionSensitivity: number;
  minChordDuration: number;
  transitionPenalty: number;
};

export type PostProcessingConfig = {
  confidenceThreshold: number;
  minDuration: number;
  maxGap: number;
  removeDuplicates: boolean;
  interpolateGaps: boolean;
};

export type PipelineConfig = {
  audio: AudioProcessingConfig;
  fft: FFTConfig;
  chromagram: ChromagramConfig;
  chordTemplate: ChordTemplateConfig;
  temporal: TemporalConfig;
  postProcessing: PostProcessingConfig;
  enableStageAnalysis: boolean;
  enableMetrics: boolean;
};

export type StageInput<T> = T;
export type StageOutput<T> = {
  data: T;
  metrics?: StageMetrics;
  intermediateData?: Record<string, unknown>;
};

export type PipelineStage<TInput, TOutput> = {
  name: string;
  process: (input: StageInput<TInput>, config: PipelineConfig) => Promise<StageOutput<TOutput>>;
  validate?: (input: StageInput<TInput>) => boolean;
  getRequiredConfig?: () => (keyof PipelineConfig)[];
};

export type PipelineResult = {
  detectedChords: DetectedChord[];
  metrics: PipelineMetrics;
  stageResults?: Record<string, unknown>;
  errors?: string[];
};

export type TestConfiguration = {
  name: string;
  config: PipelineConfig;
  description?: string;
  expectedChords?: DetectedChord[];
};

export type TestResult = {
  configuration: TestConfiguration;
  result: PipelineResult;
  accuracy?: number;
  falsePositiveRate?: number;
  falseNegativeRate?: number;
  timingAccuracy?: number;
  executionTime: number;
  memoryUsage?: number;
};

export type BatchTestResult = {
  testResults: TestResult[];
  summary: {
    bestAccuracy: number;
    bestConfiguration: string;
    averageExecutionTime: number;
    totalTests: number;
  };
};

export type StageAnalysisResult = {
  stageName: string;
  inputAnalysis: {
    dataQuality: number;
    signalToNoise?: number;
    dynamicRange?: number;
  };
  outputAnalysis: {
    dataQuality: number;
    signalToNoise?: number;
    featureClarity?: number;
  };
  performance: StageMetrics;
  recommendations: string[];
};
