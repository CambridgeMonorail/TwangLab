import type { PracticeMix } from '../utils/practiceMix';
import { FC, useCallback, useState, type ReactNode } from 'react';
import { PlaybackSurfaceContext } from './PlaybackSurface';
import { VideoPlayer } from './VideoPlayer';
import { ChordOverlay } from './ChordOverlay';
import { SongTitleDisplay } from './SongTitleDisplay';
import { InfoBox } from './InfoBox';
import { VignetteOverlay } from './VignetteOverlay';

import type { PracticeLoop } from '../types/state';

export type VideoContainerProps = {
  mix?: PracticeMix;
  studyVisible?: boolean;
  loopOverride?: PracticeLoop;
  className?: string;
  presenting?: boolean;
  showTitle?: boolean;
  showInfo?: boolean;
  topOverlay?: ReactNode;
  onMediaChange?: (element: HTMLMediaElement | null) => void;
  navigatorVisible?: boolean;
};

/**
 * VideoContainer component wraps the VideoPlayer and ChordOverlay components
 * to provide proper positioning and layering of the video and chord overlay.
 */
export const VideoContainer: FC<VideoContainerProps> = ({
  className = '', mix, loopOverride, studyVisible, presenting = false, showTitle = true, showInfo = true,
  topOverlay, navigatorVisible = false, onMediaChange,
}) => {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [media, setMedia] = useState<HTMLMediaElement | null>(null);
  const [navigatorPanel, setNavigatorPanel] = useState<HTMLElement | null>(null);
  const attachMedia = useCallback((element: HTMLMediaElement | null) => {
    setMedia(element);
    onMediaChange?.(element);
  }, [onMediaChange]);

  const stage = navigatorVisible && (presenting || studyVisible || !!loopOverride);
  return (
    <div className={presenting ? 'w-[min(100dvw,177.7778dvh)] min-w-0' : 'w-full min-w-0'}>
      {!presenting && showInfo && <InfoBox />}
      <div
        ref={setFrame}
        data-testid="video-container"
        className={`relative w-full aspect-video bg-black overflow-hidden ${presenting ? '' : 'rounded-lg'} ${topOverlay && !stage ? 'practice-video-frame' : 'min-h-0'} ${className}`}
      >
        {!topOverlay && (!presenting || showTitle) && <SongTitleDisplay titleOnly={presenting} />}
        <div className="absolute inset-0 w-full h-full">
          <VideoPlayer key={mix?.url ?? 'original'} mix={mix} loopOverride={loopOverride} onMediaChange={attachMedia} className={presenting || topOverlay ? '!h-full object-contain' : undefined} />
          {!stage && <ChordOverlay media={media} frame={frame} navigatorPanel={navigatorPanel}
            presenting={presenting} navigatorVisible={navigatorVisible} />}
          <VignetteOverlay />
        </div>
        <PlaybackSurfaceContext.Provider value={{ media, frame, setNavigatorPanel }}>
          {topOverlay}
        </PlaybackSurfaceContext.Provider>
      </div>
    </div>
  );
};
