import { FC, ChangeEvent } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { formatTime } from '../utils/time';

export type PlaybackControlsProps = {
  className?: string;
};

/**
 * PlaybackControls component provides user interface controls for video playback,
 * including play/pause, seek bar, time display, and volume control.
 */
export const PlaybackControls: FC<PlaybackControlsProps> = ({ className = '' }) => {
  const { state, setIsPlaying, setCurrentTime, setVolume } = useChordMaker();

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
    setCurrentTime(newTime);
  };

  /**
   * Handles volume control change
   */
  const handleVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(event.target.value);
    setVolume(newVolume);
  };

  if (!state.videoUrl) {
    return null; // Don't show controls if no video is loaded
  }

  return (
    <div 
      data-testid="playback-controls"
      className={`bg-white rounded-lg shadow-md p-4 ${className}`}
    >
      <div className="flex items-center space-x-4">
        {/* Play/Pause Button */}
        <button
          data-testid="play-pause-button"
          onClick={handlePlayPauseClick}
          className="flex items-center justify-center w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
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
          className="text-sm text-gray-600 font-mono min-w-[3rem]"
        >
          {formatTime(state.currentTime)}
        </div>

        {/* Seek Bar */}
        <div className="flex-1 px-2">
          <input
            data-testid="seek-bar"
            type="range"
            min="0"
            max={state.duration || 0}
            step="0.1"
            value={state.currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
            style={{
              background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${
                (state.currentTime / (state.duration || 1)) * 100
              }%, #E5E7EB ${
                (state.currentTime / (state.duration || 1)) * 100
              }%, #E5E7EB 100%)`,
            }}
          />
        </div>

        {/* Total Duration */}
        <div className="text-sm text-gray-600 font-mono min-w-[3rem]">
          {formatTime(state.duration)}
        </div>

        {/* Volume Control */}
        <div className="flex items-center space-x-2 min-w-[8rem]">
          {/* Volume Icon */}
          <div className="text-gray-600">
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
            className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
            style={{
              background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${
                state.volume * 100
              }%, #E5E7EB ${state.volume * 100}%, #E5E7EB 100%)`,
            }}
            aria-label="Volume"
          />

          {/* Volume Percentage */}
          <div className="text-xs text-gray-500 min-w-[2.5rem]">
            {Math.round(state.volume * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
};
