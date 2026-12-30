import { afterEach, expect, it, vi } from 'vitest';
import { BassAudition } from './bassAudition';

afterEach(() => { vi.unstubAllGlobals(); });

it('schedules the backing and sounding pitch on one clock and cancels stale previews', async () => {
  const start = vi.fn(), stop = vi.fn(), backing = vi.fn();
  const gain = {
    value: 0,
    setValueAtTime: vi.fn().mockReturnThis(),
    linearRampToValueAtTime: vi.fn().mockReturnThis(),
  };
  const frequency = { value: 0 };
  const connect = vi.fn().mockReturnThis();
  vi.stubGlobal('AudioContext', class {
    currentTime = 7;
    resume = vi.fn();
    close = vi.fn();
    decodeAudioData = vi.fn().mockResolvedValue({ duration: 10 });
    createGain = () => ({ gain, connect, disconnect: vi.fn() });
    createBufferSource = () => ({ connect, start: backing, stop: vi.fn() });
    createOscillator = () => ({ connect, start, stop, frequency });
  });
  const audio = new BassAudition();
  const file = Object.assign(new File([], 'test.wav'), { arrayBuffer: async () => new ArrayBuffer(0) });
  const notes = [{ pitch: 33, sourceTime: 3.125, time: 3.25, duration: 0.5, warnings: [] }];
  const pending = audio.play(file, notes, 0, true, vi.fn());
  audio.stop();
  await pending;
  expect(backing).not.toHaveBeenCalled();
  await audio.play(file, notes, 0, true, vi.fn());
  expect(backing).toHaveBeenCalledWith(7.06, 2.25, 4);
  expect(frequency.value).toBe(55);
  expect(start.mock.calls[0][0]).toBeCloseTo(8.06);
  expect(stop.mock.calls[0][0]).toBeCloseTo(8.56);
  await audio.play(file, notes, 0, false, vi.fn());
  expect(backing).toHaveBeenCalledTimes(2);
  expect(start).toHaveBeenCalledTimes(1);
  audio.dispose();
});
