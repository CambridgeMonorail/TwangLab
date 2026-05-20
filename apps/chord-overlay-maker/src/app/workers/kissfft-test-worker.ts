// Test worker for KissFFT-WASM module resolution
// This file tests if external modules can be imported in file-based workers

const workerScope = globalThis as typeof globalThis & {
  onmessage: ((event: MessageEvent) => void | Promise<void>) | null;
  postMessage: (message: unknown) => void;
};

workerScope.onmessage = async function(e) {
  try {
    console.log('🔧 Test Worker: Attempting KissFFT-WASM import...');
    
    // Try direct import approach
    const startTime = performance.now();
    const module = await import('kissfft-wasm');
    const importTime = performance.now() - startTime;
    
    console.log('📦 Import successful in', importTime, 'ms');
    console.log('📋 Module type:', typeof module);
    console.log('📋 Module keys:', Object.keys(module));
    
    // Test if rfft function is available and working
    if (module.rfft && typeof module.rfft === 'function') {
      console.log('🧪 Testing rfft function in worker...');
      
      const testSignal = new Float32Array([1, 0, 1, 0, 1, 0, 1, 0]);
      const result = module.rfft(testSignal);
      
      workerScope.postMessage({
        success: true,
        importTime,
        moduleType: typeof module,
        moduleKeys: Object.keys(module),
        fftResult: {
          inputLength: testSignal.length,
          outputLength: result.length,
          firstValues: Array.from(result.slice(0, 8))
        }
      });
    } else {
      throw new Error('rfft function not found in module');
    }
    
  } catch (error) {
    console.error('❌ Test Worker Error:', error);
    workerScope.postMessage({
      success: false,
      error: error.message,
      stack: error.stack
    });
  }
};

// Signal that worker is ready
console.log('🚀 KissFFT Test Worker loaded and ready');
