// Chord interface represents the fundamental unit of musical data within the application
export interface Chord {
  name: string; // The name of the chord (e.g., "C", "Am", "G7")
  time: number; // Time in seconds when the chord should be displayed
}

// SongMetadata interface represents optional metadata fields for songs
export interface SongMetadata {
  songName?: string; // Name of the song (max 100 characters)
  bandName?: string; // Artist or band name (max 100 characters)
  key?: string; // Musical key (e.g., "C", "Am", "G major")
  bpm?: number; // Beats per minute (60-200)
  genre?: string; // Musical genre (e.g., "Rock", "Jazz", "Blues")
}

// ChordData interface represents the complete data structure that can be loaded
export interface ChordData {
  study?: SongStudy;
  metadata?: SongMetadata; // Optional metadata about the song
  chords: Chord[]; // Array of chord timing data
}

// Author-facing tab uses conventional string numbering (1 = highest string).
export interface SongStudy {
  instrument?: 'guitar' | 'bass';
  beats: number[];
  sections: { time: number; cue: string }[];
  notes: { time: number; string: number; fret: number; duration: number; target: boolean }[];
}
