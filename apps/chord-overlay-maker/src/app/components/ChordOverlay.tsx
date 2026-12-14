import { FC, useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { navigatorChart, navigatorPlayheadX, navigatorScrollSpeed } from '../utils/practiceNavigator';
import { placeChordLabels } from '../utils/chordLabelLayout';
import { createTimelineConfig, type TimelineConfig } from '../utils/timeline';
import { ChordMappingService, ChordDiagramRenderer } from '@chord-overlay-maker/utils';

const DIAGRAM_CACHE_LIMIT = 12;

const debugOverlay = import.meta.env.DEV && import.meta.env.VITE_DEBUG_OVERLAY === '1';

export type ChordOverlayProps = {
  className?: string;
  presenting?: boolean;
  navigatorVisible?: boolean;
};

type TimelineChord = {
  name: string;
  time: number;
  x: number;
  state: 'past' | 'current' | 'upcoming';
  timeUntil: number;
  isNext: boolean;
  visible: boolean;
};

/**
 * ChordOverlay component renders dynamic chord information over the video using HTML5 Canvas.
 * It synchronizes with the video playback to display the current chord prominently and upcoming chords as preview.
 */
export const ChordOverlay: FC<ChordOverlayProps> = ({ className = '', presenting = false, navigatorVisible = false }) => {
  if (debugOverlay) console.debug('🚀 ChordOverlay component mounting/rendering');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const { state } = useChordMaker();
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  
  const presentationScale = presenting ? Math.max(1, Math.min(2.4, canvasDimensions.height / 320)) : 1;
  const showDiagrams = presenting || state.diagramSettings.showDiagrams;

  const diagramCache = useRef(new Map<string, HTMLImageElement | null>());
  const pendingDiagram = useRef<symbol | null>(null);
  const [diagramRevision, setDiagramRevision] = useState(0);
  const chordMappingService = useMemo(() => new ChordMappingService(), []);
  const chordDiagramRenderer = useMemo(() => new ChordDiagramRenderer(), []);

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


  const timelineChart = useMemo(
    () => navigatorVisible ? navigatorChart(state.chords) : state.chords,
    [navigatorVisible, state.chords],
  );

  /**
   * Gets all chords with their positions using adaptive timeline scaling.
   * Returns chords with calculated screen positions based on time.
   */
  const getTimelineChords = useCallback((playheadX: number): TimelineChord[] => {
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

      // Read the media clock when the user follows the fixed playhead in real time.
      const usesFixedAnchor = presenting || navigatorVisible;
      const media = usesFixedAnchor
        ? canvas.parentElement?.querySelector<HTMLMediaElement>('video, audio')
        : null;
      const time = media?.currentTime ?? state.currentTime;
      let current = timelineChart.find(chord => chord.name && chord.time <= time);
      let next = timelineChart.find(chord => chord.name && chord.time > time);
      for (const chord of timelineChart) {
        if (!chord.name) continue;
        if (current && chord.time > current.time && chord.time <= time) current = chord;
        if (next && chord.time < next.time && chord.time > time) next = chord;
      }

      // Calculate positions for all chords relative to current time
      const pixelsPerSecond = navigatorVisible ? navigatorScrollSpeed(canvas.width) : timelineConfig.pixelsPerSecond;
      const candidates = presenting
        ? timelineChart.filter(chord => chord === current || (chord.name && chord.time > time))
        : timelineChart;
      const timelineChords = candidates.map((chord, index) => {
        try {
          if (debugOverlay) console.debug(`🎵 Processing chord ${index}:`, chord);
          
          // Skip chords without names
          if (!chord?.name) {
            if (debugOverlay) console.debug(`⚠️ Skipping chord ${index} - no name`);
            return null;
          }
          
          const timeDiff = chord.time - time;
          const x = usesFixedAnchor && chord === current
            ? playheadX
            : playheadX + timeDiff * pixelsPerSecond;

          // Determine chord state
          let chordState: 'past' | 'current' | 'upcoming';
          if (chord.time <= time) {
            chordState = current === chord ? 'current' : 'past';
          } else {
            chordState = 'upcoming';
          }

          const result = {
            name: chord.name,
            time: chord.time,
            x,
            state: chordState,
            timeUntil: chord.time - time,
            isNext: chord === next,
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
        currentTime: time,
        playheadX,
        pixelsPerSecond,
        canvasWidth: canvas.width,
        firstFewVisible: timelineChords.slice(0, 3)
      });
      
      if (debugOverlay) console.debug('🎼 getTimelineChords END - SUCCESS');
      return timelineChords;
    } catch (error) {
      console.error('💥 Error in getTimelineChords:', error);
      return [];
    }
  }, [state.chords, state.currentTime, timelineConfig, timelineChart, presenting, navigatorVisible]);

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
    const barHeight = 80 + (presentationScale - 1) * 24;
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
  }, [presentationScale]);

  /**
   * Renders the fixed playhead indicator.
   */
  const renderPlayhead = useCallback((ctx: CanvasRenderingContext2D, timelineBar: { barY: number; barHeight: number }, playheadX: number, activeLabelAtPlayhead: boolean) => {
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

  const renderChordDiagram = useCallback((
    ctx: CanvasRenderingContext2D,
    chord: TimelineChord,
    blockY: number,
    blockWidth: number,
    navigatorContentTop?: number
  ) => {
    const cache = diagramCache.current;
    const cached = cache.get(chord.name);
    const navigatorCenter = ctx.canvas.width - (chord.state === 'current' ? 105 : 42);
    if (navigatorContentTop !== undefined) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#b9c1d0';
      ctx.font = '10px Inter, Roboto, Helvetica, Arial, sans-serif';
      ctx.fillText(chord.state === 'current' ? 'Current' : 'Next', navigatorCenter, navigatorContentTop + 15);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 11px Inter, Roboto, Helvetica, Arial, sans-serif';
      ctx.fillText(chord.name, navigatorCenter, navigatorContentTop + 81, 58);
      if (cached === null) ctx.fillText('—', navigatorCenter, navigatorContentTop + 48);
      ctx.restore();
    }

    if (cached !== undefined) {
      cache.delete(chord.name);
      cache.set(chord.name, cached);
      if (cached) {
        const size = state.diagramSettings.diagramSize;
        const scale = size === 'small' ? 0.7 : size === 'large' ? 1.3 : 1;
        const width = navigatorContentTop !== undefined ? 44 : presenting
          ? Math.min(blockWidth * 0.8, 55 * presentationScale)
          : Math.min(blockWidth * 0.8, 55) * scale;
        const height = width * 1.15;
        // The playhead arrow reaches 30px above the active label.
        const center = navigatorContentTop !== undefined ? navigatorCenter : chord.x;
        const bottom = navigatorContentTop !== undefined ? navigatorContentTop + 72 : blockY - 34;
        ctx.drawImage(cached, center - width / 2, bottom - height, width, height);
      }
      return;
    }

    // A completion repaints the latest active chord, so rapid seeks never queue intermediate chords.
    if (pendingDiagram.current) return;
    const request = Symbol();
    pendingDiagram.current = request;

    const load = async () => {
      let image: HTMLImageElement | null = null;
      try {
        const fingering = chordMappingService.getChordFingering(chord.name);
        if (fingering?.fingers.length) {
          const frets = Math.max(4, ...fingering.fingers.map(([, fret]) =>
            typeof fret === 'number' ? fret : 0));
          const result = frets <= 6
            ? await chordDiagramRenderer.renderChordDiagram(chord.name, fingering, { frets, strokeWidth: 4 })
            : null;
          if (result && !result.error && pendingDiagram.current === request) {
            const candidate = new Image();
            candidate.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`;
            await candidate.decode();
            image = candidate;
          }
        }
      } catch (error) {
        if (debugOverlay) console.debug('Unable to load chord diagram', chord.name, error);
      }

      if (pendingDiagram.current !== request) return;
      pendingDiagram.current = null;
      if (cache.size === DIAGRAM_CACHE_LIMIT) {
        const oldest = cache.keys().next();
        if (!oldest.done) cache.delete(oldest.value);
      }
      cache.set(chord.name, image);
      setDiagramRevision(revision => revision + 1);
    };

    void load();
  }, [chordMappingService, chordDiagramRenderer, state.diagramSettings.diagramSize, presentationScale, presenting]);

  /**
   * Renders individual chord blocks on the timeline with adaptive sizing.
   */
  const renderTimelineChords = useCallback((ctx: CanvasRenderingContext2D, timelineChords: TimelineChord[], timelineBar: { barX: number; barY: number; barWidth: number; barHeight: number }, playheadX: number) => {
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

      const nextFont = `600 ${10 * presentationScale}px Inter, Roboto, Helvetica, Arial, sans-serif`;
      let nextLabelWidth = 0;
      if (presenting) {
        ctx.font = nextFont;
        nextLabelWidth = Math.ceil(ctx.measureText('Next').width) + 12;
      }

      const labels = timelineChords.map(chord => {
        const font = chord.state === 'current' ? `bold ${20 * presentationScale}px`
          : chord.state === 'past' ? 'normal 14px' : `600 ${16 * presentationScale}px`;
        ctx.font = `${font} Inter, Roboto, Helvetica, Arial, sans-serif`;
        const diagramWidth = showDiagrams && chord.state === 'current'
          ? presenting ? 69 * presentationScale : state.diagramSettings.diagramSize === 'large' ? 72 : 0
          : 0;
        return {
          ...chord,
          font: ctx.font,
          width: Math.max(
            timelineConfig.blockWidth,
            Math.ceil(ctx.measureText(chord.name).width) + 16,
            diagramWidth,
            chord.isNext ? nextLabelWidth : 0,
          ),
        };
      });

      const placedLabels = placeChordLabels(labels, canvas.width, presenting);
      let navigatorContentTop: number | undefined;
      if (showDiagrams && navigatorVisible && placedLabels.length > 0) {
        const navigatorRect = canvas.closest('[data-testid="video-container"]')
          ?.querySelector('.practice-navigator')?.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        const scaleY = canvasRect.height > 0 ? canvas.height / canvasRect.height : 1;
        const navigatorTop = navigatorRect
          ? (navigatorRect.top - canvasRect.top) * scaleY
          : timelineBar.barY - 96;
        const diagramPanelHeight = navigatorRect ? navigatorRect.height * scaleY : 87;
        // The label, diagram, and chord name occupy a 96 px group including padding.
        navigatorContentTop = navigatorTop + (diagramPanelHeight - 96) / 2;
        ctx.fillStyle = 'rgba(10, 17, 32, 0.92)';
        drawRoundedRect(ctx, canvas.width - 138, navigatorTop, 130, diagramPanelHeight, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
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
          const showNextLabel = presenting ? chord.isNext : chord.isCue;
          ctx.fillText(chord.name, chord.x, textY + (showNextLabel ? 9 * presentationScale : textPadding), blockWidth - 16);
          if (showNextLabel) {
            ctx.font = nextFont;
            ctx.fillText('Next', chord.x, textY - 10 * presentationScale, blockWidth - 12);
          }

          if (showDiagrams && (chord.state === 'current' || (navigatorVisible && chord.isNext))) {
            renderChordDiagram(ctx, chord, blockY, blockWidth, navigatorContentTop);
          }

          // Draw time indicator for upcoming chords
          if (!presenting && chord.state === 'upcoming' && !showNextLabel && chord.timeUntil <= 10) {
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
        chord.state === 'current' && Math.abs(chord.x - playheadX) <= chord.width / 2 + 2
      );
    } catch (error) {
      console.error('💥 Error in renderTimelineChords:', error);
    }
  }, [timelineConfig, showDiagrams, state.diagramSettings.diagramSize, renderChordDiagram, presentationScale, presenting, navigatorVisible]);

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
      const playheadX = presenting
        ? Math.min(canvas.width / 2, Math.max(canvas.width * 0.1, 46 * presentationScale))
        : navigatorVisible ? navigatorPlayheadX(canvas.width) : canvas.width / 2;
      const timelineChords = getTimelineChords(playheadX);

      // Render timeline components
      if (debugOverlay) console.debug('🎨 Rendering timeline bar');
      const timelineBar = renderTimelineBar(ctx);
      if (timelineBar) {
        if (debugOverlay) console.debug('📊 Rendering timeline bar and chords:', {
          timelineBar,
          chordsToRender: timelineChords.length
        });
        const activeLabelAtPlayhead = renderTimelineChords(ctx, timelineChords, timelineBar, playheadX);
        if (debugOverlay) console.debug('🎯 Rendering playhead');
        renderPlayhead(ctx, timelineBar, playheadX, Boolean(activeLabelAtPlayhead));
      } else {
        if (debugOverlay) console.debug('🚫 No timeline bar rendered');
      }
      
      if (debugOverlay) console.debug('🎨 renderTimeline END - SUCCESS');
    } catch (error) {
      console.error('💥 Error in renderTimeline:', error);
    }
  }, [getTimelineChords, renderTimelineBar, renderTimelineChords, renderPlayhead, presenting, presentationScale, navigatorVisible]);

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

  useEffect(() => {
    const cache = diagramCache.current;
    return () => {
      pendingDiagram.current = null;
      cache.clear();
    };
  }, []);

  // Match the canvas to the displayed media or its container.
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
  }, [state.isPlaying, state.chords.length, canvasDimensions, renderLoop, renderTimeline, diagramRevision]);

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
