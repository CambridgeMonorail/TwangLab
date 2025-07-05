import { ChordMappingService } from './chord-mapping.service';
import { ChordDiagramRenderer } from './chord-diagram-renderer';

export type ChordInfo = {
  name: string;          // e.g. "Bm"
  firstSeenSec: number;  // seconds
  occurrences: number;   // total times detected
  diagramSvg: string;    // sanitized SVG string
};

export type SongMetadata = {
  songName?: string;
  bandName?: string;
  key?: string;
  bpm?: number;
  genre?: string;
};

export type ChordData = {
  name: string;
  time: number;
};

/**
 * Service for managing chord library data and providing user-facing chord information.
 * Replaces the old ChordMappingService for the new Chords page functionality.
 */
export class ChordLibraryService {
  private chordMappingService: ChordMappingService;
  private diagramRenderer: ChordDiagramRenderer;
  private diagramCache = new Map<string, string>();

  constructor() {
    this.chordMappingService = new ChordMappingService();
    this.diagramRenderer = new ChordDiagramRenderer();
  }

  /**
   * Get all unique chords with their metadata
   */
  getUniqueChords(chords: ChordData[]): ChordInfo[] {
    const uniqueChordMap = new Map<string, { firstSeen: number; count: number }>();
    
    // Process chords to find unique ones and their metadata
    chords.forEach(chord => {
      if (!uniqueChordMap.has(chord.name)) {
        uniqueChordMap.set(chord.name, {
          firstSeen: chord.time,
          count: 1
        });
      } else {
        const existing = uniqueChordMap.get(chord.name);
        if (existing) {
          uniqueChordMap.set(chord.name, {
            firstSeen: Math.min(existing.firstSeen, chord.time),
            count: existing.count + 1
          });
        }
      }
    });

    // Convert to ChordInfo array
    return Array.from(uniqueChordMap.entries()).map(([name, data]) => ({
      name,
      firstSeenSec: data.firstSeen,
      occurrences: data.count,
      diagramSvg: '', // Will be populated by renderChordDiagram
    }));
  }

  /**
   * Get total number of chord changes
   */
  getTotalChanges(chords: ChordData[]): number {
    return chords.length;
  }

  /**
   * Get song metadata if available
   */
  getMetadata(): SongMetadata | null {
    // For now, return null as metadata is not implemented yet
    // This will be expanded when metadata parsing is added
    return null;
  }

  /**
   * Render SVG diagram for a chord
   */
  async renderChordDiagram(chordName: string): Promise<string | null> {
    // Check cache first
    if (this.diagramCache.has(chordName)) {
      return this.diagramCache.get(chordName) || null;
    }

    try {
      const fingering = this.chordMappingService.getChordFingering(chordName);
      if (!fingering) {
        return null;
      }

      const options = {
        width: 120,
        height: 140,
        fonts: { size: 12 }
      };

      const diagramResult = await this.diagramRenderer.renderChordDiagram(chordName, fingering, options);
      
      if (diagramResult.svg) {
        this.diagramCache.set(chordName, diagramResult.svg);
        return diagramResult.svg;
      }
      
      return null;
    } catch (err) {
      console.warn(`Failed to render chord diagram for ${chordName}:`, err);
      return null;
    }
  }

  /**
   * Check if a chord has a valid fingering
   */
  hasValidFingering(chordName: string): boolean {
    try {
      const fingering = this.chordMappingService.getChordFingering(chordName);
      return fingering !== null;
    } catch {
      return false;
    }
  }
}
