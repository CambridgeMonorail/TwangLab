import { BPM_CONSTRAINTS, isValidBPM, STRING_CONSTRAINTS } from '../constants/metadata';
import type { Chord, ChordData, SongMetadata } from '../types/data';

type ChartResult =
  | { isValid: true; chart: ChordData; errors: [] }
  | { isValid: false; errors: string[] };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readMetadata(value: unknown, errors: string[]): SongMetadata {
  const metadata: SongMetadata = {};
  if (!isRecord(value)) {
    errors.push('Metadata must be an object');
    return metadata;
  }
  for (const field of ['songName', 'bandName', 'genre'] as const) {
    const text = value[field];
    if (text === undefined) continue;
    const limit = field === 'genre' ? 50 : STRING_CONSTRAINTS[field].max;
    if (typeof text !== 'string' || text.length > limit) {
      errors.push(`${field} must be a string of at most ${limit} characters`);
    } else metadata[field] = text;
  }
  if (value.key !== undefined) {
    if (typeof value.key !== 'string' || !/^[A-G][#b]?\s*(major|minor|m)?$/i.test(value.key.trim())) {
      errors.push('Key must be a musical key such as C, Am or G major');
    } else metadata.key = value.key.trim();
  }
  if (value.bpm !== undefined) {
    if (typeof value.bpm !== 'number' || !isValidBPM(value.bpm)) {
      errors.push(`BPM must be between ${BPM_CONSTRAINTS.min} and ${BPM_CONSTRAINTS.max}`);
    } else metadata.bpm = value.bpm;
  }
  return metadata;
}

// Legacy files can be bare arrays or carry metadata alongside the chords.
export function validateChordData(input: unknown): ChartResult {
  const data = Array.isArray(input) ? { chords: input } : input;
  if (!isRecord(data) || !Array.isArray(data.chords)) {
    return { isValid: false, errors: ['Expected a chord array or an object with a chords array'] };
  }

  const errors: string[] = [];
  const chords: Chord[] = [];
  const positions = new Map<number, number>();
  if (!data.chords.length) errors.push('At least one chord is required');
  for (const [index, item] of data.chords.entries()) {
    const position = index + 1;
    if (!isRecord(item) || typeof item.name !== 'string' || !item.name.trim()) {
      errors.push(`Chord at position ${position} is missing a name`);
      continue;
    }
    const { time, name } = item;
    if (typeof time !== 'number' || !Number.isFinite(time) || time < 0) {
      errors.push(`Chord at position ${position} needs a finite, non-negative time`);
      continue;
    }
    const first = positions.get(time);
    if (first !== undefined) {
      errors.push(`Chords at positions ${first} and ${position} have the same time (${time}s)`);
      continue;
    }
    positions.set(time, position);
    chords.push({ name: name.trim(), time });
  }
  const metadata = readMetadata(data.metadata ?? data, errors);
  if (errors.length) return { isValid: false, errors };
  chords.sort((a, b) => a.time - b.time);
  const chart = Object.keys(metadata).length ? { chords, metadata } : { chords };
  return { isValid: true, chart, errors: [] };
}

export function decodeChart(input: unknown): ChordData {
  const result = validateChordData(input);
  if (!result.isValid) throw new Error(result.errors[0]);
  return result.chart;
}
