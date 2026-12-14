import { useEffect, useRef } from 'react';
import {
  navigatorPlayheadX, navigatorPositionWidth, navigatorScrollSpeed, type NavigatorPositionChange, type PracticeNote,
} from '../utils/practiceNavigator';
import { startNavigatorGuide } from '../utils/navigatorGuide';
import type { PracticeLoop } from '../types/state';

type PracticeNavigatorProps = {
  notes: readonly PracticeNote[];
  beats?: readonly number[];
  firstFret: number;
  nextShift?: NavigatorPositionChange;
  currentTime: number;
  showFingerings: boolean;
  guideOutput?: GainNode;
  loop?: PracticeLoop;
  mediaUrl: string | null;
};

const strings = ['e', 'B', 'G', 'D', 'A', 'E'];
const height = 71;

export function PracticeNavigator({
  notes, beats, firstFret, nextShift, currentTime, showFingerings, guideOutput, loop, mediaUrl,
}: PracticeNavigatorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const upcoming = notes.find(note => note.time >= currentTime - 0.08);

  useEffect(() => {
    if (!guideOutput || !mediaUrl) return;
    const media = canvasRef.current?.closest('[data-testid="video-container"]')
      ?.querySelector<HTMLMediaElement>('video, audio');
    if (media) return startNavigatorGuide(media, guideOutput, notes, loop);
  }, [guideOutput, loop, mediaUrl, notes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const videoFrame = canvas?.closest<HTMLElement>('[data-testid="video-container"]');
    const media = videoFrame?.querySelector<HTMLMediaElement>('video, audio');
    if (!canvas || !context || !videoFrame || !media) return;
    let frame = 0;
    let width = 0;
    let playhead = 0;
    let speed = 0;

    const paint = () => {
      const time = media.currentTime;
      const leftEdge = 23;
      const xAt = (timestamp: number) => playhead + (timestamp - time) * speed;
      const yAt = (row: number) => 15.5 + row * 9.5;

      context.clearRect(0, 0, width, height);
      context.font = '10px system-ui, sans-serif';
      context.textBaseline = 'middle';
      context.fillStyle = '#b9c1d0';
      context.strokeStyle = '#64748b';
      for (const [row, string] of strings.entries()) {
        const y = yAt(row);
        context.fillText(string, 6, y);
        context.beginPath();
        context.moveTo(leftEdge, y);
        context.lineTo(width, y);
        context.stroke();
      }

      context.fillStyle = '#64748b';
      for (const beat of beats ?? []) {
        const x = xAt(beat);
        if (x >= leftEdge && x <= width) context.fillRect(x, 11, 1, 54);
      }
      context.fillStyle = '#fbbf24';
      context.fillRect(playhead, 11, 1, 54);

      const rightByString = strings.map(() => leftEdge);
      let chordRight = leftEdge;
      for (const [index, note] of notes.entries()) {
        const x = Math.round(xAt(note.time));
        if (x < leftEdge + 8) continue;
        if (x > width - 8) break;
        const row = strings.length - 1 - note.string;
        const y = yAt(row);
        if (note.chord && x >= chordRight) {
          context.fillStyle = '#dce4f1';
          const labelWidth = context.measureText(note.chord).width;
          if (x + labelWidth < width) {
            context.fillText(note.chord, x, 5);
            chordRight = x + labelWidth + 7;
          }
        }

        if (x - 8 < rightByString[row]) continue;
        const end = Math.min(note.time + 0.45, (notes[index + 1]?.time ?? Infinity) - 0.035);
        const tail = Math.max(x + 8, Math.min(width, xAt(end)));
        context.fillStyle = note.target ? '#fbbf24' : '#dce4f1';
        context.fillRect(x, y, tail - x, 1);
        context.fillStyle = note.target ? '#fbbf24' : '#172237';
        context.fillRect(x - 8, y - 4.5, 16, 9);
        context.fillStyle = note.target ? '#151816' : '#f1f5f9';
        context.fillText(String(note.fret), x - context.measureText(String(note.fret)).width / 2, y);
        rightByString[row] = x + 8;
      }
    };

    const animate = () => {
      paint();
      frame = !media.paused && !media.ended ? requestAnimationFrame(animate) : 0;
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      animate();
    };

    const resize = () => {
      width = canvas.clientWidth;
      const offset = canvas.getBoundingClientRect().left - videoFrame.getBoundingClientRect().left;
      playhead = navigatorPlayheadX(videoFrame.clientWidth) - offset;
      speed = navigatorScrollSpeed(videoFrame.clientWidth);
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const events = ['play', 'pause', 'timeupdate', 'seeking', 'seeked', 'ended'] as const;
    events.forEach(event => media.addEventListener(event, sync));
    resize();
    sync();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      events.forEach(event => media.removeEventListener(event, sync));
    };
  }, [beats, mediaUrl, notes]);

  return (
    <section className={`practice-navigator${showFingerings ? ' practice-navigator-with-fingerings' : ''}`} aria-label="Navigator practice tab">
      <div className="practice-navigator-heading">
        <span><strong>Navigator</strong> · Generated practice line</span>
        <span className="practice-navigator-position">Frets {firstFret}–{firstFret + navigatorPositionWidth - 1} · <span>Gold targets</span></span>
      </div>
      {nextShift && nextShift.time - currentTime <= 4 && (
        <div className="px-2 text-right text-xs text-amber-300" role="status">
          Next position · Frets {nextShift.firstFret}–{nextShift.firstFret + navigatorPositionWidth - 1}
        </div>
      )}
      <canvas ref={canvasRef} className="practice-navigator-tab" data-testid="navigator-tab" role="img"
        aria-label={upcoming
          ? `Generated tablature. Upcoming ${upcoming.target ? 'chord target' : 'connecting note'} on string ${6 - upcoming.string}, fret ${upcoming.fret}.`
          : 'Generated tablature. No upcoming notes.'} />
    </section>
  );
}
