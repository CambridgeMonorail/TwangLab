import { BassFingering, SavedBassDraft, type LessonSave } from './BassFingering';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { midiByteLimit, readBassMidi, type MidiPart } from '../utils/bassMidi';
import { alignPart } from '../utils/bassAlignment';
import { BassAudition } from '../utils/bassAudition';

const field = 'block w-full min-w-0 rounded-lg border border-border bg-background p-2 mt-1';
type Recording = { recording: File; url: string; lesson?: LessonSave };

export function BassMidi({ recording, url, lesson }: Recording) {
  const [source, setSource] = useState<{ file: string; parts: MidiPart[] }>();
  const [error, setError] = useState('');
  const [selection, select] = useState('');
  const [open, setOpen] = useState(false);
  const request = useRef(0);

  async function load(file: File) {
    const id = ++request.current;
    setError('');
    try {
      if (file.size > midiByteLimit) throw Error('Choose a MIDI file up to 2 MiB.');
      const bytes = await file.arrayBuffer();
      if (request.current === id) {
        const parts = readBassMidi(new Uint8Array(bytes));
        select('');
        setSource({ file: file.name, parts });
      }
    } catch (e) {
      if (request.current === id) setError(e instanceof Error ? e.message : 'Cannot read MIDI.');
    }
  }

  return <>
  <details className="border-t border-border pt-4" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer text-brand-gold text-lg font-bold">Align bass MIDI</summary>
    <div className="space-y-4 pt-3 text-sm">
      <p>Compare a bass part with this recording locally. Save your draft before leaving Setup or switching tracks.</p>
      <label className="block">MIDI file · format 0 or 1, up to 2 MiB
        <input className={field} type="file" accept=".mid,.midi" onChange={event => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          event.target.value = '';
        }}/>
      </label>
      {error && <p role="alert">{error}</p>}
      {source && <label className="block break-all">Pitched part · {source.file}
        <select className={field} value={selection} onChange={event => select(event.target.value)}>
          <option value="">Choose a track and channel</option>
          {source.parts.map((part, i) => <option key={i} value={i}>
            Track {part.track} · Channel {part.channel} · {part.name} · {part.notes.length} notes
          </option>)}
        </select>
      </label>}
      {source && selection && <Review lesson={lesson} open={open} key={selection} part={source.parts[Number(selection)]}
        midi={source.file} recording={recording} url={url}/>}
    </div>
  </details>
  {!lesson && <SavedBassDraft url={url}/>}
  </>;
}

function Review({ open, part, midi, recording, url, lesson }: Recording & { open: boolean; part: MidiPart; midi: string }) {
  const [offset, setOffset] = useState('0');
  const [heard, setHeard] = useState<string[]>([]);
  const [length, setLength] = useState(Infinity);
  const [guide, setGuide] = useState(true);
  const [playing, setPlaying] = useState<number>();
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [audio] = useState(() => new BassAudition());
  const token = useRef(0);
  useEffect(() => {
    setHeard([]);
    setPlaying(undefined);
    return () => { token.current++; audio.dispose(); };
  }, [audio, recording]);
  useEffect(() => {
    if (!open) {
      token.current++;
      audio.stop();
      setPlaying(undefined);
    }
  }, [audio, open]);
  const valid = offset !== '' && Number.isFinite(Number(offset));
  const draft = useMemo(() => alignPart(part, valid ? Number(offset) : 0, heard, length),
    [part, valid, offset, heard, length]);
  const invalidAnchor = draft.anchors.some(a => a.heard !== null && (a.heard < 0 || a.heard >= length));
  const flagged = draft.notes.filter(n => n.warnings.length);
  const size = 12;

  function stop() {
    token.current++;
    audio.stop();
    setPlaying(undefined);
    setError('');
  }

  async function play(index: number) {
    stop();
    const id = token.current;
    setPlaying(index);
    setPage(Math.floor(index / size));
    try {
      const duration = await audio.play(recording, draft.notes, index, guide, () => setPlaying(undefined));
      if (id === token.current && duration) setLength(duration);
    } catch (e) {
      if (id !== token.current) return;
      stop();
      setError(e instanceof Error ? e.message : 'Try a WAV recording.');
    }
  }

  function save() {
    const data = { ...draft, midi, recording: recording.name };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    link.download = midi.replace(/\.midi?$/i, '') + '.bass-draft.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  return <div className="space-y-4">
    <audio src={url} preload="metadata" onLoadedMetadata={e => setLength(e.currentTarget.duration)}/>
    <div className="flex flex-wrap items-end gap-3">
      <label>Offset in seconds
        <input type="number" step="any" value={offset} className={field}
          onChange={e => { stop(); setOffset(e.target.value); }}/>
      </label>
      <Button variant="outline" onClick={() => { stop(); setOffset('0'); }}>Reset timing</Button>
    </div>
    <p>Positive shifts MIDI later. Negative shifts it earlier. Listen for doubled attacks. Enter matching recording times below to check drift.</p>
    {!valid && <p role="alert">Enter an offset to preview or save. Showing original times.</p>}
    <div className="flex flex-wrap gap-4 items-center">
      <label><input type="checkbox" checked={guide} onChange={e => { stop(); setGuide(e.target.checked); }}/> Include MIDI guide</label>
      <Button variant="outline" disabled={playing === undefined} onClick={stop}>Stop</Button>
      {playing !== undefined && <span role="status">Auditioning note {playing + 1}…</span>}
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="grid gap-3 md:grid-cols-3">
      {draft.anchors.map(({ label, index, difference }) => <div key={index} className="min-w-0 space-y-2 rounded-xl border border-border p-3">
        <Button variant="outline" disabled={!valid} onClick={() => play(index)}>Listen · {label}</Button>
        <p>Note {index + 1} at {draft.notes[index].time.toFixed(3)} s</p>
        <label className="block">{label} recording time (s)
          <input className={field} type="number" step="any" min="0" value={heard[index] ?? ''}
            onChange={e => { const next = heard.slice(); next[index] = e.target.value; setHeard(next); }}/>
        </label>
        {difference !== null && <p>Gap {Math.round(difference * 1000)} ms</p>}
      </div>)}
    </div>
    <div aria-live="polite" className="text-brand-gold">
      {invalidAnchor && <p>Enter recording times within the recording before saving.</p>}
      {draft.drift && <p>Possible drift over 50 ms. Check the tempo map and recording version.</p>}
      {draft.checkOctave && <p>Check the octave by ear. Some bass parts are written an octave high.</p>}
      {!!flagged.length && <p>{flagged.length} notes need review · {[...new Set(flagged.flatMap(n => n.warnings))].join(', ')}</p>}
    </div>
    <div className="overflow-x-auto">
      <table className="text-left tabular-nums w-full whitespace-nowrap [&_td]:pr-4 [&_th]:pr-4">
        <caption className="text-left font-bold">Sounding pitches · seconds</caption>
        <thead><tr>{['Note', 'MIDI', 'Original', 'Recording', 'Duration', 'Check'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{draft.notes.slice(page * size, (page + 1) * size).map((n, i) => {
          const index = page * size + i;
          return <tr key={index} className="border-b border-border">
            <td><button className="py-2 text-brand-gold underline" disabled={!valid} onClick={() => play(index)}>Hear {index + 1}</button></td>
            <td>{n.pitch}</td><td>{n.sourceTime.toFixed(3)}</td><td>{n.time.toFixed(3)}</td>
            <td>{n.duration.toFixed(3)}</td><td>{n.warnings.join(', ')}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {draft.notes.length > size && <div className="flex items-center gap-3">
      <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Previous</Button>
      {page + 1} / {Math.ceil(draft.notes.length / size)}
      <Button variant="outline" disabled={(page + 1) * size >= draft.notes.length} onClick={() => setPage(page + 1)}>Next</Button>
    </div>}
    {!lesson && <>
      <Button variant="twang" disabled={!valid || invalidAnchor} onClick={save}>Save bass draft</Button>
      <p>The draft stays separate from your chart. Review positions below or reopen the saved draft later.</p>
    </>}
    {valid && Number.isFinite(length) && <BassFingering notes={draft.notes} duration={length}
      lesson={lesson && { ...lesson, ready: lesson.ready && !invalidAnchor && !draft.drift }}/>}
  </div>;
}
