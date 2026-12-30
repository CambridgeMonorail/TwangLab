import { FC, type ReactNode } from 'react';
import { VideoContainer } from '../VideoContainer';
import { PlaybackControls } from '../PlaybackControls';
import { MetadataEditor } from './MetadataEditor';
import { ChordCarousel } from './ChordCarousel';

/**
 * EditorLayout component provides a vertical layout optimized for editing.
 * Video player at the top, metadata editor in sidebar, and horizontal chord carousel below.
 */
export const EditorLayout: FC<{ tempoField: ReactNode }> = ({ tempoField }) => {
  return (
    <div className="h-full flex flex-col gap-3 p-4">
      {/* Top Section - Video and Metadata */}
      <div className="flex flex-col lg:flex-row gap-3 flex-shrink-0">
        {/* Video Player */}
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <VideoContainer className="w-full aspect-video" />
          <PlaybackControls className="w-full" />
        </div>

        {/* Metadata Editor Sidebar */}
        <div className="w-full lg:w-80 flex-shrink-0 flex">
          <MetadataEditor tempoField={tempoField} />
        </div>
      </div>

      {/* Bottom Section - Chord Carousel */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <ChordCarousel />
      </div>
    </div>
  );
};
