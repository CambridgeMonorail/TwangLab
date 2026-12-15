import { render, act, fireEvent } from '@testing-library/react';
import { ChordMakerProvider, useChordMaker } from '../context/ChordMakerContext';
import { SetupView } from './SetupView';
import * as library from '../utils/songLibrary';
import { INITIAL_APP_STATE } from '../state/initialState';

function ActiveTab() {
  const { state } = useChordMaker();
  return <span>Active tab: {state.activeTab}</span>;
}

describe('SetupView', () => {
  const renderSetupView = async () => {
    return act(async () => render(
      <ChordMakerProvider>
        <SetupView />
      </ChordMakerProvider>
    ));
  };

  it('should render successfully', async () => {
    const { baseElement } = await renderSetupView();
    expect(baseElement).toBeTruthy();
  });

  it('should have accessible video file input', async () => {
    const { getByLabelText } = await renderSetupView();
    const input = getByLabelText('Song File (Audio/Video)') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept.split(',')).toEqual(expect.arrayContaining(['video/*', 'audio/*']));
  });

  it('should have accessible chord data input', async () => {
    const { getByLabelText } = await renderSetupView();
    const input = getByLabelText('Chord Data (Optional)') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('file');
    expect(input.accept).toBe('.json,application/json');
  });

  it('opens playback after uploading a video without a chord chart', async () => {
    const { getByLabelText, getByRole, getByText } = await act(async () => render(
      <ChordMakerProvider>
        <SetupView />
        <ActiveTab />
      </ChordMakerProvider>
    ));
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
    const { getByLabelText, findByText } = await renderSetupView();
    const chart = new File([JSON.stringify(data)], 'chart.json', { type: 'application/json' });
    fireEvent.change(getByLabelText('Chord Data (Optional)'), { target: { files: [chart] } });

    expect(await findByText(/1 chord loaded/)).toBeInTheDocument();
  });

  it('rejects simultaneous chords without replacing a previously loaded chart', async () => {
    const { getByLabelText, findByRole, findByText, getByText } = await renderSetupView();
    const input = getByLabelText('Chord Data (Optional)');
    const upload = (names: string[]) => {
      const chart = names.map(name => ({ name, time: 0 }));
      fireEvent.change(input, { target: { files: [new File([JSON.stringify(chart)], 'chart.json')] } });
    };
    upload(['C']);
    await findByText(/1 chord loaded/);
    upload(['F', 'G']);
    expect(await findByRole('alert')).toHaveTextContent('positions 1 and 2');
    expect(getByText(/1 chord loaded/)).toBeInTheDocument();
  });

  it('cancels a pending chart read when replacing the recording', async () => {
    const { getByLabelText } = await renderSetupView();
    const select = (name: string) => fireEvent.change(getByLabelText('Song File (Audio/Video)'), {
      target: { files: [new File([], name, { type: 'audio/wav' })] },
    });
    select('one.wav');
    const abort = vi.spyOn(FileReader.prototype, 'abort');
    try {
      fireEvent.change(getByLabelText('Chord Data (Optional)'), {
        target: { files: [new File(['[]'], 'old.json')] },
      });
      select('two.wav');
      expect(abort).toHaveBeenCalledTimes(1);
    } finally {
      abort.mockRestore();
    }
  });

  it('guides audio selected through the chord-chart picker to the song picker', async () => {
    const { getByLabelText, getByRole } = await renderSetupView();
    const audio = new File(['audio'], 'track.mp3', { type: 'audio/mpeg' });
    fireEvent.change(getByLabelText('Chord Data (Optional)'), { target: { files: [audio] } });

    expect(getByRole('alert')).toHaveTextContent('Choose audio under Song File');
  });

  describe('Workstation analysis', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it.each(['upload', 'poll'])('allows retry after a stalled %s', async phase => {
      const request = vi.fn();
      if (phase === 'poll') request.mockResolvedValueOnce(Response.json({ id: 'test' }));
      request.mockImplementationOnce((url, { signal }) => new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      }));
      request.mockResolvedValueOnce(Response.json({ error: 'Busy' }, { status: 409 }));
      vi.stubGlobal('fetch', request);
      const { getByLabelText, getByRole, getByText, findByText } = await renderSetupView();
      const file = new File(['audio'], 'song.wav', { type: 'audio/wav' });
      fireEvent.change(getByLabelText('Song File (Audio/Video)'), { target: { files: [file] } });
      const analyse = getByRole('button', { name: 'Analyse chords' });
      vi.useFakeTimers();
      try {
        fireEvent.click(analyse);
        await act(async () => { await vi.advanceTimersByTimeAsync(11 * 60 * 1000); });
        expect(request).toHaveBeenCalledTimes(phase === 'poll' ? 2 : 1);
        expect(getByText(/Analysis took too long/)).toBeVisible();
        expect(analyse).toBeEnabled();
      } finally {
        vi.useRealTimers();
      }
      fireEvent.click(analyse);
      expect(await findByText('Busy')).toBeVisible();
    });

    it.each(['success', 'failure'])('preserves the draft after an analysis write %s', async outcome => {
      const media = new File(['audio'], 'song.wav', { type: 'audio/wav' });
      const analysis = { chords: [{ name: 'G', time: 0 }] };
      const write = vi.spyOn(library, 'saveSongAnalysis');
      if (outcome === 'success') write.mockResolvedValue({ id: 'one', updatedAt: 0, media, analysis });
      else write.mockRejectedValue(new Error('quota'));
      vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(Response.json({ id: 'job' }))
        .mockResolvedValueOnce(Response.json({ status: 'complete', chart: analysis })));

      function EditorSummary() {
        const { state } = useChordMaker();
        const { editingChords, isDirty } = state.editorState;
        return <output>{editingChords[0]?.name} {isDirty ? 'dirty' : 'clean'} / {state.latestAnalysis?.chords[0].name}</output>;
      }

      const { getByRole, findByText } = render(
        <ChordMakerProvider initialState={{
          ...INITIAL_APP_STATE, songId: 'one', sourceFile: media, videoUrl: 'blob:test',
          chords: [{ name: 'C', time: 0 }], chartSource: 'analysis',
          editorState: { editingChords: [{ name: 'Dm', time: 0 }], editingMetadata: null, isDirty: true },
        }}>
          <SetupView />
          <EditorSummary />
        </ChordMakerProvider>
      );
      fireEvent.click(getByRole('button', { name: 'Analyse again' }));
      expect(await findByText('Dm dirty / G')).toBeInTheDocument();
      expect(write).toHaveBeenCalledTimes(1);
    });

    it('keeps manual import and playback available when the workstation fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
        Response.json({ error: 'Workstation is busy.' }, { status: 409 })
      ));
      const { getByLabelText, getByRole, findByText } = await renderSetupView();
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

    it.each([
      { video: true, chart: true, tab: 'setup' },
      { video: true, chart: true, tab: 'playback' },
      { video: true, chart: false, tab: 'setup' },
      { video: false, chart: true, tab: 'setup' },
    ] as const)('stays on $tab with video=$video and chart=$chart', async ({ video, chart, tab }) => {
      const { getByText } = render(
        <ChordMakerProvider initialState={{
          ...INITIAL_APP_STATE,
          activeTab: tab,
          videoUrl: video ? 'test-video.mp4' : null,
          chords: chart ? [{ name: 'C', time: 0 }] : [],
        }}>
          <SetupView />
          <ActiveTab />
        </ChordMakerProvider>
      );
      await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
      expect(getByText(`Active tab: ${tab}`)).toBeInTheDocument();
    });
  });
});
