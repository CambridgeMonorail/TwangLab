import { useState } from 'react';

interface TestResult {
  message: string;
  type: 'info' | 'success' | 'error';
}

export function KissfftTest() {
  const [results, setResults] = useState<TestResult[]>([]);

  const log = (message: string, type: TestResult['type'] = 'info') => {
    setResults(prev => [...prev, { message, type }]);
    console.log(message);
  };

  const clearResults = () => {
    setResults([]);
  };

  const testMainThread = async () => {
    log('🚀🚀 NEW CODE v2.5 - FIXED IMPORT, TESTING RFFT - DEC 12 2024 🚀🚀', 'info');
    log('🧪 Testing KissFFT in Main Thread...', 'info');
    
    try {
      log('📦 Importing kissfft-wasm with INVESTIGATION...');
      
      // First, let's see what we actually get from the import
      const rawModule = await import('kissfft-wasm');
      log('🔍 Raw module type: ' + typeof rawModule);
      log('🔍 Raw module constructor: ' + (rawModule.constructor?.name || 'undefined'));
      log('🔍 Raw module keys: ' + Object.keys(rawModule).join(', '));
      
      // Check if it has a default export
      if ('default' in rawModule) {
        log('🔍 Has default export: ' + typeof rawModule.default);
        if (rawModule.default && typeof rawModule.default === 'object') {
          log('🔍 Default keys: ' + Object.keys(rawModule.default).join(', '));
        }
      }
      
      // Try to access rfft directly
      if ('rfft' in rawModule) {
        log('🔍 Direct rfft type: ' + typeof rawModule.rfft);
        
        // Try to actually use rfft!
        if (typeof rawModule.rfft === 'function') {
          log('🧪 Testing rfft function...');
          const testSignal = new Float32Array([1, 0, 1, 0, 1, 0, 1, 0]);
          log('📊 Test signal: [' + Array.from(testSignal).join(', ') + ']');
          
          const result = rawModule.rfft(testSignal);
          log('📈 FFT result type: ' + typeof result);
          log('📈 FFT result length: ' + result.length);
          log('📈 FFT result sample: [' + Array.from(result.slice(0, 8)).join(', ') + ']');
          
          log('🎉 SUCCESS: KissFFT WASM works in main thread!', 'success');
        }
      } else {
        log('⚠️ No direct rfft property found');
      }
      
      log('🎉 Module investigation complete!', 'success');
    } catch (error) {
      log('💥 ERROR in main thread test: ' + (error as Error).message, 'error');
      console.error('Full error:', error);
    }
  };

  const testWorker = async () => {
    log('🚀🚀 NEW CODE v2.6 - WORKER MODULE RESOLUTION - DEC 12 2024 🚀🚀', 'info');
    log('🧪 Testing KissFFT in Worker...', 'info');
    
    try {
      // Strategy 1: Try direct import (what we tested - fails)
      log('📦 Strategy 1: Testing direct import in worker...');
      
      const workerCode1 = `
        self.onmessage = async function(e) {
          try {
            console.log('Worker: Importing kissfft-wasm with investigation...');
            const rawModule = await import('kissfft-wasm');
            
            self.postMessage({
              strategy: 'direct-import',
              success: true,
              moduleType: typeof rawModule,
              moduleKeys: Object.keys(rawModule)
            });
          } catch (error) {
            console.error('Worker error:', error);
            self.postMessage({
              strategy: 'direct-import',
              success: false,
              error: error.message
            });
          }
        }
      `;
      
      // Strategy 2: Try importScripts with public file
      log('📦 Strategy 2: Testing importScripts with public WASM...');
      
      const workerCode2 = `
        self.onmessage = async function(e) {
          try {
            console.log('Worker: Using importScripts approach...');
            
            // Try to access the WASM file we copied to public
            const wasmUrl = '/kissfft.wasm';
            const response = await fetch(wasmUrl);
            
            if (response.ok) {
              self.postMessage({
                strategy: 'public-wasm-access',
                success: true,
                wasmSize: response.headers.get('content-length'),
                wasmType: response.headers.get('content-type')
              });
            } else {
              throw new Error('WASM file not accessible: ' + response.status);
            }
          } catch (error) {
            console.error('Worker error:', error);
            self.postMessage({
              strategy: 'public-wasm-access',
              success: false,
              error: error.message
            });
          }
        }
      `;
      
      // Test Strategy 1
      const blob1 = new Blob([workerCode1], { type: 'application/javascript' });
      const worker1 = new Worker(URL.createObjectURL(blob1), { type: 'module' });
      
      await new Promise((resolve) => {
        worker1.onmessage = (e) => {
          const data = e.data;
          
          if (data.success) {
            log('✅ Strategy 1 SUCCESS: ' + data.strategy);
            log('🔍 Module type: ' + data.moduleType);
            log('🔍 Module keys: ' + data.moduleKeys.join(', '));
          } else {
            log('❌ Strategy 1 FAILED: ' + data.error, 'error');
          }
          
          worker1.terminate();
          resolve(undefined);
        };
        
        worker1.onerror = (error) => {
          log('� Strategy 1 Worker error: ' + error.message, 'error');
          worker1.terminate();
          resolve(undefined);
        };
        
        worker1.postMessage('start');
      });
      
      // Test Strategy 2
      const blob2 = new Blob([workerCode2], { type: 'application/javascript' });
      const worker2 = new Worker(URL.createObjectURL(blob2), { type: 'module' });
      
      await new Promise((resolve) => {
        worker2.onmessage = (e) => {
          const data = e.data;
          
          if (data.success) {
            log('✅ Strategy 2 SUCCESS: ' + data.strategy);
            log('🔍 WASM size: ' + data.wasmSize + ' bytes');
            log('🔍 WASM type: ' + data.wasmType);
          } else {
            log('❌ Strategy 2 FAILED: ' + data.error, 'error');
          }
          
          worker2.terminate();
          resolve(undefined);
        };
        
        worker2.onerror = (error) => {
          log('💥 Strategy 2 Worker error: ' + error.message, 'error');
          worker2.terminate();
          resolve(undefined);
        };
        
        worker2.postMessage('start');
      });
      
      log('🎉 Worker testing strategies complete!', 'success');
      
    } catch (error) {
      log('💥 ERROR creating workers: ' + (error as Error).message, 'error');
      console.error('Full error:', error);
    }
  };

  const testFileBasedWorker = async () => {
    log('🚀🚀 NEW CODE v2.7 - FILE-BASED WORKER TEST - DEC 12 2024 🚀🚀', 'info');
    log('🧪 Testing File-Based KissFFT Worker...', 'info');
    
    try {
      // Test the actual file-based worker that exists in the project
      log('📂 Loading file-based worker: kissfft-test-worker.ts');
      
      const worker = new Worker(
        new URL('../workers/kissfft-test-worker.ts', import.meta.url),
        { type: 'module' }
      );
      
      const testPromise = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          worker.terminate();
          reject(new Error('Worker test timeout after 10 seconds'));
        }, 10000);
        
        worker.onmessage = (e) => {
          clearTimeout(timeout);
          const data = e.data;
          
          if (data.type === 'success') {
            log('✅ File-based worker SUCCESS!', 'success');
            log('🔍 Result: ' + JSON.stringify(data.result));
            log('🔍 Message: ' + data.message);
          } else if (data.type === 'error') {
            log('❌ File-based worker FAILED: ' + data.message, 'error');
            log('🔍 Details: ' + (data.details || 'No additional details'));
          } else {
            log('📝 File-based worker info: ' + (data.message || JSON.stringify(data)));
          }
          
          worker.terminate();
          resolve(data);
        };
        
        worker.onerror = (error) => {
          clearTimeout(timeout);
          log('💥 File-based worker error: ' + error.message, 'error');
          worker.terminate();
          reject(error);
        };
      });
      
      // Send test message to worker
      worker.postMessage({ command: 'test' });
      
      await testPromise;
      log('🎉 File-based worker test complete!', 'success');
      
    } catch (error) {
      log('💥 ERROR testing file-based worker: ' + (error as Error).message, 'error');
      console.error('Full error:', error);
    }
  };

  const testAdvancedStrategies = async () => {
    log('🚀🚀 NEW CODE v2.8 - ADVANCED WORKER STRATEGIES - DEC 12 2024 🚀🚀', 'info');
    log('🧪 Testing Advanced Worker Strategies...', 'info');
    
    try {
      // Strategy 3: Test absolute URL for WASM file
      log('📦 Strategy 3: Testing absolute WASM URL...');
      
      const workerCode3 = `
        self.onmessage = async function(e) {
          try {
            console.log('Worker: Testing absolute WASM URL...');
            
            const wasmUrl = 'http://localhost:4200/kissfft.wasm';
            const response = await fetch(wasmUrl);
            
            if (response.ok) {
              const arrayBuffer = await response.arrayBuffer();
              const uint8Array = new Uint8Array(arrayBuffer);
              
              // Check if it's actually WASM (magic bytes: 00 61 73 6d)
              const isWasm = uint8Array.length >= 4 && 
                           uint8Array[0] === 0x00 && 
                           uint8Array[1] === 0x61 && 
                           uint8Array[2] === 0x73 && 
                           uint8Array[3] === 0x6d;
              
              self.postMessage({
                strategy: 'absolute-wasm-url',
                success: response.ok,
                wasmSize: arrayBuffer.byteLength,
                wasmType: response.headers.get('content-type'),
                isValidWasm: isWasm,
                firstBytes: Array.from(uint8Array.slice(0, 8)).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' ')
              });
            } else {
              throw new Error('WASM file not accessible: ' + response.status + ' ' + response.statusText);
            }
          } catch (error) {
            console.error('Worker error:', error);
            self.postMessage({
              strategy: 'absolute-wasm-url',
              success: false,
              error: error.message
            });
          }
        }
      `;

      // Strategy 4: Test if we can copy WASM manually and use file-based worker approach
      log('📦 Strategy 4: Testing manual WASM copy approach...');
      
      const workerCode4 = `
        self.onmessage = async function(e) {
          try {
            console.log('Worker: Testing manual WASM approach...');
            
            // Try to import the module and see what happens with WASM
            const module = await import('kissfft-wasm');
            
            // Check what we actually got
            self.postMessage({
              strategy: 'file-based-import-analysis',
              success: true,
              moduleType: typeof module,
              moduleKeys: Object.keys(module),
              hasRfft: 'rfft' in module,
              rfftType: typeof module.rfft
            });
          } catch (error) {
            console.error('Worker error:', error);
            self.postMessage({
              strategy: 'file-based-import-analysis',
              success: false,
              error: error.message,
              stack: error.stack
            });
          }
        }
      `;
      
      // Test Strategy 3
      const blob3 = new Blob([workerCode3], { type: 'application/javascript' });
      const worker3 = new Worker(URL.createObjectURL(blob3), { type: 'module' });
      
      await new Promise((resolve) => {
        worker3.onmessage = (e) => {
          const data = e.data;
          
          if (data.success) {
            log('✅ Strategy 3 SUCCESS: ' + data.strategy);
            log('🔍 WASM size: ' + data.wasmSize + ' bytes');
            log('🔍 WASM type: ' + data.wasmType);
            log('🔍 Valid WASM: ' + data.isValidWasm);
            log('🔍 First bytes: ' + data.firstBytes);
          } else {
            log('❌ Strategy 3 FAILED: ' + data.error, 'error');
          }
          
          worker3.terminate();
          resolve(undefined);
        };
        
        worker3.onerror = (error) => {
          log('💥 Strategy 3 Worker error: ' + error.message, 'error');
          worker3.terminate();
          resolve(undefined);
        };
        
        worker3.postMessage('start');
      });
      
      // Test Strategy 4
      const blob4 = new Blob([workerCode4], { type: 'application/javascript' });
      const worker4 = new Worker(URL.createObjectURL(blob4), { type: 'module' });
      
      await new Promise((resolve) => {
        worker4.onmessage = (e) => {
          const data = e.data;
          
          if (data.success) {
            log('✅ Strategy 4 SUCCESS: ' + data.strategy);
            log('🔍 Module type: ' + data.moduleType);
            log('🔍 Module keys: ' + data.moduleKeys.join(', '));
            log('🔍 Has rfft: ' + data.hasRfft);
            log('🔍 rfft type: ' + data.rfftType);
          } else {
            log('❌ Strategy 4 FAILED: ' + data.error, 'error');
            if (data.stack) {
              log('📚 Stack: ' + data.stack.substring(0, 200) + '...');
            }
          }
          
          worker4.terminate();
          resolve(undefined);
        };
        
        worker4.onerror = (error) => {
          log('💥 Strategy 4 Worker error: ' + error.message, 'error');
          worker4.terminate();
          resolve(undefined);
        };
        
        worker4.postMessage('start');
      });
      
      log('🎉 Advanced worker testing strategies complete!', 'success');
      
    } catch (error) {
      log('💥 ERROR testing advanced strategies: ' + (error as Error).message, 'error');
      console.error('Full error:', error);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">🧪 KissFFT WASM Browser Test</h1>
      
      <div className="mb-4 p-3 bg-yellow-100 text-yellow-800 rounded">
        <strong>VERSION: ADVANCED WORKER STRATEGIES - v2.8 - Dec 12, 2024</strong>
        <br />Testing file-based worker and advanced WASM loading strategies!
      </div>
      
      <div className="mb-4 space-x-2">
        <button 
          onClick={testMainThread}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Test Main Thread
        </button>
        <button 
          onClick={testWorker}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Test Worker
        </button>
        <button 
          onClick={testFileBasedWorker}
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
        >
          Test File-Based Worker
        </button>
        <button 
          onClick={testAdvancedStrategies}
          className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
        >
          Test Advanced Strategies
        </button>
        <button 
          onClick={clearResults}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
        >
          Clear Results
        </button>
      </div>
      
      <div className="space-y-2">
        {results.map((result, index) => (
          <div 
            key={index}
            className={`p-3 rounded font-mono text-sm ${
              result.type === 'success' 
                ? 'bg-green-100 text-green-800'
                : result.type === 'error'
                ? 'bg-red-100 text-red-800'
                : 'bg-blue-100 text-blue-800'
            }`}
          >
            {result.message}
          </div>
        ))}
      </div>
    </div>
  );
}
