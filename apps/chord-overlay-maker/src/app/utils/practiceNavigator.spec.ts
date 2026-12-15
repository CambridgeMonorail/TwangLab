import { describe, expect, it } from 'vitest';
import { chordHarmony, pentatonic } from './fretboard';
import { buildPracticeLine, buildWholeNeckLine, buildWholeNeckRoute, navigatorRegisters } from './practiceNavigator';

const chart = [
  { name: 'F', time: 0 },
  { name: 'G/B', time: 2 },
  { name: 'N.C.', time: 4 },
  { name: 'C', time: 5 },
];
const scale = pentatonic(0, 'major');
const options = { chart, scale, firstFret: 0, duration: 6, beats: [1, 1.5, 2, 3, 4, 5] };

describe('Navigator practice lines', () => {
  it.each(navigatorRegisters)('generates playable targets in the $label position', ({ firstFret }) => {
    const notes = buildPracticeLine({ ...options, mode: 'connect', firstFret, stringGroup: 3 });
    const targets = notes.filter(note => note.target);
    expect(targets.map(note => note.time)).toEqual([0, 2, 5]);
    for (const note of notes) {
      expect(note.fret).toBeGreaterThanOrEqual(firstFret);
      expect(note.fret).toBeLessThanOrEqual(firstFret + 4);
      expect(note.string).toBeGreaterThanOrEqual(3);
    }
    for (const note of targets) {
      expect(chordHarmony(note.chord).triad).toContain(note.pitch);
    }
  });

  it('places playable chord targets on the changes and connects them with scale notes', () => {
    const notes = buildPracticeLine({ ...options, mode: 'connect' });
    expect(notes).toEqual(buildPracticeLine({ ...options, mode: 'connect' }));
    const targets = notes.filter(note => note.target);
    expect(targets.map(note => note.time)).toEqual([0, 2, 5]);
    for (const target of targets) {
      expect(chordHarmony(target.chord).triad).toContain(target.pitch);
    }
    const connectors = notes.filter(note => !note.target);
    expect(connectors.map(note => note.time)).toEqual([0.7]);
    expect(connectors.every(note => scale.has(note.pitch))).toBe(true);
    expect(notes.every(note => note.fret >= 0 && note.fret <= 4)).toBe(true);
    expect(notes[0].pitch).toBe(5);
    expect(scale.has(notes[0].pitch)).toBe(false);
    expect(notes.some(note => note.time >= 4 && note.time < 5)).toBe(false);
  });

  it('leaves space after the opening pickup and answers with two later pickups', () => {
    const notes = buildPracticeLine({
      ...options, mode: 'connect', beats: [0.75, 3.2, 3.6],
      chart: [{ name: 'F', time: 0 }, { name: 'G', time: 2 }, { name: 'C', time: 4 }],
    });
    expect(notes.filter(note => !note.target).map(note => note.time)).toEqual([0.75, 3.2, 3.6]);
  });

  it('places optional offbeats halfway between local beats and leaves anchors untouched', () => {
    const line = {
      ...options, mode: 'connect' as const, beats: [0, 0.52, 1.04, 1.5, 2, 2.5, 3, 3.46, 4],
      chart: [{ name: 'F', time: 0 }, { name: 'G', time: 2 }, { name: 'C', time: 4 }],
    };
    const original = buildPracticeLine(line);
    const offbeatLine = buildPracticeLine({ ...line, offbeats: true });
    expect(offbeatLine.filter(note => note.target)).toEqual(original.filter(note => note.target));
    expect(offbeatLine.map(note => note.midi)).toEqual(original.map(note => note.midi));
    expect(offbeatLine.filter(note => !note.target).map(note => note.time)).toEqual([0.78, 3.23, 3.73]);
    const fallback = buildPracticeLine({ ...line, beats: [], offbeats: true });
    expect(fallback.filter(note => !note.target).map(note => note.time)).toEqual([0.75, 3.25, 3.75]);
  });

  it.each([5, 12])('resolves C to the third of G outside the pentatonic scale in position %i', firstFret => {
    const notes = buildPracticeLine({
      chart: ['Am', 'F', 'C', 'G'].map((name, index) => ({ name, time: index * 2 })),
      scale: pentatonic(9, 'minor'), firstFret, mode: 'connect', duration: 8,
    });
    const [approach, ending] = notes.slice(-2);
    expect(approach.pitch).toBe(0);
    expect(approach.target).toBe(false);
    expect(ending.pitch).toBe(11);
    expect(ending.midi - approach.midi).toBe(-1);
    expect(ending.time).toBe(6);
    expect(notes.every(note => note.fret >= firstFret && note.fret <= firstFret + 4)).toBe(true);
  });

  it('offers root and triad patterns within the selected position and strings', () => {
    const roots = buildPracticeLine({ ...options, mode: 'roots', firstFret: 5 });
    expect(roots.map(note => [note.time, note.pitch])).toEqual([[0, 5], [2, 7], [5, 0]]);
    expect(roots.every(note => note.fret >= 5 && note.fret <= 9)).toBe(true);

    const triads = buildPracticeLine({ ...options, mode: 'triads', stringGroup: 3 });
    const firstVoicing = triads.filter(note => note.time < 2);
    expect(firstVoicing.map(note => note.pitch)).toEqual([5, 9, 0]);
    expect(triads.every(note => note.string >= 3 && note.target)).toBe(true);
  });

  it('rests on rapid changes', () => {
    const notes = buildPracticeLine({
      ...options, mode: 'connect', duration: 0.8,
      chart: [{ name: 'F', time: 0 }, { name: 'G', time: 0.2 }],
    });
    expect(notes.map(note => [note.time, note.chord])).toEqual([[0, 'F'], [0.2, 'G']]);
  });
});

describe('Whole-neck Navigator route', () => {
  it('echoes the Bluesman opening idea after the first shift with a different chord-tone ending', () => {
    const chart = [
      { name: 'Bbm', time: 0 }, { name: 'Bbm/F', time: 7.686 },
      { name: 'Bbm', time: 8.986 }, { name: 'Bbm/C#', time: 10.31 },
      { name: 'D#m', time: 11.633 }, { name: 'D#m/Bb', time: 12.957 },
      { name: 'D#m', time: 14.28 }, { name: 'Bbm', time: 16.927 },
      { name: 'Fm7', time: 22.245 }, { name: 'D#m', time: 24.915 },
      { name: 'Bbm', time: 27.562 }, { name: 'D#m', time: 32.926 },
    ];
    const route = [{ firstFret: 0, time: 0 }, { firstFret: 4, time: 27.562 }];
    const notes = buildWholeNeckLine({
      chart, scale: pentatonic(10, 'minor'), duration: 35, mode: 'connect',
    }, route);
    const answer = notes.filter(note => note.time >= 27.562 && note.time < 32.926);
    const original = notes.filter(note => note.time <= 24.915).slice(-3);
    expect(original.map(note => note.midi)).toEqual([60, 65, 66]);
    expect(answer.map(note => note.midi)).toEqual([65, 70, 65]);
    expect(answer.map(note => note.target)).toEqual([true, false, true]);
    for (const [index, note] of answer.entries()) {
      expect(note.time - answer[0].time).toBeCloseTo(original[index].time - original[0].time);
      expect(note.fret).toBeGreaterThanOrEqual(4);
      expect(note.fret).toBeLessThanOrEqual(8);
    }
    expect(chordHarmony('Bbm').triad).toContain(answer[2].pitch);
    expect(notes.find(note => note.time === 32.926)?.chord).toBe('D#m');
  });

  it('climbs to the 24th fret and returns to open position on a six-minute track', () => {
    const route = buildWholeNeckRoute([], 367);
    expect(route.map(change => change.firstFret)).toEqual([0, 4, 8, 12, 16, 20, 16, 12, 8, 4, 0]);
    expect(route.map(change => change.time)).toEqual([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300]);
  });

  it('favours nearby chord changes, then beats, and shortens the ascent on a shorter track', () => {
    const route = buildWholeNeckRoute([{ name: 'Dm', time: 31 }], 100, [30, 59.5]);
    expect(route).toEqual([
      { firstFret: 0, time: 0 }, { firstFret: 4, time: 31 }, { firstFret: 0, time: 59.5 },
    ]);
  });

  it('maps notes within each range and leaves space before a shift', () => {
    const chart = [{ name: 'C', time: 29 }, { name: 'F', time: 29.75 }, { name: 'G', time: 30 }];
    const route = [{ firstFret: 0, time: 0 }, { firstFret: 8, time: 30 }];
    const notes = buildWholeNeckLine({ chart, scale, mode: 'connect', duration: 40 }, route);
    expect(notes.map(({ time }) => time)).toEqual([29, 30]);
    expect(notes[0].fret).toBeLessThanOrEqual(4);
    expect(notes[1].fret).toBeGreaterThanOrEqual(8);
    expect(notes[1].fret).toBeLessThanOrEqual(12);
  });
});
