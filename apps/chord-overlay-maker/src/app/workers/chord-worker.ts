import { detectChords } from 'chord_detector';
import type { ChordWorkerMessage, ChordResult } from '../types/chord-detection';

/**
 * Web Worker for chord detection using the chord_detector library
 * 
 * This worker processes audio PCM data and returns detected chords
 * with timestamps. It runs the heavy computational work off the main
 * thread to keep the UI responsive.
 */
// eslint-disable-next-line no-restricted-globals
self.onmessage = ({ data }: { data: ChordWorkerMessage }) => {
  try {
    const { pcm, sampleRate } = data;
    
    // Convert to mono Float32Array if needed
    const mono = new Float32Array(pcm);
    
    // Run chord detection using the library
    const raw = detectChords(mono, sampleRate);
    
    // Calculate time step based on hop size
    const hop = raw.hopSize / sampleRate;
    
    // Convert detection results to timestamped chord objects
    const stamps: ChordResult[] = raw.labels.map((label: string, i: number) => ({
      name: label,
      time: parseFloat((i * hop).toFixed(2))
    }));
    
    // Remove consecutive duplicate chords (squash repeats)
    const deduplicatedChords: ChordResult[] = [];
    stamps.forEach((chord, i) => {
      if (i === 0 || chord.name !== stamps[i - 1].name) {
        deduplicatedChords.push(chord);
      }
    });
    
    // Send results back to main thread
    postMessage(deduplicatedChords);
    
  } catch (error) {
    // Send error back to main thread
    postMessage({ 
      error: error instanceof Error ? error.message : 'Unknown error during chord detection' 
    });
  }
};
