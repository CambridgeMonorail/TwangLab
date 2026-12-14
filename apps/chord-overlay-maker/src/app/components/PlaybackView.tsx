import { FC } from 'react';
import { VideoContainer } from './VideoContainer';
import { PlaybackControls } from './PlaybackControls';
import { PracticeLoopControls } from './PracticeLoopControls';
import { useChordMaker } from '../context/ChordMakerContext';

export const PlaybackView: FC = () => {
  
  const { setActiveTab } = useChordMaker();


  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Change files Button */}
      <div className="w-full flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold">Playback</h2>
        <button
          onClick={() => setActiveTab('setup')}
          className="bg-muted hover:bg-muted/80 text-muted-foreground font-medium py-2 px-4 rounded-lg text-sm transition-colors duration-200"
        >
          Change files
        </button>
      </div>
      
      <VideoContainer />
      <PlaybackControls />
      <PracticeLoopControls />
    </div>
  );
};
