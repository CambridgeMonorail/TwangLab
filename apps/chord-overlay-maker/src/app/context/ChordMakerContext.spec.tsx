import { act, renderHook, waitFor } from '@testing-library/react';
import { ChordMakerProvider, useChordMaker } from './ChordMakerContext';
import * as library from '../utils/songLibrary';

const original = { chords: [{ name: 'C', time: 0 }] };
const edit = { chords: [{ name: 'Dm', time: 0 }] };
const analysis = { chords: [{ name: 'G', time: 0 }], metadata: { bpm: 90 } };
const song = { id: 'one', updatedAt: 0, media: new File([], 'song.wav'), analysis: original };

function openSong(correction?: typeof edit) {
  const { result } = renderHook(useChordMaker, { wrapper: ChordMakerProvider });
  act(() => result.current.openSavedSong('blob:test', { ...song, correction }));
  act(() => result.current.initializeEditor());
  return result;
}

describe('reanalysis', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('preserves dirty chords and metadata while exposing the new analysis', () => {
    const view = openSong();
    act(() => {
      view.current.setEditingChords(edit.chords);
      view.current.setEditingMetadata({ songName: 'Draft' });
      view.current.setActiveTab('setup');
    });
    const draft = view.current.state.editorState;
    act(() => view.current.applyAnalysis(song.id, analysis));
    act(() => view.current.initializeEditor());
    expect(view.current.state.editorState).toBe(draft);
    expect(view.current.state.latestAnalysis).toBe(analysis);
  });

  it('refreshes a clean draft and ignores stale results', () => {
    const view = openSong();
    act(() => view.current.applyAnalysis(song.id, analysis));
    act(() => view.current.initializeEditor());
    expect(view.current.state.editorState.editingChords).toEqual(analysis.chords);
    const before = view.current.state;
    act(() => view.current.applyAnalysis('other', original));
    expect(view.current.state).toBe(before);
  });

  it('retains a saved correction and fills missing metadata', () => {
    const view = openSong(edit);
    act(() => view.current.applyAnalysis(song.id, analysis));
    expect(view.current.state.chords).toEqual(edit.chords);
    expect(view.current.state.metadata).toEqual(analysis.metadata);
  });

  it('retains a failed correction and its retry status', async () => {
    vi.spyOn(library, 'saveSongChart').mockRejectedValue(new Error('quota'));
    const view = openSong();
    act(() => view.current.setEditingChords(edit.chords));
    act(() => view.current.applyEditorSave(edit));
    await waitFor(() => expect(view.current.state.songSaves?.chart?.status).toBe('failed'));
    act(() => view.current.applyAnalysis(song.id, analysis));
    expect(view.current.state.chords).toEqual(edit.chords);
    expect(view.current.state.songSaves?.chart?.status).toBe('failed');
  });
});

it('keeps a correction exportable after quota exhaustion and retries without losing it', async () => {
  const write = vi.spyOn(library, 'saveSongChart')
    .mockRejectedValueOnce(new DOMException('No free space', 'QuotaExceededError'))
    .mockResolvedValueOnce({ ...song, correction: edit });
  try {
    const view = openSong();
    act(() => view.current.applyEditorSave(edit));
    await waitFor(() => expect(view.current.state.songSaves?.chart?.status).toBe('failed'));
    expect(view.current.state.editorState.editingChords).toEqual(edit.chords);
    act(() => view.current.applyEditorSave(edit));
    await waitFor(() => expect(view.current.state.songSaves?.chart?.status).toBe('saved'));
    expect(write).toHaveBeenCalledTimes(2);
  } finally {
    write.mockRestore();
  }
});
