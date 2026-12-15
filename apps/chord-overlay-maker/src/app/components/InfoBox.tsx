import { FC } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

/**
 * InfoBox shows the file name, dimensions and duration above the media.
 */
export type InfoBoxProps = {
  className?: string;
};

export const InfoBox: FC<InfoBoxProps> = ({ className = '' }) => {
  const { state } = useChordMaker();
  const { videoUrl, videoDimensions, duration } = state;

  // Only render if video is loaded
  if (!videoUrl) return null;

  // Format duration as mm:ss
  const formatDuration = (seconds: number | undefined) => {
    if (!seconds || isNaN(seconds)) return '';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const fileName = state.sourceFile?.name ?? (videoUrl.startsWith('blob:')
    ? 'Recording loaded'
    : videoUrl.split('/').pop() || 'Recording loaded');

  return (
    <div
      data-testid="info-box"
      className={`mb-2 flex min-w-0 max-w-full flex-wrap items-baseline gap-x-3 text-sm text-muted-foreground ${className}`}
    >
      <div className="text-sm font-medium truncate" title={fileName}>
        {fileName}
      </div>
      <div className="text-xs mt-1">
        {videoDimensions && (
          <span>
            {videoDimensions.width}×{videoDimensions.height} px
          </span>
        )}
        {videoDimensions && duration && <span className="mx-1">•</span>}
        {duration && <span>{formatDuration(duration)}</span>}
      </div>
    </div>
  );
};
