import { createContext, useState, useContext, useCallback, ReactNode } from 'react';
import { AppState, Chord, ChordData, PracticeLoop, SongMetadata, TabValue } from '../types';
import { INITIAL_APP_STATE } from '../state/initialState';
import type { SavedSong } from '../utils/songLibrary';

// ChordMakerContextType defines the shape of the context value
interface ChordMakerContextType {
  state: AppState;
  setActiveTab: (tab: TabValue) => void;
  setVideoUrl: (url: string | null, sourceFile?: File) => void;
  openSavedSong: (url: string, song: SavedSong) => void;
  setPlaybackRate: (playbackRate: number) => void;
  setPracticeLoop: (practiceLoop?: PracticeLoop) => void;
  applyAnalysis: (songId: string, chart: ChordData, latestAnalysis: ChordData, beats?: number[]) => void;
  applyEditorSave: (songId: string | undefined, draft: AppState['editorState']) => void;
  setChords: (chords: Chord[]) => void;
  setMetadata: (metadata: SongMetadata | null) => void;
  completeSeek: (request: NonNullable<AppState['seekRequest']>, time: number) => void;
  seekTo: (time: number) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setVolume: (volume: number) => void;
  setVideoDimensions: (dimensions: { width: number; height: number } | null) => void;
  setShowDiagrams: (show: boolean) => void;
  setDiagramSize: (size: 'small' | 'medium' | 'large') => void;
  // Editor-specific methods
  setEditingChords: (chords: Chord[]) => void;
  setEditingMetadata: (metadata: SongMetadata | null) => void;
  setEditorDirty: (isDirty: boolean) => void;
  initializeEditor: () => void;
}

// Create the context with undefined as default value
const ChordMakerContext = createContext<ChordMakerContextType | undefined>(undefined);

// ChordMakerProvider component provides the state and updater functions
export const ChordMakerProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AppState>(INITIAL_APP_STATE);

  // Setter functions that update specific parts of the state
  const setActiveTab = useCallback((activeTab: TabValue) => setState(prev => ({ ...prev, activeTab })), []);
  const setVideoUrl = useCallback((videoUrl: string | null, sourceFile?: File) => {
    const songId = sourceFile ? crypto.randomUUID() : undefined;
    setState(prev => ({
      ...prev, videoUrl, sourceFile, songId, latestAnalysis: undefined, practiceLoop: undefined, playbackRate: undefined, beats: undefined,
      seekRequest: undefined, editorState: INITIAL_APP_STATE.editorState,
      currentTime: 0, duration: 0, isPlaying: false, videoDimensions: null,
      ...(prev.sourceFile && sourceFile ? { chords: [], metadata: null } : {}),
    }));
  }, []);
  const openSavedSong = useCallback((videoUrl: string, song: SavedSong) => {
    const chart = song.correction ?? song.analysis;
    setState(prev => ({
      ...prev,
      videoUrl,
      sourceFile: song.media,
      songId: song.id,
      latestAnalysis: song.analysis,
      practiceLoop: song.practiceLoop,
      playbackRate: song.playbackRate,
      beats: song.beats,
      chords: chart?.chords ?? [],
      metadata: chart?.metadata ?? null,
      activeTab: chart?.chords.length ? 'editor' : 'playback',
      seekRequest: undefined, editorState: INITIAL_APP_STATE.editorState,
      currentTime: 0, duration: 0, isPlaying: false, videoDimensions: null,
    }));
  }, []);

  const setPlaybackRate = useCallback((playbackRate: number) => {
    setState(prev => ({ ...prev, playbackRate }));
  }, []);

  const setPracticeLoop = useCallback((practiceLoop?: PracticeLoop) => {
    setState(prev => ({ ...prev, practiceLoop }));
  }, []);

  const applyAnalysis = useCallback((songId: string, chart: ChordData, latestAnalysis: ChordData, beats?: number[]) => {
    setState(prev => prev.songId === songId ? {
      ...prev, chords: chart.chords, metadata: chart.metadata ?? null, latestAnalysis, beats: beats ?? prev.beats,
      editorState: INITIAL_APP_STATE.editorState, activeTab: 'editor',
    } : prev);
  }, []);

  const applyEditorSave = useCallback((songId: string | undefined, draft: AppState['editorState']) => {
    setState(prev => prev.songId === songId ? {
      ...prev, chords: draft.editingChords, metadata: draft.editingMetadata,
      editorState: prev.editorState === draft ? { ...draft, isDirty: false } : prev.editorState,
    } : prev);
  }, []);

  const setChords = useCallback((chords: Chord[]) => setState(prev => ({ ...prev, chords, editorState: INITIAL_APP_STATE.editorState })), []);
  const setMetadata = useCallback((metadata: SongMetadata | null) => setState(prev => ({ ...prev, metadata })), []);
  const completeSeek = useCallback((request: NonNullable<AppState['seekRequest']>, time: number) => {
    setState(prev => prev.seekRequest === request
      ? { ...prev, seekRequest: undefined, currentTime: time }
      : prev);
  }, []);
  const seekTo = useCallback((time: number) => setState(prev => ({
    ...prev, seekRequest: { time },
  })), []);
  const setCurrentTime = useCallback((currentTime: number) => setState(prev => ({ ...prev, currentTime })), []);
  const setDuration = useCallback((duration: number) => setState(prev => ({ ...prev, duration })), []);
  const setIsPlaying = useCallback((isPlaying: boolean) => setState(prev => ({ ...prev, isPlaying })), []);
  const setVolume = useCallback((volume: number) => setState(prev => ({ ...prev, volume })), []);
  const setVideoDimensions = useCallback((videoDimensions: { width: number; height: number } | null) => setState(prev => ({ ...prev, videoDimensions })), []);
  const setShowDiagrams = useCallback((showDiagrams: boolean) => setState(prev => ({ 
    ...prev, 
    diagramSettings: { ...prev.diagramSettings, showDiagrams } 
  })), []);
  const setDiagramSize = useCallback((diagramSize: 'small' | 'medium' | 'large') => setState(prev => ({ 
    ...prev, 
    diagramSettings: { ...prev.diagramSettings, diagramSize } 
  })), []);

  // Editor-specific setter functions
  const setEditingChords = useCallback((editingChords: Chord[]) => setState(prev => ({
    ...prev,
    editorState: { ...prev.editorState, editingChords }
  })), []);

  const setEditingMetadata = useCallback((editingMetadata: SongMetadata | null) => setState(prev => ({
    ...prev,
    editorState: { ...prev.editorState, editingMetadata }
  })), []);

  const setEditorDirty = useCallback((isDirty: boolean) => setState(prev => ({
    ...prev,
    editorState: { ...prev.editorState, isDirty }
  })), []);

  const initializeEditor = useCallback(() => setState(prev => prev.editorState.isDirty ? prev : ({
    ...prev,
    editorState: {
      isDirty: false,
      editingChords: [...prev.chords], // Deep copy of current chords
      editingMetadata: prev.metadata ? { ...prev.metadata } : null, // Deep copy of metadata
    }
  })), []);

  return (
    <ChordMakerContext.Provider value={{
      state,
      setActiveTab,
      setVideoUrl,
      openSavedSong,
      setPracticeLoop,
      setPlaybackRate,
      applyAnalysis,
      applyEditorSave,
      setChords,
      setMetadata,
      completeSeek,
      seekTo,
      setCurrentTime,
      setDuration,
      setIsPlaying,
      setVolume,
      setVideoDimensions,
      setShowDiagrams,
      setDiagramSize,
      setEditingChords,
      setEditingMetadata,
      setEditorDirty,
      initializeEditor,
    }}>
      {children}
    </ChordMakerContext.Provider>
  );
};

// Custom hook for consuming the ChordMakerContext
export const useChordMaker = () => {
  const context = useContext(ChordMakerContext);
  if (context === undefined) {
    throw new Error('useChordMaker must be used within a ChordMakerProvider');
  }
  return context;
};

export { ChordMakerContext };
