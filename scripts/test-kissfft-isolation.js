/**
 * KissFFT WASM Isolation Test - Node.js
 * Goal: Verify that kissfft-wasm 2.0.1 works in isolation
 */

console.log('🧪 Starting KissFFT WASM Isolation Test...');

async function testKissFFTIsolation() {
  try {
    console.log('📦 Importing kissfft-wasm...');
    const kissFFT = await import('kissfft-wasm');
    
    console.log('📋 Available exports:', Object.keys(kissFFT));
    console.log('🔍 rfft type:', typeof kissFFT.rfft);
    console.log('🔍 wasmKissFFT type:', typeof kissFFT.wasmKissFFT);
    
    // Test data
    const testSignal = new Float32Array([1, 0, 1, 0, 1, 0, 1, 0]);
    console.log('📊 Test signal:', testSignal);
    
    // Test rfft function
    if (kissFFT.rfft && typeof kissFFT.rfft === 'function') {
      console.log('✅ rfft function available, testing...');
      
      const result = kissFFT.rfft(testSignal);
      console.log('📈 FFT result type:', typeof result);
      console.log('📈 FFT result length:', result?.length || 'undefined');
      console.log('📈 FFT result sample:', result?.slice?.(0, 8) || 'not array-like');
      
      console.log('🎉 SUCCESS: KissFFT WASM works in isolation!');
      return true;
    } else {
      console.log('❌ rfft function not available');
      return false;
    }
  } catch (error) {
    console.error('💥 ERROR in isolation test:', error);
    console.error('Stack trace:', error.stack);
    return false;
  }
}

testKissFFTIsolation().then(success => {
  console.log(success ? '✅ ISOLATION TEST PASSED' : '❌ ISOLATION TEST FAILED');
  process.exit(success ? 0 : 1);
});
