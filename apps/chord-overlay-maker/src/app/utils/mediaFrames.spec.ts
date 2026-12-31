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

it('paints written attacks even when animation frames stall, rescheduling after a loop seek', () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const media = Object.assign(new EventTarget(), {
    currentTime: 0, paused: false, seeking: false, ended: false, playbackRate: 1,
  });
  const paint = vi.fn();
  const stop = watchMediaFrames(media as HTMLMediaElement, paint, [0, 0.5, 1]);
  try {
    media.currentTime = 0.5;
    vi.advanceTimersByTime(500);
    expect(paint).toHaveBeenLastCalledWith(0.5);
    media.currentTime = 0;
    media.playbackRate = 0.75;
    media.dispatchEvent(new Event('seeked'));
    vi.advanceTimersByTime(650);
    expect(paint).toHaveBeenLastCalledWith(0);
    media.currentTime = 0.5;
    vi.advanceTimersByTime(17);
    expect(paint).toHaveBeenLastCalledWith(0.5);
    stop();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each([0.75, 1])('keeps tab timing in wall milliseconds at %sx, including loop returns', rate => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const media = Object.assign(new EventTarget(), {
    currentTime: 0, paused: false, seeking: false, ended: false, playbackRate: rate,
  });
  const paint = vi.fn();
  const stop = watchMediaFrames(media as HTMLMediaElement, paint, [0, 0.75], 60);
  try {
    expect(paint).toHaveBeenLastCalledWith(0.06 * rate);
    media.currentTime = 0.75 - 0.06 * rate;
    vi.advanceTimersByTime(750 / rate - 60);
    expect(paint).toHaveBeenLastCalledWith(0.75);
    media.currentTime = 0;
    media.dispatchEvent(new Event('seeked'));
    expect(paint).toHaveBeenLastCalledWith(0.06 * rate);
    media.paused = true;
    media.currentTime = 0.23;
    media.dispatchEvent(new Event('pause'));
    expect(paint).toHaveBeenLastCalledWith(0.23);
    expect(media.currentTime).toBe(0.23);
  } finally {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('delays a first attack across a speed change without painting negative time', () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const media = Object.assign(new EventTarget(), {
    currentTime: 0, paused: false, seeking: false, ended: false, playbackRate: 1,
  });
  const paint = vi.fn();
  const stop = watchMediaFrames(media as HTMLMediaElement, paint, [0.25], -100);
  try {
    expect(paint).toHaveBeenLastCalledWith(0);
    media.playbackRate = 0.5;
    media.dispatchEvent(new Event('ratechange'));
    media.currentTime = 0.3;
    vi.advanceTimersByTime(599);
    expect(paint).toHaveBeenLastCalledWith(0);
    vi.advanceTimersByTime(1);
    expect(paint).toHaveBeenLastCalledWith(0.25);
  } finally {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('detects sustained frame pressure in dense studies without counting cue timers or seeks', () => {
  vi.useFakeTimers();
  let tick: FrameRequestCallback;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { tick = cb; return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const media = Object.assign(new EventTarget(), {
    currentTime: 0, paused: false, seeking: false, ended: false, playbackRate: 0.75,
  });
  const paint = vi.fn();
  const slow = vi.fn();
  const boundaries = Array.from({ length: 800 }, (_, i) => i * 0.125);
  const stop = watchMediaFrames(media as HTMLMediaElement, paint, boundaries, 60, slow);
  try {
    const advance = (ms: number) => {
      media.currentTime += ms * 0.00075;
      vi.advanceTimersByTime(ms);
      tick(performance.now());
    };
    for (let i = 0; i < 50; i++) advance(16);
    advance(800);
    media.currentTime = 60;
    media.dispatchEvent(new Event('seeked'));
    advance(600);
    for (let i = 0; i < 20; i++) advance(16);
    expect(slow).not.toHaveBeenCalled();
    for (let i = 0; i < 20; i++) advance(60);
    expect(slow).toHaveBeenCalledTimes(1);
    expect(slow).toHaveBeenCalledWith('reduce');
    for (let i = 0; i < 32; i++) advance(170);
    expect(slow).toHaveBeenCalledTimes(2);
    expect(slow).toHaveBeenLastCalledWith('stalled');
    expect(paint.mock.lastCall?.[0]).toBeCloseTo(media.currentTime + 0.045);
  } finally {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
