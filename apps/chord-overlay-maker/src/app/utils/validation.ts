import { BPM_CONSTRAINTS, isValidBPM, STRING_CONSTRAINTS } from '../constants/metadata';
import { studyInstrument } from './instruments';
import type { Chord, ChordData, SongMetadata, SongStudy } from '../types/data';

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

function readStudy(data: unknown): SongStudy {
  if (!isRecord(data) || !Array.isArray(data.notes) || !data.notes.length ||
      !Array.isArray(data.sections) || !data.sections.length || !Array.isArray(data.beats)) {
    throw new Error('Song study requires notes, sections and a beats array');
  }
  const { instrument } = data;
  if (instrument !== undefined && instrument !== 'guitar' && instrument !== 'bass') {
    throw new Error('Invalid study.instrument. Choose guitar or bass.');
  }
  const { tuning } = studyInstrument(instrument);
  function orderedTime(time: unknown, previous: number, label: string) {
    if (typeof time !== 'number' || !Number.isFinite(time) || time < 0 || time <= previous) {
      throw new Error('Song study ' + label + ' times must be non-negative and increasing');
    }
    return time;
  }
  let last = -1;
  const beats = data.beats.map(time => (last = orderedTime(time, last, 'beat')));
  last = -1;
  const sections = data.sections.map(section => {
    if (!isRecord(section) || typeof section.cue !== 'string' || !section.cue.trim() || section.cue.length > 32) {
      throw new Error('Song study cues must have 1–32 characters');
    }
    last = orderedTime(section.time, last, 'section');
    return { time: last, cue: section.cue };
  });
  last = -1;
  const notes = data.notes.map((note, index) => {
    if (!isRecord(note) || typeof note.string !== 'number' || !Number.isInteger(note.string) ||
        note.string < 1 || note.string > tuning.length || typeof note.fret !== 'number' || !Number.isInteger(note.fret) ||
        note.fret < 0 || note.fret > 24 || typeof note.duration !== 'number' ||
        !Number.isFinite(note.duration) || note.duration <= 0 || typeof note.target !== 'boolean') {
      throw new Error('Invalid song study note at position ' + (index + 1));
    }
    last = orderedTime(note.time, last, 'note');
    return { time: last, string: note.string, fret: note.fret, duration: note.duration, target: note.target };
  });
  for (let i = 1; i < notes.length; i++) {
    const previous = notes[i - 1];
    const next = notes[i];
    // Preserve the exporter's microsecond tolerance for decimal timestamps.
    if (previous.time + previous.duration > next.time + 1e-6) {
      throw new Error(`Song study note ${i} at ${previous.time}s overlaps note ${i + 1} at ${next.time}s`);
    }
  }
  return { ...(instrument && { instrument }), beats, sections, notes };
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
  const chart: ChordData = Object.keys(metadata).length ? { chords, metadata } : { chords };
  if (data.study !== undefined) {
    try {
      chart.study = readStudy(data.study);
    } catch (error) {
      return { isValid: false, errors: [error instanceof Error ? error.message : 'Invalid song study'] };
    }
  }
  return { isValid: true, chart, errors: [] };
}

export function decodeChart(input: unknown): ChordData {
  const result = validateChordData(input);
  if (!result.isValid) throw new Error(result.errors[0]);
  return result.chart;
}
