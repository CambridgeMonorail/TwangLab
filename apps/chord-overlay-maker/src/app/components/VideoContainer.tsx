import { FC } from 'react';
import { VideoPlayer } from './VideoPlayer';
import { ChordOverlay } from './ChordOverlay';
import { SongTitleDisplay } from './SongTitleDisplay';
import { InfoBox } from './InfoBox';
import { VignetteOverlay } from './VignetteOverlay';

export type VideoContainerProps = {
  className?: string;
};

/**
 * VideoContainer component wraps the VideoPlayer and ChordOverlay components
 * to provide proper positioning and layering of the video and chord overlay.
 */
export const VideoContainer: FC<VideoContainerProps> = ({ className = '' }) => {

  return (
    <div
      data-testid="video-container"
      className={`relative w-full aspect-video bg-black rounded-lg overflow-hidden ${className}`}
      style={{ minHeight: 0 }}
    >
      {/* Song title display overlay (top left) */}
      <SongTitleDisplay />
      {/* Info box overlay (top right) */}
      <InfoBox />
      {/* Video and placeholder fill the container absolutely */}
      <div className="absolute inset-0 w-full h-full">
        <VideoPlayer />
        {/* Render ChordOverlay whenever we have chords, regardless of video state */}
        <ChordOverlay />
        {/* Subtle vignette overlay (topmost) */}
        <VignetteOverlay />
      </div>
    </div>
  );
};
