import { studyLine } from './songStudy';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pickupSpectrum } from './electricGuitar';
import { buildTurnaround } from './turnaround';
import type { PracticeNote } from './practiceNavigator';
import { startNavigatorGuide } from './navigatorGuide';

function setup(loop?: { start: number; end: number; enabled: boolean }, phrase?: PracticeNote[], outputLatency = 0, baseLatency = 0, study = false) {
  vi.useFakeTimers();
  const media = Object.assign(new EventTarget(), {
    currentTime: 1,
    duration: 6,
    paused: true,
    seeking: false,
    ended: false,
    readyState: 4,
    playbackRate: 1,
  });
  const emit = (event: string) => media.dispatchEvent(new Event(event));
  const envelope = {
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    Q: { value: 0 },
    frequency: { setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() },
    connect: vi.fn().mockReturnThis(),
    disconnect: vi.fn().mockReturnThis(),
  };
  const createOscillator = vi.fn(() => ({
    setPeriodicWave: vi.fn(),
    detune: { setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
    frequency: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    start: vi.fn(),
    stop: vi.fn(),
    connect: vi.fn(() => envelope),
    disconnect: vi.fn().mockReturnThis(),
  }));
  const audio = Object.assign(new EventTarget(), {
    currentTime: 10, state: 'running', outputLatency, baseLatency, sampleRate: 44100, createOscillator,
    createGain: () => envelope, createWaveShaper: () => envelope,
    createBiquadFilter: () => envelope, createConvolver: () => envelope,
    createBuffer: () => ({ getChannelData: () => new Float32Array(1) }),
    createPeriodicWave: vi.fn(),
  });
  const output = { context: audio };
  const notes = [1, 2, 2.06, 3].map(time => ({
    time, midi: 69, fret: 5, pitch: 9, string: 5, target: true,
  }));
  const dispose = startNavigatorGuide(
    media as unknown as HTMLMediaElement, output as unknown as GainNode, phrase ?? notes, loop, study,
  );
  return { media, emit, audio, createOscillator, dispose };
}

afterEach(() => vi.useRealTimers());

describe('Navigator guide playback', () => {
  it.each([0, 59, 60, 61])('seeks inside a study sustain and across a %i ms gap', gap => {
    const first = { time: 0, midi: 69, fret: 5, pitch: 9, string: 5, target: true, sustain: 4 };
    const second = { ...first, time: 4 + gap / 1000, sustain: 1 };
    const { media, emit, createOscillator, dispose } = setup(undefined, [first, second], 0, 0, true);
    media.paused = false;
    media.currentTime = 3;
    media.playbackRate = 0.5;
    emit('seeked');
    expect(createOscillator.mock.results[0].value.stop).toHaveBeenCalledWith(12);
    media.playbackRate = 1;
    emit('ratechange');
    expect(createOscillator.mock.results[1].value.stop).toHaveBeenCalledWith(11);
    emit('seeking');
    media.currentTime = 4;
    emit('seeked');
    expect(createOscillator).toHaveBeenCalledTimes(3);
    const next = createOscillator.mock.results[2].value;
    expect(next.start.mock.calls[0][0]).toBeCloseTo(10 + gap / 1000, 6);
    expect(next.stop.mock.calls[0][0]).toBeCloseTo(11 + gap / 1000, 6);
    dispose();
  });

  it('resumes a sustain crossing loop entry and clips it at the loop end', () => {
    const note = { time: 0, midi: 69, fret: 5, pitch: 9, string: 5, target: true, sustain: 4 };
    const loop = { start: 1, end: 2, enabled: true };
    const { media, emit, createOscillator, dispose } = setup(loop, [note], 0, 0, true);
    media.paused = false;
    emit('playing');
    expect(createOscillator.mock.results[0].value.stop).toHaveBeenCalledWith(11);
    dispose();
  });

  it('uses the prepared device delay without querying the driver on playback ticks', () => {
    const { media, emit, audio, createOscillator, dispose } = setup();
    const latency = vi.fn(() => 0.04);
    Object.defineProperty(audio, 'outputLatency', { get: latency });
    media.paused = false;
    emit('play');
    vi.advanceTimersByTime(100);
    expect(latency).not.toHaveBeenCalled();
    expect(createOscillator).not.toHaveBeenCalled();
    emit('playing');
    vi.advanceTimersByTime(100);
    expect(latency).not.toHaveBeenCalled();
    expect(createOscillator).toHaveBeenCalledTimes(1);
    dispose();
  });

  it.each(['statechange', 'sinkchange'])('refreshes the device delay on %s until disposed', event => {
    const { media, emit, audio, createOscillator, dispose } = setup();
    const latency = vi.fn(() => 0.04);
    Object.defineProperty(audio, 'outputLatency', { get: latency });
    audio.dispatchEvent(new Event(event));
    media.currentTime = 0.93;
    media.paused = false;
    emit('playing');
    expect(createOscillator.mock.results[0].value.start.mock.calls[0][0]).toBeCloseTo(10.03);
    dispose();
    latency.mockClear();
    audio.dispatchEvent(new Event(event));
    expect(latency).not.toHaveBeenCalled();
  });

  it('stops the old media guide and ignores play events after disposal', () => {
    const { media, emit, createOscillator, dispose } = setup();
    media.paused = false;
    emit('playing');
    const voice = createOscillator.mock.results[0].value;
    dispose();
    expect(voice.disconnect).toHaveBeenCalled();
    emit('playing');
    vi.advanceTimersByTime(100);
    expect(createOscillator).toHaveBeenCalledTimes(1);
  });

  it('uses playback time and pitch, cancels pending notes on pause and skips past notes after seeking', () => {
    const { media, emit, audio, createOscillator, dispose } = setup();
    expect(createOscillator).not.toHaveBeenCalled();
    media.paused = false;
    emit('playing');
    const first = createOscillator.mock.results[0].value;
    expect(first.setPeriodicWave).toHaveBeenCalledTimes(1);
    expect(first.frequency.value).toBe(440);
    expect(first.start).toHaveBeenCalledWith(10);

    media.currentTime = 1.95;
    audio.currentTime = 10.95;
    vi.advanceTimersByTime(25);
    const pending = createOscillator.mock.results[1].value;
    expect(pending.start).toHaveBeenCalledWith(11);
    media.paused = true;
    emit('pause');
    expect(pending.disconnect).toHaveBeenCalled();
    expect(pending.stop).toHaveBeenLastCalledWith();

    media.currentTime = 2.97;
    media.seeking = true;
    emit('seeking');
    media.seeking = false;
    emit('seeked');
    vi.advanceTimersByTime(100);
    expect(createOscillator).toHaveBeenCalledTimes(2);

    media.paused = false;
    media.playbackRate = 0.5;
    audio.currentTime = 15;
    emit('playing');
    expect(createOscillator.mock.results[2].value.start.mock.calls[0][0]).toBeCloseTo(15.06);
    dispose();
  });

  it('keeps tones inside the loop and retriggers the first note each time it wraps', () => {
    const { media, emit, createOscillator, dispose } = setup({ start: 1, end: 2.06, enabled: true });
    media.paused = false;
    emit('playing');
    media.currentTime = 2.01;
    vi.advanceTimersByTime(25);
    expect(createOscillator).toHaveBeenCalledTimes(2);
    const final = createOscillator.mock.results[1].value;
    expect(final.stop.mock.calls[0][0]).toBeCloseTo(10.05);

    media.seeking = true;
    emit('seeking');
    expect(final.disconnect).toHaveBeenCalled();
    media.currentTime = 1;
    media.seeking = false;
    emit('seeked');
    emit('playing');
    expect(createOscillator).toHaveBeenCalledTimes(3);
    dispose();
    expect(createOscillator.mock.results[2].value.disconnect).toHaveBeenCalled();
  });
});

it.each(['Slide', 'Bend'] as const)('plays %s with a single attack and a two-semitone rise', variation => {
  const chart = [{ name: 'Am7', time: 0 }, { name: 'E7', time: 4 }, { name: 'Am', time: 8 }];
  const phrase = buildTurnaround(chart, 12, [], variation);
  if (!phrase) throw new Error('Expected a playable turnaround');
  const motion = phrase.notes.find(n => n.motion);
  if (!motion?.sustain) throw new Error('Expected a sustained motion');
  expect([motion.string, motion.fret, motion.motion?.to, motion.time]).toEqual(
    variation === 'Slide' ? [3, 5, 7, 1] : [3, 7, 9, 1.5]);
  const { media, emit, createOscillator, dispose } = setup(phrase.loop, phrase.notes);
  media.currentTime = motion.time;
  media.playbackRate = 0.75;
  media.paused = false;
  emit('playing');
  const voice = createOscillator.mock.results[0].value;
  expect(voice.frequency.exponentialRampToValueAtTime.mock.calls[0][0])
    .toBeCloseTo(variation === 'Slide' ? 293.665 : 329.628);
  expect(voice.stop.mock.calls[0][0]).toBeCloseTo(10 + motion.sustain / 0.75);
  media.currentTime = motion.time + motion.sustain * 0.6;
  vi.advanceTimersByTime(100);
  expect(createOscillator).toHaveBeenCalledTimes(1);
  dispose();
});

it('models a string with upper harmonics that change with fret and pick position', () => {
  const a = pickupSpectrum(7, 2, 0);
  expect(a[0]).toBe(0);
  expect(a[1]).toBeGreaterThan(0);
  expect(Math.abs(a[2])).toBeGreaterThan(0.01);
  expect(a).not.toEqual(pickupSpectrum(7, 2, 1));
  expect(a).not.toEqual(pickupSpectrum(5, 2, 0));
});

it('schedules ahead by device latency in wall time at half speed', () => {
  const { media, emit, createOscillator, dispose } = setup(undefined, undefined, 0.04, 0.01);
  media.currentTime = 0.94;
  media.playbackRate = 0.5;
  media.paused = false;
  emit('playing');
  const voice = createOscillator.mock.results[0].value;
  expect(voice.start.mock.calls[0][0]).toBeCloseTo(10.07);
  dispose();
});

it.each([1, 0.75])('keeps bass pitch and scales release on loop re-entry at %fx', rate => {
  const notes = studyLine({
    instrument: 'bass', beats: [], sections: [{ time: 0, cue: 'E' }],
    notes: [{ time: 0, string: 4, fret: 0, duration: 0.4, target: true }],
  });
  const { media, emit, createOscillator, dispose } = setup({ start: 0, end: 2, enabled: true }, notes, 0, 0, true);
  media.paused = false;
  media.currentTime = 0;
  media.playbackRate = rate;
  emit('playing');
  emit('seeking');
  emit('seeked');
  expect(createOscillator).toHaveBeenCalledTimes(2);
  for (const { value } of createOscillator.mock.results) {
    expect(value.frequency.value).toBeCloseTo(41.203, 3);
    expect(value.start).toHaveBeenCalledWith(10);
    expect(value.stop).toHaveBeenCalledWith(10 + 0.4 / rate);
  }
  dispose();
});
