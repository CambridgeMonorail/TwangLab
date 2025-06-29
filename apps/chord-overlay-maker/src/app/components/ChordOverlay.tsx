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

  // Effect to handle canvas sizing based on video element's actual display size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state.videoDimensions) return;

    // Function to update canvas size to match the video's displayed size
    const updateCanvasSize = () => {
      // Get the video element to match its display size
      const videoElement = document.querySelector('[data-testid="video-player"]') as HTMLVideoElement;
      if (!videoElement) return;

      const rect = videoElement.getBoundingClientRect();
      const displayWidth = Math.floor(rect.width);
      const displayHeight = Math.floor(rect.height);

      // Set canvas resolution to match display size for crisp rendering
      canvas.width = displayWidth;
      canvas.height = displayHeight;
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

  const currentChord = getCurrentChord();

  return (
    <>
      {/* Debug info */}
      <div 
        data-testid="chord-overlay-debug"
        className="absolute top-2 right-2 text-xs text-white bg-black bg-opacity-75 p-2 rounded z-30"
      >
        <div>Chords: {state.chords.length}</div>
        <div>Current: {state.currentTime.toFixed(1)}s</div>
        <div>Playing: {state.isPlaying ? 'Yes' : 'No'}</div>
        <div>Chord: {currentChord?.name || 'None'}</div>
        <div>Video: {state.videoDimensions.width}x{state.videoDimensions.height}</div>
      </div>
      
      <canvas
        data-testid="chord-overlay-canvas"
        ref={canvasRef}
        className={`absolute top-0 left-0 w-full h-full pointer-events-none z-20 ${className}`}
      />
    </>
  );
};
