import type { ChordData, SongStudy } from '../types/data';
import { bassChart, readBassDraft, suggestBass } from './bassFingering';
import { decodeChart } from './validation';

export type TrackNote = SongStudy['notes'][number];
export type BassRevision = { original: SongStudy; current: SongStudy };

export function checkTrack(study: SongStudy, duration: number): SongStudy {
  if (study.instrument !== 'bass') throw Error('Choose a four-string bass study.');
  if (!study.notes.length) return study;
  if (study.notes.some(n => n.time + n.duration > duration + 1e-6)) {
    throw Error('A note ends beyond the recording.');
  }
  decodeChart({ chords: [{ name: 'N.C.', time: 0 }], study });
  return study;
}

export function startTrack(base: ChordData, duration: number, draft?: unknown): BassRevision {
  let study = base.study;
  if (draft !== undefined) {
    const notes = readBassDraft(draft);
    study = bassChart(notes, suggestBass(notes, new Map(), duration), new Set(), base).study;
  }
  const original = checkTrack(study?.instrument === 'bass' ? study : {
    instrument: 'bass', beats: study?.beats ?? [],
    sections: study?.sections ?? [{ time: 0, cue: 'Bass line' }], notes: [],
  }, duration);
  return { original, current: original };
}

export function reviseTrack(study: SongStudy, duration: number, remove: TrackNote | undefined, ...add: TrackNote[]) {
  if (add.some(n => !Number.isInteger(n.fret) || n.fret < 0 || n.fret > 24)) {
    throw Error('Choose a whole fret from 0 to 24.');
  }
  const notes = study.notes.filter(n => n !== remove).concat(add).sort((a, b) => a.time - b.time);
  return checkTrack({ ...study, notes }, duration);
}

export function repeatPhrase(study: SongStudy, duration: number, start: number, end: number) {
  const phrase = study.notes.filter(n => n.time < end && n.time + n.duration > start + 1e-6);
  if (!phrase.length || phrase.some(n => n.time < start || n.time + n.duration > end + 1e-6)) {
    throw Error('Set A and B around whole notes, including any rests.');
  }
  const width = end - start;
  if (end + width > duration + 1e-6 || study.notes.some(n => n.time >= end && n.time < end + width - 1e-6)) {
    throw Error('Leave an empty loop length after B for the repeat.');
  }
  return reviseTrack(study, duration, undefined, ...phrase.map(n => ({ ...n, time: n.time + width })));
}
