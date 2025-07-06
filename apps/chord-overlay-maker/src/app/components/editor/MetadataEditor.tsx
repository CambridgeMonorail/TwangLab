import { FC, useCallback } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { SongMetadata } from '../../types/data';
import { Card, CardHeader, CardTitle, CardContent, Label, Input, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@chord-overlay-maker/ui';

/**
 * MetadataEditor component provides form inputs for editing song metadata.
 * Updates are applied immediately to the editing state and mark the editor as dirty.
 */
export const MetadataEditor: FC = () => {
  const { state, setEditingMetadata, setEditorDirty } = useChordMaker();
  const { editingMetadata } = state.editorState;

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
      if (!isNaN(bpmValue) && bpmValue >= 60 && bpmValue <= 200) {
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Song Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Song Name */}
        <div className="space-y-2">
          <Label htmlFor="song-name">Song Name</Label>
          <Input
            id="song-name"
            type="text"
            placeholder="Enter song name"
            value={editingMetadata?.songName || ''}
            onChange={handleInputChange('songName')}
            maxLength={100}
          />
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
            maxLength={100}
          />
        </div>

        {/* Key */}
        <div className="space-y-2">
          <Label htmlFor="song-key">Key</Label>
          <Select value={editingMetadata?.key || ''} onValueChange={handleSelectChange('key')}>
            <SelectTrigger>
              <SelectValue placeholder="Select key" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="C">C major</SelectItem>
              <SelectItem value="C#">C# major</SelectItem>
              <SelectItem value="Db">Db major</SelectItem>
              <SelectItem value="D">D major</SelectItem>
              <SelectItem value="D#">D# major</SelectItem>
              <SelectItem value="Eb">Eb major</SelectItem>
              <SelectItem value="E">E major</SelectItem>
              <SelectItem value="F">F major</SelectItem>
              <SelectItem value="F#">F# major</SelectItem>
              <SelectItem value="Gb">Gb major</SelectItem>
              <SelectItem value="G">G major</SelectItem>
              <SelectItem value="G#">G# major</SelectItem>
              <SelectItem value="Ab">Ab major</SelectItem>
              <SelectItem value="A">A major</SelectItem>
              <SelectItem value="A#">A# major</SelectItem>
              <SelectItem value="Bb">Bb major</SelectItem>
              <SelectItem value="B">B major</SelectItem>
              <SelectItem value="Am">A minor</SelectItem>
              <SelectItem value="A#m">A# minor</SelectItem>
              <SelectItem value="Bbm">Bb minor</SelectItem>
              <SelectItem value="Bm">B minor</SelectItem>
              <SelectItem value="Cm">C minor</SelectItem>
              <SelectItem value="C#m">C# minor</SelectItem>
              <SelectItem value="Dm">D minor</SelectItem>
              <SelectItem value="D#m">D# minor</SelectItem>
              <SelectItem value="Ebm">Eb minor</SelectItem>
              <SelectItem value="Em">E minor</SelectItem>
              <SelectItem value="Fm">F minor</SelectItem>
              <SelectItem value="F#m">F# minor</SelectItem>
              <SelectItem value="Gm">G minor</SelectItem>
              <SelectItem value="G#m">G# minor</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* BPM */}
        <div className="space-y-2">
          <Label htmlFor="bpm">BPM (Beats Per Minute)</Label>
          <Input
            id="bpm"
            type="number"
            placeholder="Enter BPM"
            value={editingMetadata?.bpm || ''}
            onChange={handleInputChange('bpm')}
            min={60}
            max={200}
          />
        </div>

        {/* Genre */}
        <div className="space-y-2">
          <Label htmlFor="genre">Genre</Label>
          <Select value={editingMetadata?.genre || ''} onValueChange={handleSelectChange('genre')}>
            <SelectTrigger>
              <SelectValue placeholder="Select genre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Rock">Rock</SelectItem>
              <SelectItem value="Pop">Pop</SelectItem>
              <SelectItem value="Blues">Blues</SelectItem>
              <SelectItem value="Jazz">Jazz</SelectItem>
              <SelectItem value="Country">Country</SelectItem>
              <SelectItem value="Folk">Folk</SelectItem>
              <SelectItem value="Classical">Classical</SelectItem>
              <SelectItem value="Alternative">Alternative</SelectItem>
              <SelectItem value="Indie">Indie</SelectItem>
              <SelectItem value="Funk">Funk</SelectItem>
              <SelectItem value="Soul">Soul</SelectItem>
              <SelectItem value="R&B">R&B</SelectItem>
              <SelectItem value="Electronic">Electronic</SelectItem>
              <SelectItem value="Hip-Hop">Hip-Hop</SelectItem>
              <SelectItem value="Reggae">Reggae</SelectItem>
              <SelectItem value="Metal">Metal</SelectItem>
              <SelectItem value="Punk">Punk</SelectItem>
              <SelectItem value="Gospel">Gospel</SelectItem>
              <SelectItem value="Bluegrass">Bluegrass</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
};
