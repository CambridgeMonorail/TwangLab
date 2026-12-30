import { chordHarmony, fretPitch, noteNames, pentatonic, scaleFromKey, type ScaleQuality } from './fretboard';
import { suggestKey } from './keySuggestion';
import { studyInstrument, tabLabels } from './instruments';
import type { Chord, SongStudy } from '../types/data';
import type { PracticeNote } from './practiceNavigator';

export type NavigatorKey = { tonic: number; quality: ScaleQuality };

export function studyKey(chords: readonly Chord[], saved?: string) {
  const key = saved?.trim() || suggestKey(chords);
  return key && /^[A-G][#♯b♭]*\s*(m|min|minor|maj|major)?$/i.test(key) ? scaleFromKey(key) : undefined;
}

// Keep the same window until a note actually needs a shift. Look ahead
// when choosing the new window so a descending line doesn't scroll per note.
export function studyPositions(notes: readonly PracticeNote[]) {
  const starts = new Map<PracticeNote, number>();
  let start = -5;
  for (const [index, note] of notes.entries()) {
    if (note.fret < start || note.fret > start + 4) {
      let low = note.fret, high = low;
      for (const n of notes.slice(index + 1, index + 17)) {
        if (Math.max(high, n.fret) - Math.min(low, n.fret) > 4) break;
        low = Math.min(low, n.fret);
        high = Math.max(high, n.fret);
      }
      start = Math.min(20, low);
    }
    starts.set(note, start);
  }
  return starts;
}

function harmony(symbol?: string) {
  const { triad, tones } = chordHarmony(symbol);
  return { symbol, pitches: triad ?? [...tones.keys()].slice(0, 3), tones, triad };
}

export function navigatorHarmony(key: NavigatorKey | undefined, current?: string, next?: string, instrument?: SongStudy['instrument']) {
  const now = harmony(current);
  const later = harmony(next);
  const scale = key && pentatonic(key.tonic, key.quality);
  const outside = now.triad?.filter(p => scale && !scale.has(p)) ?? [];
  const shared = now.triad?.filter(p => later.triad?.includes(p)) ?? [];
  const name = (p: number) => now.tones.get(p)?.name ?? noteNames[p];
  const caption = key ? noteNames[key.tonic] + ' ' + key.quality + ' pentatonic' : 'Chord tones';
  let hint = caption;
  if (shared.length === 2 && now.triad && later.triad) {
    const from = now.triad.find(p => !shared.includes(p));
    const to = later.triad.find(p => !shared.includes(p));
    if (from !== undefined && to !== undefined) {
      hint = 'Keep ' + shared.map(name).join(' and ') + ' · ' + name(from) + ' → ' + later.tones.get(to)?.name;
    }
  } else if (outside.length) hint = outside.map(name).join(' and ') + ' outside pentatonic';
  else if (shared.length === 1) hint = 'Shared note · ' + name(shared[0]);
  else if (scale) hint = [...scale.keys()].map(name).join('   ');
  return { ...studyInstrument(instrument), now, later, caption, hint, name, scale };
}

export type Harmony = ReturnType<typeof navigatorHarmony>;

export function paintHarmony(g: CanvasRenderingContext2D, model: Harmony, start: number,
  active?: PracticeNote, target?: PracticeNote, compact = false) {
  const { now, later, scale, name } = model;
  const gold = '#fbbf24', white = '#f5f8ff', blue = '#c0ccdf';
  const text = (value: string, x: number, y: number, size: number, color: string, width: number, bold = false) => {
    g.font = (bold ? '700 ' : '500 ') + size + 'px system-ui, sans-serif';
    g.fillStyle = color;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(value, x, y, width);
  };
  g.save();
  // 1766 × 330 design coordinates, shared by the 1080p export and live canvas.
  const span = compact ? 1766 : 910;
  const chord = (item: typeof now, x: number, current: boolean) => {
    text(item.symbol ?? '—', x, 84, compact ? 122 : 92, current ? white : blue, span * .4, true);
    const pitches = item.pitches;
    pitches.forEach((p, i) => {
      const center = x + (i - (pitches.length - 1) / 2) * span * .139;
      text(item.tones.get(p)?.name ?? noteNames[p], center, compact ? 235 : 192,
        compact ? 96 : 60, current ? gold : blue, span * .13, true);
      if (current && active?.pitch === p) {
        g.fillStyle = white;
        g.fillRect(center - 32, compact ? 300 : 232, 64, 5);
      }
    });
  };
  chord(now, later.symbol ? span * .23 : span / 2, true);
  if (later.symbol) {
    text('→', span / 2, 85, compact ? 110 : 70, blue, 130);
    chord(later, span * .77, false);
  }
  if (!compact) {
    text(model.hint, span / 2, 288, 42, blue, span - 40);
    for (let col = 0; col <= 5; col++) {
      const x = 1000 + col * 152;
      g.fillStyle = '#52637e';
      g.fillRect(x, 54, 2, 264);
      if (col < 5) text(String(start + col), x + 76, 26, 35, blue, 120);
    }
    const labels = tabLabels(model.tuning);
    for (const [row, label] of labels.entries()) {
      const string = labels.length - 1 - row;
      const y = 66 + row * 240 / (labels.length - 1);
      text(label, 957, y, 34, blue, 46);
      g.fillStyle = '#687d99';
      g.fillRect(1000, y, 762, 2 + row * .4);
      for (let col = 0; col < 5; col++) {
        const fret = start + col, p = fretPitch(string, fret, model.tuning);
        const playing = active?.string === string && active.fret === fret;
        const preview = target?.string === string && target.fret === fret;
        const tone = now.pitches.includes(p);
        if (!tone && !scale?.has(p) && !playing && !preview) continue;
        const x = 1076 + col * 152;
        g.beginPath();
        g.roundRect(x - 39, y - 20, 78, 40, 20);
        g.fillStyle = tone ? gold : '#284565';
        g.fill();
        if (preview && !playing) {
          g.beginPath();
          g.roundRect(x - 46, y - 23, 92, 46, 23);
        }
        if (playing || preview) {
          g.strokeStyle = playing ? white : gold;
          g.lineWidth = playing ? 6 : 3;
          g.stroke();
        }
        text(tone ? name(p) : later.tones.get(p)?.name ?? name(p), x, y, 32, tone ? '#101929' : white, 68, true);
      }
    }
  }
  g.restore();
}
