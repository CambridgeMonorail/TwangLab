import { describe, expect, it } from 'vitest';
import { preferredSongChart, readLibrary } from './songLibrary';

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

describe('library recovery', () => {
  const media = new File([], 'example.wav');
  const song = { id: 'one', media, updatedAt: 10, analysis, correction };

  it('isolates damaged records and retains a usable analysis without rewriting the correction', () => {
    const damaged = { ...song, correction: { chords: [{ time: -1, name: 'G' }] } };
    const { songs, warnings } = readLibrary([null, { ...song, media: null }, damaged]);
    expect(songs).toHaveLength(1);
    expect(preferredSongChart(songs[0])).toEqual(analysis);
    expect(warnings.join(' ')).toContain('example.wav');
    expect(damaged.correction.chords[0].time).toBe(-1);
  });

  it('normalizes old stored charts and drops unsafe playback settings', () => {
    const { songs } = readLibrary([{
      ...song, playbackRate: Infinity, practiceLoop: { start: '0', enabled: true },
      beats: [1, -1, 0, 1], correction: { chords: [{ name: 'F', time: 2 }, { name: 'C', time: 0 }] },
    }]);
    expect(songs[0].correction?.chords.map(chord => chord.name)).toEqual(['C', 'F']);
    expect(songs[0].practiceLoop).toBeUndefined();
    expect(songs[0].playbackRate).toBeUndefined();
    expect(songs[0].beats).toEqual([0, 1]);
  });
});
