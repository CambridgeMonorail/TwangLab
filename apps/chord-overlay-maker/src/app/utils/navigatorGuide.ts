import { studyRelease } from './songStudy';
import { electricGuitar } from './electricGuitar';
import type { PracticeNote } from './practiceNavigator';
import type { PracticeLoop } from '../types/state';

// currentTime is the rendering head. The speakers hear that block later.
// Keep the correction in real seconds even when the song is slowed down.
function outputDelay(context: BaseAudioContext) {
  if (!('outputLatency' in context)) return 0;
  const { outputLatency, baseLatency } = context as AudioContext;
  const latency = outputLatency + (baseLatency || 0);
  return Number.isFinite(latency) ? Math.min(0.3, Math.max(0, latency)) : 0;
}

const lookahead = 0.08;
// Allow for decoder startup on loop entry without replaying earlier notes on seeks.
const tolerance = (note: PracticeNote, loop?: PracticeLoop) =>
  loop?.enabled && note.time === loop.start ? 0.1 : 0.035;

export function startNavigatorGuide(
  media: HTMLMediaElement,
  output: GainNode,
  notes: readonly PracticeNote[],
  loop?: PracticeLoop,
  study = false,
) {
  const audio = output.context;
  // Firefox can block on outputLatency during media startup. Sample the device
  // when the guide connects or its output changes, outside the playback ticks.
  let latency = 0;
  const refreshLatency = () => {
    if (audio.state === 'running') latency = outputDelay(audio);
  };
  refreshLatency();
  const guitar = electricGuitar(output);
  const voices = new Map<OscillatorNode, () => void>();
  let nextNote = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    for (const [voice, disconnect] of voices) {
      voice.onended = null;
      voice.stop();
      disconnect();
    }
    voices.clear();
  };

  const schedule = () => {
    if (media.paused || media.seeking || media.ended || audio.state !== 'running') return;
    const mediaTime = media.currentTime;
    const rate = media.playbackRate;
    if (rate <= 0) return;
    const audioTime = audio.currentTime;
    const audibleTime = audioTime - latency;
    const loopEnd = loop?.enabled && loop.end !== undefined && loop.start < loop.end &&
      loop.end <= media.duration ? loop.end : undefined;

    for (; nextNote < notes.length; nextNote++) {
      const note = notes[nextNote];
      if (loopEnd !== undefined && note.time >= loopEnd) break;
      if (loopEnd !== undefined && loop && note.time < loop.start &&
          !(study && mediaTime >= loop.start && studyRelease(note) > loop.start)) continue;
      const delay = (note.time - mediaTime) / rate;
      if (delay > lookahead + latency) break;
      if (!study && delay < -tolerance(note, loop)) continue;

      const start = Math.max(audioTime, audibleTime + delay);
      const duration = note.sustain !== undefined ? note.sustain / rate : 0.16;
      // A late start or seek must not shift a written release into the next rest.
      const release = study ? audibleTime + (studyRelease(note) - mediaTime) / rate : start + duration;
      const end = Math.min(release, audibleTime + ((loopEnd ?? Infinity) - mediaTime) / rate);
      if (end <= start) continue;
      const { voice, disconnect } = guitar.play(note, nextNote, start, end);
      voices.set(voice, disconnect);
      voice.onended = () => {
        voices.delete(voice);
        disconnect();
      };
    }
  };

  const restart = () => {
    stop();
    if (media.paused || media.seeking || media.ended || media.readyState < 3) return;
    nextNote = notes.findIndex(note => study
      ? studyRelease(note) > media.currentTime
      : note.time >= media.currentTime - tolerance(note, loop) * media.playbackRate);
    if (nextNote === -1) return;
    schedule();
    timer = setInterval(schedule, 25);
  };

  // A completed seek can emit both seeked and playing for the same attack.
  const ensurePlaying = () => {
    if (timer === undefined) restart();
  };
  const restartIfPlaying = () => {
    if (timer !== undefined) restart();
  };
  const stopEvents = ['pause', 'seeking', 'waiting', 'ended', 'emptied'] as const;
  // A play request can precede actual playback by an entire buffering interval.
  const playEvents = ['playing', 'seeked'] as const;
  stopEvents.forEach(event => media.addEventListener(event, stop));
  playEvents.forEach(event => media.addEventListener(event, ensurePlaying));
  audio.addEventListener('statechange', refreshLatency);
  audio.addEventListener('sinkchange', refreshLatency);
  media.addEventListener('ratechange', restartIfPlaying);
  restart();

  return () => {
    stop();
    guitar.dispose();
    stopEvents.forEach(event => media.removeEventListener(event, stop));
    playEvents.forEach(event => media.removeEventListener(event, ensurePlaying));
    audio.removeEventListener('statechange', refreshLatency);
    audio.removeEventListener('sinkchange', refreshLatency);
    media.removeEventListener('ratechange', restartIfPlaying);
  };
}
