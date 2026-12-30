import { firstAfter } from './timeline';

// Keep paused seeks responsive without running an idle animation loop.
export function watchMediaFrames(media: HTMLMediaElement, paint: (time: number) => void,
  boundaries: readonly number[] = []) {
  let frame: number | undefined;
  const draw = () => {
    frame = undefined;
    paint(media.currentTime);
    if (!media.paused && !media.ended) frame = requestAnimationFrame(draw);
  };
  // The compositor can skip the attack frame. Wake both the tab and cue
  // at each written boundary, checking the media clock before highlighting.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    clearTimeout(timer);
    if (!boundaries.length || media.paused || media.seeking || media.ended || media.playbackRate <= 0) return;
    const now = media.currentTime;
    const next = boundaries[firstAfter(boundaries, now)];
    if (next === undefined) return;
    timer = setTimeout(() => {
      paint(media.currentTime);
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
