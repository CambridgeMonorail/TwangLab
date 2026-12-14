import { FC, useMemo } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

/**
 * SongTitleDisplay component renders song metadata in the top left corner of the screen.
 * Displays key/BPM information on the first line and song/band names on the second line.
 * Only renders when metadata is available and contains displayable information.
 */
export const SongTitleDisplay: FC<{ titleOnly?: boolean }> = ({ titleOnly = false }) => {
  const { state } = useChordMaker();
  const { metadata } = state;
  const sourceName = state.sourceFile?.name;

  // Memoize the content to prevent re-renders when metadata hasn't changed
  const content = useMemo(() => {
    if (titleOnly) {
      const title = metadata?.songName || sourceName?.replace(/\.[^.]+$/, '');
      return title ? (
        <div data-testid="song-metadata-overlay" className="absolute left-4 top-4 z-30 max-w-[calc(100%-2rem)] break-words rounded-md bg-black/75 px-4 py-2 font-semibold text-white sm:text-lg">
          {title}
        </div>
      ) : null;
    }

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
    const emoji = '';
    return (
      <div
        data-testid="song-metadata-overlay"
        className="absolute top-2 left-2 z-30 rounded-lg font-sans max-w-[calc(100%-1rem)] sm:max-w-md whitespace-normal break-words px-4 py-2"
        style={{
          fontFamily: 'Inter, Roboto, Helvetica, Arial, sans-serif',
          padding: '10px',
          background: 'rgba(0, 0, 0, 0.5)',
          color: '#FFFFFF',
          border: '1px solid rgba(255, 255, 255, 0.5)',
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
            className="text-sm sm:text-lg font-bold leading-tight"
          >
            {secondLine}
          </div>
        )}
      </div>
    );
  }, [metadata, sourceName, titleOnly]);

  return content;
};