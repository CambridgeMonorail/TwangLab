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
      return cached;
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
    
    const fingering: ChordFingering = {
      fingers: [],
      title: symbol,
    };

    // The chord-fingering library returns data with a 'fingerings' array
    // Each fingering has 'positions' array and optional 'barre' info
    if (fingeringData.fingerings && Array.isArray(fingeringData.fingerings) && fingeringData.fingerings.length > 0) {
      console.log('📍 Processing fingerings array, using first fingering');
      const firstFingering = fingeringData.fingerings[0];
      
      // Calculate the minimum and maximum frets used for position calculation
      let minFret = Infinity;
      let maxFret = 0;
      const usedFrets: number[] = [];
      
      // First pass: collect all fret numbers to calculate position
      if (firstFingering.positions && Array.isArray(firstFingering.positions)) {
        firstFingering.positions.forEach((pos: { stringIndex: number; fret: number; stringNote?: string; note?: string }) => {
          if (pos.fret > 0) {
            usedFrets.push(pos.fret);
            minFret = Math.min(minFret, pos.fret);
            maxFret = Math.max(maxFret, pos.fret);
          }
        });
      }
      
      // Calculate appropriate position for SVGuitar fretboard
      // SVGuitar displays 4-5 frets by default, position sets the starting fret
      let calculatedPosition = 1; // Default position
      
      if (minFret !== Infinity && minFret > 1) {
        // For high-fret chords, set position to show the chord properly
        if (maxFret - minFret <= 4) {
          // Chord spans 4 frets or less, position at minFret
          calculatedPosition = minFret;
        } else {
          // Chord spans more than 4 frets, position to show most frets
          calculatedPosition = Math.max(1, minFret - 1);
        }
        
        // Validate position - SVGuitar typically supports up to fret 24
        if (calculatedPosition > 20) {
          console.warn(`⚠️ Very high position (${calculatedPosition}) for chord ${symbol}, capping at 20`);
          calculatedPosition = 20;
        }
      }
      
      fingering.position = calculatedPosition;
      console.log(`🎯 Calculated position: ${calculatedPosition} (minFret: ${minFret}, maxFret: ${maxFret}, span: ${maxFret - minFret + 1} frets)`);
      
      // Validate that all frets will fit in the display
      if (maxFret > calculatedPosition + 4) {
        console.warn(`⚠️ Chord ${symbol} may not display correctly: maxFret ${maxFret} > position ${calculatedPosition} + 4 frets`);
      }
      
      // Process finger positions
      if (firstFingering.positions && Array.isArray(firstFingering.positions)) {
        console.log('📍 Processing positions:', firstFingering.positions);
        
        // The chord-fingering library uses 0-based string indexing, we need 1-based
        // String 0 = Low E (6th string), String 5 = High E (1st string)
        // SVGuitar expects: String 1 = High E, String 6 = Low E
        // IMPORTANT: SVGuitar finger positions are RELATIVE to the position parameter
        firstFingering.positions.forEach((pos: { stringIndex: number; fret: number; stringNote?: string; note?: string }) => {
          if (pos.fret > 0) {
            // Convert stringIndex: 0->6, 1->5, 2->4, 3->3, 4->2, 5->1
            const svguitarString = 6 - pos.stringIndex;
            // Convert absolute fret to relative fret (relative to position)
            const relativeFret = pos.fret - calculatedPosition + 1;
            const fingerEntry: [number, number | string, string?] = [svguitarString, relativeFret];
            fingering.fingers.push(fingerEntry);
            console.log(`   chord-fingering string ${pos.stringIndex} (${pos.stringNote}) -> SVGuitar string ${svguitarString}, absolute fret ${pos.fret} -> relative fret ${relativeFret} (position ${calculatedPosition})`);
          } else if (pos.fret === 0) {
            // Open string - add to fingers array
            const svguitarString = 6 - pos.stringIndex;
            const fingerEntry: [number, number | string, string?] = [svguitarString, 0];
            fingering.fingers.push(fingerEntry);
            console.log(`   chord-fingering string ${pos.stringIndex} (${pos.stringNote}) -> SVGuitar string ${svguitarString}, open`);
          }
          // fret < 0 or undefined means muted - we don't add these to fingers array
          // SVGuitar will show muted strings automatically for strings not in the fingers array
        });

        // Handle muted strings from positionString
        if (firstFingering.positionString) {
          console.log('📍 Processing positionString:', firstFingering.positionString);
          const posStr = firstFingering.positionString;
          
          // Check each string position in the positionString
          for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
            const char = posStr[stringIndex] || posStr[stringIndex * 2]; // Handle formats like "x24432" or "x-2-4-4-3-2"
            if (char === 'x' || char === 'X') {
              // This string should be muted
              const svguitarString = 6 - stringIndex;
              // Check if this string is already in fingers array
              const hasPosition = fingering.fingers.some(([str]) => str === svguitarString);
              if (!hasPosition) {
                const fingerEntry: [number, number | string, string?] = [svguitarString, 'x'];
                fingering.fingers.push(fingerEntry);
                console.log(`   positionString muted string ${stringIndex} -> SVGuitar string ${svguitarString}, muted`);
              }
            }
          }
        }
      }

      // Process barre information
      if (firstFingering.barre && firstFingering.barre.fret) {
        console.log('🎯 Processing barre:', firstFingering.barre);
        const barre = firstFingering.barre;
        
        if (barre.stringIndices && Array.isArray(barre.stringIndices)) {
          // Convert string indices from chord-fingering format to SVGuitar format
          const fromStringIndex = Math.min(...barre.stringIndices);
          const toStringIndex = Math.max(...barre.stringIndices);
          
          // Convert: chord-fingering 0-based -> SVGuitar 1-based (reversed)
          // For SVGuitar, fromString should be the higher-numbered string (lower pitch)
          // and toString should be the lower-numbered string (higher pitch)
          const fromString = 6 - fromStringIndex; // Higher string number (lower pitch)
          const toString = 6 - toStringIndex; // Lower string number (higher pitch)
          
          // Convert absolute fret to relative fret (relative to position)
          const relativeFret = barre.fret - calculatedPosition + 1;
          
          fingering.barres = [{
            fromString,
            toString,
            fret: relativeFret,
            text: '1' // Usually the index finger
          }];
          
          console.log(`   Barre: chord-fingering strings [${barre.stringIndices.join(',')}] -> SVGuitar strings ${fromString}-${toString}, absolute fret ${barre.fret} -> relative fret ${relativeFret} (position ${calculatedPosition})`);
        }
      }
    } else {
      console.log('❌ No fingerings array found in data');
      console.log('🤷 Available properties:', Object.keys(fingeringData));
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
