import { Chord, ChordData, SongMetadata } from './data';

export type TabValue = 'setup' | 'playback' | 'help' | 'chords' | 'editor';

export interface PracticeLoop {
  start: number;
  end?: number;
  enabled: boolean;
}

export type SaveStatus = 'saving' | 'saved' | 'failed' | 'session';
export type SongSaveStatuses = Partial<Record<'speed' | 'loop' | 'chart', { status: SaveStatus }>>;

// AppState interface provides a comprehensive blueprint for the entire global state
// of the TwangerWang application
export interface AppState {
  activeTab: TabValue;
  videoUrl: string | null; // URL of the selected video file or null if none selected
  songId?: string;
  songSaves?: SongSaveStatuses;
  practiceLoop?: PracticeLoop;
  playbackRate?: number;
  beats?: number[];
  chartSource?: 'analysis' | 'import' | 'correction';
  latestAnalysis?: ChordData;
  sourceFile?: File; // Selected media for optional local analysis
  chords: Chord[]; // Array of chord data parsed from the input file
  metadata: SongMetadata | null; // Optional song metadata
  seekRequest?: { time: number };
  currentTime: number; // Current video playback time in seconds
  duration: number; // Total video duration in seconds
  isPlaying: boolean; // Whether the video is currently playing
  volume: number; // Video volume (0-1)
  videoDimensions: {
    width: number;
    height: number;
  } | null; // Video dimensions for canvas sizing, null if no video loaded
  diagramSettings: {
    showDiagrams: boolean; // Whether to display chord diagrams
    diagramSize: 'small' | 'medium' | 'large'; // Size of chord diagrams
  };
  editorState: {
    isDirty: boolean; // Track unsaved changes
    editingChords: Chord[]; // Local copy for editing
    editingMetadata: SongMetadata | null; // Local copy for editing
  };
}
