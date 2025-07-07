import { ChordStyle, SVGuitarChord } from 'svguitar';
import type { ChordFingering } from './chord-mapping.service.js';

/**
 * SVGuitar Chord interface (based on library expectations)
 * Using proper finger format: [string, fret, finger?] where fret can be number or "x"
 */
export type SVGuitarChordData = {
  fingers: Array<[number, number | "x", string?]>;
  barres: Array<{
    fromString: number;
    toString: number;
    fret: number;
    text?: string;
  }>;
  position?: number;
  title?: string;
};

/**
 * SVGuitar configuration options for chord diagram rendering
 */
export type SVGuitarOptions = {
  width?: number;
  height?: number;
  frets?: number;
  strings?: number;
  colors?: {
    background?: string;
    barres?: string;
    fingers?: string;
    fretboard?: string;
    stroke?: string;
    text?: string;
  };
  fonts?: {
    family?: string;
    size?: number;
  };
  style?: ChordStyle;
};

/**
 * Chord diagram rendering result
 */
export type ChordDiagramResult = {
  svg: string;
  fromCache: boolean;
  chordSymbol: string;
  error?: string;
};

/**
 * Service for rendering chord diagrams using SVGuitar library.
 * Provides caching, error handling, and responsive sizing.
 */
export class ChordDiagramRenderer {
  private cache = new Map<string, { svg: string; timestamp: number }>();
  private maxCacheSize = 200;
  private cacheExpirationMs = 5 * 60 * 1000; // 5 minutes

  /**
   * Default SVGuitar options optimized for chord overlay display
   */
  private defaultOptions: SVGuitarOptions = {
    width: 120,
    height: 140,
    frets: 4,
    strings: 6,
    colors: {
      background: '#ffffff',
      barres: '#1f2937',
      fingers: '#d015ff', // Default to purple
      fretboard: '#374151',
      stroke: '#1f2937',
      text: '#1f2937',
    },
    fonts: {
      family: 'Inter, system-ui, sans-serif',
      size: 12,
    },
    style: ChordStyle.handdrawn,
  };

  /**
   * Render a chord diagram as SVG string
   * @param symbol - Chord symbol for caching key
   * @param fingering - Chord fingering data
   * @param options - Optional rendering options
   * @returns Promise resolving to diagram result
   */
  async renderChordDiagram(
    symbol: string,
    fingering: ChordFingering,
    options?: Partial<SVGuitarOptions>
  ): Promise<ChordDiagramResult> {
    const cacheKey = this.generateCacheKey(symbol, options);
    
    // Check cache first
    const cachedResult = this.getCachedDiagram(cacheKey);
    if (cachedResult) {
      return {
        svg: cachedResult,
        fromCache: true,
        chordSymbol: symbol,
      };
    }

    try {
      // Merge options with defaults
      const renderOptions = { ...this.defaultOptions, ...options };
      
      // Convert our fingering format to SVGuitar format
      const svguitarChord = this.convertToSVGuitarFormat(fingering);
      
      // Try to use SVGuitar in browser environment
      if (typeof globalThis !== 'undefined' && 
          typeof (globalThis as typeof globalThis & { window?: unknown }).window !== 'undefined' && 
          typeof (globalThis as typeof globalThis & { document?: unknown }).document !== 'undefined') {
        try {
          // Create a temporary container for SVGuitar to render into
          const doc = (globalThis as typeof globalThis & { document: unknown }).document as {
            createElement: (tag: string) => unknown;
            body: { appendChild: (element: unknown) => void };
          };
          const tempContainer = doc.createElement('div') as {
            style: { position: string; left: string; top: string; width: string; height: string };
            querySelector: (selector: string) => unknown;
            parentNode?: { removeChild: (child: unknown) => void };
          };
          tempContainer.style.position = 'absolute';
          tempContainer.style.left = '-9999px';
          tempContainer.style.top = '-9999px';
          tempContainer.style.width = `${renderOptions.width || 120}px`;
          tempContainer.style.height = `${renderOptions.height || 140}px`;
          doc.body.appendChild(tempContainer);
          
          try {
            // EMERGENCY SAFETY: Limit the number of simultaneous DOM operations
            console.log(`🎸 Creating SVGuitar instance for "${symbol}"`);
            
            // Create SVGuitar instance and render with timeout protection
            const svguitarInstance = new SVGuitarChord(tempContainer);
            
            // Configure with safety limits and minimal SVG size
            svguitarInstance.configure({
              // SVGuitar configuration options
              frets: Math.min(renderOptions.frets || 4, 6), // Reduced complexity
              strings: 6, // Standard guitar only
              color: renderOptions.colors?.stroke || '#1f2937',
              backgroundColor: renderOptions.colors?.background || '#ffffff',
              fingerColor: renderOptions.colors?.fingers || '#3b82f6',
              fretColor: renderOptions.colors?.fretboard || '#374151',
              stringColor: renderOptions.colors?.fretboard || '#374151',
              fontFamily: 'Arial, sans-serif', // Simple font only
              style: ChordStyle.normal, // Use normal style instead of handdrawn to reduce SVG size
              // Don't show title since we render it separately
              titleFontSize: 0,
              titleBottomMargin: 0,
              // Minimal sizing to reduce SVG complexity
              sidePadding: 0.05,
              fingerSize: 0.5, // Smaller for reduced SVG size
              fretSize: 1.0,   // Smaller for reduced SVG size
              nutSize: 0.5,    // Smaller nut
              strokeWidth: 1,  // Thinner strokes
            });
            
            // Add timeout protection for SVGuitar operations
            const renderPromise = new Promise<void>((resolve, reject) => {
              try {
                svguitarInstance.chord(svguitarChord).draw();
                resolve();
              } catch (error) {
                reject(error);
              }
            });
            
            const timeoutPromise = new Promise<void>((_, reject) => {
              setTimeout(() => reject(new Error('SVGuitar render timeout')), 5000);
            });
            
            await Promise.race([renderPromise, timeoutPromise]);

            // Extract the SVG from the temporary container
            const svgElement = tempContainer.querySelector('svg') as { outerHTML: string } | null;
            if (!svgElement) {
              throw new Error('SVGuitar failed to generate SVG');
            }
            
            const svg = svgElement.outerHTML;
            
            // SAFETY: Check SVG size before caching
            if (svg.length > 200000) { // 200KB limit for optimized SVGs
              console.warn(`SVG too large for "${symbol}" (${svg.length} chars), using placeholder`);
              throw new Error('SVG too large');
            }
            
            console.log(`✅ SVGuitar successfully rendered "${symbol}" (${svg.length} chars)`);
            
            // Cache the result
            this.setCachedDiagram(cacheKey, svg);
            
            return {
              svg,
              fromCache: false,
              chordSymbol: symbol,
            };
            
          } finally {
            // AGGRESSIVE CLEANUP: Clean up temporary container and any potential memory leaks
            try {
              // Clear the container content first
              if (tempContainer && typeof tempContainer === 'object' && 'innerHTML' in tempContainer) {
                (tempContainer as { innerHTML: string }).innerHTML = '';
              }
              
              // Remove from DOM
              if (tempContainer.parentNode) {
                tempContainer.parentNode.removeChild(tempContainer);
              }
              
              console.log(`🧹 Cleaned up DOM container for "${symbol}"`);
            } catch (cleanupError) {
              console.warn(`⚠️ Cleanup error for "${symbol}":`, cleanupError);
            }
          }
        } catch (svguitarError) {
          console.warn(`SVGuitar failed for "${symbol}", falling back to placeholder:`, svguitarError);
          // Fall through to placeholder generation only if SVGuitar completely fails
        }
      }
      
      // Fallback to manual placeholder SVG only when:
      // 1. Not in browser environment (e.g., SSR, Node.js testing)
      // 2. SVGuitar completely fails to render
      // This provides a basic fretboard visualization as a last resort
      const svg = this.generateChordPlaceholder(symbol, fingering, renderOptions);
      
      // Cache the result
      this.setCachedDiagram(cacheKey, svg);
      
      return {
        svg,
        fromCache: false,
        chordSymbol: symbol,
      };

    } catch (error) {
      // Merge options with defaults for error placeholder
      const errorOptions = { ...this.defaultOptions, ...options };
      
      console.warn(`Failed to render chord diagram for "${symbol}":`, error);
      
      return {
        svg: this.generateErrorPlaceholder(symbol, errorOptions),
        fromCache: false,
        chordSymbol: symbol,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get cached diagram SVG if available and not expired
   * @param cacheKey - Cache key for the diagram
   * @returns Cached SVG string or null
   */
  getCachedDiagram(cacheKey: string): string | null {
    const cached = this.cache.get(cacheKey);
    
    if (!cached) return null;
    
    // Check if expired
    if (Date.now() - cached.timestamp > this.cacheExpirationMs) {
      this.cache.delete(cacheKey);
      return null;
    }
    
    return cached.svg;
  }

  /**
   * Convert our ChordFingering format to SVGuitar format
   * @param fingering - Our chord fingering data
   * @returns SVGuitar-compatible chord object
   */
  private convertToSVGuitarFormat(fingering: ChordFingering): SVGuitarChordData {
    console.log(`🔄 Converting to SVGuitar format:`, {
      title: fingering.title,
      position: fingering.position,
      fingersCount: fingering.fingers?.length,
      barresCount: fingering.barres?.length
    });
    
    // Convert fingers to proper format, ensuring fret is number or "x"
    const convertedFingers: Array<[number, number | "x", string?]> = 
      (fingering.fingers || []).map(([string, fret, finger]) => {
        // Convert string frets to number or "x"
        let convertedFret: number | "x";
        if (typeof fret === 'string') {
          if (fret === 'x' || fret === 'X' || fret === 'mute') {
            convertedFret = "x";
          } else {
            const parsed = parseInt(fret, 10);
            convertedFret = isNaN(parsed) ? "x" : parsed;
          }
        } else {
          convertedFret = fret;
        }
        
        return [string, convertedFret, finger];
      });

    const svguitarChord: SVGuitarChordData = {
      fingers: convertedFingers,
      barres: fingering.barres || [],
      title: fingering.title || '',
    };

    // Add barres if present
    if (fingering.barres && fingering.barres.length > 0) {
      svguitarChord.barres = fingering.barres;
    }

    // Set position if specified (changed condition to always set position if present)
    if (fingering.position && typeof fingering.position === 'number') {
      svguitarChord.position = fingering.position;
      console.log(`🎯 Setting SVGuitar position to: ${fingering.position} for chord: ${fingering.title}`);
    } else {
      console.log(`⚠️ No position set for chord: ${fingering.title}, defaulting to position 1`);
    }

    console.log(`🎸 Final SVGuitar chord data:`, svguitarChord);
    return svguitarChord;
  }

  /**
   * Generate a cache key for the diagram
   * @param symbol - Chord symbol
   * @param options - Rendering options
   * @returns Cache key string
   */
  private generateCacheKey(symbol: string, options?: Partial<SVGuitarOptions>): string {
    const optionsKey = options ? JSON.stringify(options) : '';
    return `${symbol}:${optionsKey}`;
  }

  /**
   * Cache a rendered diagram with timestamp
   * @param cacheKey - Cache key
   * @param svg - SVG string to cache
   */
  private setCachedDiagram(cacheKey: string, svg: string): void {
    // Implement LRU eviction
    if (this.cache.size >= this.maxCacheSize) {
      // Remove oldest entry
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(cacheKey, {
      svg,
      timestamp: Date.now(),
    });
  }

  /**
   * Generate a basic chord diagram placeholder SVG with fingering information.
   * 
   * This manual SVG generation is used as a fallback when:
   * 1. Running in non-browser environments (SSR, Node.js testing)
   * 2. SVGuitar library completely fails to render
   * 
   * In a React browser app, SVGuitar should handle 99% of cases.
   * This provides a simple fretboard representation with finger dots as a last resort.
   * 
   * @param symbol - Chord symbol
   * @param fingering - Chord fingering data
   * @param options - Rendering options for sizing
   * @returns Placeholder SVG string with chord information
   */
  private generateChordPlaceholder(symbol: string, fingering: ChordFingering, options: SVGuitarOptions): string {
    const width = options.width || 120;
    const height = options.height || 140;
    
    // Generate a simple representation of the chord
    const fingers = fingering.fingers || [];
    
    // Debug logging
    console.log(`🎸 Generating chord diagram for "${symbol}":`, {
      fingersCount: fingers.length,
      fingers: fingers,
      fingering: fingering
    });
    
    // Generate finger dots for the fretboard
    const fingerDots = fingers.map(([stringNum, fret]) => {
      if (typeof fret !== 'number' || fret <= 0) return '';
      
      // Calculate position on fretboard
      // Standard guitar layout: String 6 (Low E) on left, String 1 (High E) on right
      // Our chord data uses 1-6 numbering, so we need to reverse for visual layout
      // String 1 (High E) → rightmost position, String 6 (Low E) → leftmost position
      const stringIndex = 6 - stringNum; // Reverse string numbering for correct visual layout
      const x = stringIndex * 16; // 16px spacing between strings
      const y = (fret - 0.5) * 15; // 15px spacing between frets, center on fret
      
      console.log(`   🔵 Finger dot: string ${stringNum} → x=${x}, fret ${fret} → y=${y}`);
      
      return `<circle cx="${x}" cy="${y}" r="6" fill="${options.colors?.fingers || '#FFD700'}" stroke="#1f2937" stroke-width="1"/>`;
    }).join('');
    
    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${width}" height="${height}" fill="#ffffff" stroke="#e5e7eb" stroke-width="1" rx="8"/>
        <!-- Simple fretboard representation -->
        <g transform="translate(${width/2 - 40}, 15)">
          <!-- Strings (vertical lines) -->
          <line x1="0" y1="0" x2="0" y2="60" stroke="#374151" stroke-width="1"/>
          <line x1="16" y1="0" x2="16" y2="60" stroke="#374151" stroke-width="1"/>
          <line x1="32" y1="0" x2="32" y2="60" stroke="#374151" stroke-width="1"/>
          <line x1="48" y1="0" x2="48" y2="60" stroke="#374151" stroke-width="1"/>
          <line x1="64" y1="0" x2="64" y2="60" stroke="#374151" stroke-width="1"/>
          <line x1="80" y1="0" x2="80" y2="60" stroke="#374151" stroke-width="1"/>
          <!-- Frets (horizontal lines) -->
          <line x1="0" y1="0" x2="80" y2="0" stroke="#1f2937" stroke-width="3"/>
          <line x1="0" y1="15" x2="80" y2="15" stroke="#374151" stroke-width="1"/>
          <line x1="0" y1="30" x2="80" y2="30" stroke="#374151" stroke-width="1"/>
          <line x1="0" y1="45" x2="80" y2="45" stroke="#374151" stroke-width="1"/>
          <line x1="0" y1="60" x2="80" y2="60" stroke="#374151" stroke-width="1"/>
          <!-- Finger positions -->
          ${fingerDots}
        </g>
      </svg>
    `;
  }

  /**
   * Generate an error placeholder SVG
   * @param symbol - Chord symbol that failed
   * @param options - Rendering options for sizing
   * @returns Error placeholder SVG string
   */
  private generateErrorPlaceholder(symbol: string, options: SVGuitarOptions): string {
    const width = options.width || 120;
    const height = options.height || 140;
    
    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${width}" height="${height}" fill="#f3f4f6" stroke="#d1d5db" stroke-width="1" rx="4"/>
        <text x="${width / 2}" y="${height / 2 - 10}" text-anchor="middle" fill="#6b7280" font-family="Inter, sans-serif" font-size="12">
          ${symbol}
        </text>
        <text x="${width / 2}" y="${height / 2 + 10}" text-anchor="middle" fill="#9ca3af" font-family="Inter, sans-serif" font-size="10">
          No diagram
        </text>
      </svg>
    `;
  }

  /**
   * Clear all cached diagrams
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

  /**
   * Update default rendering options
   * @param options - New default options to merge
   */
  updateDefaultOptions(options: Partial<SVGuitarOptions>): void {
    this.defaultOptions = { ...this.defaultOptions, ...options };
    // Clear cache since default options changed
    this.clearCache();
  }

  /**
   * Update theme colors for chord diagrams
   * @param themeColors - Object containing theme color overrides
   */
  updateThemeColors(themeColors: { primary?: string; background?: string; text?: string }): void {
    const colorUpdates: Partial<SVGuitarOptions> = {
      colors: {
        ...this.defaultOptions.colors,
      }
    };

    if (themeColors.primary && colorUpdates.colors) {
      colorUpdates.colors.fingers = themeColors.primary;
    }
    
    if (themeColors.background && colorUpdates.colors) {
      colorUpdates.colors.background = themeColors.background;
    }
    
    if (themeColors.text && colorUpdates.colors) {
      colorUpdates.colors.text = themeColors.text;
      colorUpdates.colors.stroke = themeColors.text;
    }

    this.updateDefaultOptions(colorUpdates);
  }

  /**
   * Get responsive size options based on container or screen size
   * @param containerWidth - Available container width
   * @returns Optimized size options
   */
  getResponsiveOptions(containerWidth?: number): Partial<SVGuitarOptions> {
    // Default responsive breakpoints
    const width = containerWidth || 1024; // Default to desktop size if no container width

    if (width < 640) {
      // Mobile: smaller diagrams
      return { width: 80, height: 100, fonts: { size: 10 } };
    } else if (width < 1024) {
      // Tablet: medium diagrams
      return { width: 100, height: 120, fonts: { size: 11 } };
    } else {
      // Desktop: full size diagrams
      return { width: 120, height: 140, fonts: { size: 12 } };
    }
  }
}
