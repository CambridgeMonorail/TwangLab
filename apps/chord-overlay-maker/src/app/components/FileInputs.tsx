import { FC, ChangeEvent } from 'react';
import { useChordMaker } from '../context/ChordMakerContext';
import { Chord } from '../types';

/**
 * FileInputs component allows users to select local video and chord data files.
 * It handles file selection and updates the global application state accordingly.
 */
export const FileInputs: FC = () => {
  const { state, setVideoUrl, setChords } = useChordMaker();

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
   * Supports both JSON format and legacy text format.
   */
  const handleChordDataFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    // Validate file type
    const isJsonFile = file.name.endsWith('.json') || file.type === 'application/json';
    const isTextFile = file.type.startsWith('text/') || file.name.endsWith('.txt');
    
    if (!isJsonFile && !isTextFile) {
      alert('Please select a valid JSON (.json) or text (.txt) file.');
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
        const chords = file.name.endsWith('.json') || file.type === 'application/json' 
          ? parseJsonChordData(content)
          : parseTextChordData(content);
        setChords(chords);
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
   * Parses chord data from JSON content.
   * Expected format: Array of objects with "name" and "time" properties
   */
  const parseJsonChordData = (content: string): Chord[] => {
    try {
      const jsonData = JSON.parse(content);
      
      if (!Array.isArray(jsonData)) {
        throw new Error('JSON file must contain an array of chord objects');
      }
      
      const chords: Chord[] = jsonData.map((item, index) => {
        if (typeof item !== 'object' || item === null) {
          throw new Error(`Invalid chord object at index ${index}`);
        }
        
        if (typeof item.name !== 'string' || typeof item.time !== 'number') {
          throw new Error(`Invalid chord format at index ${index}. Expected: {name: string, time: number}`);
        }
        
        return {
          name: item.name,
          time: item.time
        };
      });
      
      // Sort chords by time
      return chords.sort((a, b) => a.time - b.time);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON format. Please check your file syntax.');
      }
      throw error;
    }
  };

  /**
   * Parses chord data from text content.
   * Expected format: Each line should contain "timestamp:chord_name"
   * Example: "0:30:C", "1:15:Am", "2:00:F"
   */
  const parseTextChordData = (content: string): Chord[] => {
    const lines = content.trim().split('\n');
    const chords: Chord[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;

      const parts = trimmedLine.split(':');
      if (parts.length < 3) {
        throw new Error(`Invalid format in line: "${trimmedLine}". Expected format: "minutes:seconds:chord"`);
      }

      const minutes = parseInt(parts[0], 10);
      const seconds = parseInt(parts[1], 10);
      const chordName = parts.slice(2).join(':'); // Handle chord names with colons

      if (isNaN(minutes) || isNaN(seconds)) {
        throw new Error(`Invalid time format in line: "${trimmedLine}"`);
      }

      const timestamp = minutes * 60 + seconds;

      chords.push({
        time: timestamp,
        name: chordName.trim(),
      });
    }

    // Sort chords by time
    return chords.sort((a, b) => a.time - b.time);
  };

  return (
    <div 
      data-testid="file-inputs"
      className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 space-y-8"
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
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center transition-all duration-200 hover:border-blue-400 hover:bg-blue-50 group-hover:border-blue-400 group-hover:bg-blue-50">
              <div className="mb-4">
                <svg className="mx-auto h-12 w-12 text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-gray-600 font-medium mb-1">
                {state.videoUrl ? 'Video file selected' : 'Click to upload video'}
              </p>
              <p className="text-sm text-gray-500">
                MP4, WebM, or other video formats
              </p>
            </div>
          </div>
          
          {state.videoUrl && (
            <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-green-800">
                Video file ready
              </p>
            </div>
          )}
        </div>

        {/* Chord Data File Input */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              accept=".txt,.json,text/plain,application/json"
              onChange={handleChordDataFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center transition-all duration-200 hover:border-purple-400 hover:bg-purple-50 group-hover:border-purple-400 group-hover:bg-purple-50">
              <div className="mb-4">
                <svg className="mx-auto h-12 w-12 text-gray-400 group-hover:text-purple-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-gray-600 font-medium mb-1">
                {state.chords.length > 0 ? `${state.chords.length} chords loaded` : 'Click to upload chord data'}
              </p>
              <p className="text-sm text-gray-500">
                JSON or text file with chord timing data
              </p>
            </div>
          </div>
          
          {state.chords.length > 0 && (
            <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-green-800">
                {state.chords.length} chord{state.chords.length !== 1 ? 's' : ''} ready
              </p>
            </div>
          )}
        </div>
      </div>

      {/* File Format Instructions */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-blue-600 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">
              Chord Data Format Guide
            </h3>
            <p className="text-blue-800 mb-4">
              Upload chord timing data in JSON or text format:
            </p>
            
            {/* JSON Format Section */}
            <div className="mb-6">
              <h4 className="text-base font-semibold text-blue-900 mb-2">
                JSON Format (Recommended)
              </h4>
              <div className="bg-white rounded-lg p-4 mb-3 border border-blue-200">
                <code className="text-sm font-mono text-blue-900">
                  {'[{"name": "Bm", "time": 0.046}, {"name": "D", "time": 4.04}]'}
                </code>
              </div>
              <p className="text-sm text-blue-700 mb-4">
                Array of objects with "name" (chord) and "time" (seconds) properties.
              </p>
            </div>
            
            {/* Text Format Section */}
            <div className="mb-4">
              <h4 className="text-base font-semibold text-blue-900 mb-2">
                Text Format (Legacy)
              </h4>
              <p className="text-blue-800 mb-2 text-sm">
                Each line should contain the timestamp and chord name:
              </p>
              <div className="bg-white rounded-lg p-4 mb-2 border border-blue-200">
                <code className="text-sm font-mono text-blue-900">
                  minutes:seconds:chord_name
                </code>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-blue-800 mb-2">Text format example:</p>
                <div className="bg-white rounded-lg p-3 border border-blue-200">
                  <code className="text-sm font-mono text-blue-900 space-y-1 block">
                    0:30:C<br/>
                    1:15:Am<br/>
                    2:00:F<br/>
                    2:45:G7
                  </code>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-blue-800 mb-2">Supported chords:</p>
                <p className="text-sm text-blue-700">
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
