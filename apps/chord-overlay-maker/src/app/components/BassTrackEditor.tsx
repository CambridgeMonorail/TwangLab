import { BassStem } from './BassStem';
import { readBassDraft, type PitchedNote } from '../utils/bassFingering';
import { firstAfter } from '../utils/timeline';
import { useEffect, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { useChordMaker } from '../context/ChordMakerContext';
import { checkTrack, repeatPhrase, reviseTrack, startTrack, type BassRevision, type TrackNote } from '../utils/bassTrack';
import { downloadFile } from '../utils/dataExport';
import type { SongStudy } from '../types/data';

// Keep edits across view changes even when the browser denies storage.
const memory = new WeakMap<File, string>();

const strings = ['', 'G', 'D', 'A', 'E'];
const initial = { time: 0, duration: 0.4, string: 4, fret: 0, target: false };
const field = 'block w-24 rounded-lg border border-border bg-background p-2';
const seconds = (time: number) => Math.round(time * 1e6) / 1e6;

type Props = {
  onPreview: (study?: SongStudy) => void;
  editing: boolean;
};

export function BassTrackEditor({ editing, onPreview }: Props) {
  const { state, clock, seekTo } = useChordMaker();
  const { sourceFile: file, practiceLoop: loop, duration } = state;
  const key = 'twanglab:bass:v1:' + JSON.stringify([file?.name, file?.size, file?.lastModified]);
  const [revision, setRevision] = useState<BassRevision>();
  const [compare, setCompare] = useState(false);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState('');
  const [protectedCopy, setProtectedCopy] = useState(() => !file || !memory.has(file));
  const [unsaved, setUnsaved] = useState(false);
  const [selected, select] = useState<TrackNote>();
  const [note, setNote] = useState(initial);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [recovery, setRecovery] = useState(() => {
    if (file && memory.has(file)) return memory.get(file);
    try { return sessionStorage.getItem(key); } catch { return null; }
  });
  const base = {
    metadata: state.metadata ?? undefined, study: state.study,
    chords: state.chords.length ? state.chords : [{ name: 'N.C.', time: 0 }],
  };
  useEffect(() => {
    if (protectedCopy && !unsaved) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [protectedCopy, unsaved]);

  function showError(e: unknown) {
    setError(e instanceof Error ? e.message : 'Check the selected file.');
  }

  function open(saved?: string, draft?: PitchedNote[]) {
    try {
      const data = saved ? JSON.parse(saved) : startTrack(base, duration, draft);
      const next = { original: checkTrack(data.original, duration), current: checkTrack(data.current, duration) };
      setRevision(next);
      setCompare(false);
      onPreview(next.current);
      setApproved(false);
      setError('');
      select(undefined);
      setPage(0);
      setNote({ ...initial, time: seconds(clock.read()) });
    } catch (e) { showError(e); }
  }

  async function load(input: File) {
    setLoading(true);
    try {
      if (input.size > 16 * 1024 * 1024) throw Error('Choose a draft up to 16 MiB.');
      open(undefined, readBassDraft(JSON.parse(await input.text())));
    } catch (e) { showError(e); }
    finally { setLoading(false); }
  }

  function change(create: () => SongStudy, nextTime = clock.read()) {
    if (!revision) return;
    try {
      const current = create();
      const next = { ...revision, current };
      setRevision(next);
      onPreview(current);
      setApproved(false);
      setUnsaved(true);
      setError('');
      select(undefined);
      setPage(Math.max(0, Math.floor((firstAfter(current.notes, nextTime) - 1) / 8)));
      setNote({ ...note, time: seconds(nextTime) });
      const text = JSON.stringify(next);
      setRecovery(text);
      try {
        sessionStorage.setItem(key, text);
        if (file) memory.delete(file);
        setProtectedCopy(true);
      } catch {
        if (file) memory.set(file, text);
        setProtectedCopy(false);
      }
    } catch (e) { showError(e); }
  }

  function save() {
    if (!revision || !approved || compare) return;
    setUnsaved(false);
    const name = file?.name.replace(/\.[^.]+$/, '') || 'song';
    downloadFile(JSON.stringify({ ...base, study: revision.current }, null, 2), name + '.bass-' + Date.now() + '.json');
  }

  const current = revision?.current;
  const view = compare ? revision?.original : current;
  const end = loop?.end;
  return <section aria-label="Bass track" className="w-full rounded-lg border border-border bg-card p-4 text-sm space-y-3">
    <h3 className="font-semibold">Bass track · E A D G</h3>
    {!protectedCopy && <p role="alert">Tab storage unavailable. Download your changes before leaving this recording.</p>}
    {!editing && <div className="flex flex-wrap gap-3 items-center">
      {recovery && <Button variant="twang" disabled={loading || !duration} onClick={() => open(recovery)}>Resume bass edits</Button>}
      <Button variant="outline" disabled={loading || !duration} onClick={() => open()}>
        {state.study?.instrument === 'bass' ? 'Edit loaded bass track' : 'Build bass track'}
      </Button>
      <label>Or open aligned MIDI draft
        <input className="block max-w-full" type="file" accept=".json" disabled={loading || !duration}
          onChange={e => {
            const input = e.target.files?.[0];
            if (input) void load(input);
            e.target.value = '';
          }}/>
      </label>
      {file && <BassStem recording={file} duration={duration} disabled={loading}
        onReview={notes => open(undefined, notes)} />}
      {recovery && <p>Starting another version replaces this tab’s recovery copy on the first edit. Save any previous work first.</p>}
    </div>}
    {editing && view && current && revision && <>
      <p>Mark A and B above. Enter seconds from the start of the recording. Leave gaps for rests.
        Each position stays fixed until you edit it. Unmute the guide above to hear your line.</p>
      <div className="flex flex-wrap items-center gap-2">
        {revision.original.notes.length > 0 && <Button variant="outline" aria-pressed={compare} onClick={() => {
          onPreview(compare ? current : revision.original);
          setCompare(!compare);
          setPage(0);
        }}>{compare ? 'Return to edits' : 'Preview original'}</Button>}
        {compare && <strong>Original · read only</strong>}
        <Button variant="outline" disabled={!protectedCopy && unsaved} onClick={() => { onPreview(); setError(''); }}>Close bass editor</Button>
      </div>
      {!compare && <form className="flex flex-wrap items-end gap-3" onSubmit={e => {
        e.preventDefault();
        change(() => reviseTrack(current, duration, selected, note), note.time + note.duration);
      }}>
        <label>String<select className={field} value={note.string} onChange={e => setNote({ ...note, string: Number(e.target.value) })}>
          {[4,3,2,1].map(i => <option key={i} value={i}>{strings[i]} · {i}</option>)}
        </select></label>
        {(['fret', 'time', 'duration'] as const).map(k => <label key={k}>
          {{ fret: 'Fret', time: 'Start (s)', duration: 'Length (s)' }[k]}
          <input className={field} type="number" required step={k === 'fret' ? 1 : 'any'}
            min={k === 'duration' ? 0.000001 : 0} max={k === 'fret' ? 24 : duration}
            value={Number.isNaN(note[k]) ? '' : note[k]} onChange={e => setNote({ ...note, [k]: e.target.valueAsNumber })}/>
        </label>)}
        <label><input type="checkbox" checked={note.target} onChange={e => setNote({ ...note, target: e.target.checked })}/> Gold target</label>
        <Button type="submit" variant="twang">{selected ? 'Update note' : 'Add note'}</Button>
        <Button type="button" variant="outline" onClick={() => setNote({ ...note, time: seconds(clock.read()) })}>Use playhead</Button>
        {selected && <>
          <Button type="button" variant="outline" onClick={() => change(() => reviseTrack(current, duration, selected))}>Delete note</Button>
          <Button type="button" variant="ghost" onClick={() => { select(undefined); setNote(initial); setError(''); }}>Cancel edit</Button>
        </>}
        {loop && end !== undefined && !selected && <Button type="button" variant="outline"
          onClick={() => change(() => repeatPhrase(current, duration, loop.start, end), end)}>Repeat A–B once</Button>}
      </form>}
      <div className="flex flex-wrap items-center gap-2 tabular-nums">
        {view.notes.slice(page * 8, page * 8 + 8).map(n => <button key={n.time} type="button"
          className={'rounded-lg border p-2 ' + (n.target ? 'text-brand-gold ' : '') + (selected === n ? 'border-brand-gold' : 'border-border')}
          onClick={() => {
            seekTo(n.time);
            if (!compare) { select(n); setNote(n); setError(''); }
          }}>{n.time.toFixed(3)}s · {strings[n.string]}{n.fret} · {n.duration.toFixed(3)}s</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {page > 0 && <Button variant="outline" onClick={() => setPage(page - 1)}>Earlier notes</Button>}
        {(page + 1) * 8 < view.notes.length && <Button variant="outline" onClick={() => setPage(page + 1)}>Later notes</Button>}
        <span>{view.notes.length} notes · Choose a note to {compare ? 'seek' : 'edit'}.</span>
      </div>
      {!compare && current.notes.length > 0 && <div className="flex flex-wrap items-center gap-3">
        <label><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)}/> I reviewed timing and positions</label>
        <Button variant="twang" disabled={!approved} onClick={save}>Save bass revision</Button>
        <span>Download before closing this tab. Reopen through Setup → Chord Data.</span>
      </div>}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
