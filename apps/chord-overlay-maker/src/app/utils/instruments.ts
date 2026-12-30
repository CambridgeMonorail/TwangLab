import type { SongStudy } from '../types/data';

// Internal string indices start at the lowest sounding open string.
export const standardTuning = [
  { name: 'E2', midi: 40 }, { name: 'A2', midi: 45 }, { name: 'D3', midi: 50 },
  { name: 'G3', midi: 55 }, { name: 'B3', midi: 59 }, { name: 'E4', midi: 64 },
];

const bassTuning = [
  { name: 'E1', midi: 28 }, { name: 'A1', midi: 33 },
  { name: 'D2', midi: 38 }, { name: 'G2', midi: 43 },
];

const guitar = { tuning: standardTuning, title: 'Song study' };
const bass = { tuning: bassTuning, title: 'Bass study' };

export function studyInstrument(instrument: SongStudy['instrument']) {
  return instrument === 'bass' ? bass : guitar;
}

// Tab runs from the highest string down. Distinguish the two guitar Es.
export function tabLabels(tuning: typeof standardTuning) {
  return tuning.map(({ name }) => name === 'E4' ? 'e' : name[0]).reverse();
}
