import { FC, useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { navigatorPlayheadX, navigatorScrollSpeed } from '../utils/practiceNavigator';
import { watchMediaFrames } from '../utils/mediaFrames';
import { placeChordLabels } from '../utils/chordLabelLayout';
import { createTimelineConfig, visibleChords, type TimelineChord } from '../utils/timeline';
import { ChordMappingService, ChordDiagramRenderer } from '@chord-overlay-maker/utils';

const DIAGRAM_CACHE_LIMIT = 12;

const debugOverlay = import.meta.env.DEV && import.meta.env.VITE_DEBUG_OVERLAY === '1';

export type ChordOverlayProps = {
  media: HTMLMediaElement | null;
  frame: HTMLDivElement | null;
  navigatorPanel: HTMLElement | null;
  className?: string;
  presenting?: boolean;
  navigatorVisible?: boolean;
};

/**
 * ChordOverlay component renders dynamic chord information over the video using HTML5 Canvas.
 * It synchronizes with the video playback to display the current chord prominently and upcoming chords as preview.
 */
export const ChordOverlay: FC<ChordOverlayProps> = ({ media, frame, navigatorPanel, className = '', presenting = false, navigatorVisible = false }) => {
  if (debugOverlay) console.debug('🚀 ChordOverlay component mounting/rendering');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { state } = useChordMaker();
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  
  const presentationScale = presenting ? Math.max(1, Math.min(2.4, canvasDimensions.height / 320)) : 1;
  const showDiagrams = presenting || state.diagramSettings.showDiagrams;

  const diagramCache = useRef(new Map<string, HTMLImageElement | null>());
  const pendingDiagram = useRef<symbol | null>(null);
  const [diagramRevision, setDiagramRevision] = useState(0);
  const chordMappingService = useMemo(() => new ChordMappingService(), []);
  const chordDiagramRenderer = useMemo(() => new ChordDiagramRenderer(), []);

  const timelineConfig = useMemo(() => {
    if (!state.chords.length || !canvasDimensions.width || !canvasDimensions.height) return null;
    return createTimelineConfig(canvasDimensions.width, state.chords, state.metadata ?? undefined);
  }, [state.chords, state.metadata, canvasDimensions]);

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
        return false;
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
        const navigatorRect = navigatorPanel?.getBoundingClientRect();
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
      return false;
    }
  }, [timelineConfig, showDiagrams, state.diagramSettings.diagramSize, renderChordDiagram, presentationScale, presenting, navigatorVisible, navigatorPanel]);

  const renderTimeline = useCallback((ctx: CanvasRenderingContext2D, time: number) => {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    if (!timelineConfig) return;
    const playheadX = presenting
      ? Math.min(width / 2, Math.max(width * 0.1, 46 * presentationScale))
      : navigatorVisible ? navigatorPlayheadX(width) : width / 2;
    const chords = visibleChords(state.chords, time, {
      width, playheadX,
      anchorCurrent: presenting || navigatorVisible,
      hidePast: presenting,
      pixelsPerSecond: navigatorVisible ? navigatorScrollSpeed(width) : timelineConfig.pixelsPerSecond,
    });
    const bar = renderTimelineBar(ctx);
    if (!bar) return;
    const covered = renderTimelineChords(ctx, chords, bar, playheadX);
    renderPlayhead(ctx, bar, playheadX, covered);
  }, [state.chords, timelineConfig, renderTimelineBar, renderTimelineChords, renderPlayhead,
    presenting, presentationScale, navigatorVisible]);

  useEffect(() => {
    const cache = diagramCache.current;
    return () => {
      pendingDiagram.current = null;
      cache.clear();
    };
  }, []);

  useEffect(() => {
    if (!frame) return;
    const resize = () => setCanvasDimensions({ width: frame.clientWidth, height: frame.clientHeight });
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frame]);

  useEffect(() => {
    if (!media || !timelineConfig) return;
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    return watchMediaFrames(media, time => renderTimeline(context, time));
  }, [media, timelineConfig, renderTimeline, diagramRevision]);

  if (!state.chords.length) return null;

  return (
    <canvas
      data-testid="chord-overlay-canvas"
      ref={canvasRef}
      width={canvasDimensions.width}
      height={canvasDimensions.height}
      className={`absolute top-0 left-0 w-full h-full pointer-events-none z-20 ${className}`}
    />
  );
};
