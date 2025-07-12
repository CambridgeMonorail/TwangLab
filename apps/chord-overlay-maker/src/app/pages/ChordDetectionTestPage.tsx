import { FC, useState, useCallback } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsContent, TabsList, TabsTrigger } from '@chord-overlay-maker/ui';
import { PipelineTestPanel } from '../components/PipelineTestPanel';
import { ChordDetectionComparison } from '../components/ChordDetectionComparison';
import { KissfftTest } from '../components/KissfftTest';
import { runPipelineTest, PipelineTestResult, generateTestMarkdown } from '../utils/pipeline-test-runner';

export const ChordDetectionTestPage: FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [testResults, setTestResults] = useState<PipelineTestResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [markdownOutput, setMarkdownOutput] = useState<string>('');
  const [selectedStage, setSelectedStage] = useState<string>('overview');

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setTestResults(null);
      setMarkdownOutput('');
    }
  }, []);

  const runBaselineTest = useCallback(async () => {
    if (!selectedFile) return;

    setIsRunning(true);
    try {
      const result = await runPipelineTest(selectedFile);
      setTestResults(result);
      
      // Generate markdown output for experiment tracking
      const markdown = generateTestMarkdown(result, selectedFile.name);
      setMarkdownOutput(markdown);
    } catch (error) {
      console.error('Pipeline test failed:', error);
    } finally {
      setIsRunning(false);
    }
  }, [selectedFile]);

  const copyMarkdownToClipboard = useCallback(() => {
    if (markdownOutput) {
      navigator.clipboard.writeText(markdownOutput);
    }
  }, [markdownOutput]);

  const renderQualityCard = (stageResult: { 
    quality?: {
      score: number;
      issues: string[];
      recommendations: string[];
      metrics: Record<string, number>;
    }
  }) => {
    if (!stageResult?.quality) return null;
    
    const { score, issues, recommendations, metrics } = stageResult.quality;
    const qualityColor = score >= 80 ? 'border-green-500 bg-green-50' : 
                       score >= 50 ? 'border-yellow-500 bg-yellow-50' : 'border-red-500 bg-red-50';
    const qualityIcon = score >= 80 ? '🟢' : score >= 50 ? '🟡' : '🔴';
    
    return (
      <Card className={`p-4 border-2 ${qualityColor}`}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center justify-between">
            Quality Analysis
            <span className="text-lg">{qualityIcon}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 text-xs space-y-3">
          <div>
            <strong>Overall Score: {score.toFixed(0)}%</strong>
          </div>
          
          {Object.entries(metrics).length > 0 && (
            <div>
              <div className="font-medium mb-1">Key Metrics:</div>
              <ul className="space-y-1">
                {Object.entries(metrics).slice(0, 4).map(([key, value]) => (
                  <li key={key}>
                    {key}: {typeof value === 'number' ? value.toFixed(3) : value}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {issues.length > 0 && (
            <div>
              <div className="font-medium mb-1 text-red-700">Issues:</div>
              <ul className="space-y-1 text-red-600">
                {issues.map((issue, i) => (
                  <li key={i}>• {issue}</li>
                ))}
              </ul>
            </div>
          )}
          
          {recommendations.length > 0 && (
            <div>
              <div className="font-medium mb-1 text-blue-700">Recommendations:</div>
              <ul className="space-y-1 text-blue-600">
                {recommendations.map((rec, i) => (
                  <li key={i}>• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderStageVisualization = () => {
    if (!testResults) return null;

    const { stageResults } = testResults;

    switch (selectedStage) {
      case 'overview':
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Pipeline Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(stageResults).map(([stageName, result]) => {
                const qualityScore = result.quality?.score ?? 0;
                const qualityColor = qualityScore >= 80 ? 'border-green-500 bg-green-50' : 
                                   qualityScore >= 50 ? 'border-yellow-500 bg-yellow-50' : 'border-red-500 bg-red-50';
                const qualityIcon = qualityScore >= 80 ? '🟢' : 
                                  qualityScore >= 50 ? '🟡' : '🔴';
                
                return (
                  <Card key={stageName} className={`p-4 border-2 ${qualityColor}`}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center justify-between text-gray-900">
                        {stageName}
                        <span className="text-lg">{qualityIcon}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="text-xs text-gray-600 space-y-1">
                        <div>Duration: {result.duration}ms</div>
                        <div>Memory: {result.memoryUsage}MB</div>
                        <div className="font-medium">Quality: {qualityScore.toFixed(0)}%</div>
                        
                        {result.quality?.issues && result.quality.issues.length > 0 && (
                          <div className="mt-2 p-2 bg-red-100 rounded text-red-700">
                            <div className="font-medium text-xs mb-1">Issues:</div>
                            <ul className="text-xs space-y-1">
                              {result.quality.issues.slice(0, 2).map((issue, i) => (
                                <li key={i}>• {issue}</li>
                              ))}
                              {result.quality.issues.length > 2 && (
                                <li>• ... and {result.quality.issues.length - 2} more</li>
                              )}
                            </ul>
                          </div>
                        )}
                        
                        <div className={`mt-1 px-2 py-1 rounded text-white text-center ${
                          result.success ? 'bg-green-500' : 'bg-red-500'
                        }`}>
                          {result.success ? 'Success' : 'Failed'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      
      case 'audio-preprocessing': {
        const audioResult = stageResults['audio-preprocessing'];
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Audio Preprocessing</h3>
            {audioResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Input Audio</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Sample Rate: {audioResult.metadata?.sampleRate || 'N/A'} Hz</div>
                    <div>Channels: {audioResult.metadata?.channels || 'N/A'}</div>
                    <div>Duration: {audioResult.metadata?.duration || 'N/A'}s</div>
                    <div>Samples: {audioResult.metadata?.samples || 'N/A'}</div>
                  </CardContent>
                </Card>
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Processing Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Duration: {audioResult.duration}ms</div>
                    <div>Memory: {audioResult.memoryUsage}MB</div>
                    <div>Success: {audioResult.success ? 'Yes' : 'No'}</div>
                  </CardContent>
                </Card>
                {renderQualityCard(audioResult)}
              </div>
            )}
          </div>
        );
      }

      case 'frequency-analysis': {
        const freqResult = stageResults['frequency-analysis'];
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Frequency Analysis</h3>
            {freqResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">FFT Configuration</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Window Size: {freqResult.metadata?.windowSize || 'N/A'}</div>
                    <div>Hop Size: {freqResult.metadata?.hopSize || 'N/A'}</div>
                    <div>Windows Processed: {freqResult.metadata?.windowsProcessed || 'N/A'}</div>
                  </CardContent>
                </Card>
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Processing Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Duration: {freqResult.duration}ms</div>
                    <div>Memory: {freqResult.memoryUsage}MB</div>
                    <div>Success: {freqResult.success ? 'Yes' : 'No'}</div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );
      }

      case 'chromagram': {
        const chromaResult = stageResults['chromagram'];
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Chromagram Generation</h3>
            {chromaResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Chromagram Data</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Frames: {chromaResult.metadata?.frames || 'N/A'}</div>
                    <div>Bins: {chromaResult.metadata?.chromaBins || 'N/A'}</div>
                    <div>Resolution: {chromaResult.metadata?.timeResolution || 'N/A'}s</div>
                  </CardContent>
                </Card>
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Processing Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Duration: {chromaResult.duration}ms</div>
                    <div>Memory: {chromaResult.memoryUsage}MB</div>
                    <div>Success: {chromaResult.success ? 'Yes' : 'No'}</div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );
      }

      case 'template-matching': {
        const templateResult = stageResults['template-matching'];
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Chord Template Matching</h3>
            {templateResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Template Matching</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Templates: {templateResult.metadata?.templatesUsed || 'N/A'}</div>
                    <div>Matches Found: {templateResult.metadata?.matchesFound || 'N/A'}</div>
                    <div>Avg Confidence: {templateResult.metadata?.avgConfidence || 'N/A'}</div>
                  </CardContent>
                </Card>
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Processing Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Duration: {templateResult.duration}ms</div>
                    <div>Memory: {templateResult.memoryUsage}MB</div>
                    <div>Success: {templateResult.success ? 'Yes' : 'No'}</div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );
      }

      case 'temporal-analysis': {
        const temporalResult = stageResults['temporal-analysis'];
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Temporal Analysis</h3>
            {temporalResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Temporal Smoothing</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Smoothing Applied: {temporalResult.metadata?.smoothingApplied ? 'Yes' : 'No'}</div>
                    <div>Filter Length: {temporalResult.metadata?.filterLength || 'N/A'}</div>
                    <div>Segments: {temporalResult.metadata?.segments || 'N/A'}</div>
                  </CardContent>
                </Card>
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Processing Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Duration: {temporalResult.duration}ms</div>
                    <div>Memory: {temporalResult.memoryUsage}MB</div>
                    <div>Success: {temporalResult.success ? 'Yes' : 'No'}</div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );
      }

      case 'post-processing': {
        const postResult = stageResults['post-processing'];
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Post-Processing</h3>
            {postResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Final Processing</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Final Chords: {postResult.metadata?.finalChordCount || 'N/A'}</div>
                    <div>Filtered: {postResult.metadata?.filteredCount || 'N/A'}</div>
                    <div>Confidence Boost: {postResult.metadata?.confidenceBoost || 'N/A'}</div>
                  </CardContent>
                </Card>
                <Card className="p-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Processing Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-xs">
                    <div>Duration: {postResult.duration}ms</div>
                    <div>Memory: {postResult.memoryUsage}MB</div>
                    <div>Success: {postResult.success ? 'Yes' : 'No'}</div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Chord Detection Pipeline Testing</h1>
          <p className="text-gray-600">
            Test and analyze the modular chord detection pipeline with stage-by-stage visualization and markdown output for experiment tracking.
          </p>
        </div>

        <Tabs defaultValue="pipeline" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pipeline">Pipeline Testing</TabsTrigger>
            <TabsTrigger value="comparison">Algorithm Comparison</TabsTrigger>
            <TabsTrigger value="kissfft">KissFFT WASM Test</TabsTrigger>
            <TabsTrigger value="markdown">Markdown Output</TabsTrigger>
          </TabsList>

          <TabsContent value="pipeline" className="space-y-6">
            {/* File Input and Test Controls */}
            <Card>
              <CardHeader>
                <CardTitle>Test Configuration</CardTitle>
                <CardDescription>
                  Select an audio or video file to run through the chord detection pipeline
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label htmlFor="audio-file" className="block text-sm font-medium text-gray-700 mb-2">
                    Audio/Video File
                  </label>
                  <input
                    id="audio-file"
                    type="file"
                    accept="audio/*,video/*"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    onClick={runBaselineTest}
                    disabled={!selectedFile || isRunning}
                    className="flex-1"
                  >
                    {isRunning ? 'Running Pipeline...' : 'Run Baseline Test'}
                  </Button>
                </div>

                {selectedFile && (
                  <div className="text-sm text-gray-600">
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pipeline Results */}
            {testResults && (
              <Card>
                <CardHeader>
                  <CardTitle>Pipeline Results</CardTitle>
                  <CardDescription>
                    Stage-by-stage analysis of the chord detection pipeline
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Stage Selection */}
                    <div className="flex flex-wrap gap-2">
                      {['overview', 'audio-preprocessing', 'frequency-analysis', 'chromagram', 'template-matching', 'temporal-analysis', 'post-processing'].map((stage) => (
                        <Button
                          key={stage}
                          variant={selectedStage === stage ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSelectedStage(stage)}
                        >
                          {stage.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                        </Button>
                      ))}
                    </div>

                    {/* Stage Visualization */}
                    <div className="border rounded-lg p-4 bg-white">
                      {renderStageVisualization()}
                    </div>

                    {/* Summary Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card className="p-4">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Total Duration</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="text-2xl font-bold">{testResults.totalDuration}ms</div>
                        </CardContent>
                      </Card>
                      <Card className="p-4">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Peak Memory</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="text-2xl font-bold">{testResults.peakMemoryUsage}MB</div>
                        </CardContent>
                      </Card>
                      <Card className="p-4">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Final Chords</CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="text-2xl font-bold">{testResults.detectedChords.length}</div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="comparison">
            <Card>
              <CardHeader>
                <CardTitle>Algorithm Comparison</CardTitle>
                <CardDescription>
                  Compare the new pipeline with previous chord detection algorithms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChordDetectionComparison />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="kissfft">
            <KissfftTest />
          </TabsContent>

          <TabsContent value="markdown">
            <Card>
              <CardHeader>
                <CardTitle>Markdown Output</CardTitle>
                <CardDescription>
                  Test results formatted for copy-paste into experiment logs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {markdownOutput ? (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        Markdown report ready for experiment log
                      </span>
                      <Button onClick={copyMarkdownToClipboard} size="sm">
                        Copy to Clipboard
                      </Button>
                    </div>
                    <div className="bg-gray-900 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto border">
                      <pre className="whitespace-pre-wrap text-gray-100">{markdownOutput}</pre>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-gray-700 py-8">
                    Run a pipeline test to generate markdown output
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Integrated Pipeline Test Panel */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Advanced Pipeline Testing</CardTitle>
            <CardDescription>
              Advanced testing features with configuration options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PipelineTestPanel />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
