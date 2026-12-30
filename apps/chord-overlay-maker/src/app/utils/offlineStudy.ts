import { navigatorHarmony, paintHarmony, studyKey, studyPositions } from './navigatorHarmony';
// Vite bundles this entry for the offline exporter only. It never opens the
// app, uses a live playback device or relies on animation frame callbacks.
import { decodeChart } from './validation';
import { electricGuitar } from './electricGuitar';
import { navigatorPlayheadX } from './practiceNavigator';
import { studyCue, studyLine, studyRelease } from './songStudy';
import { createTabPainter, studyScrollSeconds } from './tabPainter';

export function prepareStudy(input: unknown, duration: number) {
  const { study, chords, metadata } = decodeChart(input);
  if (!study) throw new Error('Choose a chart with a written song study.');
  if (study.beats.some((t) => t > duration)) throw new Error('Beat grid extends beyond the backing.');
  if (study.sections.some((s) => s.time >= duration) || chords.some((c) => c.time >= duration)) {
    throw new Error('Chord or section starts outside the backing. Check the recording and chart.');
  }
  for (const [index, note] of study.notes.entries()) {
    if (note.time + note.duration > duration + 1e-6) {
      throw new Error(`Check note ${index + 1} at ${note.time}s for a truncated ending.`);
    }
  }
  return { study, chords, metadata };
}

export function createRenderer(input: unknown, duration: number, fallbackTitle: string, guideEnabled = true) {
  const chart = prepareStudy(input, duration);
  const { study, chords, metadata } = chart;
  const notes = studyLine(study);
  const key = studyKey(chords, metadata?.key);
  const positions = studyPositions(notes);
  const title = metadata?.songName || fallbackTitle;
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas unavailable');
  const g = context;
  const left = 77,
    top = 522,
    width = canvas.width - 2 * left,
    height = 501;
  const playhead = navigatorPlayheadX(canvas.width) - left;
  const paint = createTabPainter(g, notes, study.beats, true, study);
  const gold = '#fbbf24',
    blue = '#c0ccdf',
    white = '#f5f8ff',
    right = canvas.width - left;

  function label(
    text: string,
    y: number,
    size: number,
    bold: boolean,
    color: string,
    alignRight: boolean,
    space: number,
    x = left
  ) {
    const font = (px: number) => `${bold ? 700 : 500} ${px}px system-ui, sans-serif`;
    g.font = font(size);
    const fit = Math.min(size, Math.floor((size * space) / g.measureText(text).width));
    if (fit < 30) throw new Error('Shorten the label for 1080p video: ' + text);
    g.font = font(fit);
    g.fillStyle = color;
    g.textAlign = alignRight ? 'right' : 'left';
    g.textBaseline = 'middle';
    g.fillText(text, alignRight ? right : x, y);
    return g.measureText(text).width;
  }

  function frame(time: number) {
    g.fillStyle = '#101929';
    g.fillRect(0, 0, canvas.width, canvas.height);
    const cue = studyCue(study, chords, notes, time);
    const model = navigatorHarmony(key, cue.current, cue.next, study.instrument);
    const note = cue.note;
    label('TwangLab', 46, 39, true, gold, false, 228);
    label(guideEnabled ? model.title : 'Your turn', 46, 37, !guideEnabled, guideEnabled ? blue : gold, false, 222, left + 244);
    label(model.caption, 46, 37, false, blue, false, 530, left + 488);
    label(title, 46, 35, false, blue, true, width - 1040);
    g.fillStyle = '#44536b';
    g.fillRect(left, 90, width, 2);
    g.save();
    g.translate(left, 92);
    const target = cue.following;
    paintHarmony(g, model, positions.get(note ?? notes[notes.length - 1]) ?? 0,
      guideEnabled && cue.sounding ? note : undefined, target?.target ? target : undefined);
    g.restore();
    label(cue.section, 471, 45, true, white, false, 1080);
    const action = guideEnabled ? 'Now' : 'Play';
    if (note) label(
      `${cue.sounding ? action : 'Next'} · String ${model.tuning.length - note.string} · Fret ${note.fret}`,
      471, 39, false, blue, true, 665
    );

    g.save();
    g.translate(left, top);
    g.beginPath();
    g.rect(0, 0, width, height);
    g.clip();
    paint(time, width, height, playhead, width / studyScrollSeconds, guideEnabled);
    // The live canvas clears to transparent above the navy stage.
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#101929';
    g.fillRect(0, 0, width, height);
    g.restore();
    return canvas.toDataURL('image/png').split(',')[1];
  }

  // Recreate short windows to bound the number of simultaneously scheduled
  // voices. Include earlier attacks whose sustain or room tail crosses a cut.
  async function guide(offset: number, length: number, rate: number, gain: number) {
    const start = offset / rate,
      end = (offset + length) / rate;
    const first = notes.find((n) => studyRelease(n) + 0.4 > start);
    const origin = first ? Math.min(offset, Math.floor(first.time * rate)) : offset;
    const context = new OfflineAudioContext(2, offset - origin + length, rate);
    const volume = context.createGain();
    volume.gain.value = gain;
    volume.connect(context.destination);
    const guitar = electricGuitar(volume);
    for (const [i, n] of notes.entries()) {
      if (n.time >= end) break;
      if (studyRelease(n) + 0.4 <= start) continue;
      const at = n.time - origin / rate;
      guitar.play(n, i, at, studyRelease(n) - origin / rate);
    }
    const pcm = await context.startRendering();
    guitar.dispose();
    const l = pcm.getChannelData(0),
      r = pcm.getChannelData(1);
    const data = new Float32Array(length * 2);
    for (let i = 0; i < length; i++) {
      data[i * 2] = l[offset - origin + i];
      data[i * 2 + 1] = r[offset - origin + i];
    }
    const bytes = new Uint8Array(data.buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 16384) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
    }
    return btoa(binary);
  }
  return { frame, guide, chart };
}
