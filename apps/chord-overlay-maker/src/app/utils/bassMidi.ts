// Standard MIDI files only. Bound work before allocating events or decoding labels.
export const midiByteLimit = 2 * 1024 * 1024;
export interface MidiPart {
  track: number;
  channel: number;
  name: string;
  notes: { pitch: number; time: number; duration: number }[];
}

class Reader {
  position = 0;
  constructor(readonly data: Uint8Array) {}

  take(length: number) {
    const start = this.position;
    if (length > this.data.length - start) throw Error('Truncated MIDI chunk or event.');
    this.position += length;
    return this.data.subarray(start, this.position);
  }

  number(length = 1) {
    return this.take(length).reduce((sum, byte) => sum * 256 + byte, 0);
  }

  variable() {
    let value = 0;
    for (let i = 0; i < 4; i++) {
      const byte = this.number();
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
    throw Error('Invalid MIDI variable length.');
  }

  chunk(tag: string) {
    if (String.fromCharCode(...this.take(4)) !== tag) throw Error('Expected MIDI ' + tag + ' chunk.');
    return new Reader(this.take(this.number(4)));
  }
}

interface Tempo { tick: number; micros: number }
interface Attack { tick: number; end: number; pitch: number }
interface Timeline { tempos: Tempo[]; events: number }

function readTrack(reader: Reader, track: number, timeline: Timeline) {
  let tick = 0, running = 0, name = '';
  const channels = new Map<number, Attack[]>();
  // Pair repeated attacks FIFO without shifting a potentially long array.
  const active = new Map<number, { queue: Attack[]; index: number }>();
  while (true) {
    if (++timeline.events > 100000) throw Error('Too many MIDI events. Export a shorter section.');
    tick += reader.variable();
    let status = reader.data[reader.position];
    if (status >= 128) running = reader.number();
    else status = running;
    if (status < 128) throw Error('Missing MIDI status byte.');
    if (status >= 240) {
      running = 0;
      if (status === 240 || status === 247) {
        reader.take(reader.variable());
        continue;
      }
      if (status !== 255) throw Error('Unsupported MIDI system event.');
      const type = reader.number();
      const payload = reader.take(reader.variable());
      if (type === 3) name = new TextDecoder().decode(payload.subarray(0, 96));
      if (type === 81) {
        if (payload.length !== 3) throw Error('Invalid MIDI tempo length.');
        const micros = new Reader(payload).number(3);
        if (!micros) throw Error('Invalid zero MIDI tempo.');
        timeline.tempos.push({ tick, micros });
      }
      if (type === 47) {
        if (payload.length || reader.position !== reader.data.length) throw Error('Invalid MIDI track ending.');
        break;
      }
      continue;
    }
    const kind = status >> 4;
    const channel = (status & 15) + 1;
    const pitch = reader.number();
    const velocity = kind === 12 || kind === 13 ? 0 : reader.number();
    if (pitch > 127 || velocity > 127) throw Error('Invalid MIDI data byte.');
    if (channel === 10 || (kind !== 8 && kind !== 9)) continue;
    const key = channel * 128 + pitch;
    const pending = active.get(key) ?? { queue: [], index: 0 };
    if (kind === 9 && velocity > 0) {
      const note = { tick, end: tick, pitch };
      pending.queue.push(note);
      active.set(key, pending);
      const notes = channels.get(channel) ?? [];
      notes.push(note);
      channels.set(channel, notes);
    } else {
      const note = pending.queue[pending.index++];
      if (!note || tick <= note.tick) throw Error('Unmatched or zero-length MIDI note on track ' + track);
      note.end = tick;
      if (pending.index === pending.queue.length) active.delete(key);
    }
  }
  if (active.size) throw Error('Missing MIDI note release on track ' + track);
  return Array.from(channels, ([channel, notes]) => ({ track, name, channel, notes }));
}

function makeClock(tempos: Tempo[], ppq: number) {
  let seconds = 0, previous = tempos[0];
  const segments = tempos.sort((a, b) => a.tick - b.tick).map(tempo => {
    seconds += (tempo.tick - previous.tick) * previous.micros / (ppq * 1e6);
    previous = tempo;
    return { ...tempo, seconds };
  });
  return (tick: number) => {
    let lo = 0, hi = segments.length;
    while (hi - lo > 1) {
      const mid = Math.floor((hi + lo) / 2);
      if (segments[mid].tick <= tick) lo = mid;
      else hi = mid;
    }
    const segment = segments[lo];
    return segment.seconds + (tick - segment.tick) * segment.micros / (ppq * 1e6);
  };
}

export function readBassMidi(data: Uint8Array): MidiPart[] {
  if (data.length > midiByteLimit) throw Error('Choose a MIDI file up to 2 MiB.');
  const file = new Reader(data);
  const header = file.chunk('MThd');
  const format = header.number(2), tracks = header.number(2), ppq = header.number(2);
  if (format > 1 || !tracks || (!format && tracks !== 1)) throw Error('Use MIDI format 0 or 1 with at least one track.');
  if (!ppq || ppq >= 32768) throw Error('Export with PPQ timing. SMPTE timing is unsupported.');
  if (tracks > 256) throw Error('Limit the MIDI file to 256 tracks.');
  const timeline = { tempos: [{ tick: 0, micros: 500000 }], events: 0 };
  const parts = Array.from({ length: tracks }, (_, i) => readTrack(file.chunk('MTrk'), i + 1, timeline)).flat();
  if (file.position !== data.length) throw Error('Unexpected data after the MIDI tracks.');
  if (!parts.length) throw Error('No pitched notes. Channel 10 is reserved for percussion.');
  const seconds = makeClock(timeline.tempos, ppq);
  return parts.map(part => ({
    ...part,
    notes: part.notes.map(({ pitch, tick, end }) => {
      const time = seconds(tick);
      return { pitch, time, duration: seconds(end) - time };
    }),
  }));
}
