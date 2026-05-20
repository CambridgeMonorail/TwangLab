export type Chord = {
  name: string;
  time: number;
};

export type SongMetadata = {
  songName?: string;
  bandName?: string;
  key?: string;
  bpm?: number;
  genre?: string;
};

export type ChordData = {
  metadata?: SongMetadata;
  chords: Chord[];
};

export type ValidationIssue = {
  field: string;
  message: string;
  value?: unknown;
};

export type ValidationResult = {
  isValid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
};

