import { usePlaybackTime } from './playbackClock';
import { act, render, renderHook, screen } from '@testing-library/react';
import { ChordMakerProvider, useChordMaker } from './ChordMakerContext';

it('updates transport without rendering song consumers on clock ticks', () => {
  const renders = vi.fn();
  function Song() {
    const { state } = useChordMaker();
    renders();
    return <span>{state.activeTab}</span>;
  }
  let publish: (time: number) => void;
  function Transport() {
    const { clock } = useChordMaker();
    publish = clock.publish;
    const currentTime = usePlaybackTime(clock);
    return <output>{currentTime}</output>;
  }
  render(<ChordMakerProvider><Song /><Transport /></ChordMakerProvider>);
  renders.mockClear();
  for (let time = 1; time <= 60; time++) act(() => publish(time));
  expect(screen.getByRole('status')).toHaveTextContent('60');
  expect(renders).not.toHaveBeenCalled();
});

it('preserves the playhead across tabs and ignores ticks from a previous recording', () => {
  const { result } = renderHook(useChordMaker, { wrapper: ChordMakerProvider });
  const previous = result.current.clock;
  act(() => previous.publish(15));
  act(() => result.current.setActiveTab('editor'));
  expect(result.current.clock.read()).toBe(15);
  act(() => result.current.setVideoUrl('blob:new', new File([], 'next.wav')));
  act(() => previous.publish(30));
  expect(result.current.clock.read()).toBe(0);
});
