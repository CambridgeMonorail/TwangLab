import { describe, expect, it } from 'vitest';
import { suggestKey } from './keySuggestion';

const chart = (...names: string[]) => names.map((name, time) => ({ name, time }));
// Opening and closing harmony from the analysed Bluesman chart.
const bluesman = chart('Bbm', 'Bbm/F', 'D#m', 'D#m/Bb', 'Bbm', 'Fm7', 'D#m', 'Bbm', 'N.C.', 'G#7', 'Bbm7');

describe('chart key suggestions', () => {
  it('suggests B-flat minor for Bluesman despite slash chords and enharmonic spelling', () => {
    expect(suggestKey(bluesman)).toBe('Bbm');
  });

  it('does not suggest a replacement for a saved key', () => {
    expect(suggestKey(bluesman, 'Ab')).toBeUndefined();
  });

  it('can suggest major and minor keys when the progression returns home', () => {
    expect(suggestKey(chart('C', 'F', 'G7', 'C'))).toBe('C');
    expect(suggestKey(chart('Am', 'Dm', 'E7', 'Am'))).toBe('Am');
  });

  it('leaves ambiguous, sparse, and mixed-tonic charts without a suggestion', () => {
    expect(suggestKey(chart('C', 'Am', 'F', 'G'))).toBeUndefined();
    expect(suggestKey(chart('Am', 'Am/E', 'Am'))).toBeUndefined();
    expect(suggestKey(chart('C', 'F', 'G', 'Cm', 'C'))).toBeUndefined();
  });
});
