import { decodeChart, validateChordData } from './validation';

describe('validateChordData', () => {
  it('preserves distinct, closely spaced analysis events', () => {
    const result = validateChordData([
      { name: 'N.C.', time: 0 },
      { name: 'Dm', time: 0.023 },
    ]);

    expect(result.isValid).toBe(true);
  });

  it('rejects simultaneous chord events', () => {
    const result = validateChordData([
      { name: 'Dm', time: 1 },
      { name: 'Bb', time: 1 },
    ]);

    expect(result.isValid).toBe(false);
  });

  it('reports both original positions before sorting', () => {
    expect(() => decodeChart([{ name: 'C', time: 2 }, { name: 'G', time: 1 }, { name: 'D', time: 2 }]))
      .toThrow('positions 1 and 3');
  });

  it('orders legacy charts and round-trips nested metadata without mutating the input', () => {
    const chords = [{ time: 2, name: 'G' }, { time: 0, name: 'C' }];
    const chart = decodeChart({ chords, key: 'Am', bpm: 95 });
    expect(chart).toEqual({ chords: [chords[1], chords[0]], metadata: { key: 'Am', bpm: 95 } });
    expect(decodeChart(JSON.parse(JSON.stringify(chart)))).toEqual(chart);
    expect(decodeChart(chords).chords).toEqual(chart.chords);
  });

  it.each([[], [{ time: -1, name: 'G' }], [{ time: Infinity, name: 'C' }], [{ time: 0, name: ' ' }]]
    .map(chords => ({ chords })))('rejects invalid events $chords', chart => {
    expect(validateChordData(chart).isValid).toBe(false);
  });
});
