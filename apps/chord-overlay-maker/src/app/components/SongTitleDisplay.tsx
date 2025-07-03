import { FC, useMemo } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

/**
 * SongTitleDisplay component renders song metadata in the top left corner of the screen.
 * Displays key/BPM information on the first line and song/band names on the second line.
 * Only renders when metadata is available and contains displayable information.
 */
export const SongTitleDisplay: FC = () => {
  const { state } = useChordMaker();
  const { metadata } = state;

  // Memoize the content to prevent re-renders when metadata hasn't changed
  const content = useMemo(() => {
    // Don't render if no metadata or no displayable fields
    if (!metadata || (!metadata.genre && !metadata.key && !metadata.bpm && !metadata.songName && !metadata.bandName)) {
      return null;
    }

    // Build the first line: "Genre Key backing track - BPM bpm"
    const buildFirstLine = (): string | null => {
      const parts: string[] = [];

      if (metadata.genre) {
        parts.push(metadata.genre);
      }

      if (metadata.key) {
        parts.push(`${metadata.key} backing track`);
      }

      if (metadata.bpm) {
        parts.push(`${metadata.bpm} bpm`);
      }

      return parts.length > 0 ? parts.join(' - ') : null;
    };

    // Build the second line: "Song Name - Band Name"
    const buildSecondLine = (): string | null => {
      const parts: string[] = [];

      if (metadata.songName) {
        parts.push(metadata.songName);
      }

      if (metadata.bandName) {
        parts.push(metadata.bandName);
      }

      return parts.length > 0 ? parts.join(' - ') : null;
    };

    const firstLine = buildFirstLine();
    const secondLine = buildSecondLine();

    // Don't render if no content to display
    if (!firstLine && !secondLine) {
      return null;
    }

    // Optionally add a guitar emoji for branding
    const emoji = '🎸';
    return (
      <div
        data-testid="song-metadata-overlay"
        className="absolute top-2 left-2 z-30 bg-card text-card-foreground rounded-lg shadow-lg font-sans min-w-[260px] max-w-md whitespace-normal break-words px-4 py-2 backdrop-blur-sm"
        style={{
          fontFamily: 'Inter, Roboto, Helvetica, Arial, sans-serif',
          padding: '10px',
          background: 'oklch(0.92 0.042 83.6 / 0.95)',
          color: 'oklch(0.41 0.077 74.3)',
        }}
      >
        {firstLine && (
          <div
            data-testid="song-metadata-line"
            className="text-sm font-semibold leading-tight flex items-center gap-1"
          >
            <span aria-hidden="true">{emoji}</span>
            {firstLine}
          </div>
        )}
        {secondLine && (
          <div
            data-testid="song-info-line"
            className="text-lg font-bold leading-tight"
          >
            {secondLine}
          </div>
        )}
      </div>
    );
  }, [metadata]);

  return content;
};