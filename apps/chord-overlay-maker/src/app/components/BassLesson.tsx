import { useEffect, useRef, useState } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import type { ChordData, SongStudy } from '../types/data';
import { prepareMix } from '../utils/practiceMix';
import { saveSongChart, type SavedSong } from '../utils/songLibrary';
import { decodeChart } from '../utils/validation';
import { BassMidi } from './BassMidi';

type Props = {
  study: SongStudy;
  source: File;
  url: string;
  onSaved: (song: SavedSong) => void;
};

function useLocalUrl(file?: Blob) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = file ? URL.createObjectURL(file) : '';
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function Findings() {
  const [summary, setSummary] = useState('');
  async function read(file: File) {
    try {
      if (file.size > 2000000) throw Error();
      const report = JSON.parse(await file.text());
      if (!Array.isArray(report)) throw Error();
      const findings = report.flatMap(row => {
        if (!Number.isFinite(row.source) || !Array.isArray(row.flags) ||
            !row.flags.every((flag: unknown) => typeof flag === 'string')) throw Error();
        return row.flags.length ? [row.source.toFixed(3) + ' s · ' + row.flags.join(', ')] : [];
      });
      setSummary(findings.join('\n') || 'No flags in this report.');
    } catch {
      setSummary('Choose a comparison report with source times and flags up to 2 MB.');
    }
  }
  return <details>
    <summary className="cursor-pointer">Compare stem findings (optional)</summary>
    <label>Local comparison.json · original source times before count-in
      <input className="block max-w-full" type="file" accept=".json" onChange={e => {
        const file = e.target.files?.[0];
        if (file) void read(file);
      }}/>
    </label>
    <p className="max-h-44 overflow-auto whitespace-pre-line">{summary}</p>
  </details>;
}

export function BassLesson(props: Props) {
  const [active, setActive] = useState(false);
  const [saved, setSaved] = useState('');
  useEffect(() => { setActive(false); setSaved(''); }, [props.study]);
  if (active) return <LessonForm {...props} finish={title => {
    setActive(false);
    setSaved(title);
  }}/>;
  return <div className="space-y-2">
    <Button className="h-auto whitespace-normal" variant="outline" onClick={() => setActive(true)}>Create bass lesson from guitar study</Button>
    {saved && <p role="status">Saved {saved}. Open it in Saved songs to play or edit.</p>}
  </div>;
}

function LessonForm({ study, source, url, onSaved, finish }: Props & { finish: (name: string) => void }) {
  const [duration, setDuration] = useState(0);
  const [bass, setBass] = useState<File>();
  const [band, setBand] = useState<File[]>([]);
  const [mix, setMix] = useState<Blob>();
  const [matched, setMatched] = useState(false);
  const [defaultCue, setDefaultCue] = useState('');
  const [cues, setCues] = useState(() => study.sections.map(() => ''));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const bassUrl = useLocalUrl(bass);
  const preview = useLocalUrl(mix);
  useEffect(() => () => controller.current?.abort(), []);

  function resetMix() {
    controller.current?.abort();
    setMix(undefined);
    setMatched(false);
    setBusy(false);
    setError('');
  }

  async function build() {
    if (!bass || !band.length) return;
    resetMix();
    const job = new AbortController();
    controller.current = job;
    setBusy(true);
    try {
      if ([bass, ...band].some(file => file.name === source.name)) {
        throw Error('Choose fresh stems with names distinct from the guitar project recording.');
      }
      const result = await prepareMix(band[0], bass, band.slice(1), job.signal);
      if (Math.abs(duration - result.duration) > 0.05) throw Error('Match the original duration including count-in and fade.');
      if (!job.signal.aborted) setMix(result.backing);
    } catch (e) {
      if (!job.signal.aborted) setError(e instanceof Error ? e.message : 'Check the stems.');
    } finally {
      if (!job.signal.aborted) setBusy(false);
    }
  }

  async function save(chart: ChordData) {
    if (!mix || !chart.study || saving) return;
    setSaving(true);
    setError('');
    try {
      const title = (chart.metadata?.songName || source.name).slice(0, 86) + ' · Bass draft';
      const sections = study.sections.map(({ time }, i) => ({ time, cue: cues[i].trim() }));
      const draft = decodeChart({ ...chart, metadata: { ...chart.metadata, songName: title },
        study: { ...chart.study, sections } });
      const media = new File([mix], title + '.wav', { type: 'audio/wav' });
      onSaved(await saveSongChart(crypto.randomUUID(), media, 'correction', draft));
      finish(title);
    } catch {
      setSaving(false);
      setError('Could not save locally. Check browser storage and try again. Your entries are still here.');
    }
  }

  return <fieldset disabled={saving} className="min-w-0 space-y-4 rounded-xl border border-border p-4 text-sm">
    <legend className="font-bold text-brand-gold">New bass lesson</legend>
    <p className="break-all">{source.name} · {duration.toFixed(2)} s. Keep the same clock, chords and section starts.
      Save a new local song before leaving Setup.</p>
    <audio src={url} preload="metadata" onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
      onError={() => setError('Cannot read the original recording. Check the source file.')}/>
    <p>Use aligned WAVs with the same length and sample rate. Include the count-in in the band once.</p>
    <label className="block">Isolated bass WAV
      <input className="block max-w-full" type="file" accept=".wav" onChange={e => {
        resetMix();
        setBass(e.target.files?.[0]);
      }}/>
    </label>
    <label className="block">Band WAVs including guitar, excluding bass
      <input className="block max-w-full" type="file" accept=".wav" multiple onChange={e => {
        resetMix();
        setBand(Array.from(e.target.files ?? []));
      }}/>
    </label>
    <Button variant="outline" disabled={!bass || !band.length || busy || !duration} onClick={build}>
      {busy ? 'Mixing…' : 'Preview bass-free mix'}
    </Button>
    {preview && mix && <>
      <audio className="w-full" aria-label="Bass-free band" controls src={preview}/>
      <label className="block"><input type="checkbox" checked={matched} onChange={e => setMatched(e.target.checked)}/>
        {' '}I checked the take, count-in and alignment at the start, middle and end. Guitar is present and bass is out.</label>
    </>}
    <details>
      <summary className="cursor-pointer">Write bass cues · {cues.filter(c => c.trim()).length}/{cues.length}</summary>
      <div className="flex flex-wrap items-end gap-2 py-2">
        <label>Repeated bass cue
          <input maxLength={32} className="block w-full rounded border border-border bg-background p-2"
            value={defaultCue} onChange={e => setDefaultCue(e.target.value)}/>
        </label>
        <Button variant="outline" disabled={!defaultCue.trim()}
          onClick={() => setCues(cues.map(c => c.trim() ? c : defaultCue.trim()))}>Fill blank cues</Button>
      </div>
      {study.sections.map(({ time, cue }, i) => <label key={time} className="block my-2">
        {time.toFixed(2)} s · Guitar reference · {cue}
        <input aria-label={'Bass cue ' + (i + 1)} className="block w-full rounded border border-border bg-background p-2"
          maxLength={32} value={cues[i]} onChange={e => setCues(cues.map((c, j) => i === j ? e.target.value : c))}/>
      </label>)}
    </details>
    <Findings/>
    <p>Choose bass MIDI and listen against the isolated bass. Check stacked attacks, octave doubles, releases,
      fast shifts and string skips. Complete every cue and review the gold targets to save.</p>
    {bass && bassUrl && <BassMidi recording={bass} url={bassUrl}
      lesson={{ ready: !!mix && matched && cues.every(c => c.trim()) && !saving, save }}/>}
    {error && <p role="alert">{error}</p>}
    <Button variant="outline" onClick={() => finish('')}>Cancel bass lesson</Button>
  </fieldset>;
}
