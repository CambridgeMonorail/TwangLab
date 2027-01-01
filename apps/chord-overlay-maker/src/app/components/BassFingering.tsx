import { useMemo, useRef, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { useChordMaker } from '../context/ChordMakerContext';
import { bassChart, readBassDraft, suggestBass, type PitchedNote } from '../utils/bassFingering';
import { downloadFile } from '../utils/dataExport';

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Check your bass draft.';
}

export function SavedBassDraft({ url }: { url: string }) {
  const [draft, setDraft] = useState<{ name: string; notes: PitchedNote[] }>();
  const [duration, setDuration] = useState<number>();
  const [error, setError] = useState('');
  const request = useRef(0);
  async function load(file: File) {
    const id = ++request.current;
    setError('');
    setDraft(undefined);
    try {
      if (file.size > 16 * 1024 * 1024) throw Error('Choose a bass draft up to 16 MiB.');
      const data = JSON.parse(await file.text());
      const notes = readBassDraft(data);
      if (id === request.current) setDraft({ name: file.name, notes });
    } catch (e) {
      if (id === request.current) setError(message(e));
    }
  }
  return <details className="border-t border-border pt-4 text-sm">
    <summary className="cursor-pointer text-brand-gold text-lg font-bold">Open a saved bass draft</summary>
    <label className="block my-3">Bass draft from Align bass MIDI
      <input className="block w-full py-2" type="file" accept=".json" onChange={e => {
        const file = e.target.files?.[0];
        if (file) void load(file);
        e.target.value = '';
      }}/>
    </label>
    {error && <p role="alert">{error}</p>}
    {draft && <>
      <audio preload="metadata" src={url} onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
        onError={() => setError('Could not read the recording length. Try WAV.')}/>
      <p className="break-all">{draft.name} · Check this is the matching recording.</p>
      {duration && <BassFingering notes={draft.notes} duration={duration}/>}
    </>}
  </details>;
}

const pageSize = 12;
const strings = ['', 'G', 'D', 'A', 'E'];

export type LessonSave = {
  ready: boolean;
  save: (chart: ReturnType<typeof bassChart>) => void;
};

export function BassFingering({ notes, duration, lesson }: { lesson?: LessonSave; notes: PitchedNote[]; duration: number }) {
  const { state } = useChordMaker();
  const [locks, setLocks] = useState(new Map<number, number>());
  const [targets, setTargets] = useState(new Set<number>());
  const [page, setPage] = useState(0);
  const [reviewed, setReviewed] = useState<{ notes: PitchedNote[]; chords: typeof state.chords }>();
  const confirmed = reviewed?.notes === notes && reviewed.chords === state.chords;
  const result = useMemo(() => {
    try {
      return { rows: suggestBass(notes, locks, duration) };
    } catch (e) {
      return { error: message(e) };
    }
  }, [notes, locks, duration]);

  function lock(index: number, string?: number) {
    const next = new Map(locks);
    if (string) next.set(index, string);
    else next.delete(index);
    setLocks(next);
    setReviewed(undefined);
  }

  const { rows } = result;
  if (!rows) return <p role="alert">{result.error}</p>;
  const start = page * pageSize;
  function save() {
    if (!rows || !confirmed) return;
    const chart = bassChart(notes, rows, targets, {
      chords: state.chords, metadata: state.metadata ?? undefined, study: state.study,
    });
    if (lesson) return lesson.save(chart);
    const title = state.sourceFile?.name.replace(/\.[^.]+$/, '') || 'study';
    downloadFile(JSON.stringify(chart, null, 2), title + '.bass-chart.json');
  }

  return <section aria-label="Bass fingering" className="space-y-3 pt-4">
    <h3 className="font-display text-xl font-bold">Choose bass positions</h3>
    <p>Alternatives are ranked across the phrase. Choosing one locks it and updates unlocked notes.
      Check slides, bends and muted notes by ear. Mark landing notes in gold.</p>
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left tabular-nums [&_td]:pr-3 [&_th]:pr-3">
        <thead><tr><th>Note</th><th>Time (s)</th><th>MIDI</th><th>String and fret</th><th>Lock</th><th>Gold</th><th>Review</th></tr></thead>
        <tbody>{rows.slice(start, start + pageSize).map((row, j) => {
          const i = start + j;
          return <tr key={i} className="border-b border-border">
            <td>{i + 1}</td><td>{notes[i].time.toFixed(3)}</td><td>{notes[i].pitch}</td>
            <td><select className="rounded-lg bg-background border border-border my-1 p-2"
              aria-label={'Position for note ' + (i + 1)} value={row.string} onChange={e => lock(i, Number(e.target.value))}>
              {row.alternatives.map(p => <option key={p.string} value={p.string}>
                {strings[p.string]} ({p.string}) · fret {p.fret}
              </option>)}
            </select></td>
            <td><input type="checkbox" aria-label={'Lock note ' + (i + 1)} checked={locks.has(i)}
              onChange={e => lock(i, e.target.checked ? row.string : undefined)}/></td>
            <td><input type="checkbox" className="accent-brand-gold" aria-label={'Gold target ' + (i + 1)}
              checked={targets.has(i)} onChange={e => {
                const next = new Set(targets);
                if (e.target.checked) next.add(i);
                else next.delete(i);
                setTargets(next);
                setReviewed(undefined);
              }}/></td>
            <td className="text-brand-gold">{row.checks.join(', ')}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {rows.length > pageSize && <div className="flex items-center gap-2">
      <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Previous positions</Button>
      {page + 1} / {Math.ceil(rows.length / pageSize)}
      <Button variant="outline" disabled={start + pageSize >= rows.length} onClick={() => setPage(page + 1)}>Next positions</Button>
    </div>}
    <p>{rows.length} notes · {locks.size} locked · {targets.size} gold · {rows.filter(r => r.checks.length).length} to check</p>
    {!lesson && <p>{state.chords.length ? 'Uses the loaded chords and section cues.' : 'No chord chart loaded. The study will show N.C.'}
      {' '}Save before switching tabs. Load the new chart under Chord Data, then choose Playback → Play song study.</p>}
    <label className="block"><input type="checkbox" checked={confirmed} onChange={e => setReviewed(e.target.checked ? { notes, chords: state.chords } : undefined)}/>
      {' '}I reviewed the positions, techniques and gold targets.</label>
    <Button variant="twang" disabled={!confirmed || (lesson && !lesson.ready)} onClick={save}>
      {lesson ? 'Save separate bass lesson' : 'Save bass chart'}
    </Button>
  </section>;
}
