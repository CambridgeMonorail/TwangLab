// Chord diagram types for SVGuitar integration

/**
 * SVGuitar chord fingering configuration
 * Based on SVGuitar library types for chord diagram rendering
 */
export type ChordFingering = {
  /** Array of finger positions [string, fret, finger] */
  fingers: Array<[number, number | string, string?]>;
  /** Barre chord configurations */
  barres?: Array<{
    fromString: number;
    toString: number;
    fret: number;
    text?: string;
  }>;
  /** Starting fret position (default: 1) */
  position?: number;
  /** Chord title/name for display */
  title?: string;
};

/**
 * Cached chord diagram data for performance optimization
 */
export type ChordDiagramCache = Map<string, {
  /** Generated SVG string */
  svg: string;
  /** Chord fingering data */
  fingering: ChordFingering;
  /** Last access timestamp for LRU eviction */
  lastUsed: number;
}>;

/**
 * SVGuitar configuration options for diagram appearance
 */
export type SVGuitarOptions = {
  /** Diagram width in pixels */
  width?: number;
  /** Diagram height in pixels */
  height?: number;
  /** Number of frets to display */
  frets?: number;
  /** Number of strings (default: 6 for guitar) */
  strings?: number;
  /** Color scheme configuration */
  colors?: {
    background?: string;
    barres?: string;
    fingers?: string;
    fretboard?: string;
    stroke?: string;
    text?: string;
  };
  /** Font configuration */
  fonts?: {
    family?: string;
    size?: number;
  };
  /** Styling options */
  style?: 'normal' | 'handdrawn';
};

/**
 * Chord diagram display settings for user preferences
 */
export type ChordDiagramSettings = {
  /** Whether to show chord diagrams */
  enabled: boolean;
  /** Size preference */
  size: 'small' | 'medium' | 'large';
  /** Style preference */
  style: 'clean' | 'handdrawn';
  /** Color theme */
  theme: 'light' | 'dark' | 'auto';
  /** Position relative to chord text */
  position: 'above' | 'below' | 'left' | 'right';
};

/**
 * Chord diagram rendering result
 */
export type ChordDiagramResult = {
  /** Generated SVG string */
  svg: string;
  /** Whether the diagram was loaded from cache */
  fromCache: boolean;
  /** Chord symbol that was rendered */
  chordSymbol: string;
  /** Error message if rendering failed */
  error?: string;
};

/**
 * Extended chord information including diagram data
 */
export type ChordWithDiagram = {
  /** Base chord symbol */
  symbol: string;
  /** Normalized chord symbol for lookups */
  normalizedSymbol: string;
  /** Chord fingering data */
  fingering: ChordFingering | null;
  /** Generated diagram SVG */
  diagramSvg: string | null;
  /** Whether diagram generation failed */
  hasError: boolean;
  /** Error message if applicable */
  errorMessage?: string;
};
