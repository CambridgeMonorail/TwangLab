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
    if (!video || !state.videoUrl) return;

    console.log('🎬 Loading video source:', state.videoUrl);
    
    // Set new video source
    video.src = state.videoUrl;
    
    // Load the video explicitly
    video.load();

    // Event listeners
    const handleLoadedMetadata = () => {
      console.log('Video metadata loaded:', {
        duration: video.duration,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
        networkState: video.networkState
      });
      
      setDuration(video.duration);
      setCurrentTime(0);

      // Set video dimensions for the overlay
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        console.log('✅ Setting video dimensions:', { width: video.videoWidth, height: video.videoHeight });
        setVideoDimensions({
          width: video.videoWidth,
          height: video.videoHeight,
        });
      } else {
        console.warn('⚠️ Video dimensions not available in loadedmetadata, waiting for loadeddata...');
      }

      // Set initial volume
      video.volume = state.volume;
    };

    const handleLoadedData = () => {
      console.log('Video data loaded:', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState
      });
      
      // Set dimensions if they weren't set in loadedmetadata
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        console.log('✅ Setting video dimensions from loadeddata:', { width: video.videoWidth, height: video.videoHeight });
        setVideoDimensions({
          width: video.videoWidth,
          height: video.videoHeight,
        });
      } else {
        console.error('❌ Video dimensions still not available after loadeddata event');
        // Fallback: set default dimensions
        console.log('Setting fallback dimensions');
        setVideoDimensions({ width: 1920, height: 1080 });
      }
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
      const videoElement = event.target as HTMLVideoElement;
      console.error('❌ Video error occurred:', {
        error: videoElement.error,
        networkState: videoElement.networkState,
        readyState: videoElement.readyState,
        src: videoElement.src,
        errorCode: videoElement.error?.code,
        errorMessage: videoElement.error?.message
      });
      
      // Reset states on error
      setIsPlaying(false);
      setVideoDimensions(null);
      setDuration(0);
      setCurrentTime(0);
      
      // Show user-friendly error message
      alert(`Video loading failed. Error: ${videoElement.error?.message || 'Unknown error'}. Please try a different video file.`);
    };

    // Attach event listeners
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('error', handleError);
    
    // Additional debugging events
    video.addEventListener('loadstart', () => console.log('🔄 Video load started'));
    video.addEventListener('canplay', () => console.log('✅ Video can start playing'));
    video.addEventListener('canplaythrough', () => console.log('✅ Video can play through'));
    video.addEventListener('progress', () => console.log('📊 Video loading progress'));
    video.addEventListener('stalled', () => console.warn('⚠️ Video loading stalled'));
    video.addEventListener('waiting', () => console.warn('⏳ Video waiting for data'));

    // Cleanup function
    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('error', handleError);
      
      // Remove debug event listeners
      video.removeEventListener('loadstart', () => console.log('🔄 Video load started'));
      video.removeEventListener('canplay', () => console.log('✅ Video can start playing'));
      video.removeEventListener('canplaythrough', () => console.log('✅ Video can play through'));
      video.removeEventListener('progress', () => console.log('📊 Video loading progress'));
      video.removeEventListener('stalled', () => console.warn('⚠️ Video loading stalled'));
      video.removeEventListener('waiting', () => console.warn('⏳ Video waiting for data'));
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
