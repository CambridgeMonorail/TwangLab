import { expect, it } from 'vitest';
import { buildTurnaround } from './turnaround';

const chart = [{ name: 'Am7', time: 7 }, { name: 'E7', time: 9 }, { name: 'Am', time: 11 }];

it('returns through the pentatonic box when the final bar has room', () => {
  const phrase = buildTurnaround(chart, 20);
  expect(phrase?.notes.slice(-5).map(n => [n.time, n.string, n.fret, n.midi])).toEqual([
    [11, 5, 5, 69], [11.75, 4, 8, 67], [12, 4, 5, 64], [12.25, 3, 5, 60], [12.5, 2, 7, 57],
  ]);
  expect(phrase?.loop).toEqual({ start: 7, end: 13, enabled: true });
});

it('uses nearby beats without shifting the destination', () => {
  const phrase = buildTurnaround(chart, 12, [7.55, 10.05, 11.04]);
  if (!phrase) throw new Error('Expected a playable turnaround');
  expect(phrase.notes.map(n => n.time)).toEqual([7, 7.55, 7.775, 8, 9, 9.5, 10.05, 11]);
  expect(phrase.loop.end).toBe(12);
});

it('needs a real change with room to resolve and the Am7 lead-in', () => {
  expect(buildTurnaround(chart.slice(1), 13)).toBeUndefined();
  expect(buildTurnaround(chart.slice(0, 2), 13)).toBeUndefined();
  expect(buildTurnaround(chart, 11)).toBeUndefined();
  expect(buildTurnaround([{ name: 'Em7', time: 1 }, chart[2]], 13)).toBeUndefined();
});

it('picks the fifth-position box and E triad with a rest before the shift', () => {
  const phrase = buildTurnaround(chart, 20);
  if (!phrase) throw new Error('Expected a playable turnaround');
  expect(phrase.notes.slice(0, 8).map(n => [n.time, n.string, n.fret, n.midi])).toEqual([
    [7, 2, 7, 57], [7.5, 3, 5, 60], [7.75, 3, 7, 62], [8, 4, 5, 64],
    [9, 3, 9, 64], [9.5, 4, 9, 68], [10, 5, 7, 71], [11, 5, 5, 69],
  ]);
  expect(phrase.rests).toEqual([{ time: 8.5, end: 9 }]);
  expect(phrase.notes.every(n => n.sustain && n.sustain > 0)).toBe(true);
  expect(buildTurnaround(chart.slice(1), 20)).toBeUndefined();
  const sync = buildTurnaround(chart, 20, [7.54], 'Offbeat');
  if (!sync) throw new Error('Expected a playable turnaround');
  expect(sync.notes[0].time).toBeCloseTo(7.27);
  expect(sync.notes[3].sustain).toBeGreaterThan(phrase.notes[3].sustain ?? 0);
  expect(sync.notes[7].time).toBe(11);
});
