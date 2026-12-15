import type { PracticeLoop } from '../types/state';

// Fired on the media element only when playback completes a practice loop.
export const loopWrapEvent = 'practice-loop-wrap';

export function readBeatTimes(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const beats = value.filter((beat): beat is number =>
    typeof beat === 'number' && Number.isFinite(beat) && beat >= 0,
  );
  return [...new Set(beats)].sort((a, b) => a - b);
}

export function snapLoopToBeats(
  loop: PracticeLoop, beats: readonly number[], duration: number,
): PracticeLoop | undefined {
  if (loop.end === undefined || loop.end <= loop.start) return;
  let bestStart: number | undefined;
  let bestStartDistance = Infinity;
  let bestDistance = Infinity;
  let snapped: PracticeLoop | undefined;

  // Keep the closest eligible A for each candidate B, so A is always before B.
  for (const beat of beats) {
    if (beat > duration) break;
    const distance = bestStartDistance + Math.abs(loop.end - beat);
    if (bestStart !== undefined && distance < bestDistance) {
      bestDistance = distance;
      snapped = { ...loop, start: bestStart, end: beat };
    }
    const startDistance = Math.abs(loop.start - beat);
    if (startDistance < bestStartDistance) {
      bestStart = beat;
      bestStartDistance = startDistance;
    }
  }
  return snapped;
}
