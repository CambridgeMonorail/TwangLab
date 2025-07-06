/**
 * Test utilities for audio processing functionality
 * These help verify that audio decoding and PCM extraction work correctly
 */

import { 
  decodeAudioFile, 
  extractPCMForChordDetection, 
  validateAudioFile,
  isAudioFile,
  AudioDecodingError,
  UnsupportedCodecError,
  getAudioFileDescription
} from './audio-processing';

/**
 * Test results interface
 */
interface AudioProcessingTestResult {
  success: boolean;
  message: string;
  details?: string;
}

/**
 * Test audio file validation
 */
export function testAudioFileValidation(): AudioProcessingTestResult {
  try {
    // Test with a mock valid file
    const validFile = new File(['test'], 'test.mp3', { type: 'audio/mp3' });
    validateAudioFile(validFile);
    
    const isValid = isAudioFile(validFile);
    if (!isValid) {
      return { success: false, message: 'Valid audio file not recognized' };
    }
    
    // Test with invalid file
    const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' });
    try {
      validateAudioFile(invalidFile);
      return { success: false, message: 'Invalid file passed validation' };
    } catch {
      // Expected to throw
    }
    
    return { 
      success: true, 
      message: 'Audio file validation working correctly',
      details: 'Both valid and invalid files handled correctly'
    };
    
  } catch (error) {
    return { 
      success: false, 
      message: 'Audio file validation test failed',
      details: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Test audio processing with a sample file
 * 
 * @param audioFile - Audio file to test with
 */
export async function testAudioProcessingWithFile(audioFile: File): Promise<AudioProcessingTestResult> {
  try {
    // Validate the file first
    validateAudioFile(audioFile);
    
    // Get file description
    const description = getAudioFileDescription(audioFile);
    console.log('Testing audio file:', description);
    
    // Test full decoding
    const decodedAudio = await decodeAudioFile(audioFile);
    console.log('Decoded audio:', {
      duration: decodedAudio.duration,
      sampleRate: decodedAudio.sampleRate,
      channels: decodedAudio.channels,
      samples: decodedAudio.pcm.length
    });
    
    // Test PCM extraction for chord detection
    const { pcm, sampleRate } = await extractPCMForChordDetection(audioFile);
    
    if (pcm.length === 0) {
      return { 
        success: false, 
        message: 'PCM extraction failed - no audio data',
        details: `File: ${description}`
      };
    }
    
    if (sampleRate <= 0) {
      return { 
        success: false, 
        message: 'Invalid sample rate extracted',
        details: `Sample rate: ${sampleRate}`
      };
    }
    
    // Check for reasonable audio level
    const maxAmplitude = Math.max(...Array.from(pcm).map(Math.abs));
    if (maxAmplitude === 0) {
      return { 
        success: false, 
        message: 'Audio appears to be silent',
        details: 'All PCM values are zero'
      };
    }
    
    return { 
      success: true, 
      message: 'Audio processing successful',
      details: `Duration: ${decodedAudio.duration.toFixed(2)}s, Sample rate: ${sampleRate}Hz, Max amplitude: ${maxAmplitude.toFixed(3)}`
    };
    
  } catch (error) {
    if (error instanceof UnsupportedCodecError) {
      return { 
        success: false, 
        message: 'Unsupported audio codec',
        details: error.message
      };
    }
    
    if (error instanceof AudioDecodingError) {
      return { 
        success: false, 
        message: 'Audio decoding failed',
        details: error.message
      };
    }
    
    return { 
      success: false, 
      message: 'Audio processing test failed',
      details: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Run comprehensive audio processing tests
 * Call this from browser console with an audio file for testing
 * 
 * @param audioFile - Optional audio file to test with
 */
export async function runAudioProcessingTests(audioFile?: File): Promise<void> {
  console.log('🎵 Running audio processing tests...');
  
  // Test validation
  console.log('\n1. Testing audio file validation...');
  const validationResult = testAudioFileValidation();
  console.log(validationResult.success ? '✅' : '❌', validationResult.message);
  if (validationResult.details) {
    console.log('  ', validationResult.details);
  }
  
  // Test with provided file
  if (audioFile) {
    console.log('\n2. Testing audio processing with provided file...');
    const processingResult = await testAudioProcessingWithFile(audioFile);
    console.log(processingResult.success ? '✅' : '❌', processingResult.message);
    if (processingResult.details) {
      console.log('  ', processingResult.details);
    }
  } else {
    console.log('\n2. Skipping file processing test (no file provided)');
    console.log('   To test with a file, call: runAudioProcessingTests(yourAudioFile)');
  }
  
  console.log('\n🎵 Audio processing tests complete!');
}

/**
 * Create a simple test tone for testing (if no real audio file available)
 * Note: This creates a blob that can be used as a File for basic testing
 * 
 * @param duration - Duration in seconds
 * @param frequency - Frequency in Hz
 * @param sampleRate - Sample rate in Hz
 */
export function createTestTone(duration = 2, frequency = 440, sampleRate = 44100): File {
  // Create a simple WAV file with a sine wave
  const samples = duration * sampleRate;
  const buffer = new ArrayBuffer(44 + samples * 2); // WAV header + 16-bit samples
  const view = new DataView(buffer);
  
  // WAV header
  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };
  
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples * 2, true);
  
  // Generate sine wave samples
  for (let i = 0; i < samples; i++) {
    const amplitude = 0.3; // Moderate volume
    const sample = Math.sin(2 * Math.PI * frequency * i / sampleRate) * amplitude;
    const intSample = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
    view.setInt16(44 + i * 2, intSample, true);
  }
  
  return new File([buffer], 'test-tone.wav', { type: 'audio/wav' });
}
