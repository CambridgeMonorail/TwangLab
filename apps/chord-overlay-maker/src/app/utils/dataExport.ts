import type { SongMetadata } from '../types/data';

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
