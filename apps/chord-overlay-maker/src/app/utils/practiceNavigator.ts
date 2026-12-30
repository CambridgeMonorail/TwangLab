import type { Chord } from '../types/data';
import { chordHarmony, fretPitch, standardTuning } from './fretboard';

export function navigatorPlayheadX(frameWidth: number) {
  return Math.min(frameWidth / 2, Math.max(144, frameWidth * 0.22));
}

export function navigatorScrollSpeed(frameWidth: number) {
  return Math.max(68, frameWidth / 6.2);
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
export type PracticeNote = Position & { time: number; target: boolean; chord?: string; sustain?: number; motion?: { kind: '/' | 'b'; to: number } };

type PracticeOptions = {
  chart: readonly Chord[];
  scale: ReadonlyMap<number, string>;
  firstFret: number;
  mode: NavigatorMode;
  duration: number;
  beats?: readonly number[];
  stringGroup?: number;
  offbeats?: boolean;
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
  const chordChanges = chart.filter(chord => chordHarmony(chord.name).root !== undefined);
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
  let previous: PracticeNote[] = [];
  return route.flatMap(({ firstFret, time }, index) => {
    const nextShift = route[index + 1]?.time;
    const duration = nextShift === undefined ? options.duration : nextShift - shiftRest;
    const chart = options.chart.filter(chord => chord.time >= time && chord.time < duration);
    const notes = buildPracticeLine({
      ...options,
      chart,
      firstFret,
      duration,
    });
    const varied = options.mode === 'connect' && index > 0
      ? varyOpeningPhrase(previous, notes, chart, { ...options, firstFret, duration }, firstFret - route[index - 1].firstFret)
      : notes;
    previous = varied;
    return varied;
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

function practicePositions(firstFret: number, stringGroup?: number): Position[] {
  return standardTuning.flatMap(({ midi }, string) =>
    stringGroup !== undefined && (string < stringGroup || string > stringGroup + 2) ? []
      : Array.from({ length: navigatorPositionWidth }, (_, offset) => {
        const fret = firstFret + offset;
        return { string, fret, midi: midi + fret, pitch: fretPitch(string, fret) };
      })
  );
}

function varyOpeningPhrase(
  previous: readonly PracticeNote[], notes: PracticeNote[], chart: readonly Chord[],
  { firstFret, stringGroup, scale, duration }: PracticeOptions, fretShift: number,
) {
  if (!chart.length || previous.length < 3 || !notes.length) return notes;
  const positions = practicePositions(firstFret, stringGroup);
  const chord = chart[0];
  const { triad, root } = chordHarmony(chord.name);
  const chordPositions = positions.filter(position => (triad ?? [root]).includes(position.pitch));
  const endOfChord = chart[1]?.time ?? duration;

  // Find a recent three-note idea ending on a target and replay its rhythm and first interval.
  for (let index = previous.length - 1; index >= 2; index--) {
    const [start, pickup, end] = previous.slice(index - 2, index + 1);
    if (start.time < chord.time - 12) break;
    if (!end.target || pickup.target) continue;
    const pickupTime = chord.time + (pickup.time - start.time);
    const endTime = chord.time + (end.time - start.time);
    if (endTime > endOfChord - 0.19) continue;

    const openingInterval = pickup.midi - start.midi;
    const endingInterval = end.midi - pickup.midi;
    let best: { score: number; variation: PracticeNote[] } | undefined;
    for (const first of chordPositions) {
      const middle = bestPosition(positions.filter(position =>
        position.midi === first.midi + openingInterval && scale.has(position.pitch)
      ), position => movement(first, position));
      if (!middle) continue;

      const last = bestPosition(chordPositions.filter(position =>
        position.midi !== middle.midi && Math.abs(position.midi - middle.midi) <= 7 &&
        position.midi - middle.midi !== endingInterval
      ), position => movement(middle, position));
      if (!last) continue;
      const score = Math.abs(first.midi - (start.midi + fretShift)) +
        movement(first, middle) + movement(middle, last);
      if (!best || score < best.score) {
        best = { score, variation: [
          { ...first, time: chord.time, target: true, chord: chord.name },
          { ...middle, time: pickupTime, target: false },
          { ...last, time: endTime, target: true },
        ] };
      }
    }
    if (best) return [...best.variation, ...notes.filter(note => note.time >= endTime + 0.19)];
  }
  return notes;
}

export function buildPracticeLine({ chart, scale, firstFret, mode, duration, beats = [], stringGroup, offbeats }: PracticeOptions) {
  const notes: PracticeNote[] = [];
  const positions = practicePositions(firstFret, stringGroup);
  const chords = chart.filter(({ time }) => time >= 0 && time < duration);
  const beatGrid = [...beats].sort((a, b) => a - b);
  const pickupGrid = offbeats
    ? beatGrid.slice(1).map((beat, i) => (beatGrid[i] + beat) / 2)
    : beatGrid;
  const connecting = positions.filter(position => scale.has(position.pitch));

  let previous: Position | undefined;
  const anchors = chords.map((chord, index) => {
    const harmony = chordHarmony(chord.name);
    const tones = mode === 'connect' ? harmony.triad ?? [harmony.root] : [harmony.root];
    const preferred = tones[index % tones.length];
    const prior = previous;
    const third = harmony.triad?.[1];
    // Aim for the third at the end of every other short phrase when the move is playable.
    const aimForThird = mode === 'connect' && index % 2 === 1 && prior &&
      chord.time - chords[index - 1].time >= 0.56;
    const destination = aimForThird && bestPosition(positions.filter(note =>
      note.pitch === third && Math.abs(note.midi - prior.midi) <= 7
    ), note => movement(prior, note));
    const position = destination || bestPosition(positions.filter(note => tones.includes(note.pitch)), note =>
      (prior ? movement(prior, note) : Math.abs(note.midi - (55 + firstFret)))
      + (note.pitch === preferred ? 0 : 3)
    );
    previous = position;
    return { ...chord, harmony, position, aimsForThird: Boolean(destination) };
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
      // Keep pitch selection identical. Without a nearby beat pair use a four-beat subdivision.
      const timing = offbeats ? (fractions.length === 2 ? [0.625, 0.875] : [index % 2 ? 0.875 : 0.375]) : fractions;
      let from = chord.position;
      let lastTime = chord.time;
      for (const [step, fraction] of fractions.entries()) {
        const prior = from;
        const desiredMidi = chord.position.midi + (destination.midi - chord.position.midi) * fraction;
        const candidates = connecting.filter(position =>
          position.midi !== prior.midi && position.midi !== destination.midi &&
          Math.abs(position.midi - prior.midi) <= 7 && Math.abs(position.midi - destination.midi) <= 7
        );
        const approaches = next.aimsForThird && step === fractions.length - 1
          ? candidates.filter(position => Math.abs(position.midi - destination.midi) === 1) : [];
        const note = bestPosition(approaches.length ? approaches : candidates, position =>
          Math.abs(position.midi - desiredMidi) * 2 + movement(prior, position) + movement(position, destination)
        );
        if (note) {
          const time = placePickup(chord.time + span * timing[step], lastTime + 0.19, end - 0.19, pickupGrid);
          notes.push({ ...note, time, target: false });
          from = note;
          lastTime = time;
        }
      }
    }
  }
  return notes;
}
