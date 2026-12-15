import { createContext, useContext } from 'react';

type PlaybackSurface = {
  media: HTMLMediaElement | null;
  frame: HTMLDivElement | null;
  setNavigatorPanel: (panel: HTMLElement | null) => void;
};

export const PlaybackSurfaceContext = createContext<PlaybackSurface | null>(null);

export function usePlaybackSurface() {
  const surface = useContext(PlaybackSurfaceContext);
  if (!surface) throw new Error('Navigator requires a VideoContainer');
  return surface;
}
