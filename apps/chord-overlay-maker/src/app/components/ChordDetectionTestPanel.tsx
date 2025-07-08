import { FC, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { runChordDetectionTest, TEST_PROGRESSIONS, ChordDetectionTestResult, generateTestReport } from '../utils/chord-detection-test';
import { runDetailedChordDetectionDebug, DebugChordDetectionResult } from '../utils/chord-detection-debug';
import { ChordDetectionComparison } from '../utils/chord-detection-comparison';

export const ChordDetectionTestPanel: FC = () => {
  const [testResult, setTestResult] = useState<ChordDetectionTestResult | null>(null);
  const [debugResult, setDebugResult] = useState<DebugChordDetectionResult | null>(null);
  const [comparisonResult, setComparisonResult] = useState<{
    original: {
      summary: {
        overallAccuracy: number;
        totalDetected: number;
        correctDetections: number;
        falsePositives: number;
      };
    };
    improved: {
      summary: {
        overallAccuracy: number;
        totalDetected: number;
        correctDetections: number;
        falsePositives: number;
      };
    };
    enhanced?: {
      summary: {
        overallAccuracy: number;
        totalDetected: number;
        correctDetections: number;
        falsePositives: number;
      };
    };
    balanced?: {
      summary: {
        overallAccuracy: number;
        totalDetected: number;
        correctDetections: number;
        falsePositives: number;
      };
    };
    comparison: {
      accuracyImprovement: number;
      falsePositiveReduction: number;
      detectionCountChange: number;
      timingAccuracyChange: number;
      summary: {
        recommendation: string;
      };
    };
    outputFilePath?: string;
  } | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [testStatus, setTestStatus] = useState<string>('');
  const [activeMode, setActiveMode] = useState<'test' | 'debug' | 'comparison' | 'threeway' | 'fourway'>('test');

  const runTest = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsRunning(true);
    setTestResult(null);
    setDebugResult(null);
    setComparisonResult(null);

    try {
      if (activeMode === 'test') {
        // Check if we have a test progression for this file
        const testProgression = TEST_PROGRESSIONS[file.name];
        if (!testProgression) {
          alert(`No test progression defined for ${file.name}. Available test files: ${Object.keys(TEST_PROGRESSIONS).join(', ')}`);
          return;
        }

        setTestStatus('Starting chord detection test...');
        const result = await runChordDetectionTest(file, testProgression);
        setTestResult(result);
        setTestStatus('Test completed successfully!');
      } else if (activeMode === 'debug') {
        // Debug mode
        setTestStatus('Starting detailed debug analysis...');
        const result = await runDetailedChordDetectionDebug(file);
        setDebugResult(result);
        setTestStatus('Debug analysis completed successfully!');
      } else if (activeMode === 'comparison') {
        // Two-way comparison mode
        setTestStatus('Starting algorithm comparison...');
        const comparator = new ChordDetectionComparison();
        const result = await comparator.runComparison(file, true); // Enable file output
        setComparisonResult(result);
        if (result.outputFilePath) {
          setTestStatus(`Algorithm comparison completed successfully! Results saved to: ${result.outputFilePath}`);
        } else {
          setTestStatus('Algorithm comparison completed successfully!');
        }
      } else if (activeMode === 'threeway') {
        // Three-way comparison mode (includes enhanced v3)
        setTestStatus('Starting three-way algorithm comparison...');
        const comparator = new ChordDetectionComparison();
        const result = await comparator.runThreeWayComparison(file, true); // Enable file output
        
        // Convert to compatible format for UI
        const compatibleResult = {
          original: result.original,
          improved: result.improved,
          enhanced: result.enhanced,
          comparison: result.comparison.originalVsEnhanced, // Use original vs enhanced as primary comparison
          outputFilePath: result.outputFilePath
        };
        
        setComparisonResult(compatibleResult);
        if (result.outputFilePath) {
          setTestStatus(`Three-way algorithm comparison completed successfully! Results saved to: ${result.outputFilePath}`);
        } else {
          setTestStatus('Three-way algorithm comparison completed successfully!');
        }
      } else if (activeMode === 'fourway') {
        // Four-way comparison mode (includes balanced v4)
        setTestStatus('Starting four-way algorithm comparison...');
        const comparator = new ChordDetectionComparison();
        const result = await comparator.runFourWayComparison(file, true); // Enable file output
        
        // Convert to compatible format for UI (use best performing vs original)
        const compatibleResult = {
          original: result.original,
          improved: result.improved,
          enhanced: result.enhanced,
          balanced: result.balanced,
          comparison: result.comparison.originalVsBalanced, // Use original vs balanced as primary comparison
          outputFilePath: result.outputFilePath
        };
        
        setComparisonResult(compatibleResult);
        if (result.outputFilePath) {
          setTestStatus(`Four-way algorithm comparison completed successfully! Results saved to: ${result.outputFilePath}`);
        } else {
          setTestStatus('Four-way algorithm comparison completed successfully!');
        }
      }
    } catch (error) {
      console.error('Analysis failed:', error);
      setTestStatus(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsRunning(false);
    }
  };

  const downloadReport = () => {
    if (!testResult) return;

    const report = generateTestReport(testResult);
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chord-detection-test-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-display font-bold text-foreground mb-2">
          Chord Detection Testing
        </h2>
        <p className="text-muted-foreground font-sans">
          Test chord detection accuracy against known progressions
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Analysis Mode
          </label>
          <div className="flex gap-2 mb-4">
            <Button
              variant={activeMode === 'test' ? 'default' : 'outline'}
              onClick={() => setActiveMode('test')}
              disabled={isRunning}
            >
              Accuracy Test
            </Button>
            <Button
              variant={activeMode === 'debug' ? 'default' : 'outline'}
              onClick={() => setActiveMode('debug')}
              disabled={isRunning}
            >
              Debug Analysis
            </Button>
            <Button
              variant={activeMode === 'comparison' ? 'default' : 'outline'}
              onClick={() => setActiveMode('comparison')}
              disabled={isRunning}
            >
              Algorithm Comparison
            </Button>
            <Button
              variant={activeMode === 'threeway' ? 'default' : 'outline'}
              onClick={() => setActiveMode('threeway')}
              disabled={isRunning}
            >
              Three-Way Comparison
            </Button>
            <Button
              variant={activeMode === 'fourway' ? 'default' : 'outline'}
              onClick={() => setActiveMode('fourway')}
              disabled={isRunning}
            >
              Four-Way Comparison
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Select Test File
          </label>
          <input
            type="file"
            accept=".mp4,.wav,.mp3,.m4a"
            onChange={runTest}
            disabled={isRunning}
            className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-neon-magenta file:text-off-black hover:file:bg-neon-magenta/80"
          />
          <p className="text-xs text-muted-foreground mt-1">
            {activeMode === 'test' 
              ? `Available test files: ${Object.keys(TEST_PROGRESSIONS).join(', ')}`
              : activeMode === 'debug' 
                ? 'Any audio file can be analyzed in debug mode'
                : 'Any audio file can be used for algorithm comparison'
            }
          </p>
        </div>

        {isRunning && (
          <div className="flex items-center space-x-2 p-3 bg-neon-magenta/10 border border-neon-magenta/30 rounded-lg">
            <svg className="w-5 h-5 text-neon-magenta animate-spin" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-sm font-display font-medium text-foreground">
              {testStatus}
            </p>
          </div>
        )}

        {testResult && activeMode === 'test' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-card border border-border rounded-lg">
                <h3 className="font-display font-semibold text-foreground mb-2">
                  Accuracy Results
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Overall Accuracy:</span>
                    <span className={`font-bold ${testResult.accuracy.accuracyPercentage >= 70 ? 'text-electric-lime' : 'text-red-500'}`}>
                      {testResult.accuracy.accuracyPercentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Timing Accuracy:</span>
                    <span className={`font-bold ${testResult.timing.timingAccuracyPercentage >= 70 ? 'text-electric-lime' : 'text-red-500'}`}>
                      {testResult.timing.timingAccuracyPercentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Correct Detections:</span>
                    <span className="font-bold">{testResult.accuracy.correctDetections}/{testResult.accuracy.totalExpected}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>False Positives:</span>
                    <span className="font-bold text-yellow-500">{testResult.accuracy.falsePositives}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-card border border-border rounded-lg">
                <h3 className="font-display font-semibold text-foreground mb-2">
                  Timing Analysis
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Avg Timing Error:</span>
                    <span className="font-bold">{testResult.timing.averageTimingError.toFixed(3)}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Max Timing Error:</span>
                    <span className="font-bold">{testResult.timing.maxTimingError.toFixed(3)}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Expected BPM:</span>
                    <span className="font-bold">{testResult.bpmDetection.expectedBpm}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-card border border-border rounded-lg">
              <h3 className="font-display font-semibold text-foreground mb-3">
                Detailed Results
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-2">Expected</th>
                      <th className="text-left p-2">Detected</th>
                      <th className="text-left p-2">Timing Error</th>
                      <th className="text-left p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testResult.detailedResults.map((detail, index) => (
                      <tr key={index} className="border-b border-border/50">
                        <td className="p-2 font-mono">{detail.expected}</td>
                        <td className="p-2 font-mono">{detail.detected}</td>
                        <td className="p-2 font-mono">
                          {detail.timingError >= 0 ? `${detail.timingError.toFixed(3)}s` : 'N/A'}
                        </td>
                        <td className="p-2">
                          {detail.isCorrect ? (
                            <span className="text-electric-lime">
                              <span role="img" aria-label="checkmark">✅</span> Correct
                            </span>
                          ) : (
                            <span className="text-red-500">
                              <span role="img" aria-label="cross mark">❌</span> Wrong
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={downloadReport} variant="outline">
                Download Test Report
              </Button>
              {testResult.accuracy.accuracyPercentage < 70 && (
                <div className="flex-1 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    <span role="img" aria-label="warning">⚠️</span> Low accuracy detected. Consider reviewing BPM detection, chord templates, and quantization parameters.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {debugResult && activeMode === 'debug' && 'debugInfo' in debugResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-card border border-border rounded-lg">
                <h3 className="font-display font-semibold text-foreground mb-2">
                  BPM Detection
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Detected BPM:</span>
                    <span className="font-bold">{debugResult.debugInfo.bpmInfo.bpm}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Confidence:</span>
                    <span className="font-bold">{debugResult.debugInfo.bpmInfo.confidence.toFixed(3)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Beat Interval:</span>
                    <span className="font-bold">{debugResult.debugInfo.bpmInfo.beatInterval.toFixed(3)}s</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-card border border-border rounded-lg">
                <h3 className="font-display font-semibold text-foreground mb-2">
                  Analysis Parameters
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Analysis Interval:</span>
                    <span className="font-bold">{debugResult.debugInfo.analysisParameters.analysisInterval.toFixed(3)}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Min Duration:</span>
                    <span className="font-bold">{debugResult.debugInfo.analysisParameters.minChordDuration.toFixed(3)}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Raw Detections:</span>
                    <span className="font-bold">{debugResult.debugInfo.rawDetectionCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Final Detections:</span>
                    <span className="font-bold">{debugResult.debugInfo.finalDetectionCount}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-card border border-border rounded-lg">
              <h3 className="font-display font-semibold text-foreground mb-3">
                Detected Chords
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-2">Time</th>
                      <th className="text-left p-2">Chord</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debugResult.chords.map((chord, index) => (
                      <tr key={index} className="border-b border-border/50">
                        <td className="p-2 font-mono">{chord.time.toFixed(3)}s</td>
                        <td className="p-2 font-mono">{chord.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 bg-card border border-border rounded-lg">
              <h3 className="font-display font-semibold text-foreground mb-3">
                Debug Log
              </h3>
              <div className="max-h-60 overflow-y-auto bg-muted p-3 rounded text-xs font-mono">
                {debugResult.debugInfo.debugLog.map((entry, index) => (
                  <div key={index} className="mb-1">
                    <span className="text-muted-foreground">[{new Date(entry.timestamp).toLocaleTimeString()}]</span>{' '}
                    <span>{entry.message}</span>
                    {entry.data && <span className="text-blue-400"> {JSON.stringify(entry.data)}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {debugResult && 'error' in debugResult && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
            <h3 className="font-display font-semibold text-red-700 dark:text-red-300 mb-2">
              Debug Analysis Failed
            </h3>
            <p className="text-sm text-red-600 dark:text-red-400">
              {debugResult.error}
            </p>
          </div>
        )}

        {comparisonResult && activeMode === 'comparison' && (
          <div className="space-y-4">
            <div className="p-4 bg-card border border-border rounded-lg">
              <h3 className="font-display font-semibold text-foreground mb-3">
                Algorithm Comparison Summary
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <div className={`text-2xl font-bold ${comparisonResult.comparison.accuracyImprovement > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {comparisonResult.comparison.accuracyImprovement > 0 ? '+' : ''}{comparisonResult.comparison.accuracyImprovement.toFixed(1)}%
                  </div>
                  <div className="text-sm text-muted-foreground">Accuracy Change</div>
                </div>
                <div className="text-center">
                  <div className={`text-2xl font-bold ${comparisonResult.comparison.falsePositiveReduction > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {comparisonResult.comparison.falsePositiveReduction > 0 ? '-' : '+'}{Math.abs(comparisonResult.comparison.falsePositiveReduction)}
                  </div>
                  <div className="text-sm text-muted-foreground">False Positive Change</div>
                </div>
                <div className="text-center">
                  <div className={`text-2xl font-bold ${Math.abs(comparisonResult.comparison.detectionCountChange) < 5 ? 'text-blue-600' : 'text-orange-600'}`}>
                    {comparisonResult.comparison.detectionCountChange > 0 ? '+' : ''}{comparisonResult.comparison.detectionCountChange}
                  </div>
                  <div className="text-sm text-muted-foreground">Detection Count Change</div>
                </div>
                <div className="text-center">
                  <div className={`text-2xl font-bold ${comparisonResult.comparison.timingAccuracyChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {comparisonResult.comparison.timingAccuracyChange > 0 ? '+' : ''}{comparisonResult.comparison.timingAccuracyChange.toFixed(1)}%
                  </div>
                  <div className="text-sm text-muted-foreground">Timing Change</div>
                </div>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="font-semibold">Key Changes:</div>
                <ul className="list-disc pl-5 space-y-1">
                  {comparisonResult.comparison.summary.keyChanges.map((change: string, i: number) => (
                    <li key={i} className="text-sm">{change}</li>
                  ))}
                </ul>
              </div>
              
              <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded">
                <div className="font-semibold text-blue-800 dark:text-blue-300">Recommendation:</div>
                <div className="text-blue-700 dark:text-blue-400">{comparisonResult.comparison.summary.recommendation}</div>
              </div>

              {comparisonResult.outputFilePath && (
                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded">
                  <div className="font-semibold text-green-800 dark:text-green-300">Output File:</div>
                  <div className="text-green-700 dark:text-green-400 text-sm">
                    Detailed comparison results saved to: <span className="font-mono">{comparisonResult.outputFilePath}</span>
                  </div>
                  <div className="text-green-600 dark:text-green-500 text-xs mt-1">
                    The file contains complete test data, analysis, and recommendations for review.
                  </div>
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-card border border-border rounded-lg">
                <h4 className="font-display font-semibold text-foreground mb-3">Original Algorithm</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Accuracy:</span>
                    <span className="font-bold">{comparisonResult.original.summary.overallAccuracy.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Detected:</span>
                    <span className="font-bold">{comparisonResult.original.summary.totalDetected} chords</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Correct:</span>
                    <span className="font-bold text-green-600">{comparisonResult.original.summary.correctDetections}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>False Positives:</span>
                    <span className="font-bold text-red-600">{comparisonResult.original.summary.falsePositives}</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-card border border-border rounded-lg">
                <h4 className="font-display font-semibold text-foreground mb-3">Improved Algorithm</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Accuracy:</span>
                    <span className="font-bold">{comparisonResult.improved.summary.overallAccuracy.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Detected:</span>
                    <span className="font-bold">{comparisonResult.improved.summary.totalDetected} chords</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Correct:</span>
                    <span className="font-bold text-green-600">{comparisonResult.improved.summary.correctDetections}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>False Positives:</span>
                    <span className="font-bold text-red-600">{comparisonResult.improved.summary.falsePositives}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Display enhanced algorithm results if available */}
            {comparisonResult.enhanced && (
              <div className="p-4 bg-card border border-border rounded-lg">
                <h4 className="font-display font-semibold text-foreground mb-3">Enhanced v3 Algorithm</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Accuracy:</span>
                    <span className="font-bold">{comparisonResult.enhanced.summary.overallAccuracy.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Detected:</span>
                    <span className="font-bold">{comparisonResult.enhanced.summary.totalDetected} chords</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Correct:</span>
                    <span className="font-bold text-green-600">{comparisonResult.enhanced.summary.correctDetections}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>False Positives:</span>
                    <span className="font-bold text-red-600">{comparisonResult.enhanced.summary.falsePositives}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Display balanced algorithm results if available */}
            {comparisonResult.balanced && (
              <div className="p-4 bg-card border border-border rounded-lg">
                <h4 className="font-display font-semibold text-foreground mb-3">Balanced v4 Algorithm</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Accuracy:</span>
                    <span className="font-bold">{comparisonResult.balanced.summary.overallAccuracy.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Detected:</span>
                    <span className="font-bold">{comparisonResult.balanced.summary.totalDetected} chords</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Correct:</span>
                    <span className="font-bold text-green-600">{comparisonResult.balanced.summary.correctDetections}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>False Positives:</span>
                    <span className="font-bold text-red-600">{comparisonResult.balanced.summary.falsePositives}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
