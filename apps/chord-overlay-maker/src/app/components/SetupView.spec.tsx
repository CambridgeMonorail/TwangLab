import { render, act, fireEvent } from '@testing-library/react';
import { ChordMakerProvider } from '../context/ChordMakerContext';
import { SetupView } from './SetupView';
import { useChordMaker } from '../context/ChordMakerContext';
import { Chord } from '../types';

function ActiveTab() {
  const { state } = useChordMaker();
  return <span>Active tab: {state.activeTab}</span>;
}

describe('SetupView', () => {
  const renderSetupView = () => {
    return render(
      <ChordMakerProvider>
        <SetupView />
      </ChordMakerProvider>
    );
  };

  it('should render successfully', () => {
    const { baseElement } = renderSetupView();
    expect(baseElement).toBeTruthy();
  });

  it('should have accessible video file input', () => {
    const { getByLabelText } = renderSetupView();
    const input = getByLabelText('Song File (Audio/Video)') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept.split(',')).toEqual(expect.arrayContaining(['video/*', 'audio/*']));
  });

  it('should have accessible chord data input', () => {
    const { getByLabelText } = renderSetupView();
    const input = getByLabelText('Chord Data (Optional)') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('.json,application/json');
  });

  it('opens playback after uploading a video without a chord chart', () => {
    const { getByLabelText, getByRole, getByText } = render(
      <ChordMakerProvider>
        <SetupView />
        <ActiveTab />
      </ChordMakerProvider>
    );
    const video = new File([], 'song.mp4', { type: 'video/mp4' });
    fireEvent.change(getByLabelText('Song File (Audio/Video)'), { target: { files: [video] } });

    expect(getByText('song.mp4')).toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Open playback' }));
    expect(getByText('Active tab: playback')).toBeInTheDocument();
  });

  it.each([
    ['a bare array', [{ name: 'Am', time: 0 }]],
    ['an object with metadata', { metadata: { songName: 'Song' }, chords: [{ name: 'Am', time: 0 }] }],
  ])('imports chords from %s', async (_format, data) => {
    const { getByLabelText, findByText } = renderSetupView();
    const chart = new File([JSON.stringify(data)], 'chart.json', { type: 'application/json' });
    fireEvent.change(getByLabelText('Chord Data (Optional)'), { target: { files: [chart] } });

    expect(await findByText(/1 chord loaded/)).toBeInTheDocument();
  });

  it('guides audio selected through the chord-chart picker to the song picker', () => {
    const { getByLabelText, getByRole } = renderSetupView();
    const audio = new File(['audio'], 'track.mp3', { type: 'audio/mpeg' });
    fireEvent.change(getByLabelText('Chord Data (Optional)'), { target: { files: [audio] } });

    expect(getByRole('alert')).toHaveTextContent('Choose audio under Song File');
  });

  describe('Workstation analysis', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('keeps manual import and playback available when the workstation fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        Response.json({ error: 'Workstation is busy.' }, { status: 409 })
      ));
      const { getByLabelText, getByRole, findByText } = renderSetupView();
      const file = new File(['audio'], 'song.wav', { type: 'audio/wav' });
      fireEvent.change(getByLabelText('Song File (Audio/Video)'), { target: { files: [file] } });
      fireEvent.click(getByRole('button', { name: 'Analyse chords' }));

      expect(await findByText('Workstation is busy.')).toBeInTheDocument();
      expect(getByRole('button', { name: 'Open playback' })).toBeEnabled();
      expect(getByLabelText('Chord Data (Optional)')).toBeEnabled();
    });
  });

  describe('Manual playback navigation', () => {
    // Mock timer functions for testing
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    it('keeps the pickers visible when both files are loaded', async () => {
      const mockChords: Chord[] = [{ name: 'C', time: 0 }];
      let contextValue: ReturnType<typeof useChordMaker> | null = null;
      
      // Create a test component to capture and control the context
      const TestHelper = () => {
        contextValue = useChordMaker();
        return null;
      };

      render(
        <ChordMakerProvider>
          <SetupView />
          <TestHelper />
        </ChordMakerProvider>
      );

      // Start with setup tab active
      act(() => {
        contextValue?.setActiveTab('setup');
      });

      // Add both files and leave the user in control of navigation.
      act(() => {
        contextValue?.setVideoUrl('test-video.mp4');
        contextValue?.setChords(mockChords);
      });

      act(() => vi.advanceTimersByTime(1000));
      expect(contextValue?.state.activeTab).toBe('setup');
    });

    it('should not auto-navigate when user is not on setup tab', async () => {
      const mockChords: Chord[] = [{ name: 'C', time: 0 }];
      let contextValue: ReturnType<typeof useChordMaker> | null = null;
      
      const TestHelper = () => {
        contextValue = useChordMaker();
        return null;
      };

      render(
        <ChordMakerProvider>
          <SetupView />
          <TestHelper />
        </ChordMakerProvider>
      );

      // Set up the state but start on playback tab
      act(() => {
        contextValue?.setVideoUrl('test-video.mp4');
        contextValue?.setChords(mockChords);
        contextValue?.setActiveTab('playback'); // Start on playback tab
      });

      // Fast-forward through any timers
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // Should remain on playback tab (not trigger auto-navigation)
      expect(contextValue?.state.activeTab).toBe('playback');
    });

    it('should not auto-navigate when only video is loaded', async () => {
      let contextValue: ReturnType<typeof useChordMaker> | null = null;
      
      const TestHelper = () => {
        contextValue = useChordMaker();
        return null;
      };

      render(
        <ChordMakerProvider>
          <SetupView />
          <TestHelper />
        </ChordMakerProvider>
      );

      // Set up state with only video
      act(() => {
        contextValue?.setVideoUrl('test-video.mp4');
        contextValue?.setActiveTab('setup');
      });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // Should remain on setup tab
      expect(contextValue?.state.activeTab).toBe('setup');
    });

    it('should not auto-navigate when only chords are loaded', async () => {
      const mockChords: Chord[] = [{ name: 'C', time: 0 }];
      let contextValue: ReturnType<typeof useChordMaker> | null = null;
      
      const TestHelper = () => {
        contextValue = useChordMaker();
        return null;
      };

      render(
        <ChordMakerProvider>
          <SetupView />
          <TestHelper />
        </ChordMakerProvider>
      );

      // Set up state with only chords
      act(() => {
        contextValue?.setChords(mockChords);
        contextValue?.setActiveTab('setup');
      });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // Should remain on setup tab
      expect(contextValue?.state.activeTab).toBe('setup');
    });
  });
});
