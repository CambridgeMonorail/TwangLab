import { FC, useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { createTimelineConfig, type TimelineConfig } from '../utils/timeline';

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
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  const { state } = useChordMaker();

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
    const canvas = canvasRef.current;
    if (!canvas || state.chords.length === 0) {
      console.log('🚫 Timeline config null because:', {
        hasCanvas: !!canvas,
        canvasWidth: canvas?.width || 0,
        canvasHeight: canvas?.height || 0,
        hasChords: state.chords.length > 0,
        chordsLength: state.chords.length
      });
      return null;
    }

    // Don't create config if canvas has no dimensions yet
    if (canvas.width === 0 || canvas.height === 0) {
      console.log('🚫 Timeline config null because canvas has no dimensions:', {
        width: canvas.width,
        height: canvas.height
      });
      return null;
    }

    console.log('✅ Creating timeline config with canvas dimensions:', {
      width: canvas.width,
      height: canvas.height,
      chordsLength: state.chords.length
    });

    return createTimelineConfig(canvas.width, state.chords, state.metadata || undefined);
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

  // Debug canvas dimensions
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      console.log('📏 Canvas dimensions:', {
        width: canvas.width,
        height: canvas.height,
        clientWidth: canvas.clientWidth,
        clientHeight: canvas.clientHeight
      });
    }
  }, [state.videoDimensions]);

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
  }, [timelineConfig]);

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

  // Effect to handle canvas sizing based on video element's actual display size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state.videoDimensions) return;

    // Function to update canvas size to match the video's displayed size
    const updateCanvasSize = () => {
      // Get the video element to match its display size
      const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
      if (!videoElement) {
        return;
      }

      const rect = videoElement.getBoundingClientRect();
      const displayWidth = Math.floor(rect.width);
      const displayHeight = Math.floor(rect.height);

      // Set canvas resolution to match display size for crisp rendering
      canvas.width = displayWidth;
      canvas.height = displayHeight;

      // Update the canvas dimensions state to trigger timeline config recalculation
      setCanvasDimensions({ width: displayWidth, height: displayHeight });

      console.log('📐 Canvas size updated:', {
        width: displayWidth,
        height: displayHeight
      });
    };

    // Initial size update
    updateCanvasSize();

    // Update size when window resizes
    const handleResize = () => updateCanvasSize();
    window.addEventListener('resize', handleResize);

    // Use ResizeObserver if available for more precise updates
    let resizeObserver: ResizeObserver | null = null;
    const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
    if (videoElement && window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => updateCanvasSize());
      resizeObserver.observe(videoElement);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [state.videoDimensions]);

  // Effect to start/stop the rendering loop based on video playback
  useEffect(() => {
    if (state.videoDimensions) {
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
      // Stop rendering if no video dimensions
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
  }, [state.isPlaying, state.videoDimensions, renderLoop, renderTimeline]);

  // Effect to trigger re-render when current time changes (for scrubbing while paused)
  useEffect(() => {
    if (!state.isPlaying && state.videoDimensions) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        console.log('⏰ Re-rendering due to time change while paused');
        renderTimeline(ctx);
      }
    }
  }, [state.currentTime, state.isPlaying, state.videoDimensions, renderTimeline]);

  if (!state.videoDimensions) {
    return (
      <div
        data-testid="chord-overlay-no-dimensions"
        className="absolute top-0 left-0 text-red-500 text-xs p-2 bg-red-100 border border-red-300 rounded"
        style={{ zIndex: 50 }}
      >
        No video dimensions available
      </div>
    );
  }

  return (
    <canvas
      data-testid="chord-overlay-canvas"
      ref={canvasRef}
      className={`absolute top-0 left-0 w-full h-full pointer-events-none z-20 ${className}`}
    />
  );
};
