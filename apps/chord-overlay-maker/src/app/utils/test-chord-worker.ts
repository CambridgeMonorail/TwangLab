/**
 * Basic test utility for chord detection worker
 * This helps verify that the worker can be instantiated and responds correctly
 */

import type { 
  ChordWorkerMessage, 
  ChordWorkerResult
} from '../types/chord-detection';
import { isChordDetectionError, isChordDetectionSuccess } from '../types/chord-detection';

/**
 * Test the chord detection worker with sample audio data
 */
export async function testChordWorker(): Promise<boolean> {
  try {
    // Create a simple test worker
    const worker = new Worker(
      new URL('../workers/chord-worker.ts', import.meta.url),
      { type: 'module' }
    );

    return new Promise((resolve) => {
      // Set up worker message handler
      worker.onmessage = ({ data }: { data: ChordWorkerResult }) => {
        console.log('Worker test response:', data);
        
        if (isChordDetectionError(data)) {
          console.error('Worker test failed with error:', data.error);
          resolve(false);
        } else if (isChordDetectionSuccess(data)) {
          console.log('Worker test succeeded, detected chords:', data.length);
          resolve(true);
        } else {
          console.error('Worker test returned unexpected data format');
          resolve(false);
        }
        
        worker.terminate();
      };

      worker.onerror = (error) => {
        console.error('Worker test error:', error);
        resolve(false);
        worker.terminate();
      };

      // Create a simple test audio signal (sine wave at 440Hz for ~1 second)
      const sampleRate = 44100;
      const duration = 1; // 1 second
      const frequency = 440; // A4 note
      const samples = sampleRate * duration;
      
      const pcm = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        pcm[i] = Math.sin(2 * Math.PI * frequency * i / sampleRate) * 0.5;
      }

      const message: ChordWorkerMessage = { pcm, sampleRate };
      worker.postMessage(message);
    });

  } catch (error) {
    console.error('Failed to create worker for testing:', error);
    return false;
  }
}

/**
 * Run basic worker tests - call this from browser console for quick testing
 */
export async function runChordWorkerTests(): Promise<void> {
  console.log('Starting chord worker tests...');
  
  const testResult = await testChordWorker();
  
  if (testResult) {
    console.log('✅ Chord worker tests passed!');
  } else {
    console.log('❌ Chord worker tests failed!');
  }
}
