import { FC, useCallback } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { Chord } from '../../types/data';
import { TimeInput } from './TimeInput';
import { ChordAutocomplete } from './ChordAutocomplete';
import { Trash2 } from 'lucide-react';

type ChordEntryProps = {
  chord: Chord;
  index: number;
  isActive?: boolean; // Whether this chord is currently playing
  onUpdate: (index: number, chord: Chord) => void;
  onDelete: (index: number) => void;
  onTimeClick?: (time: number) => void; // Callback for jumping video to this time
};

/**
 * ChordEntry component represents a single chord row in the editor.
 * Provides inputs for editing time and chord name, with delete functionality.
 */
export const ChordEntry: FC<ChordEntryProps> = ({ 
  chord, 
  index, 
  isActive = false,
  onUpdate, 
  onDelete,
  onTimeClick
}) => {
  const handleTimeChange = useCallback((time: number) => {
    onUpdate(index, { ...chord, time });
  }, [index, chord, onUpdate]);

  const handleChordNameChange = useCallback((name: string) => {
    onUpdate(index, { ...chord, name });
  }, [index, chord, onUpdate]);

  const handleDelete = useCallback(() => {
    onDelete(index);
  }, [index, onDelete]);

  const handleTimeClick = useCallback(() => {
    if (onTimeClick) {
      onTimeClick(chord.time);
    }
  }, [onTimeClick, chord.time]);

  return (
    <div 
      className={`flex items-center gap-2 p-2 rounded-md border ${
        isActive 
          ? 'bg-primary/10 border-primary' 
          : 'bg-card border-border hover:bg-muted/50'
      } transition-colors`}
    >
      {/* Time Input */}
      <div className="flex-shrink-0">
        <button
          type="button"
          onClick={handleTimeClick}
          className="text-left"
          disabled={!onTimeClick}
          aria-label={`Jump to ${chord.time.toFixed(1)} seconds`}
        >
          <TimeInput 
            value={chord.time}
            onChange={handleTimeChange}
            className="cursor-pointer"
          />
        </button>
      </div>

      {/* Chord Name Input */}
      <div className="flex-1 min-w-0">
        <ChordAutocomplete
          value={chord.name}
          onChange={handleChordNameChange}
          placeholder="Chord name"
        />
      </div>

      {/* Delete Button */}
      <div className="flex-shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDelete}
          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
          aria-label={`Delete chord ${chord.name}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
