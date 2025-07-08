/**
 * Chord Detection Testing Utility
 * 
 * This utility provides comprehensive testing for chord detection accuracy
 * using controlled test files with known chord progressions.
 */

import { ChordWorkerMessage, ChordWorkerResult, ChordResult } from '../types/chord-detection';
import { extractPCMForChordDetection } from './audio-processing';

export type TestChordProgression = {
  name: string;
  bpm: number;
  key: string;
  expectedChords: Array<{
    name: string;
    startTime: number;
    endTime: number;
    description?: string;
  }>;
};

export type ChordDetectionTestResult = {
  testFile: string;
  detectedChords: ChordResult[];
  expectedChords: TestChordProgression['expectedChords'];
  accuracy: {
    totalExpected: number;
    totalDetected: number;
    correctDetections: number;
    missedDetections: number;
    falsePositives: number;
    accuracyPercentage: number;
  };
  timing: {
    averageTimingError: number;
    maxTimingError: number;
    timingAccuracyPercentage: number;
  };
  bpmDetection: {
    expectedBpm: number;
    detectedBpm?: number;
    bpmAccuracy?: number;
  };
  detailedResults: Array<{
    expected: string;
    detected: string;
    timingError: number;
    isCorrect: boolean;
    startTime: number;
  }>;
};

/**
 * Test progressions for known files
 */
export const TEST_PROGRESSIONS: Record<string, TestChordProgression> = {
  'c major 100bpm.mp4': {
    name: 'C Major Scale Progression (100 BPM)',
    bpm: 100,
    key: 'C major',
    expectedChords: [
      // First sequence (approximately 2.4 seconds per chord at 100 BPM)
      { name: 'C', startTime: 0.0, endTime: 2.4, description: 'C major (I)' },
      { name: 'Dm', startTime: 2.4, endTime: 4.8, description: 'D minor (ii)' },
      { name: 'Em', startTime: 4.8, endTime: 7.2, description: 'E minor (iii)' },
      { name: 'F', startTime: 7.2, endTime: 9.6, description: 'F major (IV)' },
      { name: 'G', startTime: 9.6, endTime: 12.0, description: 'G major (V)' },
      { name: 'Am', startTime: 12.0, endTime: 14.4, description: 'A minor (vi)' },
      { name: 'Bdim', startTime: 14.4, endTime: 16.8, description: 'B diminished (vii°)' },
      
      // Second sequence (repeat)
      { name: 'C', startTime: 16.8, endTime: 19.2, description: 'C major (I) - repeat' },
      { name: 'Dm', startTime: 19.2, endTime: 21.6, description: 'D minor (ii) - repeat' },
      { name: 'Em', startTime: 21.6, endTime: 24.0, description: 'E minor (iii) - repeat' },
      { name: 'F', startTime: 24.0, endTime: 26.4, description: 'F major (IV) - repeat' },
      { name: 'G', startTime: 26.4, endTime: 28.8, description: 'G major (V) - repeat' },
      { name: 'Am', startTime: 28.8, endTime: 31.2, description: 'A minor (vi) - repeat' },
      { name: 'Bdim', startTime: 31.2, endTime: 33.6, description: 'B diminished (vii°) - repeat' },
    ]
  }
};

/**
 * Run chord detection test on a file
 */
export async function runChordDetectionTest(
  file: File,
  testProgression: TestChordProgression
): Promise<ChordDetectionTestResult> {
  console.log(`🧪 Starting chord detection test for: ${file.name}`);
  console.log(`📊 Expected progression: ${testProgression.name}`);
  console.log(`🎵 Key: ${testProgression.key}, BPM: ${testProgression.bpm}`);
  
  // Extract audio data
  const audioData = await extractPCMForChordDetection(file);
  
  // Run chord detection
  const worker = new Worker(new URL('../workers/chord-worker.ts', import.meta.url), { type: 'module' });
  
  const workerPromise = new Promise<ChordWorkerResult>((resolve, reject) => {
    worker.onmessage = (event) => {
      const result = event.data as ChordWorkerResult;
      if (Array.isArray(result)) {
        resolve(result);
      } else if ('error' in result) {
        reject(new Error(result.error || 'Chord detection failed'));
      } else {
        reject(new Error('Unexpected worker response format'));
      }
    };
    
    worker.onerror = (error) => {
      reject(error);
    };
  });
  
  const message: ChordWorkerMessage = {
    pcm: audioData.pcm,
    sampleRate: audioData.sampleRate
  };
  
  worker.postMessage(message);
  
  const detectedChords = await workerPromise;
  worker.terminate();
  
  // Analyze results
  const testResult = analyzeChordDetectionAccuracy(
    file.name,
    detectedChords as ChordResult[],
    testProgression
  );
  
  // Log detailed results
  logTestResults(testResult);
  
  return testResult;
}

/**
 * Analyze chord detection accuracy
 */
export function analyzeChordDetectionAccuracy(
  testFile: string,
  detectedChords: ChordResult[],
  testProgression: TestChordProgression
): ChordDetectionTestResult {
  const expectedChords = testProgression.expectedChords;
  const detailedResults: ChordDetectionTestResult['detailedResults'] = [];
  
  let correctDetections = 0;
  let totalTimingError = 0;
  let maxTimingError = 0;
  
  // For each expected chord, find the best matching detected chord
  for (const expected of expectedChords) {
    const chordWindow = {
      start: expected.startTime - 0.5, // 500ms tolerance
      end: expected.endTime + 0.5
    };
    
    // Find detected chords within the time window
    const candidateChords = detectedChords.filter(
      chord => chord.time >= chordWindow.start && chord.time <= chordWindow.end
    );
    
    let bestMatch: ChordResult | null = null;
    let bestTimingError = Infinity;
    
    // Find the closest timing match
    for (const candidate of candidateChords) {
      const timingError = Math.abs(candidate.time - expected.startTime);
      if (timingError < bestTimingError) {
        bestTimingError = timingError;
        bestMatch = candidate;
      }
    }
    
    const isCorrect = bestMatch && isChordMatch(expected.name, bestMatch.name);
    const timingError = bestMatch ? Math.abs(bestMatch.time - expected.startTime) : Infinity;
    
    if (isCorrect) {
      correctDetections++;
      totalTimingError += timingError;
      maxTimingError = Math.max(maxTimingError, timingError);
    }
    
    detailedResults.push({
      expected: expected.name,
      detected: bestMatch?.name || 'MISSED',
      timingError: timingError === Infinity ? -1 : timingError,
      isCorrect: isCorrect || false,
      startTime: expected.startTime
    });
  }
  
  // Calculate false positives (detected chords that don't match any expected chord)
  const falsePositives = detectedChords.filter(detected => {
    return !expectedChords.some(expected => {
      const inTimeWindow = detected.time >= expected.startTime - 0.5 && 
                          detected.time <= expected.endTime + 0.5;
      const isMatch = isChordMatch(expected.name, detected.name);
      return inTimeWindow && isMatch;
    });
  }).length;
  
  const accuracyPercentage = (correctDetections / expectedChords.length) * 100;
  const averageTimingError = correctDetections > 0 ? totalTimingError / correctDetections : 0;
  const timingAccuracyPercentage = correctDetections > 0 ? 
    Math.max(0, 100 - (averageTimingError * 100)) : 0;
  
  return {
    testFile,
    detectedChords,
    expectedChords,
    accuracy: {
      totalExpected: expectedChords.length,
      totalDetected: detectedChords.length,
      correctDetections,
      missedDetections: expectedChords.length - correctDetections,
      falsePositives,
      accuracyPercentage
    },
    timing: {
      averageTimingError,
      maxTimingError: maxTimingError === -Infinity ? 0 : maxTimingError,
      timingAccuracyPercentage
    },
    bpmDetection: {
      expectedBpm: testProgression.bpm,
      // BPM detection would need to be extracted from worker logs
      // This would require modifying the worker to return BPM info
    },
    detailedResults
  };
}

/**
 * Check if two chord names match (handles different naming conventions)
 */
function isChordMatch(expected: string, detected: string): boolean {
  // Normalize chord names for comparison
  const normalize = (chord: string): string => {
    return chord
      .replace(/maj/i, '') // Remove 'maj' from major chords
      .replace(/min/i, 'm') // Standardize minor notation
      .replace(/dim/i, 'dim') // Standardize diminished notation
      .replace(/°/g, 'dim') // Convert symbol to text
      .toLowerCase();
  };
  
  const normalizedExpected = normalize(expected);
  const normalizedDetected = normalize(detected);
  
  return normalizedExpected === normalizedDetected;
}

/**
 * Log detailed test results
 */
function logTestResults(result: ChordDetectionTestResult): void {
  console.log('\n🎯 CHORD DETECTION TEST RESULTS');
  console.log('================================');
  console.log(`📁 Test File: ${result.testFile}`);
  console.log(`📊 Overall Accuracy: ${result.accuracy.accuracyPercentage.toFixed(1)}%`);
  console.log(`⏱️  Timing Accuracy: ${result.timing.timingAccuracyPercentage.toFixed(1)}%`);
  console.log(`📈 Avg Timing Error: ${result.timing.averageTimingError.toFixed(3)}s`);
  console.log(`📉 Max Timing Error: ${result.timing.maxTimingError.toFixed(3)}s`);
  
  console.log('\n📋 DETAILED RESULTS:');
  console.log('Expected → Detected | Timing Error | Status');
  console.log('----------------------------------------');
  
  result.detailedResults.forEach((detail, index) => {
    const status = detail.isCorrect ? '✅ CORRECT' : '❌ WRONG';
    const timingStr = detail.timingError >= 0 ? 
      `${detail.timingError.toFixed(3)}s` : 'N/A';
    
    console.log(
      `${detail.expected.padEnd(8)} → ${detail.detected.padEnd(8)} | ${timingStr.padEnd(10)} | ${status}`
    );
  });
  
  console.log('\n📊 SUMMARY STATISTICS:');
  console.log(`✅ Correct Detections: ${result.accuracy.correctDetections}/${result.accuracy.totalExpected}`);
  console.log(`❌ Missed Detections: ${result.accuracy.missedDetections}`);
  console.log(`⚠️  False Positives: ${result.accuracy.falsePositives}`);
  console.log(`🎵 Total Detected: ${result.accuracy.totalDetected}`);
  
  if (result.accuracy.accuracyPercentage < 70) {
    console.log('\n⚠️  LOW ACCURACY DETECTED - Consider these improvements:');
    console.log('   • Check BPM detection accuracy');
    console.log('   • Verify chord template matching');
    console.log('   • Adjust musical quantization parameters');
    console.log('   • Review chromagram analysis settings');
  }
}

/**
 * Create a test report that can be saved to file
 */
export function generateTestReport(result: ChordDetectionTestResult): string {
  const timestamp = new Date().toISOString();
  
  return `# Chord Detection Test Report
Generated: ${timestamp}

## Test Configuration
- **File**: ${result.testFile}
- **Expected BPM**: ${result.bpmDetection.expectedBpm}
- **Total Expected Chords**: ${result.accuracy.totalExpected}

## Results Summary
- **Overall Accuracy**: ${result.accuracy.accuracyPercentage.toFixed(1)}%
- **Timing Accuracy**: ${result.timing.timingAccuracyPercentage.toFixed(1)}%
- **Correct Detections**: ${result.accuracy.correctDetections}/${result.accuracy.totalExpected}
- **Missed Detections**: ${result.accuracy.missedDetections}
- **False Positives**: ${result.accuracy.falsePositives}
- **Total Detected**: ${result.accuracy.totalDetected}

## Timing Analysis
- **Average Timing Error**: ${result.timing.averageTimingError.toFixed(3)}s
- **Maximum Timing Error**: ${result.timing.maxTimingError.toFixed(3)}s

## Detailed Results
| Expected | Detected | Timing Error | Status |
|----------|----------|--------------|--------|
${result.detailedResults.map(detail => 
  `| ${detail.expected} | ${detail.detected} | ${detail.timingError >= 0 ? detail.timingError.toFixed(3) + 's' : 'N/A'} | ${detail.isCorrect ? '✅' : '❌'} |`
).join('\n')}

## Raw Detection Data
\`\`\`json
${JSON.stringify(result.detectedChords, null, 2)}
\`\`\`

## Recommendations
${result.accuracy.accuracyPercentage < 70 ? `
⚠️ **Low accuracy detected**. Consider:
- Adjusting BPM detection parameters
- Reviewing chord template matching
- Improving musical quantization
- Checking chromagram analysis settings
` : '✅ **Good accuracy achieved**. Minor optimizations may still be beneficial.'}
`;
}
