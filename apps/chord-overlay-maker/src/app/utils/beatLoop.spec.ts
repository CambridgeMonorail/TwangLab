import { readBeatTimes, snapLoopToBeats } from './beatLoop';

describe('beat-aligned loop markers', () => {
  it('uses the closest beat for each marker and preserves the enabled setting', () => {
    expect(snapLoopToBeats(
      { start: 180, end: 225, enabled: true },
      [179.91, 180.32, 224.82, 225.24],
      280,
    )).toEqual({ start: 179.91, end: 224.82, enabled: true });
  });

  it('keeps the markers on distinct ordered beats when both are near the same beat', () => {
    expect(snapLoopToBeats(
      { start: 0.96, end: 1.12, enabled: false },
      [0, 1, 2, 3],
      2,
    )).toEqual({ start: 1, end: 2, enabled: false });
  });

  it('normalises beat timestamps and leaves a loop alone when there are too few usable beats', () => {
    const beats = readBeatTimes([4, 1, 1, -2, '2', NaN]);
    expect(beats).toEqual([1, 4]);
    expect(snapLoopToBeats({ start: 0, end: 2, enabled: true }, beats ?? [], 3)).toBeUndefined();
  });
});
