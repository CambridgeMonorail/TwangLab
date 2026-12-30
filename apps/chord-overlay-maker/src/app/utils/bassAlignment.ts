import type { MidiPart } from './bassMidi';
import { studyInstrument } from './instruments';

const tuning = studyInstrument('bass').tuning;
export const anchorNames = ['Early', 'Middle', 'Late'];

export function alignPart(part: MidiPart, offset: number, observed: string[], length: number) {
  if (!part.notes.length) throw Error('Select a channel with notes.');
  if (!Number.isFinite(offset)) throw Error('Enter a finite offset in seconds.');
  let release = -Infinity;
  const notes = part.notes.map(({ pitch, time: sourceTime, duration }) => {
    const time = sourceTime + offset;
    const warnings: string[] = [];
    if (time < release - 1e-8) warnings.push('Overlap');
    release = Math.max(release, time + duration);
    if (time < 0 || time + duration > length + 1e-8) warnings.push('Outside recording');
    if (pitch < tuning[0].midi || pitch > tuning[3].midi + 24) warnings.push('Out of range');
    return { pitch, sourceTime, time, duration, warnings };
  });
  const last = notes.length - 1;
  const anchors = [...new Set([0, Math.round(last / 2), last])].map(index => {
    const label = anchorNames[index === 0 ? 0 : index === last ? 2 : 1];
    const raw = observed[index];
    const heard = raw?.trim() && Number.isFinite(Number(raw)) ? Number(raw) : null;
    return { label, index, heard, difference: heard === null ? null : heard - notes[index].time };
  });
  const gaps = anchors.flatMap(a => a.difference === null ? [] : [a.difference]);
  const high = notes.filter(n => n.pitch >= 40).length;
  return {
    kind: 'bass-midi-draft', reviewed: false, track: part.track, channel: part.channel,
    name: part.name, offset, notes, anchors,
    drift: Math.max(...gaps) - Math.min(...gaps) > 0.05000001,
    checkOctave: high === notes.length || notes.some(n => n.warnings.includes('Out of range')),
  };
}

export type BassDraft = ReturnType<typeof alignPart>;
