import type { PitchedNote } from './bassFingering';

export type StemTrack = { left: Float32Array; right: Float32Array; rate: number };
export type StemDraft = { notes: PitchedNote[]; review: number[] };

// Reduce to about 4 kHz before measuring periodicity. Keep the actual sample
// interval so 44.1 kHz sources never drift relative to the player's clock.
function reduce(track: StemTrack) {
  const { left, right, rate } = track;
  const stride = Math.round(rate / 4000);
  const data = new Float32Array(Math.floor(left.length / stride));
  for (let i = 0; i < data.length; i++) {
    let sum = 0;
    for (let j = i * stride; j < (i + 1) * stride; j++) sum += left[j] + right[j];
    data[i] = sum / (2 * stride);
  }
  return { data, rate: rate / stride };
}

// YIN-style cumulative mean normalised difference. Prefer the first clear
// period to prevent multiples of a period becoming lower octave suggestions.
function pitchAt(data: Float32Array, rate: number, centre: number, diff: Float64Array) {
  const width = Math.ceil(rate * 0.045);
  const start = Math.max(0, Math.min(data.length - width - diff.length, centre - Math.floor(width / 2)));
  let total = 0;
  for (let lag = 1; lag < diff.length; lag++) {
    let sum = 0;
    for (let j = start; j < start + width; j++) {
      const d = data[j] - data[j + lag];
      sum += d * d;
    }
    total += sum;
    diff[lag] = total ? sum * lag / total : 1;
    const k = lag - 1;
    if (k < 2 || diff[k] > 0.23 || diff[k] > diff[k - 1] || diff[k] >= diff[lag]) continue;
    const adjustment = (diff[k - 1] - diff[lag]) / (2 * (diff[k - 1] + diff[lag] - 2 * diff[k]));
    const pitch = Math.round(69 + 12 * Math.log2(rate / (k + adjustment) / 440));
    return pitch >= 28 && pitch <= 67 ? pitch : 0;
  }
  return 0;
}

export function transcribeStem(track: StemTrack): StemDraft {
  const { data, rate } = reduce(track);
  const hop = Math.round(rate / 100);
  const diff = new Float64Array(Math.ceil(rate / 38) + 2);
  if (data.length < rate * 0.08) throw Error('Choose at least 80 ms of isolated bass.');
  const levels = new Float32Array(Math.ceil(data.length / hop));
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const frame = Math.floor(i / hop);
    levels[frame] = Math.max(levels[frame], Math.abs(data[i]));
    peak = Math.max(peak, levels[frame]);
  }
  const notes: PitchedNote[] = [];
  const review: number[] = [];
  // Match the editor’s microsecond precision, including differences such as 3.85 − 3.5.
  const seconds = (value: number) => Math.round(value * 1e6) / 1e6;
  const time = (i: number) => seconds(Math.min(data.length, i * hop) / rate);
  const flag = (i: number) => {
    if (!review.length || time(i) - review[review.length - 1] > 0.1) review.push(time(i));
  };
  const gate = Math.max(0.0001, peak * 0.025);
  let start = 0;
  while (start < levels.length) {
    if (levels[start] < gate) { start++; continue; }
    let end = start + 1;
    while (end < levels.length && levels[end] >= gate) {
      // A new pluck can repeat the same pitch without an intervening rest.
      if (end - start >= 7 && levels[end] > 3 * Math.max(levels[end - 1], levels[end - 2])) break;
      end++;
    }
    const pitches: number[] = [];
    for (let i = start; i < end; i++) {
      const centre = Math.max(start + 2, Math.min(i, end - 5));
      pitches.push(pitchAt(data, rate, centre * hop, diff));
    }
    for (let i = 0; i < pitches.length;) {
      let j = i + 1;
      while (j < pitches.length && pitches[j] === pitches[i]) j++;
      if (pitches[i] && j - i >= 5) {
        const attack = time(start + i);
        notes.push({ pitch: pitches[i], time: attack, duration: seconds(time(start + j) - attack) });
      } else flag(start + i);
      if (i > 0) flag(start + i);
      i = j;
    }
    start = end;
  }
  return { notes, review };
}
