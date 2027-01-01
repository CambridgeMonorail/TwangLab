// A single two-channel preview keeps both parts on the player's native seek,
// loop and pitch-preserving speed clock. Only the listening mix is mono.
type Track = { left: Float32Array; right: Float32Array; rate: number };

function wave(frames: number, rate: number, bits: 16 | 24, sample: (frame: number, channel: number) => number) {
  const stride = bits / 4;
  const buffer = new ArrayBuffer(44 + stride * frames);
  const view = new DataView(buffer);
  function label(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  }
  label(0, 'RIFF');
  view.setUint32(4, buffer.byteLength - 8, true);
  label(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * stride, true);
  view.setUint16(32, stride, true);
  view.setUint16(34, bits, true);
  label(36, 'data');
  view.setUint32(40, stride * frames, true);
  let offset = 44;
  const scale = 2 ** (bits - 1) - 1;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < 2; ch++) {
      const value = Math.round(sample(i, ch) * scale);
      view.setInt16(offset, value, true);
      if (bits === 24) view.setInt8(offset + 2, value >> 16);
      offset += bits / 8;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

function checkTrack(reference: Track, track: Track) {
  if (!track.left.length || track.left.length !== track.right.length ||
      track.rate !== reference.rate || track.left.length !== reference.left.length) {
    throw Error('Use stems with the same sample rate and length, including any count-in and fade.');
  }
}

export function addBacking(sum: Track, extra: Track) {
  checkTrack(sum, extra);
  for (let i = 0; i < sum.left.length; i++) {
    sum.left[i] += extra.left[i];
    sum.right[i] += extra.right[i];
  }
}

export function renderMix(band: Track, part: Track) {
  checkTrack(band, part);
  const frames = band.left.length;
  let peak = 0;
  for (let i = 0; i < frames; i++) {
    // Bound every part level, including destructive interference at full gain.
    peak = Math.max(peak, Math.abs(band.left[i]) + Math.abs(part.left[i]),
      Math.abs(band.right[i]) + Math.abs(part.right[i]));
  }
  if (!Number.isFinite(peak)) throw Error('Invalid samples. Export the stems as PCM WAV.');
  const gain = Math.min(1, 0.95 / peak);
  const preview = wave(frames, band.rate, 16, (i, ch) => {
    const track = ch ? part : band;
    return (track.left[i] + track.right[i]) * 0.5 * gain;
  });
  const backing = wave(frames, band.rate, 24, (i, ch) => (ch ? band.right : band.left)[i] * gain);
  return { preview, backing, gain, duration: frames / band.rate };
}

export async function decodeWave(file: File): Promise<Track> {
  const bytes = await file.arrayBuffer();
  const header = new DataView(bytes);
  // Read the source rate before decoding so the browser never resamples to
  // the sound card's rate. Walk padded RIFF chunks (e.g. BWF time metadata).
  if (bytes.byteLength < 44 || header.getUint32(0) !== 0x52494646 || header.getUint32(8) !== 0x57415645) {
    throw Error('Choose a WAV recording and WAV stems.');
  }
  for (let pos = 12; pos + 8 <= bytes.byteLength;) {
    const size = header.getUint32(pos + 4, true);
    if (header.getUint32(pos) === 0x666d7420 && size >= 16 && pos + 8 + size <= bytes.byteLength) {
      const rate = header.getUint32(pos + 12, true);
      const format = header.getUint16(pos + 8, true);
      if (![1, 3, 65534].includes(format) || rate < 8000 || rate > 96000) break;
      const decoder = new OfflineAudioContext(2, 1, rate);
      const audio = await decoder.decodeAudioData(bytes);
      if (audio.numberOfChannels > 2 || audio.length > 24000000) break;
      const left = audio.getChannelData(0);
      const right = audio.numberOfChannels === 1 ? left.slice() : audio.getChannelData(1);
      return { left, right, rate };
    }
    pos += 8 + size + size % 2;
  }
  throw Error('Use mono or stereo PCM WAV, 8–96 kHz, up to 24 million frames.');
}

export async function prepareMix(song: File, part: File, extras: File[], signal: AbortSignal) {
  const files = [song, part, ...extras];
  if (files.length > 16 || files.reduce((total, f) => total + f.size, 0) > 384 * 1024 * 1024) {
    throw Error('Use at most 16 WAV files totalling 384 MiB or less.');
  }
  if (new Set(files.map(f => f.name)).size !== files.length) throw Error('Choose each stem only once. Use distinct filenames.');
  const band = await decodeWave(song);
  for (const extra of extras) {
    signal.throwIfAborted();
    addBacking(band, await decodeWave(extra));
  }
  signal.throwIfAborted();
  const solo = await decodeWave(part);
  signal.throwIfAborted();
  return renderMix(band, solo);
}

export type PracticeMix = ReturnType<typeof renderMix> & {
  url: string; download: string; context: AudioContext; name: string;
  source?: MediaElementAudioSourceNode; output?: GainNode;
};
export type PartLevel = 0 | 0.25 | 1;

export function routeMix(context: BaseAudioContext, source: AudioNode, level: PartLevel) {
  const split = context.createChannelSplitter(2);
  const part = context.createGain();
  part.gain.value = level;
  source.connect(split);
  split.connect(context.destination, 0);
  split.connect(part, 1);
  part.connect(context.destination);
  return part;
}

// React can replay effects for the same element. Each media element accepts
// only one source node throughout its lifetime.
export function attachMix(mix: PracticeMix, media: HTMLMediaElement) {
  if (mix.source?.mediaElement === media) return;
  mix.source = mix.context.createMediaElementSource(media);
  mix.output = routeMix(mix.context, mix.source, 1);
}
