import { get as getChord } from '@tonaljs/chord';
import { findGuitarChord, type ChordFingeringData } from 'chord-fingering';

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
    
    console.log('🔍 ChordMappingService.getChordFingering:', {
      originalSymbol: symbol,
      normalizedSymbol,
      cacheHit: this.cache.has(normalizedSymbol)
    });
    
    // Check cache first
    if (this.cache.has(normalizedSymbol)) {
      const cached = this.cache.get(normalizedSymbol) || null;
      console.log('📦 Returning cached result:', cached ? 'found' : 'null');
      // For debugging, let's clear the cache to see fresh conversion
      if (cached && cached.fingers.length === 0) {
        console.log('🗑️ Clearing cache for empty fingering to retry conversion');
        this.cache.delete(normalizedSymbol);
      } else {
        return cached;
      }
    }

    try {
      // Try to get fingering data from chord-fingering library
      console.log('🔎 Calling findGuitarChord with:', normalizedSymbol);
      const fingeringData = findGuitarChord(normalizedSymbol);
      console.log('📋 findGuitarChord result:', {
        found: !!fingeringData,
        type: typeof fingeringData,
        isArray: Array.isArray(fingeringData),
        data: fingeringData
      });
      
      // Handle different return types from chord-fingering library
      let fingeringArray: ChordFingeringData[] = [];
      if (fingeringData) {
        if (Array.isArray(fingeringData)) {
          fingeringArray = fingeringData;
        } else {
          // If it's a single object, wrap it in an array
          fingeringArray = [fingeringData as ChordFingeringData];
        }
      }
      
      if (fingeringArray.length > 0) {
        // Convert first fingering to our format
        const firstFingering = fingeringArray[0];
        const chordFingering = this.convertToChordFingering(firstFingering, normalizedSymbol);
        
        console.log('✅ Converted fingering:', chordFingering);
        
        // Cache the result
        this.setCachedFingering(normalizedSymbol, chordFingering);
        return chordFingering;
      }

      // Fallback: try to analyze with @tonaljs/chord for alternative representations
      console.log('🔄 Trying @tonaljs/chord fallback for:', normalizedSymbol);
      const tonalChord = getChord(normalizedSymbol);
      console.log('🎵 Tonal chord analysis:', {
        valid: !!tonalChord,
        notes: tonalChord?.notes || [],
        tonic: tonalChord?.tonic,
        quality: tonalChord?.quality
      });
      
      if (tonalChord && tonalChord.notes.length > 0) {
        // Try common alternative chord representations
        const alternatives = this.getAlternativeChordSymbols(tonalChord);
        console.log('🔀 Trying alternatives:', alternatives);
        
        for (const alt of alternatives) {
          console.log('🔎 Trying alternative:', alt);
          const altFingeringData = findGuitarChord(alt);
          if (altFingeringData && altFingeringData.length > 0) {
            console.log('✅ Found alternative fingering for:', alt);
            const chordFingering = this.convertToChordFingering(altFingeringData[0], normalizedSymbol);
            this.setCachedFingering(normalizedSymbol, chordFingering);
            return chordFingering;
          }
        }
      }

      console.log('❌ No fingering found for:', symbol);
      // Cache null result to avoid repeated failed lookups
      this.setCachedFingering(normalizedSymbol, null);
      return null;

    } catch (error) {
      console.warn(`Failed to get chord fingering for "${symbol}":`, error);
      this.setCachedFingering(normalizedSymbol, null);
      return null;
    }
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
   * @param fingeringData - Raw data from chord-fingering library
   * @param symbol - Original chord symbol
   * @returns Formatted ChordFingering object
   */
  private convertToChordFingering(fingeringData: ChordFingeringData, symbol: string): ChordFingering {
    console.log('🔧 Converting fingering data for:', symbol, fingeringData);
    console.log('🔍 Available properties:', Object.keys(fingeringData));
    
    const fingering: ChordFingering = {
      fingers: [],
      title: symbol,
    };

    // Check for different possible property names for positions
    const possiblePositionProps = ['positions', 'fingering', 'frets', 'strings', 'tabs'];
    let foundPositions = false;
    
    for (const prop of possiblePositionProps) {
      if (fingeringData[prop as keyof ChordFingeringData] && Array.isArray(fingeringData[prop as keyof ChordFingeringData])) {
        console.log(`📍 Found positions in property '${prop}':`, fingeringData[prop as keyof ChordFingeringData]);
        const positions = fingeringData[prop as keyof ChordFingeringData] as Array<unknown>;
        
        // Check if positions are objects (newer format) or numbers (older format)
        if (positions.length > 0 && typeof positions[0] === 'object' && positions[0] !== null) {
          // Handle object format: {stringIndex, fret, note, stringNote}
          const objectPositions = positions as Array<{stringIndex: number, fret: number, note?: string, stringNote?: string}>;
          objectPositions.forEach((positionObj) => {
            if (positionObj.fret > 0) {
              const fingerEntry: [number, number | string, string?] = [positionObj.stringIndex + 1, positionObj.fret];
              fingering.fingers.push(fingerEntry);
              console.log(`   String ${positionObj.stringIndex + 1}: fret ${positionObj.fret}`);
            } else if (positionObj.fret === 0) {
              console.log(`   String ${positionObj.stringIndex + 1}: open`);
            } else {
              console.log(`   String ${positionObj.stringIndex + 1}: muted (${positionObj.fret})`);
            }
          });
        } else {
          // Handle number format: [fret1, fret2, fret3, ...]
          const numberPositions = positions as number[];
          numberPositions.forEach((pos: number, stringIndex: number) => {
            if (pos > 0) {
              const fingerEntry: [number, number | string, string?] = [stringIndex + 1, pos];
              fingering.fingers.push(fingerEntry);
              console.log(`   String ${stringIndex + 1}: fret ${pos}`);
            } else if (pos === 0) {
              console.log(`   String ${stringIndex + 1}: open`);
            } else {
              console.log(`   String ${stringIndex + 1}: muted (${pos})`);
            }
          });
        }
        foundPositions = true;
        break;
      }
    }

    if (!foundPositions) {
      console.log('⚠️ No positions array found. Checking for chord array or fingerings...');
      // Maybe the actual fingering data is nested deeper
      const dataWithUnknownStructure = fingeringData as unknown as Record<string, unknown>;
      
      if (dataWithUnknownStructure.chord && Array.isArray(dataWithUnknownStructure.chord)) {
        console.log('📍 Found chord array:', dataWithUnknownStructure.chord);
        const chordArray = dataWithUnknownStructure.chord as number[];
        chordArray.forEach((pos: number, stringIndex: number) => {
          if (pos > 0) {
            const fingerEntry: [number, number | string, string?] = [stringIndex + 1, pos];
            fingering.fingers.push(fingerEntry);
            console.log(`   String ${stringIndex + 1}: fret ${pos}`);
          }
        });
      } else if (dataWithUnknownStructure.fingerings && Array.isArray(dataWithUnknownStructure.fingerings) && dataWithUnknownStructure.fingerings.length > 0) {
        console.log('📍 Found fingerings array:', dataWithUnknownStructure.fingerings);
        const fingerings = dataWithUnknownStructure.fingerings as Array<Record<string, unknown>>;
        const firstFingering = fingerings[0];
        if (firstFingering.positions && Array.isArray(firstFingering.positions)) {
          console.log('📍 Found positions in first fingering:', firstFingering.positions);
          const positions = firstFingering.positions as Array<{stringIndex: number, fret: number, stringNote?: string, note?: string}>;
          positions.forEach((positionObj) => {
            if (positionObj.fret > 0) {
              // Convert to [string, fret, finger] format (1-indexed strings)
              // stringIndex from chord-fingering is 0-based, so add 1
              const fingerEntry: [number, number | string, string?] = [positionObj.stringIndex + 1, positionObj.fret];
              fingering.fingers.push(fingerEntry);
              console.log(`   String ${positionObj.stringIndex + 1}: fret ${positionObj.fret}`);
            } else if (positionObj.fret === 0) {
              console.log(`   String ${positionObj.stringIndex + 1}: open`);
            } else {
              console.log(`   String ${positionObj.stringIndex + 1}: muted (${positionObj.fret})`);
            }
          });
        }
      } else {
        console.log('🤷 All available properties and their types:');
        Object.entries(fingeringData).forEach(([key, value]) => {
          console.log(`   ${key}: ${typeof value} ${Array.isArray(value) ? `(array of ${value.length})` : ''}`);
        });
      }
    }

    // Add barre information if available
    if (fingeringData.barres && Array.isArray(fingeringData.barres)) {
      console.log('🎯 Processing barres:', fingeringData.barres);
      fingering.barres = fingeringData.barres.map((barre) => ({
        fromString: barre.fromString || 1,
        toString: barre.toString || 6,
        fret: barre.fret || 1,
        text: barre.text || '',
      }));
    }

    // Set starting position
    if (fingeringData.baseFret && fingeringData.baseFret > 1) {
      fingering.position = fingeringData.baseFret;
      console.log('🎸 Base fret:', fingeringData.baseFret);
    }

    console.log('✅ Final converted fingering:', fingering);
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
