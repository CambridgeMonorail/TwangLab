import { FC, useCallback, useMemo } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { Chord } from '../../types/data';
import { Card, CardHeader, CardTitle, CardContent, Button } from '@chord-overlay-maker/ui';
import { ChordEntry } from './ChordEntry';
import { Plus } from 'lucide-react';

/**
 * ChordListEditor component provides the main interface for editing chord data.
 * Displays chords in chronological order with add/edit/delete functionality.
 */
export const ChordListEditor: FC = () => {
  const { 
    state, 
    setEditingChords, 
    setEditorDirty, 
    setCurrentTime 
  } = useChordMaker();
  
  const { editingChords } = state.editorState;
  const { currentTime } = state;

  // Sort chords by time for display
  const sortedChords = useMemo(() => {
    return [...editingChords].sort((a, b) => a.time - b.time);
  }, [editingChords]);

  // Find currently active chord based on video time
  const activeChordIndex = useMemo(() => {
    return sortedChords.findIndex((chord, index) => {
      const nextChord = sortedChords[index + 1];
      return chord.time <= currentTime && (!nextChord || currentTime < nextChord.time);
    });
  }, [sortedChords, currentTime]);

  const updateChord = useCallback((index: number, updatedChord: Chord) => {
    const newChords = [...editingChords];
    // Find the actual index in the unsorted array
    const actualIndex = editingChords.findIndex(chord => 
      chord === sortedChords[index]
    );
    if (actualIndex !== -1) {
      newChords[actualIndex] = updatedChord;
      setEditingChords(newChords);
      setEditorDirty(true);
    }
  }, [editingChords, sortedChords, setEditingChords, setEditorDirty]);

  const deleteChord = useCallback((index: number) => {
    const chordToDelete = sortedChords[index];
    const newChords = editingChords.filter(chord => chord !== chordToDelete);
    setEditingChords(newChords);
    setEditorDirty(true);
  }, [editingChords, sortedChords, setEditingChords, setEditorDirty]);

  const addChord = useCallback(() => {
    const newChord: Chord = {
      name: '',
      time: currentTime
    };
    
    const newChords = [...editingChords, newChord];
    setEditingChords(newChords);
    setEditorDirty(true);
  }, [editingChords, currentTime, setEditingChords, setEditorDirty]);

  const jumpToTime = useCallback((time: number) => {
    setCurrentTime(time);
  }, [setCurrentTime]);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle>Chord Timeline</CardTitle>
          <Button
            type="button"
            onClick={addChord}
            size="sm"
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Chord
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 min-h-0 overflow-hidden">
        {sortedChords.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <p className="mb-2">No chords added yet</p>
              <Button onClick={addChord} variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                Add Your First Chord
              </Button>
            </div>
          </div>
        ) : (
          <div className="h-full overflow-y-auto space-y-2 pr-2">
            {sortedChords.map((chord, index) => (
              <ChordEntry
                key={`${chord.time}-${chord.name}-${index}`}
                chord={chord}
                index={index}
                isActive={index === activeChordIndex}
                onUpdate={updateChord}
                onDelete={deleteChord}
                onTimeClick={jumpToTime}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
