import { AppState } from '../types/state';

// INITIAL_APP_STATE provides default values for all properties within the AppState interface,
// preventing undefined states upon application load
export const INITIAL_APP_STATE: AppState = {
  activeTab: 'setup',
  videoUrl: null,
  chords: [],
  metadata: null,
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  volume: 1.0, // Default to full volume
  videoDimensions: null,
  diagramSettings: {
    showDiagrams: true, // Re-enabled with memory optimizations in place
    diagramSize: 'medium', // Default to medium size
  },
  editorState: {
    isDirty: false, // No unsaved changes initially
    editingChords: [], // Empty chord array for editing
    editingMetadata: null, // No metadata being edited initially
  },
};
