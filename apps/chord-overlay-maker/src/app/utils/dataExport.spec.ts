import { validateChordData } from './dataExport';

describe('validateChordData', () => {
  it('preserves distinct, closely spaced analysis events', () => {
    const result = validateChordData([
      { name: 'N.C.', time: 0 },
      { name: 'Dm', time: 0.023 },
    ], null);

    expect(result.isValid).toBe(true);
  });

  it('rejects simultaneous chord events', () => {
    const result = validateChordData([
      { name: 'Dm', time: 1 },
      { name: 'Bb', time: 1 },
    ], null);

    expect(result.isValid).toBe(false);
  });
});
