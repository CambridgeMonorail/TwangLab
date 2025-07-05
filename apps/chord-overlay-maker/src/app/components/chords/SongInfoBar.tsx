
import { FC } from 'react';
import { SongMetadata } from '@chord-overlay-maker/utils';

export type SongInfoBarProps = {
  metadata: SongMetadata;
};

export const SongInfoBar: FC<SongInfoBarProps> = ({ metadata }) => {
  // Only render if at least one metadata field exists
  const hasMetadata = Boolean(
    metadata.songName || 
    metadata.bandName || 
    metadata.key || 
    metadata.bpm || 
    metadata.genre
  );

  if (!hasMetadata) {
    return null;
  }

  return (
    <div className="rounded-md bg-muted p-2 text-sm text-muted-foreground flex flex-wrap gap-x-2 items-center font-sans">
      <span role="img" aria-label="musical note">🎵</span>
      {metadata.songName && <span>{metadata.songName}</span>}
      {metadata.bandName && <span>• {metadata.bandName}</span>}
      {metadata.key && <span>Key: {metadata.key}</span>}
      {metadata.bpm && <span>• {metadata.bpm} BPM</span>}
      {metadata.genre && <span>• {metadata.genre}</span>}
    </div>
  );
};
