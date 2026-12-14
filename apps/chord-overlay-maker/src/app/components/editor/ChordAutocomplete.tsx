import { FC, useState, useMemo } from 'react';
import { Input } from '@chord-overlay-maker/ui';
import { ChordMappingService } from '@chord-overlay-maker/utils';

type ChordAutocompleteProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
};

/**
 * ChordAutocomplete component provides input with chord name validation and suggestions.
 * Shows visual indicators for valid/invalid chords based on ChordMappingService.
 */
export const ChordAutocomplete: FC<ChordAutocompleteProps> = ({ 
  value, 
  onChange, 
  className, 
  disabled = false,
  ariaLabel = "Chord name",
  placeholder = "Enter chord name"
}) => {
  const [chordService] = useState(() => new ChordMappingService());
  
  // Common chord suggestions for autocomplete
  const commonChords = useMemo(() => [
    'C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim',
    'G7', 'C7', 'F7', 'Am7', 'Dm7', 'Em7',
    'Cmaj7', 'Fmaj7', 'Gmaj7',
    'C#', 'Eb', 'F#', 'Ab', 'Bb',
    'D', 'E', 'A', 'B',
    'Bm', 'Cm', 'C#m', 'Ebm', 'F#m', 'Gm', 'G#m',
    'Dsus2', 'Esus4', 'Asus2', 'Gsus4',
    'Cadd9', 'Dadd9', 'Gadd9', 'N.C.'
  ], []);

  // Validate chord name using ChordMappingService
  const isValidChord = useMemo(() => {
    if (!value.trim() || value.trim().toUpperCase() === 'N.C.') return true;
    try {
      const fingering = chordService.getChordFingering(value);
      return fingering !== null;
    } catch {
      return false;
    }
  }, [value, chordService]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  return (
    <div className={`relative ${className}`}>
      <Input
        type="text"
        value={value}
        onChange={handleChange}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`${!isValidChord ? 'border-destructive focus-visible:border-destructive' : 'border-green-500'} ${value.trim() && isValidChord ? 'border-green-500 focus-visible:border-green-500' : ''}`}
        list="chord-suggestions"
      />
      
      {/* Datalist for chord suggestions */}
      <datalist id="chord-suggestions">
        {commonChords
          .filter(chord => chord.toLowerCase().includes(value.toLowerCase()))
          .map(chord => (
            <option key={chord} value={chord} />
          ))
        }
      </datalist>
      
      {/* Validation indicator */}
      {value.trim() && (
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
          {isValidChord ? (
            <span className="text-green-500 text-sm" aria-label="Valid chord">✓</span>
          ) : (
            <span className="text-destructive text-sm" aria-label="Invalid chord">✗</span>
          )}
        </div>
      )}
    </div>
  );
};
