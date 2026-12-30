> **Superseded · Reviewed 29 December 2026** · [Archive](archive.md) · [Local analysis](local-analysis.md)

# MP4 Chord Detection Implementation

## Current Implementation

**Technology:** Advanced browser-compatible chord detection algorithm implemented in TypeScript with **BPM-aware musical quantization**. Based on Adam Stark's research with significant enhancements for musical timing and false positive reduction.

**Status:** Custom implementation using `MusicalChordDetector` class that integrates onset detection, BPM analysis, and musically-aligned chord detection.

Provides **automatic chord extraction** when the user loads an MP4 **without** a companion chord JSON file. The system analyzes the audio track in-browser, detects **108+ chord types**, and supplies musically-relevant chord changes aligned to the song's tempo.

```json
[{ "name": "Bm", "time": 0.0 }, { "name": "F#", "time": 1.45 }, { "name": "G", "time": 2.91 }]
```

The feature is non-destructive: user-provided JSON files always supersede auto-generated chords.

---

## Current Algorithm Features

### Core Detection Capabilities

- **Enhanced Chromagram Analysis**: Frequency-to-pitch mapping with logarithmic weighting and harmonic analysis
- **Comprehensive Chord Recognition**: **108 chord types** including major, minor, diminished, augmented, suspended, and 7th chords
- **Adam Stark's Algorithm Techniques**: 5th harmonic reduction, sophisticated chord scoring, bias-based template matching
- **Extended Frequency Range**: Bass to treble coverage (E2-G5) with weighted harmonic analysis

### BPM-Aware Musical Processing (NEW)

- **Onset Detection**: Spectral flux analysis in 200Hz-2kHz range for rhythmic content identification
- **BPM Estimation**: Autocorrelation-based tempo detection (60-200 BPM range) with confidence scoring
- **Musical Time Quantization**: Dynamic analysis intervals based on detected BPM rather than fixed frame rates
- **Beat Boundary Alignment**: Chord changes aligned to musical beats (±10% tolerance)

### Advanced Audio Processing

- **Frame Size**: 2048 samples with 50% overlap for optimal temporal resolution
- **Windowing**: Hann windowing for spectral analysis
- **Harmonic Weighting**: Enhanced frequency analysis with harmonic series consideration
- **Energy Detection**: Improved sensitivity for better chord recognition

### Intelligent Smoothing

- **BPM-Aware Filtering**: Uses musical timing to validate chord changes
- **Context-Aware Transitions**: Preserves important harmonic progressions while removing false positives
- **Isolated Chord Removal**: Filters spurious single-chord detections between stable progressions
- **Adaptive Duration Thresholds**: Minimum chord durations based on musical tempo

---

## Trigger Logic

1. **User opens an MP4** via the editor's existing file picker.
2. **Editor search**: look for a sibling `.json` file (same basename) or a drag‑dropped JSON.
3. **No JSON found → run chord detection** (worker pipeline below).
4. **JSON found → skip detection** and load user‑provided data.

> **UX note:** show a toast "Generating chords – this may take a moment…" while the worker runs.

---

## Processing Pipeline

### Step 1: BPM Detection (Pre-Processing)

```text
Audio PCM ──► Onset Detection ──► Autocorrelation ──► BPM + Confidence
   │              │                     │                    │
   │         Spectral Flux         60-200 BPM           Musical Timing
   │        (200Hz-2kHz)            Analysis             Parameters
   └─────────────────────────────────────────────────────────┘
```

- **Duration**: Analyzes first 30 seconds for tempo detection
- **Resolution**: 512-sample hop size (~86 FPS) for onset detection
- **Output**: BPM value with confidence score (0-1)
- **Fallback**: Uses time-based intervals if BPM confidence is low

### Step 2: Musical Time Quantization

```text
BPM Info ──► Analysis Intervals ──► Chord Detection Points
    │              │                        │
Confidence      Quarter-beat             Musically-aligned
Scoring         Resolution              Time Points
```

**High Confidence BPM (>0.3):**

- Analysis Interval: `beatLength / 4` (quarter-beat resolution)
- Minimum Duration: `beatLength / 2` (half-beat minimum)
- Example at 120 BPM: 125ms intervals, 250ms minimum duration

**Low Confidence BPM (<0.3):**

- Analysis Interval: 250ms (4 FPS fallback)
- Minimum Duration: 500ms (conservative approach)

### Step 3: Chord Detection

```text
Audio Segments ──► Chromagram ──► Chord Templates ──► Raw Results
      │               │               │                 │
  Time-aligned    12-bin PCP      108 chord types    Chord + Time
   Windows        Analysis        Template matching    stamps
```

- **Chromagram**: 12-bin pitch class profile with harmonic weighting
- **Templates**: 108 chord types with bias scoring for common chords
- **Matching**: Adam Stark's 5th harmonic reduction algorithm

### Step 4: Musical Smoothing

```text
Raw Chords ──► Beat Alignment ──► False Positive ──► Final Result
     │              │              Removal              │
Time-stamped    ±10% tolerance    Isolated chord      Musically-
Detections      to beat           filtering           relevant
                boundaries                            progressions
```

---

## High-Level Pipeline

```text
UI Thread                 Web Worker                    Musical Algorithm
──────────                ───────────                  ──────────────────
MP4 bytes ──► decodeAudioData ──►  mono PCM  ──►  MusicalChordDetector
                                        │                     │
                   postMessage({pcm, sampleRate})            │
                                                              │
                                              BPM Detection ──┴─► Musical Quantization
                                                  │                      │
                                            Onset Analysis          Chord Detection
                                                  │                      │
                                            Tempo Estimation       Beat-Aligned Results
                                                  │                      │
                                              Confidence ◄──────────────┘
                                                  │
                                          JSON timestamps ◄── postMessage
```

- **Flow control**: Promise-based with `onmessage` communication
- **Data transfer**: PCM `ArrayBuffer` transferred (not copied) for performance
- **Musical timing**: All processing aligned to detected musical tempo

---

## UI Integration

| State                   | Action                                                                |
| ----------------------- | --------------------------------------------------------------------- |
| **Idle**                | Show *"Import MP4 or JSON"* button.                                   |
| **MP4 w/o JSON**        | Kick off worker, display spinner + progress bar if desired.           |
| **Worker done**         | Inject returned chords into existing timeline component, allow edits. |
| **User chooses "Save"** | Offer to download the freshly‑generated JSON (blob download).         |

If the user later imports their own JSON, replace the auto‑generated chords in the timeline state.

---

## Worker Implementation (`chord-worker.ts`)

### Core Classes and Methods

```typescript
class MusicalChordDetector {
  private frameSize: number;        // 2048 samples
  private hopSize: number;          // 1024 samples (50% overlap)
  private sampleRate: number;       // Audio sample rate
  
  // Main detection pipeline
  async detectChords(pcm: Float32Array): Promise<ChordResult[]>
  
  // BPM detection using onset analysis
  private detectBPM(pcm: Float32Array): BPMInfo
  
  // Autocorrelation-based tempo estimation
  private findBPMFromOnsets(onsetStrength: number[]): { bpm: number; confidence: number }
  
  // Chromagram computation with harmonic weighting
  private computeChromagram(frame: Float32Array, outputChroma: Float32Array): void
  
  // Template matching with 108 chord types
  private detectChordFromChroma(chroma: Float32Array): string
}

// BPM-aware smoothing function
function smoothChordProgressionMusically(
  chords: ChordResult[], 
  bpmInfo: BPMInfo, 
  minDuration: number
): ChordResult[]
```

### Worker Message Handler

```typescript
self.onmessage = async ({ data }: { data: ChordWorkerMessage }) => {
  try {
    const { pcm, sampleRate } = data;
    
    // Create enhanced detector with BPM detection
    const detector = new MusicalChordDetector(2048, sampleRate);
    
    // Detect chords with musical quantization
    const chords = await detector.detectChords(pcm);
    
    // Send results back to main thread
    self.postMessage(chords);
    
  } catch (error) {
    self.postMessage({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};
```

### Key Data Structures

```typescript
type BPMInfo = {
  bpm: number;           // Detected tempo (60-200 range)
  confidence: number;    // Detection confidence (0-1)
  beatInterval: number;  // Seconds per beat
};

type ChordResult = {
  name: string;  // Chord symbol (e.g., "Bm", "F#7", "Gsus4")
  time: number;  // Timestamp in seconds
};

type ChordWorkerMessage = {
  pcm: Float32Array;  // Audio data
  sampleRate: number; // Sample rate (typically 44100)
};
```

---

## Performance Characteristics

### Processing Metrics

- **Analysis Rate**: 4-16 FPS (dynamic, musically-aligned) vs previous 43 FPS
- **Typical 4-min Song**: 960-3840 analysis points (62-75% reduction from previous)
- **Chord Output**: 50-200 chord changes vs previous 6000+
- **Processing Speed**: 0.2-0.8x real-time (10-second audio processes in 12-50 seconds)
- **Memory Usage**: ~8-15MB for typical 3-minute song

### Musical Accuracy

- **Temporal Precision**: Chord changes aligned to musical beats
- **False Positive Reduction**: 95%+ reduction in spurious chord detections
- **Musical Relevance**: 12-50 changes per minute (realistic for music)
- **Genre Performance**: Optimized for common tempos (80-180 BPM)

### BPM Detection Performance

- **Analysis Duration**: 30 seconds (sufficient for tempo detection)
- **BPM Range**: 60-200 BPM (covers most musical genres)
- **Confidence Boost**: 1.2x for 110-140 BPM (common pop/rock tempos)
- **Fallback Strategy**: Time-based analysis when BPM confidence < 0.3

---

## Debug and Monitoring

The implementation includes comprehensive console logging for development:

```console
Starting chord detection for 240.00s of audio
BPM detection: analyzing 2578 frames (30.0s)
BPM detection result: 103.0 BPM (confidence: 0.856)
Using BPM-based analysis: 103 BPM, interval: 145ms, min duration: 291ms
Will analyze 1656 time points (vs ~10320 raw frames)
Raw chord detection: 87 changes detected
Smoothing result: 87 → 71 → 45 chords
Final result: 45 chord changes (11.2 changes/minute)
```

Key metrics logged:

- Audio duration and BPM detection results
- Analysis parameter selection (intervals, thresholds)
- Before/after smoothing statistics
- Final chord count and rate per minute

---

## Error Handling

- **Unsupported codec**: Catches `decodeAudioData` rejection, prompts user to re-encode audio
- **Worker failure**: Notifies user "Chord generation failed – you can still add chords manually"
- **BPM detection failure**: Falls back to time-based analysis (250ms intervals)
- **Low confidence BPM**: Automatically switches to conservative time-based mode

---

## Build & Nx Configuration

- **Worker compilation**: ES module with WebWorker target
- **Dependencies**: Pure TypeScript implementation (no external libraries)
- **Types**: WebWorker types included in `tsconfig.app.json`
- **Memory management**: Efficient array reuse and garbage collection optimization
- **Browser support**: All modern browsers with Web Workers and Web Audio API

---

## Future Enhancement Opportunities

See `docs/chord-detection-enhancements.md` for detailed roadmap including:

### Priority 1: Performance & Accuracy

- **Real FFT Library**: Replace DFT with optimized FFT (`fft.js`, `ml-fft`)
- **WebAssembly Integration**: Compile Adam Stark's C++ algorithm to WASM
- **Advanced Harmonic Analysis**: Overtone detection and bass note identification

### Priority 2: Musical Intelligence

- **Key Detection**: Identify song key for harmonic context
- **Genre Classification**: Adaptive parameters for different musical styles
- **Beat Tracking**: More precise downbeat and measure detection

### Priority 3: Machine Learning

- **Neural Networks**: CNN/RNN models for chord recognition
- **Transfer Learning**: Pre-trained models adapted for specific use cases
- **User Feedback Integration**: Learning from manual corrections

---

## Technical Notes

- **Browser Compatibility**: Works in all modern browsers with Web Workers support
- **Performance Priority**: Maintains near real-time processing while improving accuracy
- **Musical Alignment**: All processing respects detected tempo and musical structure
- **Memory Efficiency**: Optimized for long audio files with reasonable memory usage
- **API Compatibility**: Maintains same interface as previous implementation
