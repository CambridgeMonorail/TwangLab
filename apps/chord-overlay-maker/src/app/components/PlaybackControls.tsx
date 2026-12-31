import { PLAYBACK_RATES } from '../constants';
import { usePlaybackTime } from '../context/playbackClock';
import { FC, ChangeEvent } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { formatTime } from '../utils/time';
import { PracticeSaveStatus } from './PracticeSaveStatus';

export type PlaybackControlsProps = {
  className?: string;
  allowDiagrams?: boolean;
};

/**
 * PlaybackControls component provides user interface controls for video playback,
 * including play/pause, seek bar, time display, and volume control.
 */
export const PlaybackControls: FC<PlaybackControlsProps> = ({ className = '', allowDiagrams = true }) => {
  const { state, clock, setIsPlaying, seekTo, setVolume, setShowDiagrams, setPlaybackRate } = useChordMaker();
  const currentTime = usePlaybackTime(clock);
  const loop = state.duration > 0 ? state.practiceLoop : undefined;
  const position = (time: number) => Math.min(100, 100 * time / state.duration) + '%';

  /**
   * Handles play/pause button click
   */
  const handlePlayPauseClick = () => {
    setIsPlaying(!state.isPlaying);
  };

  /**
   * Handles seek bar change
   */
  const handleSeek = (event: ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(event.target.value);
    seekTo(newTime);
  };

  /**
   * Handles volume control change
   */
  const handleVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(event.target.value);
    setVolume(newVolume);
  };

  /**
   * Handles diagram toggle
   */
  const handleDiagramToggle = () => {
    setShowDiagrams(!state.diagramSettings.showDiagrams);
  };

  if (!state.videoUrl && state.chords.length === 0) {
    return null; // Don't show controls if no video is loaded and no chords available
  }

  return (
    <div
      data-testid="playback-controls"
      className={`w-full rounded-lg p-4 ${className}`}
      style={{
        background: 'rgba(15, 23, 42, 0.95)', // Dark navy background to match the app theme
        color: '#f8fafc', // Light text color
        backdropFilter: 'blur(8px)',
        border: '1px solid rgba(251, 191, 36, 0.2)', // Subtle golden border
      }}
    >
      <div className="flex flex-wrap items-center gap-4">
        {/* Video controls - only show when video is loaded */}
        {state.videoUrl && (
          <>
            {/* Play/Pause Button */}
            <button
              data-testid="play-pause-button"
              onClick={handlePlayPauseClick}
              className="flex items-center justify-center w-12 h-12 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2"
              style={{
                background: '#fbbf24', // Golden background to match chord highlights
                color: '#1e293b', // Dark text for contrast
                boxShadow: '0 4px 12px rgba(251, 191, 36, 0.3)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f59e0b';
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#fbbf24';
                e.currentTarget.style.transform = 'scale(1)';
              }}
              aria-label={state.isPlaying ? 'Pause' : 'Play'}
            >
              {state.isPlaying ? (
                // Pause icon
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                // Play icon
                <svg className="w-6 h-6 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            {/* Current Time */}
            <div
              data-testid="current-time"
              className="text-sm font-mono min-w-[3rem]"
              style={{ color: '#fbbf24' }} // Golden color to match theme
            >
              {formatTime(currentTime)}
            </div>

            {/* Seek Bar */}
            <div className="relative flex-1 px-2">
              {loop && <div aria-hidden="true" className="pointer-events-none absolute inset-x-4 inset-y-0 text-xs font-bold text-brand-gold">
                {loop.end !== undefined && <span data-testid="loop-range" className="absolute top-1/2 h-5 -translate-y-1/2 rounded-sm bg-brand-gold"
                  style={{ left: position(loop.start), right: position(state.duration - loop.end), opacity: loop.enabled ? 0.35 : 0.15 }} />}
                <span data-testid="loop-start" className="absolute -top-2 flex -translate-x-1/2 flex-col items-center leading-3"
                  style={{ left: position(loop.start) }}>A<span className="h-2 w-0.5 bg-brand-gold" /></span>
                {loop.end !== undefined && <span data-testid="loop-end" className="absolute -bottom-2 flex -translate-x-1/2 flex-col items-center leading-3"
                  style={{ left: position(loop.end) }}><span className="h-2 w-0.5 bg-brand-gold" />B</span>}
              </div>}
              <input
                data-testid="seek-bar"
                aria-label="Seek recording"
                aria-valuetext={formatTime(currentTime) + (loop ? ' · A ' + loop.start + 's' +
                  (loop.end === undefined ? '' : ' · B ' + loop.end + 's') : '')}
                disabled={!state.duration}
                type="range"
                min="0"
                max={state.duration || 0}
                step="0.1"
                value={currentTime}
                onChange={handleSeek}
                className="relative block w-full h-8 cursor-pointer accent-primary focus-visible:ring-2"
              />
            </div>

            {/* Total Duration */}
            <div className="text-sm font-mono min-w-[3rem]" style={{ color: '#fbbf24' }}>
              {formatTime(state.duration)}
            </div>

            {/* Volume Control */}
            <div className="flex items-center space-x-2 min-w-[8rem]">
              {/* Volume Icon */}
              <div style={{ color: '#cbd5e1' }}>
                {state.volume === 0 ? (
                  // Muted icon
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
                  </svg>
                ) : state.volume < 0.5 ? (
                  // Low volume icon
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/>
                  </svg>
                ) : (
                  // High volume icon
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                  </svg>
                )}
              </div>

              {/* Volume Slider */}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={state.volume}
                onChange={handleVolumeChange}
                className="flex-1 h-7 cursor-pointer accent-primary focus-visible:ring-2"
                aria-label="Volume"
              />

              {/* Volume Percentage */}
              <div className="text-xs min-w-[2.5rem]" style={{ color: '#cbd5e1' }}>
                {Math.round(state.volume * 100)}%
              </div>
            </div>
          </>
        )}

        {state.videoUrl && (
          <div>
            <label className="flex items-center gap-2 text-sm">
              Speed
              <select
                className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
                value={state.playbackRate ?? 1}
                onChange={event => setPlaybackRate(Number(event.target.value))}
              >
                {PLAYBACK_RATES.map(rate => <option key={rate} value={rate}>{rate * 100}%</option>)}
              </select>
            </label>
            <PracticeSaveStatus label="Speed" status={state.songSaves?.speed?.status}
              retry={() => setPlaybackRate(state.playbackRate ?? 1)} />
          </div>
        )}

        {/* Chord controls - show when chords are available */}
        {allowDiagrams && state.chords.length > 0 && (
          <>
            {/* Add spacing if video controls are also shown */}
            {state.videoUrl && <div className="h-8" style={{ borderLeft: '1px solid rgba(251, 191, 36, 0.3)' }} />}
            
            {/* Chord Diagram Toggle */}
            <button
              data-testid="diagram-toggle-button"
              onClick={handleDiagramToggle}
              className="flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:ring-offset-2"
              style={{
                background: state.diagramSettings.showDiagrams 
                  ? '#fbbf24' 
                  : 'rgba(251, 191, 36, 0.2)',
                color: state.diagramSettings.showDiagrams 
                  ? '#1e293b' 
                  : '#fbbf24',
                transform: state.diagramSettings.showDiagrams ? 'scale(1.05)' : 'scale(1)',
                boxShadow: state.diagramSettings.showDiagrams 
                  ? '0 4px 12px rgba(251, 191, 36, 0.3)' 
                  : 'none',
              }}
              onMouseEnter={(e) => {
                if (!state.diagramSettings.showDiagrams) {
                  e.currentTarget.style.background = 'rgba(251, 191, 36, 0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (!state.diagramSettings.showDiagrams) {
                  e.currentTarget.style.background = 'rgba(251, 191, 36, 0.2)';
                }
              }}
              aria-label={state.diagramSettings.showDiagrams ? 'Hide chord diagrams' : 'Show chord diagrams'}
              title={state.diagramSettings.showDiagrams ? 'Hide chord diagrams' : 'Show chord diagrams'}
            >
              {/* Guitar/Chord diagram icon */}
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C11.45 2 11 2.45 11 3V5H8C7.45 5 7 5.45 7 6S7.45 7 8 7H11V9H8C7.45 9 7 9.45 7 10S7.45 11 8 11H11V13H8C7.45 13 7 13.45 7 14S7.45 15 8 15H11V17H8C7.45 17 7 17.45 7 18S7.45 19 8 19H11V21C11 21.55 11.45 22 12 22S13 21.55 13 21V19H16C16.55 19 17 18.55 17 18S16.55 17 16 17H13V15H16C16.55 15 17 14.55 17 14S16.55 13 16 13H13V11H16C16.55 11 17 10.55 17 10S16.55 9 16 9H13V7H16C16.55 7 17 6.55 17 6S16.55 5 16 5H13V3C13 2.45 12.55 2 12 2Z"/>
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
