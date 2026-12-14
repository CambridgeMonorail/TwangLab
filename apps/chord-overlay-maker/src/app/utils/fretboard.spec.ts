import { describe, expect, it } from 'vitest';
import { cagedShapeNames, cagedVoicing, chordHarmony, fretPitch, pentatonic, scaleFromKey, triadVoicings } from './fretboard';

describe('practice fretboard', () => {
  it('maps the open strings and octave in standard tuning', () => {
    for (const fret of [0, 12, 24]) {
      expect(Array.from({ length: 6 }, (_, string) => fretPitch(string, fret))).toEqual([4, 9, 2, 7, 11, 4]);
    }
  });

  it('keeps major and minor pentatonic separate from charted chord tones', () => {
    expect(scaleFromKey('B♭ minor')).toEqual({ tonic: 10, quality: 'minor' });
    expect([...pentatonic(0, 'major').keys()]).toEqual([0, 2, 4, 7, 9]);
    expect([...pentatonic(0, 'minor').keys()]).toEqual([0, 3, 5, 7, 10]);
    expect(chordHarmony('F').tones.get(5)?.role).toBe('Root');
    expect(chordHarmony('G/B').tones.get(11)?.role).toBe('Third');
    expect(chordHarmony('C / F♯').tones.get(6)?.role).toBe('Slash bass');
    expect(chordHarmony('Cmaj7#11/G').tones.has(6)).toBe(true);
    expect(chordHarmony('N.C.').tones.size).toBe(0);
  });

  it('transposes each CAGED voicing to the requested major chord', () => {
    for (const shape of cagedShapeNames) {
      const pitches = cagedVoicing(10, shape).flatMap((fret, string) => fret === null ? [] : [fretPitch(string, fret)]);
      expect(new Set(pitches)).toEqual(new Set([10, 2, 5]));
    }
  });

  it('finds the correct inversion on adjacent strings', () => {
    const triad = chordHarmony('G/B').triad;
    expect(triad).toEqual([7, 11, 2]);
    expect(triadVoicings(triad ?? [], 2, 0, 0, 12)).toContainEqual([5, 4, 3]);
    expect(triadVoicings(triad ?? [], 3, 1, 0, 12)).toContainEqual([4, 3, 3]);
    expect(triadVoicings(triad ?? [], 3, 2, 0, 12)).toContainEqual([7, 8, 7]);
    expect(chordHarmony('Csus4').triad).toBeUndefined();
    expect(chordHarmony('Bø7').triad).toEqual([11, 2, 5]);
  });
});
