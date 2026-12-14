import { FC, type ReactNode } from 'react';
import { VideoPlayer } from './VideoPlayer';
import { ChordOverlay } from './ChordOverlay';
import { SongTitleDisplay } from './SongTitleDisplay';
import { InfoBox } from './InfoBox';
import { VignetteOverlay } from './VignetteOverlay';

export type VideoContainerProps = {
  className?: string;
  presenting?: boolean;
  showTitle?: boolean;
  showInfo?: boolean;
  topOverlay?: ReactNode;
  navigatorVisible?: boolean;
};

/**
 * VideoContainer component wraps the VideoPlayer and ChordOverlay components
 * to provide proper positioning and layering of the video and chord overlay.
 */
export const VideoContainer: FC<VideoContainerProps> = ({ className = '', presenting = false, showTitle = true, showInfo = true, topOverlay, navigatorVisible = false }) => {
  console.log('🎬 VideoContainer rendering');

  try {
    return (
      <div className={presenting ? 'w-[min(100dvw,177.7778dvh)] min-w-0' : 'w-full min-w-0'}>
        {!presenting && showInfo && <InfoBox />}
        <div
          data-testid="video-container"
          className={`relative w-full aspect-video bg-black overflow-hidden ${presenting ? '' : 'rounded-lg'} ${topOverlay ? 'practice-video-frame' : 'min-h-0'} ${className}`}
        >
          {/* Song title display overlay (top left) */}
          {!topOverlay && (!presenting || showTitle) && <SongTitleDisplay titleOnly={presenting} />}
          {/* Video and placeholder fill the container absolutely */}
          <div className="absolute inset-0 w-full h-full">
            <VideoPlayer className={presenting || topOverlay ? '!h-full object-contain' : undefined} />
            {/* Render ChordOverlay whenever we have chords, regardless of video state */}
            <ChordOverlay presenting={presenting} navigatorVisible={navigatorVisible} />
            {/* Subtle vignette overlay (topmost) */}
            <VignetteOverlay />
          </div>
          {topOverlay}
        </div>
      </div>
    );
  } catch (error) {
    console.error('💥 Error in VideoContainer:', error);
    return (
      <div className="flex items-center justify-center w-full h-full bg-red-100 text-red-800">
        Error rendering video container: {error instanceof Error ? error.message : 'Unknown error'}
      </div>
    );
  }
};
