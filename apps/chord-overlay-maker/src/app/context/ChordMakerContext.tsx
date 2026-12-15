import { createContext, useState, useContext, useCallback, ReactNode } from 'react';
import { AppState, Chord, ChordData, PracticeLoop, SongMetadata, TabValue } from '../types';
import { INITIAL_APP_STATE } from '../state/initialState';
import { preferredSongChart, savePlaybackRate, savePracticeLoop, saveSongChart, type SavedSong } from '../utils/songLibrary';
import type { SaveStatus, SongSaveStatuses } from '../types/state';

// ChordMakerContextType defines the shape of the context value
interface ChordMakerContextType {
  state: AppState;
  setActiveTab: (tab: TabValue) => void;
  setVideoUrl: (url: string | null, sourceFile?: File) => void;
  openSavedSong: (url: string, song: SavedSong) => void;
  setPlaybackRate: (playbackRate: number) => void;
  setPracticeLoop: (practiceLoop?: PracticeLoop) => void;
  applyAnalysis: (songId: string, analysis: ChordData, beats?: number[]) => void;
  applyEditorSave: (chart: ChordData) => void;
  importChart: (chart: ChordData) => void;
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
export const ChordMakerProvider = ({ children, initialState = INITIAL_APP_STATE }: {
  children: ReactNode;
  initialState?: AppState;
}) => {
  const [state, setState] = useState<AppState>(initialState);

  // Setter functions that update specific parts of the state
  const setActiveTab = useCallback((activeTab: TabValue) => setState(prev => ({ ...prev, activeTab })), []);
  const setVideoUrl = useCallback((videoUrl: string | null, sourceFile?: File) => {
    const songId = sourceFile ? crypto.randomUUID() : undefined;
    setState(prev => ({
      ...prev, videoUrl, sourceFile, songId, songSaves: undefined, latestAnalysis: undefined, practiceLoop: undefined, playbackRate: undefined, beats: undefined,
      seekRequest: undefined, editorState: INITIAL_APP_STATE.editorState,
      currentTime: 0, duration: 0, isPlaying: false, videoDimensions: null,
      ...(prev.sourceFile && sourceFile ? { chords: [], metadata: null, chartSource: undefined } : {}),
    }));
  }, []);
  const openSavedSong = useCallback((videoUrl: string, song: SavedSong) => {
    const chart = preferredSongChart(song);
    setState(prev => ({
      ...prev,
      videoUrl,
      sourceFile: song.media,
      songId: song.id,
      songSaves: undefined,
      latestAnalysis: song.analysis,
      chartSource: song.correction ? 'correction' : song.analysis ? 'analysis' : undefined,
      practiceLoop: song.practiceLoop,
      playbackRate: song.playbackRate,
      beats: song.beats,
      chords: [...(chart?.chords ?? [])].sort((a, b) => a.time - b.time),
      metadata: chart?.metadata ?? null,
      activeTab: chart?.chords.length ? 'editor' : 'playback',
      seekRequest: undefined, editorState: INITIAL_APP_STATE.editorState,
      currentTime: 0, duration: 0, isPlaying: false, videoDimensions: null,
    }));
  }, []);

  const saveChange = (
    field: keyof SongSaveStatuses,
    changes: Partial<AppState>,
    write?: () => Promise<SavedSong>,
  ) => {
    const request: { status: SaveStatus } = { status: write ? 'saving' : 'session' };
    setState(prev => ({
      ...prev,
      ...changes,
      songSaves: { ...prev.songSaves, [field]: request },
    }));

    const finish = (status: SaveStatus) => setState(prev => {
      if (prev.songSaves?.[field] !== request) return prev;
      return { ...prev, songSaves: { ...prev.songSaves, [field]: { status } } };
    });
    if (write) void write().then(() => finish('saved'), () => finish('failed'));
  };

  const { songId, sourceFile } = state;
  const setPlaybackRate = (playbackRate: number) => {
    saveChange('speed', { playbackRate }, songId && sourceFile
      ? () => savePlaybackRate(songId, sourceFile, playbackRate)
      : undefined);
  };

  const setPracticeLoop = (practiceLoop?: PracticeLoop) => {
    saveChange('loop', { practiceLoop }, songId && sourceFile
      ? () => savePracticeLoop(songId, sourceFile, practiceLoop)
      : undefined);
  };

  const applyAnalysis = useCallback((songId: string, analysis: ChordData, beats?: number[]) => {
    setState(prev => {
      if (prev.songId !== songId) return prev;
      // The active chart belongs to the user after an import or correction,
      // even when persistence failed or is still pending.
      const correction = prev.chartSource === 'correction' || prev.chartSource === 'import'
        ? { chords: prev.chords, metadata: prev.metadata ?? undefined }
        : undefined;
      const chart = preferredSongChart({ analysis, correction }) ?? analysis;
      return {
        ...prev,
        chords: chart.chords,
        metadata: chart.metadata ?? null,
        chartSource: correction ? prev.chartSource : 'analysis',
        latestAnalysis: analysis,
        beats: beats ?? prev.beats,
        editorState: prev.editorState.isDirty ? prev.editorState : INITIAL_APP_STATE.editorState,
        activeTab: 'editor',
      };
    });
  }, []);

  const applyEditorSave = (chart: ChordData) => {
    const { chords, metadata = null } = chart;
    saveChange('chart', {
      chords, metadata, chartSource: 'correction',
      editorState: { editingChords: chords, editingMetadata: metadata, isDirty: false },
    }, songId && sourceFile
      ? () => saveSongChart(songId, sourceFile, 'correction', chart)
      : undefined);
  };

  const importChart = useCallback(({ chords, metadata }: ChordData) => setState(prev => ({
    ...prev,
    chords,
    metadata: metadata ?? null,
    chartSource: 'import',
    songSaves: { ...prev.songSaves, chart: undefined },
    editorState: INITIAL_APP_STATE.editorState,
  })), []);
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
      importChart,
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
