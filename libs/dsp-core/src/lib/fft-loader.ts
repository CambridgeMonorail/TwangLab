export interface FFTMod { 
  forward(sig: Float32Array): Float32Array;
}

export async function loadFFT(): Promise<FFTMod> {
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
