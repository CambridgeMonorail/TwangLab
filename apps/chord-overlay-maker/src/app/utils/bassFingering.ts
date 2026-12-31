import { studyInstrument } from './instruments';
import type { ChordData } from '../types/data';
import { decodeChart } from './validation';

export type PitchedNote = { pitch: number; time: number; duration: number; technique?: string };
type Position = { string: number; fret: number };
const tuning = studyInstrument('bass').tuning;

export function bassPositions(pitch: number): Position[] {
  if (!Number.isInteger(pitch)) return [];
  return tuning.map(({ midi }, index) => ({ string: tuning.length - index, fret: pitch - midi }))
    .filter(p => p.fret >= 0 && p.fret <= 24).reverse();
}

export function readBassDraft(input: unknown): PitchedNote[] {
  if (!input || typeof input !== 'object' || !('kind' in input) || input.kind !== 'bass-midi-draft' ||
      !('notes' in input) || !Array.isArray(input.notes) || !input.notes.length || input.notes.length > 50000) {
    throw Error('Choose a saved bass MIDI draft with 1–50,000 notes.');
  }
  return input.notes.map((note, i) => {
    if (!note || !Number.isInteger(note.pitch) || !Number.isFinite(note.time) ||
        !Number.isFinite(note.duration) || note.duration <= 0) throw Error('Invalid draft note ' + (i + 1));
    return { pitch: note.pitch, time: note.time, duration: note.duration,
      technique: typeof note.technique === 'string' ? note.technique : undefined };
  });
}

function movement(a: Position, b: Position, gap: number) {
  // Open strings free the fretting hand. A rest leaves time to reposition.
  const shift = a.fret && b.fret ? Math.abs(a.fret - b.fret) : 0;
  const crossing = Math.abs(a.string - b.string);
  return (shift + 4 * Math.max(0, shift - 3) + 2 * crossing + crossing ** 2) * (gap >= 0.4 ? 0.2 : 1);
}

type Candidate = Position & { before: number; after: number; previous: number };
const cost = (p: Position) => p.fret * 0.8 + Math.max(0, p.fret - 12);
type Locks = ReadonlyMap<number, number>;

// Each layer contains at most four positions. Both passes exclude locks only
// when leaving a layer, so even alternatives to a lock get a full path score.
export function suggestBass(notes: readonly PitchedNote[], locks: Locks, duration: number) {
  if (!notes.length) throw Error('Select a phrase first.');
  const rows = notes.map(({ time, pitch, duration: hold }, i) => {
    const previous = notes[i - 1];
    const label = 'Note ' + (i + 1);
    if (!Number.isFinite(time) || time < 0 || !Number.isFinite(hold) || hold <= 0 || time + hold > duration + 1e-6) {
      throw Error(label + ' needs a valid attack and release inside the recording.');
    }
    if (previous && (time <= previous.time || time < previous.time + previous.duration - 1e-6)) {
      throw Error(label + ' overlaps or precedes its neighbour. Resolve the part before choosing frets.');
    }
    const positions = bassPositions(pitch);
    if (!positions.length) throw Error(label + ' is outside the four-string range (MIDI 28–67). Check the octave.');
    if (locks.has(i) && !positions.some(p => p.string === locks.get(i))) throw Error(label + ' has an invalid lock.');
    return positions.map(p => ({ ...p, before: 0, after: 0, previous: -1 }));
  });
  function allowed(i: number, p: Position) {
    return !locks.has(i) || locks.get(i) === p.string;
  }
  function gap(i: number) {
    return notes[i].time - notes[i - 1].time - notes[i - 1].duration;
  }
  for (let i = 1; i < rows.length; i++) {
    for (const p of rows[i]) {
      p.before = Infinity;
      rows[i - 1].forEach((q, j) => {
        if (!allowed(i - 1, q)) return;
        const score = q.before + cost(q) + movement(q, p, gap(i));
        if (score < p.before) {
          p.before = score;
          p.previous = j;
        }
      });
    }
  }
  const score = (p: Candidate) => p.before + cost(p) + p.after;
  const last = rows.length - 1;
  let chosen = rows[last].filter(p => allowed(last, p)).sort((a, b) => score(a) - score(b))[0];
  const path: Candidate[] = [];
  for (let i = last; i >= 0; i--) {
    if (i < last) {
      const next = rows[i + 1].filter(p => allowed(i + 1, p));
      for (const p of rows[i]) {
        p.after = Math.min(...next.map(q => movement(p, q, gap(i + 1)) + cost(q) + q.after));
      }
      chosen = rows[i][chosen.previous];
    }
    path[i] = chosen;
  }
  return path.map((p, i) => {
    const checks: string[] = [];
    const previous = path[i - 1];
    if (notes[i].technique) checks.push('Review ' + notes[i].technique);
    if (notes[i].duration < 0.08) checks.push('Check short attack');
    if (previous && gap(i) < 0.4) {
      if (p.fret && previous.fret && Math.abs(p.fret - previous.fret) > 3) checks.push('Check shift');
      if (Math.abs(p.string - previous.string) > 1) checks.push('Check string skip');
    }
    const position = ({ string, fret }: Position) => ({ string, fret });
    return { ...position(p), checks, alternatives: rows[i].sort((a, b) => score(a) - score(b)).map(position) };
  });
}

export function bassChart(notes: readonly PitchedNote[], positions: readonly Position[],
  targets: ReadonlySet<number>, base: ChordData) {
  return decodeChart({
    metadata: base.metadata,
    chords: base.chords.length ? base.chords : [{ name: 'N.C.', time: 0 }],
    study: {
      instrument: 'bass', beats: base.study?.beats ?? [],
      sections: base.study?.sections ?? [{ time: 0, cue: 'Bass line' }],
      notes: notes.map(({ time, duration }, i) => ({
        time, duration, string: positions[i].string, fret: positions[i].fret, target: targets.has(i),
      })),
    },
  });
}
