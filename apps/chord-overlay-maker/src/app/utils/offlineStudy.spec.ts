import { buildRenderChart } from './dataExport';
import { prepareStudy } from './offlineStudy';
import { studyCue, studyLine } from './songStudy';

const chords = [
  { time: 0, name: 'Am' },
  { time: 1, name: 'E7' },
];
const study = {
  beats: [0, 0.5, 1, 1.5],
  sections: [
    { time: 0.25, cue: 'Enter' },
    { time: 1, cue: 'Change' },
  ],
  notes: [
    { time: 0.25, duration: 0.5, string: 2, fret: 5, target: false },
    { time: 1, duration: 1, string: 1, fret: 4, target: true },
  ],
};

describe('Offline study', () => {
  it.each([
    { guideMuted: true, guideVolume: 0.55, expected: 0 },
    { guideMuted: false, guideVolume: 0, expected: 0 },
    { guideMuted: false, guideVolume: 0.554, expected: 55 },
    { guideMuted: false, guideVolume: 0.556, expected: 56 },
    { guideMuted: false, guideVolume: 1, expected: 100 },
  ])('saves $expected% for volume $guideVolume and muted=$guideMuted', ({ guideMuted, guideVolume, expected }) => {
    const chart = buildRenderChart({ chords, study, metadata: null, guideMuted, guideVolume });
    expect(JSON.parse(JSON.stringify(chart))).toEqual({ chords, study, performance: { guidePercent: expected } });
  });

  it('uses the live prompts across pickup, sustain, rest and final release', () => {
    const chart = prepareStudy({ chords, study }, 2);
    const notes = studyLine(chart.study);
    const at = (time: number) => studyCue(chart.study, chart.chords, notes, time);
    expect(at(0)).toMatchObject({ sounding: false, note: notes[0], section: 'Enter', next: 'E7' });
    expect(at(0.74)).toMatchObject({ sounding: true, note: notes[0] });
    expect(at(0.75)).toMatchObject({ sounding: false, note: notes[1] });
    expect(at(1)).toMatchObject({ sounding: true, current: 'E7', section: 'Change' });
    expect(at(2).note).toBeUndefined();
  });

  it.each([0, 4, 59, 60, 61])('honours a %i ms gap at release and on a direct seek', gap => {
    const notes = studyLine(study);
    notes[1].time = 0.75 + gap / 1000;
    const at = (time: number) => studyCue(study, chords, notes, time);
    expect(at(0.749)).toMatchObject({ sounding: true, note: notes[0] });
    expect(at(0.75)).toMatchObject({ sounding: gap === 0, note: notes[1] });
    expect(at(notes[1].time)).toMatchObject({ sounding: true, note: notes[1] });
    if (gap) expect(at(notes[1].time - 0.001)).toMatchObject({ sounding: false, note: notes[1] });
  });

  it('rejects missing or mismatched parts before encoding', () => {
    expect(() => prepareStudy({ chords }, 2)).toThrow(/written song study/);
    expect(() => prepareStudy({ chords, study }, 1)).toThrow(/Beat grid/);
    expect(() => prepareStudy({ chords, study }, 1.99)).toThrow(/truncated/);
    expect(() =>
      prepareStudy({ chords, study: { ...study, sections: [{ time: 2, cue: 'Late' }] } }, 2)
    ).toThrow(/outside/);
    const notes = [{ ...study.notes[0], duration: 0.8 }, study.notes[1]];
    expect(() => prepareStudy({ chords, study: { ...study, notes } }, 2)).toThrow(/overlap/);
  });
});
