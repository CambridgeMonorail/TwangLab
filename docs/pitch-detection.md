# Browser-Based Chord Analysis with Nx and Web Audio API

This document outlines the research, proposed architecture, and a detailed step-by-step guide for creating a browser-based, non-real-time chord analysis library using a modern TypeScript and Nx monorepo setup.

## 1. Research Summary

The initial research focused on establishing a robust foundation for building a browser-compatible TypeScript library for audio analysis.

### Key Findings

#### Nrwl Nx Workspace Setup

- **Generator:** The `@nx/js:library` generator is the ideal tool for creating a new TypeScript library.
- **Bundler:** For browser compatibility, `rollup` or `vite` are the best choices, as they produce optimized bundles (e.g., ES Modules). `tsc` alone is insufficient as it does not handle dependency bundling.
- **Configuration:**
  - `--publishable`: Essential for creating a distributable npm package with proper `package.json` configuration.
  - `--importPath`: Defines the module's import path (e.g., `@my-org/audio-chord-analyzer`).
  - `--testEnvironment=jsdom`: Necessary for testing any code that might interact with browser-like environments.

#### Web Audio API for Audio Processing

- **Core Component:** The `AudioContext` is the entry point for all Web Audio API functionality.
- **Audio Loading:** Audio files must be fetched (e.g., via `fetch`) as an `ArrayBuffer` and then decoded into an `AudioBuffer` using `AudioContext.decodeAudioData()`.
- **Analysis Type:** For non-real-time analysis, the entire `AudioBuffer` can be processed at once, simplifying the logic compared to real-time analysis which often requires `MediaElementSource` or `getUserMedia`.
- **Frequency Data:** The `AnalyserNode` is critical for extracting frequency data from the audio signal.
- **Performance:** While `AudioWorklet` is powerful for real-time processing, it is not essential for this non-real-time use case. Processing can occur on the main thread or be offloaded to a Web Worker for large files to avoid blocking the UI.

#### Pitch & Chord Detection Algorithms

- **Pitch Detection Libraries:** `pitchfinder` and `PitchDetector.TS` are excellent TypeScript-friendly libraries offering algorithms like **YIN**, **AMDF**, and **ASDF**. YIN is generally recommended for its balance of accuracy and performance.
- **Music Theory Library:** `@tonaljs/tonal` (specifically `@tonaljs/chord-detect`) is a powerful tool for identifying chords from a given set of musical notes (pitch classes).
- **The Bridge Challenge:** The primary technical challenge is converting the raw frequency data (in Hz) from the pitch detection phase into the symbolic pitch classes (e.g., "C#", "F") that `tonaljs` requires.

---

## 2. Proposed Architecture

Based on the research, the proposed approach for the chord detection process is as follows:

1. **Load and Decode Audio:** Use the Web Audio API to load an audio file and decode it into an `AudioBuffer`.
2. **Segment Audio:** Divide the `AudioBuffer` into small, overlapping time-based windows (e.g., 50-200ms).
3. **Pitch Detection per Segment:** For each segment, apply a pitch detection algorithm (e.g., YIN) to identify the dominant fundamental frequency.
4. **Frequency-to-Note Conversion:** Convert the detected frequencies (Hz) into musical pitch classes using utilities from `tonaljs` (e.g., `Note.fromFreq()`).
5. **Chord Recognition:** Collect the identified pitch classes for each segment and use `@tonaljs/chord-detect` to determine the most likely chord.
6. **Structure Output:** Aggregate the results into a JSON array of objects, each containing a `time` (in seconds) and `chord` (e.g., `[{ time: 0.5, chord: "Am" }, ...]`).

### Performance Considerations

- To ensure a responsive user interface when processing large audio files, the entire analysis workflow should be offloaded from the main thread to a **Web Worker**.
- While **WebAssembly** offers performance benefits for heavy signal processing, it adds significant build complexity. It should be considered a future optimization rather than an initial implementation detail.

---

## 3. Detailed Implementation Guide

This section provides a step-by-step guide to building the library.

#### Step 2: Generate the TypeScript Library

Use the `@nx/js:library` generator to create a buildable and publishable library.

```bash
npx nx generate @nx/js:library audio-chord-analyzer \
  --bundler=rollup \
  --publishable \
  --importPath=@my-org/audio-chord-analyzer \
  --unitTestRunner=jest \
  --testEnvironment=jsdom \
  --directory=libs
```

This command scaffolds a new library in `libs/audio-chord-analyzer` with Rollup for bundling and Jest for testing.

### Phase 2: Core Logic and Dependencies

#### Step 3: Install Dependencies

Install the required third-party libraries for pitch and chord detection.

```bash
pnpm install pitchfinder @tonaljs/tonal
```

#### Step 4: Create the `AudioAnalyzer` Class

Create a new file at `libs/audio-chord-analyzer/src/lib/audio-analyzer.ts`. This class will encapsulate the core analysis logic.

```typescript
import { Note } from '@tonaljs/tonal';
import { detect as detectChord } from '@tonaljs/chord-detect';
import * as Pitchfinder from 'pitchfinder';

export interface ChordAnalysisResult {
  time: number; // Time in seconds
  chord: string; // Detected chord name (e.g., "Cmaj", "Dm7")
}

export class AudioAnalyzer {
  private audioContext: AudioContext;
  private detector: Pitchfinder.Detector | null = null; // Or Yin for PitchDetector.TS

  constructor() {
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }

  /**
   * Initializes the pitch detection algorithm.
   * Call this once before analyzing audio.
   */
  public initializePitchDetector(sampleRate: number) {
    // Using YIN for pitch detection. Adjust options as needed.
    this.detector = Pitchfinder.YIN({ sampleRate, threshold: 0.1 });
    // For PitchDetector.TS: this.detector = new Yin({ bufferSize: 1024, threshold: 0.1 });
  }

  /**
   * Loads an audio file from a URL and decodes it.
   * @param url The URL of the audio file.
   * @returns A Promise that resolves with the AudioBuffer.
   */
  public async loadAudioFile(url: string): Promise<AudioBuffer> {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    return this.audioContext.decodeAudioData(arrayBuffer);
  }

  /**
   * Analyzes an AudioBuffer to detect chords over time.
   * @param audioBuffer The AudioBuffer to analyze.
   * @param segmentDuration The duration of each analysis segment in seconds (e.g., 0.5 for 500ms).
   * @param overlapRatio The overlap between segments (0 to 1, e.g., 0.5 for 50% overlap).
   * @returns A Promise that resolves with an array of ChordAnalysisResult.
   */
  public async analyzeChords(
    audioBuffer: AudioBuffer,
    segmentDuration: number = 0.5, // 500ms segments
    overlapRatio: number = 0.5 // 50% overlap
  ): Promise<ChordAnalysisResult[]> {
    if (!this.detector) {
      this.initializePitchDetector(audioBuffer.sampleRate);
    }
    if (!this.detector) { // Double check after initialization
      throw new Error('Pitch detector not initialized.');
    }

    const channelData = audioBuffer.getChannelData(0); // Use the first channel
    const sampleRate = audioBuffer.sampleRate;
    const samplesPerSegment = Math.floor(sampleRate * segmentDuration);
    const overlapSamples = Math.floor(samplesPerSegment * overlapRatio);
    const hopSize = samplesPerSegment - overlapSamples;

    const results: ChordAnalysisResult[] = [];

    for (let i = 0; i < channelData.length; i += hopSize) {
      const segment = channelData.slice(i, i + samplesPerSegment);
      if (segment.length < samplesPerSegment) {
        // Skip last partial segment or handle padding if necessary
        continue;
      }

      const timeInSeconds = i / sampleRate;

      // 1. Pitch Detection
      const frequencies = this.detector(segment); // For pitchfinder.YIN()
      // For PitchDetector.TS: const frequencies = this.detector.detect(segment, sampleRate);
      
      // Note: pitchfinder.YIN() returns a single frequency or null.
      // For more robust polyphonic pitch detection, more advanced techniques are needed,
      // but for a first iteration, this simplifies the process.
      const fundamentalFreq = Array.isArray(frequencies) ? frequencies[0] : frequencies; // Handle potential array from some pitchfinder configs

      if (fundamentalFreq) {
        // 2. Frequency to Pitch Class Conversion
        const note = Note.fromFreq(fundamentalFreq);
        let detectedPitchClasses: string[] = [];

        if (note) {
          // Tonal.js expects pitch classes like 'C', 'C#', 'D'
          // We need to determine potential other notes in the segment,
          // which is the most challenging part for polyphonic audio.
          // For a simple monophonic approach, we only have one detected note.
          // For polyphony, you'd need a more advanced pitch detection that
          // can identify multiple simultaneous pitches (e.g., pYIN, or harmonic analysis).

          // For initial simplified approach: just the detected root note
          detectedPitchClasses.push(Note.pc(note)); // Get pitch class (e.g., "C", "D#")
        }

        // 3. Chord Detection using Pitch Classes (simplified)
        // This is a major simplification. In reality, you'd need to accumulate
        // pitch classes over a segment and then try to detect a chord.
        // A single fundamental frequency won't reliably give you a chord.
        // This part needs significant improvement for actual chord detection.
        // For demonstration, let's assume we are dealing with very clear,
        // single-note-at-a-time scenarios, or that we have a more advanced
        // pitch extraction that gives multiple concurrent pitches.

        // Placeholder for real chord detection logic:
        let detectedChordName = 'N.C.'; // No Chord

        // Example: If we somehow had multiple pitch classes from a more advanced analysis
        // For now, if we only have one fundamental, we can't detect a chord.
        // For polyphonic analysis, you'd have to perform an FFT, find peaks, map to notes,
        // then feed those notes into `detectChord`.
        // e.g., const notesInSegment = getNotesFromFFT(segment, sampleRate);
        // let possibleChords = detectChord(notesInSegment);

        // **Crucial point for future improvement:** The current `pitchfinder` will give one dominant pitch.
        // To get a chord, you need multiple concurrent pitches or a more advanced
        // analysis that identifies the harmonic content.
        // For now, let's just output the detected note if no chord can be robustly determined.
        if (detectedPitchClasses.length > 0) {
            // This is a very simplistic mapping for demonstration.
            // A real chord detection algorithm would combine multiple detected pitches/harmonics.
            const possibleChords = detectChord(detectedPitchClasses);
            if (possibleChords.length > 0) {
                detectedChordName = possibleChords[0]; // Take the first suggestion
            } else {
                detectedChordName = `${detectedPitchClasses[0]} (single note)`; // Indicate it's just a note
            }
        }


        results.push({
          time: parseFloat(timeInSeconds.toFixed(2)), // Round time for cleaner output
          chord: detectedChordName,
        });
      } else {
        results.push({
          time: parseFloat(timeInSeconds.toFixed(2)),
          chord: 'No Pitch',
        });
      }
    }

    return results;
  }
}
```

#### Step 5: Create a Public API (libs/audio-chord-analyzer/src/index.ts)

Export your `AudioAnalyzer` class to make it consumable by other applications in your Nx workspace or as a published package.

```typescript
export * from './lib/audio-analyzer';
```

-----

### Phase 3: Integration and Usage Example

To demonstrate how to use your new library, you might create a simple React or Angular application within the same Nx workspace.

#### Step 6: Create a Demo Application (e.g., `apps/web-app`)

```bash
nx generate @nx/react:app web-app --directory=apps
# Or nx generate @nx/angular:app web-app --directory=apps
```

#### Step 7: Implement Usage in the Demo Application

Inside your `apps/web-app/src/app/app.tsx` (for React) or `apps/web-app/src/app/app.component.ts` (for Angular), you can add code to use your `audio-chord-analyzer` library.

**Example (React `apps/web-app/src/app/app.tsx`):**

```tsx
import React, { useState } from 'react';
import { AudioAnalyzer, ChordAnalysisResult } from '@my-org/audio-chord-analyzer';

const audioAnalyzer = new AudioAnalyzer();

export function App() {
  const [file, setFile] = useState<File | null>(null);
  const [analysisResults, setAnalysisResults] = useState<ChordAnalysisResult[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setFile(event.target.files[0]);
      setAnalysisResults(null);
      setError(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError('Please select an audio file.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnalysisResults(null);

    try {
      // Create a Blob URL for the file to load it with AudioContext
      const fileUrl = URL.createObjectURL(file);
      const audioBuffer = await audioAnalyzer.loadAudioFile(fileUrl);
      
      // Initialize pitch detector once with the correct sample rate
      audioAnalyzer.initializePitchDetector(audioBuffer.sampleRate);

      const results = await audioAnalyzer.analyzeChords(audioBuffer, 0.2, 0.75); // Analyze in 200ms segments with 75% overlap
      setAnalysisResults(results);
      URL.revokeObjectURL(fileUrl); // Clean up the Blob URL
    } catch (err) {
      console.error('Error during audio analysis:', err);
      setError('Failed to analyze audio. Please check the console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h1>Audio Chord Analyzer</h1>
      <input type="file" accept="audio/*" onChange={handleFileChange} />
      <button onClick={handleAnalyze} disabled={!file || isLoading}>
        {isLoading ? 'Analyzing...' : 'Analyze Chords'}
      </button>

      {error && <p style={{ color: 'red' }}>Error: {error}</p>}

      {analysisResults && (
        <div>
          <h2>Analysis Results:</h2>
          <pre>{JSON.stringify(analysisResults, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

export default App;
```

-----

### Phase 4: Build and Test

#### Step 8: Build the Library

To build your `audio-chord-analyzer` library for consumption in the browser:

```bash
nx build audio-chord-analyzer
```

This will output the bundled JavaScript files (e.g., ES modules, CommonJS) to `dist/libs/audio-chord-analyzer`. The Rollup configuration generated by Nx will ensure it's suitable for browser environments.

#### Step 9: Run Tests

To run unit tests for your library:

```bash
nx test audio-chord-analyzer
```

-----

### Phase 5: Future Improvements & Considerations

- **Polyphonic Chord Detection (Major Challenge):** The current `pitchfinder` (YIN) primarily focuses on monophonic pitch detection. Detecting multiple simultaneous pitches (chords) from raw audio is a significantly more complex problem.
  - **Advanced Pitch Extraction:** Research and integrate more advanced algorithms for multi-pitch detection (e.g., pYIN, specialized FFT analysis for harmonics, or even machine learning models trained on polyphonic audio).
  - **Harmonic Series Analysis:** After an FFT, identifying the overtone series of potential fundamental frequencies can help confirm and identify multiple notes in a chord.
  - **Chord Template Matching:** Once multiple pitch classes are extracted from a segment, you'd perform a more robust chord recognition by comparing the observed pitch class set against predefined chord templates (which `tonaljs` has internally).
  - **Machine Learning:** For truly robust chord detection in complex musical pieces, deep learning models (like those mentioned in the `belovm96/chord-detection` repository) are often employed. This would involve porting or integrating such models (e.g., via TensorFlow.js or ONNX Runtime).
- **Web Workers for Large Files:** For very large audio files, performing all analysis on the main thread will block the UI. Implement a Web Worker to offload the `analyzeChords` logic, sending the `AudioBuffer` to the worker and receiving the results back.
- **Error Handling and Edge Cases:** Robust error handling for malformed audio files, silent segments, or segments where no clear pitch can be detected.
- **Performance Optimization (WebAssembly):** If JavaScript performance becomes a bottleneck for advanced DSP (Digital Signal Processing) algorithms (like highly optimized FFTs or advanced pitch detection), consider implementing those critical parts in C++/Rust and compiling them to WebAssembly. This would be integrated via `AudioWorklet` for real-time processing or directly in a Web Worker for non-real-time.
- **User Interface for Parameters:** Allow users to tweak parameters like `segmentDuration`, `overlapRatio`, and `pitchfinder` algorithm-specific settings.
- **Visualization:** Integrate a visualization library (e.g., D3.js, Chart.js) to display the detected chords over the waveform.
- **Additional Audio Features:** Extract other features like tempo, beat, key, or loudness.
- **Chord Voicings/Inversions:** `tonaljs` can also detect inversions if provided with the specific order of notes, which could be a future enhancement.

This guide provides a comprehensive starting point for building your browser-based chord analysis library with Nrwl Nx and modern web technologies. Remember that polyphonic chord detection is a complex research area, and the initial implementation will likely be more accurate for monophonic or very clear polyphonic audio.
