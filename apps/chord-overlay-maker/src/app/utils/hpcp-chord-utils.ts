import { detect as detectChord } from '@tonaljs/chord-detect';

/**
 * Convert magnitude spectrum to 12-bin Harmonic Pitch Class Profile (HPCP)
 * This maps frequency bins to pitch classes (C, C#, D, D#, E, F, F#, G, G#, A, A#, B)
 */
export function toHPCP(mags: Float32Array, sampleRate: number): Float32Array {
  const hpcp = new Float32Array(12);
  const binHz = sampleRate / (mags.length * 2);
  
  for (let i = 0; i < mags.length; i++) {
    const hz = i * binHz;
    
    // Focus on musical frequency range
    if (hz < 80 || hz > 5000) continue;
    
    // Convert frequency to pitch class (0-11, where 0=C, 1=C#, etc.)
    // Using A4 = 440Hz as reference
    const pitchClass = (Math.round(12 * Math.log2(hz / 440) + 69) % 12 + 12) % 12;
    
    // Accumulate magnitude for this pitch class
    hpcp[pitchClass] += mags[i];
  }
  
  return hpcp;
}

/**
 * Detect chord from HPCP using Tonal.js
 * Converts HPCP to note names and uses professional chord detection
 */
export function pickChord(hpcp: Float32Array): string {
  const max = Math.max(...hpcp);
  
  // Only consider pitch classes with significant energy (15% of max)
  const threshold = 0.15 * max;
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  
  const activePitchClasses = [...hpcp.entries()]
    .filter(([_, value]) => value > threshold)
    .map(([index]) => noteNames[index]);
  
  // Use Tonal.js for professional chord detection
  const detectedChords = detectChord(activePitchClasses);
  
  // Return the first (most likely) chord, or N.C. (No Chord) if nothing detected
  return detectedChords[0] || 'N.C.';
}
