
import { FC } from 'react';
import { ChordInfo } from '@chord-overlay-maker/utils';
import { ChordCard } from './ChordCard';

export type ChordGridProps = {
  chords: ChordInfo[];
  onSeek?: (time: number) => void;
};

export const ChordGrid: FC<ChordGridProps> = ({ chords, onSeek }) => {
  if (chords.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground font-sans">
        Analyse a recording or import a chord chart in Setup.
      </div>
    );
  }

  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))' }}>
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
