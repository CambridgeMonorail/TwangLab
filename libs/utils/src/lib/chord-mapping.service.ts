import { get as getChord } from '@tonaljs/chord';
import { findGuitarChord, type ChordFingeringEntry } from 'chord-fingering';

/**
 * ChordFingering type definition for SVGuitar integration
 */
export type ChordFingering = {
  fingers: Array<[number, number | string, string?]>;
  barres?: Array<{
    fromString: number;
    toString: number;
    fret: number;
    text?: string;
  }>;
  position?: number;
  title?: string;
};

/**
 * Service for mapping chord symbols to fingering data using runtime libraries.
 * Combines @tonaljs/chord for chord analysis and chord-fingering for guitar fingerings.
 */
export class ChordMappingService {
  private cache = new Map<string, ChordFingering | null>();
  private maxCacheSize = 200;

  /**
   * Get chord fingering data for a given chord symbol
   * @param symbol - Chord symbol (e.g., "C", "Am", "G7", "Cmaj7")
   * @returns ChordFingering data or null if chord is unknown
   */
  getChordFingering(symbol: string): ChordFingering | null {
    const normalizedSymbol = this.normalizeChordSymbol(symbol);
    
    if (this.cache.has(normalizedSymbol)) return this.cache.get(normalizedSymbol) ?? null;

    try {
      const entry = this.findFingering(normalizedSymbol);
      const result = entry ? this.convertToChordFingering(entry, normalizedSymbol) : null;
      this.setCachedFingering(normalizedSymbol, result);
      return result;
    } catch (error) {
      console.warn(`Failed to get chord fingering for "${symbol}":`, error);
      return null;
    }
  }

  private findFingering(symbol: string): ChordFingeringEntry | undefined {
    const direct = findGuitarChord(symbol)?.fingerings[0];
    if (direct) return direct;
    if (symbol.includes('M7')) {
      const alias = findGuitarChord(symbol.replace('M7', 'maj7'))?.fingerings[0];
      if (alias) return alias;
    }

    // Preserve slash bass and extended chord tones when looking up alternatives.
    const chord = getChord(symbol);
    if (!chord.notes.length || symbol.includes('/')) return undefined;
    for (const alternative of this.getAlternativeChordSymbols(chord)) {
      if (getChord(alternative).chroma !== chord.chroma) continue;
      const entry = findGuitarChord(alternative)?.fingerings[0];
      if (entry) return entry;
    }
    return undefined;
  }

  /**
   * Normalize chord symbol for consistent lookups
   * @param symbol - Raw chord symbol
   * @returns Normalized chord symbol
   */
  normalizeChordSymbol(symbol: string): string {
    if (!symbol || typeof symbol !== 'string') {
      return '';
    }

    return symbol
      .trim()
      // Standardize flat/sharp symbols
      .replace(/♭/g, 'b')
      .replace(/♯/g, '#')
      // Remove extra whitespace
      .replace(/\s+/g, '')
      // Standardize common chord type abbreviations
      .replace(/maj7/gi, 'M7')
      .replace(/min7/gi, 'm7')
      .replace(/min/gi, 'm')
      .replace(/major/gi, 'M')
      .replace(/minor/gi, 'm')
      .replace(/dim/gi, 'o')
      .replace(/aug/gi, '+')
      // Handle slash chords consistently
      .replace(/\//g, '/');
  }

  /**
   * Get alternative chord symbol representations for fallback lookups
   * @param tonalChord - Analyzed chord from @tonaljs/chord
   * @returns Array of alternative chord symbols to try
   */
  private getAlternativeChordSymbols(tonalChord: { tonic: string | null; quality: string }): string[] {
    const alternatives: string[] = [];
    const root = tonalChord.tonic;
    const quality = tonalChord.quality;

    if (!root) return alternatives;

    // Try different chord notation styles
    if (quality === 'Major') {
      alternatives.push(root, `${root}maj`, `${root}M`);
    } else if (quality === 'Minor') {
      alternatives.push(`${root}m`, `${root}min`, `${root}-`);
    } else if (quality === 'Dominant') {
      alternatives.push(`${root}7`, `${root}dom7`);
    }

    // Try with aliases for the root note
    const rootAliases = this.getRootAliases(root);
    for (const alias of rootAliases) {
      if (quality === 'Major') {
        alternatives.push(alias, `${alias}maj`, `${alias}M`);
      } else if (quality === 'Minor') {
        alternatives.push(`${alias}m`, `${alias}min`, `${alias}-`);
      } else if (quality === 'Dominant') {
        alternatives.push(`${alias}7`, `${alias}dom7`);
      }
    }

    return alternatives;
  }

  /**
   * Get enharmonic equivalents for a root note
   * @param root - Root note (e.g., "C#")
   * @returns Array of alternative spellings
   */
  private getRootAliases(root: string): string[] {
    const aliasMap: Record<string, string[]> = {
      'C#': ['Db'],
      'Db': ['C#'],
      'D#': ['Eb'],
      'Eb': ['D#'],
      'F#': ['Gb'],
      'Gb': ['F#'],
      'G#': ['Ab'],
      'Ab': ['G#'],
      'A#': ['Bb'],
      'Bb': ['A#'],
    };

    return aliasMap[root] || [];
  }

  /**
   * Convert chord-fingering library data to our ChordFingering format
   * @param fingeringData - Raw fingering data from chord-fingering library (a single fingering object)
   * @param symbol - Original chord symbol
   * @returns Formatted ChordFingering object
   */
  private convertToChordFingering({ positions, barre }: ChordFingeringEntry, symbol: string): ChordFingering {
    const frets = positions.map(({ fret }) => fret).filter(fret => fret > 0);
    const lowest = frets.length ? Math.min(...frets) : 1;
    const highest = Math.max(0, ...frets);
    const position = Math.min(20, Math.max(1, highest - lowest > 4 ? lowest - 1 : lowest));

    // SVGuitar numbers strings from high E and frets relative to the displayed position.
    const fingers: ChordFingering['fingers'] = [];
    for (const { stringIndex, fret } of positions) {
      if (fret >= 0) fingers.push([6 - stringIndex, fret === 0 ? 0 : fret - position + 1]);
    }
    for (let string = 6; string >= 1; string--) {
      if (!fingers.some(([played]) => played === string)) fingers.push([string, 'x']);
    }

    const fingering: ChordFingering = { fingers, title: symbol, position };
    if (barre?.fret) {
      fingering.barres = [{
        fromString: 6 - Math.min(...barre.stringIndices),
        toString: 6 - Math.max(...barre.stringIndices),
        fret: barre.fret - position + 1,
        text: '1',
      }];
    }
    return fingering;
  }

  /**
   * Cache a chord fingering with LRU eviction
   * @param symbol - Normalized chord symbol
   * @param fingering - Chord fingering data or null
   */
  private setCachedFingering(symbol: string, fingering: ChordFingering | null): void {
    // Implement simple LRU eviction
    if (this.cache.size >= this.maxCacheSize) {
      // Remove oldest entry (first key in Map maintains insertion order)
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(symbol, fingering);
  }

  /**
   * Clear the chord fingering cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics for debugging
   */
  getCacheStats(): { size: number; maxSize: number; hitRate?: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
    };
  }
}
