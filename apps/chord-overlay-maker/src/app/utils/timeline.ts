import type { Chord, SongMetadata } from '../types/data';

export interface TimelineConfig {
  windowSeconds: number;
  pixelsPerSecond: number;
  minChordSpacing: number;
  blockWidth: number;
}

export interface ChordDensityAnalysis {
  averageChordDuration: number;
  chordsPerSecond: number;
  fastestChordChange: number;
  recommendedWindow: number;
}

/**
 * Analyzes chord density and timing patterns from chord data.
 * This provides the foundation for adaptive timeline scaling.
 */
export const analyzeChordDensity = (chords: Chord[]): ChordDensityAnalysis => {
  if (chords.length < 2) {
    return {
      averageChordDuration: 4.0,
      chordsPerSecond: 0.25,
      fastestChordChange: 4.0,
      recommendedWindow: 30
    };
  }

  // Calculate durations between consecutive chords
  const durations = chords.slice(1).map((chord, index) => 
    chord.time - chords[index].time
  );

  const averageChordDuration = durations.reduce((sum, duration) => sum + duration, 0) / durations.length;
  const fastestChordChange = Math.min(...durations);
  const chordsPerSecond = 1 / averageChordDuration;

  // Target 8-12 visible chords for optimal readability
  const targetChords = 10;
  const recommendedWindow = Math.max(18, Math.min(45, targetChords / chordsPerSecond));

  return {
    averageChordDuration,
    chordsPerSecond,
    fastestChordChange,
    recommendedWindow: Math.round(recommendedWindow)
  };
};

/**
 * Calculates optimal timeline window based on BPM and chord density.
 * This replaces the hardcoded 30-second window with intelligent scaling.
 */
export const calculateOptimalTimelineWindow = (
  bpm?: number,
  timeSignature = 4,
  chordsPerBar?: number,
  chords?: Chord[]
): number => {
  // Use chord density analysis if chords are available (most accurate)
  if (chords && chords.length > 1) {
    const analysis = analyzeChordDensity(chords);
    return analysis.recommendedWindow;
  }

  // Fallback to BPM-based calculation when chord data isn't available
  if (!bpm) return 30; // Default window

  if (chordsPerBar && bpm) {
    // Calculate based on musical structure (BPM + chords per bar)
    const beatsPerMinute = bpm;
    const chordsPerMinute = (beatsPerMinute / timeSignature) * chordsPerBar;
    const chordsPerSecond = chordsPerMinute / 60;
    
    const targetChords = 10;
    const optimalWindow = targetChords / chordsPerSecond;
    return Math.max(18, Math.min(45, Math.round(optimalWindow)));
  }

  // BPM-based ranges (fallback when no chord structure info available)
  if (bpm < 80) return 40;      // Slower songs: longer window
  if (bpm < 120) return 30;     // Medium tempo: current window  
  if (bpm < 160) return 25;     // Faster songs: shorter window
  return 20;                    // Very fast: much shorter window
};

/**
 * Calculates optimal block width based on available spacing.
 * Ensures chords don't overlap by adapting block size to available space.
 */
export const calculateOptimalBlockWidth = (
  timelineWindow: number,
  canvasWidth: number,
  averageChordDuration: number,
  minPadding = 12
): number => {
  const pixelsPerSecond = canvasWidth / timelineWindow;
  const availableWidth = averageChordDuration * pixelsPerSecond;
  const maxSafeWidth = availableWidth - minPadding;
  
  return Math.max(25, Math.min(80, Math.floor(maxSafeWidth)));
};

/**
 * Creates complete timeline configuration with adaptive scaling.
 * This is the main function that replaces the static timeline configuration.
 */
export const createTimelineConfig = (
  canvasWidth: number,
  chords: Chord[],
  metadata?: SongMetadata
): TimelineConfig => {
  const defaultWindow = calculateOptimalTimelineWindow(
    metadata?.bpm,
    4, // Assume 4/4 time for now - could be made configurable
    undefined, // Let it analyze from chords automatically
    chords
  );

  // Scale once per chart and canvas size. The short intervals matter more
  // than the song-wide average, but a single close pair should not set the scale.
  const intervals = chords.slice(1).map((chord, index) => chord.time - chords[index].time)
    .filter(interval => interval > 0)
    .sort((a, b) => a - b);
  const denseInterval = intervals[Math.floor(intervals.length / 5)];
  const denseWindow = Math.max(6, canvasWidth * denseInterval / 76);
  const windowSeconds = denseInterval === undefined ? defaultWindow : Math.min(defaultWindow, denseWindow);

  const pixelsPerSecond = canvasWidth / windowSeconds;
  const analysis = analyzeChordDensity(chords);
  const blockWidth = calculateOptimalBlockWidth(
    defaultWindow,
    canvasWidth,
    analysis.averageChordDuration
  );

  return {
    windowSeconds,
    pixelsPerSecond,
    minChordSpacing: blockWidth + 12, // Block width plus padding
    blockWidth
  };
};

/**
 * Utility function to detect potential chord overlaps before rendering.
 * Used for debugging and validation during development.
 */
export const detectPotentialOverlaps = (
  chords: Chord[],
  config: TimelineConfig,
  currentTime: number,
  canvasWidth: number
): Array<{
  chord1: Chord;
  chord2: Chord;
  actualSeparation: number;
  requiredSeparation: number;
  overlapAmount: number;
}> => {
  const playheadX = canvasWidth / 2;
  const overlaps: Array<{
    chord1: Chord;
    chord2: Chord;
    actualSeparation: number;
    requiredSeparation: number;
    overlapAmount: number;
  }> = [];

  for (let i = 0; i < chords.length - 1; i++) {
    const chord1 = chords[i];
    const chord2 = chords[i + 1];

    // Calculate screen positions
    const x1 = playheadX + ((chord1.time - currentTime) * config.pixelsPerSecond);
    const x2 = playheadX + ((chord2.time - currentTime) * config.pixelsPerSecond);

    const actualSeparation = Math.abs(x2 - x1);
    const requiredSeparation = config.minChordSpacing;

    if (actualSeparation < requiredSeparation) {
      overlaps.push({
        chord1,
        chord2,
        actualSeparation,
        requiredSeparation,
        overlapAmount: requiredSeparation - actualSeparation
      });
    }
  }

  return overlaps;
};

// Chords, practice notes and beat times are ordered at their input boundaries.
export function firstAfter(events: readonly (number | { time: number })[], time: number) {
  let low = 0;
  let high = events.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const event = events[middle];
    if ((typeof event === 'number' ? event : event.time) <= time) low = middle + 1;
    else high = middle;
  }
  return low;
}

export function chordsAt(chart: readonly Chord[], time: number) {
  const index = firstAfter(chart, time) - 1;
  return { index, current: chart[index], next: chart[index + 1] };
}

export type TimelineChord = Chord & {
  x: number;
  state: 'past' | 'current' | 'upcoming';
  timeUntil: number;
  isNext: boolean;
};

export function visibleChords(chart: readonly Chord[], time: number, layout: {
  width: number;
  playheadX: number;
  pixelsPerSecond: number;
  anchorCurrent: boolean;
  hidePast: boolean;
}): TimelineChord[] {
  const { index, current, next } = chordsAt(chart, time);
  const visible: TimelineChord[] = [];
  // Include the event on or just before the left edge. It can still be
  // the active chord even when it began far outside the visible window.
  const leftTime = time - layout.playheadX / layout.pixelsPerSecond;
  const start = layout.hidePast ? index : firstAfter(chart, leftTime) - 1;
  for (let i = Math.max(0, start); i < chart.length; i++) {
    const chord = chart[i];
    const state = chord === current ? 'current' : chord.time > time ? 'upcoming' : 'past';
    const timeUntil = chord.time - time;
    const x = layout.anchorCurrent && chord === current
      ? layout.playheadX : layout.playheadX + timeUntil * layout.pixelsPerSecond;
    if (chord !== current && chord !== next) {
      if (x < 0) continue;
      if (x > layout.width) break;
    }
    visible.push({ ...chord, state, x, timeUntil, isNext: chord === next });
  }
  return visible;
}
