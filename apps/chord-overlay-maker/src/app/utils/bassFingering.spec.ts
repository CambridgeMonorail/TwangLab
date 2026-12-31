import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bassChart, bassPositions, readBassDraft, suggestBass } from './bassFingering';
import { prepareStudy } from './offlineStudy';
import { studyLine } from './songStudy';
import { decodeChart } from './validation';

const crossing = decodeChart(JSON.parse(readFileSync(resolve(__dirname, '../../../../../docs/fixtures/bass-crossing.json'), 'utf8')));
if (!crossing.study) throw Error("Bass Crossing needs a study");
const notes = studyLine(crossing.study).map(n => ({ pitch: n.midi, time: n.time, duration: n.sustain ?? 0 }));
const targets = new Set([0, 1, 2, 4, 5, 6]);

it('maps bass open strings, alternate positions and both limits without octave folding', () => {
  [28, 33, 38, 43].forEach((pitch, i) => expect(bassPositions(pitch)[0]).toEqual({ string: 4 - i, fret: 0 }));
  expect(bassPositions(33)).toEqual([{ string: 3, fret: 0 }, { string: 4, fret: 5 }]);
  expect(bassPositions(67)).toEqual([{ string: 1, fret: 24 }]);
  for (const pitch of [27, 68, 35.5]) expect(bassPositions(pitch)).toEqual([]);
});

it('reproduces Bass Crossing and retains locked alternatives in the reopened offline study', () => {
  const mapped = suggestBass(notes, new Map(), 4);
  expect(bassChart(notes, mapped, targets, crossing).study).toEqual(crossing.study);
  const locks = new Map([[1, 4], [4, 2]]);
  const revised = suggestBass(notes, locks, 4);
  expect(revised[1]).toMatchObject({ string: 4, fret: 7 });
  expect(revised[4]).toMatchObject({ string: 2, fret: 5 });
  const saved = bassChart(notes, revised, targets, crossing);
  const reopened = prepareStudy(JSON.parse(JSON.stringify(saved)), 4);
  expect(reopened.study).toEqual(saved.study);
  expect(studyLine(reopened.study).map(n => n.midi)).toEqual(notes.map(n => n.pitch));
  expect(reopened.study.notes.map(n => [n.time, n.duration])).toEqual(notes.map(n => [n.time, n.duration]));
});

it('uses both neighbours to rank alternatives, flags techniques and preserves defaults', () => {
  const line = [32, 33, 32].map((pitch, i) => ({ pitch, time: i, duration: 1, technique: 'slide' }));
  const middle = suggestBass(line, new Map(), 3)[1];
  expect(middle.alternatives[0]).toEqual({ string: 4, fret: 5 });
  expect(middle.checks).toContain('Review slide');
  const saved = bassChart(line, suggestBass(line, new Map(), 3), new Set(), { chords: [] });
  expect(saved.study?.notes.every(n => !n.target)).toBe(true);
  expect(decodeChart({ ...saved, study: { ...saved.study, instrument: undefined } }).study?.instrument).toBeUndefined();
});

it('rejects malformed drafts, overlaps, wrong octaves and truncated endings', () => {
  const draft = { kind: 'bass-midi-draft', notes };
  expect(readBassDraft(draft)).toEqual(notes);
  expect(() => readBassDraft({ ...draft, notes: [{}] })).toThrow(/Invalid/);
  expect(() => suggestBass([notes[0], notes[0]], new Map(), 4)).toThrow(/overlaps/);
  expect(() => suggestBass([{ ...notes[0], pitch: 27 }], new Map(), 4)).toThrow(/octave/);
  expect(() => suggestBass(notes, new Map(), 3.8)).toThrow(/release/);
});
