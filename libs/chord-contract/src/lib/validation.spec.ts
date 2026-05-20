import { parseChordData, validateChordData } from './validation';

describe('chord contract validation', () => {
  it('accepts canonical object chord data', () => {
    const result = validateChordData({
      metadata: { songName: 'Song', bandName: 'Artist', key: 'Bb major', bpm: 106, genre: 'Folk' },
      chords: [
        { name: 'C', time: 0 },
        { name: 'Am', time: 4.2 },
      ],
    });

    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('accepts bare chord arrays for app import compatibility', () => {
    expect(validateChordData([{ name: 'C', time: 0 }]).isValid).toBe(true);
  });

  it('rejects missing chords in object form', () => {
    const result = validateChordData({ metadata: { bpm: 120 } });

    expect(result.isValid).toBe(false);
    expect(result.errors[0]?.field).toBe('chords');
  });

  it('rejects negative and unsorted chord times', () => {
    const result = validateChordData({
      chords: [
        { name: 'C', time: 2 },
        { name: 'G', time: -1 },
        { name: 'Am', time: 1 },
      ],
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.map((error) => error.message)).toContain('Chord time must be non-negative');
    expect(result.errors.map((error) => error.message)).toContain('Chord times must be sorted ascending');
  });

  it('rejects invalid bpm values', () => {
    const result = validateChordData({ metadata: { bpm: 240 }, chords: [{ name: 'C', time: 0 }] });

    expect(result.isValid).toBe(false);
    expect(result.errors[0]?.field).toBe('metadata.bpm');
  });

  it('normalizes parsed chords and display key metadata', () => {
    const data = parseChordData({
      metadata: { key: 'Bb major' },
      chords: [
        { name: 'C', time: 0 },
        { name: ' G ', time: 3 },
      ],
    });

    expect(data.metadata?.key).toBe('Bb');
    expect(data.chords).toEqual([
      { name: 'C', time: 0 },
      { name: 'G', time: 3 },
    ]);
  });
});
