import type { PracticeNote } from './practiceNavigator';
import type { PracticeLoop } from '../types/state';

const lookahead = 0.08;
const lateTolerance = 0.035;

export function startNavigatorGuide(
  media: HTMLMediaElement,
  output: GainNode,
  notes: readonly PracticeNote[],
  loop?: PracticeLoop,
) {
  const audio = output.context;
  const voices = new Set<OscillatorNode>();
  let nextNote = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    for (const voice of voices) {
      voice.stop();
      voice.disconnect();
    }
    voices.clear();
  };

  const schedule = () => {
    if (media.paused || media.seeking || media.ended || audio.state !== 'running') return;
    const mediaTime = media.currentTime;
    const rate = media.playbackRate;
    if (rate <= 0) return;
    const audioTime = audio.currentTime;
    const loopEnd = loop?.enabled && loop.end !== undefined && loop.start < loop.end &&
      loop.end <= media.duration ? loop.end : undefined;

    for (; nextNote < notes.length; nextNote++) {
      const note = notes[nextNote];
      if (loopEnd !== undefined && note.time >= loopEnd) break;
      if (loopEnd !== undefined && loop && note.time < loop.start) continue;
      const delay = (note.time - mediaTime) / rate;
      if (delay > lookahead) break;
      if (delay < -lateTolerance) continue;

      const start = audioTime + Math.max(0, delay);
      const end = Math.min(start + 0.16, audioTime + ((loopEnd ?? Infinity) - mediaTime) / rate);
      if (end <= start) break;
      const attack = Math.min(0.012, (end - start) / 2);
      const voice = audio.createOscillator();
      const envelope = audio.createGain();
      voice.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.2, start + attack);
      envelope.gain.linearRampToValueAtTime(0, end);
      voice.connect(envelope).connect(output);
      voices.add(voice);
      voice.onended = () => {
        voices.delete(voice);
        voice.disconnect();
        envelope.disconnect();
      };
      voice.start(start);
      voice.stop(end);
    }
  };

  const restart = () => {
    stop();
    if (media.paused || media.seeking || media.ended || media.readyState < 3) return;
    nextNote = notes.findIndex(note => note.time >= media.currentTime - lateTolerance * media.playbackRate);
    if (nextNote === -1) return;
    schedule();
    timer = setInterval(schedule, 25);
  };

  const restartIfPlaying = () => {
    if (timer !== undefined) restart();
  };
  const stopEvents = ['pause', 'seeking', 'waiting', 'ended', 'emptied'] as const;
  const playEvents = ['playing', 'seeked'] as const;
  stopEvents.forEach(event => media.addEventListener(event, stop));
  playEvents.forEach(event => media.addEventListener(event, restart));
  media.addEventListener('ratechange', restartIfPlaying);
  restart();

  return () => {
    stop();
    stopEvents.forEach(event => media.removeEventListener(event, stop));
    playEvents.forEach(event => media.removeEventListener(event, restart));
    media.removeEventListener('ratechange', restartIfPlaying);
  };
}
