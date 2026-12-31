import { firstAfter } from './timeline';

// Sample actual animation callbacks only. Note timers can fire in bursts after a stall.
type FramePressure = 'reduce' | 'stalled';

function monitorFrames(report: (level: FramePressure) => void) {
  let last: number | undefined;
  let samples = 0;
  let slow = 0;
  let reduced = false;
  let done = false;
  return (now?: number) => {
    if (done) return;
    if (now === undefined || document.hidden) {
      last = undefined;
      samples = slow = 0;
      return;
    }
    if (last !== undefined) {
      // Four missed 24 fps budgets in twelve frames warrant a cheaper canvas.
      // Only flag severe persistent stalls after trying the lower resolution.
      if (now - last > (reduced ? 100 : 42)) slow++;
      if (++samples === 12) {
        if (slow >= 4) {
          report(reduced ? 'stalled' : 'reduce');
          done = reduced;
          reduced = true;
        }
        samples = slow = 0;
      }
    }
    last = now;
  };
}

// Keep paused seeks responsive without running an idle animation loop.
export function watchMediaFrames(media: HTMLMediaElement, paint: (time: number) => void,
  boundaries: readonly number[] = [], leadMs = 0, onPressure?: (level: FramePressure) => void) {
  const sample = onPressure && monitorFrames(onPressure);
  // Use the same visual clock for frames and boundary timers. Keep negative
  // pre-roll for scheduling so the first delayed attack gets its full delay.
  const displayTime = () => media.paused || media.ended || !leadMs
    ? media.currentTime
    : media.currentTime + leadMs * media.playbackRate / 1000;
  let frame: number | undefined;
  const draw = (now?: number) => {
    sample?.(media.seeking ? undefined : now);
    frame = undefined;
    paint(Math.max(0, displayTime()));
    if (!media.paused && !media.ended) frame = requestAnimationFrame(draw);
  };
  // The compositor can skip the attack frame. Wake both the tab and cue
  // at each written boundary, checking the media clock before highlighting.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    clearTimeout(timer);
    if (!boundaries.length || media.paused || media.seeking || media.ended || media.playbackRate <= 0) return;
    const now = displayTime();
    const next = boundaries[firstAfter(boundaries, now)];
    if (next === undefined) return;
    timer = setTimeout(() => {
      paint(Math.max(0, displayTime()));
      schedule();
    }, Math.max(8, (next - now) * 1000 / media.playbackRate));
  };
  const sync = () => {
    schedule();
    if (frame !== undefined) cancelAnimationFrame(frame);
    draw();
  };
  const events = ['loadedmetadata', 'play', 'playing', 'ratechange', 'pause', 'seeking', 'seeked', 'ended', 'emptied'];
  events.forEach(event => media.addEventListener(event, sync));
  sync();
  return () => {
    clearTimeout(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
    events.forEach(event => media.removeEventListener(event, sync));
  };
}
