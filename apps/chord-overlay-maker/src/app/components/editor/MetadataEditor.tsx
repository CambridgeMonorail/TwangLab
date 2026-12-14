import { FC, useCallback, useMemo } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { SongMetadata } from '../../types/data';
import { 
  Card, 
  CardContent, 
  Label, 
  Input, 
  Select, 
  SelectTrigger, 
  SelectValue, 
  SelectContent, 
  SelectItem 
} from '@chord-overlay-maker/ui';
import { MUSICAL_KEYS, MUSIC_GENRES, BPM_CONSTRAINTS, STRING_CONSTRAINTS, findKeyByDisplayName, isValidKey } from '../../constants/metadata';
import { suggestKey } from '../../utils/keySuggestion';

/**
 * MetadataEditor component provides form inputs for editing song metadata.
 * Updates are applied immediately to the editing state and mark the editor as dirty.
 * Uses single source of truth for metadata constraints and provides validation feedback.
 */
export const MetadataEditor: FC = () => {
  const { state, setEditingMetadata, setEditorDirty } = useChordMaker();
  const { editingMetadata, editingChords } = state.editorState;
  const key = editingMetadata?.key;
  const suggestedKey = useMemo(() => suggestKey(editingChords, key), [editingChords, key]);

  const updateMetadata = useCallback((updates: Partial<SongMetadata>) => {
    const newMetadata = { ...editingMetadata, ...updates };
    setEditingMetadata(newMetadata);
    setEditorDirty(true);
  }, [editingMetadata, setEditingMetadata, setEditorDirty]);

  const handleInputChange = useCallback((field: keyof SongMetadata) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value;
    if (field === 'bpm') {
      const bpmValue = parseInt(value, 10);
      if (!isNaN(bpmValue) && bpmValue >= BPM_CONSTRAINTS.min && bpmValue <= BPM_CONSTRAINTS.max) {
        updateMetadata({ [field]: bpmValue });
      } else if (value === '') {
        updateMetadata({ [field]: undefined });
      }
    } else {
      updateMetadata({ [field]: value || undefined });
    }
  }, [updateMetadata]);

  const handleSelectChange = useCallback((field: keyof SongMetadata) => (value: string) => {
    updateMetadata({ [field]: value });
  }, [updateMetadata]);

  // Get the normalized key value for the Select component
  const getKeyValue = () => {
    if (!editingMetadata?.key) return '';
    // First check if it's already a valid key value
    if (isValidKey(editingMetadata.key)) {
      return editingMetadata.key;
    }
    // Try to find the key by display name
    const normalized = findKeyByDisplayName(editingMetadata.key);
    return normalized || '';
  };

  // Check if key is valid (for warning display)
  const isKeyValid = () => {
    if (!editingMetadata?.key) return true;
    return isValidKey(editingMetadata.key) || findKeyByDisplayName(editingMetadata.key) !== null;
  };

  return (
    <Card className="h-full flex flex-col">
      <CardContent className="space-y-4 flex-1 overflow-auto p-4">
        {/* Song Name */}
        <div className="space-y-2">
          <Label htmlFor="song-name">Song Name</Label>
          <Input
            id="song-name"
            type="text"
            placeholder="Enter song name"
            value={editingMetadata?.songName || ''}
            onChange={handleInputChange('songName')}
            maxLength={STRING_CONSTRAINTS.songName.max}
          />
          {editingMetadata?.songName && editingMetadata.songName.length > STRING_CONSTRAINTS.songName.max - 10 && (
            <p className="text-xs text-muted-foreground">
              {editingMetadata.songName.length}/{STRING_CONSTRAINTS.songName.max} characters
            </p>
          )}
        </div>

        {/* Band Name */}
        <div className="space-y-2">
          <Label htmlFor="band-name">Band/Artist</Label>
          <Input
            id="band-name"
            type="text"
            placeholder="Enter band or artist name"
            value={editingMetadata?.bandName || ''}
            onChange={handleInputChange('bandName')}
            maxLength={STRING_CONSTRAINTS.bandName.max}
          />
          {editingMetadata?.bandName && editingMetadata.bandName.length > STRING_CONSTRAINTS.bandName.max - 10 && (
            <p className="text-xs text-muted-foreground">
              {editingMetadata.bandName.length}/{STRING_CONSTRAINTS.bandName.max} characters
            </p>
          )}
        </div>

        {/* Key */}
        <div className="space-y-2">
          <Label htmlFor="song-key">Key</Label>
          <Select value={getKeyValue()} onValueChange={handleSelectChange('key')}>
            <SelectTrigger>
              <SelectValue placeholder="Select key" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MUSICAL_KEYS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {suggestedKey && (
            <button type="button" className="text-sm underline underline-offset-2"
              onClick={() => updateMetadata({ key: suggestedKey })}>
              Use suggested key {MUSICAL_KEYS[suggestedKey]}
            </button>
          )}
          {editingMetadata?.key && !isKeyValid() && (
            <p className="text-xs text-destructive">
              Warning: "{editingMetadata.key}" is not a recognized key. Please select from the dropdown.
            </p>
          )}
        </div>

        {/* BPM */}
        <div className="space-y-2">
          <Label htmlFor="bpm">BPM (Beats Per Minute)</Label>
          <Input
            id="bpm"
            type="number"
            placeholder={`Enter BPM (${BPM_CONSTRAINTS.min}-${BPM_CONSTRAINTS.max})`}
            value={editingMetadata?.bpm || ''}
            onChange={handleInputChange('bpm')}
            min={BPM_CONSTRAINTS.min}
            max={BPM_CONSTRAINTS.max}
          />
          {editingMetadata?.bpm && (editingMetadata.bpm < BPM_CONSTRAINTS.min || editingMetadata.bpm > BPM_CONSTRAINTS.max) && (
            <p className="text-xs text-destructive">
              BPM must be between {BPM_CONSTRAINTS.min} and {BPM_CONSTRAINTS.max}
            </p>
          )}
        </div>

        {/* Genre */}
        <div className="space-y-2">
          <Label htmlFor="genre">Genre</Label>
          <Select value={editingMetadata?.genre || ''} onValueChange={handleSelectChange('genre')}>
            <SelectTrigger>
              <SelectValue placeholder="Select genre" />
            </SelectTrigger>
            <SelectContent>
              {MUSIC_GENRES.map((genre) => (
                <SelectItem key={genre} value={genre}>
                  {genre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {editingMetadata?.genre && !MUSIC_GENRES.includes(editingMetadata.genre as typeof MUSIC_GENRES[number]) && (
            <p className="text-xs text-destructive">
              Warning: "{editingMetadata.genre}" is not a recognized genre. Please select from the dropdown.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
