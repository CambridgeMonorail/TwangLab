import {
  BPM_CONSTRAINTS,
  STRING_CONSTRAINTS,
  findKeyByDisplayName,
  isValidBPM,
  isValidGenre,
  isValidKey,
} from './constants';
import { Chord, ChordData, SongMetadata, ValidationIssue, ValidationResult } from './types';

export const validateChordData = (data: unknown): ValidationResult => {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (data === null || data === undefined) {
    errors.push({ field: 'root', message: 'Data is required' });
    return { isValid: false, errors, warnings };
  }

  if (Array.isArray(data)) {
    errors.push(...validateChords(data));
    return { isValid: errors.length === 0, errors, warnings };
  }

  if (typeof data !== 'object') {
    errors.push({ field: 'root', message: 'Data must be an object or array' });
    return { isValid: false, errors, warnings };
  }

  const objectData = data as Record<string, unknown>;
  if (!('chords' in objectData)) {
    errors.push({ field: 'chords', message: 'Chords array is required' });
  } else if (!Array.isArray(objectData.chords)) {
    errors.push({ field: 'chords', message: 'Chords must be an array' });
  } else {
    errors.push(...validateChords(objectData.chords));
  }

  if ('metadata' in objectData && objectData.metadata !== undefined) {
    if (objectData.metadata === null || typeof objectData.metadata !== 'object') {
      errors.push({ field: 'metadata', message: 'Metadata must be an object' });
    } else {
      const metadataResult = validateMetadata(objectData.metadata as Record<string, unknown>);
      errors.push(...metadataResult.errors);
      warnings.push(...metadataResult.warnings);
    }
  }

  return { isValid: errors.length === 0, errors, warnings };
};

export const parseChordData = (data: unknown): ChordData => {
  const result = validateChordData(data);
  if (!result.isValid) {
    throw new Error(formatValidationIssues(result.errors));
  }

  if (Array.isArray(data)) {
    return {
      chords: normalizeChords(data),
    };
  }

  const objectData = data as { metadata?: SongMetadata; chords: Chord[] };
  return {
    ...(objectData.metadata ? { metadata: normalizeMetadata(objectData.metadata) } : {}),
    chords: normalizeChords(objectData.chords),
  };
};

export const parseChordDataJson = (content: string): ChordData => {
  try {
    return parseChordData(JSON.parse(content));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Invalid JSON format. Please check your file syntax.');
    }
    throw error;
  }
};

export const normalizeChords = (chords: Chord[]): Chord[] =>
  [...chords]
    .filter((chord) => chord.name.trim() !== '')
    .map((chord) => ({
      name: chord.name.trim(),
      time: chord.time,
    }))
    .sort((a, b) => a.time - b.time);

export const normalizeMetadata = (metadata: SongMetadata): SongMetadata => {
  const normalized = { ...metadata };
  if (normalized.key && !isValidKey(normalized.key)) {
    const shortKey = findKeyByDisplayName(normalized.key);
    if (shortKey) {
      normalized.key = shortKey;
    }
  }
  return normalized;
};

export const formatValidationIssues = (issues: ValidationIssue[]): string =>
  issues.map((issue) => `${issue.field}: ${issue.message}`).join('; ');

const validateChords = (chords: unknown[]): ValidationIssue[] => {
  const errors: ValidationIssue[] = [];
  let previousTime = Number.NEGATIVE_INFINITY;

  chords.forEach((chord, index) => {
    if (chord === null || typeof chord !== 'object') {
      errors.push({ field: `chords[${index}]`, message: 'Chord must be an object' });
      return;
    }

    const chordObject = chord as Record<string, unknown>;
    if (typeof chordObject.name !== 'string' || chordObject.name.trim() === '') {
      errors.push({ field: `chords[${index}].name`, message: 'Chord name must be a string' });
    }

    if (typeof chordObject.time !== 'number' || !Number.isFinite(chordObject.time)) {
      errors.push({ field: `chords[${index}].time`, message: 'Chord time must be a number' });
      return;
    }

    if (chordObject.time < 0) {
      errors.push({
        field: `chords[${index}].time`,
        message: 'Chord time must be non-negative',
        value: chordObject.time,
      });
    }

    if (chordObject.time < previousTime) {
      errors.push({
        field: `chords[${index}].time`,
        message: 'Chord times must be sorted ascending',
        value: chordObject.time,
      });
    }

    previousTime = chordObject.time;
  });

  return errors;
};

const validateMetadata = (metadata: Record<string, unknown>): ValidationResult => {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  validateOptionalString(metadata.songName, 'metadata.songName', STRING_CONSTRAINTS.songName.max, errors);
  validateOptionalString(metadata.bandName, 'metadata.bandName', STRING_CONSTRAINTS.bandName.max, errors);

  if (metadata.key !== undefined) {
    if (typeof metadata.key !== 'string') {
      errors.push({ field: 'metadata.key', message: 'Key must be a string' });
    } else if (!isValidKey(metadata.key) && !findKeyByDisplayName(metadata.key)) {
      warnings.push({
        field: 'metadata.key',
        message: `Key "${metadata.key}" is not recognized`,
        value: metadata.key,
      });
    }
  }

  if (metadata.bpm !== undefined) {
    if (typeof metadata.bpm !== 'number' || !Number.isFinite(metadata.bpm)) {
      errors.push({ field: 'metadata.bpm', message: 'BPM must be a number' });
    } else if (!isValidBPM(metadata.bpm)) {
      errors.push({
        field: 'metadata.bpm',
        message: `BPM must be between ${BPM_CONSTRAINTS.min} and ${BPM_CONSTRAINTS.max}`,
        value: metadata.bpm,
      });
    }
  }

  if (metadata.genre !== undefined) {
    if (typeof metadata.genre !== 'string') {
      errors.push({ field: 'metadata.genre', message: 'Genre must be a string' });
    } else if (!isValidGenre(metadata.genre)) {
      warnings.push({
        field: 'metadata.genre',
        message: `Genre "${metadata.genre}" is not recognized`,
        value: metadata.genre,
      });
    }
  }

  return { isValid: errors.length === 0, errors, warnings };
};

const validateOptionalString = (
  value: unknown,
  field: string,
  maxLength: number,
  errors: ValidationIssue[],
): void => {
  if (value === undefined) {
    return;
  }

  if (typeof value !== 'string') {
    errors.push({ field, message: 'Value must be a string' });
    return;
  }

  if (value.length > maxLength) {
    errors.push({ field, message: `Value must be ${maxLength} characters or less`, value: value.length });
  }
};

