import { watchMediaFrames } from './mediaFrames';

describe('media frame subscriptions', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('paints paused seeks and cancels the loop and listeners on replacement', () => {
    const media = document.createElement('audio');
    const paint = vi.fn();
    const schedule = vi.fn().mockReturnValue(5);
    const cancel = vi.fn();
    vi.stubGlobal('requestAnimationFrame', schedule);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const stop = watchMediaFrames(media, paint);
    media.currentTime = 1.5;
    media.dispatchEvent(new Event('seeked'));
    expect(paint).toHaveBeenLastCalledWith(1.5);
    expect(schedule).not.toHaveBeenCalled();

    Object.defineProperty(media, 'paused', { value: false });
    media.dispatchEvent(new Event('play'));
    expect(schedule).toHaveBeenCalledTimes(1);
    stop();
    expect(cancel).toHaveBeenCalledWith(5);
    paint.mockClear();
    media.dispatchEvent(new Event('seeked'));
    media.dispatchEvent(new Event('play'));
    expect(paint).not.toHaveBeenCalled();
    expect(schedule).toHaveBeenCalledTimes(1);
  });
});
