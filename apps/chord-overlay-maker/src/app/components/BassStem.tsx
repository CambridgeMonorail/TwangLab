import { useEffect, useRef, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import type { StemDraft } from '../utils/bassStem';
import { decodeWave } from '../utils/practiceMix';
import { useChordMaker } from '../context/ChordMakerContext';

type Props = {
  recording: File;
  duration: number;
  disabled: boolean;
  onReview: (notes: StemDraft['notes']) => void;
};

export function BassStem({ recording, duration, disabled, onReview }: Props) {
  const { seekTo } = useChordMaker();
  const [file, setFile] = useState<File>();
  const [result, setResult] = useState<StemDraft>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const job = useRef<{ worker?: Worker } | undefined>(undefined);

  useEffect(() => () => {
    job.current?.worker?.terminate();
    job.current = undefined;
  }, [recording]);

  function reset() {
    job.current?.worker?.terminate();
    job.current = undefined;
    setBusy(false);
    setError('');
    setResult(undefined);
  }

  async function analyse(stem: File) {
    reset();
    const task: { worker?: Worker } = {};
    job.current = task;
    setBusy(true);
    function finish(message: string, draft?: StemDraft) {
      if (job.current !== task) return;
      reset();
      setError(message);
      setResult(draft);
    }
    try {
      if (stem.size > 192 * 1024 * 1024) throw Error('Choose a WAV up to 192 MiB.');
      const track = await decodeWave(stem);
      if (job.current !== task) return;
      if (Math.abs(track.left.length / track.rate - duration) > 0.05) {
        throw Error('Match the recording length, including count-in and fade. Align both starts at zero.');
      }
      const worker = new Worker(new URL('../utils/bassStem.worker.ts', import.meta.url), { type: 'module' });
      task.worker = worker;
      worker.onerror = () => finish('Analysis stopped. Try a shorter isolated WAV.');
      worker.onmessage = ({ data }: MessageEvent<StemDraft | { error: string }>) => {
        if ('error' in data) return finish(data.error);
        if (!data.notes.length) return finish('No clear bass notes. Check the isolated part and its octave.');
        finish('', data);
      };
      worker.postMessage(track, [track.left.buffer, track.right.buffer]);
    } catch (e) {
      finish(e instanceof Error ? e.message : 'Check the bass WAV.');
    }
  }

  return <details className="w-full space-y-3">
    <summary className="cursor-pointer font-semibold text-brand-gold">Transcribe isolated bass</summary>
    <p>Use a single bass line in a PCM WAV. Analysis stays on this device.
      Choose an aligned stem or use the loaded recording if it is already isolated.</p>
    <label className="block">Isolated bass WAV
      <input type="file" accept=".wav" className="block w-full py-2" onChange={event => {
        reset();
        setFile(event.target.files?.[0]);
      }}/>
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={disabled || busy || !duration || !file}
        onClick={() => file && void analyse(file)}>Analyse bass WAV</Button>
      {!file && /\.wav$/i.test(recording.name) && <Button variant="outline" disabled={disabled || busy || !duration}
        onClick={() => void analyse(recording)}>Use recording as bass stem</Button>}
      {busy && <><span role="status">Listening for bass notes…</span>
        <Button variant="outline" onClick={reset}>Cancel analysis</Button></>}
    </div>
    {error && <p role="alert">{error}</p>}
    {result && <>
      <p role="status">{result.notes.length} suggested notes · Check octaves, releases, slides, repeated and muted attacks by ear.
        {result.review.length > 0 && ' Choose a time to seek just before an uncertain sound.'}</p>
      <div className="flex flex-wrap items-center gap-2">
        {result.review.slice(0, 12).map(time => <Button variant="outline" key={time}
          onClick={() => seekTo(Math.max(0, time - 0.25))}>{time.toFixed(2)}s</Button>)}
        {result.review.length > 12 && <span>First 12 of {result.review.length} checks</span>}
      </div>
      <Button variant="twang" disabled={disabled} onClick={() => onReview(result.notes)}>Review bass suggestions</Button>
    </>}
  </details>;
}
