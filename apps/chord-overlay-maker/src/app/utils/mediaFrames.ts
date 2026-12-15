// Keep paused seeks responsive without running an idle animation loop.
export function watchMediaFrames(media: HTMLMediaElement, paint: (time: number) => void) {
  let frame: number | undefined;
  const draw = () => {
    frame = undefined;
    paint(media.currentTime);
    if (!media.paused && !media.ended) frame = requestAnimationFrame(draw);
  };
  const sync = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    draw();
  };
  const events = ['loadedmetadata', 'play', 'pause', 'seeking', 'seeked', 'ended', 'emptied'];
  events.forEach(event => media.addEventListener(event, sync));
  sync();
  return () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    events.forEach(event => media.removeEventListener(event, sync));
  };
}
