import { toHPCP, pickChord } from '../utils/hpcp-chord-utils';

// Declare worker global scope
declare const self: DedicatedWorkerGlobalScope;

// Inline FFT loader for worker (avoids module resolution issues)
interface FFTMod { 
  forward(sig: Float32Array): Float32Array;
}

async function loadFFT(): Promise<FFTMod> {
  try {
    // Dynamic import for WASM module - only loads at runtime
    const kissfftWasm = await import('kissfft-wasm');
    // Handle both default and named exports
    const init = kissfftWasm.default || kissfftWasm;
    const wasm = await init();
    
    return { 
      forward: (sig) => wasm.fft(sig) 
    };
  } catch (error) {
    console.error('Failed to load KissFFT WASM:', error);
    throw new Error('WASM FFT not available');
  }
}

let fft: Awaited<ReturnType<typeof loadFFT>>;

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

self.onmessage = async ({ data }: { data: WorkerMessage }) => {
  try {
    // Initialize FFT on first use
    if (!fft) {
      fft = await loadFFT();
    }
    
    const pcm = new Float32Array(data.pcm);  // Zero-copy transfer
    
    // Apply Hann window in-place for better frequency resolution
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] *= 0.5 * (1 - Math.cos((2 * Math.PI * i) / (pcm.length - 1)));
    }
    
    // Compute FFT using KissFFT WASM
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
