import { navigatorHarmony, studyKey, studyPositions } from './navigatorHarmony';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodeChart } from './validation';
import { createTabPainter, studyScrollSeconds } from './tabPainter';
import { navigatorPlayheadX } from './practiceNavigator';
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

  it('keeps the white line at the playhead until release, even after the fret scrolls away', () => {
    // Sample the white sustain just behind the playhead at export dimensions.
    const playhead = navigatorPlayheadX(1920) - 77;
    let held = false;
    let rowY = 0;
    const noop = () => undefined;
    const canvas = {
      beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, fill: noop, strokeRect: noop, fillText: noop,
      measureText: () => ({ width: 20 }),
      clearRect() { held = false; },
      fillStyle: '',
      fillRect(x: number, y: number, width: number, height: number) {
        if (this.fillStyle === '#f8fafc' && x < playhead - 30 && x + width >= playhead &&
          Math.abs(y - rowY) < 1 && height < 8) held = true;
      },
    };
    const draw = createTabPainter(canvas as unknown as CanvasRenderingContext2D, studyLine(study), study.beats, true, study);
    const hasSustain = (time: number, string = 4) => {
      // Export tab geometry in pixels, measured from the high E string.
      rowY = 92 + (string - 1) * 76;
      draw(time, 1766, 501, playhead, 1766 / studyScrollSeconds);
      return held;
    };
    expect(hasSustain(1.35)).toBe(true);
    expect(hasSustain(1.6)).toBe(true);
    expect(hasSustain(1.97)).toBe(false);
    // The G string releases just 2 ms before the B string attack.
    expect(hasSustain(68.37, 3)).toBe(true);
    expect(hasSustain(68.374, 3)).toBe(false);
    expect(hasSustain(232)).toBe(true);
    expect(hasSustain(232.04)).toBe(false);
    expect(hasSustain(1.9)).toBe(true);
  });

  it('rejects overlapping notes at import and identifies both attacks', () => {
    const notes = [{ ...study.notes[0], duration: 5 }, ...study.notes.slice(1)];
    expect(() => decodeChart({ ...chart, study: { ...study, notes } }))
      .toThrow(/note 1 at 0\.777s overlaps note 2 at 3\.183s/i);
  });

  it('allows adjoining notes despite decimal addition rounding', () => {
    const notes = [
      { ...study.notes[0], time: 0.1, duration: 0.2 },
      { ...study.notes[1], time: 0.3 },
    ];
    expect(decodeChart({ ...chart, study: { ...study, notes } }).study?.notes).toEqual(notes);
  });

  it('rejects malformed or disordered study data', () => {
    for (const change of [{ beats: null }, { beats: [2, 1] }, { sections: [] },
      { notes: [{ ...study.notes[0], string: 0 }] }, { notes: [{ ...study.notes[0], duration: 0 }] }]) {
      expect(() => decodeChart({ ...chart, study: { ...study, ...change } })).toThrow(/song study/i);
    }
  });
});

describe('four-string bass', () => {
  const input = JSON.parse(readFileSync(resolve(__dirname, '../../../../../docs/fixtures/bass-crossing.json'), 'utf8'));
  const bass = decodeChart(input).study;
  if (!bass) throw new Error('Missing bass study');

  it('round trips Bass Crossing at sounding pitch, low string first internally', () => {
    expect(bass).toEqual(input.study);
    expect(studyLine(bass).map(n => [n.string, n.midi])).toEqual([
      [0, 28], [1, 35], [2, 38], [2, 40], [3, 43], [2, 38], [1, 35],
    ]);
    const notes = [4, 3, 2, 1].map((string, time) => ({ ...bass.notes[0], string, time }));
    expect(studyLine({ ...bass, notes }).map(n => n.midi)).toEqual([28, 33, 38, 43]);
    const upper = decodeChart({ ...input, study: { ...bass, notes: [{ ...notes[3], fret: 24 }] } });
    expect(upper.study && studyLine(upper.study)[0].midi).toBe(67);
  });

  it.each([[0, 0], [5, 0], [6, 1], [1, 25], [4, -1], [3, 1.5]])('rejects string %i fret %f', (string, fret) => {
    const notes = [{ ...bass.notes[0], string, fret }];
    expect(() => decodeChart({ ...input, study: { ...bass, notes } })).toThrow(/note at position 1/);
  });

  it('rejects unknown instruments and preserves implicit guitar behaviour', () => {
    expect(() => decodeChart({ ...input, study: { ...bass, instrument: 'banjo' } })).toThrow(/instrument/);
    expect(studyLine({ ...study, instrument: 'guitar' })).toEqual(studyLine(study));
  });
});
