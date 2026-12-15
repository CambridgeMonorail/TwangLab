import { useSyncExternalStore } from 'react';

// One clock per recording. It survives tab changes and has no subscribers
// outside the parts of the interface that display playback progress.
export function createPlaybackClock() {
  let time = 0;
  const listeners = new Set<() => void>();
  return {
    read: () => time,
    publish(next: number) {
      if (next === time) return;
      time = next;
      listeners.forEach(notify => notify());
    },
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
  };
}

export type PlaybackClock = ReturnType<typeof createPlaybackClock>;

export function usePlaybackTime(clock: PlaybackClock, select = (time: number) => time) {
  return useSyncExternalStore(clock.subscribe, () => select(clock.read()));
}
