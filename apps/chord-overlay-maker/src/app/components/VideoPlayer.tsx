import { FC, useRef, useEffect } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

export type VideoPlayerProps = {
  className?: string;
};

/**
 * VideoPlayer component handles video playback and synchronizes with the application state.
 * It uses a native HTML5 video element with React hooks for lifecycle management.
 */
export const VideoPlayer: FC<VideoPlayerProps> = ({ className = '' }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const previousVideoUrlRef = useRef<string | null>(null);
  const {
    state,
    setIsPlaying,
    setCurrentTime,
    setDuration,
    setVideoDimensions
  } = useChordMaker();

  // Effect to control play/pause based on the isPlaying state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !state.videoUrl) return;

    if (state.isPlaying) {
      // Check if video is ready to play
      if (video.readyState >= 3) { // HAVE_FUTURE_DATA or higher
        video.play().catch((error) => {
          console.error('Failed to play video:', error);
          setIsPlaying(false);
        });
      } else {
        // Wait for video to be ready
        const handleCanPlay = () => {
          if (state.isPlaying) {
            video.play().catch((error) => {
              console.error('Failed to play video:', error);
              setIsPlaying(false);
            });
          }
          video.removeEventListener('canplay', handleCanPlay);
        };
        video.addEventListener('canplay', handleCanPlay);
      }
    } else {
      video.pause();
    }
  }, [state.isPlaying, state.videoUrl, setIsPlaying]);

  // Effect to handle video URL changes and attach event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Clean up previous blob URL only if it's different from the current one
    if (previousVideoUrlRef.current &&
        previousVideoUrlRef.current.startsWith('blob:') &&
        previousVideoUrlRef.current !== state.videoUrl) {
      URL.revokeObjectURL(previousVideoUrlRef.current);
    }

    // If no new video URL, just clean up and return
    if (!state.videoUrl) {
      previousVideoUrlRef.current = null;
      return;
    }

    // Pause any current playback before loading new video
    if (!video.paused) {
      video.pause();
    }

    // Reset the video element state
    video.currentTime = 0;
    setIsPlaying(false);

    // Set new video source
    video.src = state.videoUrl;
    previousVideoUrlRef.current = state.videoUrl;

    // Event listeners
    const handleLoadedMetadata = () => {
      console.log('Video loaded metadata successfully:', state.videoUrl);
      setDuration(video.duration);
      setCurrentTime(0);

      // Set video dimensions for the overlay
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        console.log('Video dimensions set:', video.videoWidth, 'x', video.videoHeight);
        setVideoDimensions({
          width: video.videoWidth,
          height: video.videoHeight,
        });
      } else {
        // If dimensions aren't available yet, wait for loadeddata event
        const handleLoadedData = () => {
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            console.log('Video dimensions set (delayed):', video.videoWidth, 'x', video.videoHeight);
            setVideoDimensions({
              width: video.videoWidth,
              height: video.videoHeight,
            });
          }
          video.removeEventListener('loadeddata', handleLoadedData);
        };
        video.addEventListener('loadeddata', handleLoadedData);
      }

      // Set initial volume
      video.volume = state.volume;
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    const handlePlay = () => {
      setIsPlaying(true);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleSeeked = () => {
      setCurrentTime(video.currentTime);
    };

    const handleError = (event: Event) => {
      console.error('Video error:', event);
      setIsPlaying(false);
    };

    // Attach event listeners
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('error', handleError);

    // Cleanup function
    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('error', handleError);
    };
  }, [state.videoUrl, state.volume, setDuration, setCurrentTime, setIsPlaying, setVideoDimensions]);

  // Effect to handle seeking when currentTime changes externally
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !state.videoUrl) return;

    // Only seek if the difference is significant (more than 1 second)
    // This prevents infinite loops from timeupdate events
    if (Math.abs(video.currentTime - state.currentTime) > 1) {
      video.currentTime = state.currentTime;
    }
  }, [state.currentTime, state.videoUrl]);

  // Effect to handle volume changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = state.volume;
  }, [state.volume]);

  // Cleanup effect for component unmount
  useEffect(() => {
    return () => {
      // Don't cleanup the current blob URL on unmount - it might be needed when remounting
      // Only cleanup if we're actually changing to a different video
      // The cleanup will happen in the next effect when a new video is loaded
    };
  }, []); // Empty dependency array - only run on unmount

  if (!state.videoUrl) {
    return (
      <div
        data-testid="video-placeholder"
        className={`absolute inset-0 bg-gray-100 rounded-lg flex items-center justify-center w-full h-full ${className}`}
        style={{ minHeight: 0 }}
      >
        <div className="text-center text-gray-500">
          <div className="mb-4">
            <svg
              className="mx-auto h-16 w-16 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </div>
          <p className="text-lg font-medium">No Video Selected</p>
          <p className="text-sm">Please select a video file to start</p>
        </div>
      </div>
    );
  }

  return (
    <video
      data-testid="video-player"
      ref={videoRef}
      className={`w-full h-auto block ${className}`}
      controls={false} // We'll implement custom controls later
      playsInline
      preload="metadata"
      onContextMenu={(e) => e.preventDefault()} // Disable right-click menu
    >
      Your browser does not support the video tag.
    </video>
  );
};
