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
 * Utility to compare original vs improved vs enhanced v3 vs balanced v4 chord detection algorithms
 */
export class ChordDetectionComparison {
  /**
   * Run four-way comparison test between all algorithms
   */
  async runFourWayComparison(audioFile: File, saveToFile = true): Promise<{
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
    comparison: {
      originalVsImproved: ComparisonResult;
      originalVsEnhanced: ComparisonResult;
      originalVsBalanced: ComparisonResult;
      improvedVsEnhanced: ComparisonResult;
      improvedVsBalanced: ComparisonResult;
      enhancedVsBalanced: ComparisonResult;
    };
    outputFilePath?: string;
  }> {
    console.log('Starting four-way chord detection algorithm comparison...');

    // Test all four algorithms
    console.log('Testing original algorithm...');
    const originalResult = await this.testOriginalAlgorithm(audioFile);

    console.log('Testing improved algorithm...');
    const improvedResult = await this.testImprovedAlgorithm(audioFile);

    console.log('Testing enhanced v3 algorithm...');
    const enhancedResult = await this.testEnhancedAlgorithm(audioFile);

    console.log('Testing balanced v4 algorithm...');
    const balancedResult = await this.testBalancedAlgorithm(audioFile);

    // Generate all comparisons
    const comparison = {
      originalVsImproved: this.generateComparison(originalResult, improvedResult),
      originalVsEnhanced: this.generateComparison(originalResult, enhancedResult),
      originalVsBalanced: this.generateComparison(originalResult, balancedResult),
      improvedVsEnhanced: this.generateComparison(improvedResult, enhancedResult),
      improvedVsBalanced: this.generateComparison(improvedResult, balancedResult),
      enhancedVsBalanced: this.generateComparison(enhancedResult, balancedResult)
    };

    const result = {
      original: originalResult,
      improved: improvedResult,
      enhanced: enhancedResult,
      balanced: balancedResult,
      comparison
    };

    // Save to file if requested
    let outputFilePath: string | undefined;
    if (saveToFile) {
      outputFilePath = await this.saveFourWayComparisonToFile(audioFile.name, result);
    }

    return {
      ...result,
      outputFilePath
    };
  }

  /**
   * Run comparison test between original and improved algorithms (legacy)
   */
  async runComparison(audioFile: File, saveToFile = true): Promise<{
    original: TestResult;
    improved: TestResult;
    comparison: ComparisonResult;
    outputFilePath?: string;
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

    const result = {
      original: originalResult,
      improved: improvedResult,
      comparison
    };

    // Save to file if requested
    let outputFilePath: string | undefined;
    if (saveToFile) {
      outputFilePath = await this.saveComparisonToFile(audioFile.name, result);
    }

    return {
      ...result,
      outputFilePath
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
   * Test the enhanced v3 algorithm
   */
  private async testEnhancedAlgorithm(audioFile: File): Promise<TestResult> {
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
      
      // Run enhanced chord detection
      const detectedChords = await this.runEnhancedChordDetection(pcm, audioBuffer.sampleRate);
      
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
      console.error('Error in enhanced chord detection test:', error);
      throw error;
    }
  }

  /**
   * Test the balanced v4 algorithm
   */
  private async testBalancedAlgorithm(audioFile: File): Promise<TestResult> {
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
      
      // Run balanced chord detection
      const detectedChords = await this.runBalancedChordDetection(pcm, audioBuffer.sampleRate);
      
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
      console.error('Error in balanced chord detection test:', error);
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
   * Run enhanced chord detection algorithm
   */
  private async runEnhancedChordDetection(pcm: Float32Array, sampleRate: number): Promise<ChordResult[]> {
    return new Promise((resolve, reject) => {
      // Create enhanced v3 worker
      const worker = new Worker(
        new URL('../workers/chord-worker-v3.ts', import.meta.url),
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
   * Run balanced chord detection algorithm
   */
  private async runBalancedChordDetection(pcm: Float32Array, sampleRate: number): Promise<ChordResult[]> {
    return new Promise((resolve, reject) => {
      // Create balanced v4 worker
      const worker = new Worker(
        new URL('../workers/chord-worker-v4.ts', import.meta.url),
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

  /**
   * Save comparison results to a JSON file for review
   */
  private async saveComparisonToFile(
    audioFileName: string, 
    comparisonData: {
      original: TestResult;
      improved: TestResult;
      comparison: ComparisonResult;
    }
  ): Promise<string> {
    try {
      // Create a comprehensive report
      const report = {
        metadata: {
          audioFile: audioFileName,
          timestamp: new Date().toISOString(),
          testType: 'chord-detection-algorithm-comparison'
        },
        summary: {
          originalAccuracy: comparisonData.original.summary.overallAccuracy,
          improvedAccuracy: comparisonData.improved.summary.overallAccuracy,
          accuracyImprovement: comparisonData.comparison.accuracyImprovement,
          originalFalsePositives: comparisonData.original.summary.falsePositives,
          improvedFalsePositives: comparisonData.improved.summary.falsePositives,
          falsePositiveReduction: comparisonData.comparison.falsePositiveReduction,
          recommendation: comparisonData.comparison.summary.recommendation
        },
        detailedResults: {
          original: {
            algorithm: 'original',
            accuracy: comparisonData.original.accuracy,
            timing: comparisonData.original.timing,
            detectedChords: comparisonData.original.detectedChords,
            expectedChords: comparisonData.original.expectedChords
          },
          improved: {
            algorithm: 'improved',
            accuracy: comparisonData.improved.accuracy,
            timing: comparisonData.improved.timing,
            detectedChords: comparisonData.improved.detectedChords,
            expectedChords: comparisonData.improved.expectedChords
          }
        },
        comparison: comparisonData.comparison,
        analysis: {
          keyFindings: this.generateKeyFindings(comparisonData),
          recommendations: this.generateRecommendations(comparisonData)
        }
      };

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const cleanAudioName = audioFileName.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `chord-detection-comparison_${cleanAudioName}_${timestamp}.json`;
      
      // Create blob and download
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      console.log(`Comparison results saved to: ${filename}`);
      return filename;
    } catch (error) {
      console.error('Error saving comparison results to file:', error);
      throw new Error(`Failed to save comparison results: ${error.message}`);
    }
  }

  /**
   * Save three-way comparison results to file
   */
  private async saveThreeWayComparisonToFile(fileName: string, result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    comparison: {
      originalVsImproved: ComparisonResult;
      originalVsEnhanced: ComparisonResult;
      improvedVsEnhanced: ComparisonResult;
    };
  }): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const outputFileName = `chord-detection-three-way-comparison_${fileName}_${timestamp}.json`;

      // Create comprehensive output data
      const outputData = {
        metadata: {
          audioFile: fileName,
          timestamp: new Date().toISOString(),
          testType: 'chord-detection-three-way-comparison'
        },
        summary: {
          originalAccuracy: result.original.summary.overallAccuracy,
          improvedAccuracy: result.improved.summary.overallAccuracy,
          enhancedAccuracy: result.enhanced.summary.overallAccuracy,
          bestPerforming: this.getBestPerformingAlgorithm(result),
          recommendation: this.generateThreeWayRecommendation(result)
        },
        detailedResults: {
          original: {
            algorithm: 'original',
            ...result.original
          },
          improved: {
            algorithm: 'improved',
            ...result.improved
          },
          enhanced: {
            algorithm: 'enhanced-v3',
            ...result.enhanced
          }
        },
        comparisons: {
          originalVsImproved: result.comparison.originalVsImproved,
          originalVsEnhanced: result.comparison.originalVsEnhanced,
          improvedVsEnhanced: result.comparison.improvedVsEnhanced
        },
        analysis: {
          keyFindings: this.generateThreeWayFindings(result),
          recommendations: this.generateThreeWayRecommendations(result)
        }
      };

      // Create blob and download
      const blob = new Blob([JSON.stringify(outputData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = outputFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      console.log(`Three-way comparison results saved to: ${outputFileName}`);
      return outputFileName;
    } catch (error) {
      console.error('Error saving three-way comparison results to file:', error);
      throw new Error(`Failed to save three-way comparison results: ${error.message}`);
    }
  }

  /**
   * Save four-way comparison results to file
   */
  private async saveFourWayComparisonToFile(fileName: string, result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
    comparison: {
      originalVsImproved: ComparisonResult;
      originalVsEnhanced: ComparisonResult;
      originalVsBalanced: ComparisonResult;
      improvedVsEnhanced: ComparisonResult;
      improvedVsBalanced: ComparisonResult;
      enhancedVsBalanced: ComparisonResult;
    };
  }): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const outputFileName = `chord-detection-four-way-comparison_${fileName}_${timestamp}.json`;

      // Create comprehensive output data
      const outputData = {
        metadata: {
          audioFile: fileName,
          timestamp: new Date().toISOString(),
          testType: 'chord-detection-four-way-comparison'
        },
        summary: {
          originalAccuracy: result.original.summary.overallAccuracy,
          improvedAccuracy: result.improved.summary.overallAccuracy,
          enhancedAccuracy: result.enhanced.summary.overallAccuracy,
          balancedAccuracy: result.balanced.summary.overallAccuracy,
          bestPerforming: this.getBestPerformingAlgorithmFourWay(result),
          recommendation: this.generateFourWayRecommendation(result)
        },
        detailedResults: {
          original: {
            algorithm: 'original',
            ...result.original
          },
          improved: {
            algorithm: 'improved',
            ...result.improved
          },
          enhanced: {
            algorithm: 'enhanced-v3',
            ...result.enhanced
          },
          balanced: {
            algorithm: 'balanced-v4',
            ...result.balanced
          }
        },
        comparisons: {
          originalVsImproved: result.comparison.originalVsImproved,
          originalVsEnhanced: result.comparison.originalVsEnhanced,
          originalVsBalanced: result.comparison.originalVsBalanced,
          improvedVsEnhanced: result.comparison.improvedVsEnhanced,
          improvedVsBalanced: result.comparison.improvedVsBalanced,
          enhancedVsBalanced: result.comparison.enhancedVsBalanced
        },
        analysis: {
          keyFindings: this.generateFourWayFindings(result),
          recommendations: this.generateFourWayRecommendations(result)
        }
      };

      // Create and download file
      const blob = new Blob([JSON.stringify(outputData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outputFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      console.log(`Four-way comparison results saved to ${outputFileName}`);
      return outputFileName;

    } catch (error) {
      console.error('Error saving four-way comparison to file:', error);
      throw error;
    }
  }

  private getBestPerformingAlgorithm(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
  }): string {
    const accuracies = {
      original: result.original.summary.overallAccuracy,
      improved: result.improved.summary.overallAccuracy,
      enhanced: result.enhanced.summary.overallAccuracy,
      balanced: result.balanced.summary.overallAccuracy
    };

    return Object.entries(accuracies).reduce((best, current) => 
      current[1] > best[1] ? current : best
    )[0];
  }

  private getBestPerformingAlgorithmFourWay(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
  }): string {
    const accuracies = [
      { name: 'original', accuracy: result.original.summary.overallAccuracy },
      { name: 'improved', accuracy: result.improved.summary.overallAccuracy },
      { name: 'enhanced', accuracy: result.enhanced.summary.overallAccuracy },
      { name: 'balanced', accuracy: result.balanced.summary.overallAccuracy }
    ];

    return accuracies.reduce((best, current) => 
      current.accuracy > best.accuracy ? current : best
    ).name;
  }

  private generateThreeWayRecommendation(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
  }): string {
    const bestAlgorithm = this.getBestPerformingAlgorithm(result);
    const bestAccuracy = result[bestAlgorithm as keyof typeof result].summary.overallAccuracy;
    
    if (bestAccuracy > 80) {
      return `Strong recommendation to adopt ${bestAlgorithm} algorithm`;
    } else if (bestAccuracy > 60) {
      return `Moderate recommendation to adopt ${bestAlgorithm} algorithm`;
    } else {
      return `All algorithms show poor performance, further development needed`;
    }
  }

  private generateFourWayRecommendation(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
  }): string {
    const best = this.getBestPerformingAlgorithmFourWay(result);
    const bestAccuracy = result[best as keyof typeof result].summary.overallAccuracy;
    
    if (bestAccuracy < 50) {
      return "All algorithms show poor performance, further development needed";
    } else if (bestAccuracy < 70) {
      return `${best} algorithm shows moderate performance, consider further optimization`;
    } else {
      return `${best} algorithm shows good performance, recommended for production`;
    }
  }

  private generateThreeWayFindings(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
  }): string[] {
    const findings: string[] = [];
    
    // Accuracy comparison
    const accuracies = [
      { name: 'original', value: result.original.summary.overallAccuracy },
      { name: 'improved', value: result.improved.summary.overallAccuracy },
      { name: 'enhanced', value: result.enhanced.summary.overallAccuracy }
    ].sort((a, b) => b.value - a.value);

    findings.push(`Best accuracy: ${accuracies[0].name} (${accuracies[0].value.toFixed(1)}%)`);
    findings.push(`Worst accuracy: ${accuracies[2].name} (${accuracies[2].value.toFixed(1)}%)`);

    // Detection counts
    findings.push(`Detection counts - Original: ${result.original.summary.totalDetected}, Improved: ${result.improved.summary.totalDetected}, Enhanced: ${result.enhanced.summary.totalDetected}`);

    // False positives
    findings.push(`False positives - Original: ${result.original.summary.falsePositives}, Improved: ${result.improved.summary.falsePositives}, Enhanced: ${result.enhanced.summary.falsePositives}`);

    return findings;
  }

  private generateFourWayFindings(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
  }): string[] {
    return [
      `Best accuracy: ${this.getBestPerformingAlgorithmFourWay(result)} (${result[this.getBestPerformingAlgorithmFourWay(result) as keyof typeof result].summary.overallAccuracy.toFixed(1)}%)`,
      `Worst accuracy: ${this.getWorstPerformingAlgorithmFourWay(result)} (${result[this.getWorstPerformingAlgorithmFourWay(result) as keyof typeof result].summary.overallAccuracy.toFixed(1)}%)`,
      `Detection counts - Original: ${result.original.summary.totalDetected}, Improved: ${result.improved.summary.totalDetected}, Enhanced: ${result.enhanced.summary.totalDetected}, Balanced: ${result.balanced.summary.totalDetected}`,
      `False positives - Original: ${result.original.summary.falsePositives}, Improved: ${result.improved.summary.falsePositives}, Enhanced: ${result.enhanced.summary.falsePositives}, Balanced: ${result.balanced.summary.falsePositives}`
    ];
  }

  private generateThreeWayRecommendations(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
  }): string[] {
    const recommendations: string[] = [];
    const bestAlgorithm = this.getBestPerformingAlgorithm(result);
    
    recommendations.push(`Adopt ${bestAlgorithm} algorithm for production use`);
    recommendations.push('Test with additional audio files to validate improvements');
    recommendations.push('Consider A/B testing with real users to validate perceptual improvements');
    
    if (result.enhanced.summary.overallAccuracy > result.original.summary.overallAccuracy) {
      recommendations.push('Enhanced v3 algorithm shows promise for addressing over-detection issues');
    }
    
    return recommendations;
  }

  private generateFourWayRecommendations(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
  }): string[] {
    const best = this.getBestPerformingAlgorithmFourWay(result);
    return [
      `Adopt ${best} algorithm for production use`,
      "Test with additional audio files to validate improvements",
      "Consider A/B testing with real users to validate perceptual improvements"
    ];
  }

  private getWorstPerformingAlgorithmFourWay(result: {
    original: TestResult;
    improved: TestResult;
    enhanced: TestResult;
    balanced: TestResult;
  }): string {
    const accuracies = [
      { name: 'original', accuracy: result.original.summary.overallAccuracy },
      { name: 'improved', accuracy: result.improved.summary.overallAccuracy },
      { name: 'enhanced', accuracy: result.enhanced.summary.overallAccuracy },
      { name: 'balanced', accuracy: result.balanced.summary.overallAccuracy }
    ];

    return accuracies.reduce((worst, current) => 
      current.accuracy < worst.accuracy ? current : worst
    ).name;
  }
}
