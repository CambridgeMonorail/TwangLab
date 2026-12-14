import { get as getChord } from '@tonaljs/chord';

export const standardTuning = [
  { name: 'E2', midi: 40 }, { name: 'A2', midi: 45 }, { name: 'D3', midi: 50 },
  { name: 'G3', midi: 55 }, { name: 'B3', midi: 59 }, { name: 'E4', midi: 64 },
];

export const noteNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const naturalPitches: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchClass = (midi: number) => ((midi % 12) + 12) % 12;

function parsePitch(note: string) {
  const match = /^([A-G])([#♯b♭]*)$/.exec(note);
  if (!match) return undefined;
  const [, letter, accidental] = match;
  const alteration = [...accidental].reduce((sum, sign) => sum + ('#♯'.includes(sign) ? 1 : -1), 0);
  return pitchClass(naturalPitches[letter] + alteration);
}

export type ScaleQuality = 'major' | 'minor';

export function pentatonic(tonic: number, quality: ScaleQuality) {
  const degrees = quality === 'major'
    ? [[0, '1'], [2, '2'], [4, '3'], [7, '5'], [9, '6']] as const
    : [[0, '1'], [3, '♭3'], [5, '4'], [7, '5'], [10, '♭7']] as const;
  return new Map(degrees.map(([offset, degree]) => [pitchClass(tonic + offset), degree]));
}

export function scaleFromKey(key?: string): { tonic: number; quality: ScaleQuality } {
  const match = /^([A-G][#♯b♭]*)\s*(m|min|minor|maj|major)?$/i.exec(key?.trim() ?? '');
  return {
    tonic: match ? parsePitch(match[1][0].toUpperCase() + match[1].slice(1)) ?? 0 : 0,
    quality: /^(m|min|minor)$/i.test(match?.[2] ?? '') ? 'minor' : 'major',
  };
}

export function chordHarmony(symbol?: string) {
  const normalized = (symbol ?? '').trim().replace(/♭/g, 'b').replace(/♯/g, '#')
    .replace(/\s*\/\s*/g, '/').replace(/ø7?/g, 'm7b5');
  const chord = getChord(normalized);
  const root = parsePitch(chord.tonic ?? '');
  const tones = new Map<number, { name: string; role: string }>();
  const triad: (number | undefined)[] = [root, undefined, undefined];

  chord.notes.forEach((note, index) => {
    const pitch = parsePitch(note);
    if (pitch === undefined) return;
    const interval = chord.intervals[index];
    const degree = Number.parseInt(interval, 10);
    const simpleDegree = degree > 0 ? (degree - 1) % 7 + 1 : undefined;
    const role = pitch === root ? 'Root' : simpleDegree === 3 ? 'Third' : simpleDegree === 5 ? 'Fifth'
      : degree < 0 ? 'Slash bass' : interval;
    tones.set(pitch, { name: note.replace(/b/g, '♭').replace(/#/g, '♯'), role });
    // A compound extension such as an eleventh cannot stand in for the third.
    if (simpleDegree === 3 && (degree === 3 || degree === 10)) triad[1] = pitch;
    if (simpleDegree === 5 && (degree === 5 || degree === 12)) triad[2] = pitch;
  });

  const [first, third, fifth] = triad;
  return {
    root,
    tones,
    triad: first !== undefined && third !== undefined && fifth !== undefined
      ? [first, third, fifth] as const
      : undefined,
  };
}

export function fretPitch(string: number, fret: number) {
  return pitchClass(standardTuning[string].midi + fret);
}

const cagedShapes = {
  C: { root: 0, frets: [null, 3, 2, 0, 1, 0] },
  A: { root: 9, frets: [null, 0, 2, 2, 2, 0] },
  G: { root: 7, frets: [3, 2, 0, 0, 0, 3] },
  E: { root: 4, frets: [0, 2, 2, 1, 0, 0] },
  D: { root: 2, frets: [null, null, 0, 2, 3, 2] },
};

export const cagedShapeNames = ['C', 'A', 'G', 'E', 'D'] as const;
export type CagedShape = typeof cagedShapeNames[number];

export function cagedVoicing(majorTonic: number, shape: CagedShape) {
  const { root, frets } = cagedShapes[shape];
  const offset = pitchClass(majorTonic - root);
  return frets.map(fret => fret === null ? null : fret + offset);
}

export function triadVoicings(
  triad: readonly number[],
  firstString: number,
  inversion: number,
  startFret: number,
  endFret: number,
) {
  const voicings: number[][] = [];
  for (let fret = startFret; fret <= endFret; fret++) {
    if (fretPitch(firstString, fret) !== triad[inversion]) continue;
    const bassMidi = standardTuning[firstString].midi + fret;
    const middleMidi = bassMidi + pitchClass(triad[(inversion + 1) % 3] - triad[inversion]);
    const trebleMidi = middleMidi + pitchClass(triad[(inversion + 2) % 3] - triad[(inversion + 1) % 3]);
    const frets = [fret, middleMidi - standardTuning[firstString + 1].midi, trebleMidi - standardTuning[firstString + 2].midi];
    if (frets.every(value => value >= startFret && value <= endFret) && Math.max(...frets) - Math.min(...frets) <= 4) {
      voicings.push(frets);
    }
  }
  return voicings;
}
