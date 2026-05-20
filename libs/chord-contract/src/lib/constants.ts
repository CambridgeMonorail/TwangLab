export const MUSICAL_KEYS = {
  C: 'C major',
  'C#': 'C# major',
  Db: 'Db major',
  D: 'D major',
  'D#': 'D# major',
  Eb: 'Eb major',
  E: 'E major',
  F: 'F major',
  'F#': 'F# major',
  Gb: 'Gb major',
  G: 'G major',
  'G#': 'G# major',
  Ab: 'Ab major',
  A: 'A major',
  'A#': 'A# major',
  Bb: 'Bb major',
  B: 'B major',
  Am: 'A minor',
  'A#m': 'A# minor',
  Bbm: 'Bb minor',
  Bm: 'B minor',
  Cm: 'C minor',
  'C#m': 'C# minor',
  Dm: 'D minor',
  'D#m': 'D# minor',
  Ebm: 'Eb minor',
  Em: 'E minor',
  Fm: 'F minor',
  'F#m': 'F# minor',
  Gm: 'G minor',
  'G#m': 'G# minor',
} as const;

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
  'Other',
] as const;

export const BPM_CONSTRAINTS = {
  min: 60,
  max: 200,
} as const;

export const STRING_CONSTRAINTS = {
  songName: {
    max: 100,
  },
  bandName: {
    max: 100,
  },
  genre: {
    max: 50,
  },
} as const;

export type MusicalKey = keyof typeof MUSICAL_KEYS;
export type MusicGenre = (typeof MUSIC_GENRES)[number];

export const isValidKey = (key: string): key is MusicalKey => key in MUSICAL_KEYS;

export const isValidGenre = (genre: string): genre is MusicGenre =>
  MUSIC_GENRES.includes(genre as MusicGenre);

export const isValidBPM = (bpm: number): boolean =>
  bpm >= BPM_CONSTRAINTS.min && bpm <= BPM_CONSTRAINTS.max;

export const getKeyDisplayName = (key: MusicalKey): string => MUSICAL_KEYS[key];

export const findKeyByDisplayName = (displayName: string): MusicalKey | null => {
  const entry = Object.entries(MUSICAL_KEYS).find(([, display]) => display === displayName);
  return entry ? (entry[0] as MusicalKey) : null;
};

export const getKeyOptions = () =>
  Object.entries(MUSICAL_KEYS).map(([value, label]) => ({ value, label }));

export const getGenreOptions = () => MUSIC_GENRES.map((genre) => ({ value: genre, label: genre }));

