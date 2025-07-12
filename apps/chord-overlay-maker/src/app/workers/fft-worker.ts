// Inline HPCP and chord detection functions to avoid monorepo import issues

/**
 * Convert magnitude spectrum to 12-bin Harmonic Pitch Class Profile (HPCP)
 * This maps frequency bins to pitch classes (C, C#, D, D#, E, F, F#, G, G#, A, A#, B)
 */
function toHPCP(mags: Float32Array, sampleRate: number): Float32Array {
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
 * Simple chord detection from HPCP (no external dependencies)
 * Detects basic major and minor triads
 */
function pickChord(hpcp: Float32Array): string {
  const max = Math.max(...hpcp);
  
  // Only consider pitch classes with significant energy (15% of max)
  const threshold = 0.15 * max;
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  
  // Get active pitch classes
  const activePitches = [...hpcp.entries()]
    .filter(([_, value]) => value > threshold)
    .map(([index]) => index);
  
  if (activePitches.length < 3) return 'N.C.';
  
  // Simple chord detection - check for major and minor triads
  for (let root = 0; root < 12; root++) {
    const major = [root, (root + 4) % 12, (root + 7) % 12];
    const minor = [root, (root + 3) % 12, (root + 7) % 12];
    
    // Check if we have a major triad
    if (major.every(pitch => activePitches.includes(pitch))) {
      return noteNames[root];
    }
    
    // Check if we have a minor triad
    if (minor.every(pitch => activePitches.includes(pitch))) {
      return noteNames[root] + 'm';
    }
  }
  
  return 'N.C.';
}

// Inline FFT implementation to avoid monorepo import issues
interface FFTMod { 
  forward(sig: Float32Array): Float32Array;
}

// Simple JavaScript FFT implementation as fallback
function jsFFT(signal: Float32Array): Float32Array {
  const N = signal.length;
  const result = new Float32Array(N * 2); // real, imag, real, imag...
  
  for (let k = 0; k < N; k++) {
    let real = 0;
    let imag = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = -2 * Math.PI * k * n / N;
      real += signal[n] * Math.cos(angle);
      imag += signal[n] * Math.sin(angle);
    }
    
    result[k * 2] = real;
    result[k * 2 + 1] = imag;
  }
  
  return result;
}

// Enhanced WASM loader for worker context using kissfft-wasm 2.x API
async function loadFFT(): Promise<FFTMod> {
  try {
    console.log('🚀🚀 NEW CODE ACTIVE - DECEMBER 9 2024 - VERSION 2.2 UNIQUE 🚀🚀🚀');
    console.log('🔄 Attempting to load KissFFT WASM (worker mode)...');
    
    // Use the new kissfft-wasm 2.x API with named exports
    const module = await import('kissfft-wasm');
    
    console.log('📦 KissFFT module:', module);
    console.log('📦 KissFFT module exports:', Object.keys(module));
    console.log('🔍 rfft function type:', typeof module.rfft);
    console.log('🔍 wasmKissFFT:', module.wasmKissFFT);
    
    // Check if WASM module needs initialization (optional - some versions may not have this)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (module.wasmKissFFT && (module.wasmKissFFT as any).ready) {
      console.log('⏳ Waiting for WASM ready promise...');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (module.wasmKissFFT as any).ready;
      console.log('✅ WASM ready promise resolved');
    }
    
    // Check if we have the rfft function (Real FFT for audio data)
    if (module.rfft && typeof module.rfft === 'function') {
      console.log('✅ KissFFT WASM loaded successfully (worker mode) - using rfft');
      
      // Test with a small sample to make sure it works
      const testSignal = new Float32Array([1, 0, 1, 0]);
      try {
        const testResult = module.rfft(testSignal);
        console.log('🧪 Test FFT successful, result length:', testResult.length);
      } catch (testError) {
        console.warn('🧪 Test FFT failed:', testError);
        throw new Error(`rfft test failed: ${testError instanceof Error ? testError.message : String(testError)}`);
      }
      
      return { 
        forward: (signal: Float32Array): Float32Array => {
          try {
            // Use rfft for real-valued audio data input
            // This returns complex output: [real0, imag0, real1, imag1, ...]
            const complexResult = module.rfft(signal);
            console.log('✅ WASM FFT computed, input length:', signal.length, 'output length:', complexResult.length);
            return complexResult;
          } catch (wasmError) {
            console.warn('❌ WASM FFT execution failed, using JS fallback:', wasmError);
            return jsFFT(signal);
          }
        }
      };
    } else {
      throw new Error(`rfft function not available from kissfft-wasm. Available: ${Object.keys(module)}`);
    }
  } catch (error) {
    console.warn('❌ KissFFT WASM failed in worker, falling back to JS FFT:', error);
    console.log('✅ JavaScript FFT fallback loaded (worker mode)');
    
    return {
      forward: jsFFT
    };
  }
}

let fft: FFTMod | null = null;

interface WorkerMessage {
  requestId: number;
  pcm: ArrayBuffer;
  fftSize: number;
  sampleRate: number;
}

interface WorkerResponse {
  requestId: number;
  chord: string;
  hpcp?: Float32Array;
  spectrum?: Float32Array;
  error?: string;
}

// eslint-disable-next-line no-restricted-globals
self.onmessage = async ({ data }: { data: WorkerMessage }) => {
  try {
    // Initialize FFT on first use
    if (!fft) {
      console.log('⏳ Loading FFT implementation...');
      fft = await loadFFT();
      console.log('✅ FFT loaded successfully');
    }
    
    const pcm = new Float32Array(data.pcm);  // Zero-copy transfer
    
    // Apply Hann window in-place for better frequency resolution
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] *= 0.5 * (1 - Math.cos((2 * Math.PI * i) / (pcm.length - 1)));
    }
    
    // Compute FFT
    const spectrum = fft.forward(pcm);  // Returns [re,im,re,im,...]
    
    // Convert complex spectrum to magnitude spectrum
    const magnitudes = new Float32Array(spectrum.length / 2);
    for (let i = 0; i < magnitudes.length; i++) {
      const real = spectrum[i * 2];
      const imag = spectrum[i * 2 + 1];
      magnitudes[i] = Math.hypot(real, imag);
    }
    
    // Convert to HPCP and detect chord
    const hpcp = toHPCP(magnitudes, data.sampleRate);
    const chord = pickChord(hpcp);
    
    // Send results back to main thread
    const response: WorkerResponse = {
      requestId: data.requestId,
      chord,
      hpcp,
      spectrum: magnitudes
    };
    
    postMessage(response);
    
  } catch (error) {
    console.error('FFT Worker error:', error);
    postMessage({ 
      requestId: data.requestId,
      chord: 'N.C.',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};
