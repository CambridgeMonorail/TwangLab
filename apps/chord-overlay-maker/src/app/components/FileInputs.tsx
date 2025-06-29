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
   * Reads the text file and parses it into an array of Chord objects.
   */
  const handleChordDataFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    // Validate file type
    if (!file.type.startsWith('text/') && !file.name.endsWith('.txt')) {
      alert('Please select a valid text file (.txt).');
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
        const chords = parseChordData(content);
        setChords(chords);
      } catch (error) {
        console.error('Error parsing chord data:', error);
        alert('Failed to parse chord data. Please check the file format.');
      }
    };

    reader.onerror = () => {
      alert('Failed to read the file.');
    };

    reader.readAsText(file);
  };

  /**
   * Parses chord data from text content.
   * Expected format: Each line should contain "timestamp:chord_name"
   * Example: "0:30:C", "1:15:Am", "2:00:F"
   */
  const parseChordData = (content: string): Chord[] => {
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
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        Select Files
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Video File Input */}
        <div className="space-y-2">
          <label 
            htmlFor="video-input" 
            className="block text-sm font-medium text-gray-700"
          >
            Video File (.mp4)
          </label>
          <input
            id="video-input"
            type="file"
            accept="video/*"
            onChange={handleVideoFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          />
          {state.videoUrl && (
            <p className="text-sm text-green-600">
              ✓ Video file selected
            </p>
          )}
        </div>

        {/* Chord Data File Input */}
        <div className="space-y-2">
          <label 
            htmlFor="chord-input" 
            className="block text-sm font-medium text-gray-700"
          >
            Chord Data File (.txt)
          </label>
          <input
            id="chord-input"
            type="file"
            accept=".txt,text/plain"
            onChange={handleChordDataFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
          />
          {state.chords.length > 0 && (
            <p className="text-sm text-green-600">
              ✓ {state.chords.length} chord{state.chords.length !== 1 ? 's' : ''} loaded
            </p>
          )}
        </div>
      </div>

      {/* File Format Instructions */}
      <div className="bg-blue-50 rounded-md p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2">
          Chord Data Format
        </h3>
        <p className="text-sm text-blue-700 mb-2">
          Each line should contain the timestamp and chord name in the format:
        </p>
        <code className="block text-sm text-blue-800 bg-blue-100 p-2 rounded">
          minutes:seconds:chord_name
        </code>
        <p className="text-sm text-blue-700 mt-2">
          Example:
        </p>
        <code className="block text-sm text-blue-800 bg-blue-100 p-2 rounded mt-1">
          0:30:C<br/>
          1:15:Am<br/>
          2:00:F
        </code>
      </div>
    </div>
  );
};
