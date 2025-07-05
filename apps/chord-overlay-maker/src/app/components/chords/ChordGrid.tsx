
import { FC } from 'react';
import { ChordInfo } from '@chord-overlay-maker/utils';
import { ChordCard } from './ChordCard';

export type ChordGridProps = {
  chords: ChordInfo[];
  onSeek: (time: number) => void;
};

export const ChordGrid: FC<ChordGridProps> = ({ chords, onSeek }) => {
  if (chords.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground font-sans">
        No chord data available. Load a chord file in the Setup tab first.
      </div>
    );
  }

  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
      {chords.map((chord, index) => (
        <ChordCard 
          key={`${chord.name}-${index}`}
          chord={chord}
          onSeek={onSeek}
        />
      ))}
    </div>
  );
};
