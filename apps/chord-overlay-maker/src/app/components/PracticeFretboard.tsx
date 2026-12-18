import { studyKey } from '../utils/navigatorHarmony';
import { studyLine } from '../utils/songStudy';
import { downloadFile, generateExportFilename } from '../utils/dataExport';
import type { SongStudy } from '../types/data';
import type { Turnaround } from '../utils/turnaround';
import { usePlaybackTime } from '../context/playbackClock';
import { chordsAt } from '../utils/timeline';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PracticeNavigator, type AnswerTab } from './PracticeNavigator';
import {
  buildPracticeLine, buildWholeNeckLine, buildWholeNeckRoute, navigatorPositionWidth,
  navigatorRegisters, type NavigatorMode,
} from '../utils/practiceNavigator';
import { useChordMaker } from '../context/ChordMakerContext';
import { suggestKey } from '../utils/keySuggestion';
import {
  cagedShapeNames, cagedVoicing, chordHarmony, fretPitch, noteNames, pentatonic,
  scaleFromKey, standardTuning, triadVoicings, type CagedShape, type ScaleQuality,
} from '../utils/fretboard';
import './practice-fretboard.css';

const views = ['Pentatonic', 'CAGED', 'Triads'] as const;
const inversions = ['Root position', 'First inversion', 'Second inversion'];
const triadDegrees: Record<string, string> = { Root: 'R', Third: '3', Fifth: '5' };
const fretMarkers = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
const selectClass = 'rounded-md border border-input bg-background px-2 py-1.5 text-foreground';

type PracticeFretboardProps = {
  presenting: boolean;
  study?: SongStudy;
  lesson?: Turnaround;
  showTitle: boolean;
  onPresent: () => void;
  tabButton: React.Ref<HTMLButtonElement>;
  enabled: boolean;
  children: (overlay: ReactNode, navigatorVisible: boolean) => ReactNode;
};

export function PracticeFretboard({ enabled, children, presenting, lesson, study, showTitle, onPresent, tabButton }: PracticeFretboardProps) {
  const { state, clock } = useChordMaker();
  const arranged = !!(lesson || study);
  const [open, setOpen] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<typeof views[number]>('Pentatonic');
  const [selection, setSelection] = useState<ReturnType<typeof scaleFromKey>>();
  const [shape, setShape] = useState<CagedShape>('C');
  const [rangeStart, setRangeStart] = useState(0);
  const [firstString, setFirstString] = useState(3);
  const [inversion, setInversion] = useState(0);
  const [showPentatonic, setShowPentatonic] = useState(false);
  const [showDegrees, setShowDegrees] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [navigatorMode, setNavigatorMode] = useState<NavigatorMode>('connect');
  const [navigatorStart, setNavigatorStart] = useState<number | 'whole-neck'>();
  const [offbeats, setOffbeats] = useState(false);
  const [answerTab, setAnswerTab] = useState<AnswerTab>('off');
  const guideAudio = useRef<{ context: AudioContext; output: GainNode }>(undefined);
  const [practiceGuide, setPracticeGuide] = useState({ muted: true, volume: 0.35 });
  const [lessonGuide, setLessonGuide] = useState<typeof practiceGuide>();
  const { muted: guideMuted, volume: guideVolume } = arranged && lessonGuide ? lessonGuide : practiceGuide;
  const updateGuide = arranged ? setLessonGuide : setPracticeGuide;
  const setGuideMuted = (muted: boolean) => updateGuide({ muted, volume: guideVolume });
  useEffect(() => {
    if (!arranged) setLessonGuide(undefined);
    if (guideAudio.current) guideAudio.current.output.gain.value = guideMuted ? 0 : guideVolume;
  }, [arranged, guideMuted, guideVolume]);
  const [guideError, setGuideError] = useState(false);

  useEffect(() => () => {
    void guideAudio.current?.context.close();
  }, []);

  const changeGuideMute = (muted: boolean) => {
    if (muted) {
      if (guideAudio.current) guideAudio.current.output.gain.value = 0;
      setGuideMuted(true);
      return;
    }

    try {
      if (!guideAudio.current) {
        const context = new AudioContext();
        const output = context.createGain();
        output.connect(context.destination);
        guideAudio.current = { context, output };
      }
      const { context, output } = guideAudio.current;
      output.gain.value = guideVolume;
      setGuideError(false);
      setGuideMuted(false);
      void context.resume().catch(() => {
        setGuideMuted(true);
        setGuideError(true);
      });
    } catch {
      setGuideError(true);
    }
  };

  const changeGuideVolume = (volume: number) => {
    updateGuide({ muted: guideMuted, volume });
    if (guideAudio.current && !guideMuted) guideAudio.current.output.gain.value = volume;
  };

  useEffect(() => {
    if (open) overlayRef.current?.scrollIntoView({ block: 'start' });
  }, [open, showNavigator]);

  const savedKey = state.metadata?.key;
  const suggestedKey = useMemo(() => suggestKey(state.chords, savedKey), [state.chords, savedKey]);
  const { tonic, quality } = selection ?? scaleFromKey(savedKey?.trim() || suggestedKey);
  const navigatorKey = useMemo(() => lesson ? scaleFromKey('Am')
    : study ? studyKey(state.chords, savedKey) : { tonic, quality },
  [lesson, study, state.chords, savedKey, tonic, quality]);
  const scale = useMemo(() => pentatonic(tonic, quality), [tonic, quality]);
  const currentTime = usePlaybackTime(clock, time => enabled && !study && (open || arranged) ? time : 0);
  const chart = state.chords;
  const { current: activeChord, next: nextChord } = chordsAt(chart, currentTime);
  const current = activeChord?.name;
  const next = nextChord?.name;
  const activeHarmony = useMemo(() => chordHarmony(current), [current]);
  const nextHarmony = useMemo(() => chordHarmony(next), [next]);

  const majorTonic = quality === 'minor' ? (tonic + 3) % 12 : tonic;
  const caged = cagedVoicing(majorTonic, shape);
  const shapeFrets = caged.filter(fret => fret !== null);
  const firstFret = view === 'CAGED' ? Math.max(0, Math.min(...shapeFrets) - 2) : rangeStart;
  const lastFret = view === 'CAGED' ? firstFret + 7 : rangeStart + 12;
  const frets = Array.from({ length: lastFret - firstFret + 1 }, (_, index) => firstFret + index);
  const voicings = view === 'Triads' && activeHarmony.triad
    ? triadVoicings(activeHarmony.triad, firstString, inversion, firstFret, lastFret)
    : [];

  const scaleVisible = view === 'Pentatonic' || showPentatonic;
  const navigatorVisible = enabled && (arranged || (open && showNavigator));
  const fixedStart = typeof navigatorStart === 'number' ? navigatorStart
    : view === 'CAGED' ? Math.min(...shapeFrets) : rangeStart;
  const navigatorStrings = view === 'Triads' ? firstString : undefined;
  const route = useMemo(() => !arranged && navigatorStart === 'whole-neck' && navigatorVisible
    ? buildWholeNeckRoute(chart, state.duration, state.beats) : undefined,
  [arranged, navigatorStart, navigatorVisible, chart, state.duration, state.beats]);
  const practiceNotes = useMemo(() => {
    if (study) return studyLine(study);
    if (lesson) return lesson.notes;
    if (!navigatorVisible) return [];
    const options = { chart, scale, mode: navigatorMode, duration: state.duration,
      beats: state.beats, stringGroup: navigatorStrings, offbeats };
    return route ? buildWholeNeckLine(options, route) : buildPracticeLine({ ...options, firstFret: fixedStart });
  }, [lesson, study, navigatorVisible, chart, scale, fixedStart, navigatorMode, state.duration, state.beats, navigatorStrings, route, offbeats]);
  const nextShiftIndex = route?.findIndex(shift => shift.time > currentTime) ?? -1;
  const positionStart = route?.[nextShiftIndex === -1 ? route.length - 1 : nextShiftIndex - 1]?.firstFret ?? fixedStart;
  const nextShift = route?.[nextShiftIndex];

  const chordSummary = (label: string, symbol: string | undefined, harmony: typeof activeHarmony) => (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-muted-foreground">{label}</span>
      <strong>{symbol ?? '—'}</strong>
      <span className="text-muted-foreground">
        {Array.from(harmony.tones, ([pitch, tone]) => tone.name + (scale.has(pitch) ? '' : '*')).join(' · ')}
      </span>
    </div>
  );

  const stage = presenting || arranged;
  const guided = arranged || navigatorMode === 'connect';
  const quiet = guideMuted || guideVolume === 0;
  const overlay = enabled && (open || arranged) ? (
    <div ref={overlayRef} className={stage ? 'navigator-stage' : 'practice-neck-overlay'} id="practice-fretboard-overlay">
      {!stage && <>
      <div className="practice-neck-heading">
        <span>{view === 'CAGED' ? `${noteNames[majorTonic]} major · ${shape} shape` : view === 'Triads'
          ? `Triads · ${inversions[inversion]}` : `${noteNames[tonic]} ${quality} pentatonic`}</span>
        <div className="practice-neck-legend" role="group" aria-label="Fretboard legend">
          <span className="practice-neck-key"><span className="practice-neck-note" data-current="true" aria-hidden="true" />Current tone</span>
          <span className="practice-neck-key"><span className="practice-neck-note" data-next="true" aria-hidden="true" />Next tone</span>
          {view !== 'Pentatonic' && (
            <span className="practice-neck-key"><span className="practice-neck-note" data-voicing="true" aria-hidden="true" />Voicing note</span>
          )}
          <span>* Outside the selected scale</span>
        </div>
        <span>Current <strong>{current ?? '—'}</strong> · Next <strong>{next ?? '—'}</strong></span>
      </div>
      <div className="practice-neck-scroll" role="region" aria-label="Scrollable fretboard" tabIndex={0}>
        <table className="practice-neck">
          <caption className="sr-only">Standard tuning guitar fretboard, high E to low E</caption>
          <thead><tr>
            <th scope="col">String</th>
            {frets.map(fret => (
              <th key={fret} scope="col" className={fretMarkers.includes(fret) ? 'practice-neck-marker' : undefined}>{fret}</th>
            ))}
          </tr></thead>
          <tbody>
            {[...standardTuning].reverse().map(({ name }, row) => {
              const string = standardTuning.length - 1 - row;
              return (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {frets.map(fret => {
                    const pitch = fretPitch(string, fret);
                    const degree = scale.get(pitch);
                    const active = activeHarmony.tones.get(pitch);
                    const upcoming = nextHarmony.tones.get(pitch);
                    const inShape = view === 'CAGED' ? caged[string] === fret
                      : voicings.some(voicing => voicing[string - firstString] === fret);
                    const scaleString = view !== 'Triads' || (string >= firstString && string < firstString + 3);
                    const visible = active || upcoming || inShape || (scaleVisible && scaleString && degree);
                    const outside = (active || upcoming) && !degree;
                    const note = active?.name ?? upcoming?.name ?? noteNames[pitch];
                    const triadDegree = view === 'Triads' && inShape && active ? triadDegrees[active.role] : undefined;
                    const description = [
                      note, active && `current ${active.role}`, upcoming && `next ${upcoming.role}`,
                      outside && 'outside scale', inShape && 'voicing note', degree && `scale degree ${degree}`,
                    ].filter(Boolean).join(', ');
                    return (
                      <td key={fret} className={fret === 0 ? 'practice-neck-nut' : undefined}>
                        {visible && (
                          <span className="practice-neck-note" data-current={Boolean(active)}
                            data-next={Boolean(upcoming)} data-voicing={inShape} title={description}>
                            <span aria-hidden="true">
                              {scaleVisible && showDegrees && degree ? degree : note}{outside ? '*' : ''}
                              {triadDegree && <sup className="ml-0.5 font-normal">{triadDegree}</sup>}
                            </span>
                            <span className="sr-only">{description}</span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </>}
      {navigatorVisible && (
        <PracticeNavigator navigatorKey={navigatorKey} notes={practiceNotes} study={study} beats={study?.beats ?? lesson?.beats ?? state.beats} firstFret={lesson ? 5 : positionStart}
          lesson={lesson} stage={stage} current={current} next={next}
          title={stage && showTitle ? state.metadata?.songName || state.sourceFile?.name.replace(/\.[^.]+$/, '') : undefined}
          exercise={study ? 'Song study' : lesson ? 'A minor turnaround' : { connect: 'Connect chords', roots: 'Follow roots', triads: 'Follow triads' }[navigatorMode]}
          currentTime={currentTime} showFingerings={state.diagramSettings.showDiagrams}
          nextShift={nextShift}
          loop={lesson?.loop ?? state.practiceLoop}
          answerTab={!arranged && navigatorMode === 'connect' ? answerTab : 'off'}
          guideOutput={guided && !guideMuted ? guideAudio.current?.output : undefined} />
      )}
    </div>
  ) : null;

  return (
    <>
      {children(overlay, navigatorVisible)}
      {enabled && !presenting && !arranged && (
        <button type="button" aria-expanded={open} aria-controls={open ? 'practice-fretboard-settings practice-fretboard-overlay' : undefined}
          onClick={() => setOpen(value => !value)} className="self-start rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          {open ? 'Hide practice fretboard' : 'Show practice fretboard'}
        </button>
      )}
      {enabled && !presenting && (open || arranged) && (
      <section id="practice-fretboard-settings" aria-label="Practice fretboard settings" className="w-full space-y-4 rounded-lg border border-border bg-card p-4">
        {!arranged && <>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div role="group" aria-label="Fretboard view" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {views.map(option => (
              <button key={option} type="button" aria-pressed={view === option} onClick={() => setView(option)}
                className="practice-neck-view rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
                {option}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Pentatonic scale">
            <label htmlFor="fretboard-tonic">Scale</label>
            <select id="fretboard-tonic" aria-label="Scale tonic" className={selectClass} value={tonic}
              onChange={event => setSelection({ tonic: Number(event.target.value), quality })}>
              {noteNames.map((note, pitch) => <option key={note} value={pitch}>{note}</option>)}
            </select>
            <select aria-label="Scale quality" className={selectClass} value={quality}
              onChange={event => setSelection({ tonic, quality: event.target.value as ScaleQuality })}>
              <option value="major">Major pentatonic</option>
              <option value="minor">Minor pentatonic</option>
            </select>
            {!selection && !savedKey?.trim() && (
              <span className="text-muted-foreground">
                {suggestedKey ? 'Suggested from chord chart' : 'Choose a scale for this chart'}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {view === 'CAGED' ? (
            <>
              <label className="flex items-center gap-2">Shape
                <select className={selectClass} value={shape} onChange={event => setShape(event.target.value as CagedShape)}>
                  {cagedShapeNames.map(name => <option key={name}>{name}</option>)}
                </select>
              </label>
              <span>{noteNames[majorTonic]} major voicing{quality === 'minor' ? ' · relative major' : ''}</span>
            </>
          ) : (
            <label className="flex items-center gap-2">Frets
              <select className={selectClass} value={rangeStart} onChange={event => setRangeStart(Number(event.target.value))}>
                {[0, 5, 12].map(start => <option key={start} value={start}>{start}–{start + 12}</option>)}
              </select>
            </label>
          )}
          {view === 'Triads' && (
            <>
              <label className="flex items-center gap-2">Strings
                <select className={selectClass} value={firstString} onChange={event => setFirstString(Number(event.target.value))}>
                  {[3, 2, 1, 0].map(string => (
                    <option key={string} value={string}>{standardTuning.slice(string, string + 3).map(({ name }) => name).join(' · ')}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">Inversion
                <select className={selectClass} value={inversion} onChange={event => setInversion(Number(event.target.value))}>
                  {inversions.map((name, index) => <option key={name} value={index}>{name}</option>)}
                </select>
              </label>
            </>
          )}
          {view !== 'Pentatonic' && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={showPentatonic} onChange={event => setShowPentatonic(event.target.checked)} />
              Show pentatonic notes
            </label>
          )}
          {scaleVisible && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={showDegrees} onChange={event => setShowDegrees(event.target.checked)} />
              Show scale degrees
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showNavigator} onChange={event => setShowNavigator(event.target.checked)} />
            Show Navigator practice tab
          </label>
          {showNavigator && (<>
            <label className="flex items-center gap-2">Exercise
              <select className={selectClass} value={navigatorMode}
                onChange={event => setNavigatorMode(event.target.value as NavigatorMode)}>
                <option value="connect">Connect chords</option>
                <option value="roots">Follow roots</option>
                <option value="triads">Follow triads</option>
              </select>
            </label>
            <label className="flex items-center gap-2">Navigator position
              <select className={selectClass} value={navigatorStart ?? ''}
                onChange={event => {
                  const value = event.target.value;
                  setNavigatorStart(value === 'whole-neck' ? value : value === '' ? undefined : Number(value));
                }}>
                <option value="">Follow fretboard</option>
                <option value="whole-neck">Whole neck</option>
                {navigatorRegisters.map(({ label, firstFret }) => (
                  <option key={firstFret} value={firstFret}>{label} ({firstFret}–{firstFret + navigatorPositionWidth - 1})</option>
                ))}
              </select>
            </label>
          </>)}
        </div>

        </>}
        {navigatorVisible && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button ref={tabButton} type="button" onClick={onPresent}
              className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground">
              Present Navigator
            </button>
            {guided && quiet && <strong role="status">Guide silent. Unmute and raise Guide volume to hear the guide.</strong>}
            {arranged && <span>Play along on every repeat. Space plays or pauses. Esc returns.</span>}
          </div>
        )}
        {navigatorVisible && guided && (
          <div className="flex flex-wrap items-center gap-3 text-sm" role="group" aria-label="Navigator guide tone">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={guideMuted} onChange={event => changeGuideMute(event.target.checked)} />
              Mute guide tone
            </label>
            <label className="flex items-center gap-2">
              Guide volume
              <input type="range" min={0} max={100} value={Math.round(guideVolume * 100)}
                onChange={event => changeGuideVolume(Number(event.target.value) / 100)} />
            </label>
            {!arranged && <>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={offbeats} onChange={event => setOffbeats(event.target.checked)} />
              Offbeat pickups
            </label>
            <label className="flex items-center gap-2">
              Call and response
              <select className={selectClass} value={answerTab}
                onChange={event => setAnswerTab(event.target.value as AnswerTab)}>
                <option value="off">Off</option>
                <option value="full">Answer with full tab</option>
                <option value="targets">Answer with targets</option>
                <option value="ear">Answer by ear</option>
              </select>
            </label>
            {answerTab !== 'off' && (
              <p className="basis-full text-muted-foreground">
                {state.practiceLoop?.enabled ? 'Alternate passes. The guide tone rests on your turn.'
                  : 'Set A and B, then turn on Loop to take turns with Navigator.'}
                {guideMuted && ' Clear Mute guide tone to hear the guide.'}
              </p>
            )}
            </>}
            {guideError && <span role="status">Guide audio could not start.</span>}
          </div>
        )}
        {navigatorVisible && study && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Offline video export</summary>
            <p className="my-2 text-muted-foreground">
              Save the chart with {guideMuted || !guideVolume ? 'the guide muted' : `the guide at ${Math.round(guideVolume * 100)}%`}.
              The local renderer exports the whole song at 100% speed, ignoring practice loops.
            </p>
            <button type="button" className="rounded-lg border px-3 py-2 font-semibold hover:text-primary"
              onClick={() => {
                const chart = {
                  chords: state.chords, metadata: state.metadata ?? undefined, study,
                  performance: { guidePercent: guideMuted ? 0 : Math.round(guideVolume * 100) },
                };
                downloadFile(JSON.stringify(chart, null, 2),
                  generateExportFilename(state.metadata).replace(/(-chords)?\.json$/, '-study.json'));
              }}>
              Save render chart
            </button>
            <p className="mt-2 text-muted-foreground">
              From the TwangLab project folder, run the command with your file paths to create a 1080p MP4.
            </p>
            <code className="block break-words py-2">pnpm export:play-along --audio &quot;backing.mp3&quot; --chart &quot;lesson-study.json&quot;</code>
          </details>
        )}

        {!arranged && <>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {chordSummary('Current', current, activeHarmony)}
          {chordSummary('Next', next, nextHarmony)}
        </div>

        {view === 'Triads' && (
          <p className="text-sm text-muted-foreground">
            {voicings.length ? `Frets, low to high · ${voicings.map(voicing => voicing.join('–')).join(' / ')}`
              : activeHarmony.triad ? 'No voicing in this range and string group. Try another inversion or string group.'
              : 'This chord does not supply a root, third and fifth for a triad.'}
          </p>
        )}
        </>}
      </section>
      )}
    </>
  );
}
