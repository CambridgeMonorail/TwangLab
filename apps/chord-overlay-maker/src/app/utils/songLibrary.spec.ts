import { describe, expect, it } from 'vitest';
import { preferredSongChart } from './songLibrary';

const analysis = {
  chords: [{ name: 'Bbm', time: 0 }],
  metadata: { songName: 'Analysis', key: 'Bbm', bpm: 89 },
};
const correction = {
  chords: [{ name: 'Bbm7', time: 0 }],
  metadata: { songName: 'Saved title', key: 'Db' },
};

describe('preferred chart metadata', () => {
  it('fills missing BPM without replacing a saved key or chord correction', () => {
    expect(preferredSongChart({ analysis, correction })).toEqual({
      ...correction,
      metadata: { ...correction.metadata, bpm: 89 },
    });
  });

  it('fills a missing key while preserving a saved BPM', () => {
    expect(preferredSongChart({
      analysis,
      correction: { ...correction, metadata: { bpm: 90 } },
    })?.metadata).toEqual({ key: 'Bbm', bpm: 90 });
  });
});
