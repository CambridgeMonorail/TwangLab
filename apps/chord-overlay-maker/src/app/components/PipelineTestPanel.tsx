import { FC, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { PipelineTestRunner, TestResult } from '../utils/pipeline-test-runner';

export const PipelineTestPanel: FC = () => {
  const [testRunner] = useState(() => new PipelineTestRunner());
  const [isRunning, setIsRunning] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [testStatus, setTestStatus] = useState<string>('');

  const runQuickTest = async () => {
    setIsRunning(true);
    setTestResult(null);
    setTestStatus('Initializing pipeline test...');

    try {
      const result = await testRunner.quickTest();
      if (result) {
        setTestResult(result);
        setTestStatus('Pipeline test completed successfully!');
      } else {
        setTestStatus('❌ Could not load test file. Please upload manually.');
      }
    } catch (error) {
      console.error('Pipeline test failed:', error);
      setTestStatus(`❌ Pipeline test failed: ${error}`);
    } finally {
      setIsRunning(false);
    }
  };

  const runCustomTest = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsRunning(true);
    setTestResult(null);
    setTestStatus('Starting custom pipeline test...');

    try {
      const testCase = {
        name: file.name,
        audioFile: file,
        expectedChords: [
          { name: 'C', startTime: 0, endTime: 2.4, description: 'C major (I)' },
          { name: 'Dm', startTime: 2.4, endTime: 4.8, description: 'D minor (ii)' },
          { name: 'Em', startTime: 4.8, endTime: 7.2, description: 'E minor (iii)' },
          { name: 'F', startTime: 7.2, endTime: 9.6, description: 'F major (IV)' },
          { name: 'G', startTime: 9.6, endTime: 12, description: 'G major (V)' },
          { name: 'Am', startTime: 12, endTime: 14.4, description: 'A minor (vi)' },
          { name: 'Bdim', startTime: 14.4, endTime: 16.8, description: 'B diminished (vii°)' }
        ]
      };

      const result = await testRunner.runTest(testCase);
      setTestResult(result);
      setTestStatus('Custom pipeline test completed successfully!');
    } catch (error) {
      console.error('Custom pipeline test failed:', error);
      setTestStatus(`❌ Custom test failed: ${error}`);
    } finally {
      setIsRunning(false);
    }
  };

  const runStageAnalysis = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsRunning(true);
    setTestStatus('Running stage performance analysis (5 runs)...');

    try {
      const testCase = {
        name: file.name,
        audioFile: file,
        expectedChords: [
          { name: 'C', startTime: 0, endTime: 2.4 },
          { name: 'Dm', startTime: 2.4, endTime: 4.8 },
          { name: 'Em', startTime: 4.8, endTime: 7.2 },
          { name: 'F', startTime: 7.2, endTime: 9.6 },
          { name: 'G', startTime: 9.6, endTime: 12 },
          { name: 'Am', startTime: 12, endTime: 14.4 },
          { name: 'Bdim', startTime: 14.4, endTime: 16.8 }
        ]
      };

      const analysis = await testRunner.analyzeStagePerformance(testCase, 5);
      
      console.log('🔍 Stage Performance Analysis:');
      analysis.stages.forEach(stage => {
        console.log(`  ${stage.name}: ${stage.averageTime.toFixed(2)}ms avg (${stage.bottleneckRisk} risk)`);
      });
      
      console.log('📝 Recommendations:');
      analysis.recommendations.forEach(rec => console.log(`  - ${rec}`));
      
      setTestStatus(`✅ Stage analysis completed. Check console for detailed results.`);
    } catch (error) {
      console.error('Stage analysis failed:', error);
      setTestStatus(`❌ Stage analysis failed: ${error}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4">
        <span role="img" aria-label="microscope">🔬</span> Chord Detection Pipeline Testing
      </h2>
      
      <div className="space-y-4">
        {/* Quick Test */}
        <div className="border rounded p-4">
          <h3 className="text-lg font-semibold mb-2">Quick Test</h3>
          <p className="text-sm text-gray-600 mb-3">
            Test with the C major scale file (must be available in sample files)
          </p>
          <Button 
            onClick={runQuickTest}
            disabled={isRunning}
            className="w-full"
          >
            {isRunning ? 'Running...' : 'Run Quick Test'}
          </Button>
        </div>

        {/* Custom Test */}
        <div className="border rounded p-4">
          <h3 className="text-lg font-semibold mb-2">Custom Test</h3>
          <p className="text-sm text-gray-600 mb-3">
            Upload any audio file to test the pipeline (assumes C major progression)
          </p>
          <input
            type="file"
            accept="audio/*,video/*"
            onChange={runCustomTest}
            disabled={isRunning}
            className="w-full p-2 border rounded"
          />
        </div>

        {/* Stage Analysis */}
        <div className="border rounded p-4">
          <h3 className="text-lg font-semibold mb-2">Stage Performance Analysis</h3>
          <p className="text-sm text-gray-600 mb-3">
            Analyze each pipeline stage performance (runs 5 times for statistical analysis)
          </p>
          <input
            type="file"
            accept="audio/*,video/*"
            onChange={runStageAnalysis}
            disabled={isRunning}
            className="w-full p-2 border rounded"
          />
        </div>

        {/* Status */}
        {testStatus && (
          <div className="p-3 bg-gray-100 rounded">
            <p className="text-sm">{testStatus}</p>
          </div>
        )}

        {/* Results */}
        {testResult && (
          <div className="border rounded p-4 bg-blue-50">
            <h3 className="text-lg font-semibold mb-3">Pipeline Test Results</h3>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <h4 className="font-medium">Accuracy Metrics</h4>
                <ul className="text-sm space-y-1">
                  <li>Overall: {testResult.accuracy.overall.toFixed(1)}%</li>
                  <li>Timing: {testResult.accuracy.timing.toFixed(1)}%</li>
                  <li>Chord Type: {testResult.accuracy.chordType.toFixed(1)}%</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium">Detection Results</h4>
                <ul className="text-sm space-y-1">
                  <li>Detected: {testResult.pipelineAnalysis.finalResult.length}</li>
                  <li>Expected: {testResult.testCase.expectedChords.length}</li>
                  <li>Total Time: {testResult.performance.totalTime.toFixed(2)}ms</li>
                </ul>
              </div>
            </div>

            <div className="mb-4">
              <h4 className="font-medium mb-2">Stage Performance & Quality</h4>
              <div className="space-y-2">
                {testResult.pipelineAnalysis.stages.map((stage, index) => {
                  const qualityScore = stage.quality?.score ?? 0;
                  const qualityColor = qualityScore >= 80 ? 'text-green-600' : 
                                     qualityScore >= 50 ? 'text-yellow-600' : 'text-red-600';
                  const qualityIcon = qualityScore >= 80 ? '🟢' : 
                                    qualityScore >= 50 ? '🟡' : '🔴';
                  
                  return (
                    <div key={index} className="p-3 border rounded bg-gray-50">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">{stage.stageName}</span>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-gray-600">
                            {stage.performance.duration.toFixed(2)}ms
                          </span>
                          <span className={`text-sm font-medium ${qualityColor}`}>
                            {qualityIcon} {qualityScore.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      
                      {stage.quality?.issues && stage.quality.issues.length > 0 && (
                        <div className="mb-2">
                          <h5 className="text-xs font-medium text-red-700 mb-1">Issues:</h5>
                          <ul className="text-xs text-red-600 space-y-1">
                            {stage.quality.issues.map((issue, issueIndex) => (
                              <li key={issueIndex}>• {issue}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {stage.quality?.recommendations && stage.quality.recommendations.length > 0 && (
                        <div>
                          <h5 className="text-xs font-medium text-blue-700 mb-1">Recommendations:</h5>
                          <ul className="text-xs text-blue-600 space-y-1">
                            {stage.quality.recommendations.map((rec, recIndex) => (
                              <li key={recIndex}>• {rec}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Detected Chords</h4>
              <div className="text-sm max-h-32 overflow-y-auto">
                {testResult.pipelineAnalysis.finalResult.length > 0 ? (
                  testResult.pipelineAnalysis.finalResult.map((chord, index) => (
                    <div key={index} className="flex justify-between">
                      <span>{chord.name}</span>
                      <span>{chord.time.toFixed(2)}s</span>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">No chords detected</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 p-4 bg-yellow-50 rounded">
        <h3 className="font-semibold mb-2">
          <span role="img" aria-label="lightbulb">💡</span> Pipeline Testing Guide
        </h3>
        <ul className="text-sm space-y-1">
          <li>• <strong>Quick Test:</strong> Tests with the known C major file for baseline comparison</li>
          <li>• <strong>Custom Test:</strong> Upload any file to see how the pipeline performs</li>
          <li>• <strong>Stage Analysis:</strong> Identifies which pipeline stage is the bottleneck</li>
          <li>• <strong>Console Output:</strong> Check browser console for detailed stage-by-stage analysis</li>
          <li>• <strong>Results:</strong> All tests generate downloadable JSON reports</li>
        </ul>
      </div>
    </div>
  );
};
