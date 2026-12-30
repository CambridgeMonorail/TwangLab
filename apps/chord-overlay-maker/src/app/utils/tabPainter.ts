import type { Turnaround } from './turnaround';
import type { PracticeNote } from './practiceNavigator';
import { studyPlayback, studyRelease } from './songStudy';
import { firstAfter } from './timeline';
import type { SongStudy } from '../types/data';
import { studyInstrument, tabLabels } from './instruments';

export const studyScrollSeconds = 4.2;

// Precompute neighbours once per phrase. Playback and offline rendering
// supply their own time and viewport to the same canvas painter.
export function createTabPainter(
  context: CanvasRenderingContext2D, notes: readonly PracticeNote[],
  beats: readonly number[] | undefined, stage: boolean, study?: SongStudy, lesson?: Turnaround,
) {
  const strings = tabLabels(studyInstrument(study?.instrument).tuning);
  // Carry the next entrance into view during the ringing final note.
  const period = lesson ? lesson.loop.end - lesson.loop.start : 0;
  const visible = lesson ? [...notes, ...notes.map(n => ({ ...n, time: n.time + period }))] : notes;
  const grid = lesson ? [...lesson.beats, ...lesson.beats.map(t => t + period)] : beats ?? [];
  const nextByString: number[] = [];
  const nextTimes = visible.map(() => Infinity);
  for (let index = visible.length - 1; index >= 0; index--) {
    const note = visible[index];
    nextTimes[index] = nextByString[note.string] ?? Infinity;
    nextByString[note.string] = note.time;
  }

  return (time: number, width: number, height: number, playhead: number, speed: number, showSounding = true) => {
    const unit = stage ? width / 540 : 1;
    const leftEdge = 24 * unit;
    const topString = stage ? 28 * unit : height < 100 ? 19 : 23;
    // Leave room below low E for half a marker, its outline and a clear edge.
    const bass = study?.instrument === 'bass';
    const bassMarkerHeight = 22 * unit;
    const bottomInset = bass ? bassMarkerHeight / 2 + 3 * unit : 9 * unit;
    const rowSpacing = (height - topString - bottomInset) / (strings.length - 1);
    const fretSize = Math.min(15 * unit, Math.floor(rowSpacing - unit));
    // Four rows have more breathing room. Keep the marker close to the numeral.
    const chipHeight = bass ? Math.min(rowSpacing - 1, bassMarkerHeight) : rowSpacing - 1;
    const fretFont = `700 ${fretSize}px system-ui, sans-serif`;
    const xAt = (timestamp: number) => playhead + (timestamp - time) * speed;
    const yAt = (row: number) => topString + row * rowSpacing;

    context.clearRect(0, 0, width, height);
    context.font = `600 ${11 * unit}px system-ui, sans-serif`;
    context.textBaseline = 'middle';
    context.textAlign = 'left';
    context.fillStyle = '#dce4f1';
    context.strokeStyle = '#56647a';
    for (const [row, string] of strings.entries()) {
      const y = yAt(row);
      context.fillText(string, 6 * unit, y);
      context.beginPath();
      context.moveTo(leftEdge, y);
      context.lineTo(width, y);
      context.stroke();
    }

    const gridTop = topString - 6 * unit;
    const gridHeight = height - gridTop - 2;
    context.fillStyle = '#64748b55';
    const leftTime = time + (leftEdge - playhead) / speed;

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

    if (lesson) {
      context.font = `600 ${10 * unit}px system-ui, sans-serif`;
      context.fillStyle = '#c0ccdf';
      context.textAlign = 'center';
      for (const rest of lesson.rests) {
        for (const offset of [0, period]) {
          const x = xAt((rest.time + rest.end) / 2 + offset);
          if (x > leftEdge + 12 * unit && x < width - 12 * unit) context.fillText('Rest', x, yAt(3.5));
        }
      }
    }
    const playing = study ? studyPlayback(visible, time).active : undefined;
    const previousTimes = strings.map(() => -Infinity);
    let chordRight = leftEdge;
    // A monophonic study can have one sustain entering from beyond the left edge.
    const first = Math.max(0, firstAfter(visible, leftTime) - (study ? 1 : 0));
    for (let index = first; index < visible.length; index++) {
      const note = visible[index];
      const x = Math.round(xAt(note.time));
      const ringing = showSounding && note === playing;
      const tailColor = ringing ? '#f8fafc' : note.target ? '#fbbf24' : '#94a3b8';
      const tailHeight = ringing ? 2 * unit : unit;
      if (x < leftEdge + 12 * unit) {
        if (note === playing) {
          context.fillStyle = tailColor;
          context.fillRect(leftEdge, yAt(strings.length - 1 - note.string),
            Math.min(width, xAt(studyRelease(note))) - leftEdge, tailHeight);
        }
        continue;
      }
      if (x > width - 12 * unit) break;
      const row = strings.length - 1 - note.string;
      const y = yAt(row);
      if (note.chord && x >= chordRight) {
        context.font = `600 ${11 * unit}px system-ui, sans-serif`;
        context.textAlign = 'left';
        context.fillStyle = '#dce4f1';
        const labelWidth = context.measureText(note.chord).width;
        if (x + 3 + labelWidth < width) {
          context.fillText(note.chord, x + 3, 6 * unit);
          chordRight = x + labelWidth + 7;
        }
      }

      const gap = Math.min(note.time - previousTimes[row], nextTimes[index] - note.time) * speed;
      previousTimes[row] = note.time;
      const chipWidth = note.motion ? 32 * unit : Math.max(10, Math.min(24 * unit, Math.floor(gap) - 2));
      const end = study ? studyRelease(note)
        : Math.min(note.time + (note.sustain ?? 0.45), (visible[index + 1]?.time ?? Infinity) - 0.035);
      const tail = Math.max(x + chipWidth / 2, Math.min(width, xAt(end)));
      context.fillStyle = tailColor;
      context.fillRect(x, y, tail - x, tailHeight);
      context.fillStyle = note.target ? '#fbbf24' : '#263754';
      context.fillRect(x - chipWidth / 2, y - chipHeight / 2, chipWidth, chipHeight);
      if (ringing) {
        context.strokeStyle = '#f8fafc';
        context.lineWidth = 1.5 * unit;
        context.strokeRect(x - chipWidth / 2, y - chipHeight / 2, chipWidth, chipHeight);
        context.lineWidth = 1;
      }
      context.fillStyle = note.target ? '#151816' : '#ffffff';
      context.font = fretFont;
      context.textAlign = 'center';
      const symbol = note.motion ? `${note.fret}${note.motion.kind}${note.motion.to}` : String(note.fret);
      context.fillText(symbol, x, y, chipWidth - 2);
    }

  };
}
