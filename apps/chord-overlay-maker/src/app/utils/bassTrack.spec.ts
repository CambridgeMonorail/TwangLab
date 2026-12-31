import { expect, it } from 'vitest';
import { prepareStudy } from './offlineStudy';
import { repeatPhrase, reviseTrack, startTrack } from './bassTrack';

const chords = [{ name: 'N.C.', time: 0 }];
const blank = startTrack({ chords }, 4).current;
const note = { time: 0.25, duration: 0.5, string: 4, fret: 5, target: true };
const first = reviseTrack(blank, 4, undefined, note);

it('repeats the whole loop with rests and refuses partial or occupied copies', () => {
  const twice = repeatPhrase(first, 4, 0, 2);
  expect(twice.notes).toEqual([note, { ...note, time: 2.25 }]);
  expect(() => repeatPhrase(twice, 4, 0, 2)).toThrow(/empty/);
  expect(() => repeatPhrase(first, 4, 0, 0.6)).toThrow(/whole/);
  expect(() => repeatPhrase(first, 3, 0, 2)).toThrow(/empty/);
});

it('rejects invalid edits without modifying earlier versions', () => {
  for (const change of [{ fret: 25 }, { fret: 2.5 }, { string: 5 }, { time: -1 }, { duration: 4 }]) {
    expect(() => reviseTrack(first, 4, note, { ...note, ...change })).toThrow();
  }
  expect(() => reviseTrack(first, 4, undefined, { ...note, time: 0.6 })).toThrow(/overlap/);
  expect(reviseTrack(first, 4, note)).toEqual(blank);
  expect(first.notes).toEqual([note]);
});

it('keeps aligned suggestions separate from edits through reopening and rendering', () => {
  const { original } = startTrack({ chords }, 4, { kind: 'bass-midi-draft',
    notes: [{ pitch: 33, time: 1, duration: 0.25 }] });
  const study = reviseTrack(original, 4, original.notes[0], note);
  expect(original.notes[0].time).toBe(1);
  const saved = JSON.parse(JSON.stringify({ chords, study }));
  expect(startTrack(saved, 4).original.notes).toEqual([note]);
  expect(prepareStudy(saved, 4).study).toEqual(study);
});
