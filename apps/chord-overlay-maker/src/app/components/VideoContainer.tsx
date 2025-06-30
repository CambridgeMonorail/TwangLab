import { FC } from 'react';
import { VideoPlayer } from './VideoPlayer';
import { ChordOverlay } from './ChordOverlay';
import { useChordMaker } from '../context/ChordMakerContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@chord-overlay-maker/ui';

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
      {/* Song metadata overlay */}
      {state.metadata && (
        <div
          className="absolute top-2 left-2 z-20 max-w-xs min-w-[180px]"
          data-testid="song-metadata-overlay"
          aria-label="Song metadata overlay"
        >
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg border border-gray-200 p-2">
            <CardHeader className="px-2 py-1">
              {state.metadata.songName && (
                <CardTitle className="text-base leading-tight truncate" title={state.metadata.songName}>
                  {state.metadata.songName}
                </CardTitle>
              )}
              {(state.metadata.bandName || state.metadata.key || state.metadata.bpm) && (
                <CardDescription className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs mt-0.5">
                  {state.metadata.bandName && (
                    <span className="font-medium" title={state.metadata.bandName}>{state.metadata.bandName}</span>
                  )}
                  {state.metadata.key && (
                    <span className="text-gray-600" title={`Key: ${state.metadata.key}`}>Key: {state.metadata.key}</span>
                  )}
                  {state.metadata.bpm && (
                    <span className="text-gray-600" title={`BPM: ${state.metadata.bpm}`}>BPM: {state.metadata.bpm}</span>
                  )}
                </CardDescription>
              )}
            </CardHeader>
          </Card>
        </div>
      )}
      <VideoPlayer />
      {/* Only render ChordOverlay when a video is loaded */}
      {state.videoUrl && <ChordOverlay />}
    </div>
  );
};
