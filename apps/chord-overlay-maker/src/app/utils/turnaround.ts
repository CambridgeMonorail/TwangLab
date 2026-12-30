import type { Chord } from '../types/data';
import { standardTuning } from './fretboard';
import type { PracticeNote } from './practiceNavigator';

function note(time: number, string: number, fret: number, chord?: string, sustain?: number): PracticeNote {
  const midi = standardTuning[string].midi + fret;
  return { time, string, fret, midi, pitch: midi % 12, target: !!chord, chord, sustain };
}

// Prefer a nearby detected beat, keeping the chord boundaries authoritative.
function pulse(start: number, end: number, index: number, beats: readonly number[]) {
  const quarter = (end - start) / 4;
  const ideal = start + index * quarter;
  return beats.find(time => Math.abs(time - ideal) <= quarter * 0.2) ?? ideal;
}

export const variations = ['Picked', 'Offbeat', 'Slide', 'Bend'] as const;
export type Variation = typeof variations[number];

export function buildTurnaround(chart: readonly Chord[], duration: number, beats: readonly number[] = [],
  variation: Variation = 'Picked') {
  const minor = (name?: string) => name === 'Am7' || name === 'Am';
  for (const [i, chord] of chart.entries()) {
    const arrival = chart[i + 1];
    if (chord.name !== 'E7' || !minor(arrival?.name)) continue;
    const previous = chart[i - 1];
    const landing = arrival.time;
    const bar = landing - chord.time;
    const end = Math.min(duration, chart[i + 2]?.time ?? Infinity, landing + bar);
    if (previous?.name !== 'Am7' || chord.time - previous.time < 1.6 || bar < 1.6 || end - landing < 0.6) continue;
    const start = Math.max(previous.time, chord.time - bar * 1.05);
    const grid = (from: number, to: number) => [0, 1, 2, 3].map(n => pulse(from, to, n, beats));
    const pickup = grid(start, chord.time);
    const dominant = grid(chord.time, landing);
    const [one, two, three, four] = pickup;
    const andTwo = (two + three) / 2;
    const syncopated = variation === 'Offbeat';
    const resolution = grid(landing, end);
    const [, second, third, fourth] = resolution;
    // Hold A for a beat and a half before returning through the box.
    // Keep at least a quarter second between the descending eighths.
    const descend = Math.min(third - second, fourth - third, end - fourth) >= 0.5;
    const descent = (second + third) / 2;
    const notes: PracticeNote[] = [
      note(syncopated ? (one + two) / 2 : one, 2, 7, 'A', (two - one) * (syncopated ? 0.4 : 0.8)),
      ...(variation === 'Slide'
        ? [{ ...note(two, 3, 5, 'C → D', (three - two) * 0.94), motion: { kind: '/' as const, to: 7 } }]
        : [note(two, 3, 5, 'C', (andTwo - two) * 0.8),
          ...(variation === 'Bend' ? [] : [note(andTwo, 3, 7, undefined, (three - andTwo) * 0.8)])]),
      variation === 'Bend'
        ? { ...note(andTwo, 3, 7, 'D → E', four - andTwo), motion: { kind: 'b', to: 9 } }
        : note(three, 4, 5, 'E', (four - three) * (syncopated ? 1.4 : 0.9)),
      note(dominant[0], 3, 9, 'E', (dominant[1] - dominant[0]) * 0.8),
      note(dominant[1], 4, 9, 'G♯', (dominant[2] - dominant[1]) * 0.8),
      note(dominant[2], 5, 7, 'B', (landing - dominant[2]) * 0.8),
      note(landing, 5, 5, 'A', descend ? (descent - landing) * 0.9 : (end - landing) * 0.8),
      ...(descend ? [
        note(descent, 4, 8, 'G', (third - descent) * 0.9),
        note(third, 4, 5, 'E', (fourth - third) * 0.45),
        note((third + fourth) / 2, 3, 5, 'C', (fourth - third) * 0.45),
        note(fourth, 2, 7, 'A', (end - fourth) * 0.7),
      ] : []),
    ];
    const rests = [
      ...(syncopated ? [{ time: one, end: notes[0].time }] : []),
      { time: syncopated ? four + (four - three) * 0.4 : four, end: chord.time },
    ];
    return { notes, variation, descend, rests, dominant: chord.time, loop: { start, end, enabled: true }, landing, destination: arrival.name,
      beats: [...pickup, ...dominant, ...resolution] };
  }
  return undefined;
}

export type Turnaround = NonNullable<ReturnType<typeof buildTurnaround>>;
