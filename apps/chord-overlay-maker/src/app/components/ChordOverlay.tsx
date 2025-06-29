import { FC, useRef, useEffect, useCallback } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

export type ChordOverlayProps = {
  className?: string;
};

/**
 * ChordOverlay component renders dynamic chord information over the video using HTML5 Canvas.
 * It synchronizes with the video playback to display the current chord at the appropriate time.
 */
export const ChordOverlay: FC<ChordOverlayProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const { state } = useChordMaker();

  /**
   * Finds the current chord that should be displayed based on the current video time.
   * Returns the chord that was most recently passed, or null if no chord should be shown.
   */
  const getCurrentChord = useCallback(() => {
    if (state.chords.length === 0) return null;

    // Find the most recent chord that has passed the current time
    let currentChord = null;
    for (const chord of state.chords) {
      if (chord.time <= state.currentTime) {
        currentChord = chord;
      } else {
        break; // Chords are sorted by time, so we can break early
      }
    }

    return currentChord;
  }, [state.chords, state.currentTime]);

  /**
   * Renders the chord information on the canvas with styling and animations.
   */
  const renderChord = useCallback((ctx: CanvasRenderingContext2D, chord: { name: string; time: number } | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!chord) return;

    // Calculate fade effect based on time since chord started
    const timeSinceChordStart = state.currentTime - chord.time;
    const fadeInDuration = 0.3; // 0.3 seconds
    const displayDuration = 2.0; // Display for 2 seconds after fade in
    const fadeOutDuration = 0.5; // 0.5 seconds fade out

    let opacity = 1;
    if (timeSinceChordStart < fadeInDuration) {
      // Fade in
      opacity = timeSinceChordStart / fadeInDuration;
    } else if (timeSinceChordStart > displayDuration) {
      // Fade out
      const fadeOutProgress = (timeSinceChordStart - displayDuration) / fadeOutDuration;
      opacity = Math.max(0, 1 - fadeOutProgress);
    }

    if (opacity <= 0) return;

    // Set up text styling
    const fontSize = Math.min(canvas.width / 15, 48); // Responsive font size
    ctx.font = `bold ${fontSize}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Position the text in the bottom third of the canvas
    const x = canvas.width / 2;
    const y = (canvas.height * 3) / 4;

    // Draw text shadow for better visibility
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    // Draw the chord name with fade effect
    ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.fillText(chord.name, x, y);

    // Add a highlight effect for recently changed chords
    if (timeSinceChordStart < 0.5) {
      ctx.shadowColor = 'rgba(255, 255, 0, 0.6)';
      ctx.shadowBlur = 15;
      ctx.fillStyle = `rgba(255, 255, 0, ${opacity * 0.3})`;
      ctx.fillText(chord.name, x, y);
    }

    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }, [state.currentTime]);

  /**
   * Main rendering loop that runs on each animation frame.
   */
  const renderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentChord = getCurrentChord();
    renderChord(ctx, currentChord);

    // Continue the animation loop
    animationFrameRef.current = requestAnimationFrame(renderLoop);
  }, [getCurrentChord, renderChord]);

  // Effect to handle canvas sizing based on video dimensions
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state.videoDimensions) return;

    // Set canvas size to match video dimensions
    canvas.width = state.videoDimensions.width;
    canvas.height = state.videoDimensions.height;

    // Set display size to match video (for proper scaling)
    canvas.style.width = `${state.videoDimensions.width}px`;
    canvas.style.height = `${state.videoDimensions.height}px`;
  }, [state.videoDimensions]);

  // Effect to start/stop the rendering loop based on video playback
  useEffect(() => {
    if (state.isPlaying && state.videoDimensions) {
      // Start the rendering loop
      renderLoop();
    } else {
      // Stop the rendering loop
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      
      // Render one last frame to show current state
      if (state.videoDimensions) {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          const currentChord = getCurrentChord();
          renderChord(ctx, currentChord);
        }
      }
    }

    // Cleanup function
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [state.isPlaying, state.videoDimensions, renderLoop, getCurrentChord, renderChord]);

  if (!state.videoDimensions) {
    return null; // Don't render anything if video dimensions are not available
  }

  return (
    <canvas
      ref={canvasRef}
      className={`absolute top-0 left-0 pointer-events-none z-10 ${className}`}
      style={{
        width: state.videoDimensions.width,
        height: state.videoDimensions.height,
      }}
    />
  );
};
