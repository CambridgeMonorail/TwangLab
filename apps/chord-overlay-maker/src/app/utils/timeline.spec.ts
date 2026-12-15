import { chordsAt, visibleChords, analyzeChordDensity, calculateOptimalTimelineWindow, createTimelineConfig } from './timeline';
import type { Chord, SongMetadata } from '../types/data';

describe('Timeline Utilities', () => {
  describe('analyzeChordDensity', () => {
    it('should handle empty chord arrays', () => {
      const result = analyzeChordDensity([]);
      expect(result.averageChordDuration).toBe(4.0);
      expect(result.chordsPerSecond).toBe(0.25);
      expect(result.recommendedWindow).toBe(30);
    });

    it('should calculate correct chord density for 106 BPM, 2 chords/bar scenario', () => {
      // Simulate 106 BPM with 2 chords per bar (1.132s per chord)
      const chords: Chord[] = [
        { name: 'C', time: 0 },
        { name: 'F', time: 1.132 },
        { name: 'G', time: 2.264 },
        { name: 'C', time: 3.396 },
        { name: 'Am', time: 4.528 },
        { name: 'F', time: 5.660 }
      ];

      const analysis = analyzeChordDensity(chords);
      
      // Should be close to 1.132 seconds per chord
      expect(analysis.averageChordDuration).toBeCloseTo(1.132, 2);
      
      // Should recommend a smaller window than 30s for this density
      expect(analysis.recommendedWindow).toBeLessThan(30);
      expect(analysis.recommendedWindow).toBeGreaterThanOrEqual(18);
    });

    it('should handle very fast chord changes', () => {
      const fastChords: Chord[] = [
        { name: 'C', time: 0 },
        { name: 'F', time: 0.5 },
        { name: 'G', time: 1.0 },
        { name: 'C', time: 1.5 }
      ];

      const analysis = analyzeChordDensity(fastChords);
      expect(analysis.averageChordDuration).toBe(0.5);
      expect(analysis.recommendedWindow).toBeLessThan(20);
    });

    it('should handle slow chord changes', () => {
      const slowChords: Chord[] = [
        { name: 'C', time: 0 },
        { name: 'F', time: 4 },
        { name: 'G', time: 8 },
        { name: 'C', time: 12 }
      ];

      const analysis = analyzeChordDensity(slowChords);
      expect(analysis.averageChordDuration).toBe(4);
      expect(analysis.recommendedWindow).toBeGreaterThan(30);
    });
  });

  describe('calculateOptimalTimelineWindow', () => {
    it('should return default window when no BPM provided', () => {
      expect(calculateOptimalTimelineWindow()).toBe(30);
    });

    it('should return smaller window for faster BPM', () => {
      expect(calculateOptimalTimelineWindow(160)).toBeLessThan(
        calculateOptimalTimelineWindow(80)
      );
    });

    it('should prioritize chord analysis over BPM when available', () => {
      const fastChords: Chord[] = [
        { name: 'C', time: 0 },
        { name: 'F', time: 0.5 },
        { name: 'G', time: 1.0 }
      ];

      // Even with slow BPM, should use chord analysis (fast changes)
      const result = calculateOptimalTimelineWindow(80, 4, undefined, fastChords);
      expect(result).toBeLessThan(25); // Should be smaller due to fast chord changes
    });

    it('should handle musical structure calculations', () => {
      // 120 BPM, 4/4 time, 2 chords per bar
      const result = calculateOptimalTimelineWindow(120, 4, 2);
      expect(result).toBeGreaterThanOrEqual(18);
      expect(result).toBeLessThan(45);
    });
  });

  describe('createTimelineConfig', () => {
    it('uses a shorter steady window for a run of close chord changes', () => {
      const chords = [0, 0.813, 1.649, 3, 5, 8, 13].map(time => ({ name: 'Am7', time }));
      const config = createTimelineConfig(812, chords);
      expect(config.windowSeconds).toBeLessThan(10);
      expect(config.pixelsPerSecond * 0.813).toBeGreaterThan(70);
    });

    it('should create valid configuration for typical scenario', () => {
      const chords: Chord[] = [
        { name: 'C', time: 0 },
        { name: 'F', time: 1.132 },
        { name: 'G', time: 2.264 },
        { name: 'C', time: 3.396 }
      ];

      const metadata: SongMetadata = {
        bpm: 106,
        songName: 'Test Song'
      };

      const config = createTimelineConfig(1920, chords, metadata);

      expect(config.windowSeconds).toBeGreaterThanOrEqual(18);
      expect(config.windowSeconds).toBeLessThan(45);
      expect(config.pixelsPerSecond).toBeGreaterThan(0);
      expect(config.blockWidth).toBeGreaterThan(25);
      expect(config.blockWidth).toBeLessThanOrEqual(80);
      expect(config.minChordSpacing).toBe(config.blockWidth + 12);
    });

    it('should ensure no overlaps for 106 BPM scenario', () => {
      // Test the specific case from our analysis
      const chords: Chord[] = [
        { name: 'Bm', time: 0 },
        { name: 'D', time: 1.132 },
        { name: 'G', time: 2.264 },
        { name: 'A', time: 3.396 }
      ];

      const metadata: SongMetadata = { bpm: 106 };
      const config = createTimelineConfig(1920, chords, metadata);

      // Calculate spacing for consecutive chords
      const chordSpacing = 1.132 * config.pixelsPerSecond;
      
      // Should have safe margin (spacing > required separation)
      expect(chordSpacing).toBeGreaterThan(config.minChordSpacing);
      
      // Margin should be comfortable (at least 20px)
      const margin = chordSpacing - config.minChordSpacing;
      expect(margin).toBeGreaterThan(20);
    });
  });
});

describe('playback chord selection', () => {
  const chart = [{ name: 'C', time: 1 }, { name: 'F', time: 1.023 }, { name: 'G', time: 4 }];
  it.each([0, 1, 1.022, 1.023, 5])('keeps all views on the same chord at %s seconds', time => {
    const { current, next } = chordsAt(chart, time);
    expect(current).toBe(chart.filter(chord => chord.time <= time).at(-1));
    expect(next).toBe(chart.find(chord => chord.time > time));
    for (const mode of [
      { anchorCurrent: false, hidePast: false },
      { anchorCurrent: true, hidePast: false },
      { anchorCurrent: true, hidePast: true },
    ]) {
      const labels = visibleChords(chart, time, { ...mode, width: 320, playheadX: 100, pixelsPerSecond: 90 });
      expect(labels.find(label => label.state === 'current')?.name).toBe(current?.name);
      expect(labels.find(label => label.isNext)?.name).toBe(next?.name);
    }
  });
});

it('keeps the active and next cues across long gaps and includes the exact left edge', () => {
  const chart = [0, 10, 11, 12, 15, 100, 101].map(time => ({ time, name: 'C' }));
  const layout = { width: 200, playheadX: 100, pixelsPerSecond: 100, anchorCurrent: false, hidePast: false };
  expect(visibleChords(chart, 11, layout).map(chord => chord.time)).toEqual([10, 11, 12]);
  expect(visibleChords(chart, 80, layout).map(chord => chord.time)).toEqual([15, 100]);
  expect(visibleChords(chart, 200, layout).map(chord => chord.time)).toEqual([101]);
});
