import { FC, useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { createTimelineConfig, type TimelineConfig } from '../utils/timeline';
import { ChordMappingService, ChordDiagramRenderer } from '@chord-overlay-maker/utils';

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const { state } = useChordMaker();
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  
  // Cache for chord diagram images to avoid reloading during playback
  const diagramCache = useRef<Map<string, HTMLImageElement>>(new Map());

  // Initialize chord diagram services (memoized to avoid recreation on each render)
  const chordMappingService = useMemo(() => new ChordMappingService(), []);
  const chordDiagramRenderer = useMemo(() => new ChordDiagramRenderer(), []);

  // Debug logging to see what's happening with the chord data
  useEffect(() => {
    console.log('🎵 ChordOverlay state debug:', {
      hasChords: state.chords.length > 0,
      chordsCount: state.chords.length,
      firstFewChords: state.chords.slice(0, 3),
      hasVideoDimensions: !!state.videoDimensions,
      videoDimensions: state.videoDimensions,
      currentTime: state.currentTime,
      isPlaying: state.isPlaying
    });
  }, [state.chords, state.videoDimensions, state.currentTime, state.isPlaying]);

  // Calculate adaptive timeline configuration
  const timelineConfig = useMemo((): TimelineConfig | null => {
    if (state.chords.length === 0) {
      console.log('🚫 Timeline config null because no chords available');
      return null;
    }

    // Don't create config if canvas has no dimensions yet
    if (canvasDimensions.width === 0 || canvasDimensions.height === 0) {
      console.log('🚫 Timeline config null because canvas has no dimensions:', {
        width: canvasDimensions.width,
        height: canvasDimensions.height
      });
      return null;
    }

    console.log('✅ Creating timeline config with canvas dimensions:', {
      width: canvasDimensions.width,
      height: canvasDimensions.height,
      chordsLength: state.chords.length
    });

    return createTimelineConfig(canvasDimensions.width, state.chords, state.metadata || undefined);
  }, [state.chords, state.metadata, canvasDimensions]);

  // Debug the timeline configuration
  useEffect(() => {
    if (timelineConfig) {
      console.log('📐 Timeline config:', timelineConfig);
    } else {
      console.log('❌ Timeline config is null', {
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
    if (state.chords.length === 0 || !timelineConfig) {
      console.log('🚫 getTimelineChords early return:', {
        hasChords: state.chords.length > 0,
        hasTimelineConfig: !!timelineConfig
      });
      return [];
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      console.log('🚫 getTimelineChords no canvas');
      return [];
    }

    const playheadX = canvas.width / 2; // Fixed playhead position at center

    // Calculate positions for all chords relative to current time
    const timelineChords = state.chords.map(chord => {
      // Skip chords without names
      if (!chord.name) {
        return null;
      }
      
      const timeDiff = chord.time - state.currentTime;
      const x = playheadX + (timeDiff * timelineConfig.pixelsPerSecond);

      // Determine chord state
      let chordState: 'past' | 'current' | 'upcoming';
      if (chord.time <= state.currentTime) {
        // Check if this is the most recent chord that has passed
        const isCurrentChord = state.chords
          .filter(c => c.time <= state.currentTime && c.name)
          .sort((a, b) => b.time - a.time)[0] === chord;
        chordState = isCurrentChord ? 'current' : 'past';
      } else {
        chordState = 'upcoming';
      }

      return {
        name: chord.name,
        time: chord.time,
        x,
        state: chordState,
        timeUntil: chord.time - state.currentTime,
        visible: x > -100 && x < canvas.width + 100 // Include slight buffer for smooth transitions
      };
    }).filter((chord): chord is TimelineChord => chord !== null && chord.visible);
    
    console.log('🎼 getTimelineChords result:', {
      totalChords: state.chords.length,
      visibleChords: timelineChords.length,
      currentTime: state.currentTime,
      playheadX,
      pixelsPerSecond: timelineConfig.pixelsPerSecond,
      canvasWidth: canvas.width,
      firstFewVisible: timelineChords.slice(0, 3)
    });
    
    return timelineChords;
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
  const renderPlayhead = useCallback((ctx: CanvasRenderingContext2D, timelineBar: { barY: number; barHeight: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const playheadX = canvas.width / 2;

    // Draw playhead line
    ctx.strokeStyle = '#FFD700'; // Gold color
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, timelineBar.barY);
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
      // Get chord fingering data
      const fingering = chordMappingService.getChordFingering(chord.name);
      
      if (!fingering) {
        // No fingering available, skip diagram rendering
        return;
      }

      // Calculate diagram size based on user preference
      const sizeMultiplier = state.diagramSettings.diagramSize === 'small' ? 0.7 
        : state.diagramSettings.diagramSize === 'large' ? 1.3 : 1.0;
      
      // Calculate diagram position (above the chord block)
      const baseDiagramWidth = Math.min(blockWidth * 0.8, 60); // Scale with block but max 60px
      const diagramWidth = baseDiagramWidth * sizeMultiplier;
      const diagramHeight = diagramWidth * 1.2; // 1.2 aspect ratio for guitar diagrams
      const diagramX = chord.x - diagramWidth / 2;
      const diagramY = blockY - diagramHeight - 15; // 15px gap above chord block

      // Create cache key that includes size for proper caching
      const cacheKey = `${chord.name}-${diagramWidth.toFixed(0)}`;
      
      // Check if we have a cached image for this chord diagram
      const cachedImage = diagramCache.current.get(cacheKey);
      if (cachedImage && cachedImage.complete && cachedImage.naturalWidth > 0) {
        // Use cached image - draw immediately for smooth playback
        ctx.drawImage(cachedImage, diagramX, diagramY, diagramWidth, diagramHeight);
        return;
      }

      // No cached image - create one asynchronously, but don't block rendering
      // Get responsive diagram options based on size
      const diagramOptions = chordDiagramRenderer.getResponsiveOptions(diagramWidth);
      diagramOptions.width = diagramWidth;
      diagramOptions.height = diagramHeight;

      // Render the chord diagram to SVG (async - will populate cache for next frame)
      chordDiagramRenderer.renderChordDiagram(
        chord.name,
        fingering,
        diagramOptions
      ).then(result => {
        // Create a new image element for the cache
        const img = new Image();
        
        img.onload = () => {
          // Successfully loaded - add to cache
          diagramCache.current.set(cacheKey, img);
        };

        img.onerror = (error) => {
          console.warn(`Failed to load chord diagram SVG for "${chord.name}":`, error);
        };

        // Use data URL for better compatibility than blob URL
        const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`;
        img.src = svgDataUrl;
      }).catch(error => {
        console.warn(`Failed to render chord diagram for "${chord.name}":`, error);
      });

    } catch (error) {
      console.warn(`Failed to render chord diagram for "${chord.name}":`, error);
    }
  }, [chordMappingService, chordDiagramRenderer, state.diagramSettings.diagramSize]);

  /**
   * Renders individual chord blocks on the timeline with adaptive sizing.
   */
  const renderTimelineChords = useCallback((ctx: CanvasRenderingContext2D, timelineChords: TimelineChord[], timelineBar: { barX: number; barY: number; barWidth: number; barHeight: number }) => {
    const canvas = canvasRef.current;
    if (!canvas || !timelineConfig) return;

    // Pastel color palette (consistent saturation, no neon)
    const pastelColors = [
      { bg: '#B3C7F7', text: '#222222' }, // light blue
      { bg: '#E6C7F7', text: '#222222' }, // soft purple
      { bg: '#B3F7D8', text: '#222222' }, // light green
      { bg: '#FFF7B3', text: '#222222' }, // pale yellow
      { bg: '#F7B3C7', text: '#222222' }, // soft pink
    ];

    timelineChords.forEach((chord, i) => {
      if (chord.x < timelineBar.barX - 50 || chord.x > timelineBar.barX + timelineBar.barWidth + 50) {
        return;
      }

      // Use adaptive block width from timeline configuration
      const blockWidth = timelineConfig.blockWidth;
      const blockHeight = timelineBar.barHeight - 20;
      const blockX = chord.x - blockWidth / 2;
      const blockY = timelineBar.barY + 10;

      // Assign pastel color by chord index (stable, but could use hash for name)
      const colorIdx = i % pastelColors.length;
      let backgroundColor = pastelColors[colorIdx].bg;
      let textColor = pastelColors[colorIdx].text;
      let fontSize = 16;
      let fontWeight = '600';

      // High-contrast text: use white on dark, black on light
      // (For these pastels, black text is always readable, but check for future-proofing)
      const isLight = (bg: string) => {
        // Simple luminance check for hex colors
        const hex = bg.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        // Perceptual luminance
        return (0.299 * r + 0.587 * g + 0.114 * b) > 180;
      };
      textColor = isLight(backgroundColor) ? '#222222' : '#FFFFFF';

      // Highlight current chord
      if (chord.state === 'current') {
        backgroundColor = '#FFD700'; // Gold for current
        textColor = '#222222';
        fontSize = 20;
        fontWeight = 'bold';
      } else if (chord.state === 'past') {
        backgroundColor = '#E0E0E0';
        textColor = '#B0B0B0';
        fontSize = 14;
        fontWeight = 'normal';
      }

      // Draw chord block background with 4px border radius
      ctx.fillStyle = backgroundColor;
      drawRoundedRect(ctx, blockX, blockY, blockWidth, blockHeight, 4);
      ctx.fill();

      // Draw chord block border for current chord
      if (chord.state === 'current') {
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, blockX, blockY, blockWidth, blockHeight, 4);
        ctx.stroke();
      }

      // Add 2–3px padding inside block for text
      const textPadding = 3;
      ctx.fillStyle = textColor;
      ctx.font = `${fontWeight} ${fontSize}px Inter, Roboto, Helvetica, Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Add text shadow for better readability
      ctx.shadowColor = 'rgba(0, 0, 0, 0.08)';
      ctx.shadowBlur = 1;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1;

      const textY = blockY + blockHeight / 2;
      ctx.fillText(chord.name, chord.x, textY + textPadding);

      // Draw chord diagram above the chord block if enabled
      if (state.diagramSettings.showDiagrams) {
        // Render chord diagram synchronously using cache when possible
        renderChordDiagram(ctx, chord, blockX, blockY, blockWidth);
      }

      // Draw time indicator for upcoming chords
      if (chord.state === 'upcoming' && chord.timeUntil <= 10) {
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
    });
  }, [timelineConfig, state.diagramSettings.showDiagrams, renderChordDiagram]);

  /**
   * Main timeline rendering function that combines all timeline elements.
   */
  const renderTimeline = useCallback((ctx: CanvasRenderingContext2D) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.log('🚫 renderTimeline: no canvas');
      return;
    }

    console.log('🎨 renderTimeline called:', {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height
    });

    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Get timeline data
    const timelineChords = getTimelineChords();

    // Render timeline components
    const timelineBar = renderTimelineBar(ctx);
    if (timelineBar) {
      console.log('📊 Rendering timeline bar and chords:', {
        timelineBar,
        chordsToRender: timelineChords.length
      });
      renderTimelineChords(ctx, timelineChords, timelineBar);
      renderPlayhead(ctx, timelineBar);
    } else {
      console.log('🚫 No timeline bar rendered');
    }
  }, [getTimelineChords, renderTimelineBar, renderTimelineChords, renderPlayhead]);

  /**
   * Main rendering loop that runs on each animation frame.
   */
  const renderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderTimeline(ctx);

    // Continue the animation loop
    animationFrameRef.current = requestAnimationFrame(renderLoop);
  }, [renderTimeline]);

  // Effect to handle canvas sizing based on video element's actual display size or container
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Function to update canvas size to match the video's displayed size or container
    const updateCanvasSize = () => {
      // First try to get the video element to match its display size
      const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
      let displayWidth: number;
      let displayHeight: number;

      if (videoElement) {
        // Use video element dimensions if available
        const rect = videoElement.getBoundingClientRect();
        displayWidth = Math.floor(rect.width);
        displayHeight = Math.floor(rect.height);
      } else {
        // Fallback to video container dimensions if no video element (e.g., no video loaded)
        const containerElement = document.querySelector('[data-testid="video-container"]') as HTMLElement;
        if (containerElement) {
          const rect = containerElement.getBoundingClientRect();
          displayWidth = Math.floor(rect.width);
          displayHeight = Math.floor(rect.height);
        } else {
          // Final fallback to canvas parent dimensions
          const parent = canvas.parentElement;
          if (parent) {
            const rect = parent.getBoundingClientRect();
            displayWidth = Math.floor(rect.width);
            displayHeight = Math.floor(rect.height);
          } else {
            // If all else fails, use a reasonable default
            displayWidth = 800;
            displayHeight = 450; // 16:9 aspect ratio
          }
        }
      }

      // Only update if dimensions are reasonable
      if (displayWidth > 0 && displayHeight > 0) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;

        // Update canvas dimensions state immediately after setting canvas size
        setCanvasDimensions({ width: displayWidth, height: displayHeight });

        console.log('📐 Canvas size updated:', {
          width: displayWidth,
          height: displayHeight,
          source: videoElement ? 'video-element' : 'container-fallback'
        });
      }
    };

    // Initial size update
    updateCanvasSize();

    // Update size when window resizes
    const handleResize = () => updateCanvasSize();
    window.addEventListener('resize', handleResize);

    // Use ResizeObserver if available for more precise updates
    let resizeObserver: ResizeObserver | null = null;
    const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
    const containerElement = document.querySelector('[data-testid="video-container"]') as HTMLElement;
    const observeTarget = videoElement || containerElement;
    
    if (observeTarget && window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => updateCanvasSize());
      resizeObserver.observe(observeTarget);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []); // Remove dependency to ensure this runs immediately when component mounts


  // Effect to start/stop the rendering loop based on video playback or chord availability
  useEffect(() => {
    // Render if we have chords and canvas dimensions, regardless of video state
    if (state.chords.length > 0 && canvasDimensions.width > 0 && canvasDimensions.height > 0) {
      if (state.isPlaying) {
        // Start the continuous rendering loop when playing
        renderLoop();
      } else {
        // Stop the rendering loop when paused
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
        
        // Render one frame to show current state when paused
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          console.log('🎨 Rendering single frame while paused');
          renderTimeline(ctx);
        }
      }
    } else {
      // Stop rendering if no chords or no canvas dimensions
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    }

    // Cleanup function
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [state.isPlaying, state.chords.length, canvasDimensions, renderLoop, renderTimeline]);

  // Effect to trigger re-render when current time changes (for scrubbing while paused)
  useEffect(() => {
    if (!state.isPlaying && state.chords.length > 0 && canvasDimensions.width > 0) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        console.log('⏰ Re-rendering due to time change while paused');
        renderTimeline(ctx);
      }
    }
  }, [state.currentTime, state.isPlaying, state.chords.length, canvasDimensions, renderTimeline]);

  // Effect to preload chord diagrams into cache when chords are loaded or diagram settings change
  useEffect(() => {
    if (state.chords.length === 0 || !state.diagramSettings.showDiagrams) return;

    console.log('🎼 Preloading chord diagrams into cache');

    // Capture cache reference for cleanup
    const cache = diagramCache.current;

    // Calculate diagram size based on user preference
    const sizeMultiplier = state.diagramSettings.diagramSize === 'small' ? 0.7 
      : state.diagramSettings.diagramSize === 'large' ? 1.3 : 1.0;
    
    // Use a reasonable base width for preloading
    const baseDiagramWidth = 60;
    const diagramWidth = baseDiagramWidth * sizeMultiplier;
    const diagramHeight = diagramWidth * 1.2;

    // Get responsive diagram options
    const diagramOptions = chordDiagramRenderer.getResponsiveOptions(diagramWidth);
    diagramOptions.width = diagramWidth;
    diagramOptions.height = diagramHeight;

    // Get unique chord names to avoid duplicate work
    const uniqueChords = Array.from(new Set(
      state.chords
        .map(chord => chord.name)
        .filter(name => name && name.trim() !== '')
    ));

    console.log(`🎼 Preloading ${uniqueChords.length} unique chord diagrams`);

    // Preload each unique chord diagram
    uniqueChords.forEach(chordName => {
      const cacheKey = `${chordName}-${diagramWidth.toFixed(0)}`;
      
      // Skip if already cached
      if (cache.has(cacheKey)) {
        return;
      }

      // Get chord fingering data
      const fingering = chordMappingService.getChordFingering(chordName);
      if (!fingering) {
        return;
      }

      // Render chord diagram and cache it
      chordDiagramRenderer.renderChordDiagram(chordName, fingering, diagramOptions)
        .then(result => {
          const img = new Image();
          
          img.onload = () => {
            cache.set(cacheKey, img);
            console.log(`🎨 Cached diagram for: ${chordName}`);
          };

          img.onerror = (error) => {
            console.warn(`Failed to cache diagram for "${chordName}":`, error);
          };

          const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`;
          img.src = svgDataUrl;
        })
        .catch(error => {
          console.warn(`Failed to preload diagram for "${chordName}":`, error);
        });
    });

    // Clear cache when diagram settings change to force regeneration
    return () => {
      console.log('🧹 Clearing chord diagram cache due to settings change');
      cache.clear();
    };
  }, [state.chords, state.diagramSettings.showDiagrams, state.diagramSettings.diagramSize, chordMappingService, chordDiagramRenderer]);

  // Debug logging to test chord services
  useEffect(() => {
    if (state.chords.length > 0) {
      console.log('🎼 Testing chord services with sample chord:', state.chords[0].name);
      
      // Test chord mapping service
      const chordFingering = chordMappingService.getChordFingering(state.chords[0].name);
      console.log('🔍 Chord fingering result:', chordFingering);
      
      // Test diagram renderer (need to provide fingering data)
      if (chordFingering) {
        chordDiagramRenderer.renderChordDiagram(
          state.chords[0].name, 
          chordFingering, 
          { width: 60, height: 80 }
        ).then((result) => {
          console.log('🎨 Chord diagram result:', result ? 'Generated SVG' : 'No SVG');
          console.log('🎨 SVG preview (first 200 chars):', result.svg.substring(0, 200));
        }).catch((error) => {
          console.log('❌ Chord diagram error:', error);
        });
      } else {
        console.log('❌ No chord fingering data found for:', state.chords[0].name);
      }
    }
  }, [state.chords, chordMappingService, chordDiagramRenderer]);

  if (!state.videoDimensions && state.chords.length === 0) {
    // Only hide the overlay if we have neither video nor chords
    return null;
  }

  return (
    <canvas
      data-testid="chord-overlay-canvas"
      ref={canvasRef}
      className={`absolute top-0 left-0 w-full h-full pointer-events-none z-20 ${className}`}
    />
  );
};
