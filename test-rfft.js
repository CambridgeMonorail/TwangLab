// Test rfft with different input types
async function testRFFT() {
  try {
    console.log('🧪 Testing rfft function...');
    const { rfft, RealArray } = await import('kissfft-wasm');
    
    console.log('📦 rfft type:', typeof rfft);
    console.log('📦 RealArray type:', typeof RealArray);
    
    // Create test data - a simple sine wave
    const testData = new Float32Array(16);
    for (let i = 0; i < testData.length; i++) {
      testData[i] = Math.sin(2 * Math.PI * i / testData.length);
    }
    
    console.log('📊 Test data:', testData);
    
    try {
      // Try using rfft directly with Float32Array
      console.log('🔄 Trying rfft with Float32Array...');
      const result1 = rfft(testData);
      console.log('✅ Direct rfft worked:', result1);
    } catch (error) {
      console.log('❌ Direct rfft failed:', error.message);
      
      // Try with DataArray (which might be an array)
      console.log('🔄 Trying rfft with regular array...');
      try {
        const result2 = rfft(Array.from(testData));
        console.log('✅ Array rfft worked:', result2);
      } catch (error2) {
        console.log('❌ Array rfft failed:', error2.message);
        
        // Try creating RealArray first
        console.log('🔄 Trying with RealArray...');
        try {
          const realArray = new RealArray(testData.length);
          // Copy data somehow?
          console.log('📦 RealArray instance:', realArray);
        } catch (error3) {
          console.log('❌ RealArray creation failed:', error3.message);
        }
      }
    }
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testRFFT();
