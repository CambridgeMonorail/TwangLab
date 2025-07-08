import { FC, useState, useRef } from 'react';
import { Button } from '@chord-overlay-maker/ui';

type ChordResult = {
  name: string;
  time: number;
};

type ComparisonResult = {
  original: ChordResult[];
  improved: ChordResult[];
  enhanced: ChordResult[];
  timing: {
    original: number;
    improved: number;
    enhanced: number;
  };
};

export const ChordDetectionComparison: FC = () => {
  const [results, setResults] = useState<ComparisonResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const runComparison = async () => {
    if (!selectedFile) return;

    setIsProcessing(true);
    setResults(null);

    try {
      // Decode audio file
      const audioBuffer = await decodeAudioFile(selectedFile);
      const pcm = audioBuffer.getChannelData(0);
      const sampleRate = audioBuffer.sampleRate;

      console.log(`Running chord detection comparison on ${selectedFile.name}`);
      console.log(`Audio: ${audioBuffer.duration.toFixed(2)}s, ${sampleRate}Hz`);

      // Test all three algorithms
      const [originalResult, improvedResult, enhancedResult] = await Promise.all([
        testAlgorithm('original', pcm, sampleRate),
        testAlgorithm('improved', pcm, sampleRate),
        testAlgorithm('enhanced', pcm, sampleRate)
      ]);

      setResults({
        original: originalResult.chords,
        improved: improvedResult.chords,
        enhanced: enhancedResult.chords,
        timing: {
          original: originalResult.timing,
          improved: improvedResult.timing,
          enhanced: enhancedResult.timing
        }
      });

    } catch (error) {
      console.error('Comparison failed:', error);
      alert('Comparison failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsProcessing(false);
    }
  };

  const decodeAudioFile = (file: File): Promise<AudioBuffer> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const audioContext = new AudioContext();
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          audioContext.close();
          resolve(audioBuffer);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsArrayBuffer(file);
    });
  };

  const testAlgorithm = async (
    algorithm: 'original' | 'improved' | 'enhanced',
    pcm: Float32Array,
    sampleRate: number
  ): Promise<{ chords: ChordResult[]; timing: number }> => {
    const startTime = performance.now();

    const workerScript = algorithm === 'original' 
      ? '/src/app/workers/chord-worker.ts'
      : algorithm === 'improved'
      ? '/src/app/workers/chord-worker-improved.ts'
      : '/src/app/workers/chord-worker-v3.ts';

    return new Promise((resolve, reject) => {
      const worker = new Worker(workerScript, { type: 'module' });
      
      worker.onmessage = ({ data }) => {
        const timing = performance.now() - startTime;
        worker.terminate();
        
        if (data.error) {
          reject(new Error(data.error));
        } else {
          resolve({ chords: data, timing });
        }
      };

      worker.onerror = (error) => {
        worker.terminate();
        reject(error);
      };

      worker.postMessage({ pcm, sampleRate });
    });
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="bg-gray-900 text-white p-6 rounded-lg">
        <h1 className="text-2xl font-bold mb-4">Chord Detection Algorithm Comparison</h1>
        <p className="text-gray-300 mb-6">
          Compare the performance of Original, Improved, and Enhanced chord detection algorithms
        </p>

        <div className="space-y-4">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="mr-4"
            >
              Select Audio/Video File
            </Button>
            {selectedFile && (
              <span className="text-sm text-gray-400">
                Selected: {selectedFile.name}
              </span>
            )}
          </div>

          <Button
            onClick={runComparison}
            disabled={!selectedFile || isProcessing}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isProcessing ? 'Processing...' : 'Run Comparison'}
          </Button>
        </div>
      </div>

      {results && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <AlgorithmResults
            title="Original Algorithm"
            chords={results.original}
            timing={results.timing.original}
            color="bg-red-900"
          />
          <AlgorithmResults
            title="Improved Algorithm"
            chords={results.improved}
            timing={results.timing.improved}
            color="bg-yellow-900"
          />
          <AlgorithmResults
            title="Enhanced Algorithm (v3)"
            chords={results.enhanced}
            timing={results.timing.enhanced}
            color="bg-green-900"
          />
        </div>
      )}

      {results && (
        <ComparisonSummary results={results} />
      )}
    </div>
  );
};

type AlgorithmResultsProps = {
  title: string;
  chords: ChordResult[];
  timing: number;
  color: string;
};

const AlgorithmResults: FC<AlgorithmResultsProps> = ({ title, chords, timing, color }) => (
  <div className={`${color} text-white p-4 rounded-lg`}>
    <h3 className="text-lg font-semibold mb-3">{title}</h3>
    <div className="space-y-2 text-sm">
      <div>
        <strong>Chords Detected:</strong> {chords.length}
      </div>
      <div>
        <strong>Processing Time:</strong> {(timing / 1000).toFixed(2)}s
      </div>
    </div>
    
    <div className="mt-4 max-h-64 overflow-y-auto">
      <h4 className="font-medium mb-2">Detected Chords:</h4>
      <div className="space-y-1 text-xs">
        {chords.slice(0, 20).map((chord, index) => (
          <div key={index} className="flex justify-between">
            <span>{chord.name}</span>
            <span>{chord.time.toFixed(2)}s</span>
          </div>
        ))}
        {chords.length > 20 && (
          <div className="text-gray-400">... and {chords.length - 20} more</div>
        )}
      </div>
    </div>
  </div>
);

type ComparisonSummaryProps = {
  results: ComparisonResult;
};

const ComparisonSummary: FC<ComparisonSummaryProps> = ({ results }) => {
  const getUniqueChords = (chords: ChordResult[]) => {
    return new Set(chords.map(c => c.name)).size;
  };

  const getAverageChordDuration = (chords: ChordResult[]) => {
    if (chords.length < 2) return 0;
    const durations = [];
    for (let i = 0; i < chords.length - 1; i++) {
      durations.push(chords[i + 1].time - chords[i].time);
    }
    return durations.reduce((a, b) => a + b, 0) / durations.length;
  };

  return (
    <div className="bg-gray-800 text-white p-6 rounded-lg">
      <h3 className="text-xl font-bold mb-4">Comparison Summary</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <h4 className="font-semibold text-red-400 mb-2">Original</h4>
          <div className="space-y-1 text-sm">
            <div>Total Chords: {results.original.length}</div>
            <div>Unique Chords: {getUniqueChords(results.original)}</div>
            <div>Avg Duration: {getAverageChordDuration(results.original).toFixed(2)}s</div>
            <div>Processing: {(results.timing.original / 1000).toFixed(2)}s</div>
          </div>
        </div>
        
        <div>
          <h4 className="font-semibold text-yellow-400 mb-2">Improved</h4>
          <div className="space-y-1 text-sm">
            <div>Total Chords: {results.improved.length}</div>
            <div>Unique Chords: {getUniqueChords(results.improved)}</div>
            <div>Avg Duration: {getAverageChordDuration(results.improved).toFixed(2)}s</div>
            <div>Processing: {(results.timing.improved / 1000).toFixed(2)}s</div>
          </div>
        </div>
        
        <div>
          <h4 className="font-semibold text-green-400 mb-2">Enhanced (v3)</h4>
          <div className="space-y-1 text-sm">
            <div>Total Chords: {results.enhanced.length}</div>
            <div>Unique Chords: {getUniqueChords(results.enhanced)}</div>
            <div>Avg Duration: {getAverageChordDuration(results.enhanced).toFixed(2)}s</div>
            <div>Processing: {(results.timing.enhanced / 1000).toFixed(2)}s</div>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-gray-700 rounded">
        <h4 className="font-semibold mb-2">Key Improvements in Enhanced v3:</h4>
        <ul className="text-sm space-y-1 list-disc list-inside">
          <li>Intelligent bias toward simple chords (major/minor over 7ths)</li>
          <li>Enhanced stability tracking with confidence weighting</li>
          <li>Better harmonic analysis with frequency weighting</li>
          <li>Musical post-processing to remove false positives</li>
          <li>Maintains timing accuracy while reducing over-detection</li>
        </ul>
      </div>
    </div>
  );
};
