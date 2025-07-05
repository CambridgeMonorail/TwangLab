import { render, screen } from '@testing-library/react';
import { SongTitleDisplay } from './SongTitleDisplay';
import { ChordMakerProvider } from '../context/ChordMakerContext';
import { ChordMakerContext } from '../context/ChordMakerContext';
import { useState } from 'react';
import { AppState, SongMetadata } from '../types';
import { INITIAL_APP_STATE } from '../state/initialState';

// Test provider to allow custom state injection
function TestProvider({ partialState, children }: { partialState: Partial<AppState>; children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    ...INITIAL_APP_STATE,
    ...partialState,
  });
  const contextValue = {
    state,
    setActiveTab: () => void 0,
    setVideoUrl: () => void 0,
    setChords: () => void 0,
    setMetadata: (metadata: SongMetadata | null) => setState((prev: AppState) => ({ ...prev, metadata })),
    setCurrentTime: () => void 0,
    setDuration: () => void 0,
    setIsPlaying: () => void 0,
    setVolume: () => void 0,
    setVideoDimensions: () => void 0,
    setShowDiagrams: () => void 0,
    setDiagramSize: () => void 0,
  };
  return <ChordMakerContext.Provider value={contextValue}>{children}</ChordMakerContext.Provider>;
}

describe('SongTitleDisplay', () => {
  const renderSongTitleDisplay = () => {
    return render(
      <ChordMakerProvider>
        <SongTitleDisplay />
      </ChordMakerProvider>
    );
  };

  it('should render successfully without crashing', () => {
    const { baseElement } = renderSongTitleDisplay();
    expect(baseElement).toBeTruthy();
  });

  it('should not render when no metadata is available', () => {
    renderSongTitleDisplay();
    
    // Should not find the song title display element when no metadata is loaded
    const titleDisplay = screen.queryByTestId('song-metadata-overlay');
    expect(titleDisplay).toBeFalsy();
  });

  it('should display genre in the first line when provided', () => {
    const metadata = {
      genre: 'folk rock',
      key: 'Bb major',
      bpm: 106,
      songName: 'Talking Out Loud',
      bandName: 'Something Like Grace'
    };

    render(
      <TestProvider partialState={{ metadata }}>
        <SongTitleDisplay />
      </TestProvider>
    );

    // Should find the song title display element
    const titleDisplay = screen.getByTestId('song-metadata-overlay');
    expect(titleDisplay).toBeInTheDocument();

    // Check that genre is displayed in the first line
    const firstLine = screen.getByTestId('song-metadata-line');
    expect(firstLine).toHaveTextContent('folk rock - Bb major backing track - 106 bpm');

    // Check that song info is displayed in the second line
    const secondLine = screen.getByTestId('song-info-line');
    expect(secondLine).toHaveTextContent('Talking Out Loud - Something Like Grace');
  });

  it('should display only genre when no other metadata is provided', () => {
    const metadata = {
      genre: 'jazz'
    };

    render(
      <TestProvider partialState={{ metadata }}>
        <SongTitleDisplay />
      </TestProvider>
    );

    const titleDisplay = screen.getByTestId('song-metadata-overlay');
    expect(titleDisplay).toBeInTheDocument();

    const firstLine = screen.getByTestId('song-metadata-line');
    expect(firstLine).toHaveTextContent('jazz');

    // Second line should not exist
    const secondLine = screen.queryByTestId('song-info-line');
    expect(secondLine).toBeFalsy();
  });

  it('should not render when metadata exists but all fields are empty', () => {
    const metadata = {
      genre: '',
      key: '',
      bpm: undefined,
      songName: '',
      bandName: ''
    };

    render(
      <TestProvider partialState={{ metadata }}>
        <SongTitleDisplay />
      </TestProvider>
    );

    const titleDisplay = screen.queryByTestId('song-metadata-overlay');
    expect(titleDisplay).toBeFalsy();
  });

  // Note: Integration tests should be added to test the component with actual metadata.
  // These would require setting up the context with metadata to verify:
  // 1. Proper rendering of key/BPM information on the first line
  // 2. Proper rendering of song name/band name on the second line  
  // 3. Conditional display based on available metadata fields
  // 4. Correct CSS styling and positioning
  // 5. Proper handling of edge cases (empty strings, missing fields)
});
