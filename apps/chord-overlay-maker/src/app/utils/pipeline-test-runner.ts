/**
 * Test Runner for Chord Detection Pipeline
 * 
 * Provides a simple interface to test and analyze the pipeline
 * without the complexity of workers or UI components.
 */

import { ChordDetectionPipeline, PipelineAnalysis } from './chord-detection-pipeline';

export interface TestCase {
  name: string;
  audioFile: File;
  expectedChords: Array<{
    name: string;
    startTime: number;
    endTime: number;
    description?: string;
  }>;
}

export interface TestResult {
  testCase: TestCase;
  pipelineAnalysis: PipelineAnalysis;
  accuracy: {
    overall: number;
    timing: number;
    chordType: number;
  };
  performance: {
    totalTime: number;
    memoryUsage: number;
  };
}

export class PipelineTestRunner {
  private pipeline: ChordDetectionPipeline;
  
  constructor() {
    this.pipeline = new ChordDetectionPipeline();
  }

  /**
   * Run a single test case
   */
  async runTest(testCase: TestCase): Promise<TestResult> {
    console.log(`🧪 Running test: ${testCase.name}`);
    
    const startTime = performance.now();
    const startMemory = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize || 0;
    
    try {
      // Convert audio file to PCM
      const pcm = await this.convertAudioToPCM(testCase.audioFile);
      
      // Run pipeline analysis
      const pipelineAnalysis = await this.pipeline.analyzePipeline(pcm, testCase.name);
      
      // Calculate accuracy metrics
      const accuracy = this.calculateAccuracy(pipelineAnalysis.finalResult, testCase.expectedChords);
      
      const endTime = performance.now();
      const endMemory = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize || 0;
      
      const result: TestResult = {
        testCase,
        pipelineAnalysis,
        accuracy,
        performance: {
          totalTime: endTime - startTime,
          memoryUsage: endMemory - startMemory
        }
      };
      
      console.log(`✅ Test completed: ${testCase.name}`);
      this.logTestSummary(result);
      
      return result;
      
    } catch (error) {
      console.error(`❌ Test failed: ${testCase.name}`, error);
      throw error;
    }
  }

  /**
   * Run multiple test cases with different configurations
   */
  async runExperiment(
    testCases: TestCase[],
    configurations: Array<{ name: string; config: Record<string, unknown> }>,
    saveResults = true
  ): Promise<Array<{ configName: string; results: TestResult[] }>> {
    console.log(`🔬 Running experiment with ${configurations.length} configurations on ${testCases.length} test cases`);
    
    const experimentResults: Array<{ configName: string; results: TestResult[] }> = [];
    
    for (const { name: configName, config } of configurations) {
      console.log(`\n📊 Testing configuration: ${configName}`);
      
      // Update pipeline configuration
      this.pipeline.updateConfig(config);
      
      const configResults: TestResult[] = [];
      
      for (const testCase of testCases) {
        const result = await this.runTest(testCase);
        configResults.push(result);
        
        // Small delay to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      experimentResults.push({
        configName,
        results: configResults
      });
      
      console.log(`✅ Configuration ${configName} completed`);
    }
    
    // Generate experiment report
    if (saveResults) {
      await this.saveExperimentReport(experimentResults);
    }
    
    return experimentResults;
  }

  /**
   * Quick test with C major file
   */
  async quickTest(): Promise<TestResult | null> {
    console.log('🚀 Running quick test with C major file...');
    
    try {
      // Try to load the C major test file
      const testFile = await this.loadTestFile('c major 100bpm.mp4');
      if (!testFile) {
        console.log('⚠️ C major test file not found. Please upload it manually.');
        return null;
      }
      
      const testCase: TestCase = {
        name: 'C Major Scale Quick Test',
        audioFile: testFile,
        expectedChords: [
          { name: 'C', startTime: 0, endTime: 2.4, description: 'C major (I)' },
          { name: 'Dm', startTime: 2.4, endTime: 4.8, description: 'D minor (ii)' },
          { name: 'Em', startTime: 4.8, endTime: 7.2, description: 'E minor (iii)' },
          { name: 'F', startTime: 7.2, endTime: 9.6, description: 'F major (IV)' },
          { name: 'G', startTime: 9.6, endTime: 12, description: 'G major (V)' },
          { name: 'Am', startTime: 12, endTime: 14.4, description: 'A minor (vi)' },
          { name: 'Bdim', startTime: 14.4, endTime: 16.8, description: 'B diminished (vii°)' },
          { name: 'C', startTime: 16.8, endTime: 19.2, description: 'C major (I) - repeat' },
          { name: 'Dm', startTime: 19.2, endTime: 21.6, description: 'D minor (ii) - repeat' },
          { name: 'Em', startTime: 21.6, endTime: 24, description: 'E minor (iii) - repeat' },
          { name: 'F', startTime: 24, endTime: 26.4, description: 'F major (IV) - repeat' },
          { name: 'G', startTime: 26.4, endTime: 28.8, description: 'G major (V) - repeat' },
          { name: 'Am', startTime: 28.8, endTime: 31.2, description: 'A minor (vi) - repeat' },
          { name: 'Bdim', startTime: 31.2, endTime: 33.6, description: 'B diminished (vii°) - repeat' }
        ]
      };
      
      return await this.runTest(testCase);
      
    } catch (error) {
      console.error('❌ Quick test failed:', error);
      return null;
    }
  }

  /**
   * Analyze stage performance across multiple runs
   */
  async analyzeStagePerformance(testCase: TestCase, runs = 5): Promise<{
    stages: Array<{
      name: string;
      averageTime: number;
      minTime: number;
      maxTime: number;
      variance: number;
      bottleneckRisk: 'low' | 'medium' | 'high';
    }>;
    recommendations: string[];
  }> {
    console.log(`🔍 Analyzing stage performance across ${runs} runs...`);
    
    const allResults: TestResult[] = [];
    
    for (let i = 0; i < runs; i++) {
      console.log(`  Run ${i + 1}/${runs}`);
      const result = await this.runTest(testCase);
      allResults.push(result);
      
      // Reset pipeline to ensure clean state
      this.pipeline = new ChordDetectionPipeline();
    }
    
    // Analyze stage performance
    const stageStats = this.calculateStageStatistics(allResults);
    const recommendations = this.generatePerformanceRecommendations(stageStats);
    
    return {
      stages: stageStats,
      recommendations
    };
  }

  // Private helper methods
  
  private async convertAudioToPCM(audioFile: File): Promise<Float32Array> {
    try {
      const audioContext = new AudioContext();
      const arrayBuffer = await audioFile.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Get the first channel (mono)
      return audioBuffer.getChannelData(0);
      
    } catch (error) {
      console.error('Error converting audio to PCM:', error);
      throw new Error(`Failed to convert audio file: ${error}`);
    }
  }

  private calculateAccuracy(
    detectedChords: Array<{ name: string; time: number }>,
    expectedChords: Array<{ name: string; startTime: number; endTime: number }>
  ): { overall: number; timing: number; chordType: number } {
    
    let correctDetections = 0;
    let timingAccuracySum = 0;
    let chordTypeAccuracySum = 0;
    
    for (const detected of detectedChords) {
      // Find closest expected chord
      let bestMatch = null;
      let bestTimingError = Infinity;
      
      for (const expected of expectedChords) {
        const timingError = Math.min(
          Math.abs(detected.time - expected.startTime),
          Math.abs(detected.time - (expected.startTime + expected.endTime) / 2),
          Math.abs(detected.time - expected.endTime)
        );
        
        if (timingError < bestTimingError) {
          bestTimingError = timingError;
          bestMatch = expected;
        }
      }
      
      if (bestMatch) {
        // Check if chord name matches
        if (detected.name === bestMatch.name) {
          correctDetections++;
          chordTypeAccuracySum += 1;
        } else {
          chordTypeAccuracySum += 0;
        }
        
        // Calculate timing accuracy (within 1 second = 100% accurate)
        const timingAccuracy = Math.max(0, 1 - bestTimingError);
        timingAccuracySum += timingAccuracy;
      }
    }
    
    const overall = detectedChords.length > 0 ? correctDetections / detectedChords.length : 0;
    const timing = detectedChords.length > 0 ? timingAccuracySum / detectedChords.length : 0;
    const chordType = detectedChords.length > 0 ? chordTypeAccuracySum / detectedChords.length : 0;
    
    return {
      overall: overall * 100,
      timing: timing * 100,
      chordType: chordType * 100
    };
  }

  private logTestSummary(result: TestResult): void {
    console.log(`
📊 Test Summary: ${result.testCase.name}
├─ Overall Accuracy: ${result.accuracy.overall.toFixed(1)}%
├─ Timing Accuracy: ${result.accuracy.timing.toFixed(1)}%
├─ Chord Type Accuracy: ${result.accuracy.chordType.toFixed(1)}%
├─ Detected Chords: ${result.pipelineAnalysis.finalResult.length}
├─ Expected Chords: ${result.testCase.expectedChords.length}
├─ Total Time: ${result.performance.totalTime.toFixed(2)}ms
└─ Memory Usage: ${(result.performance.memoryUsage / 1024 / 1024).toFixed(2)}MB
    `);
  }

  private async loadTestFile(fileName: string): Promise<File | null> {
    // In a real implementation, this would load from a known location
    // For now, we'll return null and require manual upload
    console.log(`⚠️ loadTestFile not implemented. Please upload ${fileName} manually.`);
    return null;
  }

  private calculateStageStatistics(results: TestResult[]): Array<{
    name: string;
    averageTime: number;
    minTime: number;
    maxTime: number;
    variance: number;
    bottleneckRisk: 'low' | 'medium' | 'high';
  }> {
    const stageNames = new Set<string>();
    
    // Collect all stage names
    results.forEach(result => {
      result.pipelineAnalysis.stages.forEach(stage => {
        stageNames.add(stage.stageName);
      });
    });
    
    const stageStats: Array<{
      name: string;
      averageTime: number;
      minTime: number;
      maxTime: number;
      variance: number;
      bottleneckRisk: 'low' | 'medium' | 'high';
    }> = [];
    
    stageNames.forEach(stageName => {
      const stageTimes = results.map(result => {
        const stage = result.pipelineAnalysis.stages.find(s => s.stageName === stageName);
        return stage?.performance.duration || 0;
      });
      
      const averageTime = stageTimes.reduce((a, b) => a + b, 0) / stageTimes.length;
      const minTime = Math.min(...stageTimes);
      const maxTime = Math.max(...stageTimes);
      const variance = stageTimes.reduce((sum, time) => sum + Math.pow(time - averageTime, 2), 0) / stageTimes.length;
      
      let bottleneckRisk: 'low' | 'medium' | 'high' = 'low';
      if (averageTime > 100) bottleneckRisk = 'high';
      else if (averageTime > 50) bottleneckRisk = 'medium';
      
      stageStats.push({
        name: stageName,
        averageTime,
        minTime,
        maxTime,
        variance,
        bottleneckRisk
      });
    });
    
    return stageStats.sort((a, b) => b.averageTime - a.averageTime);
  }

  private generatePerformanceRecommendations(stageStats: Array<{
    name: string;
    averageTime: number;
    bottleneckRisk: 'low' | 'medium' | 'high';
  }>): string[] {
    const recommendations: string[] = [];
    
    const highRiskStages = stageStats.filter(s => s.bottleneckRisk === 'high');
    const mediumRiskStages = stageStats.filter(s => s.bottleneckRisk === 'medium');
    
    if (highRiskStages.length > 0) {
      recommendations.push(`Focus optimization on: ${highRiskStages.map(s => s.name).join(', ')}`);
    }
    
    if (mediumRiskStages.length > 0) {
      recommendations.push(`Consider optimizing: ${mediumRiskStages.map(s => s.name).join(', ')}`);
    }
    
    const slowestStage = stageStats[0];
    if (slowestStage) {
      recommendations.push(`${slowestStage.name} is the slowest stage (${slowestStage.averageTime.toFixed(2)}ms avg)`);
    }
    
    return recommendations;
  }

  private async saveExperimentReport(experimentResults: Array<{ configName: string; results: TestResult[] }>): Promise<void> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportName = `chord-detection-experiment-${timestamp}.json`;
    
    const reportData = {
      timestamp: new Date().toISOString(),
      experimentType: 'pipeline-analysis',
      configurations: experimentResults.map(({ configName, results }) => ({
        name: configName,
        testCount: results.length,
        averageAccuracy: results.reduce((sum, r) => sum + r.accuracy.overall, 0) / results.length,
        averageTime: results.reduce((sum, r) => sum + r.performance.totalTime, 0) / results.length,
        results: results.map(r => ({
          testName: r.testCase.name,
          accuracy: r.accuracy,
          performance: r.performance,
          detectedChords: r.pipelineAnalysis.finalResult.length,
          expectedChords: r.testCase.expectedChords.length
        }))
      }))
    };
    
    // Create and download file
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = reportName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    console.log(`📄 Experiment report saved: ${reportName}`);
  }
}

// Simple wrapper interfaces for UI compatibility
export interface PipelineTestResult {
  totalDuration: number;
  peakMemoryUsage: number;
  detectedChords: Array<{ name: string; time: number; confidence?: number }>;
  stageResults: Record<string, {
    duration: number;
    memoryUsage: number;
    success: boolean;
    metadata?: Record<string, unknown>;
    quality?: {
      score: number;
      issues: string[];
      recommendations: string[];
      metrics: Record<string, number>;
    };
  }>;
}

/**
 * Simple function to run pipeline test for UI
 */
export async function runPipelineTest(audioFile: File): Promise<PipelineTestResult> {
  const runner = new PipelineTestRunner();
  
  // Convert File to TestCase
  const testCase: TestCase = {
    name: audioFile.name,
    audioFile,
    expectedChords: [] // UI doesn't provide expected chords
  };
  
  try {
    const result = await runner.runTest(testCase);
    
    // Convert to UI-compatible format
    return {
      totalDuration: result.performance.totalTime,
      peakMemoryUsage: result.performance.memoryUsage,
      detectedChords: result.pipelineAnalysis.finalResult,
      stageResults: result.pipelineAnalysis.stages.reduce((acc, stage) => {
        acc[stage.stageName.toLowerCase().replace(/\s+/g, '-')] = {
          duration: stage.performance.duration,
          memoryUsage: stage.performance.memoryUsage || 0,
          success: true, // Assume success if no errors
          metadata: stage.metadata,
          quality: stage.quality
        };
        return acc;
      }, {} as Record<string, { 
        duration: number; 
        memoryUsage: number; 
        success: boolean; 
        metadata?: Record<string, unknown>;
        quality?: {
          score: number;
          issues: string[];
          recommendations: string[];
          metrics: Record<string, number>;
        };
      }>)
    };
  } catch (error) {
    console.error('Pipeline test failed:', error);
    throw error;
  }
}

/**
 * Generate markdown report for experiment tracking
 */
export function generateTestMarkdown(result: PipelineTestResult, fileName: string): string {
  const timestamp = new Date().toISOString();
  
  return `# Pipeline Test Report

## Test Information
- **File**: ${fileName}
- **Timestamp**: ${timestamp}
- **Total Duration**: ${result.totalDuration.toFixed(2)}ms
- **Peak Memory**: ${result.peakMemoryUsage.toFixed(2)}MB
- **Detected Chords**: ${result.detectedChords.length}

## Stage Performance

${Object.entries(result.stageResults).map(([stageName, stage]) => `
### ${stageName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
- **Duration**: ${stage.duration.toFixed(2)}ms
- **Memory**: ${stage.memoryUsage.toFixed(2)}MB
- **Status**: ${stage.success ? '✅ Success' : '❌ Failed'}
`).join('\n')}

## Detected Chords

${result.detectedChords.map((chord, index) => `
${index + 1}. **${chord.name}** at ${chord.time.toFixed(2)}s${chord.confidence ? ` (confidence: ${(chord.confidence * 100).toFixed(1)}%)` : ''}
`).join('')}

## Summary

The pipeline processed ${fileName} in ${result.totalDuration.toFixed(2)}ms with peak memory usage of ${result.peakMemoryUsage.toFixed(2)}MB, detecting ${result.detectedChords.length} chords.

---
*Generated by Chord Detection Pipeline Test Runner*
`;
}
