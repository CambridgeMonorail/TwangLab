import type { PracticeNote } from './practiceNavigator';

// A picked string seen through a magnetic pickup. Both distances from the
// bridge change relative to the vibrating length as the player moves up.
export function pickupSpectrum(fret: number, string: number, variation: number) {
  const scale = 2 ** (fret / 12);
  const pick = Math.min(0.41, (0.135 + variation * 0.009) * scale);
  const pickup = Math.min(0.48, (0.225 - string * 0.002) * scale);
  const harmonics = new Float32Array(49);
  for (let n = 1; n < harmonics.length; n++) {
    // A triangular pluck falls as 1/n². Pickup voltage follows velocity.
    harmonics[n] = Math.sin(Math.PI * n * pick) * Math.sin(Math.PI * n * pickup) /
      (n * (1 + 0.012 * n * n));
  }
  return harmonics;
}

export function electricGuitar(output: GainNode) {
  const audio = output.context;
  const waves = new Map<string, PeriodicWave>();
  const amp = audio.createWaveShaper();
  amp.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.32 * Math.tanh((i - 512) / 160));
  const cabinet = audio.createBiquadFilter();
  cabinet.type = 'lowpass';
  cabinet.frequency.value = 3700;
  cabinet.Q.value = -2;
  amp.connect(cabinet).connect(output);

  // A short room behind the dry signal. Keep both paths before the mute.
  // A repeatable room response keeps preview and export consistent.
  let seed = 17;
  const room = audio.createConvolver();
  const impulse = audio.createBuffer(2, Math.floor(audio.sampleRate * 0.36), audio.sampleRate);
  for (let c = 0; c < 2; c++) {
    const channel = impulse.getChannelData(c);
    for (let i = Math.floor(audio.sampleRate * 0.014); i < channel.length; i++) {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      channel[i] = (seed / 2147483648) * Math.exp(-18 * i / audio.sampleRate);
    }
  }
  room.normalize = false;
  room.buffer = impulse;
  const wet = audio.createGain();
  wet.gain.value = 0.009 * Math.sqrt(48000 / audio.sampleRate);
  cabinet.connect(room).connect(wet).connect(output);

  function pluck(voice: OscillatorNode, fret: number, string: number, index: number,
    start: number, end: number, moving: boolean) {
    const variation = index % 3 - 1;
    const key = [fret, string, variation].join('/');
    let wave = waves.get(key);
    if (!wave) {
      const spectrum = pickupSpectrum(fret, string, variation);
      wave = audio.createPeriodicWave(new Float32Array(spectrum.length), spectrum);
      waves.set(key, wave);
    }
    voice.setPeriodicWave(wave);
    const duration = end - start;
    const tone = audio.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = -3;
    const brightness = Math.max(1050, voice.frequency.value * 2.5);
    tone.frequency.setValueAtTime(5200 + variation * 350, start);
    tone.frequency.setTargetAtTime(brightness, start, 0.042);

    // Pick tension settles quickly. Add gentle finger vibrato only on holds.
    if (!moving) {
      voice.detune.setValueAtTime(6, start);
      voice.detune.setTargetAtTime(0, start, 0.024);
      for (let t = 0.32; t < Math.min(duration, 8); t += 0.012) {
        voice.detune.linearRampToValueAtTime(
          Math.min(1, (t - 0.32) * 5) * 6 * Math.sin((t - 0.32) * 31), start + t);
      }
    }

    const envelope = audio.createGain();
    const peak = 0.29 + variation * 0.012;
    const attack = start + Math.min(0.002, duration / 8);
    const release = end - Math.min(0.046, duration / 4);
    const decay = Math.min(attack + 0.085, release);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, attack);
    envelope.gain.exponentialRampToValueAtTime(peak * 0.68, decay);
    if (release > decay) {
      envelope.gain.exponentialRampToValueAtTime(peak * 0.68 * Math.exp(-0.8 * (release - decay)), release);
    }
    envelope.gain.linearRampToValueAtTime(0, end);
    voice.connect(tone).connect(envelope).connect(amp);
    return () => {
      voice.disconnect();
      tone.disconnect();
      envelope.disconnect();
    };
  }

  function play(note: PracticeNote, index: number, start: number, end: number) {
    const voice = audio.createOscillator();
    voice.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
    if (note.motion) {
      const destination = voice.frequency.value * 2 ** ((note.motion.to - note.fret) / 12);
      voice.frequency.setValueAtTime(voice.frequency.value, start + (end - start) * 0.18);
      voice.frequency.exponentialRampToValueAtTime(destination, start + (end - start) * 0.55);
    }
    const disconnect = pluck(voice, note.fret, note.string, index, start, end, !!note.motion);
    voice.start(start);
    voice.stop(end);
    return { voice, disconnect };
  }

  return { play, dispose() {
    amp.disconnect();
    cabinet.disconnect();
    room.disconnect();
    wet.disconnect();
  } };
}
