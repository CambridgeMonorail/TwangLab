import { act, fireEvent, render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

import App from './app';
// Compile the lazy module during collection so the assertion waits only for
// the analysis result and React render, even on a cold Vitest cache.
import './components/editor/EditorView';

describe('App', () => {
  it('should render successfully', async () => {
    const { baseElement } = await act(async () => render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    ));
    expect(baseElement).toBeTruthy();
  });

  it('shows the TwangLab name and practice tagline', async () => {
    const { getByText } = await act(async () => render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    ));
    expect(getByText('TwangLab')).toBeTruthy();
    expect(
      getByText('Follow the chords. Explore the fretboard. Play your own lines.')
    ).toBeTruthy();
  });

  it.each([
    ['song.wav', 'audio/wav'],
    ['song.mp4', 'video/mp4'],
  ])('opens the chord editor after analysing %s', async (filename, type) => {
    const fetchAnalysis = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: 'job' }, { status: 202 }))
      .mockResolvedValueOnce(Response.json({
        status: 'complete',
        chart: { chords: [{ name: 'Dm', time: 0.1 }] },
      }));
    const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', fetchAnalysis);
    try {
      const { getByLabelText, getByRole, findByRole } = render(
        <BrowserRouter><App /></BrowserRouter>
      );
      const file = new File(['media'], filename, { type });
      fireEvent.change(getByLabelText('Song File (Audio/Video)'), { target: { files: [file] } });
      fireEvent.click(getByRole('button', { name: 'Analyse chords' }));

      expect(await findByRole('heading', { name: 'Chord Editor' }, { timeout: 4000 })).toBeInTheDocument();
      expect(getByRole('combobox', { name: 'Chord 1 name' })).toHaveValue('Dm');
    } finally {
      load.mockRestore();
      pause.mockRestore();
      vi.unstubAllGlobals();
    }
  });

});
