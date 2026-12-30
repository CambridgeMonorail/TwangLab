import { INITIAL_APP_STATE } from '../state/initialState';
import { pentatonic, scaleFromKey } from './fretboard';
import { buildPracticeLine } from './practiceNavigator';
import type { AppState } from '../types';

const rate = 22050;
const beat = 0.625;
const bars = [
  { name: 'Am', strings: [45, 52, 57, 60] },
  { name: 'C', strings: [48, 52, 55, 60] },
  { name: 'Dm', strings: [50, 57, 62, 65] },
  { name: 'Em', strings: [40, 47, 55, 59] },
];

// Mono 16-bit PCM lets the regular player handle seeking, speed and looping.
function wave(samples: Float32Array) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const data = new DataView(buffer);
  const tag = (offset: number, text: string) => new Uint8Array(buffer, offset, 4).set(new TextEncoder().encode(text));
  tag(0, 'RIFF');
  data.setUint32(4, buffer.byteLength - 8, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, rate, true);
  data.setUint32(28, rate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  tag(36, 'data');
  data.setUint32(40, buffer.byteLength - 44, true);
  samples.forEach((sample, i) => data.setInt16(44 + 2 * i, Math.tanh(sample) * 32767, true));
  return new File([buffer], 'Four changes.wav', { type: 'audio/wav' });
}

export function createPracticeDemo() {
  const duration = bars.length * 4 * beat;
  const beats = Array.from({ length: bars.length * 4 }, (_, i) => i * beat);
  const chords = bars.map(({ name }, i) => ({ name, time: beats[4 * i] }));
  const samples = new Float32Array(rate * duration);
  function pluck(midi: number, time: number, gain: number, length: number) {
    const step = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
    const start = Math.round(time * rate);
    const count = Math.min(Math.round(length * rate), samples.length - start);
    for (let i = 0; i < count; i++) {
      const envelope = Math.min(1, i / 90, (count - i) / 400) * Math.exp(-4 * i / count);
      const phase = step * i;
      samples[start + i] += gain * envelope * (Math.sin(phase) + 0.32 * Math.sin(2 * phase) + 0.15 * Math.sin(3 * phase));
    }
  }
  bars.forEach(({ strings }, i) => {
    const { time } = chords[i];
    strings.forEach((note, j) => pluck(note, time + j * 0.015, 0.11, beat * 3));
    pluck(strings[0], time + 2 * beat, 0.18, beat * 1.8);
  });
  // Render the same open-position line that Navigator displays.
  const key = scaleFromKey('Am');
  const notes = buildPracticeLine({ chart: chords, beats, duration, firstFret: 0,
    scale: pentatonic(key.tonic, key.quality), mode: 'connect' });
  for (const note of notes) pluck(note.midi, note.time, 0.26, beat);

  const sourceFile = wave(samples);
  // No songId: speed and loop changes stay in this provider's session.
  const state: AppState = {
    ...INITIAL_APP_STATE, activeTab: 'playback', sourceFile,
    videoUrl: URL.createObjectURL(sourceFile), chords, beats, duration,
    metadata: { songName: 'Four changes', key: 'Am', bpm: 60 / beat },
    isPlaying: true, practiceLoop: { start: 0, end: duration, enabled: true },
  };
  return { state, notes, key };
}
