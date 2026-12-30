import { afterEach, vi } from 'vitest';
import { watchMediaFrames } from './mediaFrames';
import { createRenderer } from './offlineStudy';
import { navigatorPlayheadX } from './practiceNavigator';
import { studyCue, studyLine } from './songStudy';
import { createTabPainter, studyScrollSeconds } from './tabPainter';

// Compare drawing commands in tab-local coordinates, before video compression.
function capture() {
  const marks: unknown[] = [];
  const prompts: string[] = [];
  const outlineEdges: number[] = [];
  const noop = () => undefined;
  const context = {
    fillStyle: '',
    beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop, fill: noop,
    rect: noop, roundRect: noop, clip: noop, translate: noop, save: noop, restore: noop,
    measureText: () => ({ width: 20 }),
    clearRect() { marks.length = 0; },
    lineWidth: 1,
    strokeRect(x: number, y: number, width: number, height: number) {
      marks.push(['outline', x, y, width, height]);
      outlineEdges.push(y + height + this.lineWidth / 2);
    },
    fillRect(...args: number[]) {
      // The export composites the stage background behind the live transparent tab.
      if (this.fillStyle !== '#101929') marks.push([this.fillStyle, ...args]);
    },
    fillText(text: string, ...args: number[]) {
      if (/^(Now|Next) · String/.test(text)) prompts.push(text);
      marks.push([text, ...args]);
    },
  };
  return { context: context as unknown as CanvasRenderingContext2D, marks, prompts, outlineEdges };
}

afterEach(() => vi.restoreAllMocks());

it.each([0, 59, 60, 61])('matches live tab and prompts across a %i ms rest', gap => {
  const chords = [{ name: 'Am', time: 0 }];
  const attack = 4 + gap / 1000;
  for (const beats of [[], [0, 1, 2, 3, 4]]) {
    const study = {
      beats, sections: [{ time: 0, cue: 'Hold' }],
      notes: [
        { time: 0, duration: 4, string: 2, fret: 5, target: true },
        { time: attack, duration: 1, string: 1, fret: 4, target: false },
      ],
    };
    const notes = studyLine(study);
    const live = capture();
    const draw = createTabPainter(live.context, notes, beats, true, study);
    const movie = capture();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(movie.context);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
    const renderer = createRenderer({ chords, study }, 6, 'Test');
    const media = document.createElement('audio');
    const stop = watchMediaFrames(media, time => {
      draw(time, 1766, 501, navigatorPlayheadX(1920) - 77, 1766 / studyScrollSeconds);
    });
    for (const rate of [0.5, 0.75, 1]) {
      media.playbackRate = rate;
      // Seek backwards into the off-screen sustain, then play through the release.
      for (const time of [attack, 3, 3 + rate, 3.999, 4, attack - 0.001, attack, 5.1]) {
        media.currentTime = time;
        media.dispatchEvent(new Event('seeked'));
        movie.prompts.length = 0;
        renderer.frame(time);
        expect(movie.marks).toEqual(live.marks);
        const { note, sounding } = studyCue(study, chords, notes, time);
        expect(sounding).toBe(time < 4 || (time >= attack && time < attack + 1));
        expect(movie.prompts).toEqual(note
          ? [`${sounding ? 'Now' : 'Next'} · String ${6 - note.string} · Fret ${note.fret}`]
          : []);
      }
    }
    stop();
  }
});

it('shows G D A E in order with the low E attack on the bottom line in preview and video', () => {
  const study = {
    instrument: 'bass' as const, beats: [], sections: [{ time: 0, cue: 'Cross' }],
    notes: [{ time: 0, duration: 1, string: 4, fret: 0, target: true }],
  };
  const live = capture();
  const draw = createTabPainter(live.context, studyLine(study), [], true, study);
  draw(0, 1766, 501, navigatorPlayheadX(1920) - 77, 1766 / studyScrollSeconds);
  const movie = capture();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(movie.context);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
  createRenderer({ chords: [{ name: 'Em', time: 0 }], study }, 2, 'Test').frame(0);
  expect(movie.marks).toEqual(live.marks);
  expect(movie.prompts).toEqual(['Now · String 4 · Fret 0']);
  const unit = 1766 / 540;
  expect(live.marks).toContainEqual(['#fbbf24', expect.any(Number), expect.any(Number), 24 * unit, 22 * unit]);
  // Include the outside half of the active note's stroke in the canvas bounds.
  for (const [width, height] of [[1766, 501], [1031, 292], [330, 94]]) {
    const preview = capture();
    createTabPainter(preview.context, studyLine(study), [], true, study)(
      0, width, height, width / 5, width / studyScrollSeconds);
    expect(preview.outlineEdges).toHaveLength(1);
    expect(preview.outlineEdges[0]).toBeLessThan(height);
  }
  const labels = live.marks.filter((m): m is unknown[] => Array.isArray(m) && m[1] === 6 * unit && m.length === 3);
  expect(labels.map(m => m[0])).toEqual(['G', 'D', 'A', 'E']);
  expect(live.marks).toContainEqual(['0', expect.any(Number), labels[3][2], expect.any(Number)]);
});

it.each(['guitar', 'bass'] as const)('keeps %s timing cues without sounding highlights on player turns', instrument => {
  const study = {
    instrument, beats: [0, 1, 2], sections: [{ time: 0, cue: 'Repeat' }],
    notes: [0, 2].map(time => ({ time, duration: 1, string: 1, fret: 3, target: true })),
  };
  const movie = capture();
  const text = vi.spyOn(movie.context, 'fillText');
  const strokes: unknown[] = [];
  vi.spyOn(movie.context, 'stroke').mockImplementation(() => { strokes.push(movie.context.strokeStyle); });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(movie.context);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
  const chart = { chords: [{ name: 'Em', time: 0 }], study };
  const muted = createRenderer(chart, 3, 'Repeat', false);
  const guided = createRenderer(chart, 3, 'Repeat', true);
  for (const time of [0, 0.25, 0.9, 1, 1.5, 2, 0]) {
    const active = time < 1 || time === 2;
    for (const renderer of [muted, guided]) {
      text.mockClear();
      strokes.length = movie.outlineEdges.length = 0;
      renderer.frame(time);
      const silent = renderer === muted;
      const labels = text.mock.calls.map(call => call[0]);
      expect(labels.includes('Your turn')).toBe(silent);
      expect(labels).toContain((active ? silent ? 'Play' : 'Now' : 'Next') + ' · String 1 · Fret 3');
      expect(strokes.includes('#f5f8ff')).toBe(active && !silent);
      expect(movie.outlineEdges.length).toBe(active && !silent && time !== 0.9 ? 1 : 0);
      // The written duration remains visible even after the number scrolls off.
      if (active) expect(movie.marks).toContainEqual([
        silent ? '#fbbf24' : '#f8fafc', expect.any(Number), expect.any(Number),
        expect.any(Number), (silent ? 1 : 2) * (1766 / 540),
      ]);
    }
  }
});
