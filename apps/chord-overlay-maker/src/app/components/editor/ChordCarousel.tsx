import { FC, useCallback, useMemo, useRef, useEffect } from 'react';
import { useChordMaker } from '../../context/ChordMakerContext';
import { Chord } from '../../types/data';
import { Card, CardHeader, CardTitle, CardContent, Button } from '@chord-overlay-maker/ui';
import { ChordCarouselItem } from './ChordCarouselItem';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * ChordCarousel component provides a horizontal scrollable view of chords.
 * Displays chords in chronological order with smooth scrolling and auto-centering.
 */
export const ChordCarousel: FC = () => {
  const { 
    state, 
    setEditingChords, 
    setEditorDirty, 
    setCurrentTime 
  } = useChordMaker();
  
  const { editingChords } = state.editorState;
  const { currentTime } = state;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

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

  // Auto-scroll to active chord
  useEffect(() => {
    if (activeChordIndex >= 0 && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const activeElement = container.children[activeChordIndex] as HTMLElement;
      
      if (activeElement) {
        const containerWidth = container.clientWidth;
        const elementLeft = activeElement.offsetLeft;
        const elementWidth = activeElement.clientWidth;
        const scrollPosition = elementLeft - (containerWidth / 2) + (elementWidth / 2);
        
        container.scrollTo({
          left: scrollPosition,
          behavior: 'smooth'
        });
      }
    }
  }, [activeChordIndex]);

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

  const scrollLeft = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        left: -300,
        behavior: 'smooth'
      });
    }
  }, []);

  const scrollRight = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({
        left: 300,
        behavior: 'smooth'
      });
    }
  }, []);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle>Chord Timeline</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={scrollLeft}
              disabled={sortedChords.length === 0}
              className="h-8 w-8 p-0"
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={scrollRight}
              disabled={sortedChords.length === 0}
              className="h-8 w-8 p-0"
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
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
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 min-h-0 overflow-hidden p-0">
        {sortedChords.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center p-6 max-w-md">
              <p className="mb-4 text-base">No chords added yet</p>
              <p className="mb-6 text-sm text-muted-foreground">
                Add chords to create a timeline, then use the play controls above to move through your song and see auto-scroll in action.
              </p>
              <Button onClick={addChord} variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                Add Your First Chord
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Helpful hint */}
            <div className="px-4 pt-2 pb-1">
              <p className="text-xs text-muted-foreground text-center">
                <span role="img" aria-label="tip">💡</span> Use the play controls above to move through your song and see the timeline auto-scroll
              </p>
            </div>
            
            {/* Chord timeline */}
            <div 
              ref={scrollContainerRef}
              className="flex gap-3 px-4 py-4 overflow-x-auto flex-1 items-center [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-slate-700 [&::-webkit-scrollbar-thumb]:bg-slate-500 [&::-webkit-scrollbar-thumb]:rounded-md hover:[&::-webkit-scrollbar-thumb]:bg-slate-400"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#64748b #374151' }}
            >
              {sortedChords.map((chord, index) => (
                <ChordCarouselItem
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
          </div>
        )}
      </CardContent>
    </Card>
  );
};
