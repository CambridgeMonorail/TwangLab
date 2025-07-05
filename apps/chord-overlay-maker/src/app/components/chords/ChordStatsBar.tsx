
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
      <div className="bg-blue-50 p-4 rounded-lg">
        <div className="text-2xl font-bold text-blue-600">{uniqueChordsCount}</div>
        <div className="text-sm text-blue-800">Chords Found</div>
      </div>
      <div className="bg-green-50 p-4 rounded-lg">
        <div className="text-2xl font-bold text-green-600">{totalChordChanges}</div>
        <div className="text-sm text-green-800">Total Chord Changes</div>
      </div>
    </div>
  );
};
