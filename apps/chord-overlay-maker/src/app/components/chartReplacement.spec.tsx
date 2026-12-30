import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChordMakerProvider, useChordMaker } from '../context/ChordMakerContext';
import { INITIAL_APP_STATE } from '../state/initialState';
import * as library from '../utils/songLibrary';
import { SetupView } from './SetupView';

const media = new File(['audio'], 'original.wav');
const song = { id: 'original', updatedAt: 0, media, correction: { chords: [{ name: 'C', time: 0 }] } };
const snapshot = { songs: [song], warnings: [] };

function Session() {
  const { state, applyEditorSave } = useChordMaker();
  return <>
    <button onClick={() => applyEditorSave({ chords: [{ name: 'G', time: 0 }] })}>Save draft</button>
    <output>{state.songId} / {state.chords[0]?.name}</output>
  </>;
}

async function setup() {
  const list = vi.spyOn(library, 'listSavedSongs').mockResolvedValue(snapshot);
  render(<ChordMakerProvider initialState={{
    ...INITIAL_APP_STATE, sourceFile: media, videoUrl: 'blob:original', songId: song.id,
    chords: song.correction.chords,
  }}>
    <SetupView />
    <Session />
  </ChordMakerProvider>);
  const open = await screen.findByText('Open original.wav');
  return { list, open };
}

function selectRecording() {
  fireEvent.change(screen.getByTestId('song-file-input'), {
    target: { files: [new File(['audio'], 'other.wav')] },
  });
}

afterEach(() => vi.restoreAllMocks());

it.each(['QuotaExceededError', 'AbortError'])('protects a pending correction after %s', async name => {
  await setup();
  let fail!: (error: DOMException) => void;
  vi.spyOn(library, 'saveSongChart').mockImplementation(() => new Promise((_, reject) => { fail = reject; }));
  fireEvent.click(screen.getByText('Save draft'));
  selectRecording();
  expect(screen.getByText('Waiting for the song library')).toBeVisible();
  expect(screen.queryByText('Discard changes')).toBeNull();
  await act(async () => fail(new DOMException('Write failed', name)));
  fireEvent.click(screen.getByText('Cancel'));
  expect(screen.getByText('original / G')).toBeVisible();
  selectRecording();
  fireEvent.click(screen.getByText('Discard changes'));
  expect(screen.getByText('other.wav')).toBeVisible();
});

it('reads the latest committed correction instead of the displayed list snapshot', async () => {
  const { list, open } = await setup();
  list.mockResolvedValueOnce({ songs: [{ ...song, correction: { chords: [{ name: 'Dm', time: 0 }] } }], warnings: [] });
  fireEvent.click(open);
  expect(await screen.findByText('original / Dm')).toBeVisible();
});

it('ignores a late library read after selecting another recording', async () => {
  const { list, open } = await setup();
  let finish!: (value: typeof snapshot) => void;
  list.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  fireEvent.click(open);
  selectRecording();
  await act(async () => finish(snapshot));
  expect(screen.getByText('other.wav')).toBeVisible();
});

it('continues only after a pending correction commits', async () => {
  await setup();
  let finish!: (value: library.SavedSong) => void;
  vi.spyOn(library, 'saveSongChart').mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  fireEvent.click(screen.getByText('Save draft'));
  selectRecording();
  expect(screen.getByText('Waiting for the song library')).toBeVisible();
  expect(screen.getByText('original / G')).toBeInTheDocument();
  await act(async () => finish({ ...song, correction: { chords: [{ name: 'G', time: 0 }] } }));
  expect(screen.getByText('other.wav')).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
});
