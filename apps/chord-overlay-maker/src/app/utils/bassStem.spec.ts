import { expect, it } from 'vitest';
import { transcribeStem } from './bassStem';
import { startTrack } from './bassTrack';

it.each([8000, 44100, 48000])('keeps repeats and rests, flags a slide and a muted attack at %i Hz', rate => {
  const left = new Float32Array(rate * 3);
  let phase = 0;
  for (let i = 0; i < left.length; i++) {
    const t = i / rate;
    const pitch = t < 0.8 ? 28 : t < 1.5 ? 33 : t < 1.8 ? 33 + 12 * (t - 1.5) / 0.3 : 45;
    phase += 2 * Math.PI * 440 * 2 ** ((pitch - 69) / 12) / rate;
    if ((t >= 0.1 && t < 0.4) || (t >= 0.45 && t < 0.75) || (t >= 1 && t < 2.1)) {
      left[i] = 0.45 * Math.sin(phase) + 0.2 * Math.sin(phase * 2);
    }
    if (t >= 2.4 && t < 2.43) left[i] = Math.sin(i * i) * 0.25;
  }
  const { notes, review } = transcribeStem({ left, right: left, rate });
  expect(notes.map(n => n.pitch)).toEqual([28, 28, 33, 45]);
  notes.forEach((n, i) => {
    expect(Math.abs(n.time - [0.1, 0.45, 1, 1.8][i])).toBeLessThan(0.02);
    expect(Math.abs(n.duration - [0.3, 0.3, 0.5, 0.3][i])).toBeLessThan(0.02);
  });
  expect(review.some(t => t >= 1.5 && t < 1.8)).toBe(true);
  expect(review.some(t => Math.abs(t - 2.4) < 0.02)).toBe(true);
  const revision = startTrack({ chords: [] }, 3, notes);
  expect(revision.current.notes[0]).toMatchObject({ string: 4, fret: 0 });
});

it.each([0, 440, 36])('does not fold silence or out-of-range signals into bass at %i Hz', hz => {
  const left = Float32Array.from({ length: 8000 }, (_, i) => Math.sin(2 * Math.PI * hz * i / 8000));
  expect(transcribeStem({ left, right: left, rate: 8000 }).notes).toEqual([]);
});
