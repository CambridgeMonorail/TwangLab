import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { VideoContainer } from './VideoContainer';
import { AppState } from '../types/state';
import { INITIAL_APP_STATE } from '../state/initialState';
import { ChordMakerProvider } from '../context/ChordMakerContext';

// Mock VideoPlayer and ChordOverlay to avoid real video/audio API usage
vi.mock('./VideoPlayer', () => ({
  VideoPlayer: () => <div data-testid="mock-video-player" />,
}));
vi.mock('./ChordOverlay', () => ({
  ChordOverlay: () => <div data-testid="mock-chord-overlay" />,
}));

const TEST_METADATA = {
  songName: 'Test Song',
  bandName: 'Test Band',
  key: 'C major',
  bpm: 120,
};

const TEST_STATE: Partial<AppState> = {
  videoUrl: 'blob:test',
  metadata: TEST_METADATA,
};

function renderWithState(partialState: Partial<AppState>) {
  return render(
    <ChordMakerProvider initialState={{ ...INITIAL_APP_STATE, ...partialState }}>
      <VideoContainer />
    </ChordMakerProvider>
  );
}

describe('VideoContainer', () => {
  it('renders song metadata overlay when metadata is present', () => {
    renderWithState(TEST_STATE);
    const overlay = screen.getByTestId('song-metadata-overlay');
    expect(overlay).toBeInTheDocument();
    expect(overlay).toHaveTextContent('Test Song');
    expect(overlay).toHaveTextContent('Test Band');
    expect(overlay).toHaveTextContent('C major');
    expect(overlay).toHaveTextContent('120');
    // Should render the mocked video player and chord overlay
    expect(screen.getByTestId('mock-video-player')).toBeInTheDocument();
    expect(screen.getByTestId('mock-chord-overlay')).toBeInTheDocument();
  });

  it('does not render overlay when metadata is missing', () => {
    renderWithState({ videoUrl: 'blob:test', metadata: null });
    expect(screen.queryByTestId('song-metadata-overlay')).toBeNull();
  });
});
