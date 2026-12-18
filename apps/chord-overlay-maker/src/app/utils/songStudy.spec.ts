import { navigatorHarmony, studyKey, studyPositions } from './navigatorHarmony';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodeChart } from './validation';
import { studyLine } from './songStudy';

const fixture = resolve(__dirname, '../../../../../docs/fixtures/leave-four-open.json');
const chart = decodeChart(JSON.parse(readFileSync(fixture, 'utf8')));
if (!chart.study) throw new Error('Missing Leave Four Open study');
const study = chart.study;

describe('Leave Four Open', () => {
  it('keeps the part through a chart round trip and maps conventional string numbers', () => {
    expect(decodeChart(JSON.parse(JSON.stringify(chart)))).toEqual(chart);
    const line = studyLine(study);
    expect(line[0]).toMatchObject({ string: 2, midi: 57, fret: 7 });
    expect(line.filter(n => n.time >= 60.27 && n.time < 62.67).map(n => n.midi)).toEqual([64, 68, 71]);
    expect(line[line.length - 1]).toMatchObject({ time: 229.235, midi: 57 });
    line.slice(1).forEach((note, i) => {
      expect(line[i].time + (line[i].sustain ?? Infinity)).toBeLessThanOrEqual(note.time);
    });
  });

  it('keeps the same box through the shift and explains the changing targets', () => {
    const line = studyLine(study);
    const starts = studyPositions(line);
    for (const note of line) {
      const start = starts.get(note) ?? -5;
      expect(note.fret).toBeGreaterThanOrEqual(start);
      expect(note.fret).toBeLessThanOrEqual(start + 4);
      if (note.time >= 57.87 && note.time < 65.074) expect(start).toBe(5);
    }
    const key = studyKey(chart.chords, chart.metadata?.key);
    expect(navigatorHarmony(key, 'Am7', 'E7').hint).toBe('Shared note · E');
    expect(navigatorHarmony(key, 'E7', 'Am7').hint).toBe('G♯ and B outside pentatonic');
    expect(navigatorHarmony(key, 'Fmaj7', 'Am7').hint).toBe('Keep A and C · F → E');
    expect(navigatorHarmony(key, 'D7/F#', 'Dm7/F').hint).toBe('Keep D and A · F♯ → F');
    expect(navigatorHarmony(key, 'Asus2').now.triad).toBeUndefined();
    expect(studyKey([], undefined)).toBeUndefined();
  });

  it('rejects malformed or disordered study data', () => {
    for (const change of [{ beats: [] }, { beats: [2, 1] }, { sections: [] },
      { notes: [{ ...study.notes[0], string: 0 }] }, { notes: [{ ...study.notes[0], duration: 0 }] }]) {
      expect(() => decodeChart({ ...chart, study: { ...study, ...change } })).toThrow(/song study/i);
    }
  });
});
