import { FC } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

/**
 * InfoBox component renders video info (duration, resolution, file name, etc.) in the top right corner.
 * Styled to match the semi-transparent overlay style of SongTitleDisplay.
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

  // Extract file name from URL (if blob, show generic)
  let fileName = 'Video loaded';
  try {
    if (videoUrl.startsWith('blob:')) {
      fileName = 'Video loaded';
    } else {
      const url = new URL(videoUrl);
      fileName = decodeURIComponent(
        url.pathname.split('/').pop() || 'Video loaded'
      );
    }
  } catch {
    fileName = 'Video loaded';
  }

  return (
    <div
      data-testid="info-box"
      className={`absolute top-2 right-2 z-30 bg-card text-card-foreground rounded-lg shadow-lg font-sans min-w-[180px] max-w-xs whitespace-normal break-words px-4 py-2 backdrop-blur-sm ${className}`}
      style={{
        fontFamily: 'Inter, Roboto, Helvetica, Arial, sans-serif',
        padding: '10px',
        background: 'oklch(0.92 0.042 83.6 / 0.95)',
        color: 'oklch(0.41 0.077 74.3)',
      }}
    >
      <div className="text-xs font-semibold mb-1">Video Info</div>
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
