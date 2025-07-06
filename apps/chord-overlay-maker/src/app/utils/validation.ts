import { 
  isValidKey, 
  isValidGenre, 
  isValidBPM, 
  findKeyByDisplayName,
  BPM_CONSTRAINTS,
  STRING_CONSTRAINTS 
} from '../constants/metadata';
import { SongMetadata } from '../types/data';

export type ValidationError = {
  field: string;
  message: string;
  value?: unknown;
};

export type ValidationResult = {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
};

/**
 * Validates chord data JSON structure and metadata constraints
 */
export const validateChordData = (data: unknown): ValidationResult => {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  if (!data) {
    errors.push({ field: 'root', message: 'Data is required' });
    return { isValid: false, errors, warnings };
  }

  // Handle simple array format
  if (Array.isArray(data)) {
    const chordErrors = validateChords(data);
    errors.push(...chordErrors);
    return { 
      isValid: errors.length === 0, 
      errors, 
      warnings 
    };
  }

  // Handle enhanced object format
  if (typeof data !== 'object') {
    errors.push({ field: 'root', message: 'Data must be an object or array' });
    return { isValid: false, errors, warnings };
  }

  const obj = data as Record<string, unknown>;

  // Validate chords array (required)
  if (!obj.chords) {
    errors.push({ field: 'chords', message: 'Chords array is required' });
  } else if (!Array.isArray(obj.chords)) {
    errors.push({ field: 'chords', message: 'Chords must be an array' });
  } else {
    const chordErrors = validateChords(obj.chords);
    errors.push(...chordErrors);
  }

  // Validate metadata (optional)
  if (obj.metadata) {
    if (typeof obj.metadata !== 'object') {
      errors.push({ field: 'metadata', message: 'Metadata must be an object' });
    } else {
      const metadataResult = validateMetadata(obj.metadata as Record<string, unknown>);
      errors.push(...metadataResult.errors);
      warnings.push(...metadataResult.warnings);
    }
  }

  return { 
    isValid: errors.length === 0, 
    errors, 
    warnings 
  };
};

/**
 * Validates an array of chord objects
 */
const validateChords = (chords: unknown[]): ValidationError[] => {
  const errors: ValidationError[] = [];

  chords.forEach((chord, index) => {
    if (typeof chord !== 'object' || !chord) {
      errors.push({ 
        field: `chords[${index}]`, 
        message: 'Chord must be an object' 
      });
      return;
    }

    const chordObj = chord as Record<string, unknown>;

    // Validate name
    if (!chordObj.name) {
      errors.push({ 
        field: `chords[${index}].name`, 
        message: 'Chord name is required' 
      });
    } else if (typeof chordObj.name !== 'string') {
      errors.push({ 
        field: `chords[${index}].name`, 
        message: 'Chord name must be a string' 
      });
    }

    // Validate time
    if (chordObj.time === undefined || chordObj.time === null) {
      errors.push({ 
        field: `chords[${index}].time`, 
        message: 'Chord time is required' 
      });
    } else if (typeof chordObj.time !== 'number') {
      errors.push({ 
        field: `chords[${index}].time`, 
        message: 'Chord time must be a number' 
      });
    } else if (chordObj.time < 0) {
      errors.push({ 
        field: `chords[${index}].time`, 
        message: 'Chord time must be non-negative',
        value: chordObj.time 
      });
    }
  });

  return errors;
};

/**
 * Validates metadata object
 */
const validateMetadata = (metadata: Record<string, unknown>): ValidationResult => {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  // Validate songName
  if (metadata.songName !== undefined) {
    if (typeof metadata.songName !== 'string') {
      errors.push({ field: 'metadata.songName', message: 'Song name must be a string' });
    } else if (metadata.songName.length > STRING_CONSTRAINTS.songName.max) {
      errors.push({ 
        field: 'metadata.songName', 
        message: `Song name must be ${STRING_CONSTRAINTS.songName.max} characters or less`,
        value: metadata.songName.length 
      });
    }
  }

  // Validate bandName
  if (metadata.bandName !== undefined) {
    if (typeof metadata.bandName !== 'string') {
      errors.push({ field: 'metadata.bandName', message: 'Band name must be a string' });
    } else if (metadata.bandName.length > STRING_CONSTRAINTS.bandName.max) {
      errors.push({ 
        field: 'metadata.bandName', 
        message: `Band name must be ${STRING_CONSTRAINTS.bandName.max} characters or less`,
        value: metadata.bandName.length 
      });
    }
  }

  // Validate key
  if (metadata.key !== undefined) {
    if (typeof metadata.key !== 'string') {
      errors.push({ field: 'metadata.key', message: 'Key must be a string' });
    } else {
      // Check if it's a valid key or can be normalized
      if (!isValidKey(metadata.key) && !findKeyByDisplayName(metadata.key)) {
        warnings.push({ 
          field: 'metadata.key', 
          message: `Key "${metadata.key}" is not recognized. Use standard notation like "C", "Am", "C major", etc.`,
          value: metadata.key 
        });
      }
    }
  }

  // Validate BPM
  if (metadata.bpm !== undefined) {
    if (typeof metadata.bpm !== 'number') {
      errors.push({ field: 'metadata.bpm', message: 'BPM must be a number' });
    } else if (!Number.isInteger(metadata.bpm)) {
      warnings.push({ 
        field: 'metadata.bpm', 
        message: 'BPM should be a whole number',
        value: metadata.bpm 
      });
    } else if (!isValidBPM(metadata.bpm)) {
      errors.push({ 
        field: 'metadata.bpm', 
        message: `BPM must be between ${BPM_CONSTRAINTS.min} and ${BPM_CONSTRAINTS.max}`,
        value: metadata.bpm 
      });
    }
  }

  // Validate genre
  if (metadata.genre !== undefined) {
    if (typeof metadata.genre !== 'string') {
      errors.push({ field: 'metadata.genre', message: 'Genre must be a string' });
    } else if (!isValidGenre(metadata.genre)) {
      warnings.push({ 
        field: 'metadata.genre', 
        message: `Genre "${metadata.genre}" is not recognized. Use one of the supported genres.`,
        value: metadata.genre 
      });
    }
  }

  return { isValid: errors.length === 0, errors, warnings };
};

/**
 * Normalizes metadata by converting display names to short forms
 */
export const normalizeMetadata = (metadata: SongMetadata): SongMetadata => {
  const normalized = { ...metadata };

  // Normalize key from display name to short form
  if (normalized.key && !isValidKey(normalized.key)) {
    const shortKey = findKeyByDisplayName(normalized.key);
    if (shortKey) {
      normalized.key = shortKey;
    }
  }

  return normalized;
};
