/**
 * Single source of truth for metadata constraints and options
 * Used across the application for validation, UI components, and documentation
 */

// Musical keys with their display names
export const MUSICAL_KEYS = {
  // Major keys
  'C': 'C major',
  'C#': 'C# major', 
  'Db': 'Db major',
  'D': 'D major',
  'D#': 'D# major',
  'Eb': 'Eb major',
  'E': 'E major',
  'F': 'F major',
  'F#': 'F# major',
  'Gb': 'Gb major',
  'G': 'G major',
  'G#': 'G# major',
  'Ab': 'Ab major',
  'A': 'A major',
  'A#': 'A# major',
  'Bb': 'Bb major',
  'B': 'B major',
  // Minor keys
  'Am': 'A minor',
  'A#m': 'A# minor',
  'Bbm': 'Bb minor',
  'Bm': 'B minor',
  'Cm': 'C minor',
  'C#m': 'C# minor',
  'Dm': 'D minor',
  'D#m': 'D# minor',
  'Ebm': 'Eb minor',
  'Em': 'E minor',
  'Fm': 'F minor',
  'F#m': 'F# minor',
  'Gm': 'G minor',
  'G#m': 'G# minor',
} as const;

// Music genres
export const MUSIC_GENRES = [
  'Rock',
  'Pop',
  'Blues',
  'Jazz',
  'Country',
  'Folk',
  'Classical',
  'Alternative',
  'Indie',
  'Funk',
  'Soul',
  'R&B',
  'Electronic',
  'Hip-Hop',
  'Reggae',
  'Metal',
  'Punk',
  'Gospel',
  'Bluegrass',
  'Other'
] as const;

// BPM constraints
export const BPM_CONSTRAINTS = {
  min: 60,
  max: 200
} as const;

// Text field constraints
export const STRING_CONSTRAINTS = {
  songName: {
    max: 100
  },
  bandName: {
    max: 100
  }
} as const;

// Type exports for type safety
export type MusicalKey = keyof typeof MUSICAL_KEYS;
export type MusicGenre = typeof MUSIC_GENRES[number];

/**
 * Validates if a key value is supported
 */
export const isValidKey = (key: string): key is MusicalKey => {
  return key in MUSICAL_KEYS;
};

/**
 * Validates if a genre value is supported
 */
export const isValidGenre = (genre: string): genre is MusicGenre => {
  return MUSIC_GENRES.includes(genre as MusicGenre);
};

/**
 * Validates BPM value
 */
export const isValidBPM = (bpm: number): boolean => {
  return bpm >= BPM_CONSTRAINTS.min && bpm <= BPM_CONSTRAINTS.max;
};

/**
 * Gets the display name for a key
 */
export const getKeyDisplayName = (key: MusicalKey): string => {
  return MUSICAL_KEYS[key];
};

/**
 * Finds a key by its display name (useful for parsing JSON with display names)
 */
export const findKeyByDisplayName = (displayName: string): MusicalKey | null => {
  const entry = Object.entries(MUSICAL_KEYS).find(([, display]) => display === displayName);
  return entry ? (entry[0] as MusicalKey) : null;
};

/**
 * Gets all key options for UI components
 */
export const getKeyOptions = () => {
  return Object.entries(MUSICAL_KEYS).map(([value, label]) => ({ value, label }));
};

/**
 * Gets all genre options for UI components
 */
export const getGenreOptions = () => {
  return MUSIC_GENRES.map(genre => ({ value: genre, label: genre }));
};
