// Quick test to check kissfft-wasm module exports
async function testKissFFTImport() {
  try {
    console.log('🧪 Testing kissfft-wasm import...');
    const module = await import('kissfft-wasm');
    console.log('📦 Module:', module);
    console.log('📦 Keys:', Object.keys(module));
    console.log('📦 All exports:', JSON.stringify(module, null, 2));
    
    // Test each export
    for (const [key, value] of Object.entries(module)) {
      console.log(`🔍 ${key}:`, typeof value, value);
    }
  } catch (error) {
    console.error('❌ Import failed:', error);
  }
}

testKissFFTImport();
