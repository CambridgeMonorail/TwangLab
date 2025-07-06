/**
 * Chord detection integration utilities for file handling
 * Handles the logic for detecting when to trigger automatic chord detection
 */

import { isAudioFile, getAudioFileAcceptString } from './audio-processing';

/**
 * Check if a filename has a video file extension
 */
export function hasVideoExtension(fileName: string): boolean {
  return /\.(mp4|webm|mov|ogg|avi|mkv)$/i.test(fileName);
}

/**
 * Check if a video file is an audio-containing file that can be processed for chord detection
 */
export function isVideoFileForChordDetection(file: File): boolean {
  // Check if it's a video file that contains audio
  const videoMimeTypes = [
    'video/mp4',
    'video/webm', 
    'video/ogg',
    'video/mov',
    'video/quicktime',
    'video/avi',
    'video/mkv'
  ];
  
  const hasVideoMimeType = videoMimeTypes.some(type => file.type === type || file.type.startsWith(type + ';'));
  const hasVideoExtension = /\.(mp4|webm|mov|ogg|avi|mkv)$/i.test(file.name);
  
  return hasVideoMimeType || hasVideoExtension;
}

/**
 * Check if file is suitable for chord detection (either audio or video with audio)
 */
export function isFileForChordDetection(file: File): boolean {
  return isAudioFile(file) || isVideoFileForChordDetection(file);
}

/**
 * Generate potential JSON sibling filenames for a given video/audio file
 * 
 * @param fileName - Original file name
 * @returns Array of possible JSON file names to look for
 */
export function generatePotentialJsonFilenames(fileName: string): string[] {
  const baseName = fileName.replace(/\.[^/.]+$/, ''); // Remove extension
  
  return [
    `${baseName}.json`,
    `${baseName}-chords.json`,
    `${baseName}_chords.json`,
    `${baseName} chords.json`,
    `${fileName}.json` // Sometimes people add .json to the full filename
  ];
}

/**
 * Check if a JSON file exists among the selected files
 * This would be used when implementing drag-and-drop functionality
 * 
 * @param files - FileList or File array to search through
 * @param videoFileName - Name of the video file to match against
 * @returns Found JSON file or null
 */
export function findSiblingJsonFileInList(files: FileList | File[], videoFileName: string): File | null {
  const potentialNames = generatePotentialJsonFilenames(videoFileName);
  const fileArray = Array.from(files);
  
  // Look for exact matches first
  for (const potentialName of potentialNames) {
    const found = fileArray.find(file => file.name.toLowerCase() === potentialName.toLowerCase());
    if (found && (found.type === 'application/json' || found.name.endsWith('.json'))) {
      return found;
    }
  }
  
  // Look for any JSON file if no exact match
  const anyJsonFile = fileArray.find(file => 
    file.type === 'application/json' || file.name.toLowerCase().endsWith('.json')
  );
  
  return anyJsonFile || null;
}

/**
 * Attempt to find a sibling JSON file for a given video/audio file
 * In the browser environment, this is limited since we can't access the file system directly
 * This is a placeholder that always returns null, but could be enhanced with File System Access API
 * 
 * @param file - The video/audio file
 * @returns Promise that resolves to a JSON file or null
 */
export async function findSiblingJsonFile(file: File): Promise<File | null> {
  // In a browser environment, we can't access sibling files from the file system
  // This would require the File System Access API and user permission
  // For now, we'll return null and rely on the user to select JSON files manually
  console.log('🔍 Sibling JSON file detection not yet implemented for single file uploads');
  console.log('📁 Looking for potential names:', generatePotentialJsonFilenames(file.name));
  
  // Future enhancement: Use File System Access API if available
  // if ('showDirectoryPicker' in window) {
  //   // Implementation would go here
  // }
  
  return null;
}

/**
 * Get the accept string for video files that can be used for chord detection
 */
export function getVideoFileAcceptString(): string {
  return 'video/mp4,video/webm,video/ogg,video/mov,video/quicktime,video/*';
}

/**
 * Get combined accept string for files that can be used for chord detection
 */
export function getChordDetectionFileAcceptString(): string {
  return `${getVideoFileAcceptString()},${getAudioFileAcceptString()}`;
}

/**
 * Determine if chord detection should be triggered based on file upload
 * 
 * @param videoFile - The uploaded video/audio file
 * @param hasExistingJson - Whether a JSON file was also provided
 * @returns true if chord detection should be triggered
 */
export function shouldTriggerChordDetection(videoFile: File, hasExistingJson: boolean): boolean {
  // Only trigger if we have a suitable file and no existing JSON
  return isFileForChordDetection(videoFile) && !hasExistingJson;
}

/**
 * Create a user-friendly message about chord detection availability
 * 
 * @param file - The file being checked
 * @returns Message explaining chord detection status
 */
export function getChordDetectionMessage(file: File): string {
  if (isFileForChordDetection(file)) {
    return `🎵 This ${file.type.startsWith('video/') ? 'video' : 'audio'} file can be analyzed for automatic chord detection!`;
  }
  
  return 'Note: Automatic chord detection is only available for video and audio files.';
}

/**
 * Extract file information for logging and debugging
 */
export function getFileInfo(file: File): Record<string, unknown> {
  return {
    name: file.name,
    type: file.type,
    size: file.size,
    lastModified: file.lastModified,
    isVideoForChordDetection: isVideoFileForChordDetection(file),
    isAudioForChordDetection: isAudioFile(file),
    canDetectChords: isFileForChordDetection(file)
  };
}
