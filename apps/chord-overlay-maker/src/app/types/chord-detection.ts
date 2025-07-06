/**
 * Types for chord detection functionality
 */

/**
 * Interface for messages sent to the chord detection worker
 */
export interface ChordWorkerMessage {
  pcm: Float32Array;
  sampleRate: number;
}

/**
 * Interface for chord detection results
 */
export interface ChordResult {
  name: string;
  time: number;
}

/**
 * Interface for worker response (either success or error)
 */
export interface ChordWorkerResponse {
  error?: string;
}

/**
 * Type for successful chord detection response
 */
export type ChordDetectionSuccess = ChordResult[];

/**
 * Type for error response from worker
 */
export type ChordDetectionError = ChordWorkerResponse & { error: string };

/**
 * Union type for all possible worker responses
 */
export type ChordWorkerResult = ChordDetectionSuccess | ChordDetectionError;

/**
 * Type guard to check if worker response is an error
 */
export function isChordDetectionError(
  result: ChordWorkerResult
): result is ChordDetectionError {
  return Array.isArray(result) === false && 'error' in result;
}

/**
 * Type guard to check if worker response is successful
 */
export function isChordDetectionSuccess(
  result: ChordWorkerResult
): result is ChordDetectionSuccess {
  return Array.isArray(result);
}
