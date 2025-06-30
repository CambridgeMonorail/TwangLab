import { render, screen } from '@testing-library/react';
import { SongTitleDisplay } from './SongTitleDisplay';
import { ChordMakerProvider } from '../context/ChordMakerContext';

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
    const titleDisplay = screen.queryByTestId('song-title-display');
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
