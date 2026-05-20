import { Chord, SongMetadata, ChordData } from '../types/data';
import { validateChordData as validateContractChordData, normalizeChords } from '@chord-overlay-maker/chord-contract';

/**
 * Data export utilities for the chord editor.
 * Handles serialization and validation of edited chord data.
 */

/**
 * Validates chord data before export
 * @param chords - Array of chords to validate
 * @param metadata - Song metadata to validate
 * @returns Validation result with any errors
 */
export const validateChordData = (
  chords: Chord[], 
  metadata: SongMetadata | null
): { isValid: boolean; errors: string[] } => {
  const contractData: ChordData = {
    chords: normalizeChords(chords),
    ...(metadata ? { metadata } : {}),
  };
  const result = validateContractChordData(contractData);
  const errors = result.errors.map((error) => `${error.field}: ${error.message}`);

  const timeMap = new Map<string, number>();
  chords.forEach((chord, index) => {
    const roundedTime = Math.round(chord.time * 10) / 10;
    const key = roundedTime.toString();
    
    if (timeMap.has(key)) {
      const otherIndex = timeMap.get(key);
      if (otherIndex !== undefined) {
        errors.push(`Chords at positions ${otherIndex + 1} and ${index + 1} have similar times (${roundedTime}s)`);
      }
    } else {
      timeMap.set(key, index);
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Sorts chords by time and removes duplicates
 * @param chords - Array of chords to process
 * @returns Processed chord array
 */
export const processChords = (chords: Chord[]): Chord[] => {
  return normalizeChords(chords);
};

/**
 * Exports chord data as JSON
 * @param chords - Array of chords to export
 * @param metadata - Song metadata to include
 * @returns Formatted JSON string
 */
export const exportChordDataAsJson = (
  chords: Chord[], 
  metadata: SongMetadata | null
): string => {
  const processedChords = processChords(chords);
  
  const exportData: ChordData = {
    chords: processedChords
  };
  
  // Only include metadata if it has meaningful data
  if (metadata && Object.values(metadata).some(value => value !== undefined && value !== '')) {
    exportData.metadata = metadata;
  }
  
  return JSON.stringify(exportData, null, 2);
};

/**
 * Downloads a file with the given content
 * @param content - File content
 * @param filename - Name of the file to download
 * @param mimeType - MIME type of the file
 */
export const downloadFile = (
  content: string, 
  filename: string, 
  mimeType = 'application/json'
): void => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up the URL object
  URL.revokeObjectURL(url);
};

/**
 * Generates a filename for chord data export
 * @param metadata - Song metadata to use for naming
 * @returns Generated filename
 */
export const generateExportFilename = (metadata: SongMetadata | null): string => {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  
  if (metadata?.songName) {
    const sanitized = metadata.songName
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .toLowerCase();
    return `${sanitized}-chords.json`;
  }
  
  return `chord-data-${timestamp}.json`;
};
