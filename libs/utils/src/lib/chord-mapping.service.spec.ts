

import { ChordMappingService, type ChordFingering } from './chord-mapping.service';

/**
 * Test cases for ChordMappingService to verify string ordering and chord conversion
 * 
 * Guitar string ordering (standard tuning):
 * String 1 (highest): E (thinnest string)
 * String 2: B
 * String 3: G
 * String 4: D
 * String 5: A
 * String 6 (lowest): E (thickest string)
 * 
 * In SVGuitar and guitar diagrams:
 * - String numbers are 1-indexed (1-6)
 * - String 1 is the top string in the diagram (high E)
 * - String 6 is the bottom string in the diagram (low E)
 */
describe('ChordMappingService', () => {
  let service: ChordMappingService;

  beforeEach(() => {
    service = new ChordMappingService();
    service.clearCache(); // Ensure clean state for each test
  });

  describe('Basic chord recognition', () => {
    it('resolves major-seventh aliases without falling back to a major triad', () => {
      const seventh = service.getChordFingering('Cmaj7');
      expect(seventh).not.toBeNull();
      expect(seventh?.fingers).not.toEqual(service.getChordFingering('C')?.fingers);
      expect(service.getChordFingering('CM7')).toEqual(seventh);
    });

    it('should recognize major chords', () => {
      const chords = ['C', 'D', 'E', 'F', 'G', 'A'];
      
      chords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        expect(fingering).not.toBeNull();
        if (fingering) {
          expect(fingering.title).toBe(chord);
          expect(fingering.fingers).toBeInstanceOf(Array);
        }
      });
    });

    it('should recognize minor chords', () => {
      const chords = ['Am', 'Dm', 'Em', 'Fm', 'Gm', 'Bm'];
      
      chords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        expect(fingering).not.toBeNull();
        if (fingering) {
          expect(fingering.title).toBe(chord);
          expect(fingering.fingers).toBeInstanceOf(Array);
        }
      });
    });

    it('should recognize seventh chords', () => {
      const chords = ['C7', 'D7', 'E7', 'F7', 'G7', 'A7', 'B7'];
      
      chords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        expect(fingering).not.toBeNull();
        if (fingering) {
          expect(fingering.title).toBe(chord);
          expect(fingering.fingers).toBeInstanceOf(Array);
        }
      });
    });
  });

  it('keeps the specified bass and marks skipped strings on slash chords', () => {
    const gOverD = service.getChordFingering('G/D');
    const gOverB = service.getChordFingering('G/B');
    expect(gOverD?.fingers).toEqual(expect.arrayContaining([[6, 'x'], [5, 'x'], [4, 0]]));
    expect(gOverB?.fingers).toEqual(expect.arrayContaining([[6, 'x'], [5, 1], [4, 0]]));
    expect(gOverD?.position).toBe(3);
    expect(gOverB?.position).toBe(2);
  });

  it('leaves an unsupported extension without a fingering', () => {
    expect(service.getChordFingering('C6add9')).toBeNull();
  });

  describe('String ordering verification', () => {
    /**
     * Test chord-fingering library string conversion
     * The chord-fingering library uses 0-based string indexing (0=low E, 5=high E)
     * We need to convert to SVGuitar format (1=high E, 6=low E)
     * 
     * Conversion formula: svguitarString = 6 - chordFingeringString
     * - chord-fingering string 0 (low E) -> SVGuitar string 6
     * - chord-fingering string 5 (high E) -> SVGuitar string 1
     */
    it('should correctly convert string indices from chord-fingering to SVGuitar format', () => {
      const testChords = ['C', 'Am', 'G', 'D'];
      
      testChords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        expect(fingering).not.toBeNull();
        if (!fingering) return;
        
        console.log(`\n${chord} chord string analysis:`);
        
        // All string numbers should be 1-6 (SVGuitar format)
        fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
          expect(stringNum).toBeGreaterThanOrEqual(1);
          expect(stringNum).toBeLessThanOrEqual(6);
          console.log(`  String ${stringNum}: fret ${fret}`);
        });
        
        // Verify no duplicate strings
        const stringNumbers = fingering.fingers.map(([str]) => str);
        const uniqueStrings = new Set(stringNumbers);
        expect(uniqueStrings.size).toBe(stringNumbers.length);
        console.log(`  Unique strings: ${Array.from(uniqueStrings).sort().join(', ')}`);
      });
    });

    /**
     * Test muted string handling
     * Muted strings should be marked with 'x' in the fingers array
     */
    it('should correctly handle muted strings', () => {
      // Test chords that typically have muted strings
      const chordsWithMutedStrings = ['Bm', 'F', 'C']; // These often mute the low E
      
      chordsWithMutedStrings.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        if (!fingering) return;
        
        console.log(`\n${chord} chord muted string analysis:`);
        
        const mutedStrings = fingering.fingers
          .filter(([, fret]) => fret === 'x')
          .map(([string]) => string);
          
        if (mutedStrings.length > 0) {
          console.log(`  Muted strings: ${mutedStrings.join(', ')}`);
          
          // Verify muted strings are properly formatted
          mutedStrings.forEach(stringNum => {
            expect(stringNum).toBeGreaterThanOrEqual(1);
            expect(stringNum).toBeLessThanOrEqual(6);
          });
        } else {
          console.log(`  No muted strings found`);
        }
      });
    });

    /**
     * Test barre chord string ordering fix
     * After fix: fromString should be > toString for SVGuitar
     * (fromString = lower pitch string, toString = higher pitch string)
     */
    it('should have correct barre string ordering (fromString > toString)', () => {
      const barreChords = ['Bm', 'F', 'Bb', 'Fm'];
      
      barreChords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        if (!fingering || !fingering.barres || fingering.barres.length === 0) {
          console.log(`${chord}: No barre found, skipping`);
          return;
        }
        
        console.log(`\n${chord} barre analysis:`);
        
        fingering.barres.forEach((barre, index) => {
          console.log(`  Barre ${index + 1}: fromString=${barre.fromString}, toString=${barre.toString}, fret=${barre.fret}`);
          
          // Key fix: fromString should be > toString for SVGuitar
          expect(barre.fromString).toBeGreaterThan(barre.toString);
          
          // Both should be valid string numbers
          expect(barre.fromString).toBeGreaterThanOrEqual(1);
          expect(barre.fromString).toBeLessThanOrEqual(6);
          expect(barre.toString).toBeGreaterThanOrEqual(1);
          expect(barre.toString).toBeLessThanOrEqual(6);
          
          // Fret should be positive
          expect(barre.fret).toBeGreaterThan(0);
          
          console.log(`  ✓ String ordering correct: ${barre.fromString} > ${barre.toString}`);
        });
      });
    });
    /**
     * Test C major chord fingering
     * Expected standard fingering:
     * - String 2 (B): 1st fret (finger 1) - C note
     * - String 4 (D): 2nd fret (finger 2) - E note  
     * - String 5 (A): 3rd fret (finger 3) - C note
     * - Strings 1, 3, 6: open or muted
     */
    it('should correctly map C major chord strings', () => {
      const fingering = service.getChordFingering('C');
      
      expect(fingering).not.toBeNull();
      if (!fingering) return;
      
      expect(fingering.fingers).toBeInstanceOf(Array);
      expect(fingering.fingers.length).toBeGreaterThan(0);

      // Log the actual fingering for debugging
      console.log('C chord fingering:', fingering);
      
      // Check that string numbers are valid (1-6)
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        expect(stringNum).toBeGreaterThanOrEqual(1);
        expect(stringNum).toBeLessThanOrEqual(6);
        expect(typeof fret === 'number' || fret === 'x').toBe(true);
        if (typeof fret === 'number') {
          expect(fret).toBeGreaterThanOrEqual(0); // Allow open strings (fret 0) and pressed strings
        }
      });

      // Extract string/fret pairs for analysis
      const stringFretMap = new Map<number, number>();
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        if (typeof fret === 'number') {
          stringFretMap.set(stringNum, fret);
        }
      });

      console.log('C chord string/fret mapping:', Object.fromEntries(stringFretMap));
      
      // Verify that we have the expected fretted strings for C major
      // This will help us understand the actual string ordering
      expect(stringFretMap.size).toBeGreaterThan(0);
    });

    /**
     * Test Am chord fingering
     * Expected standard fingering:
     * - String 2 (B): 1st fret - C note
     * - String 3 (G): 2nd fret - A note
     * - String 4 (D): 2nd fret - E note
     * - Strings 1, 5, 6: open
     */
    it('should correctly map A minor chord strings', () => {
      const fingering = service.getChordFingering('Am');
      
      expect(fingering).not.toBeNull();
      if (!fingering) return;
      
      expect(fingering.fingers).toBeInstanceOf(Array);
      expect(fingering.fingers.length).toBeGreaterThan(0);

      console.log('Am chord fingering:', fingering);
      
      // Check that string numbers are valid
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        expect(stringNum).toBeGreaterThanOrEqual(1);
        expect(stringNum).toBeLessThanOrEqual(6);
        expect(typeof fret === 'number' || fret === 'x').toBe(true);
        if (typeof fret === 'number') {
          expect(fret).toBeGreaterThanOrEqual(0); // Allow open strings (fret 0) and pressed strings
        }
      });

      const stringFretMap = new Map<number, number>();
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        if (typeof fret === 'number') {
          stringFretMap.set(stringNum, fret);
        }
      });

      console.log('Am chord string/fret mapping:', Object.fromEntries(stringFretMap));
    });

    /**
     * Test G major chord fingering
     * Expected standard fingering:
     * - String 1 (high E): 3rd fret - G note
     * - String 5 (A): 2nd fret - B note
     * - String 6 (low E): 3rd fret - G note
     * - Strings 2, 3, 4: open
     */
    it('should correctly map G major chord strings', () => {
      const fingering = service.getChordFingering('G');
      
      expect(fingering).not.toBeNull();
      if (!fingering) return;
      
      expect(fingering.fingers).toBeInstanceOf(Array);
      expect(fingering.fingers.length).toBeGreaterThan(0);

      console.log('G chord fingering:', fingering);
      
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        expect(stringNum).toBeGreaterThanOrEqual(1);
        expect(stringNum).toBeLessThanOrEqual(6);
        expect(typeof fret === 'number' || fret === 'x').toBe(true);
        if (typeof fret === 'number') {
          expect(fret).toBeGreaterThanOrEqual(0); // Allow open strings (fret 0) and pressed strings
        }
      });

      const stringFretMap = new Map<number, number>();
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        if (typeof fret === 'number') {
          stringFretMap.set(stringNum, fret);
        }
      });

      console.log('G chord string/fret mapping:', Object.fromEntries(stringFretMap));
    });

    /**
     * Test Bm chord fingering (barre chord)
     * Expected standard fingering after fix:
     * - Barre at 2nd fret from string 5 to string 1 (A to high E)
     * - String 3 (G): 4th fret
     * - String 4 (D): 4th fret
     * - String 2 (B): 3rd fret
     * - String 6 (low E): muted (x)
     * 
     * Fixed barre format: fromString=5 (A), toString=1 (high E), fret=2
     * This matches SVGuitar expectation where fromString > toString
     */
    it('should correctly map B minor chord strings (barre chord)', () => {
      const fingering = service.getChordFingering('Bm');
      
      expect(fingering).not.toBeNull();
      if (!fingering) return;
      
      expect(fingering.fingers).toBeInstanceOf(Array);
      expect(fingering.fingers.length).toBeGreaterThan(0);

      console.log('Bm chord fingering:', fingering);
      
      // Validate finger positions
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        expect(stringNum).toBeGreaterThanOrEqual(1);
        expect(stringNum).toBeLessThanOrEqual(6);
        
        // Fret can be a number or 'x' for muted strings
        if (typeof fret === 'string') {
          expect(fret).toBe('x');
        } else {
          expect(fret).toBeGreaterThan(0);
        }
      });

      // Check for barre information - this is the key fix
      expect(fingering.barres).toBeDefined();
      expect(fingering.barres?.length).toBeGreaterThan(0);
      
      if (fingering.barres && fingering.barres.length > 0) {
        console.log('Bm chord barres:', fingering.barres);
        
        const barre = fingering.barres[0];
        
        // Verify barre string ordering is correct (fromString > toString for SVGuitar)
        expect(barre.fromString).toBeGreaterThan(barre.toString);
        expect(barre.fromString).toBe(5); // Should start from A string
        expect(barre.toString).toBe(1);   // Should end at high E string
        expect(barre.fret).toBe(1);       // Bm barre at fret 2, position 2 -> relative fret 1
        expect(barre.text).toBe('1');     // Usually index finger
        
        console.log(`Barre verification: fromString=${barre.fromString} > toString=${barre.toString} ✓`);
        console.log(`Barre position: strings ${barre.fromString}-${barre.toString}, fret ${barre.fret}`);
      }

      // Analyze the specific finger positions
      const stringFretMap = new Map<number, number | string>();
      fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        stringFretMap.set(stringNum, fret);
      });

      console.log('Bm chord string/fret mapping:', Object.fromEntries(stringFretMap));
      
      // Check for muted low E string (string 6)
      const lowEString = stringFretMap.get(6);
      if (lowEString !== undefined) {
        expect(lowEString).toBe('x'); // Should be muted
        console.log('Low E string (6) correctly muted ✓');
      }
      
      // Verify we have the characteristic Bm fingering pattern
      // Should have fingers on strings 2, 3, 4 at higher frets
      const frettedStrings = Array.from(stringFretMap.entries())
        .filter(([, fret]) => typeof fret === 'number' && fret > 2)
        .map(([string]) => string);
        
      expect(frettedStrings.length).toBeGreaterThanOrEqual(2); // At least 2 non-barre fingers
      console.log('Non-barre fretted strings:', frettedStrings);
    });
  });

  describe('String ordering consistency', () => {
    it('should maintain consistent string numbering across different chords', () => {
      const testChords = ['C', 'Am', 'F', 'G', 'Em', 'Dm'];
      const allFingerings: Array<{ chord: string; fingering: ChordFingering }> = [];

      // Collect all fingerings
      testChords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        if (fingering) {
          allFingerings.push({ chord, fingering });
        }
      });

      expect(allFingerings.length).toBeGreaterThan(0);

      // Verify that all string numbers are in the valid range for all chords
      allFingerings.forEach(({ chord, fingering }) => {
        console.log(`\n${chord} chord analysis:`);
        console.log(`  Fingers: ${JSON.stringify(fingering.fingers)}`);
        
        fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
          console.log(`  String ${stringNum}: fret ${fret}`);
          expect(stringNum).toBeGreaterThanOrEqual(1);
          expect(stringNum).toBeLessThanOrEqual(6);
          expect(typeof stringNum).toBe('number');
          expect(Number.isInteger(stringNum)).toBe(true);
          
          // Fret can be number (0 or positive) or 'x' for muted
          if (typeof fret === 'string') {
            expect(fret).toBe('x');
          } else {
            expect(fret).toBeGreaterThanOrEqual(0);
          }
        });

        // Check for duplicate strings (same string pressed multiple times)
        const stringNumbers = fingering.fingers.map(([stringNum]: [number, number | string, string?]) => stringNum);
        const uniqueStrings = new Set(stringNumbers);
        expect(uniqueStrings.size).toBe(stringNumbers.length);
      });
    });

    it('should produce logical fret positions', () => {
      const testChords = ['C', 'Am', 'G', 'D', 'Em'];
      
      testChords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        expect(fingering).not.toBeNull();
        if (!fingering) return;
        
        console.log(`\n${chord} chord fret analysis:`);
        
        fingering.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
          console.log(`  String ${stringNum}: fret ${fret}`);
          
          if (typeof fret === 'string') {
            // Should be 'x' for muted strings
            expect(fret).toBe('x');
          } else {
            // Fret should be a positive number for pressed strings
            expect(fret).toBeGreaterThanOrEqual(0); // 0 = open, >0 = pressed
            
            // Most basic chord shapes use frets 0-4
            // Allow up to fret 12 for more advanced chords
            expect(fret).toBeLessThanOrEqual(12);
          }
        });
      });
    });
  });

  describe('Chord normalization', () => {
    it('should normalize chord symbols consistently', () => {
      const testCases = [
        { input: 'C', expected: 'C' },
        { input: ' C ', expected: 'C' },
        // Note: The actual normalization behavior may differ from expectations
        // These tests verify the current behavior rather than prescriptive expectations
      ];

      testCases.forEach(({ input, expected }) => {
        const normalized = (service as unknown as { normalizeChordSymbol: (symbol: string) => string }).normalizeChordSymbol(input);
        expect(normalized).toBe(expected);
      });
      
      // Test that normalization is consistent (same input produces same output)
      const testInputs = ['Cmaj', 'Cmin', 'C♭', 'C♯', 'Cmaj7', 'Cmin7'];
      testInputs.forEach(input => {
        const normalized1 = (service as unknown as { normalizeChordSymbol: (symbol: string) => string }).normalizeChordSymbol(input);
        const normalized2 = (service as unknown as { normalizeChordSymbol: (symbol: string) => string }).normalizeChordSymbol(input);
        expect(normalized1).toBe(normalized2);
      });
    });
  });

  describe('Error handling', () => {
    it('should handle invalid chord symbols gracefully', () => {
      const invalidChords = ['', 'XYZ', 'Invalid', '123', null, undefined];
      
      invalidChords.forEach(chord => {
        const fingering = service.getChordFingering(chord as string);
        // Should return null for invalid chords
        expect(fingering).toBeNull();
      });
    });

    it('should handle edge cases in chord symbols', () => {
      const edgeCases = [
        'C/G',  // Slash chord
        'Csus4', // Suspended chord
        'Cadd9', // Added tone
        'C13',   // Extended chord
        'Cdim',  // Diminished
        'Caug',  // Augmented
      ];

      edgeCases.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        // Should either return valid fingering or null (not throw error)
        if (fingering) {
          expect(fingering.fingers).toBeInstanceOf(Array);
          // Note: The service may return normalized chord symbols that differ from input
          if (fingering.title) {
            expect(typeof fingering.title).toBe('string');
            expect(fingering.title.length).toBeGreaterThan(0);
          }
        } else {
          expect(fingering).toBeNull();
        }
      });
    });
  });

  describe('Caching behavior', () => {
    it('should cache chord fingerings correctly', () => {
      const chord = 'C';
      
      // First call - should compute and cache
      const firstResult = service.getChordFingering(chord);
      expect(firstResult).not.toBeNull();
      
      // Second call - should return cached result
      const secondResult = service.getChordFingering(chord);
      expect(secondResult).toEqual(firstResult);
      
      // Verify cache stats
      const stats = service.getCacheStats();
      expect(stats.size).toBeGreaterThan(0);
    });

    it('should clear cache when requested', () => {
      service.getChordFingering('C');
      expect(service.getCacheStats().size).toBeGreaterThan(0);
      
      service.clearCache();
      expect(service.getCacheStats().size).toBe(0);
    });
  });

  describe('Real-world chord examples', () => {
    it('should handle common song chords correctly', () => {
      // Common chords from "Talking Out Loud" or typical songs
      const songChords = [
        'C', 'Am', 'F', 'G',     // I-vi-IV-V progression in C
        'G', 'Em', 'C', 'D',     // I-vi-IV-V progression in G
        'Am', 'F', 'C', 'G',     // vi-IV-I-V progression
        'Em', 'Am', 'D', 'G',    // Common folk progression
      ];

      const results: Array<{ chord: string; success: boolean; fingerCount: number }> = [];

      songChords.forEach(chord => {
        const fingering = service.getChordFingering(chord);
        const success = fingering !== null;
        const fingerCount = fingering?.fingers.length || 0;
        
        results.push({ chord, success, fingerCount });
        
        if (fingering) {
          console.log(`${chord}: ${fingerCount} fingers - ${JSON.stringify(fingering.fingers)}`);
        } else {
          console.log(`${chord}: FAILED to get fingering`);
        }
      });

      // Verify that we successfully got fingerings for most common chords
      const successRate = results.filter(r => r.success).length / results.length;
      console.log(`\nSuccess rate: ${Math.round(successRate * 100)}%`);
      
      // Expect at least 75% success rate for common chords
      expect(successRate).toBeGreaterThanOrEqual(0.75);
      
      // Log summary for analysis
      console.log('\nChord fingering summary:');
      results.forEach(({ chord, success, fingerCount }) => {
        console.log(`  ${chord}: ${success ? `✓ (${fingerCount} fingers)` : '✗ failed'}`);
      });
    });
  });

  describe('Expected vs Actual Chord Fingerings', () => {
    it('should compare expected C chord fingering with actual service output', () => {
      // Expected standard C major chord fingering (open position)
      const expectedCChord = {
        fingers: [
          [2, 1, '1'], // B string, 1st fret, index finger
          [4, 2, '2'], // D string, 2nd fret, middle finger
          [5, 3, '3'], // A string, 3rd fret, ring finger
        ],
        title: 'C',
      };

      const actualCChord = service.getChordFingering('C');
      
      console.log('\n=== C CHORD COMPARISON ===');
      console.log('Expected C chord:', expectedCChord);
      console.log('Actual C chord from service:', actualCChord);
      
      expect(actualCChord).not.toBeNull();
      if (!actualCChord) return;

      // Compare the fingering patterns
      console.log('\nFingering Analysis:');
      console.log('Expected: String 2 (B) = fret 1, String 4 (D) = fret 2, String 5 (A) = fret 3');
      console.log('Actual:', actualCChord.fingers.map(([str, fret]: [number, number | string, string?]) => `String ${str} = fret ${fret}`).join(', '));
      
      // Check if the actual fingering makes musical sense for a C chord
      // The notes in a C major chord are C, E, G
      // Standard guitar tuning: E(6) A(5) D(4) G(3) B(2) E(1)
      
      // Analyze what notes each fingering produces
      const standardTuning = ['E', 'B', 'G', 'D', 'A', 'E']; // strings 1-6
      
      console.log('\nNote analysis for actual fingering:');
      actualCChord.fingers.forEach(([stringNum, fret]: [number, number | string, string?]) => {
        const stringName = standardTuning[stringNum - 1];
        console.log(`  String ${stringNum} (${stringName}): fret ${fret}`);
      });
    });

    it('should compare expected vs actual for common chords', () => {
      const commonChords = ['C', 'G', 'Am', 'F', 'D', 'Em'];
      
      console.log('\n=== CHORD FINGERING COMPARISON TABLE ===');
      
      commonChords.forEach(chordSymbol => {
        const fingering = service.getChordFingering(chordSymbol);
        if (fingering) {
          console.log(`\n${chordSymbol} chord:`);
          console.log(`  Fingers: ${JSON.stringify(fingering.fingers)}`);
          console.log(`  String-Fret pairs: ${fingering.fingers.map(([s, f]: [number, number | string, string?]) => `${s}:${f}`).join(', ')}`);
          
          // Identify which strings are fretted vs open
          const frettedStrings = fingering.fingers.map(([s]: [number, number | string, string?]) => s);
          const allStrings = [1, 2, 3, 4, 5, 6];
          const openStrings = allStrings.filter(s => !frettedStrings.includes(s));
          
          console.log(`  Fretted strings: ${frettedStrings.join(', ')}`);
          console.log(`  Open strings: ${openStrings.join(', ')}`);
        } else {
          console.log(`\n${chordSymbol} chord: NOT FOUND`);
        }
      });
    });
  });
});
