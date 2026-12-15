import { firstAfter } from '../utils/timeline';
import { loopWrapEvent } from '../utils/beatLoop';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  navigatorPlayheadX, navigatorPositionWidth, navigatorScrollSpeed, type NavigatorPositionChange, type PracticeNote,
} from '../utils/practiceNavigator';
import { usePlaybackSurface } from './PlaybackSurface';
import { watchMediaFrames } from '../utils/mediaFrames';
import { startNavigatorGuide } from '../utils/navigatorGuide';
import type { PracticeLoop } from '../types/state';

export type AnswerTab = 'off' | 'full' | 'targets' | 'ear';

type PracticeNavigatorProps = {
  answerTab: AnswerTab;
  notes: readonly PracticeNote[];
  beats?: readonly number[];
  firstFret: number;
  nextShift?: NavigatorPositionChange;
  currentTime: number;
  showFingerings: boolean;
  guideOutput?: GainNode;
  loop?: PracticeLoop;
};

const strings = ['e', 'B', 'G', 'D', 'A', 'E'];

export function PracticeNavigator({
  notes: line, answerTab, beats, firstFret, nextShift, currentTime, showFingerings, guideOutput, loop,
}: PracticeNavigatorProps) {
  const { media, frame: videoFrame, setNavigatorPanel } = usePlaybackSurface();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const alternating = answerTab !== 'off' && loop?.enabled;
  const [answering, setAnswering] = useState(false);
  useLayoutEffect(() => {
    setAnswering(false);
    if (!alternating || !media) return;
    const advance = () => setAnswering(previous => !previous);
    media.addEventListener(loopWrapEvent, advance);
    return () => media.removeEventListener(loopWrapEvent, advance);
  }, [alternating, media, loop?.start, loop?.end]);

  const notes = useMemo(() => {
    if (answering && answerTab === 'ear') return [];
    if (answering && answerTab === 'targets') return line.filter(note => note.target);
    return line;
  }, [answering, answerTab, line]);
  const upcoming = notes.find(note => note.time >= currentTime - 0.08);
  const showShift = nextShift !== undefined && nextShift.time - currentTime <= 4;

  useLayoutEffect(() => {
    if (!guideOutput || !media || answering) return;
    return startNavigatorGuide(media, guideOutput, notes, loop);
  }, [guideOutput, loop, media, notes, answering]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !videoFrame || !media) return;
    let width = 0;
    let height = 0;
    let playhead = 0;
    let speed = 0;
    const nextByString: number[] = [];
    const nextTimes = notes.map(() => Infinity);
    for (let index = notes.length - 1; index >= 0; index--) {
      const note = notes[index];
      nextTimes[index] = nextByString[note.string] ?? Infinity;
      nextByString[note.string] = note.time;
    }

    const paint = (time: number) => {
      if (!width || !height) return;
      const leftEdge = 24;
      const topString = height < 100 ? 19 : 23;
      const rowSpacing = (height - topString - 9) / (strings.length - 1);
      const fretSize = Math.min(15, Math.floor(rowSpacing - 1));
      const fretFont = `700 ${fretSize}px system-ui, sans-serif`;
      const xAt = (timestamp: number) => playhead + (timestamp - time) * speed;
      const yAt = (row: number) => topString + row * rowSpacing;

      context.clearRect(0, 0, width, height);
      context.font = '600 11px system-ui, sans-serif';
      context.textBaseline = 'middle';
      context.textAlign = 'left';
      context.fillStyle = '#dce4f1';
      context.strokeStyle = '#56647a';
      for (const [row, string] of strings.entries()) {
        const y = yAt(row);
        context.fillText(string, 6, y);
        context.beginPath();
        context.moveTo(leftEdge, y);
        context.lineTo(width, y);
        context.stroke();
      }

      const gridTop = topString - 6;
      const gridHeight = height - gridTop - 2;
      context.fillStyle = '#64748b55';
      const leftTime = time + (leftEdge - playhead) / speed;
      const grid = beats ?? [];
      for (let i = Math.max(0, firstAfter(grid, leftTime) - 1); i < grid.length; i++) {
        const x = xAt(grid[i]);
        if (x > width) break;
        if (x >= leftEdge && x <= width) context.fillRect(x, gridTop, 1, gridHeight);
      }
      context.fillStyle = '#f8fafc';
      context.fillRect(Math.round(playhead) - 1, gridTop, 2, gridHeight);
      context.beginPath();
      context.moveTo(playhead - 5, gridTop - 6);
      context.lineTo(playhead + 5, gridTop - 6);
      context.lineTo(playhead, gridTop + 1);
      context.fill();

      const previousTimes = strings.map(() => -Infinity);
      let chordRight = leftEdge;
      for (let index = firstAfter(notes, leftTime); index < notes.length; index++) {
        const note = notes[index];
        const x = Math.round(xAt(note.time));
        if (x < leftEdge + 12) continue;
        if (x > width - 12) break;
        const row = strings.length - 1 - note.string;
        const y = yAt(row);
        if (note.chord && x >= chordRight) {
          context.font = '600 11px system-ui, sans-serif';
          context.textAlign = 'left';
          context.fillStyle = '#dce4f1';
          const labelWidth = context.measureText(note.chord).width;
          if (x + 3 + labelWidth < width) {
            context.fillText(note.chord, x + 3, 6);
            chordRight = x + labelWidth + 7;
          }
        }

        const gap = Math.min(note.time - previousTimes[row], nextTimes[index] - note.time) * speed;
        previousTimes[row] = note.time;
        const chipWidth = Math.max(10, Math.min(24, Math.floor(gap) - 2));
        const chipHeight = rowSpacing - 1;
        const end = Math.min(note.time + 0.45, (notes[index + 1]?.time ?? Infinity) - 0.035);
        const tail = Math.max(x + chipWidth / 2, Math.min(width, xAt(end)));
        context.fillStyle = note.target ? '#fbbf24' : '#94a3b8';
        context.fillRect(x, y, tail - x, 1);
        context.fillStyle = note.target ? '#fbbf24' : '#263754';
        context.fillRect(x - chipWidth / 2, y - chipHeight / 2, chipWidth, chipHeight);
        context.fillStyle = note.target ? '#151816' : '#ffffff';
        context.font = fretFont;
        context.textAlign = 'center';
        context.fillText(String(note.fret), x, y, chipWidth - 2);
      }
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const offset = canvas.getBoundingClientRect().left - videoFrame.getBoundingClientRect().left;
      playhead = navigatorPlayheadX(videoFrame.clientWidth) - offset;
      speed = navigatorScrollSpeed(videoFrame.clientWidth);
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(media.currentTime);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    observer.observe(videoFrame);
    resize();
    const stop = watchMediaFrames(media, paint);
    return () => {
      stop();
      observer.disconnect();
    };
  }, [beats, media, videoFrame, notes]);

  return (
    <section ref={setNavigatorPanel} className={`practice-navigator${showFingerings ? ' practice-navigator-with-fingerings' : ''}`} aria-label="Navigator practice tab">
      <div className="practice-navigator-heading">
        {alternating
          ? <strong role="status" className="practice-turn">{answering ? 'Your turn' : 'Call'}</strong>
          : <strong>Navigator</strong>}
        <span className="practice-navigator-position">
          Frets {firstFret}–{firstFret + navigatorPositionWidth - 1}{notes.length > 0 && <span> · Gold targets</span>}
        </span>
        <span className="practice-navigator-shift" role="status">
          {showShift && <>Next · Frets {nextShift.firstFret}–{nextShift.firstFret + navigatorPositionWidth - 1}</>}
        </span>
      </div>
      <canvas ref={canvasRef} className="practice-navigator-tab" data-testid="navigator-tab" role="img"
        aria-label={upcoming
          ? `Generated tablature. Upcoming ${upcoming.target ? 'chord target' : 'connecting note'} on string ${6 - upcoming.string}, fret ${upcoming.fret}.`
          : 'Generated tablature. No upcoming notes.'} />
    </section>
  );
}
