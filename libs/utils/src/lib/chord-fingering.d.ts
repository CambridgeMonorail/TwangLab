// Type definitions for chord-fingering module
declare module 'chord-fingering' {
  export interface ChordFingeringData {
    positions: number[];
    barres?: Array<{
      fromString: number;
      toString: number;
      fret: number;
      text?: string;
    }>;
    baseFret?: number;
  }

  export function findGuitarChord(chordSymbol: string): ChordFingeringData[];
  export function findChord(chordSymbol: string): ChordFingeringData[];
  export function findFingerings(chordSymbol: string): ChordFingeringData[];
  
  // Other available functions
  export function detectBarre(positions: number[]): unknown;
  export function findPositions(notes: string[], tuning?: string[]): number[][];
  export function getNoteAbove(note: string): string;
  export function findFret(note: string, stringNote: string): number;
  export function getNoteValue(note: string): number;
  export function getOctave(note: string): number;
  export function areNotesEqual(note1: string, note2: string): boolean;
  export function parseTuning(tuning: string): string[];
  
  export const CHORD_DATA: Record<string, ChordFingeringData[]>;
}
