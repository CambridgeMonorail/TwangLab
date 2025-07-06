/**
 * Audio processing utilities for chord detection
 * Handles decoding MP4/audio files and converting to PCM format
 */

/**
 * Interface for decoded audio data
 */
export interface DecodedAudio {
  pcm: Float32Array;
  sampleRate: number;
  duration: number;
  channels: number;
}

/**
 * Error types for audio processing
 */
export class AudioDecodingError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'AudioDecodingError';
  }
}

export class UnsupportedCodecError extends AudioDecodingError {
  constructor(message = 'Unsupported audio codec', cause?: Error) {
    super(message, cause);
    this.name = 'UnsupportedCodecError';
  }
}

/**
 * Decode audio file to PCM format for chord detection
 * 
 * @param audioFile - The audio file (MP4, MP3, WAV, etc.)
 * @returns Promise resolving to decoded audio data
 * @throws UnsupportedCodecError if the audio format is not supported
 * @throws AudioDecodingError for other decoding failures
 */
export async function decodeAudioFile(audioFile: File): Promise<DecodedAudio> {
  try {
    // Read file as ArrayBuffer
    const arrayBuffer = await audioFile.arrayBuffer();
    
    // Create AudioContext for decoding
    const audioContext = new (window.AudioContext || 
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    
    try {
      // Decode audio data
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Convert to mono PCM
      const monoChannel = convertToMono(audioBuffer);
      
      const result: DecodedAudio = {
        pcm: monoChannel,
        sampleRate: audioBuffer.sampleRate,
        duration: audioBuffer.duration,
        channels: audioBuffer.numberOfChannels
      };
      
      // Close audio context to free resources
      await audioContext.close();
      
      return result;
      
    } catch (error) {
      await audioContext.close();
      
      // Check if it's a codec issue
      if (error instanceof DOMException && error.name === 'EncodingError') {
        throw new UnsupportedCodecError(
          'Audio codec not supported. Please try re-encoding to MP3 or WAV format.',
          error
        );
      }
      
      throw new AudioDecodingError(
        'Failed to decode audio file',
        error instanceof Error ? error : new Error(String(error))
      );
    }
    
  } catch (error) {
    if (error instanceof AudioDecodingError) {
      throw error;
    }
    
    throw new AudioDecodingError(
      'Failed to read audio file',
      error instanceof Error ? error : new Error(String(error))
    );
  }
}

/**
 * Convert multi-channel audio to mono by averaging channels
 * 
 * @param audioBuffer - The decoded AudioBuffer
 * @returns Float32Array containing mono audio data
 */
export function convertToMono(audioBuffer: AudioBuffer): Float32Array {
  const numberOfChannels = audioBuffer.numberOfChannels;
  const length = audioBuffer.length;
  
  if (numberOfChannels === 1) {
    // Already mono, just return the channel data
    return audioBuffer.getChannelData(0);
  }
  
  // Create output array for mono data
  const monoData = new Float32Array(length);
  
  // Average all channels
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let channel = 0; channel < numberOfChannels; channel++) {
      sum += audioBuffer.getChannelData(channel)[i];
    }
    monoData[i] = sum / numberOfChannels;
  }
  
  return monoData;
}

/**
 * Validate that a file appears to be an audio file
 * 
 * @param file - The file to validate
 * @returns true if the file appears to be audio
 */
export function isAudioFile(file: File): boolean {
  const audioMimeTypes = [
    'audio/',
    'video/mp4',  // MP4 can contain audio
    'video/quicktime',  // MOV files
    'application/ogg'  // OGG container
  ];
  
  return audioMimeTypes.some(type => file.type.startsWith(type));
}

/**
 * Validate audio file before processing
 * 
 * @param file - The file to validate
 * @throws Error if the file is invalid for audio processing
 */
export function validateAudioFile(file: File): void {
  if (!file) {
    throw new Error('No file provided');
  }
  
  if (file.size === 0) {
    throw new Error('File is empty');
  }
  
  if (file.size > 100 * 1024 * 1024) { // 100MB limit
    throw new Error('File is too large (maximum 100MB)');
  }
  
  if (!isAudioFile(file)) {
    throw new Error(`File type "${file.type}" is not supported. Please use MP3, MP4, WAV, or OGG files.`);
  }
}

/**
 * Get supported audio file extensions
 * 
 * @returns Array of supported file extensions
 */
export function getSupportedAudioExtensions(): string[] {
  return ['.mp3', '.mp4', '.wav', '.ogg', '.m4a', '.aac', '.flac'];
}

/**
 * Create a file input accept string for audio files
 * 
 * @returns String suitable for HTML input accept attribute
 */
export function getAudioFileAcceptString(): string {
  return 'audio/*,video/mp4,.mp3,.mp4,.wav,.ogg,.m4a,.aac,.flac';
}

/**
 * Get a human-readable description of an audio file
 * 
 * @param file - The audio file
 * @param decodedAudio - Optional decoded audio data for more details
 * @returns String description of the audio file
 */
export function getAudioFileDescription(file: File, decodedAudio?: DecodedAudio): string {
  const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
  
  if (decodedAudio) {
    const durationMin = (decodedAudio.duration / 60).toFixed(1);
    const sampleRateKHz = (decodedAudio.sampleRate / 1000).toFixed(1);
    return `${file.name} (${sizeMB}MB, ${durationMin}min, ${sampleRateKHz}kHz, ${decodedAudio.channels}ch)`;
  }
  
  return `${file.name} (${sizeMB}MB, ${file.type || 'unknown type'})`;
}

/**
 * Extract PCM data from an audio file and prepare it for chord detection
 * This is the main function to use when processing audio for the chord detector
 * 
 * @param audioFile - The audio file to process
 * @returns Promise resolving to PCM data ready for the chord detection worker
 */
export async function extractPCMForChordDetection(audioFile: File): Promise<{
  pcm: Float32Array;
  sampleRate: number;
}> {
  const decodedAudio = await decodeAudioFile(audioFile);
  
  return {
    pcm: decodedAudio.pcm,
    sampleRate: decodedAudio.sampleRate
  };
}

/**
 * Resample audio data to a target sample rate
 * Note: This is a simple linear interpolation resampling
 * For production use, consider a more sophisticated resampling algorithm
 * 
 * @param inputData - Input PCM data
 * @param inputSampleRate - Current sample rate
 * @param targetSampleRate - Desired sample rate
 * @returns Resampled PCM data
 */
export function resampleAudio(
  inputData: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (inputSampleRate === targetSampleRate) {
    return inputData;
  }
  
  const ratio = inputSampleRate / targetSampleRate;
  const outputLength = Math.round(inputData.length / ratio);
  const outputData = new Float32Array(outputLength);
  
  for (let i = 0; i < outputLength; i++) {
    const sourceIndex = i * ratio;
    const index = Math.floor(sourceIndex);
    const fraction = sourceIndex - index;
    
    if (index + 1 < inputData.length) {
      // Linear interpolation
      outputData[i] = inputData[index] * (1 - fraction) + inputData[index + 1] * fraction;
    } else {
      outputData[i] = inputData[index] || 0;
    }
  }
  
  return outputData;
}
