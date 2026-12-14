import { FC, useRef, useEffect, useCallback } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';

export type VideoPlayerProps = {
  className?: string;
};

/**
 * VideoPlayer component handles video playback and synchronizes with the application state.
 * It uses a native HTML5 video element with React hooks for lifecycle management.
 */
export const VideoPlayer: FC<VideoPlayerProps> = ({ className = '' }) => {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const attachMedia = useCallback((element: HTMLMediaElement | null) => {
    mediaRef.current = element;
  }, []);
  const {
    state,
    setIsPlaying,
    setCurrentTime,
    completeSeek,
    setDuration,
    setVideoDimensions
  } = useChordMaker();

  const isAudio = !!state.sourceFile && (state.sourceFile.type.startsWith('audio/') ||
    /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(state.sourceFile.name));

  const loopRef = useRef(state.practiceLoop);
  useEffect(() => {
    loopRef.current = state.practiceLoop;
  }, [state.practiceLoop]);

  // Effect to control play/pause based on the isPlaying state
  useEffect(() => {
    const video = mediaRef.current;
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
    const video = mediaRef.current;
    if (!video || !state.videoUrl) return;

    console.log('🎬 Loading video source:', state.videoUrl);
    
    // Set new video source
    video.src = state.videoUrl;
    
    // Load the video explicitly
    video.load();

    // Preserve the playhead when the same recording is mounted in another tab.
    const initialTime = state.seekRequest?.time ?? state.currentTime;

    // Event listeners
    const handleLoadedMetadata = () => {
      console.log('Media metadata loaded:', {
        duration: video.duration,
        readyState: video.readyState,
        networkState: video.networkState
      });
      
      setDuration(video.duration);
      video.currentTime = Math.min(initialTime, video.duration);
      if (state.seekRequest) {
        completeSeek(state.seekRequest, video.currentTime);
      } else {
        setCurrentTime(video.currentTime);
      }

      // Set video dimensions for the overlay
      if (video instanceof HTMLVideoElement && video.videoWidth > 0 && video.videoHeight > 0) {
        console.log('✅ Setting video dimensions:', { width: video.videoWidth, height: video.videoHeight });
        setVideoDimensions({
          width: video.videoWidth,
          height: video.videoHeight,
        });
      } else {
        setVideoDimensions(null);
      }

    };

    const handleLoadedData = () => {
      if (!(video instanceof HTMLVideoElement)) return;
      console.log('Video data loaded:', {
        readyState: video.readyState
      });
      
      // Set dimensions if they weren't set in loadedmetadata
      if (video instanceof HTMLVideoElement && video.videoWidth > 0 && video.videoHeight > 0) {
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

    const activeLoop = () => {
      const loop = loopRef.current;
      if (loop?.enabled && loop.end !== undefined &&
          loop.start >= 0 && loop.start < loop.end && loop.end <= video.duration) {
        return { start: loop.start, end: loop.end };
      }
    };

    const handleTimeUpdate = () => {
      const loop = activeLoop();
      if (loop && !video.paused && !video.seeking &&
          (video.currentTime < loop.start || video.currentTime >= loop.end)) {
        video.currentTime = loop.start;
      }
      setCurrentTime(video.currentTime);
    };

    const handlePlay = () => {
      handleTimeUpdate();
      setIsPlaying(true);
    };

    const handlePause = () => {
      if (!video.ended || !activeLoop()) setIsPlaying(false);
    };

    const handleEnded = () => {
      const loop = activeLoop();
      if (!loop) return;
      video.currentTime = loop.start;
      setCurrentTime(loop.start);
      video.play().catch(() => setIsPlaying(false));
    };

    const handleSeeked = () => {
      setCurrentTime(video.currentTime);
    };

    const handleError = (event: Event) => {
      const videoElement = event.target as HTMLMediaElement;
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
      alert(`Media loading failed. Error: ${videoElement.error?.message || 'Unknown error'}. Please try a different audio or video file.`);
    };

    // Attach event listeners
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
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
      video.removeEventListener('ended', handleEnded);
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
  }, [state.videoUrl, setDuration, setCurrentTime, setIsPlaying, setVideoDimensions, completeSeek]);

  const { seekRequest, duration } = state;
  useEffect(() => {
    const video = mediaRef.current;
    if (!video || !seekRequest || !duration || video.readyState < 1) return;

    video.currentTime = Math.min(seekRequest.time, duration);
    completeSeek(seekRequest, video.currentTime);
  }, [seekRequest, duration, completeSeek]);

  useEffect(() => {
    const video = mediaRef.current;
    if (!video || !state.videoUrl) return;
    const rate = state.playbackRate ?? 1;
    video.preservesPitch = true;
    video.defaultPlaybackRate = rate;
    video.playbackRate = rate;
  }, [state.playbackRate, state.videoUrl]);

  // Effect to handle volume changes
  useEffect(() => {
    const video = mediaRef.current;
    if (!video) return;

    video.volume = state.volume;
  }, [state.volume, state.videoUrl]);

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

  if (isAudio) {
    return <audio data-testid="audio-player" ref={attachMedia} preload="metadata" />;
  }

  return (
    <video
      data-testid="video-player"
      ref={attachMedia}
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
