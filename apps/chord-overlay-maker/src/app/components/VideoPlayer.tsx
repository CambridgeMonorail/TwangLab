import { attachMix, type PracticeMix } from '../utils/practiceMix';
import { FC, useRef, useEffect, useCallback } from 'react';
import { watchMediaFrames } from '../utils/mediaFrames';
import { loopWrapEvent } from '../utils/beatLoop';
import { useChordMaker } from '../context/ChordMakerContext';

import type { PracticeLoop } from '../types/state';

export type VideoPlayerProps = {
  mix?: PracticeMix;
  loopOverride?: PracticeLoop;
  className?: string;
  onMediaChange: (element: HTMLMediaElement | null) => void;
};

/**
 * VideoPlayer component handles video playback and synchronizes with the application state.
 * It uses a native HTML5 video element with React hooks for lifecycle management.
 */
export const VideoPlayer: FC<VideoPlayerProps> = ({ className = '', mix, loopOverride, onMediaChange }) => {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const metadataHandled = useRef(false);
  const attachMedia = useCallback((element: HTMLMediaElement | null) => {
    mediaRef.current = element;
    onMediaChange(element);
  }, [onMediaChange]);
  const {
    state,
    setIsPlaying,
    clock,
    completeSeek,
    setDuration,
    setVideoDimensions
  } = useChordMaker();

  const isAudio = !!state.sourceFile && (state.sourceFile.type.startsWith('audio/') ||
    /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(state.sourceFile.name));

  const loop = loopOverride ?? state.practiceLoop;
  const loopRef = useRef(loop);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  // Effect to handle video URL changes and attach event listeners
  useEffect(() => {
    const video = mediaRef.current;
    if (!video || !state.videoUrl) return;

    // Local files must be seekable before the first play gesture.
    metadataHandled.current = false;
    if (mix) attachMix(mix, video);
    video.src = mix?.url ?? state.videoUrl;
    video.load();

    const initialTime = clock.read();
    const updateDimensions = () => {
      setVideoDimensions(video instanceof HTMLVideoElement && video.videoWidth && video.videoHeight
        ? { width: video.videoWidth, height: video.videoHeight }
        : null);
    };

    const handleLoadedMetadata = () => {
      metadataHandled.current = true;
      setDuration(video.duration);
      const time = Math.min(initialTime, video.duration);
      if (time !== video.currentTime) video.currentTime = time;
      clock.publish(video.currentTime);
      updateDimensions();
    };

    const activeLoop = () => {
      const loop = loopRef.current;
      if (loop?.enabled && loop.end !== undefined &&
          loop.start >= 0 && loop.start < loop.end && loop.end <= video.duration) {
        return { start: loop.start, end: loop.end };
      }
      return undefined;
    };

    const restartLoop = (start: number) => {
      video.currentTime = start;
      video.dispatchEvent(new Event(loopWrapEvent));
    };

    const handleTimeUpdate = (event: Event) => {
      const loop = activeLoop();
      if (loop && !video.paused && !video.seeking &&
          (video.currentTime < loop.start || video.currentTime >= loop.end)) {
        // Starting playback outside the range is an initial cue, not a completed pass.
        if (event.type === 'timeupdate' && video.currentTime >= loop.end) restartLoop(loop.start);
        else video.currentTime = loop.start;
      }
      clock.publish(video.currentTime);
    };

    const handlePlay = (event: Event) => {
      handleTimeUpdate(event);
      setIsPlaying(true);
    };

    const handlePause = () => {
      if (!video.ended || !activeLoop()) setIsPlaying(false);
    };

    const handleEnded = () => {
      const loop = activeLoop();
      if (!loop) return;
      restartLoop(loop.start);
      clock.publish(loop.start);
      video.play().catch(() => setIsPlaying(false));
    };

    const handleSeeked = () => {
      clock.publish(video.currentTime);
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
      clock.publish(0);
      
      // Show user-friendly error message
      alert(`Media loading failed. Error: ${videoElement.error?.message || 'Unknown error'}. Please try a different audio or video file.`);
    };

    // Native timeupdate can trail the end by a quarter second. Check the
    // boundary on presentation frames too, using the same wrap event.
    const stopFrames = watchMediaFrames(video, time => {
      const loop = activeLoop();
      if (loop && !video.paused && !video.seeking && time >= loop.end) {
        restartLoop(loop.start);
        clock.publish(loop.start);
      }
    });

    // Attach event listeners
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('resize', updateDimensions);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('error', handleError);
    
    // Cleanup function
    return () => {
      stopFrames();
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('resize', updateDimensions);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('error', handleError);
    };
  }, [mix, state.videoUrl, setDuration, clock, setIsPlaying, setVideoDimensions]);

  // Effect to control play/pause based on the isPlaying state
  useEffect(() => {
    const video = mediaRef.current;
    if (!video || !state.videoUrl) return;

    if (!state.isPlaying) {
      video.pause();
      return;
    }

    if (video.paused) {
      video.play().catch((error) => {
        // A pause or subsequent load can interrupt a pending play request.
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('Failed to play video:', error);
        setIsPlaying(false);
      });
    }
  }, [state.isPlaying, state.videoUrl, setIsPlaying]);

  const { seekRequest } = state;
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !seekRequest) return;

    const seek = () => {
      const target = Math.min(seekRequest.time, media.duration);
      if (media.currentTime !== target) media.currentTime = target;
      clock.publish(media.currentTime);
      completeSeek(seekRequest);
    };

    // readyState can advance before loadedmetadata restores the tab position.
    // Apply the latest seek after that restoration so it always wins.
    if (metadataHandled.current) {
      seek();
      return;
    }
    media.addEventListener('loadedmetadata', seek, { once: true });
    return () => media.removeEventListener('loadedmetadata', seek);
  }, [seekRequest, state.videoUrl, clock, completeSeek]);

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
    return <audio data-testid="audio-player" ref={attachMedia} preload="auto" />;
  }

  return (
    <video
      data-testid="video-player"
      ref={attachMedia}
      className={`w-full h-auto block ${className}`}
      controls={false} // We'll implement custom controls later
      playsInline
      preload="auto"
      onContextMenu={(e) => e.preventDefault()} // Disable right-click menu
    >
      Your browser does not support the video tag.
    </video>
  );
};
