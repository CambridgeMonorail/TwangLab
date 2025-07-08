import { runChordDetectionTest, TEST_PROGRESSIONS } from './chord-detection-test';

type ChordResult = {
  name: string;
  time: number;
};

type TestResult = {
  detectedChords: ChordResult[];
  expectedChords: Array<{
    name: string;
    startTime: number;
    endTime: number;
    description?: string;
  }>;
  accuracy: {
    accuracyPercentage: number;
    correctDetections: number;
    missedDetections: number;
    falsePositives: number;
    totalDetected: number;
  };
  timing: {
    averageTimingError: number;
    maxTimingError: number;
    timingAccuracyPercentage: number;
  };
  summary: {
    overallAccuracy: number;
    timingAccuracy: number;
    correctDetections: number;
    missedDetections: number;
    falsePositives: number;
    totalDetected: number;
  };
};

type AccuracyMetrics = {
  overallAccuracy: number;
  correctDetections: number;
  missedDetections: number;
  falsePositives: number;
  totalExpected: number;
  totalDetected: number;
};

type TimingAccuracyMetrics = {
  averageError: number;
  maxError: number;
  averageAccuracy: number;
  totalTimingMatches: number;
};

type ComparisonResult = {
  accuracyImprovement: number;
  detectionCountChange: number;
  falsePositiveReduction: number;
  timingAccuracyChange: number;
  summary: {
    overallImprovement: string;
    keyChanges: string[];
    recommendation: string;
  };
};

/**
 * Utility to compare original vs improved chord detection algorithms
 */
export class ChordDetectionComparison {
  /**
   * Run comparison test between original and improved algorithms
   */
  async runComparison(audioFile: File): Promise<{
    original: TestResult;
    improved: TestResult;
    comparison: ComparisonResult;
  }> {
    console.log('Starting chord detection algorithm comparison...');

    // Test original algorithm
    console.log('Testing original algorithm...');
    const originalResult = await this.testOriginalAlgorithm(audioFile);

    // Test improved algorithm
    console.log('Testing improved algorithm...');
    const improvedResult = await this.testImprovedAlgorithm(audioFile);

    // Generate comparison
    const comparison = this.generateComparison(originalResult, improvedResult);

    return {
      original: originalResult,
      improved: improvedResult,
      comparison
    };
  }

  /**
   * Test the original algorithm using existing test function
   */
  private async testOriginalAlgorithm(audioFile: File): Promise<TestResult> {
    // Check if we have a test progression for this file
    const testProgression = TEST_PROGRESSIONS[audioFile.name];
    if (!testProgression) {
      throw new Error(`No test progression defined for ${audioFile.name}`);
    }

    const result = await runChordDetectionTest(audioFile, testProgression);
    
    return {
      detectedChords: result.detectedChords,
      expectedChords: result.expectedChords,
      accuracy: {
        accuracyPercentage: result.accuracy.accuracyPercentage,
        correctDetections: result.accuracy.correctDetections,
        missedDetections: result.accuracy.missedDetections,
        falsePositives: result.accuracy.falsePositives,
        totalDetected: result.accuracy.totalDetected
      },
      timing: result.timing,
      summary: {
        overallAccuracy: result.accuracy.accuracyPercentage,
        timingAccuracy: result.timing.timingAccuracyPercentage,
        correctDetections: result.accuracy.correctDetections,
        missedDetections: result.accuracy.missedDetections,
        falsePositives: result.accuracy.falsePositives,
        totalDetected: result.accuracy.totalDetected
      }
    };
  }

  /**
   * Test the improved algorithm
   */
  private async testImprovedAlgorithm(audioFile: File): Promise<TestResult> {
    // Get the same test progression as the original
    const testProgression = TEST_PROGRESSIONS[audioFile.name];
    if (!testProgression) {
      throw new Error(`No test progression defined for ${audioFile.name}`);
    }

    try {
      // Process audio file
      const audioContext = new AudioContext();
      const arrayBuffer = await audioFile.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Convert to PCM
      const pcm = audioBuffer.getChannelData(0);
      
      // Run improved chord detection
      const detectedChords = await this.runImprovedChordDetection(pcm, audioBuffer.sampleRate);
      
      // Calculate accuracy metrics using the same logic as original test
      const accuracy = this.calculateAccuracyFromProgression(testProgression, detectedChords);
      const timing = this.calculateTimingAccuracyFromProgression(testProgression, detectedChords);
      
      return {
        detectedChords,
        expectedChords: testProgression.expectedChords,
        accuracy: {
          accuracyPercentage: accuracy.overallAccuracy,
          correctDetections: accuracy.correctDetections,
          missedDetections: accuracy.missedDetections,
          falsePositives: accuracy.falsePositives,
          totalDetected: detectedChords.length
        },
        timing: {
          averageTimingError: timing.averageError,
          maxTimingError: timing.maxError,
          timingAccuracyPercentage: timing.averageAccuracy
        },
        summary: {
          overallAccuracy: accuracy.overallAccuracy,
          timingAccuracy: timing.averageAccuracy,
          correctDetections: accuracy.correctDetections,
          missedDetections: accuracy.missedDetections,
          falsePositives: accuracy.falsePositives,
          totalDetected: detectedChords.length
        }
      };
    } catch (error) {
      console.error('Error in improved chord detection test:', error);
      throw error;
    }
  }

  /**
   * Run improved chord detection algorithm
   */
  private async runImprovedChordDetection(pcm: Float32Array, sampleRate: number): Promise<ChordResult[]> {
    return new Promise((resolve, reject) => {
      // Create improved worker
      const worker = new Worker(
        new URL('../workers/chord-worker-improved.ts', import.meta.url),
        { type: 'module' }
      );

      worker.onmessage = (event) => {
        const result = event.data;
        if (result.error) {
          reject(new Error(result.error));
        } else {
          resolve(result);
        }
        worker.terminate();
      };

      worker.onerror = (error) => {
        reject(error);
        worker.terminate();
      };

      // Send data to worker
      worker.postMessage({
        pcm,
        sampleRate
      });
    });
  }

  /**
   * Calculate accuracy metrics from test progression
   */
  private calculateAccuracyFromProgression(
    progression: { expectedChords: Array<{ name: string; startTime: number; endTime: number }> },
    detected: ChordResult[]
  ): AccuracyMetrics {
    const toleranceSeconds = 0.5;
    let correctDetections = 0;
    let missedDetections = 0;
    let falsePositives = 0;

    const matchedDetected = new Set<number>();

    // Check each expected chord
    for (const expectedChord of progression.expectedChords) {
      let found = false;

      for (let i = 0; i < detected.length; i++) {
        if (matchedDetected.has(i)) continue;

        const detectedChord = detected[i];
        const timeDiff = Math.abs(detectedChord.time - expectedChord.startTime);

        if (timeDiff <= toleranceSeconds && detectedChord.name === expectedChord.name) {
          correctDetections++;
          matchedDetected.add(i);
          found = true;
          break;
        }
      }

      if (!found) {
        missedDetections++;
      }
    }

    // Count false positives
    falsePositives = detected.length - matchedDetected.size;

    const overallAccuracy = progression.expectedChords.length > 0 ? 
      (correctDetections / progression.expectedChords.length) * 100 : 0;

    return {
      overallAccuracy,
      correctDetections,
      missedDetections,
      falsePositives,
      totalExpected: progression.expectedChords.length,
      totalDetected: detected.length
    };
  }

  /**
   * Calculate timing accuracy metrics from test progression
   */
  private calculateTimingAccuracyFromProgression(
    progression: { expectedChords: Array<{ name: string; startTime: number; endTime: number }> },
    detected: ChordResult[]
  ): TimingAccuracyMetrics {
    const toleranceSeconds = 0.5;
    const timingErrors: number[] = [];

    for (const expectedChord of progression.expectedChords) {
      let bestMatch = null;
      let bestTimeDiff = Infinity;

      for (const detectedChord of detected) {
        const timeDiff = Math.abs(detectedChord.time - expectedChord.startTime);
        if (timeDiff <= toleranceSeconds && detectedChord.name === expectedChord.name) {
          if (timeDiff < bestTimeDiff) {
            bestTimeDiff = timeDiff;
            bestMatch = detectedChord;
          }
        }
      }

      if (bestMatch) {
        timingErrors.push(Math.abs(bestMatch.time - expectedChord.startTime));
      }
    }

    const averageError = timingErrors.length > 0 ? 
      timingErrors.reduce((a, b) => a + b, 0) / timingErrors.length : 0;
    
    const maxError = timingErrors.length > 0 ? Math.max(...timingErrors) : 0;
    const averageAccuracy = timingErrors.length > 0 ? 
      (timingErrors.filter(e => e <= 0.1).length / timingErrors.length) * 100 : 0;

    return {
      averageError,
      maxError,
      averageAccuracy,
      totalTimingMatches: timingErrors.length
    };
  }

  /**
   * Generate comparison report
   */
  private generateComparison(original: TestResult, improved: TestResult): ComparisonResult {
    const originalAccuracy = original.summary.overallAccuracy;
    const improvedAccuracy = improved.summary.overallAccuracy;
    const accuracyImprovement = improvedAccuracy - originalAccuracy;

    const originalDetectionCount = original.summary.totalDetected;
    const improvedDetectionCount = improved.summary.totalDetected;
    const detectionCountChange = improvedDetectionCount - originalDetectionCount;

    const originalFalsePositives = original.summary.falsePositives;
    const improvedFalsePositives = improved.summary.falsePositives;
    const falsePositiveReduction = originalFalsePositives - improvedFalsePositives;

    const originalTimingAccuracy = original.summary.timingAccuracy;
    const improvedTimingAccuracy = improved.summary.timingAccuracy;
    const timingAccuracyChange = improvedTimingAccuracy - originalTimingAccuracy;

    return {
      accuracyImprovement,
      detectionCountChange,
      falsePositiveReduction,
      timingAccuracyChange,
      summary: {
        overallImprovement: accuracyImprovement > 0 ? 'Improved' : 'Degraded',
        keyChanges: [
          accuracyImprovement > 5 ? 'Significant accuracy improvement' : 
          accuracyImprovement > 0 ? 'Minor accuracy improvement' : 'No accuracy improvement',
          falsePositiveReduction > 5 ? 'Significant false positive reduction' : 
          falsePositiveReduction > 0 ? 'Minor false positive reduction' : 'No false positive reduction',
          Math.abs(detectionCountChange) > 5 ? 'Detection count significantly changed' : 'Detection count stable'
        ],
        recommendation: this.getRecommendation(accuracyImprovement, falsePositiveReduction)
      }
    };
  }

  /**
   * Get recommendation based on comparison results
   */
  private getRecommendation(accuracyImprovement: number, falsePositiveReduction: number): string {
    if (accuracyImprovement > 10 && falsePositiveReduction > 10) {
      return 'Strong recommendation to adopt improved algorithm';
    } else if (accuracyImprovement > 5 || falsePositiveReduction > 5) {
      return 'Moderate recommendation to adopt improved algorithm';
    } else if (accuracyImprovement > 0 || falsePositiveReduction > 0) {
      return 'Mild improvement - consider adoption';
    } else {
      return 'No significant improvement - keep original algorithm';
    }
  }
}
