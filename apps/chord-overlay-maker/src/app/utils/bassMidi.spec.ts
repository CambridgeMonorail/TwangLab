import { describe, expect, it } from 'vitest';
import { midiByteLimit, readBassMidi } from './bassMidi';
import { alignPart } from './bassAlignment';

function midi(...tracks: number[][]) {
  return Uint8Array.from([
    77, 84, 104, 100, 0, 0, 0, 6, 0, tracks.length > 1 ? 1 : 0, 0, tracks.length, 0, 100,
    ...tracks.flatMap(events => [77, 84, 114, 107, 0, 0, 0, events.length + 4, ...events, 0, 255, 47, 0]),
  ]);
}

const line = [50, 144, 28, 90, 100, 28, 0, 0, 28, 90, 50, 128, 28, 20, 50, 144, 33, 90, 50, 33, 0];
describe('local bass MIDI', () => {
  it('handles running status, zero velocity, a pickup, repeated attacks and silence', () => {
    expect(readBassMidi(midi(line))[0].notes).toEqual([
      { pitch: 28, time: 0.25, duration: 0.5 },
      { pitch: 28, time: 0.75, duration: 0.25 },
      { pitch: 33, time: 1.25, duration: 0.25 },
    ]);
  });

  it('uses tempo changes across held notes even when the clock track comes last', () => {
    const tempo = [100, 255, 81, 3, 15, 66, 64, 100, 255, 81, 3, 7, 161, 32];
    const parts = readBassMidi(midi(line, tempo));
    expect(parts[0].notes.map(n => [n.time, n.duration])).toEqual([[0.25, 0.75], [1, 0.5], [1.75, 0.25]]);
  });

  it('splits channels and tracks, skips percussion and handles multi-byte ticks', () => {
    const part = [0, 255, 3, 1, 66, 0, 193, 32, 0, 153, 42, 99, 0, 145, 40, 64, 129, 72, 129, 40, 0];
    const parts = readBassMidi(midi([...part, ...line], line));
    expect(parts.map(p => [p.track, p.channel, p.name])).toEqual([[1, 2, 'B'], [1, 1, 'B'], [2, 1, '']]);
    expect(parts[0].notes[0].duration).toBe(1);
  });

  it('rejects malformed, unsupported, oversized and empty files', () => {
    for (const track of [[], [0, 153, 36, 90], [0, 144, 28, 90], [0, 28, 90], [0, 255, 81, 3, 0, 0, 0],
      [128, 128, 128, 128, 0], [0, 144, 255, 2]]) expect(() => readBassMidi(midi(track))).toThrow();
    expect(() => readBassMidi(midi(line).slice(0, -1))).toThrow(/Truncated/);
    expect(() => readBassMidi(new Uint8Array(midiByteLimit + 1))).toThrow(/2 MiB/);
    const bytes = midi(line);
    bytes[12] = 128;
    expect(() => readBassMidi(bytes)).toThrow(/PPQ/);
    bytes[9] = 2;
    expect(() => readBassMidi(bytes)).toThrow(/format/);
  });

  it('retains original seconds and pitch and distinguishes a constant delay from drift', () => {
    const [part] = readBassMidi(midi(line));
    const draft = alignPart(part, 0.125, ['0.375', '0.875', '1.375'], 2);
    expect(draft).toMatchObject({ reviewed: false, drift: false, track: 1, channel: 1, checkOctave: false });
    expect(draft.notes.map(n => n.time)).toEqual([0.375, 0.875, 1.375]);
    expect(draft.notes.map(n => n.sourceTime)).toEqual(part.notes.map(n => n.time));
    expect(alignPart(part, 0, ['0.375', '', '1.45'], 2).drift).toBe(true);
    expect(alignPart(part, 0, [], 2).notes[0].time).toBe(0.25);
  });

  it('flags overlaps, boundaries and suspect octaves without rewriting the source', () => {
    const [part] = readBassMidi(midi([0, 144, 27, 90, 50, 27, 90, 50, 27, 0, 50, 27, 0]));
    const draft = alignPart(part, -0.1, [], 0.5);
    expect(draft.notes[0].warnings).toEqual(['Outside recording', 'Out of range']);
    expect(draft.notes[1].warnings).toContain('Overlap');
    expect(draft.notes[1].pitch).toBe(27);
    expect(draft.checkOctave).toBe(true);
    expect(() => alignPart({ ...part, notes: [] }, 0, [], 1)).toThrow(/Select/);
  });
});
