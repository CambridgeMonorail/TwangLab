import { usePlaybackTime } from '../context/playbackClock';
import { fireEvent, render } from '@testing-library/react';
import { ChordMakerProvider, useChordMaker } from '../context/ChordMakerContext';
import { INITIAL_APP_STATE } from '../state/initialState';
import { VideoPlayer } from './VideoPlayer';

beforeEach(() => {
  const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  return () => {
    load.mockRestore();
    pause.mockRestore();
  };
});

it('applies only the latest early seek when a remounted recording has the same duration', () => {
  const onMediaChange = vi.fn();
  function Player() {
    const { seekTo, state, clock } = useChordMaker();
    const currentTime = usePlaybackTime(clock);
    return (
      <>
        <button onClick={() => seekTo(1)}>First</button>
        <button onClick={() => seekTo(2)}>Second</button>
        <VideoPlayer onMediaChange={onMediaChange} />
        <output>{state.seekRequest ? 'pending' : currentTime}</output>
      </>
    );
  }
  const view = render(
    <ChordMakerProvider initialState={{ ...INITIAL_APP_STATE, videoUrl: 'blob:test', duration: 10 }}>
      <Player />
    </ChordMakerProvider>
  );
  const video = view.getByTestId('video-player');
  fireEvent.click(view.getByText('First'));
  fireEvent.click(view.getByText('Second'));
  expect(view.getByRole('status')).toHaveTextContent('pending');
  Object.defineProperty(video, 'duration', { value: 10 });
  fireEvent.loadedMetadata(video);
  expect(video).toHaveProperty('currentTime', 2);
  expect(view.getByRole('status')).toHaveTextContent('2');
});

it('detaches the old player when switching from audio to video', () => {
  const onMediaChange = vi.fn();

  function Player() {
    const { clock, setVideoUrl } = useChordMaker();
    const currentTime = usePlaybackTime(clock);
    return (
      <>
        <button onClick={() => setVideoUrl('blob:audio', new File([], 'one.wav'))}>Audio</button>
        <button onClick={() => setVideoUrl('blob:video', new File([], 'two.mp4'))}>Video</button>
        <VideoPlayer onMediaChange={onMediaChange} />
        <output>{currentTime}</output>
      </>
    );
  }

  const view = render(<ChordMakerProvider><Player /></ChordMakerProvider>);
  fireEvent.click(view.getByText('Audio'));
  const audio = view.getByTestId('audio-player');
  expect(onMediaChange).toHaveBeenLastCalledWith(audio);
  fireEvent.click(view.getByText('Video'));
  const video = view.getByTestId('video-player');
  expect(onMediaChange).toHaveBeenLastCalledWith(video);
  fireEvent.timeUpdate(video, { target: { currentTime: 5 } });
  fireEvent.timeUpdate(audio, { target: { currentTime: 9 } });
  expect(view.getByRole('status')).toHaveTextContent('5');
  view.unmount();
  expect(onMediaChange).toHaveBeenLastCalledWith(null);
});
