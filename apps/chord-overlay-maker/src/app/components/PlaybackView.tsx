import { FC, useEffect } from 'react';
import { VideoContainer } from './VideoContainer';
import { PlaybackControls } from './PlaybackControls';
import { useChordMaker } from '../context/ChordMakerContext';

export const PlaybackView: FC = () => {
  const { state, setVideoDimensions, setActiveTab } = useChordMaker();

  // Effect to ensure video dimensions are reset when entering playback view
  useEffect(() => {
    // If we have a video URL but no dimensions, reset the dimensions
    // This will force the video to reload and set dimensions properly
    if (state.videoUrl && !state.videoDimensions) {
      // Reset dimensions to trigger proper video loading
      setVideoDimensions(null);
    }
  }, [state.videoUrl, state.videoDimensions, setVideoDimensions]);

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Change Files Button */}
      <div className="w-full flex justify-end mb-2">
        <button
          onClick={() => setActiveTab('setup')}
          className="bg-muted hover:bg-muted/80 text-muted-foreground font-medium py-2 px-4 rounded-lg text-sm transition-colors duration-200"
        >
          Change Files
        </button>
      </div>
      
      <VideoContainer />
      <PlaybackControls />
    </div>
  );
};
