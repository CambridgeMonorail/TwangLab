import { useEffect, useRef, useState } from 'react';
import { prepareMix, type PartLevel, type PracticeMix } from '../utils/practiceMix';

export function usePracticeMix() {
  const [mix, setMix] = useState<PracticeMix>();
  const [level, setLevel] = useState<PartLevel>(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => {
    pending.current?.abort();
    if (mix) {
      void mix.context.close();
      URL.revokeObjectURL(mix.url);
      URL.revokeObjectURL(mix.download);
    }
  }, [mix]);

  function clear() {
    pending.current?.abort();
    setBusy(false);
    setMix(undefined);
    setError('');
  }

  async function load(song: File, part: File, extras: File[], media: HTMLMediaElement) {
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      await context.resume();
      controller.signal.throwIfAborted();
      const result = await prepareMix(song, part, extras, controller.signal);
      if (controller.signal.aborted) return;
      media.pause();
      setLevel(1);
      setMix({ ...result, context, name: part.name, url: URL.createObjectURL(result.preview),
        download: URL.createObjectURL(result.backing) });
      context = undefined;
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not prepare WAV stems.');
    } finally {
      void context?.close();
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  function change(value: PartLevel) {
    if (!mix?.output) return;
    const now = mix.context.currentTime;
    mix.output.gain.cancelScheduledValues(now);
    mix.output.gain.setTargetAtTime(value, now, 0.005);
    setLevel(value);
  }
  return { mix, level, busy, error, clear, load, change };
}

const levels = [[1, 'Demonstration'], [0.25, 'Quieter part'], [0, 'Backing only']] as const;

export function PracticeMixControls({ song, media, controls }: {
  song: File; media: HTMLMediaElement; controls: ReturnType<typeof usePracticeMix>;
}) {
  const [part, setPart] = useState<File>();
  const [extras, setExtras] = useState<File[]>([]);
  const { mix, level, busy, error, load, clear, change } = controls;
  return <details className="w-full rounded-lg border border-border bg-card p-4 text-sm">
    <summary className="cursor-pointer text-base font-semibold">Practice mix · {mix ? levels.find(([v]) => v === level)?.[1] : 'Add aligned stems'}</summary>
    <div className="mt-3 space-y-3">
      {!mix ? <>
        <p>Use a backing without your part as the Song File. Add an isolated bass, guitar or other part below.
          Start all WAVs at the same zero and keep the same length and sample rate.</p>
        <p className="break-all">Backing · {song.name}</p>
        <label className="block">Your part (WAV)
          <input type="file" accept=".wav" className="mt-1 block w-full" disabled={busy}
            onChange={e => setPart(e.target.files?.[0])}/>
        </label>
        <label className="block">Extra backing stems (optional WAVs)
          <input type="file" accept=".wav" multiple className="mt-1 block w-full" disabled={busy}
            onChange={e => setExtras(Array.from(e.target.files ?? []))}/>
        </label>
        <button type="button" className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50"
          disabled={!part || busy} onClick={() => part && load(song, part, extras, media)}>
          {busy ? 'Preparing mix…' : 'Prepare practice mix'}
        </button>
        {busy && <button type="button" className="ml-3 underline" onClick={clear}>Cancel</button>}
        {error && <p role="alert">{error}</p>}
      </> : <>
        <p className="break-all">{mix.name} · Mono preview. The guide stays muted while the recorded part plays.</p>
        <div role="group" aria-label="Recorded part" className="flex flex-wrap gap-2">
          {levels.map(([v, label]) => <button key={v} type="button" aria-pressed={level === v}
            className="rounded-lg border border-border px-3 py-2 font-medium aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            onClick={() => change(v)}>{label}</button>)}
        </div>
        <p>The stereo WAV excludes your part and guide. Shared level adjustment {(20 * Math.log10(mix.gain)).toFixed(1)} dB.
          Check for bleed by ear before export. Leaving Playback clears this mix.</p>
        <div className="flex flex-wrap gap-4">
          <a className="text-brand-gold underline" href={mix.download}
            download={song.name.replace(/\.wav$/i, '') + '-backing.wav'}>Save stereo backing</a>
          <button type="button" className="underline" onClick={() => {
            media.pause();
            clear();
            setPart(undefined);
            setExtras([]);
          }}>Return to original</button>
        </div>
      </>}
    </div>
  </details>;
}
