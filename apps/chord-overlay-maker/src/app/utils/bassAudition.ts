import type { BassDraft } from './bassAlignment';

// Start the recording and guide on one clock. Stop old or still-decoding previews
// before switching track, media, anchor or offset.
export class BassAudition {
  private context?: AudioContext;
  private decoded?: Promise<AudioBuffer>;
  private bus?: GainNode;
  private backing?: AudioBufferSourceNode;
  private revision = 0;

  stop() {
    this.revision++;
    this.backing?.stop();
    this.bus?.disconnect();
    this.backing = undefined;
    this.bus = undefined;
  }

  dispose() {
    this.stop();
    void this.context?.close();
    this.context = undefined;
    this.decoded = undefined;
  }

  async play(file: File, notes: BassDraft['notes'], index: number, guide: boolean, done: () => void) {
    this.stop();
    const revision = this.revision;
    if (file.size > 128 * 1024 * 1024) throw Error('Use a recording under 128 MiB for audition.');
    const ctx = this.context ??= new AudioContext();
    await ctx.resume();
    if (revision !== this.revision) return;
    this.decoded ??= file.arrayBuffer().then(bytes => ctx.decodeAudioData(bytes));
    const buffer = await this.decoded;
    if (revision !== this.revision) return;
    const start = Math.max(0, notes[index].time - 1);
    const end = Math.min(buffer.duration, notes[index].time + 3);
    if (notes[index].time < 0 || notes[index].time >= buffer.duration) throw Error('Attack outside recording. Adjust the offset.');
    const phrase = notes.filter(n => n.time < end && n.time + n.duration > start);
    if (guide && phrase.length > 256) throw Error('Too many notes to preview. Choose a single bass line.');
    const bus = this.bus = ctx.createGain();
    bus.gain.value = 0.65;
    bus.connect(ctx.destination);
    const backing = this.backing = ctx.createBufferSource();
    backing.buffer = buffer;
    backing.connect(bus);
    backing.onended = () => {
      if (revision === this.revision) {
        this.stop();
        done();
      }
    };
    const zero = ctx.currentTime + 0.06;
    if (guide) for (const note of phrase) {
      const attack = zero + Math.max(0, note.time - start);
      const release = zero + (Math.min(end, note.time + note.duration) - start);
      const tone = ctx.createOscillator();
      tone.type = 'triangle';
      tone.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
      const envelope = ctx.createGain();
      const ramp = Math.min(0.008, (release - attack) / 2);
      envelope.gain.setValueAtTime(0, attack).linearRampToValueAtTime(0.35, attack + ramp)
        .setValueAtTime(0.35, release - ramp).linearRampToValueAtTime(0, release);
      tone.connect(envelope).connect(bus);
      tone.start(attack);
      tone.stop(release);
    }
    backing.start(zero, start, end - start);
    return buffer.duration;
  }
}
