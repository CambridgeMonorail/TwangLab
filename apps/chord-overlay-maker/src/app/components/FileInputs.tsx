import { FC, ChangeEvent } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { Chord, SongMetadata } from '../types';

/**
 * FileInputs component allows users to select local video and chord data files.
 * It handles file selection and updates the global application state accordingly.
 */
export const FileInputs: FC = () => {
  const { state, setVideoUrl, setChords, setMetadata } = useChordMaker();

  /**
   * Handles video file selection and creates an object URL for the video.
   * Updates the global state with the video URL.
   */
  const handleVideoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    // Validate file type
    if (!file.type.startsWith('video/')) {
      alert('Please select a valid video file.');
      return;
    }

    // Create object URL and update state
    const videoUrl = URL.createObjectURL(file);
    setVideoUrl(videoUrl);
  };

  /**
   * Handles chord data file selection and parsing.
   * Reads the file and parses it into an array of Chord objects.
   * Supports JSON format with optional metadata.
   */
  const handleChordDataFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    // Validate file type - only JSON files accepted
    const isJsonFile = file.name.endsWith('.json') || file.type === 'application/json';

    if (!isJsonFile) {
      alert('Please select a valid JSON (.json) file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) {
        alert('Failed to read file content.');
        return;
      }

      try {
        const result = parseJsonChordData(content);
        setChords(result.chords);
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

  /**
   * Validates song metadata fields according to specifications
   */
   const validateMetadata = (metadata: unknown): SongMetadata => {
    if (!metadata || typeof metadata !== 'object') {
      throw new Error('Metadata must be an object');
    }

    const meta = metadata as Record<string, unknown>;
    const validated: SongMetadata = {};

    // Validate songName
    if (meta.songName !== undefined) {
      if (typeof meta.songName !== 'string') {
        throw new Error('songName must be a string');
      }
      if (meta.songName.length > 100) {
        throw new Error('songName must be 100 characters or less');
      }
      validated.songName = meta.songName;
    }

    // Validate bandName
    if (meta.bandName !== undefined) {
      if (typeof meta.bandName !== 'string') {
        throw new Error('bandName must be a string');
      }
      if (meta.bandName.length > 100) {
        throw new Error('bandName must be 100 characters or less');
      }
      validated.bandName = meta.bandName;
    }

    // Validate key
    if (meta.key !== undefined) {
      if (typeof meta.key !== 'string') {
        throw new Error('key must be a string');
      }
      // Basic validation for musical key format
      const keyPattern = /^[A-G][#b]?\s*(major|minor|m)?$/i;
      if (!keyPattern.test(meta.key.trim())) {
        throw new Error('key must be a valid musical key (e.g., "C", "Am", "G major")');
      }
      validated.key = meta.key;
    }

    // Validate bpm
    if (meta.bpm !== undefined) {
      if (typeof meta.bpm !== 'number') {
        throw new Error('bpm must be a number');
      }
      if (meta.bpm < 60 || meta.bpm > 200) {
        throw new Error('bpm must be between 60 and 200');
      }
      validated.bpm = meta.bpm;
    }

    return validated;
  };

  /**
   * Parses chord data from JSON content.
   * Supports both formats:
   * 1. Legacy format: [{"name": "C", "time": 0.5}, ...]
   * 2. Enhanced format: {"songName": "...", "chords": [...]} or {"metadata": {...}, "chords": [...]}
   */
  const parseJsonChordData = (content: string): { chords: Chord[]; metadata?: SongMetadata } => {
    try {
      const jsonData = JSON.parse(content);

      // Handle legacy array format
      if (Array.isArray(jsonData)) {
        return { chords: parseChordArray(jsonData) };
      }

      // Handle object format
      if (jsonData && typeof jsonData === 'object') {
        let chords: Chord[];
        let metadata: SongMetadata | undefined;

        // Check for enhanced format with nested metadata
        if (jsonData.metadata && jsonData.chords) {
          if (!Array.isArray(jsonData.chords)) {
            throw new Error('Enhanced format with metadata must contain a "chords" array');
          }
          metadata = validateMetadata(jsonData.metadata);
          chords = parseChordArray(jsonData.chords);
        }
        // Check for direct metadata fields at root level
        else if (jsonData.chords) {
          if (!Array.isArray(jsonData.chords)) {
            throw new Error('Enhanced format must contain a "chords" array');
          }

          // Extract metadata from root level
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

  /**
   * Helper function to parse and validate chord array
   */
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

    // Sort chords by time
    return chords.sort((a, b) => a.time - b.time);
  };

  return (
    <div
      data-testid="file-inputs"
      className="bg-card text-card-foreground rounded-2xl shadow-lg border border-border p-8 space-y-8"
      style={{
        background: 'oklch(0.92 0.042 83.6 / 0.95)',
        color: 'oklch(0.41 0.077 74.3)',
      }}
    >
      <div className="text-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Upload Your Files
        </h2>
        <p className="text-gray-600">
          Select your video and chord data to get started
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Video File Input */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-accent-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <label htmlFor="video-input" className="text-lg font-medium text-gray-900">
              Video File
            </label>
          </div>

          <div className="relative group">
            <input
              id="video-input"
              type="file"
              accept="video/*"
              onChange={handleVideoFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-accent rounded-xl p-8 text-center transition-all duration-200 hover:border-accent/80 hover:bg-accent/10 group-hover:border-accent/80 group-hover:bg-accent/10">
              <div className="mb-4">
                <svg className="mx-auto h-12 w-12 text-muted-foreground group-hover:text-accent-foreground transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-muted-foreground font-medium mb-1">
                {state.videoUrl ? 'Video file selected' : 'Click to upload video'}
              </p>
              <p className="text-sm text-muted-foreground">
                MP4, WebM, or other video formats
              </p>
            </div>
          </div>

          {state.videoUrl && (
            <div className="flex items-center space-x-2 p-3 bg-accent/20 border border-accent rounded-lg">
              <svg className="w-5 h-5 text-accent-foreground" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-accent-foreground">
                Video file ready
              </p>
            </div>
          )}
        </div>

        {/* Chord Data File Input */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-accent-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <label htmlFor="chord-input" className="text-lg font-medium text-gray-900">
              Chord Data
            </label>
          </div>

          <div className="relative group">
            <input
              id="chord-input"
              type="file"
              accept=".json,application/json"
              onChange={handleChordDataFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-accent rounded-xl p-8 text-center transition-all duration-200 hover:border-accent/80 hover:bg-accent/10 group-hover:border-accent/80 group-hover:bg-accent/10">
              <div className="mb-4">
                <svg className="mx-auto h-12 w-12 text-muted-foreground group-hover:text-accent-foreground transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-muted-foreground font-medium mb-1">
                {state.chords.length > 0 ? `${state.chords.length} chords loaded` : 'Click to upload chord data'}
              </p>
              <p className="text-sm text-muted-foreground">
                JSON file with chord timing data and optional metadata
              </p>
            </div>
          </div>

          {state.chords.length > 0 && (
            <div className="flex items-center space-x-2 p-3 bg-accent/20 border border-accent rounded-lg">
              <svg className="w-5 h-5 text-accent-foreground" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-accent-foreground">
                {state.chords.length} chord{state.chords.length !== 1 ? 's' : ''} ready
              </p>
            </div>
          )}
        </div>
      </div>

      {/* File Format Instructions */}
      <div className="bg-gradient-to-r from-accent/10 to-accent/30 border border-accent rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-accent-foreground mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-accent-foreground mb-3">
              JSON Chord Data Format Guide
            </h3>
            <p className="text-accent-foreground mb-4">
              Upload chord timing data in JSON format with optional song metadata:
            </p>

            {/* Simple JSON Format Section */}
            <div className="mb-6">
              <h4 className="text-base font-semibold text-accent-foreground mb-2">
                Simple Format
              </h4>
              <div className="bg-card rounded-lg p-4 mb-3 border border-accent">
                <code className="text-sm font-mono text-accent-foreground">
                  {'[{"name": "C", "time": 0.5}, {"name": "Am", "time": 4.2}]'}
                </code>
              </div>
              <p className="text-sm text-accent-foreground mb-4">
                Array of objects with "name" (chord) and "time" (seconds) properties.
              </p>
            </div>

            {/* Enhanced Format Section */}
            <div className="mb-4">
              <h4 className="text-base font-semibold text-accent-foreground mb-2">
                Enhanced Format with Metadata (Option 1)
              </h4>
              <div className="bg-card rounded-lg p-4 mb-3 border border-accent">
                <code className="text-sm font-mono text-accent-foreground whitespace-pre-wrap">
{`{
  "metadata": {
    "songName": "My Song",
    "bandName": "The Artist",
    "key": "C major",
    "bpm": 120
  },
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2}
  ]
}`}
                </code>
              </div>
              <p className="text-sm text-accent-foreground mb-4">
                Enhanced format with nested metadata object and chord array.
              </p>
            </div>

            {/* Alternative Enhanced Format Section */}
            <div className="mb-4">
              <h4 className="text-base font-semibold text-blue-900 mb-2">
                Enhanced Format with Metadata (Option 2)
              </h4>
              <div className="bg-white rounded-lg p-4 mb-3 border border-blue-200">
                <code className="text-sm font-mono text-blue-900 whitespace-pre-wrap">
{`{
  "songName": "My Song",
  "bandName": "The Artist",
  "key": "C major",
  "bpm": 120,
  "chords": [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2}
  ]
}`}
                </code>
              </div>
              <p className="text-sm text-blue-700 mb-4">
                Enhanced format with metadata fields at root level.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-accent-foreground mb-2">Metadata Fields (all optional):</p>
                <ul className="text-sm text-accent-foreground space-y-1">
                  <li>• <strong>songName</strong>: Song title (max 100 chars)</li>
                  <li>• <strong>bandName</strong>: Artist/band (max 100 chars)</li>
                  <li>• <strong>key</strong>: Musical key (e.g., "C", "Am", "G major")</li>
                  <li>• <strong>bpm</strong>: Beats per minute (60-200)</li>
                </ul>
              </div>
              <div>
                <p className="text-sm font-medium text-accent-foreground mb-2">Supported chords:</p>
                <p className="text-sm text-accent-foreground">
                  Major (C, D, E...), Minor (Am, Dm...),
                  Seventh (C7, Am7...), and any custom chord names
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
