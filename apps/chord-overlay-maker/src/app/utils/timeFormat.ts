/**
 * Time formatting utilities for the chord editor.
 * Handles conversion between seconds and mm:ss.ms format.
 */

/**
 * Converts seconds to mm:ss.ms format
 * @param seconds - Time in seconds (can have decimal places)
 * @returns Formatted time string (e.g., "03:45.250")
 */
export const formatTimeToString = (seconds: number): string => {
  const totalMs = Math.round(seconds * 1000);
  const minutes = Math.floor(totalMs / 60000);
  const remainingMs = totalMs % 60000;
  const secs = Math.floor(remainingMs / 1000);
  const ms = remainingMs % 1000;

  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
};

/**
 * Parses mm:ss.ms format string to seconds
 * @param timeString - Time string in format mm:ss.ms
 * @returns Time in seconds or null if invalid format
 */
export const parseTimeString = (timeString: string): number | null => {
  // Match format: mm:ss.ms or mm:ss
  const match = timeString.match(/^(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?$/);
  
  if (!match) return null;

  const minutes = parseInt(match[1], 10);
  const seconds = parseInt(match[2], 10);
  const milliseconds = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) : 0;

  // Validate ranges
  if (seconds >= 60 || milliseconds >= 1000) return null;

  return minutes * 60 + seconds + milliseconds / 1000;
};

/**
 * Validates time string format
 * @param timeString - Time string to validate
 * @returns True if format is valid
 */
export const isValidTimeFormat = (timeString: string): boolean => {
  return parseTimeString(timeString) !== null;
};

/**
 * Formats seconds to a shorter display format (mm:ss)
 * @param seconds - Time in seconds
 * @returns Formatted time string (e.g., "3:45")
 */
export const formatTimeShort = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};
