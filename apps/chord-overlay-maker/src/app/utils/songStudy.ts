import type { Chord, SongStudy } from '../types/data';
import { chordsAt, firstAfter } from './timeline';
import { studyInstrument } from './instruments';
import type { PracticeNote } from './practiceNavigator';

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export function studyLine(study: SongStudy): PracticeNote[] {
  const { tuning } = studyInstrument(study.instrument);
  return study.notes.map(note => {
    const string = tuning.length - note.string;
    const midi = tuning[string].midi + note.fret;
    return { string, midi, pitch: midi % 12, fret: note.fret, time: note.time,
      target: note.target, sustain: note.duration, chord: names[midi % 12] };
  });
}

export function studyRelease(note: PracticeNote) {
  return note.time + (note.sustain ?? 0);
}

// The new attack owns a shared boundary. Even a short written gap is a rest.
export function studyPlayback(notes: readonly PracticeNote[], time: number) {
  const index = firstAfter(notes, time);
  const last = notes[index - 1];
  const active = last && time < studyRelease(last) ? last : undefined;
  return { active, following: notes[index] };
}

export function studyCue(study: SongStudy, chords: readonly Chord[], notes: readonly PracticeNote[], time: number) {
  const { active, following } = studyPlayback(notes, time);
  const harmony = chordsAt(chords, time);
  return {
    note: active ?? following,
    sounding: !!active,
    following,
    section: study.sections[Math.max(0, firstAfter(study.sections, time) - 1)].cue,
    current: harmony.current?.name,
    next: harmony.next?.name,
  };
}
