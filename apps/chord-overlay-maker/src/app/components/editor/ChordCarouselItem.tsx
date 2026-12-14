import { FC, useCallback } from 'react';
import { Button, Card, CardContent } from '@chord-overlay-maker/ui';
import { Chord } from '../../types/data';
import { TimeInput } from './TimeInput';
import { ChordAutocomplete } from './ChordAutocomplete';
import { Trash2 } from 'lucide-react';

type ChordCarouselItemProps = {
  chord: Chord;
  index: number;
  isActive?: boolean; // Whether this chord is currently playing
  onUpdate: (index: number, chord: Chord) => void;
  onDelete: (index: number) => void;
  onTimeClick?: (time: number) => void; // Callback for jumping video to this time
};

/**
 * ChordCarouselItem component represents a single chord card in the horizontal carousel.
 * Optimized for horizontal layout with compact design.
 */
export const ChordCarouselItem: FC<ChordCarouselItemProps> = ({ 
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
    <Card 
      className={`flex-shrink-0 w-48 transition-all duration-200 ${
        isActive 
          ? 'ring-2 ring-primary scale-105 mt-1 mb-1' 
          : 'hover:bg-muted/50 mt-2 mb-2'
      }`}
      style={isActive ? { 
        backgroundColor: 'rgba(251, 191, 36, 0.15)', 
        borderColor: '#fbbf24'
      } : {}}
    >
      <CardContent className="p-3 space-y-3">
        {/* Time Display/Input */}
        <div className="text-center">
          <TimeInput value={chord.time} onChange={handleTimeChange} />
          {onTimeClick && (
            <button type="button" onClick={handleTimeClick}
              className="min-h-8 rounded px-2 text-xs text-primary hover:underline focus-visible:ring-2"
              aria-label={`Seek to ${chord.time.toFixed(3)} seconds`}>
              Seek
            </button>
          )}
        </div>

        {/* Chord Name */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Chord</label>
          <ChordAutocomplete
            value={chord.name}
            onChange={handleChordNameChange}
            placeholder="Chord"
            ariaLabel={`Chord ${index + 1} name`}
            className="text-center"
          />
        </div>

        {/* Delete Button */}
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDelete}
            className="h-7 w-7 p-0 text-destructive hover:text-destructive opacity-60 hover:opacity-100"
            aria-label={`Delete chord ${chord.name}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
