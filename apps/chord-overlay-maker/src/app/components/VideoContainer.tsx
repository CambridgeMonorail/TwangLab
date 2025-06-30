import { FC } from 'react';
import { VideoPlayer } from './VideoPlayer';
import { ChordOverlay } from './ChordOverlay';
import { SongTitleDisplay } from './SongTitleDisplay';
import { useChordMaker } from '../context/ChordMakerContext';

export type VideoContainerProps = {
  className?: string;
};

/**
 * VideoContainer component wraps the VideoPlayer and ChordOverlay components
 * to provide proper positioning and layering of the video and chord overlay.
 */
export const VideoContainer: FC<VideoContainerProps> = ({ className = '' }) => {
  const { state } = useChordMaker();

  return (
    <div 
      data-testid="video-container"
      className={`relative inline-block bg-black rounded-lg overflow-hidden ${className}`}
    >
      {/* Song title display overlay (now the only overlay) */}
      <SongTitleDisplay />
      <VideoPlayer />
      {/* Only render ChordOverlay when a video is loaded */}
      {state.videoUrl && <ChordOverlay />}
    </div>
  );
};
