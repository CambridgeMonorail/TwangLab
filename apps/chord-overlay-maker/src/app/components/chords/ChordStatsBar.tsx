
import { FC } from 'react';

export type ChordStatsBarProps = {
  uniqueChordsCount: number;
  totalChordChanges: number;
};

export const ChordStatsBar: FC<ChordStatsBarProps> = ({ 
  uniqueChordsCount, 
  totalChordChanges 
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-card border border-border p-4 rounded-lg">
        <div className="text-2xl font-bold text-primary font-display">{uniqueChordsCount}</div>
        <div className="text-sm text-muted-foreground font-sans">Chords Found</div>
      </div>
      <div className="bg-card border border-border p-4 rounded-lg">
        <div className="text-2xl font-bold text-secondary font-display">{totalChordChanges}</div>
        <div className="text-sm text-muted-foreground font-sans">Total Chord Changes</div>
      </div>
    </div>
  );
};
