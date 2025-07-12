export interface FFTMod { 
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

// Legacy FFT loader - now simplified for compatibility
// Note: The actual FFT loading is now handled directly in the worker
export async function loadFFTLegacy(): Promise<FFTMod> {
  try {
    console.log('📦 FFT LOADER (Legacy) - Using JavaScript fallback');
    console.log('ℹ️ Note: WASM FFT is now handled directly in worker context');
    
    // For the shared library, we'll just provide the JavaScript fallback
    // The actual WASM loading happens in the worker context directly
    return {
      forward: jsFFT
    };
  } catch (error) {
    console.warn('❌ FFT loader error, using JS fallback:', error);
    
    return {
      forward: jsFFT
    };
  }
}
