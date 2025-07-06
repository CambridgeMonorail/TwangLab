// Web Worker for chord detection
// Temporary implementation with mock data until we find a browser-compatible chord detection library

declare const self: DedicatedWorkerGlobalScope;

type ChordWorkerMessage = {
  pcm: Float32Array;
  sampleRate: number;
};

type ChordResult = {
  name: string;
  time: number;
};

/**
 * Web Worker for chord detection
 * 
 * Currently using a mock implementation since chord_detector package
 * is not browser-compatible (requires Node.js fs/path modules).
 * 
 * TODO: Replace with a browser-compatible chord detection library
 */
self.onmessage = async ({ data }: { data: ChordWorkerMessage }) => {
  try {
    const { pcm, sampleRate } = data;
    
    // Mock chord detection - generates realistic chord progression
    // In a real implementation, this would be replaced with actual audio analysis
    const duration = pcm.length / sampleRate;
    const chordDuration = 2; // 2 seconds per chord
    const numChords = Math.ceil(duration / chordDuration);
    
    // Common chord progressions for realistic mock data
    const commonChords = ['C', 'G', 'Am', 'F', 'C', 'F', 'G', 'C', 'Em', 'Am', 'Dm', 'G'];
    
    const mockChords: ChordResult[] = [];
    for (let i = 0; i < numChords; i++) {
      const time = i * chordDuration;
      const chordIndex = i % commonChords.length;
      const chordName = commonChords[chordIndex];
      
      mockChords.push({
        name: chordName,
        time: parseFloat(time.toFixed(2))
      });
    }
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Send results back to main thread
    self.postMessage(mockChords);
    
  } catch (error) {
    // Send error back to main thread
    self.postMessage({ 
      error: error instanceof Error ? error.message : 'Unknown error during chord detection' 
    });
  }
};
