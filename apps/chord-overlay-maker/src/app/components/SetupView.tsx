import { FC, ChangeEvent, useEffect, useRef, useState } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { Button } from '@chord-overlay-maker/ui';
import { Chord, SongMetadata } from '../types';
import { hasVideoExtension, getVideoFileAcceptString } from '../utils/chord-detection-integration';
import { extractPCMForChordDetection } from '../utils/audio-processing';
import { ChordWorkerMessage, ChordWorkerResult, ChordResult } from '../types/chord-detection';

export const SetupView: FC = () => {
  const { state, setVideoUrl, setChords, setMetadata, setActiveTab } = useChordMaker();
  const autoNavigationTriggeredRef = useRef(false);
  const previousFilesStateRef = useRef({ hasVideo: false, hasChords: false });
  const [hasFlipped, setHasFlipped] = useState(false);
  
  // Chord detection state
  const [isDetectingChords, setIsDetectingChords] = useState(false);
  const [detectionProgress, setDetectionProgress] = useState(0);
  const [detectionStatus, setDetectionStatus] = useState<string>('');

  // Check if both files are present
  const bothFilesPresent = !!state.videoUrl && state.chords.length > 0;

  // Auto-switch to playback tab when both files are loaded, but only once per file loading session
  // and only if user is currently on the setup tab
  useEffect(() => {
    const hasVideo = !!state.videoUrl;
    const hasChords = state.chords.length > 0;
    const hadPreviousFiles = previousFilesStateRef.current.hasVideo && previousFilesStateRef.current.hasChords;
    const isOnSetupTab = state.activeTab === 'setup';
    
    console.log('🔄 Auto-navigation check:', {
      hasVideo,
      hasChords,
      hadPreviousFiles,
      isOnSetupTab,
      autoNavigationTriggered: autoNavigationTriggeredRef.current
    });

    // Trigger flip animation when both files are present for the first time
    if (hasVideo && hasChords && !hasFlipped) {
      setHasFlipped(true);
    }

    // Reset flip animation if files were cleared
    if (!hasVideo || !hasChords) {
      if (hadPreviousFiles) {
        console.log('🔄 Files cleared, resetting auto-navigation flag and flip state');
        autoNavigationTriggeredRef.current = false;
        setHasFlipped(false);
      }
    }
    
    // Only auto-navigate if:
    // 1. We have both files
    // 2. Haven't already auto-navigated for this session
    // 3. User is currently on the setup tab (not manually navigated away)
    if (hasVideo && hasChords && !autoNavigationTriggeredRef.current && isOnSetupTab) {
      console.log('✅ Auto-navigating to playback tab');
      autoNavigationTriggeredRef.current = true;
      
      // Use setTimeout to avoid direct state update during render
      // In test environment, run immediately to avoid timer issues
      const delay = typeof process !== 'undefined' && process.env.NODE_ENV === 'test' ? 0 : 500;
      const timer = setTimeout(() => {
        setActiveTab('playback');
      }, delay);
      
      // Update previous state
      previousFilesStateRef.current = { hasVideo, hasChords };
      
      return () => clearTimeout(timer);
    }

    // Update previous state
    previousFilesStateRef.current = { hasVideo, hasChords };
    
    return undefined;
  }, [state.videoUrl, state.chords.length, state.activeTab, setActiveTab, hasFlipped]);

  const detectChordsFromVideo = async (file: File): Promise<void> => {
    setIsDetectingChords(true);
    setDetectionProgress(0);
    setDetectionStatus('Starting chord detection...');
    
    try {
      // Step 1: Extract audio from video file
      setDetectionStatus('Extracting audio from video...');
      setDetectionProgress(20);
      
      const audioData = await extractPCMForChordDetection(file);
      
      // Step 2: Initialize worker
      setDetectionStatus('Initializing chord detection engine...');
      setDetectionProgress(40);
      
      const worker = new Worker(new URL('../workers/chord-worker.ts', import.meta.url), { type: 'module' });
      
      // Step 3: Send audio data to worker
      setDetectionStatus('Analyzing audio for chord patterns...');
      setDetectionProgress(60);
      
      const workerPromise = new Promise<ChordWorkerResult>((resolve, reject) => {
        worker.onmessage = (event) => {
          const result = event.data as ChordWorkerResult;
          if (Array.isArray(result)) {
            // Success: result is an array of ChordResult objects
            resolve(result);
          } else if ('error' in result) {
            // Error: result has an error property
            reject(new Error(result.error || 'Chord detection failed'));
          } else {
            // Unknown format
            reject(new Error('Unexpected worker response format'));
          }
        };
        
        worker.onerror = (error) => {
          reject(error);
        };
      });
      
      const message: ChordWorkerMessage = {
        pcm: audioData.pcm,
        sampleRate: audioData.sampleRate
      };
      
      worker.postMessage(message);
      
      // Step 4: Process results
      setDetectionStatus('Processing detected chords...');
      setDetectionProgress(80);
      
      const result = await workerPromise;
      worker.terminate();
      
      // Step 5: Convert to app format and set chords
      setDetectionStatus('Finalizing chord data...');
      setDetectionProgress(90);
      
      // Result is already an array of ChordResult objects with name and time properties
      const chords: Chord[] = (result as ChordResult[]).map(chord => ({
        name: chord.name,
        time: chord.time
      }));
      
      // Sort by time to ensure proper ordering
      chords.sort((a, b) => a.time - b.time);
      
      setChords(chords);
      
      // Set basic metadata from file
      const basicMetadata: SongMetadata = {
        songName: file.name.replace(/\.[^/.]+$/, '') // Remove file extension
      };
      setMetadata(basicMetadata);
      
      setDetectionStatus(`Successfully detected ${chords.length} chords!`);
      setDetectionProgress(100);
      
      console.log('✅ Chord detection completed:', {
        chordCount: chords.length,
        chords: chords.slice(0, 5), // Log first 5 chords
        metadata: basicMetadata
      });
      
    } catch (error) {
      console.error('❌ Chord detection failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setDetectionStatus(`Detection failed: ${errorMessage}`);
      alert(`Chord detection failed: ${errorMessage}`);
    } finally {
      // Reset detection state after a delay to show final status
      setTimeout(() => {
        setIsDetectingChords(false);
        setDetectionProgress(0);
        setDetectionStatus('');
      }, 2000);
    }
  };

  const handleVideoFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    
    console.log('📁 Selected song file:', {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified
    });
    
    // VALIDATION: Check if it's a video or audio file (NOT JSON - that goes in the chord data input)
    const isVideoFile = file.type.startsWith('video/') || hasVideoExtension(file.name);
    const isAudioFile = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name);
    
    if (!isVideoFile && !isAudioFile) {
      alert('Please select a valid video or audio file. Supported formats: MP4, WebM, MOV, MP3, WAV, OGG, etc.');
      return;
    }
    
    // Warn about potentially unsupported video formats
    const supportedVideoTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/mov', 'video/quicktime'];
    if (isVideoFile && !supportedVideoTypes.includes(file.type) && file.type !== '') {
      console.warn('⚠️ Video format may not be fully supported:', file.type);
      alert(`Warning: The video format "${file.type}" may not be fully supported. MP4 files work best for compatibility.`);
    }
    
    try {
      // CLEANUP: Remove previous blob URL if it exists
      if (state.videoUrl && state.videoUrl.startsWith('blob:')) {
        console.log('🗑️ Cleaning up previous video blob URL');
        URL.revokeObjectURL(state.videoUrl);
      }
      
      // CREATE: URL for video/audio playback
      const videoUrl = URL.createObjectURL(file);
      console.log('✅ Created song file URL:', videoUrl);
      setVideoUrl(videoUrl);
      
      // AUTO-DETECT: Only trigger automatic chord detection if user hasn't uploaded their own chord data
      // This respects user's preference to provide their own chord data
      if (state.chords.length === 0) {
        console.log('🎵 Starting automatic chord detection for uploaded song (no existing chord data)');
        await detectChordsFromVideo(file);
      } else {
        console.log('⏭️ Skipping automatic chord detection - user has already uploaded chord data');
      }
      
    } catch (error) {
      console.error('❌ Error processing song file:', error);
      alert('Failed to load song file. Please try a different file.');
    }
  };

  const handleChordDataFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    
    // VALIDATION: Only accept JSON files for chord data
    const isJsonFile = file.name.endsWith('.json') || file.type === 'application/json';
    if (!isJsonFile) {
      alert('Please select a valid JSON (.json) file.');
      return;
    }
    
    // OVERRIDE: Manual chord data upload overrides any auto-detected chords
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) {
        alert('Failed to read file content.');
        return;
      }
      try {
        const result = parseJsonChordData(content);
        console.log('🎵 Parsed chord data from JSON file:', result);
        // This replaces any auto-detected chords with the manually uploaded ones
        setChords(result.chords);
        console.log('📊 Setting metadata from JSON file:', result.metadata);
        setMetadata(result.metadata || null);
      } catch (error) {
        console.error('Error parsing chord data:', error);
        alert(`Failed to parse chord data: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };
    reader.onerror = () => {
      alert('Failed to read the file.');
    };
    reader.readAsText(file);
  };

  const validateMetadata = (metadata: unknown): SongMetadata => {
    if (!metadata || typeof metadata !== 'object') {
      throw new Error('Metadata must be an object');
    }
    const meta = metadata as Record<string, unknown>;
    const validated: SongMetadata = {};
    if (meta.songName !== undefined) {
      if (typeof meta.songName !== 'string') {
        throw new Error('songName must be a string');
      }
      if (meta.songName.length > 100) {
        throw new Error('songName must be 100 characters or less');
      }
      validated.songName = meta.songName;
    }
    if (meta.bandName !== undefined) {
      if (typeof meta.bandName !== 'string') {
        throw new Error('bandName must be a string');
      }
      if (meta.bandName.length > 100) {
        throw new Error('bandName must be 100 characters or less');
      }
      validated.bandName = meta.bandName;
    }
    if (meta.key !== undefined) {
      if (typeof meta.key !== 'string') {
        throw new Error('key must be a string');
      }
      const keyPattern = /^[A-G][#b]?\s*(major|minor|m)?$/i;
      if (!keyPattern.test(meta.key.trim())) {
        throw new Error('key must be a valid musical key (e.g., "C", "Am", "G major")');
      }
      validated.key = meta.key;
    }
    if (meta.bpm !== undefined) {
      if (typeof meta.bpm !== 'number') {
        throw new Error('bpm must be a number');
      }
      if (meta.bpm < 60 || meta.bpm > 200) {
        throw new Error('bpm must be between 60 and 200');
      }
      validated.bpm = meta.bpm;
    }
    if (meta.genre !== undefined) {
      if (typeof meta.genre !== 'string') {
        throw new Error('genre must be a string');
      }
      if (meta.genre.length > 50) {
        throw new Error('genre must be 50 characters or less');
      }
      validated.genre = meta.genre;
    }
    return validated;
  };

  const parseJsonChordData = (content: string): { chords: Chord[]; metadata?: SongMetadata } => {
    try {
      console.log('🔍 Raw file content (first 500 chars):', content.substring(0, 500));
      const jsonData = JSON.parse(content);
      if (Array.isArray(jsonData)) {
        return { chords: parseChordArray(jsonData) };
      }
      if (jsonData && typeof jsonData === 'object') {
        let chords: Chord[];
        let metadata: SongMetadata | undefined;
        if (jsonData.metadata && jsonData.chords) {
          if (!Array.isArray(jsonData.chords)) {
            throw new Error('Enhanced format with metadata must contain a "chords" array');
          }
          console.log('🔍 Raw metadata from JSON:', jsonData.metadata);
          metadata = validateMetadata(jsonData.metadata);
          console.log('✅ Validated metadata:', metadata);
          chords = parseChordArray(jsonData.chords);
        }
        else if (jsonData.chords) {
          if (!Array.isArray(jsonData.chords)) {
            throw new Error('Enhanced format must contain a "chords" array');
          }
          const { chords: chordsArray, ...rootMetadata } = jsonData;
          if (Object.keys(rootMetadata).length > 0) {
            metadata = validateMetadata(rootMetadata);
          }
          chords = parseChordArray(chordsArray);
        }
        else {
          throw new Error('Object format must contain a "chords" property');
        }
        return { chords, metadata };
      }
      throw new Error('JSON file must contain either an array of chord objects or an object with "chords" property');
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON format. Please check your file syntax.');
      }
      throw error;
    }
  };

  const parseChordArray = (chordArray: unknown[]): Chord[] => {
    const chords: Chord[] = chordArray.map((item, index) => {
      if (typeof item !== 'object' || item === null) {
        throw new Error(`Invalid chord object at index ${index}`);
      }
      const chordItem = item as Record<string, unknown>;
      if (typeof chordItem.name !== 'string' || typeof chordItem.time !== 'number') {
        throw new Error(`Invalid chord format at index ${index}. Expected: {name: string, time: number}`);
      }
      return {
        name: chordItem.name,
        time: chordItem.time
      };
    });
    return chords.sort((a, b) => a.time - b.time);
  };

  return (
    <div
      data-testid="file-inputs"
      className={`twang-panel rounded-2xl shadow-lg space-y-10 transition-all duration-600 ease-rubber ${
        bothFilesPresent && hasFlipped ? 'animate-card-flip' : ''
      }`}
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-display font-bold text-foreground mb-4">
          Pick Your Tune & Let's TwangerWang!
        </h2>
        <p className="text-muted-foreground font-sans text-lg max-w-2xl mx-auto">
          Upload your song file to play along with - TwangerWang will try to automatically detect chords (currently using demo data), or you can upload your own chord chart.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chord Data Input - First to encourage upload before auto-detection */}
        <div className="space-y-6 flex flex-col" data-testid="chord-data-section">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-neon-magenta rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-off-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <label htmlFor="chord-input" className="text-xl font-display font-semibold text-foreground">
              Chord Data (Optional)
            </label>
          </div>

          <div className="relative group flex-1 flex flex-col">
            <input
              id="chord-input"
              data-testid="chord-data-input"
              type="file"
              accept=".json,application/json"
              onChange={handleChordDataFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="twang-upload-card rounded-xl flex-1 flex flex-col justify-between">
              <div>
                <div className="mb-6">
                  <svg className="mx-auto h-16 w-16 text-muted-foreground group-hover:text-neon-magenta transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="text-muted-foreground font-display font-medium mb-2 text-lg">
                  {state.chords.length > 0 ? `${state.chords.length} chords loaded` : 'Got your own chord chart? Upload it first to skip auto-detection!'}
                </p>
                <p className="text-sm text-muted-foreground font-sans mb-3">
                  JSON file with chord timing data and optional metadata (overrides auto-detection)
                </p>
              </div>
              <p className="text-xs text-muted-foreground italic font-sans">
                <span role="img" aria-label="lightbulb">💡</span> Optional: Upload first to avoid auto-detection, or let TwangerWang detect chords automatically!
              </p>
            </div>
          </div>

          {state.chords.length > 0 && (
            <div className="flex items-center space-x-2 p-3 bg-electric-lime/20 border border-electric-lime rounded-lg">
              <svg className="w-5 h-5 text-electric-lime" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-display font-medium text-foreground">
                {state.chords.length} chord{state.chords.length !== 1 ? 's' : ''} ready - That's TwangerWang!
              </p>
            </div>
          )}
        </div>

        {/* Song File Input - Second to trigger auto-detection after user has chance to upload chord data */}
        <div className="space-y-6 flex flex-col" data-testid="song-file-section">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-neon-magenta rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-off-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <label htmlFor="video-input" className="text-xl font-display font-semibold text-foreground">
              Song File (Audio/Video)
            </label>
          </div>

          <div className="relative group flex-1 flex flex-col">
            <input
              id="video-input"
              data-testid="song-file-input"
              type="file"
              accept={getVideoFileAcceptString()}
              onChange={handleVideoFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="twang-upload-card rounded-xl flex-1 flex flex-col justify-between">
              <div>
                <div className="mb-6">
                  <svg className="mx-auto h-16 w-16 text-muted-foreground group-hover:text-neon-magenta transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <p className="text-muted-foreground font-display font-medium mb-2 text-lg">
                  {isDetectingChords 
                    ? 'Analyzing your song for chords...' 
                    : state.videoUrl 
                      ? 'Song file loaded - demo chords generated automatically' 
                      : 'Upload your song file and TwangerWang will try to detect chords automatically (demo mode)'}
                </p>
                <p className="text-sm text-muted-foreground font-sans mb-3">
                  {isDetectingChords 
                    ? `${detectionStatus} (${detectionProgress}%)`
                    : 'MP4, WebM, MOV videos or MP3, WAV, OGG audio files'}
                </p>
              </div>
              <p className="text-xs text-muted-foreground italic font-sans">
                <span role="img" aria-label="musical note">🎵</span> Upload your favorite song to get started!
              </p>
            </div>
          </div>

          {/* Chord Detection Progress */}
          {isDetectingChords && (
            <div className="space-y-3 p-4 bg-neon-magenta/10 border border-neon-magenta/30 rounded-lg">
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-neon-magenta animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <p className="text-sm font-display font-medium text-foreground">
                  Detecting chords automatically
                </p>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-neon-magenta h-2 rounded-full transition-all duration-300"
                  style={{ width: `${detectionProgress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {detectionStatus}
              </p>
            </div>
          )}

          {state.videoUrl && !isDetectingChords && (
            <div className="flex items-center space-x-2 p-3 bg-electric-lime/20 border border-electric-lime rounded-lg">
              <svg className="w-5 h-5 text-electric-lime" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-display font-medium text-foreground">
                That's TwangerWang! Song file ready
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Start Playing Button with new branding */}
      {state.videoUrl && state.chords.length > 0 && (
        <div className="text-center pt-6 border-t border-border">
          <Button
            onClick={() => setActiveTab('playback')}
            variant="twang"
            size="xl"
            className="mb-3"
          >
            Load & Wang!
          </Button>
          <p className="text-sm text-muted-foreground font-sans">
            Both files locked and loaded. Let's shred - that's TwangerWang!
          </p>
        </div>
      )}
    </div>
  );
};
