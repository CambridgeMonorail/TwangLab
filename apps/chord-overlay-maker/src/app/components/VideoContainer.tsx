import { FC } from 'react';
import { VideoPlayer } from './VideoPlayer';
import { ChordOverlay } from './ChordOverlay';

export type VideoContainerProps = {
  className?: string;
};

/**
 * VideoContainer component wraps the VideoPlayer and ChordOverlay components
 * to provide proper positioning and layering of the video and chord overlay.
 */
export const VideoContainer: FC<VideoContainerProps> = ({ className = '' }) => {
  return (
    <div className={`relative inline-block ${className}`}>
      <VideoPlayer />
      <ChordOverlay />
    </div>
  );
};
