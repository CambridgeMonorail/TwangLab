declare module 'chord-fingering' {
  export interface ChordFingeringEntry {
    positions: { stringIndex: number; fret: number; stringNote: string; note: string }[];
    barre: { fret: number; stringIndices: number[] } | null;
    positionString: string;
    difficulty: number;
  }

  export function findGuitarChord(symbol: string): { fingerings: ChordFingeringEntry[] } | null;
}
