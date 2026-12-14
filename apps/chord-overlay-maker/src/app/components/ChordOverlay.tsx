import { FC, useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { placeChordLabels } from '../utils/chordLabelLayout';
import { createTimelineConfig, type TimelineConfig } from '../utils/timeline';
import { ChordMappingService, ChordDiagramRenderer } from '@chord-overlay-maker/utils';

const debugOverlay = import.meta.env.DEV && import.meta.env.VITE_DEBUG_OVERLAY === '1';

export type ChordOverlayProps = {
  className?: string;
};

type TimelineChord = {
  name: string;
  time: number;
  x: number;
  state: 'past' | 'current' | 'upcoming';
  timeUntil: number;
  visible: boolean;
};

/**
 * ChordOverlay component renders dynamic chord information over the video using HTML5 Canvas.
 * It synchronizes with the video playback to display the current chord prominently and upcoming chords as preview.
 */
export const ChordOverlay: FC<ChordOverlayProps> = ({ className = '' }) => {
  if (debugOverlay) console.debug('🚀 ChordOverlay component mounting/rendering');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const { state } = useChordMaker();
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  
  // Cache for chord diagram images to avoid reloading during playback
  const diagramCache = useRef<Map<string, HTMLImageElement>>(new Map());

  if (debugOverlay) console.debug('🚀 ChordOverlay state on render:', {
    hasChords: state.chords.length > 0,
    chordsCount: state.chords.length,
    canvasDimensions
  });

  // Initialize chord diagram services (memoized to avoid recreation on each render)
  const chordMappingService = useMemo(() => {
    try {
      if (debugOverlay) console.debug('🔧 Creating ChordMappingService');
      const service = new ChordMappingService();
      if (debugOverlay) console.debug('✅ ChordMappingService created successfully');
      return service;
    } catch (error) {
      console.error('💥 Error creating ChordMappingService:', error);
      throw error;
    }
  }, []);
  
  const chordDiagramRenderer = useMemo(() => {
    try {
      if (debugOverlay) console.debug('🔧 Creating ChordDiagramRenderer');
      const renderer = new ChordDiagramRenderer();
      if (debugOverlay) console.debug('✅ ChordDiagramRenderer created successfully');
      return renderer;
    } catch (error) {
      console.error('💥 Error creating ChordDiagramRenderer:', error);
      throw error;
    }
  }, []);

  // Debug logging to see what's happening with the chord data
  useEffect(() => {
    try {
      if (debugOverlay) console.debug('🎵 ChordOverlay state debug START');
      if (debugOverlay) console.debug('🎵 ChordOverlay state debug:', {
        hasChords: state.chords.length > 0,
        chordsCount: state.chords.length,
        firstFewChords: state.chords.slice(0, 3),
        hasVideoDimensions: !!state.videoDimensions,
        videoDimensions: state.videoDimensions,
        currentTime: state.currentTime,
        isPlaying: state.isPlaying
      });
      if (debugOverlay) console.debug('🎵 ChordOverlay state debug END');
    } catch (error) {
      console.error('💥 Error in ChordOverlay state debug:', error);
    }
  }, [state.chords, state.videoDimensions, state.currentTime, state.isPlaying]);

  // Calculate adaptive timeline configuration
  const timelineConfig = useMemo((): TimelineConfig | null => {
    try {
      if (debugOverlay) console.debug('📐 Timeline config calculation START');
      
      if (state.chords.length === 0) {
        if (debugOverlay) console.debug('🚫 Timeline config null because no chords available');
        return null;
      }

      // Don't create config if canvas has no dimensions yet
      if (canvasDimensions.width === 0 || canvasDimensions.height === 0) {
        if (debugOverlay) console.debug('🚫 Timeline config null because canvas has no dimensions:', {
          width: canvasDimensions.width,
          height: canvasDimensions.height
        });
        return null;
      }

      if (debugOverlay) console.debug('✅ Creating timeline config with canvas dimensions:', {
        width: canvasDimensions.width,
        height: canvasDimensions.height,
        chordsLength: state.chords.length
      });

      const config = createTimelineConfig(canvasDimensions.width, state.chords, state.metadata || undefined);
      if (debugOverlay) console.debug('📐 Timeline config calculation END - SUCCESS');
      return config;
    } catch (error) {
      console.error('💥 Error in timelineConfig calculation:', error);
      return null;
    }
  }, [state.chords, state.metadata, canvasDimensions]);

  // Debug the timeline configuration
  useEffect(() => {
    if (timelineConfig) {
      if (debugOverlay) console.debug('📐 Timeline config:', timelineConfig);
    } else {
      if (debugOverlay) console.debug('❌ Timeline config is null', {
        hasCanvas: !!canvasRef.current,
        canvasWidth: canvasRef.current?.width,
        hasChords: state.chords.length > 0,
        chordsLength: state.chords.length
      });
    }
  }, [timelineConfig, state.chords]);


  /**
   * Gets all chords with their positions using adaptive timeline scaling.
   * Returns chords with calculated screen positions based on time.
   */
  const getTimelineChords = useCallback((): TimelineChord[] => {
    try {
      if (debugOverlay) console.debug('🎼 getTimelineChords START');
      
      if (state.chords.length === 0 || !timelineConfig) {
        if (debugOverlay) console.debug('🚫 getTimelineChords early return:', {
          hasChords: state.chords.length > 0,
          hasTimelineConfig: !!timelineConfig
        });
        return [];
      }

      const canvas = canvasRef.current;
      if (!canvas) {
        if (debugOverlay) console.debug('🚫 getTimelineChords no canvas');
        return [];
      }

      if (debugOverlay) console.debug('🎼 Processing chords, canvas size:', {
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        chordsCount: state.chords.length
      });

      const playheadX = canvas.width / 2; // Fixed playhead position at center

      let current = state.chords.find(chord => chord.name && chord.time <= state.currentTime);
      let next = state.chords.find(chord => chord.name && chord.time > state.currentTime);
      for (const chord of state.chords) {
        if (!chord.name) continue;
        if (current && chord.time > current.time && chord.time <= state.currentTime) current = chord;
        if (next && chord.time < next.time && chord.time > state.currentTime) next = chord;
      }

      // Calculate positions for all chords relative to current time
      const timelineChords = state.chords.map((chord, index) => {
        try {
          if (debugOverlay) console.debug(`🎵 Processing chord ${index}:`, chord);
          
          // Skip chords without names
          if (!chord.name) {
            if (debugOverlay) console.debug(`⚠️ Skipping chord ${index} - no name`);
            return null;
          }
          
          const timeDiff = chord.time - state.currentTime;
          const x = playheadX + (timeDiff * timelineConfig.pixelsPerSecond);

          // Determine chord state
          let chordState: 'past' | 'current' | 'upcoming';
          if (chord.time <= state.currentTime) {
            chordState = current === chord ? 'current' : 'past';
          } else {
            chordState = 'upcoming';
          }

          const result = {
            name: chord.name,
            time: chord.time,
            x,
            state: chordState,
            timeUntil: chord.time - state.currentTime,
            visible: chordState === 'current' || chord === next || (x >= 0 && x <= canvas.width)
          };
          
          if (debugOverlay) console.debug(`✅ Processed chord ${index}:`, result);
          return result;
        } catch (error) {
          console.error(`💥 Error processing chord ${index}:`, error);
          return null;
        }
      }).filter((chord): chord is TimelineChord => chord !== null && chord.visible);
      
      if (debugOverlay) console.debug('🎼 getTimelineChords result:', {
        totalChords: state.chords.length,
        visibleChords: timelineChords.length,
        currentTime: state.currentTime,
        playheadX,
        pixelsPerSecond: timelineConfig.pixelsPerSecond,
        canvasWidth: canvas.width,
        firstFewVisible: timelineChords.slice(0, 3)
      });
      
      if (debugOverlay) console.debug('🎼 getTimelineChords END - SUCCESS');
      return timelineChords;
    } catch (error) {
      console.error('💥 Error in getTimelineChords:', error);
      return [];
    }
  }, [state.chords, state.currentTime, timelineConfig]);

  /**
   * Helper function to draw rounded rectangles (for browser compatibility)
   */
  const drawRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  };

  /**
   * Renders the timeline bar background and structure.
   */
  const renderTimelineBar = useCallback((ctx: CanvasRenderingContext2D) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    // Timeline bar dimensions (full width, semi-transparent)
    const barHeight = 80;
    const barY = canvas.height - barHeight; // Align to bottom of canvas
    const barX = 0;
    const barWidth = canvas.width;

    // Draw timeline background (semi-transparent black)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    drawRoundedRect(ctx, barX, barY, barWidth, barHeight, 12);
    ctx.fill();

    // Draw timeline border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, barX, barY, barWidth, barHeight, 12);
    ctx.stroke();

    return { barX, barY, barWidth, barHeight };
  }, []);

  /**
   * Renders the fixed playhead indicator.
   */
  const renderPlayhead = useCallback((ctx: CanvasRenderingContext2D, timelineBar: { barY: number; barHeight: number }, activeLabelAtPlayhead: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const playheadX = canvas.width / 2;

    // Draw playhead line
    ctx.strokeStyle = '#FFD700'; // Gold color
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, timelineBar.barY);
    if (activeLabelAtPlayhead) {
      // Keep the playhead visible above and below the active label.
      ctx.lineTo(playheadX, timelineBar.barY + 10);
      ctx.moveTo(playheadX, timelineBar.barY + timelineBar.barHeight - 10);
    }
    ctx.lineTo(playheadX, timelineBar.barY + timelineBar.barHeight);
    ctx.stroke();

    // Draw playhead indicator triangle at top
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(playheadX, timelineBar.barY - 5);
    ctx.lineTo(playheadX - 8, timelineBar.barY - 20);
    ctx.lineTo(playheadX + 8, timelineBar.barY - 20);
    ctx.closePath();
    ctx.fill();
  }, []);

  /**
   * Render a chord diagram above a chord block using cached images for smooth playback
   * ULTRA MEMORY OPTIMIZATION: Aggressive limits for complex songs with many unique chords
   * @param ctx - Canvas rendering context
   * @param chord - Timeline chord information
   * @param blockX - X position of the chord block
   * @param blockY - Y position of the chord block
   * @param blockWidth - Width of the chord block
   */
  const renderChordDiagram = useCallback((
    ctx: CanvasRenderingContext2D,
    chord: TimelineChord,
    blockX: number,
    blockY: number,
    blockWidth: number
  ) => {
    try {
      // Check if diagrams are enabled
      if (!state.diagramSettings.showDiagrams) {
        if (debugOverlay) console.debug(`� Diagrams disabled - skipping chord diagram for ${chord.name}`);
        return;
      }
      
      // ULTRA AGGRESSIVE: Emergency memory protection for complex songs
      if (diagramCache.current.size > 15) {
        if (debugOverlay) console.debug(`🚨 EMERGENCY: Cache size (${diagramCache.current.size}) exceeded hard limit (15), clearing ALL cache`);
        diagramCache.current.clear();
      }
      
      // MUSICAL OPTIMIZATION: Get unique chords in the song for smarter cache management
      const uniqueChords = Array.from(new Set(
        state.chords
          .map(c => c.name)
          .filter(name => name && name.trim() !== '')
      ));
      
      // ULTRA AGGRESSIVE SIZING: Much smaller cache for complex songs
      const ULTRA_SMART_CACHE_SIZE = uniqueChords.length > 15 ? 8 : Math.min(uniqueChords.length + 3, 12);
      
      if (diagramCache.current.size > ULTRA_SMART_CACHE_SIZE) {
        if (debugOverlay) console.debug(`🧹 Cache size (${diagramCache.current.size}) exceeded ultra limit (${ULTRA_SMART_CACHE_SIZE}), aggressive cleanup`);
        // For complex songs, keep only the most recent 50% of cache entries
        const entries = Array.from(diagramCache.current.entries());
        const toKeep = Math.floor(ULTRA_SMART_CACHE_SIZE / 2);
        const toRemove = entries.slice(0, entries.length - toKeep);
        toRemove.forEach(([key]) => {
          diagramCache.current.delete(key);
        });
        if (debugOverlay) console.debug(`🧹 Ultra cleanup: removed ${toRemove.length}, keeping ${diagramCache.current.size}`);
      }
      
      // ULTRA AGGRESSIVE VISIBILITY: Only render current chord and very close upcoming chords
      if (chord.state === 'past' || chord.timeUntil > 10) {
        if (debugOverlay) console.debug(`⏭️ Ultra filter: Skipping diagram for ${chord.name} (state: ${chord.state}, timeUntil: ${chord.timeUntil})`);
        return;
      }
      
      // Skip diagrams entirely for very complex songs during active playback
      if (uniqueChords.length > 20 && state.isPlaying && chord.state !== 'current') {
        if (debugOverlay) console.debug(`⚠️ Complex song mode: Only showing current chord diagram during playback (${chord.name} skipped)`);
        return;
      }
      
      // Get chord fingering data
      const fingering = chordMappingService.getChordFingering(chord.name);
      
      if (!fingering) {
        if (debugOverlay) console.debug(`⚠️ No fingering available for: ${chord.name}, skipping diagram`);
        return;
      }
      
      if (debugOverlay) console.debug(`✅ Got fingering for: ${chord.name}`, fingering);

      // Calculate diagram size based on user preference
      const sizeMultiplier = state.diagramSettings.diagramSize === 'small' ? 0.7 
        : state.diagramSettings.diagramSize === 'large' ? 1.3 : 1.0;
      
      if (debugOverlay) console.debug(`📏 Size calculation for ${chord.name}:`, {
        diagramSize: state.diagramSettings.diagramSize,
        sizeMultiplier,
        blockWidth
      });
      
      // Calculate diagram position (above the chord block)
      const baseDiagramWidth = Math.min(blockWidth * 0.8, 55); // Slightly smaller for better performance
      const diagramWidth = baseDiagramWidth * sizeMultiplier;
      const diagramHeight = diagramWidth * 1.15; // Slightly more compact aspect ratio
      const diagramX = chord.x - diagramWidth / 2;
      const diagramY = blockY - diagramHeight - 12; // Reduced gap for compactness

      if (debugOverlay) console.debug(`📐 Diagram dimensions for ${chord.name}:`, {
        diagramWidth,
        diagramHeight,
        diagramX,
        diagramY
      });

      // Create cache key that includes size for proper caching
      const cacheKey = `${chord.name}-${diagramWidth.toFixed(0)}`;
      if (debugOverlay) console.debug(`🔑 Cache key for ${chord.name}: ${cacheKey}`);
      
      // Check if we have a cached image for this chord diagram
      const cachedImage = diagramCache.current.get(cacheKey);
      if (cachedImage && cachedImage.complete && cachedImage.naturalWidth > 0) {
        if (debugOverlay) console.debug(`💨 Using cached image for ${chord.name}`);
        // Use cached image - draw immediately for smooth playback
        ctx.drawImage(cachedImage, diagramX, diagramY, diagramWidth, diagramHeight);
        if (debugOverlay) console.debug(`✅ Drew cached image for ${chord.name}`);
        return;
      }

      if (debugOverlay) console.debug(`🔄 No cached image for ${chord.name}, creating new one`);

      // ULTRA MEMORY OPTIMIZATION: Even smaller, more compact diagram options for complex songs
      const diagramOptions = {
        width: Math.min(diagramWidth, uniqueChords.length > 15 ? 40 : 50), // Much smaller for complex songs
        height: Math.min(diagramHeight, uniqueChords.length > 15 ? 50 : 60), // Much smaller for complex songs
        style: {
          strokeWidth: 1,
          stringSpacing: uniqueChords.length > 15 ? 4 : 5, // Tighter spacing for complex songs
          fretSpacing: uniqueChords.length > 15 ? 5 : 6, // Tighter spacing for complex songs
          backgroundColor: 'transparent',
          fontFamily: 'Arial, sans-serif',
          fontSize: uniqueChords.length > 15 ? 6 : 8, // Smaller font for complex songs
          color: '#000000',
          titleFontSize: uniqueChords.length > 15 ? 8 : 10, // Smaller title for complex songs
          nutSize: 2, // Smaller nut
          barreStrokeWidth: 1.5,
          fretLabelSize: uniqueChords.length > 15 ? 5 : 6,
          stringLabelSize: uniqueChords.length > 15 ? 4 : 5,
          tuningLabelSize: uniqueChords.length > 15 ? 4 : 5,
        }
      };

      if (debugOverlay) console.debug(`⚙️ Optimized diagram options for ${chord.name}:`, diagramOptions);

      // PRIORITIZATION: Check if this chord is commonly used in the song
      const chordFrequency = state.chords.filter(c => c.name === chord.name).length;
      const isCommonChord = chordFrequency >= 3; // Appears 3+ times
      if (debugOverlay) console.debug(`📊 Chord ${chord.name} frequency: ${chordFrequency}, common: ${isCommonChord}`);

      // Render the chord diagram to SVG (async - will populate cache for next frame)
      if (debugOverlay) console.debug(`🎨 Starting async diagram rendering for ${chord.name}`);
      chordDiagramRenderer.renderChordDiagram(
        chord.name,
        fingering,
        diagramOptions
      ).then(result => {
        try {
          if (debugOverlay) console.debug(`🎨 Async diagram rendering completed for ${chord.name}`);
          
          // ULTRA STRICT MEMORY LIMITS: Much stricter SVG size limits for complex songs
          const sizeLimit = uniqueChords.length > 15 ? 10000 : uniqueChords.length > 10 ? 15000 : 20000;
          if (result.svg.length > sizeLimit) {
            console.warn(`⚠️ SVG too large for ${chord.name} (${result.svg.length} chars > ${sizeLimit}), skipping`);
            return;
          }
          
          // EMERGENCY MEMORY CHECK: Don't cache if we're already at emergency level
          if (diagramCache.current.size >= 12) {
            console.warn(`🚨 Cache at emergency size (${diagramCache.current.size}), skipping ${chord.name} cache`);
            return;
          }
          
          // SMART CACHING: Prioritize common chords for caching
          if (diagramCache.current.size >= ULTRA_SMART_CACHE_SIZE && !isCommonChord) {
            if (debugOverlay) console.debug(`⚠️ Cache full and ${chord.name} is not common, skipping cache`);
            return;
          }
          
          // Create a new image element for the cache
          const img = new Image();
          
          img.onload = () => {
            try {
              if (debugOverlay) console.debug(`✅ Image loaded for ${chord.name}, adding to cache (common: ${isCommonChord})`);
              // Double-check cache size before adding (race condition protection)
              if (diagramCache.current.size < ULTRA_SMART_CACHE_SIZE) {
                diagramCache.current.set(cacheKey, img);
              } else {
                console.warn(`⚠️ Cache full during load of ${chord.name}, not adding`);
              }
            } catch (error) {
              console.error(`💥 Error during image onload for ${chord.name}:`, error);
            }
          };

          img.onerror = (error) => {
            console.warn(`❌ Failed to load chord diagram SVG for "${chord.name}":`, error);
          };

          // Use data URL with better error handling
          try {
            const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`;
            if (debugOverlay) console.debug(`🔗 Setting image src for ${chord.name}, SVG length: ${result.svg.length}`);
            img.src = svgDataUrl;
          } catch (error) {
            console.error(`💥 Error creating data URL for ${chord.name}:`, error);
          }
        } catch (error) {
          console.error(`💥 Error in async diagram loading for ${chord.name}:`, error);
        }
      }).catch(error => {
        console.warn(`💥 Failed to render chord diagram for "${chord.name}":`, error);
      });
      
      if (debugOverlay) console.debug(`🎨 renderChordDiagram END for chord: ${chord.name}`);

    } catch (error) {
      console.error(`💥 Error in renderChordDiagram for "${chord.name}":`, error);
    }
  }, [chordMappingService, chordDiagramRenderer, state.diagramSettings.diagramSize, state.diagramSettings.showDiagrams, state.chords, state.isPlaying]);

  /**
   * Renders individual chord blocks on the timeline with adaptive sizing.
   */
  const renderTimelineChords = useCallback((ctx: CanvasRenderingContext2D, timelineChords: TimelineChord[], timelineBar: { barX: number; barY: number; barWidth: number; barHeight: number }) => {
    try {
      if (debugOverlay) console.debug('🎨 renderTimelineChords START', {
        chordsCount: timelineChords.length,
        timelineBar
      });
      
      const canvas = canvasRef.current;
      if (!canvas || !timelineConfig) {
        if (debugOverlay) console.debug('🚫 renderTimelineChords early return - no canvas or config');
        return;
      }

      const labels = timelineChords.map(chord => {
        const font = chord.state === 'current' ? 'bold 20px'
          : chord.state === 'past' ? 'normal 14px' : '600 16px';
        ctx.font = `${font} Inter, Roboto, Helvetica, Arial, sans-serif`;
        const diagramWidth = state.diagramSettings.showDiagrams && chord.state !== 'past'
          && state.diagramSettings.diagramSize === 'large' ? 72 : 0;
        return {
          ...chord,
          font: ctx.font,
          width: Math.max(timelineConfig.blockWidth, Math.ceil(ctx.measureText(chord.name).width) + 16, diagramWidth),
        };
      });

      const placedLabels = placeChordLabels(labels, canvas.width);
      placedLabels.forEach((chord, i) => {
        try {
          const blockWidth = chord.width;
          const blockHeight = timelineBar.barHeight - 20;
          const blockX = chord.x - blockWidth / 2;
          const blockY = timelineBar.barY + 10;

          if (debugOverlay) console.debug(`📐 Block dimensions for ${chord.name}:`, {
            blockWidth,
            blockHeight,
            blockX,
            blockY
          });

          // Default styling for upcoming chords
          let backgroundColor: string | CanvasGradient | CanvasPattern = 'rgba(0, 0, 0, 0.5)';
          let textColor = '#FFFFFF';
          let borderColor: string | null = 'rgba(255, 255, 255, 0.5)';
          let borderWidth = 1;

          // State-based styling overrides
          if (chord.state === 'current') {
            backgroundColor = '#FFD700'; // Gold for current
            textColor = '#222222';
            borderColor = '#FFD700';
            borderWidth = 2;
          } else if (chord.state === 'past') {
            backgroundColor = '#E0E0E0';
            textColor = '#B0B0B0';
            borderColor = null; // No border for past chords
          }

          if (debugOverlay) console.debug(`🎨 Drawing background for ${chord.name}`);
          // Draw chord block background with 4px border radius
          ctx.fillStyle = backgroundColor;
          drawRoundedRect(ctx, blockX, blockY, blockWidth, blockHeight, 4);
          ctx.fill();

          // Draw chord block border
          if (borderColor) {
            if (debugOverlay) console.debug(`🎨 Drawing border for ${chord.name}`);
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = borderWidth;
            drawRoundedRect(ctx, blockX, blockY, blockWidth, blockHeight, 4);
            ctx.stroke();
          }

          if (debugOverlay) console.debug(`🎨 Drawing text for ${chord.name}`);
          // Add 2–3px padding inside block for text
          const textPadding = 3;
          ctx.fillStyle = textColor;
          ctx.font = chord.font;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Add text shadow for better readability
          ctx.shadowColor = 'rgba(0, 0, 0, 0.08)';
          ctx.shadowBlur = 1;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 1;

          const textY = blockY + blockHeight / 2;
          ctx.fillText(chord.name, chord.x, textY + (chord.isCue ? 9 : textPadding), blockWidth - 16);
          if (chord.isCue) {
            ctx.font = '600 10px Inter, Roboto, Helvetica, Arial, sans-serif';
            ctx.fillText('Next', chord.x, textY - 10, blockWidth - 12);
          }

          // Draw chord diagram above the chord block if enabled
          if (state.diagramSettings.showDiagrams) {
            if (debugOverlay) console.debug(`🎨 Drawing diagram for ${chord.name}`);
            // Render chord diagram synchronously using cache when possible
            renderChordDiagram(ctx, chord, blockX, blockY, blockWidth);
          } else {
            if (debugOverlay) console.debug(`⏭️ Skipping diagram for ${chord.name} - diagrams disabled`);
          }

          // Draw time indicator for upcoming chords
          if (chord.state === 'upcoming' && !chord.isCue && chord.timeUntil <= 10) {
            if (debugOverlay) console.debug(`⏰ Drawing time indicator for ${chord.name}`);
            ctx.font = '400 10px Inter, Roboto, Helvetica, Arial, sans-serif';
            ctx.fillStyle = 'rgba(60, 60, 60, 0.8)';
            const timeText = `${Math.max(0, Math.round(chord.timeUntil))}s`;
            ctx.fillText(timeText, chord.x, blockY - 8);
          }

          // Reset shadow
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
          
          if (debugOverlay) console.debug(`✅ Finished rendering chord ${i}: ${chord.name}`);
        } catch (error) {
          console.error(`💥 Error rendering chord ${i} (${chord.name}):`, error);
        }
      });
      
      return placedLabels.some(chord =>
        chord.state === 'current' && Math.abs(chord.x - canvas.width / 2) <= chord.width / 2 + 2
      );
    } catch (error) {
      console.error('💥 Error in renderTimelineChords:', error);
    }
  }, [timelineConfig, state.diagramSettings.showDiagrams, state.diagramSettings.diagramSize, renderChordDiagram]);

  /**
   * Main timeline rendering function that combines all timeline elements.
   */
  const renderTimeline = useCallback((ctx: CanvasRenderingContext2D) => {
    try {
      if (debugOverlay) console.debug('🎨 renderTimeline START');
      
      const canvas = canvasRef.current;
      if (!canvas) {
        if (debugOverlay) console.debug('🚫 renderTimeline: no canvas');
        return;
      }

      if (debugOverlay) console.debug('🎨 renderTimeline called:', {
        canvasWidth: canvas.width,
        canvasHeight: canvas.height
      });

      // Clear the canvas
      if (debugOverlay) console.debug('🧹 Clearing canvas');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Get timeline data
      if (debugOverlay) console.debug('📊 Getting timeline chords');
      const timelineChords = getTimelineChords();

      // Render timeline components
      if (debugOverlay) console.debug('🎨 Rendering timeline bar');
      const timelineBar = renderTimelineBar(ctx);
      if (timelineBar) {
        if (debugOverlay) console.debug('📊 Rendering timeline bar and chords:', {
          timelineBar,
          chordsToRender: timelineChords.length
        });
        const activeLabelAtPlayhead = renderTimelineChords(ctx, timelineChords, timelineBar);
        if (debugOverlay) console.debug('🎯 Rendering playhead');
        renderPlayhead(ctx, timelineBar, Boolean(activeLabelAtPlayhead));
      } else {
        if (debugOverlay) console.debug('🚫 No timeline bar rendered');
      }
      
      if (debugOverlay) console.debug('🎨 renderTimeline END - SUCCESS');
    } catch (error) {
      console.error('💥 Error in renderTimeline:', error);
    }
  }, [getTimelineChords, renderTimelineBar, renderTimelineChords, renderPlayhead]);

  /**
   * Main rendering loop that runs on each animation frame.
   */
  const renderLoop = useCallback(() => {
    try {
      if (debugOverlay) console.debug('🔄 renderLoop START');
      
      const canvas = canvasRef.current;
      if (!canvas) {
        if (debugOverlay) console.debug('🚫 renderLoop: no canvas');
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (debugOverlay) console.debug('🚫 renderLoop: no context');
        return;
      }

      if (debugOverlay) console.debug('🎨 Calling renderTimeline from renderLoop');
      renderTimeline(ctx);

      // Continue the animation loop
      if (debugOverlay) console.debug('🔄 Scheduling next animation frame');
      animationFrameRef.current = requestAnimationFrame(renderLoop);
      if (debugOverlay) console.debug('🔄 renderLoop END');
    } catch (error) {
      console.error('💥 Error in renderLoop:', error);
    }
  }, [renderTimeline]);

  // Effect to handle canvas sizing based on video element's actual display size or container
  useEffect(() => {
    try {
      if (debugOverlay) console.debug('📐 Canvas sizing effect START');
      
      const canvas = canvasRef.current;
      if (!canvas) {
        if (debugOverlay) console.debug('🚫 Canvas sizing effect: no canvas ref');
        return;
      }

      // Function to update canvas size to match the video's displayed size or container
      const updateCanvasSize = () => {
        try {
          if (debugOverlay) console.debug('📐 updateCanvasSize START');
          
          // First try to get the video element to match its display size
          const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
          let displayWidth: number;
          let displayHeight: number;

          if (videoElement) {
            if (debugOverlay) console.debug('📺 Found video element, using its dimensions');
            // Use video element dimensions if available
            const rect = videoElement.getBoundingClientRect();
            displayWidth = Math.floor(rect.width);
            displayHeight = Math.floor(rect.height);
            if (debugOverlay) console.debug('📺 Video element dimensions:', { displayWidth, displayHeight });
          } else {
            if (debugOverlay) console.debug('📦 No video element, trying container');
            // Fallback to video container dimensions if no video element (e.g., no video loaded)
            const containerElement = document.querySelector('[data-testid="video-container"]') as HTMLElement;
            if (containerElement) {
              if (debugOverlay) console.debug('📦 Found container element');
              const rect = containerElement.getBoundingClientRect();
              displayWidth = Math.floor(rect.width);
              displayHeight = Math.floor(rect.height);
              if (debugOverlay) console.debug('📦 Container dimensions:', { displayWidth, displayHeight });
            } else {
              if (debugOverlay) console.debug('🏗️ No container, trying canvas parent');
              // Final fallback to canvas parent dimensions
              const parent = canvas.parentElement;
              if (parent) {
                const rect = parent.getBoundingClientRect();
                displayWidth = Math.floor(rect.width);
                displayHeight = Math.floor(rect.height);
                if (debugOverlay) console.debug('🏗️ Parent dimensions:', { displayWidth, displayHeight });
              } else {
                if (debugOverlay) console.debug('🎯 Using default dimensions');
                // If all else fails, use a reasonable default
                displayWidth = 800;
                displayHeight = 450; // 16:9 aspect ratio
              }
            }
          }

          // Only update if dimensions are reasonable
          if (displayWidth > 0 && displayHeight > 0) {
            if (debugOverlay) console.debug('✅ Setting canvas dimensions:', { displayWidth, displayHeight });
            canvas.width = displayWidth;
            canvas.height = displayHeight;

            // Update canvas dimensions state immediately after setting canvas size
            setCanvasDimensions({ width: displayWidth, height: displayHeight });

            if (debugOverlay) console.debug('📐 Canvas size updated:', {
              width: displayWidth,
              height: displayHeight,
              source: videoElement ? 'video-element' : 'container-fallback'
            });
          } else {
            console.warn('⚠️ Invalid canvas dimensions:', { displayWidth, displayHeight });
          }
          
          if (debugOverlay) console.debug('📐 updateCanvasSize END');
        } catch (error) {
          console.error('💥 Error in updateCanvasSize:', error);
        }
      };

      // Initial size update
      if (debugOverlay) console.debug('📐 Running initial canvas size update');
      updateCanvasSize();

      // Update size when window resizes
      const handleResize = () => {
        if (debugOverlay) console.debug('📐 Window resize detected, updating canvas size');
        updateCanvasSize();
      };
      window.addEventListener('resize', handleResize);

      // Use ResizeObserver if available for more precise updates
      let resizeObserver: ResizeObserver | null = null;
      const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
      const containerElement = document.querySelector('[data-testid="video-container"]') as HTMLElement;
      const observeTarget = videoElement || containerElement;
      
      if (observeTarget && window.ResizeObserver) {
        if (debugOverlay) console.debug('👁️ Setting up ResizeObserver for:', observeTarget);
        resizeObserver = new ResizeObserver(() => {
          if (debugOverlay) console.debug('👁️ ResizeObserver triggered, updating canvas size');
          updateCanvasSize();
        });
        resizeObserver.observe(observeTarget);
      }

      if (debugOverlay) console.debug('📐 Canvas sizing effect setup complete');

      return () => {
        if (debugOverlay) console.debug('📐 Canvas sizing effect cleanup');
        window.removeEventListener('resize', handleResize);
        if (resizeObserver) {
          resizeObserver.disconnect();
        }
      };
    } catch (error) {
      console.error('💥 Error in canvas sizing effect:', error);
    }
  }, []); // Remove dependency to ensure this runs immediately when component mounts


  // Effect to start/stop the rendering loop based on video playback or chord availability
  useEffect(() => {
    try {
      if (debugOverlay) console.debug('🔄 Rendering loop effect START');
      if (debugOverlay) console.debug('🔄 Rendering conditions:', {
        hasChords: state.chords.length > 0,
        chordsCount: state.chords.length,
        canvasWidth: canvasDimensions.width,
        canvasHeight: canvasDimensions.height,
        isPlaying: state.isPlaying
      });
      
      // Render if we have chords and canvas dimensions, regardless of video state
      if (state.chords.length > 0 && canvasDimensions.width > 0 && canvasDimensions.height > 0) {
        if (debugOverlay) console.debug('✅ Conditions met for rendering');
        
        if (state.isPlaying) {
          if (debugOverlay) console.debug('▶️ Video is playing, starting continuous rendering loop');
          // Start the continuous rendering loop when playing
          renderLoop();
        } else {
          if (debugOverlay) console.debug('⏸️ Video is paused, stopping loop and rendering single frame');
          // Stop the rendering loop when paused
          if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
          }
          
          // Render one frame to show current state when paused
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d');
          if (canvas && ctx) {
            if (debugOverlay) console.debug('🎨 Rendering single frame while paused');
            renderTimeline(ctx);
          } else {
            if (debugOverlay) console.debug('🚫 No canvas or context for single frame render');
          }
        }
      } else {
        if (debugOverlay) console.debug('🚫 Conditions not met for rendering, stopping any active loop');
        // Stop rendering if no chords or no canvas dimensions
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
      }

      // Cleanup function
      return () => {
        if (debugOverlay) console.debug('🧹 Rendering loop effect cleanup');
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
      };
    } catch (error) {
      console.error('💥 Error in rendering loop effect:', error);
    }
  }, [state.isPlaying, state.chords.length, canvasDimensions, renderLoop, renderTimeline]);

  // Effect to trigger re-render when current time changes (for scrubbing while paused)
  useEffect(() => {
    if (!state.isPlaying && state.chords.length > 0 && canvasDimensions.width > 0) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        if (debugOverlay) console.debug('⏰ Re-rendering due to time change while paused');
        renderTimeline(ctx);
      }
    }
  }, [state.currentTime, state.isPlaying, state.chords.length, canvasDimensions, renderTimeline]);

  // MEMORY OPTIMIZATION: Component cleanup effect
  useEffect(() => {
    // Capture refs to avoid stale closure issues
    const animationFrame = animationFrameRef;
    const cache = diagramCache.current;
    
    // Cleanup function to run when component unmounts
    return () => {
      if (debugOverlay) console.debug('🧹 ChordOverlay component unmounting - cleaning up memory');
      
      // Cancel any pending animation frames
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
        animationFrame.current = null;
      }
      
      // Clear diagram cache to free memory
      cache.clear();
      
      if (debugOverlay) console.debug('✅ ChordOverlay cleanup complete');
    };
  }, []); // Empty dependency array - only runs on mount/unmount

  // MUSICAL INTELLIGENCE: Effect to analyze and optimize for the specific chords in this song
  useEffect(() => {
    if (state.chords.length === 0) return;

    // Analyze the musical content of the song
    const uniqueChords = Array.from(new Set(
      state.chords
        .map(chord => chord.name)
        .filter(name => name && name.trim() !== '')
    ));

    // Calculate chord frequency for prioritization
    const chordFrequency = uniqueChords.reduce((freq, chordName) => {
      freq[chordName] = state.chords.filter(c => c.name === chordName).length;
      return freq;
    }, {} as Record<string, number>);

    // Sort chords by frequency (most common first)
    const sortedChords = uniqueChords.sort((a, b) => chordFrequency[b] - chordFrequency[a]);

    if (debugOverlay) console.debug('🎼 Musical Analysis:', {
      totalChords: state.chords.length,
      uniqueChords: uniqueChords.length,
      chordFrequency,
      mostCommon: sortedChords.slice(0, 5),
      recommendedCacheSize: Math.min(Math.max(uniqueChords.length * 2, 8), 25)
    });

    // Log musical insights
    if (uniqueChords.length <= 6) {
      if (debugOverlay) console.debug('🎵 Simple song structure detected - likely in one key');
    } else if (uniqueChords.length <= 10) {
      if (debugOverlay) console.debug('🎵 Moderate song complexity - possibly with key changes or extended chords');
    } else {
      if (debugOverlay) console.debug('🎵 Complex song structure - many unique chords detected');
    }

    // Identify the key signature if possible (basic heuristic)
    const majorKeys = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db'];
    const foundMajorChords = uniqueChords.filter(chord => 
      majorKeys.some(key => chord.startsWith(key) && (chord.length === 1 || !chord[1].match(/[b#]/)))
    );
    
    if (foundMajorChords.length > 0) {
      if (debugOverlay) console.debug('🎵 Detected major chords suggesting keys:', foundMajorChords);
    }

  }, [state.chords]);

  // MUSICAL INTELLIGENCE: Smart chord preloading based on unique chords in song
  // Effect to intelligently cache chord diagrams based on song's unique chord set
  useEffect(() => {
    if (!state.diagramSettings.showDiagrams) {
      // Clear cache when diagrams are disabled
      if (debugOverlay) console.debug('🧹 Clearing chord diagram cache - diagrams disabled');
      diagramCache.current.clear();
      return;
    }

    // MUSICAL INTELLIGENCE: Since songs typically have 4-12 unique chords, 
    // we can safely preload just the unique chords used in this song
    if (state.chords.length > 0) {
      if (debugOverlay) console.debug('🎼 Implementing musical intelligence - analyzing unique chords');
      
      // Get unique chord names from the song
      const uniqueChords = Array.from(new Set(
        state.chords
          .map(chord => chord.name)
          .filter(name => name && name.trim() !== '')
      ));
      
      if (debugOverlay) console.debug(`🎵 Found ${uniqueChords.length} unique chords in song:`, uniqueChords);
      
      // If we have a reasonable number of unique chords (typical for most songs)
      if (uniqueChords.length <= 12) // Reduced from 15 for ultra safety
      {
        if (debugOverlay) console.debug('✅ Song has reasonable number of unique chords - preloading with throttling');
        
        // Calculate diagram size
        const sizeMultiplier = state.diagramSettings.diagramSize === 'small' ? 0.7 
          : state.diagramSettings.diagramSize === 'large' ? 1.3 : 1.0;
        const baseDiagramWidth = 40; // Even smaller than before for memory efficiency
        const diagramWidth = baseDiagramWidth * sizeMultiplier;
        const diagramHeight = diagramWidth * 1.15;
        
        // Use ultra-optimized diagram options for preloading
        const diagramOptions = {
          width: diagramWidth,
          height: diagramHeight,
          style: {
            strokeWidth: 1,
            stringSpacing: 4,
            fretSpacing: 5,
            backgroundColor: 'transparent',
            fontFamily: 'Arial',
            fontSize: 6,
            color: '#000000',
            titleFontSize: 8,
            nutSize: 2,
            barreStrokeWidth: 1,
            fretLabelSize: 4,
            stringLabelSize: 4,
          }
        };
        
        // Preload unique chords with ultra-aggressive throttling to prevent memory spikes
        let loadedCount = 0;
        const maxPreload = Math.min(uniqueChords.length, 8); // Limit preloading to max 8 chords
        const loadChord = (index: number) => {
          if (index >= maxPreload) {
            if (debugOverlay) console.debug(`✅ Preloaded ${loadedCount}/${maxPreload} chord diagrams (limited for memory safety)`);
            return;
          }
          
          const chordName = uniqueChords[index];
          const cacheKey = `${chordName}-${diagramWidth.toFixed(0)}`;
          
          // Skip if already cached
          if (diagramCache.current.has(cacheKey)) {
            if (debugOverlay) console.debug(`⏭️ Chord ${chordName} already cached`);
            // Process next chord after a small delay
            setTimeout(() => loadChord(index + 1), 50);
            return;
          }
          
          // Emergency circuit breaker
          if (diagramCache.current.size >= 10) {
            if (debugOverlay) console.debug(`🚨 Emergency circuit breaker: cache size ${diagramCache.current.size}, stopping preload`);
            return;
          }
          
          if (debugOverlay) console.debug(`🎨 Preloading chord ${index + 1}/${maxPreload}: ${chordName}`);
          
          // Get chord fingering
          const fingering = chordMappingService.getChordFingering(chordName);
          if (!fingering) {
            if (debugOverlay) console.debug(`⚠️ No fingering for ${chordName}, skipping`);
            setTimeout(() => loadChord(index + 1), 50);
            return;
          }
          
          // Render diagram asynchronously with ultra-aggressive throttling
          chordDiagramRenderer.renderChordDiagram(chordName, fingering, diagramOptions)
            .then(result => {
              // Ultra-strict SVG size check
              if (result.svg.length > 15000) {
                console.warn(`⚠️ SVG too large for ${chordName} (${result.svg.length} chars), skipping cache`);
                setTimeout(() => loadChord(index + 1), 200);
                return;
              }
              
              // Final circuit breaker check
              if (diagramCache.current.size >= 10) {
                if (debugOverlay) console.debug(`🚨 Cache full during preload of ${chordName}, stopping`);
                return;
              }
              
              const img = new Image();
              img.onload = () => {
                if (diagramCache.current.size < 10) { // Double-check
                  diagramCache.current.set(cacheKey, img);
                  loadedCount++;
                  if (debugOverlay) console.debug(`✅ Cached diagram ${loadedCount}/${maxPreload}: ${chordName} (SVG: ${result.svg.length} chars)`);
                }
                // Ultra-aggressive throttling to prevent memory spikes
                setTimeout(() => loadChord(index + 1), 500);
              };
              
              img.onerror = () => {
                console.warn(`❌ Failed to load diagram for ${chordName}`);
                setTimeout(() => loadChord(index + 1), 200);
              };
              
              const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`;
              img.src = svgDataUrl;
            })
            .catch(error => {
              console.warn(`💥 Failed to render diagram for ${chordName}:`, error);
              setTimeout(() => loadChord(index + 1), 200);
            });
        };
        
        // Start loading the first chord after a longer delay to let the UI settle
        setTimeout(() => loadChord(0), 1000);
      } else {
        if (debugOverlay) console.debug(`⚠️ Song has many unique chords (${uniqueChords.length}), using lazy loading only (no preloading)`);
      }
    }

    // Clear cache when diagram settings change to force regeneration
    const cache = diagramCache.current;
    return () => {
      if (cache.size > 0) {
        if (debugOverlay) console.debug('🧹 Clearing chord diagram cache due to settings change');
        cache.clear();
      }
    };
  }, [state.chords, state.diagramSettings.showDiagrams, state.diagramSettings.diagramSize, chordMappingService, chordDiagramRenderer]);

  // Debug logging to test chord services
  useEffect(() => {
    if (state.chords.length > 0) {
      if (debugOverlay) console.debug('🎼 Testing chord services with sample chord:', state.chords[0].name);
      
      // Test chord mapping service
      const chordFingering = chordMappingService.getChordFingering(state.chords[0].name);
      if (debugOverlay) console.debug('🔍 Chord fingering result:', chordFingering);
      
      // Test diagram renderer (need to provide fingering data)
      if (chordFingering) {
        chordDiagramRenderer.renderChordDiagram(
          state.chords[0].name, 
          chordFingering, 
          { width: 60, height: 80 }
        ).then((result) => {
          if (debugOverlay) console.debug('🎨 Chord diagram result:', result ? 'Generated SVG' : 'No SVG');
          if (debugOverlay) console.debug('🎨 SVG preview (first 200 chars):', result.svg.substring(0, 200));
        }).catch((error) => {
          if (debugOverlay) console.debug('❌ Chord diagram error:', error);
        });
      } else {
        if (debugOverlay) console.debug('❌ No chord fingering data found for:', state.chords[0].name);
      }
    }
  }, [state.chords, chordMappingService, chordDiagramRenderer]);

  if (debugOverlay) console.debug('🎯 ChordOverlay render decision:', {
    hasVideoDimensions: !!state.videoDimensions,
    hasChords: state.chords.length > 0,
    shouldRender: !(!state.videoDimensions && state.chords.length === 0)
  });

  if (!state.videoDimensions && state.chords.length === 0) {
    if (debugOverlay) console.debug('🚫 ChordOverlay returning null - no video dimensions and no chords');
    // Only hide the overlay if we have neither video nor chords
    return null;
  }

  if (debugOverlay) console.debug('✅ ChordOverlay rendering canvas element');
  return (
    <canvas
      data-testid="chord-overlay-canvas"
      ref={canvasRef}
      className={`absolute top-0 left-0 w-full h-full pointer-events-none z-20 ${className}`}
    />
  );
};
