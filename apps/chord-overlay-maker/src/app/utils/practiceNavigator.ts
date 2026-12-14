import type { Chord } from '../types/data';
import { chordHarmony, fretPitch, standardTuning } from './fretboard';

export function navigatorPlayheadX(frameWidth: number) {
  return Math.min(frameWidth / 2, Math.max(144, frameWidth * 0.22));
}

export function navigatorScrollSpeed(frameWidth: number) {
  return Math.max(68, frameWidth / 6.2);
}

export function navigatorChart(chart: readonly Chord[]) {
  const chordsByTime = new Map(chart.filter(chord => chord.name.trim()).map(chord => [chord.time, chord]));
  return [...chordsByTime.values()].sort((a, b) => a.time - b.time);
}

export type NavigatorMode = 'connect' | 'roots' | 'triads';

export const navigatorRegisters = [
  { label: 'Open', firstFret: 0 },
  { label: 'Low', firstFret: 1 },
  { label: 'Middle', firstFret: 5 },
  { label: 'Upper', firstFret: 12 },
] as const;

export const navigatorPositionWidth = 5;

type Position = { string: number; fret: number; midi: number; pitch: number };
export type PracticeNote = Position & { time: number; target: boolean; chord?: string };

type PracticeOptions = {
  chart: readonly Chord[];
  scale: ReadonlyMap<number, string>;
  firstFret: number;
  mode: NavigatorMode;
  duration: number;
  beats?: readonly number[];
  stringGroup?: number;
};

export type NavigatorPositionChange = { time: number; firstFret: number };

const wholeNeckFrets = [0, 4, 8, 12, 16, 20];
const positionSeconds = 30;
const shiftRest = 0.65;

export function buildWholeNeckRoute(chart: readonly Chord[], duration: number, beats: readonly number[] = []) {
  const maxStep = Math.max(0, Math.min(wholeNeckFrets.length - 1,
    Math.floor((Math.floor(duration / positionSeconds) - 1) / 2)));
  const ascent = wholeNeckFrets.slice(0, maxStep + 1);
  const route = [...ascent, ...ascent.slice(0, -1).reverse()];
  const chordChanges = navigatorChart(chart).filter(chord => chordHarmony(chord.name).root !== undefined);
  const nearest = (times: readonly number[], target: number, tolerance: number) =>
    times.reduce<number | undefined>((best, time) =>
      time < duration && Math.abs(time - target) <= tolerance &&
      (best === undefined || Math.abs(time - target) < Math.abs(best - target)) ? time : best, undefined);
  const chordTimes = chordChanges.map(({ time }) => time);

  return route.map((firstFret, index): NavigatorPositionChange => {
    if (index === 0) return { firstFret, time: 0 };
    const target = index * positionSeconds;
    return { firstFret, time: nearest(chordTimes, target, 3) ?? nearest(beats, target, 1) ?? target };
  });
}

export function buildWholeNeckLine(options: Omit<PracticeOptions, 'firstFret'>, route: readonly NavigatorPositionChange[]) {
  return route.flatMap(({ firstFret, time }, index) => {
    const nextShift = route[index + 1]?.time;
    const duration = nextShift === undefined ? options.duration : nextShift - shiftRest;
    return buildPracticeLine({
      ...options,
      chart: options.chart.filter(chord => chord.time >= time && chord.time < duration),
      firstFret,
      duration,
    });
  });
}

function movement(from: Position, to: Position) {
  return Math.abs(from.midi - to.midi)
    + Math.abs(from.string - to.string) * 0.75
    + Math.abs(from.fret - to.fret) * 0.25;
}

function bestPosition(positions: Position[], score: (position: Position) => number) {
  return positions.reduce<Position | undefined>((best, position) =>
    !best || score(position) < score(best) ? position : best, undefined);
}

function placePickup(preferred: number, minimum: number, maximum: number, beats: readonly number[]) {
  let closest = Math.min(maximum, Math.max(minimum, preferred));
  let distance = 0.13;
  for (const beat of beats) {
    if (beat > maximum) break;
    if (beat >= minimum && Math.abs(beat - preferred) < distance) {
      closest = beat;
      distance = Math.abs(beat - preferred);
    }
  }
  return closest;
}

export function buildPracticeLine({ chart, scale, firstFret, mode, duration, beats = [], stringGroup }: PracticeOptions) {
  const notes: PracticeNote[] = [];
  const positions = standardTuning.flatMap(({ midi }, string) =>
    stringGroup !== undefined && (string < stringGroup || string > stringGroup + 2) ? []
      : Array.from({ length: navigatorPositionWidth }, (_, offset) => {
        const fret = firstFret + offset;
        return { string, fret, midi: midi + fret, pitch: fretPitch(string, fret) };
      })
  );
  const chords = navigatorChart(chart).filter(({ time }) => time >= 0 && time < duration);
  const beatGrid = [...beats].sort((a, b) => a - b);
  const connecting = positions.filter(position => scale.has(position.pitch));

  let previous: Position | undefined;
  const anchors = chords.map((chord, index) => {
    const harmony = chordHarmony(chord.name);
    const tones = mode === 'connect' ? harmony.triad ?? [harmony.root] : [harmony.root];
    const preferred = tones[index % tones.length];
    const prior = previous;
    const position = bestPosition(positions.filter(note => tones.includes(note.pitch)), note =>
      (prior ? movement(prior, note) : Math.abs(note.midi - (55 + firstFret)))
      + (note.pitch === preferred ? 0 : 3)
    );
    previous = position;
    return { ...chord, harmony, position };
  });

  for (const [index, chord] of anchors.entries()) {
    if (!chord.position) continue;
    notes.push({ ...chord.position, time: chord.time, target: true, chord: chord.name });
    const next = anchors[index + 1];
    const end = next?.time ?? duration;
    const span = end - chord.time;
    if (mode === 'roots' || span < 0.56) continue;

    if (mode === 'triads' && chord.harmony.triad) {
      let from = chord.position;
      for (const [step, pitch] of chord.harmony.triad.slice(1).entries()) {
        const prior = from;
        const note = bestPosition(positions.filter(position => position.pitch === pitch), position => movement(prior, position));
        if (note) {
          notes.push({ ...note, time: chord.time + span * (step + 1) / 3, target: true });
          from = note;
        }
      }
    } else if (mode === 'connect' && next?.position) {
      const destination = next.position;
      // Leave space after the opening idea, then answer with a later pickup.
      const fractions = index % 2 === 0 ? [0.35] : span >= 1.35 ? [0.58, 0.82] : [0.72];
      let from = chord.position;
      let lastTime = chord.time;
      for (const fraction of fractions) {
        const prior = from;
        const desiredMidi = chord.position.midi + (destination.midi - chord.position.midi) * fraction;
        const note = bestPosition(connecting.filter(position =>
          position.midi !== prior.midi && position.midi !== destination.midi &&
          Math.abs(position.midi - prior.midi) <= 7 && Math.abs(position.midi - destination.midi) <= 7
        ), position =>
          Math.abs(position.midi - desiredMidi) * 2 + movement(prior, position) + movement(position, destination)
        );
        if (note) {
          const time = placePickup(chord.time + span * fraction, lastTime + 0.19, end - 0.19, beatGrid);
          notes.push({ ...note, time, target: false });
          from = note;
          lastTime = time;
        }
      }
    }
  }
  return notes;
}
